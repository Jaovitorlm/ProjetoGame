<script lang="ts">
  // Placar público: usado no painel Jogadores do celular e na tela principal.
  import { formatarReais, patrimonio } from '@bi/shared';
  import { jogo } from '../lib/conexao.svelte';
  import { possesDe } from '../lib/tabuleiro';
  import ChipPosse from './ChipPosse.svelte';
  import { infoDoPeao } from '../lib/peoes.svelte';

  let { detalhado = false, aoTocarCasa }: { detalhado?: boolean; aoTocarCasa?: (pos: number) => void } = $props();

  const pub = $derived(jogo.publico!);
  const conectados = $derived(new Map(jogo.sala?.jogadores.map((j) => [j.id, j.conectado]) ?? []));
</script>

<ul class="placar">
  {#each pub.jogadores as j, i (j.id)}
    <li style:--cor={j.cor} class:vez={i === pub.vez} class:falido={j.falido}>
      <div class="linha">
        <span class="emoji">{infoDoPeao(j.peao).emoji}</span>
        <span class="nome">
          <b>{j.nome}{j.id === jogo.meuId ? ' (você)' : ''}</b>
          <small>
            {#if i === pub.vez}<span class="tag vez-tag">na vez</span>{/if}
            {#if j.naCadeia}<span class="tag">🚔 na Cadeia</span>{/if}
            {#if j.falido}<span class="tag">💀 falido</span>{/if}
            {#if conectados.get(j.id) === false}<span class="tag fora">📵 desconectado</span>{/if}
            {#if (pub.qtdCartasGuardadas[j.id] ?? 0) > 0}<span class="tag">📜 Habeas Corpus</span>{/if}
          </small>
        </span>
        <span class="valores">
          <span class="dinheiro">{formatarReais(j.dinheiro)}</span>
          <small class="fraco">patrimônio {formatarReais(patrimonio(pub, j.id))}</small>
        </span>
      </div>
      {#if detalhado}
        <div class="chips">
          {#each possesDe(pub, j.id) as pos (pos)}
            <ChipPosse {pos} aoTocar={() => aoTocarCasa?.(pos)} />
          {:else}
            <span class="fraco">Sem posses.</span>
          {/each}
        </div>
      {/if}
    </li>
  {/each}
</ul>

<style>
  .placar { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  li {
    background: #262c40;
    border-radius: 14px;
    border-left: 7px solid var(--cor);
    padding: 10px 12px;
  }
  li.vez { box-shadow: 0 0 0 2px var(--sol); }
  li.falido { opacity: .5; }
  .linha { display: flex; align-items: center; gap: 10px; }
  .emoji { font-size: 30px; line-height: 1; }
  .nome { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .nome b { font-size: 17px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .nome small { display: flex; flex-wrap: wrap; gap: 4px; }
  .tag { font-size: 11px; font-weight: 700; padding: 1px 6px; border-radius: 99px; background: #3a4158; }
  .vez-tag { background: var(--botao-sol); color: #fff; }
  .fora { background: #5a1f22; }
  .valores { display: flex; flex-direction: column; align-items: flex-end; }
  .valores .dinheiro { font-size: 20px; }
  .valores small { font-size: 11px; white-space: nowrap; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
</style>
