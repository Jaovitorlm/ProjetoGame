// Quanto efeito cada aparelho aguenta: contagem de partículas e de objetos decorativos. Sem WebGL.

export interface EntradaDoOrcamento {
  /** Menor lado do canvas, em pixels CSS. */
  menorLado: number;
  /** devicePixelRatio já limitado a 2 pelo renderizador. */
  pixelRatio: number;
  /** O jogador pediu menos efeitos (ou o sistema pede menos movimento). */
  reduzido: boolean;
}

export interface Orcamento {
  gotas: number;
  poeira: number;
  /** Partículas de cada explosão de fogos. */
  fogos: number;
  matinhos: number;
  /** Tempo seco: calangos andando pela terra. */
  calangos: number;
  /** Tempo seco: árvores do cerrado e redemoinhos de poeira. */
  arvores: number;
  redemoinhos: number;
  /** Muitas chuvas: peixinhos nadando na água em volta do tabuleiro. */
  peixes: number;
  bandeirinhas: number;
  estudantes: number;
  /** Dia da UFU: folhas de caderno no ar, aviõezinhos, nuvens e ícones escolares subindo das casas. */
  papeis: number;
  avioes: number;
  nuvens: number;
  icones: number;
  /** Dia normal: borboletas passeando e grãos de pólen no ar. */
  borboletas: number;
  polen: number;
  /** Gotas extras só sobre a Rondon alagada. */
  gotasRondon: number;
  /** Anéis de ondulação simultâneos na Rondon. */
  aneisRondon: number;
  /** Anéis de respingo simultâneos no resto da mesa. */
  respingos: number;
  /** Poças que brilham na mesa. */
  pocas: number;
  /** Faíscas da CEMIG sem energia. */
  faiscas: number;
  /** Lâmpadas do varal da festa em cada lado da mesa. */
  lampadas: number;
  /** Peças de confete no ar. */
  confete: number;
  /** Luzes pontuais coloridas passeando pela mesa (cada uma custa um cálculo por pixel). */
  luzesMoveis: number;
  /** Fogos de artifício no ar ao mesmo tempo. */
  fogosSimultaneos: number;
  baloes: number;
  /** Feixes de refletor varrendo o céu. */
  feixes: number;
  estrelas: number;
  /** Lanternas flutuantes e faíscas da placa do Camaru. */
  lanternas: number;
  faiscasDeFesta: number;
  /** Relâmpago com flash e tremor de tela (desligado no modo reduzido). */
  flashEClarao: boolean;
}

const BASE = { gotas: 700, poeira: 260, fogos: 90, matinhos: 30, calangos: 5, arvores: 14, redemoinhos: 2, peixes: 9, bandeirinhas: 16, estudantes: 12,
  papeis: 110, avioes: 5, nuvens: 6, icones: 10, borboletas: 5, polen: 50,
  gotasRondon: 90, aneisRondon: 12, respingos: 20, pocas: 7, faiscas: 36,
  lampadas: 14, confete: 160, luzesMoveis: 4, fogosSimultaneos: 4, baloes: 12, feixes: 4, estrelas: 220, lanternas: 12, faiscasDeFesta: 40,
};

/** Celular pequeno corta quase pela metade; tela com muitos pixels corta mais um pouco; reduzido deixa o mínimo. */
export function orcamentoDeParticulas(e: EntradaDoOrcamento): Orcamento {
  let fator = 1;
  if (e.menorLado < 700) fator *= 0.55;
  if (e.pixelRatio > 1.5) fator *= 0.8;
  if (e.reduzido) fator *= 0.3;
  const contar = (n: number, minimo: number) => Math.max(minimo, Math.round(n * fator));
  return {
    gotas: contar(BASE.gotas, 40),
    poeira: contar(BASE.poeira, 20),
    fogos: contar(BASE.fogos, 12),
    matinhos: contar(BASE.matinhos, 6),
    calangos: contar(BASE.calangos, 2),
    arvores: contar(BASE.arvores, 4),
    redemoinhos: contar(BASE.redemoinhos, 1),
    peixes: contar(BASE.peixes, 3),
    bandeirinhas: contar(BASE.bandeirinhas, 6),
    estudantes: contar(BASE.estudantes, 4),
    papeis: contar(BASE.papeis, 14),
    avioes: contar(BASE.avioes, 2),
    nuvens: contar(BASE.nuvens, 3),
    icones: contar(BASE.icones, 4),
    borboletas: contar(BASE.borboletas, 2),
    polen: contar(BASE.polen, 12),
    gotasRondon: contar(BASE.gotasRondon, 14),
    aneisRondon: contar(BASE.aneisRondon, 4),
    respingos: contar(BASE.respingos, 5),
    pocas: contar(BASE.pocas, 3),
    faiscas: contar(BASE.faiscas, 8),
    lampadas: contar(BASE.lampadas, 6),
    confete: contar(BASE.confete, 24),
    luzesMoveis: contar(BASE.luzesMoveis, 1),
    fogosSimultaneos: contar(BASE.fogosSimultaneos, 1),
    baloes: contar(BASE.baloes, 4),
    feixes: contar(BASE.feixes, 2),
    estrelas: contar(BASE.estrelas, 60),
    lanternas: contar(BASE.lanternas, 3),
    faiscasDeFesta: contar(BASE.faiscasDeFesta, 8),
    flashEClarao: !e.reduzido,
  };
}
