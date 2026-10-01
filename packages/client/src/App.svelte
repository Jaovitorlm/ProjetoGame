<script lang="ts">
  import { onMount } from 'svelte';
  import { jogo } from './lib/conexao.svelte';
  import { destravarAudio } from './lib/som';
  import Inicio from './componentes/Inicio.svelte';
  import Lobby from './componentes/Lobby.svelte';
  import Partida from './componentes/Partida.svelte';
  import Fim from './componentes/Fim.svelte';
  import Tela from './componentes/Tela.svelte';
  import Avisos from './componentes/Avisos.svelte';

  const params = new URLSearchParams(location.search);
  const ehTela = location.pathname.replace(/\/+$/, '') === '/tela';
  const salaUrl = (params.get('sala') ?? '').toUpperCase().slice(0, 4);
  const demo = params.get('demo');

  onMount(() => {
    if (demo) jogo.carregarDemo(demo === '1' ? 'rolar' : demo, ehTela ? 'tela' : 'jogador');
    else jogo.iniciar(ehTela ? 'tela' : 'jogador');

    const destravar = () => {
      destravarAudio();
      window.removeEventListener('pointerdown', destravar);
      window.removeEventListener('touchend', destravar);
    };
    window.addEventListener('pointerdown', destravar);
    window.addEventListener('touchend', destravar);
  });

  const emJogo = $derived(
    !!jogo.sala && jogo.sala.status !== 'lobby' && !!jogo.publico,
  );
  const fim = $derived(emJogo && (jogo.publico?.fase === 'fim' || jogo.sala?.status === 'fim'));
</script>

{#if ehTela}
  <Tela {salaUrl} />
{:else if !jogo.sala}
  {#if jogo.retomando}
    <div class="carregando">Voltando para a partida, sô...</div>
  {:else}
    <Inicio {salaUrl} />
  {/if}
{:else if jogo.sala.status === 'lobby'}
  <Lobby />
{:else if fim}
  <Fim />
{:else if emJogo}
  <Partida />
{:else}
  <div class="carregando">Carregando a partida...</div>
{/if}

<Avisos />

<style>
  .carregando {
    min-height: 100dvh;
    display: grid;
    place-items: center;
    font-family: var(--f-display);
    font-size: 22px;
    color: var(--texto-suave);
    padding: 20px;
    text-align: center;
  }
</style>
