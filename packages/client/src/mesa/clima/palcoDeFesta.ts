// Palco do show sertanejo: painel de LEDs no ritmo, caixas de som, refletores de palco e a dupla cantando.
import {
  AdditiveBlending, BoxGeometry, ConeGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SphereGeometry,
} from 'three';
import { TOPO } from '../geometria';
import { criarBoneco, criarKitDeFiguras } from './figuras';
import { CORES_NEON, indiceDaBatida, modulo, pulsoDaBatida, type KitDaFesta, type ParteDaFesta } from './festa';
import { texturaDoFeixe } from './texturasFesta';

const LEDS = 8;
const ALTURA_DO_PALCO = 0.22;

export function criarPalco(kit: KitDaFesta, grupo: Group): ParteDaFesta {
  const { rec, lento } = kit;
  const figuras = criarKitDeFiguras(rec);
  const palco = new Group();

  const tablado = new Mesh(rec.geo(new BoxGeometry(2.6, ALTURA_DO_PALCO, 1.2)), rec.material(0x8a5a8f));
  tablado.position.y = ALTURA_DO_PALCO / 2;
  tablado.castShadow = true;
  const fundo = new Mesh(rec.geo(new BoxGeometry(2.6, 1.25, 0.08)), rec.material(0x241447));
  fundo.position.set(0, 0.85, -0.55);
  palco.add(tablado, fundo);

  // Painel de LEDs: duas fileiras que mudam de cor a cada batida.
  const geoLed = rec.geo(new BoxGeometry(0.24, 0.24, 0.04));
  const leds: MeshBasicMaterial[] = [];
  for (let i = 0; i < LEDS * 2; i++) {
    const material = rec.seguir(new MeshBasicMaterial({ color: CORES_NEON[i % CORES_NEON.length] }));
    const led = new Mesh(geoLed, material);
    led.position.set(-1.05 + (i % LEDS) * 0.3, i < LEDS ? 1.15 : 0.82, -0.5);
    palco.add(led);
    leds.push(material);
  }

  // Faixa de luz no piso do palco e arco com as lâmpadas dos refletores.
  const piso = new Mesh(
    rec.geo(new PlaneGeometry(2.4, 1)),
    rec.seguir(new MeshBasicMaterial({ color: 0xff3d9a, transparent: true, opacity: 0.4, depthWrite: false, blending: AdditiveBlending })),
  );
  piso.rotation.x = -Math.PI / 2;
  piso.position.y = ALTURA_DO_PALCO + 0.01;
  const arco = new Mesh(rec.geo(new BoxGeometry(2.7, 0.09, 0.09)), rec.material(0x2a2a3a));
  arco.position.set(0, 1.62, 0.1);
  palco.add(piso, arco);
  const mascara = rec.textura(texturaDoFeixe());
  const geoFeixe = rec.geo(new ConeGeometry(0.42, 1.4, 12, 1, true));
  geoFeixe.rotateX(Math.PI);
  geoFeixe.translate(0, 0.7, 0);
  const geoLampada = rec.geo(new SphereGeometry(0.07, 8, 6));
  const feixes = [-0.9, 0, 0.9].map((x, i) => {
    const cor = CORES_NEON[(i * 2) % CORES_NEON.length];
    const pivo = new Group();
    pivo.position.set(x, 1.57, 0.1);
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

  // Caixas de som nas laterais, que batem junto com o ritmo.
  const caixas = [-1.45, 1.45].map((x) => {
    const caixa = new Group();
    const corpo = new Mesh(rec.geo(new BoxGeometry(0.4, 0.8, 0.35)), rec.material(0x16131f));
    corpo.position.y = 0.4;
    const falante = new Mesh(rec.geo(new SphereGeometry(0.13, 12, 8)), rec.material(0x3a3a4a));
    falante.scale.z = 0.4;
    falante.position.set(0, 0.28, 0.18);
    caixa.add(corpo, falante);
    caixa.position.set(x, 0, 0.1);
    palco.add(caixa);
    return caixa;
  });

  const pele = [rec.material(0xd9a47a), rec.material(0xb57a55)];
  const camisas = [rec.material(0x1e7ae0), rec.material(0xe0324a)];
  const chapeus = [rec.material(0x5a3a1a), rec.material(0xefe6d0)];
  const cantores = [0, 1].map((i) => {
    const c = criarBoneco(figuras, camisas[i], pele[i], { chapeu: chapeus[i] });
    c.position.set(i ? 0.4 : -0.4, ALTURA_DO_PALCO, 0.05);
    palco.add(c);
    return c;
  });
  palco.position.set(0, TOPO, -2.4);
  grupo.add(palco);

  return {
    atualizar(_dt, t) {
      const batida = pulsoDaBatida(t);
      const passo = indiceDaBatida(t);
      for (let i = 0; i < leds.length; i++) leds[i].color.setHex(CORES_NEON[modulo(i + passo, CORES_NEON.length)]);
      (piso.material as MeshBasicMaterial).color.setHex(CORES_NEON[modulo(passo, CORES_NEON.length)]);
      (piso.material as MeshBasicMaterial).opacity = 0.25 + 0.3 * batida;
      cantores.forEach((c, i) => {
        c.rotation.z = Math.sin(t * 3 + i * 2) * 0.14;
        c.position.y = ALTURA_DO_PALCO + batida * 0.07;
      });
      caixas.forEach((c) => c.scale.set(1 + batida * 0.06, 1 + batida * 0.06, 1));
      feixes.forEach((f, i) => {
        f.rotation.z = Math.sin(t * (lento ? 0.5 : 1.3) + i * 2) * 0.35;
        f.rotation.x = Math.cos(t * (lento ? 0.4 : 1.1) + i) * 0.2;
      });
    },
  };
}
