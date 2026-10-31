<script lang="ts">
  // Lista das partidas abertas no servidor, com o botão de fechar cada uma (ou todas as que ninguém está usando).
  // Só fecha quem criou a partida ou o admin (no aparelho com a senha do admin guardada).
  import type { ResumoSala } from '@bi/shared';
  import { senhaDoAdminSalva } from '../lib/admin';
  import { jogo } from '../lib/conexao.svelte';
  import { haQuanto } from '../lib/tempo';
  import Painel from './Painel.svelte';

  let { aoFechar }: { aoFechar: () => void } = $props();

  const STATUS: Record<ResumoSala['status'], string> = { lobby: 'Sala de espera', jogo: 'Em jogo', fim: 'Terminada' };
  const INTERVALO = 4000;

  let salas = $state<ResumoSala[]>([]);
  let carregou = $state(false);
  /** Código da sala que está pedindo confirmação para fechar ("todas" para o botão de baixo). */
  let confirmando = $state<string | null>(null);
  let ocupado = $state(false);

  /** No aparelho do admin cada partida ganha o botão de assistir. */
  const souAdmin = !!senhaDoAdminSalva();
  const semUso = $derived(salas.filter((s) => s.podeFechar && s.conectados === 0 && !s.telaPrincipal));

  async function atualizar() {
    salas = await jogo.listarSalas(senhaDoAdminSalva());
    carregou = true;
  }

  $effect(() => {
    void atualizar();
    const id = setInterval(atualizar, INTERVALO);
    return () => clearInterval(id);
  });

  async function fechar(codigo: string) {
    ocupado = true;
    await jogo.fecharSala(codigo, senhaDoAdminSalva());
    confirmando = null;
    await atualizar();
    ocupado = false;
  }

  async function fecharTodas() {
    ocupado = true;
    for (const s of semUso) await jogo.fecharSala(s.codigo, senhaDoAdminSalva());
    confirmando = null;
    await atualizar();
    ocupado = false;
  }
</script>

<Painel titulo="📋 Partidas abertas" {aoFechar}>
  <div class="lista">
    {#if !carregou}
      <p class="fraco centro">Procurando...</p>
    {:else if salas.length === 0}
      <p class="fraco centro">Nenhuma partida aberta no servidor.</p>
    {/if}

    {#each salas as s (s.codigo)}
      <article class="sala" class:uso={s.conectados > 0 || s.telaPrincipal}>
        <div class="topo">
          <span class="codigo">{s.codigo}</span>
          <span class="status {s.status}">{STATUS[s.status]}</span>
        </div>
        <p class="nomes">{s.nomes.join(', ') || 'ninguém'}</p>
        <p class="detalhe fraco">
          {s.conectados > 0 ? `${s.conectados} ${s.conectados === 1 ? 'pessoa conectada' : 'pessoas conectadas'}` : 'ninguém conectado'}{s.telaPrincipal ? ' · tela principal ligada' : ''} · {haQuanto(s.paradaHa)}
        </p>
        {#if souAdmin}
          <a class="btn fantasma assistir" href={`/tela?sala=${s.codigo}&assistir=1`}>👀 Assistir</a>
        {/if}
        {#if confirmando === s.codigo}
          <div class="confirma">
            <span>Fechar a partida {s.codigo} de vez?</span>
            <button class="btn perigo" disabled={ocupado} onclick={() => fechar(s.codigo)}>Sim, fechar</button>
            <button class="btn fantasma" disabled={ocupado} onclick={() => (confirmando = null)}>Não</button>
          </div>
        {:else if s.podeFechar}
          <button class="btn perigo fechar" disabled={ocupado} onclick={() => (confirmando = s.codigo)}>🗑️ Fechar esta partida</button>
        {:else}
          <p class="detalhe fraco">Só {s.anfitriao ?? 'quem criou a partida'} pode fechar.</p>
        {/if}
      </article>
    {/each}

    {#if semUso.length > 1}
      {#if confirmando === 'todas'}
        <div class="confirma todas">
          <span>Fechar as {semUso.length} partidas sem ninguém conectado?</span>
          <button class="btn perigo" disabled={ocupado} onclick={fecharTodas}>Sim, fechar todas</button>
          <button class="btn fantasma" disabled={ocupado} onclick={() => (confirmando = null)}>Não</button>
        </div>
      {:else}
        <button class="btn perigo largo" disabled={ocupado} onclick={() => (confirmando = 'todas')}>
          🗑️ Fechar as {semUso.length} partidas sem ninguém conectado
        </button>
      {/if}
    {/if}
  </div>
</Painel>

<style>
  .lista { display: flex; flex-direction: column; gap: 10px; }
  .sala {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 12px;
    border-radius: 14px;
    background: #1d2433;
    border: 1px solid rgba(255, 255, 255, .12);
  }
  .sala.uso { border-color: var(--sol); }
  .topo { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .codigo { font-family: var(--f-display); font-weight: 800; font-size: 30px; letter-spacing: .12em; color: var(--sol); line-height: 1; }
  .status { font-size: 13px; font-weight: 700; padding: 3px 10px; border-radius: 999px; background: #2b3550; color: #e8eefc; }
  .status.jogo { background: #1f5f3a; }
  .status.fim { background: #4a3036; }
  .nomes { margin: 0; color: #f4f1e8; font-weight: 600; overflow-wrap: anywhere; }
  .detalhe { margin: 0; font-size: 13px; }
  .fechar, .assistir { margin-top: 6px; }
  .assistir { text-align: center; text-decoration: none; }
  .confirma { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 6px; color: #f4f1e8; }
  .confirma span { flex: 1 1 100%; font-weight: 700; }
  .confirma .btn { flex: 1; }
  .perigo { background: #a8322b; color: #fff; }
  .largo { width: 100%; }
  .centro { text-align: center; }
</style>
