// Palco do show sertanejo: a ilustração do palco com a dupla, em papelão virado para a câmera, com refletores
// coloridos e brilho no piso no ritmo da música.
import { AdditiveBlending, ConeGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SphereGeometry } from 'three';
import { TOPO } from '../geometria';
import { criarPapelao } from '../modelos';
import { CORES_NEON, indiceDaBatida, modulo, pulsoDaBatida, type KitDaFesta, type ParteDaFesta } from './festa';
import { texturaDoFeixe } from './texturasFesta';

const ALTURA_DO_PALCO = 2.4;
const POSICAO = { x: 0, z: -2.4 };

export function criarPalco(kit: KitDaFesta, grupo: Group): ParteDaFesta {
  const { rec, lento, camera } = kit;
  const palco = new Group();
  const papelao = kit.cenario.palco ? criarPapelao(rec, kit.cenario.palco, ALTURA_DO_PALCO) : null;
  if (papelao) palco.add(papelao);
  const largura = kit.cenario.palco ? ALTURA_DO_PALCO * kit.cenario.palco.aspecto : 2.4;

  // Brilho colorido e suave no piso, na frente do palco.
  const piso = new Mesh(
    rec.geo(new PlaneGeometry(largura * 1.3, 1.6)),
    rec.seguir(new MeshBasicMaterial({ map: kit.halo, color: 0xff3d9a, transparent: true, opacity: 0.4, depthWrite: false, blending: AdditiveBlending })),
  );
  piso.rotation.x = -Math.PI / 2;
  piso.position.set(0, 0.02, 0.5);
  palco.add(piso);

  // Refletores no alto do palco, com os feixes que balançam.
  const mascara = rec.textura(texturaDoFeixe());
  const geoFeixe = rec.geo(new ConeGeometry(0.42, 1.4, 12, 1, true));
  geoFeixe.rotateX(Math.PI);
  geoFeixe.translate(0, 0.7, 0);
  const geoLampada = rec.geo(new SphereGeometry(0.07, 8, 6));
  const feixes = [-0.9, 0, 0.9].map((x, i) => {
    const cor = CORES_NEON[(i * 2) % CORES_NEON.length];
    const pivo = new Group();
    pivo.position.set(x, ALTURA_DO_PALCO + 0.1, 0.15);
    pivo.add(new Mesh(geoLampada, rec.seguir(new MeshBasicMaterial({ color: cor }))));
    const feixe = new Mesh(
      geoFeixe,
      rec.seguir(
        new MeshBasicMaterial({ color: cor, alphaMap: mascara, transparent: true, opacity: lento ? 0.2 : 0.35, depthWrite: false, blending: AdditiveBlending, side: DoubleSide }),
      ),
    );
    // Aponta para baixo, em direção ao palco.
    feixe.rotation.x = Math.PI;
    pivo.add(feixe);
    palco.add(pivo);
    return pivo;
  });

  palco.position.set(POSICAO.x, TOPO, POSICAO.z);
  grupo.add(palco);

  return {
    atualizar(_dt, t) {
      const batida = pulsoDaBatida(t);
      const passo = indiceDaBatida(t);
      // O palco gira sobre o chão para ficar sempre de frente para a câmera.
      palco.rotation.y = Math.atan2(camera.position.x - POSICAO.x, camera.position.z - POSICAO.z);
      if (papelao) papelao.scale.set(1 + batida * 0.015, 1 + batida * 0.03, 1);
      (piso.material as MeshBasicMaterial).color.setHex(CORES_NEON[modulo(passo, CORES_NEON.length)]);
      (piso.material as MeshBasicMaterial).opacity = 0.25 + 0.3 * batida;
      feixes.forEach((f, i) => {
        f.rotation.z = Math.sin(t * (lento ? 0.5 : 1.3) + i * 2) * 0.35;
        f.rotation.x = Math.cos(t * (lento ? 0.4 : 1.1) + i) * 0.2;
      });
    },
  };
}
