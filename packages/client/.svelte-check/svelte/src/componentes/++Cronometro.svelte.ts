///<reference types="svelte" />
;
;type $$ComponentProps =  { prazo: number | null };function $$render() {

  // Cronômetro do turno. O prazo vem do servidor; o relógio do celular pode diferir alguns segundos.
  let { prazo }:/*Ωignore_startΩ*/$$ComponentProps/*Ωignore_endΩ*/ = $props();

  let agora = $state(Date.now());

  $effect(() => {
    const id = setInterval(() => (agora = Date.now()), 500);
    return () => clearInterval(id);
  });

  const restante = $derived(prazo ? Math.max(0, Math.ceil((prazo - agora) / 1000)) : null);
  const texto = $derived(
    restante === null ? '' : `${Math.floor(restante / 60)}:${String(restante % 60).padStart(2, '0')}`,
  );
;
async () => {

if(restante !== null){
   { svelteHTML.createElement("span", {    "class":`crono`,"aria-label":`Faltam ${restante} segundos no turno`,});restante <= 15; texto; }
}


};
return { props: {} as any as $$ComponentProps, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const Cronometro__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type Cronometro__SvelteComponent_ = ReturnType<typeof Cronometro__SvelteComponent_>;
/*Ωignore_endΩ*/export default Cronometro__SvelteComponent_;