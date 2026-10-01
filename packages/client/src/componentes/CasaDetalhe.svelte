<script lang="ts">
  import {
    GRUPOS, PEOES, TABULEIRO, acoesDisponiveis, calcularAluguel, formatarReais, seloEstacao, type Acao,
  } from '@bi/shared';
  import { jogo } from '../lib/conexao.svelte';
  import { corDaCasa, ehCompravel, iconeCasa, textoConstrucoes } from '../lib/tabuleiro';
  import Painel from './Painel.svelte';

  let { pos, aoFechar }: { pos: number; aoFechar: () => void } = $props();

  const pub = $derived(jogo.publico!);
  const casa = $derived(TABULEIRO[pos]);
  const posse = $derived(pub.posses[pos]);
  const dono = $derived(posse?.dono ? pub.jogadores.find((j) => j.id === posse.dono) : null);
  const minha = $derived(!!posse && posse.dono === jogo.meuId);
  const selo = $derived(seloEstacao(pub, pos));
  const acoes = $derived(new Set(jogo.tipo === 'jogador' && jogo.meuId ? acoesDisponiveis(pub, jogo.meuId) : []));
  const somaDados = $derived(pub.ultimosDados ? pub.ultimosDados[0] + pub.ultimosDados[1] : 7);
  const aluguel = $derived(ehCompravel(casa) && posse?.dono ? calcularAluguel(pub, pos, somaDados) : null);
  const NIVEIS = ['Sem casa', '1 casa', '2 casas', '3 casas', '4 casas', 'Condomínio'];

  const botoes = $derived.by(() => {
    const lista: { rotulo: string; acao: Acao; classe: string }[] = [];
    if (!posse) return lista;
    if (minha) {
      if (casa.tipo === 'propriedade' && acoes.has('construir') && posse.construcoes < 5 && !posse.hipotecada) {
        lista.push({ rotulo: `🏗️ Construir (${formatarReais(casa.construcao ?? 0)})`, acao: { tipo: 'construir', pos }, classe: 'verde' });
      }
      if (posse.construcoes > 0 && acoes.has('vender_construcao')) {
        lista.push({ rotulo: '🔧 Vender construção', acao: { tipo: 'vender_construcao', pos }, classe: '' });
      }
      if (!posse.hipotecada && posse.construcoes === 0 && acoes.has('hipotecar')) {
        lista.push({ rotulo: `📄 Hipotecar (+${formatarReais(casa.hipoteca ?? 0)})`, acao: { tipo: 'hipotecar', pos }, classe: '' });
      }
      if (posse.hipotecada && acoes.has('deshipotecar')) {
        lista.push({ rotulo: '📄 Tirar a hipoteca', acao: { tipo: 'deshipotecar', pos }, classe: '' });
      }
    } else if (dono && casa.tipo === 'propriedade' && acoes.has('incorporar')) {
      lista.push({ rotulo: `🏢 Incorporar (${formatarReais((casa.preco ?? 0) * 2)})`, acao: { tipo: 'incorporar', pos }, classe: 'primario' });
    }
    return lista;
  });

  let enviando = $state(false);
  async function fazer(acao: Acao) {
    enviando = true;
    await jogo.acao(acao);
    enviando = false;
  }

  const quemEsta = $derived(pub.jogadores.filter((j) => j.pos === pos && !j.falido));
</script>

