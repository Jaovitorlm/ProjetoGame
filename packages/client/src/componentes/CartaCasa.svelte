<script lang="ts">
  // Carta de uma casa com virada 3D: a frente mostra a ilustração, o verso o detalhamento.
  // A carta nasce escura, com texto claro, e a moldura, a faixa e o dourado são imagens SVG (lib/moldura.ts): o
  // "Escurecer sites" do Chrome inverte texto escuro e escurece cores de fundo e de borda de CSS, mas não mexe nisso.
  import { MediaQuery } from 'svelte/reactivity';
  import { TABULEIRO, calcularAluguel, colegasDaCasa, ehCompravel, formatarReais, seloEstacao, somaDados } from '@bi/shared';
  import { jogo } from '../lib/conexao.svelte';
  import { COR_SEM_GRUPO, rotuloDaFaixa, subtituloDaCasa } from '../lib/cartaCasa';
  import { corDaCasa, iconeCasa, nomeCurto, textoConstrucoes, NIVEIS_CONSTRUCAO } from '../lib/tabuleiro';
  import { anguloAoSoltar, grausDoArrasto, mostraOVerso } from '../lib/virada';
  import { MOLDURA_DA_CARTA, MOLDURA_DA_FOTO, SELO_DO_PRECO, fundoDeCor, fundoDePonto } from '../lib/moldura';
  import { caminhoDaArteDaCasa } from '../mesa/arteCasas';
  import { infoDoPeao } from '../lib/peoes.svelte';

  let { pos }: { pos: number } = $props();

  const CHAVE_DICA = 'bi:carta-virada';

  const pub = $derived(jogo.publico!);
  const casa = $derived(TABULEIRO[pos]);
  const posse = $derived(pub.posses[pos]);
  const dono = $derived(posse?.dono ? pub.jogadores.find((j) => j.id === posse.dono) : null);
  const selo = $derived(seloEstacao(pub, pos));
  const compravel = $derived(ehCompravel(casa));
  const aluguel = $derived(compravel && posse?.dono ? calcularAluguel(pub, pos, somaDados(pub)) : null);
  const quemEsta = $derived(pub.jogadores.filter((j) => j.pos === pos && !j.falido));
  const cor = $derived(corDaCasa(casa) ?? COR_SEM_GRUPO);
  /** As outras casas do grupo, com o dono de cada uma: ajuda a decidir compra, troca e construção. */
  const colegas = $derived(
    colegasDaCasa(pos).map((p) => {
      const dono = pub.posses[p]?.dono ? pub.jogadores.find((j) => j.id === pub.posses[p].dono) : undefined;
      return { pos: p, nome: nomeCurto(p), dono, construcoes: pub.posses[p]?.construcoes ?? 0 };
    }),
  );

  const reduzido = new MediaQuery('prefers-reduced-motion: reduce');
  let falhouEm = $state<number | null>(null);
  const semFoto = $derived(falhouEm === pos);

  function dicaJaVista(): boolean {
    try {
      return localStorage.getItem(CHAVE_DICA) === '1';
    } catch {
      return false;
    }
  }
  let dicaVista = $state(dicaJaVista());

  function lembrarDica() {
    if (dicaVista) return;
    dicaVista = true;
    try {
      localStorage.setItem(CHAVE_DICA, '1');
    } catch { /* sem armazenamento, a dica só volta na próxima carta */ }
  }

  /** Ângulo de repouso (múltiplo de 180) e, durante o arrasto, quantos graus a mais o dedo já girou. */
  let angulo = $state(0);
  let graus = $state(0);
  let arrastando = $state(false);
  let largura = $state(280);
  const virada = $derived(mostraOVerso(angulo));

  type Toque = { id: number; x0: number; y0: number; ativo: boolean; ultimoX: number; ultimoT: number; velocidade: number };
  let toque: Toque | null = null;

  function virar() {
    angulo += 180;
    lembrarDica();
  }

  function aoPressionar(e: PointerEvent) {
    if (reduzido.current || !e.isPrimary || (e.target instanceof Element && e.target.closest('button'))) return;
    toque = { id: e.pointerId, x0: e.clientX, y0: e.clientY, ativo: false, ultimoX: e.clientX, ultimoT: e.timeStamp, velocidade: 0 };
  }

  function aoMover(e: PointerEvent) {
    if (!toque || e.pointerId !== toque.id) return;
    const dx = e.clientX - toque.x0;
    if (!toque.ativo) {
      // Só vira quando o gesto é claramente horizontal; o resto fica livre para rolar a folha.
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - toque.y0) * 1.2) return;
      toque.ativo = true;
      arrastando = true;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    const dt = e.timeStamp - toque.ultimoT;
    if (dt > 0) toque.velocidade = 0.6 * ((e.clientX - toque.ultimoX) / dt) + 0.4 * toque.velocidade;
    toque.ultimoX = e.clientX;
    toque.ultimoT = e.timeStamp;
    graus = grausDoArrasto(dx, largura);
  }

  function aoSoltar(e: PointerEvent) {
    if (!toque || e.pointerId !== toque.id) return;
    if (toque.ativo) {
      const novo = anguloAoSoltar(angulo, graus, e.type === 'pointercancel' ? 0 : toque.velocidade, largura);
      if (novo !== angulo) lembrarDica();
      angulo = novo;
    }
    graus = 0;
    arrastando = false;
    toque = null;
  }
