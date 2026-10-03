<script lang="ts">
  // Roleta das estações como cartaz animado que sobe na tela: a arte gira, desacelera, o ponteiro balança a cada
  // divisa e o resultado (já sorteado pelo servidor) aparece com o efeito da estação. Mesma lógica de setores da roda 3D.
  import { ESTACOES, type Estacao } from '@bi/shared';
  import { movimentoReduzido, tocarEfeito } from '../lib/som';
  import { URL_DA_ROLETA } from '../mesa/arteMesa';
  import { divisasCruzadas, planoDaRoleta, progressoDaRoleta } from '../mesa/roleta';

  let {
    anterior,
    resultado,
    quem,
    velocidade = 1,
    aoTerminar,
  }: {
    anterior: Estacao;
    resultado: Estacao;
    quem: string;
    /** 1 = normal; acima disso a animação acelera (botão de animações rápidas). */
    velocidade?: number;
    aoTerminar: () => void;
  } = $props();

  const VOLTAS = 3;
  const SEGUNDOS_ENTRANDO = 0.45;
  const SEGUNDOS_GIRANDO = 3.2;
  const SEGUNDOS_PARADA = 2.1;
  const SEGUNDOS_SAINDO = 0.3;
  /** A imagem (public/arte/mesa/roleta.webp) já vem girada 45 graus pelo script de conversão: o centro de cada setor fica em cima, à direita, embaixo e à esquerda. */
  const GIRO_DA_ARTE = 0;

  type Fase = 'entrando' | 'girando' | 'parada' | 'saindo';

  const est = $derived(ESTACOES[resultado]);
  const continua = $derived(resultado === anterior);

  let fase = $state<Fase>('entrando');
  let graus = $state(0);
  let balanco = $state(0);
  let quadroAtual = 0;
  /** O jogador tocou no cartaz: a saída começa no próximo quadro. */
  let saidaPedida = false;

  $effect(() => {
    const plano = planoDaRoleta(anterior, resultado, VOLTAS, (Math.random() - 0.5) * 0.7);
    const paraGraus = (rad: number) => GIRO_DA_ARTE - (rad * 180) / Math.PI;
    const reduzido = movimentoReduzido();
    const v = Math.max(velocidade, 0.5);
    graus = paraGraus(plano.anguloInicial);
    fase = 'entrando';
    let inicio = performance.now();
    let anguloAnterior = plano.anguloInicial;
    let fim = false;

    const concluir = () => {
      if (fim) return;
      fim = true;
      aoTerminar();
    };

    const quadro = (agora: number) => {
      if (saidaPedida && fase !== 'saindo') {
        fase = 'saindo';
        inicio = agora;
      }
      const s = (agora - inicio) / 1000;
      if (fase === 'entrando') {
        if (s >= SEGUNDOS_ENTRANDO / v) {
          fase = reduzido ? 'parada' : 'girando';
          if (reduzido) graus = paraGraus(plano.anguloFinal);
          inicio = agora;
        }
      } else if (fase === 'girando') {
        const t = s / (SEGUNDOS_GIRANDO / v);
        const angulo = plano.anguloInicial + (plano.anguloFinal - plano.anguloInicial) * progressoDaRoleta(t);
        graus = paraGraus(angulo);
        if (divisasCruzadas(anguloAnterior, angulo) > 0) {
          tocarEfeito('roleta_tique');
          balanco = 1;
        }
        anguloAnterior = angulo;
        balanco *= 0.86;
        if (t >= 1) {
          graus = paraGraus(plano.anguloFinal);
          balanco = 0;
          tocarEfeito('roleta_fim');
          fase = 'parada';
          inicio = agora;
        }
      } else if (fase === 'parada') {
        if (s >= SEGUNDOS_PARADA / v) {
          fase = 'saindo';
          inicio = agora;
        }
      } else if (s >= SEGUNDOS_SAINDO / v) {
        concluir();
        return;
      }
      quadroAtual = requestAnimationFrame(quadro);
    };
    quadroAtual = requestAnimationFrame(quadro);
    return () => cancelAnimationFrame(quadroAtual);
  });

  /** Tocar no cartaz resolve na hora o que falta. */
  function dispensar() {
    saidaPedida = true;
  }
</script>

