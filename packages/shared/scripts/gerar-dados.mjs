// Gera src/data/board.json e src/data/cards.json a partir da especificação (CLAUDE.md).
// Rodar: node scripts/gerar-dados.mjs (dentro de packages/shared)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data');
fs.mkdirSync(dir, { recursive: true });

const A = {
  60.1: [2, 10, 30, 90, 160, 250], 60.3: [4, 20, 60, 180, 320, 450], 100: [6, 30, 90, 270, 400, 550], 120: [8, 40, 100, 300, 450, 600],
  140: [10, 50, 150, 450, 625, 750], 160: [12, 60, 180, 500, 700, 900], 180: [14, 70, 200, 550, 750, 950], 200: [16, 80, 220, 600, 800, 1000],
  220: [18, 90, 250, 700, 875, 1050], 240: [20, 100, 300, 750, 925, 1100], 260: [22, 110, 330, 800, 975, 1150], 280: [24, 120, 360, 850, 1025, 1200],
  300: [26, 130, 390, 900, 1100, 1275], 320: [28, 150, 450, 1000, 1200, 1400], 350: [35, 175, 500, 1100, 1300, 1500], 400: [50, 200, 600, 1400, 1700, 2000],
};
const C = (p) => (p <= 120 ? 50 : p <= 200 ? 100 : p <= 280 ? 150 : 200);
const P = (pos, nome, grupo, preco, texto, key) => ({ pos, nome, tipo: 'propriedade', grupo, preco, alugueis: A[key ?? preco], construcao: C(preco), hipoteca: preco / 2, texto });
const T = (pos, nome, texto) => ({ pos, nome, tipo: 'transporte', preco: 200, hipoteca: 100, texto });
const S = (pos, nome, texto) => ({ pos, nome, tipo: 'servico', preco: 150, hipoteca: 75, texto });
const X = (pos, nome, tipo, extra = {}) => ({ pos, nome, tipo, ...extra });

const board = [
  X(0, 'Marco Zero', 'inicio', { valor: 200, texto: 'Praça Cícero Macedo, no Fundinho: o ponto zero da cidade. Receba R$ 200 de honorários ao passar.' }),
  P(1, 'Cruzeiro dos Peixotos', 'marrom', 60, 'Distrito rural.', 60.1),
  X(2, 'Sorte ou Revés', 'sorte_reves'),
  P(3, 'Tapuirama', 'marrom', 60, 'Maior distrito, perto da Represa de Miranda.', 60.3),
  X(4, 'IPTU', 'imposto', { valor: 200, texto: 'Pague R$ 200.' }),
  T(5, 'Transporte Coletivo', 'Terminal Central, o coração do sistema de ônibus (SIT).'),
  P(6, 'Luizote de Freitas', 'azul_claro', 100, 'Menor preço por metro quadrado da cidade.'),
  X(7, 'Previsão do Tempo', 'previsao_tempo', { texto: 'Gire a roleta das estações.' }),
  P(8, 'Jardim Canaã', 'azul_claro', 100, 'Zona Oeste.'),
  P(9, 'Planalto', 'azul_claro', 120, 'Tem terminal de ônibus próprio.'),
  X(10, 'Cadeia', 'cadeia', { texto: 'Só visitando.' }),
  P(11, 'Presidente Roosevelt', 'rosa', 140, 'Zona Norte.'),
  S(12, 'CEMIG', 'Energia elétrica.'),
  P(13, 'Pacaembu', 'rosa', 140, 'O Pacaembu do tabuleiro clássico, versão Uberlândia.'),
  P(14, 'Marta Helena', 'rosa', 160, 'Zona Norte.'),
  T(15, 'Aeroporto César Bombonato', 'Terminal novo inaugurado em julho de 2026, no Jardim Ipanema.'),
  P(16, 'Custódio Pereira', 'laranja', 180, 'Zona Leste.'),
  X(17, 'Sorte ou Revés', 'sorte_reves'),
  P(18, 'Segismundo Pereira', 'laranja', 180, 'Zona Leste.'),
  P(19, 'Tibery', 'laranja', 200, 'Teatro Municipal de Niemeyer.'),
  X(20, 'Parque do Sabiá', 'parada_livre', { texto: 'Parada Livre: o maior parque da cidade.' }),
  P(21, 'Av. João Pinheiro', 'vermelho', 220, 'Avenida do Centro.'),
  X(22, 'Previsão do Tempo', 'previsao_tempo', { texto: 'Gire a roleta das estações.' }),
  P(23, 'Av. João Naves de Ávila', 'vermelho', 220, 'Primeiro corredor de ônibus (2006).'),
  P(24, 'Av. Afonso Pena', 'vermelho', 240, 'Praça Tubal Vilela.'),
  S(25, 'Algar Telecom', 'Telefone e internet, a antiga CTBC.'),
  P(26, 'Umuarama', 'amarelo', 260, 'Hospital de Clínicas e campus Umuarama.'),
  P(27, 'Santa Mônica', 'amarelo', 260, 'Bairro universitário.'),
  S(28, 'DMAE', 'Água, esgoto e coleta de lixo.'),
  P(29, 'UFU (Campus Santa Mônica)', 'amarelo', 280, 'A universidade como propriedade de destaque.'),
  X(30, 'Vá para a Cadeia', 'va_para_cadeia'),
  P(31, 'Patrimônio', 'verde', 300, 'Primeiro bairro da cidade (1883).'),
  P(32, 'Fundinho', 'verde', 300, 'Centro histórico e cultural.'),
  X(33, 'Sorte ou Revés', 'sorte_reves'),
  P(34, 'Av. Rondon Pacheco', 'verde', 320, 'Corredor gastronômico. Alaga na chuva.'),
  T(35, 'Rodoviária Castelo Branco', 'No bairro Martins.'),
  S(36, 'Praia Clube', 'O clube mais famoso da cidade, campeão da Superliga.'),
  P(37, 'Jardim Karaíba', 'azul_escuro', 350, 'Condomínios de alto padrão.'),
  X(38, 'Camaru: Lucros e Dividendos', 'receba', { valor: 200, texto: 'A grande feira agropecuária da cidade. Receba R$ 200.' }),
  P(39, 'Morada da Colina', 'azul_escuro', 400, 'A propriedade mais cara do jogo.'),
];
if (board.length !== 40 || board.some((c, i) => c.pos !== i)) throw new Error('tabuleiro inválido');

