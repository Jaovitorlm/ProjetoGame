// Cena 3D da mesa. É um módulo profundo: o Svelte só cria o canvas e entrega o estado público e os
// eventos do servidor; tudo de Three.js (renderizador, câmera, animações) fica aqui dentro.
import {
  Color, Group, Mesh, MeshBasicMaterial, PCFShadowMap, PerspectiveCamera, Raycaster, Scene, SphereGeometry, SRGBColorSpace,
  Vector2, Vector3, WebGLRenderer, type Object3D,
} from 'three';
import {
  TABULEIRO, TEMPOS_DA_MESA, ehCompravel, ehPeaoExtra, seloEstacao, tomSeloEstacao, type Estacao, type EstadoPublico, type Evento, type JogadorId,
} from '@bi/shared';
// Os efeitos sonoros das jogadas não saem daqui: são agendados na hora do servidor (`lib/audio/eventosSom.ts`).
import { segundosAte } from '../lib/relogio';
import { pararMusica, tocarMusicaDaEstacao } from '../lib/som';
import { Animador } from './animador';
import type { LayoutMesa } from './camera';
import { Ambiente } from './clima/ambiente';
import { Clima } from './clima/clima';
import { Onda } from './clima/onda';
import { orcamentoDeParticulas } from './clima/orcamento';
import { ControleDeCamera } from './controle';
import { DiretorDeCamera, enquadramentoDoPasso } from './diretor';
import { FACES_DO_CUBO, rotacaoFaceCima } from './dados';
import { EXTRAS_DA_ESTACAO } from './estacoes';
import { FilaAnimacoes, planejar, type Apresentacao, type OpcoesDoPasso, type Passo } from './fila';
import { TOPO, distribuirPeoes, poseDaCasa, posicaoDoPeao } from './geometria';
import {
  LADO_DADO, Recursos, criarDado, criarPeao, geometriaDoDado, materiaisDoDado, vestirPapelao,
} from './objetos';
import { Baralhos } from './baralhos';
import { Moedas } from './moedas';
import { SEM_MODELOS, carregarFiguraExtra, carregarModelos, type Modelos } from './modelos';
import { Tabuleiro3D } from './tabuleiro3d';
import { arcoDoPulo, escalaDoPulo, misturar, suavizar } from './trajetoria';

export interface AvisoDeEstacao {
  resultado: Estacao;
  anterior: Estacao;
  jogador: JogadorId;
}

export interface OpcoesDaCena {
  canvas: HTMLCanvasElement;
  layout: LayoutMesa;
  giroAutomatico: boolean;
  /** Menos partículas e sem flash nem tremor de tela. */
  efeitosReduzidos: boolean;
  /** A câmera segue o que está acontecendo (dados, peão, compras, roleta). */
  cameraAutomatica: boolean;
  aoMudarZoom?: (aproximado: boolean) => void;
  /** Toque numa casa do tabuleiro (só no POV): abre o detalhe dela. */
  aoTocarCasa?: (pos: number) => void;
  /** Id do jogador deste aparelho e o elemento (chip de dinheiro) para onde voam as moedas que ele recebe. */
  jogadorLocal?: () => JogadorId | null;
  alvoDasMoedas?: () => HTMLElement | null;
  /** Avisa quando começa e quando termina de tocar animações (para mostrar o botão de pular). */
  aoOcupar?: (ocupada: boolean) => void;
  /** A roleta parou: a interface mostra o aviso do efeito (a estação mudou ou continua). */
  aoEstacao?: (aviso: AvisoDeEstacao) => void;
  /** Gira a roleta como cartaz na tela (devolve quando ela termina). Sem isso, a roda 3D da mesa faz o giro. */
  girarRoletaNaTela?: (passo: Extract<Passo, { tipo: 'roleta' }>) => Promise<void>;
  /** A animação foi pulada: o cartaz da roleta some na hora. */
  pularRoletaNaTela?: () => void;
  aoErro: (erro: unknown) => void;
}

interface Peao3D {
  grupo: Group;
  /** Muda quando o estado verdadeiro é aplicado: animações antigas param de mexer no peão. */
  geracao: number;
  /** Casa onde o peão está (ou acabou de pousar), para dividir a casa com quem chega e sai. */
  casa: number | null;
}

/** Tudo que é criado na montagem da cena (some junto no `dispose`). */
interface Partes {
  tabuleiro: Tabuleiro3D;
  ambiente: Ambiente;
  clima: Clima;
  onda: Onda;
  controle: ControleDeCamera;
  baralhos: Baralhos;
  moedas: Moedas;
}

