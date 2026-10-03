// Metadados de apresentação: nomes de peões, estações e grupos, usados pelo cliente e pelo histórico.
import type { Estacao, Grupo, Peao } from './tipos';

export const PEOES: Record<Peao, { nome: string; emoji: string; descricao: string }> = {
  periquito: { nome: 'Periquito', emoji: '🦜', descricao: 'Mascote do Uberlândia Esporte Clube.' },
  alexandre_pires: { nome: 'Alexandre Pires', emoji: '🎤', descricao: 'Nasceu na cidade em 1976.' },
  grande_otelo: { nome: 'Grande Otelo', emoji: '🎭', descricao: 'Ator e comediante, nasceu na cidade em 1915.' },
  victor_leo: { nome: 'Victor & Léo', emoji: '🎸', descricao: 'A dupla cresceu em Uberlândia.' },
  viola: { nome: 'Viola caipira', emoji: '🪕', descricao: 'Recorde de 674 violeiros na Arena Sabiazinho (2017).' },
  joao: { nome: 'João', emoji: '💙', descricao: 'O dono da casa, de camisa azul.' },
  esposa: { nome: 'Fernanda', emoji: '💖', descricao: 'A outra metade do casal.' },
  amiga_esquerda: { nome: 'Amaday', emoji: '😄', descricao: 'Amiga da turma.' },
  amigo_centro: { nome: 'Zé', emoji: '😎', descricao: 'Amigo da turma.' },
  amigo_segundo: { nome: 'Sandoval', emoji: '🙂', descricao: 'Amigo da turma.' },
};

export const LISTA_PEOES = Object.keys(PEOES) as Peao[];

export const CORES_JOGADORES = ['#e4572e', '#2e86de', '#17b978', '#f4a83a', '#9b5de5', '#f15bb5'];

export const ESTACOES: Record<Estacao, { nome: string; emoji: string; efeito: string }> = {
  normal: { nome: 'Dia normal', emoji: '🌤️', efeito: 'Um dia como outro qualquer: nenhuma regra especial.' },
  seco: { nome: 'Tempo seco', emoji: '🌵', efeito: 'DMAE cobra o dobro. Distritos cobram metade do aluguel.' },
  chuvas: { nome: 'Muitas chuvas', emoji: '⛈️', efeito: 'Rondon Pacheco alagada: não cobra aluguel nem aceita construção. CEMIG não cobra (falta de luz).' },
  camaru: { nome: 'Tempo do Camaru', emoji: '🎆', efeito: 'Camaru paga R$ 400. Rodoviária e Aeroporto cobram o dobro. Distritos cobram o dobro.' },
  aulas: { nome: 'Volta às aulas da UFU', emoji: '🎒', efeito: 'Grupo amarelo cobra o dobro. Transporte Coletivo cobra o dobro.' },
};

export const LISTA_ESTACOES = Object.keys(ESTACOES) as Estacao[];

/** Cores escolhidas para se distinguirem mesmo sob a luz alaranjada do tempo seco (teste em grupos.test.ts). */
export const GRUPOS: Record<Grupo, { nome: string; cor: string }> = {
  marrom: { nome: 'Distritos', cor: '#6b4423' },
  azul_claro: { nome: 'Zona Oeste', cor: '#5bc8f5' },
  rosa: { nome: 'Zona Norte', cor: '#f06ad0' },
  laranja: { nome: 'Zona Leste popular', cor: '#fb8c1a' },
  vermelho: { nome: 'Avenidas do Centro', cor: '#c4162a' },
  amarelo: { nome: 'Zona Leste universitária', cor: '#ffe01b' },
  verde: { nome: 'Históricos', cor: '#22a447' },
  azul_escuro: { nome: 'Zona Sul nobre', cor: '#2549b5' },
};

export function formatarReais(valor: number): string {
  return 'R$ ' + valor.toLocaleString('pt-BR');
}
