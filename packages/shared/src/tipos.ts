// Contrato de tipos do jogo. Servidor, cliente e motor de regras dependem daqui.
// Mudanças neste arquivo afetam os três pacotes: atualize todos juntos.

// ---------------------------------------------------------------- Tabuleiro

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
}

// ---------------------------------------------------------------- Cartas

export type EfeitoCarta =
  | { tipo: 'receber'; valor: number }
  | { tipo: 'pagar'; valor: number }
  | { tipo: 'avancar'; ate: number; desconto?: number }
  | { tipo: 'voltar'; casas: number }
  | { tipo: 'todos_recebem'; valor: number }
  | { tipo: 'pagar_cada_jogador'; valor: number }
  | { tipo: 'pagar_por_construcao'; casa: number; condominio: number }
  | { tipo: 'desafio'; ganho: number; perda: number }
  | { tipo: 'habeas_corpus' }
  | { tipo: 'perder_vez' };

export interface Carta {
  id: string;
  tipo: 'sorte' | 'reves';
  texto: string;
  efeito: EfeitoCarta;
}

// ---------------------------------------------------------------- Estações

export type Estacao = 'seco' | 'chuvas' | 'camaru' | 'aulas';

// ---------------------------------------------------------------- Regras configuráveis

export interface Regras {
  /** 1. Leilão obrigatório quando alguém recusa uma compra. */
  leilaoObrigatorio: boolean;
  /** 2. Cada jogador recebe 3 propriedades sorteadas no início, pagas pelo preço de tabela. */
  propriedadesIniciais: boolean;
  /** 3. Construção por igual dentro do grupo. */
  construcaoPorIgual: boolean;
  /** 4. Aluguel em dobro para grupo completo sem casas. */
  aluguelDobroGrupoCompleto: boolean;
  /** 5. Condomínio depois de 3 casas (em vez de 4). */
  condominioCom3Casas: boolean;
  /** 6. Incorporadora: compra forçada do 3º lote por 2x o preço, uma vez por partida por jogador. */
  incorporadora: boolean;
  /** 7. Lance-fantasma do banco nos leilões (50% a 80% do preço). */
  lanceFantasma: boolean;
  /** 8a. Fim por tempo. 0 = desligado. */
  minutosLimite: number;
  /** 8b. Fim na primeira falência (vence o maior patrimônio). */
  fimNaPrimeiraFalencia: boolean;
  dinheiroInicial: number;
  honorarios: number;
  /** Cronômetro de turno em segundos. 0 = desligado. */
  segundosTurno: number;
}

export const REGRAS_PADRAO: Regras = {
  leilaoObrigatorio: true,
  propriedadesIniciais: true,
  construcaoPorIgual: true,
  aluguelDobroGrupoCompleto: true,
  condominioCom3Casas: true,
  incorporadora: true,
  lanceFantasma: true,
  minutosLimite: 60,
  fimNaPrimeiraFalencia: true,
  dinheiroInicial: 1500,
  honorarios: 200,
  segundosTurno: 120,
};

// ---------------------------------------------------------------- Peões

export type Peao =
  | 'periquito'
  | 'alexandre_pires'
  | 'grande_otelo'
  | 'urias'
  | 'pabllo_vittar'
  | 'victor_leo'
  | 'viola'
  | 'sabia'
  | 'concha'
  | 'bola_volei';

// ---------------------------------------------------------------- Estado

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

export interface Leilao {
  pos: number;
  /** Maior lance até agora (0 = nenhum). */
  lanceAtual: number;
  /** Quem dá o maior lance; 'banco' = lance-fantasma. null = nenhum lance. */
  lider: JogadorId | 'banco' | null;
  /** Jogadores que ainda não desistiram. */
  ativos: JogadorId[];
  /** Preço mínimo ao comprar via carta com desconto não se aplica a leilão. */
}

export interface Divida {
  devedor: JogadorId;
  /** Lista de credores (null = banco). */
  credores: { para: JogadorId | null; valor: number }[];
  /** O que fazer depois de pagar: continuar a vez normalmente. */
  motivo: string;
}

