// Modo de demonstração (?demo=1, ?demo=leilao, ...): monta um estado de exemplo à mão
// para ver a interface sem servidor. Nenhuma ação é enviada.
import {
  REGRAS_PADRAO, TABULEIRO, CARTAS,
  type EstadoPrivado, type EstadoPublico, type Evento, type Posse,
} from '@bi/shared';
import type { SalaPublica } from '@bi/shared';

export type CenarioDemo =
  | 'rolar' | 'compra' | 'leilao' | 'votacao' | 'divida' | 'pos' | 'cadeia' | 'fim' | 'lobby' | 'controle' | 'outro';

export interface PacoteDemo {
  sala: SalaPublica;
  publico: EstadoPublico | null;
  privado: EstadoPrivado | null;
  meuId: string;
  eventos: Evento[];
}

export function montarDemo(cenario: string): PacoteDemo {
  const c = cenario as CenarioDemo;
  const jogadores = [
    { id: 'j1', nome: 'João', peao: 'periquito' as const, cor: '#e4572e', dinheiro: 1240, pos: 6, naCadeia: false, tentativasCadeia: 0, perderVezes: 0, duplasSeguidas: 0, incorporadoraUsada: false, falido: false },
    { id: 'j2', nome: 'Ana', peao: 'pabllo_vittar' as const, cor: '#2e86de', dinheiro: 980, pos: 27, naCadeia: false, tentativasCadeia: 0, perderVezes: 0, duplasSeguidas: 0, incorporadoraUsada: false, falido: false },
  ];
  const posses: Record<number, Posse> = {};
  for (const casa of TABULEIRO) {
    if (casa.tipo === 'propriedade' || casa.tipo === 'transporte' || casa.tipo === 'servico') {
      posses[casa.pos] = { dono: null, construcoes: 0, hipotecada: false };
    }
  }
  const dar = (pos: number, dono: string, construcoes = 0, hipotecada = false) => {
    posses[pos] = { dono, construcoes, hipotecada };
  };
  dar(1, 'j1', 2); dar(3, 'j1', 2); dar(5, 'j1'); dar(12, 'j1'); dar(21, 'j1', 0, true); dar(37, 'j1');
  dar(26, 'j2', 5); dar(27, 'j2', 4); dar(29, 'j2', 4); dar(15, 'j2'); dar(34, 'j2'); dar(36, 'j2'); dar(11, 'j2');

  let fase: EstadoPublico['fase'] = 'rolar';
  let vez = 0;
  let compraPendente: EstadoPublico['compraPendente'] = null;
  let leilao: EstadoPublico['leilao'] = null;
  let votacao: EstadoPublico['votacao'] = null;
  let divida: EstadoPublico['divida'] = null;
  let vencedor: string | null = null;
  const eventos: Evento[] = [];

  switch (c) {
    case 'compra':
      fase = 'decisao_compra';
      jogadores[0].pos = 8;
      compraPendente = { pos: 8, preco: 100 };
      break;
    case 'leilao':
      fase = 'leilao';
      leilao = { pos: 8, lanceAtual: 70, lider: 'banco', ativos: ['j1', 'j2'] };
      break;
    case 'votacao':
      fase = 'votacao';
      vez = 1;
      votacao = { alvo: 'j2', ganho: 100, perda: 50, votos: {} };
      eventos.push({ tipo: 'carta', jogador: 'j2', carta: CARTAS.find((x) => x.efeito.tipo === 'desafio') ?? CARTAS[0] });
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
    case 'cadeia':
      jogadores[0].pos = 10;
      jogadores[0].naCadeia = true;
      jogadores[0].tentativasCadeia = 1;
      break;
    case 'outro':
      vez = 1;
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
      { id: 'j2', nome: 'Ana', peao: 'pabllo_vittar', cor: '#2e86de', conectado: c !== 'outro', anfitriao: false },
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
    estacao: 'aulas',
    posses,
    ultimosDados: [4, 3],
    compraPendente,
    leilao,
    divida,
    votacao,
    inicio: Date.now() - 23 * 60_000,
    prazoTurno: Date.now() + 95_000,
    vencedor,
    historico: [
      'A partida começou na estação Volta às aulas da UFU.',
      'João comprou Cruzeiro dos Peixotos por R$ 60.',
      'Ana comprou Umuarama por R$ 260.',
      'João tirou 4 + 3 e foi para Luizote de Freitas.',
      'Ana construiu um condomínio em Umuarama. Nó!',
    ],
    qtdCartasGuardadas: { j1: 1, j2: 0 },
  };

  if (c !== 'votacao') eventos.push({ tipo: 'dados', jogador: 'j1', dados: [4, 3], dupla: false });

  const privado: EstadoPrivado = {
    jogador: 'j1',
    cartasGuardadas: ['habeas_corpus'],
    propostas: [
      { id: 'p1', de: 'j2', para: 'j1', oferece: { dinheiro: 150, posses: [11], habeasCorpus: 0 }, pede: { dinheiro: 0, posses: [37], habeasCorpus: 0 } },
    ],
  };

  return { sala, publico: c === 'lobby' ? null : publico, privado, meuId: 'j1', eventos };
}
