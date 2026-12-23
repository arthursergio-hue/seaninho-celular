// Seaninho no celular: o seletor dos Kages no Chat (18/12/2026, pedido do Arthur às 13h0x, pela central-nova-1155: «No
// Seaninho celular, na aba chat. Coloque para eu escolher entre as 3 opções Hokage, kazekage e Raikage»; contrato
// C:/dev/_scratch/raio-no-chat-1812/CONTRATO-seletor-kages.md, passo A1).
//   - Uma faixa logo abaixo do cabeçalho da conversa de uma central (o #dKages do #detalhe) e no alto do «Chat vazio» do
//     NavOrq (o #tabChat): «Hokage · Konoha», «Kazekage · Suna», «Raikage · Kumo», cada um com o rosto (o Naruto e o Gaara
//     pelas funções do personagens.js; o ⚡ no Raikage, como o kages.js), o ponto do estado (cinza = fora, com o porquê no
//     title) e o selo de não lidas (o NavOrq.naoLidas, com a última fala vista de cada Kage; 23/12, a v67: na conversa que
//     o chat mostra, sem os bastidores, pelo NavOrq.naoLidasDe).
//   - Nada novo no agente nem no banco: o Kage de cada vila é o Kages.kageDoPc (a central do Pcs.centrais achada pelo
//     NavOrq.acharSessao, o que a página já calcula no kageInfo).
//   - Tocar num Kage guarda a escolha no aparelho (seaninho.chat.kage) e a página abre a central daquele PC (ou o Chat vazio
//     dele).
//   - Sem escolha guardada, vale a principal de hoje (o hokageDe da página).
//   - 19/12 (a Kumo como conversa, CONTRATO-kumo-conversa.md §8.2; pedido do Arthur de 18/12, 23h: «Quero que a conversa
//     aqui pelo celular seja igual aos 3 kages. O VPs está de uma forma diferente. Não tem ninjas e mostra meio que a
//     fila.»): saiu o passo A2 (a «conversa» do Raikage desenhada como os pares da fila da VPS, com a caixa própria pela ação
//     maquina/enviar). A Kumo publica a central dela (o Raikage, sessão "raikage", pelo agente da Kumo na própria VPS) e o
//     Raikage é um Kage como os outros: o kagePc("kumo"), o estado da sessão, as falas novas e o visto. O estado da VPS
//     (o login, fora do ar) só explica o cinza da Kumo sem a central.
// As contas e o HTML rodam no Node (test_kages_chat.cjs); o DOM só no ligar. Todo texto de fora entra por esc().
(function (raiz) {
"use strict";

const ORDEM = ["konoha", "suna", "kumo"];
const NOMES = {konoha: {titulo: "Hokage", vila: "Konoha"}, suna: {titulo: "Kazekage", vila: "Suna"}, kumo: {titulo: "Raikage", vila: "Kumo"}};
const CHAVE = "seaninho.chat.kage";                       // a escolha: "konoha", "suna" ou "kumo"
const CHAVE_VISTO = v => `seaninho.chat.kage.visto.${v}`;  // {id, t, sessao}: a última fala vista na central daquele Kage
const CHAVE_VISTO_CHAT = "seaninho.chat.visto";           // a do NavOrq (a central do Chat): vale quando é a mesma sessão
const TETO = 99;
const ESTADO_TX = {trabalhando: "trabalhando", esperando: "espera você", ociosa: "parado", parada: "parado"};
const TX = {
  desligado: pc => `${pc} desligado`,
  semPc: v => `o ${v} não está na lista`,
  semCentral: v => `sem central no ${v}`,
  fechada: v => `a central do ${v} não está entre as sessões abertas`,
  semVps: "a VPS não está na lista",
  vps: {login: "a VPS pede o seu login", fora: "a VPS está fora do ar", erro: "não deu para ler a VPS", sem_leitura: "sem leitura da VPS"},
  // 19/12 (§8.1 e §8.2): o Raikage é a central da Kumo (a vila, «a Kumo»; ela não desliga: fica sem sinal quando o agente
  // dela para)
  kumo: {desligado: "a Kumo está sem sinal", semCentral: "a central da Kumo ainda não ligou",
    fechada: "a central da Kumo não está entre as sessões abertas"},
  grupo: "Escolher com quem falar",
  novas: n => (n === 1 ? "1 fala nova" : `${n} falas novas`),
};

const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]));
const obj = v => !!v && typeof v === "object" && !Array.isArray(v);
const arr = v => Array.isArray(v) ? v : [];
const txt = v => (v == null ? "" : String(v));
const pcCurto = pc => { const t = txt(pc).trim(); return t.length > 11 && t.includes("-") ? t.split("-")[0] : t; };
const chamar = (f, ...a) => { try { return typeof f === "function" ? f(...a) : undefined; } catch (e) { return undefined; } };

