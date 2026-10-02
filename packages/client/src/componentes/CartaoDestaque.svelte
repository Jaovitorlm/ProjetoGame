<script lang="ts">
  // Cartão grande para acontecimentos que importam (aluguel, Incorporadora, Cadeia, falência...).
  // Um por vez, em fila; tocar nele dispensa (ou abre o painel que ele indica).
  import { jogo } from '../lib/conexao.svelte';

  const atual = $derived(jogo.destaques[0]);

  $effect(() => {
    const d = atual;
    if (!d) return;
    const timer = setTimeout(() => jogo.dispensarDestaque(), d.duracaoMs);
    return () => clearTimeout(timer);
  });

  function tocar() {
    const abre = atual?.abre;
    jogo.dispensarDestaque();
    if (abre) jogo.pedirPainel = abre;
  }
</script>

{#if atual}
  {#key atual.id}
    {#if atual.tom === 'ruim'}<div class="clarao" aria-hidden="true"></div>{/if}
    <button class="cartao-destaque {atual.tom}" onclick={tocar} aria-live="assertive" style:--duracao="{atual.duracaoMs}ms">
      <span class="icone" aria-hidden="true">{atual.icone}</span>
      <span class="titulo">{atual.titulo}</span>
      <span class="texto">{atual.texto}</span>
      {#if atual.detalhe}<span class="detalhe">{atual.detalhe}</span>{/if}
      <span class="toque">{atual.abre ? 'toque para ver' : 'toque para fechar'}</span>
      <span class="tempo" aria-hidden="true"></span>
    </button>
  {/key}
{/if}

<style>
  .cartao-destaque {
    --tom: var(--sol);
    position: fixed;
    left: 50%;
    top: calc(var(--seg-topo) + 13%);
    transform: translateX(-50%);
    z-index: 75;
    width: min(92vw, 430px);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 18px 18px 22px;
    border-radius: 24px;
    border: 4px solid var(--tom);
    background: rgba(16, 18, 24, .96);
    color: var(--texto);
    text-align: center;
    overflow: hidden;
    box-shadow: 0 0 0 6px color-mix(in srgb, var(--tom) 30%, transparent), 0 24px 60px rgba(0, 0, 0, .65);
    animation: chegar .45s cubic-bezier(.2, 1.5, .4, 1);
  }
  .bom { --tom: var(--verde); }
  .ruim { --tom: var(--vermelho); animation: chegar .45s cubic-bezier(.2, 1.5, .4, 1), tremer .5s .3s ease-in-out; }
  .icone { font-size: 64px; line-height: 1; animation: pular .6s .15s ease-out; }
  .titulo { font-family: var(--f-display); font-weight: 800; font-size: 32px; line-height: 1.05; color: var(--tom); text-wrap: balance; }
  .texto { font-size: 19px; font-weight: 700; line-height: 1.25; text-wrap: balance; }
  .detalhe { font-size: 14px; line-height: 1.3; color: var(--texto-suave); margin-top: 4px; }
  .toque { font-size: 12px; color: var(--texto-fraco); margin-top: 2px; }
  .tempo {
    position: absolute;
    left: 0;
    bottom: 0;
    height: 6px;
    width: 100%;
    background: var(--tom);
    transform-origin: left;
    animation: esvaziar var(--duracao) linear forwards;
  }

  .clarao {
    position: fixed;
    inset: 0;
    z-index: 74;
    pointer-events: none;
    box-shadow: inset 0 0 90px 20px rgba(229, 72, 77, .6);
    animation: clarao 1.1s ease-out forwards;
  }

  @keyframes chegar { from { transform: translateX(-50%) translateY(-30px) scale(.8); opacity: 0; } }
  @keyframes pular { 40% { transform: scale(1.35) rotate(-8deg); } 70% { transform: scale(.95); } }
  @keyframes tremer {
    20% { transform: translateX(calc(-50% - 9px)); }
    40% { transform: translateX(calc(-50% + 9px)); }
    60% { transform: translateX(calc(-50% - 6px)); }
    80% { transform: translateX(calc(-50% + 4px)); }
  }
  @keyframes esvaziar { to { transform: scaleX(0); } }
  @keyframes clarao { from { opacity: 1; } to { opacity: 0; } }

  @media (min-width: 900px) {
    .cartao-destaque { width: min(60vw, 640px); top: 8%; padding: 26px 26px 30px; }
    .icone { font-size: 90px; }
    .titulo { font-size: 46px; }
    .texto { font-size: 26px; }
    .detalhe { font-size: 18px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .cartao-destaque, .ruim, .icone, .clarao { animation: none; }
    .clarao { display: none; }
  }
</style>
