<script lang="ts">
  // Menu da partida: código da sala, outros aparelhos, opções da mesa e do som, sair e encerrar.
  import { jogo } from '../lib/conexao.svelte';
  import { opcoes } from '../lib/opcoes.svelte';
  import Painel from './Painel.svelte';

  let {
    aoFechar,
    aoSair,
    tela = false,
  }: {
    aoFechar: () => void;
    /** Pede a confirmação de saída (quem abriu o menu decide o que acontece depois). */
    aoSair: () => void;
    /** Menu da tela principal: sem opções de jogador nem encerrar. */
    tela?: boolean;
  } = $props();

  const sala = $derived(jogo.sala!);
  const pub = $derived(jogo.publico);
  const endereco = $derived(sala.url);
  const enderecoTela = $derived(`${location.origin}/tela?sala=${sala.codigo}`);
  const pedidos = $derived(pub?.encerrarPedidos ?? []);
  const euPedi = $derived(!!jogo.meuId && pedidos.includes(jogo.meuId));
  const ativos = $derived(pub?.jogadores.filter((j) => !j.falido).length ?? 0);
  const podeEncerrar = $derived(!tela && !!pub && pub.fase !== 'fim' && !jogo.eu?.falido);

  let copiado = $state<string | null>(null);
  let confirmandoEncerrar = $state(false);

  async function copiar(rotulo: string, texto: string) {
    try {
      await navigator.clipboard.writeText(texto);
      copiado = rotulo;
    } catch {
      // Sem permissão da área de transferência (HTTP na rede local): o texto fica visível para copiar à mão.
      jogo.aviso('Não deu para copiar sozinho. Selecione o texto e copie.', 'info');
    }
  }

  function linkDoMesmoJogador(): string {
    const url = new URL(location.origin);
    url.searchParams.set('sala', sala.codigo);
    if (jogo.token) url.searchParams.set('retomar', jogo.token);
    return url.toString();
  }

  async function encerrar() {
    confirmandoEncerrar = false;
    await jogo.acao({ tipo: 'encerrar_partida' });
    aoFechar();
  }
</script>

