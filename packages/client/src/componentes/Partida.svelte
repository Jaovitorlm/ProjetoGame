<script lang="ts">
  import { ESTACOES, PEOES, TABULEIRO } from '@bi/shared';
  import { jogo } from '../lib/conexao.svelte';
  import { casaEmDestaque, corDaCasa, iconeCasa } from '../lib/tabuleiro';
  import BarraAcao, { type Atalho } from './BarraAcao.svelte';
  import CasaDetalhe from './CasaDetalhe.svelte';
  import Centro from './Centro.svelte';
  import Cronometro from './Cronometro.svelte';
  import Dados from './Dados.svelte';
  import Divida from './Divida.svelte';
  import Estacoes from './Estacoes.svelte';
  import Historico from './Historico.svelte';
  import Leilao from './Leilao.svelte';
  import Negociar from './Negociar.svelte';
  import Painel from './Painel.svelte';
  import PainelPrivado from './PainelPrivado.svelte';
  import Placar from './Placar.svelte';
  import Tabuleiro from './Tabuleiro.svelte';
  import Votacao from './Votacao.svelte';

  type Aberto = 'casa' | 'negociar' | 'jogadores' | 'historico' | 'estacoes';
  type Automatico = 'leilao' | 'votacao' | 'divida';

  const pub = $derived(jogo.publico!);
  const daVez = $derived(pub.jogadores[pub.vez]);
  const est = $derived(ESTACOES[pub.estacao]);
  const modoControle = $derived(jogo.modoControle);
  const eu = $derived(jogo.eu);
  const destaque = $derived(casaEmDestaque(pub));

  let aberto = $state<Aberto | null>(null);
  let casaAberta = $state(0);
  let ampliado = $state(false);
  /** Chave do painel automático que o jogador minimizou; um leilão, votação ou dívida nova reabre sozinho. */
  let chaveMinimizada = $state<string | null>(null);

  // Leilão e votação abrem sozinhos para todos; a dívida, só para quem deve.
  const automatico = $derived.by((): Automatico | null => {
    if (pub.fase === 'leilao' && pub.leilao) return 'leilao';
    if (pub.fase === 'votacao' && pub.votacao) return 'votacao';
    if (pub.fase === 'divida' && pub.divida?.devedor === jogo.meuId) return 'divida';
    return null;
  });

  const chaveAutomatico = $derived.by((): string | null => {
    if (automatico === 'leilao') return `leilao:${pub.leilao?.pos}`;
    if (automatico === 'votacao') return `votacao:${pub.votacao?.alvo}`;
    if (automatico === 'divida') return `divida:${pub.divida?.motivo}`;
    return null;
  });
  const minimizado = $derived(chaveAutomatico !== null && chaveMinimizada === chaveAutomatico);

  const mostrarAutomatico = $derived(automatico !== null && !minimizado && aberto === null);
  const rotuloAutomatico = $derived(
    automatico && minimizado
      ? { leilao: '🔨 Voltar ao leilão', votacao: '🗳️ Votar no desafio', divida: '⚠️ Resolver dívida' }[automatico]
      : null,
  );

  function minimizar() {
    chaveMinimizada = chaveAutomatico;
  }

  function abrirCasa(pos: number) {
    casaAberta = pos;
    aberto = 'casa';
  }

  function abrirAtalho(p: Atalho) {
    if (p === 'automatico') {
      chaveMinimizada = null;
      aberto = null;
    } else {
      aberto = p;
    }
  }

  const fechar = () => (aberto = null);
</script>