// Os módulos de que este depende: no navegador, os da página; no Node, os arquivos ao lado
const carregados = {};
function modulo(nome, arquivo) {
  if (raiz[nome]) return raiz[nome];
  if (!(nome in carregados)) {
    carregados[nome] = null;
    if (typeof require === "function") { try { carregados[nome] = require("./" + arquivo); } catch (e) { carregados[nome] = null; } }
  }
  return carregados[nome];
}
const KG = () => modulo("Kages", "kages.js");
const MQ = () => modulo("Maquinas", "maquinas.js");
const NO = () => modulo("NavOrq", "nav_orq.js");
const PE = () => modulo("Personagens", "personagens.js");
const GR = () => modulo("Grupo", "grupo.js");   // 21/12: o ⚡ desenhado (Grupo.RAIO), a reserva do rosto do Raikage

const vilaDe = pc => { const K = KG(); return K ? K.vila(pc) : ""; };
const valida = v => ORDEM.includes(v) ? v : "";

// ---- os três Kages --------------------------------------------------------------------------------------------------
// d (a página monta): {pcs: as linhas com central (os PCs de verdade e, desde 19/12, as máquinas que publicam a
// orquestra: a Kumo), info(p): o kageInfo da página ({publicou, sessao, achada, ligado, titulo, estado}), sessoes:
// todasSessoes(), estadoDe(s): o Lista.estadoDe, maquina: a linha da VPS (ou null; o cinza da Kumo sem a central), agora,
// pcsMapa, visto(v): {id, t, sessao} da última fala vista na central daquele Kage (ou null)}
// → [{vila, titulo, nomeVila, pc, sessao (o id, "" sem central), cinza, cor (ok|trab|esp|fora), porque, estado, n, nota}]
// 19/12 (§8.2): a Kumo passa por aqui como os PCs. A linha dela vem do d.pcs (com a central) ou, antes de o agente da Kumo
// ligar, da linha da máquina (d.maquina): aí o Raikage fica cinza com «a central da Kumo ainda não ligou» (e o estado da
// VPS, quando ela não responde, só explica o cinza).
function kagePc(v, d) {
  const K = KG(), N = NO(), nm = NOMES[v], kumo = v === "kumo";
  const p = arr(d.pcs).find(x => obj(x) && vilaDe(x.pc) === v)
    || (kumo && obj(d.maquina) && vilaDe(d.maquina.pc) === "kumo" ? d.maquina : null);
  const base = {vila: v, titulo: nm.titulo, nomeVila: nm.vila, pc: p ? txt(p.pc) : "", sessao: "", cinza: true, cor: "fora", porque: "", estado: "", n: 0, nota: ""};
  if (!p || !K) return {...base, porque: kumo ? TX.semVps : TX.semPc(nm.vila)};
  const info = obj(chamar(d.info, p)) ? chamar(d.info, p) : {};
  const k = K.kageDoPc(p, info);
  const s = info.sessao && N ? N.acharSessao(arr(d.sessoes), p.pc, info.sessao) : null;
  const est = s ? txt(chamar(d.estadoDe, s) || s.estado) : "";
  const estado = ESTADO_TX[est] || "";
  // o porquê do cinza: o PC desligado (a conversa abre só para ler), sem central, a central fora da lista
  let porque = "";
  if (info.ligado === false) porque = kumo ? TX.kumo.desligado : TX.desligado(pcCurto(p.pc));
  else if (!info.publicou || !info.sessao) porque = kumo ? kumoSemCentral(d, p) : TX.semCentral(nm.vila);
  else if (!s) porque = kumo ? TX.kumo.fechada : TX.fechada(nm.vila);
  const cor = porque ? "fora" : est === "trabalhando" ? "trab" : est === "esperando" ? "esp" : "ok";
  const vis = obj(chamar(d.visto, v)) ? chamar(d.visto, v) : null;
  // 23/12 (a v67, a rodada 2, o item 10): conta na conversa que o chat mostra (sem os bastidores), não na crua
  const n = !(s && vis && N) ? 0 : typeof N.naoLidasDe === "function" ? N.naoLidasDe(s, vis.id, vis.t) : N.naoLidas(s.conversa, vis.id, vis.t);
  return {...base, sessao: s ? txt(s.id) : "", cinza: !!porque, cor, porque, estado, n: Math.min(TETO, n),
    nota: porque || [estado, k && k.curto ? `sessão ${k.curto}` : ""].filter(Boolean).join(" · ")};
}
// A Kumo sem a central: «a central da Kumo ainda não ligou» e, com a VPS sem responder pelo PC que a lê (o login, fora do
// ar, sem o Tailscale), o porquê dela
function kumoSemCentral(d, p) {
  const K = KG(), M = MQ(), m = M ? M.normalizar(obj(d.maquina) ? d.maquina : p) : null;
  const e = m && m.pc && K ? K.estadoVps(m, d.agora || Date.now(), d.pcsMapa || {}) : null;
  const vps = e && !e.conectada ? (e.estado === "sem_tailscale" ? e.frase : TX.vps[e.estado] || TX.vps.erro) : "";
  return [TX.kumo.semCentral, vps].filter(Boolean).join(" · ");
}
function kages(d) {
  d = obj(d) ? d : {};
  return ORDEM.map(v => kagePc(v, d));
}
// O Kage aceso: o da conversa aberta (a central de um PC); no Chat vazio, a escolha guardada; sem ela, a principal (hokageDe)
function acesa(escolha, principalPc) { return valida(escolha) || vilaDe(principalPc) || "konoha"; }

