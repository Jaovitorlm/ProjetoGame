<script lang="ts">
  // Folha inferior com a carta da casa tocada e as ações dela. Sem fundo escurecido: a mesa 3D continua
  // visível e tocável acima da folha (a câmera aproxima a casa na parte de cima da tela).
  import { GRUPOS, TABULEIRO, acoesNaCasa, colegasDaCasa, custoDeshipoteca, custoIncorporacao, formatarReais, type Acao } from '@bi/shared';
  import { jogo } from '../lib/conexao.svelte';
  import { guarda } from '../lib/navegacao';
  import { corDaCasa } from '../lib/tabuleiro';
  import CartaCasa from './CartaCasa.svelte';

  let { pos, aoFechar }: { pos: number; aoFechar: () => void } = $props();

  const pub = $derived(jogo.publico!);
  const casa = $derived(TABULEIRO[pos]);
  const acoes = $derived(new Set(jogo.tipo === 'jogador' && jogo.meuId ? acoesNaCasa(pub, jogo.meuId, pos) : []));
  const eu = $derived(pub.jogadores.find((j) => j.id === jogo.meuId));
  /** Caí nesta casa sem dono e a decisão de compra é minha: a carta mostra as opções de compra em primeiro lugar. */
  const compra = $derived(
    pub.fase === 'decisao_compra' && pub.compraPendente?.pos === pos && pub.jogadores[pub.vez]?.id === jogo.meuId ? pub.compraPendente : null,
  );
  const podeComprar = $derived(!!compra && !!eu && eu.dinheiro >= compra.preco);
  /** Caí numa casa minha: a licença de construir vale para as minhas casas do grupo desta carta. */
  const licenca = $derived(
    !compra && pub.construcaoLiberada && casa.grupo === pub.construcaoLiberada.grupo && pub.jogadores[pub.vez]?.id === jogo.meuId && pub.posses[pos]?.dono === jogo.meuId
      ? pub.construcaoLiberada
      : null,
  );
  /** Quantas do conjunto (grupo de cor ou companhias do mesmo tipo) eu já tenho, sem contar esta. */
  const doGrupo = $derived.by(() => {
    const outras = colegasDaCasa(pos);
    if (!outras.length) return null;
    return { tenho: outras.filter((p) => pub.posses[p]?.dono === jogo.meuId).length, total: outras.length + 1 };
  });

  // O motor diz o que vale nesta casa agora (acoesNaCasa); aqui só se monta o rótulo de cada botão.
  const botoes = $derived.by(() => {
    const lista: { rotulo: string; acao: Acao; classe: string }[] = [];
    if (compra) {
      if (podeComprar) lista.push({ rotulo: `🏠 Comprar por ${formatarReais(compra.preco)}`, acao: { tipo: 'comprar' }, classe: 'verde' });
      lista.push({ rotulo: podeComprar ? 'Não comprar' : 'Seguir sem comprar', acao: { tipo: 'recusar_compra' }, classe: '' });
      return lista;
    }
    if (acoes.has('construir')) {
      lista.push({ rotulo: `🏗️ Construir (${formatarReais(casa.construcao ?? 0)})`, acao: { tipo: 'construir', pos }, classe: 'verde' });
    }
    if (acoes.has('vender_construcao')) {
      lista.push({ rotulo: `🔧 Vender construção (+${formatarReais(Math.floor((casa.construcao ?? 0) / 2))})`, acao: { tipo: 'vender_construcao', pos }, classe: '' });
    }
    if (acoes.has('hipotecar')) {
      lista.push({ rotulo: `📄 Hipotecar (+${formatarReais(casa.hipoteca ?? 0)})`, acao: { tipo: 'hipotecar', pos }, classe: '' });
    }
    if (acoes.has('deshipotecar')) {
      lista.push({ rotulo: `📄 Tirar a hipoteca (${formatarReais(custoDeshipoteca(pos))})`, acao: { tipo: 'deshipotecar', pos }, classe: '' });
    }
    if (acoes.has('incorporar')) {
      lista.push({ rotulo: `🏢 Incorporar (${formatarReais(custoIncorporacao(pos))})`, acao: { tipo: 'incorporar', pos }, classe: 'primario' });
    }
    return lista;
  });

  // O botão voltar do aparelho fecha a folha antes de pedir para sair da partida.
  $effect(() => guarda.adicionarCamada(aoFechar));

  function teclado(e: KeyboardEvent) {
    if (e.key === 'Escape') aoFechar();
  }
