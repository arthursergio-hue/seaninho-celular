// Seaninho no celular: a ordem nova do Início e a Batelada no formato da Orquestradora do PC (07/12/2026, etapa 2 da
// Orquestradora no celular, especificação B-home-contas.md, tarefa 6). Puro: só monta HTML e listas, para o index.html
// desenhar e o Node testar (test_inicio_orq.cjs).
//
// "Não crie, copie":
// - A ORDEM é a ordem de atenção da tela inicial do Konoha (konoha-local\design\DIRECAO.md 54-60: "1. O que precisa dele:
//   Batelada e a marca espera você. 2. Chat com o Hokage. 3. Galeria das sessões"), com o OK do Chrome no alto (vence em
//   3 min, pro-106) e o aviso de limite do Hokage logo depois (especificação 2.2 e 2.9).
// - A BATELADA imita o pintarBatelada do konoha-local\web\telas.js 614-643 (até 3 itens, 2 com a tela baixa
//   `innerHeight < 760`; "mais N →"; vazia, uma linha "Nada esperando você" com a folha) e o CSS do web\app.css 258-269
//   (o número inclinado `.bat-n`, as linhas com filete `.bat-item`, a linha vazia `.bat-vazia`), com a regra da
//   DIRECAO.md 215-220 (só o 1º botão cheio; nada sai por toque solto: o botão abre as Decisões do lote). O cartão de cada
//   lote é o Batelada.htmlItem de hoje (batelada.js 88-96), sem mudar nada nele. No lugar do bloco Decisões do Início
//   (os mesmos lotes): a cola desenha o `decisoes` vazio quando este módulo está carregado.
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
const ORDEM = ["okchrome", "limite", "esperando", "batelada", "foco", "sessoes", "tarefas", "andamento", "contasia", "copiloto", "memoria", "paravoce", "revisoes", "entregas",
  "pedidos", "dcfim", "decisoes", "frentes", "cartoes", "airats", "computadores", "chrome", "metricas", "resumos"];
// Os dois blocos novos na folha "Mostrar" e no ▾/✕ do Início organizável (Espaco.ROTULOS e Espaco.FIXOS)
const ROTULOS_NOVOS = {limite: "⏳ Limite da conta", andamento: "▶ Andamento"};
const FIXOS_NOVOS = ["limite"];   // recolhe, mas nunca esconde (como o "esperando")
const LIMITE_PADRAO = 3;

const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]));
const objeto = v => !!v && typeof v === "object" && !Array.isArray(v);
// a folha pequena (a mesma da Batelada, batelada.js 81, e do folhaSvg do telas.js 606)
const FOLHA = `<svg class="bt-folha io-folha" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21C3 11 10 4 21 3c0 11-7 18-17 17L3 21Zm2.500-2.500C9 13 12 10.500 16 8c-5 2-8.500 5-10.500 10.500Z"/></svg>`;

// O Batelada.htmlItem: no navegador o window.Batelada (batelada.js); no Node, o arquivo ao lado. Sem ele (a casca velha
// sem o batelada.js), o bloco não aparece, como o blocoBatelada de antes.
function bateladaJs() {
  if (raiz.Batelada && typeof raiz.Batelada.htmlItem === "function") return raiz.Batelada;
  if (typeof module !== "undefined" && module.exports && typeof require === "function") {
    try { return require("./batelada.js"); } catch (e) { return null; }
  }
  return null;
}

