///<reference types="svelte" />
;
import { PEOES, formatarReais, type JogadorId, type OfertaTroca, type PropostaTroca } from '@bi/shared';
import { jogo } from '../lib/conexao.svelte';
import { nomeJogador } from '../lib/eventos';
import { nomeCurto, possesDe } from '../lib/tabuleiro';
import ChipPosse from './ChipPosse.svelte';
import Painel from './Painel.svelte';

;type $$ComponentProps =  { aoFechar: () => void };function $$render() {

  
  
  
  
  
  

  let { aoFechar }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();

  const pub = $derived(jogo.publico!);
  const propostas = $derived(jogo.privado?.propostas ?? []);
  const recebidas = $derived(propostas.filter((p) => p.para === jogo.meuId));
  const enviadas = $derived(propostas.filter((p) => p.de === jogo.meuId));
  const outros = $derived(pub.jogadores.filter((j) => j.id !== jogo.meuId && !j.falido));

  let para = $state<JogadorId | null>(null);
  const alvo = $derived(outros.find((j) => j.id === para) ?? null);

  let darDinheiro = $state(0);
  let pedirDinheiro = $state(0);
  let darPosses = $state<number[]>([]);
  let pedirPosses = $state<number[]>([]);
  let darHabeas = $state(0);
  let pedirHabeas = $state(0);
  let enviando = $state(false);

  const minhasPosses = $derived(jogo.meuId ? possesDe(pub, jogo.meuId) : []);
  const possesDele = $derived(alvo ? possesDe(pub, alvo.id) : []);
  const meusHabeas = $derived(jogo.privado?.cartasGuardadas.filter((c) => c === 'habeas_corpus').length ?? 0);
  const habeasDele = $derived(alvo ? (pub.qtdCartasGuardadas[alvo.id] ?? 0) : 0);

  function alternar(lista: number[], pos: number): number[] {
    return lista.includes(pos) ? lista.filter((p) => p !== pos) : [...lista, pos];
  }

  function escolher(id: JogadorId) {
    para = id;
    pedirPosses = [];
    pedirHabeas = 0;
    pedirDinheiro = 0;
  }

  function textoOferta(o: OfertaTroca): string {
    const partes: string[] = [];
    if (o.dinheiro > 0) partes.push(formatarReais(o.dinheiro));
    for (const pos of o.posses) partes.push(nomeCurto(pos));
    if (o.habeasCorpus > 0) partes.push(`${o.habeasCorpus} Habeas Corpus`);
    return partes.length ? partes.join(', ') : 'nada';
  }

  const vazia = $derived(
    darDinheiro <= 0 && pedirDinheiro <= 0 && !darPosses.length && !pedirPosses.length && !darHabeas && !pedirHabeas,
  );

  async function enviar() {
    if (!alvo) return;
    enviando = true;
    const ok = await jogo.acao({
      tipo: 'propor_troca',
      para: alvo.id,
      oferece: { dinheiro: Math.max(0, Math.floor(darDinheiro || 0)), posses: darPosses, habeasCorpus: darHabeas },
      pede: { dinheiro: Math.max(0, Math.floor(pedirDinheiro || 0)), posses: pedirPosses, habeasCorpus: pedirHabeas },
    });
    enviando = false;
    if (ok) {
      jogo.aviso(`Proposta enviada para ${alvo.nome}.`, 'ok');
      darDinheiro = 0;
      pedirDinheiro = 0;
      darPosses = [];
      pedirPosses = [];
      darHabeas = 0;
      pedirHabeas = 0;
    }
  }

  async function responder(p: PropostaTroca, tipo: 'aceitar_troca' | 'recusar_troca' | 'cancelar_troca') {
    enviando = true;
    await jogo.acao({ tipo, id: p.id });
    enviando = false;
  }
;
async () => {

 { const $$_leniaP0C = __sveltets_2_ensureComponent(Painel); new $$_leniaP0C({ target: __sveltets_2_any(), props: {  children:() => { return __sveltets_2_any(0); },"titulo":`🤝 Negociar`,aoFechar,}});
   { svelteHTML.createElement("div", { "class":`negociar`,});
    if(recebidas.length){
       { svelteHTML.createElement("h3", {});   }
         for(let p of __sveltets_2_ensureArray(recebidas)){p.id;
         { svelteHTML.createElement("div", { "class":`proposta recebida`,});
           { svelteHTML.createElement("p", {}); { svelteHTML.createElement("b", {});nomeJogador(pub, p.de); }  textoOferta(p.oferece); }
           { svelteHTML.createElement("p", {});  textoOferta(p.pede); }
           { svelteHTML.createElement("div", { "class":`linha`,});
             { svelteHTML.createElement("button", {     "class":`btn verde`,"disabled":enviando,"onclick":() => responder(p, 'aceitar_troca'),});  }
             { svelteHTML.createElement("button", {     "class":`btn perigo`,"disabled":enviando,"onclick":() => responder(p, 'recusar_troca'),});  }
           }
         }
      }
    }

    if(enviadas.length){
       { svelteHTML.createElement("h3", {});  }
         for(let p of __sveltets_2_ensureArray(enviadas)){p.id;
         { svelteHTML.createElement("div", { "class":`proposta`,});
           { svelteHTML.createElement("p", {});  { svelteHTML.createElement("b", {});nomeJogador(pub, p.para); }   textoOferta(p.oferece);   textoOferta(p.pede); }
           { svelteHTML.createElement("button", {     "class":`btn pequeno`,"disabled":enviando,"onclick":() => responder(p, 'cancelar_troca'),});  }
         }
      }
    }

     { svelteHTML.createElement("h3", {});  }
     { svelteHTML.createElement("div", { "class":`jogadores`,});
         for(let j of __sveltets_2_ensureArray(outros)){j.id;
         { svelteHTML.createElement("button", {     "class":`btn pequeno`,"onclick":() => escolher(j.id),});para === j.id;__sveltets_2_ensureType(String, Number, j.cor);
          PEOES[j.peao].emoji; j.nome;
         }
      }
         { svelteHTML.createElement("p", { "class":`fraco`,});     }
      
     }

    if(alvo){
       { svelteHTML.createElement("div", { "class":`lado`,});
         { svelteHTML.createElement("h4", {});  }
         { svelteHTML.createElement("label", { "class":`dinheiro-campo`,});
           { svelteHTML.createElement("span", {});  }
           { svelteHTML.createElement("input", {            "class":`campo`,"type":`number`,"inputmode":`numeric`,"min":`0`,"bind:value":darDinheiro,"aria-label":`Dinheiro que você dá`,});/*Ωignore_startΩ*/() => darDinheiro = __sveltets_2_any(null);/*Ωignore_endΩ*/}
         }
         { svelteHTML.createElement("div", { "class":`chips`,});
             for(let pos of __sveltets_2_ensureArray(minhasPosses)){pos;
             { const $$_essoPpihC4C = __sveltets_2_ensureComponent(ChipPosse); new $$_essoPpihC4C({ target: __sveltets_2_any(), props: {     pos,"marcado":darPosses.includes(pos),"aoTocar":() => (darPosses = alternar(darPosses, pos)),}});}
          }
         }
        if(meusHabeas > 0){
           { svelteHTML.createElement("label", { "class":`habeas`,});
             { svelteHTML.createElement("input", {      "type":`checkbox`,"checked":darHabeas > 0,"onchange":(e) => (darHabeas = e.currentTarget.checked ? 1 : 0),});}
             
           }
        }
       }

       { svelteHTML.createElement("div", { "class":`lado`,});
         { svelteHTML.createElement("h4", {});   alvo.nome; }
         { svelteHTML.createElement("label", { "class":`dinheiro-campo`,});
           { svelteHTML.createElement("span", {});  }
           { svelteHTML.createElement("input", {            "class":`campo`,"type":`number`,"inputmode":`numeric`,"min":`0`,"bind:value":pedirDinheiro,"aria-label":`Dinheiro que você pede`,});/*Ωignore_startΩ*/() => pedirDinheiro = __sveltets_2_any(null);/*Ωignore_endΩ*/}
         }
         { svelteHTML.createElement("div", { "class":`chips`,});
             for(let pos of __sveltets_2_ensureArray(possesDele)){pos;
             { const $$_essoPpihC4C = __sveltets_2_ensureComponent(ChipPosse); new $$_essoPpihC4C({ target: __sveltets_2_any(), props: {     pos,"marcado":pedirPosses.includes(pos),"aoTocar":() => (pedirPosses = alternar(pedirPosses, pos)),}});}
          }
             { svelteHTML.createElement("span", { "class":`fraco`,});alvo.nome;    }
          
         }
        if(habeasDele > 0){
           { svelteHTML.createElement("label", { "class":`habeas`,});
             { svelteHTML.createElement("input", {      "type":`checkbox`,"checked":pedirHabeas > 0,"onchange":(e) => (pedirHabeas = e.currentTarget.checked ? 1 : 0),});}
             
           }
        }
       }

       { svelteHTML.createElement("button", {     "class":`btn primario`,"disabled":enviando || vazia,"onclick":enviar,});  }
    }
   }
 Painel}


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const Negociar__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type Negociar__SvelteComponent_ = ReturnType<typeof Negociar__SvelteComponent_>;
/*Ωignore_endΩ*/export default Negociar__SvelteComponent_;