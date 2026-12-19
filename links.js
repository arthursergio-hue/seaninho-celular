// Seaninho no celular: os links do chat como botão (04/12/2026, pedido do Arthur das 07h33 para o chat da Orquestradora;
// especificação C:\dev\_scratch\celular-orq-0412\specs\A-chat-grupo.md, seções 3.8 e 4.4, tarefa T4).
// "Não crie, copie": a referência é a Orquestradora do PC (C:\dev\konoha-local):
//   - web/links.js:5-37    o detector (RE_URL, aparar: a pontuação da frase fica fora e o ")" só fica com o "(" dele);
//   - web/links.js:40-66   info(): o ícone e o rótulo (Maquete Viva na porta 5190 ou com ?spot=, TeamZone, Drive,
//                          Docs/Planilhas/Apresentações/Formulários, GitHub com o repo e o PR/issue, Slack, o resto = host);
//   - web/links.js:71-87   o cartão [ícone | rótulo + endereço | Abrir ↗] e o "Copiar" ao lado;
//   - web/links.css:1-23   as cores por tipo, os cantos e o "Reduzir movimento";
//   - web/app.js:114-131   textoComLinks: "(link)" vira só o botão e a pontuação da frase não fica sozinha numa linha;
//   - links.py:10-25       validar(): só http/https, sem espaço, controle nem <>"`^|\, até 2.000 letras, porta válida.
// O que muda no celular (decisão D9 da especificação): o "Abrir ↗" é uma âncora target="_blank" que abre no navegador do
// iPhone (no Konoha o clique pedia ao servidor do PC); localhost/127.x/[::1] vira "só abre no PC" (sem Abrir, só Copiar);
// 100.64.0.0/10 e *.ts.net levam a nota "precisa da Tailscale ligada no iPhone". Código, bloco de código e tabela não viram
// botão (como no Konoha, app.js:114-131, onde só o texto corrido passa pelo detector).
// A parte pura (aparar, detectar, valida, info, cartaoHtml) é testada no Node (test_links.cjs); a parte de tela
// (enfeitarDom, ligar) roda depois do innerHTML do chat e só usa textContent, createTextNode e o HTML do cartaoHtml, em que
// todo texto de fora passa pelo esc().
(function (raiz) {
"use strict";

const RE_URL = /https?:\/\/[^\s<>"'` ]+/gi;                 // konoha web/links.js:5
const FECHA = {")": "(", "]": "[", "}": "{"};               // konoha web/links.js:6
const MAX = 2000;                                           // konoha links.py:7
const TX = {
  abrir: "Abrir",
  soPcCurto: "só no PC",
  soPc: "só abre no PC",
  soPcAviso: "Esse endereço é do próprio PC (localhost): só abre lá. Toque em Copiar para levar o link.",
  tailscale: "precisa da Tailscale ligada no iPhone",
  copiar: "Copiar",
  copiado: "Copiado",
  copiadoAviso: "✓ Link copiado",
  naoCopiou: url => `Não consegui copiar. O link: ${url}`,
};
// Onde o link NÃO vira botão: código, bloco de código, tabela (e os cartões dela), o cartão já feito e o arquivo do PC
const PROIBIDO = "pre, code, .md-codigo, .md-tab, .md-cartoes, .md-rolo, .lk-card, .md-local, button, a";
const SELETOR = ".linha-msg .bolha .txt";                  // os balões do chat (o do Claude é .txt.md; o meu, .txt)

const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]));

