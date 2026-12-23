// Seaninho no celular: a galeria das sessões no Início, com o "print" de cada uma (07/12/2026, especificação B, tarefa 2;
// pedido do Arthur de 04/12, 07h40: "a home com as sessões, o print de cada uma").
// "Não crie, copie": é a galeria da Orquestradora do PC (C:\dev\konoha-local), trazida para 390 px:
// - a grade em duas por linha com as alturas iguais: o emDuas de web\telas.js 387-394, feito em CSS (cada peça com
//   `flex:<proporção> 1 0` e o quadro com `aspect-ratio:<proporção>`: largura proporcional à proporção = alturas iguais);
//   a proporção presa em 0,7–2,4 e, sem imagem, a do nome (telas.js 274-279, cena.js 597);
// - a ordem (espera você, trabalhando, no limite, as outras pela última atividade, PC desligado no fim): DIRECAO.md 91;
// - a peça: raio, sombra, contorno de 1 px, o carimbo de 14 px e o ponto de 8 px, o papel "reservada" da pasta pessoal
//   (app.css 236-252, DIRECAO.md 177-184); a imagem com object-fit pelo topo; a troca de imagem uma por vez a cada 8 s,
//   com fusão (telas.js 462-481); o "todas as N →" e a camada com todas (telas.js 425-438 e 506-524);
// - a paisagem de tinta da sessão sem imagem: port 1:1 do cena.js 12-40 (semente, sorteio, curva, crista, altura) e
//   567-597 (tinta, proporcao), nas cores da noite (app.css 36-48 e 71-78: papel #232733, tinta #EDE8DD);
// - o indicador ao vivo na peça (pílula do passo embaixo à esquerda, a barrinha e a miniatura de 32 px embaixo à direita):
//   aovivo.js 166-183 e aovivo.css (o .av-mini e o .av-thumb), e o print prova\aovivo-lista.png (cor do projeto, P0,
//   pílula do passo, miniatura da imagem nova);
// - a ampulheta da peça no limite: o desenho do web\limite.js 15-25.
// Desvio consciente (especificação 2.3): a legenda fica EMBAIXO da imagem (nome e "estado · há N min · PC"), não no véu
// do Konoha, porque aqui o toque no print abre a conversa (referência: o álbum do Fotos do iPhone).
// Sem tela aqui (testado no Node: test_galeria_sessoes.cjs): as contas e o HTML. O que é de tela fica em ligar(ctx),
// vigiar(raiz) e piscar(tipo). Todo texto de fora entra por esc(); a cor só entra no style depois do corValida.
(function (raiz) {
"use strict";

const MAX_INICIO = 10;          // no Início, até 10 peças (telas.js 423: estreito ? 10)
const TROCA_MS = 8000;          // no máximo uma imagem trocada a cada 8 s (telas.js 462)
const SEGURAR_MS = 500;         // o toque longo abre o menu da sessão (o mesmo do mosaico)
const MEXEU_PX = 10;            // andou mais que isso: não é toque longo
const ENGOLE_MS = 450;          // o clique que chega depois do toque longo não abre a conversa
const PEDIDOS_JUNTOS = 2;       // no máximo 2 fotos pedidas ao banco ao mesmo tempo (o orçamento de 5 GB/mês)
const DE_NOVO_MS = 60000;       // a foto que não veio só é pedida de novo depois disso
const CACHE_MAX = 60;           // as nítidas guardadas na memória (o aparelho tem o cache dele, no celFoto)
const PISCA_MS = 1600;          // o pisca das peças no limite (limite.css 27-30)
const AR_MIN = 0.7, AR_MAX = 2.4, AR_SEM_MEDIDA = 1.4, AR_RESERVADA = 1.1;
const PARTE_MIN = 0.47;         // a peça mais estreita da linha: pelo menos 47% (a legenda em 2 linhas a 360 px; parear)
const ORDEM = {espera: 0, trabalhando: 1, limite: 2, repouso: 3, desligado: 4};
const ROTULO = {espera: "espera você", trabalhando: "trabalhando", limite: "no limite", repouso: "em repouso", desligado: "PC desligado"};

const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]));
const txt = (v, n) => { const t = String(v == null ? "" : v).replace(/\s+/g, " ").trim(); return n && t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t; };
const arr = v => Array.isArray(v) ? v : [];
const obj = v => !!v && typeof v === "object" && !Array.isArray(v);
const fn = f => typeof f === "function";
const num = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : null; };
// época em segundos (o PC publica em s; aceita ms também)
const seg = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? (n > 1e11 ? n / 1000 : n) : 0; };
const RX_ID = /^[0-9a-f]{8,64}$/i;                                             // as ids da tabela fotos são só hex
const RX_SRC = /^data:image\/(?:png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/;  // a prévia de 120 px do estado
const RX_URL = /^(?:data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]+|blob:[^"'()\s\\]+)$/i;   // a nítida que a página devolve
const hex = v => typeof v === "string" && RX_ID.test(v) ? v : "";
const fmt = n => (Math.round(n * 1000) / 1000).toString();
const reduz = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// "#RRGGBB" ou "" (o corValida do mosaico.js 42-47: a cor vai num style)
function corValida(c) {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(c || "").trim());
  if (!m) return "";
  const h = m[1].length === 3 ? m[1].split("").map(x => x + x).join("") : m[1];
  return "#" + h.toUpperCase();
}
// a pasta pessoal (a mesma regra do Lista.grupoDe): papel liso, nunca imagem
const ehPessoal = s => !!s && (s.pessoal === true || /\\dev\\pessoal(\\|$)/.test(String(s.cwd || "").replace(/\//g, "\\").toLowerCase()));

// ==== a paisagem de tinta (port do konoha-local\web\cena.js 12-40 e 567-597, sem ler o DOM) ==========================
const semente = s => { let h = 2166136261; for (const c of String(s == null ? "" : s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
function sorteio(n) {   // mulberry32: o mesmo desenho a cada abertura
  let a = n >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const n1 = v => Math.round(v * 10) / 10;
function curva(p) {   // curva suave (Catmull-Rom em Bézier) pelos pontos
  let d = `M${n1(p[0][0])} ${n1(p[0][1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    d += `C${n1(b[0] + (c[0] - a[0]) / 6)} ${n1(b[1] + (c[1] - a[1]) / 6)} ${n1(c[0] - (e[0] - b[0]) / 6)} ${n1(c[1] - (e[1] - b[1]) / 6)} ${n1(c[0])} ${n1(c[1])}`;
  }
  return d;
}
const fechar = (d, W, H) => `${d}L${n1(W + 60)} ${H + 2}L-60 ${H + 2}Z`;
function crista(R, W, passo, base, amp, picos = [], bico = 2) {
  const p = [];
  for (let x = -60; x <= W + 60 + passo; x += passo * (0.8 + R() * 0.4)) {
    let y = base - R() * amp;
    for (const [c, larg, alt] of picos) y -= alt * Math.exp(-(Math.abs((x - c) / larg) ** bico));
    p.push([x, y]);
  }
  return p;
}
const altura = (p, x) => {   // y aproximado da crista em x
  for (let i = 0; i < p.length - 1; i++) if (x >= p[i][0] && x <= p[i + 1][0]) {
    const t = (x - p[i][0]) / (p[i + 1][0] - p[i][0]); const s = t * t * (3 - 2 * t);
    return p[i][1] + (p[i + 1][1] - p[i][1]) * s;
  }
  return p[p.length - 1][1];
};
// A paisagem (sumi-e) da sessão sem imagem: a mesma para o mesmo nome. O nome só vira semente: nada dele entra no
// desenho. `sufixo` separa as ids dos degradês quando a mesma sessão aparece no Início e na camada "todas".
function tinta(nome, sufixo = "") {
  const h = semente(nome), R = sorteio(h), id = `t${h.toString(36)}${sufixo ? "-" + String(sufixo).replace(/[^a-z0-9]/gi, "") : ""}`;
  const sx = 125 + R() * 150, sy = 42 + R() * 60, sr = 15 + R() * 22;   // no meio: o corte da peça não parte o sol
  let s = `<svg class="tinta" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><defs>`;
  [0.2, 0.36, 0.7].forEach((a, i) => {
    s += `<linearGradient id="${id}-${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--tinta);stop-opacity:${a}"/><stop offset=".85" style="stop-color:var(--tinta);stop-opacity:0"/></linearGradient>`;
  });
  s += `</defs><rect class="t-papel" width="400" height="300"/><circle class="t-astro" cx="${n1(sx)}" cy="${n1(sy)}" r="${n1(sr)}"/>`;
  const camadas = [[140 + R() * 30, 22 + R() * 26, 48 + R() * 82], [188 + R() * 22, 20 + R() * 36, 30 + R() * 68], [244 + R() * 20, 18 + R() * 26, 14 + R() * 56]];
  let frenteT = null;
  camadas.forEach(([base, amp, pico], i) => {
    const p = crista(R, 400, 46 + R() * 34, base, amp, [[20 + R() * 360, 30 + R() * 62, pico], [20 + R() * 360, 24 + R() * 30, pico * 0.4]]);
    s += `<path fill="url(#${id}-${i})" d="${fechar(curva(p), 400, 300)}"/>`;
    if (i === 2) frenteT = p;
  });
  // pinheiros de pincel na crista da frente
  const px = 50 + R() * 280, quantos = 2 + Math.floor(R() * 3);
  s += '<g class="t-pinho">';
  for (let i = 0; i < quantos; i++) {
    const x = px + i * (15 + R() * 12), y = altura(frenteT, x) + 6, alt = 24 + R() * 26;
    s += `<path class="t-tronco" d="M${n1(x)} ${n1(y)}Q${n1(x - 3)} ${n1(y - alt * 0.5)} ${n1(x + 1)} ${n1(y - alt)}"/>`;
    for (let g = 0; g < 4; g++) {
      const gy = y - alt + g * alt * 0.2, gw = 5 + g * 3.2 + R() * 3;
      s += `<path d="M${n1(x - gw)} ${n1(gy + 4)}Q${n1(x)} ${n1(gy - 5)} ${n1(x + gw)} ${n1(gy + 3)}Q${n1(x)} ${n1(gy + 1)} ${n1(x - gw)} ${n1(gy + 4)}Z"/>`;
    }
  }
  s += "</g></svg>";
  return s;
}
// proporção fixa por nome (cena.js 597): a grade fica variada e estável
const proporcaoDoNome = nome => [1.5, 1.2, 1.35, 0.9, 1.7][semente(nome) % 5];

// A ampulheta do limite (o desenho do konoha-local\web\limite.js 15-25, em traço na cor do texto)
const AMPULHETA = `<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M9 4h14M9 28h14M10 4c0 7 6 8 6 12s-6 5-6 12M22 4c0 7-6 8-6 12s6 5 6 12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.4 24.5c1.2-1.6 2.4-2 3.6-2s2.4.4 3.6 2z" fill="currentColor" opacity=".9"/></svg>`;

// ==== as contas =========================================================================================================
// O estado da lista (Lista.estadoDe) quando a página não manda o dela
function estadoBasico(s, agoraMs) {
  if (s.desligado) return "desligado";
  if (s.estado === "perguntando" || s.permissao || s.enquete || s.paraVoce) return "esperando";
  if (s.estado === "trabalhando") return "trabalhando";
  return agoraMs / 1000 - (s.desde || 0) > 3600 ? "parada" : "ociosa";
}
// O limite da sessão: {} (sem hora), {volta_hora, …} (do Limite.daSessao) ou null
function limiteDe(s, ctx) {
  const l = fn(ctx.limite) ? ctx.limite(s) : (s && s.limite ? {} : null);
  return l ? (obj(l) ? l : {}) : null;
}
// A situação da peça: espera, trabalhando, limite, repouso ou desligado
function situacao(s, ctx, agora) {
  const e = fn(ctx.estado) ? ctx.estado(s) : estadoBasico(s, agora);
  if (e === "desligado") return "desligado";
  if (e === "esperando") return "espera";
  if (limiteDe(s, ctx)) return "limite";
  if (e === "trabalhando") return "trabalhando";
  return "repouso";
}
const agoraDe = ctx => Number(ctx && ctx.agora) || Date.now();
// As sessões com a situação, na ordem da galeria (DIRECAO.md 91): espera você, trabalhando, no limite, as outras pela
// última atividade (o desde mais novo) e o PC desligado no fim; o empate fica na ordem que veio.
function preparar(sessoes, ctx = {}) {
  const agora = agoraDe(ctx);
  const lista = arr(sessoes).filter(s => obj(s) && s.id).map((s, i) => {
    const sit = situacao(s, ctx, agora);
    return {s, i, sit, lim: sit === "limite" ? limiteDe(s, ctx) : null, desde: seg(s.desde)};
  });
  lista.sort((a, b) => ORDEM[a.sit] - ORDEM[b.sit] || b.desde - a.desde || a.i - b.i);
  return lista;
}
const ordem = (sessoes, ctx = {}) => preparar(sessoes, ctx).map(x => x.s);

// O "print" da sessão: a imagem mais nova entre (a) as fotos que a conversa mostrou (balões do Claude: a prévia "src" de
// 120 px e a "id" da nítida) e (b) as imagens da frente no sinal da sessão (hoje.painel.sinais: "id" da nítida, "mini").
// A mesma regra do galeria.py do Konoha ("a que a conversa abriu, citou ou recebeu"; sem captura de tela). Foto sem id e
// sem prévia não vale; a só com prévia vale. Pasta pessoal: null (nunca imagem).
function imagemDe(s, sinal) {
  if (!obj(s) || ehPessoal(s)) return null;
  let melhor = null;
  for (const m of arr(s.conversa)) {
    if (!obj(m) || m.de !== "claude") continue;
    const t = seg(m.t);
    for (const f of arr(m.fotos)) {
      if (!obj(f)) continue;
      // 21/12 (o cético da página, CONTRATO-foto-alta.md): a imagem de trabalho de uma ninja (a folha do cético, o
      // recorte, a máscara: o agente 0.9.0.49 a manda com trabalho, só a prévia de 120 px e sem id) não é o «print» da
      // sessão: sem id, a nítida nunca viria, e o cartão ficaria com a prévia esticada. Vale a imagem anterior, a da
      // frente ou a tinta.
      if (f.trabalho === true) continue;
      const id = hex(f.id), src = typeof f.src === "string" && RX_SRC.test(f.src) ? f.src : "";
      if (!id && !src) continue;
      if (!melhor || t >= melhor.t) melhor = {id, src, w: num(f.w), h: num(f.h), t, de: "conversa"};
    }
  }
  for (const x of obj(sinal) ? arr(sinal.imgs) : []) {
    if (!obj(x)) continue;
    const id = hex(x.id) || hex(x.mini);
    if (!id) continue;
    const t = seg(x.t);
    if (!melhor || t > melhor.t) melhor = {id, src: "", w: null, h: null, t, de: "frente"};
  }
  return melhor;
}
// A proporção da peça (0,7 a 2,4): a da imagem; imagem sem medida, 1,4; sem imagem, a do nome (sempre a mesma)
function proporcao(img, nome) {
  const ar = img ? (img.w > 0 && img.h > 0 ? img.w / img.h : AR_SEM_MEDIDA) : proporcaoDoNome(nome);
  return Math.max(AR_MIN, Math.min(AR_MAX, ar));
}
// 07/12 (o cético da etapa 2: "espera você · há 3 min · SE…", "no limite · volta 18h5…"): as duas peças de uma linha, com a
// mais estreita em pelo menos PARTE_MIN da largura, para a legenda (estado, hora e PC) caber em 2 linhas a 360 px. As duas
// proporções se aproximam pela média geométrica (a imagem é cortada pelo topo, object-fit:cover) e as alturas seguem iguais.
// Uma peça sozinha não muda. Devolve as proporções que a linha usa.
function parear(ars) {
  const l = arr(ars);
  if (l.length !== 2 || !(l[0] > 0) || !(l[1] > 0)) return l.slice();
  const k = PARTE_MIN / (1 - PARTE_MIN), r = l[0] / l[1];
  if (r >= k && r <= 1 / k) return l.slice();
  const f = Math.sqrt((r < k ? k : 1 / k) / r);
  return [l[0] * f, l[1] / f];
}
const chaveDe = s => `${s && s.pc}|${String((s && s.id) || "").toLowerCase()}`;
const idDaImg = i => i ? (i.id || i.src || "") : "";
// A troca de imagem (telas.js 462-481): a peça mantém a imagem que está mostrando até a vez dela; no máximo uma troca a
// cada 8 s no total. A 1ª imagem de uma sessão e a imagem que sumiu entram na hora (não são troca). Devolve {img (a que
// mostrar), estado (o novo; o que entrou não muda), trocou}.
function segurar(estado, s, img, agora) {
  const e = obj(estado) ? estado : {}, mostrando = obj(e.mostrando) ? e.mostrando : {};
  const k = chaveDe(s), atual = Object.prototype.hasOwnProperty.call(mostrando, k) ? mostrando[k] : undefined;
  const novo = {mostrando: Object.assign({}, mostrando), ultima: Number(e.ultima) || 0};
  img = img || null;
  if (atual === undefined || !img || idDaImg(atual) === idDaImg(img)) {
    novo.mostrando[k] = img;
    return {img, estado: novo, trocou: false};
  }
  if ((Number(agora) || 0) - novo.ultima < TROCA_MS) return {img: atual, estado: novo, trocou: false};
  novo.mostrando[k] = img; novo.ultima = Number(agora) || 0;
  return {img, estado: novo, trocou: true};
}
// As linhas de duas (a última, se sobrar, sozinha)
function linhas(lista) {
  const l = arr(lista), out = [];
  for (let i = 0; i < l.length; i += 2) out.push(l.slice(i, i + 2));
  return out;
}
// "agora", "há 3 min", "há 2 h", "há 3 d" (a legenda é curta)
function ha(desde, agora) {
  const t = seg(desde);
  if (!t) return "";
  const s = Math.max(0, Math.round(agora / 1000 - t));
  if (s < 60) return "agora";
  const m = Math.floor(s / 60);
  if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60);
  return h < 24 ? `há ${h} h` : `há ${Math.floor(h / 24)} d`;
}

// ==== o HTML ============================================================================================================
// A memória das trocas (o segurar) entre um desenho e outro; o teste passa a dele em ctx.troca
const memoria = {troca: {mostrando: {}, ultima: 0}};
function aparar(estado) {   // não cresce sem fim: as 300 mais novas
  const ks = Object.keys(estado.mostrando);
  if (ks.length > 300) for (const k of ks.slice(0, ks.length - 300)) delete estado.mostrando[k];
  return estado;
}
// O que a peça mostra (a imagem que fica, pelo segurar) e a proporção dela: antes do HTML, para a linha acertar as duas
// proporções (parear). it: o item do preparar; ctx: o da página; o: {troca (o estado das trocas), sufixo}
function medir(it, ctx, o) {
  const s = it.s, agora = agoraDe(ctx);
  const pessoal = (fn(ctx.pessoal) && !!ctx.pessoal(s)) || ehPessoal(s), central = fn(ctx.central) && !!ctx.central(s);
  // 07/12 (o cético do pedido, F1): o nome que a página dá (a central diz "Hokage", não o título automático do Claude Code)
  const nome = txt(fn(ctx.nomeDe) ? ctx.nomeDe(s) : (s.titulo || s.nome), 80) || "Sessão", base = String(s.nome || s.titulo || s.id || "");
  let img = null, trocou = false;
  if (!pessoal) {
    const r = segurar(o.troca, s, imagemDe(s, fn(ctx.sinal) ? ctx.sinal(s) : null), agora);
    o.troca = r.estado; img = r.img; trocou = r.trocou;
  }
  return {pessoal, central, nome, base, img, trocou, ar: pessoal ? AR_RESERVADA : proporcao(img, base)};
}
// A linha de baixo da legenda em partes, para quebrar só entre elas (cada parte inteira) em até 2 linhas: o estado (no
// limite, "no limite" e "volta 18h50"), o PC e, por último, "há N min" (se não couber, é ela que sai, nunca o PC). Com a
// volta noutro dia ("amanhã 18h50") e a peça estreita, o "no limite" sai (container query; a ampulheta, a cor e a pílula já
// dizem). partes: [[chave, texto]]; o " ·" fica grudado no fim do trecho que não quebra e o espaço depois dele, fora: a linha
// só quebra DEPOIS do ponto (nunca "· há 12 min" no começo da linha de baixo).
function metaHtml(partes, longa) {
  const ps = partes.filter(([, t]) => t);
  return `<span class="gs-meta${longa ? " longa" : ""}">${ps.map(([k, t], i) => {
    const ultima = i === ps.length - 1;
    return `<span class="gs-m gs-m-${k}"><span class="gs-mt">${esc(t)}${ultima ? "" : " ·"}</span>${ultima ? "" : " "}</span>`;
  }).join("")}</span>`;
}
// Uma peça. d: o medir() dela (o gradeDe já mediu, com a proporção da linha); sem d, mede aqui
function peca(it, ctx, o, d) {
  d = d || medir(it, ctx, o);
  const s = it.s, sit = it.sit, agora = agoraDe(ctx);
  const {pessoal, central, nome, base, img, trocou, ar} = d;
  // o projeto (Prioridades.projetoDe): o contorno na cor dele e, só no P0, a etiqueta; a central não tem projeto
  const pj = !central && fn(ctx.projeto) ? ctx.projeto(s) : null;
  const cor = pj && obj(pj) && pj.prioridade != null ? corValida(pj.cor) : "";
  const p0 = !!(pj && obj(pj) && pj.prioridade === 0 && txt(pj.nome));
  const mini = !pessoal && sit !== "desligado" && fn(ctx.mini) ? ctx.mini(s) : null;
  // a mídia: a prévia (borrada até a nítida chegar) ou, sem prévia, a tinta por baixo e a nítida por cima quando chegar
  let midia;
  if (pessoal) midia = `<span class="gs-reservada"><span>reservada</span></span>`;
  else if (img && img.src) {
    midia = `<img class="gs-img${img.id ? " gs-previa" : ""}${trocou ? " gs-entra" : ""}"${img.id ? ` data-gs-foto="${esc(img.id)}"` : ""} data-gs-nome="${esc(base)}"`
      + ` src="${esc(img.src)}" alt="${esc(nome)}" decoding="async" draggable="false">`;
  } else if (img && img.id) {
    midia = tinta(base, o.sufixo) + `<img class="gs-img gs-sem${trocou ? " gs-entra" : ""}" data-gs-foto="${esc(img.id)}" data-gs-nome="${esc(base)}" alt="" decoding="async" draggable="false">`;
  } else midia = tinta(base, o.sufixo);
  // os selos: à esquerda a ampulheta e o P0; à direita o carimbo (espera) ou o ponto (trabalhando)
  const esq = (sit === "limite" ? `<span class="gs-amp">${AMPULHETA}</span>` : "") + (p0 ? `<span class="gs-p0"><b>P0</b> ${esc(txt(pj.nome, 30))}</span>` : "");
  const dir = sit === "espera" ? `<span class="gs-carimbo" aria-hidden="true"></span>` : sit === "trabalhando" ? `<span class="gs-ponto" aria-hidden="true"></span>` : "";
  let vivo = "";
  // 07/12 (a conferência dos prints, telas 02 e 03): no limite, a pílula diz quando volta (âmbar, sem o ponto que pulsa), e
  // não o "trabalhando" do indicador: o estado da sessão é um só (o cartão, o topo do chat e o Andamento dizem o mesmo)
  if (sit === "limite") {
    const lim = obj(it.lim) ? it.lim : {};
    const rot = lim.tipo === "login" ? "login vencido" : /já pode/.test(txt(lim.rotulo)) ? "já pode continuar"
      : txt(lim.volta_hora) ? `volta ${txt(lim.volta_hora, 20)}` : "no limite";
    vivo = `<span class="gs-pil gs-pil-lim"><span class="gs-pil-l"><span>${esc(rot)}</span></span></span>`;
  } else if (mini && obj(mini) && mini.quente) {
    const pct = Number(mini.pct), tem = Number.isFinite(pct) && mini.pct != null;
    vivo += `<span class="gs-pil${mini.parou ? " parou" : ""}"><span class="gs-pil-l"><i class="gs-pil-ponto"></i><span>${esc(txt(mini.passo, 60) || "trabalhando")}</span></span>`
      + (tem ? `<span class="gs-pil-barra"><i style="width:${Math.round(Math.max(0, Math.min(1, pct)) * 100)}%"></i></span>` : "") + `</span>`;
    const th = hex(mini.thumb);
    if (th && (!img || img.id !== th)) vivo += `<span class="gs-thumb" data-gs-mini="${esc(th)}" aria-hidden="true"></span>`;
  }
  // a legenda (fora da imagem): o nome e "estado · PC · há N min" (metaHtml); em repouso, o rosto do Hokage (Orq.ocio). A
  // voz (aria-label) leva tudo, na ordem de sempre: "estado · há N min · PC"
  const volta = sit === "limite" && it.lim ? txt(it.lim.volta_hora, 20) : "";
  const estadoTx = volta ? `no limite · volta ${volta}` : ROTULO[sit];
  const pcNome = ctx.varios ? txt(fn(ctx.nomePc) ? ctx.nomePc(s.pc) : s.pc, 20) : "";
  const quando = ha(s.desde, agora);
  const meta = [estadoTx, quando, pcNome].filter(Boolean).join(" · ");
  const partes = volta ? [["lim", "no limite"], ["volta", `volta ${volta}`], ["pc", pcNome], ["ha", quando]]
    : [["est", ROTULO[sit]], ["pc", pcNome], ["ha", quando]];
  // personagens 08/12 (o cético): a sessão vai junto, e a página dá o Naruto só à central (Orq.ocio({central}))
  const rosto = sit === "repouso" && fn(ctx.ocio) ? String(ctx.ocio("Em repouso", s) || "") : "";
  // personagens 08/12 (PERSONAGENS.md §4 e §6): o retrato do personagem antes do nome (o nome já é o rótulo, pelo
  // ctx.nomeDe); o da central com a «skill de Hokage» quando ela trabalha. HTML da página (Personagens.retratoHtml)
  const retrato = !pessoal && fn(ctx.retrato) ? String(ctx.retrato(s, sit) || "") : "";
  // 18/12 (o contrato dos nomes, «grande Kankuro, menor 360 altos»): o assunto, menor, depois do nome do personagem
  const assunto = !pessoal && fn(ctx.assuntoDe) ? txt(ctx.assuntoDe(s), 40) : "";
  const classe = `gs-peca gs-${sit}${sit === "limite" ? " lim" : ""}${cor ? " pj" : ""}${central ? " central" : ""}${pessoal ? " pessoal" : ""}`;
  const estilo = `flex:${fmt(ar)} 1 0${cor ? `;--gs-cor:${cor}` : ""}`;
  const voz = `${pessoal ? "Ninja pessoal " : ""}${nome}${assunto ? ` (${assunto})` : ""}, ${meta}${p0 ? `, P0 ${txt(pj.nome, 30)}` : ""}`;
  return `<button type="button" class="${classe}" data-abrir-pc="${esc(s.pc)}" data-abrir="${esc(s.id)}" style="${estilo}" aria-label="${esc(voz)}">`
    + `<span class="gs-quadro" style="aspect-ratio:${fmt(ar)}">${midia}${esq ? `<span class="gs-esq">${esq}</span>` : ""}${dir}${vivo}</span>`
    + `<span class="gs-leg"><b>${pessoal ? "🔒 " : ""}${retrato}${esc(nome)}${assunto ? `<span class="gs-ass"> ${esc(assunto)}</span>` : ""}</b><small>${rosto}${metaHtml(partes, /\s/.test(volta))}</small></span></button>`;
}
function gradeDe(itens, ctx, sufixo) {
  const usar = ctx.troca !== undefined && obj(ctx.troca);
  const o = {troca: usar ? ctx.troca : memoria.troca, sufixo};
  const linha = par => {
    const ds = par.map(it => medir(it, ctx, o)), ars = parear(ds.map(d => d.ar));
    return `<div class="gs-linha${par.length === 1 ? " so" : ""}">${par.map((it, i) => peca(it, ctx, o, Object.assign({}, ds[i], {ar: ars[i]}))).join("")}</div>`;
  };
  const html = `<div class="gs-grade">${linhas(itens).map(linha).join("")}</div>`;
  if (usar) { ctx.troca.mostrando = o.troca.mostrando; ctx.troca.ultima = o.troca.ultima; } else memoria.troca = aparar(o.troca);
  return html;
}
// Os chips do cabeçalho (o gal-nota do Konoha, telas.js 433-438, com o filtro que os contadores tinham): "N espera(m)
// você" (coral), "N trabalhando" (verde), "N no limite" (âmbar, pisca as peças) e "N em repouso" (com o rosto). O
// `.contador` com <b> e <span> deixa o resumo do bloco recolhido (espaco.js, resumoDe) dizer "1 espera você · 4 trabalhando".
function chipsDe(itens, ctx) {
  const n = {espera: 0, trabalhando: 0, limite: 0, repouso: 0};
  for (const it of itens) if (n[it.sit] != null) n[it.sit] += 1;
  const rosto = n.repouso && fn(ctx.ocio) ? String(ctx.ocio("Em repouso") || "") : "";
  const c = [];
  if (n.espera) c.push(`<button type="button" class="gs-chip contador c-espera" data-ir="Claude" data-filtro="esperando"><i class="gs-chip-in"><i class="gs-c-ponto"></i><b>${n.espera}</b><span>${n.espera === 1 ? "espera você" : "esperam você"}</span></i></button>`);
  if (n.trabalhando) c.push(`<button type="button" class="gs-chip contador c-trab" data-ir="Claude" data-filtro="trabalhando"><i class="gs-chip-in"><i class="gs-c-ponto"></i><b>${n.trabalhando}</b><span>trabalhando</span></i></button>`);
  if (n.limite) c.push(`<button type="button" class="gs-chip contador c-lim" data-gs-piscar="limite" aria-label="${n.limite} no limite: mostrar as peças"><i class="gs-chip-in"><i class="gs-c-amp">${AMPULHETA}</i><b>${n.limite}</b><span>no limite</span></i></button>`);
  if (n.repouso) c.push(`<button type="button" class="gs-chip contador c-rep" data-ir="Claude"><i class="gs-chip-in"><b>${n.repouso}</b><span>em repouso</span>${rosto}</i></button>`);
  return c.length ? `<div class="gs-chips" role="group" aria-label="Ninjas por estado">${c.join("")}</div>` : "";
}
const chips = (sessoes, ctx = {}) => chipsDe(preparar(sessoes, ctx), ctx);
const linkTodas = n => !n ? "" : `<button type="button" class="ir gs-todas" data-gs-todas aria-haspopup="dialog" aria-label="${n === 1 ? "Ver o ninja" : `Ver todos os ${n} ninjas`}">${n === 1 ? "ver o ninja →" : `todos os ${n} →`}</button>`;
// O bloco do Início (#p-sessoes): o cabeçalho com "todas as N →", os chips, até 10 peças e o pé que a página monta
// (Fechar as N paradas, as notas do maestro, a linha do PC desligado: ctx.rodape, HTML da página).
function bloco(sessoes, ctx = {}) {
  const itens = preparar(sessoes, ctx), n = itens.length, max = Number(ctx.max) > 0 ? Math.floor(ctx.max) : MAX_INICIO;
  const pe = ctx.rodape ? `<div class="gs-pe">${ctx.rodape}</div>` : "";
  const cab = `<h3>💬 Ninjas ${linkTodas(n)}</h3>`;
  if (!n) return `<section class="bloco gs-bloco">${cab}<p class="gs-vazia">Nenhum ninja aberto agora.</p>${pe}</section>`;
  return `<section class="bloco gs-bloco">${cab}${chipsDe(itens, ctx)}${gradeDe(itens.slice(0, max), ctx, "")}${pe}</section>`;
}
// A camada "todas" (#galeriaTodas, telas.js 506-524): a aldeia atrás do topo, ‹, o título, "Lista ›" e todas as sessões
// na mesma grade, rolando.
function corpoTodas(itens, ctx) {
  return itens.length ? gradeDe(itens, ctx, "t") : `<p class="gs-vazia">Nenhum ninja aberto agora.</p>`;
}
function subTodas(n) { return n ? `${n === 1 ? "1 ninja" : `${n} ninjas`} · os que esperam você primeiro` : "nenhum aberto"; }
function htmlTodas(sessoes, ctx = {}) {
  const itens = preparar(sessoes, ctx);
  return `<div class="gs-t-cena" data-gs-cena aria-hidden="true"></div>`
    + `<div class="gs-t-topo"><button type="button" class="gs-t-voltar" data-gs-voltar aria-label="Fechar todos os ninjas">‹</button>`
    + `<b class="gs-t-tit">Todos os ninjas<small data-gs-sub>${esc(subTodas(itens.length))}</small></b>`
    + `<button type="button" class="gs-t-lista" data-gs-lista aria-label="Abrir a lista dos ninjas">Lista ›</button></div>`
    + `<div class="gs-t-corpo" data-gs-corpo>${corpoTodas(itens, ctx)}</div>`;
}

// ==== a tela (só no navegador) ==========================================================================================
// As fotos: só a peça que aparece na tela pede a nítida (IntersectionObserver), no máximo 2 pedidos de cada vez, a url
// guardada na memória (id -> url) entra na hora a cada desenho, sem pedir de novo, e a que falhou só de novo em 60 s.
// O Andamento usa a mesma fila (observar), para os 2 pedidos de cada vez valerem para os dois blocos juntos.
const F = {cache: new Map(), falhou: new Map(), pendentes: [], voando: new Set(), visiveis: new Set(), observados: new Set(), io: null, pedidos: 0};
const SELETOR = "[data-gs-foto],[data-gs-mini],[data-an-mini]";
const idDoEl = el => hex((el.dataset && (el.dataset.gsFoto || el.dataset.gsMini || el.dataset.anMini)) || "");
function guardar(id, url) {
  F.cache.delete(id); F.cache.set(id, url);
  while (F.cache.size > CACHE_MAX) F.cache.delete(F.cache.keys().next().value);
}
// a url pronta no elemento: a <img> troca a prévia (a fusão tira o borrado); a miniatura vira fundo
function aplicar(el, url, jaVista) {
  if (!el || !url || !RX_URL.test(url)) return;
  const id = idDoEl(el);
  if (el.tagName === "IMG") {
    if (el.dataset.gsOk === id) return;
    el.dataset.gsOk = id;
    const pronto = () => { el.classList.remove("gs-previa", "gs-sem"); el.classList.add("gs-nitida"); };
    if (jaVista) { el.src = url; pronto(); return; }   // já decodificada antes: entra no mesmo desenho, sem piscar
    el.src = url;
    if (fn(el.decode)) el.decode().then(pronto, pronto); else pronto();
  } else {
    if (el.dataset.gsOk === id) return;
    el.dataset.gsOk = id;
    el.style.backgroundImage = `url("${url}")`;
    el.classList.add("gs-ok");
  }
}
const algumVisivel = id => [...F.visiveis].some(el => el.isConnected && idDoEl(el) === id);
function bombear() {
  while (F.voando.size < PEDIDOS_JUNTOS && F.pendentes.length) {
    const {id, foto} = F.pendentes.shift();
    if (F.cache.has(id) || F.voando.has(id) || !algumVisivel(id)) continue;
    F.voando.add(id); F.pedidos += 1;
    Promise.resolve().then(() => foto(id)).then(url => {
      if (url && RX_URL.test(String(url))) { guardar(id, String(url)); espalhar(id); }
      else F.falhou.set(id, Date.now() + DE_NOVO_MS);
    }, () => F.falhou.set(id, Date.now() + DE_NOVO_MS)).finally(() => { F.voando.delete(id); bombear(); });
  }
}
function espalhar(id) {
  const url = F.cache.get(id);
  for (const el of [...F.observados]) if (el.isConnected && idDoEl(el) === id) aplicar(el, url, false);
}
function pedir(id, foto) {
  if (!id || !fn(foto) || F.cache.has(id) || F.voando.has(id) || (F.falhou.get(id) || 0) > Date.now()) return;
  if (F.pendentes.some(p => p.id === id)) return;
  F.pendentes.push({id, foto});
  bombear();
}
// a <img> que não abre (a prévia estragada): a tinta no lugar dela (telas.js 290)
function vigiarErro(el) {
  if (el.tagName !== "IMG" || el._gsErro) return;
  el._gsErro = true;
  const trocar = () => {
    if (!el.isConnected) return;
    const quadro = el.parentNode, temTinta = quadro && quadro.querySelector && quadro.querySelector(":scope>svg.tinta");
    if (!temTinta) el.insertAdjacentHTML("beforebegin", tinta(el.dataset.gsNome || "", "e"));
    el.remove();
  };
  el.addEventListener("error", trocar);
  if (el.getAttribute("src") && el.complete && el.naturalWidth === 0) trocar();
}
function observar(raiz, foto) {
  if (!raiz || !raiz.querySelectorAll) return;
  for (const el of [...F.observados]) if (!el.isConnected) { if (F.io) F.io.unobserve(el); F.observados.delete(el); F.visiveis.delete(el); }
  if (!F.io && typeof IntersectionObserver === "function") {
    F.io = new IntersectionObserver(entradas => {
      for (const e of entradas) {
        if (e.isIntersecting) { F.visiveis.add(e.target); pedir(idDoEl(e.target), e.target._gsFoto); }
        else F.visiveis.delete(e.target);
      }
    }, {rootMargin: "100px 0px"});
  }
  for (const el of raiz.querySelectorAll("img.gs-img")) vigiarErro(el);
  for (const el of raiz.querySelectorAll(SELETOR)) {
    const id = idDoEl(el);
    if (!id) continue;
    if (F.cache.has(id)) { aplicar(el, F.cache.get(id), true); continue; }
    if (F.observados.has(el)) continue;
    el._gsFoto = foto;
    F.observados.add(el);
    if (F.io) F.io.observe(el); else { F.visiveis.add(el); pedir(id, foto); }
  }
  for (const el of F.visiveis) if (el.isConnected) pedir(idDoEl(el), el._gsFoto);   // as que falharam e já podem de novo
}

let L = null;   // o contexto do ligar
const segura = {g: null, segurou: 0};
function ligar(c) {
  if (!c || !c.doc || L) return;
  L = Object.assign({}, c, {aberta: false});
  const doc = c.doc;
  const soltar = e => {
    const g = segura.g;
    if (!g || (e && e.pointerId !== g.id)) return;
    clearTimeout(g.timer); g.t.classList.remove("gs-segurando");
    if (g.disparou) segura.segurou = Date.now();
    segura.g = null;
  };
  doc.addEventListener("pointerdown", e => {
    const t = e.target && e.target.closest && e.target.closest(".gs-peca");
    if (!t || (e.button || 0) > 0) return;
    const g = segura.g = {t, id: e.pointerId, x: e.clientX, y: e.clientY, disparou: false};
    t.classList.add("gs-segurando");
    g.timer = setTimeout(() => {
      if (segura.g !== g) return;
      g.disparou = true; t.classList.remove("gs-segurando");
      if (fn(L.vibrar)) L.vibrar();
      if (fn(L.menu)) L.menu(t.dataset.abrirPc, t.dataset.abrir, t);
    }, SEGURAR_MS);
  });
  doc.addEventListener("pointermove", e => { const g = segura.g; if (g && !g.disparou && e.pointerId === g.id && Math.hypot(e.clientX - g.x, e.clientY - g.y) > MEXEU_PX) soltar(e); });
  doc.addEventListener("pointerup", soltar);
  doc.addEventListener("pointercancel", soltar);
  doc.addEventListener("contextmenu", e => { if (e.target && e.target.closest && e.target.closest(".gs-peca")) e.preventDefault(); });
  // o clique que chega depois do toque longo não abre a conversa (antes do ouvinte do Início, que é da seção)
  doc.addEventListener("click", e => {
    if (Date.now() - segura.segurou < ENGOLE_MS && e.target && e.target.closest && e.target.closest(".gs-peca")) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  doc.addEventListener("click", e => {
    const t = e.target && e.target.closest ? e.target : null;
    if (!t) return;
    if (t.closest("[data-gs-todas]")) return abrirTodas();
    const pi = t.closest("[data-gs-piscar]");
    if (pi) return piscar(pi.dataset.gsPiscar);
    if (!L.todas || !L.todas.contains(t)) return;
    if (t.closest("[data-gs-voltar]")) return fecharTodas();
    if (t.closest("[data-gs-lista]")) { fecharTodas(); if (fn(L.lista)) L.lista(); return; }
    const p = t.closest(".gs-peca");   // na camada, o toque abre a conversa (a camada sai, para não cobrir o chat)
    if (p) { fecharTodas(true); if (fn(L.abrir)) L.abrir(p.dataset.abrirPc, p.dataset.abrir); }
  });
  doc.addEventListener("keydown", e => { if (e.key === "Escape" && L.aberta) { e.stopPropagation(); fecharTodas(); } }, true);
}
const ctxDaHora = () => (L && fn(L.ctxDe) ? L.ctxDe() : {}) || {};
const sessoesDaHora = () => (L && fn(L.sessoes) ? arr(L.sessoes()) : []);
function abrirTodas() {
  if (!L || !L.todas) return;
  const el = L.todas;
  el.innerHTML = htmlTodas(sessoesDaHora(), ctxDaHora());
  el.classList.remove("hidden"); el.hidden = false;
  L.aberta = true;
  const cena = el.querySelector("[data-gs-cena]");
  if (cena && raiz.Aldeia && fn(raiz.Aldeia.montar)) try { raiz.Aldeia.montar(cena, {largura: raiz.innerWidth || 390, altura: 230}); } catch (_) { /* sem a aldeia, o fundo liso */ }
  observar(el, L.foto);
  const v = el.querySelector("[data-gs-voltar]");
  if (v && fn(v.focus)) v.focus({preventScroll: true});
}
function fecharTodas(semFoco) {
  if (!L || !L.todas || !L.aberta) return;
  L.aberta = false;
  L.todas.classList.add("hidden");
  L.todas.innerHTML = "";
  if (!semFoco) { const b = L.doc.querySelector("[data-gs-todas]"); if (b && fn(b.focus)) b.focus({preventScroll: true}); }
}
// a camada aberta acompanha o banco (só a grade; a rolagem fica)
function atualizarTodas() {
  if (!L || !L.aberta || !L.todas) return;
  const corpo = L.todas.querySelector("[data-gs-corpo]"), sub = L.todas.querySelector("[data-gs-sub]");
  if (!corpo) return;
  const cx = ctxDaHora(), itens = preparar(sessoesDaHora(), cx), h = corpoTodas(itens, cx);
  if (corpo._gs !== h) { corpo._gs = h; corpo.innerHTML = h; }
  if (sub) sub.textContent = subTodas(itens.length);
  observar(corpo, L.foto);
}
// depois de cada desenho do Início: as fotos da galeria (e a camada aberta, se estiver)
function vigiar(el) {
  if (!L) return;
  observar(el, L.foto);
  if (el !== L.todas) atualizarTodas();
}
// "Ver sessões paradas" (o cartão de limite) e o chip "no limite": rola até a galeria e pisca as peças no limite (1,6 s;
// sem peça no limite, só rola). Devolve quantas piscaram.
function piscar(tipo) {
  const doc = L ? L.doc : (typeof document !== "undefined" ? document : null);
  if (!doc) return 0;
  const alvo = doc.getElementById("p-sessoes");
  if (!alvo) return 0;
  if (fn(alvo.scrollIntoView)) alvo.scrollIntoView({behavior: reduz() ? "auto" : "smooth", block: "start"});
  if (tipo && tipo !== "limite") return 0;
  const pecas = [...alvo.querySelectorAll(".gs-peca.lim")];
  for (const p of pecas) { p.classList.remove("gs-pisca"); void p.offsetWidth; p.classList.add("gs-pisca"); }
  setTimeout(() => pecas.forEach(p => p.classList.remove("gs-pisca")), PISCA_MS);
  return pecas.length;
}
const segurando = () => !!segura.g;

const CSS = `
/* a galeria das sessões (galeria_sessoes.js): a galeria do Konoha (telas.js 270-532, app.css 228-252) no tema da noite */
.gs-bloco,#galeriaTodas{--gs-coral:#FF6B5E;--gs-coral-tx:#FF9C93;--gs-verde:#48D680;--gs-ambar:#F2A93B;--gs-papel:#232733}
.gs-bloco h3 .gs-todas{min-height:44px;margin:-12px -4px -12px auto;padding:0 6px;font-size:13.5px;font-weight:600;color:var(--gold-2)}
.gs-chips{display:flex;flex-wrap:wrap;gap:0 6px;margin:-6px 0 6px}
.gs-bloco .gs-chip.contador{display:inline-flex;flex-direction:row;align-items:center;gap:0;min-height:44px;padding:0;border-radius:0;background:none;text-align:left}
.gs-bloco .gs-chip.contador:active{background:none}
.gs-chip-in{display:inline-flex;align-items:center;gap:6px;padding:4px 11px;border-radius:999px;background:var(--glass-2);font-style:normal;font-size:13px;font-weight:600;color:var(--ink);white-space:nowrap}
.gs-bloco .gs-chip.contador b,.gs-bloco .gs-chip.contador span{font-size:13px;font-weight:650;line-height:1.25;color:inherit}
.gs-c-ponto{width:7px;height:7px;border-radius:50%;background:var(--muted)}
.gs-chip.c-espera .gs-chip-in{color:var(--gs-coral-tx)} .gs-chip.c-espera .gs-c-ponto{background:var(--gs-coral)}
.gs-chip.c-trab .gs-chip-in{color:var(--gs-verde)} .gs-chip.c-trab .gs-c-ponto{background:var(--gs-verde)}
.gs-chip.c-lim .gs-chip-in{color:var(--gs-ambar)}
.gs-c-amp{display:inline-grid;width:15px;height:15px;font-style:normal} .gs-c-amp svg{width:15px;height:15px}
.gs-chip.c-rep .gs-chip-in{color:var(--muted)} .gs-chip-in .orq-ocio{width:18px;height:18px}
.gs-chip:active .gs-chip-in{background:rgba(255,255,255,.14)}
.gs-grade{display:flex;flex-direction:column;gap:12px}
.gs-linha{display:flex;gap:8px;align-items:flex-start;min-width:0}
.gs-linha.so .gs-peca{flex:0 0 calc(50% - 4px)!important}
.gs-peca{--tinta:#EDE8DD;position:relative;display:flex;flex-direction:column;gap:6px;min-width:0;padding:0;margin:0;text-align:left;color:var(--ink);
  -webkit-touch-callout:none;-webkit-user-select:none;user-select:none;touch-action:manipulation}
.gs-peca:focus-visible{outline:2px solid var(--gold);outline-offset:3px;border-radius:12px}
.gs-quadro{position:relative;isolation:isolate;display:block;width:100%;border-radius:10px;overflow:hidden;background:var(--gs-papel);box-shadow:0 2px 10px rgba(0,0,0,.38);transition:transform .15s ease}
.gs-peca:active .gs-quadro,.gs-peca.gs-segurando .gs-quadro{transform:scale(.97)}
.gs-quadro::after{content:"";position:absolute;inset:0;z-index:5;border-radius:inherit;box-shadow:inset 0 0 0 1px rgba(237,232,221,.12);pointer-events:none}
.gs-peca.pj .gs-quadro::after{box-shadow:inset 0 0 0 2px var(--gs-cor)}
.gs-peca.lim .gs-quadro::after{box-shadow:inset 0 0 0 2px var(--gs-ambar)}
.gs-peca.gs-espera .gs-quadro::after{box-shadow:inset 0 0 0 2px var(--gs-coral)}
.gs-quadro>img,.gs-quadro>svg.tinta{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:top center;display:block}
.gs-img{filter:brightness(.92);transition:filter .3s ease,opacity .3s ease,transform .3s ease}
.gs-img.gs-previa{filter:blur(4px) brightness(.92);transform:scale(1.06)}
.gs-img.gs-sem{opacity:0}
.gs-img.gs-entra{animation:gs-funde .6s ease-out}
@keyframes gs-funde{from{opacity:0}}
.gs-peca.gs-desligado .gs-quadro{opacity:.7}
.gs-peca.gs-desligado .gs-quadro>img,.gs-peca.gs-desligado .gs-quadro>svg{filter:grayscale(.8)}
/* a paisagem de tinta (app.css 71-78, a noite) */
.gs-quadro svg.tinta .t-papel{fill:var(--gs-papel)}
.gs-quadro svg.tinta .t-astro{fill:#EDE6D0;opacity:.72}
.gs-quadro svg.tinta path[fill^="url"]{opacity:.5}
.gs-quadro svg.tinta .t-pinho{opacity:.55}
.gs-quadro svg.tinta .t-pinho path{fill:var(--tinta);opacity:.6}
.gs-quadro svg.tinta .t-pinho .t-tronco{fill:none;stroke:var(--tinta);stroke-width:1.5;stroke-linecap:round}
/* a pasta pessoal: papel liso com o selo (app.css 251-252) */
.gs-reservada{position:absolute;inset:0;display:grid;place-content:center;background:var(--gs-papel)}
.gs-reservada span{border:1px solid rgba(237,232,221,.18);border-radius:999px;padding:2px 10px;font-size:12px;color:#BAB3A5}
/* os selos: carimbo 14 px (espera), ponto 8 px (trabalhando), ampulheta 18 px (limite), P0 */
.gs-carimbo{position:absolute;z-index:6;top:8px;right:8px;width:14px;height:14px;border-radius:50%;background:var(--gs-coral);
  box-shadow:inset 0 0 0 2px var(--gs-coral),inset 0 0 0 3.5px rgba(255,255,255,.55),0 0 0 2px var(--gs-papel)}
.gs-ponto{position:absolute;z-index:6;top:10px;right:10px;width:8px;height:8px;border-radius:50%;background:var(--gs-verde);box-shadow:0 0 0 2.5px var(--gs-papel)}
.gs-esq{position:absolute;z-index:6;top:6px;left:6px;right:28px;display:flex;align-items:center;gap:4px;min-width:0}
.gs-amp{flex:none;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:rgba(8,12,24,.8);color:var(--gs-ambar)}
.gs-amp svg{width:18px;height:18px}
.gs-p0{min-width:0;padding:2px 8px;border-radius:999px;background:rgba(8,12,24,.84);color:#fff;font-size:11px;font-weight:600;line-height:1.4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:inset 0 0 0 1.5px var(--gs-cor,transparent)}
.gs-p0 b{color:var(--gs-coral-tx);font-weight:800}
/* o andamento na peça (aovivo.js 166-183, aovivo.css .av-mini/.av-thumb): a pílula do passo e a miniatura nova */
.gs-pil{position:absolute;z-index:6;left:6px;bottom:6px;max-width:calc(100% - 50px);display:flex;flex-direction:column;gap:2px;padding:3px 9px 3px 7px;
  border-radius:10px;background:rgba(8,12,24,.8);color:#fff;font-size:11px;line-height:1.35;pointer-events:none;overflow:hidden}
.gs-pil-l{display:flex;align-items:center;gap:5px;min-width:0}
.gs-pil-l span{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gs-pil-ponto{flex:none;width:6px;height:6px;border-radius:50%;background:var(--gs-verde);animation:gs-pulso 1.6s ease-out 3}
.gs-pil.parou .gs-pil-ponto{background:var(--gs-ambar);animation:none}
.gs-pil.gs-pil-lim{color:var(--gs-ambar);font-weight:600;max-width:calc(100% - 12px)}
@keyframes gs-pulso{0%{box-shadow:0 0 0 0 rgba(72,214,128,.6)}70%{box-shadow:0 0 0 6px rgba(72,214,128,0)}100%{box-shadow:0 0 0 0 rgba(72,214,128,0)}}
.gs-pil-barra{display:block;height:3px;border-radius:2px;background:rgba(255,255,255,.22);overflow:hidden}
.gs-pil-barra i{display:block;height:100%;background:var(--gs-verde)}
.gs-thumb{position:absolute;z-index:6;right:6px;bottom:6px;width:32px;height:32px;border-radius:7px;background:#1B2233 center/cover no-repeat;
  box-shadow:0 0 0 2px #fff,0 2px 6px rgba(0,0,0,.5);opacity:0;transition:opacity .3s ease}
.gs-thumb.gs-ok{opacity:1}
/* a legenda, fora da imagem: o nome (14 px) e "estado · há N min · PC" (12 px) */
.gs-leg{display:flex;flex-direction:column;min-width:0;padding:0;container-type:inline-size}   /* rente à imagem, como o álbum do Fotos (e 4 px a mais para a 2ª linha) */
/* 07/12 (a conferência final, a 360: "Revisor 360 do Tranco…"): o nome também em até 2 linhas, como a linha de baixo */
.gs-leg b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere;font-size:14px;font-weight:600;line-height:1.3}
/* 07/12: a linha de baixo em até 2 linhas, quebrando só entre as partes (metaHtml): o estado, o PC, e "há N min" por último */
.gs-leg small{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;min-width:0;font-size:12px;line-height:1.3;color:var(--muted)}
.gs-mt{white-space:nowrap}
.gs-leg .orq-ocio{width:18px;height:18px;margin-right:5px;vertical-align:-4px}
.gs-leg .gs-ass{font-size:12px;font-weight:500;color:var(--muted)}   /* 18/12: o assunto, menor, depois do personagem */
@container (max-width:171.98px){.gs-meta.longa .gs-m-lim{display:none}}
.gs-peca.gs-espera .gs-leg small{color:var(--gs-coral-tx)}
.gs-peca.gs-trabalhando .gs-leg small{color:var(--gs-verde)}
.gs-peca.lim .gs-leg small{color:var(--gs-ambar)}
.gs-vazia{margin:2px 2px 4px;font-size:14px;color:var(--muted)}
.gs-pe{margin-top:10px}
/* o pisca das peças no limite (limite.css 27-30) */
.gs-peca.gs-pisca .gs-quadro{animation:gs-pisca 1.6s ease-out}
@keyframes gs-pisca{0%,100%{box-shadow:0 2px 10px rgba(0,0,0,.38)}30%{box-shadow:0 0 0 4px rgba(242,169,59,.65),0 2px 10px rgba(0,0,0,.38)}}
/* a camada "todas" (#galeriaTodas): como a Batelada, a aldeia atrás do topo */
#galeriaTodas{position:fixed;inset:0;z-index:6;display:flex;flex-direction:column;background:#050C24}
#galeriaTodas.hidden{display:none!important}
.gs-t-cena{position:absolute;left:0;right:0;top:0;height:230px;overflow:hidden;pointer-events:none;-webkit-mask-image:linear-gradient(#000 62%,transparent);mask-image:linear-gradient(#000 62%,transparent)}
.gs-t-cena canvas{position:absolute;left:0;top:0;display:block}
.gs-t-topo{position:relative;z-index:1;flex:none;display:flex;align-items:center;gap:8px;padding:calc(var(--top,0px) + 8px) 12px 10px;background:linear-gradient(rgba(5,12,36,.82),rgba(5,12,36,.2))}
.gs-t-tit{flex:1;min-width:0;font-size:17px;line-height:1.2;text-shadow:0 1px 8px rgba(0,0,0,.7)}
.gs-t-tit small{display:block;font-size:12.5px;font-weight:400;color:#C9D3E6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gs-t-topo button{flex:none;min-width:44px;min-height:44px;border-radius:22px;background:rgba(14,28,62,.85);border:1px solid var(--stroke-2);color:var(--ink);font-size:15px;font-weight:600;padding:0 14px}
.gs-t-topo .gs-t-voltar{padding:0;font-size:24px;line-height:1}
.gs-t-corpo{position:relative;z-index:1;flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:64px 16px calc(var(--bottom,0px) + 24px)}
.gs-t-corpo .gs-leg b{text-shadow:0 1px 6px rgba(0,0,0,.6)}
@media (prefers-reduced-motion:reduce){
  .gs-img,.gs-quadro,.gs-thumb{transition:none}
  .gs-img.gs-entra,.gs-pil-ponto{animation:none}
  .gs-peca.gs-pisca .gs-quadro{animation:none;box-shadow:0 0 0 4px rgba(242,169,59,.65)}
}
`;

const GaleriaSessoes = {MAX_INICIO, TROCA_MS, SEGURAR_MS, PEDIDOS_JUNTOS, DE_NOVO_MS, AR_MIN, AR_MAX, PARTE_MIN, ROTULO, AMPULHETA,
  ordem, preparar, situacao, imagemDe, proporcao, proporcaoDoNome, parear, segurar, linhas, tinta, semente, bloco, htmlTodas, chips, ha,
  corValida, ehPessoal, ligar, vigiar, observar, piscar, abrirTodas, fecharTodas, segurando,
  reiniciar: () => { memoria.troca = {mostrando: {}, ultima: 0}; }, _fila: F, CSS};
if (typeof module !== "undefined" && module.exports) module.exports = GaleriaSessoes;
else raiz.GaleriaSessoes = GaleriaSessoes;
})(typeof window !== "undefined" ? window : globalThis);