// Nome curto (casas pequenas do tabuleiro no celular) e ícone das casas sem grupo de cor.
const CURTOS = [
  'Marco Zero', 'Cruzeiro', 'Sorte ou Revés', 'Tapuirama', 'IPTU', 'Terminal', 'Luizote', 'Previsão', 'Canaã', 'Planalto',
  'Cadeia', 'Roosevelt', 'CEMIG', 'Pacaembu', 'Marta Helena', 'Aeroporto', 'Custódio', 'Sorte ou Revés', 'Segismundo', 'Tibery',
  'Sabiá', 'João Pinheiro', 'Previsão', 'João Naves', 'Afonso Pena', 'Algar', 'Umuarama', 'Santa Mônica', 'DMAE', 'UFU',
  'Vá p/ Cadeia', 'Patrimônio', 'Fundinho', 'Sorte ou Revés', 'Rondon', 'Rodoviária', 'Praia Clube', 'Karaíba', 'Camaru', 'Morada',
];
const ICONES_TIPO = {
  inicio: '🏁', sorte_reves: '❓', previsao_tempo: '🌦️', imposto: '🧾', receba: '🐂',
  cadeia: '🚔', parada_livre: '🌳', va_para_cadeia: '👮',
};
const ICONES_POS = { 5: '🚌', 15: '✈️', 35: '🚍', 12: '💡', 25: '📶', 28: '💧', 36: '🏐' };
if (CURTOS.length !== 40) throw new Error('nomes curtos incompletos');
for (const c of board) {
  c.curto = CURTOS[c.pos];
  const icone = ICONES_POS[c.pos] ?? ICONES_TIPO[c.tipo];
  if (icone) c.icone = icone;
  else if (c.tipo !== 'propriedade') throw new Error(`casa ${c.pos} sem ícone`);
}

