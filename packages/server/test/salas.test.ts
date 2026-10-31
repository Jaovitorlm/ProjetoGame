import { describe, expect, it, vi } from 'vitest';
import { CORES_JOGADORES, REGRAS_PADRAO } from '@bi/shared';
import { ERRO_INTERNO, GerenciadorSalas, type SalaSalva } from '../src/salas';
import { motorFalso } from './motorFalso';

function novo(opcoes: { agora?: () => number } = {}) {
  const salvos: SalaSalva[] = [];
  const apagados: string[] = [];
  const g = new GerenciadorSalas({
    motor: motorFalso,
    salvar: (s) => salvos.push(s),
    apagar: (c) => apagados.push(c),
    urlSala: (c) => `http://192.168.0.10:3000/?sala=${c}`,
    ...opcoes,
  });
  return { g, salvos, apagados };
}

function salaCom2(opcoes: { agora?: () => number } = {}) {
  const ctx = novo(opcoes);
  const a = ctx.g.criarSala('João', 'joao');
  if (!a.ok) throw new Error(a.erro);
  const b = ctx.g.entrarSala(a.sala.codigo, 'Maria', 'viola');
  if (!b.ok) throw new Error(b.erro);
  return { ...ctx, sala: a.sala, anfitriao: a.jogador, segundo: b.jogador };
}

describe('partidas abertas', () => {
  it('a lista traz nomes, quem está conectado e há quanto tempo parou', () => {
    let agora = 1_000_000;
    const { g, sala } = salaCom2({ agora: () => agora });
    agora += 125_000;
    const [resumo] = g.listar();
    expect(resumo).toMatchObject({ codigo: sala.codigo, status: 'lobby', jogadores: 2, nomes: ['João', 'Maria'], telaPrincipal: false, paradaHa: 125 });
  });

  it('fechar a sala apaga da lista e do disco; código inexistente dá erro', () => {
    const { g, sala, anfitriao, apagados } = salaCom2();
    expect(g.fecharSala(sala.codigo.toLowerCase(), anfitriao.token).ok).toBe(true);
    expect(g.listar()).toEqual([]);
    expect(apagados).toContain(sala.codigo);
    expect(g.fecharSala(sala.codigo, anfitriao.token).ok).toBe(false);
  });

  it('só o anfitrião ou o admin fecham a sala, e a lista diz quem pode', () => {
    const { g, sala, anfitriao, segundo } = salaCom2();
    expect(g.listar(segundo.token)[0]).toMatchObject({ anfitriao: 'João', podeFechar: false });
    expect(g.listar(anfitriao.token)[0].podeFechar).toBe(true);
    expect(g.listar(undefined, true)[0].podeFechar).toBe(true);
    expect(g.fecharSala(sala.codigo, segundo.token).ok).toBe(false);
    expect(g.fecharSala(sala.codigo, undefined).ok).toBe(false);
    expect(g.listar()).toHaveLength(1);
    expect(g.fecharSala(sala.codigo, undefined, true).ok).toBe(true);
  });
});

