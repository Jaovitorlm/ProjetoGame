import { describe, expect, it } from 'vitest';
import { TABULEIRO } from '@bi/shared';
import { ALTURA_TEXTURA_COMUM, LADO_TEXTURA_CANTO, LARGURA_TEXTURA_COMUM, caminhoDaArteDaCasa, medidasDaPlaca, temFaixaDeGrupo } from '../src/mesa/arteCasas';
import { CANTO, LARGURA_CASA } from '../src/mesa/geometria';

describe('arteCasas', () => {
  it('numera o arquivo com dois dígitos', () => {
    expect(caminhoDaArteDaCasa(3)).toBe('arte/casas/03.webp');
    expect(caminhoDaArteDaCasa(39)).toBe('arte/casas/39.webp');
  });

  it('recusa posição fora do tabuleiro', () => {
    expect(() => caminhoDaArteDaCasa(40)).toThrow(RangeError);
    expect(() => caminhoDaArteDaCasa(-1)).toThrow(RangeError);
  });

  it('textura da casa comum mantém a proporção da casa no tabuleiro', () => {
    expect(LARGURA_TEXTURA_COMUM / ALTURA_TEXTURA_COMUM).toBeCloseTo(LARGURA_CASA / CANTO, 2);
  });

  it('cantos são quadrados e sem faixa', () => {
    for (const pos of [0, 10, 20, 30]) {
      const m = medidasDaPlaca(TABULEIRO[pos]);
      expect(m.largura).toBe(LADO_TEXTURA_CANTO);
      expect(m.altura).toBe(LADO_TEXTURA_CANTO);
      expect(m.faixa).toBe(0);
    }
  });

  it('só as propriedades têm faixa de grupo', () => {
    for (const casa of TABULEIRO) {
      expect(temFaixaDeGrupo(casa)).toBe(casa.tipo === 'propriedade');
    }
  });
});
