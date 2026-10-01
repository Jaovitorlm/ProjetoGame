// Controle da câmera da mesa: arrastar gira, pinça e toque aproximam, giro ocioso, acompanhar o peão e tremor.
import { Plane, Raycaster, Vector2, Vector3, type PerspectiveCamera } from 'three';
import { poseDaCamera, type LayoutMesa } from './camera';
import { deltaDoArraste, somarInclinacao } from './gesto';
import type { AlvoDaCamera } from './diretor';
import { TOPO, casaNoPonto, poseDaCasa } from './geometria';
import { misturar } from './trajetoria';

export interface OpcoesDoControle {
  canvas: HTMLCanvasElement;
  camera: PerspectiveCamera;
  layout: LayoutMesa;
  giroAutomatico: boolean;
  /** `casa` é a casa em que a mesa aproximou (para o botão de detalhes), ou null ao voltar. */
  aoMudarZoom?: (aproximado: boolean, casa: number | null) => void;
  /** O jogador mexeu na câmera: o diretor espera ele ficar parado antes de voltar a dirigir. */
  aoInteragir?: () => void;
}

const PX_ARRASTE = 8;
const SEGUNDOS_OCIOSO = 3;
const GIRO_OCIOSO = 0.05;
const DECAIMENTO_TREMOR = 3.2;

export class ControleDeCamera {
  private giro = 0;
  private inclinacao = 0;
  private zoom = 0;
  private readonly focoAtual = new Vector2(0, 0);
  private zoomAlvo = 0;
  private readonly focoAlvo = new Vector2(0, 0);
  private ultimaInteracao = performance.now();
  private giroAutomatico: boolean;
  private tremor = 0;

  private readonly ponteiros = new Map<number, { x: number; y: number }>();
  private arrastou = false;
  private distanciaPinca = 0;
  private aproximadoAvisado = false;
  private readonly raio = new Raycaster();
  private readonly plano = new Plane(new Vector3(0, 1, 0), -TOPO);
  private readonly ponto = new Vector3();
  private readonly ndc = new Vector2();

  constructor(private readonly opcoes: OpcoesDoControle) {
    this.giroAutomatico = opcoes.giroAutomatico;
  }

  ligar(): void {
    const { canvas } = this.opcoes;
    canvas.addEventListener('pointerdown', this.aoPressionar);
    canvas.addEventListener('pointermove', this.aoMover);
    canvas.addEventListener('pointerup', this.aoSoltar);
    canvas.addEventListener('pointercancel', this.aoCancelar);
  }

  desligar(): void {
    const { canvas } = this.opcoes;
    canvas.removeEventListener('pointerdown', this.aoPressionar);
    canvas.removeEventListener('pointermove', this.aoMover);
    canvas.removeEventListener('pointerup', this.aoSoltar);
    canvas.removeEventListener('pointercancel', this.aoCancelar);
  }

  definirGiroAutomatico(ligado: boolean): void {
    this.giroAutomatico = ligado;
  }

  /** Sacode a câmera (trovão). Decai sozinho. */
  tremer(forca: number): void {
    this.tremor = Math.max(this.tremor, forca);
  }

  voltarMesa(): void {
    this.zoomAlvo = 0;
    this.focoAlvo.set(0, 0);
    this.avisarZoom(false);
    this.ultimaInteracao = performance.now();
  }

  /**
   * Posiciona a câmera. `alvo` é o que o diretor quer mostrar agora (null = visão padrão); o jogador mexendo
   * na câmera sempre ganha. `ocupado` pausa o giro ocioso e `taxa` é a pressa da transição (maior = mais rápido).
   */
  atualizar(dt: number, agora: number, alvo: AlvoDaCamera | null, ocupado: boolean, taxa: number): void {
    const { camera, layout } = this.opcoes;
    const pov = layout === 'pov';
    const automatico = alvo !== null && this.zoomAlvo === 0 && this.ponteiros.size === 0;
    const ocioso = agora - this.ultimaInteracao > SEGUNDOS_OCIOSO * 1000;
    if (pov && this.giroAutomatico && ocioso && !ocupado && this.zoomAlvo === 0 && this.ponteiros.size === 0) {
      this.giro += dt * GIRO_OCIOSO;
    }
    const zoomAlvo = automatico ? alvo.zoom : this.zoomAlvo;
    const focoX = automatico ? alvo.x : this.focoAlvo.x;
    const focoZ = automatico ? alvo.z : this.focoAlvo.y;
    const k = 1 - Math.exp(-dt * taxa);
    this.zoom = misturar(this.zoom, zoomAlvo, k);
    this.focoAtual.x = misturar(this.focoAtual.x, focoX, k);
    this.focoAtual.y = misturar(this.focoAtual.y, focoZ, k);
    const pose = poseDaCamera({
      layout,
      aspecto: camera.aspect,
      giro: layout === 'tela' ? 0 : this.giro,
      zoom: this.zoom,
      foco: { x: this.focoAtual.x, z: this.focoAtual.y },
      inclinacao: this.inclinacao,
    });
    camera.position.set(...pose.posicao);
    if (this.tremor > 0.001) {
      camera.position.x += (Math.random() - 0.5) * this.tremor;
      camera.position.y += (Math.random() - 0.5) * this.tremor;
      this.tremor *= Math.exp(-dt * DECAIMENTO_TREMOR);
    }
    camera.lookAt(...pose.alvo);
    if (camera.fov !== pose.fov) {
      camera.fov = pose.fov;
      camera.updateProjectionMatrix();
    }
  }

