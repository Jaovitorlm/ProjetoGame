<script lang="ts">
  import { jogo } from '../lib/conexao.svelte';
  import { nomeJogador } from '../lib/jogadores';
  import RoletaTela from './RoletaTela.svelte';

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

{#if jogo.roleta && !jogo.modoControle && !jogo.mesa3dAtiva}
  {#key jogo.roleta.id}
    <RoletaTela
      anterior={jogo.roleta.anterior}
      resultado={jogo.roleta.resultado}
      quem={nomeJogador(jogo.publico, jogo.roleta.jogador)}
      aoTerminar={() => (jogo.roleta = null)}
    />
  {/key}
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
    background: var(--botao-sol);
    color: #fff;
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

  .fundo-carta {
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
  /* A arte é cheia, sem área em branco: o texto vai num painel escuro translúcido por cima. Texto claro sobre
     fundo escuro, porque o "Escurecer sites" do Chrome inverte texto escuro sobre fundo claro.
     A cor sólida é a reserva caso a imagem não carregue. */
  .carta {
    width: min(340px, 88vw);
    aspect-ratio: 1060 / 1484;
    background: #2e8a4a url('/arte/cartas/sorte.webp') center / cover no-repeat;
    color: var(--texto);
    border-radius: 20px;
    border: 4px solid #2fa84f;
    padding: 18px 14px 14px;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    gap: 6px;
    box-shadow: 0 20px 60px rgba(0, 0, 0, .6);
    animation: virar .45s ease-out;
    text-align: center;
  }
  .carta.reves { border-color: var(--vermelho); background: #7a2540 url('/arte/cartas/reves.webp') center / cover no-repeat; }
  .carta-tipo {
    align-self: center;
    padding: 2px 16px;
    border-radius: 999px;
    background: rgba(20, 17, 12, .92);
    border: 1px solid #7a6a47;
    color: #ffd878;
    font-family: var(--f-display);
    font-weight: 800;
    font-size: 24px;
  }
  .carta-texto {
    margin: 0;
    padding: 10px 12px;
    border-radius: 14px;
    background: rgba(20, 17, 12, .92);
    border: 1px solid #5a4e36;
    color: #fff7e3;
    font-size: 18px;
    font-weight: 700;
    line-height: 1.25;
    text-wrap: balance;
  }
  .carta-quem { align-self: center; padding: 1px 12px; border-radius: 999px; background: rgba(20, 17, 12, .92); border: 1px solid #5a4e36; font-weight: 700; font-size: 14px; color: #ece4d3; }
  .carta-toque { margin-top: 2px; font-size: 13px; color: #fff; text-shadow: 0 1px 3px #000; }


  .toasts {
    position: fixed;
    left: 50%;
    transform: translateX(-50%);
    /* No alto da tela, entre o topo e a mesa: embaixo cobria o botão de jogar. */
    top: calc(var(--seg-topo) + 30%);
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
