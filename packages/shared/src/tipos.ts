// Contrato de tipos do jogo. Servidor, cliente e motor de regras dependem daqui.
// Mudanças neste arquivo afetam os três pacotes: atualize todos juntos.

// Tabuleiro

export type TipoCasa =
  | 'inicio'
  | 'propriedade'
  | 'transporte'
  | 'servico'
  | 'sorte_reves'
  | 'previsao_tempo'
  | 'imposto'
  | 'receba'
  | 'cadeia'
  | 'parada_livre'
  | 'va_para_cadeia';

export type Grupo =
  | 'marrom'
  | 'azul_claro'
  | 'rosa'
  | 'laranja'
  | 'vermelho'
  | 'amarelo'
  | 'verde'
  | 'azul_escuro';

export interface Casa {
  pos: number;
  nome: string;
  tipo: TipoCasa;
  grupo?: Grupo;
  /** Preço de compra (propriedade, transporte, serviço). */
  preco?: number;
  /** [sem casa, 1, 2, 3, 4 casas, condomínio] (só propriedade). */
  alugueis?: [number, number, number, number, number, number];
  /** Custo de cada casa/condomínio (só propriedade). */
  construcao?: number;
  /** Valor da hipoteca (metade do preço). */
  hipoteca?: number;
  /** Valor a receber/pagar (inicio, imposto, receba). */
  valor?: number;
  texto?: string;
  /** Nome curto para as casas pequenas do tabuleiro no celular. */
  curto?: string;
  /** Ícone das casas sem grupo de cor (cantos, cartas, companhias). */
  icone?: string;
}

// Cartas

export type EfeitoCarta =
  | { tipo: 'receber'; valor: number }
  | { tipo: 'pagar'; valor: number }
  | { tipo: 'avancar'; ate: number; desconto?: number }
  | { tipo: 'voltar'; casas: number }
  | { tipo: 'todos_recebem'; valor: number }
  | { tipo: 'pagar_cada_jogador'; valor: number }
  | { tipo: 'pagar_por_construcao'; casa: number; condominio: number }
  | { tipo: 'habeas_corpus' }
  | { tipo: 'perder_vez' };

export interface Carta {
  id: string;
  tipo: 'sorte' | 'reves';
  texto: string;
  efeito: EfeitoCarta;
}

// Estações

/** `normal` é o dia sem nada especial: a partida começa nele e a roleta pode devolver o jogo a ele. */
export type Estacao = 'normal' | 'seco' | 'chuvas' | 'camaru' | 'aulas';

// Regras configuráveis

export interface Regras {
  /** 1. Cada jogador recebe 3 propriedades sorteadas no início, pagas pelo preço de tabela. */
  propriedadesIniciais: boolean;
  /** 2. Construção por igual dentro do grupo. */
  construcaoPorIgual: boolean;
  /** 3. Aluguel em dobro para grupo completo sem casas. */
  aluguelDobroGrupoCompleto: boolean;
  /** 4. Condomínio depois de 3 casas (em vez de 4). */
  condominioCom3Casas: boolean;
  /** 5. Incorporadora: compra forçada do 3º lote por 2x o preço, uma vez por partida por jogador. */
  incorporadora: boolean;
  /** 6a. Fim por tempo. 0 = desligado. */
  minutosLimite: number;
  /** 6b. Fim na primeira falência (vence o maior patrimônio). */
  fimNaPrimeiraFalencia: boolean;
  dinheiroInicial: number;
  /** Honorários de quem passa pelo Marco Zero. */
  honorarios: number;
  /** Honorários de quem para exatamente no Marco Zero (um pouco mais que passar). */
  honorariosAoParar: number;
  /** Cronômetro de turno em segundos. 0 = desligado. */
  segundosTurno: number;
}

export const REGRAS_PADRAO: Regras = {
  propriedadesIniciais: true,
  construcaoPorIgual: true,
  aluguelDobroGrupoCompleto: true,
  condominioCom3Casas: true,
  incorporadora: true,
  minutosLimite: 60,
  fimNaPrimeiraFalencia: true,
  dinheiroInicial: 1500,
  honorarios: 200,
  honorariosAoParar: 250,
  segundosTurno: 120,
};

// Peões

export type PeaoFixo =
  | 'periquito'
  | 'alexandre_pires'
  | 'viola'
  | 'joao'
  | 'esposa'
  | 'amiga_esquerda'
  | 'amigo_centro'
  | 'amigo_segundo'
  | 'murillo'
  | 'thais'
  | 'raposao';

/** Peão criado a partir da foto de um jogador e aprovado pelo admin. O id é sorteado pelo servidor. */
export type PeaoExtra = `extra_${string}`;

export type Peao = PeaoFixo | PeaoExtra;

export interface InfoPeao {
  nome: string;
  emoji: string;
  descricao: string;
}

// Estado