<div class="roleta-tela" role="status" aria-live="polite">
  <button class="cartaz {fase}" onclick={dispensar} aria-label="Roleta das estações: {est.nome}">
    <span class="titulo">Previsão do Tempo</span>
    <span class="quem">{quem} girou a roleta</span>
    <span class="area">
      <svg class="ponteiro" viewBox="0 0 60 70" style:transform="translateX(-50%) rotate({balanco * 16}deg)" aria-hidden="true">
        <path d="M30 66 L6 8 Q30 -4 54 8 Z" fill="#e5484d" stroke="#fff3c9" stroke-width="4" stroke-linejoin="round" />
        <circle cx="30" cy="20" r="6" fill="#fff3c9" />
      </svg>
      <span class="luz" class:parou={fase === 'parada'}></span>
      <img class="roda" src={URL_DA_ROLETA} alt="" draggable="false" style:transform="rotate({graus}deg)" />
    </span>
    <span class="resultado" class:visivel={fase === 'parada' || fase === 'saindo'}>
      <span class="nome"><span aria-hidden="true">{est.emoji}</span> {est.nome}</span>
      <span class="efeito">{continua ? 'A estação continua. ' : ''}{est.efeito}</span>
    </span>
  </button>
</div>

<style>
  .roleta-tela {
    position: fixed;
    inset: 0;
    z-index: 73;
    display: grid;
    place-items: center;
    padding: 12px;
    pointer-events: none;
    background: radial-gradient(ellipse at center, rgba(5, 7, 12, .55), transparent 70%);
  }
  .cartaz {
    --ouro: #f4c15a;
    width: min(88vw, 360px);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 14px 14px 16px;
    border-radius: 26px;
    border: 3px solid var(--ouro);
    background: linear-gradient(170deg, #2a2118, #15110c);
    color: #fff7e3;
    text-align: center;
    pointer-events: auto;
    cursor: pointer;
    box-shadow: 0 0 0 5px rgba(244, 193, 90, .22), 0 24px 60px rgba(0, 0, 0, .7);
    animation: sobe .45s cubic-bezier(.2, 1.4, .4, 1);
  }
  .cartaz.saindo { animation: desce .3s ease-in forwards; }
  .titulo { font-family: var(--f-display); font-weight: 800; font-size: 24px; line-height: 1; color: var(--ouro); }
  .quem { font-size: 14px; font-weight: 700; color: #cfc7b8; }
  .area { position: relative; width: 100%; aspect-ratio: 1; margin-top: 6px; display: block; }
  /* A imagem tem cantos brancos: recortada em círculo, a roda não mostra um quadrado girando. */
  .roda { width: 100%; height: 100%; display: block; border-radius: 50%; clip-path: circle(49.4%); pointer-events: none; will-change: transform; }
  .luz { position: absolute; inset: -2%; border-radius: 50%; pointer-events: none; box-shadow: 0 0 22px 6px rgba(255, 213, 110, .4), 0 12px 18px rgba(0, 0, 0, .55); animation: pulsa 1.1s ease-in-out infinite alternate; }
  .luz.parou { animation: estoura .9s ease-out forwards; }
  .ponteiro {
    position: absolute;
    left: 50%;
    top: -10px;
    width: 14%;
    z-index: 2;
    transform-origin: 50% 12%;
    filter: drop-shadow(0 3px 4px rgba(0, 0, 0, .6));
  }
  .resultado { display: flex; flex-direction: column; gap: 3px; opacity: 0; transform: translateY(8px); transition: opacity .35s ease, transform .35s ease; min-height: 5.6em; }
  .resultado.visivel { opacity: 1; transform: none; }
  .nome { font-family: var(--f-display); font-weight: 800; font-size: 26px; line-height: 1.05; }
  .efeito { font-size: 14.5px; line-height: 1.3; color: #ece4d3; }

  @keyframes sobe { from { transform: translateY(60vh) scale(.7); opacity: 0; } }
  @keyframes desce { to { transform: translateY(60vh) scale(.8); opacity: 0; } }
  @keyframes pulsa { to { box-shadow: 0 0 30px 10px rgba(255, 213, 110, .65); } }
  @keyframes estoura { 0% { box-shadow: 0 0 20px 6px rgba(255, 240, 180, .9); transform: scale(1); } 100% { box-shadow: 0 0 0 28px rgba(255, 213, 110, 0); transform: scale(1.12); } }
  @media (prefers-reduced-motion: reduce) {
    .cartaz, .cartaz.saindo { animation: none; }
    .luz, .luz.parou { animation: none; }
  }
</style>
