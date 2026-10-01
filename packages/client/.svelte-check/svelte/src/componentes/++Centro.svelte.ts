///<reference types="svelte" />
;// Centro do tabuleiro: estação atual, dados e o último acontecimento.

import { ESTACOES } from '@bi/shared';
import { jogo } from '../lib/conexao.svelte';
import { nomeJogador } from '../lib/eventos';
import Dados from './Dados.svelte';

;type $$ComponentProps =  { grande?: boolean; aoTocarEstacao?: () => void };function $$render() {

  
  
  
  
  

  let { grande = false, aoTocarEstacao }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();

  const pub = $derived(jogo.publico!);
  const est = $derived(ESTACOES[pub.estacao]);
  const ultimo = $derived(jogo.feed[0]?.texto ?? pub.historico[pub.historico.length - 1] ?? '');
  const daVez = $derived(pub.jogadores[pub.vez]);
;
async () => {

 { svelteHTML.createElement("div", {  "class":`centro estacao-${pub.estacao}`,});grande;
   { svelteHTML.createElement("button", {     "class":`estacao`,"onclick":() => aoTocarEstacao?.(),"disabled":!aoTocarEstacao,});
     { svelteHTML.createElement("span", { "class":`emoji`,});est.emoji; }
     { svelteHTML.createElement("span", { "class":`nome`,});est.nome; }
    if(grande){ { svelteHTML.createElement("span", { "class":`efeito`,});est.efeito; }}
   }
   { svelteHTML.createElement("div", { "class":`dados`,}); { const $$_sodaD2C = __sveltets_2_ensureComponent(Dados); new $$_sodaD2C({ target: __sveltets_2_any(), props: {    "dados":pub.ultimosDados,"rolagem":jogo.rolagem,}});} }
  if(daVez){
     { svelteHTML.createElement("div", { "class":`vez`,});   { svelteHTML.createElement("b", { });__sveltets_2_ensureType(String, Number, daVez.cor);nomeJogador(pub, daVez.id); } }
  }
  ultimo; {
     { svelteHTML.createElement("p", { "class":`ultimo`,});ultimo; }
  }
 }


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const Centro__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type Centro__SvelteComponent_ = ReturnType<typeof Centro__SvelteComponent_>;
/*Ωignore_endΩ*/export default Centro__SvelteComponent_;