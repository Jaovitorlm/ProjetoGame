<script lang="ts">
  import { pedidoDecidido, type EstadoPedidoPeao, type Peao, type ResumoAdmin } from '@bi/shared';
  import { jogo } from '../lib/conexao.svelte';
  import { infoDoPeao, listaDePeoes, meusPedidos } from '../lib/peoes.svelte';
  import { pedirAoAdmin, senhaDoAdminSalva } from '../lib/admin';
  import CriarPeao from './CriarPeao.svelte';
  import PartidasAbertas from './PartidasAbertas.svelte';
  import { tutorial } from '../lib/tutorial.svelte';

  let { salaUrl }: { salaUrl: string } = $props();

  let nome = $state(jogo.nomeSalvo);
  let peao = $state<Peao>(jogo.peaoSalvo ?? 'periquito');
  // svelte-ignore state_referenced_locally
  let codigo = $state(salaUrl);
  let ocupado = $state(false);
  /** Partida guardada neste aparelho (a identidade fica salva mesmo depois de sair da partida). */
  let salva = $state(jogo.token ? jogo.salaSalva : null);
  let listaAberta = $state(false);
  let criandoPeao = $state(false);
  /** Só no aparelho do admin (com a senha guardada): quantos peões esperam a decisão dele. */
  let paraAprovar = $state<number | null>(null);

  const SITUACAO: Record<EstadoPedidoPeao, string> = {
    na_fila: 'esperando a avaliação do admin',
    gerando: 'esperando a avaliação do admin',
    para_aprovar: 'esperando a avaliação do admin',
    aprovado: 'aprovado! Já está na lista de peões.',
    recusado: 'não foi aprovado.',
  };

  $effect(() => {
    const atualizar = () => {
      void meusPedidos.atualizar();
      if (senhaDoAdminSalva()) {
        void pedirAoAdmin<ResumoAdmin>('/resumo').then((r) => (paraAprovar = r.ok ? r.paraAprovar : null));
      }
    };
    atualizar();
    const id = setInterval(atualizar, 30_000);
    return () => clearInterval(id);
  });
  // Se a partida guardada foi fechada (aqui ou em outro aparelho), some o cartão de retomar.
  $effect(() => {
    if (!jogo.salaSalva) salva = null;
  });

  const nomeOk = $derived(nome.trim().length > 0);
  const codigoOk = $derived(/^[A-Za-z]{4}$/.test(codigo.trim()));

  /** Peão guardado no aparelho que o admin tirou do jogo: avisa em vez do "Peão inválido" do servidor. */
  function peaoSaiu(): boolean {
    if (listaDePeoes().includes(peao)) return false;
    jogo.aviso('Esse peão saiu do jogo. Escolha outro.', 'erro');
    return true;
  }

  async function criar() {
    if (!nomeOk) return jogo.aviso('Digite seu nome primeiro, uai.', 'erro');
    if (peaoSaiu()) return;
    ocupado = true;
    await jogo.criarSala(nome.trim(), peao);
    ocupado = false;
  }

  function esquecer() {
    jogo.esquecerSala();
    salva = null;
  }

  async function entrar() {
    if (!nomeOk) return jogo.aviso('Digite seu nome primeiro, uai.', 'erro');
    if (!codigoOk) return jogo.aviso('O código da sala tem 4 letras.', 'erro');
    if (peaoSaiu()) return;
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
    <p class="suave">Bão demais da conta: chame a turma, cada um no seu celular.</p>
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
      {#each listaDePeoes() as p (p)}
        <button
          class="peao"
          class:escolhido={peao === p}
          onclick={() => (peao = p)}
          aria-pressed={peao === p}
        >
          <span class="emoji">{infoDoPeao(p).emoji}</span>
          <span class="nome-peao">{infoDoPeao(p).nome}</span>
        </button>
      {/each}
    </div>
    <p class="descricao fraco">{infoDoPeao(peao).descricao}</p>
    <button class="btn fantasma largo criar" onclick={() => (criandoPeao = true)} disabled={!jogo.conectado}>📸 Criar meu peão com uma foto</button>
    {#each meusPedidos.lista as pedido (pedido.id)}
      <div class="pedido" class:aprovado={pedido.estado === 'aprovado'}>
        <span>Seu peão <strong>{pedido.nome}</strong>: {SITUACAO[pedido.estado]}</span>
        {#if pedidoDecidido(pedido.estado)}
          <button class="btn pequeno fantasma" onclick={() => meusPedidos.dispensar(pedido.id)}>OK</button>
        {/if}
      </div>
    {/each}
  </section>

  <section class="cartao acoes">
    <p class="fraco centro">Para jogar contra bots, crie a sala e adicione os bots no lobby.</p>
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
    {#if !jogo.conectado}
      <p class="fraco centro">Conectando ao servidor...</p>
    {/if}
  </section>

  <button class="btn fantasma largo" onclick={() => (listaAberta = true)} disabled={!jogo.conectado}>📋 Partidas abertas</button>
  <button class="btn fantasma largo" onclick={() => tutorial.abrir()}>❓ Como jogar</button>
  {#if paraAprovar !== null}
    <a class="btn fantasma largo" href="/admin">🛡️ Admin{paraAprovar ? `: ${paraAprovar} ${paraAprovar === 1 ? 'peão' : 'peões'} para aprovar` : ''}</a>
  {/if}
</main>

{#if listaAberta}
  <PartidasAbertas aoFechar={() => (listaAberta = false)} />
{/if}
{#if criandoPeao}
  <CriarPeao nomeInicial={nome} aoFechar={() => (criandoPeao = false)} />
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
  .criar { margin-top: 10px; }
  .pedido { display: flex; align-items: center; gap: 10px; margin-top: 10px; padding: 10px 12px; border-radius: 12px; background: #2a3146; font-size: 14px; line-height: 1.35; }
  .pedido span { flex: 1; }
  .pedido.aprovado { background: #1f3a2c; }
  a.btn { text-decoration: none; text-align: center; }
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
  .centro { text-align: center; margin: 0; font-size: 14px; }
</style>