const s = (id, texto, efeito) => ({ id, tipo: 'sorte', texto, efeito });
const r = (id, texto, efeito) => ({ id, tipo: 'reves', texto, efeito });
const cards = [
  s('aniversario', 'Parabéns, Uberlândia! 31 de agosto, 138 anos. Receba R$ 138.', { tipo: 'receber', valor: 138 }),
  s('verdao', 'O Verdão é campeão da Série D com o Sabiá lotado! Receba R$ 150.', { tipo: 'receber', valor: 150 }),
  s('superliga', 'Cidade sem praia, mas com Praia: tricampeão da Superliga! Receba R$ 100.', { tipo: 'receber', valor: 100 }),
  s('voo_rio', 'Achou passagem barata no voo direto de Uberlândia para o Rio. Economizou: receba R$ 90.', { tipo: 'receber', valor: 90 }),
  s('vestibular', 'Passou no vestibular da UFU! Receba R$ 100.', { tipo: 'receber', valor: 100 }),
  s('distrito', 'Bateu saudade da roça: passeio de domingo no distrito. Avance até Cruzeiro dos Peixotos.', { tipo: 'avancar', ate: 1 }),
  s('aeroporto', 'Terminal novo no aeroporto, check-in sem fila. Avance até o Aeroporto; se estiver sem dono, compre com R$ 50 de desconto.', { tipo: 'avancar', ate: 15, desconto: 50 }),
  s('nelore', 'Vendeu um lote de Nelore no leilão do Camaru. Receba R$ 150.', { tipo: 'receber', valor: 150 }),
  s('sit', 'O ônibus do SIT passou na hora certa. Avance até o Transporte Coletivo.', { tipo: 'avancar', ate: 5 }),
  s('frente_fria', 'Frente fria chegou depois de dias de calor intenso. Economizou no ar-condicionado: receba R$ 50.', { tipo: 'receber', valor: 50 }),
  s('primeira_chuva', 'Primeira chuva depois da seca: cheiro de terra molhada. Todos os jogadores recebem R$ 20.', { tipo: 'todos_recebem', valor: 20 }),
  s('startup', 'Sua startup do polo tecnológico recebeu um aporte! Receba R$ 200.', { tipo: 'receber', valor: 200 }),
  s('habeas_corpus', 'Habeas Corpus. Saia livre da Cadeia. Guarde esta carta.', { tipo: 'habeas_corpus' }),
  s('los_angeles', 'Los Angeles? Não: Uberlândia! Avance até o Parque do Sabiá.', { tipo: 'avancar', ate: 20 }),
  s('nota_50', 'Achou uma nota de R$ 50 no bolso da calça do Camaru do ano passado. Receba R$ 50.', { tipo: 'receber', valor: 50 }),
  s('show_camaru', 'Ganhou ingresso do show sertanejo no Camaru. Avance até o Camaru.', { tipo: 'avancar', ate: 38 }),
  s('atacado', 'Aproveitou a promoção do atacadista e abasteceu a despensa de graça. Receba R$ 60.', { tipo: 'receber', valor: 60 }),
  s('ciclofaixa', 'Foi de bicicleta pela ciclofaixa do Parque do Sabiá e deixou o carro em casa. Economizou R$ 40 de gasolina.', { tipo: 'receber', valor: 40 }),
  s('patente', 'O projeto que você ajudou na UFU virou patente! Receba R$ 120.', { tipo: 'receber', valor: 120 }),
  r('rondon_rio', 'Choveu vinte minutos e a Rondon Pacheco virou rio. Pague R$ 100 de guincho.', { tipo: 'pagar', valor: 100 }),
  r('inmet', 'Alerta amarelo do INMET: umidade de 20%. Pague R$ 50 em soro fisiológico.', { tipo: 'pagar', valor: 50 }),
  r('zona_azul', 'Estacionou na João Naves sem ticket da Zona Azul. Pague R$ 60.', { tipo: 'pagar', valor: 60 }),
  r('carne_iptu', 'Chegou o carnê do IPTU. Pague R$ 25 por casa e R$ 100 por condomínio.', { tipo: 'pagar_por_construcao', casa: 25, condominio: 100 }),
  r('taxa_lixo', 'Chegou o carnê da Taxa de Coleta de Lixo do DMAE. Pague R$ 40.', { tipo: 'pagar', valor: 40 }),
  r('assinatura', 'Assinou o streaming para ver o vôlei do Praia Clube e esqueceu de cancelar o teste grátis. Pague R$ 40.', { tipo: 'pagar', valor: 40 }),
  r('turista', 'Turista perguntou se a cidade é patrocinada pelo aplicativo de corrida. Explique pela centésima vez e perca a próxima jogada.', { tipo: 'perder_vez' }),
  r('poste', 'Brotou um poste no meio da sua rua. Pague R$ 50 de funilaria.', { tipo: 'pagar', valor: 50 }),
  r('terminal_sul', 'A obra do novo terminal do setor Sul interditou a avenida e você teve de dar a volta. Volte 3 casas.', { tipo: 'voltar', casas: 3 }),
  r('ingresso_verdao', 'Comprou o ingresso do Verdão pelo aplicativo e pagou a taxa de conveniência. Pague R$ 50.', { tipo: 'pagar', valor: 50 }),
  r('touro', 'Topou encarar o touro mecânico da etapa de rodeio no Camaru e foi parar no HC-UFU. Fique uma rodada sem jogar.', { tipo: 'perder_vez' }),
  r('pequi', 'Mordeu o pequi com vontade. Pague R$ 80 de dentista.', { tipo: 'pagar', valor: 80 }),
  r('chope', 'Rodada de chope no Mercado Municipal por sua conta. Pague R$ 20 a cada jogador.', { tipo: 'pagar_cada_jogador', valor: 20 }),
  r('queimada', 'Queimada no cerrado: a roupa do varal ficou cheia de fuligem. Pague R$ 30 de lavanderia.', { tipo: 'pagar', valor: 30 }),
  r('dengue', 'Mutirão contra a dengue achou água parada no seu quintal. Pague R$ 50 de multa.', { tipo: 'pagar', valor: 50 }),
  r('entrega_app', 'Pediu o lanche pelo aplicativo de entrega e a taxa mais a gorjeta custaram mais que o lanche. Pague R$ 40.', { tipo: 'pagar', valor: 40 }),
  r('pix_errado', 'Fez um Pix para a chave errada na barraca do Camaru e o estorno não voltou. Pague R$ 60.', { tipo: 'pagar', valor: 60 }),
  s('supermaxi', 'Abriu mais um Super Maxi no seu bairro e as compras do mês saíram mais baratas. Receba R$ 40.', { tipo: 'receber', valor: 40 }),
  s('bh_inaugura', 'Inauguraram um supermercado BH perto de casa, com promoção de abertura. Receba R$ 50.', { tipo: 'receber', valor: 50 }),
  s('quadra_areia', 'Abriu mais uma quadra de areia no bairro e seu time ganhou o torneio de futevôlei. Receba R$ 60.', { tipo: 'receber', valor: 60 }),
  s('esplanada_show', 'Show de graça na Esplanada do Teatro Municipal, com a cidade inteira lá. Avance até o Tibery.', { tipo: 'avancar', ate: 19 }),
  s('pastel_feira', 'Ganhou o sorteio do pastel de feira com caldo de cana. Receba R$ 20.', { tipo: 'receber', valor: 20 }),
  s('pao_de_queijo', 'Pão de queijo quentinho com café no Mercado Municipal, cortesia do dono da banca. Receba R$ 30.', { tipo: 'receber', valor: 30 }),
  s('monitoria_ufu', 'Passou na seleção de monitoria da UFU. Receba R$ 80.', { tipo: 'receber', valor: 80 }),
  s('feira_profissoes', 'Foi à feira de profissões da UFU, ganhou brindes e uma vaga de estágio. Receba R$ 90.', { tipo: 'receber', valor: 90 }),
  s('pedalinho', 'Domingo de pedalinho no Parque do Sabiá com a família. Avance até o Parque do Sabiá.', { tipo: 'avancar', ate: 20 }),
  s('classico_verdao', 'O Verdão ganhou o clássico e a cidade parou de tanta alegria. Todos os jogadores recebem R$ 25.', { tipo: 'todos_recebem', valor: 25 }),
  s('camarote_praia', 'Ganhou ingresso de camarote para o jogo de vôlei do Praia Clube. Avance até o Praia Clube.', { tipo: 'avancar', ate: 36 }),
  s('sorveteria', 'Calor de 35 graus e a sorveteria da esquina fez promoção. Receba R$ 30.', { tipo: 'receber', valor: 30 }),
  s('chuva_lavou', 'A chuva lavou o carro de graça. Receba R$ 15.', { tipo: 'receber', valor: 15 }),
  s('passagem_barata', 'Passagem promocional na Rodoviária para visitar a família. Avance até a Rodoviária.', { tipo: 'avancar', ate: 35 }),
  s('cervejaria', 'A cervejaria artesanal da cidade ganhou medalha e mandou uma caixa para você. Receba R$ 45.', { tipo: 'receber', valor: 45 }),
  s('fundinho_petisco', 'Fim de tarde no Fundinho, e o boteco deu uma porção de brinde para a turma. Receba R$ 35.', { tipo: 'receber', valor: 35 }),
  s('cupom_corrida', 'Cupom de 100% na corrida de aplicativo. Receba R$ 20.', { tipo: 'receber', valor: 20 }),
  s('luz_voltou', 'A CEMIG religou a luz antes do prazo e deu crédito na conta. Receba R$ 30.', { tipo: 'receber', valor: 30 }),
  s('conta_agua_baixa', 'A conta de água do DMAE veio baixinha neste mês. Receba R$ 40.', { tipo: 'receber', valor: 40 }),
  s('freela_polo', 'Fechou um freela de programação com uma empresa do polo tecnológico. Receba R$ 130.', { tipo: 'receber', valor: 130 }),
  s('queijo_doce', 'A safra foi boa no Triângulo e o primo mandou queijo e doce de leite. Receba R$ 55.', { tipo: 'receber', valor: 55 }),
  s('rua_limpa', 'Sua rua ganhou o prêmio de mais limpa do bairro. Receba R$ 60.', { tipo: 'receber', valor: 60 }),
  s('bonus_fim_de_ano', 'As empresas da cidade pagaram bônus de fim de ano. Todos os jogadores recebem R$ 40.', { tipo: 'todos_recebem', valor: 40 }),
  s('onibus_madrugada', 'Pegou o ônibus da madrugada e chegou cedinho. Avance até o Marco Zero.', { tipo: 'avancar', ate: 0 }),
  r('transito_rondon', 'Trânsito parado na Rondon Pacheco no fim da tarde. Você chegou atrasado e perde a próxima jogada.', { tipo: 'perder_vez' }),
  r('sem_vaga_centro', 'Sem vaga no centro: pagou estacionamento particular. Pague R$ 50.', { tipo: 'pagar', valor: 50 }),
  r('algar_sem_internet', 'Ficou 5 horas sem internet da Algar e foi trabalhar no café. Pague R$ 45 de lanche.', { tipo: 'pagar', valor: 45 }),
  r('fila_mercado', 'Fila gigante no supermercado no sábado: desistiu e pediu lanche. Pague R$ 40.', { tipo: 'pagar', valor: 40 }),
  r('quadra_lesao', 'Torceu o pé na quadra de areia. Pague R$ 60 de fisioterapia.', { tipo: 'pagar', valor: 60 }),
  r('sit_atrasou', 'O ônibus do SIT atrasou e você foi de aplicativo. Pague R$ 35.', { tipo: 'pagar', valor: 35 }),
  r('buraco', 'Caiu num buraco da avenida e estourou o pneu. Pague R$ 80.', { tipo: 'pagar', valor: 80 }),
  r('ar_quebrou', 'Onda de calor e o ar-condicionado quebrou. Pague R$ 70 de conserto.', { tipo: 'pagar', valor: 70 }),
  r('geladeira', 'A energia caiu durante a chuva e a comida da geladeira estragou. Pague R$ 55.', { tipo: 'pagar', valor: 55 }),
  r('conta_da_turma', 'Fim de semana de rodízio e a conta saiu toda no seu nome. Pague R$ 30 a cada jogador.', { tipo: 'pagar_cada_jogador', valor: 30 }),
  r('esqueceu_em_casa', 'Esqueceu o celular em casa e teve de voltar para buscar. Volte 3 casas.', { tipo: 'voltar', casas: 3 }),
  r('encanador', 'Alagou o quintal depois da chuva forte. Pague R$ 60 de encanador.', { tipo: 'pagar', valor: 60 }),
  r('ipva', 'Chegou o carnê do IPVA do carro. Pague R$ 90.', { tipo: 'pagar', valor: 90 }),
  r('conta_de_luz', 'A conta de luz da CEMIG veio assustadora com o ar ligado o mês inteiro. Pague R$ 65.', { tipo: 'pagar', valor: 65 }),
  r('sem_guarda_chuva', 'Esqueceu o guarda-chuva, pegou chuva e ficou gripado. Perde a próxima jogada.', { tipo: 'perder_vez' }),
  r('fachada_condominio', 'Reunião de moradores aprovou a pintura da fachada. Pague R$ 30 por casa e R$ 80 por condomínio.', { tipo: 'pagar_por_construcao', casa: 30, condominio: 80 }),
  r('tela_trincada', 'O celular caiu na calçada do Fundinho e a tela trincou. Pague R$ 50.', { tipo: 'pagar', valor: 50 }),
  r('ingresso_camaru', 'Deixou para comprar o ingresso do show do Camaru de última hora e pegou o último lote. Pague R$ 55.', { tipo: 'pagar', valor: 55 }),
];

fs.writeFileSync(path.join(dir, 'board.json'), JSON.stringify(board, null, 2) + '\n');
fs.writeFileSync(path.join(dir, 'cards.json'), JSON.stringify(cards, null, 2) + '\n');
console.log(`board.json: ${board.length} casas; cards.json: ${cards.length} cartas`);
