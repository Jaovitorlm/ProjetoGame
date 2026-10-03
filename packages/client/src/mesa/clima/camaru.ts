// Tempo do Camaru: noite de festa de rodeio. Compõe o céu estrelado, o varal de luzes, o palco, o boi, os fogos e as casas afetadas.
import { BufferAttribute, BufferGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshLambertMaterial } from 'three';
import { criarPlateia } from '../../lib/som';
import { Recursos } from '../objetos';
import { criarBoi } from './boiDeRodeio';
import { criarCasasDaFesta } from './casasDaFesta';
import { criarCeu } from './ceuDeFesta';
import { criarConfete, criarLanternas } from './confete';
import {
  ALTURA_DOS_POSTES, CORES_DAS_BANDEIRAS, POSTES, pontoDoVaral, type KitDaFesta, type ParteDaFesta, type Ponto3,
} from './festa';
import { criarFogos } from './fogos';
import { criarBaloes, criarFeixes, criarLuzesMoveis, criarVaral } from './luzesDeFesta';
import { criarPalco } from './palcoDeFesta';
import { texturaDoHalo } from './texturasClima';
import type { ContextoDoClima, EfeitoDeClima } from './tipos';

const FLECHA_DAS_BANDEIRAS = 0.55;

/** Bandeirinhas penduradas entre os postes, balançando ao vento. */
function criarBandeirinhas(kit: KitDaFesta, grupo: Group): ParteDaFesta {
  const { rec, orcamento, lento } = kit;
  const poste = rec.geo(new CylinderGeometry(0.04, 0.05, ALTURA_DOS_POSTES, 8));
  const madeira = rec.material(0x6d4c2f);
  for (const [x, z] of POSTES) {
    const m = new Mesh(poste, madeira);
    m.position.set(x, ALTURA_DOS_POSTES / 2, z);
    m.castShadow = true;
    grupo.add(m);
  }
  const triangulo = rec.geo(new BufferGeometry());
  triangulo.setAttribute('position', new BufferAttribute(new Float32Array([-0.14, 0, 0, 0.14, 0, 0, 0, -0.3, 0]), 3));
  triangulo.computeVertexNormals();
  // Material "emissivo" para as bandeiras não ficarem apagadas sob a luz fria da noite.
  const materiais = CORES_DAS_BANDEIRAS.map((c) => rec.seguir(new MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.35, side: DoubleSide })));
  const bandeiras: Mesh[] = [];
  const pivos: Group[] = [];
  const base: number[] = [];
  const p: Ponto3 = { x: 0, y: 0, z: 0 };
  const porLado = orcamento.bandeirinhas;
  for (let lado = 0; lado < 4; lado++) {
    for (let k = 1; k <= porLado; k++) {
      pontoDoVaral(lado, k / (porLado + 1), FLECHA_DAS_BANDEIRAS, p);
      // O pivô fica virado para o centro; a bandeirinha dentro dele balança sem desfazer essa orientação.
      const pivo = new Group();
      pivo.position.set(p.x, p.y - 0.05, p.z);
      pivo.lookAt(0, p.y - 0.05, 0);
      const b = new Mesh(triangulo, materiais[k % materiais.length]);
      pivo.add(b);
      grupo.add(pivo);
      pivos.push(pivo);
      bandeiras.push(b);
      base.push(p.y - 0.05);
    }
  }
  return {
    atualizar(_dt, t) {
      const forca = lento ? 0.012 : 0.03;
      for (let i = 0; i < bandeiras.length; i++) {
        pivos[i].position.y = base[i] + Math.sin(t * 2.4 + i) * forca;
        bandeiras[i].rotation.z = Math.sin(t * 3 + i * 0.8) * (lento ? 0.08 : 0.2);
      }
    },
  };
}

export function criarCamaru(ctx: ContextoDoClima): EfeitoDeClima {
  const rec = new Recursos();
  const grupo = new Group();
  const kit: KitDaFesta = {
    rec,
    halo: rec.textura(texturaDoHalo()),
    rng: Math.random,
    orcamento: ctx.orcamento,
    cenario: ctx.cenario,
    camera: ctx.camera,
    lento: !ctx.orcamento.flashEClarao,
  };
  const partes: ParteDaFesta[] = [
    criarCeu(kit, grupo),
    criarBandeirinhas(kit, grupo),
    criarVaral(kit, grupo),
    criarBaloes(kit, grupo),
    criarFeixes(kit, grupo),
    criarLuzesMoveis(kit, grupo),
    criarPalco(kit, grupo),
    criarBoi(kit, grupo),
    criarCasasDaFesta(kit, grupo),
    criarConfete(kit, grupo),
    criarLanternas(kit, grupo),
    criarFogos(kit, grupo),
  ];

  const plateia = criarPlateia();

  return {
    grupo,
    atualizar(dt, t) {
      for (let i = 0; i < partes.length; i++) partes[i].atualizar(dt, t);
    },
    definirIntensidade(intensidade) {
      plateia?.intensidade(intensidade);
    },
    dispose() {
      plateia?.parar();
      rec.dispose();
    },
  };
}