export interface Votacao {
  /** Carta de desafio: quem está sendo julgado. */
  alvo: JogadorId;
  ganho: number;
  perda: number;
  votos: Record<JogadorId, boolean>;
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
  /** Caiu numa casa sem dono: comprar ou recusar. */
  | 'decisao_compra'
  /** Leilão em andamento (`leilao`). */
  | 'leilao'
  /** Votação da carta de desafio (`votacao`). */
  | 'votacao'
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
  /** Chave = posição da casa comprável. */
  posses: Record<number, Posse>;
  ultimosDados: [number, number] | null;
  /** Casa pendente na fase decisao_compra, com preço efetivo (desconto de carta). */
  compraPendente: { pos: number; preco: number } | null;
  leilao: Leilao | null;
  divida: Divida | null;
  votacao: Votacao | null;
  propostas: PropostaTroca[];
  /** Ordem dos baralhos (IDs de carta). NUNCA sai do servidor. */
  baralho: string[];
  /** Cartas guardadas por jogador (ex.: 'habeas_corpus'). Privado. */
  cartasGuardadas: Record<JogadorId, string[]>;
  /** Timestamp (ms) de início da partida e prazo do turno atual. */
  inicio: number;
  prazoTurno: number | null;
  vencedor: JogadorId | null;
  /** Histórico curto em português (últimas ~100 linhas). */
  historico: string[];
}

// ---------------------------------------------------------------- Ações (intenções dos jogadores)

export type Acao =
  | { tipo: 'rolar' }
  | { tipo: 'comprar' }
  | { tipo: 'recusar_compra' }
  | { tipo: 'lance'; valor: number }
  | { tipo: 'desistir_leilao' }
  | { tipo: 'pagar_fianca' }
  | { tipo: 'usar_habeas_corpus' }
  | { tipo: 'construir'; pos: number }
  | { tipo: 'vender_construcao'; pos: number }
  | { tipo: 'hipotecar'; pos: number }
  | { tipo: 'deshipotecar'; pos: number }
  | { tipo: 'incorporar'; pos: number }
  | { tipo: 'votar'; aprovar: boolean }
  | { tipo: 'pagar_divida' }
  | { tipo: 'declarar_falencia' }
  | { tipo: 'propor_troca'; para: JogadorId; oferece: OfertaTroca; pede: OfertaTroca }
  | { tipo: 'aceitar_troca'; id: string }
  | { tipo: 'recusar_troca'; id: string }
  | { tipo: 'cancelar_troca'; id: string }
  | { tipo: 'encerrar_vez' };

/** Ações que só o servidor envia (não vêm de um jogador). */
export type AcaoSistema =
  /** Cronômetro do turno estourou: o motor faz a ação automática da fase. */
  | { tipo: 'tempo_esgotado' }
  /** Verificação periódica do fim por tempo. */
  | { tipo: 'verificar_fim' };

export type AcaoJogador = Acao & { jogador: JogadorId };

// ---------------------------------------------------------------- Eventos (para animações e resumo)

export type Evento =
  | { tipo: 'dados'; jogador: JogadorId; dados: [number, number]; dupla: boolean }
  | { tipo: 'moveu'; jogador: JogadorId; de: number; para: number; passos: number; direto?: boolean }
  | { tipo: 'passou_inicio'; jogador: JogadorId; valor: number }
  | { tipo: 'pagou'; de: JogadorId; para: JogadorId | null; valor: number; motivo: string }
  | { tipo: 'recebeu'; jogador: JogadorId; valor: number; motivo: string }
  | { tipo: 'comprou'; jogador: JogadorId; pos: number; preco: number }
  | { tipo: 'leilao_inicio'; pos: number; lanceFantasma: number | null }
  | { tipo: 'lance'; jogador: JogadorId | 'banco'; valor: number }
  | { tipo: 'leilao_fim'; pos: number; vencedor: JogadorId | null; valor: number }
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

// ---------------------------------------------------------------- Motor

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

// ---------------------------------------------------------------- Visões (o que vai para cada cliente)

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
