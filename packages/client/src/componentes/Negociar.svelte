<script lang="ts">
  import { formatarReais, type JogadorId, type OfertaTroca, type PropostaTroca } from '@bi/shared';
  import { jogo } from '../lib/conexao.svelte';
  import { nomeJogador } from '../lib/jogadores';
  import { nomeCurto, possesDe } from '../lib/tabuleiro';
  import ChipPosse from './ChipPosse.svelte';
  import Painel from './Painel.svelte';
  import { infoDoPeao } from '../lib/peoes.svelte';

  let { aoFechar }: { aoFechar: () => void } = $props();

  const pub = $derived(jogo.publico!);
  const propostas = $derived(jogo.privado?.propostas ?? []);
  const recebidas = $derived(propostas.filter((p) => p.para === jogo.meuId));
  const enviadas = $derived(propostas.filter((p) => p.de === jogo.meuId));
  const outros = $derived(pub.jogadores.filter((j) => j.id !== jogo.meuId && !j.falido));

  let para = $state<JogadorId | null>(null);
  const alvo = $derived(outros.find((j) => j.id === para) ?? null);

  let darDinheiro = $state(0);
  let pedirDinheiro = $state(0);
  let darPosses = $state<number[]>([]);
  let pedirPosses = $state<number[]>([]);
  let darHabeas = $state(0);
  let pedirHabeas = $state(0);

  const minhasPosses = $derived(jogo.meuId ? possesDe(pub, jogo.meuId) : []);
  const possesDele = $derived(alvo ? possesDe(pub, alvo.id) : []);
  const meusHabeas = $derived(jogo.privado?.cartasGuardadas.filter((c) => c === 'habeas_corpus').length ?? 0);
  const habeasDele = $derived(alvo ? (pub.qtdCartasGuardadas[alvo.id] ?? 0) : 0);

  function alternar(lista: number[], pos: number): number[] {
    return lista.includes(pos) ? lista.filter((p) => p !== pos) : [...lista, pos];
  }

  function escolher(id: JogadorId) {
    para = id;
    pedirPosses = [];
    pedirHabeas = 0;
    pedirDinheiro = 0;
  }

  function textoOferta(o: OfertaTroca): string {
    const partes: string[] = [];
    if (o.dinheiro > 0) partes.push(formatarReais(o.dinheiro));
    for (const pos of o.posses) partes.push(nomeCurto(pos));
    if (o.habeasCorpus > 0) partes.push(`${o.habeasCorpus} Habeas Corpus`);
    return partes.length ? partes.join(', ') : 'nada';
  }

  const vazia = $derived(
    darDinheiro <= 0 && pedirDinheiro <= 0 && !darPosses.length && !pedirPosses.length && !darHabeas && !pedirHabeas,
  );

  /** Proposta recebida que está sendo respondida com uma contraproposta (null = proposta nova). */
  let contraDe = $state<string | null>(null);
  const propostaContra = $derived(recebidas.find((p) => p.id === contraDe) ?? null);

  function limparFormulario() {
    contraDe = null;
    darDinheiro = 0;
    pedirDinheiro = 0;
    darPosses = [];
    pedirPosses = [];
    darHabeas = 0;
    pedirHabeas = 0;
  }

  /** Preenche o formulário com as condições da proposta recebida, invertidas: o que ela pede eu dou, e vice-versa. */
  function contrapropor(p: PropostaTroca) {
    contraDe = p.id;
    para = p.de;
    darDinheiro = p.pede.dinheiro;
    darPosses = [...p.pede.posses];
    darHabeas = p.pede.habeasCorpus;
    pedirDinheiro = p.oferece.dinheiro;
    pedirPosses = [...p.oferece.posses];
    pedirHabeas = p.oferece.habeasCorpus;
  }

  async function enviar() {
    if (!alvo) return;
    const oferece = { dinheiro: Math.max(0, Math.floor(darDinheiro || 0)), posses: darPosses, habeasCorpus: darHabeas };
    const pede = { dinheiro: Math.max(0, Math.floor(pedirDinheiro || 0)), posses: pedirPosses, habeasCorpus: pedirHabeas };
    const ok = await jogo.acao(
      propostaContra
        ? { tipo: 'contrapropor_troca', id: propostaContra.id, oferece, pede }
        : { tipo: 'propor_troca', para: alvo.id, oferece, pede },
    );
    if (ok) {
      jogo.aviso(`${propostaContra ? 'Contraproposta' : 'Proposta'} enviada para ${alvo.nome}.`, 'ok');
      limparFormulario();
    }
  }

  function responder(p: PropostaTroca, tipo: 'aceitar_troca' | 'recusar_troca' | 'cancelar_troca') {
    void jogo.acao({ tipo, id: p.id });
  }
</script>

