///<reference types="svelte" />
;
import { ESTACOES, LISTA_ESTACOES } from '@bi/shared';
import { jogo } from '../lib/conexao.svelte';
import Painel from './Painel.svelte';

;type $$ComponentProps =  { aoFechar: () => void };function $$render() {

  
  
  

  let { aoFechar }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();

  const atual = $derived(jogo.publico?.estacao);
;
async () => {

 { const $$_leniaP0C = __sveltets_2_ensureComponent(Painel); new $$_leniaP0C({ target: __sveltets_2_any(), props: {  children:() => { return __sveltets_2_any(0); },"titulo":`🌦️ Estações`,aoFechar,}});
   { svelteHTML.createElement("p", { "class":`intro`,});
                        
   }
   { svelteHTML.createElement("ul", { "class":`estacoes`,});
       for(let e of __sveltets_2_ensureArray(LISTA_ESTACOES)){e;
       { svelteHTML.createElement("li", { });e === atual;
         { svelteHTML.createElement("span", { "class":`emoji`,});ESTACOES[e].emoji; }
         { svelteHTML.createElement("div", {});
           { svelteHTML.createElement("b", {});ESTACOES[e].nome;e === atual ? ' (agora)' : ''; }
           { svelteHTML.createElement("p", {});ESTACOES[e].efeito; }
         }
       }
    }
   }
 Painel}


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const Estacoes__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type Estacoes__SvelteComponent_ = ReturnType<typeof Estacoes__SvelteComponent_>;
/*Ωignore_endΩ*/export default Estacoes__SvelteComponent_;