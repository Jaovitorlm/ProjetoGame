///<reference types="svelte" />
;
import { jogo } from '../lib/conexao.svelte';
import Painel from './Painel.svelte';

;type $$ComponentProps =  { aoFechar: () => void };function $$render() {

  
  

  let { aoFechar }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();

  const linhas = $derived([...(jogo.publico?.historico ?? [])].reverse());
;
async () => {

 { const $$_leniaP0C = __sveltets_2_ensureComponent(Painel); new $$_leniaP0C({ target: __sveltets_2_any(), props: {  children:() => { return __sveltets_2_any(0); },"titulo":`📜 Histórico`,aoFechar,}});
   { svelteHTML.createElement("ol", { "class":`historico`,});
        for(let linha of __sveltets_2_ensureArray(linhas)){let i = 1;i;
       { svelteHTML.createElement("li", {});linha; }
    }
       { svelteHTML.createElement("li", { "class":`fraco`,});   }
    
   }
 Painel}


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const Historico__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type Historico__SvelteComponent_ = ReturnType<typeof Historico__SvelteComponent_>;
/*Ωignore_endΩ*/export default Historico__SvelteComponent_;