// O bloco 🍃 Batelada do Início. j: {lotes} (os btPendentes da página: os lotes que esperam, os já mandados daqui fora);
// o: {limite (3, ou 2 com a tela baixa), vistos (o Set dos lotes já vistos: o ponto de "novo")}.
// Vazia: uma linha "Nada esperando você" (a recompensa da DIRECAO.md 219, não um buraco).
function batelada(j, o) {
  o = objeto(o) ? o : {};
  const B = bateladaJs();
  if (!B) return "";
  const lotes = (j && Array.isArray(j.lotes) ? j.lotes : []).filter(objeto);
  if (!lotes.length) {
    return `<section class="bloco io-bat vazia" aria-label="Batelada"><h3 class="io-bat-h">${FOLHA}<span class="io-bat-nada">Nada esperando você</span></h3></section>`;
  }
  const lim = Math.max(1, Math.floor(Number(o.limite) || LIMITE_PADRAO));
  const mostra = lotes.slice(0, lim), resto = lotes.length - mostra.length;
  const n = lotes.length, rotN = n === 1 ? "1 lote esperando você" : `${n} lotes esperando você`;
  return `<section class="bloco io-bat tem" aria-label="Batelada">`
    + `<h3 class="io-bat-h">🍃 Batelada <b class="io-bat-n" role="img" aria-label="${esc(rotN)}">${n}</b>`
    + `<button type="button" class="ir" data-bt="abrir" aria-label="Abrir a Batelada inteira">tudo →</button></h3>`
    + `<ul class="bt-lista io-bat-lista" aria-label="Lotes esperando você">${mostra.map((l, k) => B.htmlItem(l, k, {vistos: o.vistos})).join("")}`
    + (resto > 0 ? `<li class="io-bat-mais"><button type="button" class="io-bat-link" data-bt="abrir">mais ${resto} →</button></li>` : "")
    + `</ul></section>`;
}

const CSS = `
/* 07/12: a Batelada no Início, no formato do Konoha (inicio_orq.js; telas.js 614-643 e app.css 258-269) */
.io-bat.tem{border-color:rgba(123,214,160,.45)}
.io-bat .io-bat-h{flex-wrap:nowrap}
.io-bat-n{display:inline-grid;place-items:center;min-width:24px;height:24px;padding:0 6px;box-sizing:border-box;border-radius:7px;background:var(--gold);color:#241A02;
  font-size:13px;font-weight:800;letter-spacing:0;text-transform:none;line-height:1;font-variant-numeric:tabular-nums lining-nums;transform:rotate(-5deg);
  box-shadow:inset 0 0 0 1.5px rgba(36,26,2,.35)}
.io-bat .io-bat-h .ir{display:inline-flex;align-items:center;min-height:44px;margin-top:-12px;margin-bottom:-12px}
.io-bat .io-bat-lista{gap:0;margin:2px 0 0}
.io-bat .bt-item{padding:8px 0;border:0;border-top:1px solid var(--stroke);border-radius:0;background:none;box-shadow:none}
.io-bat .bt-item:first-child{border-top:0;padding-top:2px}
.io-bat .bt-item.fora{border-style:solid}
.io-bat .bt-meio b{white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow-wrap:anywhere}   /* 07/12: o título do lote em até 2 linhas ("Trancoso AP R02 · jane…" escondia o assunto) */
.io-bat .bt-meio small{white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow-wrap:anywhere}   /* e "N decisões · sessão · PC" também: o PC não some */
.io-bat .bt-ponto{top:8px;left:-8px;right:auto;box-shadow:none}
.io-bat .bt-btn{padding:0 13px;font-size:13.5px}   /* o botão do Konoha é pequeno: mais lugar para o título do lote */
.io-bat-mais{padding-top:2px}
.io-bat-link{min-height:44px;padding:0 2px;font-size:14px;font-weight:600;color:var(--gold-2);background:none;border:0}
/* vazia: encolhe para uma linha, a folha pequena e "Nada esperando você" (app.css 265-269) */
.io-bat.vazia{padding-top:10px;padding-bottom:10px}
.io-bat.vazia .io-bat-h{margin:0;gap:9px;text-transform:none;letter-spacing:0;font-size:14.5px;font-weight:600;color:var(--muted)}
#tabInicio .io-bat.vazia .esp-cab{margin-bottom:0}
.io-folha{width:18px;height:18px;flex:none;fill:#7BD6A0}
.io-bat-nada{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
`;

const InicioOrq = {ORDEM, ROTULOS_NOVOS, FIXOS_NOVOS, LIMITE_PADRAO, batelada, CSS};
if (typeof module !== "undefined" && module.exports) module.exports = InicioOrq;
else raiz.InicioOrq = InicioOrq;
})(typeof window !== "undefined" ? window : globalThis);
