<script lang="ts">
  import { TABULEIRO } from '@bi/shared';
  import { jogo } from '../lib/conexao.svelte';
  import { corDaCasa, iconeCasa, nomeCurto, textoConstrucoes } from '../lib/tabuleiro';

  let { pos, aoTocar, marcado }: { pos: number; aoTocar?: () => void; marcado?: boolean } = $props();

  const casa = $derived(TABULEIRO[pos]);
  const posse = $derived(jogo.publico?.posses[pos]);
</script>

<button
  class="chip"
  class:hipotecada={posse?.hipotecada}
  class:marcado
  style:--grupo={corDaCasa(casa) ?? '#9aa3b5'}
  onclick={() => aoTocar?.()}
  aria-pressed={marcado}
>
  <span class="cor">{corDaCasa(casa) ? '' : iconeCasa(casa)}</span>
  <span class="nome">{nomeCurto(pos)}</span>
  {#if posse && posse.construcoes > 0}<span class="cons">{textoConstrucoes(posse.construcoes)}</span>{/if}
  {#if posse?.hipotecada}<span class="hip">hipotecada</span>{/if}
</button>

<style>
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 36px;
    padding: 4px 10px 4px 4px;
    border-radius: 10px;
    border: 2px solid transparent;
    background: #1d1a14;
    border-color: #4a4130;
    color: #fff7e3;
    font-weight: 700;
    font-size: 14px;
  }
  .cor {
    width: 22px;
    height: 26px;
    border-radius: 6px;
    background: var(--grupo);
    display: grid;
    place-items: center;
    font-size: 14px;
  }
  .cons { font-size: 12px; letter-spacing: -2px; }
  .hip { font-size: 11px; color: #ffb3b3; font-weight: 700; }
  .hipotecada { opacity: .6; }
  .marcado { border-color: var(--sol); background: #3a3420; box-shadow: 0 0 0 2px var(--sol); }
</style>
