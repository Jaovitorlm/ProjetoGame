<script lang="ts">
  // Tela principal (PC, notebook, TV): só estado público, sem botões de jogo.
  // Com `assistir`, é o admin assistindo: a mesma tela, mas sem virar tela principal (os celulares continuam com a mesa).
  import { ESTACOES, type ResumoSala } from '@bi/shared';
  import { jogo } from '../lib/conexao.svelte';
  import { casaEmDestaque } from '../lib/tabuleiro';
  import Centro from './Centro.svelte';
  import Fim from './Fim.svelte';
  import Mesa3D from './Mesa3D.svelte';
  import MenuPartida from './MenuPartida.svelte';
  import { guarda } from '../lib/navegacao';
  import Placar from './Placar.svelte';
  import Tabuleiro from './Tabuleiro.svelte';
  import { infoDoPeao } from '../lib/peoes.svelte';

  let { salaUrl, assistir = false }: { salaUrl: string; assistir?: boolean } = $props();
  /** Pediu para assistir, mas este aparelho não tem a senha do admin guardada. */
  const semSenhaDoAdmin = $derived(assistir && !jogo.assistirComo);

  let salas = $state<ResumoSala[]>([]);
  // svelte-ignore state_referenced_locally
  let codigo = $state(salaUrl);

  const STATUS: Record<ResumoSala['status'], string> = { lobby: 'esperando', jogo: 'em jogo', fim: 'terminada' };
  const INTERVALO_LISTA = 5000;

  async function atualizar() {
    salas = await jogo.listarSalas();
  }

  let tentouInicial = false;
  // A lista de salas só é consultada enquanto aparece (conectado e sem sala escolhida).
  $effect(() => {
    if (jogo.demo || !jogo.conectado || jogo.sala || semSenhaDoAdmin) return;
    const inicial = salaUrl || (assistir ? null : jogo.telaSalaSalva);
    if (inicial && !tentouInicial) {
      tentouInicial = true;
      void jogo.entrarComoTela(inicial);
    }
    void atualizar();
    const id = setInterval(atualizar, INTERVALO_LISTA);
    return () => clearInterval(id);
  });

  const pub = $derived(jogo.publico);
  const sala = $derived(jogo.sala);
  const destaque = $derived(casaEmDestaque(pub));
  let mesaFalhou = $state(false);
  let menuAberto = $state(false);
</script>

