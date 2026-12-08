// Seaninho no celular: o lápis nas fotos da conversa (04/12/2026, pedido do Arthur das 07h33 para o chat da Orquestradora;
// especificação C:\dev\_scratch\celular-orq-0412\specs\A-chat-grupo.md, seções 3.9 e 4.5, tarefa T5).
// "Não crie, copie": a referência é a Orquestradora do PC (C:\dev\konoha-local):
//   - web/app.js:281-288    lapis(): o botão de lápis sobre a imagem, que abre o editor de marcações direto;
//   - web/app.js:331-345    o lápis em cada imagem da conversa (o .com-lapis);
//   - web/app.js:476-484    o lápis no anexo (no celular ele já existe: o .anexo-marcar do index.html, desenharAnexos);
//   - web/responder.css:82-86  o desenho (círculo sobre a foto, no canto de baixo à direita);
//   - README.md:60-66       "O lápis (no anexo e nas imagens da conversa) abre o editor."
// No celular o desenho é o do .anexo-marcar que a página já tem (index.html, a regra .anexo-marcar): 44 x 44 de toque, o
// círculo escuro rgba(5,12,36,.78) com o lápis branco de 16 px. Uma troca, pelo toque de 44 px: o botão fica em right:0 e
// bottom:0 (a .foto-celula tem overflow:hidden, e o -4px do anexo cortaria o toque para 40 px); o círculo (30 px) fica
// a 7 px do canto, como o right:6px/bottom:6px do Konoha.
// O toque abre o editor (o marcar.js de sempre, pela marcar() da página, que manda para a conversa aberta); o visor continua
// com o ✏ Marcar dele. Só aparece quando a conversa aceita mandar (podeMandar), nas 4 fotos à mostra da grade e com a foto já
// carregada (sem o borrado de "carregando" nem o ↻ de erro). A parte pura (deveTer, botaoHtml) é testada no Node
// (test_lapis.cjs); a de tela roda depois do innerHTML do chat.
(function (raiz) {
"use strict";

const TX = {
  rotulo: "Marcar esta imagem",
  titulo: "Marcar (lápis)",
  naoRecebe: "A conversa não está recebendo agora: o lápis volta quando ela puder receber.",
  semFoto: "Essa imagem saiu da conversa: toque nela de novo.",
  erro: m => "Não consegui abrir o editor: " + m,
};
const ESPERA_ARRASTO = 350;   // o fim de um arrasto (ou do toque longo) não é um toque (o mesmo do clique da página)
const SELETOR = ".linha-msg .fotos .foto-celula";
// O lápis do marcar.js (ICONE.lapis e o svg() de lá), para o módulo andar sozinho quando o Marcar não estiver carregado
const ICONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'
  + ' aria-hidden="true"><path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/></svg>';

const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]));

// ---- a parte pura ---------------------------------------------------------------------------------------------------
// A foto ganha o lápis? Precisa do id do visor (data-ver), da foto já carregada e da conversa aceitando mandar.
function deveTer(celula, {pode} = {}) {
  const c = celula || {};
  if (!c.ver || typeof c.ver !== "string") return false;
  if (c.estado === "carregando" || c.estado === "erro") return false;
  return typeof pode === "function" ? !!pode() : !!pode;
}
// O ícone vem do código (Marcar.icone("lapis")); mesmo assim, só entra um <svg> sem script nem on*=, senão o de cá
const svgOk = s => typeof s === "string" && /^\s*<svg[\s>]/i.test(s) && !/<\s*script|\son[a-z]+\s*=|javascript:|<\s*foreignObject/i.test(s);
function botaoHtml(ver, iconeSvg) {
  return `<button type="button" class="lp-lapis" data-lapis="${esc(ver)}" aria-label="${esc(TX.rotulo)}" title="${esc(TX.titulo)}">`
    + `${svgOk(iconeSvg) ? iconeSvg : ICONE}</button>`;
}

