<script lang="ts">
  import { CARTAS, acoesDisponiveis, formatarReais } from '@bi/shared';
  import { jogo } from '../lib/conexao.svelte';
  import { nomeJogador } from '../lib/eventos';
  import Painel from './Painel.svelte';

  let { aoMinimizar }: { aoMinimizar: () => void } = $props();

  // Só existe uma carta de desafio; o texto vem do baralho público (cards.json), não do sorteio.
  const desafio = CARTAS.find((c) => c.efeito.tipo === 'desafio');

  const pub = $derived(jogo.publico!);
  const votacao = $derived(pub.votacao!);
  const souAlvo = $derived(votacao.alvo === jogo.meuId);
  const possoVotar = $derived(!!jogo.meuId && acoesDisponiveis(pub, jogo.meuId).includes('votar'));
  const votos = $derived(Object.entries(votacao.votos));

  let enviando = $state(false);
  async function votar(aprovar: boolean) {
    enviando = true;
    await jogo.acao({ tipo: 'votar', aprovar });
    enviando = false;
  }
</script>

<Painel titulo="🗳️ Desafio" aoFechar={aoMinimizar} rotuloFechar="Ver mesa">
  <div class="votacao">
    <p class="texto">{desafio?.texto ?? 'Desafio!'}</p>
    <p class="regra">
      {souAlvo ? 'Você ganha' : `${nomeJogador(pub, votacao.alvo)} ganha`} {formatarReais(votacao.ganho)} se a turma aprovar,
      ou paga {formatarReais(votacao.perda)} se reprovar.
    </p>

    {#if possoVotar}
      <p class="pergunta">{nomeJogador(pub, votacao.alvo)} conseguiu?</p>
      <div class="botoes">
        <button class="btn verde" disabled={enviando} onclick={() => votar(true)}>👍 Aprovar</button>
        <button class="btn perigo" disabled={enviando} onclick={() => votar(false)}>👎 Reprovar</button>
      </div>
    {:else if souAlvo}
      <p class="pergunta">Fale em voz alta, sem respirar! Os outros estão votando...</p>
    {:else}
      <p class="pergunta">Voto registrado. Esperando os outros...</p>
    {/if}

    {#if votos.length}
      <ul class="votos">
        {#each votos as [id, aprovou] (id)}
          <li>{nomeJogador(pub, id)}: {aprovou ? '👍' : '👎'}</li>
        {/each}
      </ul>
    {/if}
  </div>
</Painel>

<style>
  .votacao { display: flex; flex-direction: column; gap: 12px; }
  .texto { margin: 0; font-size: 20px; font-weight: 700; background: var(--papel); color: var(--tinta); border-radius: 14px; padding: 14px; }
  .regra { margin: 0; color: var(--texto-suave); }
  .pergunta { margin: 0; font-family: var(--f-display); font-weight: 800; font-size: 22px; text-align: center; }
  .botoes { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .botoes .btn { min-height: 64px; font-size: 20px; }
  .votos { list-style: none; padding: 0; margin: 0; display: flex; gap: 12px; flex-wrap: wrap; font-weight: 700; }
</style>
