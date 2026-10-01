///<reference types="svelte" />
;
import { onMount } from 'svelte';
import { jogo } from './lib/conexao.svelte';
import { destravarAudio } from './lib/som';
import Inicio from './componentes/Inicio.svelte';
import Lobby from './componentes/Lobby.svelte';
import Partida from './componentes/Partida.svelte';
import Fim from './componentes/Fim.svelte';
import Tela from './componentes/Tela.svelte';
import Avisos from './componentes/Avisos.svelte';
function $$render() {

  
  
  
  
  
  
  
  
  

  const params = new URLSearchParams(location.search);
  const ehTela = location.pathname.replace(/\/+$/, '') === '/tela';
  const salaUrl = (params.get('sala') ?? '').toUpperCase().slice(0, 4);
  const demo = params.get('demo');

  onMount(() => {
    if (demo) jogo.carregarDemo(demo === '1' ? 'rolar' : demo, ehTela ? 'tela' : 'jogador');
    else jogo.iniciar(ehTela ? 'tela' : 'jogador');

    const destravar = () => {
      destravarAudio();
      window.removeEventListener('pointerdown', destravar);
      window.removeEventListener('touchend', destravar);
    };
    window.addEventListener('pointerdown', destravar);
    window.addEventListener('touchend', destravar);
  });

  const emJogo = $derived(
    !!jogo.sala && jogo.sala.status !== 'lobby' && !!jogo.publico,
  );
  const fim = $derived(emJogo && (jogo.publico?.fase === 'fim' || jogo.sala?.status === 'fim'));
;
async () => {

if(ehTela){
   { const $$_aleT0C = __sveltets_2_ensureComponent(Tela); new $$_aleT0C({ target: __sveltets_2_any(), props: { salaUrl,}});}
} else if (!jogo.sala){
  if(jogo.retomando){
     { svelteHTML.createElement("div", { "class":`carregando`,});     }
  }else{
     { const $$_oicinI0C = __sveltets_2_ensureComponent(Inicio); new $$_oicinI0C({ target: __sveltets_2_any(), props: { salaUrl,}});}
  }
} else if (jogo.sala.status === 'lobby'){
   { const $$_ybboL0C = __sveltets_2_ensureComponent(Lobby); new $$_ybboL0C({ target: __sveltets_2_any(), props: {}});}
} else if (fim){
   { const $$_miF0C = __sveltets_2_ensureComponent(Fim); new $$_miF0C({ target: __sveltets_2_any(), props: {}});}
} else if (emJogo){
   { const $$_aditraP0C = __sveltets_2_ensureComponent(Partida); new $$_aditraP0C({ target: __sveltets_2_any(), props: {}});}
}else{
   { svelteHTML.createElement("div", { "class":`carregando`,});   }
}

 { const $$_sosivA0C = __sveltets_2_ensureComponent(Avisos); new $$_sosivA0C({ target: __sveltets_2_any(), props: {}});}


};
return { props: {} as Record<string, never>, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const App__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type App__SvelteComponent_ = ReturnType<typeof App__SvelteComponent_>;
/*Ωignore_endΩ*/export default App__SvelteComponent_;