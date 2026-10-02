<script lang="ts">
  import { LISTA_PEOES, PEOES, type Peao } from '@bi/shared';
  import { jogo } from '../lib/conexao.svelte';
  import PartidasAbertas from './PartidasAbertas.svelte';

  let { salaUrl }: { salaUrl: string } = $props();

  let nome = $state(jogo.nomeSalvo);
  let peao = $state<Peao>(jogo.peaoSalvo ?? 'periquito');
  // svelte-ignore state_referenced_locally
  let codigo = $state(salaUrl);
  let ocupado = $state(false);
  let bots = $state(1);
  /** Partida guardada neste aparelho (a identidade fica salva mesmo depois de sair da partida). */
  let salva = $state(jogo.token ? jogo.salaSalva : null);
  let listaAberta = $state(false);
  // Se a partida guardada foi fechada (aqui ou em outro aparelho), some o cartão de retomar.
  $effect(() => {
    if (!jogo.salaSalva) salva = null;
  });

  const nomeOk = $derived(nome.trim().length > 0);
  const codigoOk = $derived(/^[A-Za-z]{4}$/.test(codigo.trim()));

  async function criar() {
    if (!nomeOk) return jogo.aviso('Digite seu nome primeiro, uai.', 'erro');
    ocupado = true;
    await jogo.criarSala(nome.trim(), peao);
    ocupado = false;
  }

  async function jogarSozinho() {
    if (!nomeOk) return jogo.aviso('Digite seu nome primeiro, uai.', 'erro');
    ocupado = true;
    await jogo.jogarSozinho(nome.trim(), peao, bots);
    ocupado = false;
  }

  function esquecer() {
    jogo.esquecerSala();
    salva = null;
  }

  async function entrar() {
    if (!nomeOk) return jogo.aviso('Digite seu nome primeiro, uai.', 'erro');
    if (!codigoOk) return jogo.aviso('O código da sala tem 4 letras.', 'erro');
    // Código da partida em andamento que este aparelho já joga: é retomar, não entrar de novo.
    if (salva && codigo.trim().toUpperCase() === salva) return jogo.retomarSalva();
    ocupado = true;
    await jogo.entrarSala(codigo, nome.trim(), peao);
    ocupado = false;
  }
</script>