// ---- o HTML ---------------------------------------------------------------------------------------------------------
// O rosto: o Naruto do Hokage e o Gaara do Kazekage pelas funções do personagens.js (sem ele, o rosto do kages.js).
// 21/12 (pedido do Arthur: «… e nao tem cara do Raikage.»): o Raikage com o rosto dele (orq/raikage-96.png, a arte do
// konoha-local, a mesma do cartão do recado no grupo.js); sem o arquivo no app, o ⚡ desenhado (o data-reserva, que o
// Personagens.ligar troca no erro da imagem); sem o grupo.js, o ⚡ de antes
const ROSTO_RAIKAGE = "orq/raikage-96.png";
function rosto(v) {
  if (v === "kumo") {
    const G = GR();
    return G && G.RAIO ? `<img class="kc-rosto" src="${ROSTO_RAIKAGE}" data-reserva="${esc(G.RAIO)}" alt="" width="28" height="28" decoding="async">`
      : `<span class="kc-rosto kc-raio" aria-hidden="true">⚡</span>`;
  }
  const P = PE();
  if (P && typeof P.retratoHtml === "function" && typeof P.avatar === "function") {
    const q = v === "suna" ? P.CENTRAL_SUNA : P.CENTRAL;
    if (q && q.slug) return P.retratoHtml({...q, central: true, avatar: P.avatar(q.slug)}, {lado: 28, classe: "kc-rosto"});
  }
  const K = KG(), src = K && K.ROSTO ? K.ROSTO[v] : "";
  return src ? `<img class="kc-rosto" src="${esc(src)}" alt="" width="28" height="28" decoding="async">` : `<span class="kc-rosto" aria-hidden="true"></span>`;
}
function botao(k, on) {
  const titulo = `${k.titulo} · ${k.nomeVila}${k.nota ? `: ${k.nota}` : ""}`;
  const leitor = `${k.titulo}, ${k.nomeVila}${k.cinza ? `, fora: ${k.porque}` : k.estado ? `, ${k.estado}` : ""}${k.n ? `, ${TX.novas(k.n)}` : ""}`;
  return `<button type="button" class="kc-bt${on ? " on" : ""}${k.cinza ? " cinza" : ""}" data-kc="${esc(k.vila)}" data-kc-cor="${esc(k.cor)}"`
    + ` aria-pressed="${on ? "true" : "false"}" title="${esc(titulo)}" aria-label="${esc(leitor)}">`
    + `<span class="kc-cara">${rosto(k.vila)}<i class="kc-ponto kc-${esc(k.cor)}" aria-hidden="true"></i>`
    + `${k.n ? `<b class="kc-n" aria-hidden="true">${k.n >= TETO ? "99+" : k.n}</b>` : ""}</span>`
    + `<span class="kc-nomes"><b>${esc(k.titulo)}</b><small>${esc(k.nomeVila)}</small></span></button>`;
}
function htmlFaixa(lista, acesoV) {
  const ks = arr(lista).filter(obj);
  if (!ks.length) return "";
  return `<div class="kc-faixa" role="group" aria-label="${esc(TX.grupo)}">${ks.map(k => botao(k, k.vila === acesoV)).join("")}</div>`;
}

