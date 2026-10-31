<script lang="ts">
  import { ESTACOES, TABULEIRO, formatarReais } from '@bi/shared';
  import { jogo } from '../lib/conexao.svelte';
  import { guarda } from '../lib/navegacao';
  import { casaEmDestaque, corDaCasa, iconeCasa } from '../lib/tabuleiro';
  import BarraAcao, { type Atalho } from './BarraAcao.svelte';
  import CasaDetalhe from './CasaDetalhe.svelte';
  import Centro from './Centro.svelte';
  import Cronometro from './Cronometro.svelte';
  import Dados from './Dados.svelte';
  import Divida from './Divida.svelte';
  import Estacoes from './Estacoes.svelte';
  import Historico from './Historico.svelte';
  import MaoCartas from './MaoCartas.svelte';
  import MenuPartida from './MenuPartida.svelte';
  import Mesa3D from './Mesa3D.svelte';
  import Negociar from './Negociar.svelte';
  import Painel from './Painel.svelte';
  import PainelPrivado from './PainelPrivado.svelte';
  import Placar from './Placar.svelte';
  import Tabuleiro from './Tabuleiro.svelte';
  import { infoDoPeao } from '../lib/peoes.svelte';

  type Aberto = 'casa' | 'negociar' | 'jogadores' | 'historico' | 'estacoes' | 'carteira' | 'menu';
  type Automatico = 'divida';

  const pub = $derived(jogo.publico!);
  const daVez = $derived(pub.jogadores[pub.vez]);
  const est = $derived(ESTACOES[pub.estacao]);
  const modoControle = $derived(jogo.modoControle);
  const eu = $derived(jogo.eu);
  const destaque = $derived(casaEmDestaque(pub));

  let aberto = $state<Aberto | null>(null);
  let casaAberta = $state(0);
  let mesa: { focarCasa(pos: number): void; voltarMesa(): void } | undefined = $state();
  let ampliado = $state(false);
  /** Grade 2D escolhida pelo jogador ("Ver em grade") ou imposta quando a cena 3D falha (sem WebGL). */
  let verGrade = $state(false);
  let mesaFalhou = $state(false);
  const mesa3d = $derived(!modoControle && !verGrade && !mesaFalhou);
  /** Mesa 3D ou modo controle: as duas telas ocupam a altura toda e têm a mão de cartas embaixo. */
  const palco = $derived(mesa3d || modoControle);
  let chipDinheiro = $state<HTMLElement | null>(null);
  /** Chave do painel automático que o jogador minimizou; uma dívida nova reabre sozinha. */
  let chaveMinimizada = $state<string | null>(null);

  // A dívida abre sozinha, só para quem deve.
  const automatico = $derived.by((): Automatico | null => {
    if (pub.fase === 'divida' && pub.divida?.devedor === jogo.meuId) return 'divida';
    return null;
  });

  const chaveAutomatico = $derived.by((): string | null => {
    if (automatico === 'divida') return `divida:${pub.divida?.motivo}`;
    return null;
  });
  const minimizado = $derived(chaveAutomatico !== null && chaveMinimizada === chaveAutomatico);

  const mostrarAutomatico = $derived(automatico !== null && !minimizado && aberto === null);
  const rotuloAutomatico = $derived(
    automatico && minimizado
      ? '⚠️ Resolver dívida'
      : null,
  );

  function minimizar() {
    chaveMinimizada = chaveAutomatico;
  }

  function abrirCasa(pos: number) {
    casaAberta = pos;
    aberto = 'casa';
    // Tocar na casa do tabuleiro já aproximou; pela mão de cartas, a mesa aproxima agora.
    mesa?.focarCasa(pos);
  }

  /** Casa em que caí e preciso decidir a compra: a carta dela abre sozinha (o estado só chega depois que o peão andou). */
  const compraPendenteMinha = $derived(
    pub.fase === 'decisao_compra' && pub.compraPendente && daVez?.id === jogo.meuId ? pub.compraPendente.pos : null,
  );
  let compraAberta: number | null = null;
  $effect(() => {
    const pos = compraPendenteMinha;
    if (pos !== null && compraAberta !== pos) {
      compraAberta = pos;
      if (aberto === null || aberto === 'casa') abrirCasa(pos);
    } else if (pos === null && compraAberta !== null) {
      const era = compraAberta;
      compraAberta = null;
      if (aberto === 'casa' && casaAberta === era) aberto = null;
    }
  });

  /** Caí numa casa minha e ganhei a licença de construir: a carta dela abre sozinha com o botão de construir. */
  const construirAoCair = $derived.by(() => {
    const lib = pub.construcaoLiberada;
    const eu = daVez;
    if (!lib || !eu || eu.id !== jogo.meuId) return null;
    const posse = pub.posses[eu.pos];
    return posse?.dono === eu.id && TABULEIRO[eu.pos].grupo === lib.grupo ? `${eu.pos}:${pub.ultimosDados?.join(',') ?? ''}` : null;
  });
  let construirAberto: string | null = null;
  $effect(() => {
    const chave = construirAoCair;
    if (chave !== null && construirAberto !== chave) {
      construirAberto = chave;
      if (aberto === null || aberto === 'casa') abrirCasa(daVez!.pos);
    } else if (chave === null) {
      construirAberto = null;
    }
  });

  /** O zoom foi desfeito (pinça ou toque fora das casas): o detalhe da casa fecha junto. */
  function aoVoltarMesa() {
    if (aberto === 'casa') aberto = null;
  }

  // Fechar o detalhe da casa devolve a mesa à visão normal.
  let casaEstavaAberta = false;
  $effect(() => {
    const aberta = aberto === 'casa';
    if (casaEstavaAberta && !aberta) mesa?.voltarMesa();
    casaEstavaAberta = aberta;
  });

  function abrirAtalho(p: Atalho) {
    if (p === 'automatico') {
      chaveMinimizada = null;
      aberto = null;
    } else {
      aberto = p;
    }
  }

  const fechar = () => (aberto = null);

  $effect(() => {
    if (!jogo.pedirPainel) return;
    aberto = jogo.pedirPainel;
    jogo.pedirPainel = null;
  });

  function falhaNaMesa(erro?: unknown) {
    mesaFalhou = true;
    console.error('Mesa 3D:', erro);
    // O motivo vai junto no aviso: sem ele não dá para saber o que o aparelho não aguentou.
    const motivo = erro instanceof Error ? erro.message : erro ? String(erro) : '';
    jogo.aviso(`Não deu para montar a mesa 3D neste aparelho${motivo ? ` (${motivo.slice(0, 90)})` : ''}. Mostrando a grade.`, 'info');
  }
