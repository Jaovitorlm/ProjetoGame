// Tutorial "Como jogar": as regras principais, cada passo com um print do jogo e marcações numeradas.
// Abre sozinho na primeira visita do aparelho e pelo botão "Como jogar" (tela inicial e menu da partida).
// Os prints (`public/tutorial/`) e as caixas das marcações (`tutorialMarcas.json`) saem juntos de
// `assets/ferramentas/prints-tutorial.py`, que mede cada elemento na própria página: rode de novo se a interface mudar.
// Os textos seguem as regras padrão (`REGRAS_PADRAO`); se uma regra mudar, atualize o passo dela.
import { gravarLocal, lerLocal } from './conexao.svelte';
import CAIXAS from './tutorialMarcas.json';

const CHAVE_VISTO = 'bi.tutorialVisto';

/** Retângulo em % da tela do print: [esquerda, topo, largura, altura]. */
export type Area = [number, number, number, number];

export interface Marca {
  area: Area;
  texto: string;
}

export interface PassoTutorial {
  titulo: string;
  imagem: string;
  intro: string;
  /** Cada marcação vira um número na imagem e um item da lista, na mesma ordem. */
  marcas: Marca[];
  /** Regras sem lugar na imagem. */
  dicas?: string[];
}

type Print = keyof typeof CAIXAS;

function passo<P extends Print>(
  print: P,
  titulo: string,
  intro: string,
  marcas: [keyof (typeof CAIXAS)[P], string][],
  dicas?: string[],
): PassoTutorial {
  const caixas = CAIXAS[print] as Record<string, number[]>;
  return {
    titulo,
    imagem: `/tutorial/${print}.webp`,
    intro,
    marcas: marcas.map(([id, texto]) => ({ area: caixas[id as string] as Area, texto })),
    dicas,
  };
}

export const PASSOS: PassoTutorial[] = [
  passo('sala', 'Monte a sala', 'Cada um joga no próprio celular. Quem cria a sala chama a turma.', [
    ['codigo', 'Mande o código ou o QR para a turma entrar.'],
    ['bot', 'Sem ninguém por perto? Adicione bots e jogue contra o computador. Dá para misturar gente e bots.'],
    ['comecar', 'Quem criou a sala começa a partida.'],
  ]),
  passo('regras', 'Regras da partida', 'Antes de começar, quem criou a sala pode mudar as regras. Já vem tudo pronto.', [
    ['tempo', 'Fim por tempo: a partida acaba depois desse tempo.'],
    ['incorporadora', 'Incorporadora: com 2 casas de uma cor de 3, você compra a terceira do adversário por 2x o preço, uma vez por partida.'],
    ['falencia', 'Acaba na primeira falência: quando alguém falir, a partida acaba.'],
  ], ['🏆 No fim, vence o maior patrimônio: dinheiro, casas e construções.']),
  passo('mesa', 'Sua vez', 'Role os dados e o peão anda sozinho.', [
    ['rolar', 'Rolar dados. Depois, o mesmo botão encerra a vez.'],
    ['dinheiro', 'Seu dinheiro. Passou pelo Marco Zero, ganha R$ 200.'],
    ['estacao', 'A estação de agora. Ela muda as regras (veja mais à frente).'],
  ], ['👆 Toque numa casa do tabuleiro para ver a carta dela.']),
  passo('compra', 'Comprar', 'Caiu numa casa sem dono? A carta dela abre sozinha.', [
    ['carta', 'A carta da casa. Arraste para o lado para ver os aluguéis.'],
    ['comprar', 'Comprar: quem cair aqui depois paga aluguel para você.'],
    ['nao', 'Não comprar: a casa continua sem dono.'],
  ], ['🧩 Juntou todas as casas da mesma cor? O aluguel dobra enquanto elas estiverem sem construção.']),
  passo('construir', 'Construir', 'Só dá para construir quando você cai numa casa sua.', [
    ['licenca', 'Cada vez que cai, constrói até 2 vezes nas suas casas daquela cor.'],
    ['construir', 'Construir: cada toque põe uma casa.'],
  ], [
    '⚖️ É por igual: suas casas da cor precisam ter a mesma quantidade antes de uma ganhar a próxima.',
    '🏢 Depois de 3 casas vem o condomínio, o aluguel mais alto do jogo.',
  ]),
  passo('roleta', 'Estações do ano', 'Caiu na Previsão do Tempo? A roleta gira e muda as regras.', [
    ['roleta', 'A estação nova e o que ela muda: umas casas cobram o dobro, outras metade, outras nada.'],
    ['estacao', 'A estação fica aqui em cima. Toque para reler.'],
  ], [
    '🏷️ Selos em cima das casas mostram o efeito ("x2", "½", "R$ 0").',
    '💾 A partida fica salva sozinha: dá para sair e continuar depois.',
  ]),
];

class Tutorial {
  aberto = $state(false);

  /** Primeira visita deste aparelho: nunca viu o tutorial e nunca entrou numa partida por aqui. */
  abrirNaPrimeiraVisita(jaJogouAqui: boolean): void {
    if (lerLocal(CHAVE_VISTO) || jaJogouAqui) return;
    this.aberto = true;
  }

  abrir(): void {
    this.aberto = true;
  }

  fechar(): void {
    this.aberto = false;
    gravarLocal(CHAVE_VISTO, '1');
  }
}

export const tutorial = new Tutorial();
