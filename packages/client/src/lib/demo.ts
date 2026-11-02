// Modo demonstração (?demo=1, ?demo=compra, ...): estado de exemplo montado à mão para revisar telas e tirar screenshots sem servidor.
import {
  CARTAS, REGRAS_PADRAO, TABULEIRO, ehCompravel,
  type Estacao, type EstadoPrivado, type EstadoPublico, type Evento, type JogadorId, type Posse, type SalaPublica,
} from '@bi/shared';

export type CenarioDemo =
  | 'rolar' | 'compra' | 'construir' | 'divida' | 'pos' | 'cadeia' | 'fim' | 'lobby' | 'controle' | 'outro'
  /** Cenários dos cartões de aviso: um evento só, para ver o cartão. */
  | 'incorporadora' | 'aluguel' | 'preso' | 'roleta' | 'carta' | 'moedas';

export interface PacoteDemo {
  sala: SalaPublica;
  publico: EstadoPublico | null;
  privado: EstadoPrivado | null;
  meuId: JogadorId;
  eventos: Evento[];
}

export function montarDemo(cenario: string): PacoteDemo {
  const c = cenario as CenarioDemo;
  const jogadores = [
    { id: 'j1', nome: 'João', peao: 'periquito' as const, cor: '#e4572e', dinheiro: 1240, pos: 6, naCadeia: false, tentativasCadeia: 0, perderVezes: 0, duplasSeguidas: 0, incorporadoraUsada: false, falido: false },
    { id: 'j2', nome: 'Ana', peao: 'thais' as const, cor: '#2e86de', dinheiro: 980, pos: 27, naCadeia: false, tentativasCadeia: 0, perderVezes: 0, duplasSeguidas: 0, incorporadoraUsada: false, falido: false },
  ];
  const posses: Record<number, Posse> = {};
  for (const casa of TABULEIRO) {
    if (ehCompravel(casa)) posses[casa.pos] = { dono: null, construcoes: 0, hipotecada: false };
  }
  const dar = (pos: number, dono: string, construcoes = 0, hipotecada = false) => {
    posses[pos] = { dono, construcoes, hipotecada };
  };
  dar(1, 'j1', 2); dar(3, 'j1', 2); dar(5, 'j1'); dar(12, 'j1'); dar(21, 'j1', 0, true); dar(37, 'j1');
  dar(26, 'j2', 5); dar(27, 'j2', 4); dar(29, 'j2', 4); dar(15, 'j2'); dar(34, 'j2'); dar(36, 'j2'); dar(11, 'j2');

  let fase: EstadoPublico['fase'] = 'rolar';
  let vez = 0;
  let compraPendente: EstadoPublico['compraPendente'] = null;
  let divida: EstadoPublico['divida'] = null;
  let construcaoLiberada: EstadoPublico['construcaoLiberada'] = null;
  let vencedor: string | null = null;
  const eventos: Evento[] = [];
  // ?demo=dados-5-2 mostra os dados com esses valores (para conferir a face de cima de cada um).
  // ?demo=estacao-seco (ou chuvas, camaru, aulas) mostra a mesa naquela estação.
  const resultadoDaRoleta = (/^roleta-(normal|seco|chuvas|camaru|aulas)$/.exec(cenario)?.[1] ?? 'camaru') as Estacao;
  if (cenario === 'roleta' || cenario.startsWith('roleta-')) {
    eventos.push({ tipo: 'roleta', jogador: 'j1', resultado: resultadoDaRoleta, anterior: resultadoDaRoleta === 'seco' ? 'normal' : 'seco' });
  }
  const estacaoDoDemo = (/^estacao-(normal|seco|chuvas|camaru|aulas)$/.exec(cenario)?.[1] ?? 'aulas') as Estacao;
  const pedidoDeDados = /^dados-([1-6])-([1-6])$/.exec(cenario);
  const dadosDoDemo: [number, number] = pedidoDeDados ? [Number(pedidoDeDados[1]), Number(pedidoDeDados[2])] : [4, 3];

  switch (c) {
    case 'compra':
      fase = 'decisao_compra';
      jogadores[0].pos = 8;
      compraPendente = { pos: 8, preco: 100 };
      break;
    case 'divida':
      fase = 'divida';
      jogadores[0].dinheiro = 40;
      jogadores[0].pos = 26;
      divida = { devedor: 'j1', credores: [{ para: 'j2', valor: 1150 }], motivo: 'Aluguel de Umuarama' };
      break;
    case 'pos':
      fase = 'pos_rolagem';
      break;
    case 'construir':
      fase = 'pos_rolagem';
      jogadores[0].pos = 1;
      construcaoLiberada = { grupo: 'marrom', restantes: 2 };
      break;
    case 'cadeia':
      jogadores[0].pos = 10;
      jogadores[0].naCadeia = true;
      jogadores[0].tentativasCadeia = 1;
      break;
    case 'outro':
      vez = 1;
      break;
    case 'incorporadora':
      eventos.push({ tipo: 'incorporou', jogador: 'j2', pos: 8, de: 'j1', valor: 200 });
      break;
    case 'aluguel':
      eventos.push({ tipo: 'pagou', de: 'j1', para: 'j2', valor: 60, motivo: 'Aluguel de Tapuirama' });
      break;
    case 'preso':
      eventos.push({ tipo: 'cadeia_entrou', jogador: 'j1' });
      break;
    case 'moedas':
      eventos.push({ tipo: 'pagou', de: 'j1', para: 'j2', valor: 300, motivo: 'Aluguel de Umuarama' });
      break;
    case 'carta':
      eventos.push({ tipo: 'carta', jogador: 'j1', carta: CARTAS.find((c) => c.tipo === 'reves') ?? CARTAS[0] });
      break;
    case 'fim':
      fase = 'fim';
      vencedor = 'j2';
      break;
  }

  const sala: SalaPublica = {
    codigo: 'UDIA',
    status: c === 'lobby' ? 'lobby' : c === 'fim' ? 'fim' : 'jogo',
    jogadores: [
      { id: 'j1', nome: 'João', peao: 'periquito', cor: '#e4572e', conectado: true, anfitriao: true },
      { id: 'j2', nome: 'Ana', peao: 'thais', cor: '#2e86de', conectado: c !== 'outro', anfitriao: false },
    ],
    regras: { ...REGRAS_PADRAO },
    telaPrincipalAtiva: c === 'controle',
    url: 'http://192.168.0.10:3000/?sala=UDIA',
  };

  const publico: EstadoPublico = {
    id: 'demo',
    versao: 42,
    regras: { ...REGRAS_PADRAO },
    jogadores,
    vez,
    fase,
    estacao: estacaoDoDemo,
    posses,
    ultimosDados: dadosDoDemo,
    compraPendente,
    divida,
    construcaoLiberada,
    inicio: Date.now() - 23 * 60_000,
    prazoTurno: Date.now() + 95_000,
    vencedor,
    encerrarPedidos: [],
    historico: [
      'A partida começou na estação Volta às aulas da UFU.',
      'João comprou Cruzeiro dos Peixotos por R$ 60.',
      'Ana comprou Umuarama por R$ 260.',
      'João tirou 4 + 3 e foi para Luizote de Freitas.',
      'Ana construiu um condomínio em Umuarama. Nó!',
    ],
    qtdCartasGuardadas: { j1: 1, j2: 0 },
  };

  eventos.push({ tipo: 'dados', jogador: 'j1', dados: dadosDoDemo, dupla: false });

  const privado: EstadoPrivado = {
    jogador: 'j1',
    cartasGuardadas: ['habeas_corpus'],
    propostas: [
      { id: 'p1', de: 'j2', para: 'j1', oferece: { dinheiro: 150, posses: [11], habeasCorpus: 0 }, pede: { dinheiro: 0, posses: [37], habeasCorpus: 0 } },
    ],
  };

  return { sala, publico: c === 'lobby' ? null : publico, privado, meuId: 'j1', eventos };
}
