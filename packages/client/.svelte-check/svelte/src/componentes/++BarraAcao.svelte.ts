///<reference types="svelte" />
;// Barra de ação fixa embaixo: os botões vêm de acoesDisponiveis (o motor decide o que pode).

import { acoesDisponiveis, formatarReais, type Acao } from '@bi/shared';
import { jogo } from '../lib/conexao.svelte';
import { nomeJogador } from '../lib/eventos';
;

  type Atalho = 'negociar' | 'jogadores' | 'historico' | 'automatico';;
;type $$ComponentProps =  { abrir: (p: Atalho) => void; rotuloAutomatico: string | null };function $$render() {

  
  
  
  


  let { abrir, rotuloAutomatico }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();

  const pub = $derived(jogo.publico!);
  const acoes = $derived(new Set(jogo.meuId ? acoesDisponiveis(pub, jogo.meuId) : []));
  const propostasRecebidas = $derived(jogo.privado?.propostas.filter((p) => p.para === jogo.meuId).length ?? 0);
  const daVez = $derived(pub.jogadores[pub.vez]);

  let enviando = $state(false);
  let confirmandoFalencia = $state(false);

  async function fazer(acao: Acao) {
    enviando = true;
    await jogo.acao(acao);
    enviando = false;
    confirmandoFalencia = false;
  }

  const principais = $derived.by(() => {
    const lista: { rotulo: string; acao: Acao; classe: string }[] = [];
    if (acoes.has('rolar')) lista.push({ rotulo: '🎲 Rolar dados', acao: { tipo: 'rolar' }, classe: 'primario' });
    if (acoes.has('comprar')) {
      const preco = pub.compraPendente?.preco;
      lista.push({ rotulo: `Comprar${preco !== undefined ? ' ' + formatarReais(preco) : ''}`, acao: { tipo: 'comprar' }, classe: 'verde' });
    }
    if (acoes.has('recusar_compra')) {
      lista.push({ rotulo: pub.regras.leilaoObrigatorio ? 'Recusar (vai a leilão)' : 'Recusar', acao: { tipo: 'recusar_compra' }, classe: '' });
    }
    if (acoes.has('pagar_fianca')) lista.push({ rotulo: 'Pagar fiança', acao: { tipo: 'pagar_fianca' }, classe: '' });
    if (acoes.has('usar_habeas_corpus')) lista.push({ rotulo: '📜 Usar Habeas Corpus', acao: { tipo: 'usar_habeas_corpus' }, classe: '' });
    if (acoes.has('pagar_divida')) lista.push({ rotulo: 'Pagar dívida', acao: { tipo: 'pagar_divida' }, classe: 'verde' });
    if (acoes.has('encerrar_vez')) lista.push({ rotulo: 'Encerrar a vez ✓', acao: { tipo: 'encerrar_vez' }, classe: 'primario' });
    return lista;
  });

  const espera = $derived.by(() => {
    if (!daVez) return '';
    if (pub.fase === 'leilao') return 'Leilão em andamento...';
    if (pub.fase === 'votacao') return 'Votação do desafio...';
    if (pub.fase === 'divida' && pub.divida) return `${nomeJogador(pub, pub.divida.devedor)} está levantando dinheiro...`;
    if (daVez.id === jogo.meuId) return 'Você pode negociar, construir ou hipotecar.';
    return `Vez de ${daVez.nome}. Aguarde, sô...`;
  });
;
async () => {

 { svelteHTML.createElement("nav", {   "class":`barra`,"aria-label":`Ações`,});
  if(confirmandoFalencia){
     { svelteHTML.createElement("div", { "class":`confirma`,});
       { svelteHTML.createElement("span", {});      }
       { svelteHTML.createElement("div", { "class":`linha`,});
         { svelteHTML.createElement("button", {     "class":`btn perigo`,"disabled":enviando,"onclick":() => fazer({ tipo: 'declarar_falencia' }),});  }
         { svelteHTML.createElement("button", {   "class":`btn`,"onclick":() => (confirmandoFalencia = false),});  }
       }
     }
  }else{
     { svelteHTML.createElement("div", { "class":`principais`,});
      if(rotuloAutomatico){
         { svelteHTML.createElement("button", {   "class":`btn primario`,"onclick":() => abrir('automatico'),});rotuloAutomatico; }
      }
         for(let b of __sveltets_2_ensureArray(principais)){b.acao.tipo;
         { svelteHTML.createElement("button", {     "class":`btn ${b.classe}`,"disabled":enviando,"onclick":() => fazer(b.acao),});b.rotulo; }
      }
      if(acoes.has('declarar_falencia')){
         { svelteHTML.createElement("button", {   "class":`btn perigo pequeno-f`,"onclick":() => (confirmandoFalencia = true),});  }
      }
      if(!principais.length && !rotuloAutomatico){
         { svelteHTML.createElement("p", { "class":`espera`,});espera; }
      }
     }
  }
   { svelteHTML.createElement("div", { "class":`secundarias`,});
     { svelteHTML.createElement("button", {   "class":`btn pequeno`,"onclick":() => abrir('negociar'),});
       if(propostasRecebidas > 0){ { svelteHTML.createElement("span", { "class":`badge`,});propostasRecebidas; }}
     }
     { svelteHTML.createElement("button", {   "class":`btn pequeno`,"onclick":() => abrir('jogadores'),});  }
     { svelteHTML.createElement("button", {   "class":`btn pequeno`,"onclick":() => abrir('historico'),});  }
   }
 }


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const BarraAcao__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type BarraAcao__SvelteComponent_ = ReturnType<typeof BarraAcao__SvelteComponent_>;
/*Ωignore_endΩ*/export default BarraAcao__SvelteComponent_;