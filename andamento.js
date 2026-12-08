// Seaninho no celular: o bloco "▶ Andamento" do Início (o que roda agora, ao vivo) e o indicador na peça da galeria
// (07/12/2026, especificação B, tarefa 3; pedido do Arthur de 04/12, 07h40: "a home com as sessões, o andamento e as contas").
// "Não crie, copie": é o "Ao vivo" da Orquestradora do PC (C:\dev\konoha-local), no tamanho de um bloco:
// - o "Agora" com o ponto que pulsa, a barra e as imagens chegando: web\aovivo.js 41-148 e aovivo.css 13-16 (.av-ponto.vivo,
//   @keyframes av-pulso); o "há N s / há N min / há N h N min" do aovivo.js 26-33;
// - o mini-indicador do cartão (o passo, a barrinha, a miniatura da imagem de menos de 1 h, "quente" = trabalhando ou
//   gravou há menos de 5 min): aovivo.js 166-183 — aqui é o mini(s, p, agora) que a galeria (galeria_sessoes.js) desenha;
// - a barra do workflow e o "agora" em palavras: os de sempre da aba Workflows (workflows.js 1171-1194 barraDaFrente, 1519
//   agoraDaFrente, 1513 imagensDaFrente, 1211-1220 sinalDaSessao, 1243-1282 vistaDasFrentes), para o bloco dizer o mesmo
//   que o cartão da frente; o vermelho dos 20 min sem gravar é o SEM_NOVIDADE_MIN de lá.
// Sem o painel "Ao vivo" passo a passo do Konoha (o agente não publica os passos: especificação B, seção 3, item 1): o
// bloco usa o "agora" do workflow e, sem ele, o último pedido. Só leitura, como o Konoha (README 348).
// Sem tela aqui (testado no Node: test_andamento.cjs); o vigiar(raiz, foto) pede as miniaturas pela mesma fila da galeria.
(function (raiz) {
"use strict";

const MAX = 5;                  // até 5 linhas; o resto vira "mais N ›" (a aba Workflows)
const SEM_NOVIDADE_MIN = 20;    // trabalhando sem gravar há 20 min ou mais: vermelho (o mesmo da aba Workflows)
const QUENTE_S = 300;           // gravou há menos de 5 min: a peça ainda mostra o passo (aovivo.js 170)
const THUMB_S = 3600;           // a miniatura na peça só para imagem de menos de 1 h (aovivo.js 178)
const PEDIU_MAX = 90;           // o último pedido, em 90 letras

const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]));
const txt = (v, n) => { const t = String(v == null ? "" : v).replace(/\s+/g, " ").trim(); return n && t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t; };
const arr = v => Array.isArray(v) ? v : [];
const obj = v => !!v && typeof v === "object" && !Array.isArray(v);
const fn = f => typeof f === "function";
const tem = (o, k) => obj(o) && Object.prototype.hasOwnProperty.call(o, k);
const seg = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? (n > 1e11 ? n / 1000 : n) : 0; };
const hex = v => typeof v === "string" && /^[0-9a-f]{8,64}$/i.test(v) ? v : "";
const painelDe = p => (p && p.hoje && p.hoje.painel) || {};
const listaPcs = pcs => (Array.isArray(pcs) ? pcs : Object.values(pcs || {})).filter(p => p && p.pc);