describe('lobby', () => {
  it('cria sala com código de 4 letras, anfitrião, token forte e regras padrão', () => {
    const { g, salvos } = novo();
    const r = g.criarSala('  João  ', 'periquito');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.sala.codigo).toMatch(/^[A-Z]{4}$/);
    expect(r.sala.codigo).not.toMatch(/[IOLUV]/);
    expect(r.jogador.nome).toBe('João');
    expect(r.jogador.anfitriao).toBe(true);
    expect(r.jogador.cor).toBe(CORES_JOGADORES[0]);
    expect(r.jogador.token.length).toBeGreaterThanOrEqual(32);
    expect(r.jogador.id).not.toBe(r.jogador.token);
    expect(r.sala.regras).toEqual(REGRAS_PADRAO);
    expect(salvos).toHaveLength(1);
    const pub = g.publica(r.sala);
    expect(pub.url).toBe(`http://192.168.0.10:3000/?sala=${r.sala.codigo}`);
    expect(pub.telaPrincipalAtiva).toBe(false);
    expect(JSON.stringify(pub)).not.toContain(r.jogador.token);
  });

  it('valida nome e peão', () => {
    const { g } = novo();
    expect(g.criarSala('', 'joao').ok).toBe(false);
    expect(g.criarSala('x'.repeat(21), 'joao').ok).toBe(false);
    expect(g.criarSala('Ana', 'dragao').ok).toBe(false);
    expect(g.criarSala(42, 'joao').ok).toBe(false);
  });

  it('segundo jogador entra com cor por ordem e sem ser anfitrião; código aceita minúsculas', () => {
    const { g } = novo();
    const a = g.criarSala('João', 'joao');
    if (!a.ok) throw new Error();
    const b = g.entrarSala(a.sala.codigo.toLowerCase(), 'Maria', 'viola');
    expect(b.ok).toBe(true);
    if (!b.ok) return;
    expect(b.jogador.anfitriao).toBe(false);
    expect(b.jogador.cor).toBe(CORES_JOGADORES[1]);
    expect(b.jogador.token).not.toBe(a.jogador.token);
  });

  it('recusa peão repetido com mensagem clara', () => {
    const { g, sala } = salaCom2();
    const r = g.entrarSala(sala.codigo, 'Zé', 'joao');
    expect(r).toEqual({ ok: false, erro: expect.stringContaining('João') });
  });

  it('recusa sala inexistente e sala cheia', () => {
    const { g } = novo();
    expect(g.entrarSala('ZZZZ', 'A', 'viola').ok).toBe(false);
    const a = g.criarSala('P1', 'periquito');
    if (!a.ok) throw new Error();
    const peoes = ['alexandre_pires', 'murillo', 'joao', 'thais', 'viola'] as const;
    peoes.forEach((p, i) => expect(g.entrarSala(a.sala.codigo, `P${i + 2}`, p).ok).toBe(true));
    const r = g.entrarSala(a.sala.codigo, 'P7', 'viola');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erro).toContain('cheia');
  });

  it('trocar peão respeita peões ocupados', () => {
    const { g, sala, segundo } = salaCom2();
    expect(g.trocarPeao(sala.codigo, segundo.id, 'joao').ok).toBe(false);
    expect(g.trocarPeao(sala.codigo, segundo.id, 'murillo').ok).toBe(true);
    expect(segundo.peao).toBe('murillo');
    expect(g.trocarPeao(sala.codigo, segundo.id, 'murillo').ok).toBe(true);
  });

  it('só o anfitrião configura regras, com merge e validação de tipo', () => {
    const { g, sala, anfitriao, segundo } = salaCom2();
    expect(g.configurarRegras(sala.codigo, segundo.id, { incorporadora: false }).ok).toBe(false);
    expect(g.configurarRegras(sala.codigo, anfitriao.id, { incorporadora: false, chaveEstranha: 1 }).ok).toBe(true);
    expect(g.configurarRegras(sala.codigo, anfitriao.id, { segundosTurno: 90 }).ok).toBe(true);
    expect(sala.regras).toEqual({ ...REGRAS_PADRAO, incorporadora: false, segundosTurno: 90 });
    expect(g.configurarRegras(sala.codigo, anfitriao.id, { incorporadora: 'sim' }).ok).toBe(false);
    expect(g.configurarRegras(sala.codigo, anfitriao.id, { dinheiroInicial: -5 }).ok).toBe(false);
    expect(g.configurarRegras(sala.codigo, anfitriao.id, null).ok).toBe(false);
  });

  it('só o anfitrião inicia, com pelo menos 2 jogadores', () => {
    const { g } = novo();
    const a = g.criarSala('João', 'joao');
    if (!a.ok) throw new Error();
    expect(g.iniciarPartida(a.sala.codigo, a.jogador.id).ok).toBe(false);
    const b = g.entrarSala(a.sala.codigo, 'Maria', 'viola');
    if (!b.ok) throw new Error();
    expect(g.iniciarPartida(a.sala.codigo, b.jogador.id).ok).toBe(false);
    const r = g.iniciarPartida(a.sala.codigo, a.jogador.id);
    expect(r.ok).toBe(true);
    expect(a.sala.status).toBe('jogo');
    expect(a.sala.estado?.jogadores.map((j) => j.id)).toEqual([a.jogador.id, b.jogador.id]);
    // Depois de começar: ninguém entra, regras e peões travados.
    expect(g.entrarSala(a.sala.codigo, 'Zé', 'periquito').ok).toBe(false);
    expect(g.configurarRegras(a.sala.codigo, a.jogador.id, { incorporadora: false }).ok).toBe(false);
    expect(g.trocarPeao(a.sala.codigo, a.jogador.id, 'periquito').ok).toBe(false);
  });

  it('sair no lobby remove, passa o anfitrião adiante e apaga a sala vazia', () => {
    const { g, sala, anfitriao, segundo, apagados } = salaCom2();
    const r = g.sairSala(sala.codigo, anfitriao.id);
    expect(r).toEqual({ ok: true, removido: true, salaApagada: false });
    expect(segundo.anfitriao).toBe(true);
    expect(segundo.cor).toBe(CORES_JOGADORES[0]);
    expect(g.sairSala(sala.codigo, segundo.id)).toEqual({ ok: true, removido: true, salaApagada: true });
    expect(g.obter(sala.codigo)).toBeUndefined();
    expect(apagados).toEqual([sala.codigo]);
  });

  it('sair durante a partida só desconecta', () => {
    const { g, sala, anfitriao } = salaCom2();
    g.iniciarPartida(sala.codigo, anfitriao.id);
    expect(g.sairSala(sala.codigo, anfitriao.id)).toEqual({ ok: true, removido: false, salaApagada: false });
    expect(sala.jogadores).toHaveLength(2);
    expect(anfitriao.conectado).toBe(false);
  });
});

