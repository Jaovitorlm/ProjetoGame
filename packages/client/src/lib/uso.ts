// Contas da aba "Uso do jogo" do admin, a partir das fichas de partida e das entradas que o servidor guarda.
import type { FichaDaPartida, MetricasAdmin } from '@bi/shared';

export interface UsoDePessoa {
  nome: string;
  partidas: number;
  comGente: number;
  minutos: number;
  vitorias: number;
  ultimaVez: number;
}

export interface ResumoDeUso {
  /** Partidas que começaram (saíram do lobby). */
  partidas: number;
  /** Com 2 ou mais pessoas de verdade. */
  comGente: number;
  /** Uma pessoa contra bots. */
  contraBots: number;
  terminadas: number;
  /** Salas criadas que nunca saíram do lobby. */
  soLobby: number;
  minutos: number;
  aparelhos: number;
  pessoas: UsoDePessoa[];
  fichas: FichaDaPartida[];
}

export const pessoasDa = (f: FichaDaPartida) => f.jogadores.filter((j) => !j.bot);

/** O mesmo nome com maiúscula, acento ou espaço diferente conta como a mesma pessoa. */
function chaveDoNome(nome: string): string {
  return nome.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
}

/** `desde`: só o que aconteceu a partir desse momento (ms); 0 para tudo. */
export function resumirUso(m: MetricasAdmin, desde: number): ResumoDeUso {
  const fichas = m.partidas.filter((f) => f.ultimaAtividade >= desde);
  const iniciadas = fichas.filter((f) => f.iniciadaEm !== null);
  const pessoas = new Map<string, UsoDePessoa>();
  for (const f of iniciadas) {
    const gente = pessoasDa(f);
    for (const j of gente) {
      const chave = chaveDoNome(j.nome);
      const p = pessoas.get(chave) ?? { nome: j.nome, partidas: 0, comGente: 0, minutos: 0, vitorias: 0, ultimaVez: 0 };
      p.partidas++;
      if (gente.length >= 2) p.comGente++;
      p.minutos += f.minutosJogados;
      if (f.vencedor === j.nome) p.vitorias++;
      p.ultimaVez = Math.max(p.ultimaVez, f.ultimaAtividade);
      pessoas.set(chave, p);
    }
  }
  return {
    partidas: iniciadas.length,
    comGente: iniciadas.filter((f) => pessoasDa(f).length >= 2).length,
    contraBots: iniciadas.filter((f) => pessoasDa(f).length === 1).length,
    terminadas: iniciadas.filter((f) => f.terminadaEm !== null).length,
    soLobby: fichas.length - iniciadas.length,
    minutos: iniciadas.reduce((soma, f) => soma + f.minutosJogados, 0),
    aparelhos: m.entradas.filter((e) => e.em >= desde).length,
    pessoas: [...pessoas.values()].sort((a, b) => b.ultimaVez - a.ultimaVez),
    fichas,
  };
}

/** "0 min", "45 min", "2 h" ou "1 h 20 min". */
export function formatarMinutos(minutos: number): string {
  if (minutos < 60) return `${minutos} min`;
  const h = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return resto ? `${h} h ${resto} min` : `${h} h`;
}

const SUMIU: Record<NonNullable<FichaDaPartida['sumiu']>, string> = {
  fechada_pelo_anfitriao: 'fechada por quem criou',
  fechada_pelo_admin: 'fechada pelo admin',
  esvaziada: 'todos saíram do lobby',
  limpeza: 'apagada por estar parada',
};

/** Uma linha dizendo em que pé a partida está ou como acabou. */
export function situacaoDaFicha(f: FichaDaPartida): string {
  if (f.terminadaEm !== null) {
    const vencedor = f.vencedor ? `${f.vencedor} venceu. ` : '';
    return `Terminou. ${vencedor}${f.motivoFim ?? ''}`.trim();
  }
  if (f.iniciadaEm === null) return f.sumiu ? `Ficou no lobby (${SUMIU[f.sumiu]}).` : 'No lobby.';
  return f.sumiu ? `Largada no meio (${SUMIU[f.sumiu]}).` : 'Em andamento.';
}