// O sinal da sessão no PC dela (o sinalDaSessao do workflows.js 1211-1220): pela id inteira; o maestro às vezes guarda só
// o começo (8 letras ou mais): vale a única que começa com ele (duas ou mais: nenhuma).
function sinalDe(p, sid) {
  const sinais = painelDe(p).sinais, ss = obj(sinais) && obj(sinais.sessoes) ? sinais.sessoes : {};
  const s = String(sid || "");
  let sinal = s && tem(ss, s) ? ss[s] : null;
  if (sinal == null && s.length >= 8) {
    const ks = Object.keys(ss).filter(k => k.startsWith(s));
    sinal = ks.length === 1 ? ss[ks[0]] : null;
  }
  return obj(sinal) ? sinal : null;
}
// "agora", "há 40 s", "há 3 min", "há 2 h 5 min" (aovivo.js 26-33; sem os segundos depois do 1º minuto: o celular
// redesenha a cada 4 s). `t`: época da gravação (s); `agora`: ms.
function haTexto(t, agora) {
  t = seg(t);
  if (!t) return "";
  const s = Math.max(0, Math.round((Number(agora) || Date.now()) / 1000 - t));
  if (s < 5) return "agora";
  if (s < 60) return `há ${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60);
  return `há ${h} h${m % 60 ? ` ${m % 60} min` : ""}`;
}
const minutos = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`;
// As imagens do sinal, a mais nova primeiro: [{id, mini, t (s)}]
const imagensDo = sinal => arr(sinal && sinal.imgs).filter(obj).map(x => ({id: hex(x.id), mini: hex(x.mini), t: seg(x.t)}))
  .filter(x => x.mini || x.id).sort((a, b) => b.t - a.t);
const rodandoWf = wf => obj(wf) && wf.estado === "rodando";
// A barra do workflow (a do Workflows.barraDaFrente; sem o workflows.js, a mesma conta curta: "▰▰▱ 3/8 · fase")
function barraWf(wf, agora, W) {
  if (!obj(wf)) return "";
  if (W && fn(W.barraDaFrente)) return W.barraDaFrente(wf, 0, agora) || "";
  const feitos = Math.max(0, parseInt(wf.feitos, 10) || 0), total = Math.max(0, parseInt(wf.total, 10) || 0), partes = [];
  if (total) { let n = Math.round(8 * feitos / total); if (feitos > 0 && !n) n = 1; if (feitos < total && n === 8) n = 7; n = Math.min(8, Math.max(0, n)); partes.push("▰".repeat(n) + "▱".repeat(8 - n) + ` ${feitos}/${total}`); }
  if (txt(wf.fase)) partes.push(txt(wf.fase, 40));
  return partes.join(" · ");
}
const agoraWf = wf => rodandoWf(wf) ? txt(wf.agora, 100) : "";
// a sessão da frente entre as do PC dela: a id inteira ou o começo único de 8+ letras (o sessaoDaFrente do workflows.js)
function sessaoDaFrente(pc, sid, sessoes) {
  sid = String(sid || "");
  if (!sid) return null;
  const ss = sessoes.filter(s => s.pc === pc);
  const exata = ss.find(s => String(s.id) === sid);
  if (exata || sid.length < 8) return exata || null;
  const c = ss.filter(s => String(s.id || "").startsWith(sid));
  return c.length === 1 ? c[0] : null;
}

// As linhas do bloco: (1) as frentes do maestro trabalhando ou "sem novidade" (os itens do Workflows.vistaDasFrentes) e
// (2) as sessões trabalhando que não são de nenhuma frente. Ordem: as com workflow rodando antes, depois pela última
// gravação (o mexeu mais novo). Devolve {itens (até 5), mais (as que passaram), total}.
// Cada item: {tipo: "frente"|"sessao", chave (frente) ou pc+id (sessão), titulo, barra, agora, pediu, mexeu (s),
// semNovidadeMin, vermelho, rodando, pc, mini (a id da miniatura), limite ("no limite · volta 18h50" ou "")}.
// ctx: {agora (ms), Workflows, max, limite(s) (o Limite.daSessao da página: {rotulo, tipo, …}, {} ou null)}.
// 07/12 (a conferência dos prints): a sessão parada no limite segue na lista, mas diz "no limite · volta HHhMM" (o cartão,
// a galeria e o topo do chat dizem o mesmo), com o ponto âmbar parado, e nunca "trabalhando" nem "sem novidade".
function rotuloLimite(s, ctx) {
  const l = s && fn(ctx.limite) ? ctx.limite(s) : null;
  if (!l) return "";
  return obj(l) && txt(l.rotulo) ? txt(l.rotulo, 60) : "no limite";
}
function linhas(dados, ctx = {}) {
  dados = obj(dados) ? dados : {};
  const agora = Number(ctx.agora) || Date.now(), W = ctx.Workflows || null, max = Number(ctx.max) > 0 ? Math.floor(ctx.max) : MAX;
  const sessoes = arr(dados.sessoes).filter(s => obj(s) && s.id), porPc = new Map(listaPcs(dados.pcs).map(p => [p.pc, p]));
  const out = [], daFrente = new Set();
  arr(dados.frentes).forEach((it, i) => {
    if (!obj(it)) return;
    const pc = String(it.pc || ""), sid = String((obj(it.f) && it.f.sessao) || it.sessao || "");
    const dela = sessaoDaFrente(pc, sid, sessoes);
    if (dela) daFrente.add(`${dela.pc}|${dela.id}`);
    if (it.grupo !== "trabalhando" && it.grupo !== "sem_novidade") return;
    const wf = obj(it.wf) ? it.wf : null;
    const imgs = W && fn(W.imagensDaFrente) ? arr(W.imagensDaFrente(it)) : imagensDo(it.sinal);
    const snm = it.sem_novidade_min == null || !Number.isFinite(Number(it.sem_novidade_min)) ? null : Math.max(0, Math.floor(Number(it.sem_novidade_min)));
    const limite = rotuloLimite(dela, ctx);
    out.push({tipo: "frente", chave: String(it.chave || ""), titulo: txt(it.titulo, 80) || "Frente sem nome",
      barra: txt(it.barra) || barraWf(wf, agora, W), agora: W && fn(W.agoraDaFrente) ? txt(W.agoraDaFrente(it), 100) : agoraWf(wf),
      pediu: "", mexeu: seg(it.mexeu), semNovidadeMin: snm, vermelho: !limite && (it.grupo === "sem_novidade" || (snm != null && snm >= SEM_NOVIDADE_MIN && !it.congelado)),
      rodando: !limite && rodandoWf(wf), pc, mini: imgs[0] ? (hex(imgs[0].mini) || hex(imgs[0].id)) : "", limite, i});
  });
  sessoes.forEach((s, i) => {
    if (s.desligado || s.estado !== "trabalhando" || daFrente.has(`${s.pc}|${s.id}`)) return;
    const p = porPc.get(s.pc), sinal = p ? sinalDe(p, s.id) : null, wf = sinal && obj(sinal.wf) ? sinal.wf : null;
    const mexeu = sinal ? seg(sinal.mexeu) : 0;
    const snm = mexeu ? Math.max(0, Math.floor((agora / 1000 - mexeu) / 60)) : null;
    const imgs = imagensDo(sinal), limite = rotuloLimite(s, ctx);
    // 07/12 (o cético do pedido, F1): o nome que a página dá (a central diz "Hokage", não o título automático do Claude Code)
    out.push({tipo: "sessao", pc: String(s.pc || ""), id: String(s.id), titulo: txt(fn(ctx.nomeDe) ? ctx.nomeDe(s) : (s.titulo || s.nome), 80) || "Sessão",
      barra: barraWf(wf, agora, W), agora: agoraWf(wf), pediu: txt(s.pedido || s.detalhe, PEDIU_MAX), mexeu, semNovidadeMin: snm,
      vermelho: !limite && snm != null && snm >= SEM_NOVIDADE_MIN, rodando: !limite && rodandoWf(wf), mini: imgs[0] ? (imgs[0].mini || imgs[0].id) : "",
      limite, i: 1000 + i});
  });
  out.sort((a, b) => (b.rodando - a.rodando) || (b.mexeu - a.mexeu) || (a.i - b.i));
  out.forEach(x => delete x.i);
  return {itens: out.slice(0, max), mais: Math.max(0, out.length - max), total: out.length};
}

// O indicador na peça da galeria (aovivo.js 166-183): {passo, pct (0 a 1, com o workflow rodando), quente, parou, thumb
// (a id da miniatura de menos de 1 h)}, ou null quando a sessão não está quente (nem trabalhando, nem gravou há menos de
// 5 min) ou o PC está desligado. Sem o "agora" do workflow, o passo é "trabalhando".
function mini(s, p, agora) {
  if (!obj(s) || s.desligado) return null;
  agora = Number(agora) || Date.now();
  const sinal = p ? sinalDe(p, s.id) : null, mexeu = sinal ? seg(sinal.mexeu) : 0;
  const trabalhando = s.estado === "trabalhando";
  const quente = trabalhando || (mexeu > 0 && agora / 1000 - mexeu < QUENTE_S);
  if (!quente) return null;
  const wf = sinal && obj(sinal.wf) ? sinal.wf : null, rodando = rodandoWf(wf);
  const feitos = wf ? Math.max(0, parseInt(wf.feitos, 10) || 0) : 0, total = wf ? Math.max(0, parseInt(wf.total, 10) || 0) : 0;
  const passo = (rodando && (txt(wf.agora, 60) || txt(wf.fase, 60))) || (trabalhando ? "trabalhando" : `gravou ${haTexto(mexeu, agora)}`);
  const nova = imagensDo(sinal).find(x => x.t && agora / 1000 - x.t < THUMB_S);
  return {passo, pct: rodando && total ? Math.min(1, feitos / total) : null, quente: true, parou: !trabalhando && !rodando,
    thumb: nova ? (nova.mini || nova.id) : ""};
}

// Uma linha: a frente abre o detalhe dela (o link #frente=<chave>, que o hashchange da página já trata); a sessão sem
// frente abre a conversa (data-abrir, que o Início já trata).
function linhaHtml(l, ctx, agora) {
  const pc = l.pc ? txt(fn(ctx.nomePc) ? ctx.nomePc(l.pc) : l.pc, 20) : "";
  const ponto = l.limite ? `<span class="an-ponto lim" aria-hidden="true"></span>`
    : l.vermelho ? `<span class="an-ponto parado" aria-hidden="true">◌</span>` : `<span class="an-ponto vivo" aria-hidden="true"></span>`;
  let corpo = `<b>${esc(l.titulo)}</b>`;
  let meta;
  if (l.limite) {   // parada no limite: quando volta, e quando escreveu por último
    corpo += `<span class="an-pediu an-lim">${esc(l.limite)}</span>`;
    meta = `<span class="an-meta">${esc([l.mexeu ? `escreveu ${haTexto(l.mexeu, agora)}` : "", pc].filter(Boolean).join(" · "))}</span>`;
  } else if (l.vermelho) meta = `<span class="an-meta an-sem">sem novidade${l.semNovidadeMin != null ? ` há ${minutos(l.semNovidadeMin)}` : ""}${pc ? " · " + esc(pc) : ""}</span>`;
  else {
    if (l.barra) corpo += `<span class="an-barra">${esc(l.barra)}</span>`;
    if (l.agora) corpo += `<span class="an-agora">agora: ${esc(l.agora)}</span>`;
    else if (l.pediu) corpo += `<span class="an-pediu">${l.tipo === "sessao" && !l.barra ? "trabalhando · " : ""}pediu: ${esc(l.pediu)}</span>`;
    else if (l.tipo === "sessao" && !l.barra) corpo += `<span class="an-pediu">trabalhando</span>`;
    meta = `<span class="an-meta">${esc([l.mexeu ? `escreveu ${haTexto(l.mexeu, agora)}` : "", pc].filter(Boolean).join(" · "))}</span>`;
  }
  const thumb = l.mini ? `<span class="an-mini" data-an-mini="${esc(l.mini)}" aria-hidden="true"></span>` : "";
  const dentro = `${ponto}<span class="an-tx">${corpo}${meta}</span>${thumb}`;
  const voz = esc([l.titulo, l.limite || (l.vermelho ? `sem novidade${l.semNovidadeMin != null ? " há " + minutos(l.semNovidadeMin) : ""}` : (l.agora || l.pediu || "trabalhando")), pc].filter(Boolean).join(", "));
  const cls = `an-lin${l.vermelho ? " vermelho" : ""}${l.limite ? " lim" : ""}`;
  return l.tipo === "frente"
    ? `<a class="${cls}" href="#frente=${esc(encodeURIComponent(l.chave))}" aria-label="${voz}">${dentro}</a>`
    : `<button type="button" class="${cls}" data-abrir-pc="${esc(l.pc)}" data-abrir="${esc(l.id)}" aria-label="${voz}">${dentro}</button>`;
}
// O bloco do Início (#p-andamento). dados: {frentes (os itens do Workflows.vistaDasFrentes), sessoes, pcs};
// ctx: {agora, nomePc, Workflows, ocio()}. Vazio: "Nada rodando agora." com o Hokage em repouso.
function bloco(dados, ctx = {}) {
  const agora = Number(ctx.agora) || Date.now(), r = linhas(dados, ctx);
  const cab = `<h3>▶ Andamento <button type="button" class="ir an-ir" data-ir="Workflows">Workflows ›</button></h3>`;
  if (!r.itens.length) {
    const rosto = fn(ctx.ocio) ? String(ctx.ocio() || "") : "";
    return `<section class="bloco an-bloco">${cab}<p class="an-vazio">${rosto}<span>Nada rodando agora.</span></p></section>`;
  }
  return `<section class="bloco an-bloco">${cab}<div class="an-lista">${r.itens.map(l => linhaHtml(l, ctx, agora)).join("")}</div>`
    + (r.mais ? `<button type="button" class="an-mais" data-ir="Workflows">mais ${r.mais} ›</button>` : "") + `</section>`;
}

// As miniaturas ([data-an-mini]) que aparecem na tela: pela mesma fila da galeria (2 pedidos de cada vez para os dois
// blocos, a url guardada entra na hora); sem o galeria_sessoes.js, uma fila igual aqui.
const F = {cache: new Map(), falhou: new Map(), voando: new Set(), pendentes: [], io: null};
function vigiar(raizEl, foto) {
  if (!raizEl || !raizEl.querySelectorAll || !fn(foto)) return;
  if (raiz.GaleriaSessoes && fn(raiz.GaleriaSessoes.observar)) return raiz.GaleriaSessoes.observar(raizEl, foto);
  const por = (el, url) => { if (url && /^(data:image\/|blob:)/.test(url) && el.dataset.anOk !== el.dataset.anMini) { el.dataset.anOk = el.dataset.anMini; el.style.backgroundImage = `url("${url}")`; el.classList.add("an-ok"); } };
  const bombear = () => {
    while (F.voando.size < 2 && F.pendentes.length) {
      const id = F.pendentes.shift();
      if (F.cache.has(id) || F.voando.has(id)) continue;
      F.voando.add(id);
      Promise.resolve().then(() => foto(id)).then(url => {
        if (url) { F.cache.set(id, String(url)); if (F.cache.size > 40) F.cache.delete(F.cache.keys().next().value); }
        else F.falhou.set(id, Date.now() + 60000);
        for (const el of (raiz.document ? raiz.document.querySelectorAll(`[data-an-mini="${id}"]`) : [])) por(el, F.cache.get(id));
      }, () => F.falhou.set(id, Date.now() + 60000)).finally(() => { F.voando.delete(id); bombear(); });
    }
  };
  const pedir = id => { if (id && !F.cache.has(id) && !F.voando.has(id) && (F.falhou.get(id) || 0) <= Date.now() && !F.pendentes.includes(id)) { F.pendentes.push(id); bombear(); } };
  if (!F.io && typeof IntersectionObserver === "function") F.io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) pedir(hex(e.target.dataset.anMini)); }, {rootMargin: "100px 0px"});
  for (const el of raizEl.querySelectorAll("[data-an-mini]")) {
    const id = hex(el.dataset.anMini);
    if (!id) continue;
    if (F.cache.has(id)) { por(el, F.cache.get(id)); continue; }
    if (F.io) F.io.observe(el); else pedir(id);
  }
}