describe('reconexão e telas', () => {
  it('encontra o jogador pelo token e recusa token errado', () => {
    const { g, sala, segundo } = salaCom2();
    const r = g.porToken(sala.codigo.toLowerCase(), segundo.token);
    expect(r.ok && r.jogador.id).toBe(segundo.id);
    expect(g.porToken(sala.codigo, 'token-falso').ok).toBe(false);
    expect(g.porToken(sala.codigo, undefined).ok).toBe(false);
  });

  it('marca conexão e avisa quando a tela principal liga e desliga', () => {
    const { g, sala, segundo } = salaCom2();
    expect(g.marcarConexao(sala, segundo.id, false)).toBe(true);
    expect(g.marcarConexao(sala, segundo.id, false)).toBe(false);
    expect(segundo.desconectadoEm).not.toBeNull();
    expect(g.marcarConexao(sala, segundo.id, true)).toBe(true);
    expect(segundo.reconectadoEm).not.toBeNull();

    expect(g.mudarTelas(sala, 1)).toBe(true);
    expect(g.publica(sala).telaPrincipalAtiva).toBe(true);
    expect(g.mudarTelas(sala, 1)).toBe(false);
    expect(g.mudarTelas(sala, -1)).toBe(false);
    expect(g.mudarTelas(sala, -1)).toBe(true);
    expect(g.publica(sala).telaPrincipalAtiva).toBe(false);
  });
});

