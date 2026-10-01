<script lang="ts">
  // Mão de cartas em leque (HTML/CSS por cima do canvas): escrituras e Habeas Corpus guardado. Tocar amplia.
  import { TABULEIRO, formatarReais } from '@bi/shared';
  import { jogo } from '../lib/conexao.svelte';
  import { guarda } from '../lib/navegacao';
  import { anguloDoLeque, cartasDaMao, sobreposicaoDaMao, type CartaDaMao } from '../lib/mao';
  import { corDaCasa, iconeCasa, nomeCurto, textoConstrucoes, NIVEIS_CONSTRUCAO } from '../lib/tabuleiro';

  let { aoAbrirCasa }: { aoAbrirCasa: (pos: number) => void } = $props();

  const LARGURA_CARTA = 66;

  const pub = $derived(jogo.publico!);
  const mao = $derived(cartasDaMao(pub, jogo.privado, jogo.meuId));
  let larguraMao = $state(360);
  let ampliada = $state.raw<CartaDaMao | null>(null);

  const sobreposicao = $derived(sobreposicaoDaMao(mao.length, LARGURA_CARTA, larguraMao - 24));
  const casaAmpliada = $derived(ampliada?.tipo === 'posse' ? TABULEIRO[ampliada.pos] : null);
  const posseAmpliada = $derived(ampliada?.tipo === 'posse' ? pub.posses[ampliada.pos] : null);

  $effect(() => {
    if (ampliada) return guarda.adicionarCamada(() => (ampliada = null));
  });

  function abrirCasaDaCarta() {
    if (ampliada?.tipo !== 'posse') return;
    const { pos } = ampliada;
    ampliada = null;
    aoAbrirCasa(pos);
  }

  function chave(c: CartaDaMao): string {
    return c.tipo === 'habeas' ? `habeas${c.indice}` : `posse${c.pos}`;
  }
</script>

