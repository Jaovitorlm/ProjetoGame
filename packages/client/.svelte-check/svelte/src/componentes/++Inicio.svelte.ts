///<reference types="svelte" />
;
import { LISTA_PEOES, PEOES, type Peao } from '@bi/shared';
import { jogo } from '../lib/conexao.svelte';

;type $$ComponentProps =  { salaUrl: string };function $$render() {

  
  

  let { salaUrl }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();

  let nome = $state(jogo.nomeSalvo);
  let peao = $state<Peao>(jogo.peaoSalvo ?? 'periquito');
  // svelte-ignore state_referenced_locally
  let codigo = $state(salaUrl);
  let ocupado = $state(false);

  const nomeOk = $derived(nome.trim().length > 0);
  const codigoOk = $derived(/^[A-Za-z]{4}$/.test(codigo.trim()));

  async function criar() {
    if (!nomeOk) return jogo.aviso('Digite seu nome primeiro, uai.', 'erro');
    ocupado = true;
    await jogo.criarSala(nome.trim(), peao);
    ocupado = false;
  }

  async function entrar() {
    if (!nomeOk) return jogo.aviso('Digite seu nome primeiro, uai.', 'erro');
    if (!codigoOk) return jogo.aviso('O código da sala tem 4 letras.', 'erro');
    ocupado = true;
    await jogo.entrarSala(codigo, nome.trim(), peao);
    ocupado = false;
  }
;
async () => {

 { svelteHTML.createElement("main", { "class":`inicio`,});
   { svelteHTML.createElement("header", {});
     { svelteHTML.createElement("div", { "class":`logo`,});  }
     { svelteHTML.createElement("h1", {});  { svelteHTML.createElement("br", {});} { svelteHTML.createElement("span", {});  } }
     { svelteHTML.createElement("p", { "class":`suave`,});          }
   }

   { svelteHTML.createElement("section", { "class":`cartao`,});
     { svelteHTML.createElement("label", {   "class":`rotulo`,"for":`nome`,});  }
     { svelteHTML.createElement("input", {            "id":`nome`,"class":`campo`,"bind:value":nome,"maxlength":20,"autocomplete":`nickname`,"placeholder":`Ex.: João`,});/*Ωignore_startΩ*/() => nome = __sveltets_2_any(null);/*Ωignore_endΩ*/}

     { svelteHTML.createElement("span", { "class":`rotulo topo`,});   }
     { svelteHTML.createElement("div", { "class":`peoes`,});
         for(let p of __sveltets_2_ensureArray(LISTA_PEOES)){p;
         { svelteHTML.createElement("button", {        "class":`peao`,"onclick":() => (peao = p),"aria-pressed":peao === p,});peao === p;
           { svelteHTML.createElement("span", { "class":`emoji`,});PEOES[p].emoji; }
           { svelteHTML.createElement("span", { "class":`nome-peao`,});PEOES[p].nome; }
         }
      }
     }
     { svelteHTML.createElement("p", { "class":`descricao fraco`,});PEOES[peao].descricao; }
   }

   { svelteHTML.createElement("section", { "class":`cartao acoes`,});
     { svelteHTML.createElement("button", {     "class":`btn primario largo`,"onclick":criar,"disabled":ocupado || !jogo.conectado,});  }
     { svelteHTML.createElement("div", { "class":`ou fraco`,});    }
     { svelteHTML.createElement("div", { "class":`linha`,});
       { svelteHTML.createElement("input", {                   "class":`campo codigo`,"bind:value":codigo,"maxlength":4,"autocapitalize":`characters`,"autocomplete":`off`,"spellcheck":`false`,"placeholder":`ABCD`,"aria-label":`Código da sala`,"oninput":() => (codigo = codigo.toUpperCase().replace(/[^A-Z]/g, '')),});/*Ωignore_startΩ*/() => codigo = __sveltets_2_any(null);/*Ωignore_endΩ*/}
       { svelteHTML.createElement("button", {     "class":`btn verde`,"onclick":entrar,"disabled":ocupado || !jogo.conectado || !codigoOk,});   }
     }
    if(!jogo.conectado){
       { svelteHTML.createElement("p", { "class":`fraco centro`,});   }
    }
   }

   { svelteHTML.createElement("a", {   "class":`btn fantasma largo tela`,"href":`/tela`,});     }
 }


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const Inicio__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type Inicio__SvelteComponent_ = ReturnType<typeof Inicio__SvelteComponent_>;
/*Ωignore_endΩ*/export default Inicio__SvelteComponent_;