</script>

<svelte:window onkeydown={teclado} />

<div class="conteiner">
  <div class="folha" role="dialog" aria-label={casa.nome} style:--cor={corDaCasa(casa) ?? 'var(--sol)'} style:--reserva={compra ? '236px' : licenca ? '216px' : '170px'}>
    <div class="carta-area">
      {#key pos}
        <div class="carta-tam"><CartaCasa {pos} /></div>
      {/key}
    </div>
    {#if licenca}
      <p class="aviso-compra">
        🏗️ Você caiu numa casa sua: dá para construir até <b>{licenca.restantes} {licenca.restantes === 1 ? 'nível' : 'níveis'}</b> no grupo
        {GRUPOS[licenca.grupo].nome}, nesta casa ou em outras suas do grupo.
      </p>
    {/if}
    {#if compra && eu}
      <p class="aviso-compra">
        {#if podeComprar}
          Você tem <b>{formatarReais(eu.dinheiro)}</b>. Comprando, fica com <b>{formatarReais(eu.dinheiro - compra.preco)}</b>.
        {:else}
          Você tem <b>{formatarReais(eu.dinheiro)}</b>: não dá para comprar agora.
        {/if}
        {#if doGrupo}<br />Do grupo, você já tem <b>{doGrupo.tenho} de {doGrupo.total}</b>.{/if}
      </p>
    {/if}
    <div class="acoes" class:duas={botoes.length > 0}>
      {#each botoes as b (b.rotulo)}
        <button class="btn {b.classe}" disabled={jogo.enviando} onclick={() => jogo.acao(b.acao)}>{b.rotulo}</button>
      {/each}
      <button class="btn fechar" onclick={aoFechar}>{compra ? 'Decidir depois' : 'Fechar'}</button>
    </div>
  </div>
</div>

<style>
  .conteiner {
    position: fixed;
    inset: 0;
    z-index: 51;
    /* A área acima da folha continua tocável: dá para escolher outra casa no tabuleiro. */
    pointer-events: none;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
  }
  .folha {
    pointer-events: auto;
    align-self: center;
    width: 100%;
    max-width: 560px;
    max-height: calc(58dvh);
    display: flex;
    flex-direction: column;
    background: var(--fundo-2);
    border: 1px solid var(--vidro-borda);
    border-top: 5px solid var(--cor);
    border-radius: 22px 22px 0 0;
    box-shadow: 0 -10px 40px rgba(0, 0, 0, .5);
    animation: subir .25s cubic-bezier(.2, .9, .3, 1);
  }
  .carta-area {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    display: flex;
    justify-content: center;
    padding: 12px 16px 8px;
  }
  /* Cabe na folha sem rolar: 58% da tela menos a altura dos botões, na proporção da carta. */
  .carta-tam { width: min(78vw, 280px, max(150px, calc((58dvh - var(--reserva, 170px)) * 0.714))); flex: none; }
  .aviso-compra { flex: none; margin: 0; padding: 0 16px 4px; text-align: center; font-size: 14px; font-weight: 700; color: #ece4d3; }
  .aviso-compra b { color: #ffd878; }
  .acoes {
    flex: none;
    display: grid;
    grid-template-columns: 1fr;
    gap: 8px;
    padding: 6px 16px calc(var(--seg-baixo) + 12px);
  }
  .acoes.duas { grid-template-columns: 1fr 1fr; }
  .acoes.duas .fechar:last-child:nth-child(odd) { grid-column: 1 / -1; }
  .acoes .btn { min-height: 44px; padding: 8px 10px; font-size: 15px; }
  @keyframes subir { from { transform: translateY(40%); opacity: 0; } }
</style>
