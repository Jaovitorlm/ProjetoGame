// Ligação entre o Socket.IO e a lógica das salas: identidade por token, salas, tela principal e cronômetro.
import type { Server, Socket } from 'socket.io';
import { duracaoDoLote, type Ack, type ClienteParaServidor, type Evento, type JogadorId, type ServidorParaCliente } from '@bi/shared';
import {
  ERRO_INTERNO, GerenciadorSalas, SALA_NAO_ENCONTRADA, normalizarCodigo, temPessoaConectada, type JogadorInterno, type Sala,
} from './salas';
import { iguais, resumoDaSenha } from './acesso';

interface DadosSocket {
  sala?: string;
  jogador?: JogadorId;
  tela?: boolean;
  /** Tela do admin assistindo: recebe o mesmo que a tela principal, mas não conta como uma (os celulares não viram controle). */
  espectador?: boolean;
}

export type Io = Server<ClienteParaServidor, ServidorParaCliente, Record<string, never>, DadosSocket>;
type Sock = Socket<ClienteParaServidor, ServidorParaCliente, Record<string, never>, DadosSocket>;

/** Tempo em que o cronômetro espera um jogador desconectado voltar (o Safari derruba ao bloquear a tela). */
export const TOLERANCIA_DESCONEXAO_MS = 60_000;
/** Fôlego depois de reconectar, para o jogador ver a tela antes da jogada automática. */
export const FOLEGO_RECONEXAO_MS = 15_000;
/** Pausa de um bot entre uma jogada e a seguinte, para dar tempo de ver o que aconteceu. */
export const PAUSA_BOT_MS = 1400;
const ESPERA_SENHA_ERRADA_MS = 800;

/** Tempo extra até o bot agir de novo: o lote inteiro na mesa (dados, pulos, carta, roleta), pela linha do tempo oficial. */
function pausaDosEventos(eventos: Evento[]): number {
  return Math.min(duracaoDoLote(eventos) * 1000, 14_000);
}

const salaRoom = (codigo: string) => `s:${codigo}`;
const telaRoom = (codigo: string) => `t:${codigo}`;

export interface Rede {
  /** Para o cronômetro e a limpeza periódica. */
  parar(): void;
  /** Uma passada do cronômetro (exposto para os testes). */
  verificarCronometros(): void;
  /** Uma passada dos bots: cada sala com um bot a agir recebe no máximo uma jogada (exposto para os testes). */
  jogarBots(): void;
}

/**
 * Roda um handler garantindo uma única resposta, mesmo se o cliente não mandar callback
 * ou se algo inesperado lançar exceção (o jogador recebe um erro em vez de ficar esperando).
 */
function tratar<T extends object>(
  nome: string,
  // Tipado pelo protocolo, mas pode não ser função se o cliente mandar algo fora do contrato.
  ack: ((r: Ack<T>) => void) | undefined,
  fn: (responder: (r: Ack<T>) => void) => void | Promise<void>,
): void {
  let respondido = false;
  const responder = (r: Ack<T>) => {
    if (respondido || typeof ack !== 'function') return;
    respondido = true;
    ack(r);
  };
  Promise.resolve()
    .then(() => fn(responder))
    .catch((e: unknown) => {
      console.error(`[socket] erro em ${nome}:`, e);
      responder({ ok: false, erro: ERRO_INTERNO });
    });
}

