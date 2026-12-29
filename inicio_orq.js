// Seaninho no celular: a ordem nova do Início no formato da Orquestradora do PC (07/12/2026, etapa 2 da Orquestradora no
// celular, especificação B-home-contas.md, tarefa 6). Puro: só a ordem e os rótulos, para o index.html desenhar e o Node
// testar (test_inicio_orq.cjs).
//
// "Não crie, copie":
// - A ORDEM é a ordem de atenção da tela inicial do Konoha (konoha-local\design\DIRECAO.md 54-60: "1. O que precisa dele.
//   2. Chat com o Hokage. 3. Galeria das sessões"), com o OK do Chrome no alto (vence em 3 min, pro-106) e o aviso de
//   limite do Hokage logo depois (especificação 2.2 e 2.9).
// - 29/12 (pedido do Arthur no painel do Konoha: «acho que pode tirar essa parte de batelada, ja que trouxemos ela para o
//   chat»): o bloco «🍃 Batelada» saiu do Início, como o card da lateral do PC. Os lotes continuam a um toque: o «🍃N» no
//   alto da conversa da central, o Menu › Decisões (a tela cheia da Batelada, batelada.js, que não muda) e o aviso de
//   decisão. O número dos lotes que esperam foi do selo do Início para o do Chat (nav_orq.js, rotuloChat). O bloco Decisões
//   do Início continua vazio com este módulo (a chave fica na ORDEM: as escolhas guardadas por ela no Início organizável
//   valem).
(function (raiz) {
"use strict";

// A ordem nova do Início (o PAINEL_BLOCOS da página quando este módulo está carregado)
// 07/12 (tarefas): o card "⏱ Tarefas rodando" (tarefas.js) no lugar do Andamento, logo depois das sessões; o "andamento"
// fica logo abaixo e desenha vazio quando o card está vivo (sem o hoje.painel.tarefas, o Andamento de sempre)
// 08/12 (foco): o painel "🎯 Foco · Trancoso, 4 imagens" (foco.js) no alto das sessões, antes delas e das tarefas (o PC o
// põe no topo da área de sessões); sem o hoje.painel.foco, o bloco não aparece
// 16/12 (memoria): o painel «🧠 Memória» (memoria.js) logo depois do Copiloto (a coluna da direita do PC), no Início do celular; sem o hoje.painel.memoria, o bloco não aparece
// 08/12 (agenda): o card "📅 Copiloto" (copiloto_agenda.js, as próximas reuniões) logo depois das Contas, como no PC (a
// coluna da direita da Orquestradora: Contas e IA, Copiloto, Tarefas)
// 29/12: sem a "batelada" (o bloco saiu; veja o cabeçalho)
// 29/12 (custos; o Arthur: «essa parte de custos junta elas para um lugar só»): o cartão «💰 Custos» (custos.js) logo
// depois das Contas e logo antes do Copiloto, o lugar do cartão Custos na lateral do PC; sem linha nenhuma, não aparece
// 29/12 (o Arthur no painel da direita do Konoha: «põe o copiloto em primeiro aqui»; o PC passou a lateral a Copiloto,
// Memória, Contas e IA, Conexões, Custos, Tarefas): o «📅 Copiloto» sobe para o topo, logo abaixo do que não desce (o OK
// do Chrome, o limite do Hokage e o Esperando você, os FIXOS: urgentes); o resto fica onde estava. Esta é a ordem PADRÃO:
// a que cada um escolhe arrastando (ou pelo subir e descer da folha «Mostrar na tela») fica no estado do espaco.js
const ORDEM = ["okchrome", "limite", "esperando", "copiloto", "foco", "sessoes", "tarefas", "andamento", "contasia", "custos", "memoria", "paravoce", "revisoes", "entregas",
  "pedidos", "dcfim", "decisoes", "frentes", "cartoes", "airats", "computadores", "chrome", "metricas", "resumos"];
// Os dois blocos novos na folha "Mostrar" e no ▾/✕ do Início organizável (Espaco.ROTULOS e Espaco.FIXOS)
const ROTULOS_NOVOS = {limite: "⏳ Limite da conta", andamento: "▶ Andamento"};
const FIXOS_NOVOS = ["limite"];   // recolhe, mas nunca esconde (como o "esperando")

const InicioOrq = {ORDEM, ROTULOS_NOVOS, FIXOS_NOVOS};
if (typeof module !== "undefined" && module.exports) module.exports = InicioOrq;
else raiz.InicioOrq = InicioOrq;
})(typeof window !== "undefined" ? window : globalThis);
