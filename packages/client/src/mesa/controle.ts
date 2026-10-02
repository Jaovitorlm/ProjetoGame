// Controle da câmera da mesa: arrastar gira (ou, com zoom, arrasta a mesa), a pinça aproxima no ponto entre os dedos,
// toque numa casa aproxima dela e abre o detalhe, giro ocioso, acompanhar o peão e tremor.
import { Plane, Raycaster, Vector2, Vector3, type PerspectiveCamera } from 'three';
import { ZOOM_MAXIMO, poseDaCamera, recuoDaMesa, type LayoutMesa } from './camera';
import { deltaDoArraste, somarInclinacao } from './gesto';
import type { AlvoDaCamera } from './diretor';
import { LADO, TOPO, casaNoPonto, poseDaCasa } from './geometria';
import { centroDepoisDoGesto, diferencaAngular, limitarCentro, type PontoDaMesa } from './pinca';
import { misturar } from './trajetoria';

export interface OpcoesDoControle {
  canvas: HTMLCanvasElement;
  camera: PerspectiveCamera;
  layout: LayoutMesa;
  giroAutomatico: boolean;
  aoMudarZoom?: (aproximado: boolean) => void;
  /** Toque numa casa do tabuleiro (para abrir o detalhe dela). A câmera já está indo para a casa. */
  aoTocarCasa?: (pos: number) => void;
  /** O jogador mexeu na câmera: o diretor espera ele ficar parado antes de voltar a dirigir. */
  aoInteragir?: () => void;
}

const PX_ARRASTE = 8;
const SEGUNDOS_OCIOSO = 3;
const GIRO_OCIOSO = 0.05;
const DECAIMENTO_TREMOR = 3.2;
/** Quantos pixels de abertura dos dedos valem uma unidade de zoom. */
const PX_POR_ZOOM = 200;
/** Acima deste zoom, um dedo arrasta a mesa em vez de girá-la. */
const ZOOM_PARA_ARRASTAR = 0.35;
/** Zoom em que a câmera enquadra uma casa tocada. */
const ZOOM_DA_CASA = 1.2;
/** Quanto a imagem sobe na tela (fração da altura) quando a folha de detalhes ocupa a parte de baixo. */
const DESLOCAMENTO_DA_FOLHA = 0.2;
const TAXA_DO_DESLOCAMENTO = 6;