<div class="partida" class:minha-vez={jogo.minhaVez}>
  <header class="topo">
    <div class="vez" style:--cor={daVez?.cor}>
      <span class="emoji">{daVez ? PEOES[daVez.peao].emoji : ''}</span>
      <span class="vez-texto">
        <small>{jogo.minhaVez ? 'Agora é' : 'Vez de'}</small>
        <b>{jogo.minhaVez ? 'Sua vez!' : daVez?.nome}</b>
      </span>
    </div>
    <button class="estacao" onclick={() => (aberto = 'estacoes')} aria-label={`Estação: ${est.nome}. Ver efeitos`}>
      <span class="emoji">{est.emoji}</span>
      <span class="estacao-nome">{est.nome}</span>
    </button>
    <div class="direita">
      <span class="dados-topo"><Dados dados={pub.ultimosDados} rolagem={jogo.rolagem} animar={!modoControle} /></span>
      <Cronometro prazo={pub.prazoTurno} />
    </div>
  </header>

  <main class="conteudo">
    {#if !modoControle}
      <div class="mesa-barra">
        <span class="fraco dica">Toque numa casa para ver os detalhes</span>
        <button class="btn pequeno" onclick={() => (ampliado = !ampliado)}>{ampliado ? '🔎 Reduzir' : '🔍 Ampliar'}</button>
      </div>
      <div class="mesa" class:ampliado>
        <div class="mesa-interna">
          <Tabuleiro publico={pub} {destaque} aoTocar={abrirCasa}>
            {#snippet centro()}
              <Centro aoTocarEstacao={() => (aberto = 'estacoes')} />
            {/snippet}
          </Tabuleiro>
        </div>
      </div>
    {:else}
      <section class="controle">
        <p class="tela-ativa">📺 O tabuleiro está na tela principal</p>
        {#if eu}
          {@const c = TABULEIRO[eu.pos]}
          <button class="onde" style:--grupo={corDaCasa(c) ?? '#9aa3b5'} onclick={() => abrirCasa(eu.pos)}>
            <span class="rotulo">Você está em</span>
            <span class="onde-nome">{iconeCasa(c)} {c.nome}</span>
          </button>
        {/if}
        <button class="estacao-card" onclick={() => (aberto = 'estacoes')}>
          <span class="emoji">{est.emoji}</span>
          <span><b>{est.nome}</b><small>{est.efeito}</small></span>
        </button>
      </section>
    {/if}

    <section class="feed" aria-label="Últimos acontecimentos">
      <h3>Acontecendo agora</h3>
      <ul>
        {#each jogo.feed.slice(0, modoControle ? 8 : 4) as item (item.id)}
          <li class:minha={item.minha}>{item.texto}</li>
        {:else}
          <li class="fraco">Rolem os dados, uai!</li>
        {/each}
      </ul>
    </section>

    <PainelPrivado aoTocarCasa={abrirCasa} />
  </main>

  <BarraAcao abrir={abrirAtalho} {rotuloAutomatico} />
</div>

{#if aberto === 'casa'}
  <CasaDetalhe pos={casaAberta} aoFechar={fechar} />
{:else if aberto === 'negociar'}
  <Negociar aoFechar={fechar} />
{:else if aberto === 'jogadores'}
  <Painel titulo="👥 Jogadores" aoFechar={fechar}>
    <Placar detalhado aoTocarCasa={abrirCasa} />
  </Painel>
{:else if aberto === 'historico'}
  <Historico aoFechar={fechar} />
{:else if aberto === 'estacoes'}
  <Estacoes aoFechar={fechar} />
{/if}

{#if mostrarAutomatico}
  {#if automatico === 'leilao'}
    <Leilao aoMinimizar={minimizar} />
  {:else if automatico === 'votacao'}
    <Votacao aoMinimizar={minimizar} />
  {:else if automatico === 'divida'}
    <Divida aoMinimizar={minimizar} aoNegociar={() => (aberto = 'negociar')} />
  {/if}
{/if}

<style>
  .partida {
    min-height: 100dvh;
    padding-bottom: calc(var(--seg-baixo) + 150px);
  }
  .partida.minha-vez .topo { border-bottom-color: var(--sol); box-shadow: 0 2px 18px rgba(244, 168, 58, .35); }
  .topo {
    position: sticky;
    top: 0;
    z-index: 25;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: calc(var(--seg-topo) + 8px) calc(var(--seg-dir) + 10px) 8px calc(var(--seg-esq) + 10px);
    background: rgba(16, 18, 24, .94);
    border-bottom: 2px solid var(--vidro-borda);
    -webkit-backdrop-filter: blur(8px);
    backdrop-filter: blur(8px);
  }
  .vez { display: flex; align-items: center; gap: 6px; min-width: 0; flex: 1 1 auto; }
  .vez .emoji { font-size: 28px; line-height: 1; filter: drop-shadow(0 0 4px var(--cor)); }
  .vez-texto { display: flex; flex-direction: column; min-width: 0; }
  .vez-texto small { font-size: 11px; color: var(--texto-fraco); line-height: 1; }
  .vez-texto b { font-family: var(--f-display); font-size: 19px; line-height: 1.05; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .minha-vez .vez-texto b { color: var(--sol); }
  .estacao {
    display: flex; align-items: center; gap: 4px;
    background: #262c40; border: 1px solid var(--vidro-borda); border-radius: 12px;
    padding: 4px 8px; min-height: 40px; max-width: 38%;
  }
  .estacao .emoji { font-size: 20px; }
  .estacao-nome { font-size: 12px; font-weight: 700; line-height: 1.1; text-align: left; }
  .direita { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; font-size: 13px; }
  .dados-topo { font-size: 15px; }

  .conteudo {
    max-width: 640px;
    margin: 0 auto;
    padding: 8px calc(var(--seg-dir) + 8px) 0 calc(var(--seg-esq) + 8px);
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .mesa-barra { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .dica { font-size: 12px; }
  .mesa { overflow: auto; border-radius: 10px; -webkit-overflow-scrolling: touch; }
  .mesa.ampliado { max-height: 70dvh; }
  .mesa.ampliado .mesa-interna { width: 200%; }

  .controle { display: flex; flex-direction: column; gap: 10px; }
  .tela-ativa { margin: 0; text-align: center; color: #8ff0bf; font-weight: 700; }
  .onde {
    display: flex; flex-direction: column; align-items: flex-start; gap: 2px;
    background: var(--papel); color: var(--tinta); border: 0; border-left: 12px solid var(--grupo);
    border-radius: 14px; padding: 12px 14px; text-align: left;
  }
  .onde .rotulo { color: #6b6457; margin: 0; }
  .onde-nome { font-family: var(--f-display); font-weight: 800; font-size: 26px; line-height: 1.1; }
  .estacao-card {
    display: flex; gap: 12px; align-items: center; text-align: left;
    background: #2d2a1a; border: 2px solid var(--sol); border-radius: 14px; padding: 10px 12px;
  }
  .estacao-card .emoji { font-size: 38px; }
  .estacao-card b { display: block; font-family: var(--f-display); font-size: 20px; }
  .estacao-card small { display: block; color: var(--texto-suave); font-size: 14px; }

  .feed h3 { font-size: 15px; color: var(--texto-suave); margin-bottom: 4px; text-transform: uppercase; letter-spacing: .05em; }
  .feed ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
  .feed li { background: #20263a; border-radius: 10px; padding: 7px 10px; font-size: 14.5px; }
  .feed li:first-child { background: #2a3146; font-weight: 700; }
  .feed li.minha { border-left: 4px solid var(--sol); }
</style>
