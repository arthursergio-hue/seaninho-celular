// Seaninho no celular: o modelo que a central está usando, embaixo da caixa do chat da central (16/12/2026, pedido do
// Arthur no painel, 10h2x: «Mostra aqui embaixo do chat qual modelo tá sendo usado, tipo o 4.5» e «Opus 5.5*»).
// A linha «modelo: Opus 5.5» sai do id REAL da última resposta da central (o message.model do .jsonl, lido pelo PC):
//   1) hoje.painel.modelo_central (o campo que o PC publica no retrato, ver celular/PUBLICAR.md), se vier;
//   2) sem ele (o PC de antes), o modelo da última fala do Claude na conversa da central (o conversa.py já o manda em
//      cada fala: «modelo»), que é o mesmo valor;
//   3) sem nenhum dos dois: «modelo: não sei ainda». Nunca um valor fixo.
// Traduz o id para o nome curto de tela (claude-opus-5-5 → Opus 5.5; claude-sonnet-5-5 → Sonnet 5.5; GLM e o modelo
// reserva → GLM 5.3); id desconhecido mostra o próprio id. Texto só por textContent (nada de innerHTML aqui).
// Os casos comuns estão em test_modelo_central.cjs (node) e a tela a 390 e 320 px em test_modelo_central.py.
(function (raiz) {
"use strict";

const NOMES = new Map([
  ["claude-opus-5-5", "Opus 5.5"],
  ["claude-sonnet-5-5", "Sonnet 5.5"],
]);
const GLM = "GLM 5.3";
const RX_ID = /^[A-Za-z0-9][A-Za-z0-9._:@/+-]{0,63}$/;
const SEM_ID = new Set(["<synthetic>"]);
const NAO_SEI = "não sei ainda";
const MAX_NOME = 40;

const obj = v => !!v && typeof v === "object" && !Array.isArray(v);
const umaLinha = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const curto = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

// O id do modelo que vale ('' para vazio, torto ou '<synthetic>')
function idValido(v) {
  const t = typeof v === "string" ? v.trim() : "";
  if (!t || SEM_ID.has(t.toLowerCase()) || !RX_ID.test(t)) return "";
  return t;
}

// O nome curto de tela de um id ('' sem id que valha)
function nomeDoModelo(id) {
  const t = idValido(id);
  if (!t) return "";
  const k = t.toLowerCase();
  if (NOMES.has(k)) return NOMES.get(k);
  if (k === "reserva" || k.includes("glm")) return GLM;
  return curto(umaLinha(t), MAX_NOME);
}

// O id da central agora: o campo do PC (painel.modelo_central), senão a última fala do Claude da conversa; '' sem nenhum
function modeloDaCentral(painel, conversa) {
  const doPc = obj(painel) ? idValido(painel.modelo_central) : "";
  if (doPc) return doPc;
  const c = Array.isArray(conversa) ? conversa : [];
  for (let i = c.length - 1; i >= 0; i--) {
    const m = c[i];
    if (obj(m) && m.de === "claude") {
      const id = idValido(m.modelo);
      if (id) return id;
    }
  }
  return "";
}

// A linha de texto embaixo da caixa
function texto(id) {
  return "modelo: " + (nomeDoModelo(id) || NAO_SEI);
}

// Pinta a linha no elemento: só na central (central: true); fora dela, o elemento fica escondido e vazio
function pintar(el, {central, painel, conversa} = {}) {
  if (!el) return;
  if (!central) {
    el.textContent = "";
    el.classList.add("hidden");
    return;
  }
  el.textContent = texto(modeloDaCentral(painel, conversa));
  el.classList.remove("hidden");
}

// A linha «hora · Hokage · ● Opus 5.5» embaixo de cada fala do Claude na central (16/12, o pedido do Arthur às 10h3x: uma
// linha em toda mensagem, e ela diz quem falou). `quem` é «Hokage» (a central) ou «Chat reserva»; sem `quem`, não sai
// linha nenhuma (sem a marca, não se diz quem foi). `nome` é o nome curto do modelo DESTA fala (o l.modelo do balão),
// ou «não sei ainda». Texto por esc(): a linha é montada como HTML dentro do balão, que já é escapado pelo desenharLinha.
function pe(l, {quem, nome} = {}) {
  if (!l || typeof l !== "object" || l.de !== "claude" || !quem) return "";
  const m = umaLinha(nome) || NAO_SEI;
  return `<span class="mc-pe"> · ${esc(quem)} · <span class="mc-mod">● ${esc(m)}</span></span>`;
}
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]));

const ModeloCentral = {NOMES, GLM, NAO_SEI, idValido, nomeDoModelo, modeloDaCentral, texto, pintar, pe};
if (typeof module !== "undefined" && module.exports) module.exports = ModeloCentral;
else raiz.ModeloCentral = ModeloCentral;
})(typeof window !== "undefined" ? window : globalThis);
