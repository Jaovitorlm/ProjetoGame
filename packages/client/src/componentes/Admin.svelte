<script lang="ts">
  // Painel do admin (/admin), em duas abas. Peões: aprova, refaz ou recusa os peões criados por foto, e tira do jogo os já aprovados
  // (o desenho é feito pelo gerador do PC, gerar-peoes.bat; aqui só se decide). Uso do jogo: quem jogou, quanto e como.
  import type { PainelAdmin, PedidoPeaoAdmin } from '@bi/shared';
  import { jogo } from '../lib/conexao.svelte';
  import { guardarSenhaDoAdmin, pedirAoAdmin, senhaDoAdminSalva } from '../lib/admin';
  import { haQuanto } from '../lib/tempo';
  import UsoDoJogo from './UsoDoJogo.svelte';

  const EMOJIS = ['🙂', '😄', '😎', '🤠', '🥳', '🦊', '⚽', '🏐', '🎸', '🎤', '👑', '🌟', '💚', '💙', '❤️', '💜'];
  /** Cada atualização traz as fotos: devagar e só com a página à vista, para não pesar no 4G. */
  const ATUALIZAR_A_CADA = 30_000;
  /** O gerador pede trabalho a cada 30 s; mais de 90 s sem notícia é PC desligado ou gerador fechado. */
  const GERADOR_SUMIDO = 90;

  interface Edicao {
    nome: string;
    emoji: string;
    descricao: string;
    ajuste: string;
  }

  let temSenha = $state(!!senhaDoAdminSalva());
  let senha = $state('');
  let painel = $state.raw<PainelAdmin | null>(null);
  let erroDeEntrada = $state('');
  let edicoes = $state<Record<string, Edicao>>({});
  let ocupado = $state<string | null>(null);
  let confirmando = $state<string | null>(null);
  let aba = $state<'peoes' | 'uso'>('peoes');

  const deEstado = (...estados: PedidoPeaoAdmin['estado'][]) => painel?.pedidos.filter((p) => estados.includes(p.estado)) ?? [];
  const paraAprovar = $derived(deEstado('para_aprovar'));
  const naFila = $derived(deEstado('na_fila', 'gerando'));
  const aprovados = $derived(deEstado('aprovado'));
  const recusados = $derived(deEstado('recusado'));

  const gerador = $derived.by(() => {
    const ha = painel?.geradorVistoHa;
    if (ha === null || ha === undefined) return { ligado: false, texto: 'Gerador do PC desligado: abra o gerar-peoes.bat no PC.' };
    if (ha <= GERADOR_SUMIDO) return { ligado: true, texto: 'Gerador do PC ligado.' };
    return { ligado: false, texto: `Gerador do PC sem notícia ${haQuanto(ha)}: abra o gerar-peoes.bat no PC.` };
  });

  async function atualizar() {
    const r = await pedirAoAdmin<PainelAdmin>('/painel');
    if (!r.ok) {
      temSenha = !!senhaDoAdminSalva();
      if (!temSenha) erroDeEntrada = r.erro;
      else jogo.aviso(r.erro, 'erro');
      return;
    }
    const { pedidos, geradorVistoHa } = r;
    painel = { pedidos, geradorVistoHa };
    // Os campos editados não voltam ao valor do servidor a cada atualização.
    for (const p of pedidos) edicoes[p.id] ??= { nome: p.nome, emoji: p.emoji, descricao: p.descricao, ajuste: p.ajuste ?? '' };
  }

  $effect(() => {
    if (!temSenha) return;
    void atualizar();
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') void atualizar();
    }, ATUALIZAR_A_CADA);
    return () => clearInterval(id);
  });

  function entrar(e: SubmitEvent) {
    e.preventDefault();
    if (!senha.trim()) return;
    guardarSenhaDoAdmin(senha.trim());
    senha = '';
    erroDeEntrada = '';
    temSenha = true;
  }

  async function decidir(id: string, acao: 'aprovar' | 'refazer' | 'recusar', mensagem: string) {
    const e = edicoes[id]!;
    const corpo = acao === 'aprovar' ? { nome: e.nome, emoji: e.emoji, descricao: e.descricao } : acao === 'refazer' ? { ajuste: e.ajuste } : {};
    ocupado = id;
    const r = await pedirAoAdmin(`/pedidos/${id}/${acao}`, corpo);
    ocupado = null;
    confirmando = null;
    if (!r.ok) return jogo.aviso(r.erro, 'erro');
    jogo.aviso(mensagem, 'ok');
    void atualizar();
  }

  function sair() {
    guardarSenhaDoAdmin(null);
    temSenha = false;
    painel = null;
  }
