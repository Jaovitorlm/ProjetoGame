<script lang="ts">
  // Mão de cartas como uma roda (coverflow), em HTML/CSS por cima do canvas: arrastar para o lado gira a roda, a carta do
  // centro sobe, cresce e ganha espaço, e as das pontas encolhem e se juntam. Tocar na carta do centro abre a casa.
  import { TABULEIRO } from '@bi/shared';
  import { jogo } from '../lib/conexao.svelte';
  import { guarda } from '../lib/navegacao';
  import { MOLDURA_DA_CARTA, fundoDeCor } from '../lib/moldura';
  import { movimentoReduzido, vibrar } from '../lib/som';
  import { cartasDaMao, type CartaDaMao } from '../lib/mao';
  import { PASSO_NO_CENTRO, alvoAoSoltar, indiceEmFoco, limitarComElastico, passoDaMola, posicaoNaRoda } from '../lib/roda';
  import { COR_SEM_GRUPO } from '../lib/cartaCasa';
  import { corDaCasa, iconeCasa, nomeCurto, textoConstrucoes } from '../lib/tabuleiro';
  import { caminhoDaArteDaCasa } from '../mesa/arteCasas';

  let { aoAbrirCasa }: { aoAbrirCasa: (pos: number) => void } = $props();

  const pub = $derived(jogo.publico!);
  const mao = $derived(cartasDaMao(pub, jogo.privado, jogo.meuId));
  let habeasAberto = $state(false);

  $effect(() => {
    if (habeasAberto) return guarda.adicionarCamada(() => (habeasAberto = false));
  });

  const CHAVE_GUARDADA = 'bi:mao-guardada';
  /** Quanto as cartas descem (px) quando a mão está guardada: sobra só uma bordinha com a ponta das cartas. */
  const RECOLHE_PX = 68;

  function lerGuardada(): boolean {
    try {
      return localStorage.getItem(CHAVE_GUARDADA) === '1';
    } catch {
      return false;
    }
  }

  /** A mão guardada ocupa pouco da tela; arrastar para baixo guarda e para cima mostra de novo. */
  const comecouGuardada = lerGuardada();
  let guardada = $state(comecouGuardada);
  /** 0 = mão à mostra, 1 = guardada; acompanha o dedo durante o arrasto vertical. */
  let recolher = $state(comecouGuardada ? 1 : 0);
  let arrastandoV = $state(false);

  function definirGuardada(valor: boolean) {
    guardada = valor;
    recolher = valor ? 1 : 0;
    vibrar(8);
    try {
      localStorage.setItem(CHAVE_GUARDADA, valor ? '1' : '0');
    } catch { /* sem armazenamento, a escolha só vale nesta sessão */ }
  }

  /** Posição do foco da roda, em índices: fracionária enquanto a roda gira. */
  let centro = $state(0);
  const foco = $derived(indiceEmFoco(centro, mao.length));

  let iniciada = false;
  let chavesAnteriores = new Set<string>();
  let alvo: number | null = null;
  let quadro = 0;
  let ultimoQuadro = 0;
  let focoAvisado = -1;

  // Pointer: o dedo leva a roda; ao soltar, a inércia assenta na carta mais próxima.
  let girando = false;
  let moveu = false;
  let x0 = 0;
  let centro0 = 0;
  let ultimoX = 0;
  let ultimoT = 0;
  let velocidade = 0;
  /** Eixo do gesto, decidido nos primeiros pixels: horizontal gira a roda, vertical guarda ou mostra a mão. */
  let eixo: 'x' | 'y' | null = null;
  let y0 = 0;
  let recolher0 = 0;
  let ultimoY = 0;
  let velocidadeY = 0;

  function chave(c: CartaDaMao): string {
    return c.tipo === 'habeas' ? `habeas${c.indice}` : `posse${c.pos}`;
  }

  // A roda começa no meio e, quando entra uma carta nova (compra, hipoteca desfeita), gira até ela.
  $effect(() => {
    const chaves = mao.map(chave);
    if (!chaves.length) {
      iniciada = false;
      chavesAnteriores = new Set();
      return;
    }
    if (!iniciada) {
      iniciada = true;
      centro = Math.floor((chaves.length - 1) / 2);
      focoAvisado = centro;
    } else {
      const nova = chaves.findIndex((k) => !chavesAnteriores.has(k));
      if (nova >= 0 && chavesAnteriores.size) irPara(nova);
      else if (centro > chaves.length - 1) centro = chaves.length - 1;
    }
    chavesAnteriores = new Set(chaves);
  });

  $effect(() => () => cancelAnimationFrame(quadro));

  function avisarFoco() {
    const f = indiceEmFoco(centro, mao.length);
    if (f === focoAvisado) return;
    focoAvisado = f;
    vibrar(6);
  }

  function animar(agora: number) {
    const dt = Math.min((agora - ultimoQuadro) / 1000, 0.05);
    ultimoQuadro = agora;
    if (alvo === null) {
      quadro = 0;
      return;
    }
    centro = passoDaMola(centro, alvo, dt);
    avisarFoco();
    if (centro === alvo) {
      alvo = null;
      quadro = 0;
      return;
    }
    quadro = requestAnimationFrame(animar);
  }

  function irPara(indice: number) {
    const destino = Math.min(Math.max(indice, 0), Math.max(mao.length - 1, 0));
    if (movimentoReduzido()) {
      centro = destino;
      avisarFoco();
      return;
    }
    alvo = destino;
    if (!quadro) {
      ultimoQuadro = performance.now();
      quadro = requestAnimationFrame(animar);
    }
  }

  function aoPressionar(e: PointerEvent) {
    girando = true;
    moveu = false;
    alvo = null;
    x0 = e.clientX;
    centro0 = centro;
    ultimoX = e.clientX;
    ultimoT = e.timeStamp;
    velocidade = 0;
    eixo = null;
    y0 = e.clientY;
    ultimoY = e.clientY;
    recolher0 = recolher;
    velocidadeY = 0;
  }

  function aoMover(e: PointerEvent) {
    if (!girando) return;
    const dx = e.clientX - x0;
    const dy = e.clientY - y0;
    if (eixo === null) {
      if (Math.hypot(dx, dy) < 8) return;
      eixo = Math.abs(dy) > Math.abs(dx) * 1.1 ? 'y' : 'x';
      arrastandoV = eixo === 'y';
    }
    moveu = true;
    if (eixo === 'y') {
      recolher = Math.min(1, Math.max(0, recolher0 + dy / RECOLHE_PX));
      const dtY = (e.timeStamp - ultimoT) / 1000;
      if (dtY > 0) velocidadeY = 0.5 * ((e.clientY - ultimoY) / dtY) + 0.5 * velocidadeY;
      ultimoY = e.clientY;
      ultimoT = e.timeStamp;
      return;
    }
    centro = limitarComElastico(centro0 - dx / PASSO_NO_CENTRO, mao.length);
    const dt = (e.timeStamp - ultimoT) / 1000;
    if (dt > 0) velocidade = 0.5 * (-(e.clientX - ultimoX) / PASSO_NO_CENTRO / dt) + 0.5 * velocidade;
    ultimoX = e.clientX;
    ultimoT = e.timeStamp;
    avisarFoco();
  }

  function aoSoltar() {
    if (!girando) return;
    girando = false;
    if (eixo === 'y') {
      arrastandoV = false;
      // Um empurrão rápido decide sozinho; devagar, vale o lado mais perto.
      definirGuardada(velocidadeY < -500 ? false : velocidadeY > 500 ? true : recolher > 0.45);
      return;
    }
    if (moveu) irPara(alvoAoSoltar(centro, velocidade, mao.length));
  }

  function aoTeclar(e: KeyboardEvent) {
    if (e.key === 'ArrowLeft') irPara(foco - 1);
    else if (e.key === 'ArrowRight') irPara(foco + 1);
    else if (e.key === 'ArrowDown') definirGuardada(true);
    else if (e.key === 'ArrowUp') definirGuardada(false);
  }

  function tocarNaCarta(indice: number, c: CartaDaMao) {
    // Um arraste que termina em cima de uma carta não conta como toque.
    if (moveu) return;
    // Com a mão guardada, o primeiro toque só puxa as cartas de volta.
    if (guardada) {
      definirGuardada(false);
      return;
    }
    if (indice !== foco) irPara(indice);
    else if (c.tipo === 'habeas') habeasAberto = true;
    else aoAbrirCasa(c.pos);
  }

  /** Transformação da carta na roda; a roda gira a cada quadro, então isto é recalculado a cada passo do arrasto. */
  function transformacao(d: number): string {
    const p = posicaoNaRoda(d);
    return `translateX(calc(-50% + ${p.x.toFixed(1)}px)) translateY(${p.y.toFixed(1)}px) rotate(${p.giro.toFixed(1)}deg) scale(${p.escala.toFixed(3)})`;
  }
