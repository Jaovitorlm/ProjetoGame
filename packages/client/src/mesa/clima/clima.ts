// Efeitos de clima da estação atual. Ao trocar de estação os efeitos da antiga somem aos poucos enquanto os da nova
// aparecem (as duas coisas ao mesmo tempo, sem corte), e só depois a antiga é descartada.
import { Group, type Scene } from 'three';
import type { Estacao } from '@bi/shared';
import { suavizar } from '../trajetoria';
import { criarAulas } from './aulas';
import { criarCamaru } from './camaru';
import { criarChuvas } from './chuvas';
import { Desvanecedor } from './desvanecer';
import { criarDiaNormal } from './diaNormal';
import type { Orcamento } from './orcamento';
import { criarSeco } from './seco';
import type { ContextoDoClima, EfeitoDeClima } from './tipos';

const FABRICAS: Record<Estacao, (ctx: ContextoDoClima) => EfeitoDeClima> = {
  normal: criarDiaNormal,
  seco: criarSeco,
  chuvas: criarChuvas,
  camaru: criarCamaru,
  aulas: criarAulas,
};

/** Quanto o efeito novo leva para aparecer por inteiro e o antigo para sumir, em segundos. */
export const SEGUNDOS_DE_ENTRADA = 2.2;
export const SEGUNDOS_DE_SAIDA = 1.5;

/** Um efeito na cena, com o quanto dele já está visível (de 0 a 1) e para onde vai. */
interface Presente {
  efeito: EfeitoDeClima;
  desvanecedor: Desvanecedor;
  /** Progresso linear de 0 a 1 (o desvanecer usa uma curva suave sobre ele). */
  progresso: number;
}

/** Avança o progresso de um efeito que aparece (`entrando`) ou some, e devolve true quando chegou ao fim. */
export function avancarDesvanecer(p: Presente, dt: number, entrando: boolean): boolean {
  const passo = dt / (entrando ? SEGUNDOS_DE_ENTRADA : SEGUNDOS_DE_SAIDA);
  p.progresso = entrando ? Math.min(1, p.progresso + passo) : Math.max(0, p.progresso - passo);
  p.desvanecedor.definir(suavizar(p.progresso));
  return entrando ? p.progresso >= 1 : p.progresso <= 0;
}

export class Clima {
  private atual: Presente | null = null;
  private readonly saindo: Presente[] = [];
  private estacao: Estacao | null = null;
  private tempo = 0;

  constructor(
    private readonly scene: Scene,
    private orcamento: Orcamento,
    private readonly acoes: Pick<ContextoDoClima, 'piscar' | 'tremer' | 'flutuar' | 'cenario' | 'figuras' | 'camera'>,
  ) {}

  /** A primeira estação aparece de uma vez (a mesa acabou de montar); as trocas seguintes são graduais. */
  definir(estacao: Estacao): void {
    if (estacao === this.estacao) return;
    const gradual = this.estacao !== null;
    this.estacao = estacao;
    this.trocar(gradual);
  }

  /** Novo orçamento (outro tamanho de tela ou "reduzir efeitos"): refaz o efeito atual com as novas contagens, sem transição. */
  definirOrcamento(orcamento: Orcamento): void {
    this.orcamento = orcamento;
    this.trocar(false);
  }

  atualizar(dt: number): void {
    this.tempo += dt;
    if (this.atual) {
      this.atual.efeito.atualizar(dt, this.tempo);
      avancarDesvanecer(this.atual, dt, true);
      this.atual.efeito.definirIntensidade?.(this.atual.desvanecedor.fator);
    }
    for (const p of [...this.saindo]) {
      p.efeito.atualizar(dt, this.tempo);
      const terminou = avancarDesvanecer(p, dt, false);
      p.efeito.definirIntensidade?.(p.desvanecedor.fator);
      if (terminou) {
        this.saindo.splice(this.saindo.indexOf(p), 1);
        this.descartar(p);
      }
    }
  }

  dispose(): void {
    if (this.atual) this.descartar(this.atual);
    this.atual = null;
    for (const p of this.saindo.splice(0)) this.descartar(p);
    this.estacao = null;
  }

  private trocar(gradual: boolean): void {
    if (this.atual) {
      if (gradual) this.saindo.push(this.atual);
      else this.descartar(this.atual);
      this.atual = null;
    }
    if (!gradual) for (const p of this.saindo.splice(0)) this.descartar(p);
    if (!this.estacao) return;
    const efeito = FABRICAS[this.estacao]({ orcamento: this.orcamento, ...this.acoes });
    this.scene.add(efeito.grupo);
    const desvanecedor = new Desvanecedor(efeito.grupo);
    this.atual = { efeito, desvanecedor, progresso: gradual ? 0 : 1 };
    desvanecedor.definir(gradual ? 0 : 1);
  }

  private descartar(p: Presente): void {
    this.scene.remove(p.efeito.grupo);
    p.efeito.dispose();
  }
}

/** Para os testes: um efeito vazio. */
export function efeitoVazio(): EfeitoDeClima {
  return { grupo: new Group(), atualizar() {}, dispose() {} };
}
