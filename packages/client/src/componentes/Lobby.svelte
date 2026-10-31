<script lang="ts">
  import { formatarReais, type Regras } from '@bi/shared';
  import { jogo } from '../lib/conexao.svelte';
  import { infoDoPeao, listaDePeoes } from '../lib/peoes.svelte';

  type ChaveLiga = 'propriedadesIniciais' | 'construcaoPorIgual' | 'aluguelDobroGrupoCompleto'
    | 'condominioCom3Casas' | 'incorporadora' | 'fimNaPrimeiraFalencia';

  const LIGA_DESLIGA: { chave: ChaveLiga; titulo: string; explica: string }[] = [
    { chave: 'propriedadesIniciais', titulo: '3 propriedades no início', explica: 'Cada um recebe 3 propriedades sorteadas, pagando o preço de tabela.' },
    { chave: 'construcaoPorIgual', titulo: 'Construção por igual', explica: 'Só constrói a próxima casa quando as suas casas do grupo estiverem iguais.' },
    { chave: 'aluguelDobroGrupoCompleto', titulo: 'Grupo completo cobra o dobro', explica: 'Aluguel em dobro para grupo completo sem casas.' },
    { chave: 'condominioCom3Casas', titulo: 'Condomínio com 3 casas', explica: 'O condomínio vem depois de 3 casas, em vez de 4.' },
    { chave: 'incorporadora', titulo: 'Incorporadora', explica: 'Com 2 de 3 lotes, compre o terceiro do adversário por 2x o preço (uma vez por partida).' },
    { chave: 'fimNaPrimeiraFalencia', titulo: 'Acaba na primeira falência', explica: 'Quando alguém falir, vence o maior patrimônio.' },
  ];

  const sala = $derived(jogo.sala!);
  const regras = $derived(sala.regras);
  const anfitriao = $derived(jogo.souAnfitriao);
  const eu = $derived(sala.jogadores.find((j) => j.id === jogo.meuId));
  /** Quem está escolhendo peão: eu (null) ou um bot (id), quando sou o anfitrião. */
  let escolhendoPara = $state<string | null>(null);
  const alvoDoPeao = $derived(sala.jogadores.find((j) => j.id === (escolhendoPara ?? jogo.meuId)));
  const peoesUsados = $derived(new Set(sala.jogadores.filter((j) => j.id !== alvoDoPeao?.id).map((j) => j.peao)));
  const podeComecar = $derived(sala.jogadores.length >= 2);
  let escolhendoPeao = $state(false);
  let saindo = $state(false);

  function mudar(parcial: Partial<Regras>) {
    void jogo.configurarRegras(parcial);
  }

  function ligar(chave: ChaveLiga, valor: boolean) {
    const parcial: Partial<Regras> = {};
    parcial[chave] = valor;
    mudar(parcial);
  }

  function numero(e: Event, chave: 'dinheiroInicial' | 'segundosTurno' | 'minutosLimite') {
    const parcial: Partial<Regras> = {};
    parcial[chave] = Number((e.currentTarget as HTMLSelectElement).value);
    mudar(parcial);
  }
</script>

