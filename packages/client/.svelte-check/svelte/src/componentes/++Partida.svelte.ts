///<reference types="svelte" />
;
import { ESTACOES, PEOES, TABULEIRO } from '@bi/shared';
import { jogo } from '../lib/conexao.svelte';
import { corDaCasa, iconeCasa } from '../lib/tabuleiro';
import BarraAcao from './BarraAcao.svelte';
import CasaDetalhe from './CasaDetalhe.svelte';
import Centro from './Centro.svelte';
import Cronometro from './Cronometro.svelte';
import Dados from './Dados.svelte';
import Divida from './Divida.svelte';
import Estacoes from './Estacoes.svelte';
import Historico from './Historico.svelte';
import Leilao from './Leilao.svelte';
import Negociar from './Negociar.svelte';
import Painel from './Painel.svelte';
import PainelPrivado from './PainelPrivado.svelte';
import Placar from './Placar.svelte';
import Tabuleiro from './Tabuleiro.svelte';
import Votacao from './Votacao.svelte';
function $$render() {

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  

  type Aberto = 'casa' | 'negociar' | 'jogadores' | 'historico' | 'estacoes';
  type Automatico = 'leilao' | 'votacao' | 'divida';

  const pub = $derived(jogo.publico!);
  const daVez = $derived(pub.jogadores[pub.vez]);
  const est = $derived(ESTACOES[pub.estacao]);
  const modoControle = $derived(!!jogo.sala?.telaPrincipalAtiva);
  const eu = $derived(jogo.eu);
  const destaque = $derived(pub.compraPendente?.pos ?? pub.leilao?.pos ?? null);

  let aberto = $state<Aberto | null>(null);
  let casaAberta = $state(0);
  let ampliado = $state(false);
  let minimizado = $state<Automatico | null>(null);

  // Leilão e votação abrem sozinhos para todos; a dívida, só para quem deve.
  const automatico = $derived.by((): Automatico | null => {
    if (pub.fase === 'leilao' && pub.leilao) return 'leilao';
    if (pub.fase === 'votacao' && pub.votacao) return 'votacao';
    if (pub.fase === 'divida' && pub.divida?.devedor === jogo.meuId) return 'divida';
    return null;
  });

  $effect(() => {
    if (automatico !== minimizado && minimizado !== null) minimizado = null;
  });

  const mostrarAutomatico = $derived(automatico !== null && minimizado !== automatico && aberto === null);
  const rotuloAutomatico = $derived(
    automatico && minimizado === automatico
      ? { leilao: '🔨 Voltar ao leilão', votacao: '🗳️ Votar no desafio', divida: '⚠️ Resolver dívida' }[automatico]
      : null,
  );

  function abrirCasa(pos: number) {
    casaAberta = pos;
    aberto = 'casa';
  }

  function abrirAtalho(p: 'negociar' | 'jogadores' | 'historico' | 'automatico') {
    if (p === 'automatico') {
      minimizado = null;
      aberto = null;
    } else {
      aberto = p;
    }
  }

  const fechar = () => (aberto = null);
;
async () => {

 { svelteHTML.createElement("div", {  "class":`partida`,});jogo.minhaVez;
   { svelteHTML.createElement("header", { "class":`topo`,});
     { svelteHTML.createElement("div", {  "class":`vez`,});__sveltets_2_ensureType(String, Number, daVez?.cor);
       { svelteHTML.createElement("span", { "class":`emoji`,});daVez ? PEOES[daVez.peao].emoji : ''; }
       { svelteHTML.createElement("span", { "class":`vez-texto`,});
         { svelteHTML.createElement("small", {});jogo.minhaVez ? 'Agora é' : 'Vez de'; }
         { svelteHTML.createElement("b", {});jogo.minhaVez ? 'Sua vez!' : daVez?.nome; }
       }
     }
     { svelteHTML.createElement("button", {     "class":`estacao`,"onclick":() => (aberto = 'estacoes'),"aria-label":`Estação: ${est.nome}. Ver efeitos`,});
       { svelteHTML.createElement("span", { "class":`emoji`,});est.emoji; }
       { svelteHTML.createElement("span", { "class":`estacao-nome`,});est.nome; }
     }
     { svelteHTML.createElement("div", { "class":`direita`,});
       { svelteHTML.createElement("span", { "class":`dados-topo`,}); { const $$_sodaD4C = __sveltets_2_ensureComponent(Dados); new $$_sodaD4C({ target: __sveltets_2_any(), props: {    "dados":pub.ultimosDados,"rolagem":jogo.rolagem,}});} }
       { const $$_ortemonorC3C = __sveltets_2_ensureComponent(Cronometro); new $$_ortemonorC3C({ target: __sveltets_2_any(), props: {  "prazo":pub.prazoTurno,}});}
     }
   }

   { svelteHTML.createElement("main", { "class":`conteudo`,});
    if(!modoControle){
       { svelteHTML.createElement("div", { "class":`mesa-barra`,});
         { svelteHTML.createElement("span", { "class":`fraco dica`,});       }
         { svelteHTML.createElement("button", {   "class":`btn pequeno`,"onclick":() => (ampliado = !ampliado),});ampliado ? '🔎 Reduzir' : '🔍 Ampliar'; }
       }
       { svelteHTML.createElement("div", {  "class":`mesa`,});ampliado;
         { svelteHTML.createElement("div", { "class":`mesa-interna`,});
           { const $$_orielubaT4C = __sveltets_2_ensureComponent(Tabuleiro); const $$_orielubaT4 = new $$_orielubaT4C({ target: __sveltets_2_any(), props: {    "publico":pub,destaque,"aoTocar":abrirCasa,centro:() => { async ()/*Ωignore_positionΩ*/ => {
               { const $$_ortneC0C = __sveltets_2_ensureComponent(Centro); new $$_ortneC0C({ target: __sveltets_2_any(), props: {  "aoTocarEstacao":() => (aberto = 'estacoes'),}});}
            };return __sveltets_2_any(0)},}});/*Ωignore_startΩ*/const {centro} = $$_orielubaT4.$$prop_def;/*Ωignore_endΩ*/
            
           Tabuleiro}
         }
       }
    }else{
       { svelteHTML.createElement("section", { "class":`controle`,});
         { svelteHTML.createElement("p", { "class":`tela-ativa`,});       }
        if(eu){
          const c = TABULEIRO[eu.pos];
           { svelteHTML.createElement("button", {    "class":`onde`,"onclick":() => abrirCasa(eu.pos),});__sveltets_2_ensureType(String, Number, corDaCasa(c) ?? '#9aa3b5');
             { svelteHTML.createElement("span", { "class":`rotulo`,});   }
             { svelteHTML.createElement("span", { "class":`onde-nome`,});iconeCasa(c); c.nome; }
           }
        }
         { svelteHTML.createElement("button", {   "class":`estacao-card`,"onclick":() => (aberto = 'estacoes'),});
           { svelteHTML.createElement("span", { "class":`emoji`,});est.emoji; }
           { svelteHTML.createElement("span", {}); { svelteHTML.createElement("b", {});est.nome; } { svelteHTML.createElement("small", {});est.efeito; } }
         }
       }
    }

     { svelteHTML.createElement("section", {   "class":`feed`,"aria-label":`Últimos acontecimentos`,});
       { svelteHTML.createElement("h3", {});  }
       { svelteHTML.createElement("ul", {});
           for(let item of __sveltets_2_ensureArray((jogo.feed.slice(0, modoControle ? 8 : 4)))){item.id;
           { svelteHTML.createElement("li", { });item.minha;item.texto; }
        }
           { svelteHTML.createElement("li", { "class":`fraco`,});    }
        
       }
     }

     { const $$_odavirPleniaP2C = __sveltets_2_ensureComponent(PainelPrivado); new $$_odavirPleniaP2C({ target: __sveltets_2_any(), props: {  "aoTocarCasa":abrirCasa,}});}
   }

   { const $$_oacAarraB1C = __sveltets_2_ensureComponent(BarraAcao); new $$_oacAarraB1C({ target: __sveltets_2_any(), props: {   "abrir":abrirAtalho,rotuloAutomatico,}});}
 }

if(aberto === 'casa'){
   { const $$_ehlateDasaC0C = __sveltets_2_ensureComponent(CasaDetalhe); new $$_ehlateDasaC0C({ target: __sveltets_2_any(), props: {    "pos":casaAberta,"aoFechar":fechar,}});}
} else if (aberto === 'negociar'){
   { const $$_raicogeN0C = __sveltets_2_ensureComponent(Negociar); new $$_raicogeN0C({ target: __sveltets_2_any(), props: {  "aoFechar":fechar,}});}
} else if (aberto === 'jogadores'){
   { const $$_leniaP0C = __sveltets_2_ensureComponent(Painel); new $$_leniaP0C({ target: __sveltets_2_any(), props: {   children:() => { return __sveltets_2_any(0); },"titulo":`👥 Jogadores`,"aoFechar":fechar,}});
     { const $$_racalP1C = __sveltets_2_ensureComponent(Placar); new $$_racalP1C({ target: __sveltets_2_any(), props: {  "detalhado":true,"aoTocarCasa":abrirCasa,}});}
   Painel}
} else if (aberto === 'historico'){
   { const $$_ocirotsiH0C = __sveltets_2_ensureComponent(Historico); new $$_ocirotsiH0C({ target: __sveltets_2_any(), props: {  "aoFechar":fechar,}});}
} else if (aberto === 'estacoes'){
   { const $$_seocatsE0C = __sveltets_2_ensureComponent(Estacoes); new $$_seocatsE0C({ target: __sveltets_2_any(), props: {  "aoFechar":fechar,}});}
}

if(mostrarAutomatico){
  if(automatico === 'leilao'){
     { const $$_oalieL0C = __sveltets_2_ensureComponent(Leilao); new $$_oalieL0C({ target: __sveltets_2_any(), props: {  "aoMinimizar":() => (minimizado = 'leilao'),}});}
  } else if (automatico === 'votacao'){
     { const $$_oacatoV0C = __sveltets_2_ensureComponent(Votacao); new $$_oacatoV0C({ target: __sveltets_2_any(), props: {  "aoMinimizar":() => (minimizado = 'votacao'),}});}
  } else if (automatico === 'divida'){
     { const $$_adiviD0C = __sveltets_2_ensureComponent(Divida); new $$_adiviD0C({ target: __sveltets_2_any(), props: {    "aoMinimizar":() => (minimizado = 'divida'),"aoNegociar":() => (aberto = 'negociar'),}});}
  }
}


};
return { props: {} as Record<string, never>, exports: {}, bindings: __sveltets_$$bindings(''), slots: {}, events: {} }}
const Partida__SvelteComponent_ = __sveltets_2_fn_component($$render());
/*Ωignore_startΩ*/type Partida__SvelteComponent_ = ReturnType<typeof Partida__SvelteComponent_>;
/*Ωignore_endΩ*/export default Partida__SvelteComponent_;