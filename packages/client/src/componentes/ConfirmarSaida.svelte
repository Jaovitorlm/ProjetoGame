<script lang="ts">
  // Confirmação antes de sair (botão voltar do aparelho ou menu). O voltar também cancela.
  import { guarda } from '../lib/navegacao';

  let {
    titulo,
    texto,
    rotuloSair,
    aoConfirmar,
    aoCancelar,
  }: { titulo: string; texto: string; rotuloSair: string; aoConfirmar: () => void; aoCancelar: () => void } = $props();

  $effect(() => guarda.adicionarCamada(aoCancelar));
</script>

<div class="fundo" role="presentation" onclick={aoCancelar}></div>
<div class="caixa" role="alertdialog" aria-modal="true" aria-label={titulo}>
  <h2>{titulo}</h2>
  <p>{texto}</p>
  <div class="botoes">
    <button class="btn primario" onclick={aoCancelar}>Continuar jogando</button>
    <button class="btn" onclick={aoConfirmar}>{rotuloSair}</button>
  </div>
</div>

<style>
  .fundo { position: fixed; inset: 0; z-index: 80; background: rgba(8, 10, 14, .75); }
  .caixa {
    position: fixed;
    z-index: 81;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    width: min(90vw, 380px);
    background: var(--painel);
    border: 2px solid var(--sol);
    border-radius: 18px;
    padding: 18px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    text-align: center;
  }
  h2 { font-size: 24px; }
  p { margin: 0; color: var(--texto-suave); }
  .botoes { display: grid; gap: 8px; }
</style>
