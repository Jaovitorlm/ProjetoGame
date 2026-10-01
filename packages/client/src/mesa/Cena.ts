// Cena 3D da mesa. É um módulo profundo: o Svelte só cria o canvas e entrega o estado público e os
// eventos do servidor; tudo de Three.js (renderizador, câmera, animações) fica aqui dentro.
import {
  AmbientLight, Color, DirectionalLight, Fog, Group, HemisphereLight, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Plane, Raycaster, RepeatWrapping, Scene, Sprite,
  SpriteMaterial, SphereGeometry, Vector2, Vector3, WebGLRenderer, BoxGeometry, SRGBColorSpace, type Texture,
} from 'three';
import { TABULEIRO, ehCompravel, seloEstacao, tomSeloEstacao, type Estacao, type TomSelo, type EstadoPublico, type Evento, type JogadorId } from '@bi/shared';
import { somCurto } from '../lib/som';
import { Animador } from './animador';
import { poseDaCamera, type LayoutMesa } from './camera';
import { FACES_DO_CUBO, rotacaoFaceCima } from './dados';
import { AMBIENTES, corDoTom } from './estacoes';
import { FilaAnimacoes, planejar, type OpcoesDoPasso, type Passo } from './fila';
import {
  CANTO, LADO, LARGURA_CASA, TOPO, casaNoPonto, distribuirPeoes, poseDaCasa, posicaoDoPeao,
} from './geometria';
import {
  LADO_DADO, Recursos, criarCasinha, criarCondominio, criarDado, criarKit, criarMoeda, criarPeao,
  geometriaDoDado, materiaisDoDado,
} from './objetos';
import { arcoDoPulo, elasticoSaida, escalaDoPulo, misturar, suavizar } from './trajetoria';
import {
  texturaDaCasa, texturaDaHipoteca, texturaDoCentro, texturaDoChao, texturaDoSelo,
} from './texturas';

export interface OpcoesDaCena {
  canvas: HTMLCanvasElement;
  layout: LayoutMesa;
  giroAutomatico: boolean;
  /** `casa` é a casa em que a mesa aproximou (para o botão de detalhes), ou null ao voltar. */
  aoMudarZoom?: (aproximado: boolean, casa: number | null) => void;
  /** Id do jogador deste aparelho e o elemento (chip de dinheiro) para onde voam as moedas que ele recebe. */
  jogadorLocal?: () => JogadorId | null;
  alvoDasMoedas?: () => HTMLElement | null;
  /** Avisa quando começa e quando termina de tocar animações (para mostrar o botão de pular). */
  aoOcupar?: (ocupada: boolean) => void;
  aoErro: (erro: unknown) => void;
}

interface Casa3D {
  pivo: Group;
  marcador: Mesh;
  hipoteca: Mesh;
  casinhas: Group[];
  condominio: Group | null;
  selo: Sprite | null;
  seloTexto: string | null;
  construcoes: number;
}

interface Peao3D {
  grupo: Group;
  /** Muda quando o estado verdadeiro é aplicado: animações antigas param de mexer no peão. */
  geracao: number;
}

const PX_ARRASTE = 8;
const SEGUNDOS_OCIOSO = 3;
const GIRO_OCIOSO = 0.05;
const ZOOM_SEGUINDO = 0.6;
const REPOUSO_DADOS: [number, number][] = [[-0.75, 0.35], [0.75, -0.1]];
const LOTES_PARA_PULAR = 4;
const MAXIMO_POEIRA = 32;
const MAXIMO_MOEDAS = 14;

function chaoRachadoTextura(): Texture {
  const t = texturaDoChao();
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(10, 10);
  return t;
}

