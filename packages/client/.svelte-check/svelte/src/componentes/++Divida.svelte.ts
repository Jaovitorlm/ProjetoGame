///<reference types="svelte" />
;
import { TABULEIRO, acoesDisponiveis, formatarReais, type Acao } from '@bi/shared';
import { jogo } from '../lib/conexao.svelte';
import { nomeJogador } from '../lib/eventos';
import { possesDe } from '../lib/tabuleiro';
import ChipPosse from './ChipPosse.svelte';
import Painel from './Painel.svelte';

;type $$ComponentProps =  { aoMinimizar: () => void; aoNegociar: () => void };function $$render() {

  
  
  
  
  
  

  let { aoMinimizar, aoNegociar }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();

  const pub = $derived(jogo.publico!);
  const divida = $derived(pub.divida!);
  const total = $derived(divida.credores.reduce((s, c) => s + c.valor, 0));
  const eu = $derived(jogo.eu);
  const souDevedor = $derived(divida.devedor === jogo.meuId);
  const acoes = $derived(new Set(jogo.meuId ? acoesDisponiveis(pub, jogo.meuId) : []));
  const minhas = $derived(jogo.meuId ? possesDe(pub, jogo.meuId) : []);

  let confirmandoFalencia = $state(false);
  let enviando = $state(false);
  async function fazer(acao: Acao) {
    enviando = true;
    await jogo.acao(acao);
    enviando = false;
  }
;
async () => {

 { const $$_leniaP0C = __sveltets_2_ensureComponent(Painel); new $$_leniaP0C({ target: __sveltets_2_any(), props: {       children:() => { return __sveltets_2_any(0); },"titulo":`⚠️ Dívida`,"aoFechar":aoMinimizar,"rotuloFechar":`Ver mesa`,"cor":`var(--vermelho)`,}});
   { svelteHTML.createElement("div", { "class":`divida`,});
     { svelteHTML.createElement("p", { "class":`resumo`,});
      souDevedor ? 'Você deve' : `${nomeJogador(pub, divida.devedor)} deve`;
       { svelteHTML.createElement("span", { "class":`dinheiro`,});formatarReais(total); }
     }
     { svelteHTML.createElement("ul", { "class":`credores`,});
          for(let c of __sveltets_2_ensureArray(divida.credores)){let i = 1;i;
         { svelteHTML.createElement("li", {});formatarReais(c.valor);  nomeJogador(pub, c.para); }
      }
     }
    if(divida.motivo){ { svelteHTML.createElement("p", { "class":`fraco`,});divida.motivo; }}

    if(souDevedor){
       { svelteHTML.createElement("p", {});
           { svelteHTML.createElement("span", { "class":`dinheiro`,});formatarReais(eu?.dinheiro ?? 0); } 
         { svelteHTML.createElement("b", {});formatarReais(Math.max(0, total - (eu?.dinheiro ?? 0))); }
       }

       { svelteHTML.createElement("h3", {});  }
       { svelteHTML.createElement("ul", { "class":`posses`,});
           for(let pos of __sveltets_2_ensureArray(minhas)){pos;
          const p = pub.posses[pos];
           { svelteHTML.createElement("li", {});
             { const $$_essoPpihC4C = __sveltets_2_ensureComponent(ChipPosse); new $$_essoPpihC4C({ target: __sveltets_2_any(), props: { pos,}});}
            if(p.construcoes > 0 && acoes.has('vender_construcao')){
               { svelteHTML.createElement("button", {     "class":`btn pequeno`,"disabled":enviando,"onclick":() => fazer({ tipo: 'vender_construcao', pos }),});
                 
               }
            } else if (!p.hipotecada && acoes.has('hipotecar')){
               { svelteHTML.createElement("button", {     "class":`btn pequeno`,"disabled":enviando,"onclick":() => fazer({ tipo: 'hipotecar', pos }),});
                 formatarReais(TABULEIRO[pos].hipoteca ?? 0);
               }
            }
           }
        }
           { svelteHTML.createElement("li", { "class":`fraco`,});    }
        
       }

       { svelteHTML.createElement("button", {   "class":`btn`,"onclick":aoNegociar,});    }
       { svelteHTML.createElement("button", {     "class":`btn verde`,"disabled":enviando || !acoes.has('pagar_divida'),"onclick":() => fazer({ tipo: 'pagar_divida' }),});
         
       }
      if(confirmandoFalencia){
         { svelteHTML.createElement("div", { "class":`confirma`,});
           { svelteHTML.createElement("p", {});              }
           { svelteHTML.createElement("div", { "class":`linha`,});
             { svelteHTML.createElement("button", {     "class":`btn perigo`,"disabled":enviando,"onclick":() => fazer({ tipo: 'declarar_falencia' }),});  }
             { svelteHTML.createElement("button", {   "class":`btn`,"onclick":() => (confirmandoFalencia = false),});  }
           }
         }
      } else if (acoes.has('declarar_falencia')){
         { svelteHTML.createElement("button", {   "class":`btn perigo fantasma`,"onclick":() => (confirmandoFalencia = true),});  }
      }
    }else{
       { svelteHTML.createElement("p", { "class":`fraco`,}); nomeJogador(pub, divida.devedor);    }
    }
   }
 Painel}


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const Divida__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type Divida__SvelteComponent_ = ReturnType<typeof Divida__SvelteComponent_>;
/*Ωignore_endΩ*/export default Divida__SvelteComponent_;