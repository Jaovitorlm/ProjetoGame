// Céu, luzes, neblina e chão da mesa. Muda suavemente para o ambiente da estação atual.
import {
  AmbientLight, Color, DirectionalLight, Fog, HemisphereLight, Mesh, MeshLambertMaterial,
  PlaneGeometry, RepeatWrapping, type Scene,
} from 'three';
import type { Estacao } from '@bi/shared';
import { AMBIENTES, type AmbienteDaEstacao } from '../estacoes';
import type { Recursos } from '../objetos';
import { texturaDoChao, texturaDoGramado } from '../texturas';
import { aproximarAmbiente, fatorDeSuavizacao } from './mistura';

/** Quanto mais baixa, mais devagar o céu, a luz e a mesa mudam de cor (a estação nova leva uns 2 segundos para assentar). */
const TAXA_DA_TROCA = 1.2;
const DECAIMENTO_DO_CLARAO = 5;

export class Ambiente {
  private readonly atual: AmbienteDaEstacao = { ...AMBIENTES.aulas };
  private alvo: AmbienteDaEstacao = AMBIENTES.aulas;
  private estacao: Estacao | null = null;
  private clarao = 0;

  private readonly corCeu = new Color();
  private readonly neblina = new Fog(0x000000, 30, 80);
  private readonly luzAmbiente = new HemisphereLight(0xffffff, 0x886644, 1);
  private readonly luzDoSol = new DirectionalLight(0xffffff, 3);
  private readonly materialDoChao: MeshLambertMaterial;
  private readonly materialRachado: MeshLambertMaterial;
  private readonly materialGramado: MeshLambertMaterial;

  constructor(scene: Scene, rec: Recursos) {
    scene.background = this.corCeu;
    scene.fog = this.neblina;
    scene.add(this.luzAmbiente, new AmbientLight(0xffffff, 0.15));
    this.luzDoSol.position.set(6, 14, 8);
    this.luzDoSol.castShadow = true;
    this.luzDoSol.shadow.mapSize.set(1024, 1024);
    Object.assign(this.luzDoSol.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 });
    scene.add(this.luzDoSol);

    const geometria = rec.geo(new PlaneGeometry(120, 120));
    this.materialDoChao = rec.seguir(new MeshLambertMaterial());
    const chao = new Mesh(geometria, this.materialDoChao);
    chao.rotation.x = -Math.PI / 2;
    chao.position.y = -0.21;
    chao.receiveShadow = true;

    const rachaduras = rec.textura(texturaDoChao());
    rachaduras.wrapS = rachaduras.wrapT = RepeatWrapping;
    rachaduras.repeat.set(14, 14);
    // Com luz e sombra, como o resto da mesa: a terra rachada recebe a cor da luz da estação.
    this.materialRachado = rec.seguir(new MeshLambertMaterial({ map: rachaduras, transparent: true, opacity: 0, depthWrite: false }));
    const chaoRachado = new Mesh(geometria, this.materialRachado);
    chaoRachado.receiveShadow = true;
    chaoRachado.rotation.x = -Math.PI / 2;
    chaoRachado.position.y = -0.205;
    const gramado = rec.textura(texturaDoGramado());
    gramado.wrapS = gramado.wrapT = RepeatWrapping;
    gramado.repeat.set(22, 22);
    this.materialGramado = rec.seguir(new MeshLambertMaterial({ map: gramado, transparent: true, opacity: 0, depthWrite: false }));
    const chaoGramado = new Mesh(geometria, this.materialGramado);
    chaoGramado.receiveShadow = true;
    chaoGramado.rotation.x = -Math.PI / 2;
    chaoGramado.position.y = -0.203;
    scene.add(chao, chaoRachado, chaoGramado);
  }

  get estacaoAtual(): Estacao | null {
    return this.estacao;
  }

  /** Define a estação. `imediato` pula a transição suave (primeira vez que a mesa aparece). */
  definir(estacao: Estacao, imediato = false): void {
    this.estacao = estacao;
    this.alvo = AMBIENTES[estacao];
    if (imediato) {
      Object.assign(this.atual, this.alvo);
      this.aplicar();
    }
  }

  /** Relâmpago: clareia a cena de uma vez e volta ao normal em instantes. */
  piscar(forca: number): void {
    this.clarao = Math.max(this.clarao, forca);
  }

  atualizar(dt: number): void {
    if (!this.estacao) return;
    aproximarAmbiente(this.atual, this.alvo, fatorDeSuavizacao(dt, TAXA_DA_TROCA));
    this.clarao *= Math.exp(-dt * DECAIMENTO_DO_CLARAO);
    this.aplicar();
  }

  private aplicar(): void {
    const a = this.atual;
    this.corCeu.setHex(a.ceu);
    this.materialDoChao.color.setHex(a.mesa);
    this.materialRachado.opacity = a.rachaduras;
    this.materialGramado.opacity = a.gramado;
    this.luzAmbiente.color.setHex(a.luzAmbiente);
    this.luzAmbiente.intensity = a.intensidadeAmbiente + this.clarao * 4;
    this.luzDoSol.color.setHex(a.sol);
    this.luzDoSol.intensity = a.intensidadeSol + this.clarao * 3;
    this.corCeu.offsetHSL(0, 0, this.clarao * 0.35);
    this.neblina.color.copy(this.corCeu);
  }
}
