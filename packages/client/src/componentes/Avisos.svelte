<script lang="ts">
  import { ESTACOES, LISTA_ESTACOES, type Estacao } from '@bi/shared';
  import { jogo } from '../lib/conexao.svelte';
  import { nomeJogador } from '../lib/jogadores';
  import { movimentoReduzido } from '../lib/som';

  // Roleta das estações: gira e desacelera até o resultado já sorteado pelo servidor.
  let mostrandoRoleta = $state(false);
  let estacaoRoleta = $state<Estacao>('seco');
  let parou = $state(false);
  let timers: ReturnType<typeof setTimeout>[] = [];

  function limparTimers() {
    for (const t of timers) clearTimeout(t);
    timers = [];
  }

  $effect(() => {
    const r = jogo.roleta;
    if (!r) return;
    limparTimers();
    mostrandoRoleta = true;
    parou = false;
    if (movimentoReduzido()) {
      estacaoRoleta = r.resultado;
      parou = true;
    } else {
      const alvo = LISTA_ESTACOES.indexOf(r.resultado);
      const inicio = LISTA_ESTACOES.indexOf(r.anterior);
      const passos = 12 + ((alvo - inicio + 4) % 4);
      let t = 0;
      for (let i = 1; i <= passos; i++) {
        t += 60 + i * i * 2.2;
        const idx = (inicio + i) % 4;
        const final = i === passos;
        timers.push(
          setTimeout(() => {
            estacaoRoleta = LISTA_ESTACOES[idx];
            if (final) parou = true;
          }, t),
        );
      }
      estacaoRoleta = r.anterior;
      timers.push(setTimeout(() => (mostrandoRoleta = false), t + 2600));
      return limparTimers;
    }
    timers.push(setTimeout(() => (mostrandoRoleta = false), 3000));
    return limparTimers;
  });

  function fecharRoleta() {
    limparTimers();
    mostrandoRoleta = false;
  }

  const mostrarCarta = $derived.by(() => {
    const c = jogo.cartaAberta;
    if (!c) return false;
    if (jogo.tipo === 'tela') return true;
    // Com tela principal, o celular só mostra a carta grande se for a minha.
    return !jogo.sala?.telaPrincipalAtiva || c.jogador === jogo.meuId;
  });

  const mostrarReconectando = $derived(jogo.jaConectou && !jogo.conectado && !jogo.demo && !jogo.derrubado);

  function sairDaSala() {
    void jogo.sairSala();
  }
</script>

