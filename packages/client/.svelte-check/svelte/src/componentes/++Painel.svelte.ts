///<reference types="svelte" />
;// Painel que abre por cima da mesa (folha que sobe de baixo no celular).

import type { Snippet } from 'svelte';

;type $$ComponentProps =  {
    titulo: string;
    /** Sem `aoFechar`, o painel não fecha tocando fora (ex.: leilão). */
    aoFechar?: () => void;
    cor?: string;
    rotuloFechar?: string;
    children: Snippet;
  };function $$render() {

  
  

  let {
    titulo,
    aoFechar,
    cor,
    rotuloFechar = 'Fechar',
    children,
  }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();

  function teclado(e: KeyboardEvent) {
    if (e.key === 'Escape') aoFechar?.();
  }
;
async () => {

 { svelteHTML.createElement("svelte:window", {  "onkeydown":teclado,});}

 { svelteHTML.createElement("div", {     "class":`fundo`,"role":`presentation`,"onclick":() => aoFechar?.(),}); }
 { svelteHTML.createElement("div", {        "class":`painel`,"role":`dialog`,"aria-modal":`true`,"aria-label":titulo,});__sveltets_2_ensureType(String, Number, cor ?? 'var(--sol)');
   { svelteHTML.createElement("header", {});
     { svelteHTML.createElement("h2", {});titulo; }
    if(aoFechar){
       { svelteHTML.createElement("button", {   "class":`btn pequeno fechar`,"onclick":aoFechar,});rotuloFechar; }
    }
   }
   { svelteHTML.createElement("div", { "class":`corpo`,});
    ;__sveltets_2_ensureSnippet(children());
   }
 }


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const Painel__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type Painel__SvelteComponent_ = ReturnType<typeof Painel__SvelteComponent_>;
/*Ωignore_endΩ*/export default Painel__SvelteComponent_;