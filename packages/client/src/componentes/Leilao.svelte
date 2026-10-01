<script lang="ts">
  import { PEOES, TABULEIRO, acoesDisponiveis, formatarReais, lanceMinimo } from '@bi/shared';
  import { jogo } from '../lib/conexao.svelte';
  import { nomeJogador } from '../lib/jogadores';
  import { corDaCasa } from '../lib/tabuleiro';
  import Painel from './Painel.svelte';

  let { aoMinimizar }: { aoMinimizar: () => void } = $props();

  const pub = $derived(jogo.publico!);
  const leilao = $derived(pub.leilao!);
  const casa = $derived(TABULEIRO[leilao.pos]);
  const eu = $derived(jogo.eu);
  const acoes = $derived(jogo.meuId ? acoesDisponiveis(pub, jogo.meuId) : []);
  const possoDarLance = $derived(acoes.includes('lance'));
  const possoDesistir = $derived(acoes.includes('desistir_leilao'));
  const souLider = $derived(leilao.lider === jogo.meuId);
  const minimo = $derived(lanceMinimo(leilao));
  const nomesAtivos = $derived(
    leilao.ativos
      .map((id) => pub.jogadores.find((x) => x.id === id))
      .filter((j) => !!j)
      .map((j) => `${PEOES[j.peao].emoji} ${j.nome}`)
      .join(', '),
  );

  let livre = $state<number | null>(null);

  // O botão só desabilita abaixo do mínimo; quem valida o lance é o servidor.
  async function lance(valor: number) {
    if (await jogo.acao({ tipo: 'lance', valor })) livre = null;
  }
</script>

<Painel titulo="🔨 Leilão" aoFechar={aoMinimizar} rotuloFechar="Ver mesa" cor={corDaCasa(casa) ?? undefined}>
  <div class="leilao">
    <div class="casa">
      <b>{casa.nome}</b>
      <span class="fraco">Preço de tabela: {formatarReais(casa.preco ?? 0)}</span>
    </div>

    <div class="lance-atual">
      <span class="rotulo">Lance atual</span>
      <span class="valor dinheiro">{leilao.lanceAtual > 0 ? formatarReais(leilao.lanceAtual) : 'Nenhum'}</span>
      {#if leilao.lider}
        <span class="lider" class:eu={souLider}>
          {souLider ? 'É seu! 🎉' : `de ${nomeJogador(pub, leilao.lider)}`}
        </span>
      {/if}
    </div>

    <p class="ativos fraco">Na disputa: {nomesAtivos || 'ninguém'}</p>

    {#if possoDarLance}
      <p class="saldo">Seu dinheiro: <span class="dinheiro">{formatarReais(eu?.dinheiro ?? 0)}</span></p>
      <div class="rapidos">
        {#each [10, 50, 100] as inc (inc)}
          <button class="btn primario" disabled={jogo.enviando || souLider} onclick={() => lance(leilao.lanceAtual + inc)}>
            +{inc}
          </button>
        {/each}
      </div>
      <div class="livre">
        <input
          class="campo"
          type="number"
          inputmode="numeric"
          min={minimo}
          placeholder="Outro valor"
          bind:value={livre}
          aria-label="Valor do lance"
        />
        <button class="btn verde" disabled={jogo.enviando || !livre || livre < minimo || souLider} onclick={() => lance(livre ?? 0)}>
          Dar lance
        </button>
      </div>
    {:else if possoDesistir}
      <p class="espera">Seu dinheiro não passa de {formatarReais(leilao.lanceAtual)}.</p>
    {/if}
    {#if possoDesistir}
      <button class="btn perigo" disabled={jogo.enviando} onclick={() => jogo.acao({ tipo: 'desistir_leilao' })}>Desistir</button>
    {:else}
      <p class="espera">{souLider ? 'Seu lance está na frente. Aguarde os outros...' : 'Você está fora deste leilão. Aguarde os outros...'}</p>
    {/if}
  </div>
</Painel>

<style>
  .leilao { display: flex; flex-direction: column; gap: 12px; }
  .casa { display: flex; flex-direction: column; }
  .casa b { font-family: var(--f-display); font-size: 22px; }
  .lance-atual { background: #262c40; border-radius: 14px; padding: 12px; text-align: center; display: flex; flex-direction: column; gap: 2px; }
  .valor { font-size: 40px; line-height: 1; }
  .lider { font-weight: 700; }
  .lider.eu { color: var(--verde); }
  .ativos { margin: 0; }
  .saldo { margin: 0; }
  .rapidos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .livre { display: flex; gap: 8px; }
  .livre .campo { flex: 1; min-width: 0; }
  .espera { margin: 0; font-weight: 700; color: var(--texto-suave); text-align: center; }
</style>