describe('partida', () => {
  it('aplica a ação com o jogador do socket, nunca o que o cliente mandou', () => {
    const { g, sala, anfitriao, segundo } = salaCom2();
    g.iniciarPartida(sala.codigo, anfitriao.id);
    const r = g.aplicarAcaoJogador(sala.codigo, anfitriao.id, { tipo: 'rolar', jogador: segundo.id });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.eventos).toEqual([{ tipo: 'mensagem', texto: `${anfitriao.id}:rolar` }]);
    expect(sala.estado?.versao).toBe(1);
  });

  it('recusa ação de sistema, ação malformada, erro do motor e partida não iniciada', () => {
    const { g, sala, anfitriao } = salaCom2();
    expect(g.aplicarAcaoJogador(sala.codigo, anfitriao.id, { tipo: 'rolar' }).ok).toBe(false);
    g.iniciarPartida(sala.codigo, anfitriao.id);
    expect(g.aplicarAcaoJogador(sala.codigo, anfitriao.id, { tipo: 'tempo_esgotado' }).ok).toBe(false);
    expect(g.aplicarAcaoJogador(sala.codigo, anfitriao.id, 'rolar').ok).toBe(false);
    expect(g.aplicarAcaoJogador(sala.codigo, anfitriao.id, null).ok).toBe(false);
    expect(g.aplicarAcaoJogador(sala.codigo, 'intruso', { tipo: 'rolar' }).ok).toBe(false);
    expect(g.aplicarAcaoJogador(sala.codigo, anfitriao.id, { tipo: 'comprar' })).toEqual({
      ok: false,
      erro: 'Não há nada para comprar.',
    });
    expect(sala.estado?.versao).toBe(0);
  });

  it('marca a sala como terminada quando o motor chega ao fim', () => {
    const { g, sala, anfitriao } = salaCom2();
    g.iniciarPartida(sala.codigo, anfitriao.id);
    g.aplicarAcaoJogador(sala.codigo, anfitriao.id, { tipo: 'declarar_falencia' });
    expect(sala.status).toBe('fim');
    expect(sala.terminadaEm).not.toBeNull();
  });

  it('o pacote do jogador tem só o privado dele e nunca o baralho', () => {
    const { g, sala, anfitriao, segundo } = salaCom2();
    g.iniciarPartida(sala.codigo, anfitriao.id);
    const p = g.pacote(sala, anfitriao.id);
    const texto = JSON.stringify(p);
    expect(texto).not.toContain('SEGREDO');
    expect(texto).toContain(`carta-de-${anfitriao.id}`);
    expect(texto).not.toContain(`carta-de-${segundo.id}`);
    const tela = g.pacote(sala, null);
    expect(tela?.privado).toBeUndefined();
    expect(JSON.stringify(tela)).not.toContain('carta-de-');
  });

  it('erro inesperado do motor vai para o log e o jogador recebe uma mensagem genérica', () => {
    const { g, sala, anfitriao } = salaCom2();
    g.iniciarPartida(sala.codigo, anfitriao.id);
    const quebrado = new GerenciadorSalas({
      motor: { ...motorFalso, aplicarAcao: () => { throw new Error('detalhe interno secreto'); } },
    });
    quebrado.carregar([JSON.parse(JSON.stringify(g.paraSalvar(sala)))]);
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = quebrado.aplicarAcaoJogador(sala.codigo, anfitriao.id, { tipo: 'rolar' });
    expect(r).toEqual({ ok: false, erro: ERRO_INTERNO });
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });

  it('o responsável pelo cronômetro é o devedor numa dívida, senão o jogador da vez', () => {
    const { g, sala, anfitriao, segundo } = salaCom2();
    g.iniciarPartida(sala.codigo, anfitriao.id);
    expect(g.responsavelAgora(sala)?.id).toBe(anfitriao.id);
    sala.estado = { ...sala.estado!, divida: { devedor: segundo.id, credores: [], motivo: 'teste' } };
    expect(g.responsavelAgora(sala)?.id).toBe(segundo.id);
  });

  it('a fila executa as operações da mesma sala em ordem', async () => {
    const { g } = novo();
    const ordem: number[] = [];
    const lenta = g.executar('ABCD', async () => {
      await new Promise((r) => setTimeout(r, 20));
      ordem.push(1);
    });
    const rapida = g.executar('ABCD', () => ordem.push(2));
    await Promise.all([lenta, rapida]);
    expect(ordem).toEqual([1, 2]);
  });
});

