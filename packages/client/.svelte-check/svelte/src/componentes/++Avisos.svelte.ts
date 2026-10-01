///<reference types="svelte" />
;
import { ESTACOES, LISTA_ESTACOES, type Estacao } from '@bi/shared';
import { jogo } from '../lib/conexao.svelte';
import { nomeJogador } from '../lib/eventos';
import { movimentoReduzido } from '../lib/som';
function $$render() {

  
  
  
  

  // Roleta das estações: gira e desacelera até o resultado já sorteado pelo servidor.
  let mostrandoRoleta = $state(false);
  let estacaoRoleta = $state<Estacao>('seco');
  let parou = $state(false);
  let timers: ReturnType<typeof setTimeout>[] = [];

  function limparTimers() {
    for (const t of timers) clearTimeout(t);
    timers = [];
  }

  $effect(() => {
    const r = jogo.roleta;
    if (!r) return;
    limparTimers();
    mostrandoRoleta = true;
    parou = false;
    if (movimentoReduzido()) {
      estacaoRoleta = r.resultado;
      parou = true;
    } else {
      const alvo = LISTA_ESTACOES.indexOf(r.resultado);
      const inicio = LISTA_ESTACOES.indexOf(r.anterior);
      const passos = 12 + ((alvo - inicio + 4) % 4);
      let t = 0;
      for (let i = 1; i <= passos; i++) {
        t += 60 + i * i * 2.2;
        const idx = (inicio + i) % 4;
        const final = i === passos;
        timers.push(
          setTimeout(() => {
            estacaoRoleta = LISTA_ESTACOES[idx];
            if (final) parou = true;
          }, t),
        );
      }
      estacaoRoleta = r.anterior;
      timers.push(setTimeout(() => (mostrandoRoleta = false), t + 2600));
      return limparTimers;
    }
    timers.push(setTimeout(() => (mostrandoRoleta = false), 3000));
    return limparTimers;
  });

  function fecharRoleta() {
    limparTimers();
    mostrandoRoleta = false;
  }

  const mostrarCarta = $derived.by(() => {
    const c = jogo.cartaAberta;
    if (!c) return false;
    if (jogo.tipo === 'tela') return true;
    // Com tela principal, o celular só mostra a carta grande se for a minha.
    return !jogo.sala?.telaPrincipalAtiva || c.jogador === jogo.meuId;
  });

  const mostrarReconectando = $derived(jogo.jaConectou && !jogo.conectado && !jogo.demo && !jogo.derrubado);
;
async () => {

if(mostrarReconectando){
   { svelteHTML.createElement("div", {   "class":`reconectando`,"role":`status`,});
     { svelteHTML.createElement("span", { "class":`ponto`,}); } 
   }
}

if(jogo.derrubado){
   { svelteHTML.createElement("div", {     "class":`fundo-derrubado`,"role":`alertdialog`,"aria-label":`Conexão encerrada`,});
     { svelteHTML.createElement("div", { "class":`derrubado`,});
       { svelteHTML.createElement("div", { "class":`grande`,});  }
       { svelteHTML.createElement("h2", {});     }
       { svelteHTML.createElement("p", {});              }
       { svelteHTML.createElement("button", {   "class":`btn primario`,"onclick":() => jogo.jogarAqui(),});   }
     }
   }
}

if(jogo.faixaSuaVez){
  jogo.suaVez; {
     { svelteHTML.createElement("div", {   "class":`pisca`,"aria-hidden":`true`,}); }
     { svelteHTML.createElement("div", {   "class":`faixa-vez`,"role":`alert`,});
       { svelteHTML.createElement("span", {});  }    { svelteHTML.createElement("span", {});  }
     }
  }
}

if(mostrarCarta && jogo.cartaAberta){
  const c = jogo.cartaAberta;
   { svelteHTML.createElement("button", {     "class":`fundo-carta`,"onclick":() => (jogo.cartaAberta = null),"aria-label":`Fechar carta`,});
     { svelteHTML.createElement("div", {  "class":`carta`,});c.carta.tipo === 'reves';
       { svelteHTML.createElement("div", { "class":`carta-tipo`,});c.carta.tipo === 'sorte' ? '🍀 Sorte' : '⚡ Revés'; }
       { svelteHTML.createElement("p", { "class":`carta-texto`,});c.carta.texto; }
       { svelteHTML.createElement("div", { "class":`carta-quem`,}); nomeJogador(jogo.publico, c.jogador); }
       { svelteHTML.createElement("div", { "class":`carta-toque`,});   }
     }
   }
}

if(mostrandoRoleta && jogo.roleta){
  const est = ESTACOES[estacaoRoleta];
   { svelteHTML.createElement("button", {     "class":`fundo-roleta`,"onclick":fecharRoleta,"aria-label":`Fechar roleta`,});
     { svelteHTML.createElement("div", {  "class":`roleta`,});parou;
       { svelteHTML.createElement("div", { "class":`roleta-titulo`,});    }
       { svelteHTML.createElement("div", { "class":`roleta-emoji`,});est.emoji; }
       { svelteHTML.createElement("div", { "class":`roleta-nome`,});est.nome; }
      if(parou){
         { svelteHTML.createElement("p", { "class":`roleta-efeito`,});
          if(jogo.roleta.resultado === jogo.roleta.anterior){  }est.efeito;
         }
      }else{
         { svelteHTML.createElement("p", { "class":`roleta-efeito`,});nomeJogador(jogo.publico, jogo.roleta.jogador);    }
      }
     }
   }
}

 { svelteHTML.createElement("div", {   "class":`toasts`,"aria-live":`polite`,});
     for(let t of __sveltets_2_ensureArray(jogo.toasts)){t.id;
     { svelteHTML.createElement("div", { "class":`toast ${t.tipo}`,});t.texto; }
  }
 }


};
return { props: {} as Record<string, never>, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const Avisos__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type Avisos__SvelteComponent_ = ReturnType<typeof Avisos__SvelteComponent_>;
/*Ωignore_endΩ*/export default Avisos__SvelteComponent_;