export type JogadorId = string;

export interface Jogador {
  id: JogadorId;
  nome: string;
  peao: Peao;
  /** Cor de destaque na interface (hex). */
  cor: string;
  dinheiro: number;
  pos: number;
  naCadeia: boolean;
  /** Tentativas de tirar dupla na Cadeia (0 a 3). */
  tentativasCadeia: number;
  /** Quantas vezes seguidas vai perder a vez (cartas "perca a próxima jogada"). */
  perderVezes: number;
  duplasSeguidas: number;
  incorporadoraUsada: boolean;
  falido: boolean;
}

/** Posse de uma casa comprável (propriedade, transporte, serviço). */
export interface Posse {
  dono: JogadorId | null;
  /** 0 a 4 casas; 5 = condomínio. Sempre 0 para transporte/serviço. */
  construcoes: number;
  hipotecada: boolean;
}

/** Licença de construir: quem cai numa propriedade sua pode construir até `restantes` níveis nas suas casas desse grupo, nesta vez. */
export interface ConstrucaoLiberada {
  grupo: Grupo;
  restantes: number;
}

export interface Divida {
  devedor: JogadorId;
  /** Lista de credores (null = banco). */
  credores: { para: JogadorId | null; valor: number }[];
  /** O que fazer depois de pagar: continuar a vez normalmente. */
  motivo: string;
}

export interface OfertaTroca {
  dinheiro: number;
  /** Posições das casas oferecidas. */
  posses: number[];
  /** Quantidade de cartas Habeas Corpus oferecidas. */
  habeasCorpus: number;
}

export interface PropostaTroca {
  id: string;
  de: JogadorId;
  para: JogadorId;
  /** O que `de` entrega. */
  oferece: OfertaTroca;
  /** O que `de` quer receber de `para`. */
  pede: OfertaTroca;
}

export type Fase =
  /** Vez de `vez`: pode rolar (ou pagar fiança / usar Habeas Corpus se preso), construir, hipotecar, negociar. */
  | 'rolar'
  /** Caiu numa casa sem dono: comprar ou recusar (recusar deixa a casa sem dono). */
  | 'decisao_compra'
  /** Alguém deve mais do que tem (`divida`): vender, hipotecar, negociar, pagar ou declarar falência. */
  | 'divida'
  /** Já rolou e resolveu a casa: pode construir, hipotecar, negociar e encerrar a vez. */
  | 'pos_rolagem'
  | 'fim';

export interface EstadoJogo {
  id: string;
  /** Incrementa a cada ação aplicada. */
  versao: number;
  regras: Regras;
  jogadores: Jogador[];
  /** Índice em `jogadores` de quem é a vez. */
  vez: number;
  fase: Fase;
  estacao: Estacao;
  /**
   * Hora do servidor (ms) em que a música da estação atual entra: o fim da roleta na linha do tempo oficial.
   * Todos os aparelhos tocam a música a partir dela, no mesmo ponto. Falta antes da primeira troca (vale `inicio`).
   */
  musicaDesde?: number;
  /** Quantas vezes cada estação já entrou na partida: com isso todos os aparelhos sorteiam a mesma ordem de músicas. */
  vezesDaEstacao?: Partial<Record<Estacao, number>>;
  /** Chave = posição da casa comprável. */
  posses: Record<number, Posse>;
  ultimosDados: [number, number] | null;
  /** Casa pendente na fase decisao_compra, com preço efetivo (desconto de carta). */
  compraPendente: { pos: number; preco: number } | null;
  divida: Divida | null;
  /** Pode faltar em saves antigos (vale null). */
  construcaoLiberada?: ConstrucaoLiberada | null;
  propostas: PropostaTroca[];
  /** Ordem dos baralhos (IDs de carta). NUNCA sai do servidor. */
  baralho: string[];
  /** Cartas guardadas por jogador (ex.: 'habeas_corpus'). Privado. */
  cartasGuardadas: Record<JogadorId, string[]>;
  /** Timestamp (ms) de início da partida e prazo do turno atual. */
  inicio: number;
  prazoTurno: number | null;
  vencedor: JogadorId | null;
  /** Quem já concordou em encerrar a partida (com 2 jogadores ativos basta um; com mais, todos). Pode faltar em saves antigos. */
  encerrarPedidos: JogadorId[];
  /** Histórico curto em português (últimas ~100 linhas). */
  historico: string[];
}

// Ações (intenções dos jogadores)

