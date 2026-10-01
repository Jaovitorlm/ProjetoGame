<script lang="ts">
  // Monta o canvas da mesa 3D. Toda a cena fica em ../mesa/Cena (carregada sob demanda, em arquivo separado).
  import { onMount } from 'svelte';
  import { ESTACOES, type EstadoPublico, type Evento } from '@bi/shared';
  import { gravarLocal, jogo, lerLocal } from '../lib/conexao.svelte';
  import { definirMudo, estaMudo, movimentoReduzido } from '../lib/som';
  import type { LayoutMesa } from '../mesa/camera';
  import type { AvisoDeEstacao, CenaMesa } from '../mesa/Cena';
  import { EXTRAS_DA_ESTACAO } from '../mesa/estacoes';

  let {
    layout,
    aoTocarCasa,
    aoFalhar,
    alvoDasMoedas,
  }: {
    layout: LayoutMesa;
    /** Abre o detalhe da casa em que a mesa está aproximada. */
    aoTocarCasa?: (pos: number) => void;
    /** Chip de dinheiro do jogador local: as moedas que ele recebe voam até ele. */
    alvoDasMoedas?: () => HTMLElement | null;
    /** WebGL indisponível ou cena quebrada: quem usa mostra a grade 2D. */
    aoFalhar: (erro: unknown) => void;
  } = $props();

  const CHAVE_GIRO = 'bi.giroAutomatico';
  const CHAVE_EFEITOS = 'bi.efeitosReduzidos';
  const MILISSEGUNDOS_DO_AVISO = 7000;

  let canvas: HTMLCanvasElement;
  let cena: CenaMesa | null = null;
  let carregando = $state(true);
  let ocupada = $state(false);
  let aproximado = $state(false);
  let rapido = $state(false);
  let casaAproximada = $state<number | null>(null);
  let aviso = $state<AvisoDeEstacao | null>(null);
  let timerDoAviso: ReturnType<typeof setTimeout> | null = null;

  // Sem preferência salva, giro e efeitos seguem o sistema: desligado/reduzido com prefers-reduced-motion.
  // O jogador pode mudar de propósito e a escolha fica lembrada.
  const reduzirMovimento = movimentoReduzido();
  const preferenciaGiro = lerLocal(CHAVE_GIRO);
  const preferenciaEfeitos = lerLocal(CHAVE_EFEITOS);
  let giroAutomatico = $state(preferenciaGiro ? preferenciaGiro === 'ligado' : !reduzirMovimento);
  let efeitosReduzidos = $state(preferenciaEfeitos ? preferenciaEfeitos === 'sim' : reduzirMovimento);
  let mudo = $state(estaMudo());

  interface Lote {
    publico: EstadoPublico;
    eventos: Evento[];
  }

  onMount(() => {
    let encerrada = false;
    // Estados que chegam enquanto a cena ainda carrega ficam aqui, na ordem.
    const pendentes: Lote[] = [];
    const cancelar = jogo.assinarLotes((publico, eventos) => {
      if (cena) cena.atualizar(publico, eventos);
      else pendentes.push({ publico, eventos });
    });

    void (async () => {
      try {
        const { CenaMesa } = await import('../mesa/Cena');
        const nova = await CenaMesa.criar({
          canvas,
          layout,
          giroAutomatico,
          efeitosReduzidos,
          jogadorLocal: () => jogo.meuId,
          alvoDasMoedas,
          aoMudarZoom: (z, casa) => {
            aproximado = z;
            casaAproximada = casa;
          },
          aoOcupar: (o) => (ocupada = o),
          aoEstacao: mostrarAviso,
          // Um passo de animação que falha não derruba a partida, mas o erro não pode sumir.
          aoErro: (erro) => queueMicrotask(() => { throw erro; }),
        });
        if (encerrada) {
          nova.dispose();
          return;
        }
        cena = nova;
        carregando = false;
        jogo.mesa3dAtiva = true;
        if (pendentes.length) for (const l of pendentes.splice(0)) nova.atualizar(l.publico, l.eventos);
        else if (jogo.publico) nova.atualizar(jogo.publico, []);
      } catch (erro) {
        if (!encerrada) aoFalhar(erro);
      }
    })();

    return () => {
      encerrada = true;
      cancelar();
      if (timerDoAviso) clearTimeout(timerDoAviso);
      jogo.mesa3dAtiva = false;
      cena?.dispose();
      cena = null;
    };
  });

  function mostrarAviso(novo: AvisoDeEstacao) {
    aviso = novo;
    if (timerDoAviso) clearTimeout(timerDoAviso);
    timerDoAviso = setTimeout(() => (aviso = null), MILISSEGUNDOS_DO_AVISO);
  }

  function alternarGiro() {
    giroAutomatico = !giroAutomatico;
    gravarLocal(CHAVE_GIRO, giroAutomatico ? 'ligado' : 'desligado');
    cena?.definirGiroAutomatico(giroAutomatico);
  }

  function alternarEfeitos() {
    efeitosReduzidos = !efeitosReduzidos;
    gravarLocal(CHAVE_EFEITOS, efeitosReduzidos ? 'sim' : 'nao');
    cena?.definirEfeitosReduzidos(efeitosReduzidos);
  }

  function alternarSom() {
    mudo = !mudo;
    definirMudo(mudo);
  }

  function alternarVelocidade() {
    rapido = !rapido;
    cena?.definirVelocidade(rapido ? 2 : 1);
  }