<Painel titulo="🤝 Negociar" {aoFechar}>
  <div class="negociar">
    {#if recebidas.length}
      <h3>Propostas para você</h3>
      {#each recebidas as p (p.id)}
        <div class="proposta recebida">
          <p><b>{nomeJogador(pub, p.de)}</b> oferece: {textoOferta(p.oferece)}</p>
          <p>e pede: {textoOferta(p.pede)}</p>
          <div class="linha">
            <button class="btn verde" disabled={jogo.enviando} onclick={() => responder(p, 'aceitar_troca')}>Aceitar</button>
            <button class="btn perigo" disabled={jogo.enviando} onclick={() => responder(p, 'recusar_troca')}>Recusar</button>
          </div>
          <button class="btn" disabled={jogo.enviando} onclick={() => contrapropor(p)}>Fazer contraproposta</button>
        </div>
      {/each}
    {/if}

    {#if enviadas.length}
      <h3>Suas propostas</h3>
      {#each enviadas as p (p.id)}
        <div class="proposta">
          <p>Para <b>{nomeJogador(pub, p.para)}</b>: você dá {textoOferta(p.oferece)} e pede {textoOferta(p.pede)}</p>
          <button class="btn pequeno" disabled={jogo.enviando} onclick={() => responder(p, 'cancelar_troca')}>Cancelar</button>
        </div>
      {/each}
    {/if}

    <h3>{propostaContra ? 'Contraproposta' : 'Nova proposta'}</h3>
    <div class="jogadores">
      {#each propostaContra ? outros.filter((j) => j.id === para) : outros as j (j.id)}
        <button class="btn pequeno" class:escolhido={para === j.id} style:--cor={j.cor} onclick={() => escolher(j.id)}>
          {infoDoPeao(j.peao).emoji} {j.nome}
        </button>
      {:else}
        <p class="fraco">Não há com quem negociar.</p>
      {/each}
    </div>

    {#if alvo}
      <div class="lado">
        <h4>Você dá</h4>
        <label class="dinheiro-campo">
          <span>R$</span>
          <input class="campo" type="number" inputmode="numeric" min="0" bind:value={darDinheiro} aria-label="Dinheiro que você dá" />
        </label>
        <div class="chips">
          {#each minhasPosses as pos (pos)}
            <ChipPosse {pos} marcado={darPosses.includes(pos)} aoTocar={() => (darPosses = alternar(darPosses, pos))} />
          {/each}
        </div>
        {#if meusHabeas > 0}
          <label class="habeas">
            <input type="checkbox" checked={darHabeas > 0} onchange={(e) => (darHabeas = e.currentTarget.checked ? 1 : 0)} />
            Habeas Corpus
          </label>
        {/if}
      </div>

      <div class="lado">
        <h4>Você pede a {alvo.nome}</h4>
        <label class="dinheiro-campo">
          <span>R$</span>
          <input class="campo" type="number" inputmode="numeric" min="0" bind:value={pedirDinheiro} aria-label="Dinheiro que você pede" />
        </label>
        <div class="chips">
          {#each possesDele as pos (pos)}
            <ChipPosse {pos} marcado={pedirPosses.includes(pos)} aoTocar={() => (pedirPosses = alternar(pedirPosses, pos))} />
          {:else}
            <span class="fraco">{alvo.nome} não tem posses.</span>
          {/each}
        </div>
        {#if habeasDele > 0}
          <label class="habeas">
            <input type="checkbox" checked={pedirHabeas > 0} onchange={(e) => (pedirHabeas = e.currentTarget.checked ? 1 : 0)} />
            Habeas Corpus
          </label>
        {/if}
      </div>

      <button class="btn primario" disabled={jogo.enviando || vazia} onclick={enviar}>{propostaContra ? 'Enviar contraproposta' : 'Enviar proposta'}</button>
    {/if}
  </div>
</Painel>

<style>
  .negociar { display: flex; flex-direction: column; gap: 10px; }
  h3 { font-size: 18px; margin-top: 4px; }
  h4 { margin: 0 0 6px; font-size: 15px; color: var(--texto-suave); text-transform: uppercase; letter-spacing: .04em; }
  p { margin: 0; }
  .proposta { background: #262c40; border-radius: 12px; padding: 10px 12px; display: flex; flex-direction: column; gap: 6px; }
  .proposta.recebida { border: 2px solid var(--sol); }
  .linha { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .jogadores { display: flex; gap: 8px; flex-wrap: wrap; }
  .jogadores .btn { border-left: 5px solid var(--cor); }
  .jogadores .btn.escolhido { background: #3a3420; border-color: var(--sol); border-left-color: var(--cor); }
  .lado { background: #20263a; border-radius: 12px; padding: 10px; }
  .dinheiro-campo { display: flex; align-items: center; gap: 8px; font-weight: 800; margin-bottom: 8px; }
  .dinheiro-campo .campo { min-height: 44px; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .habeas { display: flex; align-items: center; gap: 8px; margin-top: 8px; font-weight: 700; min-height: 36px; }
  .habeas input { width: 22px; height: 22px; }
</style>
