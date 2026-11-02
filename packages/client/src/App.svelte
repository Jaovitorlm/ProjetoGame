<script lang="ts">
  import { onMount } from 'svelte';
  import { jogo } from './lib/conexao.svelte';
  import { audioDestravado, destravarAudio } from './lib/som';
  import { guarda } from './lib/navegacao';
  import { senhaDoAdminSalva } from './lib/admin';
  import ConfirmarSaida from './componentes/ConfirmarSaida.svelte';
  import Inicio from './componentes/Inicio.svelte';
  import Lobby from './componentes/Lobby.svelte';
  import Partida from './componentes/Partida.svelte';
  import Fim from './componentes/Fim.svelte';
  import Tela from './componentes/Tela.svelte';
  import Admin from './componentes/Admin.svelte';
  import Avisos from './componentes/Avisos.svelte';
  import CartaoDestaque from './componentes/CartaoDestaque.svelte';
  import Tutorial from './componentes/Tutorial.svelte';
  import { tutorial } from './lib/tutorial.svelte';

  const params = new URLSearchParams(location.search);
  const caminho = location.pathname.replace(/\/+$/, '');
  const ehTela = caminho === '/tela';
  const ehAdmin = caminho === '/admin';
  const salaUrl = (params.get('sala') ?? '').toUpperCase().slice(0, 4);
  const demo = params.get('demo');
  // /tela?assistir=1: o admin assiste a partida sem virar tela principal.
  const assistir = ehTela && params.get('assistir') === '1';
  if (assistir) jogo.assistirComo = senhaDoAdminSalva();
  let confirmandoSaida = $state(false);

  onMount(() => {
    // Link "jogar como eu" do menu: a identidade vem na URL e é tirada do endereço logo em seguida.
    const retomar = params.get('retomar');
    if (retomar && salaUrl && !ehTela) {
      jogo.adotarIdentidade(salaUrl, retomar);
      history.replaceState(null, '', `${location.pathname}?sala=${salaUrl}`);
    }
    if (ehAdmin) return;
    // Primeira visita (logo depois da senha): o tutorial abre sozinho. Quem já jogou neste aparelho não vê de novo.
    if (!ehTela && !demo) tutorial.abrirNaPrimeiraVisita(!!jogo.token);
    if (demo) jogo.carregarDemo(demo === '1' ? 'rolar' : demo, ehTela ? 'tela' : 'jogador');
    else jogo.iniciar(ehTela ? 'tela' : 'jogador');

    // No Safari do iPhone só touchend e click liberam o áudio (pointerdown não vale), e o contexto volta a suspender
    // ao bloquear a tela: por isso os ouvintes ficam e destravam de novo sempre que o áudio não estiver tocando.
    const destravar = () => {
      if (!audioDestravado()) destravarAudio();
    };
    const eventosDeToque = ['touchend', 'click', 'pointerup', 'keydown'] as const;
    for (const e of eventosDeToque) window.addEventListener(e, destravar, { passive: true });

    guarda.definirPedidoDeSaida(() => (confirmandoSaida = true));
    const aoVoltar = () => guarda.aoVoltar();
    // Sair, recarregar ou fechar durante a partida pede confirmação do navegador.
    const aoSair = (e: BeforeUnloadEvent) => {
      if (!guarda.estaAtiva) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('popstate', aoVoltar);
    window.addEventListener('beforeunload', aoSair);
    return () => {
      for (const e of eventosDeToque) window.removeEventListener(e, destravar);
      window.removeEventListener('popstate', aoVoltar);
      window.removeEventListener('beforeunload', aoSair);
    };
  });

  const emJogo = $derived(
    !!jogo.sala && jogo.sala.status !== 'lobby' && !!jogo.publico,
  );
  // Na sala (lobby, partida ou tela principal com sala escolhida) o botão voltar não pode sair do site.
  const protegida = $derived(!demo && !!jogo.sala && !jogo.suspenso && jogo.sala.status !== 'fim');
  $effect(() => {
    if (protegida) guarda.ativar();
    else guarda.desativar();
  });

  function sairConfirmado() {
    confirmandoSaida = false;
    if (ehTela) jogo.sairDaTela();
    else jogo.suspender();
  }

  const fim = $derived(emJogo && (jogo.publico?.fase === 'fim' || jogo.sala?.status === 'fim'));
</script>

{#if ehAdmin}
  <Admin />
{:else if ehTela}
  <Tela {salaUrl} {assistir} />
{:else if !jogo.sala}
  {#if jogo.retomando}
    <div class="carregando">Voltando para a partida, sô...</div>
  {:else}
    <Inicio {salaUrl} />
  {/if}
{:else if jogo.sala.status === 'lobby'}
  <Lobby />
{:else if fim}
  <Fim />
{:else if emJogo}
  <Partida />
{:else}
  <div class="carregando">Carregando a partida...</div>
{/if}

<Avisos />
<CartaoDestaque />
{#if tutorial.aberto}
  <Tutorial />
{/if}

{#if confirmandoSaida}
  <ConfirmarSaida
    titulo={ehTela ? 'Sair da tela principal?' : 'Sair da partida?'}
    texto={ehTela
      ? 'A partida continua nos celulares. Para voltar, escolha a sala de novo.'
      : 'Você pode voltar depois pelo mesmo aparelho.'}
    rotuloSair={ehTela ? 'Sair da tela' : 'Sair da partida'}
    aoConfirmar={sairConfirmado}
    aoCancelar={() => (confirmandoSaida = false)}
  />
{/if}

<style>
  .carregando {
    min-height: 100dvh;
    display: grid;
    place-items: center;
    font-family: var(--f-display);
    font-size: 22px;
    color: var(--texto-suave);
    padding: 20px;
    text-align: center;
  }
</style>
