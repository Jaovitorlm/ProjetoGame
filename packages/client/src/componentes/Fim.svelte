<script lang="ts">
  import { formatarReais, patrimonio } from '@bi/shared';
  import { jogo } from '../lib/conexao.svelte';
  import { infoDoPeao } from '../lib/peoes.svelte';

  const pub = $derived(jogo.publico!);
  const ranking = $derived(
    pub.jogadores
      .map((j) => ({ ...j, total: patrimonio(pub, j.id) }))
      .sort((a, b) => Number(a.falido) - Number(b.falido) || b.total - a.total),
  );
  const vencedor = $derived(pub.jogadores.find((j) => j.id === pub.vencedor) ?? null);
  const venci = $derived(!!vencedor && vencedor.id === jogo.meuId);
  const euFali = $derived(!!pub.jogadores.find((j) => j.id === jogo.meuId)?.falido);
  // Vitória para quem venceu e para a tela principal (que mostra o vencedor); falência para quem faliu;
  // quem só perdeu, sem falir, ou o fim sem vencedor fica com o fundo neutro da mesa.
  const fundo = $derived(
    euFali ? 'falencia' : venci || (jogo.tipo === 'tela' && vencedor) ? 'vitoria' : 'espera',
  );

  function voltar() {
    if (jogo.tipo === 'tela') jogo.sairDaTela();
    else void jogo.sairSala();
  }
</script>

<main class="fim">
  <div class="fundo-arte fundo-{fundo}" aria-hidden="true"></div>
  {#if fundo !== 'vitoria'}<div class="trofeu">{euFali ? '👛' : '🏆'}</div>{/if}
  {#if vencedor}
    <h1>{venci ? 'Você venceu, sô!' : `${vencedor.nome} venceu!`}</h1>
    <!-- O nome é o que o jogador escolheu, não o do peão. Quem não venceu já tem o nome no título. -->
    <p class="peao">{infoDoPeao(vencedor.peao).emoji}{venci ? ` ${vencedor.nome}` : ''}</p>
  {:else}
    <h1>Fim de jogo</h1>
  {/if}

  <ol class="ranking">
    {#each ranking as j, i (j.id)}
      <li style:--cor={j.cor} class:primeiro={i === 0}>
        <span class="pos">{i + 1}º</span>
        <span class="emoji">{infoDoPeao(j.peao).emoji}</span>
        <span class="nome">{j.nome}{j.falido ? ' (faliu)' : ''}</span>
        <span class="dinheiro">{formatarReais(j.total)}</span>
      </li>
    {/each}
  </ol>
  <p class="fraco">Patrimônio: dinheiro, propriedades e construções.</p>

  <button class="btn primario" onclick={voltar}>Voltar ao início</button>
</main>

<style>
  .fim {
    position: relative;
    isolation: isolate;
    min-height: 100dvh;
    max-width: 520px;
    margin: 0 auto;
    padding: calc(var(--seg-topo) + 30px) 16px calc(var(--seg-baixo) + 30px);
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 14px;
    text-align: center;
  }
  /* Fundo decorativo; o gradiente mantém título, placar e botão legíveis sobre a arte. */
  .fundo-arte { position: fixed; inset: 0; z-index: -1; background-color: var(--fundo); }
  .fundo-vitoria { --img: url('/arte/telas/vitoria-retrato.webp'); }
  .fundo-falencia { --img: url('/arte/telas/falencia-retrato.webp'); }
  .fundo-espera { --img: url('/arte/telas/espera-retrato.webp'); }
  .fundo-arte { background-image: linear-gradient(rgba(20, 24, 33, .35), rgba(20, 24, 33, .75)), var(--img); background-size: cover; background-position: center; }
  @media (orientation: landscape) and (min-width: 700px) {
    .fundo-vitoria { --img: url('/arte/telas/vitoria-paisagem.webp'); }
    .fundo-falencia { --img: url('/arte/telas/falencia-paisagem.webp'); }
    .fundo-espera { --img: url('/arte/telas/espera-paisagem.webp'); }
  }
  h1 { text-shadow: 0 2px 10px rgba(0, 0, 0, .75); }
  .peao, .fraco { text-shadow: 0 1px 6px rgba(0, 0, 0, .8); }
  .trofeu { font-size: 90px; line-height: 1; animation: pulo 1.2s ease-in-out infinite alternate; }
  h1 { font-size: 38px; color: var(--sol); }
  .peao { margin: 0; font-size: 18px; }
  .ranking { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  .ranking li {
    display: flex; align-items: center; gap: 10px;
    background: #262c40; border-left: 7px solid var(--cor); border-radius: 14px; padding: 12px 14px; text-align: left;
  }
  .ranking li.primeiro { background: #3a3420; box-shadow: 0 0 0 2px var(--sol); }
  .pos { font-family: var(--f-display); font-weight: 800; font-size: 22px; width: 34px; }
  .emoji { font-size: 28px; }
  .nome { flex: 1; font-weight: 700; font-size: 18px; }
  .dinheiro { font-size: 20px; }
  @keyframes pulo { to { transform: translateY(-10px) rotate(-6deg); } }
</style>
