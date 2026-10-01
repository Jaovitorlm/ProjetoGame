///<reference types="svelte" />
;
import { CARTAS, acoesDisponiveis, formatarReais } from '@bi/shared';
import { jogo } from '../lib/conexao.svelte';
import { nomeJogador } from '../lib/eventos';
import Painel from './Painel.svelte';

;type $$ComponentProps =  { aoMinimizar: () => void };function $$render() {

  
  
  
  

  let { aoMinimizar }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();

  // Só existe uma carta de desafio; o texto vem do baralho público (cards.json), não do sorteio.
  const desafio = CARTAS.find((c) => c.efeito.tipo === 'desafio');

  const pub = $derived(jogo.publico!);
  const votacao = $derived(pub.votacao!);
  const souAlvo = $derived(votacao.alvo === jogo.meuId);
  const possoVotar = $derived(!!jogo.meuId && acoesDisponiveis(pub, jogo.meuId).includes('votar'));
  const votos = $derived(Object.entries(votacao.votos));

  let enviando = $state(false);
  async function votar(aprovar: boolean) {
    enviando = true;
    await jogo.acao({ tipo: 'votar', aprovar });
    enviando = false;
  }
;
async () => {

 { const $$_leniaP0C = __sveltets_2_ensureComponent(Painel); new $$_leniaP0C({ target: __sveltets_2_any(), props: {     children:() => { return __sveltets_2_any(0); },"titulo":`🗳️ Desafio`,"aoFechar":aoMinimizar,"rotuloFechar":`Ver mesa`,}});
   { svelteHTML.createElement("div", { "class":`votacao`,});
     { svelteHTML.createElement("p", { "class":`texto`,});desafio?.texto ?? 'Desafio!'; }
     { svelteHTML.createElement("p", { "class":`regra`,});
      souAlvo ? 'Você ganha' : `${nomeJogador(pub, votacao.alvo)} ganha`; formatarReais(votacao.ganho);    
        formatarReais(votacao.perda);  
     }

    if(possoVotar){
       { svelteHTML.createElement("p", { "class":`pergunta`,});nomeJogador(pub, votacao.alvo);  }
       { svelteHTML.createElement("div", { "class":`botoes`,});
         { svelteHTML.createElement("button", {     "class":`btn verde`,"disabled":enviando,"onclick":() => votar(true),});  }
         { svelteHTML.createElement("button", {     "class":`btn perigo`,"disabled":enviando,"onclick":() => votar(false),});  }
       }
    } else if (souAlvo){
       { svelteHTML.createElement("p", { "class":`pergunta`,});          }
    }else{
       { svelteHTML.createElement("p", { "class":`pergunta`,});     }
    }

    if(votos.length){
       { svelteHTML.createElement("ul", { "class":`votos`,});
           for(let [id, aprovou] of __sveltets_2_ensureArray(votos)){id;
           { svelteHTML.createElement("li", {});nomeJogador(pub, id); aprovou ? '👍' : '👎'; }
        }
       }
    }
   }
 Painel}


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const Votacao__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type Votacao__SvelteComponent_ = ReturnType<typeof Votacao__SvelteComponent_>;
/*Ωignore_endΩ*/export default Votacao__SvelteComponent_;