// ---- a parte pura ---------------------------------------------------------------------------------------------------
// Tira a pontuação que é da frase e não do link: "http://x.com/a)." -> "http://x.com/a"; o ")" fica se tem "(" que o
// abre (konoha web/links.js:9-20, igual).
function aparar(u) {
  u = String(u == null ? "" : u);
  for (;;) {
    const c = u.slice(-1);
    if (!c) return u;
    if (/[.,;:!?'"*_]/.test(c)) { u = u.slice(0, -1); continue; }
    if (FECHA[c]) {
      const abre = FECHA[c];
      if (u.split(c).length - 1 > u.split(abre).length - 1) { u = u.slice(0, -1); continue; }
    }
    return u;
  }
}

// [{texto}, {url}, {texto}, ...] (konoha web/links.js:23-37, igual)
function detectar(texto) {
  const s = String(texto == null ? "" : texto), r = [];
  let i = 0, m;
  RE_URL.lastIndex = 0;
  while ((m = RE_URL.exec(s))) {
    const u = aparar(m[0]);
    if (!/^https?:\/\/[^/?#\s]+/i.test(u) || u.length <= 8) continue;
    if (m.index > i) r.push({texto: s.slice(i, m.index)});
    r.push({url: u});
    i = m.index + u.length;
    RE_URL.lastIndex = i;
  }
  if (i < s.length) r.push({texto: s.slice(i)});
  return r;
}

// A URL limpa, ou null se não for http/https simples (konoha links.py:10-25: nada de file:, javascript:, espaço,
// caractere de controle, <>"`^|\, porta fora de 0-65535 nem mais de 2.000 letras). É o que pode virar um <a href>.
function valida(url) {
  if (typeof url !== "string") return null;
  const u = url.trim();
  if (!u || u.length > MAX) return null;
  for (const c of u) { const k = c.codePointAt(0); if (k < 33 || k === 127 || '<>"`^|\\'.includes(c)) return null; }
  if (!/^https?:\/\//i.test(u)) return null;
  let p;
  try { p = new URL(u); } catch (e) { return null; }
  if (!/^https?:$/i.test(p.protocol) || !p.hostname) return null;
  return u;
}

const maiuscula = t => t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
// O endereço é do próprio PC (o iPhone não alcança): localhost, *.localhost, 127.x, 0.0.0.0 e o [::1]
const ehLocal = h => /^(localhost|.*\.localhost|0\.0\.0\.0|127(?:\.\d{1,3}){3}|\[::1\]|::1)$/i.test(h);
// A rede da Tailscale (100.64.0.0/10, a faixa CGNAT que ela usa) e os nomes MagicDNS (*.ts.net)
function ehTailscale(h) {
  const m = /^100\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/.exec(h);
  if (m) { const b = Number(m[1]); return b >= 64 && b <= 127; }
  return /(^|\.)ts\.net$/i.test(h);
}

// {tipo, icone, rotulo, host, fim, nota?} (konoha web/links.js:40-66, com o "local" e a nota da Tailscale do celular)
function info(url) {
  let u;
  try { u = new URL(url); } catch (e) { return {tipo: "web", icone: "🌐", rotulo: String(url).slice(0, 60), host: "", fim: String(url)}; }
  const host = u.hostname.replace(/^www\./, ""), caminho = (u.pathname === "/" ? "" : u.pathname) + u.search;
  const fim = host + (u.port ? ":" + u.port : "") + caminho;
  const base = qualTipo(u, host, fim);
  if (ehLocal(u.hostname)) {   // o iPhone não chega no 127.0.0.1 do PC: sem "Abrir", só Copiar
    const rotulo = base.tipo === "maquete" ? base.rotulo.replace(/^Abrir a /, "") : host + (u.port ? ":" + u.port : "");
    return {tipo: "local", icone: "🖥️", rotulo, host, fim, nota: TX.soPc};
  }
  if (ehTailscale(u.hostname)) base.nota = TX.tailscale;
  return base;
}
function qualTipo(u, host, fim) {
  const spot = u.searchParams.get("spot");
  if (u.port === "5190" || spot) {
    return {tipo: "maquete", icone: "🏗️", rotulo: "Abrir a Maquete Viva" + (spot ? " · " + maiuscula(spot) : ""), curto: "Maquete", host, fim};
  }
  if (/(^|\.)teamzone\./i.test(host) || /teamzone/i.test(host)) return {tipo: "teamzone", icone: "📊", rotulo: "Abrir o TeamZone", curto: "TeamZone", host, fim};
  if (host === "drive.google.com") return {tipo: "drive", icone: "📄", rotulo: "Abrir no Drive", curto: "Drive", host, fim};
  if (host === "docs.google.com") {
    const k = (u.pathname.match(/^\/(document|spreadsheets|presentation|forms)\//) || [])[1];
    const nome = {document: "Docs", spreadsheets: "Planilhas", presentation: "Apresentações", forms: "Formulários"}[k] || "Docs";
    return {tipo: "drive", icone: "📄", rotulo: "Abrir no Google " + nome, curto: nome, host, fim};
  }
  if (host === "github.com" || host.endsWith(".github.com")) {
    const p = u.pathname.split("/").filter(Boolean);
    let r = "Abrir no GitHub", curto = "GitHub";
    if (p.length >= 2) r += " · " + p[0] + "/" + p[1];
    if (p[2] === "pull" && p[3]) r += " · PR #" + p[3], curto = "PR #" + p[3];
    else if (p[2] === "issues" && p[3]) r += " · issue #" + p[3], curto = "issue #" + p[3];
    return {tipo: "github", icone: "🐙", rotulo: r, curto, host, fim};
  }
  if (host === "slack.com" || host.endsWith(".slack.com")) return {tipo: "slack", icone: "💬", rotulo: "Abrir no Slack", curto: "Slack", host, fim};
  return {tipo: "web", icone: "🌐", rotulo: host || fim, curto: host || "Site", host, fim};
}

// O rótulo dado (o texto do [rótulo](url) do markdown) só vale se não for a própria URL
const rotuloDado = (r, url) => {
  const t = String(r == null ? "" : r).replace(/\s+/g, " ").trim();
  return t && t !== url && !/^https?:\/\//i.test(t) ? t : "";
};

// O cartão (konoha web/links.js:71-87, em HTML para o Node testar): [ícone | rótulo + endereço (+ nota) | Abrir ↗] e o
// "Copiar". A âncora abre no navegador do iPhone (target="_blank", sem passar o endereço de onde veio); o "local" não tem
// <a>: o toque avisa que só abre no PC. URL que não passa no valida() → "" (quem chamou deixa o texto como está).
function cartaoHtml(url, {rotulo} = {}) {
  const v = valida(url);
  if (!v) return "";
  const i = info(v), rot = rotuloDado(rotulo, v) || i.rotulo;
  const nota = i.nota && i.tipo !== "local" ? `<span class="lk-nota">${esc(i.nota)}</span>` : "";
  const corpo = `<span class="lk-ico" aria-hidden="true">${esc(i.icone)}</span><span class="lk-txt"><span class="lk-rot">${esc(rot)}</span>`
    + `<span class="lk-end">${esc(i.fim)}</span>${nota}</span>`;
  const copiar = `<button type="button" class="lk-copiar" data-lk-copiar="${esc(v)}" aria-label="Copiar o link ${esc(i.fim)}">${esc(TX.copiar)}</button>`;
  if (i.tipo === "local") {   // um <button> (e não <a>): o gesto do balão (pegarBalao) já ignora botões
    return `<span class="lk-card lk-local"><button type="button" class="lk-abrir lk-so-pc" data-lk-so-pc="${esc(v)}" title="${esc(v)}"`
      + ` aria-label="${esc(rot)}: ${esc(TX.soPc)}">${corpo}<span class="lk-go">${esc(TX.soPcCurto)}</span></button>${copiar}</span>`;
  }
  return `<span class="lk-card lk-${esc(i.tipo)}"><a class="lk-abrir" href="${esc(v)}" target="_blank" rel="noopener noreferrer" title="${esc(v)}">`
    + `${corpo}<span class="lk-go" aria-hidden="true">${esc(TX.abrir)}<b>↗</b></span></a>${copiar}</span>`;
}

// O chip de uma linha para o link dentro de tabela (16/12, o mesmo do PC: konoha web/links.js, o cartão compacto): [ícone |
// nome curto | Abrir] e o botão de copiar. O nome é o rótulo dado (o [texto](url)) ou o serviço (Slack, Drive, Planilhas,
// GitHub, PR #n, o host). URL que não passa no valida() → "". Fora da tabela, o cartão é o de cartaoHtml, sem mudar.
// "copiar" é o HTML do botão (o markdown passa o ícone desenhado; o padrão é o ⧉).
function chipHtml(url, {rotulo, copiar} = {}) {
  const v = valida(url);
  if (!v) return "";
  const i = info(v), nome = rotuloDado(rotulo, v) || i.curto || i.host || "Site";
  const cp = `<button type="button" class="lk-copiar" data-lk-copiar="${esc(v)}" aria-label="Copiar o link ${esc(i.fim)}">${copiar || "⧉"}</button>`;
  const ico = `<span class="lk-ico" aria-hidden="true">${esc(i.icone)}</span>`;
  if (i.tipo === "local") {   // o endereço do próprio PC: sem Abrir, só o aviso (como o cartão)
    return `<span class="lk-card lk-compacto lk-local"><button type="button" class="lk-abrir lk-so-pc" data-lk-so-pc="${esc(v)}" title="${esc(v)}"`
      + ` aria-label="${esc(nome)}: ${esc(TX.soPc)}">${ico}<span class="lk-rot">${esc(nome)}</span><span class="lk-go">${esc(TX.soPcCurto)}</span></button>${cp}</span>`;
  }
  return `<span class="lk-card lk-compacto lk-${esc(i.tipo)}"><a class="lk-abrir" href="${esc(v)}" target="_blank" rel="noopener noreferrer" title="${esc(v)}"`
    + ` aria-label="${esc(nome)}: ${esc(TX.abrir)}">${ico}<span class="lk-rot">${esc(nome)}</span><span class="lk-go" aria-hidden="true">${esc(TX.abrir)}</span></a>${cp}</span>`;
}

// ---- o CSS (konoha web/links.css:1-23, nas cores escuras da página) --------------------------------------------------
// As cores da especificação (4.4), conferidas a 4,5:1 ou mais: web = o dourado da página com a letra #241A02 (9:1); Drive e
// Docs = #3D5AFE com branco (5,1:1); GitHub = #F4F6FB com #0B1E3F; Slack = #C9892B com #17130F (6,2:1); TeamZone = o
// --gold-2. Duas trocas, pelo contraste: a Maquete (#2FA866) leva letra escura #04170C (branco dava 3,0:1) e o "local"
// é um fundo escurecido rgba(0,0,0,.28) com o endereço em --muted (o rgba(255,255,255,.08) dava 4,2:1 no meu balão).
// O endereço não leva opacidade (no azul do Drive ela derrubava para 3,6:1).
const CSS = `
.lk-card{--lk-fundo:var(--gold,#E2B84A);--lk-tinta:#241A02;display:flex;align-items:stretch;gap:6px;margin:6px 0;width:min(100%,22rem);
  max-width:100%;white-space:normal;line-height:1.25;font-size:15px;text-align:left;vertical-align:top}
.lk-card .lk-abrir{flex:1;min-width:0;min-height:44px;display:flex;align-items:center;gap:9px;padding:6px 8px 6px 10px;border-radius:12px;
  text-decoration:none;text-align:left;font:inherit;background:var(--lk-fundo);color:var(--lk-tinta);box-shadow:0 1px 4px rgba(0,0,0,.35);cursor:pointer;
  transition:filter .15s ease,transform .15s ease;-webkit-touch-callout:none}
.bolha .lk-card a.lk-abrir,.bolha .lk-card a.lk-abrir:visited{color:var(--lk-tinta)}
.lk-card .lk-abrir:active{filter:brightness(.92);transform:scale(.985)}
.lk-card .lk-abrir:focus-visible,.lk-card .lk-copiar:focus-visible{outline:2px solid var(--gold-2,#F6D77E);outline-offset:2px}
.lk-ico{flex:none;font-size:20px;line-height:1}
.lk-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.lk-rot{font-weight:650;font-size:14.5px;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.lk-end{font:12px/1.3 ui-monospace,Menlo,Consolas,monospace;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lk-nota{font-size:12px;font-weight:600}
.lk-go{flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:38px;padding-left:8px;
  border-left:1px solid currentColor;font-size:12px;font-weight:700;line-height:1.1}
.lk-go b{font-size:16px;font-weight:700}
.lk-card .lk-copiar{flex:none;align-self:center;width:5em;min-width:44px;min-height:44px;padding:0 4px;border-radius:12px;font-size:12.5px;font-weight:650;
  color:var(--ink,#F4F6FB);background:var(--glass-2,rgba(255,255,255,.09));border:1px solid var(--stroke-2,rgba(255,255,255,.18));
  transition:background .15s ease}
.lk-card .lk-copiar:active{background:rgba(255,255,255,.16)}
.lk-card .lk-copiar.lk-ok{color:var(--green,#48D680);border-color:rgba(72,214,128,.55)}
.lk-drive{--lk-fundo:#3D5AFE;--lk-tinta:#fff}
.lk-github{--lk-fundo:#F4F6FB;--lk-tinta:#0B1E3F}
.lk-slack{--lk-fundo:#C9892B;--lk-tinta:#17130F}
.lk-maquete{--lk-fundo:#2FA866;--lk-tinta:#04170C}
.lk-teamzone{--lk-fundo:var(--gold-2,#F6D77E);--lk-tinta:#241A02}
.lk-local{--lk-fundo:rgba(0,0,0,.28);--lk-tinta:var(--ink,#F4F6FB)}
.lk-local .lk-abrir{box-shadow:none;border:1px dashed var(--stroke-2,rgba(255,255,255,.18))}
.lk-local .lk-end,.lk-local .lk-go{color:var(--muted,#9AA8C4)}
.lk-local .lk-go{border-left-color:var(--stroke-2,rgba(255,255,255,.18));font-weight:600;max-width:52px;text-align:center}
/* Dentro de tabela (16/12): o chip de uma linha, com o nome do serviço, o Abrir e o copiar (o do PC). Fora, nada muda. */
.lk-card.lk-compacto{display:inline-flex;align-items:center;gap:4px;width:auto;min-width:max-content;max-width:100%;margin:2px 0;vertical-align:middle;white-space:nowrap;line-height:1.2;font-size:14px}
.lk-card.lk-compacto .lk-abrir{flex:0 1 auto;min-width:0;min-height:36px;gap:6px;padding:4px 9px 4px 8px;border-radius:10px;box-shadow:none}
.lk-compacto .lk-ico{font-size:15px}
.lk-compacto .lk-rot{display:block;font-size:13.5px;font-weight:650;max-width:12rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;-webkit-line-clamp:unset}
.lk-compacto .lk-go{flex:none;font-size:12.5px;font-weight:700;border-left:0;padding-left:0;min-width:0}
.lk-card.lk-compacto .lk-copiar{flex:none;align-self:center;width:auto;min-width:36px;min-height:36px;padding:0 6px;font-size:14px;display:flex;align-items:center;justify-content:center}
.lk-compacto .lk-copiar svg{display:block}
@media (prefers-reduced-motion:reduce){.lk-card .lk-abrir,.lk-card .lk-copiar{transition:none}.lk-card .lk-abrir:active{transform:none}}
`;

// O <style id="estiloLinks"> no <head>, uma vez (no Node, sem document, não faz nada; como o chrome.js:145-150)
function instalarCss(d) {
  d = d || (typeof document !== "undefined" ? document : null);
  if (!d || !d.head || d.getElementById("estiloLinks")) return;
  const s = d.createElement("style");
  s.id = "estiloLinks";
  s.textContent = CSS;
  d.head.appendChild(s);
}

// ---- na tela ----------------------------------------------------------------------------------------------------------
let ctx = {};

function fragmento(d, html) {
  const t = d.createElement("template");
  t.innerHTML = html;   // só o HTML do cartaoHtml (tudo de fora passou pelo esc)
  return t.content;
}
// "(link)" vira só o botão e a pontuação da frase não fica sozinha numa linha (konoha web/app.js:116-127). No meu balão
// (white-space: pre-wrap), a quebra de linha colada no cartão sai também: o cartão já é uma linha só dele.
const depoisDoCartao = s => s.replace(/^[.,;:!?]+(?=\s|$)/, "").replace(/^[ \t]*(?:\r?\n)?/, "");
const antesDoCartao = s => s.replace(/[ \t]*\r?\n?[ \t]*$/, "");

// Os textos soltos com URL (o meu balão é texto puro; no do Claude, o que o markdown não fez âncora)
function trocarTextos(txt, d) {
  const nos = [];
  const w = d.createTreeWalker(txt, 4 /* NodeFilter.SHOW_TEXT */);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (!/https?:\/\//i.test(n.data)) continue;
    const pai = n.parentElement;
    if (pai && pai !== txt && pai.closest(PROIBIDO) && txt.contains(pai.closest(PROIBIDO))) continue;
    nos.push(n);
  }
  let feitos = 0;
  for (const n of nos) {
    // as partes: a URL que não passa no valida() volta a ser texto (e fica junto do texto de perto)
    const partes = [];
    for (const x of detectar(n.data)) {
      const html = x.url ? cartaoHtml(x.url) : "";
      const p = x.url && html ? {url: x.url, html} : {texto: x.url && !html ? x.url : x.texto};
      const ant = partes[partes.length - 1];
      if (p.texto !== undefined && ant && ant.texto !== undefined) ant.texto += p.texto; else partes.push(p);
    }
    if (!partes.some(p => p.url)) continue;
    partes.forEach((x, k) => {   // "(link)" vira só o botão, sem os parênteses soltos (konoha web/app.js:116-121)
      const a = partes[k - 1], b = partes[k + 1];
      if (x.url && a && /\($/.test(a.texto || "") && b && /^\)/.test(b.texto || "")) { a.texto = a.texto.slice(0, -1); b.texto = b.texto.slice(1); }
    });
    const frag = d.createDocumentFragment();
    partes.forEach((x, k) => {
      if (x.url) { frag.appendChild(fragmento(d, x.html)); feitos++; return; }
      let s = x.texto;
      if (partes[k - 1] && partes[k - 1].url) s = depoisDoCartao(s);
      if (partes[k + 1] && partes[k + 1].url) s = antesDoCartao(s);
      if (s) frag.appendChild(d.createTextNode(s));
    });
    n.parentNode.replaceChild(frag, n);
  }
  return feitos;
}

// As âncoras que o markdown já fez (markdown.js:42-59): viram o cartão, com o texto do [rótulo](url) como rótulo
function trocarAncoras(txt, d) {
  let feitos = 0;
  for (const a of [...txt.querySelectorAll("a[href]")]) {
    const fora = a.parentElement && a.parentElement.closest(PROIBIDO);
    if (fora && txt.contains(fora)) continue;   // código, tabela, outro cartão
    const href = a.getAttribute("href") || "";
    if (!/^https?:\/\//i.test(href)) continue;   // mailto: e o resto ficam como estão
    const html = cartaoHtml(href, {rotulo: a.textContent});
    if (!html) continue;
    const antes = a.previousSibling, depois = a.nextSibling;
    if (antes && antes.nodeType === 3 && depois && depois.nodeType === 3 && /\($/.test(antes.data) && /^\)/.test(depois.data)) {
      antes.data = antes.data.slice(0, -1); depois.data = depois.data.slice(1);
    }
    if (antes && antes.nodeType === 3) antes.data = antesDoCartao(antes.data);
    if (depois && depois.nodeType === 3) depois.data = depoisDoCartao(depois.data);
    a.parentNode.replaceChild(fragmento(d, html), a);
    feitos++;
  }
  return feitos;
}

// Depois do caixa.innerHTML: cada .txt de balão vira uma vez (data-lk). Devolve quantos cartões pôs.
function enfeitarDom(raiz) {
  if (!raiz || typeof raiz.querySelectorAll !== "function") return 0;
  const d = raiz.ownerDocument || (typeof document !== "undefined" ? document : null);
  if (!d) return 0;
  instalarCss(d);
  let n = 0;
  for (const txt of raiz.querySelectorAll(SELETOR + ":not([data-lk])")) {
    txt.setAttribute("data-lk", "1");
    if (!/https?:\/\//i.test(txt.textContent || "") && !txt.querySelector("a[href]")) continue;
    try { n += trocarAncoras(txt, d) + trocarTextos(txt, d); } catch (e) { /* um balão estranho não derruba o chat */ }
  }
  return n;
}

function avisar(msg, o) { if (typeof ctx.avisar === "function") ctx.avisar(msg, o || {}); }

// Copiar: a área de transferência do navegador; no iPhone antigo (ou sem permissão), o jeito antigo (textarea + copy)
function copiaAntiga(t) {
  if (typeof document === "undefined") return false;
  const ta = document.createElement("textarea");
  ta.value = t; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
  document.body.appendChild(ta);
  try { ta.select(); ta.setSelectionRange(0, t.length); return !!document.execCommand("copy"); }
  catch (e) { return false; }
  finally { ta.remove(); }
}
function copiarTexto(t) {
  if (typeof ctx.copiar === "function") return Promise.resolve().then(() => ctx.copiar(t)).then(r => r !== false, () => false);
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(t).then(() => true, () => copiaAntiga(t));
    }
  } catch (e) { /* segue para o jeito antigo */ }
  return Promise.resolve(copiaAntiga(t));
}
function copiarLink(botao, url) {
  return copiarTexto(url).then(ok => {
    if (ok) {
      avisar(TX.copiadoAviso, {ok: true});
      if (botao && botao.isConnected) {   // o botão diz "Copiado" por um instante (e volta)
        botao.textContent = TX.copiado; botao.classList.add("lk-ok");
        setTimeout(() => { botao.textContent = TX.copiar; botao.classList.remove("lk-ok"); }, 1600);
      }
    } else avisar(TX.naoCopiou(url), {erro: true});
    return ok;
  });
}

// Os toques (na captura do #dMsgs, antes do clique do balão da página): Copiar e o "só abre no PC". O "Abrir ↗" é uma
// âncora: o navegador abre sozinho (target="_blank"); aqui só não deixa o toque virar outra coisa no balão.
function tocar(e) {
  const alvo = e.target && e.target.closest ? e.target : null;
  if (!alvo) return;
  const cp = alvo.closest("[data-lk-copiar]");
  if (cp) { e.preventDefault(); e.stopPropagation(); copiarLink(cp, cp.getAttribute("data-lk-copiar")); return; }
  const pc = alvo.closest("[data-lk-so-pc]");
  if (pc) { e.preventDefault(); e.stopPropagation(); avisar(TX.soPcAviso, {}); return; }
  if (alvo.closest("a.lk-abrir")) e.stopPropagation();
}

// ctx: {msgs (o #dMsgs), avisar(msg, {ok|erro}), copiar?(texto) (para o teste: a área de transferência falsa)}
function ligar(c) {
  ctx = c || {};
  const m = ctx.msgs;
  instalarCss(m && m.ownerDocument);
  if (!m || typeof m.addEventListener !== "function" || m.__lkLigado) return;
  m.__lkLigado = true;
  m.addEventListener("click", tocar, true);
}

const Links = {TX, MAX, SELETOR, PROIBIDO, aparar, detectar, valida, info, ehLocal, ehTailscale, cartaoHtml, chipHtml, CSS, instalarCss,
               enfeitarDom, ligar, copiarLink, esc};
if (typeof module !== "undefined" && module.exports) module.exports = Links;
else raiz.Links = Links;
})(typeof window !== "undefined" ? window : globalThis);