</script>

<main class="admin">
  <header>
    <a class="voltar" href="/">← Jogo</a>
    <h1>🛡️ Admin</h1>
  </header>

  {#if !temSenha}
    <form class="cartao entrada" onsubmit={entrar}>
      <label class="rotulo" for="senha-admin">Senha do admin</label>
      <input id="senha-admin" class="campo" type="password" bind:value={senha} autocomplete="current-password" />
      {#if erroDeEntrada}<p class="erro">{erroDeEntrada}</p>{/if}
      <button class="btn primario" type="submit">Entrar</button>
    </form>
  {:else}
    <div class="abas" role="tablist">
      <button class="aba" role="tab" aria-selected={aba === 'peoes'} onclick={() => (aba = 'peoes')}>🎭 Peões{paraAprovar.length ? ` (${paraAprovar.length})` : ''}</button>
      <button class="aba" role="tab" aria-selected={aba === 'uso'} onclick={() => (aba = 'uso')}>📊 Uso do jogo</button>
    </div>
  {/if}

  {#if temSenha && aba === 'uso'}
    <UsoDoJogo />
    <button class="btn fantasma pequeno" onclick={sair}>Sair do admin neste aparelho</button>
  {:else if temSenha && !painel}
    <p class="fraco">Carregando...</p>
  {:else if temSenha && painel}
    <p class="gerador" class:ligado={gerador.ligado}>{gerador.texto}</p>

    <section>
      <h2>Para aprovar ({paraAprovar.length})</h2>
      {#if !paraAprovar.length}<p class="fraco">Nada esperando você.</p>{/if}
      {#each paraAprovar as p (p.id)}
        {@const e = edicoes[p.id]!}
        <article class="cartao pedido">
          <div class="imagens">
            {#if p.foto}<figure><img src={p.foto} alt={`Foto de ${p.nome}`} /><figcaption>Foto</figcaption></figure>{/if}
            {#if p.figura}<figure class="papelao"><img src={p.figura} alt={`Peão de ${p.nome}`} /><figcaption>Peão</figcaption></figure>{/if}
          </div>
          {#if p.erro}<p class="erro">A última geração falhou: {p.erro}</p>{/if}

          <label class="rotulo" for={`nome-${p.id}`}>Nome</label>
          <input id={`nome-${p.id}`} class="campo" bind:value={e.nome} maxlength="20" />
          <span class="rotulo topo">Emoji (aparece no placar e nas listas)</span>
          <div class="emojis">
            {#each EMOJIS as emoji (emoji)}
              <button class="emoji" class:escolhido={e.emoji === emoji} onclick={() => (e.emoji = emoji)} aria-pressed={e.emoji === emoji}>{emoji}</button>
            {/each}
          </div>
          <label class="rotulo topo" for={`desc-${p.id}`}>Descrição</label>
          <input id={`desc-${p.id}`} class="campo" bind:value={e.descricao} maxlength="60" />

          <div class="acoes">
            <button class="btn verde" disabled={!p.figura || ocupado === p.id} onclick={() => decidir(p.id, 'aprovar', `${e.nome} entrou no jogo!`)}>✅ Aprovar</button>
          </div>
          <label class="rotulo topo" for={`ajuste-${p.id}`}>Pedido para o desenho (opcional)</label>
          <input id={`ajuste-${p.id}`} class="campo" bind:value={e.ajuste} maxlength="200" placeholder="Ex.: mais sorridente, camisa do Verdão" />
          <div class="acoes">
            <button class="btn" disabled={!p.foto || ocupado === p.id} onclick={() => decidir(p.id, 'refazer', 'Voltou para a fila do gerador.')}>🔁 Gerar de novo</button>
            {#if confirmando === p.id}
              <button class="btn perigo" disabled={ocupado === p.id} onclick={() => decidir(p.id, 'recusar', 'Pedido recusado.')}>Sim, recusar</button>
              <button class="btn fantasma" onclick={() => (confirmando = null)}>Cancelar</button>
            {:else}
              <button class="btn fantasma" onclick={() => (confirmando = p.id)}>❌ Recusar</button>
            {/if}
          </div>
        </article>
      {/each}
    </section>

    {#if naFila.length}
      <section>
        <h2>Na fila do gerador ({naFila.length})</h2>
        {#each naFila as p (p.id)}
          <article class="cartao linha">
            {#if p.foto}<img class="mini" src={p.foto} alt="" />{/if}
            <div class="texto">
              <strong>{p.nome}</strong>
              <small class="fraco">{p.estado === 'gerando' ? 'Desenhando no PC...' : 'Esperando o gerador.'}{p.ajuste ? ` Pedido: ${p.ajuste}` : ''}</small>
            </div>
            {#if confirmando === p.id}
              <button class="btn pequeno perigo" onclick={() => decidir(p.id, 'recusar', 'Pedido recusado.')}>Recusar</button>
            {:else}
              <button class="btn pequeno fantasma" onclick={() => (confirmando = p.id)}>❌</button>
            {/if}
          </article>
        {/each}
      </section>
    {/if}

    <section>
      <h2>No jogo ({aprovados.length})</h2>
      {#if !aprovados.length}<p class="fraco">Nenhum peão criado por foto ainda.</p>{/if}
      {#each aprovados as p (p.id)}
        <article class="cartao linha">
          {#if p.figura}<img class="mini papelao" src={p.figura} alt="" />{/if}
          <div class="texto">
            <strong>{p.emoji} {p.nome}</strong>
            <small class="fraco">{p.descricao}</small>
          </div>
          {#if confirmando === p.id}
            <button class="btn pequeno perigo" onclick={() => decidir(p.id, 'recusar', `${p.nome} saiu do jogo.`)}>Tirar</button>
            <button class="btn pequeno fantasma" onclick={() => (confirmando = null)}>Não</button>
          {:else}
            <button class="btn pequeno fantasma" onclick={() => (confirmando = p.id)}>Tirar do jogo</button>
          {/if}
        </article>
      {/each}
    </section>

    {#if recusados.length}
      <section>
        <h2>Recusados ({recusados.length})</h2>
        <p class="fraco">{recusados.map((p) => p.nome).join(', ')}</p>
      </section>
    {/if}

    <button class="btn fantasma pequeno" onclick={sair}>Sair do admin neste aparelho</button>
  {/if}
</main>

<style>
  .admin {
    max-width: 560px;
    margin: 0 auto;
    padding: calc(var(--seg-topo) + 16px) calc(var(--seg-dir) + 16px) calc(var(--seg-baixo) + 32px) calc(var(--seg-esq) + 16px);
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  header { display: flex; align-items: center; gap: 12px; }
  h1 { font-family: var(--f-display); font-size: 24px; margin: 0; }
  h2 { font-family: var(--f-display); font-size: 19px; margin: 8px 0 10px; }
  .abas { display: flex; gap: 6px; padding: 4px; border-radius: 14px; background: var(--painel); }
  .aba { flex: 1; min-height: 42px; border: 0; border-radius: 10px; background: transparent; color: var(--texto-suave); font-weight: 700; font-size: 15px; }
  .aba[aria-selected='true'] { background: #3a3420; color: var(--sol); }
  .voltar { color: var(--texto-suave); text-decoration: none; font-weight: 700; }
  section { display: flex; flex-direction: column; gap: 10px; }
  .entrada { display: flex; flex-direction: column; gap: 10px; }
  .erro { color: #ff9a8a; margin: 4px 0; }
  .gerador { margin: 0; padding: 10px 12px; border-radius: 12px; background: #3a2a1e; color: #ffcf9a; font-weight: 600; }
  .gerador.ligado { background: #1f3a2c; color: #a8e6bf; }
  .imagens { display: flex; gap: 10px; margin-bottom: 12px; }
  figure { flex: 1; margin: 0; display: flex; flex-direction: column; align-items: center; gap: 4px; }
  figure img { width: 100%; max-height: 260px; object-fit: contain; border-radius: 10px; background: #141a26; }
  .papelao img, img.papelao { background: #2e6b45; }
  figcaption { font-size: 13px; color: var(--texto-suave); }
  .campo { width: 100%; }
  .topo { margin-top: 12px; }
  .emojis { display: flex; flex-wrap: wrap; gap: 6px; }
  .emoji { font-size: 24px; width: 44px; height: 44px; border-radius: 10px; border: 2px solid transparent; background: #2a3146; }
  .emoji.escolhido { border-color: var(--sol); background: #3a3420; }
  .acoes { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
  .acoes .btn { flex: 1; min-width: 130px; }
  .perigo { background: #b8352a; color: #fff; border-color: transparent; }
  .linha { display: flex; align-items: center; gap: 12px; }
  .mini { width: 52px; height: 64px; object-fit: contain; border-radius: 8px; background: #141a26; }
  .texto { flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
</style>
