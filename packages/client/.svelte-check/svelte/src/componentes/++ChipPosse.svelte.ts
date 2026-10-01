///<reference types="svelte" />
;
import { TABULEIRO } from '@bi/shared';
import { jogo } from '../lib/conexao.svelte';
import { corDaCasa, iconeCasa, nomeCurto, textoConstrucoes } from '../lib/tabuleiro';

;type $$ComponentProps =  { pos: number; aoTocar?: () => void; marcado?: boolean };function $$render() {

  
  
  

  let { pos, aoTocar, marcado }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();

  const casa = $derived(TABULEIRO[pos]);
  const posse = $derived(jogo.publico?.posses[pos]);
;
async () => {

  { svelteHTML.createElement("button", {         "class":`chip`,"onclick":() => aoTocar?.(),"aria-pressed":marcado,});posse?.hipotecada;marcado;__sveltets_2_ensureType(String, Number, corDaCasa(casa) ?? '#9aa3b5');
   { svelteHTML.createElement("span", { "class":`cor`,});corDaCasa(casa) ? '' : iconeCasa(casa); }
   { svelteHTML.createElement("span", { "class":`nome`,});nomeCurto(pos); }
  if(posse && posse.construcoes > 0){ { svelteHTML.createElement("span", { "class":`cons`,});textoConstrucoes(posse.construcoes); }}
  if(posse?.hipotecada){ { svelteHTML.createElement("span", { "class":`hip`,});  }}
 }


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const ChipPosse__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type ChipPosse__SvelteComponent_ = ReturnType<typeof ChipPosse__SvelteComponent_>;
/*Ωignore_endΩ*/export default ChipPosse__SvelteComponent_;