{#if mao.length}
  <div class="mao" bind:clientWidth={larguraMao} aria-label="Minhas cartas">
    <div class="leque">
      {#each mao as c, i (chave(c))}
        {@const giro = anguloDoLeque(i, mao.length)}
        {#if c.tipo === 'habeas'}
          <button
            class="carta habeas"
            style:margin-left={i ? `-${sobreposicao}px` : '0'}
            style:--giro="{giro}deg"
            style:--queda="{Math.abs(giro) * 0.55}px"
            onclick={() => (ampliada = c)}
            aria-label="Habeas Corpus"
          >
            <span class="icone">📜</span>
            <span class="nome">Habeas Corpus</span>
          </button>
        {:else}
          {@const casa = TABULEIRO[c.pos]}
          {@const posse = pub.posses[c.pos]}
          <button
            class="carta"
            class:hipotecada={posse?.hipotecada}
            style:margin-left={i ? `-${sobreposicao}px` : '0'}
            style:--giro="{giro}deg"
            style:--queda="{Math.abs(giro) * 0.55}px"
            style:--grupo={corDaCasa(casa) ?? '#9aa3b5'}
            onclick={() => (ampliada = c)}
            aria-label={casa.nome}
          >
            <span class="faixa">{corDaCasa(casa) ? '' : iconeCasa(casa)}</span>
            <span class="nome">{nomeCurto(c.pos)}</span>
            {#if posse && posse.construcoes > 0}<span class="cons">{textoConstrucoes(posse.construcoes, true)}</span>{/if}
          </button>
        {/if}
      {/each}
    </div>
  </div>
{/if}

{#if ampliada}
  <div class="fundo" role="presentation" onclick={() => (ampliada = null)}></div>
  <div class="grande" role="dialog" aria-modal="true" aria-label="Carta ampliada">
    {#if ampliada.tipo === 'habeas'}
      <div class="folha habeas-g">
        <span class="icone-g">📜</span>
        <h2>Habeas Corpus</h2>
        <p>Saia livre da Cadeia. Guarde a carta até precisar: ela volta para o fundo do baralho depois de usada.</p>
      </div>
    {:else if casaAmpliada}
      <div class="folha" class:hipotecada={posseAmpliada?.hipotecada} style:--grupo={corDaCasa(casaAmpliada) ?? '#9aa3b5'}>
        <div class="titulo"><span>{iconeCasa(casaAmpliada)}</span><h2>{casaAmpliada.nome}</h2></div>
        {#if casaAmpliada.alugueis}
          <table>
            <tbody>
              {#each casaAmpliada.alugueis as valor, n (n)}
                <tr class:atual={posseAmpliada?.construcoes === n}><td>{NIVEIS_CONSTRUCAO[n]}</td><td>{formatarReais(valor)}</td></tr>
              {/each}
            </tbody>
          </table>
          <p class="miudo">Construir: {formatarReais(casaAmpliada.construcao ?? 0)} por casa · Hipoteca: {formatarReais(casaAmpliada.hipoteca ?? 0)}</p>
        {:else}
          <p class="miudo">{casaAmpliada.texto ?? ''} Hipoteca: {formatarReais(casaAmpliada.hipoteca ?? 0)}</p>
        {/if}
        {#if posseAmpliada?.hipotecada}<p class="aviso-h">Hipotecada: não cobra aluguel.</p>{/if}
      </div>
    {/if}
    <div class="acoes">
      {#if ampliada.tipo === 'posse'}
        <button class="btn primario" onclick={abrirCasaDaCarta}>Ver a casa e agir</button>
      {/if}
      <button class="btn" onclick={() => (ampliada = null)}>Fechar</button>
    </div>
  </div>
{/if}

<style>
  .mao { position: absolute; left: 0; right: 0; bottom: 0; z-index: 4; pointer-events: none; padding: 0 12px 4px; }
  .leque {
    display: flex;
    justify-content: center;
    align-items: flex-end;
    min-height: 118px;
    padding-top: 26px;
  }
  .carta {
    flex: none;
    width: 66px;
    height: 94px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;
    padding: 0 3px 4px;
    overflow: hidden;
    border: 2px solid var(--tinta);
    border-radius: 9px;
    background: var(--papel);
    color: var(--tinta);
    font-weight: 800;
    font-size: 11px;
    line-height: 1.05;
    text-align: center;
    pointer-events: auto;
    transform-origin: 50% 160%;
    transform: translateY(var(--queda)) rotate(var(--giro));
    transition: transform .18s ease-out;
    box-shadow: 0 3px 8px rgba(0, 0, 0, .45);
  }
  .carta:active, .carta:focus-visible { transform: translateY(-14px) rotate(0deg); z-index: 3; }
  .faixa { align-self: stretch; height: 26px; margin: 0 -3px; background: var(--grupo); display: grid; place-items: center; font-size: 15px; }
  .nome { overflow-wrap: anywhere; }
  .cons { font-size: 11px; margin-top: auto; }
  .hipotecada { filter: grayscale(.8); opacity: .65; }
  .habeas { border-color: #2fa84f; justify-content: center; }
  .habeas .icone { font-size: 26px; }

  .fundo { position: fixed; inset: 0; z-index: 60; background: rgba(8, 10, 14, .72); }
  .grande {
    position: fixed;
    z-index: 61;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    width: min(88vw, 360px);
    max-height: 88dvh;
    overflow: auto;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .folha {
    background: var(--papel);
    color: var(--tinta);
    border-radius: 16px;
    border-top: 22px solid var(--grupo);
    padding: 14px 16px 16px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    animation: abrir .22s ease-out;
  }
  .folha.hipotecada { filter: grayscale(.6); }
  .titulo { display: flex; align-items: center; gap: 8px; }
  .titulo span { font-size: 28px; }
  h2 { font-size: 24px; }
  table { width: 100%; border-collapse: collapse; font-size: 15px; }
  td { padding: 4px 2px; border-bottom: 1px solid #d9cfb6; }
  td:last-child { text-align: right; font-weight: 800; }
  tr.atual td { background: #ffe6b8; }
  .miudo { margin: 0; font-size: 13px; color: #5d574c; }
  .aviso-h { margin: 0; font-weight: 800; color: #a33; }
  .habeas-g { border-top-color: #2fa84f; align-items: center; text-align: center; }
  .habeas-g p { margin: 0; }
  .icone-g { font-size: 56px; line-height: 1; }
  .acoes { display: grid; gap: 8px; }
  @keyframes abrir { from { opacity: 0; transform: scale(.85) translateY(30px); } }
</style>