</script>

<div class="mesa" class:tela={layout === 'tela'}>
  <canvas bind:this={canvas} aria-label="Tabuleiro 3D de Uberlândia"></canvas>
  {#if carregando}<p class="carregando">Montando a mesa...</p>{/if}

  {#if aviso}
    {@const est = ESTACOES[aviso.resultado]}
    <div class="aviso-estacao" role="status">
      <b>
        {#if aviso.resultado === aviso.anterior}A roleta parou em {est.emoji} {est.nome}: a estação continua.
        {:else}Mudou o tempo! {est.emoji} {est.nome}{/if}
      </b>
      <span>{est.efeito}</span>
      <small>{EXTRAS_DA_ESTACAO[aviso.resultado].alerta}</small>
    </div>
  {/if}

  <div class="controles">
    {#if ocupada}
      <button class="btn pequeno destaque" onclick={() => cena?.pular()}>⏭ Pular animação</button>
    {/if}
    {#if layout === 'pov' && aproximado}
      <button class="btn pequeno destaque" onclick={() => cena?.voltarMesa()}>↩ Voltar à mesa</button>
      {#if casaAproximada !== null}
        <button class="btn pequeno" onclick={() => aoTocarCasa?.(casaAproximada!)}>🔎 Detalhes da casa</button>
      {/if}
    {/if}
    <div class="icones">
      <button class="btn pequeno" aria-pressed={rapido} aria-label="Animações rápidas" title="Animações rápidas" onclick={alternarVelocidade}>⏩</button>
      {#if layout === 'pov'}
        <button class="btn pequeno" aria-pressed={giroAutomatico} aria-label="Giro automático da mesa" title="Giro automático da mesa" onclick={alternarGiro}>🔄</button>
      {/if}
      <button class="btn pequeno" aria-pressed={!efeitosReduzidos} aria-label="Efeitos de clima" title="Efeitos de clima (desligue para economizar bateria)" onclick={alternarEfeitos}>✨</button>
      <button class="btn pequeno" aria-pressed={!mudo} aria-label="Som" title="Som" onclick={alternarSom}>{mudo ? '🔇' : '🔊'}</button>
    </div>
  </div>
</div>

<style>
  .mesa { position: absolute; inset: 0; overflow: hidden; border-radius: inherit; }
  canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; }
  .tela canvas { touch-action: auto; }
  .carregando { position: absolute; inset: 0; display: grid; place-items: center; margin: 0; color: var(--texto-suave); font-family: var(--f-display); font-size: 20px; }
  .controles {
    position: absolute;
    top: 8px;
    right: calc(var(--seg-dir) + 8px);
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 6px;
    z-index: 5;
  }
  .icones { display: flex; gap: 6px; }
  .controles :global(.btn) { background: var(--vidro); min-height: 38px; }
  .controles :global(.btn.destaque) { background: var(--sol); color: var(--sol-escuro); border-color: var(--sol); }
  .controles :global(.btn[aria-pressed='true']) { border-color: var(--sol); }
  .icones :global(.btn) { min-width: 44px; padding: 4px 8px; font-size: 18px; }

  .aviso-estacao {
    position: absolute;
    left: 50%;
    bottom: 150px;
    transform: translateX(-50%);
    width: min(92%, 520px);
    display: flex;
    flex-direction: column;
    gap: 3px;
    padding: 10px 14px;
    border-radius: 16px;
    background: rgba(16, 18, 24, .9);
    border: 2px solid var(--sol);
    text-align: center;
    pointer-events: none;
    z-index: 6;
    animation: entrar .35s ease-out;
  }
  .aviso-estacao b { font-family: var(--f-display); font-size: 21px; line-height: 1.1; color: var(--sol); }
  .aviso-estacao span { font-size: 14.5px; }
  .aviso-estacao small { font-size: 13px; color: var(--texto-suave); }
  .tela .aviso-estacao { bottom: 4%; }
  @keyframes entrar { from { opacity: 0; transform: translate(-50%, 16px); } }
  @media (prefers-reduced-motion: reduce) { .aviso-estacao { animation: none; } }
</style>
