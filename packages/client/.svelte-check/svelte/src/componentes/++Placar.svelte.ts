///<reference types="svelte" />
;// Placar público: usado no painel Jogadores do celular e na tela principal.

import { PEOES, formatarReais, patrimonio } from '@bi/shared';
import { jogo } from '../lib/conexao.svelte';
import { possesDe } from '../lib/tabuleiro';
import ChipPosse from './ChipPosse.svelte';

;type $$ComponentProps =  { detalhado?: boolean; aoTocarCasa?: (pos: number) => void };function $$render() {

  
  
  
  
  

  let { detalhado = false, aoTocarCasa }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();

  const pub = $derived(jogo.publico!);
  const conectados = $derived(new Map(jogo.sala?.jogadores.map((j) => [j.id, j.conectado]) ?? []));
;
async () => {

 { svelteHTML.createElement("ul", { "class":`placar`,});
      for(let j of __sveltets_2_ensureArray(pub.jogadores)){let i = 1;j.id;
     { svelteHTML.createElement("li", {   });__sveltets_2_ensureType(String, Number, j.cor);i === pub.vez;j.falido;
       { svelteHTML.createElement("div", { "class":`linha`,});
         { svelteHTML.createElement("span", { "class":`emoji`,});PEOES[j.peao].emoji; }
         { svelteHTML.createElement("span", { "class":`nome`,});
           { svelteHTML.createElement("b", {});j.nome;j.id === jogo.meuId ? ' (você)' : ''; }
           { svelteHTML.createElement("small", {});
            if(i === pub.vez){ { svelteHTML.createElement("span", { "class":`tag vez-tag`,});  }}
            if(j.naCadeia){ { svelteHTML.createElement("span", { "class":`tag`,});   }}
            if(j.falido){ { svelteHTML.createElement("span", { "class":`tag`,});  }}
            if(conectados.get(j.id) === false){ { svelteHTML.createElement("span", { "class":`tag fora`,});  }}
            if((pub.qtdCartasGuardadas[j.id] ?? 0) > 0){ { svelteHTML.createElement("span", { "class":`tag`,});   }}
           }
         }
         { svelteHTML.createElement("span", { "class":`valores`,});
           { svelteHTML.createElement("span", { "class":`dinheiro`,});formatarReais(j.dinheiro); }
           { svelteHTML.createElement("small", { "class":`fraco`,}); formatarReais(patrimonio(pub, j.id)); }
         }
       }
      if(detalhado){
         { svelteHTML.createElement("div", { "class":`chips`,});
             for(let pos of __sveltets_2_ensureArray((possesDe(pub, j.id)))){pos;
             { const $$_essoPpihC3C = __sveltets_2_ensureComponent(ChipPosse); new $$_essoPpihC3C({ target: __sveltets_2_any(), props: {   pos,"aoTocar":() => aoTocarCasa?.(pos),}});}
          }
             { svelteHTML.createElement("span", { "class":`fraco`,});  }
          
         }
      }
     }
  }
 }


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const Placar__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type Placar__SvelteComponent_ = ReturnType<typeof Placar__SvelteComponent_>;
/*Ωignore_endΩ*/export default Placar__SvelteComponent_;