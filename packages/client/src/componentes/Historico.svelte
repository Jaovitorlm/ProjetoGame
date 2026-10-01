<script lang="ts">
  import { jogo } from '../lib/conexao.svelte';
  import Painel from './Painel.svelte';

  let { aoFechar }: { aoFechar: () => void } = $props();

  const linhas = $derived([...(jogo.publico?.historico ?? [])].reverse());
</script>

<Painel titulo="📜 Histórico" {aoFechar}>
  <ol class="historico">
    {#each linhas as linha, i (i)}
      <li>{linha}</li>
    {:else}
      <li class="fraco">Nada aconteceu ainda.</li>
    {/each}
  </ol>
</Painel>

<style>
  .historico { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
  li { padding: 9px 2px; border-bottom: 1px solid rgba(255, 255, 255, .06); font-size: 15px; }
  li:first-child { font-weight: 700; color: var(--sol); }
</style>