{#snippet escolha(ligado: boolean, texto: string, alternar: () => void)}
  <button class="btn" aria-pressed={ligado} onclick={alternar}>{texto}</button>
{/snippet}

<Painel titulo="☰ Menu" {aoFechar}>
  <section class="bloco codigo-bloco">
    <span class="rotulo">Código da sala</span>
    <div class="codigo" aria-label={`Código da sala ${sala.codigo}`}>{sala.codigo}</div>
    <img class="qr" src={`/api/qr?sala=${sala.codigo}`} alt={`QR code da sala ${sala.codigo}`} />
    <p class="endereco">{endereco}</p>
    <div class="linha">
      <button class="btn pequeno" onclick={() => copiar('codigo', sala.codigo)}>{copiado === 'codigo' ? '✓ Copiado' : '📋 Copiar código'}</button>
      <button class="btn pequeno" onclick={() => copiar('link', endereco)}>{copiado === 'link' ? '✓ Copiado' : '🔗 Copiar link'}</button>
    </div>
  </section>

  <section class="bloco">
    <h3>📺 Tela principal</h3>
    <p class="explica">
      Abra o endereço abaixo num PC, TV ou tablet: o tabuleiro fica grande lá e os celulares viram controle. Pode abrir e fechar quando quiser.
    </p>
    <p class="endereco">{enderecoTela}</p>
    <div class="linha">
      <a class="btn pequeno primario" href={enderecoTela} target="_blank" rel="noopener">Usar este aparelho como tela principal</a>
      <button class="btn pequeno" onclick={() => copiar('tela', enderecoTela)}>{copiado === 'tela' ? '✓ Copiado' : '🔗 Copiar link da tela'}</button>
    </div>
  </section>

  {#if !tela && jogo.token}
    <section class="bloco">
      <h3>💻 Continuar em outro aparelho</h3>
      <p class="explica">
        O link abaixo abre a partida no outro aparelho jogando como você. Quem tiver o link joga como você: mande só para quem você confia.
      </p>
      <button class="btn pequeno" onclick={() => copiar('meu', linkDoMesmoJogador())}>{copiado === 'meu' ? '✓ Copiado' : '🔗 Copiar link para jogar como eu'}</button>
    </section>
  {/if}

  <section class="bloco">
    <h3>Opções</h3>
    <div class="opcoes">
      {@render escolha(!opcoes.mudo, opcoes.mudo ? '🔇 Som desligado' : '🔊 Som ligado', () => opcoes.alternarSom())}
      {@render escolha(!opcoes.efeitosReduzidos, opcoes.efeitosReduzidos ? '✨ Efeitos reduzidos' : '✨ Efeitos completos', () => opcoes.alternarEfeitos())}
      {@render escolha(opcoes.cameraAutomatica, opcoes.cameraAutomatica ? '🎥 Câmera automática' : '🎥 Câmera manual', () => opcoes.alternarCamera())}
      {#if !tela}
        {@render escolha(opcoes.giroAutomatico, opcoes.giroAutomatico ? '🔄 Mesa gira sozinha' : '🔄 Mesa parada', () => opcoes.alternarGiro())}
        {@render escolha(opcoes.rapido, opcoes.rapido ? '⏩ Animações rápidas' : '⏩ Animações normais', () => opcoes.alternarVelocidade())}
      {/if}
    </div>
    <label class="volume">
      <span>🎵 Música</span>
      <input type="range" min="0" max="100" step="5" value={opcoes.volumeMusica} oninput={(e) => opcoes.mudarVolumeMusica(Number(e.currentTarget.value))} />
    </label>
    <label class="volume">
      <span>🔔 Efeitos</span>
      <input type="range" min="0" max="100" step="5" value={opcoes.volumeEfeitos} oninput={(e) => opcoes.mudarVolumeEfeitos(Number(e.currentTarget.value))} />
    </label>
  </section>

  <section class="bloco">
    <button class="btn largo" onclick={aoSair}>{tela ? 'Sair da tela principal' : 'Sair da partida'}</button>
    {#if !tela}<p class="explica">Você volta para a tela inicial e retoma depois, por este aparelho, com um toque.</p>{/if}
  </section>

  {#if podeEncerrar}
    <section class="bloco">
      {#if confirmandoEncerrar}
        <p class="alerta">
          {#if ativos <= 2}
            Isso termina a partida agora para todo mundo. Vence quem tiver o maior patrimônio. Não dá para desfazer.
          {:else}
            Isso registra o seu voto para encerrar. A partida acaba quando todos os {ativos} jogadores concordarem ({pedidos.length} até agora). Vence o maior patrimônio.
          {/if}
        </p>
        <div class="linha">
          <button class="btn perigo" disabled={jogo.enviando} onclick={encerrar}>Sim, encerrar</button>
          <button class="btn" onclick={() => (confirmandoEncerrar = false)}>Não</button>
        </div>
      {:else if euPedi}
        <p class="explica">Você já votou para encerrar ({pedidos.length} de {ativos}).</p>
        <button class="btn" onclick={() => jogo.acao({ tipo: 'cancelar_encerrar' })}>Desistir do pedido</button>
      {:else}
        <button class="btn perigo largo" onclick={() => (confirmandoEncerrar = true)}>Encerrar a partida</button>
        {#if pedidos.length > 0}<p class="explica">{pedidos.length} de {ativos} já pediram para encerrar.</p>{/if}
      {/if}
    </section>
  {/if}
</Painel>

<style>
  .bloco { display: flex; flex-direction: column; gap: 8px; padding: 12px 0; border-bottom: 1px solid var(--vidro-borda); }
  .bloco:last-child { border-bottom: 0; }
  h3 { font-size: 18px; }
  .codigo-bloco { align-items: center; text-align: center; }
  .codigo { font-family: var(--f-display); font-weight: 800; font-size: 64px; line-height: 1; letter-spacing: .12em; color: var(--sol); }
  .qr { width: 180px; aspect-ratio: 1; background: #fff; border-radius: 12px; padding: 8px; }
  .endereco { margin: 0; font-size: 14px; word-break: break-all; user-select: all; -webkit-user-select: all; color: var(--texto-suave); }
  .explica { margin: 0; font-size: 14px; color: var(--texto-suave); }
  .alerta { margin: 0; font-weight: 700; }
  .linha { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
  .opcoes { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .opcoes :global(.btn) { font-size: 14px; }
  .opcoes :global(.btn[aria-pressed='true']) { border-color: var(--sol); }
  .volume { display: grid; grid-template-columns: 6.5em 1fr; align-items: center; gap: 8px; margin-top: 10px; font-size: 14px; }
  .volume input { width: 100%; accent-color: var(--sol); min-height: 32px; }
  .linha a { text-decoration: none; }
  .largo { width: 100%; }
</style>