const REPOUSO_DADOS: [number, number][] = [[-1.05, 0.5], [1.05, -0.3]];
/** De onde os dados saem: de fora da mesa, pela borda de perto, e passam por cima do tabuleiro até o centro. */
const LARGADA_DOS_DADOS = { x: 2.4, y: 3.2, z: 8.5 };
const LOTES_PARA_PULAR = 4;
const MAXIMO_POEIRA = 32;
const SEGUNDOS_DA_ONDA = TEMPOS_DA_MESA.onda;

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
      cena.modelos = await carregarModelos(cena.rec);
      cena.montar();
    } catch (erro) {
      cena.dispose();
      throw erro;
    }
    return cena;
  }

  private readonly rec = new Recursos();
  private modelos: Modelos = SEM_MODELOS;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  /** Tudo que fica sobre a mesa (tabuleiro, peões, dados, cartas, moedas): sobe e desce junto quando a mesa boia na enchente. */
  private readonly raiz = new Group();
  private readonly camera = new PerspectiveCamera(38, 1, 0.1, 200);
  private readonly animador = new Animador();
  private readonly fila: FilaAnimacoes;
  private readonly layout: LayoutMesa;
  private partesMontadas: Partes | null = null;

  private readonly peoes = new Map<JogadorId, Peao3D>();
  private readonly dados: Group[] = [];
  private readonly poeira: Mesh[] = [];
  private proximaPoeira = 0;

  private publico: EstadoPublico | null = null;
  private efeitosReduzidos: boolean;
  private tempo = 0;

  private raf = 0;
  private ultimoQuadro = 0;
  private descartada = false;
  private readonly observador: ResizeObserver;
  private readonly diretor: DiretorDeCamera;
  private readonly raio = new Raycaster();
  private readonly ndc = new Vector2();

  /** Velocidade do passo em andamento (já inclui o botão de acelerar e o atraso da fila). */
  private velocidade = 1;
  private avisouOcupada = false;

  private constructor(private readonly opcoes: OpcoesDaCena) {
    this.layout = opcoes.layout;
    this.efeitosReduzidos = opcoes.efeitosReduzidos;
    this.diretor = new DiretorDeCamera(opcoes.layout, { ativo: opcoes.cameraAutomatica, reduzido: opcoes.efeitosReduzidos });
    try {
      this.renderer = new WebGLRenderer({ canvas: opcoes.canvas, antialias: true, powerPreference: 'high-performance' });
    } catch (erro) {
      throw new Error('WebGL indisponível neste aparelho.', { cause: erro });
    }
    this.fila = new FilaAnimacoes({
      executar: (passo, o) => this.executar(passo, o),
      aplicarFinal: (pub) => this.sincronizar(pub),
      aoPular: () => this.animador.completarTudo(),
      // A animação começa na hora do servidor, junto com o som e com os outros aparelhos (no máximo um instante de espera).
      esperarAte: (hora) => {
        const segundos = Math.min(segundosAte(hora), 1);
        return segundos > 0.01 ? this.animador.espera(segundos) : Promise.resolve();
      },
      aoErro: opcoes.aoErro,
    });
    this.observador = new ResizeObserver(() => this.redimensionar());
  }

  private get partes(): Partes {
    if (!this.partesMontadas) throw new Error('A cena ainda não foi montada.');
    return this.partesMontadas;
  }

  /** Monta a cena. Se algo falhar no meio, `criar` descarta o que já foi alocado. */
  private montar(): void {
    const { canvas } = this.opcoes;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;

    this.scene.add(this.raiz);
    const ambiente = new Ambiente(this.scene, this.rec);
    const controle = new ControleDeCamera({
      canvas,
      camera: this.camera,
      layout: this.layout,
      giroAutomatico: this.opcoes.giroAutomatico,
      aoMudarZoom: this.opcoes.aoMudarZoom,
      aoTocarCasa: this.opcoes.aoTocarCasa,
      aoInteragir: () => this.diretor.interagir(),
    });
    this.partesMontadas = {
      ambiente,
      controle,
      tabuleiro: new Tabuleiro3D(this.raiz, this.rec, this.animador, () => this.velocidade, this.renderer.capabilities.getMaxAnisotropy(), this.modelos),
      clima: new Clima(this.scene, this.orcamento(), {
        piscar: (forca) => ambiente.piscar(forca),
        tremer: (forca) => controle.tremer(forca),
        flutuar: (y, inclinacaoX, inclinacaoZ) => {
          this.raiz.position.y = y;
          this.raiz.rotation.set(inclinacaoX, 0, inclinacaoZ);
        },
        cenario: this.modelos.cenario,
        figuras: this.modelos.figuras,
        camera: this.camera,
      }),
      onda: new Onda(this.scene, this.rec, this.animador),
      baralhos: new Baralhos(this.raiz, this.rec, this.animador, this.camera, () => this.velocidade),
      moedas: new Moedas(this.raiz, this.rec, this.animador, this.camera, () => this.velocidade),
    };
    this.montarDados();
    this.montarPools();

    controle.ligar();
    document.addEventListener('visibilitychange', this.aoMudarVisibilidade);
    window.addEventListener('pageshow', this.aoMudarVisibilidade);
    this.observador.observe(canvas);
    this.redimensionar();
    this.iniciar();
  }

  // Interface pública

  /**
   * Estado verdadeiro + eventos do passo: a fila anima os eventos e termina mostrando o estado.
   * Com `apresentacao`, a interface acompanha a fila: `marco(i)` quando a animação chega no evento i e `fim()` ao terminar.
   */
  atualizar(publico: EstadoPublico, eventos: Evento[], apresentacao?: Apresentacao, comeca?: number): void {
    if (this.descartada) {
      apresentacao?.fim();
      return;
    }
    // A música segue o estado mais novo, não o passo da animação: a troca de estação fica marcada na hora do servidor
    // assim que a jogada chega, e um aparelho com a animação atrasada não segura a música antiga.
    tocarMusicaDaEstacao(publico.estacao, {
      desde: publico.musicaDesde ?? publico.inicio, partida: publico.id, vez: publico.vezesDaEstacao?.[publico.estacao] ?? 0,
    });
    try {
      this.fila.enfileirar({
        passos: planejar(eventos, apresentacao && ((i) => apresentacao.marco(i))),
        publico,
        comeca,
        aoTerminar: apresentacao && (() => apresentacao.fim()),
      });
    } catch (erro) {
      // Um lote que não entrou na fila não pode deixar a interface esperando para sempre.
      apresentacao?.fim();
      throw erro;
    }
    // Aba oculta não desenha quadros, e um atraso grande não vale a pena assistir: só mostra o resultado.
    if (document.hidden || this.fila.atrasados >= LOTES_PARA_PULAR) this.fila.pular();
  }

  pular(): void {
    this.diretor.soltarTudo();
    this.fila.pular();
  }

  /** Multiplicador escolhido pelo jogador para a velocidade das animações. */
  definirVelocidade(v: number): void {
    this.fila.aceleracao = v;
  }

  definirGiroAutomatico(ligado: boolean): void {
    this.partes.controle.definirGiroAutomatico(ligado);
  }

  definirCameraAutomatica(ligada: boolean): void {
    this.diretor.definirAtivo(ligada);
  }

  definirEfeitosReduzidos(reduzidos: boolean): void {
    this.efeitosReduzidos = reduzidos;
    this.diretor.definirReduzido(reduzidos);
    this.partes.clima.definirOrcamento(this.orcamento());
  }

  /** Aproxima da casa `pos` (a folha de detalhes ocupa a parte de baixo da tela). */
  focarCasa(pos: number): void {
    this.partes.controle.focarCasa(pos);
  }

  voltarMesa(): void {
    this.partes.controle.voltarMesa();
  }

  dispose(): void {
    if (this.descartada) return;
    this.descartada = true;
    pararMusica();
    this.parar();
    document.removeEventListener('visibilitychange', this.aoMudarVisibilidade);
    window.removeEventListener('pageshow', this.aoMudarVisibilidade);
    this.observador.disconnect();
    this.partesMontadas?.controle.desligar();
    this.partesMontadas?.clima.dispose();
    this.partesMontadas?.tabuleiro.descartar();
    this.animador.completarTudo();
    this.rec.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  // Montagem

  private montarDados(): void {
    const geometria = geometriaDoDado(this.rec);
    const materiais = materiaisDoDado(this.rec, FACES_DO_CUBO);
    for (let i = 0; i < 2; i++) {
      const dado = criarDado(geometria, materiais);
      dado.visible = false;
      this.raiz.add(dado);
      this.dados.push(dado);
    }
  }

  private montarPools(): void {
    const geoPoeira = this.rec.geo(new SphereGeometry(0.07, 8, 6));
    for (let i = 0; i < MAXIMO_POEIRA; i++) {
      const m = new Mesh(geoPoeira, this.rec.seguir(new MeshBasicMaterial({ color: 0xf1e6cf, transparent: true, depthWrite: false })));
      m.visible = false;
      this.raiz.add(m);
      this.poeira.push(m);
    }
  }

  private orcamento() {
    const { canvas } = this.opcoes;
    return orcamentoDeParticulas({
      menorLado: Math.min(canvas.clientWidth, canvas.clientHeight) || 800,
      pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      reduzido: this.efeitosReduzidos,
    });
  }

  // Estado verdadeiro

  private sincronizar(pub: EstadoPublico): void {
    if (this.descartada) return;
    const { tabuleiro, ambiente, clima } = this.partes;
    this.publico = pub;
    this.aplicarEstacao(pub.estacao, ambiente.estacaoAtual === null);
    clima.definir(pub.estacao);
    const lugares = distribuirPeoes(pub.jogadores);
    for (const j of pub.jogadores) {
      const peao = this.garantirPeao(j.id, j.peao, j.cor);
      const lugar = lugares.get(j.id);
      peao.grupo.visible = !!lugar;
      peao.geracao++;
      peao.casa = lugar ? lugar.pos : null;
      if (!lugar) continue;
      const { x, z } = posicaoDoPeao(lugar);
      peao.grupo.position.set(x, TOPO, z);
      peao.grupo.scale.set(1, 1, 1);
    }
    for (const casa of TABULEIRO) {
      if (!ehCompravel(casa)) continue;
      const posse = pub.posses[casa.pos];
      const dono = posse?.dono ? pub.jogadores.find((j) => j.id === posse.dono) : undefined;
      void tabuleiro.mostrarDono(casa.pos, dono?.cor ?? null, false);
      void tabuleiro.mostrarConstrucoes(casa.pos, posse?.construcoes ?? 0, false);
      tabuleiro.definirHipoteca(casa.pos, !!posse?.hipotecada);
      tabuleiro.atualizarSelo(casa.pos, seloEstacao(pub, casa.pos), tomSeloEstacao(pub, casa.pos));
    }
    if (pub.ultimosDados) this.repousarDados(pub.ultimosDados);
  }

  private aplicarEstacao(estacao: Estacao, imediato: boolean): void {
    this.partes.ambiente.definir(estacao, imediato);
  }

  private garantirPeao(id: JogadorId, tipo: EstadoPublico['jogadores'][number]['peao'], cor: string): Peao3D {
    const existente = this.peoes.get(id);
    if (existente) return existente;
    const grupo = criarPeao(this.rec, tipo, new Color(cor).getHex(), this.modelos);
    this.raiz.add(grupo);
    if (ehPeaoExtra(tipo)) {
      void carregarFiguraExtra(this.rec, tipo).then((figura) => {
        if (figura && !this.rec.liberado) vestirPapelao(this.rec, grupo, figura);
      });
    }
    const peao = { grupo, geracao: 0, casa: null };
    this.peoes.set(id, peao);
    return peao;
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
    // O marco vale mesmo com a animação pulada: é ele que faz a interface mostrar o que aconteceu, na ordem.
    if (passo.tipo === 'marco') {
      passo.ao();
      return;
    }
    if (this.descartada) return;
    if (o.instantaneo) {
      // Pulada, a roleta não gira, mas o jogador ainda precisa saber o que a estação nova faz.
      if (passo.tipo === 'roleta') {
        this.opcoes.pularRoletaNaTela?.();
        this.opcoes.aoEstacao?.(passo);
      }
      return;
    }
    this.velocidade = o.velocidade;
    // A câmera olha para o passo enquanto ele toca e segura um instante depois, para não ir e voltar entre passos seguidos.
    const token = this.diretor.iniciar(enquadramentoDoPasso(passo));
    try {
      await this.tocar(passo);
    } finally {
      this.diretor.encerrar(token);
    }
  }

  private tocar(passo: Passo): Promise<void> {
    const { tabuleiro } = this.partes;
    switch (passo.tipo) {
      case 'dados': return this.rolarDados(passo.dados);
      case 'mover': return this.moverPeao(passo.jogador, passo.caminho, passo.direto, passo.continua ?? false);
      case 'moedas': {
        const voando = this.partes.moedas.voar({
          origem: this.pontoDoJogador(passo.de),
          destino: this.pontoDoJogador(passo.para),
          valor: passo.valor,
          pagador: passo.de !== null,
          recebedor: passo.para !== null,
          valorAbaixo: { origem: this.estaNoChip(passo.de), destino: this.estaNoChip(passo.para) },
        });
        if (!passo.semEsperar) return voando;
        void voando;
        return Promise.resolve();
      }
      case 'comprar': {
        const cor = this.publico?.jogadores.find((j) => j.id === passo.jogador)?.cor ?? null;
        return tabuleiro.mostrarDono(passo.pos, cor, true);
      }
      case 'construir': return tabuleiro.mostrarConstrucoes(passo.pos, passo.construcoes, true);
      case 'hipoteca':
        tabuleiro.definirHipoteca(passo.pos, passo.ativa);
        return Promise.resolve();
      case 'roleta': return this.girarRoleta(passo);
      case 'sacar':
        return this.partes.baralhos.sacar(passo.monte, passo.carta);
      case 'destaque': return this.animador.espera(passo.segundos / this.velocidade);
      // O marco é tratado em `executar`, antes de a fila pedir qualquer animação.
      case 'marco': return Promise.resolve();
    }
  }

  /** Gira a roleta até o resultado do servidor; se a estação mudou, passa a onda e troca céu, luz e clima. */
  private async girarRoleta(passo: Extract<Passo, { tipo: 'roleta' }>): Promise<void> {
    const { ambiente, clima, onda } = this.partes;
    // A roleta é um cartaz da interface (RoletaTela); sem ele (testes), só dá uma pausa curta.
    if (this.opcoes.girarRoletaNaTela) await this.opcoes.girarRoletaNaTela(passo);
    else await this.animador.espera(0.3 / this.velocidade);
    this.opcoes.aoEstacao?.(passo);
    if (passo.resultado === passo.anterior) return;
    ambiente.definir(passo.resultado);
    clima.definir(passo.resultado);
    await onda.passar(EXTRAS_DA_ESTACAO[passo.resultado].onda, SEGUNDOS_DA_ONDA / this.velocidade);
  }

  private async rolarDados(valores: [number, number]): Promise<void> {
    const duracao = TEMPOS_DA_MESA.dados / this.velocidade;
    await Promise.all(
      this.dados.map((dado, i) => {
        const [rx, rz] = REPOUSO_DADOS[i];
        const ry = TOPO + LADO_DADO / 2;
        const sinal = i ? -1 : 1;
        const ox = LARGADA_DOS_DADOS.x * -sinal;
        const oy = LARGADA_DOS_DADOS.y;
        const oz = LARGADA_DOS_DADOS.z + i * 0.8;
        const alvo = rotacaoFaceCima(valores[i]);
        const giros: [number, number, number] = [sinal * 9.4, 6.3 * (i + 1), -sinal * 7.8];
        dado.visible = true;
        dado.rotation.set(0, i ? -0.4 : 0.35, 0);
        return this.animador.tween(duracao, (t) => {
          const livre = 1 - t;
          const quique = Math.abs(Math.cos(t * Math.PI * 2.5)) * livre ** 1.5 * 1.9;
          dado.position.set(misturar(ox, rx, suavizar(t)), ry + quique + livre * livre * (oy - ry) * 0.5, misturar(oz, rz, suavizar(t)));
          dado.children[0].rotation.set(alvo[0] + giros[0] * livre ** 2, alvo[1] + giros[1] * livre ** 2, alvo[2] + giros[2] * livre ** 2);
        });
      }),
    );
  }

  private async moverPeao(id: JogadorId, caminho: number[], direto: boolean, continua: boolean): Promise<void> {
    const peao = this.peoes.get(id);
    if (!peao) return;
    for (let i = 0; i < caminho.length; i++) {
      if (this.fila.pulada) break;
      await this.saltar(peao, caminho[i], direto, i === caminho.length - 1 && !continua);
    }
    if (!continua) this.reacomodarPeoes(id);
  }

  /** Onde o peão fica na casa onde está agora, dividindo-a com os outros que estão lá. */
  private lugarNaCasa(id: JogadorId): { x: number; z: number } | null {
    const peao = this.peoes.get(id);
    if (!peao || peao.casa === null) return null;
    const jogadores = [...this.peoes].map(([jid, p]) => ({ id: jid, pos: p.casa ?? -1, falido: p.casa === null }));
    const lugar = distribuirPeoes(jogadores).get(id);
    return lugar ? posicaoDoPeao(lugar) : null;
  }

  /** Quem ficou na casa de onde alguém saiu (ou onde alguém chegou) se ajeita no novo arranjo, deslizando. */
  private reacomodarPeoes(exceto: JogadorId): void {
    for (const [id, peao] of this.peoes) {
      if (id === exceto || !peao.grupo.visible) continue;
      const alvo = this.lugarNaCasa(id);
      if (!alvo) continue;
      const origem = peao.grupo.position.clone();
      const geracao = peao.geracao;
      void this.animador.tween(0.25 / this.velocidade, (t) => {
        if (peao.geracao !== geracao) return;
        const e = suavizar(t);
        peao.grupo.position.set(misturar(origem.x, alvo.x, e), TOPO, misturar(origem.z, alvo.z, e));
      });
    }
  }

  private async saltar(peao: Peao3D, pos: number, longo: boolean, ultimo: boolean): Promise<void> {
    const { grupo } = peao;
    const origem = grupo.position.clone();
    peao.casa = pos;
    const destino = ultimo ? this.lugarNaCasa(this.idDoPeao(peao)) ?? poseDaCasa(pos) : poseDaCasa(pos);
    const altura = longo ? 1.4 : 0.5;
    await this.animador.tween((longo ? TEMPOS_DA_MESA.puloLongo : TEMPOS_DA_MESA.pulo) / this.velocidade, (t) => {
      const e = suavizar(t);
      grupo.position.set(misturar(origem.x, destino.x, e), TOPO + arcoDoPulo(t, altura), misturar(origem.z, destino.z, e));
      const s = escalaDoPulo(t, 0);
      grupo.scale.set(s.x, s.y, s.z);
    });
    grupo.position.y = TOPO;
    this.soltarPoeira(destino.x, destino.z);
    const geracao = peao.geracao;
    const achatar = this.animador.tween(TEMPOS_DA_MESA.pouso / this.velocidade, (u) => {
      // Se o estado verdadeiro já foi aplicado (pulou a animação), o peão não pode mais ser mexido.
      if (peao.geracao !== geracao) return;
      const s = escalaDoPulo(1, u);
      grupo.scale.set(s.x, s.y, s.z);
    });
    if (ultimo) await achatar;
  }

  private idDoPeao(peao: Peao3D): JogadorId {
    for (const [id, p] of this.peoes) if (p === peao) return id;
    return '';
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
    this.ndc.set(
      ((alvo.left + alvo.width / 2 - tela.left) / tela.width) * 2 - 1,
      -((alvo.top + alvo.height / 2 - tela.top) / tela.height) * 2 + 1,
    );
    this.raio.setFromCamera(this.ndc, this.camera);
    return this.raio.ray.at(4, new Vector3());
  }

  /** O ponto do jogador é o chip de dinheiro na tela (jogador deste aparelho, mesa em pé). */
  private estaNoChip(id: JogadorId | null): boolean {
    return id !== null && id === this.opcoes.jogadorLocal?.() && this.pontoDoChip() !== null;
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
    const { ambiente, clima, controle, tabuleiro } = this.partes;
    this.tempo += dt;
    this.animador.atualizar(dt);
    ambiente.atualizar(dt);
    clima.atualizar(dt);
    const alvo = this.diretor.atualizar(dt, this.posicaoDoPeao);
    controle.atualizar(dt, agora, alvo, this.fila.ocupada, this.taxaDaCamera());
    this.balancarPeaoDaVez();
    this.virarPeoesParaCamera();
    if (this.fila.ocupada !== this.avisouOcupada) {
      this.avisouOcupada = this.fila.ocupada;
      this.opcoes.aoOcupar?.(this.avisouOcupada);
    }
    tabuleiro.flutuarSelos(this.tempo);
  }

  /** Posição ao vivo do peão (o diretor acompanha o peão pulando sem alocar nada por quadro). */
  private readonly posicaoDoPeao = (id: JogadorId): { x: number; z: number } | null => this.peoes.get(id)?.grupo.position ?? null;

  /** Pressa da câmera: maior com animações rápidas e com efeitos reduzidos (movimentos mais curtos). */
  private taxaDaCamera(): number {
    return 5 * Math.min(this.velocidade, 3) * (this.efeitosReduzidos ? 1.4 : 1);
  }

  /** Os peões de papelão giram sobre a base para ficarem sempre de frente para a câmera. */
  private virarPeoesParaCamera(): void {
    const { x, z } = this.camera.position;
    for (const { grupo } of this.peoes.values()) {
      const papelao = grupo.userData.papelao as Object3D | undefined;
      if (papelao) papelao.rotation.y = Math.atan2(x - grupo.position.x, z - grupo.position.z);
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
}
