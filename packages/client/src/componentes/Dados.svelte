<script lang="ts">
  // `animar` falso no modo controle: com tela principal, a rolagem anima na tela grande.
  let { dados, rolagem = 0, animar = true }: { dados: [number, number] | null; rolagem?: number; animar?: boolean } = $props();

  const PONTOS: Record<number, number[]> = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };
</script>

{#if dados}
  {#key rolagem}
    <span class="dados" aria-label={`Dados: ${dados[0]} e ${dados[1]}`}>
      {#each dados as d, i (i)}
        <span class="dado" class:animar>
          {#each Array.from({ length: 9 }, (_, k) => k) as k (k)}
            <span class="casinha">{#if PONTOS[d]?.includes(k)}<span class="ponto"></span>{/if}</span>
          {/each}
        </span>
      {/each}
    </span>
  {/key}
{/if}

<style>
  .dados { display: inline-flex; gap: 0.25em; }
  .dado {
    width: 1.6em;
    height: 1.6em;
    background: var(--papel);
    border-radius: 0.3em;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    grid-template-rows: repeat(3, 1fr);
    padding: 0.18em;
    box-shadow: 0 0.1em 0 #b9ae95;
  }
  .dado.animar { animation: rolar .5s ease-out; }
  .dado.animar:nth-child(2) { animation-delay: .05s; }
  .casinha { display: grid; place-items: center; }
  .ponto { width: 0.32em; height: 0.32em; border-radius: 50%; background: var(--tinta); }
  @keyframes rolar {
    0% { transform: rotate(-200deg) scale(.6); }
    70% { transform: rotate(15deg) scale(1.08); }
  }
</style>
