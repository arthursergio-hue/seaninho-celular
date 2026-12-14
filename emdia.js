// Seaninho no celular: o "Ficar em dia" da Orquestradora (CONTRATO-fixadas.md do konoha, seções 5 e 7, 07/12/2026).
// Pedido do Arthur: um "Ficar em dia" com o que chegou enquanto ele não olhava, igual na Orquestradora e no celular.
//
// Referência ("Não crie, copie"): o "Catch up" do Slack no celular e a caixa do Gmail no iPhone. O botão "Em dia N" no
// topo do chat do Hokage (o número com teto 99+ e o ponto quando há coisa de peso alto, como o badge do Slack); a folha
// de baixo com os filtros em chips (Tudo · Hokage · Sessões · Entregas · Avisos), os dias como cabeçalho, a linha
// "Novas desde HH:MM", cada item com ícone, quem, hora, título e trecho; o ✓ (Marcar como lido, e de novo, Marcar como
// não lido), deslizar para a direita marca (o gesto do Gmail e do Slack), "Marcar tudo como lido" no alto (Gmail), e o
// Trazer, que leva o item para a conversa como citação.
//
// - A lista vem PRONTA do PC (o retrato da Orquestradora, que o agente publica em hoje.painel.em_dia = {itens, n, alta,
//   parado_desde?}); daqui só volta o estado "lido": cel_pedir({pc, tipo: "acao", texto: {"acao": "em_dia", op:
//   lido|desler|tudo, itens: [{id, t}], ate?}}) (7.3). O "tudo" leva ate = o t do item mais novo que a folha MOSTROU
//   (o que chegou depois continua não lido).
// - Otimista: as minhas ações andando entram na dobra dos lidos (5.3, a mesma do konoha, sem o "chegou", que é só de
//   lá: os casos comuns no fixadas-casos.json), com a fila sem rede na mesma chave do localStorage das fixadas
//   ("seaninho.msgfixadas", na parte "ed").
// - Estados: carregando (esqueleto), vazio ("Você está em dia"), erro ("Tentar de novo") e "parado desde" (a
//   Orquestradora fechada: o retrato tem mais de 45 min).
// Tudo o que vem de fora entra como texto (esc), nunca como HTML; nada de caminho de arquivo na tela.
(function (raiz) {
"use strict";

const NO_NODE = typeof module !== "undefined" && module.exports;
const R = NO_NODE ? require("./reacoes.js") : raiz.Reacoes;
const C = NO_NODE ? require("./chat.js") : raiz.Chat;

const ACOES = ["lido", "desler", "visto", "tudo"], CONTAM = ["alta", "normal"];
const DIAS_S = 14 * 86400;
const CHAVE = "seaninho.msgfixadas";
const FEITO_MS = 3 * 60 * 1000, VISTOS_MAX = 80, ARRASTO = 72;
const ESPERA_MS = 5000;        // o "Marcar tudo" espera isso aqui (o Desfazer cancela antes de sair, o "Desfazer envio" do Gmail)
// o aviso dentro da folha aberta (o #dAviso fica atrás do véu dela). 08/12 (o cético da pro-131): ~8 s, como todo
// passageiro (era 5 s), com o ✕; o do "Marcar tudo" fica só o tempo em que o Desfazer ainda cancela (ESPERA_MS)
const AVISO_FOLHA_MS = 8000;
// o tipo do item -> o filtro (o GRUPO do emdia.py do konoha)
const GRUPO = {hokage: "hokage", quadro: "hokage", bloco: "hokage", fixada: "hokage",
  sessao: "sessoes", espera: "sessoes", arroba: "sessoes", nova: "sessoes", fim: "sessoes", imagem: "sessoes",
  entrega: "entregas", lote: "avisos", limite: "avisos", rotina: "avisos", sistema: "avisos", modo: "avisos", reuniao: "avisos"};
const FILTROS = [["tudo", "Tudo"], ["hokage", "Hokage"], ["sessoes", "Sessões"], ["entregas", "Entregas"], ["avisos", "Avisos"]];
const ICONE = {hokage: "💬", quadro: "🗳️", bloco: "🧩", fixada: "📌", sessao: "🖥️", espera: "⏳", arroba: "＠", nova: "✨", fim: "🏁",
  imagem: "🖼️", entrega: "📦", lote: "🍃", limite: "⚠️", rotina: "🔁", sistema: "⚙️", modo: "🔀", reuniao: "🎧"};
const TEXTOS = {
  vazio: "Você está em dia",
  vazioSub: "Nada novo desde a última vez. Quando chegar, aparece aqui.",
  carregando: "Carregando…",
  erro: "Não consegui ler o Ficar em dia",
  tentar: "Tentar de novo",
  espera: "Mandando ao PC…",
};

// ---- As regras puras ---------------------------------------------------------------------------------------------
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const num = v => typeof v === "number" && Number.isFinite(v);
const umaLinha = t => String(t ?? "").replace(/\s+/g, " ").trim();
const cortar = (t, n) => { t = umaLinha(t); return [...t].length <= n ? t : [...t].slice(0, n - 1).join("").trimEnd() + "…"; };
const CAMINHO = /(?:\b[A-Za-z]:|\\\\[^\\\s]+|%[A-Za-z_]+%)[\\/][^\n]*[\\/][^\s\\/]*|\b[A-Za-z]:[\\/][^\s\\/]*/g;   // o mesmo das fixadas
const BASH = /(^|[^\w/.:~%-])\/[A-Za-z]\/[^\s]*/g;   // o do Git Bash (/c/Users/…), sem lookbehind
const semCaminho = t => String(t ?? "").replace(CAMINHO, "arquivo").replace(BASH, "$1arquivo");
const dois = n => String(n).padStart(2, "0");
const horaDe = t => (R && R.horaDe ? R.horaDe(t) : "");
const rotulo = n => (n > 99 ? "99+" : String(Math.max(0, n | 0)));
const grupo = tipo => GRUPO[tipo] || "avisos";

// 5.2: os registros válidos dos últimos 14 dias, na ordem das linhas, já limpos.
function lidosValidos(linhas, agora) {
  const saida = [];
  for (const r of linhas || []) {
    if (!r || typeof r !== "object" || Array.isArray(r) || ("v" in r ? r.v : 1) !== 1 || !ACOES.includes(r.acao)) continue;
    if (!num(r.em) || r.em < agora - DIAS_S) continue;
    if (r.acao === "tudo") { if (num(r.ate)) saida.push({acao: "tudo", em: r.em, ate: r.ate, itens: []}); continue; }
    if (!Array.isArray(r.itens)) continue;
    saida.push({acao: r.acao, em: r.em, itens: r.itens.filter(x => x && typeof x === "object" && typeof x.id === "string" && x.id && num(x.t)).map(x => ({id: x.id, t: x.t}))});
  }
  return saida;
}
// 5.3: para cada item {id, t}, vale o último evento pela hora (empate: a ordem das linhas): o "tudo" com ate >= t, o
// "lido"/"visto" com o t gravado >= t de agora (lido) e o "desler" com qualquer t (não lido). Sem evento, não lido.
// {lidos: Set, deslidos: Set, ate: o maior ate dos "tudo" ou null}.
function dobrarLidos(linhas, itens, agora) {
  const regs = lidosValidos(linhas, agora), tudos = [], porId = new Map();
  regs.forEach((r, k) => {
    if (r.acao === "tudo") { tudos.push([r.em, k, r.ate]); return; }
    for (const e of r.itens) { if (!porId.has(e.id)) porId.set(e.id, []); porId.get(e.id).push([r.em, k, r.acao, e.t]); }
  });
  const lidos = new Set(), deslidos = new Set();
  for (const it of itens || []) {
    if (!it || !num(it.t)) continue;
    let m = null;
    const depois = (em, k) => !m || em > m[0] || (em === m[0] && k > m[1]);
    for (const [em, k, ate] of tudos) if (ate >= it.t && depois(em, k)) m = [em, k, true];
    for (const [em, k, acao, tr] of porId.get(it.id) || []) {
      const c = acao === "desler" ? [em, k, false] : tr >= it.t ? [em, k, true] : null;
      if (c && depois(em, k)) m = c;
    }
    if (m && m[2]) lidos.add(it.id); else if (m) deslidos.add(it.id);
  }
  return {lidos, deslidos, ate: tudos.length ? Math.max(...tudos.map(x => x[2])) : null};
}

// O item do retrato (7.1), limpo para a tela.
function limpar(i) {
  if (!i || typeof i !== "object" || typeof i.id !== "string" || !i.id || !num(i.t)) return null;
  return {id: i.id, tipo: String(i.tipo || ""), peso: ["alta", "normal", "baixa"].includes(i.peso) ? i.peso : "normal", t: i.t,
          nome: cortar(semCaminho(i.nome || "") || "Hokage", 60), titulo: cortar(semCaminho(i.titulo || ""), 60), trecho: cortar(semCaminho(i.trecho || ""), 140)};
}
function rotuloDia(t, agoraMs) {
  const d = new Date(t * 1000), hoje = new Date(agoraMs), ontem = new Date(agoraMs - 86400000);
  if (d.toDateString() === hoje.toDateString()) return "Hoje";
  if (d.toDateString() === ontem.toDateString()) return "Ontem";
  return `${dois(d.getDate())}/${dois(d.getMonth() + 1)}`;
}

// O que a folha e o botão mostram. emDia: o hoje.painel.em_dia (undefined: o agente não tem; null: ainda não chegou);
// regs: as minhas ações andando (registros do em-dia-lidos); vistos: os itens que a página já viu (para "Mostrar lidos").
function montar(emDia, regs = [], vistos = [], {agoraMs = Date.now(), filtro = "tudo", mostrarLidos = false, desde = null} = {}) {
  if (emDia === undefined) return {tem: false};
  if (emDia === null || typeof emDia !== "object") return {tem: true, carregando: true, n: 0, alta: 0, itens: [], grupos: [], contagem: {}};
  const agora = agoraMs / 1000;
  const doPc = (Array.isArray(emDia.itens) ? emDia.itens : []).map(limpar).filter(Boolean).sort((a, b) => a.t - b.t);
  const ids = new Set(doPc.map(i => i.id));
  // o que a página já viu e o PC não manda mais foi lido (aqui ou na Orquestradora); com mais de 40, o que ficou antes do
  // mais velho da lista só saiu do corte, então não entra
  const corte = num(emDia.n) && emDia.n > doPc.length && doPc.length ? doPc[0].t : -Infinity;
  const extras = (vistos || []).filter(i => i && !ids.has(i.id) && i.t >= corte);
  const {lidos, deslidos} = dobrarLidos(regs, [...doPc, ...extras], agora);
  const todos = [...doPc.map(i => ({...i, lido: lidos.has(i.id), doPc: true})),
                 ...extras.map(i => ({...i, lido: !deslidos.has(i.id), doPc: false}))].sort((a, b) => a.t - b.t);
  const conta = lista => lista.filter(i => !i.lido && CONTAM.includes(i.peso));
  const nPc = num(emDia.n) ? emDia.n : conta(doPc.map(i => ({...i, lido: false}))).length;
  const altaPc = num(emDia.alta) ? emDia.alta : doPc.filter(i => i.peso === "alta").length;
  // o "tudo" que cobre o mais velho da lista cobre também o que o PC não mandou (os de antes dos 40)
  const tudoAte = regs.filter(r => r && r.acao === "tudo" && num(r.ate)).reduce((m, r) => Math.max(m, r.ate), -Infinity);
  const cobreTudo = doPc.length && tudoAte >= doPc[0].t;
  const naoLidosPc = conta(todos.filter(i => i.doPc)), lidosPc = doPc.filter(i => lidos.has(i.id) && CONTAM.includes(i.peso));
  const voltaram = conta(todos.filter(i => !i.doPc));
  const n = (cobreTudo ? naoLidosPc.length : Math.max(0, nPc - lidosPc.length)) + voltaram.length;
  const alta = (cobreTudo ? naoLidosPc.filter(i => i.peso === "alta").length : Math.max(0, altaPc - lidosPc.filter(i => i.peso === "alta").length))
    + voltaram.filter(i => i.peso === "alta").length;
  const contagem = {tudo: 0, hokage: 0, sessoes: 0, entregas: 0, avisos: 0};
  for (const i of todos) if (!i.lido && CONTAM.includes(i.peso)) { contagem.tudo++; contagem[grupo(i.tipo)]++; }
  // a mais nova no alto, como a caixa do Gmail e o Catch up do Slack ("E mais N antes de…" fica embaixo, depois da
  // mais velha)
  const visiveis = todos.filter(i => (mostrarLidos || !i.lido) && (filtro === "tudo" || grupo(i.tipo) === filtro)).reverse();
  // ate do "Marcar tudo": o t do item mais novo do PC que a folha mostra (nunca passa do mais novo que existe)
  const doPcVisiveis = todos.filter(i => i.doPc && (mostrarLidos || !i.lido));
  const ate = doPcVisiveis.length ? Math.max(...doPcVisiveis.map(i => i.t)) : null;
  const grupos = [];
  let novas = -1;
  visiveis.forEach((i, k) => {
    const dia = rotuloDia(i.t, agoraMs);
    if (!grupos.length || grupos[grupos.length - 1].dia !== dia) grupos.push({dia, itens: []});
    grupos[grupos.length - 1].itens.push(i);
    if (novas < 0 && num(desde) && i.t <= desde && k > 0) novas = k;   // a 1ª que já estava aqui na última olhada
  });
  const parado = num(emDia.parado_desde) ? emDia.parado_desde : null;
  const mais = Math.max(0, nPc - doPc.length);
  return {tem: true, carregando: false, n, alta, rotulo: rotulo(n), itens: visiveis, grupos, contagem, ate, desde: num(desde) ? desde : null,
          novas: novas >= 0 ? visiveis[novas].id : "", mais, maisAntes: mais && doPc.length ? doPc[0].t : null, parado,
          erro: typeof emDia.erro === "string" && emDia.erro ? cortar(semCaminho(emDia.erro), 140) : "",
          vazio: !visiveis.length, filtro, mostrarLidos};
}

// A ação do celular (7.3) e o registro otimista que vai junto.
function acaoDe(op, itens, ate) {
  const a = {acao: "em_dia", op, itens: op === "tudo" ? [] : (itens || []).map(i => ({id: i.id, t: i.t}))};
  if (op === "tudo") a.ate = ate;
  return a;
}
const registroDe = (acao, ms = Date.now()) => ({v: 1, acao: acao.op, itens: acao.itens, ...(acao.op === "tudo" ? {ate: acao.ate} : {}), onde: "celular", em: Math.round(ms) / 1000});
// O Trazer: a citação do item, a mesma do "↩ Responder" («↩ Respondendo a (Entrega · Trancoso, 10:02): "título — trecho"»).
function citandoDe(i) {
  const texto = [i.titulo, i.trecho && i.trecho !== i.titulo ? i.trecho : ""].filter(Boolean).join(" — ");
  return {id: "ed:" + i.id, nome: i.nome, texto: cortar(texto, 200), mini: "",
          cita: C && C.citacao ? C.citacao({nome: i.nome, hora: horaDe(i.t), texto}) : ""};
}

// ---- O HTML (puro) ------------------------------------------------------------------------------------------------
function botaoHtml(m) {
  if (!m || !m.tem) return "";
  const rot = m.carregando ? "…" : m.n ? m.rotulo : "✓";
  return `<span class="ed-b-t">Em dia</span><b class="ed-b-n${m.n ? "" : " ed-zero"}">${esc(rot)}</b>${m.alta ? '<i class="ed-ponto" aria-hidden="true"></i>' : ""}`;
}
const rotuloBotao = m => !m || !m.tem ? "" : m.carregando ? "Ficar em dia: carregando" : m.n
  ? `Ficar em dia: ${m.n} ${m.n === 1 ? "novo" : "novos"}${m.alta ? `, ${m.alta} ${m.alta === 1 ? "importante" : "importantes"}` : ""}` : "Ficar em dia: você está em dia";
function itemHtml(i, pend) {
  const hora = horaDe(i.t), andando = pend && pend.has(i.id);
  return `<li class="ed-item${i.lido ? " ed-lido" : ""}${i.peso === "alta" ? " ed-alta" : ""}${andando ? " ed-pend" : ""}" data-ed-id="${esc(i.id)}" tabindex="-1">`
    + `<span class="ed-ic" aria-hidden="true">${esc(ICONE[i.tipo] || "•")}</span>`
    + `<span class="ed-corpo"><span class="ed-l1"><b>${esc(i.nome)}</b><time>${esc(hora)}</time></span>`
    + (i.titulo ? `<span class="ed-tit">${esc(i.titulo)}</span>` : "")
    + (i.trecho && i.trecho !== i.titulo ? `<span class="ed-tr">${esc(i.trecho)}</span>` : "") + `</span>`
    + `<span class="ed-acoes"><button type="button" class="ed-bt" data-ed-lido="${esc(i.id)}" aria-pressed="${i.lido}" aria-label="${i.lido ? "Marcar como não lido" : "Marcar como lido"}: ${esc(i.titulo || i.nome)}">${i.lido ? "↺" : "✓"}</button>`
    + `<button type="button" class="ed-bt" data-ed-trazer="${esc(i.id)}" aria-label="Trazer para a conversa: ${esc(i.titulo || i.nome)}">↩</button></span></li>`;
}
function folhaHtml(m, {pend = new Set(), erroAcao = "", avisoFolha = null} = {}) {
  const topo = `<div class="ed-topo"><b>Ficar em dia</b>${m && m.n ? `<span class="ed-topo-n">${esc(m.rotulo)}</span>` : ""}<button type="button" class="ed-x" data-ed-fechar aria-label="Fechar">✕</button></div>`;
  if (!m || !m.tem) return topo;
  if (m.carregando) return topo + `<div class="ed-esqueleto" aria-busy="true" aria-label="${esc(TEXTOS.carregando)}">${"<i></i>".repeat(4)}</div>`;
  const chips = `<div class="ed-chips" role="tablist">${FILTROS.map(([k, nome]) => `<button type="button" role="tab" class="ed-chip${m.filtro === k ? " on" : ""}" data-ed-filtro="${k}" aria-selected="${m.filtro === k}">${esc(nome)}${m.contagem[k] ? ` <b>${esc(rotulo(m.contagem[k]))}</b>` : ""}</button>`).join("")}</div>`;
  const filtrado = m.filtro !== "tudo", alvos = m.itens.filter(i => !i.lido);
  const acoes = `<div class="ed-barra"><label class="ed-mostrar"><input type="checkbox" data-ed-mostrar${m.mostrarLidos ? " checked" : ""}> Mostrar lidos</label>`
    + (alvos.length ? `<button type="button" class="ed-tudo" data-ed-tudo>${filtrado ? `Marcar ${alvos.length === 1 ? "este" : `os ${alvos.length}`} como lido${alvos.length === 1 ? "" : "s"}` : `Marcar tudo como lido${m.mais ? ` (${esc(rotulo(m.n))})` : ""}`}</button>` : "") + `</div>`;
  // 08/12: o mesmo cartão de vidro compacto dos avisos da página, com o ✕ (no fluxo da folha, o texto quebra inteiro)
  const avisos = (avisoFolha ? `<p class="ed-aviso${avisoFolha.erro ? " ed-aviso-err" : avisoFolha.ok ? " ed-aviso-ok" : ""}" role="status"><span class="ed-av-t" title="${esc(avisoFolha.msg)}">${esc(avisoFolha.msg)}</span>${avisoFolha.acao ? ` <button type="button" data-ed-aviso>${esc(avisoFolha.rotulo || "Desfazer")}</button>` : ""}<button type="button" class="ed-av-x" data-ed-aviso-x aria-label="Fechar o aviso">✕</button></p>` : "")
    + (m.parado ? `<p class="ed-parado" role="status">A Orquestradora está fechada desde ${esc(horaDe(m.parado))}: a lista pode não estar em dia.</p>` : "")
    + (m.erro || erroAcao ? `<p class="ed-erro" role="alert">${esc(erroAcao || `${TEXTOS.erro}: ${m.erro}`)} <button type="button" data-ed-tentar>${esc(TEXTOS.tentar)}</button></p>` : "");
  if (m.vazio) return topo + chips + acoes + avisos + `<div class="ed-vazio"><span class="ed-vazio-ic" aria-hidden="true">✓</span><b>${esc(TEXTOS.vazio)}</b><span>${esc(TEXTOS.vazioSub)}</span></div>`;
  const lista = m.grupos.map(g => `<li class="ed-dia" role="presentation">${esc(g.dia)}</li>` + g.itens.map(i =>
    (i.id === m.novas ? `<li class="ed-novas" role="presentation">Já estavam aqui às ${esc(horaDe(m.desde))}</li>` : "") + itemHtml(i, pend)).join("")).join("");
  const mais = m.mais ? `<p class="ed-mais">E mais ${esc(rotulo(m.mais))} antes de ${esc(horaDe(m.maisAntes))} (veja na Orquestradora).</p>` : "";
  return topo + chips + acoes + avisos + `<ul class="ed-lista" aria-label="O que chegou">${lista}</ul>` + mais;
}

// ---- A tela (com a página: ligar(ctx)) ---------------------------------------------------------------------------
let ctx = null;
const pendentes = new Map();   // chave -> {reg, acao, pc, estado: mandando|fila|enviado|feito, pedido, feitoEm}
const vistos = new Map();      // id -> o item limpo (para "Mostrar lidos" e o "Marcar como não lido")
let servidor = {pc: "", emDia: undefined};
let filtro = "tudo", mostrarLidos = false, aberta = false, desde = null, erroAcao = "", ultimo = {tem: false};
const els = {};

function lerTudo() { try { const o = JSON.parse((ctx && ctx.store && ctx.store.get(CHAVE)) || "null"); return o && typeof o === "object" ? o : {}; } catch { return {}; } }
function guardar() {
  if (!ctx || !ctx.store) return;
  try { const o = lerTudo(); o.ed = {p: [...pendentes], desde, vistos: [...vistos.values()].slice(-VISTOS_MAX)}; ctx.store.set(CHAVE, JSON.stringify(o)); } catch {}
}
const regsAndando = () => [...pendentes.values()].map(p => p.reg);
const pendIds = () => new Set([...pendentes.values()].filter(p => p.estado !== "feito").flatMap(p => p.reg.itens.map(i => i.id)));
function estado(agoraMs = Date.now()) {
  ultimo = montar(servidor.emDia, regsAndando(), [...vistos.values()], {agoraMs, filtro, mostrarLidos, desde});
  return ultimo;
}
const semRede = e => !!(e && (e.rede || e.name === "TypeError" || e.name === "AbortError")) || (ctx && ctx.online && !ctx.online());
function motivo(e) {
  const m = String((e && (e.message || e.erro)) || e || "").trim();
  const pc = String(servidor.pc || "").trim(), nome = /^WIN-/i.test(pc) ? "WIN" : [...pc].slice(0, 20).join("") || "nesse PC";
  if (/desconhecida|ainda não dá para fazer/i.test(m)) return `o celular desse PC ainda não tem o Ficar em dia (precisa do agente novo ${nome === "nesse PC" ? nome : "no " + nome})`;
  return semCaminho(m) || "o PC não conseguiu";
}

// A cada hoje do PC da Orquestradora: emDia = hoje.painel.em_dia (undefined: o agente não tem); pc: quem recebe as ações.
function receber(emDia, pc) {
  servidor = {pc: String(pc || servidor.pc || ""), emDia: emDia === undefined ? undefined : emDia};
  if (emDia && Array.isArray(emDia.itens)) {
    for (const i of emDia.itens.map(limpar).filter(Boolean)) { vistos.delete(i.id); vistos.set(i.id, i); }
    while (vistos.size > VISTOS_MAX) vistos.delete(vistos.keys().next().value);
  }
  volta();
  desenhar();
  return ultimo;
}
function desenhar(agoraMs = Date.now()) {
  const m = estado(agoraMs);
  const b = els.botao;
  if (b) {
    b.classList.toggle("hidden", !m.tem || !noChat);
    b.innerHTML = botaoHtml(m);
    b.setAttribute("aria-label", rotuloBotao(m));
  }
  if (aberta && els.folha) {
    // a cada volta da página (4 s) chega o mesmo hoje: a lista só se refaz quando muda (a rolagem, o foco e o item no
    // meio do deslize ficam), e nunca no meio do gesto (refaz no soltar)
    const html = folhaHtml(m, {pend: pendIds(), erroAcao, avisoFolha: avisoAtual(agoraMs)});
    if (html !== htmlFolha && !arrasto) {
      const lista = els.folha.querySelector && els.folha.querySelector(".ed-lista"), topo = lista ? lista.scrollTop : 0;
      const doc = ctx && ctx.doc, ativo = doc && doc.activeElement;
      const foco = ativo && els.folha.contains && els.folha.contains(ativo) && ativo.closest && ativo.closest("[data-ed-id]")
        ? ativo.closest("[data-ed-id]").dataset.edId : "";
      els.folha.innerHTML = html; htmlFolha = html;
      const nova = els.folha.querySelector && els.folha.querySelector(".ed-lista");
      if (nova && topo) nova.scrollTop = topo;
      if (foco && els.folha.querySelectorAll) { const el = [...els.folha.querySelectorAll(".ed-item[data-ed-id]")].find(x => x.dataset.edId === foco); if (el && el.focus) el.focus(); }
    }
  }
  return m;
}
let htmlFolha = "";
// O aviso com Desfazer: com a folha aberta, dentro dela (o #dAviso da conversa fica atrás do véu); fechada, o da página
// (que some sozinho: "passa"). A mensagem diz de qual item (dois "✓ Marcado como lido" seguidos não viram um só).
let avisoFolha = null;
function avisoAtual(agoraMs = Date.now()) { return avisoFolha && agoraMs < avisoFolha.ate ? avisoFolha : null; }
function aviso(msg, o = {}) {
  if (aberta && els.folha) {
    const ms = o.ms || AVISO_FOLHA_MS;
    avisoFolha = {...o, msg, ate: Date.now() + ms};
    const t = setTimeout(() => desenhar(), ms + 50); if (t && t.unref) t.unref();
    desenhar();
    return;
  }
  if (ctx && ctx.avisar) ctx.avisar(msg, {...o, passa: true});
}
let noChat = false;
// O botão vai só na conversa central (o cola chama no desenharAldeiaDoChat, com o mesmo ehCentral do 🍃).
function mostrarNoChat(sim) { noChat = !!sim; desenhar(); }

function abrir() {
  if (!els.folha) return;
  aberta = true; erroAcao = "";
  desenhar();
  els.folha.classList.remove("hidden");
  if (els.fundo) els.fundo.classList.remove("hidden");
  const f = els.folha.querySelector && els.folha.querySelector("[data-ed-fechar]");
  if (f && f.focus) f.focus();
}
function fechar() {
  if (!aberta) return;
  aberta = false; htmlFolha = ""; avisoFolha = null;
  desde = Date.now() / 1000;   // a próxima abertura mostra "Novas desde" esta hora
  guardar();
  if (els.folha) els.folha.classList.add("hidden");
  if (els.fundo) els.fundo.classList.add("hidden");
  if (els.botao && els.botao.focus) els.botao.focus();
}

// ---- As ações (otimistas) -----------------------------------------------------------------------------------------
function agir(op, itens, ate, ms = Date.now(), {espera = false} = {}) {
  if (!ctx || !servidor.pc) return null;
  if (op !== "tudo" && !(itens && itens.length)) return null;
  if (op === "tudo" && !num(ate)) return null;
  const acao = acaoDe(op, itens, ate), reg = registroDe(acao, ms), chave = `ed-${Math.round(ms)}-${pendentes.size}`;
  pendentes.set(chave, {reg, acao, pc: servidor.pc, estado: espera ? "espera" : "mandando", pedido: "", feitoEm: 0, sairEm: ms + ESPERA_MS, enviadoEm: 0});
  erroAcao = "";
  guardar(); desenhar();
  if (espera) { const t = (ctx.agendar || ((fn, d) => setTimeout(fn, d)))(() => volta(), ESPERA_MS + 50); if (t && t.unref) t.unref(); }
  else enviar(chave);
  return chave;
}
// O Desfazer do "Marcar tudo": antes de sair, some sem nada ir ao PC.
function cancelar(chave) {
  const p = pendentes.get(chave);
  if (!p || p.estado !== "espera") { if (p) aviso("Já foi ao PC: desmarque pelo ↺ em Mostrar lidos.", {erro: true}); return false; }
  pendentes.delete(chave); guardar(); desenhar();
  return true;
}
// ✓ de um item: lido, ou de novo (o item lido), não lido. Com Desfazer no aviso.
function marcar(id, ms = Date.now()) {
  const m = estado(ms), i = m.itens.find(x => x.id === id) || vistos.get(id);
  if (!i) return null;
  const lido = m.itens.find(x => x.id === id) ? m.itens.find(x => x.id === id).lido : false;
  const op = lido ? "desler" : "lido", ch = agir(op, [i], null, ms), sobre = cortar(i.titulo || i.nome || "", 32);
  if (ch) aviso(`${op === "lido" ? "✓ Marcado como lido" : "Marcado como não lido"}${sobre ? ` · ${sobre}` : ""}`, {ok: true, acao: () => agir(lido ? "lido" : "desler", [i]), rotulo: "Desfazer"});
  return ch;
}
// "Marcar tudo como lido" (sem filtro: um "tudo" com o ate mostrado) ou "Marcar os N como lidos" (com filtro: um lido).
function marcarTudo(ms = Date.now()) {
  const m = estado(ms);
  // os dois esperam 5 s com o Desfazer no aviso (o PLANO: o aviso com Desfazer depois do Marcar tudo)
  let ch = null, n = 0;
  if (m.filtro !== "tudo") { const alvos = m.itens.filter(i => !i.lido); n = alvos.length; ch = n ? agir("lido", alvos, null, ms, {espera: true}) : null; }
  else if (num(m.ate)) { n = m.n; ch = agir("tudo", [], m.ate, ms, {espera: true}); }
  if (ch) aviso(`✓ ${n === 1 ? "1 marcado" : `${n} marcados`} como lido${n === 1 ? "" : "s"}`, {ok: true, acao: () => cancelar(ch), rotulo: "Desfazer", ms: ESPERA_MS});
  return ch;
}
// Trazer: fecha a folha, abre a conversa do Hokage e põe a citação do item no "respondendo a"; a mensagem sai pelo
// mandar() de sempre. O item fica lido.
function trazer(id, ms = Date.now()) {
  const m = estado(ms), i = m.itens.find(x => x.id === id) || vistos.get(id);
  if (!i || !ctx) return null;
  const c = citandoDe(i);
  fechar();
  if (ctx.abrirCentral) ctx.abrirCentral(servidor.pc);   // a central do PC da lista; a já aberta fica (o anexo e o rascunho)
  if (ctx.citar) ctx.citar(c);
  if (!i.lido) agir("lido", [i], null, ms);
  return c;
}
async function enviar(chave) {
  const p = pendentes.get(chave);
  if (!p || !ctx || !ctx.rpc) return;
  p.estado = "mandando";
  try {
    const id = await ctx.rpc("cel_pedir", {pc: p.pc, tipo: "acao", texto: JSON.stringify(p.acao)});
    if (pendentes.get(chave) !== p) return;
    p.pedido = String(id ?? ""); p.estado = "enviado"; p.enviadoEm = Date.now();
  } catch (e) {
    if (pendentes.get(chave) !== p) return;
    if (semRede(e)) { p.estado = "fila"; guardar(); desenhar(); return; }
    return falhou(chave, e);
  }
  guardar(); desenhar();
}
function falhou(chave, e) {
  pendentes.delete(chave);
  erroAcao = `Não consegui marcar: ${motivo(e)}`;
  guardar();
  aviso(erroAcao, {erro: true});
  desenhar();
}
// O PC já trouxe? (o lido some da lista; o desler volta; o "tudo" não deixa nada até o ate)
function confirmada(p) {
  const e = servidor.emDia;
  if (!e || !Array.isArray(e.itens)) return false;
  const lista = e.itens.filter(i => i && typeof i.id === "string");
  if (p.reg.acao === "tudo") return !lista.some(i => num(i.t) && i.t <= p.reg.ate);
  if (p.reg.acao === "desler") return p.reg.itens.every(x => lista.some(i => i.id === x.id));
  return p.reg.itens.every(x => !lista.some(i => i.id === x.id && num(i.t) && i.t <= x.t));
}
function volta(agoraMs = Date.now()) {
  if (!ctx) return;
  const pedidos = (ctx.pedidos && ctx.pedidos()) || [], online = !ctx.online || ctx.online();
  let mudou = false;
  for (const [chave, p] of [...pendentes]) {
    if (p.estado === "espera") { if (agoraMs >= (p.sairEm || 0)) { if (online) enviar(chave); else { p.estado = "fila"; mudou = true; } } continue; }
    if (p.estado === "fila") { if (online) enviar(chave); continue; }
    if (p.estado === "enviado") {
      const ped = pedidos.find(x => x && x.id === p.pedido);
      if (ped && ["erro", "cancelado"].includes(ped.estado)) { falhou(chave, ped.erro || "cancelado"); continue; }
      if (ped && ped.estado === "entregue") { p.estado = "feito"; p.feitoEm = agoraMs; mudou = true; }
      // o pedido que saiu dos 40 mais novos (ou que a lista leve não traz) não prende o item: a lista do PC vence,
      // como nas fixadas
      else if (!ped && (confirmada(p) || agoraMs - (p.enviadoEm || agoraMs) > FEITO_MS)) { pendentes.delete(chave); mudou = true; continue; }
    }
    if (p.estado === "feito" && (confirmada(p) || agoraMs - p.feitoEm > FEITO_MS)) { pendentes.delete(chave); mudou = true; }
  }
  if (mudou) { guardar(); desenhar(); }
}

// ---- Os eventos ---------------------------------------------------------------------------------------------------
function tocarFolha(e) {
  const t = e.target;
  if (!t || !t.closest) return;
  if (t.closest("[data-ed-fechar]")) return fechar();
  const f = t.closest("[data-ed-filtro]");
  if (f) { filtro = f.dataset.edFiltro || "tudo"; return desenhar(); }
  if (t.closest("[data-ed-mostrar]")) { mostrarLidos = !mostrarLidos; return desenhar(); }
  if (t.closest("[data-ed-tudo]")) return marcarTudo();
  if (t.closest("[data-ed-aviso-x]")) { avisoFolha = null; return desenhar(); }   // 08/12: o ✕ do aviso
  if (t.closest("[data-ed-aviso]")) { const a = avisoAtual(); avisoFolha = null; if (a && a.acao) a.acao(); return desenhar(); }
  if (t.closest("[data-ed-tentar]")) { erroAcao = ""; if (ctx && ctx.atualizar) ctx.atualizar(); for (const [k, p] of pendentes) if (p.estado === "fila") enviar(k); return desenhar(); }
  const l = t.closest("[data-ed-lido]");
  if (l) return marcar(l.dataset.edLido);
  const tr = t.closest("[data-ed-trazer]");
  if (tr) return trazer(tr.dataset.edTrazer);
}
// Deslizar o item para a direita marca (o gesto do Gmail e do Slack).
let arrasto = null;
function pegar(e) {
  const li = e.target && e.target.closest ? e.target.closest(".ed-item[data-ed-id]") : null;
  if (!li || (e.button || 0) > 0 || (e.target.closest && e.target.closest("button"))) return;
  arrasto = {li, x: e.clientX, y: e.clientY, dx: 0, modo: ""};
}
function mexer(e) {
  const a = arrasto;
  if (!a) return;
  const dx = e.clientX - a.x, dy = e.clientY - a.y;
  if (!a.modo) { if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { arrasto = null; return; } if (dx > 12) a.modo = "arrastar"; else return; }
  a.dx = Math.max(0, dx);
  if (a.li.style) a.li.style.transform = `translateX(${Math.min(a.dx, 120)}px)`;
  a.li.classList.toggle("ed-pronto", a.dx >= ARRASTO);
}
function soltar() {
  const a = arrasto;
  arrasto = null;
  // o toque sem deslize: o que chegou no meio se desenha depois do click (refazer agora apagaria o alvo dele)
  if (!a || a.modo !== "arrastar") { if (a) { const t = setTimeout(() => desenhar(), 300); if (t && t.unref) t.unref(); } return; }
  if (a.li.style) a.li.style.transform = "";
  a.li.classList.remove("ed-pronto");
  if (a.dx >= ARRASTO && a.li.dataset) marcar(a.li.dataset.edId);
  else desenhar();   // o que chegou durante o gesto
}
function tecla(e) {
  if (!aberta) return;
  const itens = els.folha && els.folha.querySelectorAll ? [...els.folha.querySelectorAll(".ed-item[data-ed-id]")] : [];
  const doc = ctx && ctx.doc, atual = doc && doc.activeElement && doc.activeElement.closest ? doc.activeElement.closest(".ed-item[data-ed-id]") : null;
  const i = atual ? itens.indexOf(atual) : -1;
  const ir = j => { e.preventDefault && e.preventDefault(); const x = itens[Math.max(0, Math.min(itens.length - 1, j))]; if (x && x.focus) x.focus(); };
  if (e.key === "Escape") { e.preventDefault && e.preventDefault(); e.stopPropagation && e.stopPropagation(); fechar(); }
  else if (e.key === "ArrowDown") ir(i + 1);
  else if (e.key === "ArrowUp") ir(i - 1);
  else if (atual && (e.key === "l" || e.key === "L" || e.key === " ")) { e.preventDefault && e.preventDefault(); marcar(atual.dataset.edId); }
  else if (atual && (e.key === "t" || e.key === "T")) { e.preventDefault && e.preventDefault(); trazer(atual.dataset.edId); }
}

// Liga a tela: ctx = {doc, ancora (o #dBatelada: o botão vai logo depois dele), rpc, store {get, set}, avisar(msg, {erro,
// ok, acao, rotulo}), pedidos(), online(), citar(citando), abrirCentral(), atualizar()?}.
function ligar(c) {
  ctx = c;
  const doc = c.doc;
  if (doc && doc.createElement) {
    els.botao = doc.createElement("button");
    els.botao.id = "dEmDia"; els.botao.className = "mais bt-topo ed-botao hidden";
    els.botao.setAttribute("type", "button");
    els.botao.setAttribute("aria-haspopup", "dialog");
    const a = c.ancora;
    if (a && a.parentNode && a.parentNode.insertBefore) a.parentNode.insertBefore(els.botao, a.nextSibling || null);
    const novo = (id, cls, role) => { const el = doc.createElement("div"); el.id = id; el.className = cls + " hidden"; if (role) el.setAttribute("role", role); return el; };
    els.fundo = novo("edFundo", "ed-fundo");
    els.folha = novo("edFolha", "ed-folha", "dialog");
    els.folha.setAttribute("aria-modal", "true");
    els.folha.setAttribute("aria-label", "Ficar em dia");
    if (doc.body) { doc.body.appendChild(els.fundo); doc.body.appendChild(els.folha); }
    els.botao.addEventListener("click", abrir);
    els.fundo.addEventListener("click", fechar);
    els.folha.addEventListener("click", tocarFolha);
    els.folha.addEventListener("pointerdown", pegar);
    els.folha.addEventListener("pointermove", mexer);
    els.folha.addEventListener("pointerup", soltar);
    els.folha.addEventListener("pointercancel", soltar);
    if (doc.addEventListener) doc.addEventListener("keydown", tecla, true);
  }
  try {   // as ações que não saíram voltam à fila; a hora do "Novas desde" e os itens já vistos
    const o = lerTudo().ed || {};
    for (const [k, p] of o.p || []) if (p && p.reg && p.acao && p.acao.acao === "em_dia") pendentes.set(k, {...p, estado: p.estado === "feito" ? "feito" : p.pedido ? "enviado" : "fila", enviadoEm: p.enviadoEm || Date.now()});
    if (num(o.desde)) desde = o.desde;
    for (const i of (o.vistos || []).map(limpar).filter(Boolean)) vistos.set(i.id, i);
  } catch {}
}

const EmDia = {CHAVE, GRUPO, FILTROS, TEXTOS, lidosValidos, dobrarLidos, limpar, montar, rotulo, grupo, acaoDe, registroDe, citandoDe,
  botaoHtml, rotuloBotao, folhaHtml, itemHtml, semCaminho,
  ligar, receber, desenhar, mostrarNoChat, abrir, fechar, marcar, marcarTudo, cancelar, trazer, volta, pendentes, vistos,
  get aberta() { return aberta; }, get estado() { return ultimo; }, _eventos: {tocarFolha, pegar, mexer, soltar, tecla},
  _zerar() { ctx = null; pendentes.clear(); vistos.clear(); servidor = {pc: "", emDia: undefined}; filtro = "tudo"; mostrarLidos = false;
    aberta = false; desde = null; erroAcao = ""; ultimo = {tem: false}; noChat = false; arrasto = null; htmlFolha = ""; avisoFolha = null; for (const k of Object.keys(els)) delete els[k]; }};
if (NO_NODE) module.exports = EmDia;
else raiz.EmDia = EmDia;
})(typeof window !== "undefined" ? window : globalThis);