  private readonly aoPressionar = (e: PointerEvent): void => {
    this.opcoes.canvas.setPointerCapture(e.pointerId);
    this.ponteiros.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.opcoes.aoInteragir?.();
    this.arrastou = this.ponteiros.size > 1;
    this.distanciaPinca = this.distanciaEntrePonteiros();
    this.ultimaInteracao = performance.now();
  };

  private readonly aoMover = (e: PointerEvent): void => {
    const anterior = this.ponteiros.get(e.pointerId);
    if (!anterior || this.opcoes.layout !== 'pov') return;
    this.ultimaInteracao = performance.now();
    this.opcoes.aoInteragir?.();
    if (this.ponteiros.size >= 2) {
      this.ponteiros.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const dist = this.distanciaEntrePonteiros();
      if (this.distanciaPinca > 0) {
        const novo = Math.min(1, Math.max(0, this.zoomAlvo + (dist - this.distanciaPinca) / 260));
        if (novo !== this.zoomAlvo) {
          this.zoomAlvo = novo;
          this.avisarZoom(novo > 0.3, null);
        }
      }
      this.distanciaPinca = dist;
      this.arrastou = true;
      return;
    }
    const dx = e.clientX - anterior.x;
    const dy = e.clientY - anterior.y;
    if (!this.arrastou && Math.hypot(dx, dy) < PX_ARRASTE) return;
    this.arrastou = true;
    const delta = deltaDoArraste(dx, dy);
    this.giro += delta.giro;
    this.inclinacao = somarInclinacao(this.inclinacao, delta.inclinacao);
    this.ponteiros.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };

  private readonly aoSoltar = (e: PointerEvent): void => {
    if (!this.ponteiros.delete(e.pointerId)) return;
    this.ultimaInteracao = performance.now();
    if (!this.arrastou && this.opcoes.layout === 'pov') this.tocar(e.clientX, e.clientY);
    if (this.ponteiros.size === 0) this.arrastou = false;
  };

  private readonly aoCancelar = (e: PointerEvent): void => {
    this.ponteiros.delete(e.pointerId);
    if (this.ponteiros.size === 0) this.arrastou = false;
  };

  private distanciaEntrePonteiros(): number {
    const [a, b] = [...this.ponteiros.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }

  /** Um toque aproxima da casa tocada; outro toque (fora de arraste ou pinça) volta à visão da mesa. */
  private tocar(clienteX: number, clienteY: number): void {
    if (this.zoomAlvo >= 0.3) {
      this.voltarMesa();
      return;
    }
    const { canvas, camera } = this.opcoes;
    const ret = canvas.getBoundingClientRect();
    this.ndc.set(((clienteX - ret.left) / ret.width) * 2 - 1, -((clienteY - ret.top) / ret.height) * 2 + 1);
    this.raio.setFromCamera(this.ndc, camera);
    if (!this.raio.ray.intersectPlane(this.plano, this.ponto)) return;
    const pos = casaNoPonto(this.ponto.x, this.ponto.z);
    const centro = pos !== null ? poseDaCasa(pos) : this.ponto;
    this.focoAlvo.set(centro.x, centro.z);
    this.zoomAlvo = 1;
    this.avisarZoom(true, pos);
  }

  private avisarZoom(aproximado: boolean, casa: number | null = null): void {
    if (aproximado === this.aproximadoAvisado) return;
    this.aproximadoAvisado = aproximado;
    this.opcoes.aoMudarZoom?.(aproximado, casa);
  }
}
