///<reference types="svelte" />
;
;type $$ComponentProps =  { dados: [number, number] | null; rolagem?: number };function $$render() {

  let { dados, rolagem = 0 }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();

  const PONTOS: Record<number, number[]> = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };
;
async () => {

if(dados){
  rolagem; {
     { svelteHTML.createElement("span", {   "class":`dados`,"aria-label":`Dados: ${dados[0]} e ${dados[1]}`,});
          for(let d of __sveltets_2_ensureArray(dados)){let i = 1;i;
         { svelteHTML.createElement("span", { "class":`dado`,});
             for(let k of __sveltets_2_ensureArray((Array.from({ length: 9 }, (_, k) => k)))){k;
             { svelteHTML.createElement("span", { "class":`casinha`,});if(PONTOS[d]?.includes(k)){ { svelteHTML.createElement("span", { "class":`ponto`,}); }} }
          }
         }
      }
     }
  }
}


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const Dados__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type Dados__SvelteComponent_ = ReturnType<typeof Dados__SvelteComponent_>;
/*Ωignore_endΩ*/export default Dados__SvelteComponent_;