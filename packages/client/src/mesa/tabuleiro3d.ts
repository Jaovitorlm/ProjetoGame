// O tabuleiro 3D: as 40 casas com donos, construções, hipotecas e selos de efeito das estações.
import {
  BoxGeometry, Color, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, Sprite, SpriteMaterial,
  type Object3D,
} from 'three';
import { GRUPOS, TABULEIRO, TEMPOS_DA_MESA, type Grupo, type TomSelo } from '@bi/shared';
import type { Animador } from './animador';
import { corDoTom } from './estacoes';
import { CAMINHO_DA_ARTE_DO_CENTRO, FRACAO_FAIXA_DO_GRUPO, caminhoDaArteDaCasa } from './arteCasas';
import { CANTO, LADO, LARGURA_CASA, TOPO, poseDaCasa } from './geometria';
import type { Modelos } from './modelos';
import { criarCasinha, criarCondominio, criarKit, type Kit, type Recursos } from './objetos';
import { texturaDaCasa, texturaDaCasaComArte, texturaDaHipoteca, texturaDoCentro, texturaDoCentroComArte, texturaDoSelo } from './texturas';
import { elasticoSaida } from './trajetoria';

interface Casa3D {
  pivo: Group;
  face: Mesh;
  marcador: Mesh;
  hipoteca: Mesh;
  casinhas: Group[];
  condominio: Group | null;
  selo: Sprite | null;
  seloTexto: string | null;
  construcoes: number;
}

export class Tabuleiro3D {
  private readonly casas: Casa3D[] = [];
  private readonly materiaisDono = new Map<string, MeshLambertMaterial>();
  private readonly materiaisSelo = new Map<string, SpriteMaterial>();
  readonly kit: Kit;
  private descartado = false;

  /** `velocidade` devolve a velocidade do passo em andamento, para as animações acompanharem o botão de acelerar. */
  constructor(
    scene: Object3D,
    private readonly rec: Recursos,
    private readonly animador: Animador,
    private readonly velocidade: () => number,
    anisotropia: number,
    modelos: Modelos,
  ) {
    this.kit = criarKit(rec, modelos);
    const tab = new Group();
    scene.add(tab);
    const baseMesa = new Mesh(rec.geo(new BoxGeometry(LADO + 0.4, 0.4, LADO + 0.4)), rec.material(0x5a3a22));
    baseMesa.receiveShadow = true;
    baseMesa.castShadow = true;
    tab.add(baseMesa);

    const hipotecaMat = rec.seguir(new MeshBasicMaterial({ map: rec.textura(texturaDaHipoteca()), transparent: true, depthWrite: false }));
    const geoCasa = rec.geo(new PlaneGeometry(LARGURA_CASA, CANTO));
    const geoCanto = rec.geo(new PlaneGeometry(CANTO, CANTO));
    const geoMarcador = rec.geo(new BoxGeometry(LARGURA_CASA * 0.86, 0.07, 0.1));
    // A faixa do grupo é uma peça à parte, sem iluminação: a luz colorida da estação (o laranja do tempo seco)
    // não pode empurrar todos os grupos para a mesma cor.
    const geoFaixa = rec.geo(new PlaneGeometry(LARGURA_CASA, CANTO * FRACAO_FAIXA_DO_GRUPO));
    const materiaisFaixa = new Map<Grupo, MeshBasicMaterial>();

    for (const casa of TABULEIRO) {
      const pose = poseDaCasa(casa.pos);
      const pivo = new Group();
      pivo.position.set(pose.x, TOPO, pose.z);
      pivo.rotation.y = pose.giro;
      const face = new Mesh(
        pose.canto ? geoCanto : geoCasa,
        rec.seguir(new MeshLambertMaterial({ map: rec.textura(texturaDaCasa(casa, anisotropia)) })),
      );
      face.rotation.x = -Math.PI / 2;
      face.receiveShadow = true;
      pivo.add(face);

      if (casa.grupo && !pose.canto) {
        let material = materiaisFaixa.get(casa.grupo);
        if (!material) {
          material = rec.seguir(new MeshBasicMaterial({ color: GRUPOS[casa.grupo].cor }));
          materiaisFaixa.set(casa.grupo, material);
        }
        const faixa = new Mesh(geoFaixa, material);
        faixa.rotation.x = -Math.PI / 2;
        faixa.position.set(0, 0.006, -CANTO / 2 + (CANTO * FRACAO_FAIXA_DO_GRUPO) / 2);
        pivo.add(faixa);
      }

      const hipoteca = new Mesh(pose.canto ? geoCanto : geoCasa, hipotecaMat);
      hipoteca.rotation.x = -Math.PI / 2;
      hipoteca.position.y = 0.012;
      hipoteca.visible = false;
      pivo.add(hipoteca);

      const marcador = new Mesh(geoMarcador, rec.material(0xffffff));
      marcador.position.set(0, 0.035, CANTO / 2 - 0.08);
      marcador.castShadow = true;
      marcador.visible = false;
      pivo.add(marcador);

      tab.add(pivo);
      this.casas.push({ pivo, face, marcador, hipoteca, casinhas: [], condominio: null, selo: null, seloTexto: null, construcoes: 0 });
    }

    const lado = LADO - 2 * CANTO;
    const centro = new Mesh(
      rec.geo(new PlaneGeometry(lado, lado)),
      rec.seguir(new MeshLambertMaterial({ map: rec.textura(texturaDoCentro(anisotropia)) })),
    );
    centro.rotation.x = -Math.PI / 2;
    centro.position.y = TOPO;
    centro.receiveShadow = true;
    tab.add(centro);
    // As imagens chegam depois do início da partida; até lá valem as texturas provisórias em canvas.
    for (const casa of TABULEIRO) this.carregarArte(casa.pos, anisotropia);
    this.carregarImagem(CAMINHO_DA_ARTE_DO_CENTRO, (imagem) => {
      const material = centro.material as MeshLambertMaterial;
      const antiga = material.map;
      material.map = this.rec.textura(texturaDoCentroComArte(imagem, anisotropia));
      material.needsUpdate = true;
      antiga?.dispose();
    });
  }

