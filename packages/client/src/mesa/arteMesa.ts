// Arte 2D dos dados e da roleta: o desenho em canvas continua como reserva e a imagem entra quando carrega.
import { SRGBColorSpace, TextureLoader, type MeshBasicMaterial, type MeshLambertMaterial, type Texture } from 'three';
import type { Recursos } from './objetos';

const PASTA = '/arte/mesa';

/** Endereço da imagem de uma face do dado (valores de 1 a 6; o 1 é um ponto só, como as outras faces). */
export function urlDaFaceDoDado(valor: number): string {
  if (!Number.isInteger(valor) || valor < 1 || valor > 6) throw new Error(`Face de dado inválida: ${valor}`);
  return `${PASTA}/dado-${valor}.webp`;
}

export const URL_DA_ROLETA = `${PASTA}/roleta.webp`;

/** Carrega uma textura; devolve null se a imagem faltar, e o canvas de reserva segue valendo. */
function carregar(url: string, rec: Recursos): Promise<Texture | null> {
  return new Promise((resolver) => {
    new TextureLoader().load(
      url,
      (textura) => {
        textura.colorSpace = SRGBColorSpace;
        textura.anisotropy = 4;
        // Se a cena já foi descartada enquanto a imagem baixava, libera na hora.
        if (rec.liberado) textura.dispose();
        else rec.textura(textura);
        resolver(rec.liberado ? null : textura);
      },
      undefined,
      () => resolver(null),
    );
  });
}

/** Troca o desenho do canvas pela arte nas seis faces; `faces` segue a ordem dos materiais. */
export function aplicarArteDosDados(rec: Recursos, materiais: readonly MeshLambertMaterial[], faces: readonly number[]): void {
  faces.forEach((valor, i) => {
    void carregar(urlDaFaceDoDado(valor), rec).then((textura) => {
      if (!textura) return;
      materiais[i].map = textura;
      materiais[i].needsUpdate = true;
    });
  });
}

