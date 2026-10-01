// Metadados de apresentação: nomes de peões, estações e grupos, usados pelo cliente e pelo histórico.
import type { Estacao, Grupo, Peao } from './tipos';

export const PEOES: Record<Peao, { nome: string; emoji: string; descricao: string }> = {
  periquito: { nome: 'Periquito', emoji: '🦜', descricao: 'Mascote do Uberlândia Esporte Clube.' },
  alexandre_pires: { nome: 'Alexandre Pires', emoji: '🎤', descricao: 'Nasceu na cidade em 1976.' },
  grande_otelo: { nome: 'Grande Otelo', emoji: '🎭', descricao: 'Ator e comediante, nasceu na cidade em 1915.' },
  urias: { nome: 'Urias', emoji: '💃', descricao: 'Cantora nascida e criada em Uberlândia.' },
  pabllo_vittar: { nome: 'Pabllo Vittar', emoji: '👑', descricao: 'Morou no Glória, estudou na UFU, cidadã honorária.' },
  victor_leo: { nome: 'Victor & Léo', emoji: '🎸', descricao: 'A dupla cresceu em Uberlândia.' },
  viola: { nome: 'Viola caipira', emoji: '🪕', descricao: 'Recorde de 674 violeiros na Arena Sabiazinho (2017).' },
  sabia: { nome: 'Sabiá', emoji: '🐦', descricao: 'O pássaro que dá nome ao parque e ao estádio.' },
  concha: { nome: 'Concha acústica', emoji: '🐚', descricao: 'Símbolo da Praça Tubal Vilela desde 1962.' },
  bola_volei: { nome: 'Bola de vôlei', emoji: '🏐', descricao: 'O Praia Clube, tricampeão da Superliga.' },
};

export const LISTA_PEOES = Object.keys(PEOES) as Peao[];

export const CORES_JOGADORES = ['#e4572e', '#2e86de', '#17b978', '#f4a83a', '#9b5de5', '#f15bb5'];

export const ESTACOES: Record<Estacao, { nome: string; emoji: string; efeito: string }> = {
  seco: { nome: 'Tempo seco', emoji: '🌵', efeito: 'DMAE cobra o dobro. Distritos cobram metade do aluguel.' },
  chuvas: { nome: 'Muitas chuvas', emoji: '⛈️', efeito: 'Rondon Pacheco alagada: não cobra aluguel nem aceita construção. CEMIG não cobra (falta de luz).' },
  camaru: { nome: 'Tempo do Camaru', emoji: '🎆', efeito: 'Camaru paga R$ 400. Rodoviária e Aeroporto cobram o dobro. Distritos cobram o dobro.' },
  aulas: { nome: 'Volta às aulas da UFU', emoji: '🎒', efeito: 'Grupo amarelo cobra o dobro. Transporte Coletivo cobra o dobro.' },
};

export const LISTA_ESTACOES = Object.keys(ESTACOES) as Estacao[];

export const GRUPOS: Record<Grupo, { nome: string; cor: string }> = {
  marrom: { nome: 'Distritos', cor: '#8b5a2b' },
  azul_claro: { nome: 'Zona Oeste', cor: '#7fd3f7' },
  rosa: { nome: 'Zona Norte', cor: '#e66fb4' },
  laranja: { nome: 'Zona Leste popular', cor: '#f39237' },
  vermelho: { nome: 'Avenidas do Centro', cor: '#e23d3d' },
  amarelo: { nome: 'Zona Leste universitária', cor: '#f5d327' },
  verde: { nome: 'Históricos', cor: '#2fa84f' },
  azul_escuro: { nome: 'Zona Sul nobre', cor: '#2b4fa8' },
};

export function formatarReais(valor: number): string {
  return 'R$ ' + valor.toLocaleString('pt-BR');
}
