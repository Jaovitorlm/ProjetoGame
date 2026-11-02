<script lang="ts">
  // Tutorial "Como jogar": um passo por vez, com o print do jogo e marcações numeradas que batem com a lista do texto.
  // A marcação em destaque fica acesa (o resto do print escurece) e passa sozinha de uma para outra até a pessoa
  // tocar num item da lista. Arrastar para o lado troca de passo.
  import { fly } from 'svelte/transition';
  import { guarda } from '../lib/navegacao';
  import { PASSOS, tutorial } from '../lib/tutorial.svelte';

  const TROCA_DE_DESTAQUE_MS = 2800;
  const ARRASTO_MINIMO = 50;
  /** Altura (% do print) abaixo da qual o número da marcação vai para fora dela. */
  const ALTURA_DE_MARCA_PEQUENA = 9;
  /** Onde termina uma marcação (% do print) a partir da qual o número não cabe mais do lado direito dela. */
  const BORDA_DIREITA = 88;

  let indice = $state(0);
  let direcao = $state(1);
  let destaque = $state(0);
  let escolheu = $state(false);

  const passo = $derived(PASSOS[indice]!);
  const ultimo = $derived(indice === PASSOS.length - 1);
  const foco = $derived(passo.marcas[destaque]?.area);

  function irPara(novo: number) {
    if (novo < 0 || novo >= PASSOS.length || novo === indice) return;
    direcao = novo > indice ? 1 : -1;
    indice = novo;
    destaque = 0;
    escolheu = false;
  }

  const avancar = () => (ultimo ? tutorial.fechar() : irPara(indice + 1));

  function escolher(k: number) {
    destaque = k;
    escolheu = true;
  }

  $effect(() => guarda.adicionarCamada(() => tutorial.fechar()));

  $effect(() => {
    const total = passo.marcas.length;
    if (escolheu || total < 2) return;
    const id = setInterval(() => (destaque = (destaque + 1) % total), TROCA_DE_DESTAQUE_MS);
    return () => clearInterval(id);
  });

  // Baixa o print do próximo passo antes de a pessoa chegar nele.
  $effect(() => {
    const proxima = PASSOS[indice + 1]?.imagem;
    if (proxima) new Image().src = proxima;
  });

  let inicioDoArrasto: { x: number; y: number } | null = null;
  function aoApertar(e: PointerEvent) {
    inicioDoArrasto = { x: e.clientX, y: e.clientY };
  }
  function aoSoltar(e: PointerEvent) {
    if (!inicioDoArrasto) return;
    const dx = e.clientX - inicioDoArrasto.x;
    const dy = e.clientY - inicioDoArrasto.y;
    inicioDoArrasto = null;
    if (Math.abs(dx) < ARRASTO_MINIMO || Math.abs(dx) < Math.abs(dy)) return;
    if (dx < 0) avancar();
    else irPara(indice - 1);
  }

  function teclado(e: KeyboardEvent) {
    if (e.key === 'ArrowRight') avancar();
    else if (e.key === 'ArrowLeft') irPara(indice - 1);
    else if (e.key === 'Escape') tutorial.fechar();
  }

  const pct = (n: number) => `${n}%`;
</script>

<svelte:window onkeydown={teclado} />

