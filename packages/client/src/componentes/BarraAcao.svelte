<script lang="ts" module>
  /** Painéis que a barra pede para abrir ('automatico' = voltar ao leilão, à votação ou à dívida minimizados). */
  export type Atalho = 'negociar' | 'jogadores' | 'historico' | 'automatico';
</script>

<script lang="ts">
  // Barra de ação fixa embaixo: os botões vêm de acoesDisponiveis (o motor decide o que pode).
  import { acoesDisponiveis, formatarReais, type Acao } from '@bi/shared';
  import { jogo } from '../lib/conexao.svelte';
  import { nomeJogador } from '../lib/jogadores';

  let {
    abrir,
    rotuloAutomatico,
    fixa = true,
  }: {
    abrir: (p: Atalho) => void;
    rotuloAutomatico: string | null;
    /** Falsa quando a barra faz parte do fluxo da tela (mesa 3D ocupa o resto do espaço). */
    fixa?: boolean;
  } = $props();

  const pub = $derived(jogo.publico!);
  const acoes = $derived(new Set(jogo.meuId ? acoesDisponiveis(pub, jogo.meuId) : []));
  const propostasRecebidas = $derived(jogo.privado?.propostas.filter((p) => p.para === jogo.meuId).length ?? 0);
  const daVez = $derived(pub.jogadores[pub.vez]);

  let confirmandoFalencia = $state(false);

  async function falir() {
    await jogo.acao({ tipo: 'declarar_falencia' });
    confirmandoFalencia = false;
  }

  const principais = $derived.by(() => {
    const lista: { rotulo: string; acao: Acao; classe: string }[] = [];
    if (acoes.has('rolar')) lista.push({ rotulo: '🎲 Rolar dados', acao: { tipo: 'rolar' }, classe: 'primario' });
    if (acoes.has('comprar')) {
      const preco = pub.compraPendente?.preco;
      lista.push({ rotulo: `Comprar${preco !== undefined ? ' ' + formatarReais(preco) : ''}`, acao: { tipo: 'comprar' }, classe: 'verde' });
    }
    if (acoes.has('recusar_compra')) {
      lista.push({ rotulo: 'Não comprar', acao: { tipo: 'recusar_compra' }, classe: '' });
    }
    if (acoes.has('pagar_fianca')) lista.push({ rotulo: 'Pagar fiança', acao: { tipo: 'pagar_fianca' }, classe: '' });
    if (acoes.has('usar_habeas_corpus')) lista.push({ rotulo: '📜 Usar Habeas Corpus', acao: { tipo: 'usar_habeas_corpus' }, classe: '' });
    if (acoes.has('pagar_divida')) lista.push({ rotulo: 'Pagar dívida', acao: { tipo: 'pagar_divida' }, classe: 'verde' });
    if (acoes.has('encerrar_vez')) lista.push({ rotulo: 'Encerrar a vez ✓', acao: { tipo: 'encerrar_vez' }, classe: 'primario' });
    return lista;
  });

  const espera = $derived.by(() => {
    if (!daVez) return '';
    if (pub.fase === 'votacao') return 'Votação do desafio...';
    if (pub.fase === 'divida' && pub.divida) return `${nomeJogador(pub, pub.divida.devedor)} está levantando dinheiro...`;
    if (daVez.id === jogo.meuId) return 'Você pode negociar, construir ou hipotecar.';
    return `Vez de ${daVez.nome}. Aguarde, sô...`;
  });
</script>

<nav class="barra" class:fixa aria-label="Ações">
  {#if confirmandoFalencia}
    <div class="confirma">
      <span>Declarar falência? Você sai da partida.</span>
      <div class="linha">
        <button class="btn perigo" disabled={jogo.enviando} onclick={falir}>Sim, falir</button>
        <button class="btn" onclick={() => (confirmandoFalencia = false)}>Não</button>
      </div>
    </div>
  {:else}
    <div class="principais">
      {#if rotuloAutomatico}
        <button class="btn primario" onclick={() => abrir('automatico')}>{rotuloAutomatico}</button>
      {/if}
      {#each principais as b (b.acao.tipo)}
        <button class="btn {b.classe}" disabled={jogo.enviando} onclick={() => jogo.acao(b.acao)}>{b.rotulo}</button>
      {/each}
      {#if acoes.has('declarar_falencia')}
        <button class="btn perigo pequeno-f" onclick={() => (confirmandoFalencia = true)}>Falência</button>
      {/if}
      {#if !principais.length && !rotuloAutomatico}
        <p class="espera">{espera}</p>
      {/if}
    </div>
  {/if}
  <div class="secundarias">
    <button class="btn pequeno" onclick={() => abrir('negociar')}>
      🤝 Negociar{#if propostasRecebidas > 0}<span class="badge">{propostasRecebidas}</span>{/if}
    </button>
    <button class="btn pequeno" onclick={() => abrir('jogadores')}>👥 Jogadores</button>
    <button class="btn pequeno" onclick={() => abrir('historico')}>📜 Histórico</button>
  </div>
</nav>

<style>
  .barra.fixa {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
  }
  .barra {
    z-index: 30;
    padding: 10px calc(var(--seg-dir) + 10px) calc(var(--seg-baixo) + 8px) calc(var(--seg-esq) + 10px);
    background: rgba(16, 18, 24, .94);
    border-top: 1px solid var(--vidro-borda);
    -webkit-backdrop-filter: blur(8px);
    backdrop-filter: blur(8px);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .principais { display: flex; gap: 8px; flex-wrap: wrap; min-height: 52px; align-items: stretch; }
  .principais .btn { flex: 1 1 40%; min-height: 54px; }
  .principais .pequeno-f { flex: 0 0 auto; }
  .espera { margin: 0; flex: 1; align-self: center; text-align: center; color: var(--texto-suave); font-weight: 600; }
  .secundarias { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
  .secundarias .btn { position: relative; padding: 6px 4px; font-size: 13.5px; }
  .badge {
    position: absolute;
    top: -6px;
    right: -4px;
    background: var(--vermelho);
    color: #fff;
    border-radius: 99px;
    min-width: 20px;
    height: 20px;
    font-size: 12px;
    display: grid;
    place-items: center;
    animation: pulsar 1s ease-in-out infinite alternate;
  }
  .confirma { display: flex; flex-direction: column; gap: 8px; font-weight: 700; text-align: center; }
  .linha { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  @keyframes pulsar { to { transform: scale(1.15); } }
</style>
