///<reference types="svelte" />
;// Tela principal (PC, notebook, TV): só estado público, sem botões de jogo.

import { onMount } from 'svelte';
import { ESTACOES, PEOES } from '@bi/shared';
import { jogo } from '../lib/conexao.svelte';
import Centro from './Centro.svelte';
import Fim from './Fim.svelte';
import Placar from './Placar.svelte';
import Tabuleiro from './Tabuleiro.svelte';

;type $$ComponentProps =  { salaUrl: string };function $$render() {

  
  
  
  
  
  
  
  

  let { salaUrl }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();

  let salas = $state<{ codigo: string; status: string; jogadores: number }[]>([]);
  // svelte-ignore state_referenced_locally
  let codigo = $state(salaUrl);

  const STATUS: Record<string, string> = { lobby: 'esperando', jogo: 'em jogo', fim: 'terminada' };

  async function atualizar() {
    if (!jogo.demo) salas = await jogo.listarSalas();
  }

  onMount(() => {
    const inicial = salaUrl || jogo.telaSalaSalva;
    let tentouInicial = false;
    const id = setInterval(() => {
      if (!jogo.conectado || jogo.sala) return;
      if (inicial && !tentouInicial) {
        tentouInicial = true;
        void jogo.entrarComoTela(inicial);
      } else {
        void atualizar();
      }
    }, 1500);
    return () => clearInterval(id);
  });

  const pub = $derived(jogo.publico);
  const sala = $derived(jogo.sala);
  const destaque = $derived(pub?.compraPendente?.pos ?? pub?.leilao?.pos ?? null);
;
async () => {

if(!sala){
   { svelteHTML.createElement("main", { "class":`escolher`,});
     { svelteHTML.createElement("h1", {});   }
     { svelteHTML.createElement("p", { "class":`suave`,});            }
     { svelteHTML.createElement("div", { "class":`linha`,});
       { svelteHTML.createElement("input", {             "class":`campo codigo`,"bind:value":codigo,"maxlength":4,"placeholder":`ABCD`,"aria-label":`Código da sala`,"oninput":() => (codigo = codigo.toUpperCase().replace(/[^A-Z]/g, '')),});/*Ωignore_startΩ*/() => codigo = __sveltets_2_any(null);/*Ωignore_endΩ*/}
       { svelteHTML.createElement("button", {     "class":`btn primario`,"disabled":codigo.length !== 4 || !jogo.conectado,"onclick":() => jogo.entrarComoTela(codigo),});
         
       }
     }
     { svelteHTML.createElement("h2", {});  }
     { svelteHTML.createElement("ul", { "class":`salas`,});
         for(let s of __sveltets_2_ensureArray(salas)){s.codigo;
         { svelteHTML.createElement("li", {});
           { svelteHTML.createElement("button", {   "class":`btn sala`,"onclick":() => jogo.entrarComoTela(s.codigo),});
             { svelteHTML.createElement("b", {});s.codigo; }
             { svelteHTML.createElement("span", {});s.jogadores; s.jogadores === 1 ? '' : 'es';  STATUS[s.status] ?? s.status; }
           }
         }
      }
         { svelteHTML.createElement("li", { "class":`fraco`,});jogo.conectado ? 'Nenhuma sala aberta ainda. Crie uma no celular.' : 'Conectando ao servidor...'; }
      
     }
     { svelteHTML.createElement("a", {   "class":`btn fantasma`,"href":`/`,});  }
   }
} else if (sala.status === 'lobby' || !pub){
   { svelteHTML.createElement("main", { "class":`espera`,});
     { svelteHTML.createElement("div", { "class":`espera-esq`,});
       { svelteHTML.createElement("h1", {});   { svelteHTML.createElement("span", {});  } }
       { svelteHTML.createElement("p", { "class":`suave`,});          }
       { svelteHTML.createElement("div", { "class":`codigo-grande`,});sala.codigo; }
       { svelteHTML.createElement("p", { "class":`fraco`,});sala.url; }
       { svelteHTML.createElement("ul", { "class":`jogadores`,});
           for(let j of __sveltets_2_ensureArray(sala.jogadores)){j.id;
           { svelteHTML.createElement("li", { });__sveltets_2_ensureType(String, Number, j.cor); { svelteHTML.createElement("span", {});PEOES[j.peao].emoji; } j.nome; }
        }
           { svelteHTML.createElement("li", { "class":`fraco`,});  }
        
       }
       { svelteHTML.createElement("p", { "class":`suave`,});      }
     }
     { svelteHTML.createElement("img", {      "class":`qr-grande`,"src":`/api/qr?sala=${sala.codigo}`,"alt":`QR code da sala ${sala.codigo}`,});}
   }
} else if (pub.fase === 'fim' || sala.status === 'fim'){
   { const $$_miF0C = __sveltets_2_ensureComponent(Fim); new $$_miF0C({ target: __sveltets_2_any(), props: {}});}
}else{
   { svelteHTML.createElement("main", { "class":`tela`,});
     { svelteHTML.createElement("div", { "class":`tabuleiro-area`,});
       { const $$_orielubaT2C = __sveltets_2_ensureComponent(Tabuleiro); const $$_orielubaT2 = new $$_orielubaT2C({ target: __sveltets_2_any(), props: {   "publico":pub,"grande":true,destaque,centro:() => { async ()/*Ωignore_positionΩ*/ => {
            { const $$_ortneC0C = __sveltets_2_ensureComponent(Centro); new $$_ortneC0C({ target: __sveltets_2_any(), props: {"grande":true,}});}
        };return __sveltets_2_any(0)},}});/*Ωignore_startΩ*/const {centro} = $$_orielubaT2.$$prop_def;/*Ωignore_endΩ*/
        
       Tabuleiro}
     }
     { svelteHTML.createElement("aside", { "class":`lateral`,});
       { svelteHTML.createElement("div", { "class":`cabecalho`,});
         { svelteHTML.createElement("div", {});
           { svelteHTML.createElement("h1", {});   { svelteHTML.createElement("span", {});  } }
           { svelteHTML.createElement("p", { "class":`sala`,});  { svelteHTML.createElement("b", {});sala.codigo; } }
         }
         { svelteHTML.createElement("img", {      "class":`qr`,"src":`/api/qr?sala=${sala.codigo}`,"alt":`QR code da sala ${sala.codigo}`,});}
       }
       { svelteHTML.createElement("div", { "class":`estacao estacao-${pub.estacao}`,});
         { svelteHTML.createElement("span", { "class":`emoji`,});ESTACOES[pub.estacao].emoji; }
         { svelteHTML.createElement("div", {});
           { svelteHTML.createElement("b", {});ESTACOES[pub.estacao].nome; }
           { svelteHTML.createElement("p", {});ESTACOES[pub.estacao].efeito; }
         }
       }
       { const $$_racalP2C = __sveltets_2_ensureComponent(Placar); new $$_racalP2C({ target: __sveltets_2_any(), props: {}});}
       { svelteHTML.createElement("section", { "class":`eventos`,});
         { svelteHTML.createElement("ul", {});
             for(let item of __sveltets_2_ensureArray((jogo.feed.slice(0, 7)))){item.id;
             { svelteHTML.createElement("li", {});item.texto; }
          }
         }
       }
     }
   }
}


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const Tela__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type Tela__SvelteComponent_ = ReturnType<typeof Tela__SvelteComponent_>;
/*Ωignore_endΩ*/export default Tela__SvelteComponent_;