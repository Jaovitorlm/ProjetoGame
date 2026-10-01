///<reference types="svelte" />
;
import { PEOES, formatarReais, patrimonio } from '@bi/shared';
import { jogo } from '../lib/conexao.svelte';
function $$render() {

  
  

  const pub = $derived(jogo.publico!);
  const ranking = $derived(
    pub.jogadores
      .map((j) => ({ ...j, total: patrimonio(pub, j.id) }))
      .sort((a, b) => Number(a.falido) - Number(b.falido) || b.total - a.total),
  );
  const vencedor = $derived(pub.jogadores.find((j) => j.id === pub.vencedor) ?? null);
  const venci = $derived(!!vencedor && vencedor.id === jogo.meuId);

  function voltar() {
    if (jogo.tipo === 'tela') jogo.sairDaTela();
    else void jogo.sairSala();
  }
;
async () => {

 { svelteHTML.createElement("main", { "class":`fim`,});
   { svelteHTML.createElement("div", { "class":`trofeu`,});  }
  if(vencedor){
     { svelteHTML.createElement("h1", {});venci ? 'Você venceu, sô!' : `${vencedor.nome} venceu!`; }
     { svelteHTML.createElement("p", { "class":`peao`,});PEOES[vencedor.peao].emoji; PEOES[vencedor.peao].nome; }
  }else{
     { svelteHTML.createElement("h1", {});   }
  }

   { svelteHTML.createElement("ol", { "class":`ranking`,});
        for(let j of __sveltets_2_ensureArray(ranking)){let i = 1;j.id;
       { svelteHTML.createElement("li", {  });__sveltets_2_ensureType(String, Number, j.cor);i === 0;
         { svelteHTML.createElement("span", { "class":`pos`,});i + 1;  }
         { svelteHTML.createElement("span", { "class":`emoji`,});PEOES[j.peao].emoji; }
         { svelteHTML.createElement("span", { "class":`nome`,});j.nome;j.falido ? ' (faliu)' : ''; }
         { svelteHTML.createElement("span", { "class":`dinheiro`,});formatarReais(j.total); }
       }
    }
   }
   { svelteHTML.createElement("p", { "class":`fraco`,});     }

   { svelteHTML.createElement("button", {   "class":`btn primario`,"onclick":voltar,});   }
 }


};
return { props: {} as Record<string, never>, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const Fim__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type Fim__SvelteComponent_ = ReturnType<typeof Fim__SvelteComponent_>;
/*Ωignore_endΩ*/export default Fim__SvelteComponent_;