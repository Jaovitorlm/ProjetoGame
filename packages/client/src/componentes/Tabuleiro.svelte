<script lang="ts">
  // Tabuleiro em grade 11x11: o mesmo componente serve o celular (compacto) e a tela principal (grande).
  import type { Snippet } from 'svelte';
  import { TABULEIRO, ehCompravel, formatarReais, seloEstacao, type EstadoPublico } from '@bi/shared';
  import { corDaCasa, iconeCasa, nomeCurto, posicaoNaGrade, textoConstrucoes } from '../lib/tabuleiro';
  import { infoDoPeao } from '../lib/peoes.svelte';

  let {
    publico,
    grande = false,
    destaque = null,
    aoTocar,
    centro,
  }: {
    publico: EstadoPublico;
    grande?: boolean;
    /** Casa em evidência (compra pendente). */
    destaque?: number | null;
    aoTocar?: (pos: number) => void;
    centro?: Snippet;
  } = $props();

  const corDono = $derived.by(() => {
    const mapa = new Map<string, string>();
    for (const j of publico.jogadores) mapa.set(j.id, j.cor);
    return mapa;
  });

  const peoesPorCasa = $derived.by(() => {
    const mapa = new Map<number, { emoji: string; cor: string; vez: boolean }[]>();
    publico.jogadores.forEach((j, i) => {
      if (j.falido) return;
      const lista = mapa.get(j.pos) ?? [];
      lista.push({ emoji: infoDoPeao(j.peao).emoji, cor: j.cor, vez: i === publico.vez });
      mapa.set(j.pos, lista);
    });
    return mapa;
  });
</script>

<div class="tabuleiro" class:grande>
  {#each TABULEIRO as c (c.pos)}
    {@const g = posicaoNaGrade(c.pos)}
    {@const posse = publico.posses[c.pos]}
    {@const cor = corDaCasa(c)}
    {@const dono = posse?.dono ? corDono.get(posse.dono) : undefined}
    {@const selo = seloEstacao(publico, c.pos)}
    {@const peoes = peoesPorCasa.get(c.pos)}
    <button
      class="casa {g.lado}"
      class:comdono={!!dono}
      class:hipotecada={posse?.hipotecada}
      class:destaque={destaque === c.pos}
      style:grid-row={g.linha}
      style:grid-column={g.coluna}
      style:--grupo={cor ?? 'transparent'}
      style:--dono={dono ?? 'transparent'}
      onclick={() => aoTocar?.(c.pos)}
      aria-label={c.nome}
    >
      {#if cor}<span class="faixa"></span>{/if}
      <span class="conteudo">
        {#if !cor}<span class="icone">{iconeCasa(c)}</span>{/if}
        <span class="nome">{grande ? c.nome : nomeCurto(c.pos)}</span>
        {#if posse && posse.construcoes > 0}
          <span class="construcoes">{textoConstrucoes(posse.construcoes, !grande)}</span>
        {:else if ehCompravel(c) && !posse?.dono}
          <span class="preco">{grande ? formatarReais(c.preco ?? 0) : c.preco}</span>
        {/if}
      </span>
      {#if selo}<span class="selo">{selo}</span>{/if}
      {#if peoes}
        <span class="peoes">
          {#each peoes as p, i (i)}
            <span class="peao" class:vez={p.vez} style:--cor={p.cor}>{p.emoji}</span>
          {/each}
        </span>
      {/if}
    </button>
  {/each}
  <div class="centro">
    {@render centro?.()}
  </div>
</div>

<style>
  .tabuleiro {
    container-type: inline-size;
    width: 100%;
    aspect-ratio: 1;
    display: grid;
    grid-template-columns: 1.4fr repeat(9, 1fr) 1.4fr;
    grid-template-rows: 1.4fr repeat(9, 1fr) 1.4fr;
    gap: 1px;
    background: #0b0d12;
    border: 2px solid #0b0d12;
    border-radius: 8px;
    overflow: hidden;
  }
  .casa {
    position: relative;
    display: flex;
    min-width: 0;
    min-height: 0;
    padding: 0;
    border: 0;
    background: #262c40;
    color: var(--texto);
    overflow: hidden;
    text-align: center;
  }
  .casa.comdono { box-shadow: inset 0 0 0 0.7cqw var(--dono); }
  .casa.hipotecada { filter: grayscale(.8); opacity: .5; }
  .casa.destaque { animation: brilho 1s ease-in-out infinite alternate; z-index: 2; }
  .faixa { position: absolute; background: var(--grupo); }
  .baixo .faixa { top: 0; left: 0; right: 0; height: 24%; }
  .cima .faixa { bottom: 0; left: 0; right: 0; height: 24%; }
  .esquerda .faixa { right: 0; top: 0; bottom: 0; width: 24%; }
  .direita .faixa { left: 0; top: 0; bottom: 0; width: 24%; }
  .conteudo {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.2cqw;
    padding: 0.4cqw;
    min-width: 0;
  }
  .baixo .conteudo { padding-top: 2.2cqw; }
  .cima .conteudo { padding-bottom: 2.2cqw; }
  .esquerda .conteudo { padding-right: 2.2cqw; }
  .direita .conteudo { padding-left: 2.2cqw; }
  .icone { font-size: 2.6cqw; line-height: 1; }
  .canto .icone { font-size: 4.4cqw; }
  .nome {
    font-size: 1.75cqw;
    font-weight: 700;
    line-height: 1.05;
    overflow-wrap: anywhere;
    hyphens: auto;
    max-width: 100%;
  }
  .canto .nome { font-size: 2.1cqw; }
  .preco { font-size: 1.6cqw; font-weight: 600; color: #5d574c; }
  .construcoes { font-size: 1.8cqw; line-height: 1; font-weight: 800; white-space: nowrap; }
  .selo {
    position: absolute;
    top: 0.3cqw;
    right: 0.3cqw;
    background: #1d2230;
    color: var(--sol);
    font-weight: 800;
    font-size: 1.55cqw;
    line-height: 1;
    padding: 0.3cqw 0.4cqw;
    border-radius: 0.8cqw;
    z-index: 1;
  }
  .peoes {
    position: absolute;
    inset: auto 0 0 0;
    display: flex;
    justify-content: center;
    flex-wrap: wrap;
    pointer-events: none;
    z-index: 2;
  }
  .peao {
    font-size: 3.3cqw;
    line-height: 1;
    filter: drop-shadow(0 0 0.4cqw var(--cor)) drop-shadow(0 0.2cqw 0.2cqw rgba(0, 0, 0, .5));
    margin: 0 -0.4cqw;
  }
  .peao.vez { animation: pular .9s ease-in-out infinite; }
  .centro {
    grid-row: 2 / 11;
    grid-column: 2 / 11;
    background:
      radial-gradient(circle at 50% 40%, #2b5a3c 0%, #1b3a27 70%);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 2cqw;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    color: var(--texto);
  }

  .grande .nome { font-size: 1.15cqw; }
  .grande .canto .nome { font-size: 1.5cqw; }
  .grande .preco { font-size: 1.05cqw; }
  .grande .icone { font-size: 2cqw; }
  .grande .canto .icone { font-size: 3.6cqw; }
  .grande .selo { font-size: 1.2cqw; }
  .grande .peao { font-size: 3.4cqw; }
  .grande .conteudo { gap: 0.4cqw; }

  @keyframes brilho { from { box-shadow: inset 0 0 0 0.6cqw var(--sol); } to { box-shadow: inset 0 0 0 1.2cqw var(--sol); } }
  @keyframes pular { 50% { transform: translateY(-0.8cqw); } }
</style>
