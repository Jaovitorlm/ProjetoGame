// Opções do jogador neste aparelho (mesa 3D e som): lembradas no localStorage e editadas pelo menu da partida.
import { gravarLocal, lerLocal } from './conexao.svelte';
import { definirMudo, definirVolumeDeEfeitos, definirVolumeDeMusica, estaMudo, movimentoReduzido, volumeDeEfeitos, volumeDeMusica } from './som';

const CHAVES = { giro: 'bi.giroAutomatico', efeitos: 'bi.efeitosReduzidos', camera: 'bi.cameraAutomatica' };

class Opcoes {
  // Sem preferência salva, giro e efeitos seguem o sistema: desligado/reduzido com prefers-reduced-motion.
  giroAutomatico = $state(this.ler(CHAVES.giro, !movimentoReduzido(), 'ligado', 'desligado'));
  efeitosReduzidos = $state(this.ler(CHAVES.efeitos, movimentoReduzido(), 'sim', 'nao'));
  /** A câmera acompanha dados, peões, compras e a roleta (padrão: ligada). */
  cameraAutomatica = $state(this.ler(CHAVES.camera, true, 'ligada', 'desligada'));
  mudo = $state(estaMudo());
  /** Volumes de 0 a 100 (o som guarda de 0 a 1 e lembra neste aparelho). */
  volumeMusica = $state(Math.round(volumeDeMusica() * 100));
  volumeEfeitos = $state(Math.round(volumeDeEfeitos() * 100));
  /** Animações no dobro da velocidade (não é lembrado: vale para esta partida). */
  rapido = $state(false);

  alternarGiro(): void {
    this.giroAutomatico = !this.giroAutomatico;
    gravarLocal(CHAVES.giro, this.giroAutomatico ? 'ligado' : 'desligado');
  }

  alternarCamera(): void {
    this.cameraAutomatica = !this.cameraAutomatica;
    gravarLocal(CHAVES.camera, this.cameraAutomatica ? 'ligada' : 'desligada');
  }

  alternarEfeitos(): void {
    this.efeitosReduzidos = !this.efeitosReduzidos;
    gravarLocal(CHAVES.efeitos, this.efeitosReduzidos ? 'sim' : 'nao');
  }

  alternarSom(): void {
    this.mudo = !this.mudo;
    definirMudo(this.mudo);
  }

  mudarVolumeMusica(valor: number): void {
    this.volumeMusica = valor;
    definirVolumeDeMusica(valor / 100);
  }

  mudarVolumeEfeitos(valor: number): void {
    this.volumeEfeitos = valor;
    definirVolumeDeEfeitos(valor / 100);
  }

  alternarVelocidade(): void {
    this.rapido = !this.rapido;
  }

  private ler(chave: string, padrao: boolean, sim: string, nao: string): boolean {
    const salvo = lerLocal(chave);
    if (salvo === sim) return true;
    if (salvo === nao) return false;
    return padrao;
  }
}

export const opcoes = new Opcoes();
