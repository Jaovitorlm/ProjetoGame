// Contrato dos efeitos de clima de cada estação.
import type { Group, Object3D } from 'three';
import type { Modelos } from '../modelos';
import type { Orcamento } from './orcamento';

export interface ContextoDoClima {
  orcamento: Orcamento;
  /** Figuras de papelão do cenário (palco, boi, ônibus, estudante). */
  cenario: Modelos['cenario'];
  /** Figuras de papelão dos peões. */
  figuras: Modelos['figuras'];
  /** A câmera: as figuras de papelão giram para ficar de frente para ela. */
  camera: Object3D;
  /** Relâmpago: a cena clareia por um instante. */
  piscar(forca: number): void;
  /** Sacode a câmera. */
  tremer(forca: number): void;
  /** Faz a mesa toda (tabuleiro, peões, dados) subir, descer e inclinar de leve, como se boiasse. */
  flutuar(y: number, inclinacaoX: number, inclinacaoZ: number): void;
}

export interface EfeitoDeClima {
  readonly grupo: Group;
  /** `t` é o tempo total em segundos; nada aqui pode alocar por quadro. */
  atualizar(dt: number, t: number): void;
  /** Opcional: o quanto do efeito está visível agora (0 a 1) durante a troca de estação, para o som acompanhar. */
  definirIntensidade?(intensidade: number): void;
  /** Para sons contínuos e libera tudo que o efeito criou. */
  dispose(): void;
}
