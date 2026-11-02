<script lang="ts">
  // Aba "Uso do jogo" do admin: quantas partidas, com gente ou contra bots, quanto tempo, quem jogou e quais aparelhos entraram.
  import type { MetricasAdmin } from '@bi/shared';
  import { jogo } from '../lib/conexao.svelte';
  import { pedirAoAdmin } from '../lib/admin';
  import { formatarMinutos, pessoasDa, resumirUso, situacaoDaFicha } from '../lib/uso';

  const DIA = 24 * 60 * 60 * 1000;
  const PERIODOS = [
    { rotulo: '7 dias', dias: 7 },
    { rotulo: '30 dias', dias: 30 },
    { rotulo: 'Tudo', dias: 0 },
  ];
  /** Quantas partidas aparecem na lista antes do "Mostrar mais". */
  const LOTE = 15;

  let metricas = $state.raw<MetricasAdmin | null>(null);
  let dias = $state(7);
  let mostrando = $state(LOTE);

  const resumo = $derived(metricas && resumirUso(metricas, dias ? Date.now() - dias * DIA : 0));
  const entradasDoPeriodo = $derived(metricas?.entradas.filter((e) => !dias || e.em >= Date.now() - dias * DIA) ?? []);

  const dataHora = (ms: number) =>
    new Date(ms).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

  async function atualizar() {
    const r = await pedirAoAdmin<MetricasAdmin>('/metricas');
    if (!r.ok) return jogo.aviso(r.erro, 'erro');
    metricas = { partidas: r.partidas, entradas: r.entradas };
  }

  $effect(() => {
    void atualizar();
  });
</script>

<div class="periodos" role="group" aria-label="Período">
  {#each PERIODOS as p (p.dias)}
    <button class="btn pequeno" aria-pressed={dias === p.dias} class:ativo={dias === p.dias} onclick={() => ((dias = p.dias), (mostrando = LOTE))}>{p.rotulo}</button>
  {/each}
  <button class="btn pequeno fantasma" onclick={atualizar} aria-label="Atualizar">🔄</button>
</div>

{#if !resumo}
  <p class="fraco">Carregando...</p>
{:else}
  <section class="numeros">
    <div class="numero"><strong>{resumo.partidas}</strong><span>partidas jogadas</span></div>
    <div class="numero"><strong>{formatarMinutos(resumo.minutos)}</strong><span>de jogo</span></div>
    <div class="numero"><strong>{resumo.comGente}</strong><span>com 2 ou mais pessoas</span></div>
    <div class="numero"><strong>{resumo.contraBots}</strong><span>sozinho contra bots</span></div>
    <div class="numero"><strong>{resumo.terminadas}</strong><span>chegaram ao fim</span></div>
    <div class="numero"><strong>{resumo.aparelhos}</strong><span>aparelhos novos entraram</span></div>
  </section>
  {#if resumo.soLobby}
    <p class="fraco nota">Mais {resumo.soLobby} {resumo.soLobby === 1 ? 'sala foi criada e não começou' : 'salas foram criadas e não começaram'}.</p>
  {/if}

  <section>
    <h2>Quem jogou ({resumo.pessoas.length})</h2>
    {#if !resumo.pessoas.length}<p class="fraco">Ninguém jogou neste período.</p>{/if}
    {#each resumo.pessoas as p (p.nome)}
      <article class="cartao pessoa">
        <div class="texto">
          <strong>{p.nome}</strong>
          <small class="fraco">
            {p.partidas} {p.partidas === 1 ? 'partida' : 'partidas'} ({p.comGente} com gente), {formatarMinutos(p.minutos)}{p.vitorias ? `, ${p.vitorias} ${p.vitorias === 1 ? 'vitória' : 'vitórias'}` : ''}
          </small>
        </div>
        <small class="fraco quando">{dataHora(p.ultimaVez)}</small>
      </article>
    {/each}
  </section>

  <section>
    <h2>Partidas ({resumo.fichas.length})</h2>
    {#if !resumo.fichas.length}<p class="fraco">Nenhuma sala neste período.</p>{/if}
    {#each resumo.fichas.slice(0, mostrando) as f (`${f.codigo}-${f.criadaEm}`)}
      {@const bots = f.jogadores.length - pessoasDa(f).length}
      <article class="cartao partida">
        <div class="topo">
          <span class="codigo">{f.codigo}</span>
          <small class="fraco">{dataHora(f.criadaEm)}</small>
          {#if f.iniciadaEm !== null}<span class="selo">{formatarMinutos(f.minutosJogados)}</span>{/if}
        </div>
        <div>
          {pessoasDa(f).map((j) => j.nome).join(', ') || 'Ninguém'}{bots ? ` + ${bots} ${bots === 1 ? 'bot' : 'bots'}` : ''}
        </div>
        <small class="fraco">{situacaoDaFicha(f)}{f.acoes ? ` ${f.acoes} jogadas.` : ''}</small>
      </article>
    {/each}
    {#if resumo.fichas.length > mostrando}
      <button class="btn fantasma pequeno" onclick={() => (mostrando += LOTE)}>Mostrar mais</button>
    {/if}
  </section>

  <section>
    <h2>Aparelhos que digitaram a senha ({entradasDoPeriodo.length})</h2>
    <p class="fraco nota">Cada aparelho só digita a senha uma vez (ela fica guardada por um ano). Só conta no servidor online.</p>
    {#each entradasDoPeriodo.slice(0, 30) as e (e.em)}
      <div class="entrada"><span>{e.aparelho}</span><small class="fraco">{dataHora(e.em)}</small></div>
    {/each}
  </section>
{/if}

<style>
  h2 { font-family: var(--f-display); font-size: 19px; margin: 8px 0 10px; }
  section { display: flex; flex-direction: column; gap: 8px; }
  .periodos { display: flex; gap: 8px; }
  .periodos .btn:not(.fantasma) { flex: 1; }
  .ativo { border-color: var(--sol); background: #3a3420; }
  .numeros { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
  .numero { display: flex; flex-direction: column; gap: 2px; padding: 12px; border-radius: 14px; background: var(--painel); border: 1px solid var(--vidro-borda); }
  .numero strong { font-family: var(--f-display); font-size: 26px; line-height: 1.1; color: var(--sol); }
  .numero span { font-size: 13px; color: var(--texto-suave); }
  .nota { margin: 0; font-size: 14px; }
  .pessoa { display: flex; align-items: center; gap: 10px; }
  .texto { flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .quando { white-space: nowrap; }
  .partida { display: flex; flex-direction: column; gap: 4px; }
  .topo { display: flex; align-items: center; gap: 10px; }
  .codigo { font-family: var(--f-display); font-weight: 800; letter-spacing: .1em; color: var(--sol); }
  .selo { margin-left: auto; padding: 2px 10px; border-radius: 999px; background: #1f3a2c; color: #a8e6bf; font-size: 13px; font-weight: 700; }
  .entrada { display: flex; justify-content: space-between; padding: 6px 12px; border-radius: 10px; background: #2a3146; }
</style>