<Painel titulo={casa.nome} {aoFechar} cor={corDaCasa(casa) ?? undefined}>
  <div class="detalhe">
    <div class="linha-topo">
      <span class="icone">{iconeCasa(casa) || '🏘️'}</span>
      <div>
        {#if casa.grupo}<div class="grupo" style:color={GRUPOS[casa.grupo].cor}>{GRUPOS[casa.grupo].nome}</div>{/if}
        {#if casa.texto}<p class="texto">{casa.texto}</p>{/if}
      </div>
    </div>

    {#if selo}
      <p class="selo">Efeito da estação nesta casa: <b>{selo}</b></p>
    {/if}

    {#if ehCompravel(casa)}
      <dl class="fatos">
        <div><dt>Preço</dt><dd class="dinheiro">{formatarReais(casa.preco ?? 0)}</dd></div>
        <div><dt>Hipoteca</dt><dd>{formatarReais(casa.hipoteca ?? 0)}</dd></div>
        {#if casa.construcao}<div><dt>Cada casa</dt><dd>{formatarReais(casa.construcao)}</dd></div>{/if}
        <div>
          <dt>Dono</dt>
          <dd>
            {#if dono}<b style:color={dono.cor}>{PEOES[dono.peao].emoji} {dono.nome}</b>{:else}Banco do Triângulo{/if}
          </dd>
        </div>
        {#if posse && posse.construcoes > 0}
          <div><dt>Construções</dt><dd>{textoConstrucoes(posse.construcoes)}</dd></div>
        {/if}
        {#if posse?.hipotecada}<div><dt>Situação</dt><dd class="hipo">Hipotecada (não cobra aluguel)</dd></div>{/if}
        {#if aluguel !== null}
          <div class="destaque"><dt>Aluguel agora</dt><dd class="dinheiro">{formatarReais(aluguel)}</dd></div>
        {/if}
      </dl>

      {#if casa.alugueis}
        <table class="alugueis">
          <tbody>
            {#each casa.alugueis as v, i (i)}
              <tr class:atual={posse?.construcoes === i && !!posse?.dono}>
                <td>{NIVEIS[i]}</td>
                <td>{formatarReais(v)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      {:else if casa.tipo === 'transporte'}
        <p class="regra">Aluguel: R$ 50 com 1 companhia de transporte, R$ 100 com 2, R$ 200 com as 3.</p>
      {:else if casa.tipo === 'servico'}
        <p class="regra">Aluguel: 4x a soma dos dados com 1 companhia de serviço, 10x com 2, 20x com 3, 40x com as 4.</p>
      {/if}
    {:else if casa.valor}
      <p class="regra">{casa.tipo === 'imposto' ? 'Pague' : 'Receba'} {formatarReais(casa.valor)}.</p>
    {/if}

    {#if quemEsta.length}
      <p class="quem">Aqui agora: {quemEsta.map((j) => `${PEOES[j.peao].emoji} ${j.nome}`).join(', ')}</p>
    {/if}

    {#if botoes.length}
      <div class="botoes">
        {#each botoes as b (b.rotulo)}
          <button class="btn {b.classe}" disabled={enviando} onclick={() => fazer(b.acao)}>{b.rotulo}</button>
        {/each}
      </div>
    {/if}
  </div>
</Painel>

<style>
  .detalhe { display: flex; flex-direction: column; gap: 12px; }
  .linha-topo { display: flex; gap: 12px; align-items: flex-start; }
  .icone { font-size: 40px; line-height: 1; }
  .grupo { font-weight: 800; font-family: var(--f-display); font-size: 18px; }
  .texto { margin: 2px 0 0; color: var(--texto-suave); }
  .selo { margin: 0; padding: 8px 12px; border-radius: 10px; background: #2d2a1a; color: var(--sol); }
  .fatos { margin: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .fatos div { background: #262c40; border-radius: 10px; padding: 8px 10px; }
  .fatos .destaque { grid-column: 1 / -1; background: #2d2a1a; }
  dt { font-size: 12px; color: var(--texto-fraco); text-transform: uppercase; letter-spacing: .04em; font-weight: 700; }
  dd { margin: 2px 0 0; font-weight: 700; }
  .hipo { color: #ffb3b3; }
  .alugueis { width: 100%; border-collapse: collapse; font-size: 15px; }
  .alugueis td { padding: 6px 10px; border-bottom: 1px solid rgba(255, 255, 255, .06); }
  .alugueis td:last-child { text-align: right; font-variant-numeric: tabular-nums; font-weight: 700; }
  .alugueis tr.atual { background: #3a3420; color: var(--sol); }
  .regra { margin: 0; color: var(--texto-suave); }
  .quem { margin: 0; font-weight: 600; }
  .botoes { display: flex; flex-direction: column; gap: 8px; }
</style>