async function esperarFontes(): Promise<void> {
  try {
    await Promise.race([
      Promise.all([document.fonts.load('700 22px Figtree'), document.fonts.load('800 40px "Baloo 2"')]),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  } catch {
    /* sem fontes carregadas as texturas usam a fonte do sistema */
  }
}

export class CenaMesa {
  static async criar(opcoes: OpcoesDaCena): Promise<CenaMesa> {
    await esperarFontes();
    const cena = new CenaMesa(opcoes);
    try {
      cena.montar();
    } catch (erro) {
      cena.dispose();
      throw erro;
    }
    return cena;
  }

  private readonly rec = new Recursos();
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(38, 1, 0.1, 200);
  private readonly animador = new Animador();
  private readonly fila: FilaAnimacoes;
  private readonly layout: LayoutMesa;

  private readonly casas: Casa3D[] = [];
  private readonly peoes = new Map<JogadorId, Peao3D>();
  private readonly materiaisDono = new Map<string, MeshLambertMaterial>();
  private readonly materiaisSelo = new Map<string, SpriteMaterial>();
  private readonly kit = criarKit(this.rec);
  private readonly dados: Group[] = [];
  private readonly poeira: Mesh[] = [];
  private readonly moedas: Mesh[] = [];
  private proximaPoeira = 0;
  private proximaMoeda = 0;

  private readonly luzAmbiente = new HemisphereLight(0xffffff, 0x886644, 1);
  private readonly luzDoSol = new DirectionalLight(0xffffff, 3);
  private readonly corCeu = new Color(0x222222);
  private readonly corMesa = new Color(0x555555);
  private readonly corAmbiente = new Color(0xffffff);
  private readonly corSol = new Color(0xffffff);
  private readonly alvoCeu = new Color();
  private readonly alvoMesa = new Color();
  private readonly alvoAmbiente = new Color();
  private readonly alvoSol = new Color();
  private intensidadeAmbiente = 1.6;
  private intensidadeSol = 3;
  private rachaduras = 0;
  private estacaoAtual: Estacao | null = null;
  private readonly chao = new Mesh(
    this.rec.geo(new PlaneGeometry(120, 120)),
    this.rec.seguir(new MeshLambertMaterial({ color: this.corMesa })),
  );
  private readonly chaoRachado = new Mesh(
    this.rec.geo(new PlaneGeometry(120, 120)),
    this.rec.seguir(new MeshBasicMaterial({ map: this.rec.textura(chaoRachadoTextura()), transparent: true, opacity: 0, depthWrite: false })),
  );

  private publico: EstadoPublico | null = null;
  private seguir: Group | null = null;

  private giro = 0;
  private zoom = 0;
  private focoAtual = new Vector2(0, 0);
  private zoomAlvo = 0;
  private focoAlvo = new Vector2(0, 0);
  private ultimaInteracao = performance.now();
  private giroAutomatico: boolean;
  private tempo = 0;

  private raf = 0;
  private ultimoQuadro = 0;
  private descartada = false;
  private readonly observador: ResizeObserver;
  private readonly ponteiros = new Map<number, { x: number; y: number }>();
  private arrastou = false;
  private distanciaPinca = 0;
  private aproximadoAvisado = false;
  private readonly raio = new Raycaster();
  private readonly plano = new Plane(new Vector3(0, 1, 0), -TOPO);

  /** Velocidade do passo em andamento (já inclui o botão de acelerar e o atraso da fila). */
  private velocidade = 1;
  private avisouOcupada = false;

  private constructor(private readonly opcoes: OpcoesDaCena) {
    this.layout = opcoes.layout;
    this.giroAutomatico = opcoes.giroAutomatico;
    try {
      this.renderer = new WebGLRenderer({ canvas: opcoes.canvas, antialias: true, powerPreference: 'high-performance' });
    } catch (erro) {
      throw new Error('WebGL indisponível neste aparelho.', { cause: erro });
    }
    this.fila = new FilaAnimacoes({
      executar: (passo, o) => this.executar(passo, o),
      aplicarFinal: (pub) => this.sincronizar(pub),
      aoPular: () => this.animador.completarTudo(),
      aoErro: opcoes.aoErro,
    });
    this.observador = new ResizeObserver(() => this.redimensionar());
  }

  /** Monta a cena. Se algo falhar no meio, `criar` descarta o que já foi alocado. */
  private montar(): void {
    const { canvas } = this.opcoes;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;

    this.scene.background = this.corCeu;
    this.scene.fog = new Fog(this.corCeu, 30, 80);
    this.scene.add(this.luzAmbiente, new AmbientLight(0xffffff, 0.15));
    this.luzDoSol.position.set(6, 14, 8);
    this.luzDoSol.castShadow = true;
    this.luzDoSol.shadow.mapSize.set(1024, 1024);
    Object.assign(this.luzDoSol.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 });
    this.scene.add(this.luzDoSol);

    this.chao.rotation.x = -Math.PI / 2;
    this.chao.position.y = -0.21;
    this.chao.receiveShadow = true;
    this.chaoRachado.rotation.x = -Math.PI / 2;
    this.chaoRachado.position.y = -0.205;
    this.scene.add(this.chao, this.chaoRachado);

    this.montarTabuleiro();
    this.montarDados();
    this.montarPools();

    canvas.addEventListener('pointerdown', this.aoPressionar);
    canvas.addEventListener('pointermove', this.aoMover);
    canvas.addEventListener('pointerup', this.aoSoltar);
    canvas.addEventListener('pointercancel', this.aoCancelar);
    document.addEventListener('visibilitychange', this.aoMudarVisibilidade);
    window.addEventListener('pageshow', this.aoMudarVisibilidade);
    this.observador.observe(canvas);
    this.redimensionar();
    this.iniciar();
  }

  // Interface pública

  /** Estado verdadeiro + eventos do passo: a fila anima os eventos e termina mostrando o estado. */
  atualizar(publico: EstadoPublico, eventos: Evento[]): void {
    if (this.descartada) return;
    this.fila.enfileirar({ passos: planejar(eventos), publico });
    // Aba oculta não desenha quadros, e um atraso grande não vale a pena assistir: só mostra o resultado.
    if (document.hidden || this.fila.atrasados >= LOTES_PARA_PULAR) this.fila.pular();
  }

  pular(): void {
    this.fila.pular();
  }

  /** Multiplicador escolhido pelo jogador para a velocidade das animações. */
  definirVelocidade(v: number): void {
    this.fila.aceleracao = v;
  }

  definirGiroAutomatico(ligado: boolean): void {
    this.giroAutomatico = ligado;
  }

  voltarMesa(): void {
    this.zoomAlvo = 0;
    this.focoAlvo.set(0, 0);
    this.avisarZoom(false);
    this.ultimaInteracao = performance.now();
  }

  dispose(): void {
    if (this.descartada) return;
    this.descartada = true;
    this.parar();
    const { canvas } = this.opcoes;
    canvas.removeEventListener('pointerdown', this.aoPressionar);
    canvas.removeEventListener('pointermove', this.aoMover);
    canvas.removeEventListener('pointerup', this.aoSoltar);
    canvas.removeEventListener('pointercancel', this.aoCancelar);
    document.removeEventListener('visibilitychange', this.aoMudarVisibilidade);
    window.removeEventListener('pageshow', this.aoMudarVisibilidade);
    this.observador.disconnect();
    this.animador.completarTudo();
    this.rec.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  // Montagem

  private montarTabuleiro(): void {
    const tab = new Group();
    this.scene.add(tab);
    const anisotropia = this.renderer.capabilities.getMaxAnisotropy();
    const baseMesa = new Mesh(this.rec.geo(new BoxGeometry(LADO + 0.4, 0.4, LADO + 0.4)), this.rec.material(0x5a3a22));
    baseMesa.receiveShadow = true;
    baseMesa.castShadow = true;
    tab.add(baseMesa);

    const hipotecaMat = this.rec.seguir(
      new MeshBasicMaterial({ map: this.rec.textura(texturaDaHipoteca()), transparent: true, depthWrite: false }),
    );
    const geoCasa = this.rec.geo(new PlaneGeometry(LARGURA_CASA, CANTO));
    const geoCanto = this.rec.geo(new PlaneGeometry(CANTO, CANTO));
    const geoMarcador = this.rec.geo(new BoxGeometry(LARGURA_CASA * 0.86, 0.07, 0.1));

    for (const casa of TABULEIRO) {
      const pose = poseDaCasa(casa.pos);
      const pivo = new Group();
      pivo.position.set(pose.x, TOPO, pose.z);
      pivo.rotation.y = pose.giro;
      const face = new Mesh(
        pose.canto ? geoCanto : geoCasa,
        this.rec.seguir(new MeshLambertMaterial({ map: this.rec.textura(texturaDaCasa(casa, anisotropia)) })),
      );
      face.rotation.x = -Math.PI / 2;
      face.receiveShadow = true;
      pivo.add(face);

      const hipoteca = new Mesh(pose.canto ? geoCanto : geoCasa, hipotecaMat);
      hipoteca.rotation.x = -Math.PI / 2;
      hipoteca.position.y = 0.012;
      hipoteca.visible = false;
      pivo.add(hipoteca);

      const marcador = new Mesh(geoMarcador, this.rec.material(0xffffff));
      marcador.position.set(0, 0.035, CANTO / 2 - 0.08);
      marcador.castShadow = true;
      marcador.visible = false;
      pivo.add(marcador);

      tab.add(pivo);
      this.casas.push({ pivo, marcador, hipoteca, casinhas: [], condominio: null, selo: null, seloTexto: null, construcoes: 0 });
    }

    const lado = LADO - 2 * CANTO;
    const centro = new Mesh(
      this.rec.geo(new PlaneGeometry(lado, lado)),
      this.rec.seguir(new MeshLambertMaterial({ map: this.rec.textura(texturaDoCentro(anisotropia)) })),
    );
    centro.rotation.x = -Math.PI / 2;
    centro.position.y = TOPO;
    centro.receiveShadow = true;
    tab.add(centro);
  }

  private montarDados(): void {
    const geometria = geometriaDoDado(this.rec);
    const materiais = materiaisDoDado(this.rec, FACES_DO_CUBO);
    for (let i = 0; i < 2; i++) {
      const dado = criarDado(geometria, materiais);
      dado.visible = false;
      this.scene.add(dado);
      this.dados.push(dado);
    }
  }

  private montarPools(): void {
    const geoPoeira = this.rec.geo(new SphereGeometry(0.07, 8, 6));
    for (let i = 0; i < MAXIMO_POEIRA; i++) {
      const m = new Mesh(geoPoeira, this.rec.seguir(new MeshBasicMaterial({ color: 0xf1e6cf, transparent: true, depthWrite: false })));
      m.visible = false;
      this.scene.add(m);
      this.poeira.push(m);
    }
    for (let i = 0; i < MAXIMO_MOEDAS; i++) {
      const m = criarMoeda(this.kit);
      m.visible = false;
      this.scene.add(m);
      this.moedas.push(m);
    }
  }

  // Estado verdadeiro

  private sincronizar(pub: EstadoPublico): void {
    if (this.descartada) return;
    this.publico = pub;
    this.definirEstacao(pub.estacao, this.estacaoAtual === null);
    const lugares = distribuirPeoes(pub.jogadores);
    for (const j of pub.jogadores) {
      const peao = this.garantirPeao(j.id, j.peao, j.cor);
      const lugar = lugares.get(j.id);
      peao.grupo.visible = !!lugar;
      peao.geracao++;
      if (!lugar) continue;
      const { x, z } = posicaoDoPeao(lugar);
      peao.grupo.position.set(x, TOPO, z);
      peao.grupo.scale.set(1, 1, 1);
    }
    for (const casa of TABULEIRO) {
      if (!ehCompravel(casa)) continue;
      const posse = pub.posses[casa.pos];
      const dono = posse?.dono ? pub.jogadores.find((j) => j.id === posse.dono) : undefined;
      this.mostrarDono(casa.pos, dono?.cor ?? null, false);
      this.mostrarConstrucoes(casa.pos, posse?.construcoes ?? 0, false);
      this.casas[casa.pos].hipoteca.visible = !!posse?.hipotecada;
      this.atualizarSelo(casa.pos, seloEstacao(pub, casa.pos), tomSeloEstacao(pub, casa.pos));
    }
    if (pub.ultimosDados) this.repousarDados(pub.ultimosDados);
  }

  private garantirPeao(id: JogadorId, tipo: EstadoPublico['jogadores'][number]['peao'], cor: string): Peao3D {
    const existente = this.peoes.get(id);
    if (existente) return existente;
    const grupo = criarPeao(this.rec, tipo, new Color(cor).getHex());
    this.scene.add(grupo);
    const peao = { grupo, geracao: 0 };
    this.peoes.set(id, peao);
    return peao;
  }

  private materialDoDono(cor: string): MeshLambertMaterial {
    let m = this.materiaisDono.get(cor);
    if (!m) {
      m = this.rec.seguir(new MeshLambertMaterial({ color: new Color(cor) }));
      this.materiaisDono.set(cor, m);
    }
    return m;
  }

  private mostrarDono(pos: number, cor: string | null, animar: boolean): Promise<void> {
    const marcador = this.casas[pos].marcador;
    if (!cor) {
      marcador.visible = false;
      return Promise.resolve();
    }
    marcador.material = this.materialDoDono(cor);
    const estavaVisivel = marcador.visible;
    marcador.visible = true;
    marcador.scale.set(1, 1, 1);
    if (!animar || estavaVisivel) return Promise.resolve();
    marcador.scale.set(0.01, 0.01, 0.01);
    return this.animador.tween(0.6 / this.velocidade, (t) => marcador.scale.setScalar(Math.max(elasticoSaida(t), 0.01)));
  }

  /** Mostra `n` casinhas (1 a 4) ou o condomínio (5), brotando só as que são novas. */
  private mostrarConstrucoes(pos: number, n: number, animar: boolean): Promise<void> {
    const casa = this.casas[pos];
    const antes = casa.construcoes;
    casa.construcoes = n;
    const promessas: Promise<void>[] = [];
    const queroCondominio = n >= 5;
    const casinhasAlvo = queroCondominio ? 0 : n;

    while (casa.casinhas.length > casinhasAlvo) {
      const sai = casa.casinhas.pop()!;
      promessas.push(this.sumir(casa.pivo, sai, animar));
    }
    while (casa.casinhas.length < casinhasAlvo) {
      const nova = criarCasinha(this.kit);
      casa.pivo.add(nova);
      casa.casinhas.push(nova);
      if (animar && casa.casinhas.length > antes) promessas.push(this.brotar(nova));
    }
    casa.casinhas.forEach((c, i) => c.position.set((i - (casa.casinhas.length - 1) / 2) * 0.2, 0, -CANTO / 2 + 0.17));

    if (!queroCondominio && casa.condominio) {
      promessas.push(this.sumir(casa.pivo, casa.condominio, animar));
      casa.condominio = null;
    }
    if (queroCondominio && !casa.condominio) {
      const predio = criarCondominio(this.kit);
      predio.position.set(0, 0, -CANTO / 2 + 0.17);
      casa.pivo.add(predio);
      casa.condominio = predio;
      if (animar) promessas.push(this.brotar(predio));
    }
    return Promise.all(promessas).then(() => undefined);
  }

  private brotar(objeto: Group): Promise<void> {
    objeto.scale.setScalar(0.01);
    return this.animador.tween(0.65 / this.velocidade, (t) => objeto.scale.setScalar(Math.max(elasticoSaida(t), 0.01)));
  }

  private sumir(pai: Group, objeto: Group, animar: boolean): Promise<void> {
    if (!animar) {
      pai.remove(objeto);
      return Promise.resolve();
    }
    return this.animador.tween(0.25 / this.velocidade, (t) => {
      objeto.scale.setScalar(Math.max(1 - t, 0.01));
      if (t >= 1) pai.remove(objeto);
    });
  }

  private atualizarSelo(pos: number, texto: string | null, tom: TomSelo | null): void {
    const casa = this.casas[pos];
    if (casa.seloTexto === texto) return;
    if (casa.selo) {
      casa.pivo.remove(casa.selo);
      casa.selo = null;
    }
    casa.seloTexto = texto;
    if (!texto || !tom) return;
    const sprite = new Sprite(this.materialDoSelo(texto, tom));
    sprite.scale.set(0.95, 0.475, 1);
    sprite.position.set(0, 1.05, 0);
    sprite.renderOrder = 10;
    sprite.userData.fase = pos;
    casa.pivo.add(sprite);
    casa.selo = sprite;
  }

  private materialDoSelo(texto: string, tom: TomSelo): SpriteMaterial {
    let material = this.materiaisSelo.get(texto);
    if (!material) {
      const mapa = this.rec.textura(texturaDoSelo(texto, corDoTom(tom)));
      material = this.rec.seguir(new SpriteMaterial({ map: mapa, depthTest: false }));
      this.materiaisSelo.set(texto, material);
    }
    return material;
  }

  private definirEstacao(estacao: Estacao, imediato: boolean): void {
    this.estacaoAtual = estacao;
    if (!imediato) return;
    const a = AMBIENTES[estacao];
    this.corCeu.set(a.ceu);
    this.corMesa.set(a.mesa);
    this.corAmbiente.set(a.luzAmbiente);
    this.corSol.set(a.sol);
    this.intensidadeAmbiente = a.intensidadeAmbiente;
    this.intensidadeSol = a.intensidadeSol;
    this.rachaduras = a.rachaduras;
  }

  private repousarDados(valores: [number, number]): void {
    this.dados.forEach((dado, i) => {
      const [x, z] = REPOUSO_DADOS[i];
      dado.visible = true;
      dado.position.set(x, TOPO + LADO_DADO / 2, z);
      dado.rotation.set(0, i ? -0.4 : 0.35, 0);
      dado.children[0].rotation.set(...rotacaoFaceCima(valores[i]));
    });
  }

  // Animações dos eventos

  private async executar(passo: Passo, o: OpcoesDoPasso): Promise<void> {
    if (o.instantaneo || this.descartada) return;
    this.velocidade = o.velocidade;
    switch (passo.tipo) {
      case 'dados': return this.rolarDados(passo.dados);
      case 'mover': return this.moverPeao(passo.jogador, passo.caminho, passo.direto);
      case 'moedas': return this.voarMoedas(passo.de, passo.para, passo.valor);
      case 'comprar': {
        const cor = this.publico?.jogadores.find((j) => j.id === passo.jogador)?.cor ?? null;
        return this.mostrarDono(passo.pos, cor, true);
      }
      case 'construir': return this.mostrarConstrucoes(passo.pos, passo.construcoes, true);
      case 'hipoteca':
        this.casas[passo.pos].hipoteca.visible = passo.ativa;
        return;
      case 'estacao':
        this.estacaoAtual = passo.estacao;
        return this.animador.espera(1.1 / this.velocidade);
    }
  }

  private async rolarDados(valores: [number, number]): Promise<void> {
    somCurto('dados');
    const duracao = 1.05 / this.velocidade;
    await Promise.all(
      this.dados.map((dado, i) => {
        const [rx, rz] = REPOUSO_DADOS[i];
        const ry = TOPO + LADO_DADO / 2;
        const sinal = i ? -1 : 1;
        const origem = new Vector3(-3.2 * sinal, 3.6, 2.6 + i);
        const alvo = rotacaoFaceCima(valores[i]);
        const giros: [number, number, number] = [sinal * 9.4, 6.3 * (i + 1), -sinal * 7.8];
        dado.visible = true;
        dado.rotation.set(0, i ? -0.4 : 0.35, 0);
        return this.animador.tween(duracao, (t) => {
          const livre = 1 - t;
          const quique = Math.abs(Math.cos(t * Math.PI * 2.5)) * livre ** 1.5 * 1.9;
          dado.position.set(misturar(origem.x, rx, suavizar(t)), ry + quique + livre * livre * (origem.y - ry) * 0.5, misturar(origem.z, rz, suavizar(t)));
          dado.children[0].rotation.set(alvo[0] + giros[0] * livre ** 2, alvo[1] + giros[1] * livre ** 2, alvo[2] + giros[2] * livre ** 2);
        });
      }),
    );
  }

  private async moverPeao(id: JogadorId, caminho: number[], direto: boolean): Promise<void> {
    const peao = this.peoes.get(id);
    if (!peao) return;
    this.seguir = peao.grupo;
    try {
      for (let i = 0; i < caminho.length; i++) {
        if (this.fila.pulada) break;
        await this.saltar(peao, caminho[i], direto, i === caminho.length - 1);
      }
    } finally {
      this.seguir = null;
    }
  }

  private async saltar(peao: Peao3D, pos: number, longo: boolean, ultimo: boolean): Promise<void> {
    const { grupo } = peao;
    const origem = grupo.position.clone();
    const destino = poseDaCasa(pos);
    const altura = longo ? 1.4 : 0.5;
    await this.animador.tween((longo ? 0.75 : 0.24) / this.velocidade, (t) => {
      const e = suavizar(t);
      grupo.position.set(misturar(origem.x, destino.x, e), TOPO + arcoDoPulo(t, altura), misturar(origem.z, destino.z, e));
      const s = escalaDoPulo(t, 0);
      grupo.scale.set(s.x, s.y, s.z);
    });
    grupo.position.y = TOPO;
    this.soltarPoeira(destino.x, destino.z);
    somCurto('pulo');
    const geracao = peao.geracao;
    const achatar = this.animador.tween(0.16 / this.velocidade, (u) => {
      // Se o estado verdadeiro já foi aplicado (pulou a animação), o peão não pode mais ser mexido.
      if (peao.geracao !== geracao) return;
      const s = escalaDoPulo(1, u);
      grupo.scale.set(s.x, s.y, s.z);
    });
    if (ultimo) await achatar;
  }

  private soltarPoeira(x: number, z: number): void {
    for (let i = 0; i < 4; i++) {
      const puff = this.poeira[this.proximaPoeira++ % this.poeira.length];
      const ang = (i / 4) * Math.PI * 2 + Math.random();
      const material = puff.material as MeshBasicMaterial;
      puff.visible = true;
      void this.animador.tween(0.45 / this.velocidade, (t) => {
        puff.position.set(x + Math.cos(ang) * t * 0.32, TOPO + 0.06 + t * 0.12, z + Math.sin(ang) * t * 0.32);
        puff.scale.setScalar(0.6 + t * 0.9);
        material.opacity = 0.7 * (1 - t);
        if (t >= 1) puff.visible = false;
      });
    }
  }

  private posicaoDe(id: JogadorId | null): Vector3 {
    const peao = id ? this.peoes.get(id) : undefined;
    return peao ? peao.grupo.position.clone() : new Vector3(0, TOPO, 0);
  }

  /** Ponto do espaço 3D "dentro" do chip de dinheiro na tela, para as moedas do jogador local irem até ele. */
  private pontoDoChip(): Vector3 | null {
    const chip = this.opcoes.alvoDasMoedas?.();
    if (!chip || this.layout !== 'pov') return null;
    const alvo = chip.getBoundingClientRect();
    const tela = this.opcoes.canvas.getBoundingClientRect();
    if (alvo.width === 0 || tela.width === 0) return null;
    const ndc = new Vector2(
      ((alvo.left + alvo.width / 2 - tela.left) / tela.width) * 2 - 1,
      -((alvo.top + alvo.height / 2 - tela.top) / tela.height) * 2 + 1,
    );
    this.raio.setFromCamera(ndc, this.camera);
    return this.raio.ray.at(4, new Vector3());
  }

  private pontoDoJogador(id: JogadorId | null): Vector3 {
    if (id && id === this.opcoes.jogadorLocal?.()) {
      const chip = this.pontoDoChip();
      if (chip) return chip;
    }
    const p = this.posicaoDe(id);
    p.y += 0.6;
    return p;
  }

  private async voarMoedas(de: JogadorId | null, para: JogadorId | null, valor: number): Promise<void> {
    const origem = this.pontoDoJogador(de);
    const destino = this.pontoDoJogador(para);
    const quantas = Math.min(MAXIMO_MOEDAS, Math.max(3, Math.round(valor / 40)));
    const voos: Promise<void>[] = [];
    for (let i = 0; i < quantas; i++) {
      const moeda = this.moedas[this.proximaMoeda++ % this.moedas.length];
      moeda.visible = true;
      const lateral = (i % 3) - 1;
      voos.push(
        this.animador.tween(0.7 / this.velocidade, (t) => {
          const e = suavizar(t);
          moeda.position.set(misturar(origem.x, destino.x, e) + lateral * 0.12, misturar(origem.y, destino.y, e) + arcoDoPulo(t, 1.2), misturar(origem.z, destino.z, e));
          moeda.rotation.set(t * 11, t * 7, 0);
          moeda.scale.setScalar(t > 0.85 ? Math.max(1 - (t - 0.85) / 0.15, 0.01) : 1);
          if (t >= 1) moeda.visible = false;
        }, (i * 0.07) / this.velocidade),
      );
    }
    await Promise.all(voos);
  }

  // Quadro a quadro

  private iniciar(): void {
    if (this.raf || this.descartada) return;
    this.ultimoQuadro = performance.now();
    this.raf = requestAnimationFrame(this.laco);
  }

  private parar(): void {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private readonly laco = (agora: number): void => {
    this.raf = requestAnimationFrame(this.laco);
    const dt = Math.min((agora - this.ultimoQuadro) / 1000, 0.05);
    this.ultimoQuadro = agora;
    this.quadro(dt, agora);
    this.renderer.render(this.scene, this.camera);
  };

  private quadro(dt: number, agora: number): void {
    this.tempo += dt;
    this.animador.atualizar(dt);
    this.atualizarAmbiente(dt);
    this.atualizarCamera(dt, agora);
    this.balancarPeaoDaVez();
    if (this.fila.ocupada !== this.avisouOcupada) {
      this.avisouOcupada = this.fila.ocupada;
      this.opcoes.aoOcupar?.(this.avisouOcupada);
    }
    for (const casa of this.casas) {
      if (!casa.selo) continue;
      casa.selo.position.y = 1.05 + Math.sin(this.tempo * 2.2 + (casa.selo.userData.fase as number)) * 0.05;
    }
  }

  private balancarPeaoDaVez(): void {
    const pub = this.publico;
    if (!pub || this.fila.ocupada) return;
    const vez = pub.jogadores[pub.vez];
    const peao = vez && this.peoes.get(vez.id);
    if (!peao || !peao.grupo.visible) return;
    peao.grupo.position.y = TOPO + Math.abs(Math.sin(this.tempo * 3)) * 0.07;
  }

  private atualizarAmbiente(dt: number): void {
    if (!this.estacaoAtual) return;
    const alvo = AMBIENTES[this.estacaoAtual];
    const k = 1 - Math.exp(-dt * 2.2);
    this.corCeu.lerp(this.alvoCeu.set(alvo.ceu), k);
    this.corMesa.lerp(this.alvoMesa.set(alvo.mesa), k);
    this.corAmbiente.lerp(this.alvoAmbiente.set(alvo.luzAmbiente), k);
    this.corSol.lerp(this.alvoSol.set(alvo.sol), k);
    this.intensidadeAmbiente = misturar(this.intensidadeAmbiente, alvo.intensidadeAmbiente, k);
    this.intensidadeSol = misturar(this.intensidadeSol, alvo.intensidadeSol, k);
    this.rachaduras = misturar(this.rachaduras, alvo.rachaduras, k);
    (this.chao.material as MeshLambertMaterial).color.copy(this.corMesa);
    (this.chaoRachado.material as MeshBasicMaterial).opacity = this.rachaduras;
    this.luzAmbiente.color.copy(this.corAmbiente);
    this.luzAmbiente.intensity = this.intensidadeAmbiente;
    this.luzDoSol.color.copy(this.corSol);
    this.luzDoSol.intensity = this.intensidadeSol;
    this.scene.fog?.color.copy(this.corCeu);
  }

  private atualizarCamera(dt: number, agora: number): void {
    const pov = this.layout === 'pov';
    const seguindo = pov && this.seguir !== null;
    const ocioso = agora - this.ultimaInteracao > SEGUNDOS_OCIOSO * 1000;
    if (pov && this.giroAutomatico && ocioso && !this.fila.ocupada && this.zoomAlvo === 0 && this.ponteiros.size === 0) {
      this.giro += dt * GIRO_OCIOSO;
    }
    const zoomAlvo = seguindo ? ZOOM_SEGUINDO : this.zoomAlvo;
    const focoX = seguindo ? this.seguir!.position.x : this.focoAlvo.x;
    const focoZ = seguindo ? this.seguir!.position.z : this.focoAlvo.y;
    const k = 1 - Math.exp(-dt * 5);
    this.zoom = misturar(this.zoom, zoomAlvo, k);
    this.focoAtual.x = misturar(this.focoAtual.x, focoX, k);
    this.focoAtual.y = misturar(this.focoAtual.y, focoZ, k);
    const pose = poseDaCamera({
      layout: this.layout,
      aspecto: this.camera.aspect,
      giro: this.layout === 'tela' ? 0 : this.giro,
      zoom: this.zoom,
      foco: { x: this.focoAtual.x, z: this.focoAtual.y },
    });
    this.camera.position.set(...pose.posicao);
    this.camera.lookAt(...pose.alvo);
    if (this.camera.fov !== pose.fov) {
      this.camera.fov = pose.fov;
      this.camera.updateProjectionMatrix();
    }
  }

  private redimensionar(): void {
    if (this.descartada) return;
    const { canvas } = this.opcoes;
    const largura = canvas.clientWidth;
    const altura = canvas.clientHeight;
    if (largura === 0 || altura === 0) return;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(largura, altura, false);
    this.camera.aspect = largura / altura;
    this.camera.updateProjectionMatrix();
  }

  /** Safari derruba o contexto ao bloquear a tela; a aba oculta não precisa gastar bateria desenhando. */
  private readonly aoMudarVisibilidade = (): void => {
    if (document.visibilityState === 'visible') {
      this.redimensionar();
      this.iniciar();
    } else {
      this.parar();
    }
  };

  // Toque: arrastar gira, pinça e toque aproximam

  private readonly aoPressionar = (e: PointerEvent): void => {
    this.opcoes.canvas.setPointerCapture(e.pointerId);
    this.ponteiros.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.arrastou = this.ponteiros.size > 1;
    this.distanciaPinca = this.distanciaEntrePonteiros();
    this.ultimaInteracao = performance.now();
  };

  private readonly aoMover = (e: PointerEvent): void => {
    const anterior = this.ponteiros.get(e.pointerId);
    if (!anterior || this.layout !== 'pov') return;
    this.ultimaInteracao = performance.now();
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
    if (!this.arrastou && Math.hypot(dx, e.clientY - anterior.y) < PX_ARRASTE) return;
    this.arrastou = true;
    this.giro -= dx * 0.008;
    this.ponteiros.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };

  private readonly aoSoltar = (e: PointerEvent): void => {
    if (!this.ponteiros.delete(e.pointerId)) return;
    this.ultimaInteracao = performance.now();
    if (!this.arrastou && this.layout === 'pov') this.tocar(e.clientX, e.clientY);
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
    const ret = this.opcoes.canvas.getBoundingClientRect();
    const ndc = new Vector2(((clienteX - ret.left) / ret.width) * 2 - 1, -((clienteY - ret.top) / ret.height) * 2 + 1);
    this.raio.setFromCamera(ndc, this.camera);
    const ponto = this.raio.ray.intersectPlane(this.plano, new Vector3());
    if (!ponto) return;
    const pos = casaNoPonto(ponto.x, ponto.z);
    const centro = pos !== null ? poseDaCasa(pos) : ponto;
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