{#if mostrarReconectando}
  <div class="reconectando" role="status">
    <span class="ponto"></span> Reconectando...
  </div>
{/if}

{#if jogo.derrubado}
  <div class="fundo-derrubado" role="alertdialog" aria-label="Conexão encerrada">
    <div class="derrubado">
      <div class="grande">📱</div>
      <h2>Você entrou por outro aparelho</h2>
      <p>Esta tela foi desconectada porque o mesmo jogador abriu o jogo em outro lugar.</p>
      <button class="btn primario" onclick={() => jogo.jogarAqui()}>Jogar neste aparelho</button>
    </div>
  </div>
{/if}

{#if jogo.falhaRetomar && !jogo.derrubado}
  {@const f = jogo.falhaRetomar}
  <div class="fundo-derrubado" role="alertdialog" aria-label="Não deu para voltar à sala">
    <div class="derrubado">
      <div class="grande">🔌</div>
      <h2>Não deu para voltar à sala {f.sala}</h2>
      <p>O servidor respondeu: {f.erro}</p>
      <button class="btn primario" onclick={() => jogo.tentarRetomar()}>Tentar de novo</button>
      <button class="btn perigo fantasma" onclick={sairDaSala}>Sair desta sala</button>
    </div>
  </div>
{/if}

{#if jogo.faixaSuaVez}
  {#key jogo.suaVez}
    <div class="pisca" aria-hidden="true"></div>
    <div class="faixa-vez" role="alert">
      <span>👉</span> Sua vez! <span>🎲</span>
    </div>
  {/key}
{/if}

{#if mostrarCarta && jogo.cartaAberta}
  {@const c = jogo.cartaAberta}
  <button class="fundo-carta" onclick={() => (jogo.cartaAberta = null)} aria-label="Fechar carta">
    <div class="carta" class:reves={c.carta.tipo === 'reves'}>
      <div class="carta-tipo">{c.carta.tipo === 'sorte' ? '🍀 Sorte' : '⚡ Revés'}</div>
      <p class="carta-texto">{c.carta.texto}</p>
      <div class="carta-quem">para {nomeJogador(jogo.publico, c.jogador)}</div>
      <div class="carta-toque">toque para fechar</div>
    </div>
  </button>
{/if}

{#if mostrandoRoleta && jogo.roleta && !jogo.modoControle && !jogo.mesa3dAtiva}
  {@const est = ESTACOES[estacaoRoleta]}
  <button class="fundo-roleta" onclick={fecharRoleta} aria-label="Fechar roleta">
    <div class="roleta" class:parou>
      <div class="roleta-titulo">🎡 Previsão do Tempo</div>
      <div class="roleta-emoji">{est.emoji}</div>
      <div class="roleta-nome">{est.nome}</div>
      {#if parou}
        <p class="roleta-efeito">
          {#if jogo.roleta.resultado === jogo.roleta.anterior}A estação continua. {/if}{est.efeito}
        </p>
      {:else}
        <p class="roleta-efeito">{nomeJogador(jogo.publico, jogo.roleta.jogador)} girou a roleta...</p>
      {/if}
    </div>
  </button>
{/if}

<div class="toasts" aria-live="polite">
  {#each jogo.toasts as t (t.id)}
    <div class="toast {t.tipo}">{t.texto}</div>
  {/each}
</div>

<style>
  .reconectando {
    position: fixed;
    top: calc(var(--seg-topo) + 6px);
    left: 50%;
    transform: translateX(-50%);
    z-index: 90;
    background: #5a1f22;
    color: #ffd9d9;
    border: 1px solid #a33;
    border-radius: 999px;
    padding: 4px 12px;
    font-size: 13px;
    font-weight: 700;
    display: flex;
    gap: 6px;
    align-items: center;
  }
  .ponto { width: 8px; height: 8px; border-radius: 50%; background: #ff6b6b; animation: piscar 1s infinite; }

  .pisca {
    position: fixed;
    inset: 0;
    z-index: 70;
    pointer-events: none;
    border: 6px solid var(--sol);
    box-shadow: inset 0 0 60px rgba(244, 168, 58, .55);
    animation: pisca 0.55s ease-in-out 4 alternate;
  }
  .faixa-vez {
    position: fixed;
    left: 0;
    right: 0;
    top: 38%;
    z-index: 71;
    pointer-events: none;
    background: var(--sol);
    color: var(--sol-escuro);
    font-family: var(--f-display);
    font-weight: 800;
    font-size: 44px;
    text-align: center;
    padding: 14px 0 8px;
    box-shadow: 0 10px 40px rgba(0, 0, 0, .5);
    animation: entrar .35s cubic-bezier(.2, 1.4, .4, 1);
  }

  .fundo-derrubado {
    position: fixed;
    inset: 0;
    z-index: 85;
    background: rgba(5, 7, 12, .9);
    display: grid;
    place-items: center;
    padding: 20px;
  }
  .derrubado {
    max-width: 360px;
    text-align: center;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .derrubado .grande { font-size: 60px; }
  .derrubado h2 { font-size: 26px; }
  .derrubado p { margin: 0; color: var(--texto-suave); }

  .fundo-carta, .fundo-roleta {
    position: fixed;
    inset: 0;
    z-index: 80;
    background: rgba(5, 7, 12, .72);
    border: 0;
    padding: 20px;
    display: grid;
    place-items: center;
    -webkit-backdrop-filter: blur(3px);
    backdrop-filter: blur(3px);
  }
  .carta {
    width: min(340px, 88vw);
    min-height: 380px;
    background: var(--papel);
    color: var(--tinta);
    border-radius: 20px;
    border: 6px solid #2fa84f;
    padding: 22px 20px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    box-shadow: 0 20px 60px rgba(0, 0, 0, .6);
    animation: virar .45s ease-out;
    text-align: center;
  }
  .carta.reves { border-color: var(--vermelho); }
  .carta-tipo { font-family: var(--f-display); font-weight: 800; font-size: 34px; }
  .carta-texto { font-size: 22px; font-weight: 700; line-height: 1.25; margin: auto 0; text-wrap: balance; }
  .carta-quem { font-weight: 700; color: #5d574c; }
  .carta-toque { font-size: 13px; color: #8a8375; }

  .roleta {
    width: min(360px, 90vw);
    background: var(--vidro);
    border: 3px solid var(--sol);
    border-radius: 24px;
    padding: 20px;
    text-align: center;
    color: var(--texto);
  }
  .roleta.parou { animation: pulo .4s ease-out; }
  .roleta-titulo { font-family: var(--f-display); font-weight: 800; font-size: 20px; color: var(--sol); }
  .roleta-emoji { font-size: 84px; line-height: 1.1; margin: 8px 0; }
  .roleta-nome { font-family: var(--f-display); font-weight: 800; font-size: 30px; line-height: 1.05; }
  .roleta-efeito { font-size: 17px; color: var(--texto-suave); margin: 10px 0 0; min-height: 3em; }

  .toasts {
    position: fixed;
    left: 50%;
    transform: translateX(-50%);
    bottom: calc(var(--seg-baixo) + 150px);
    z-index: 95;
    display: flex;
    flex-direction: column;
    gap: 8px;
    width: min(92vw, 420px);
    pointer-events: none;
  }
  .toast {
    background: #2b3247;
    border: 1px solid var(--vidro-borda);
    border-radius: 14px;
    padding: 10px 14px;
    font-weight: 600;
    box-shadow: 0 8px 24px rgba(0, 0, 0, .4);
    animation: entrar .25s ease-out;
  }
  .toast.erro { background: #5a1f22; border-color: #c0392b; color: #ffe1e1; }
  .toast.ok { background: #14422b; border-color: #2fbf71; }

  @keyframes piscar { 50% { opacity: .2; } }
  @keyframes pisca { from { opacity: 0; } to { opacity: 1; } }
  @keyframes entrar { from { transform: translateY(16px) scale(.96); opacity: 0; } }
  @keyframes virar { from { transform: rotateY(80deg) scale(.8); opacity: 0; } }
  @keyframes pulo { 40% { transform: scale(1.08); } }
</style>