<main class="lobby">
  <div class="fundo-arte" aria-hidden="true"></div>
  <img class="marca" src="/arte/logo/logo.webp" alt="Banco Imobiliário Uberlândia" width="640" height="399" />
  <section class="cartao topo">
    <div class="codigo-bloco">
      <span class="rotulo">Código da sala</span>
      <div class="codigo">{sala.codigo}</div>
      <p class="fraco url">{sala.url}</p>
    </div>
    <img class="qr" src={`/api/qr?sala=${sala.codigo}`} alt={`QR code da sala ${sala.codigo}`} />
  </section>

  <section class="cartao">
    <h2>Jogadores ({sala.jogadores.length}/6)</h2>
    <ul class="jogadores">
      {#each sala.jogadores as j (j.id)}
        <li style:--cor={j.cor}>
          <span class="emoji">{infoDoPeao(j.peao).emoji}</span>
          <span class="nome">
            {j.nome}{#if j.id === jogo.meuId} <small>(você)</small>{/if}
            <small class="fraco">{infoDoPeao(j.peao).nome}{j.anfitriao ? ' · anfitrião' : ''}</small>
          </span>
          {#if j.bot}
            <span class="status on">🤖 bot</span>
            {#if anfitriao}
              <button class="btn pequeno fantasma" aria-label={`Trocar o peão de ${j.nome}`} onclick={() => { escolhendoPara = j.id; escolhendoPeao = true; }}>Peão</button>
              <button class="btn pequeno fantasma" aria-label={`Tirar ${j.nome} da sala`} onclick={() => jogo.removerBot(j.id)}>Tirar</button>
            {/if}
          {:else}
            <span class="status" class:on={j.conectado}>{j.conectado ? 'online' : 'fora'}</span>
          {/if}
        </li>
      {/each}
    </ul>
    {#if eu}
      <button class="btn pequeno" onclick={() => { escolhendoPara = null; escolhendoPeao = !escolhendoPeao; }}>
        {escolhendoPeao ? 'Fechar' : 'Trocar meu peão'}
      </button>
    {/if}
    {#if escolhendoPeao && alvoDoPeao}
      {#if escolhendoPara}<p class="fraco">Peão de {alvoDoPeao.nome}:</p>{/if}
        <div class="peoes">
          {#each listaDePeoes() as p (p)}
            <button
              class="peao"
              class:escolhido={alvoDoPeao.peao === p}
              disabled={peoesUsados.has(p)}
              onclick={() => { void jogo.trocarPeao(p, escolhendoPara ?? undefined); escolhendoPeao = false; escolhendoPara = null; }}
            >
              <span>{infoDoPeao(p).emoji}</span>
              <small>{infoDoPeao(p).nome}</small>
            </button>
          {/each}
        </div>
    {/if}
    {#if anfitriao && sala.jogadores.length < 6}
      <button class="btn pequeno" onclick={() => jogo.adicionarBot()}>🤖 Adicionar bot</button>
    {/if}
    {#if sala.telaPrincipalAtiva}
      <p class="tela-ok">📺 Tela principal conectada</p>
    {/if}
  </section>

  <section class="cartao">
    <h2>Regras da partida</h2>
    {#if !anfitriao}<p class="fraco">Só o anfitrião muda as regras.</p>{/if}

    <div class="numeros">
      <label>
        <span class="rotulo">Dinheiro inicial</span>
        <select class="campo" value={regras.dinheiroInicial} disabled={!anfitriao} onchange={(e) => numero(e, 'dinheiroInicial')}>
          {#each [1000, 1500, 2000, 2500, 3000] as v (v)}<option value={v}>{formatarReais(v)}</option>{/each}
        </select>
      </label>
      <label>
        <span class="rotulo">Tempo por turno</span>
        <select class="campo" value={regras.segundosTurno} disabled={!anfitriao} onchange={(e) => numero(e, 'segundosTurno')}>
          {#each [[0, 'Sem limite'], [60, '1 min'], [90, '1 min 30'], [120, '2 min'], [180, '3 min'], [300, '5 min']] as [v, t] (v)}
            <option value={v}>{t}</option>
          {/each}
        </select>
      </label>
      <label>
        <span class="rotulo">Fim por tempo</span>
        <select class="campo" value={regras.minutosLimite} disabled={!anfitriao} onchange={(e) => numero(e, 'minutosLimite')}>
          {#each [[0, 'Desligado'], [30, '30 min'], [45, '45 min'], [60, '60 min'], [90, '90 min'], [120, '2 horas']] as [v, t] (v)}
            <option value={v}>{t}</option>
          {/each}
        </select>
      </label>
    </div>

    <ul class="regras">
      {#each LIGA_DESLIGA as r (r.chave)}
        <li>
          <label class="regra">
            <span class="texto-regra">
              <b>{r.titulo}</b>
              <small class="suave">{r.explica}</small>
            </span>
            <input
              type="checkbox"
              class="chave"
              checked={regras[r.chave]}
              disabled={!anfitriao}
              onchange={(e) => ligar(r.chave, e.currentTarget.checked)}
            />
          </label>
        </li>
      {/each}
    </ul>
  </section>

  <div class="rodape">
    {#if anfitriao}
      <button class="btn primario largo" disabled={!podeComecar} onclick={() => jogo.iniciarPartida()}>
        {podeComecar ? 'Começar partida' : 'Esperando mais 1 jogador (ou adicione um bot)...'}
      </button>
    {:else}
      <p class="esperando">Esperando o anfitrião começar a partida...</p>
    {/if}
    {#if saindo}
      <div class="linha">
        <button class="btn perigo" onclick={() => jogo.sairSala()}>Sair mesmo</button>
        <button class="btn" onclick={() => (saindo = false)}>Ficar</button>
      </div>
    {:else}
      <button class="btn fantasma pequeno" onclick={() => (saindo = true)}>Sair da sala</button>
    {/if}
  </div>
</main>

<style>
  .lobby {
    position: relative;
    isolation: isolate;
    max-width: 560px;
    margin: 0 auto;
    padding: calc(var(--seg-topo) + 14px) calc(var(--seg-dir) + 16px) calc(var(--seg-baixo) + 150px) calc(var(--seg-esq) + 16px);
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  /* Fundo decorativo: a cor sólida de reserva vem do body; o gradiente escurece a foto para o texto continuar legível. */
  .fundo-arte {
    position: fixed; inset: 0; z-index: -1;
    background:
      linear-gradient(rgba(20, 24, 33, .72), rgba(20, 24, 33, .9)),
      url('/arte/telas/espera-retrato.webp') center / cover no-repeat;
  }
  @media (orientation: landscape) and (min-width: 700px) {
    .fundo-arte {
      background:
        linear-gradient(rgba(20, 24, 33, .72), rgba(20, 24, 33, .9)),
        url('/arte/telas/espera-paisagem.webp') center / cover no-repeat;
    }
  }
  .marca { display: block; width: min(52%, 200px); height: auto; margin: 0 auto; filter: drop-shadow(0 4px 10px rgba(0, 0, 0, .45)); }
  h2 { font-size: 22px; margin-bottom: 8px; }
  .topo { display: flex; gap: 12px; align-items: center; justify-content: space-between; }
  .codigo-bloco { min-width: 0; }
  .codigo { font-family: var(--f-display); font-weight: 800; font-size: 56px; line-height: 1; letter-spacing: .1em; color: var(--sol); }
  .url { font-size: 12px; margin: 6px 0 0; word-break: break-all; }
  .qr { width: 120px; height: 120px; background: #fff; border-radius: 10px; padding: 4px; flex: none; }
  .jogadores { list-style: none; margin: 0 0 10px; padding: 0; display: flex; flex-direction: column; gap: 6px; }
  .jogadores li {
    display: flex; align-items: center; gap: 10px;
    padding: 8px 10px; border-radius: 12px; background: #2a3146;
    border-left: 6px solid var(--cor);
  }
  .jogadores .emoji { font-size: 28px; }
  .nome { flex: 1; font-weight: 700; display: flex; flex-direction: column; }
  .nome small { font-weight: 500; font-size: 12px; }
  .status { font-size: 12px; font-weight: 700; padding: 2px 8px; border-radius: 99px; background: #4a2a2a; color: #ffb3b3; }
  .status.on { background: #173d2a; color: #8ff0bf; }
  .peoes { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; margin-top: 8px; }
  .peao { display: flex; flex-direction: column; align-items: center; padding: 6px 2px; border-radius: 10px; border: 2px solid transparent; background: #2a3146; font-size: 24px; }
  .peao small { font-size: 9.5px; line-height: 1.1; color: var(--texto-suave); text-align: center; }
  .peao.escolhido { border-color: var(--sol); }
  .peao:disabled { opacity: .3; }
  .tela-ok { margin: 10px 0 0; color: #8ff0bf; font-weight: 700; }
  .numeros { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; margin-bottom: 10px; }
  .numeros .rotulo { font-size: 11px; }
  .numeros .campo { padding: 8px 6px; min-height: 44px; font-size: 15px; }
  .regras { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; }
  .regra { display: flex; gap: 12px; align-items: center; padding: 10px 2px; border-bottom: 1px solid rgba(255, 255, 255, .06); cursor: pointer; }
  .texto-regra { flex: 1; display: flex; flex-direction: column; gap: 2px; }
  .texto-regra small { font-size: 13px; line-height: 1.25; }
  .chave {
    appearance: none; -webkit-appearance: none;
    width: 52px; height: 30px; border-radius: 99px; background: #444b5e; position: relative; flex: none; cursor: pointer;
    transition: background .15s;
  }
  .chave::after {
    content: ''; position: absolute; top: 3px; left: 3px; width: 24px; height: 24px; border-radius: 50%; background: #fff;
    transition: transform .15s;
  }
  .chave:checked { background: var(--verde); }
  .chave:checked::after { transform: translateX(22px); }
  .chave:disabled { opacity: .55; }
  .rodape {
    position: fixed; left: 0; right: 0; bottom: 0; z-index: 20;
    padding: 12px calc(var(--seg-dir) + 16px) calc(var(--seg-baixo) + 12px) calc(var(--seg-esq) + 16px);
    background: linear-gradient(transparent, var(--fundo) 30%);
    display: flex; flex-direction: column; gap: 6px; align-items: center;
  }
  .largo { width: 100%; max-width: 528px; }
  .esperando { margin: 0; font-weight: 700; color: var(--texto-suave); text-align: center; }
  .linha { display: flex; gap: 8px; }
</style>