</script>

{#if mao.length}
  <div class="mao" aria-label="Minhas cartas">
    <div
      class="roda"
      style:--moldura={MOLDURA_DA_CARTA}
      role="toolbar"
      tabindex="-1"
      aria-label="Escrituras na mão: arraste para o lado para girar"
      onpointerdown={aoPressionar}
      onpointermove={aoMover}
      onpointerup={aoSoltar}
      onpointercancel={aoSoltar}
      onkeydown={aoTeclar}
      class:guardada={guardada && !arrastandoV}
    >
      <div class="pilha" class:arrastando={arrastandoV} style:--recolher={recolher}>
      <button class="alca" onclick={() => !moveu && definirGuardada(!guardada)} aria-label={guardada ? 'Mostrar as cartas' : 'Guardar as cartas'}>
        <span aria-hidden="true">▬</span>
      </button>
      {#each mao as c, i (chave(c))}
        {@const p = posicaoNaRoda(i - centro)}
        {#if c.tipo === 'habeas'}
          <button
            class="carta habeas"
            class:foco={i === foco}
            style:transform={transformacao(i - centro)}
            style:z-index={p.z}
            style:--brilho={p.brilho}
            onclick={() => tocarNaCarta(i, c)}
            aria-label="Habeas Corpus"
          >
            <span class="interior">
              <span class="faixa"></span>
              <span class="miolo-habeas">📜</span>
              <span class="nome">Habeas Corpus</span>
            </span>
          </button>
        {:else}
          {@const casa = TABULEIRO[c.pos]}
          {@const posse = pub.posses[c.pos]}
          <button
            class="carta"
            class:foco={i === foco}
            class:hipotecada={posse?.hipotecada}
            style:transform={transformacao(i - centro)}
            style:z-index={p.z}
            style:--brilho={p.brilho}
            style:--grupo={corDaCasa(casa) ?? COR_SEM_GRUPO}
            style:--cor-svg={fundoDeCor(corDaCasa(casa) ?? COR_SEM_GRUPO)}
            onclick={() => tocarNaCarta(i, c)}
            aria-label={casa.nome}
          >
            <span class="interior">
              <span class="faixa"></span>
              <span class="foto">
                <img src="/{caminhoDaArteDaCasa(c.pos)}" alt="" draggable="false" loading="lazy" decoding="async" />
                {#if !corDaCasa(casa)}<span class="icone">{iconeCasa(casa)}</span>{/if}
                {#if posse && posse.construcoes > 0}<span class="cons">{textoConstrucoes(posse.construcoes, true)}</span>{/if}
              </span>
              <span class="nome">{nomeCurto(c.pos)}</span>
            </span>
          </button>
        {/if}
      {/each}
      </div>
    </div>
  </div>
{/if}

{#if habeasAberto}
  <div class="fundo" role="presentation" onclick={() => (habeasAberto = false)}></div>
  <div class="grande" role="dialog" aria-modal="true" aria-label="Habeas Corpus">
    <div class="folha" style:--moldura={MOLDURA_DA_CARTA} style:--cor-svg={fundoDeCor('#2fa84f')}>
      <span class="tira-g" aria-hidden="true"></span>
      <div class="painel-g">
        <h2 class="nome-g">Habeas Corpus</h2>
        <span class="icone-g">📜</span>
        <p>Saia livre da Cadeia. Guarde a carta até precisar: ela volta para o fundo do baralho depois de usada.</p>
      </div>
    </div>
    <button class="btn" onclick={() => (habeasAberto = false)}>Fechar</button>
  </div>
{/if}

<style>
  .mao { position: absolute; left: 0; right: 0; bottom: 0; z-index: 4; pointer-events: none; padding: 0 0 4px; }
  /* A faixa inteira recebe o arrasto da roda: o navegador não pode tomar o gesto para rolar. */
  .roda {
    position: relative;
    height: 114px;
    pointer-events: auto;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
  }
  /* Todas as cartas descem juntas ao guardar a mão (a roda continua girando por dentro). */
  .pilha {
    position: absolute;
    inset: 0;
    transform: translateY(calc(var(--recolher, 0) * 68px));
    transition: transform .28s cubic-bezier(.2, .9, .3, 1);
  }
  .pilha.arrastando { transition: none; }
  .roda.guardada { height: 58px; }
  /* Alça para puxar a mão: texto claro (fundos claros somem sob o "escurecer sites" do Chrome do Android). */
  .alca {
    position: absolute;
    left: 50%;
    bottom: 104px;
    transform: translateX(-50%);
    z-index: 1;
    min-height: 0;
    padding: 0 18px;
    border: 0;
    background: transparent;
    color: rgba(246, 241, 231, .75);
    font-size: 16px;
    line-height: 1;
    text-shadow: 0 1px 3px rgba(0, 0, 0, .6);
    cursor: pointer;
  }
  .carta {
    position: absolute;
    left: 50%;
    bottom: 6px;
    width: 66px;
    height: 92px;
    padding: 0;
    overflow: hidden;
    border: 0;
    border-radius: 8px;
    /* Cor sólida de reserva caso a imagem não carregue. */
    background: #1b1610 var(--moldura) center / 100% 100% no-repeat;
    color: var(--texto);
    font-weight: 800;
    font-size: 9.5px;
    line-height: 1.05;
    text-align: center;
    transform-origin: 50% 160%;
    /* As cartas das pontas ficam mais apagadas; a do centro, com cor cheia. */
    filter: brightness(var(--brilho, 1));
    box-shadow: 0 3px 8px rgba(0, 0, 0, .45);
    will-change: transform;
  }
  .carta.foco {
    box-shadow: 0 0 0 2px var(--grupo), 0 0 14px 3px color-mix(in srgb, var(--grupo) 70%, transparent), 0 10px 20px rgba(0, 0, 0, .6);
  }
  .carta:focus-visible { outline: 2px solid #f4c15a; outline-offset: 2px; }
  @media (prefers-reduced-motion: reduce) { .pilha { transition: none; } }
  /* O texto vai direto sobre o couro escuro da moldura (texto claro: o "Escurecer sites" do Chrome não o inverte). */
  .interior {
    position: absolute;
    inset: 9% 10% 8%;
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 0 0 2px;
    border-radius: 3px;
    overflow: hidden;
  }
  /* Fita da cor do grupo (imagem SVG: cor de CSS seria escurecida). */
  .faixa { flex: none; height: 5px; border-radius: 99px; background: var(--grupo) var(--cor-svg) center / 100% 100% no-repeat; }
  .foto { position: relative; flex: 1; min-height: 0; display: block; }
  .foto img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center 35%; pointer-events: none; }
  .nome { flex: none; display: block; padding: 0 2px; min-height: 2.2em; overflow-wrap: anywhere; hyphens: auto; color: #fff7e3; }
  .icone { position: absolute; left: 2px; top: 2px; font-size: 12px; line-height: 1; padding: 1px 3px; border-radius: 4px; background: rgba(20, 17, 12, .85); }
  .cons { position: absolute; right: 2px; bottom: 2px; padding: 0 3px; border-radius: 4px; background: rgba(20, 17, 12, .88); color: #fff7e3; font-size: 10px; line-height: 1.25; }
  .hipotecada { filter: grayscale(.8) brightness(var(--brilho, 1)); opacity: .65; }
  .habeas { --grupo: #2fa84f; }
  .miolo-habeas { flex: 1; display: grid; place-items: center; font-size: 26px; }

  .fundo { position: fixed; inset: 0; z-index: 60; background: rgba(8, 10, 14, .72); }
  .grande {
    position: fixed;
    z-index: 61;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    width: min(76vw, 300px);
    max-height: 88dvh;
    overflow: auto;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .folha {
    position: relative;
    background: #1b1610 var(--moldura) center / 100% 100% no-repeat;
    border-radius: 6.2%;
    aspect-ratio: 1060 / 1484;
    animation: abrir .22s ease-out;
    box-shadow: 0 10px 30px rgba(0, 0, 0, .55);
  }
  .painel-g {
    position: absolute;
    inset: 11.4% 9.6% 9.2%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 14px;
    padding: 14px;
    text-align: center;
    color: var(--texto);
  }
  .tira-g { position: absolute; top: 5.2%; left: 17%; right: 17%; height: 1.7%; border-radius: 99px; background: #2fa84f var(--cor-svg) center / 100% 100% no-repeat; }
  .painel-g p { margin: 0; font-size: 15px; color: #ece4d3; }
  .nome-g { margin: 0; font-size: 24px; line-height: 1.05; color: #fff7e3; }
  .icone-g { font-size: 56px; line-height: 1; }
  @keyframes abrir { from { opacity: 0; transform: scale(.85) translateY(30px); } }
</style>