describe('salvamento e limpeza', () => {
  it('o formato salvo tem tokens e estado completo e volta igual ao carregar (todos desconectados)', () => {
    const { g, sala, anfitriao, salvos } = salaCom2();
    g.iniciarPartida(sala.codigo, anfitriao.id);
    const salvo = salvos[salvos.length - 1];
    expect(salvo.jogadores[0].token).toBe(anfitriao.token);
    expect(salvo.estado?.baralho).toEqual(['SEGREDO-1', 'SEGREDO-2']);
    expect(salvo.status).toBe('jogo');

    const outro = new GerenciadorSalas({ motor: motorFalso });
    expect(outro.carregar([JSON.parse(JSON.stringify(salvo))])).toBe(1);
    const recarregada = outro.obter(sala.codigo)!;
    expect(recarregada.estado).toEqual(sala.estado);
    expect(recarregada.jogadores.every((j) => !j.conectado)).toBe(true);
    expect(outro.porToken(sala.codigo, anfitriao.token).ok).toBe(true);
  });

  it('com todos desconectados a partida pausa, e ao voltar o relógio anda pelo tempo parado', () => {
    let agora = 1_000_000;
    const H = 60 * 60 * 1000;
    const { g, sala, anfitriao, segundo, salvos } = salaCom2({ agora: () => agora });
    g.iniciarPartida(sala.codigo, anfitriao.id);
    const { inicio, prazoTurno } = sala.estado!;

    agora += 10_000;
    g.marcarConexao(sala, anfitriao.id, false);
    expect(sala.pausadaEm).toBeNull();
    g.marcarConexao(sala, segundo.id, false);
    expect(sala.pausadaEm).toBe(agora);
    expect(salvos[salvos.length - 1].pausadaEm).toBe(agora);

    agora += 5 * H;
    g.marcarConexao(sala, segundo.id, true);
    expect(sala.pausadaEm).toBeNull();
    expect(sala.estado!.inicio).toBe(inicio + 5 * H);
    expect(sala.estado!.prazoTurno).toBe(prazoTurno! + 5 * H);
    expect(salvos[salvos.length - 1].estado?.inicio).toBe(inicio + 5 * H);
  });

  it('servidor reinicia horas depois: todos desconectados desde o carregamento e a partida não perde o tempo parado', () => {
    let agora = 1_000_000;
    const H = 60 * 60 * 1000;
    const { g, sala, anfitriao, salvos } = salaCom2({ agora: () => agora });
    g.iniciarPartida(sala.codigo, anfitriao.id);
    agora += 60_000;
    g.aplicarAcaoJogador(sala.codigo, anfitriao.id, { tipo: 'rolar' });
    const salvo = JSON.parse(JSON.stringify(salvos[salvos.length - 1])) as SalaSalva;
    const { inicio, prazoTurno } = salvo.estado!;

    // O servidor caiu com os dois conectados (nada de pausa no save) e volta 8 horas depois.
    agora += 8 * H;
    const outro = new GerenciadorSalas({ motor: motorFalso, agora: () => agora });
    outro.carregar([salvo]);
    const recarregada = outro.obter(sala.codigo)!;
    expect(recarregada.jogadores.every((j) => !j.conectado && j.desconectadoEm === agora)).toBe(true);
    expect(recarregada.pausadaEm).toBe(salvo.ultimaAtividade);

    agora += 30_000;
    outro.marcarConexao(recarregada, anfitriao.id, true);
    const parado = agora - salvo.ultimaAtividade;
    expect(recarregada.estado!.inicio).toBe(inicio + parado);
    expect(recarregada.estado!.prazoTurno).toBe(prazoTurno! + parado);
    expect(agora - recarregada.estado!.inicio).toBeLessThan(2 * 60_000);
    expect(recarregada.estado!.prazoTurno!).toBeGreaterThan(agora);
  });

  it('ignora código inválido ao carregar', () => {
    const g = new GerenciadorSalas({ motor: motorFalso });
    const lixo = { formato: 1, codigo: '../X', status: 'lobby', jogadores: [], regras: REGRAS_PADRAO, estado: null, criadaEm: 0, ultimaAtividade: 0, terminadaEm: null } as const;
    expect(g.carregar([lixo as unknown as SalaSalva])).toBe(0);
  });

  it('apaga lobby abandonado e partida terminada antiga, mas não salas com gente', () => {
    let agora = 1_000_000;
    const { g, apagados } = novo({ agora: () => agora });
    const lobby = g.criarSala('A', 'joao');
    const ativa = g.criarSala('B', 'joao');
    if (!lobby.ok || !ativa.ok) throw new Error();
    g.marcarConexao(lobby.sala, lobby.jogador.id, false);
    agora += 7 * 60 * 60 * 1000;
    expect(g.limpar()).toEqual([lobby.sala.codigo]);
    expect(apagados).toEqual([lobby.sala.codigo]);
    expect(g.obter(ativa.sala.codigo)).toBeDefined();
  });
});
