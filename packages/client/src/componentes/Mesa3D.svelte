<script lang="ts">
  // Monta o canvas da mesa 3D. Toda a cena fica em ../mesa/Cena (carregada sob demanda, em arquivo separado).
  import { onMount } from 'svelte';
  import type { EstadoPublico, Evento } from '@bi/shared';
  import { gravarLocal, jogo, lerLocal } from '../lib/conexao.svelte';
  import type { LayoutMesa } from '../mesa/camera';
  import type { CenaMesa } from '../mesa/Cena';
  import { movimentoReduzido } from '../lib/som';

  let {
    layout,
    aoTocarCasa,
    aoFalhar,
    alvoDasMoedas,
  }: {
    layout: LayoutMesa;
    /** Abre o detalhe da casa em que a mesa está aproximada. */
    aoTocarCasa?: (pos: number) => void;
    /** Chip de dinheiro do jogador local: as moedas que ele recebe voam até ele. */
    alvoDasMoedas?: () => HTMLElement | null;
    /** WebGL indisponível ou cena quebrada: quem usa mostra a grade 2D. */
    aoFalhar: (erro: unknown) => void;
  } = $props();

  const CHAVE_GIRO = 'bi.giroAutomatico';

  let canvas: HTMLCanvasElement;
  let cena: CenaMesa | null = null;
  let carregando = $state(true);
  let ocupada = $state(false);
  let aproximado = $state(false);
  let rapido = $state(false);
  let casaAproximada = $state<number | null>(null);
  // Sem preferência salva, o giro segue o sistema: desligado com prefers-reduced-motion. O jogador pode ligar de propósito.
  const preferenciaGiro = lerLocal(CHAVE_GIRO);
  let giroAutomatico = $state(preferenciaGiro ? preferenciaGiro === 'ligado' : !movimentoReduzido());

  interface Lote {
    publico: EstadoPublico;
    eventos: Evento[];
  }

  onMount(() => {
    let encerrada = false;
    // Estados que chegam enquanto a cena ainda carrega ficam aqui, na ordem.
    const pendentes: Lote[] = [];
    const cancelar = jogo.assinarLotes((publico, eventos) => {
      if (cena) cena.atualizar(publico, eventos);
      else pendentes.push({ publico, eventos });
    });

    void (async () => {
      try {
        const { CenaMesa } = await import('../mesa/Cena');
        const nova = await CenaMesa.criar({
          canvas,
          layout,
          giroAutomatico,
          jogadorLocal: () => jogo.meuId,
          alvoDasMoedas,
          aoMudarZoom: (z, casa) => {
            aproximado = z;
            casaAproximada = casa;
          },
          aoOcupar: (o) => (ocupada = o),
          // Um passo de animação que falha não derruba a partida, mas o erro não pode sumir.
          aoErro: (erro) => queueMicrotask(() => { throw erro; }),
        });
        if (encerrada) {
          nova.dispose();
          return;
        }
        cena = nova;
        carregando = false;
        if (pendentes.length) for (const l of pendentes.splice(0)) nova.atualizar(l.publico, l.eventos);
        else if (jogo.publico) nova.atualizar(jogo.publico, []);
      } catch (erro) {
        if (!encerrada) aoFalhar(erro);
      }
    })();

    return () => {
      encerrada = true;
      cancelar();
      cena?.dispose();
      cena = null;
    };
  });

  function alternarGiro() {
    giroAutomatico = !giroAutomatico;
    gravarLocal(CHAVE_GIRO, giroAutomatico ? 'ligado' : 'desligado');
    cena?.definirGiroAutomatico(giroAutomatico);
  }

  function alternarVelocidade() {
    rapido = !rapido;
    cena?.definirVelocidade(rapido ? 2 : 1);
  }
</script>

<div class="mesa" class:tela={layout === 'tela'}>
  <canvas bind:this={canvas} aria-label="Tabuleiro 3D de Uberlândia"></canvas>
  {#if carregando}<p class="carregando">Montando a mesa...</p>{/if}

  {#if layout === 'pov'}
    <div class="controles">
      {#if ocupada}
        <button class="btn pequeno destaque" onclick={() => cena?.pular()}>⏭ Pular animação</button>
      {/if}
      {#if aproximado}
        <button class="btn pequeno destaque" onclick={() => cena?.voltarMesa()}>↩ Voltar à mesa</button>
        {#if casaAproximada !== null}
          <button class="btn pequeno" onclick={() => aoTocarCasa?.(casaAproximada!)}>🔎 Detalhes da casa</button>
        {/if}
      {/if}
      <button class="btn pequeno" aria-pressed={rapido} onclick={alternarVelocidade}>⏩ {rapido ? 'Rápido' : 'Normal'}</button>
      <button class="btn pequeno" aria-pressed={giroAutomatico} onclick={alternarGiro}>
        🔄 Giro {giroAutomatico ? 'ligado' : 'desligado'}
      </button>
    </div>
  {:else}
    <div class="controles">
      {#if ocupada}
        <button class="btn pequeno destaque" onclick={() => cena?.pular()}>⏭ Pular animação</button>
      {/if}
      <button class="btn pequeno" aria-pressed={rapido} onclick={alternarVelocidade}>⏩ {rapido ? 'Rápido' : 'Normal'}</button>
    </div>
  {/if}
</div>

<style>
  .mesa { position: absolute; inset: 0; overflow: hidden; border-radius: inherit; }
  canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; }
  .tela canvas { touch-action: auto; }
  .carregando { position: absolute; inset: 0; display: grid; place-items: center; margin: 0; color: var(--texto-suave); font-family: var(--f-display); font-size: 20px; }
  .controles {
    position: absolute;
    top: 8px;
    right: calc(var(--seg-dir) + 8px);
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 6px;
    z-index: 5;
  }
  .controles :global(.btn) { background: var(--vidro); min-height: 38px; }
  .controles :global(.btn.destaque) { background: var(--sol); color: var(--sol-escuro); border-color: var(--sol); }
  .controles :global(.btn[aria-pressed='true']) { border-color: var(--sol); }
</style>
