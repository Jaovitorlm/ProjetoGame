// Muitas chuvas: chuva, água subindo e ondulando, respingos, poças, Rondon alagada, CEMIG sem energia e relâmpagos.
import {
  BufferAttribute, BufferGeometry, CircleGeometry, Group, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial,
  MeshPhongMaterial, RingGeometry,
} from 'three';
import { agoraNoServidor } from '../../lib/relogio';
import { criarChuva, tocarEfeito } from '../../lib/som';
import { calendarioDeRelampagos } from './calendario';
import { LADO, PISO, TOPO, poseDaCasa } from '../geometria';
import { Recursos } from '../objetos';
import {
  VELOCIDADE_DA_ENCHENTE, alturaDaAgua, balancoDaMesa, cobertura, criarEspuma, criarGradeDeOndas, criarMoldura, criarPeixes, fatorDeBoia,
  posicaoDoPeixe, type Balanco, type Frente, type PosicaoDoPeixe,
} from './agua';
import { opacidadeDoAnel, PoolDeAneis, raioDoAnel } from './alagamento';
import { criarCachoeiraDaRondon, origemDaEnchente } from './escorrimento';
import { criarCemigApagada } from './cemigApagada';
import { criarRondonAlagada } from './rondonAlagada';
import { texturaDeOndas } from './texturasClima';
import type { ContextoDoClima, EfeitoDeClima } from './tipos';

const ALCANCE = 13;
const ALTURA = 14;
const VELOCIDADE_DA_GOTA = 16;
/** A enchente nasce na Rondon (a cachoeirinha da borda) e a água se espalha pela mesa em uns 11 s, ao ritmo de VELOCIDADE_DA_ENCHENTE. */
const RAIO_PARA_COBRIR_TUDO = 36;
/** A Rondon alagada é regra do jogo (não cobra aluguel): aparece logo no começo da chuva. */
const SEGUNDOS_PARA_ALAGAR_A_RONDON = 3;
/** O trovão vem um instante depois do clarão. */
const ATRASO_DO_TROVAO = 0.3;
const NIVEL_BAIXO = PISO - 0.4;
/** Quase na altura do tabuleiro, sem cobrir a superfície dele. */
const NIVEL_ALTO = TOPO - 0.09;
const LADO_DA_MESA_DE_AGUA = 70;
const AMPLITUDE_DAS_ONDAS = 0.1;
/** Até onde os peixes ficam abaixo da superfície. */
const PROFUNDIDADE_DOS_PEIXES = 0.1;
const DURACAO_DO_RESPINGO = 0.7;
const RAIO_DO_RESPINGO = 0.14;
/** Gotas que marolam a água em volta do tabuleiro: anéis maiores que os do tabuleiro. */
const RAIO_DA_GOTA_NA_AGUA = 0.36;
const DURACAO_DA_GOTA_NA_AGUA = 0.9;
/** Respingos e poças só caem dentro do tabuleiro. */
const META = LADO / 2 - 0.3;

