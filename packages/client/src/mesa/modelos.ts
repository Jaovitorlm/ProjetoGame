// Arte pronta da mesa: casinha e condomínio em 3D (GLB do Tripo, otimizados por assets/ferramentas/otimizar-modelos.sh)
// e peões de papelão (ilustração recortada por assets/ferramentas/converter-figuras.py). Quando um arquivo falta ou
// não carrega, o objeto provisório de objetos.ts continua valendo.
import { Box3, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, TextureLoader, Vector3, type Material, type Object3D, type Texture } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { LISTA_PEOES, enderecoDaFiguraExtra, type Peao, type PeaoExtra } from '@bi/shared';
import type { Recursos } from './objetos';

const PASTA_DOS_MODELOS = '/modelos';
const PASTA_DOS_PEOES = '/arte/peoes';
const PASTA_DO_CENARIO = '/arte/cenario';
const ARQUIVO_DA_CASA = 'casa.glb';
const ARQUIVO_DO_CONDOMINIO = 'condominio.glb';

/** Altura do peão, largura da casinha e do condomínio, na unidade da mesa (a casa provisória tinha 0,17 de lado). */
export const ALTURA_DO_PEAO = 0.95;
export const LARGURA_DA_CASINHA = 0.19;
/** O prédio provisório tinha 0,54 de largura; o modelo é quase quadrado, então fica um pouco menor. */
export const LARGURA_DO_CONDOMINIO = 0.5;

/** Peão de papelão: a ilustração com contorno branco e a proporção (largura / altura) dela. */
export interface Figura {
  textura: Texture;
  aspecto: number;
}

/** Figuras de papelão do cenário das estações (o palco e o boi do Camaru). */
export type PecaDoCenario = 'palco' | 'boi' | 'onibus' | 'estudante';
const PECAS_DO_CENARIO: readonly PecaDoCenario[] = ['palco', 'boi', 'onibus', 'estudante'];

export interface Modelos {
  figuras: Partial<Record<Peao, Figura>>;
  cenario: Partial<Record<PecaDoCenario, Figura>>;
  casa: Object3D | null;
  condominio: Object3D | null;
}

export const SEM_MODELOS: Modelos = { figuras: {}, cenario: {}, casa: null, condominio: null };

/** Fábrica de planos em pé com a ilustração (base no chão, centrados em x): vários papelões dividem geometria e material. */
export function fabricaDePapelao(rec: Recursos, figura: Figura, altura: number): () => Mesh {
  const geometria = rec.geo(new PlaneGeometry(altura * figura.aspecto, altura));
  geometria.translate(0, altura / 2, 0);
  // Sem iluminação e com recorte pelo contorno: a cor da ilustração não muda com o clima e não há borda translúcida.
  const material = rec.seguir(new MeshBasicMaterial({ map: figura.textura, alphaTest: 0.4, side: DoubleSide }));
  return () => new Mesh(geometria, material);
}

/** Um papelão só: o de um peão ou de uma peça do cenário. */
export function criarPapelao(rec: Recursos, figura: Figura, altura: number): Mesh {
  return fabricaDePapelao(rec, figura, altura)();
}

/** Entrega à `Recursos` tudo que usa memória da placa de vídeo no modelo, para liberar junto com a cena. */
function seguirRecursos(raiz: Object3D, rec: Recursos): void {
  raiz.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    o.castShadow = true;
    rec.geo(o.geometry);
    const materiais: Material[] = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of materiais) {
      rec.seguir(m);
      for (const valor of Object.values(m)) if (valor && (valor as Texture).isTexture) rec.textura(valor as Texture);
    }
  });
}

/** Põe o modelo de pé no chão (y = 0), centrado em x e z, com a largura pedida. */
function normalizar(modelo: Object3D, largura: number): Object3D {
  const caixa = new Box3().setFromObject(modelo);
  const tamanho = caixa.getSize(new Vector3());
  const centro = caixa.getCenter(new Vector3());
  modelo.position.set(-centro.x, -caixa.min.y, -centro.z);
  const raiz = new Group();
  raiz.add(modelo);
  raiz.scale.setScalar(largura / Math.max(tamanho.x, tamanho.z));
  return raiz;
}

async function carregarModelo(carregador: GLTFLoader, arquivo: string, rec: Recursos, largura: number): Promise<Object3D | null> {
  try {
    const gltf = await carregador.loadAsync(`${PASTA_DOS_MODELOS}/${arquivo}`);
    if (rec.liberado) return null;
    seguirRecursos(gltf.scene, rec);
    return normalizar(gltf.scene, largura);
  } catch {
    return null;
  }
}

async function carregarFigura(endereco: string, rec: Recursos): Promise<Figura | null> {
  try {
    const textura = await new TextureLoader().loadAsync(endereco);
    if (rec.liberado) {
      textura.dispose();
      return null;
    }
    textura.colorSpace = SRGBColorSpace;
    textura.anisotropy = 4;
    rec.textura(textura);
    const { width, height } = textura.image as { width: number; height: number };
    return { textura, aspecto: width / height };
  } catch {
    return null;
  }
}

/** Baixa tudo em paralelo. Nunca falha: o que não carregar fica de fora e vale o provisório. */
export async function carregarModelos(rec: Recursos): Promise<Modelos> {
  const carregador = new GLTFLoader();
  carregador.setMeshoptDecoder(MeshoptDecoder);
  const [casa, condominio, ...figuras] = await Promise.all([
    // A ordem importa: casa, condomínio, peões e depois as peças do cenário.
    carregarModelo(carregador, ARQUIVO_DA_CASA, rec, LARGURA_DA_CASINHA),
    carregarModelo(carregador, ARQUIVO_DO_CONDOMINIO, rec, LARGURA_DO_CONDOMINIO),
    ...LISTA_PEOES.map((peao) => carregarFigura(`${PASTA_DOS_PEOES}/${peao}.webp`, rec)),
    ...PECAS_DO_CENARIO.map((peca) => carregarFigura(`${PASTA_DO_CENARIO}/${peca}.webp`, rec)),
  ]);
  const resultado: Modelos = { figuras: {}, cenario: {}, casa, condominio };
  LISTA_PEOES.forEach((peao, i) => {
    const figura = figuras[i];
    if (figura) resultado.figuras[peao] = figura;
  });
  PECAS_DO_CENARIO.forEach((peca, i) => {
    const figura = figuras[LISTA_PEOES.length + i];
    if (figura) resultado.cenario[peca] = figura;
  });
  return resultado;
}

/** Peão criado por foto: a figura vem do servidor só quando o peão entra na mesa. */
export function carregarFiguraExtra(rec: Recursos, peao: PeaoExtra): Promise<Figura | null> {
  return carregarFigura(enderecoDaFiguraExtra(peao), rec);
}