export type Acao =
  | { tipo: 'rolar' }
  | { tipo: 'comprar' }
  | { tipo: 'recusar_compra' }
  | { tipo: 'pagar_fianca' }
  | { tipo: 'usar_habeas_corpus' }
  | { tipo: 'construir'; pos: number }
  | { tipo: 'vender_construcao'; pos: number }
  | { tipo: 'hipotecar'; pos: number }
  | { tipo: 'deshipotecar'; pos: number }
  | { tipo: 'incorporar'; pos: number }
  | { tipo: 'pagar_divida' }
  | { tipo: 'declarar_falencia' }
  | { tipo: 'propor_troca'; para: JogadorId; oferece: OfertaTroca; pede: OfertaTroca }
  | { tipo: 'aceitar_troca'; id: string }
  | { tipo: 'recusar_troca'; id: string }
  /** Troca a proposta recebida `id` por outra para quem a fez; `oferece` é o que quem contrapropõe entrega. */
  | { tipo: 'contrapropor_troca'; id: string; oferece: OfertaTroca; pede: OfertaTroca }
  | { tipo: 'cancelar_troca'; id: string }
  | { tipo: 'encerrar_vez' }
  /** Concorda em encerrar a partida agora: vence o maior patrimônio. */
  | { tipo: 'encerrar_partida' }
  | { tipo: 'cancelar_encerrar' };

/** Ações que só o servidor envia (não vêm de um jogador). */
export type AcaoSistema =
  /** Cronômetro do turno estourou: o motor faz a ação automática da fase. */
  | { tipo: 'tempo_esgotado' }
  /** Verificação periódica do fim por tempo. */
  | { tipo: 'verificar_fim' };

export type AcaoJogador = Acao & { jogador: JogadorId };

// Eventos (para animações e resumo)

export type Evento =
  | { tipo: 'dados'; jogador: JogadorId; dados: [number, number]; dupla: boolean }
  | { tipo: 'moveu'; jogador: JogadorId; de: number; para: number; passos: number; direto?: boolean }
  | { tipo: 'passou_inicio'; jogador: JogadorId; valor: number }
  | { tipo: 'pagou'; de: JogadorId; para: JogadorId | null; valor: number; motivo: string }
  | { tipo: 'recebeu'; jogador: JogadorId; valor: number; motivo: string }
  | { tipo: 'comprou'; jogador: JogadorId; pos: number; preco: number }
  | { tipo: 'carta'; jogador: JogadorId; carta: Carta }
  | { tipo: 'roleta'; jogador: JogadorId; resultado: Estacao; anterior: Estacao }
  | { tipo: 'estacao'; estacao: Estacao }
  | { tipo: 'cadeia_entrou'; jogador: JogadorId }
  | { tipo: 'cadeia_saiu'; jogador: JogadorId; como: 'dupla' | 'fianca' | 'habeas_corpus' | 'terceira_tentativa' }
  | { tipo: 'construiu'; jogador: JogadorId; pos: number; construcoes: number }
  | { tipo: 'vendeu_construcao'; jogador: JogadorId; pos: number; construcoes: number }
  | { tipo: 'hipotecou'; jogador: JogadorId; pos: number }
  | { tipo: 'deshipotecou'; jogador: JogadorId; pos: number }
  | { tipo: 'incorporou'; jogador: JogadorId; pos: number; de: JogadorId; valor: number }
  | { tipo: 'troca_proposta'; proposta: PropostaTroca }
  | { tipo: 'troca_aceita'; id: string }
  | { tipo: 'troca_recusada'; id: string }
  | { tipo: 'perdeu_vez'; jogador: JogadorId }
  | { tipo: 'vez'; jogador: JogadorId }
  | { tipo: 'divida'; jogador: JogadorId; valor: number }
  | { tipo: 'falencia'; jogador: JogadorId; credor: JogadorId | null }
  | { tipo: 'fim'; vencedor: JogadorId | null; motivo: string; patrimonios: Record<JogadorId, number> }
  | { tipo: 'mensagem'; texto: string };

// Motor

/** Contexto injetado no motor: sorteio e relógio vêm de fora para manter a função pura. */
export interface Contexto {
  /** Inteiro uniforme em [0, max). No servidor: crypto.randomInt. Nos testes: PRNG com semente. */
  rng: (max: number) => number;
  /** Agora, em ms. */
  agora: number;
}

export type Resultado =
  | { ok: true; estado: EstadoJogo; eventos: Evento[] }
  | { ok: false; erro: string };

export interface JogadorInicial {
  id: JogadorId;
  nome: string;
  peao: Peao;
  cor: string;
}

// Visões (o que vai para cada cliente)

/** Estado público: igual para todos os celulares e para a tela principal. */
export type EstadoPublico = Omit<EstadoJogo, 'baralho' | 'cartasGuardadas' | 'propostas'> & {
  /** Quantas cartas guardadas cada jogador tem (o conteúdo é privado). */
  qtdCartasGuardadas: Record<JogadorId, number>;
};

/** Estado privado de um jogador. */
export interface EstadoPrivado {
  jogador: JogadorId;
  cartasGuardadas: string[];
  /** Propostas de troca em que o jogador é parte (enviadas ou recebidas). */
  propostas: PropostaTroca[];
}
