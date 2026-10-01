<script lang="ts">
  import { ESTACOES, LISTA_ESTACOES } from '@bi/shared';
  import { jogo } from '../lib/conexao.svelte';
  import Painel from './Painel.svelte';

  let { aoFechar }: { aoFechar: () => void } = $props();

  const atual = $derived(jogo.publico?.estacao);
</script>

<Painel titulo="🌦️ Estações" {aoFechar}>
  <p class="intro">
    A cidade está sempre em uma estação. Quem cai na Previsão do Tempo gira a roleta e a estação pode mudar.
  </p>
  <ul class="estacoes">
    {#each LISTA_ESTACOES as e (e)}
      <li class:atual={e === atual}>
        <span class="emoji">{ESTACOES[e].emoji}</span>
        <div>
          <b>{ESTACOES[e].nome}{e === atual ? ' (agora)' : ''}</b>
          <p>{ESTACOES[e].efeito}</p>
        </div>
      </li>
    {/each}
  </ul>
</Painel>

<style>
  .intro { margin: 0 0 12px; color: var(--texto-suave); }
  .estacoes { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  li { display: flex; gap: 12px; align-items: flex-start; background: #262c40; border-radius: 14px; padding: 12px; opacity: .75; }
  li.atual { opacity: 1; border: 2px solid var(--sol); background: #2d2a1a; }
  .emoji { font-size: 34px; line-height: 1; }
  b { font-family: var(--f-display); font-size: 19px; }
  p { margin: 2px 0 0; }
</style>