<div class="tutorial" role="dialog" aria-modal="true" aria-label="Como jogar">
  <header>
    <span class="contador">Como jogar · {indice + 1} de {PASSOS.length}</span>
    <button class="btn pequeno fantasma" onclick={() => tutorial.fechar()}>{ultimo ? 'Fechar' : 'Pular'}</button>
  </header>

  <div class="palco" role="presentation" onpointerdown={aoApertar} onpointerup={aoSoltar} onpointercancel={() => (inicioDoArrasto = null)}>
    {#key indice}
      <article class="passo" in:fly={{ x: 60 * direcao, duration: 260 }}>
        <div class="visual">
          <div class="celular"><div class="tela">
            <img src={passo.imagem} alt="" width="585" height="1266" draggable="false" />
            {#if foco}
              <div class="foco" style:left={pct(foco[0])} style:top={pct(foco[1])} style:width={pct(foco[2])} style:height={pct(foco[3])}>
                <span
                  class="numero na-tela"
                  class:ao-lado={foco[3] < ALTURA_DE_MARCA_PEQUENA && foco[0] + foco[2] < BORDA_DIREITA}
                  class:acima={foco[3] < ALTURA_DE_MARCA_PEQUENA && foco[0] + foco[2] >= BORDA_DIREITA}
                >{destaque + 1}</span>
              </div>
            {/if}
          </div></div>
        </div>

        <div class="texto">
          <h2>{passo.titulo}</h2>
          <p class="intro">{passo.intro}</p>
          <ol>
            {#each passo.marcas as m, k (k)}
              <li>
                <button class="item" class:ativa={k === destaque} onclick={() => escolher(k)}>
                  <span class="numero">{k + 1}</span>
                  <span>{m.texto}</span>
                </button>
              </li>
            {/each}
          </ol>
          {#if passo.dicas}
            <ul class="dicas">
              {#each passo.dicas as d (d)}<li>{d}</li>{/each}
            </ul>
          {/if}
        </div>
      </article>
    {/key}
  </div>

  <footer>
    <div class="pontos" role="tablist" aria-label="Passos">
      {#each PASSOS as p, k (p.titulo)}
        <button class="ponto" class:atual={k === indice} role="tab" aria-selected={k === indice} aria-label={`Passo ${k + 1}: ${p.titulo}`} onclick={() => irPara(k)}>
          <span>•</span>
        </button>
      {/each}
    </div>
    <div class="botoes">
      <button class="btn" onclick={() => irPara(indice - 1)} disabled={indice === 0}>Voltar</button>
      <button class="btn primario" onclick={avancar}>{ultimo ? 'Bora jogar!' : 'Próximo'}</button>
    </div>
  </footer>
</div>

<style>
  .tutorial {
    position: fixed;
    inset: 0;
    z-index: 900;
    display: flex;
    flex-direction: column;
    background: var(--fundo);
    padding: calc(var(--seg-topo) + 10px) calc(var(--seg-dir) + 16px) calc(var(--seg-baixo) + 12px) calc(var(--seg-esq) + 16px);
  }
  header { display: flex; align-items: center; justify-content: space-between; gap: 12px; max-width: 980px; width: 100%; margin: 0 auto; }
  .contador { font-size: 14px; font-weight: 700; color: var(--texto-suave); letter-spacing: .02em; }

  /* O esmaecido embaixo avisa que o texto continua rolando. */
  .palco {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    touch-action: pan-y;
    mask-image: linear-gradient(to bottom, #000 calc(100% - 28px), transparent);
    -webkit-mask-image: linear-gradient(to bottom, #000 calc(100% - 28px), transparent);
  }
  .passo { max-width: 980px; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; padding: 10px 0 30px; }

  .visual { display: flex; justify-content: center; }
  .celular {
    height: min(44dvh, 480px);
    aspect-ratio: 390 / 844;
    border-radius: 24px;
    background: #05070b;
    padding: 6px;
    box-shadow: 0 0 0 1px #2a3146, 0 12px 30px rgba(0, 0, 0, .55);
  }
  /* As caixas das marcações são % do print, então ficam dentro da área da imagem, sem a moldura. */
  .tela { position: relative; width: 100%; height: 100%; border-radius: 18px; overflow: hidden; }
  .tela img { display: block; width: 100%; height: 100%; user-select: none; -webkit-user-select: none; }

  /* Holofote: a marcação ativa fica acesa e o resto do print escurece. A sombra gigante é o escurecido. */
  .foco {
    position: absolute;
    border-radius: 10px;
    pointer-events: none;
    box-shadow: 0 0 0 3px #ff9a2e, 0 0 16px 5px rgba(255, 138, 31, .65), 0 0 0 2000px rgba(3, 5, 10, .62);
    transition: left .45s cubic-bezier(.3, .8, .3, 1), top .45s cubic-bezier(.3, .8, .3, 1),
      width .45s cubic-bezier(.3, .8, .3, 1), height .45s cubic-bezier(.3, .8, .3, 1);
    animation: respirar 1.6s ease-in-out infinite;
  }
  @keyframes respirar {
    50% { box-shadow: 0 0 0 3px #ffb35c, 0 0 24px 9px rgba(255, 138, 31, .8), 0 0 0 2000px rgba(3, 5, 10, .62); }
  }
  @media (prefers-reduced-motion: reduce) {
    .foco { transition: none; animation: none; }
  }

  .numero {
    flex: 0 0 auto;
    display: inline-grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: #e8641a;
    color: #fff;
    font-family: var(--f-display);
    font-weight: 800;
    font-size: 14px;
    line-height: 1;
  }
  /* Só a marcação acesa mostra o número no print, grudado no canto de cima, à direita, onde quase nunca tem texto (a lista tem todos). */
  .na-tela {
    position: absolute;
    top: -11px;
    right: 10px;
    width: 22px;
    height: 22px;
    font-size: 13px;
    border: 2px solid #fff;
    box-shadow: 0 2px 6px rgba(0, 0, 0, .6);
  }
  /* Marcação baixinha (um botão, um chip): o número fica do lado de fora, para não cobrir o texto.
     À direita dela; se ela encosta na borda do print, em cima. */
  .na-tela.ao-lado { top: calc(50% - 11px); right: -28px; }
  .na-tela.acima { top: -27px; }

  .texto { display: flex; flex-direction: column; gap: 8px; }
  h2 { font-family: var(--f-display); font-size: 25px; line-height: 1.1; margin: 0; color: var(--sol); }
  .intro { margin: 0; font-size: 16px; line-height: 1.4; }
  ol, .dicas { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
  .item {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    width: 100%;
    text-align: left;
    padding: 8px 10px;
    border-radius: 12px;
    border: 0;
    background: var(--painel);
    color: var(--texto);
    font: inherit;
    font-size: 15px;
    line-height: 1.35;
    transition: background-color .25s;
  }
  .item:not(.ativa) .numero { background: #4a2a12; color: #ffd2a6; }
  .item.ativa { background: #3a2a1a; }
  .item .numero { margin-top: 1px; }
  .dicas li { padding: 8px 10px; border-radius: 12px; background: #1d2a26; color: #d8efe2; font-size: 15px; line-height: 1.35; }

  footer { display: flex; flex-direction: column; gap: 8px; max-width: 980px; width: 100%; margin: 0 auto; padding-top: 8px; }
  .pontos { display: flex; justify-content: center; gap: 2px; }
  /* Pontos desenhados como texto claro: o Chrome do dono escurece fundos claros (ver CLAUDE.md). */
  .ponto { border: 0; background: none; padding: 0 3px; font-size: 26px; line-height: 20px; height: 24px; color: #5b6275; }
  .ponto.atual { color: var(--sol); }
  .botoes { display: grid; grid-template-columns: 1fr 2fr; gap: 10px; }

  /* Tela larga (PC, tablet deitado): print à esquerda, texto à direita. */
  @media (min-width: 760px) and (min-aspect-ratio: 1 / 1) {
    .passo { flex-direction: row; align-items: center; gap: 32px; min-height: 100%; }
    .visual { flex: 0 0 auto; }
    .celular { height: min(74dvh, 640px); }
    .texto { flex: 1; }
    h2 { font-size: 32px; }
  }
</style>