export class ControleDeCamera {
  private giro = 0;
  /** Giro para onde a câmera vai sozinha (casa tocada); o jogador arrastando cancela. */
  private giroAlvo: number | null = null;
  private inclinacao = 0;
  private zoom = 0;
  private zoomAlvo = 0;
  /** Ponto da mesa que a câmera olha (sem o recuo da mão de cartas). */
  private readonly centroAtual = new Vector2(0, 0);
  private readonly centroAlvo = new Vector2(0, 0);
  /** Quanto a imagem está deslocada para cima, como fração da altura da tela (abre espaço para a folha de detalhes). */
  private deslocamento = 0;
  private deslocamentoAlvo = 0;
  private aberturaPendente: ReturnType<typeof setTimeout> | null = null;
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
  /** Ponto para onde a câmera olha na pose atual (o tremor sacode a posição, mas continua olhando para ele). */
  private readonly alvoDaPose = new Vector3();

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
    if (this.aberturaPendente !== null) clearTimeout(this.aberturaPendente);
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
    this.centroAlvo.set(0, 0);
    this.giroAlvo = null;
    this.deslocamentoAlvo = 0;
    this.avisarZoom(false);
    this.ultimaInteracao = performance.now();
  }

  /**
   * Aproxima da casa `pos`: a câmera vai para o lado de fora dela (onde o texto da casa fica de pé) e a casa sobe para a
   * metade de cima da tela, deixando embaixo espaço para a folha de detalhes.
   */
  focarCasa(pos: number): void {
    if (this.opcoes.layout !== 'pov') return;
    const casa = poseDaCasa(pos);
    const recuo = recuoDaMesa(ZOOM_DA_CASA, casa.giro);
    this.zoomAlvo = ZOOM_DA_CASA;
    this.centroAlvo.set(casa.x - recuo.x, casa.z - recuo.z);
    this.giroAlvo = casa.giro;
    this.deslocamentoAlvo = DESLOCAMENTO_DA_FOLHA;
    this.avisarZoom(true);
    this.ultimaInteracao = performance.now();
    this.opcoes.aoInteragir?.();
  }

  /**
   * Posiciona a câmera. `alvo` é o que o diretor quer mostrar agora (null = visão padrão); o jogador mexendo
   * na câmera sempre ganha. `ocupado` pausa o giro ocioso e `taxa` é a pressa da transição (maior = mais rápido).
   */
  atualizar(dt: number, agora: number, alvo: AlvoDaCamera | null, ocupado: boolean, taxa: number): void {
    const pov = this.opcoes.layout === 'pov';
    const manipulando = this.ponteiros.size > 0 && this.arrastou;
    const automatico = alvo !== null && this.zoomAlvo === 0 && this.ponteiros.size === 0;
    const ocioso = agora - this.ultimaInteracao > SEGUNDOS_OCIOSO * 1000;
    if (pov && this.giroAutomatico && ocioso && !ocupado && this.zoomAlvo === 0 && this.ponteiros.size === 0) {
      this.giro += dt * GIRO_OCIOSO;
    }
    const zoomAlvo = automatico ? alvo.zoom : this.zoomAlvo;
    const centroX = automatico ? alvo.x * alvo.zoom : this.centroAlvo.x;
    const centroZ = automatico ? alvo.z * alvo.zoom : this.centroAlvo.y;
    // Com os dedos na tela a câmera segue o gesto sem suavizar: o ponto sob o dedo precisa ficar sob o dedo.
    const k = manipulando ? 1 : 1 - Math.exp(-dt * taxa);
    this.zoom = misturar(this.zoom, zoomAlvo, k);
    this.centroAtual.x = misturar(this.centroAtual.x, centroX, k);
    this.centroAtual.y = misturar(this.centroAtual.y, centroZ, k);
    if (this.giroAlvo !== null && !manipulando) {
      const falta = diferencaAngular(this.giro, this.giroAlvo);
      this.giro += falta * k;
      if (Math.abs(falta) < 0.002) {
        this.giro = this.giroAlvo;
        this.giroAlvo = null;
      }
    }
    this.deslocamento = misturar(this.deslocamento, this.deslocamentoAlvo, 1 - Math.exp(-dt * TAXA_DO_DESLOCAMENTO));
    this.posicionar();
    const { camera } = this.opcoes;
    if (this.tremor > 0.001) {
      camera.position.x += (Math.random() - 0.5) * this.tremor;
      camera.position.y += (Math.random() - 0.5) * this.tremor;
      this.tremor *= Math.exp(-dt * DECAIMENTO_TREMOR);
      camera.lookAt(this.alvoDaPose);
    }
  }

  /** Coloca a câmera na pose do estado atual (zoom, centro, giro, inclinação) e aplica o deslocamento da imagem. */
  private posicionar(): void {
    const { camera, canvas, layout } = this.opcoes;
    // Na tela principal o zoom é moderado e o foco vale `foco * zoom`; no POV a câmera olha direto o centro.
    const zoomSeguro = Math.max(this.zoom, 0.05);
    const pose = poseDaCamera({
      layout,
      aspecto: camera.aspect,
      giro: layout === 'tela' ? 0 : this.giro,
      zoom: this.zoom,
      foco: { x: this.centroAtual.x / zoomSeguro, z: this.centroAtual.y / zoomSeguro },
      centro: { x: this.centroAtual.x, z: this.centroAtual.y },
      inclinacao: this.inclinacao,
    });
    camera.position.set(...pose.posicao);
    this.alvoDaPose.set(...pose.alvo);
    camera.lookAt(this.alvoDaPose);
    if (camera.fov !== pose.fov) camera.fov = pose.fov;
    if (this.deslocamento > 0.001 && canvas.clientHeight > 0) {
      const largura = canvas.clientWidth;
      const altura = canvas.clientHeight;
      camera.setViewOffset(largura, altura, 0, Math.round(this.deslocamento * altura), largura, altura);
    } else {
      if (camera.view?.enabled) camera.clearViewOffset();
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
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
      const medioAntes = this.pontoMedio();
      this.ponteiros.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const distancia = this.distanciaEntrePonteiros();
      if (this.distanciaPinca > 0) this.pincar(medioAntes, this.pontoMedio(), distancia);
      this.distanciaPinca = distancia;
      this.arrastou = true;
      this.giroAlvo = null;
      return;
    }
    const dx = e.clientX - anterior.x;
    const dy = e.clientY - anterior.y;
    if (!this.arrastou && Math.hypot(dx, dy) < PX_ARRASTE) return;
    this.arrastou = true;
    this.giroAlvo = null;
    if (this.zoomAlvo > ZOOM_PARA_ARRASTAR) {
      this.arrastarMesa(anterior, { x: e.clientX, y: e.clientY });
    } else {
      const delta = deltaDoArraste(dx, dy);
      this.giro += delta.giro;
      this.inclinacao = somarInclinacao(this.inclinacao, delta.inclinacao);
    }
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

  private pontoMedio(): { x: number; y: number } {
    const [a, b] = [...this.ponteiros.values()];
    return a && b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : (a ?? { x: 0, y: 0 });
  }

  /** Onde um ponto da tela toca o tabuleiro, com a câmera como está agora; null se aponta para o céu. */
  private pontoNaMesa(clienteX: number, clienteY: number): PontoDaMesa | null {
    const { canvas, camera } = this.opcoes;
    const ret = canvas.getBoundingClientRect();
    this.ndc.set(((clienteX - ret.left) / ret.width) * 2 - 1, -((clienteY - ret.top) / ret.height) * 2 + 1);
    this.raio.setFromCamera(this.ndc, camera);
    return this.raio.ray.intersectPlane(this.plano, this.ponto) ? { x: this.ponto.x, z: this.ponto.z } : null;
  }

  /** Pinça: aproxima ou afasta no ponto entre os dedos e leva a mesa junto quando os dedos andam. */
  private pincar(medioAntes: { x: number; y: number }, medioDepois: { x: number; y: number }, distancia: number): void {
    const zoomNovo = Math.min(ZOOM_MAXIMO, Math.max(0, this.zoomAlvo + (distancia - this.distanciaPinca) / PX_POR_ZOOM));
    const antes = this.pontoNaMesa(medioAntes.x, medioAntes.y);
    const depois = this.pontoNaMesa(medioDepois.x, medioDepois.y);
    if (antes && depois && zoomNovo > 0) {
      const centro = centroDepoisDoGesto({
        centro: { x: this.centroAlvo.x, z: this.centroAlvo.y },
        giro: this.giro,
        zoomAntes: this.zoomAlvo,
        zoomDepois: zoomNovo,
        pontoAntes: antes,
        pontoDepois: depois,
      });
      const limitado = limitarCentro(centro, LADO / 2);
      this.centroAlvo.set(limitado.x, limitado.z);
    }
    // Sem zoom, a mesa volta ao centro.
    if (zoomNovo === 0) this.centroAlvo.set(0, 0);
    this.zoomAlvo = zoomNovo;
    this.avisarZoom(zoomNovo > 0.3);
    this.sincronizarComOGesto();
  }

  /** Com zoom, um dedo arrasta a mesa: o ponto sob o dedo acompanha o dedo. */
  private arrastarMesa(de: { x: number; y: number }, para: { x: number; y: number }): void {
    const antes = this.pontoNaMesa(de.x, de.y);
    const depois = this.pontoNaMesa(para.x, para.y);
    if (!antes || !depois) return;
    const limitado = limitarCentro(
      { x: this.centroAlvo.x + antes.x - depois.x, z: this.centroAlvo.y + antes.z - depois.z },
      LADO / 2,
    );
    this.centroAlvo.set(limitado.x, limitado.z);
    this.sincronizarComOGesto();
  }

  /**
   * Leva a câmera na hora ao estado do gesto. Vários eventos chegam entre dois quadros e cada um mede o tabuleiro com
   * a câmera: ela precisa estar onde o estado diz, senão o ponto sob o dedo escorrega.
   */
  private sincronizarComOGesto(): void {
    this.zoom = this.zoomAlvo;
    this.centroAtual.copy(this.centroAlvo);
    this.posicionar();
  }

  /** Toque (fora de arraste ou pinça) numa casa aproxima dela e abre o detalhe; fora das casas, com a mesa aproximada, volta à visão da mesa. */
  private tocar(clienteX: number, clienteY: number): void {
    const ponto = this.pontoNaMesa(clienteX, clienteY);
    const pos = ponto ? casaNoPonto(ponto.x, ponto.z) : null;
    if (pos !== null) {
      this.focarCasa(pos);
      // O painel só pode abrir depois do `click` que o navegador gera deste mesmo toque: se abrisse antes,
      // esse click poderia cair em cima dele e fechá-lo na hora.
      this.aberturaPendente = setTimeout(() => this.opcoes.aoTocarCasa?.(pos), 0);
    } else if (this.zoomAlvo >= 0.3) {
      this.voltarMesa();
    }
  }

  private avisarZoom(aproximado: boolean): void {
    if (aproximado === this.aproximadoAvisado) return;
    this.aproximadoAvisado = aproximado;
    this.opcoes.aoMudarZoom?.(aproximado);
  }
}