// ---- o CSS (o .anexo-marcar da página + konoha web/responder.css:82-86) ---------------------------------------------
const CSS = `
.foto-celula>.lp-lapis{position:absolute;right:0;bottom:0;z-index:2;width:44px;height:44px;padding:0;margin:0;border:0;background:none;
  display:grid;place-items:center;isolation:isolate;color:#fff;line-height:1;cursor:pointer;-webkit-touch-callout:none}
.foto-celula>.lp-lapis::before{content:"";position:absolute;inset:7px;z-index:-1;border-radius:50%;background:rgba(5,12,36,.78);
  border:1px solid rgba(255,255,255,.35);box-shadow:0 1px 4px rgba(0,0,0,.45);transition:background .15s ease,transform .15s ease}
.foto-celula>.lp-lapis svg{width:16px;height:16px;display:block}
.foto-celula>.lp-lapis:active{color:#0B1E3F}
.foto-celula>.lp-lapis:active::before{background:var(--gold,#E2B84A);transform:scale(.92)}
.foto-celula>.lp-lapis:focus-visible{outline:none}
.foto-celula>.lp-lapis:focus-visible::before{box-shadow:0 0 0 2px var(--gold-2,#F6D77E)}
.foto-celula.carregando>.lp-lapis,.foto-celula.erro>.lp-lapis{display:none}
@media (prefers-reduced-motion:reduce){.foto-celula>.lp-lapis::before{transition:none}.foto-celula>.lp-lapis:active::before{transform:none}}
`;

// O <style id="estiloLapis"> no <head>, uma vez (no Node, sem document, não faz nada; como o chrome.js:145-150)
function instalarCss(d) {
  d = d || (typeof document !== "undefined" ? document : null);
  if (!d || !d.head || d.getElementById("estiloLapis")) return;
  const s = d.createElement("style");
  s.id = "estiloLapis";
  s.textContent = CSS;
  d.head.appendChild(s);
}

// ---- na tela ----------------------------------------------------------------------------------------------------------
let ctx = null;
const pode = () => !!(ctx && typeof ctx.pode === "function" && ctx.pode());
const avisar = (msg, o) => { if (ctx && typeof ctx.avisar === "function") ctx.avisar(msg, o || {}); };
function icone() {
  try { return ctx && typeof ctx.icone === "function" ? ctx.icone() : ""; } catch (e) { return ""; }
}

// Depois do caixa.innerHTML: um lápis em cada foto à mostra (a grade só desenha 4). Devolve quantos pôs.
function enfeitarDom(raiz) {
  if (!ctx || !raiz || typeof raiz.querySelectorAll !== "function") return 0;
  instalarCss(raiz.ownerDocument);
  if (!pode()) return 0;
  const svg = icone();
  let n = 0;
  for (const cel of raiz.querySelectorAll(SELETOR)) {
    if ([...cel.children].some(x => x.classList && x.classList.contains("lp-lapis"))) continue;
    const img = cel.querySelector("img[data-ver]");
    const estado = cel.classList.contains("carregando") ? "carregando" : cel.classList.contains("erro") ? "erro" : "";
    const ver = img ? img.getAttribute("data-ver") : "";
    if (!deveTer({ver, estado}, {pode: true})) continue;
    cel.insertAdjacentHTML("beforeend", botaoHtml(ver, svg));
    n++;
  }
  return n;
}

// O toque (na captura do #dMsgs, antes do clique da página, que abriria o visor): abre o editor direto
function tocar(e) {
  const b = e.target && e.target.closest ? e.target.closest("[data-lapis]") : null;
  if (!b || !ctx || !ctx.msgs || !ctx.msgs.contains(b)) return;
  e.preventDefault(); e.stopPropagation();
  const ha = typeof ctx.arrastouHa === "function" ? Number(ctx.arrastouHa()) : Infinity;
  if (ha >= 0 && ha < ESPERA_ARRASTO) return;
  if (!pode()) { avisar(TX.naoRecebe, {erro: true}); return; }
  if (typeof ctx.marcar !== "function") return;
  let r;
  try { r = ctx.marcar(b.getAttribute("data-lapis")); }
  catch (err) { avisar(TX.erro(err && err.message ? err.message : String(err)), {erro: true}); return; }
  if (r === false) avisar(TX.semFoto, {erro: true});
  else if (r && typeof r.then === "function") r.then(null, err => avisar(TX.erro(err && err.message ? err.message : String(err)), {erro: true}));
}

// ctx: {msgs (o #dMsgs), pode() (podeMandar), marcar(ver) (abre o editor com a foto do fotosNaTela), icone() (o
// Marcar.icone("lapis")), avisar(msg, {erro}), arrastouHa?() (ms desde o último arrasto de balão)}
function ligar(c) {
  ctx = c || {};
  const m = ctx.msgs;
  instalarCss(m && m.ownerDocument);
  if (!m || typeof m.addEventListener !== "function" || m.__lpLigado) return;
  m.__lpLigado = true;
  m.addEventListener("click", tocar, true);
}

const Lapis = {TX, SELETOR, ICONE, ESPERA_ARRASTO, deveTer, botaoHtml, CSS, instalarCss, enfeitarDom, ligar, esc};
if (typeof module !== "undefined" && module.exports) module.exports = Lapis;
else raiz.Lapis = Lapis;
})(typeof window !== "undefined" ? window : globalThis);
