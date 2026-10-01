<script lang="ts">
  // Painel privado: o que só eu vejo (dinheiro, posses por cor, cartas guardadas).
  import { GRUPOS, PEOES, TABULEIRO, formatarReais, patrimonio } from '@bi/shared';
  import { jogo } from '../lib/conexao.svelte';
  import { possesDe } from '../lib/tabuleiro';
  import ChipPosse from './ChipPosse.svelte';

  let { aoTocarCasa }: { aoTocarCasa: (pos: number) => void } = $props();

  const pub = $derived(jogo.publico!);
  const eu = $derived(jogo.eu);
  const grupos = $derived.by(() => {
    if (!jogo.meuId) return [];
    const mapa = new Map<string, { nome: string; cor: string; posses: number[] }>();
    for (const pos of possesDe(pub, jogo.meuId)) {
      const c = TABULEIRO[pos];
      const chave = c.grupo ?? c.tipo;
      const nome = c.grupo ? GRUPOS[c.grupo].nome : c.tipo === 'transporte' ? 'Transporte' : 'Serviços';
      const cor = c.grupo ? GRUPOS[c.grupo].cor : '#9aa3b5';
      const g = mapa.get(chave) ?? { nome, cor, posses: [] };
      g.posses.push(pos);
      mapa.set(chave, g);
    }
    return [...mapa.values()];
  });
  const habeas = $derived(jogo.privado?.cartasGuardadas.filter((c) => c === 'habeas_corpus').length ?? 0);
</script>

{#if eu}
  <section class="privado" style:--cor={eu.cor}>
    <div class="topo">
      <span class="emoji">{PEOES[eu.peao].emoji}</span>
      <div class="quem">
        <b>{eu.nome}</b>
        <small class="fraco">patrimônio {formatarReais(patrimonio(pub, eu.id))}</small>
      </div>
      <span class="dinheiro grande">{formatarReais(eu.dinheiro)}</span>
    </div>

    {#if eu.naCadeia}
      <p class="aviso">🚔 Você está na Cadeia (tentativa {eu.tentativasCadeia} de 3).</p>
    {/if}
    {#if eu.falido}
      <p class="aviso">💀 Você faliu. Pode continuar assistindo.</p>
    {/if}

    {#if habeas > 0}
      <div class="carta-guardada">📜 Habeas Corpus{habeas > 1 ? ` x${habeas}` : ''}: saia livre da Cadeia</div>
    {/if}

    <h3>Minhas posses</h3>
    {#each grupos as g (g.nome)}
      <div class="grupo">
        <span class="nome-grupo" style:color={g.cor}>{g.nome}</span>
        <div class="chips">
          {#each g.posses as pos (pos)}
            <ChipPosse {pos} aoTocar={() => aoTocarCasa(pos)} />
          {/each}
        </div>
      </div>
    {:else}
      <p class="fraco">Nenhuma ainda. Bora comprar!</p>
    {/each}
  </section>
{/if}

<style>
  .privado {
    background: var(--painel);
    border: 1px solid var(--vidro-borda);
    border-top: 5px solid var(--cor);
    border-radius: 16px;
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .topo { display: flex; align-items: center; gap: 10px; }
  .emoji { font-size: 34px; line-height: 1; }
  .quem { flex: 1; display: flex; flex-direction: column; min-width: 0; }
  .quem b { font-size: 18px; }
  .grande { font-size: 28px; }
  .aviso { margin: 0; padding: 8px 10px; border-radius: 10px; background: #3a1c1e; font-weight: 700; }
  .carta-guardada { background: var(--papel); color: var(--tinta); border: 3px solid #2fa84f; border-radius: 10px; padding: 8px 10px; font-weight: 700; }
  h3 { font-size: 17px; margin-top: 4px; }
  .grupo { display: flex; flex-direction: column; gap: 4px; }
  .nome-grupo { font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: .05em; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  p { margin: 0; }
</style>