</script>

<div
  class="carta"
  class:reduzido={reduzido.current}
  class:virada
  style:--grupo={cor}
  style:--moldura={MOLDURA_DA_CARTA}
  style:--moldura-foto={MOLDURA_DA_FOTO}
  style:--selo={SELO_DO_PRECO}
  style:--cor-svg={fundoDeCor(cor)}
  style:--ponto-svg={fundoDePonto(cor)}
  bind:clientWidth={largura}
  onpointerdown={aoPressionar}
  onpointermove={aoMover}
  onpointerup={aoSoltar}
  onpointercancel={aoSoltar}
  role="group"
  aria-label="Carta de {casa.nome}"
>
  <div class="giro" class:arrastando style:transform="rotateY({angulo + graus}deg)">
    <!-- FRENTE -->
    <div class="face frente" aria-hidden={virada} inert={virada}>
      <span class="tira" aria-hidden="true"></span>
      <div class="miolo">
        <h3 class="nome">{casa.nome}</h3>
        <p class="faixa"><span class="ponto"></span>{rotuloDaFaixa(casa)}</p>
        <div class="area-foto">
          <div class="foto" class:apagada={posse?.hipotecada}>
            {#if semFoto}
              <div class="reserva" aria-hidden="true">{iconeCasa(casa) || '🏘️'}</div>
            {:else}
              <img src="/{caminhoDaArteDaCasa(pos)}" alt="" draggable="false" onerror={() => (falhouEm = pos)} />
            {/if}
          </div>
          <span class="fio" aria-hidden="true"></span>
          {#if posse && posse.construcoes > 0}<span class="etiqueta cons">{textoConstrucoes(posse.construcoes)}</span>{/if}
          <button class="virar" onclick={virar} aria-label="Virar a carta para ver os detalhes">↻</button>
          {#if !dicaVista}<span class="dica">arraste para o lado para virar</span>{/if}
          {#if subtituloDaCasa(casa)}<span class="preco">{subtituloDaCasa(casa)}</span>{/if}
        </div>
        <div class="rodape">
          {#if posse?.hipotecada}<span class="etiqueta hipo">Hipotecada</span>{/if}
          {#if dono}
            <span class="etiqueta dono">{infoDoPeao(dono.peao).emoji} Dono: {dono.nome}</span>
          {:else if compravel}
            <span class="etiqueta livre">Sem dono</span>
          {/if}
        </div>
        {#if colegas.length}
          <div class="colegas" role="group" aria-label="Outras casas do grupo e seus donos">
            {#each colegas as k (k.pos)}
              <span class="colega" class:livre={!k.dono} title={k.dono ? `${k.nome}: ${k.dono.nome}` : `${k.nome}: sem dono`}>
                <span class="c-nome">{k.nome}</span>
                <span class="c-dono" aria-hidden="true">{k.dono ? infoDoPeao(k.dono.peao).emoji : '·'}</span>
              </span>
            {/each}
          </div>
        {/if}
      </div>
    </div>

    <!-- VERSO -->
    <div class="face verso" aria-hidden={!virada} inert={!virada}>
      <span class="tira" aria-hidden="true"></span>
      <div class="miolo">
        <header class="cabeca">
          <h3 class="nome pequeno">{casa.nome}</h3>
          <button class="virar fixo" onclick={virar} aria-label="Virar a carta de volta para a ilustração">↻</button>
        </header>
        <p class="faixa"><span class="ponto"></span>{rotuloDaFaixa(casa)}</p>

        {#if casa.alugueis}
          <table class="alugueis">
            <caption>Aluguel</caption>
            <tbody>
              {#each casa.alugueis as v, i (i)}
                <tr class:atual={!!posse?.dono && posse.construcoes === i}>
                  <td>{NIVEIS_CONSTRUCAO[i]}</td>
                  <td>{formatarReais(v)}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        {:else if casa.tipo === 'transporte'}
          <p class="regra">Aluguel: R$ 50 com 1 companhia de transporte, R$ 100 com 2, R$ 200 com as 3.</p>
        {:else if casa.tipo === 'servico'}
          <p class="regra">Aluguel: 4x a soma dos dados com 1 companhia de serviço, 10x com 2, 20x com 3, 40x com as 4.</p>
        {:else}
          {#if casa.texto}<p class="regra">{casa.texto}</p>{/if}
          {#if casa.valor}
            <p class="regra forte">{casa.tipo === 'imposto' ? 'Pague' : 'Receba'} {formatarReais(casa.valor)}</p>
          {/if}
        {/if}

        {#if compravel}
          <dl class="fatos">
            {#if casa.construcao}<div><dt>Cada casa</dt><dd>{formatarReais(casa.construcao)}</dd></div>{/if}
            <div><dt>Hipoteca</dt><dd>{formatarReais(casa.hipoteca ?? 0)}</dd></div>
            {#if aluguel !== null}
              <div class="agora"><dt>Aluguel agora</dt><dd>{formatarReais(aluguel)}</dd></div>
            {/if}
          </dl>
        {/if}
        {#if colegas.length}
          <div class="colegas verso-colegas">
            <span class="titulo-colegas">Do mesmo grupo</span>
            {#each colegas as k (k.pos)}
              <span class="colega" class:livre={!k.dono}>
                <span class="c-nome">{k.nome}</span>
                <span class="c-dono">{k.dono ? `${infoDoPeao(k.dono.peao).emoji} ${k.dono.nome}` : 'sem dono'}{k.construcoes ? ` ${textoConstrucoes(k.construcoes, true)}` : ''}</span>
              </span>
            {/each}
          </div>
        {/if}
        {#if selo}<p class="estacao">Estação: <b>{selo}</b></p>{/if}
        {#if quemEsta.length}
          <p class="quem">Aqui: {quemEsta.map((j) => `${infoDoPeao(j.peao).emoji} ${j.nome}`).join(', ')}</p>
        {/if}
      </div>
    </div>
  </div>
</div>

<style>
  .carta {
    --ouro: #f4c15a;
    --creme: #fff7e3;
    container-type: inline-size;
    width: 100%;
    aspect-ratio: 1060 / 1484;
    perspective: 1100px;
    /* O gesto horizontal é da carta; o vertical continua rolando a folha. */
    touch-action: pan-y;
    user-select: none;
    -webkit-user-select: none;
    color: var(--texto);
  }
  .giro {
    position: relative;
    width: 100%;
    height: 100%;
    transform-style: preserve-3d;
    transition: transform .55s cubic-bezier(.2, .9, .3, 1.15);
  }
  .giro.arrastando { transition: none; }
  .face {
    position: absolute;
    inset: 0;
    backface-visibility: hidden;
    -webkit-backface-visibility: hidden;
    border-radius: 6.2cqw;
    /* Cor sólida de reserva caso a imagem não carregue. */
    background: #1b1610 var(--moldura) center / 100% 100% no-repeat;
    filter: drop-shadow(0 1.6cqw 3cqw rgba(0, 0, 0, .55));
  }
  .verso { transform: rotateY(180deg); }
  /* Fita da cor do grupo no alto, entre os enfeites dos cantos: é uma imagem, então o navegador não a escurece. */
  .tira {
    position: absolute;
    top: 7.4cqw;
    left: 17cqw;
    right: 17cqw;
    height: 2.4cqw;
    border-radius: 99px;
    background: var(--grupo) var(--cor-svg) center / 100% 100% no-repeat;
  }
  .miolo {
    position: absolute;
    inset: 11.4cqw 9.6cqw 9.2cqw;
    display: flex;
    flex-direction: column;
    gap: 2.2cqw;
    min-height: 0;
  }
  .nome {
    margin: 0;
    font-family: var(--f-display);
    font-weight: 800;
    font-size: 7.4cqw;
    line-height: 1.02;
    text-align: center;
    text-wrap: balance;
    color: var(--creme);
    text-shadow: 0 .4cqw 1cqw rgba(0, 0, 0, .6);
  }
  .nome.pequeno { font-size: 6cqw; text-align: left; flex: 1; min-width: 0; }
  .faixa {
    margin: 0;
    align-self: center;
    display: inline-flex;
    align-items: center;
    gap: 1.8cqw;
    padding: .7cqw 3.4cqw .7cqw 2cqw;
    border-radius: 99px;
    background: #262016;
    border: 1px solid #5a4e36;
    font-size: 3.5cqw;
    font-weight: 800;
    letter-spacing: .04em;
    text-transform: uppercase;
    color: #f6f1e7;
  }
  .ponto { width: 3.6cqw; height: 3.6cqw; border-radius: 50%; background: var(--grupo) var(--ponto-svg) center / 100% 100% no-repeat; }

  .area-foto { position: relative; flex: 1; min-height: 0; }
  .foto {
    position: absolute;
    inset: 0;
    border-radius: 3cqw;
    overflow: hidden;
    background: #2d281d;
  }
  .foto img { width: 100%; height: 100%; object-fit: cover; object-position: center 35%; display: block; pointer-events: none; }
  .foto.apagada { filter: grayscale(.85) brightness(.75); }
  .reserva { width: 100%; height: 100%; display: grid; place-items: center; font-size: 22cqw; background: color-mix(in srgb, var(--grupo) 55%, #1d1a14); }
  /* Fio dourado em volta da foto. */
  .fio { position: absolute; inset: -.6cqw; border-radius: 3.4cqw; background: var(--moldura-foto) center / 100% 100% no-repeat; pointer-events: none; }

  .preco {
    position: absolute;
    left: 50%;
    bottom: -4.4cqw;
    transform: translateX(-50%);
    max-width: 92%;
    padding: 1.6cqw 6cqw;
    border-radius: 99px;
    background: #17120c var(--selo) center / 100% 100% no-repeat;
    font-family: var(--f-display);
    font-weight: 800;
    font-size: 6.2cqw;
    line-height: 1;
    white-space: nowrap;
    text-align: center;
    color: var(--ouro);
    text-shadow: 0 .3cqw .8cqw rgba(0, 0, 0, .7);
  }

  .etiqueta {
    padding: .7cqw 2.6cqw;
    border-radius: 99px;
    background: rgba(20, 17, 12, .92);
    border: 1px solid #5a4e36;
    color: var(--creme);
    font-size: 3.6cqw;
    font-weight: 800;
    line-height: 1.25;
    white-space: nowrap;
  }
  .etiqueta.cons { position: absolute; left: 2cqw; top: 2cqw; font-size: 4.4cqw; }
  .etiqueta.hipo { background: #5a1f22; border-color: #c0392b; color: #ffe1e1; }
  .etiqueta.dono { border-color: #c9a64d; }
  .etiqueta.livre { color: #cfc7b8; }

  .colegas { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 1.4cqw 1.8cqw; }
  .colega {
    display: inline-flex;
    align-items: center;
    gap: 1.2cqw;
    padding: .5cqw 2cqw;
    border-radius: 99px;
    background: #262016;
    border: 1px solid #5a4e36;
    font-size: 3cqw;
    font-weight: 700;
    line-height: 1.2;
    color: var(--creme);
    white-space: nowrap;
  }
  .colega.livre { color: #cfc7b8; border-style: dashed; }
  .c-dono { font-size: 3.4cqw; }
  .verso-colegas { justify-content: flex-start; }
  .titulo-colegas { width: 100%; font-size: 3cqw; font-weight: 800; letter-spacing: .05em; text-transform: uppercase; color: #cfc7b8; }
  .rodape { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 1.6cqw 2.4cqw; min-height: 8cqw; padding-top: 4cqw; }

  .virar {
    position: absolute;
    top: 2cqw;
    right: 2cqw;
    width: 9cqw;
    height: 9cqw;
    min-height: 0;
    padding: 0;
    border-radius: 50%;
    border: 1px solid #7a6a47;
    background: rgba(20, 17, 12, .92);
    color: var(--ouro);
    font-size: 5.6cqw;
    line-height: 1;
    display: grid;
    place-items: center;
    cursor: pointer;
  }
  .virar.fixo { position: static; flex: none; }
  .virar:focus-visible { outline: 2px solid var(--ouro); outline-offset: 2px; }
  .dica {
    position: absolute;
    left: 50%;
    top: 2cqw;
    transform: translateX(-50%);
    padding: .8cqw 3cqw;
    border-radius: 99px;
    background: rgba(20, 17, 12, .92);
    border: 1px solid #5a4e36;
    color: var(--creme);
    font-size: 3.2cqw;
    font-weight: 700;
    white-space: nowrap;
    pointer-events: none;
    animation: dica 2.4s ease-in-out infinite;
  }

  .cabeca { display: flex; align-items: center; gap: 2cqw; }
  .alugueis { width: 100%; border-collapse: collapse; font-size: 4.4cqw; }
  .alugueis caption { text-align: left; font-size: 3.4cqw; font-weight: 800; letter-spacing: .05em; text-transform: uppercase; color: #cfc7b8; padding-bottom: .8cqw; }
  .alugueis td { padding: 1.1cqw 2cqw; border-bottom: 1px solid #3d3626; color: #f6f1e7; }
  .alugueis td:last-child { text-align: right; font-weight: 800; font-variant-numeric: tabular-nums; }
  .alugueis tr.atual td { background: #4a3d14; color: #ffd878; border-color: #8a6f1c; font-weight: 800; }
  .regra { margin: 0; font-size: 4.2cqw; line-height: 1.3; color: #ece4d3; }
  .regra.forte { font-family: var(--f-display); font-weight: 800; font-size: 6.4cqw; color: var(--ouro); }
  .fatos { margin: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 1.6cqw; margin-top: auto; }
  .fatos div { background: #2d281d; border-radius: 2cqw; padding: 1.2cqw 2.2cqw; }
  .fatos .agora { grid-column: 1 / -1; background: #4a3d14; }
  dt { font-size: 3cqw; font-weight: 800; letter-spacing: .04em; text-transform: uppercase; color: #cfc7b8; }
  dd { margin: 0; font-size: 4.6cqw; font-weight: 800; color: var(--creme); font-variant-numeric: tabular-nums; }
  .agora dd { color: #ffd878; }
  .estacao, .quem { margin: 0; font-size: 3.8cqw; color: #ece4d3; }
  .estacao b { color: #ffd878; }

  /* Sem movimento: a carta não gira, uma face some e a outra aparece. */
  .carta.reduzido .giro { transform: none !important; transition: none; }
  .carta.reduzido .face { backface-visibility: visible; -webkit-backface-visibility: visible; transition: opacity .2s linear; }
  .carta.reduzido .verso { transform: none; opacity: 0; }
  .carta.reduzido.virada .verso { opacity: 1; }
  .carta.reduzido.virada .frente { opacity: 0; }
  @keyframes dica { 50% { opacity: .55; } }
  @media (prefers-reduced-motion: reduce) { .dica { animation: none; } }
</style>
