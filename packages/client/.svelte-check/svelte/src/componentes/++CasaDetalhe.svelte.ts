///<reference types="svelte" />
;
import {
    GRUPOS, PEOES, TABULEIRO, acoesDisponiveis, calcularAluguel, formatarReais, seloEstacao, type Acao,
  } from '@bi/shared';
import { jogo } from '../lib/conexao.svelte';
import { corDaCasa, ehCompravel, iconeCasa, textoConstrucoes } from '../lib/tabuleiro';
import Painel from './Painel.svelte';

;type $$ComponentProps =  { pos: number; aoFechar: () => void };function $$render() {

  
  
  
  

  let { pos, aoFechar }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();

  const pub = $derived(jogo.publico!);
  const casa = $derived(TABULEIRO[pos]);
  const posse = $derived(pub.posses[pos]);
  const dono = $derived(posse?.dono ? pub.jogadores.find((j) => j.id === posse.dono) : null);
  const minha = $derived(!!posse && posse.dono === jogo.meuId);
  const selo = $derived(seloEstacao(pub, pos));
  const acoes = $derived(new Set(jogo.tipo === 'jogador' && jogo.meuId ? acoesDisponiveis(pub, jogo.meuId) : []));
  const somaDados = $derived(pub.ultimosDados ? pub.ultimosDados[0] + pub.ultimosDados[1] : 7);
  const aluguel = $derived(ehCompravel(casa) && posse?.dono ? calcularAluguel(pub, pos, somaDados) : null);
  const NIVEIS = ['Sem casa', '1 casa', '2 casas', '3 casas', '4 casas', 'Condomínio'];

  const botoes = $derived.by(() => {
    const lista: { rotulo: string; acao: Acao; classe: string }[] = [];
    if (!posse) return lista;
    if (minha) {
      if (casa.tipo === 'propriedade' && acoes.has('construir') && posse.construcoes < 5 && !posse.hipotecada) {
        lista.push({ rotulo: `🏗️ Construir (${formatarReais(casa.construcao ?? 0)})`, acao: { tipo: 'construir', pos }, classe: 'verde' });
      }
      if (posse.construcoes > 0 && acoes.has('vender_construcao')) {
        lista.push({ rotulo: '🔧 Vender construção', acao: { tipo: 'vender_construcao', pos }, classe: '' });
      }
      if (!posse.hipotecada && posse.construcoes === 0 && acoes.has('hipotecar')) {
        lista.push({ rotulo: `📄 Hipotecar (+${formatarReais(casa.hipoteca ?? 0)})`, acao: { tipo: 'hipotecar', pos }, classe: '' });
      }
      if (posse.hipotecada && acoes.has('deshipotecar')) {
        lista.push({ rotulo: '📄 Tirar a hipoteca', acao: { tipo: 'deshipotecar', pos }, classe: '' });
      }
    } else if (dono && casa.tipo === 'propriedade' && acoes.has('incorporar')) {
      lista.push({ rotulo: `🏢 Incorporar (${formatarReais((casa.preco ?? 0) * 2)})`, acao: { tipo: 'incorporar', pos }, classe: 'primario' });
    }
    return lista;
  });

  let enviando = $state(false);
  async function fazer(acao: Acao) {
    enviando = true;
    await jogo.acao(acao);
    enviando = false;
  }

  const quemEsta = $derived(pub.jogadores.filter((j) => j.pos === pos && !j.falido));
;
async () => {

 { const $$_leniaP0C = __sveltets_2_ensureComponent(Painel); new $$_leniaP0C({ target: __sveltets_2_any(), props: {    children:() => { return __sveltets_2_any(0); },"titulo":casa.nome,aoFechar,"cor":corDaCasa(casa) ?? undefined,}});
   { svelteHTML.createElement("div", { "class":`detalhe`,});
     { svelteHTML.createElement("div", { "class":`linha-topo`,});
       { svelteHTML.createElement("span", { "class":`icone`,});iconeCasa(casa) || '🏘️'; }
       { svelteHTML.createElement("div", {});
        if(casa.grupo){ { svelteHTML.createElement("div", {  "class":`grupo`,});__sveltets_2_ensureType(String, Number, GRUPOS[casa.grupo].cor);GRUPOS[casa.grupo].nome; }}
        if(casa.texto){ { svelteHTML.createElement("p", { "class":`texto`,});casa.texto; }}
       }
     }

    if(selo){
       { svelteHTML.createElement("p", { "class":`selo`,});      { svelteHTML.createElement("b", {});selo; } }
    }

    if(ehCompravel(casa)){
       { svelteHTML.createElement("dl", { "class":`fatos`,});
         { svelteHTML.createElement("div", {}); { svelteHTML.createElement("dt", {});  } { svelteHTML.createElement("dd", { "class":`dinheiro`,});formatarReais(casa.preco ?? 0); } }
         { svelteHTML.createElement("div", {}); { svelteHTML.createElement("dt", {});  } { svelteHTML.createElement("dd", {});formatarReais(casa.hipoteca ?? 0); } }
        if(casa.construcao){ { svelteHTML.createElement("div", {}); { svelteHTML.createElement("dt", {});  } { svelteHTML.createElement("dd", {});formatarReais(casa.construcao); } }}
         { svelteHTML.createElement("div", {});
           { svelteHTML.createElement("dt", {});  }
           { svelteHTML.createElement("dd", {});
            if(dono){ { svelteHTML.createElement("b", { });__sveltets_2_ensureType(String, Number, dono.cor);PEOES[dono.peao].emoji; dono.nome; }}else{  }
           }
         }
        if(posse && posse.construcoes > 0){
           { svelteHTML.createElement("div", {}); { svelteHTML.createElement("dt", {});  } { svelteHTML.createElement("dd", {});textoConstrucoes(posse.construcoes); } }
        }
        if(posse?.hipotecada){ { svelteHTML.createElement("div", {}); { svelteHTML.createElement("dt", {});  } { svelteHTML.createElement("dd", { "class":`hipo`,});    } }}
        if(aluguel !== null){
           { svelteHTML.createElement("div", { "class":`destaque`,}); { svelteHTML.createElement("dt", {});  } { svelteHTML.createElement("dd", { "class":`dinheiro`,});formatarReais(aluguel); } }
        }
       }

      if(casa.alugueis){
         { svelteHTML.createElement("table", { "class":`alugueis`,});
           { svelteHTML.createElement("tbody", {});
                for(let v of __sveltets_2_ensureArray(casa.alugueis)){let i = 1;i;
               { svelteHTML.createElement("tr", { });posse?.construcoes === i && !!posse?.dono;
                 { svelteHTML.createElement("td", {});NIVEIS[i]; }
                 { svelteHTML.createElement("td", {});formatarReais(v); }
               }
            }
           }
         }
      } else if (casa.tipo === 'transporte'){
         { svelteHTML.createElement("p", { "class":`regra`,});                 }
      } else if (casa.tipo === 'servico'){
         { svelteHTML.createElement("p", { "class":`regra`,});                     }
      }
    } else if (casa.valor){
       { svelteHTML.createElement("p", { "class":`regra`,});casa.tipo === 'imposto' ? 'Pague' : 'Receba'; formatarReais(casa.valor);  }
    }

    if(quemEsta.length){
       { svelteHTML.createElement("p", { "class":`quem`,});  quemEsta.map((j) => `${PEOES[j.peao].emoji} ${j.nome}`).join(', '); }
    }

    if(botoes.length){
       { svelteHTML.createElement("div", { "class":`botoes`,});
           for(let b of __sveltets_2_ensureArray(botoes)){b.rotulo;
           { svelteHTML.createElement("button", {     "class":`btn ${b.classe}`,"disabled":enviando,"onclick":() => fazer(b.acao),});b.rotulo; }
        }
       }
    }
   }
 Painel}


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const CasaDetalhe__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type CasaDetalhe__SvelteComponent_ = ReturnType<typeof CasaDetalhe__SvelteComponent_>;
/*Ωignore_endΩ*/export default CasaDetalhe__SvelteComponent_;