</script>

<div class="partida" class:minha-vez={jogo.minhaVez} class:mesa3d={palco}>
  <header class="topo">
    <button class="menu-botao" onclick={() => (aberto = 'menu')} aria-label="Menu da partida">☰</button>
    <div class="vez" style:--cor={daVez?.cor}>
      <span class="emoji">{daVez ? infoDoPeao(daVez.peao).emoji : ''}</span>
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

  {#if palco}
    <div class="palco" class:com-mesa={mesa3d}>
      {#if mesa3d}
        <Mesa3D bind:this={mesa} layout="pov" aoTocarCasa={abrirCasa} aoVoltar={aoVoltarMesa} aoFalhar={falhaNaMesa} alvoDasMoedas={() => chipDinheiro} />
        <button class="ticker" class:recolhido={aberto === 'casa'} aria-live="polite" onclick={() => (aberto = 'historico')} aria-label="Abrir o histórico da partida">
          <span class="ticker-texto">{jogo.feed[0]?.texto ?? 'Rolem os dados, uai!'}</span>
          <span class="ticker-mais" aria-hidden="true">📜 histórico</span>
        </button>
        <div class="atalhos" class:recolhido={aberto === 'casa'}>
          {#if eu}
            <button bind:this={chipDinheiro} class="btn pequeno dinheiro-chip" onclick={() => (aberto = 'carteira')} aria-label="Minha carteira e posses">
              💰 {formatarReais(eu.dinheiro)}
            </button>
          {/if}
          <button class="btn pequeno" onclick={() => (verGrade = true)}>▦ Ver em grade</button>
        </div>
      {:else}
        <div class="controle-rolagem">
          <section class="controle">
            <p class="tela-ativa">📺 O tabuleiro está na tela principal</p>
            {#if eu}
              {@const c = TABULEIRO[eu.pos]}
              <button class="onde" style:--grupo={corDaCasa(c) ?? '#9aa3b5'} onclick={() => abrirCasa(eu.pos)}>
                <span class="rotulo">Você está em</span>
                <span class="onde-nome">{iconeCasa(c)} {c.nome}</span>
              </button>
              <button bind:this={chipDinheiro} class="btn dinheiro-chip" onclick={() => (aberto = 'carteira')} aria-label="Minha carteira e posses">
                💰 {formatarReais(eu.dinheiro)}
              </button>
            {/if}
            <button class="estacao-card" onclick={() => (aberto = 'estacoes')}>
              <span class="emoji">{est.emoji}</span>
              <span><b>{est.nome}</b><small>{est.efeito}</small></span>
            </button>
          </section>
          <section class="feed" aria-label="Últimos acontecimentos">
            <h3>Acontecendo agora</h3>
            <ul>
              {#each jogo.feed.slice(0, 8) as item (item.id)}
                <li class:minha={item.minha}>{item.texto}</li>
              {:else}
                <li class="fraco">Rolem os dados, uai!</li>
              {/each}
            </ul>
          </section>
        </div>
      {/if}
      <MaoCartas aoAbrirCasa={abrirCasa} />
    </div>
  {:else}
    <main class="conteudo">
      <div class="mesa-barra">
        <span class="fraco dica">Toque numa casa para ver os detalhes</span>
        <span class="mesa-botoes">
          {#if !mesaFalhou}<button class="btn pequeno" onclick={() => (verGrade = false)}>🧊 Ver em 3D</button>{/if}
          <button class="btn pequeno" onclick={() => (ampliado = !ampliado)}>{ampliado ? '🔎 Reduzir' : '🔍 Ampliar'}</button>
        </span>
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

      <section class="feed" aria-label="Últimos acontecimentos">
        <h3>Acontecendo agora</h3>
        <ul>
          {#each jogo.feed.slice(0, 4) as item (item.id)}
            <li class:minha={item.minha}>{item.texto}</li>
          {:else}
            <li class="fraco">Rolem os dados, uai!</li>
          {/each}
        </ul>
      </section>

      <PainelPrivado aoTocarCasa={abrirCasa} />
    </main>
  {/if}

  <BarraAcao abrir={abrirAtalho} {rotuloAutomatico} fixa={!palco} />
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
{:else if aberto === 'menu'}
  <MenuPartida aoFechar={fechar} aoSair={() => { fechar(); guarda.solicitarSaida(); }} />
{:else if aberto === 'carteira'}
  <Painel titulo="💰 Minha carteira" aoFechar={fechar}>
    <PainelPrivado aoTocarCasa={abrirCasa} />
  </Painel>
{/if}

{#if mostrarAutomatico}
  <Divida aoMinimizar={minimizar} aoNegociar={() => (aberto = 'negociar')} />
{/if}

<style>
  .partida {
    min-height: 100dvh;
    padding-bottom: calc(var(--seg-baixo) + 150px);
  }
  .partida.minha-vez .topo { border-bottom-color: var(--sol); box-shadow: 0 2px 18px rgba(244, 168, 58, .35); }
  /* dvh acompanha a tela de verdade (com a barra do navegador recolhida, svh deixava um vazio embaixo). A câmera fixa a largura visível, então mudar a altura não aproxima nem afasta a mesa. */
  .partida.mesa3d { height: 100svh; height: 100dvh; overscroll-behavior: none; min-height: 0; padding-bottom: 0; display: flex; flex-direction: column; overflow: hidden; }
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
  .menu-botao {
    flex: none;
    width: 42px;
    height: 42px;
    border-radius: 12px;
    border: 1px solid var(--vidro-borda);
    background: #262c40;
    font-size: 22px;
    line-height: 1;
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

  .palco { position: relative; flex: 1; min-height: 0; overscroll-behavior: none; }
  .palco.com-mesa { touch-action: none; }
  .ticker {
    position: absolute;
    top: 8px;
    left: calc(var(--seg-esq) + 8px);
    max-width: calc(100% - 230px);
    margin: 0;
    padding: 6px 10px;
    border-radius: 12px;
    background: var(--vidro);
    border: 1px solid var(--vidro-borda);
    color: inherit;
    font: inherit;
    font-size: 13.5px;
    font-weight: 700;
    line-height: 1.2;
    text-align: left;
    cursor: pointer;
    z-index: 5;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  /* Com a carta de uma casa aberta, os atalhos do topo saem da frente da casa em destaque. */
  .ticker.recolhido, .atalhos.recolhido { opacity: 0; pointer-events: none; }
  .ticker, .atalhos { transition: opacity .2s ease; }
  .ticker-texto {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .ticker-mais { font-size: 11px; font-weight: 600; color: var(--sol); }
  .atalhos {
    position: absolute;
    left: calc(var(--seg-esq) + 8px);
    top: 70px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    z-index: 5;
  }
  .atalhos .btn { background: var(--vidro); min-height: 38px; }
  .dinheiro-chip { color: var(--sol); font-family: var(--f-display); font-size: 17px; }
  .controle-rolagem { position: absolute; inset: 0; overflow-y: auto; padding: 8px calc(var(--seg-dir) + 8px) 150px calc(var(--seg-esq) + 8px); display: flex; flex-direction: column; gap: 10px; }
  .mesa-botoes { display: flex; gap: 6px; }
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
    background: #262c40; color: var(--texto); border: 0; border-left: 12px solid var(--grupo);
    border-radius: 14px; padding: 12px 14px; text-align: left;
  }
  .onde .rotulo { color: var(--texto-suave); margin: 0; }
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
