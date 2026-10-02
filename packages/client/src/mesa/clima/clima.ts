// Efeitos de clima da estação atual: cria os da estação nova e libera os da antiga ao trocar.
import { Group, type Scene } from 'three';
import type { Estacao } from '@bi/shared';
import { criarAulas } from './aulas';
import { criarCamaru } from './camaru';
import { criarChuvas } from './chuvas';
import type { Orcamento } from './orcamento';
import { criarSeco } from './seco';
import type { ContextoDoClima, EfeitoDeClima } from './tipos';

/** Dia normal: nada acontece na mesa. */
function criarDiaNormal(): EfeitoDeClima {
  return { grupo: new Group(), atualizar() {}, dispose() {} };
}

const FABRICAS: Record<Estacao, (ctx: ContextoDoClima) => EfeitoDeClima> = {
  normal: criarDiaNormal,
  seco: criarSeco,
  chuvas: criarChuvas,
  camaru: criarCamaru,
  aulas: criarAulas,
};

export class Clima {
  private efeito: EfeitoDeClima | null = null;
  private estacao: Estacao | null = null;
  private tempo = 0;

  constructor(
    private readonly scene: Scene,
    private orcamento: Orcamento,
    private readonly acoes: Pick<ContextoDoClima, 'piscar' | 'tremer' | 'cenario' | 'figuras' | 'camera'>,
  ) {}

  definir(estacao: Estacao): void {
    if (estacao === this.estacao) return;
    this.estacao = estacao;
    this.reconstruir();
  }

  /** Novo orçamento (outro tamanho de tela ou "reduzir efeitos"): refaz o efeito atual com as novas contagens. */
  definirOrcamento(orcamento: Orcamento): void {
    this.orcamento = orcamento;
    this.reconstruir();
  }

  atualizar(dt: number): void {
    this.tempo += dt;
    this.efeito?.atualizar(dt, this.tempo);
  }

  dispose(): void {
    this.descartar();
    this.estacao = null;
  }

  private reconstruir(): void {
    this.descartar();
    if (!this.estacao) return;
    this.efeito = FABRICAS[this.estacao]({ orcamento: this.orcamento, ...this.acoes });
    this.scene.add(this.efeito.grupo);
  }

  private descartar(): void {
    if (!this.efeito) return;
    this.scene.remove(this.efeito.grupo);
    this.efeito.dispose();
    this.efeito = null;
  }
}
