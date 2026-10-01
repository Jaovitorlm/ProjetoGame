///<reference types="svelte" />
;
import { LISTA_PEOES, PEOES, formatarReais, type Regras } from '@bi/shared';
import { jogo } from '../lib/conexao.svelte';
function $$render() {

  
  

  type ChaveLiga = 'leilaoObrigatorio' | 'propriedadesIniciais' | 'construcaoPorIgual' | 'aluguelDobroGrupoCompleto'
    | 'condominioCom3Casas' | 'incorporadora' | 'lanceFantasma' | 'fimNaPrimeiraFalencia';

  const LIGA_DESLIGA: { chave: ChaveLiga; titulo: string; explica: string }[] = [
    { chave: 'leilaoObrigatorio', titulo: 'Leilão obrigatório', explica: 'Quem recusa uma compra manda a casa para leilão.' },
    { chave: 'propriedadesIniciais', titulo: '3 propriedades no início', explica: 'Cada um recebe 3 propriedades sorteadas, pagando o preço de tabela.' },
    { chave: 'construcaoPorIgual', titulo: 'Construção por igual', explica: 'Só constrói a próxima casa quando o grupo inteiro estiver igual.' },
    { chave: 'aluguelDobroGrupoCompleto', titulo: 'Grupo completo cobra o dobro', explica: 'Aluguel em dobro para grupo completo sem casas.' },
    { chave: 'condominioCom3Casas', titulo: 'Condomínio com 3 casas', explica: 'O condomínio vem depois de 3 casas, em vez de 4.' },
    { chave: 'incorporadora', titulo: 'Incorporadora', explica: 'Com 2 de 3 lotes, compre o terceiro do adversário por 2x o preço (uma vez por partida).' },
    { chave: 'lanceFantasma', titulo: 'Lance-fantasma do banco', explica: 'O banco dá um lance automático de 50% a 80% do preço nos leilões.' },
    { chave: 'fimNaPrimeiraFalencia', titulo: 'Acaba na primeira falência', explica: 'Quando alguém falir, vence o maior patrimônio.' },
  ];

  const sala = $derived(jogo.sala!);
  const regras = $derived(sala.regras);
  const anfitriao = $derived(jogo.souAnfitriao);
  const eu = $derived(sala.jogadores.find((j) => j.id === jogo.meuId));
  const peoesUsados = $derived(new Set(sala.jogadores.filter((j) => j.id !== jogo.meuId).map((j) => j.peao)));
  const podeComecar = $derived(sala.jogadores.length >= 2);
  let escolhendoPeao = $state(false);
  let saindo = $state(false);

  function mudar(parcial: Partial<Regras>) {
    void jogo.configurarRegras(parcial);
  }

  function ligar(chave: ChaveLiga, valor: boolean) {
    const parcial: Partial<Regras> = {};
    parcial[chave] = valor;
    mudar(parcial);
  }

  function numero(e: Event, chave: 'dinheiroInicial' | 'segundosTurno' | 'minutosLimite') {
    const parcial: Partial<Regras> = {};
    parcial[chave] = Number((e.currentTarget as HTMLSelectElement).value);
    mudar(parcial);
  }
;
async () => {

 { svelteHTML.createElement("main", { "class":`lobby`,});
   { svelteHTML.createElement("section", { "class":`cartao topo`,});
     { svelteHTML.createElement("div", { "class":`codigo-bloco`,});
       { svelteHTML.createElement("span", { "class":`rotulo`,});   }
       { svelteHTML.createElement("div", { "class":`codigo`,});sala.codigo; }
       { svelteHTML.createElement("p", { "class":`fraco url`,});sala.url; }
     }
     { svelteHTML.createElement("img", {      "class":`qr`,"src":`/api/qr?sala=${sala.codigo}`,"alt":`QR code da sala ${sala.codigo}`,});}
   }

   { svelteHTML.createElement("section", { "class":`cartao`,});
     { svelteHTML.createElement("h2", {}); sala.jogadores.length;  }
     { svelteHTML.createElement("ul", { "class":`jogadores`,});
         for(let j of __sveltets_2_ensureArray(sala.jogadores)){j.id;
         { svelteHTML.createElement("li", { });__sveltets_2_ensureType(String, Number, j.cor);
           { svelteHTML.createElement("span", { "class":`emoji`,});PEOES[j.peao].emoji; }
           { svelteHTML.createElement("span", { "class":`nome`,});
            j.nome;if(j.id === jogo.meuId){  { svelteHTML.createElement("small", {});  }}
             { svelteHTML.createElement("small", { "class":`fraco`,});PEOES[j.peao].nome;j.anfitriao ? ' · anfitrião' : ''; }
           }
           { svelteHTML.createElement("span", {  "class":`status`,});j.conectado;j.conectado ? 'online' : 'fora'; }
         }
      }
     }
    if(eu){
       { svelteHTML.createElement("button", {   "class":`btn pequeno`,"onclick":() => (escolhendoPeao = !escolhendoPeao),});
        escolhendoPeao ? 'Fechar' : 'Trocar meu peão';
       }
      if(escolhendoPeao){
         { svelteHTML.createElement("div", { "class":`peoes`,});
             for(let p of __sveltets_2_ensureArray(LISTA_PEOES)){p;
             { svelteHTML.createElement("button", {        "class":`peao`,"disabled":peoesUsados.has(p),"onclick":() => { void jogo.trocarPeao(p); escolhendoPeao = false; },});eu.peao === p;
               { svelteHTML.createElement("span", {});PEOES[p].emoji; }
               { svelteHTML.createElement("small", {});PEOES[p].nome; }
             }
          }
         }
      }
    }
    if(sala.telaPrincipalAtiva){
       { svelteHTML.createElement("p", { "class":`tela-ok`,});    }
    }
   }

   { svelteHTML.createElement("section", { "class":`cartao`,});
     { svelteHTML.createElement("h2", {});   }
    if(!anfitriao){ { svelteHTML.createElement("p", { "class":`fraco`,});      }}

     { svelteHTML.createElement("div", { "class":`numeros`,});
       { svelteHTML.createElement("label", {});
         { svelteHTML.createElement("span", { "class":`rotulo`,});  }
         { svelteHTML.createElement("select", {       "class":`campo`,"value":regras.dinheiroInicial,"disabled":!anfitriao,"onchange":(e) => numero(e, 'dinheiroInicial'),});
             for(let v of __sveltets_2_ensureArray(([1000, 1500, 2000, 2500, 3000]))){v; { svelteHTML.createElement("option", { "value":v,});formatarReais(v); }}
         }
       }
       { svelteHTML.createElement("label", {});
         { svelteHTML.createElement("span", { "class":`rotulo`,});   }
         { svelteHTML.createElement("select", {       "class":`campo`,"value":regras.segundosTurno,"disabled":!anfitriao,"onchange":(e) => numero(e, 'segundosTurno'),});
             for(let [v, t] of __sveltets_2_ensureArray(([[0, 'Sem limite'], [60, '1 min'], [90, '1 min 30'], [120, '2 min'], [180, '3 min'], [300, '5 min']]))){v;
             { svelteHTML.createElement("option", { "value":v,});t; }
          }
         }
       }
       { svelteHTML.createElement("label", {});
         { svelteHTML.createElement("span", { "class":`rotulo`,});   }
         { svelteHTML.createElement("select", {       "class":`campo`,"value":regras.minutosLimite,"disabled":!anfitriao,"onchange":(e) => numero(e, 'minutosLimite'),});
             for(let [v, t] of __sveltets_2_ensureArray(([[0, 'Desligado'], [30, '30 min'], [45, '45 min'], [60, '60 min'], [90, '90 min'], [120, '2 horas']]))){v;
             { svelteHTML.createElement("option", { "value":v,});t; }
          }
         }
       }
     }

     { svelteHTML.createElement("ul", { "class":`regras`,});
         for(let r of __sveltets_2_ensureArray(LIGA_DESLIGA)){r.chave;
         { svelteHTML.createElement("li", {});
           { svelteHTML.createElement("label", { "class":`regra`,});
             { svelteHTML.createElement("span", { "class":`texto-regra`,});
               { svelteHTML.createElement("b", {});r.titulo; }
               { svelteHTML.createElement("small", { "class":`suave`,});r.explica; }
             }
             { svelteHTML.createElement("input", {           "type":`checkbox`,"class":`chave`,"checked":regras[r.chave],"disabled":!anfitriao,"onchange":(e) => ligar(r.chave, e.currentTarget.checked),});}
           }
         }
      }
     }
   }

   { svelteHTML.createElement("div", { "class":`rodape`,});
    if(anfitriao){
       { svelteHTML.createElement("button", {     "class":`btn primario largo`,"disabled":!podeComecar,"onclick":() => jogo.iniciarPartida(),});
        podeComecar ? 'Começar partida' : 'Esperando mais 1 jogador...';
       }
    }else{
       { svelteHTML.createElement("p", { "class":`esperando`,});      }
    }
    if(saindo){
       { svelteHTML.createElement("div", { "class":`linha`,});
         { svelteHTML.createElement("button", {   "class":`btn perigo`,"onclick":() => jogo.sairSala(),});  }
         { svelteHTML.createElement("button", {   "class":`btn`,"onclick":() => (saindo = false),});  }
       }
    }else{
       { svelteHTML.createElement("button", {   "class":`btn fantasma pequeno`,"onclick":() => (saindo = true),});   }
    }
   }
 }


};
return { props: {} as Record<string, never>, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const Lobby__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type Lobby__SvelteComponent_ = ReturnType<typeof Lobby__SvelteComponent_>;
/*Ωignore_endΩ*/export default Lobby__SvelteComponent_;