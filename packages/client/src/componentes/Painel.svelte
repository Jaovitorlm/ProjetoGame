<script lang="ts">
  // Painel que abre por cima da mesa (folha que sobe de baixo no celular).
  import type { Snippet } from 'svelte';
  import { guarda } from '../lib/navegacao';

  let {
    titulo,
    aoFechar,
    cor,
    rotuloFechar = 'Fechar',
    children,
  }: {
    titulo: string;
    /** Sem `aoFechar`, o painel não fecha tocando fora (ex.: leilão). */
    aoFechar?: () => void;
    cor?: string;
    rotuloFechar?: string;
    children: Snippet;
  } = $props();

  // O botão voltar do aparelho fecha o painel antes de pedir para sair da partida.
  $effect(() => {
    if (aoFechar) return guarda.adicionarCamada(aoFechar);
  });

  function teclado(e: KeyboardEvent) {
    if (e.key === 'Escape') aoFechar?.();
  }
</script>

<svelte:window onkeydown={teclado} />

<div class="fundo" role="presentation" onclick={() => aoFechar?.()}></div>
<div class="painel" role="dialog" aria-modal="true" aria-label={titulo} style:--cor={cor ?? 'var(--sol)'}>
  <header>
    <h2>{titulo}</h2>
    {#if aoFechar}
      <button class="btn pequeno fechar" onclick={aoFechar}>{rotuloFechar}</button>
    {/if}
  </header>
  <div class="corpo">
    {@render children()}
  </div>
</div>

<style>
  .fundo {
    position: fixed;
    inset: 0;
    z-index: 50;
    background: rgba(5, 7, 12, .6);
    animation: aparecer .2s ease-out;
  }
  .painel {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 51;
    max-height: calc(100dvh - var(--seg-topo) - 24px);
    display: flex;
    flex-direction: column;
    margin: 0 auto;
    max-width: 560px;
    background: var(--fundo-2);
    border: 1px solid var(--vidro-borda);
    border-top: 5px solid var(--cor);
    border-radius: 22px 22px 0 0;
    box-shadow: 0 -10px 40px rgba(0, 0, 0, .5);
    animation: subir .25s cubic-bezier(.2, .9, .3, 1);
  }
  header {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 14px 16px 8px;
  }
  h2 { flex: 1; font-size: 24px; }
  .corpo {
    overflow-y: auto;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
    padding: 4px 16px calc(var(--seg-baixo) + 18px);
  }
  @keyframes subir { from { transform: translateY(40%); opacity: 0; } }
  @keyframes aparecer { from { opacity: 0; } }
</style>