export function ligarRede(
  io: Io,
  g: GerenciadorSalas,
  opcoes: { cronometro?: boolean; ritmoBot?: number; senhaAdmin?: string } = {},
): Rede {
  /** Multiplica todas as esperas dos bots (os testes usam 0 para não esperar). */
  const ritmoBot = opcoes.ritmoBot ?? 1;
  const resumoDoAdmin = opcoes.senhaAdmin ? resumoDaSenha(opcoes.senhaAdmin, 'admin') : null;

  /** Confere a senha do admin mandada pelo aparelho. Senha errada espera um pouco, como em /api/admin, para o chute ficar lento. */
  async function ehAdmin(enviada: unknown): Promise<boolean> {
    if (typeof enviada !== 'string' || !enviada) return false;
    if (resumoDoAdmin && iguais(resumoDaSenha(enviada, 'admin'), resumoDoAdmin)) return true;
    await new Promise((resolver) => setTimeout(resolver, ESPERA_SENHA_ERRADA_MS));
    return false;
  }
  /** Quando cada sala pode receber a próxima jogada de bot (depende da versão do estado em que a pausa começou). */
  const esperaBot = new Map<string, { versao: number; ate: number }>();
  /** "CODIGO:jogadorId" -> socket.id atual do jogador. */
  const socketDoJogador = new Map<string, string>();
  const chave = (codigo: string, jogador: JogadorId) => `${codigo}:${jogador}`;


  function emitirSala(sala: Sala) {
    io.to(salaRoom(sala.codigo)).emit('sala', g.publica(sala));
  }

  function avisar(sala: Sala, texto: string, exceto?: JogadorId) {
    for (const j of sala.jogadores) {
      if (j.id === exceto) continue;
      const sid = socketDoJogador.get(chave(sala.codigo, j.id));
      if (sid) io.to(sid).emit('aviso', texto);
    }
    io.to(telaRoom(sala.codigo)).emit('aviso', texto);
  }

  /** Cada jogador recebe o público e só o próprio privado (e só os eventos que pode ver); as telas recebem só o público. */
  function emitirEstado(sala: Sala, eventos: Evento[]) {
    if (!sala.estado) return;
    const hora = g.agoraMs();
    esperaBot.set(sala.codigo, { versao: sala.estado.versao, ate: hora + ritmoBot * (PAUSA_BOT_MS + pausaDosEventos(eventos)) });
    for (const j of sala.jogadores) {
      const sid = socketDoJogador.get(chave(sala.codigo, j.id));
      if (!sid) continue;
      const pacote = g.pacote(sala, j.id, eventos, hora);
      if (pacote) io.to(sid).emit('estado', pacote);
    }
    const pacoteTela = g.pacote(sala, null, eventos, hora);
    if (pacoteTela) io.to(telaRoom(sala.codigo)).emit('estado', pacoteTela);
  }

  function enviarEstadoPara(socket: Sock, sala: Sala, jogador: JogadorId | null) {
    try {
      const pacote = g.pacote(sala, jogador, []);
      if (pacote) socket.emit('estado', pacote);
    } catch (e) {
      console.error(`[sala ${sala.codigo}] erro ao montar o estado:`, e);
    }
  }


  /**
   * Desfaz só o vínculo do socket com a sala (rooms, mapa de jogadores e dados do socket), sem mexer na sala.
   * Devolve o que o socket era, com `atual` = era o socket vigente do jogador.
   */
  function desvincular(
    socket: Sock,
  ): { codigo: string; jogador?: JogadorId; tela: boolean; espectador: boolean; atual: boolean } | null {
    const d = socket.data;
    socket.data = {};
    if (!d.sala) return null;
    socket.leave(salaRoom(d.sala));
    socket.leave(telaRoom(d.sala));
    let atual = false;
    if (d.jogador) {
      const k = chave(d.sala, d.jogador);
      atual = socketDoJogador.get(k) === socket.id;
      if (atual) socketDoJogador.delete(k);
    }
    return { codigo: d.sala, jogador: d.jogador, tela: d.tela === true, espectador: d.espectador === true, atual };
  }

  /** Desvincula o socket e marca a saída na sala: jogador desconectado ou uma tela a menos. */
  function soltar(socket: Sock) {
    const v = desvincular(socket);
    const sala = v && g.obter(v.codigo);
    if (!v || !sala) return;
    if (v.jogador && v.atual) {
      if (g.marcarConexao(sala, v.jogador, false)) {
        const j = sala.jogadores.find((x) => x.id === v.jogador);
        if (j) avisar(sala, `${j.nome} desconectou.`, j.id);
        emitirSala(sala);
      }
    } else if (v.tela && !v.espectador) {
      if (g.mudarTelas(sala, -1)) emitirSala(sala);
    }
  }

  /** Liga o socket ao jogador. Um socket antigo do mesmo jogador é descartado. */
  function prender(socket: Sock, sala: Sala, jogador: JogadorInterno, avisarVolta: boolean) {
    if (socket.data.sala !== sala.codigo || socket.data.jogador !== jogador.id) soltar(socket);
    const k = chave(sala.codigo, jogador.id);
    const antigo = socketDoJogador.get(k);
    if (antigo && antigo !== socket.id) {
      const s = io.sockets.sockets.get(antigo) as Sock | undefined;
      if (s) {
        desvincular(s);
        s.emit('aviso', 'Você entrou por outro aparelho ou aba. Esta conexão foi encerrada.');
        s.disconnect(true);
      }
    }
    socketDoJogador.set(k, socket.id);
    socket.data = { sala: sala.codigo, jogador: jogador.id };
    socket.join(salaRoom(sala.codigo));
    const estavaPausada = sala.pausadaEm !== null;
    const mudou = g.marcarConexao(sala, jogador.id, true);
    if (mudou && avisarVolta) avisar(sala, `${jogador.nome} voltou.`, jogador.id);
    // A volta da pausa mexe no relógio do estado: as telas abertas precisam do prazo novo.
    if (estavaPausada && sala.pausadaEm === null) {
      const pacoteTela = g.pacote(sala, null);
      if (pacoteTela) io.to(telaRoom(sala.codigo)).emit('estado', pacoteTela);
    }
  }

  /** Jogador e sala do socket, ou erro. */
  function quem(socket: Sock): { sala: Sala; jogador: JogadorInterno } | { erro: string } {
    const { sala: codigo, jogador } = socket.data;
    if (!codigo || !jogador) return { erro: 'Você não está em nenhuma sala.' };
    const sala = g.obter(codigo);
    const j = sala?.jogadores.find((x) => x.id === jogador);
    if (!sala || !j || socketDoJogador.get(chave(codigo, jogador)) !== socket.id) {
      return { erro: 'Sua conexão com a sala caiu. Recarregue a página.' };
    }
    return { sala, jogador: j };
  }


  io.on('connection', (socket: Sock) => {
    socket.data = {};

    socket.on('criar_sala', (dados, ack) =>
      tratar('criar_sala', ack, (responder) => {
        const r = g.criarSala(dados?.nome, dados?.peao);
        if (!r.ok) return responder(r);
        prender(socket, r.sala, r.jogador, false);
        responder({ ok: true, sala: r.sala.codigo, token: r.jogador.token, jogador: r.jogador.id });
        emitirSala(r.sala);
      }),
    );

    socket.on('entrar_sala', (dados, ack) =>
      tratar('entrar_sala', ack, async (responder) => {
        const codigo = normalizarCodigo(dados?.sala);
        await g.executar(codigo, () => {
          const r = g.entrarSala(codigo, dados?.nome, dados?.peao);
          if (!r.ok) return responder(r);
          prender(socket, r.sala, r.jogador, false);
          responder({ ok: true, token: r.jogador.token, jogador: r.jogador.id });
          avisar(r.sala, `${r.jogador.nome} entrou na sala.`, r.jogador.id);
          emitirSala(r.sala);
        });
      }),
    );

    socket.on('resume', (dados, ack) =>
      tratar('resume', ack, async (responder) => {
        const codigo = normalizarCodigo(dados?.sala);
        await g.executar(codigo, () => {
          const r = g.porToken(codigo, dados?.token);
          if (!r.ok) return responder(r);
          prender(socket, r.sala, r.jogador, true);
          responder({ ok: true, jogador: r.jogador.id });
          emitirSala(r.sala);
          enviarEstadoPara(socket, r.sala, r.jogador.id);
        });
      }),
    );

    socket.on('sair_sala', (ack) =>
      tratar('sair_sala', ack, async (responder) => {
        const q = quem(socket);
        if ('erro' in q) {
          // Tela principal (ou socket já solto) também pode sair.
          if (socket.data.sala) await g.executar(socket.data.sala, () => soltar(socket));
          return responder({ ok: true });
        }
        const { sala, jogador } = q;
        await g.executar(sala.codigo, () => {
          if (sala.status !== 'lobby') {
            // Em jogo, sair é só desconectar: o lugar na partida continua guardado pelo token.
            soltar(socket);
            return responder({ ok: true });
          }
          desvincular(socket);
          const r = g.sairSala(sala.codigo, jogador.id);
          if (!r.ok) return responder(r);
          responder({ ok: true });
          if (!r.salaApagada) {
            avisar(sala, `${jogador.nome} saiu da sala.`);
            emitirSala(sala);
          }
        });
      }),
    );

    socket.on('trocar_peao', (dados, ack) =>
      tratar('trocar_peao', ack, async (responder) => {
        const q = quem(socket);
        if ('erro' in q) return responder({ ok: false, erro: q.erro });
        await g.executar(q.sala.codigo, () => {
          const r = g.trocarPeao(q.sala.codigo, q.jogador.id, dados?.peao, dados?.jogador);
          responder(r);
          if (r.ok) emitirSala(q.sala);
        });
      }),
    );

    socket.on('configurar_regras', (dados, ack) =>
      tratar('configurar_regras', ack, async (responder) => {
        const q = quem(socket);
        if ('erro' in q) return responder({ ok: false, erro: q.erro });
        await g.executar(q.sala.codigo, () => {
          const r = g.configurarRegras(q.sala.codigo, q.jogador.id, dados?.regras);
          responder(r);
          if (r.ok) emitirSala(q.sala);
        });
      }),
    );

    socket.on('iniciar_partida', (ack) =>
      tratar('iniciar_partida', ack, async (responder) => {
        const q = quem(socket);
        if ('erro' in q) return responder({ ok: false, erro: q.erro });
        await g.executar(q.sala.codigo, () => {
          const r = g.iniciarPartida(q.sala.codigo, q.jogador.id);
          if (!r.ok) return responder(r);
          responder({ ok: true });
          emitirSala(r.sala);
          emitirEstado(r.sala, []);
        });
      }),
    );

    socket.on('adicionar_bot', (ack) =>
      tratar('adicionar_bot', ack, async (responder) => {
        const q = quem(socket);
        if ('erro' in q) return responder({ ok: false, erro: q.erro });
        await g.executar(q.sala.codigo, () => {
          const r = g.adicionarBot(q.sala.codigo, q.jogador.id);
          responder(r);
          if (r.ok) emitirSala(q.sala);
        });
      }),
    );

    socket.on('remover_bot', (dados, ack) =>
      tratar('remover_bot', ack, async (responder) => {
        const q = quem(socket);
        if ('erro' in q) return responder({ ok: false, erro: q.erro });
        await g.executar(q.sala.codigo, () => {
          const r = g.removerBot(q.sala.codigo, q.jogador.id, dados?.jogador);
          responder(r);
          if (r.ok) emitirSala(q.sala);
        });
      }),
    );

    socket.on('acao', (acao, ack) =>
      tratar('acao', ack, async (responder) => {
        const q = quem(socket);
        if ('erro' in q) return responder({ ok: false, erro: q.erro });
        await g.executar(q.sala.codigo, () => {
          const statusAntes = q.sala.status;
          const r = g.aplicarAcaoJogador(q.sala.codigo, q.jogador.id, acao);
          if (!r.ok) return responder(r);
          responder({ ok: true });
          emitirEstado(r.sala, r.eventos);
          if (r.sala.status !== statusAntes) emitirSala(r.sala);
        });
      }),
    );

    socket.on('tela_entrar', (dados, ack) =>
      tratar('tela_entrar', ack, async (responder) => {
        const codigo = normalizarCodigo(dados?.sala);
        const espectador = dados?.assistir === true;
        if (espectador && !(await ehAdmin(dados?.admin))) {
          return responder({ ok: false, erro: 'Só o admin pode assistir a partida. Entre no /admin com a senha neste aparelho.' });
        }
        await g.executar(codigo, () => {
          const sala = g.obter(codigo);
          if (!sala) return responder({ ok: false, erro: SALA_NAO_ENCONTRADA });
          const jaEra = socket.data.tela === true && socket.data.sala === sala.codigo && (socket.data.espectador === true) === espectador;
          if (!jaEra) {
            soltar(socket);
            socket.data = { sala: sala.codigo, tela: true, ...(espectador ? { espectador } : {}) };
            socket.join(salaRoom(sala.codigo));
            socket.join(telaRoom(sala.codigo));
          }
          const mudou = !jaEra && !espectador && g.mudarTelas(sala, 1);
          responder({ ok: true });
          if (mudou) emitirSala(sala);
          else socket.emit('sala', g.publica(sala));
          enviarEstadoPara(socket, sala, null);
        });
      }),
    );

    socket.on('listar_salas', (dados, ack) =>
      tratar('listar_salas', ack, async (responder) => {
        responder({ ok: true, salas: g.listar(dados?.token, await ehAdmin(dados?.admin)) });
      }),
    );

    socket.on('fechar_sala', (dados, ack) =>
      tratar('fechar_sala', ack, async (responder) => {
        const codigo = normalizarCodigo(dados?.sala);
        const admin = await ehAdmin(dados?.admin);
        await g.executar(codigo, () => {
          const r = g.fecharSala(codigo, dados?.token, admin);
          if (!r.ok) return responder(r);
          // Quem estava na sala (jogadores e telas) volta para a tela inicial.
          for (const outro of io.sockets.sockets.values()) {
            if (outro.data.sala !== codigo) continue;
            outro.emit('sala_fechada', codigo);
            desvincular(outro);
          }
          esperaBot.delete(codigo);
          responder({ ok: true });
        });
      }),
    );

    socket.on('hora', (ack) =>
      tratar('hora', ack, (responder) => {
        responder({ ok: true, agora: g.agoraMs() });
      }),
    );

    socket.on('disconnect', () => {
      const codigo = socket.data.sala;
      if (!codigo) return;
      g.executar(codigo, () => soltar(socket)).catch((e) => console.error('[socket] erro ao desconectar:', e));
    });
  });


  /** Versão do estado em que já tentamos a ação de sistema (evita repetir a cada segundo). */
  const tentado = new Map<string, number>();

  function rodarSistema(sala: Sala, tipo: 'tempo_esgotado' | 'verificar_fim') {
    const versao = sala.estado!.versao;
    const k = `${sala.codigo}:${tipo}`;
    if (tentado.get(k) === versao) return;
    tentado.set(k, versao);
    g.executar(sala.codigo, () => {
      if (!sala.estado || sala.estado.versao !== versao || sala.status !== 'jogo') return;
      const responsavel = g.responsavelAgora(sala);
      const r = g.aplicarAcaoSistema(sala.codigo, { tipo });
      if (!r.ok) {
        console.warn(`[sala ${sala.codigo}] ${tipo} recusado pelo motor: ${r.erro}`);
        return;
      }
      if (tipo === 'tempo_esgotado' && responsavel) avisar(sala, `Tempo esgotado para ${responsavel.nome}: jogada automática.`);
      emitirEstado(sala, r.eventos);
      if (sala.status !== 'jogo') emitirSala(sala);
    }).catch((e) => console.error(`[sala ${sala.codigo}] erro no cronômetro:`, e));
  }

  function verificarCronometros() {
    const agora = g.agoraMs();
    for (const sala of g.salas.values()) {
      const e = sala.estado;
      if (sala.status !== 'jogo' || !e) continue;
      // Ninguém na sala: a partida fica pausada.
      if (!temPessoaConectada(sala)) continue;

      if (sala.regras.minutosLimite > 0 && agora - e.inicio >= sala.regras.minutosLimite * 60_000) {
        rodarSistema(sala, 'verificar_fim');
      }

      if (sala.regras.segundosTurno > 0 && e.prazoTurno !== null && agora >= e.prazoTurno) {
        const resp = g.responsavelAgora(sala);
        if (resp && !resp.conectado && resp.desconectadoEm !== null && agora - resp.desconectadoEm < TOLERANCIA_DESCONEXAO_MS) continue;
        if (resp && resp.conectado && resp.reconectadoEm !== null && agora - resp.reconectadoEm < FOLEGO_RECONEXAO_MS) continue;
        rodarSistema(sala, 'tempo_esgotado');
      }
    }
  }

  /** Versão do estado em que a jogada de bot foi recusada (não repete; o cronômetro do turno resolve). */
  const botRecusado = new Map<string, number>();

  function jogarBots() {
    const agora = g.agoraMs();
    for (const sala of g.salas.values()) {
      const versao = sala.estado?.versao;
      if (versao === undefined || sala.status !== 'jogo' || botRecusado.get(sala.codigo) === versao) continue;
      let espera = esperaBot.get(sala.codigo);
      if (espera?.versao !== versao) {
        // Estado que não passou por emitirEstado (servidor recém-iniciado, volta de pausa): começa a contar agora.
        espera = { versao, ate: agora + ritmoBot * PAUSA_BOT_MS };
        esperaBot.set(sala.codigo, espera);
      }
      if (agora < espera.ate || !g.proximaJogadaBot(sala)) continue;
      g.executar(sala.codigo, () => {
        // Recalcula dentro da fila: o estado pode ter mudado enquanto esperava a vez.
        const jogada = sala.estado?.versao === versao ? g.proximaJogadaBot(sala) : null;
        if (!jogada) return;
        const statusAntes = sala.status;
        const r = g.aplicarAcaoJogador(sala.codigo, jogada.bot.id, jogada.acao);
        if (!r.ok) {
          console.warn(`[sala ${sala.codigo}] jogada de bot (${jogada.bot.nome}, ${jogada.acao.tipo}) recusada: ${r.erro}`);
          botRecusado.set(sala.codigo, versao);
          return;
        }
        emitirEstado(sala, r.eventos);
        if (sala.status !== statusAntes) emitirSala(sala);
      }).catch((e) => console.error(`[sala ${sala.codigo}] erro na jogada de bot:`, e));
    }
  }

  const timers: NodeJS.Timeout[] = [];
  if (opcoes.cronometro !== false) {
    timers.push(setInterval(verificarCronometros, 1000));
    timers.push(setInterval(jogarBots, 400));
    timers.push(
      setInterval(() => {
        const apagadas = g.limpar();
        if (apagadas.length) console.log(`[limpeza] salas apagadas: ${apagadas.join(', ')}`);
      }, 10 * 60_000),
    );
    timers.forEach((t) => t.unref());
  }

  return {
    parar() {
      timers.forEach(clearInterval);
    },
    verificarCronometros,
    jogarBots,
  };
}