<main class="inicio">
  <header>
    <img class="logo" src="/arte/logo/logo.webp" alt="" width="640" height="399" fetchpriority="high" />
    <h1 class="so-leitor">Banco Imobiliário Uberlândia</h1>
    <p class="suave">Bão demais da conta: junte a turma no mesmo Wi-Fi.</p>
  </header>

  {#if salva}
    <section class="cartao retomar">
      <span class="rotulo">Partida guardada neste aparelho</span>
      <div class="codigo-salvo">{salva}</div>
      <button class="btn primario largo" onclick={() => jogo.retomarSalva()} disabled={!jogo.conectado}>▶ Retomar partida</button>
      <button class="btn fantasma pequeno" onclick={esquecer}>Esquecer esta partida</button>
    </section>
  {/if}

  <section class="cartao">
    <label class="rotulo" for="nome">Seu nome</label>
    <input id="nome" class="campo" bind:value={nome} maxlength="20" autocomplete="nickname" placeholder="Ex.: João" />

    <span class="rotulo topo">Escolha seu peão</span>
    <div class="peoes">
      {#each LISTA_PEOES as p (p)}
        <button
          class="peao"
          class:escolhido={peao === p}
          onclick={() => (peao = p)}
          aria-pressed={peao === p}
        >
          <span class="emoji">{PEOES[p].emoji}</span>
          <span class="nome-peao">{PEOES[p].nome}</span>
        </button>
      {/each}
    </div>
    <p class="descricao fraco">{PEOES[peao].descricao}</p>
  </section>

  <section class="cartao acoes">
    <div class="linha solo">
      <button class="btn verde" onclick={jogarSozinho} disabled={ocupado || !jogo.conectado}>🤖 Jogar sozinho</button>
      <label class="contra">
        <span class="rotulo">contra</span>
        <select class="campo" bind:value={bots} aria-label="Quantidade de bots">
          {#each [1, 2, 3, 4, 5] as n (n)}<option value={n}>{n} {n === 1 ? 'bot' : 'bots'}</option>{/each}
        </select>
      </label>
    </div>
    <p class="fraco centro">Os bots jogam sozinhos no servidor. Bom para testar sem um segundo aparelho.</p>
    <div class="ou fraco">ou jogue com a turma</div>
    <button class="btn primario largo" onclick={criar} disabled={ocupado || !jogo.conectado}>Criar sala</button>
    <div class="ou fraco">ou entre numa sala</div>
    <div class="linha">
      <input
        class="campo codigo"
        bind:value={codigo}
        maxlength="4"
        autocapitalize="characters"
        autocomplete="off"
        spellcheck="false"
        placeholder="ABCD"
        aria-label="Código da sala"
        oninput={() => (codigo = codigo.toUpperCase().replace(/[^A-Z]/g, ''))}
      />
      <button class="btn verde" onclick={entrar} disabled={ocupado || !jogo.conectado || !codigoOk}>Entrar na sala</button>
    </div>
    {#if codigoOk}
      <a class="btn fantasma largo" href={`/tela?sala=${codigo.trim().toUpperCase()}`}>📺 Abrir a sala {codigo.trim().toUpperCase()} como tela principal</a>
      <p class="fraco centro">Partida já começou? Retome pelo aparelho que jogou ou abra como tela principal.</p>
    {/if}
    {#if !jogo.conectado}
      <p class="fraco centro">Conectando ao servidor...</p>
    {/if}
  </section>

  <a class="btn fantasma largo tela" href="/tela">📺 Usar como tela principal</a>
  <button class="btn fantasma largo" onclick={() => (listaAberta = true)} disabled={!jogo.conectado}>📋 Partidas abertas</button>
</main>

{#if listaAberta}
  <PartidasAbertas aoFechar={() => (listaAberta = false)} />
{/if}

<style>
  .inicio {
    max-width: 480px;
    margin: 0 auto;
    padding: calc(var(--seg-topo) + 18px) calc(var(--seg-dir) + 16px) calc(var(--seg-baixo) + 24px) calc(var(--seg-esq) + 16px);
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .retomar { text-align: center; border: 2px solid var(--sol); }
  .codigo-salvo { font-family: var(--f-display); font-weight: 800; font-size: 52px; line-height: 1; letter-spacing: .12em; color: var(--sol); margin: 4px 0 8px; }
  header { text-align: center; }
  .logo { display: block; width: min(78%, 320px); height: auto; margin: 0 auto; filter: drop-shadow(0 6px 14px rgba(0, 0, 0, .45)); }
  .so-leitor { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  header p { margin: 6px 0 0; }
  .topo { margin-top: 16px; }
  .peoes {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 6px;
  }
  .peao {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: 8px 2px 6px;
    border-radius: 12px;
    border: 2px solid transparent;
    background: #2a3146;
    min-height: 72px;
  }
  .peao.escolhido { border-color: var(--sol); background: #3a3420; }
  .emoji { font-size: 28px; line-height: 1; }
  .nome-peao { font-size: 10.5px; line-height: 1.1; font-weight: 600; text-align: center; color: var(--texto-suave); }
  .descricao { margin: 8px 0 0; font-size: 14px; min-height: 2.6em; }
  .acoes { display: flex; flex-direction: column; gap: 10px; }
  .largo { width: 100%; }
  .ou { text-align: center; font-size: 14px; }
  .linha { display: flex; gap: 8px; }
  .codigo {
    flex: 0 0 120px;
    text-align: center;
    font-family: var(--f-display);
    font-weight: 800;
    font-size: 24px;
    letter-spacing: .15em;
    text-transform: uppercase;
  }
  .linha .btn { flex: 1; }
  .solo { align-items: flex-end; }
  .contra { display: flex; flex-direction: column; gap: 4px; flex: 0 0 120px; }
  .contra .campo { min-height: 48px; padding: 8px 6px; font-size: 16px; }
  .centro { text-align: center; margin: 0; font-size: 14px; }
  .tela { text-decoration: none; }
</style>