// ---- o CSS (a página junta no #estiloV24) -----------------------------------------------------------------------------
// 19/12: saiu o CSS do passo A2 (.kc-kumo, .kc-par, .kc-caixa, #tabChatKumo e o resto da conversa da fila)
const CSS = `
/* 18/12: o seletor dos Kages no Chat (kages_chat.js): três botões numa linha, a 390 px sem rolagem lateral, toques de 44 px */
#dKages{flex:none;position:relative;z-index:1}
.kc-faixa{display:flex;gap:6px;padding:6px 10px 8px;box-sizing:border-box;width:100%}
#detalhe.aldeia #dKages{background:rgba(5,12,36,.46)}
#tabChat .kc-faixa{padding:8px 0 2px}
.kc-bt{flex:1 1 0;min-width:0;min-height:46px;display:flex;align-items:center;gap:6px;padding:4px 6px;box-sizing:border-box;border-radius:12px;
  border:1px solid var(--stroke);background:var(--glass);color:var(--ink);font:inherit;text-align:left;cursor:pointer}
.kc-bt.on{border-color:var(--gold);background:rgba(226,184,74,.15);box-shadow:inset 0 0 0 1px rgba(226,184,74,.35)}
.kc-bt:focus-visible{outline:2px solid var(--gold);outline-offset:1px}
.kc-cara{position:relative;flex:none;display:grid;place-items:center;width:28px;height:28px}
.kc-rosto{width:28px;height:28px;border-radius:50%}
img.kc-rosto{display:block;object-fit:cover;background:#1E2C4D}
.kc-raio{display:grid;place-items:center;background:rgba(246,215,126,.16);font-size:16px;line-height:1}
.kc-bt.cinza .kc-rosto{filter:grayscale(1);opacity:.55}
.kc-bt.cinza .kc-nomes{color:var(--muted)}
.kc-ponto{position:absolute;right:-2px;bottom:-1px;width:10px;height:10px;border-radius:50%;box-sizing:border-box;border:2px solid #0B1E3F;background:var(--faint)}
.kc-ponto.kc-ok,.kc-ponto.kc-trab{background:var(--green)}
.kc-ponto.kc-esp{background:var(--gold)}
.kc-ponto.kc-fora{background:#7C879C}
.kc-n{position:absolute;top:-6px;right:-9px;min-width:17px;height:17px;padding:0 4px;box-sizing:border-box;border-radius:999px;background:var(--selo);
  color:#fff;font-size:10.5px;font-weight:700;line-height:17px;text-align:center;font-variant-numeric:tabular-nums}
.kc-nomes{min-width:0;display:flex;flex-direction:column;line-height:1.15}
.kc-nomes b{font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kc-nomes small{font-size:11px;color:var(--muted);white-space:nowrap}
`;

