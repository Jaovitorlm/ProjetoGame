///<reference types="svelte" />
;// Painel privado: o que só eu vejo (dinheiro, posses por cor, cartas guardadas).

import { GRUPOS, PEOES, TABULEIRO, formatarReais, patrimonio } from '@bi/shared';
import { jogo } from '../lib/conexao.svelte';
import { possesDe } from '../lib/tabuleiro';
import ChipPosse from './ChipPosse.svelte';

;type $$ComponentProps =  { aoTocarCasa: (pos: number) => void };function $$render() {

  
  
  
  
  

  let { aoTocarCasa }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();

  const pub = $derived(jogo.publico!);
  const eu = $derived(jogo.eu);
  const grupos = $derived.by(() => {
    if (!jogo.meuId) return [];
    const mapa = new Map<string, { nome: string; cor: string; posses: number[] }>();
    for (const pos of possesDe(pub, jogo.meuId)) {
      const c = TABULEIRO[pos];
      const chave = c.grupo ?? c.tipo;
      const nome = c.grupo ? GRUPOS[c.grupo].nome : c.tipo === 'transporte' ? 'Transporte' : 'Serviços';
      const cor = c.grupo ? GRUPOS[c.grupo].cor : '#9aa3b5';
      const g = mapa.get(chave) ?? { nome, cor, posses: [] };
      g.posses.push(pos);
      mapa.set(chave, g);
    }
    return [...mapa.values()];
  });
  const habeas = $derived(jogo.privado?.cartasGuardadas.filter((c) => c === 'habeas_corpus').length ?? 0);
;
async () => {

if(eu){
   { svelteHTML.createElement("section", {  "class":`privado`,});__sveltets_2_ensureType(String, Number, eu.cor);
     { svelteHTML.createElement("div", { "class":`topo`,});
       { svelteHTML.createElement("span", { "class":`emoji`,});PEOES[eu.peao].emoji; }
       { svelteHTML.createElement("div", { "class":`quem`,});
         { svelteHTML.createElement("b", {});eu.nome; }
         { svelteHTML.createElement("small", { "class":`fraco`,}); formatarReais(patrimonio(pub, eu.id)); }
       }
       { svelteHTML.createElement("span", { "class":`dinheiro grande`,});formatarReais(eu.dinheiro); }
     }

    if(eu.naCadeia){
       { svelteHTML.createElement("p", { "class":`aviso`,});      eu.tentativasCadeia;   }
    }
    if(eu.falido){
       { svelteHTML.createElement("p", { "class":`aviso`,});      }
    }

    if(habeas > 0){
       { svelteHTML.createElement("div", { "class":`carta-guardada`,});  habeas > 1 ? ` x${habeas}` : '';     }
    }

     { svelteHTML.createElement("h3", {});  }
       for(let g of __sveltets_2_ensureArray(grupos)){g.nome;
       { svelteHTML.createElement("div", { "class":`grupo`,});
         { svelteHTML.createElement("span", {  "class":`nome-grupo`,});__sveltets_2_ensureType(String, Number, g.cor);g.nome; }
         { svelteHTML.createElement("div", { "class":`chips`,});
             for(let pos of __sveltets_2_ensureArray(g.posses)){pos;
             { const $$_essoPpihC3C = __sveltets_2_ensureComponent(ChipPosse); new $$_essoPpihC3C({ target: __sveltets_2_any(), props: {   pos,"aoTocar":() => aoTocarCasa(pos),}});}
          }
         }
       }
    }
       { svelteHTML.createElement("p", { "class":`fraco`,});    }
    
   }
}


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const PainelPrivado__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type PainelPrivado__SvelteComponent_ = ReturnType<typeof PainelPrivado__SvelteComponent_>;
/*Ωignore_endΩ*/export default PainelPrivado__SvelteComponent_;