  /** Impede que uma ilustração que chega tarde mexa em recursos já liberados. */
  descartar(): void {
    this.descartado = true;
  }

  /** Troca a textura provisória pela ilustração quando ela chega; se falhar, a provisória fica. */
  private carregarArte(pos: number, anisotropia: number): void {
    this.carregarImagem(caminhoDaArteDaCasa(pos), (imagem) => {
      const material = this.casas[pos].face.material as MeshLambertMaterial;
      const antiga = material.map;
      material.map = this.rec.textura(texturaDaCasaComArte(TABULEIRO[pos], imagem, anisotropia));
      material.needsUpdate = true;
      antiga?.dispose();
    });
  }

  private carregarImagem(caminho: string, aoChegar: (imagem: HTMLImageElement) => void): void {
    const imagem = new Image();
    imagem.onload = () => {
      if (!this.descartado) aoChegar(imagem);
    };
    imagem.src = `${import.meta.env.BASE_URL}${caminho}`;
  }

  definirHipoteca(pos: number, ativa: boolean): void {
    this.casas[pos].hipoteca.visible = ativa;
  }

  mostrarDono(pos: number, cor: string | null, animar: boolean): Promise<void> {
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
    return this.animador.tween(TEMPOS_DA_MESA.dono / this.velocidade(), (t) => marcador.scale.setScalar(Math.max(elasticoSaida(t), 0.01)));
  }

  /** Mostra `n` casinhas (1 a 4) ou o condomínio (5), brotando só as que são novas. */
  mostrarConstrucoes(pos: number, n: number, animar: boolean): Promise<void> {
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

  /** Selo de efeito da estação flutuando sobre a casa (ex.: "x2", "½", "R$ 0"). */
  atualizarSelo(pos: number, texto: string | null, tom: TomSelo | null): void {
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

  flutuarSelos(tempo: number): void {
    for (const casa of this.casas) {
      if (casa.selo) casa.selo.position.y = 1.05 + Math.sin(tempo * 2.2 + (casa.selo.userData.fase as number)) * 0.05;
    }
  }

  private materialDoDono(cor: string): MeshLambertMaterial {
    let m = this.materiaisDono.get(cor);
    if (!m) {
      m = this.rec.seguir(new MeshLambertMaterial({ color: new Color(cor) }));
      this.materiaisDono.set(cor, m);
    }
    return m;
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

  private brotar(objeto: Group): Promise<void> {
    objeto.scale.setScalar(0.01);
    return this.animador.tween(TEMPOS_DA_MESA.construir / this.velocidade(), (t) => objeto.scale.setScalar(Math.max(elasticoSaida(t), 0.01)));
  }

  private sumir(pai: Group, objeto: Group, animar: boolean): Promise<void> {
    if (!animar) {
      pai.remove(objeto);
      return Promise.resolve();
    }
    return this.animador.tween(TEMPOS_DA_MESA.demolir / this.velocidade(), (t) => {
      objeto.scale.setScalar(Math.max(1 - t, 0.01));
      if (t >= 1) pai.remove(objeto);
    });
  }
}