export function criarChuvas(ctx: ContextoDoClima): EfeitoDeClima {
  const rec = new Recursos();
  const grupo = new Group();
  const reduzido = !ctx.orcamento.flashEClarao;

  const n = ctx.orcamento.gotas;
  const gotas = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) {
    const x = (Math.random() - 0.5) * ALCANCE * 2;
    const z = (Math.random() - 0.5) * ALCANCE * 2;
    const y = Math.random() * ALTURA;
    gotas.set([x, y, z, x + 0.06, y - 0.4, z], i * 6);
  }
  const geometria = rec.geo(new BufferGeometry());
  const atributo = new BufferAttribute(gotas, 3);
  geometria.setAttribute('position', atributo);
  grupo.add(new LineSegments(geometria, rec.seguir(new LineBasicMaterial({ color: 0xbcd6ff, transparent: true, opacity: 0.55 }))));

  // Lâmina de água: a área com ondas e, em volta dela, faixas planas que emendam. O brilho de Phong faz as ondas
  // refletirem a luz, e a água só aparece onde a frente da enchente já passou.
  const mapaOndas = rec.textura(texturaDeOndas());
  mapaOndas.repeat.set(1, 1);
  const materialDaAgua = rec.seguir(
    new MeshPhongMaterial({ color: 0x4f8fc4, emissive: 0x10304a, specular: 0xd8ecff, shininess: 70, map: mapaOndas, transparent: true, opacity: 0.66, depthWrite: false }),
  );
  const ondas = criarGradeDeOndas(rec, reduzido ? 40 : 64);
  const origem = origemDaEnchente();
  const frente: Frente = { origemX: origem.x, origemZ: origem.z, raio: 0 };
  const agua = new Group();
  const fora = new Group();
  fora.add(...criarMoldura(rec, materialDaAgua, LADO_DA_MESA_DE_AGUA));
  fora.position.y = NIVEL_BAIXO;
  agua.add(new Mesh(ondas.geometria, materialDaAgua), fora);
  grupo.add(agua);

  // Água escorrendo da Rondon, espuma na linha d'água do tabuleiro e peixinhos nadando logo abaixo da superfície.
  const cachoeira = criarCachoeiraDaRondon(rec);
  grupo.add(cachoeira.grupo);
  const espuma = criarEspuma(rec, LADO);
  espuma.malha.position.y = NIVEL_ALTO + 0.012;
  grupo.add(espuma.malha);
  const cardume = criarPeixes(rec, ctx.orcamento.peixes);
  grupo.add(cardume.grupo);
  const peixe: PosicaoDoPeixe = { x: 0, z: 0, giro: 0 };
  const balanco: Balanco = { y: 0, inclinacaoX: 0, inclinacaoZ: 0 };

  // Gotas que caem na água em volta do tabuleiro: anéis que se abrem e somem.
  const gotasNaAgua = new PoolDeAneis(Math.max(6, ctx.orcamento.respingos));
  const geoAnelAgua = rec.geo(new RingGeometry(0.75, 1, 20));
  const aneisDaAgua: { anel: Mesh; mat: MeshBasicMaterial }[] = [];
  for (let i = 0; i < gotasNaAgua.capacidade; i++) {
    const mat = rec.seguir(new MeshBasicMaterial({ color: 0xeaf5ff, transparent: true, opacity: 0, depthWrite: false }));
    const anel = new Mesh(geoAnelAgua, mat);
    anel.rotation.x = -Math.PI / 2;
    anel.visible = false;
    aneisDaAgua.push({ anel, mat });
    grupo.add(anel);
  }

  // Respingos: anéis curtos que nascem espalhados pelo tabuleiro quando as gotas "tocam" a água.
  const respingos = new PoolDeAneis(ctx.orcamento.respingos);
  const geoAnel = rec.geo(new RingGeometry(0.7, 1, 16));
  const aneis: Mesh[] = [];
  const matsAnel: MeshBasicMaterial[] = [];
  for (let i = 0; i < respingos.capacidade; i++) {
    const mat = rec.seguir(new MeshBasicMaterial({ color: 0xe8f3ff, transparent: true, opacity: 0, depthWrite: false }));
    const anel = new Mesh(geoAnel, mat);
    anel.rotation.x = -Math.PI / 2;
    anel.visible = false;
    aneis.push(anel);
    matsAnel.push(mat);
    grupo.add(anel);
  }

  // Poças: elipses claras em casas sorteadas, com brilho que oscila de leve.
  const matPoca = rec.seguir(new MeshBasicMaterial({ color: 0xb9dcff, transparent: true, opacity: 0.3, depthWrite: false }));
  const geoPoca = rec.geo(new CircleGeometry(1, 18));
  for (let i = 0; i < ctx.orcamento.pocas; i++) {
    const casa = poseDaCasa(1 + ((i * 7 + 3) % 39));
    const poca = new Mesh(geoPoca, matPoca);
    poca.rotation.x = -Math.PI / 2;
    poca.scale.set(0.16 + (i % 3) * 0.05, 0.1 + (i % 2) * 0.04, 1);
    poca.rotation.z = i * 1.3;
    poca.position.set(casa.x + ((i % 3) - 1) * 0.12, TOPO + 0.055, casa.z + ((i % 2) - 0.5) * 0.4);
    poca.renderOrder = 3;
    grupo.add(poca);
  }

  const rondon = criarRondonAlagada(ctx, rec);
  const cemig = criarCemigApagada(ctx, rec);
  grupo.add(rondon.grupo, cemig.grupo);

  let local = 0;
  // O relâmpago cai na hora do servidor: o trovão soa junto em todos os celulares da sala.
  const relampagos = calendarioDeRelampagos();
  const somDaChuva = criarChuva();

  return {
    grupo,
    atualizar(dt, t) {
      local += dt;
      const queda = VELOCIDADE_DA_GOTA * dt;
      for (let i = 0; i < n; i++) {
        const k = i * 6;
        gotas[k + 1] -= queda;
        gotas[k + 4] -= queda;
        if (gotas[k + 4] < -0.3) {
          gotas[k + 1] += ALTURA;
          gotas[k + 4] += ALTURA;
        }
      }
      atributo.needsUpdate = true;
      frente.raio = Math.min(RAIO_PARA_COBRIR_TUDO + 8, local * VELOCIDADE_DA_ENCHENTE);
      const enchente = Math.min(1, frente.raio / RAIO_PARA_COBRIR_TUDO);
      const noCentro = cobertura(Math.hypot(frente.origemX, frente.origemZ), frente.raio);
      // As ondas crescem com a água; a espuma e o balanço do tabuleiro vêm quando a água chega nele.
      ondas.atualizar(t, AMPLITUDE_DAS_ONDAS * (0.3 + 0.7 * enchente), frente, NIVEL_BAIXO, NIVEL_ALTO);
      fora.position.y = NIVEL_BAIXO + (NIVEL_ALTO - NIVEL_BAIXO) * cobertura(30, frente.raio);
      cachoeira.atualizar(dt, t, Math.min(1, local / 0.8));
      espuma.material.opacity = (0.45 + 0.15 * Math.sin(t * 2.3)) * noCentro;
      cardume.peixes.forEach((p, i) => {
        posicaoDoPeixe(i, t, peixe);
        const agua = cobertura(Math.hypot(peixe.x - frente.origemX, peixe.z - frente.origemZ), frente.raio);
        p.visible = agua > 0.9;
        if (!p.visible) return;
        p.position.set(peixe.x, NIVEL_ALTO - PROFUNDIDADE_DOS_PEIXES - 0.04 * (i % 3) + 0.02 * Math.sin(t * 2 + i), peixe.z);
        // O corpo ondula para os lados e o rabo abana mais rápido.
        p.rotation.y = peixe.giro + 0.12 * Math.sin(t * 7 + i);
        cardume.rabos[i]!.rotation.y = 0.55 * Math.sin(t * 11 + i * 1.9);
      });
      balancoDaMesa(t, fatorDeBoia(noCentro), balanco);
      mapaOndas.offset.x += dt * (reduzido ? 0.01 : 0.04);
      mapaOndas.offset.y += dt * (reduzido ? 0.006 : 0.026);

      // Gotas na água em volta do tabuleiro, só onde a água já chegou.
      gotasNaAgua.avancar(dt);
      for (let q = gotasNaAgua.quantosNascem(dt, (gotasNaAgua.capacidade / DURACAO_DA_GOTA_NA_AGUA) * 0.9 * enchente); q > 0; q--) {
        const angulo = Math.random() * Math.PI * 2;
        const raio = LADO / 2 + 0.8 + Math.random() * 9;
        const x = Math.cos(angulo) * raio;
        const z = Math.sin(angulo) * raio;
        if (Math.max(Math.abs(x), Math.abs(z)) < LADO / 2 + 0.6) continue;
        if (cobertura(Math.hypot(x - frente.origemX, z - frente.origemZ), frente.raio) < 0.9) continue;
        gotasNaAgua.nascer(x, z, DURACAO_DA_GOTA_NA_AGUA * (0.7 + Math.random() * 0.6));
      }
      for (let i = 0; i < gotasNaAgua.capacidade; i++) {
        const p = gotasNaAgua.progresso(i);
        const { anel, mat } = aneisDaAgua[i]!;
        anel.visible = p >= 0;
        if (p < 0) continue;
        const r = Math.max(0.001, raioDoAnel(p, RAIO_DA_GOTA_NA_AGUA));
        anel.scale.set(r, r, 1);
        anel.position.set(gotasNaAgua.x[i], NIVEL_ALTO + alturaDaAgua(gotasNaAgua.x[i]!, gotasNaAgua.z[i]!, t, AMPLITUDE_DAS_ONDAS) + 0.02, gotasNaAgua.z[i]);
        mat.opacity = opacidadeDoAnel(p, 0.75);
      }

      respingos.avancar(dt);
      // Chove no tabuleiro desde o começo; os respingos ficam mais fartos quando a água cerca a mesa.
      const taxa = (respingos.capacidade / DURACAO_DO_RESPINGO) * 0.8 * (0.35 + 0.65 * enchente);
      for (let q = respingos.quantosNascem(dt, taxa); q > 0; q--) {
        respingos.nascer((Math.random() * 2 - 1) * META, (Math.random() * 2 - 1) * META, DURACAO_DO_RESPINGO * (0.7 + Math.random() * 0.6));
      }
      const alturaDosAneis = TOPO + 0.012;
      for (let i = 0; i < respingos.capacidade; i++) {
        const p = respingos.progresso(i);
        aneis[i].visible = p >= 0;
        if (p < 0) continue;
        const r = Math.max(0.001, raioDoAnel(p, RAIO_DO_RESPINGO));
        aneis[i].scale.set(r, r, 1);
        aneis[i].position.set(respingos.x[i], alturaDosAneis, respingos.z[i]);
        matsAnel[i].opacity = opacidadeDoAnel(p, 0.65);
      }
      matPoca.opacity = 0.28 + 0.1 * Math.sin(t * (reduzido ? 0.8 : 1.7));

      rondon.atualizar(dt, t, Math.min(1, local / SEGUNDOS_PARA_ALAGAR_A_RONDON));
      cemig.atualizar(dt, t);

      const agoraNoRelogio = agoraNoServidor() / 1000;
      const relampago = relampagos.chegou(agoraNoRelogio);
      if (relampago !== null) {
        if (ctx.orcamento.flashEClarao) {
          ctx.piscar(1);
          ctx.tremer(0.16);
        }
        cemig.relampago();
        // Pelo instante do calendário, não pelo quadro: o trovão cai junto mesmo num aparelho com quadros lentos.
        tocarEfeito('trovao', relampago + ATRASO_DO_TROVAO - agoraNoRelogio);
      }
    },
    definirIntensidade(intensidade) {
      somDaChuva?.intensidade(intensidade);
      // O balanço some junto com o efeito, para a mesa não "pular" de volta ao chão.
      ctx.flutuar(balanco.y * intensidade, balanco.inclinacaoX * intensidade, balanco.inclinacaoZ * intensidade);
    },
    dispose() {
      somDaChuva?.parar();
      ctx.flutuar(0, 0, 0);
      rec.dispose();
    },
  };
}