// ---- a tela (só no navegador) ----------------------------------------------------------------------------------------
let C = null;
const ligados = new WeakSet();
function ler(k) { try { return txt(C && C.store ? C.store.get(k) : raiz.localStorage.getItem(k)); } catch (e) { return ""; } }
function gravar(k, v) { try { if (C && C.store) C.store.set(k, v); else raiz.localStorage.setItem(k, v); } catch (e) { /* sem armazenamento */ } }
const escolha = () => valida(ler(CHAVE));
function lerVisto(v) {
  for (const k of [CHAVE_VISTO(v), CHAVE_VISTO_CHAT]) {
    const t = ler(k);
    if (!t || t[0] !== "{") continue;
    try { const j = JSON.parse(t); if (obj(j) && j.id) return {id: txt(j.id), t: Number(j.t) || 0, sessao: txt(j.sessao)}; } catch (e) { /* o próximo */ }
  }
  return null;
}
// O visto de um Kage vale só para a central dele (a sessão guardada): a do NavOrq de outra central não conta
function vistoDe(v, sessao) { const x = lerVisto(v); return x && (!x.sessao || !sessao || x.sessao === sessao) ? x : null; }
// A conversa da central de um Kage foi desenhada: a última fala vira a vista (o app no fundo não lê). 19/12: o Raikage
// também (a central da Kumo tem a conversa do transcript dele)
function marcarVisto(v, s) {
  if (!valida(v) || !obj(s)) return;
  const d = C && C.doc;
  if (d && d.visibilityState === "hidden") return;
  const ult = arr(s.conversa).filter(x => obj(x) && txt(x.id)).pop();
  if (!ult) return;
  const a = lerVisto(v);
  if (a && a.id === txt(ult.id) && a.sessao === txt(s.id)) return;
  gravar(CHAVE_VISTO(v), JSON.stringify({id: txt(ult.id), t: Number(ult.t) || 0, sessao: txt(s.id)}));
}
function dados() {
  const d = obj(chamar(C && C.dados)) ? chamar(C.dados) : {};
  return {...d, visto: v => { const k = kagePc(v, {...d, visto: null}); return vistoDe(v, k.sessao); }};
}
const lista = () => kages(dados());
function faixa(acesoV) { return htmlFaixa(lista(), acesoV); }
function tocar(v) {
  v = valida(v);
  if (!v || !C) return;
  gravar(CHAVE, v);
  const k = lista().find(x => x.vila === v);
  chamar(C.escolher, v, k || null);
}
// ctx: {doc, store, dados() (ver kages), escolher(vila, kage)}. 19/12: o pedirKumo, o pedido, o olhar, a volta, a rede e o
// redesenhar saíram com a caixa do Raikage (o envio a ele é o da conversa da central, o enviarLocal de sempre)
function ligar(ctx) {
  C = obj(ctx) ? ctx : {};
  const d = C.doc;
  if (!d || ligados.has(d)) return;
  ligados.add(d);
  d.addEventListener("click", e => {
    const t = e.target && e.target.closest ? e.target : null;
    if (!t) return;
    const b = t.closest("[data-kc]");
    if (b) { e.preventDefault(); tocar(b.dataset.kc); }
  });
}

// 19/12 (§8.2): saíram o kageKumo, o conversaKumo, o htmlPar, o htmlKumo, o painelKumo, o caixaEstado, o htmlCaixa, o
// caixaKumo, o pintarCaixa, o mandarKumo, o textoMandado, o acaoEnviar, o tipoDe, o resumoTarefa, o CHAVE_TIPO e o
// CHAVE_RASCUNHO (o passo A2)
const KagesChat = {ORDEM, NOMES, CHAVE, CHAVE_VISTO, CHAVE_VISTO_CHAT, TX, CSS, TETO, esc, kages, kagePc, acesa, rosto, htmlFaixa,
  ligar, escolha, faixa, marcarVisto, lerVisto, vistoDe, tocar};
if (typeof module !== "undefined" && module.exports) module.exports = KagesChat;
else raiz.KagesChat = KagesChat;
})(typeof window !== "undefined" ? window : globalThis);
