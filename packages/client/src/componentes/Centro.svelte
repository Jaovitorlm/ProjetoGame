<script lang="ts">
  // Centro do tabuleiro: estação atual, dados e o último acontecimento.
  import { ESTACOES } from '@bi/shared';
  import { jogo } from '../lib/conexao.svelte';
  import { nomeJogador } from '../lib/jogadores';
  import Dados from './Dados.svelte';

  let { grande = false, aoTocarEstacao }: { grande?: boolean; aoTocarEstacao?: () => void } = $props();

  const pub = $derived(jogo.publico!);
  const est = $derived(ESTACOES[pub.estacao]);
  const ultimo = $derived(jogo.feed[0]?.texto ?? pub.historico[pub.historico.length - 1] ?? '');
  const daVez = $derived(pub.jogadores[pub.vez]);
</script>

<div class="centro estacao-{pub.estacao}" class:grande>
  <button class="estacao" onclick={() => aoTocarEstacao?.()} disabled={!aoTocarEstacao}>
    <span class="emoji">{est.emoji}</span>
    <span class="nome">{est.nome}</span>
    {#if grande}<span class="efeito">{est.efeito}</span>{/if}
  </button>
  <div class="dados"><Dados dados={pub.ultimosDados} rolagem={jogo.rolagem} /></div>
  {#if daVez}
    <div class="vez">Vez de <b style:color={daVez.cor}>{nomeJogador(pub, daVez.id)}</b></div>
  {/if}
  {#key ultimo}
    <p class="ultimo">{ultimo}</p>
  {/key}
</div>

<style>
  .centro {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1.6cqw;
    text-align: center;
    border-radius: 2cqw;
  }
  .estacao {
    display: flex;
    flex-direction: column;
    align-items: center;
    background: none;
    border: 0;
    padding: 0;
    color: inherit;
  }
  .emoji { font-size: 11cqw; line-height: 1; }
  .nome { font-family: var(--f-display); font-weight: 800; font-size: 4.6cqw; line-height: 1.05; }
  .efeito { font-size: 2.2cqw; color: var(--texto-suave); max-width: 60cqw; margin-top: 1cqw; text-wrap: balance; }
  .dados { font-size: 5cqw; min-height: 8cqw; }
  .vez { font-size: 3.3cqw; font-weight: 600; }
  .vez b { font-family: var(--f-display); font-weight: 800; }
  .ultimo {
    margin: 0;
    font-size: 2.9cqw;
    line-height: 1.2;
    color: var(--texto-suave);
    max-width: 66cqw;
    text-wrap: balance;
    animation: surgir .35s ease-out;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .grande .emoji { font-size: 9cqw; }
  .grande .nome { font-size: 3.6cqw; }
  .grande .dados { font-size: 3.6cqw; }
  .grande .vez { font-size: 2.4cqw; }
  .grande .ultimo { font-size: 2.2cqw; }
  @keyframes surgir { from { opacity: 0; transform: translateY(1cqw); } }
</style>