const CSS = `
/* o Andamento (andamento.js): o "Ao vivo" do Konoha (aovivo.js 41-148, aovivo.css 13-16) no tamanho de um bloco */
.an-bloco h3 .an-ir{min-height:44px;margin:-12px -4px -12px auto;padding:0 6px;font-size:13.5px;font-weight:600;color:var(--gold-2)}
.an-lista{display:flex;flex-direction:column}
.an-lin{display:flex;align-items:flex-start;gap:10px;width:100%;min-height:48px;padding:10px 0;border-top:1px solid var(--stroke);text-align:left;color:var(--ink);text-decoration:none}
.an-lin:first-child{border-top:0;padding-top:2px}
.an-lin:active{background:var(--glass-2)}
.an-ponto{flex:none;width:9px;height:9px;margin-top:7px;border-radius:50%;background:var(--muted)}
.an-ponto.vivo{background:var(--green);animation:an-pulso 1.6s ease-out 4}
@keyframes an-pulso{0%{box-shadow:0 0 0 0 rgba(72,214,128,.55)}70%{box-shadow:0 0 0 8px rgba(72,214,128,0)}100%{box-shadow:0 0 0 0 rgba(72,214,128,0)}}
.an-ponto.parado{width:auto;height:auto;margin-top:0;background:none;color:#FF9C93;font-size:15px;line-height:1.35}
.an-ponto.lim{background:#F2A93B}
.an-pediu.an-lim{color:#F5B95A;font-weight:600}
.an-tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.an-tx b{font-size:15px;font-weight:600;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.an-barra{font:12px/1.45 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:#C9D3E6;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}
.an-agora,.an-pediu{font-size:13.5px;line-height:1.35;color:#DCE3F0;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}
.an-meta{font-size:12px;color:var(--muted)}
.an-meta.an-sem{color:#FF9C93;font-weight:600}
.an-mini{flex:none;width:40px;height:40px;border-radius:8px;background:rgba(255,255,255,.06) center/cover no-repeat;border:1px solid var(--stroke)}
.an-mais{display:block;margin:2px 0 -6px auto;min-height:44px;padding:0 6px;color:var(--gold-2);font-size:14px;font-weight:600}
.an-vazio{display:flex;align-items:center;gap:8px;margin:0;min-height:36px;font-size:14px;color:var(--muted)}
@media (prefers-reduced-motion:reduce){.an-ponto.vivo{animation:none}}
`;

const Andamento = {MAX, SEM_NOVIDADE_MIN, QUENTE_S, THUMB_S, sinalDe, linhas, mini, bloco, haTexto, vigiar, CSS};
if (typeof module !== "undefined" && module.exports) module.exports = Andamento;
else raiz.Andamento = Andamento;
})(typeof window !== "undefined" ? window : globalThis);
