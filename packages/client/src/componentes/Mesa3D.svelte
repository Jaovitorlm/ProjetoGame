<script lang="ts">
  // Monta o canvas da mesa 3D. Toda a cena fica em ../mesa/Cena (carregada sob demanda, em arquivo separado).
  import { onMount } from 'svelte';
  import { ESTACOES, type EstadoPublico, type Evento } from '@bi/shared';
  import { jogo } from '../lib/conexao.svelte';
  import { guarda } from '../lib/navegacao';
  import { opcoes } from '../lib/opcoes.svelte';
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

  const MILISSEGUNDOS_DO_AVISO = 7000;

  let canvas: HTMLCanvasElement;
  let cena = $state.raw<CenaMesa | null>(null);
  let carregando = $state(true);
  let ocupada = $state(false);
  let aproximado = $state(false);
  let casaAproximada = $state<number | null>(null);
  let aviso = $state<AvisoDeEstacao | null>(null);
  let timerDoAviso: ReturnType<typeof setTimeout> | null = null;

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
          giroAutomatico: opcoes.giroAutomatico,
          efeitosReduzidos: opcoes.efeitosReduzidos,
          cameraAutomatica: opcoes.cameraAutomatica,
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

  // As opções do menu da partida chegam à cena por aqui.
  $effect(() => cena?.definirGiroAutomatico(opcoes.giroAutomatico));
  $effect(() => cena?.definirEfeitosReduzidos(opcoes.efeitosReduzidos));
  $effect(() => cena?.definirVelocidade(opcoes.rapido ? 2 : 1));
  $effect(() => cena?.definirCameraAutomatica(opcoes.cameraAutomatica));

  // O botão voltar do aparelho desfaz o zoom antes de qualquer outra coisa.
  $effect(() => {
    if (aproximado) return guarda.adicionarCamada(() => cena?.voltarMesa());
  });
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
  .controles :global(.btn) { background: var(--vidro); min-height: 38px; }
  .controles :global(.btn.destaque) { background: var(--sol); color: var(--sol-escuro); border-color: var(--sol); }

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
