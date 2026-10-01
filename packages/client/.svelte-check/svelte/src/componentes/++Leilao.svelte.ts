///<reference types="svelte" />
;
import { PEOES, TABULEIRO, acoesDisponiveis, formatarReais } from '@bi/shared';
import { jogo } from '../lib/conexao.svelte';
import { nomeJogador } from '../lib/eventos';
import { corDaCasa } from '../lib/tabuleiro';
import Painel from './Painel.svelte';

;type $$ComponentProps =  { aoMinimizar: () => void };function $$render() {

  
  
  
  
  

  let { aoMinimizar }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();

  const pub = $derived(jogo.publico!);
  const leilao = $derived(pub.leilao!);
  const casa = $derived(TABULEIRO[leilao.pos]);
  const eu = $derived(jogo.eu);
  const acoes = $derived(jogo.meuId ? acoesDisponiveis(pub, jogo.meuId) : []);
  const possoDarLance = $derived(acoes.includes('lance'));
  const souLider = $derived(leilao.lider === jogo.meuId);
  const nomesAtivos = $derived(
    leilao.ativos
      .map((id) => pub.jogadores.find((x) => x.id === id))
      .filter((j) => !!j)
      .map((j) => `${PEOES[j.peao].emoji} ${j.nome}`)
      .join(', '),
  );

  let livre = $state<number | null>(null);
  let enviando = $state(false);

  async function lance(valor: number) {
    if (!valor || valor <= leilao.lanceAtual) {
      jogo.aviso(`O lance precisa passar de ${formatarReais(leilao.lanceAtual)}.`, 'erro');
      return;
    }
    enviando = true;
    if (await jogo.acao({ tipo: 'lance', valor })) livre = null;
    enviando = false;
  }

  async function desistir() {
    enviando = true;
    await jogo.acao({ tipo: 'desistir_leilao' });
    enviando = false;
  }
;
async () => {

 { const $$_leniaP0C = __sveltets_2_ensureComponent(Painel); new $$_leniaP0C({ target: __sveltets_2_any(), props: {       children:() => { return __sveltets_2_any(0); },"titulo":`🔨 Leilão`,"aoFechar":aoMinimizar,"rotuloFechar":`Ver mesa`,"cor":corDaCasa(casa) ?? undefined,}});
   { svelteHTML.createElement("div", { "class":`leilao`,});
     { svelteHTML.createElement("div", { "class":`casa`,});
       { svelteHTML.createElement("b", {});casa.nome; }
       { svelteHTML.createElement("span", { "class":`fraco`,});   formatarReais(casa.preco ?? 0); }
     }

     { svelteHTML.createElement("div", { "class":`lance-atual`,});
       { svelteHTML.createElement("span", { "class":`rotulo`,});  }
       { svelteHTML.createElement("span", { "class":`valor dinheiro`,});leilao.lanceAtual > 0 ? formatarReais(leilao.lanceAtual) : 'Nenhum'; }
      if(leilao.lider){
         { svelteHTML.createElement("span", {  "class":`lider`,});souLider;
          souLider ? 'É seu! 🎉' : `de ${nomeJogador(pub, leilao.lider)}`;
         }
      }
     }

     { svelteHTML.createElement("p", { "class":`ativos fraco`,});  nomesAtivos || 'ninguém'; }

    if(possoDarLance){
       { svelteHTML.createElement("p", { "class":`saldo`,});   { svelteHTML.createElement("span", { "class":`dinheiro`,});formatarReais(eu?.dinheiro ?? 0); } }
       { svelteHTML.createElement("div", { "class":`rapidos`,});
           for(let inc of __sveltets_2_ensureArray(([10, 50, 100]))){inc;
           { svelteHTML.createElement("button", {     "class":`btn primario`,"disabled":enviando || souLider,"onclick":() => lance(leilao.lanceAtual + inc),});
            inc;
           }
        }
       }
       { svelteHTML.createElement("div", { "class":`livre`,});
         { svelteHTML.createElement("input", {               "class":`campo`,"type":`number`,"inputmode":`numeric`,"min":leilao.lanceAtual + 1,"placeholder":`Outro valor`,"bind:value":livre,"aria-label":`Valor do lance`,});/*Ωignore_startΩ*/() => livre = __sveltets_2_any(null);/*Ωignore_endΩ*/}
         { svelteHTML.createElement("button", {     "class":`btn verde`,"disabled":enviando || !livre || souLider,"onclick":() => lance(livre ?? 0),});  }
       }
       { svelteHTML.createElement("button", {     "class":`btn perigo`,"disabled":enviando,"onclick":desistir,});  }
    }else{
       { svelteHTML.createElement("p", { "class":`espera`,});        }
    }
   }
 Painel}


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const Leilao__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type Leilao__SvelteComponent_ = ReturnType<typeof Leilao__SvelteComponent_>;
/*Ωignore_endΩ*/export default Leilao__SvelteComponent_;