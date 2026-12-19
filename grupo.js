"use strict";
// O chat como grupo de WhatsApp no celular (04/12/2026, pedido do Arthur às 07h33: "o chat único, como grupo de WhatsApp,
// podendo marcar @"). A fala de OUTRA sessão ou de uma rotina vem à esquerda, com o rostinho de ninja, o nome na cor dela e
// o PC miúdo; falas seguidas da mesma origem se agrupam (rostinho e nome só na primeira). O Arthur continua à direita e a
// fala do próprio Hokage (o Claude da central) continua no balão de sempre: o topo da conversa já diz quem é.
//
// "Não crie, copie" (a referência é a Orquestradora do PC, C:\dev\konoha-local):
//   - classificar: port fiel de origem.py:20-75 (os mesmos regex, NOME_MAX = 28, o assunto vira "**assunto**\n"), com
//     as marcas do Arthur do celular a mais: o Lote ("[lote HH:MM · …]", que o Konoha chama de desconhecida), a cópia do @
//     ("[Celular · HH:MM · Arthur → @x]") e a marca do @ sozinha no começo ("[para @…"). Sem promptSource no balão do
//     celular (o conversa.py não publica), a regra 4 do Konoha ("sdk sem marca") só vale se um dia ele vier;
//   - par / fnv: cópia de web/grupo.js:19-40 (FNV-1a do nome em minúsculas, 37 rostos, o próximo livre, sem livre solta
//     o mais antigo; o matiz é i * 137,508 + 20): o mesmo par rostinho/cor do PC quando não há colisão;
//   - o desenho: web/grupo.js:60-84 (cabeça com o nome na cor e o PC; rostinho clicável que abre a sessão; rotina =
//     engrenagem, desconhecida = "?", os mesmos caminhos SVG de :10-11) e web/grupo.css:3-30 nas cores "noite";
//   - o agrupar: web/app.js:391-406 (montarConversa: a mesma origem que a linha anterior = "junto") e
//     design/DIRECAO.md:161-170 (falas seguidas se agrupam; 2 px entre elas aqui, como o .seguida da página).
// O que é do celular (D2 da especificação A): remetente hokage, maestro*, orquestra ou ponte-claude ganha o rosto do
// Hokage e o nome dourado, fora do mapa dos ninjas. Personagens 08/12 (docs/PERSONAGENS.md do konoha-local, §4 e §6): o
// rosto do Hokage passa a ser o Naruto Hokage (orq/naruto-hokage-96.png; o de antes, orq/hokage-rosto-96.png, é a
// reserva quando o novo não abre) e o nome «Naruto - Hokage»; a fala de outra sessão aberta mostra o rosto do
// personagem dela (rostos/naruto/<slug>.webp, o ninja de antes como reserva) e o rótulo «Personagem - … (Projeto)». Só
// para ler: o data-gr-abrir, o registrar (o responder e a citação) e o achar continuam com o nome de verdade.
//
// Contas puras (testadas no Node: test_grupo.cjs) e o HTML de cada linha, no mesmo molde do desenharLinha do index.html
// (linha-msg > resp-icone + bolha … <span class="hora">): o gesto de responder, o menu do toque longo e as reações
// (reacoes.js) funcionam igual. Todo texto de fora entra por esc() ou pelo markdown seguro do chat.js (Chat.marcacao).
// O único HTML pronto que entra é o grExtra das linhas "dir-…" que o arroba.js monta (o selo e a falha do @).
(function (raiz) {
"use strict";

const N = 37, CHAVE = "orq.grupo.v1", NOME_MAX = 28;
const ROSTO_HOKAGE = "orq/naruto-hokage-96.png", ROSTO_HOKAGE_RESERVA = "orq/hokage-rosto-96.png";   // personagens 08/12
const ROTULO_HOKAGE = "Naruto - Hokage";
// 09/12 (pedido do Arthur às 13h06: «Lá não chama Hokage, lá vai chamar Kazekage»): a central de Suna (o notebook) é o
// Kazekage, com o rosto dele (o rosto de antes do Hokage segue como a reserva) e o rótulo do PC (personagens.rotulo_central)
const ROSTO_KAZEKAGE = "orq/kazekage-96.png";
const ROTULO_KAZEKAGE = "Gaara - Kazekage (Suna)";
// 18/12 (o contrato dos nomes, «grande Kankuro, menor 360 altos»): a cabeça da fala da central, grande o personagem e menor
// o assunto (o personagens.js: ASSUNTO_CENTRAL)
const NOME_HOKAGE = {nome: "Naruto", assunto: "Hokage"}, NOME_KAZEKAGE = {nome: "Gaara", assunto: "Kazekage"};
// personagens 08/12 (o cético): o rótulo do Hokage vai pelo PC de quem fala, como no PC (PERSONAGENS.md §3; a regra do
// galeria.py:408): o do notebook ("notebook" no nome ou no PC, "192" ou SEAZONE no PC) é o Kazekage de Suna (09/12)
const doNotebook = o => {
  const pc = txt(o && o.pc), nome = txt(o && o.nome).toLowerCase();
  return /^SEAZONE/i.test(pc) || pc.includes("192") || /notebook/i.test(pc) || nome.includes("notebook");
};
const rotuloHokage = o => doNotebook(o) ? ROTULO_KAZEKAGE : ROTULO_HOKAGE;
const rostoHokage = o => doNotebook(o) ? ROSTO_KAZEKAGE : ROSTO_HOKAGE;
const H_HOKAGE = 43, H_ROTINA = 215, H_DESCONHECIDA = 30;   // o Konoha: rotina 215, desconhecida 30; o Hokage no ouro do app
const LONGO_LETRAS = 700, LONGO_LINHAS = 14;                // a régua do "Ler mais" do desenharLinha
const SALVAR_MS = 60 * 1000;                                // o mapa vai ao aparelho no máximo uma vez por minuto (ou quando muda)
const ICONE = {   // konoha-local/web/grupo.js:10-11
  rotina: "M12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7ZM19.400 13.500a7.600 7.600 0 0 0 0-3l2-1.500-2-3.500-2.300 1a7.600 7.600 0 0 0-2.600-1.500L14 2.500h-4l-.5 2.500a7.600 7.600 0 0 0-2.600 1.500l-2.300-1-2 3.500 2 1.500a7.600 7.600 0 0 0 0 3l-2 1.500 2 3.500 2.300-1a7.600 7.600 0 0 0 2.600 1.500l.5 2.500h4l.5-2.500a7.600 7.600 0 0 0 2.600-1.500l2.300 1 2-3.500Z",
  desconhecida: "M9.200 9a2.900 2.900 0 1 1 4.200 2.600c-1 .5-1.400 1.100-1.400 2.200M12 17.400h.01",
};

const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]));
const txt = v => (v == null ? "" : String(v));
const objeto = v => !!v && typeof v === "object" && !Array.isArray(v);
const semAcento = t => txt(t).normalize("NFD").replace(/\p{M}+/gu, "");
const mesmoPc = (a, b) => txt(a).trim().toLowerCase() === txt(b).trim().toLowerCase();

