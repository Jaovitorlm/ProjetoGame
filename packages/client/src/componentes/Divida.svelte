<script lang="ts">
  import { TABULEIRO, acoesDisponiveis, acoesNaCasa, formatarReais } from '@bi/shared';
  import { jogo } from '../lib/conexao.svelte';
  import { nomeJogador } from '../lib/jogadores';
  import { possesDe } from '../lib/tabuleiro';
  import ChipPosse from './ChipPosse.svelte';
  import Painel from './Painel.svelte';

  let { aoMinimizar, aoNegociar }: { aoMinimizar: () => void; aoNegociar: () => void } = $props();

  const pub = $derived(jogo.publico!);
  const divida = $derived(pub.divida!);
  const total = $derived(divida.credores.reduce((s, c) => s + c.valor, 0));
  const eu = $derived(jogo.eu);
  const souDevedor = $derived(divida.devedor === jogo.meuId);
  const acoes = $derived(new Set(jogo.meuId ? acoesDisponiveis(pub, jogo.meuId) : []));
  const minhas = $derived(jogo.meuId ? possesDe(pub, jogo.meuId) : []);

  let confirmandoFalencia = $state(false);
</script>

<Painel titulo="⚠️ Dívida" aoFechar={aoMinimizar} rotuloFechar="Ver mesa" cor="var(--vermelho)">
  <div class="divida">
    <p class="resumo">
      {souDevedor ? 'Você deve' : `${nomeJogador(pub, divida.devedor)} deve`}
      <span class="dinheiro">{formatarReais(total)}</span>
    </p>
    <ul class="credores">
      {#each divida.credores as c, i (i)}
        <li>{formatarReais(c.valor)} para {nomeJogador(pub, c.para ?? 'banco')}</li>
      {/each}
    </ul>
    {#if divida.motivo}<p class="fraco">{divida.motivo}</p>{/if}

    {#if souDevedor}
      <p>
        Seu dinheiro: <span class="dinheiro">{formatarReais(eu?.dinheiro ?? 0)}</span>. Falta
        <b>{formatarReais(Math.max(0, total - (eu?.dinheiro ?? 0)))}</b>.
      </p>

      <h3>Levantar dinheiro</h3>
      <ul class="posses">
        {#each minhas as pos (pos)}
          {@const naCasa = jogo.meuId ? acoesNaCasa(pub, jogo.meuId, pos) : []}
          <li>
            <ChipPosse {pos} />
            {#if naCasa.includes('vender_construcao')}
              <button class="btn pequeno" disabled={jogo.enviando} onclick={() => jogo.acao({ tipo: 'vender_construcao', pos })}>
                Vender construção +{formatarReais(Math.floor((TABULEIRO[pos].construcao ?? 0) / 2))}
              </button>
            {:else if naCasa.includes('hipotecar')}
              <button class="btn pequeno" disabled={jogo.enviando} onclick={() => jogo.acao({ tipo: 'hipotecar', pos })}>
                Hipotecar +{formatarReais(TABULEIRO[pos].hipoteca ?? 0)}
              </button>
            {/if}
          </li>
        {:else}
          <li class="fraco">Você não tem posses.</li>
        {/each}
      </ul>

      <button class="btn" onclick={aoNegociar}>🤝 Negociar com alguém</button>
      <button class="btn verde" disabled={jogo.enviando || !acoes.has('pagar_divida')} onclick={() => jogo.acao({ tipo: 'pagar_divida' })}>
        Pagar dívida
      </button>
      {#if confirmandoFalencia}
        <div class="confirma">
          <p>Tem certeza? Você sai do jogo e suas posses vão para quem você deve.</p>
          <div class="linha">
            <button class="btn perigo" disabled={jogo.enviando} onclick={() => jogo.acao({ tipo: 'declarar_falencia' })}>Sim, falir</button>
            <button class="btn" onclick={() => (confirmandoFalencia = false)}>Não</button>
          </div>
        </div>
      {:else if acoes.has('declarar_falencia')}
        <button class="btn perigo fantasma" onclick={() => (confirmandoFalencia = true)}>Declarar falência</button>
      {/if}
    {:else}
      <p class="fraco">Esperando {nomeJogador(pub, divida.devedor)} levantar o dinheiro...</p>
    {/if}
  </div>
</Painel>

<style>
  .divida { display: flex; flex-direction: column; gap: 10px; }
  p { margin: 0; }
  .resumo { font-size: 22px; font-weight: 700; }
  .resumo .dinheiro { font-size: 28px; color: #ff8a8a; }
  .credores { margin: 0; padding-left: 18px; }
  h3 { font-size: 18px; margin-top: 6px; }
  .posses { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 6px; }
  .posses li { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .confirma { background: #3a1c1e; border-radius: 12px; padding: 12px; display: flex; flex-direction: column; gap: 8px; }
  .linha { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
</style>
