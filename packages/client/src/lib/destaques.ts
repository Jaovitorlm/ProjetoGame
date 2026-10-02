// Avisos dos acontecimentos: o que merece um cartão grande na tela, o que vira um aviso pequeno e o que fica só no histórico.
// Puro (sem rede nem tela): o texto muda conforme quem está olhando (eu, outro jogador ou a tela principal).
import { TABULEIRO, formatarReais, type Evento, type JogadorId } from '@bi/shared';

export type TomDoDestaque = 'bom' | 'ruim' | 'neutro';

export interface Destaque {
  icone: string;
  titulo: string;
  texto: string;
  /** Explicação curta da regra, para quem nunca viu o que aconteceu. */
  detalhe?: string;
  tom: TomDoDestaque;
  /** Quanto tempo o cartão fica na tela (toque para dispensar antes). */
  duracaoMs: number;
  /** Tocar no cartão abre este painel. */
  abre?: 'negociar';
}

export type AvisoDoEvento =
  | { nivel: 'grande'; destaque: Destaque }
  | { nivel: 'pequeno'; texto: string; tipo: 'info' | 'ok' };

export interface QuemOlha {
  /** null na tela principal: ninguém é "você", os textos ficam na terceira pessoa. */
  meuId: JogadorId | null;
  nome: (id: JogadorId) => string;
}

const DURACAO_PADRAO = 3800;
/** Recebimento a partir deste valor ganha cartão grande (Camaru, prêmios); abaixo disso é aviso pequeno. */
const RECEBIMENTO_GRANDE = 200;

const nomeDaCasa = (pos: number): string => TABULEIRO[pos].nome;

function iconeDoPagamento(motivo: string): string {
  if (motivo.startsWith('Aluguel')) return '🏠';
  if (motivo.includes('IPTU')) return '🧾';
  return '💸';
}

/** Início do texto: "Você" para quem olha, o nome para os outros. */
function sujeito(q: QuemOlha, id: JogadorId): string {
  return id === q.meuId ? 'Você' : q.nome(id);
}