// ---- 1. De quem é a fala (origem.py:20-75) ---------------------------------------------------------------------
// O \w do Python (str) vale para letra de qualquer língua: aqui [\p{L}\p{N}_]; o \b depois de uma palavra é o
// (?![\p{L}\p{N}_]). Os marcadores do celular entram na lista do Arthur (vale antes dos prefixos, como no Konoha).
const ARTHUR = /^\s*(?:\[Monitor geral(?![\p{L}\p{N}_])|\[Decisão \d{1,2}:\d{2} · id(?![\p{L}\p{N}_])|\[Voz(?![\p{L}\p{N}_])|↩\uFE0F?\s*Respondendo a(?![\p{L}\p{N}_])|>\s*↩|Do Arthur, pelo celular(?![\p{L}\p{N}_])|\[lote\s|\[Celular\s*·|\[para @)/iu;
const DA_SESSAO = /^\s*Da sess[ãa]o\s+[`"“]?([^:\n`"”·]{1,60}?)[`"”]?\s+d[oa]\s+([A-Za-z0-9][A-Za-z0-9\-]{2,24})(?:\s*[·•]\s*([^:\n]{1,120}))?\s*:\s*/iu;
const DA_SESSAO_SEM_PC = /^\s*Da sess[ãa]o\s+[`"“]?([\p{L}\p{N}_.\-]{1,60})[`"”]?\s*:\s*/iu;
const SETA = /^\s*([A-Za-z][\p{L}\p{N}_.\-]{1,40})\s*(?:→|->)\s*([A-Za-z][\p{L}\p{N}_.\-]{1,40})\s*:\s*/u;
const ORQUESTRA = /^\s*(?:🎼\s*)?Orquestra\s*:\s*/iu;
const ROTINAS = [
  [/^\s*\[Recado retido(?![\p{L}\p{N}_])[^\]]*\]\s*/u, "Recados retidos"],
  [/^\s*\[Recado(?: atualizado)?(?![\p{L}\p{N}_])[^\]]*\]\s*/u, "Recados ao maestro"],
  [/^\s*\[Pedido parado(?![\p{L}\p{N}_])[^\]]*\]\s*/u, "Pedidos parados"],
  [/^\s*Vigia de pastas do Arthur\s*:\s*/iu, "Vigia de pastas"],
  [/^\s*\[Contador(?![\p{L}\p{N}_])[^\]]*\]\s*/u, "Contador de mensagens"],
];
const COLCHETE_DESCONHECIDO = /^\s*\[[^\]\n]{1,60}·[^\]\n]{0,120}\]\s*/u;   // de máquina, mas de qual? (nunca o Arthur)

function curto(nome) {
  const n = txt(nome).replace(/\s+/g, " ").trim(), cps = Array.from(n);
  return cps.length <= NOME_MAX ? n : cps.slice(0, NOME_MAX - 1).join("") + "…";
}
const res = (tipo, nome, pc, texto) => ({tipo, nome: curto(nome), pc: pc ? txt(pc).trim().toUpperCase() : "", texto: txt(texto).trim()});

// null = é do Arthur. Senão {tipo: "sessao"|"rotina"|"desconhecida", nome, pc, texto} (o texto sem o prefixo).
function classificar(texto, promptSource) {
  texto = txt(texto);
  if (ARTHUR.test(texto)) return null;
  let m = DA_SESSAO.exec(texto);
  if (m) {
    const resto = texto.slice(m[0].length), assunto = txt(m[3]).trim();
    return res("sessao", m[1], m[2] || "", assunto ? `**${assunto}**\n${resto.replace(/^\s+/, "")}` : resto);
  }
  m = DA_SESSAO_SEM_PC.exec(texto);
  if (m) return res("sessao", m[1], "", texto.slice(m[0].length));
  m = SETA.exec(texto);
  if (m) return res("sessao", m[1], "", texto.slice(m[0].length));
  m = ORQUESTRA.exec(texto);
  if (m) return res("sessao", "Orquestra", "", texto.slice(m[0].length));
  for (const [rx, nome] of ROTINAS) {
    m = rx.exec(texto);
    if (m) return res("rotina", nome, "", texto.slice(m[0].length));
  }
  m = COLCHETE_DESCONHECIDO.exec(texto);
  if (m) return res("desconhecida", "origem desconhecida", "", texto.slice(m[0].length));
  if (promptSource === "sdk") return res("desconhecida", "origem desconhecida", "", texto);
  return null;
}

// ---- 2. O par rostinho/cor (konoha-local/web/grupo.js:19-40) ----------------------------------------------------
const fnv = t => { let h = 2166136261; for (const c of txt(t)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
const valido = r => objeto(r) && Number.isInteger(r.i) && r.i >= 0 && r.i < N && Number.isFinite(r.t);
const matiz = i => Math.round((i * 137.508 + 20) % 360);

let mapaAparelho = null;
const salvos = new WeakMap();   // mapa -> quando foi gravado no aparelho
function mapaDoAparelho() {
  if (mapaAparelho) return mapaAparelho;
  mapaAparelho = {};
  try {
    const ls = raiz.localStorage, v = ls ? JSON.parse(ls.getItem(CHAVE) || "{}") : null;
    if (objeto(v)) for (const [k, r] of Object.entries(v)) if (valido(r)) mapaAparelho[k] = {i: r.i, t: r.t};
  } catch (e) { mapaAparelho = {}; }   // sem armazenamento (aba privada, prévia): fica só na memória
  return mapaAparelho;
}
function salvarNoAparelho(mapa) {
  try { if (raiz.localStorage) raiz.localStorage.setItem(CHAVE, JSON.stringify(mapa)); } catch (e) { /* sem armazenamento */ }
}

// O rostinho da sessão: o do hash do nome; ocupado por outra sessão vista, o próximo livre; sem livre, solta o mais
// antigo. {rosto: 1..37, h: 0..359}. o = {mapa, salvar(mapa), agora} só para os testes (sem eles, o do aparelho).
function par(nome, o = {}) {
  const mapa = objeto(o.mapa) ? o.mapa : mapaDoAparelho();
  const salvar = typeof o.salvar === "function" ? o.salvar : objeto(o.mapa) ? null : salvarNoAparelho;
  const agora = typeof o.agora === "function" ? o.agora() : Number.isFinite(o.agora) ? o.agora : Date.now();
  const k = txt(nome).trim().toLowerCase();
  let r = mapa[k], mudou = false;
  if (!valido(r)) {
    const vistos = Object.keys(mapa).filter(x => x !== k && valido(mapa[x]));
    const usados = new Set(vistos.map(x => mapa[x].i));
    let i = fnv(k) % N, n = 0;
    while (usados.has(i) && n++ < N) i = (i + 1) % N;
    if (usados.has(i)) {
      const velho = vistos.sort((a, b) => mapa[a].t - mapa[b].t)[0];
      i = mapa[velho].i; delete mapa[velho];
    }
    r = mapa[k] = {i, t: 0}; mudou = true;
  }
  r.t = agora;
  if (salvar && (mudou || agora - (salvos.get(mapa) || 0) > SALVAR_MS)) { salvos.set(mapa, agora); salvar(mapa); }
  return {rosto: r.i + 1, h: matiz(r.i)};
}
const rostoUrl = n => `rostos/ninja-${String(Math.max(1, Math.min(N, Math.floor(Number(n)) || 1))).padStart(2, "0")}.webp`;

// D2: o Hokage, os maestros e a orquestra falam com o rosto do Hokage (fora do mapa dos ninjas)
const HOKAGE = /^(?:hokage|maestro|orquestra|ponte-claude)(?!\p{L})/u;
const ehHokage = nome => HOKAGE.test(semAcento(nome).toLowerCase().replace(/^[^\p{L}\p{N}]+/u, "").trim());

// ---- 3. Qual linha vira balão de grupo -----------------------------------------------------------------------------
// D1: a fala de outra sessão (SendMessage, de:"sessao") em qualquer conversa; o que uma rotina ou sessão DIGITOU (de:"eu"
// com prefixo) só na central. O balão "eu" com anexo, pedido do celular ou marca do @ é do Arthur com certeza.
const ID_LOCAL = /^(?:p:|local)/;
const temAlgo = v => Array.isArray(v) ? v.length > 0 : !!v;
function doArthurComCerteza(l) {
  return ID_LOCAL.test(txt(l.id)) || ["fotos", "minis", "mini", "grandes", "grande", "n_imagens", "docs", "pdfNome", "pedido",
    "resposta_a", "permissao_a", "enquete", "permissao", "para"].some(k => temAlgo(l[k]));
}
// null | {chave, tipo, nome, pc, texto}. o = {central}
function origemDe(l, o = {}) {
  if (!objeto(l) || (l.tipo && l.tipo !== "msg")) return null;
  let r = null;
  if (l.de === "sessao" && !l.orqPedido)   // o pedido do celular à orquestra (chat.js linhaDaOrquestra) fica a linha fina
    r = {tipo: "sessao", nome: curto(l.nome || "outra sessão"), pc: txt(l.pcSessao).trim().toUpperCase(), texto: txt(l.texto).trim()};
  else if (l.de === "eu" && o && o.central && !doArthurComCerteza(l)) r = classificar(l.texto);
  if (!r) return null;
  return {chave: `${r.tipo}|${r.nome.toLowerCase()}`, ...r};
}
// A linha como o resto da página a vê (o "seguida" do desenharLinha e o lado das reações): a do Arthur que era de
// outra sessão ou rotina vira "sessao"; o resto, igual (o mesmo objeto).
function vista(l, o = {}) {
  return objeto(l) && l.de === "eu" && origemDe(l, o) ? {...l, de: "sessao"} : l;
}

// ---- 3b. O personagem de quem fala (personagens 08/12) ---------------------------------------------------------------
// null (sem o personagens.js, ou a sessão não está aberta/é pessoal) ou {slug, nome, rotulo, assunto, avatar, central}.
// ctx.quem(o, l) (os testes e a página, se quiser) manda; senão, na ordem (18/12, o contrato dos nomes, §8; pedido do
// Arthur pelo celular às 06h46: «Ajusta para aqui aparecer os ninjas certinho (Kankuro)», e «Não só esse mas todos! Foto
// e nome certinho»):
//   1. a sessão aberta pelo achar (o sid da linha do @, ou o nome e o PC), com o personagem que o PC deu a ela (o
//      personagemDe(s) da página, ctx ou ligar; sem ele, o Personagens.daSessao puro);
//   2. o "nomes" do konoha (ctx.porNome(nome, pc), a página com o Personagens.daNome): o recado na central traz só o
//      from-name, que é o nome do Claude Code da ninja e difere do Herdr («trancoso-360-altos»);
//   3. a sessão achada com o personagem da reserva pelo sid (sem o PC dizer qual é: pode ser outro que o do PC).
// A central (achada pela sessão ou pelo "nomes") volta com central: true: a linha a desenha como a do Hokage.
// 18/12 (o cético dos nomes: «WIN-EAD6OD66GE7» no balão, contra a regra das duas vilas): o PC miúdo do balão sai pela
// vila (vilas.js: «Konoha» no WIN, «Suna» no notebook); outro PC, ou sem o vilas.js, fica o nome como veio. Só a tela:
// o data-gr-pc (que acha a ninja) segue com o hostname de verdade
let VilasMod = null;
function vilas() {
  if (VilasMod) return VilasMod;
  if (raiz.KonohaVilas && typeof raiz.KonohaVilas.curto === "function") return (VilasMod = raiz.KonohaVilas);
  if (typeof module !== "undefined" && module.exports && typeof require === "function") {
    try { return (VilasMod = require("./vilas.js")); } catch (e) { /* sem o vilas.js: o nome do PC como veio */ }
  }
  return null;
}
const pcCurto = pc => { const V = vilas(), t = txt(pc); return V && t ? txt(V.curto(t)) || t : t; };
let PersMod = null;
function personagens() {
  if (PersMod) return PersMod;
  if (raiz.Personagens && typeof raiz.Personagens.daSessao === "function") return (PersMod = raiz.Personagens);
  if (typeof module !== "undefined" && module.exports && typeof require === "function") {
    try { return (PersMod = require("./personagens.js")); } catch (e) { /* sem o personagens.js: o de antes */ }
  }
  return null;
}
function quemFala(o, l, ctx) {
  try {
    if (typeof ctx.quem === "function") return ctx.quem(o, l) || null;
    const P = personagens();
    if (!P) return null;
    const c = ctxTela || {};
    const fonte = ctx.sessoes !== undefined ? ctx.sessoes : c.sessoes;
    const lista = typeof fonte === "function" ? fonte() : fonte;
    const s = achar(lista, {nome: o.nome, pc: o.pc, sessao: l && l.sid ? `${txt(l.pcSessao)}|${txt(l.sid)}` : ""});
    const f = typeof ctx.personagemDe === "function" ? ctx.personagemDe : typeof c.personagemDe === "function" ? c.personagemDe : null;
    const q = s ? (f ? f(s) : P.daSessao(s, {})) : null;
    const serve = x => objeto(x) && !!x.avatar && !!x.nome;
    if (serve(q) && !q.reserva) return q;                                   // 1. a sessão, com o personagem do PC
    const pn = typeof ctx.porNome === "function" ? ctx.porNome : typeof c.porNome === "function" ? c.porNome : null;
    const n = pn ? pn(o.nome, o.pc) : null;
    if (serve(n)) return n;                                                 // 2. o "nomes" do konoha
    return serve(q) ? q : null;                                             // 3. a reserva pelo sid
  } catch (e) { return null; }
}

// ---- 4. O HTML de uma linha ----------------------------------------------------------------------------------------
const svg = nome => `<svg class="gr-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONE[nome]}"/></svg>`;
let ChatMod = null;
function chat() {
  if (ChatMod) return ChatMod;
  if (raiz.Chat && typeof raiz.Chat.marcacao === "function") return (ChatMod = raiz.Chat);
  if (typeof module !== "undefined" && module.exports && typeof require === "function") {
    try { return (ChatMod = require("./chat.js")); } catch (e) { /* sem o chat.js: texto puro */ }
  }
  return null;
}
const horaPadrao = t => t ? new Date(t * 1000).toLocaleTimeString("pt-BR", {hour: "2-digit", minute: "2-digit"}) : "";

// "" (não é balão de grupo: a página desenha como sempre) ou o HTML da linha.
// ctx = {central, horaDe(t), aberto(id) (o "Ler mais" aberto), registrar(copia) (o linhasNaTela), mapa? (testes)}
function linha(l, ant, ctx = {}) {
  ctx = ctx || {};
  const o = origemDe(l, ctx);
  if (!o) return "";
  const id = txt(l.id), oa = objeto(ant) ? origemDe(ant, ctx) : null;
  const junto = !!(oa && oa.chave === o.chave && !(ant.enquete || l.enquete));
  const peloNome = o.tipo === "sessao" && ehHokage(o.nome);
  // personagens 08/12 e 18/12 (o contrato dos nomes): quem fala; a central achada pela sessão ou pelo "nomes" (o
  // «central-nova-1451» do Claude Code, que o ehHokage não reconhece) também é desenhada como o Hokage
  const q = o.tipo === "sessao" && !peloNome ? quemFala(o, l, ctx) : null;
  const hokage = peloNome || !!(q && q.central);
  const p = o.tipo === "sessao" && !hokage ? par(o.nome, ctx.mapa ? {mapa: ctx.mapa, agora: ctx.agora} : {}) : null;
  const h = p ? p.h : hokage ? H_HOKAGE : o.tipo === "rotina" ? H_ROTINA : H_DESCONHECIDA;
  const nomeE = esc(o.nome);
  // o que se vê (18/12, «grande Kankuro, menor 360 altos»): grande o personagem, menor o assunto; a central, «Naruto» e
  // «Hokage» (no notebook, «Gaara» e «Kazekage»); sem personagem, o nome de verdade como antes. O nomeE fica para achar a
  // sessão (o data-gr-abrir) e vai ao title
  const kaze = hokage && (q && q.central ? q.slug === "kazekage" : doNotebook(o));
  const ver = hokage ? (kaze ? NOME_KAZEKAGE : NOME_HOKAGE) : q ? {nome: txt(q.nome), assunto: txt(q.assunto)} : {nome: o.nome, assunto: ""};
  const verE = esc(ver.nome), assE = esc(ver.assunto);
  const rotE = esc(hokage ? (kaze ? ROTULO_KAZEKAGE : ROTULO_HOKAGE) : q ? q.rotulo || ver.nome : o.nome);
  const img = hokage ? `src="${kaze ? ROSTO_KAZEKAGE : ROSTO_HOKAGE}" data-reserva="${ROSTO_HOKAGE_RESERVA}"`
    : q ? `src="${esc(q.avatar)}" data-reserva="${esc(rostoUrl(p.rosto))}"` : p ? `src="${rostoUrl(p.rosto)}"` : "";
  const sid = l.sid ? `${txt(l.pcSessao)}|${txt(l.sid)}` : "";
  const abre = `data-gr-abrir="${nomeE}"${o.pc ? ` data-gr-pc="${esc(o.pc)}"` : ""}${sid ? ` data-gr-sessao="${esc(sid)}"` : ""}`;
  // o rostinho (ao lado do balão; nas falas seguidas, o CSS o esconde) e a cabeça com o nome na cor e o PC miúdo
  const face = o.tipo === "sessao"
    ? `<button type="button" class="gr-rosto" ${abre} aria-label="Abrir o ninja ${rotE}" title="${rotE}: abrir a conversa">`
      + `<img ${img} alt="" width="36" height="36" decoding="async" draggable="false"></button>`
    : `<span class="gr-rosto" title="${o.tipo === "rotina" ? `${nomeE}: rotina do PC` : "Não dá para saber quem digitou isto"}">`
      + `<i class="gr-cara">${svg(o.tipo)}</i></span>`;
  const nome = o.tipo === "sessao" ? `<span class="gr-n" role="button" tabindex="0" ${abre}${verE !== nomeE ? ` title="${nomeE}"` : ""}>${verE}</span>`
    + (assE ? `<span class="gr-ass">${assE}</span>` : "") : `<span class="gr-n">${nomeE}</span>`;
  const cab = `<div class="gr-nome">${nome}${o.pc ? `<span class="gr-pc" title="${esc(o.pc)}">${esc(pcCurto(o.pc))}</span>` : ""}${o.tipo === "rotina" ? `<span class="gr-pc">rotina</span>` : ""}</div>`;
  // o selo e a falha do @ (arroba.js): HTML pronto, só nas linhas que ele mesmo injeta ("dir-…"), nunca do que vem do PC
  const extra = id.startsWith("dir-") && objeto(l.grExtra) ? l.grExtra : {};
  const topo = typeof extra.topo === "string" ? extra.topo : "", fim = typeof extra.fim === "string" ? extra.fim : "";
  const c = objeto(l.cita) ? l.cita : null;
  const cita = c ? `<button class="cita-balao" data-cita-hora="${esc(c.hora)}" data-cita-trecho="${esc(c.trecho)}"><b>${esc(c.nome || "Você")}</b><span>${esc(c.trecho)}</span></button>` : "";
  const texto = o.texto;
  let corpo = "";
  if (texto) {
    const longo = texto.length > LONGO_LETRAS || texto.split("\n").length > LONGO_LINHAS;
    const aberto = !!(typeof ctx.aberto === "function" && ctx.aberto(id));
    const ch = chat(), md = !!(ch && typeof ch.marcacao === "function");
    corpo = `<div class="txt${md ? " md" : ""}${longo && !aberto ? " longo" : ""}">${md ? ch.marcacao(texto) : esc(texto)}</div>`
      + (longo ? `<button class="mais" data-mais="${esc(id)}">${aberto ? "Mostrar menos" : "Ler mais"}</button>` : "");
  }
  const hora = esc((typeof ctx.horaDe === "function" ? ctx.horaDe : horaPadrao)(l.t));
  // a cópia vai para o linhasNaTela: o menu do balão, o responder (nomeDe/responderA) e o achar da citação leem o texto
  // limpo (sem o prefixo; o assunto do prefixo, que no balão vai em negrito, vira "assunto: " sem os asteriscos) e o
  // grupo; o objeto que veio não muda (as linhas locais entram por referência no Chat.montar)
  if (typeof ctx.registrar === "function") {
    const limpo = texto.replace(/^\*\*([^\n*]+)\*\*\n/, "$1: ");
    // 18/12: o ver (o nome do personagem) é só para a tela (o chip do responder); a citação que vai leva o nome de verdade
    ctx.registrar({...l, texto: limpo, textoCru: txt(l.texto), grupo: {tipo: o.tipo, nome: o.nome, pc: o.pc, texto: limpo,
      ...(o.tipo === "sessao" && ver.nome !== o.nome ? {ver: ver.nome} : {})}});
  }
  const classes = `linha-msg ele grupo gr-${o.tipo}${hokage ? " gr-hokage" : ""}${junto ? " junto" : ""}`;
  return `<div class="${classes}" data-id="${esc(id)}" style="--h:${h}"><span class="resp-icone" aria-hidden="true"></span>`
    + `<div class="bolha gr-bolha">${face}${cab}${topo}${cita}${corpo}${fim}<span class="hora">${hora}</span></div></div>`;
}

// ---- 5. A tela: o toque no rostinho ou no nome abre a conversa da sessão ------------------------------------------
// A sessão pelo nome (o from-name ou o nome do prefixo) entre as abertas: igual sem acento no nome ou no título; senão
// "contém" (o nome cortado em 28 com "…": "começa com"); o mesmo PC primeiro. Com "PC|id" (a linha do @), direto pelo id.
const chaveNome = t => semAcento(t).toLowerCase().replace(/\s+/g, " ").trim();
function achar(lista, q = {}) {
  const vivas = (Array.isArray(lista) ? lista : []).filter(s => objeto(s) && s.id && !s.desligado && !s.pessoal);
  const ps = txt(q.sessao), barra = ps.indexOf("|");
  if (barra >= 0 && ps.slice(barra + 1)) {
    const pc = ps.slice(0, barra), sid = ps.slice(barra + 1).toLowerCase();
    const s = vivas.find(x => txt(x.id).toLowerCase() === sid && (!pc || mesmoPc(x.pc, pc)));
    if (s) return s;
  }
  let quer = chaveNome(q.nome);
  const cortado = quer.endsWith("…");
  if (cortado) quer = quer.slice(0, -1).trim();
  if (!quer) return null;
  const pc = txt(q.pc).trim();
  const ordem = pc ? [...vivas.filter(s => mesmoPc(s.pc, pc)), ...vivas.filter(s => !mesmoPc(s.pc, pc))] : vivas;
  const nomes = s => [s.nome, s.titulo].map(chaveNome).filter(Boolean);
  return (!cortado && ordem.find(s => nomes(s).includes(quer)))
    || (quer.length >= 3 && ordem.find(s => nomes(s).some(n => (cortado ? n.startsWith(quer) : n.includes(quer)))))
    || null;
}

let ctxTela = null;
const ligados = new WeakSet();
function abrirDe(el) {
  const c = ctxTela || {}, d = (el && el.dataset) || {};
  const lista = typeof c.sessoes === "function" ? c.sessoes() : c.sessoes;
  const s = achar(lista, {nome: d.grAbrir, pc: d.grPc, sessao: d.grSessao});
  if (s && typeof c.abrir === "function") { c.abrir(s.pc, s.id); return true; }
  if (typeof c.avisar === "function") c.avisar(`O ninja "${d.grAbrir || "?"}" não está aberto agora.`, {erro: true});
  return false;
}
function tocar(e) {
  const el = e.target && e.target.closest ? e.target.closest("[data-gr-abrir]") : null;
  if (!el || !ctxTela) return;
  e.preventDefault(); e.stopPropagation();   // o toque no rostinho não é toque no balão (nem nas reações)
  if (typeof ctxTela.arrastouHa === "function" && ctxTela.arrastouHa() < 350) return;   // o fim de um arrasto não abre
  abrirDe(el);
}
function tecla(e) {
  if (e.key !== "Enter" && e.key !== " ") return;
  const el = e.target && e.target.closest ? e.target.closest(".gr-n[data-gr-abrir]") : null;   // o rostinho é <button>
  if (!el || !ctxTela) return;
  e.preventDefault();
  abrirDe(el);
}

const CSS = `
/* O chat como grupo de WhatsApp (grupo.js): a fala de outra sessão ou rotina à esquerda, com o rostinho e o nome na cor
   dela. Port de konoha-local/web/grupo.css:3-30 nas cores "noite" (o chat do celular é sempre escuro). --h (0 a 359) é o
   matiz do par rostinho/cor de cada sessão. Os seletores começam em #detalhe e levam o .ele para vencer o
   "#detalhe.aldeia .ele .bolha" da página. O rostinho é um alvo de 44 px com a cara de 36 px no meio. */
#detalhe .linha-msg.grupo{margin-top:10px}
#detalhe .linha-msg.grupo.ele .bolha{--bolha:hsl(var(--h) 24% 20% / .96);--nome:hsl(var(--h) 62% 74%);--aro:hsl(var(--h) 45% 58%);
  background:var(--bolha);border:1px solid hsl(var(--h) 40% 45% / .35);margin-left:46px;max-width:calc(100% - 56px);border-top-left-radius:4px}
#detalhe .linha-msg.grupo.junto{margin-top:2px}
#detalhe .linha-msg.grupo.junto .bolha{border-top-left-radius:12px}
#detalhe .linha-msg.grupo.junto .gr-rosto,#detalhe .linha-msg.grupo.junto .gr-nome{display:none}
#detalhe .linha-msg.gr-rotina.ele .bolha{--bolha:rgba(255,255,255,.06);--nome:var(--muted);--aro:var(--stroke-2);border:1px solid var(--stroke)}
#detalhe .linha-msg.gr-desconhecida.ele .bolha{--bolha:rgba(255,255,255,.05);--nome:var(--gold-2);--aro:var(--gold);border:1px dashed rgba(226,184,74,.45)}
#detalhe .linha-msg.gr-hokage.ele .bolha{--nome:var(--gold-2);--aro:var(--gold)}
#detalhe.aldeia .linha-msg.grupo.ele .bolha{box-shadow:0 2px 10px rgba(0,0,0,.35)}
.gr-rosto{position:absolute;left:-46px;top:-4px;width:44px;height:44px;padding:0;margin:0;border:0;background:none;display:grid;place-items:center;-webkit-tap-highlight-color:transparent}
button.gr-rosto{cursor:pointer}
.gr-rosto img,.gr-cara{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;overflow:hidden;background:#1E2C4D;box-shadow:0 0 0 2px var(--aro);font-style:normal}
.gr-rosto img{object-fit:cover}
button.gr-rosto:focus-visible{outline:none}
button.gr-rosto:focus-visible img{box-shadow:0 0 0 2px var(--aro),0 0 0 4px var(--gold)}
button.gr-rosto:active img{transform:scale(.94)}
.gr-ico{width:62%;height:62%;fill:none;stroke:var(--nome);stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.gr-rotina .gr-ico{fill:var(--nome);fill-opacity:.15}
.gr-nome{display:flex;align-items:baseline;gap:6px;min-width:0;margin-bottom:1px}
.gr-n{color:var(--nome);font-weight:700;font-size:13.5px;line-height:1.3;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gr-n[role="button"]{cursor:pointer}
.gr-n[role="button"]:focus-visible{outline:2px solid var(--gold);outline-offset:2px;border-radius:4px}
.gr-pc{flex:none;font-size:11px;color:#B7C2D9;letter-spacing:.02em;text-transform:uppercase}
/* 18/12 (o contrato dos nomes): o assunto, menor, ao lado do nome do personagem («Kankuro» · «360 altos»); some primeiro */
.gr-ass{flex:0 3 auto;min-width:0;font-size:12px;line-height:1.3;color:#C9D3E6;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gr-n{flex:0 1 auto}
.linha-msg.grupo .bolha code{background:rgba(255,255,255,.08)}
#detalhe .linha-msg.grupo > .rx-chips,#detalhe .linha-msg.grupo > .rx-notas{margin-left:54px}
@media (prefers-reduced-motion:reduce){.gr-rosto,.gr-rosto img{transition:none!important;animation:none!important;transform:none!important}}
`;

// O <style id="estiloGrupo"> no <head>, uma vez (no Node, sem document, não faz nada).
function instalarCss(d) {
  d = d || (typeof document !== "undefined" ? document : null);
  if (!d || !d.head || !d.createElement || d.getElementById("estiloGrupo")) return;
  const s = d.createElement("style");
  s.id = "estiloGrupo";
  s.textContent = CSS;
  d.head.appendChild(s);
}

// Liga a tela. ctx = {doc, msgs (o #dMsgs), sessoes() (o todasSessoes), abrir(pc, id), avisar(msg, {erro}),
// arrastouHa()? (ms desde o fim do último arrasto de balão)}. O toque fica na fase de captura: chega antes do da página.
function ligar(c = {}) {
  ctxTela = c || {};
  instalarCss(ctxTela.doc);
  const m = ctxTela.msgs;
  if (m && typeof m.addEventListener === "function" && !ligados.has(m)) {
    ligados.add(m);
    m.addEventListener("click", tocar, true);
    m.addEventListener("keydown", tecla);
  }
}

const Grupo = {N, CHAVE, NOME_MAX, ROSTO_HOKAGE, ROSTO_HOKAGE_RESERVA, ROTULO_HOKAGE, ROSTO_KAZEKAGE, ROTULO_KAZEKAGE, NOME_HOKAGE, NOME_KAZEKAGE, rotuloHokage, rostoHokage, quemFala, curto, classificar, fnv, par, matiz, ehHokage, rostoUrl, pcCurto, origemDe, vista, linha,
  achar, abrirDe, CSS, instalarCss, ligar, esc, _eventos: {tocar, tecla}, _zerar() { mapaAparelho = null; ctxTela = null; ChatMod = null; PersMod = null; }};
if (typeof module !== "undefined" && module.exports) module.exports = Grupo;
else raiz.Grupo = Grupo;
})(typeof window !== "undefined" ? window : globalThis);
