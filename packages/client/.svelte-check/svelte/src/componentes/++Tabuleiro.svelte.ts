///<reference types="svelte" />
;// Tabuleiro em grade 11x11: o mesmo componente serve o celular (compacto) e a tela principal (grande).

import type { Snippet } from 'svelte';
import { PEOES, TABULEIRO, formatarReais, seloEstacao, type EstadoPublico } from '@bi/shared';
import { corDaCasa, ehCompravel, iconeCasa, nomeCurto, posicaoNaGrade, textoConstrucoes } from '../lib/tabuleiro';

;type $$ComponentProps =  {
    publico: EstadoPublico;
    grande?: boolean;
    /** Casa em evidência (compra pendente, leilão). */
    destaque?: number | null;
    aoTocar?: (pos: number) => void;
    centro?: Snippet;
  };function $$render() {

  
  
  
  

  let {
    publico,
    grande = false,
    destaque = null,
    aoTocar,
    centro,
  }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();

  const corDono = $derived.by(() => {
    const mapa = new Map<string, string>();
    for (const j of publico.jogadores) mapa.set(j.id, j.cor);
    return mapa;
  });

  const peoesPorCasa = $derived.by(() => {
    const mapa = new Map<number, { emoji: string; cor: string; vez: boolean }[]>();
    publico.jogadores.forEach((j, i) => {
      if (j.falido) return;
      const lista = mapa.get(j.pos) ?? [];
      lista.push({ emoji: PEOES[j.peao].emoji, cor: j.cor, vez: i === publico.vez });
      mapa.set(j.pos, lista);
    });
    return mapa;
  });
;
async () => {

 { svelteHTML.createElement("div", {  "class":`tabuleiro`,});grande;
     for(let c of __sveltets_2_ensureArray(TABULEIRO)){c.pos;
    const g = posicaoNaGrade(c.pos);
    const posse = publico.posses[c.pos];
    const cor = corDaCasa(c);
    const dono = posse?.dono ? corDono.get(posse.dono) : undefined;
    const selo = seloEstacao(publico, c.pos);
    const peoes = peoesPorCasa.get(c.pos);
     { svelteHTML.createElement("button", {              "class":`casa ${g.lado}`,"onclick":() => aoTocar?.(c.pos),"aria-label":c.nome,});!!dono;posse?.hipotecada;destaque === c.pos;__sveltets_2_ensureType(String, Number, g.linha);__sveltets_2_ensureType(String, Number, g.coluna);__sveltets_2_ensureType(String, Number, cor ?? 'transparent');__sveltets_2_ensureType(String, Number, dono ?? 'transparent');
      if(cor){ { svelteHTML.createElement("span", { "class":`faixa`,}); }}
       { svelteHTML.createElement("span", { "class":`conteudo`,});
        if(!cor){ { svelteHTML.createElement("span", { "class":`icone`,});iconeCasa(c); }}
         { svelteHTML.createElement("span", { "class":`nome`,});grande ? c.nome : nomeCurto(c.pos); }
        if(posse && posse.construcoes > 0){
           { svelteHTML.createElement("span", { "class":`construcoes`,});textoConstrucoes(posse.construcoes); }
        } else if (ehCompravel(c) && !posse?.dono){
           { svelteHTML.createElement("span", { "class":`preco`,});grande ? formatarReais(c.preco ?? 0) : c.preco; }
        }
       }
      if(selo){ { svelteHTML.createElement("span", { "class":`selo`,});selo; }}
      if(peoes){
         { svelteHTML.createElement("span", { "class":`peoes`,});
              for(let p of __sveltets_2_ensureArray(peoes)){let i = 1;i;
             { svelteHTML.createElement("span", {   "class":`peao`,});p.vez;__sveltets_2_ensureType(String, Number, p.cor);p.emoji; }
          }
         }
      }
     }
  }
   { svelteHTML.createElement("div", { "class":`centro`,});
    ;__sveltets_2_ensureSnippet(centro?.());
   }
 }


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const Tabuleiro__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type Tabuleiro__SvelteComponent_ = ReturnType<typeof Tabuleiro__SvelteComponent_>;
/*Ωignore_endΩ*/export default Tabuleiro__SvelteComponent_;