export function avisoDoEvento(ev: Evento, q: QuemOlha): AvisoDoEvento | null {
  const grande = (d: Omit<Destaque, 'duracaoMs'> & { duracaoMs?: number }): AvisoDoEvento => ({
    nivel: 'grande',
    destaque: { duracaoMs: DURACAO_PADRAO, ...d },
  });
  const eu = q.meuId;

  switch (ev.tipo) {
    case 'incorporou': {
      const casa = nomeDaCasa(ev.pos);
      const valor = formatarReais(ev.valor);
      const euTomei = ev.jogador === eu;
      const tomaram = ev.de === eu;
      return grande({
        icone: '🏢',
        titulo: 'Incorporadora!',
        texto: euTomei
          ? `Você comprou ${casa} de ${q.nome(ev.de)} à força por ${valor}.`
          : tomaram
            ? `${q.nome(ev.jogador)} comprou ${casa} de você à força por ${valor}.`
            : `${q.nome(ev.jogador)} comprou ${casa} de ${q.nome(ev.de)} à força por ${valor}.`,
        detalhe: 'Regra da Incorporadora: com 2 dos 3 lotes de um grupo, dá para comprar o terceiro do adversário por 2 vezes o preço. Vale uma vez por partida.',
        tom: euTomei ? 'bom' : tomaram ? 'ruim' : 'neutro',
        duracaoMs: 6500,
      });
    }
    case 'pagou': {
      const valor = formatarReais(ev.valor);
      const destino = ev.para ? ` para ${ev.para === eu ? 'você' : q.nome(ev.para)}` : ' ao banco';
      if (ev.de === eu) {
        return grande({ icone: iconeDoPagamento(ev.motivo), titulo: `Você pagou ${valor}`, texto: `${ev.motivo}${destino}.`, tom: 'ruim' });
      }
      if (ev.para === eu) {
        return grande({ icone: '💰', titulo: `Você recebeu ${valor}`, texto: `${q.nome(ev.de)} pagou: ${ev.motivo}.`, tom: 'bom' });
      }
      if (eu === null) {
        return grande({ icone: iconeDoPagamento(ev.motivo), titulo: `${q.nome(ev.de)} pagou ${valor}`, texto: `${ev.motivo}${destino}.`, tom: 'neutro' });
      }
      return null;
    }
    case 'recebeu': {
      if (ev.jogador !== eu && eu !== null) return null;
      const valor = formatarReais(ev.valor);
      if (ev.valor >= RECEBIMENTO_GRANDE) {
        return grande({
          icone: '🎉',
          titulo: `${sujeito(q, ev.jogador)} recebeu ${valor}`,
          texto: `${ev.motivo}.`,
          tom: ev.jogador === eu ? 'bom' : 'neutro',
        });
      }
      return ev.jogador === eu ? { nivel: 'pequeno', texto: `Você recebeu ${valor}: ${ev.motivo}.`, tipo: 'ok' } : null;
    }
    case 'passou_inicio':
      return ev.jogador === eu ? { nivel: 'pequeno', texto: `Honorários: você recebeu ${formatarReais(ev.valor)}.`, tipo: 'ok' } : null;
    case 'cadeia_entrou':
      return grande({
        icone: '🚓',
        titulo: ev.jogador === eu ? 'Você foi para a Cadeia!' : `${q.nome(ev.jogador)} foi para a Cadeia!`,
        texto: ev.jogador === eu ? 'Saia tirando dupla, pagando R$ 50 ou usando o Habeas Corpus.' : 'Sem passar pelo Marco Zero.',
        tom: ev.jogador === eu ? 'ruim' : 'neutro',
      });
    case 'cadeia_saiu':
      return { nivel: 'pequeno', texto: `${sujeito(q, ev.jogador)} saiu da Cadeia.`, tipo: ev.jogador === eu ? 'ok' : 'info' };
    case 'falencia': {
      const credor = ev.credor ? q.nome(ev.credor) : 'o banco';
      const euFali = ev.jogador === eu;
      return grande({
        icone: '💥',
        titulo: euFali ? 'Você faliu!' : `${q.nome(ev.jogador)} faliu!`,
        texto: ev.credor === eu ? 'As posses dele agora são suas.' : `As posses vão para ${credor}.`,
        tom: euFali ? 'ruim' : ev.credor === eu ? 'bom' : 'neutro',
        duracaoMs: 5500,
      });
    }
    case 'construiu':
      if (ev.construcoes < 5) return null;
      return grande({
        icone: '🏙️',
        titulo: 'Condomínio!',
        texto: `${sujeito(q, ev.jogador)} construiu um condomínio em ${nomeDaCasa(ev.pos)}.`,
        tom: ev.jogador === eu ? 'bom' : 'neutro',
      });
    case 'comprou':
      return {
        nivel: 'pequeno',
        texto: `${sujeito(q, ev.jogador)} comprou ${nomeDaCasa(ev.pos)} por ${formatarReais(ev.preco)}.`,
        tipo: ev.jogador === eu ? 'ok' : 'info',
      };
    case 'troca_proposta':
      if (ev.proposta.para !== eu) return null;
      return grande({
        icone: '🤝',
        titulo: 'Proposta de troca!',
        texto: `${q.nome(ev.proposta.de)} quer negociar com você. Toque para ver.`,
        tom: 'neutro',
        duracaoMs: 6000,
        abre: 'negociar',
      });
    case 'perdeu_vez':
      return ev.jogador === eu ? { nivel: 'pequeno', texto: 'Você perde a próxima jogada.', tipo: 'info' } : null;
    default:
      return null;
  }
}

/** Quanto a mesa 3D leva para animar o evento (estimativa, para o aviso chegar na hora certa). */
export function duracaoDaAnimacao(ev: Evento): number {
  switch (ev.tipo) {
    case 'dados':
      return 1300;
    case 'moveu':
      return ev.direto ? 600 : Math.min(ev.passos, 12) * 250;
    case 'roleta':
      return 4950;
    case 'carta':
      return 1950;
    case 'cadeia_entrou':
      return 1000;
    case 'pagou':
    case 'recebeu':
    case 'passou_inicio':
    case 'comprou':
      return 1600;
    case 'incorporou':
    case 'construiu':
      return 600;
    default:
      return 0;
  }
}