{#if semSenhaDoAdmin}
  <main class="escolher">
    <h1>👀 Assistir partida</h1>
    <p class="suave">Só o admin assiste. Entre primeiro no painel do admin com a senha, neste aparelho.</p>
    <a class="btn primario" href="/admin">Abrir o admin</a>
    <a class="btn fantasma" href="/">Voltar</a>
  </main>
{:else if !sala}
  <main class="escolher">
    {#if assistir}
      <h1>👀 Assistir partida</h1>
      <p class="suave">Escolha a sala. Você assiste como admin, e os celulares continuam com a mesa.</p>
    {:else}
      <h1>📺 Tela principal</h1>
      <p class="suave">Escolha a sala para mostrar o tabuleiro grande. Os celulares viram controle.</p>
    {/if}
    <div class="linha">
      <input
        class="campo codigo"
        bind:value={codigo}
        maxlength="4"
        placeholder="ABCD"
        aria-label="Código da sala"
        oninput={() => (codigo = codigo.toUpperCase().replace(/[^A-Z]/g, ''))}
      />
      <button class="btn primario" disabled={codigo.length !== 4 || !jogo.conectado} onclick={() => jogo.entrarComoTela(codigo)}>
        Mostrar sala
      </button>
    </div>
    <h2>Salas abertas</h2>
    <ul class="salas">
      {#each salas as s (s.codigo)}
        <li>
          <button class="btn sala" onclick={() => jogo.entrarComoTela(s.codigo)}>
            <b>{s.codigo}</b>
            <span>{s.jogadores} jogador{s.jogadores === 1 ? '' : 'es'} · {STATUS[s.status]}</span>
          </button>
        </li>
      {:else}
        <li class="fraco">{jogo.conectado ? 'Nenhuma sala aberta ainda. Crie uma no celular.' : 'Conectando ao servidor...'}</li>
      {/each}
    </ul>
    <a class="btn fantasma" href="/">Voltar</a>
  </main>
{:else if sala.status === 'lobby' || !pub}
  <main class="espera">
    <div class="fundo-arte" aria-hidden="true"></div>
    <div class="espera-esq">
      <img class="logo-espera" src="/arte/logo/logo.webp" alt="" width="640" height="399" />
      <h1 class="so-leitor">Banco Imobiliário Uberlândia</h1>
      <p class="suave">Entre pelo celular com o código ou o QR code:</p>
      <div class="codigo-grande">{sala.codigo}</div>
      <p class="fraco">{sala.url}</p>
      <ul class="jogadores">
        {#each sala.jogadores as j (j.id)}
          <li style:--cor={j.cor}><span>{infoDoPeao(j.peao).emoji}</span> {j.nome}</li>
        {:else}
          <li class="fraco">Ninguém ainda...</li>
        {/each}
      </ul>
      <p class="suave">Esperando o anfitrião começar a partida.</p>
    </div>
    <img class="qr-grande" src={`/api/qr?sala=${sala.codigo}`} alt={`QR code da sala ${sala.codigo}`} />
  </main>
{:else if pub.fase === 'fim' || sala.status === 'fim'}
  <Fim />
{:else}
  <main class="tela">
    <div class="tabuleiro-area">
      {#if mesaFalhou}
        <Tabuleiro publico={pub} grande {destaque}>
          {#snippet centro()}
            <Centro grande />
          {/snippet}
        </Tabuleiro>
      {:else}
        <Mesa3D layout="tela" aoFalhar={(erro) => { console.error('Mesa 3D:', erro); mesaFalhou = true; }} />
      {/if}
    </div>
    <aside class="lateral">
      <button class="menu-botao" onclick={() => (menuAberto = true)} aria-label="Menu da tela principal">☰</button>
      <div class="cabecalho">
        <div>
          <h1>Banco Imobiliário <span>Uberlândia</span></h1>
          <p class="sala">Sala <b>{sala.codigo}</b></p>
        </div>
        <img class="qr" src={`/api/qr?sala=${sala.codigo}`} alt={`QR code da sala ${sala.codigo}`} />
      </div>
      <div class="estacao estacao-{pub.estacao}">
        <span class="emoji">{ESTACOES[pub.estacao].emoji}</span>
        <div>
          <b>{ESTACOES[pub.estacao].nome}</b>
          <p>{ESTACOES[pub.estacao].efeito}</p>
        </div>
      </div>
      <Placar />
      <section class="eventos">
        <ul>
          {#each jogo.feed.slice(0, 7) as item (item.id)}
            <li>{item.texto}</li>
          {/each}
        </ul>
      </section>
    </aside>
  </main>
{/if}

{#if menuAberto && sala}
  <MenuPartida tela aoFechar={() => (menuAberto = false)} aoSair={() => { menuAberto = false; guarda.solicitarSaida(); }} />
{/if}

<style>
  .escolher {
    max-width: 640px;
    margin: 0 auto;
    padding: 40px 20px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .escolher h1 { font-size: 40px; }
  .escolher h2 { font-size: 24px; margin-top: 10px; }
  .linha { display: flex; gap: 10px; }
  .codigo { flex: 0 0 160px; text-align: center; font-family: var(--f-display); font-weight: 800; font-size: 28px; letter-spacing: .15em; }
  .linha .btn { flex: 1; }
  .salas { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  .sala { width: 100%; justify-content: space-between; }
  .sala b { font-family: var(--f-display); font-size: 26px; letter-spacing: .1em; color: var(--sol); }

  .espera {
    position: relative;
    isolation: isolate;
    min-height: 100dvh;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6vw;
    padding: 4vh 4vw;
    flex-wrap: wrap;
  }
  /* Fundo decorativo: o gradiente escurece a foto para o código e os nomes continuarem legíveis. */
  .fundo-arte {
    position: fixed; inset: 0; z-index: -1;
    background:
      linear-gradient(rgba(20, 24, 33, .55), rgba(20, 24, 33, .85)),
      url('/arte/telas/espera-paisagem.webp') center / cover no-repeat;
  }
  @media (orientation: portrait) {
    .fundo-arte {
      background:
        linear-gradient(rgba(20, 24, 33, .6), rgba(20, 24, 33, .88)),
        url('/arte/telas/espera-retrato.webp') center / cover no-repeat;
    }
  }
  .logo-espera { display: block; width: min(60%, 340px); height: auto; filter: drop-shadow(0 6px 14px rgba(0, 0, 0, .5)); }
  .so-leitor { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .espera-esq { max-width: 640px; display: flex; flex-direction: column; gap: 12px; }
  .espera h1 { font-size: clamp(32px, 4vw, 64px); }
  h1 span { color: var(--sol); display: block; }
  .codigo-grande { font-family: var(--f-display); font-weight: 800; font-size: clamp(80px, 12vw, 180px); line-height: 1; letter-spacing: .1em; color: var(--sol); }
  .espera p { margin: 0; font-size: 20px; text-shadow: 0 1px 6px rgba(0, 0, 0, .85); }
  .espera .fraco { color: var(--texto-suave); }
  .jogadores { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 10px; }
  .jogadores li { background: #262c40; border-left: 7px solid var(--cor); border-radius: 12px; padding: 8px 14px; font-size: 22px; font-weight: 700; }
  .qr-grande { width: min(36vw, 420px); aspect-ratio: 1; background: #fff; border-radius: 18px; padding: 12px; }

  .tela {
    height: 100dvh;
    display: flex;
    gap: 2vh;
    padding: 2vh;
    overflow: hidden;
  }
  .tabuleiro-area { position: relative; height: 96dvh; aspect-ratio: 1; flex: none; max-width: 64vw; }
  .lateral {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 1.6vh;
    overflow: hidden;
  }
  .menu-botao {
    position: fixed;
    bottom: 10px;
    right: 10px;
    z-index: 20;
    width: 46px;
    height: 46px;
    border-radius: 14px;
    border: 1px solid var(--vidro-borda);
    background: var(--vidro);
    font-size: 24px;
    line-height: 1;
  }
  .cabecalho { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
  .cabecalho h1 { font-size: clamp(22px, 2.2vw, 40px); }
  .sala { margin: 6px 0 0; font-size: 20px; }
  .sala b { font-family: var(--f-display); color: var(--sol); font-size: 30px; letter-spacing: .1em; }
  .qr { width: clamp(100px, 9vw, 170px); aspect-ratio: 1; background: #fff; border-radius: 12px; padding: 6px; flex: none; }
  .estacao { display: flex; gap: 14px; align-items: center; background: #2d2a1a; border: 2px solid var(--sol); border-radius: 16px; padding: 12px 16px; }
  .estacao .emoji { font-size: clamp(40px, 3.6vw, 64px); }
  .estacao b { font-family: var(--f-display); font-size: clamp(20px, 1.8vw, 32px); }
  .estacao p { margin: 2px 0 0; color: var(--texto-suave); font-size: clamp(14px, 1vw, 18px); }
  .eventos { flex: 1; min-height: 0; overflow: hidden; }
  .eventos ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
  .eventos li { background: #20263a; border-radius: 10px; padding: 8px 12px; font-size: clamp(14px, 1vw, 19px); }
  .eventos li:first-child { background: #3a3420; font-weight: 800; font-size: clamp(17px, 1.3vw, 24px); }

  @media (orientation: portrait) {
    .tela { flex-direction: column; height: auto; overflow: visible; }
    .tabuleiro-area { height: auto; width: 100%; max-width: none; }
  }
</style>
