<script lang="ts">
  // Criar o próprio peão: o jogador manda uma foto e um nome; o desenho de papelão é feito no PC do admin
  // e só aparece no jogo depois que o admin aprovar.
  import { jogo } from '../lib/conexao.svelte';
  import { meusPedidos } from '../lib/peoes.svelte';
  import Painel from './Painel.svelte';

  let { nomeInicial, aoFechar }: { nomeInicial: string; aoFechar: () => void } = $props();

  // svelte-ignore state_referenced_locally
  let nome = $state(nomeInicial);
  let arquivo = $state<File | null>(null);
  let enviando = $state(false);

  const previa = $derived(arquivo ? URL.createObjectURL(arquivo) : null);
  $effect(() => {
    const url = previa;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  });

  const pronto = $derived(nome.trim().length > 0 && !!arquivo && !enviando);

  function escolher(e: Event) {
    arquivo = (e.currentTarget as HTMLInputElement).files?.[0] ?? null;
  }

  async function enviar() {
    if (!arquivo) return;
    enviando = true;
    const r = await meusPedidos.enviar(nome.trim(), arquivo);
    enviando = false;
    if (!r.ok) return jogo.aviso(r.erro, 'erro');
    jogo.aviso('Peão enviado! Ele vai passar pela avaliação do admin antes de aparecer no jogo.', 'ok');
    aoFechar();
  }
</script>

<Painel titulo="📸 Criar meu peão" {aoFechar}>
  <p class="explica">
    Mande uma foto e a gente transforma em peão de papelão, no estilo dos outros. Antes de aparecer no jogo, ele passa
    pela avaliação do admin.
  </p>

  <label class="rotulo" for="nome-peao">Nome do peão</label>
  <input id="nome-peao" class="campo" bind:value={nome} maxlength="20" placeholder="Ex.: Tio Zé" />

  <label class="foto" class:com-foto={!!previa}>
    <input type="file" accept="image/*" onchange={escolher} />
    {#if previa}
      <img src={previa} alt="Foto escolhida" />
      <span class="trocar">Trocar foto</span>
    {:else}
      <span class="icone" aria-hidden="true">🖼️</span>
      <span>Escolher foto</span>
      <small class="fraco">De corpo inteiro fica melhor, mas rosto também serve.</small>
    {/if}
  </label>

  <button class="btn primario largo" onclick={enviar} disabled={!pronto}>
    {enviando ? 'Enviando...' : 'Enviar para avaliação'}
  </button>
</Painel>

<style>
  .explica { margin: 0 0 14px; line-height: 1.4; color: var(--texto-suave); }
  .campo { width: 100%; }
  .foto {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    margin: 14px 0;
    min-height: 160px;
    padding: 14px;
    border-radius: 14px;
    border: 2px dashed #4a5670;
    background: #222a3c;
    text-align: center;
    cursor: pointer;
  }
  .foto input { position: absolute; width: 1px; height: 1px; opacity: 0; }
  .foto:focus-within { border-color: var(--sol); }
  .com-foto { border-style: solid; }
  .foto img { max-width: 100%; max-height: 240px; border-radius: 10px; object-fit: contain; }
  .icone { font-size: 40px; line-height: 1; }
  .trocar { font-size: 14px; color: var(--texto-suave); }
  .largo { width: 100%; }
</style>
