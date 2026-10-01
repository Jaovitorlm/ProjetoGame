// Contrato dos efeitos de clima de cada estação.
import type { Group } from 'three';
import type { Orcamento } from './orcamento';

export interface ContextoDoClima {
  orcamento: Orcamento;
  /** Relâmpago: a cena clareia por um instante. */
  piscar(forca: number): void;
  /** Sacode a câmera. */
  tremer(forca: number): void;
}

export interface EfeitoDeClima {
  readonly grupo: Group;
  /** `t` é o tempo total em segundos; nada aqui pode alocar por quadro. */
  atualizar(dt: number, t: number): void;
  /** Para sons contínuos e libera tudo que o efeito criou. */
  dispose(): void;
}
