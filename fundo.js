"use strict";
// 07/12/2026 · o fundo trocável da Orquestradora no celular (especificação C, tarefa C1; pedidos do Arthur de 04/12, 07h41 e
// 07h52: "vila de Konoha de dia e de noite, e um pergaminho", nas configurações do app, não no chat). Ajustes › Aparência:
// Automático (pela hora) · Vila de dia · Vila de noite · Pergaminho. O fundo escolhido vai atrás do topo das telas
// principais, no chat do Hokage e na Batelada; as outras telas (o céu de galáxia) não mudam. Fica só neste aparelho
// (localStorage "orq.fundo"): nenhum dado do agente, nenhuma imagem guardada.
// "Não crie, copie" (as peças do C:\dev\konoha-local que este módulo imita):
//   - a regra do Automático: web/tema.js l.7 (dia das 06h00 às 17h59, noite das 18h00 às 05h59) e design/DIRECAO.md §2
//     l.49-50 (troca sozinha pela hora; o menu fixa um; a troca não anima);
//   - o menu de aparência: web/telas.js l.678-682 ("Automático, pela hora", "Dia na folhagem", "Noite de gravura", "em uso");
//   - a vila de dia e de noite: web/cena.js (as paletas DIA e NOITE l.48-73, que o aldeia.js daqui já copia; o montar() que
//     escolhe a paleta pelo tema l.524 e repinta quando ele muda l.563);
//   - o pergaminho: o rolo do web/momentos.js l.83-87 (a vareta .rolo.deitado em degradê #fffaf0 → papel → madeira) e o
//     kakejiku que desce do alto (l.691-698), com a paisagem de tinta das sessões sem imagem (web/cena.js tinta() l.566-595:
//     3 morros em lavagens que somem para baixo, pinheiros de pincel na crista da frente, o sol). De fora, só o ofício: a
//     montagem de um kakejiku (hyōsō: a vareta, a seda "ten", o brocado "ichimonji", as faixas "hashira" e o papel
//     "honshi") e o washi de kozo (fibras longas e finas). Nenhuma arte copiada: tudo pintado aqui em canvas, sem
//     personagem, ideograma, símbolo nem letreiro (DIRECAO §2 e §10 l.331).
// As contas puras rodam no Node (test_fundo.cjs); o resto só no navegador (test_web_fundo.py). O DOM é montado com
// createElement e textContent, como o vivo.js do Konoha (web/vivo.js l.11-12): nenhum HTML montado a partir de texto.
(function (raiz) {
"use strict";

const CHAVE = "orq.fundo";
const ESCOLHAS = ["auto", "dia", "noite", "pergaminho"];
const TEMAS = ["dia", "noite", "pergaminho"];
const ROTULO = {auto: "Automático", dia: "Vila de dia", noite: "Vila de noite", pergaminho: "Pergaminho"};
const SUB = {auto: "pela hora do celular", dia: "como o PC, de dia", noite: "a de sempre", pergaminho: "washi e tinta"};
// O véu do topo (o rgba(5,12,36,a) do degradê do body, index.html l.121): [no alto, a 45%]. Medido no test_web_fundo.py
// (o texto claro do topo a >= 4,5:1 sobre o fundo nos 3 temas, no navegador e com o recorte do iPhone, --top 47 px): a
// noite fica a de sempre; o dia e o papel pedem mais (com os .66/.56 e .58/.48 da especificação, o título caía a 4,7:1
// no dia e a 4,3:1 no pergaminho, e a chip do PC a 3,8:1 sobre o papel claro).
const VEU = {dia: [0.7, 0.6], noite: [0.62, 0.5], pergaminho: [0.72, 0.62]};
// 07/12 (a conferência dos prints, telas 18 e 21: "a miniatura mostra o papel claro, o topo sai cinza-escuro"): a cor do
// véu. Na vila, o azul da página; no pergaminho, o sépia da tinta (o papel à sombra continua papel, quente, e não vira o
// cinza-azulado do azul por cima do creme). O contraste do texto é o mesmo (medido no test_web_fundo, test_5).
const VEU_COR = {dia: [5, 12, 36], noite: [5, 12, 36], pergaminho: [40, 27, 16]};
// 20/12: o véu do topo de Suna e de Kumo (a aba Chat com o Kazekage ou o Raikage aceso). A câmera delas põe o sol e a lua
// altos (o cena.js l.1458: 0,22 da altura), bem atrás das chips dos PCs no canto de cima; com o véu de Konoha, o «Pool» da
// chip caía a 4,3:1 de dia e 3,7:1 de noite contra o --ink (medido no test_web_fundo, VilasDoChatTest.test_3)
const VEU_VILA = {suna: {dia: [0.78, 0.64], noite: [0.74, 0.6]}, kumo: {dia: [0.84, 0.7], noite: [0.74, 0.6]}};
const NOTA = "Atrás do topo das telas, no chat dos Kages (cada um na sua vila) e nas Decisões. Fica só neste aparelho.";   // 29/12: a tela dos lotes (era «Batelada»)
const DIA_DE = 6, NOITE_DE = 18;   // konoha-local web/tema.js l.7
// 20/12 (o pedido do Arthur às 12h50, com o print do chat do Kazekage: «o fundo aqui do Chat não muda de acordo com a
// Vila»): as três vilas dos Kages, os nomes do vilas.js da página. O fundo do chat de um Kage (e o topo da aba Chat) é a
// vila dele: Konoha (o Hokage), Suna (o Kazekage) ou Kumo (o Raikage), que o aldeia.js pinta pelo op.vila. A escolha do
// Ajustes › Aparência vale para as três (a vila de dia e a de noite em cada uma); o pergaminho é um só, sem vila.
const VILAS = ["konoha", "suna", "kumo"];
const validaVila = v => VILAS.includes(v) ? v : "konoha";
function vilaDoTema(tema, v) {
  if (tema === "pergaminho") return "konoha";
  try { return validaVila(typeof v === "function" ? v() : v); } catch (e) { return "konoha"; }
}
const naChave = vila => vila === "konoha" ? "" : ":" + vila;   // a chave de Konoha fica a de sempre ("390x168:dia")

// ==== contas puras (o relógio entra como argumento) =====================================================================
const valida = v => ESCOLHAS.includes(v) ? v : "auto";
function ler(store) {
  try { return valida(store && typeof store.get === "function" ? store.get(CHAVE) : ""); } catch (e) { return "auto"; }
}
function gravar(store, v) {
  const e = valida(v);
  try { if (store && typeof store.set === "function") store.set(CHAVE, e); } catch (x) { /* sem armazenamento: vale até fechar */ }
  return e;
}
function temaDaHora(data) { const h = data.getHours(); return h >= DIA_DE && h < NOITE_DE ? "dia" : "noite"; }
function resolver(escolha, data) { const e = valida(escolha); return e === "auto" ? temaDaHora(data) : e; }
// ms até a próxima virada (06h00 ou 18h00 no relógio do aparelho); sempre > 0
function proximaTroca(data) {
  const alvo = new Date(data.getTime()), h = data.getHours();
  if (h < DIA_DE) alvo.setHours(DIA_DE, 0, 0, 0);
  else if (h < NOITE_DE) alvo.setHours(NOITE_DE, 0, 0, 0);
  else { alvo.setDate(alvo.getDate() + 1); alvo.setHours(DIA_DE, 0, 0, 0); }
  return Math.max(1, alvo.getTime() - data.getTime());
}
const legendaAuto = data => temaDaHora(data) === "dia" ? "agora: dia · noite às 18h" : "agora: noite · dia às 6h";

// ==== o pergaminho (canvas 2D; sem DOM: o Node pinta num contexto falso) ================================================
// a semente e o sorteio são os do aldeia.js l.9-13 (mulberry32): o mesmo desenho a cada abertura
const semente = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
function sorteio(n) {
  let a = n >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const TAU = Math.PI * 2;
const TINTA = [42, 42, 51];          // #2A2A33, a tinta do sumi-e
const CHAO = [5, 12, 36];            // #050C24, o azul da página (o bokashi termina nele)
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const corHex = h => { const m = /^#([0-9a-f]{6})$/i.exec(String(h || "")); return m ? [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)) : null; };
const relogioMs = () => (typeof performance !== "undefined" && performance.now ? performance.now() : Date.now());
// a crista de um morro: a do aldeia.js l.26-34 (e do cena.js), com os picos em sino
function crista(R, x0, x1, passo, base, amp, picos) {
  const p = [];
  for (let x = x0 - 60; x <= x1 + 60 + passo; x += passo * (0.8 + R() * 0.4)) {
    let y = base - R() * amp;
    for (const [c, larg, alt] of picos) y -= alt * Math.exp(-(Math.abs((x - c) / larg) ** 2));
    p.push([x, y]);
  }
  return p;
}
// a curva suave pelos pontos: a do aldeia.js l.17-24 (Catmull-Rom em Bézier), traçada direto no canvas
function tracarCurva(g, p) {
  g.moveTo(p[0][0], p[0][1]);
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]);
  }
}
const alturaEm = (p, x) => {   // o y da crista em x (aldeia.js l.35-41)
  for (let i = 0; i < p.length - 1; i++) if (x >= p[i][0] && x <= p[i + 1][0]) {
    const t = (x - p[i][0]) / (p[i + 1][0] - p[i][0]); const s = t * t * (3 - 2 * t);
    return p[i][1] + (p[i + 1][1] - p[i][1]) * s;
  }
  return p[p.length - 1][1];
};

// ==== a montagem e o vazio atrás do texto (07/12, a conferência dos prints: telas 21 e 24) ===============================
// A geometria em px (k = H/168, o topo): o respiro do cordão no alto (a parede, no azul da página: o laço cabe inteiro e
// nada sai cortado na borda de cima), a vareta, a seda de cima (ten), o brocado (ichimonji) e o papel (honshi) entre as
// faixas laterais (hashira). As hashira ficam estreitas (2% de W, de 2 a 8 px): o papel cobre a largura útil (no chat a
// bolha começa a 10 px da borda; no topo e na Batelada, o texto a 16 px). b0: onde o bokashi começa.
// 07/12 (a conferência final, telas 18, 21 e 24: "o cordão do rolo sai cortado na borda de cima"): o respiro vai de 7k a
// 10k, e o laço (que sobe 6k acima da vareta) fica a 4k da borda, inteiro e com folga, também com o véu por cima.
function geometria(W, H, op = {}) {
  const k = H / 168, yV = 10 * k, yVara = yV + 8 * k, yTen = yVara + 14 * k, yIchi = yTen + 4 * k;
  const m = Number(op.margem), lat = op.margem != null && Number.isFinite(m) ? Math.max(0, m) : Math.max(2, Math.min(8, Math.round(W * 0.02)));
  return {k, yV, yVara, yTen, yIchi, lat, x0: lat, x1: W - lat, pw: W - 2 * lat, ph: H - yIchi, b0: H * 0.68};
}
// O sol e o selo como no kakejiku da especificação C (o sol alto, no céu vazio do terço direito; o selo no canto de baixo
// da pintura, junto da borda), mas NUNCA atrás de texto ou botão (DIRECAO §1 l.31: "muito vazio atrás do texto"): cada
// um vai no primeiro lugar da lista que fica longe (FOLGA px) dos retângulos de op.evitar ([x, y, w, h] em px do desenho),
// dentro do papel e acima do bokashi; o selo também longe do sol. Sem lugar livre, fica sem: o vazio também é desenho.
// op.enfeites === false: nenhum dos dois (o chat, em que as falas passam por cima do fundo inteiro).
const FOLGA = 8;
// 07/12 (a conferência final): no topo das telas, com o cabeçalho cheio de texto, a folga é maior (o sol espremido entre
// duas chips não é céu vazio; sem lugar com essa folga, o topo fica sem ele)
const FOLGA_TOPO = 12;
const SOL_F = 0.07, SELO_F = 0.09;   // o raio do sol e o lado do selo, em frações de H (especificação C §2.5)
// 07/12: mais lugares para o sol (o céu entre o título e a chip do PC, o vão entre o "Atualizado" e o ↻): agora que o
// vazio é medido pelo texto e pelas peças, e não pela linha inteira, ele acha o céu livre que há no topo de verdade
const SOL_X = [0.79, 0.88, 0.68, 0.58, 0.53, 0.48, 0.43, 0.38, 0.28, 0.18, 0.12], SOL_Y = [0.3, 0.22, 0.12, 0.4, 0.5];
const SELO_X = [1, 0.86, 0.72, 0.58, 0.44, 0.3, 0.16, 0], SELO_Y = [0.48, 0.4, 0.56];
function caixas(lista) {
  const out = [];
  for (const r of Array.isArray(lista) ? lista : []) {
    const v = Array.isArray(r) ? r.slice(0, 4).map(Number) : [];
    if (v.length === 4 && v.every(Number.isFinite) && v[2] > 0 && v[3] > 0) out.push(v);
  }
  return out;
}
const cruza = (a, b, f) => a[0] < b[0] + b[2] + f && b[0] < a[0] + a[2] + f && a[1] < b[1] + b[3] + f && b[1] < a[1] + a[3] + f;
function plano(W, H, op = {}) {
  W = Math.max(0, Number(W) || 0); H = Math.max(0, Number(H) || 0);
  if (W < 8 || H < 8 || op.enfeites === false) return {sol: null, selo: null};
  const G = geometria(W, H, op), ev = caixas(op.evitar);
  const dentro = c => c[0] >= G.x0 + 2 && c[0] + c[2] <= G.x1 - 2 && c[1] >= G.yIchi + 2 && c[1] + c[3] <= G.b0;
  const f = Number.isFinite(Number(op.folga)) ? Math.max(0, Number(op.folga)) : FOLGA;
  const livre = (c, outros) => dentro(c) && !ev.some(r => cruza(c, r, f)) && !outros.some(r => cruza(c, r, 4));
  const r = SOL_F * H, lado = SELO_F * H;
  let sol = null, selo = null;
  for (const fy of SOL_Y) {
    for (const fx of SOL_X) {
      const cx = G.x0 + G.pw * fx, cy = G.yIchi + G.ph * fy;
      if (livre([cx - r, cy - r, 2 * r, 2 * r], [])) { sol = {x: cx, y: cy, r}; break; }
    }
    if (sol) break;
  }
  const doSol = sol ? [[sol.x - sol.r, sol.y - sol.r, 2 * sol.r, 2 * sol.r]] : [];
  for (const fy of SELO_Y) {
    for (const fx of SELO_X) {
      const x = G.x0 + 10 * G.k + fx * Math.max(0, G.pw - lado - 20 * G.k), y = G.yIchi + G.ph * fy;
      if (livre([x, y, lado, lado], doSol)) { selo = {x, y, lado}; break; }
    }
    if (selo) break;
  }
  return {sol, selo};
}
// a assinatura do plano (o que muda o desenho): o fundo só se repinta quando o sol ou o selo mudam de lugar
const assinatura = p => !p ? "" : [p.sol ? [p.sol.x, p.sol.y, p.sol.r].map(Math.round).join(",") : "-",
  p.selo ? [p.selo.x, p.selo.y, p.selo.lado].map(Math.round).join(",") : "-"].join("|");

// Pinta o kakejiku em W x H (px de CSS; quem chama já pôs a escala do dpr). Camadas de cima para baixo, em frações de
// H (k = H/168, o topo): o respiro do cordão, a vareta, o cordão, a seda (ten e hashira), o brocado (ichimonji), o papel
// (honshi) com as fibras e as manchas, a pintura (3 cristas, a névoa, os pinheiros), o sol, o selo e o bokashi para o azul
// da página. O sol e o selo seguem o op.plano (ou o plano(W, H, op): op.evitar, op.enfeites). Devolve {ms, fibras, plano}.
// Só usa o contexto 2D (o teste do Node confere a lista).
function pintarPergaminho(g, W, H, op = {}) {
  const t0 = relogioMs();
  const chao = corHex(op.chao) || CHAO;
  W = Math.max(0, Number(W) || 0); H = Math.max(0, Number(H) || 0);
  if (W < 8 || H < 8) {   // pequeno demais para o desenho: só o azul (não levanta)
    g.fillStyle = rgba(chao, 1); g.fillRect(0, 0, Math.max(1, W), Math.max(1, H));
    return {ms: Math.round(relogioMs() - t0), fibras: 0, plano: {sol: null, selo: null}};
  }
  const dpr = Math.max(1, Math.min(3, Number(op.dpr) || 1)), fio = 1 / dpr;
  const R = sorteio(semente("pergaminho"));
  const {k, yV, yVara, yTen, yIchi, lat, x0, x1, pw, ph} = geometria(W, H, op);
  const pl = op.plano && typeof op.plano === "object" ? op.plano : plano(W, H, op);

  // 0. o respiro do cordão: a parede (o azul da página) acima da vareta
  g.fillStyle = rgba(chao, 1); g.fillRect(0, 0, W, yV);
  // 1. a seda (a faixa ten no alto e as hashira dos lados): índigo com a trama em diagonais finas
  g.fillStyle = "#22304F"; g.fillRect(0, yV, W, H - yV);
  // a trama só onde a seda aparece (a faixa de cima e as duas laterais): traços curtos, um traço só para todos
  g.strokeStyle = "rgba(255,255,255,.05)"; g.lineWidth = Math.max(fio, 0.8); g.beginPath();
  const faixa = yIchi - yVara;
  for (let x = -faixa; x < W; x += 5) { g.moveTo(x, yIchi); g.lineTo(x + faixa, yVara); g.moveTo(x + faixa, yIchi); g.lineTo(x, yVara); }
  for (const xl of [0, x1]) for (let y = yIchi; y < H + lat; y += 5) { g.moveTo(xl, y); g.lineTo(xl + lat, y - lat); g.moveTo(xl + lat, y); g.lineTo(xl, y - lat); }
  g.stroke();
  // 2. o brocado (ichimonji): a faixa dourada com um pontinho a cada 6 px
  g.fillStyle = "#B08A3E"; g.fillRect(x0, yTen, pw, yIchi - yTen);
  const pd = Math.max(0.8, 1.2 * k), py = yTen + (yIchi - yTen) / 2 - pd / 2;
  g.fillStyle = "rgba(232,200,120,.5)"; g.beginPath();
  for (let x = x0 + 3; x < x1 - 1; x += 6) g.rect(x, py, pd, pd);
  g.fill();
  // 3. o papel (honshi): o centro mais claro, as bordas mais quentes
  const cx = x0 + pw / 2, cy = yIchi + ph * 0.42;
  const vinheta = g.createRadialGradient(cx, cy, Math.min(pw, ph) * 0.1, cx, cy, Math.hypot(pw, ph) * 0.62);
  vinheta.addColorStop(0, "#EFE2C4"); vinheta.addColorStop(1, "#D9C49B");
  g.fillStyle = vinheta; g.fillRect(x0, yIchi, pw, ph);

  g.save(); g.beginPath(); g.rect(x0, yIchi, pw, ph); g.clip();   // daqui até o selo, tudo fica dentro do papel
  // 4. as manchas leves e as fibras do washi de kozo (curvas finas; quantas ∝ área, de 300 a 900)
  const manchas = 4 + Math.floor(R() * 5);
  g.fillStyle = "rgba(150,110,60,.05)";
  for (let i = 0; i < manchas; i++) { g.beginPath(); g.arc(x0 + R() * pw, yIchi + R() * ph, (10 + R() * 30) * Math.max(0.5, k), 0, TAU); g.fill(); }
  const fibras = Math.min(900, Math.max(300, Math.round(pw * ph / 90)));
  const grupos = [[], [], [], [], [], []];   // (escura, clara) x (0,6 / 0,9 / 1,2 px): 6 traços no lugar de 900
  for (let i = 0; i < fibras; i++) {
    const x = x0 + R() * pw, y = yIchi + R() * ph, len = 6 + R() * 22, ang = R() * Math.PI, curv = (R() - 0.5) * len * 0.5;
    const dx = Math.cos(ang) * len, dy = Math.sin(ang) * len, clara = R() < 0.38 ? 1 : 0, larg = Math.floor(R() * 3);
    grupos[clara * 3 + larg].push([x, y, x + dx / 2 - (dy / len) * curv, y + dy / 2 + (dx / len) * curv, x + dx, y + dy]);
  }
  g.lineCap = "butt";
  grupos.forEach((lista, j) => {
    if (!lista.length) return;
    g.strokeStyle = j < 3 ? "rgba(120,95,60,.10)" : "rgba(255,250,235,.25)";
    g.lineWidth = Math.max(fio, [0.6, 0.9, 1.2][j % 3]);
    g.beginPath();
    for (const f of lista) { g.moveTo(f[0], f[1]); g.quadraticCurveTo(f[2], f[3], f[4], f[5]); }
    g.stroke();
  });
  // 5. o sol (o vermelhão --acao do Konoha, DIRECAO §5 l.116), no lugar do plano: no céu vazio, longe do texto
  if (pl.sol) { g.fillStyle = "rgba(184,58,38,.85)"; g.beginPath(); g.arc(pl.sol.x, pl.sol.y, pl.sol.r, 0, TAU); g.fill(); }
  // 6. a pintura: 3 cristas em lavagens de tinta (.18/.34/.66) que somem a 85% da altura (cena.js tinta() l.570-583),
  //    com a névoa (o papel com alfa) entre elas
  const camadas = [[0.50, 0.10, 0.30, 0.18], [0.64, 0.12, 0.20, 0.34], [0.80, 0.09, 0.12, 0.66]];   // base, amplitude, pico (do papel), opacidade
  let frente = null;
  camadas.forEach(([fb, fa, fp, a], i) => {
    const base = yIchi + ph * (fb + R() * 0.05), amp = ph * fa * (0.6 + R() * 0.8), pico = ph * fp * (0.5 + R());
    const passo = Math.max(8, pw * (0.115 + R() * 0.085));
    const p = crista(R, x0, x1, passo, base, amp, [[x0 + R() * pw, pw * (0.08 + R() * 0.15), pico], [x0 + R() * pw, pw * (0.06 + R() * 0.08), pico * 0.4]]);
    let alto = H;
    for (const q of p) alto = Math.min(alto, q[1]);
    const lav = g.createLinearGradient(0, alto, 0, alto + (H + 2 - alto) * 0.85);
    lav.addColorStop(0, rgba(TINTA, a)); lav.addColorStop(1, rgba(TINTA, 0));
    g.fillStyle = lav; g.beginPath(); tracarCurva(g, p); g.lineTo(x1 + 60, H + 2); g.lineTo(x0 - 60, H + 2); g.closePath(); g.fill();
    if (i < 2) {
      const ny = base + amp * 0.2, nh = ph * 0.14, nevoa = g.createLinearGradient(0, ny - nh / 2, 0, ny + nh / 2);
      nevoa.addColorStop(0, "rgba(239,226,196,0)"); nevoa.addColorStop(0.5, "rgba(239,226,196,.5)"); nevoa.addColorStop(1, "rgba(239,226,196,0)");
      g.fillStyle = nevoa; g.fillRect(x0, ny - nh / 2, pw, nh);
    }
    if (i === 2) frente = p;
  });
  // 7. 2 a 4 pinheiros de pincel na crista da frente (cena.js l.585-593: o tronco e 4 andares de galhos)
  const s = ph / 220, quantos = 2 + Math.floor(R() * 3), pinho = x0 + pw * (0.12 + R() * 0.6);
  g.fillStyle = rgba(TINTA, 0.8); g.strokeStyle = rgba(TINTA, 0.8); g.lineCap = "round";
  for (let i = 0; i < quantos; i++) {
    const x = pinho + i * (15 + R() * 12) * s, y = alturaEm(frente, x) + 6 * s, alt = (24 + R() * 26) * s;
    g.lineWidth = Math.max(fio, 1.6 * s); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - 3 * s, y - alt * 0.5, x + s, y - alt); g.stroke();
    g.beginPath();
    for (let j = 0; j < 4; j++) {
      const gy = y - alt + j * alt * 0.2, gw = (5 + j * 3.2 + R() * 3) * s;
      g.moveTo(x - gw, gy + 4 * s); g.quadraticCurveTo(x, gy - 5 * s, x + gw, gy + 3 * s); g.quadraticCurveTo(x, gy + s, x - gw, gy + 4 * s); g.closePath();
    }
    g.fill();
  }
  // 8. o selo: um quadrado vazio, borda dupla, sem letra (o carimbo da Batelada, sem ideograma: DIRECAO §2), no lugar do
  //    plano (o canto de baixo da pintura, longe do texto)
  if (pl.selo) {
    const {x: sx, y: sy, lado} = pl.selo;
    g.strokeStyle = "#B83A26"; g.lineWidth = Math.max(fio, 1.6);
    g.strokeRect(sx, sy, lado, lado);
    if (lado > 9) g.strokeRect(sx + 3, sy + 3, lado - 6, lado - 6);
  }
  g.restore();

  // 9. a vareta (hassō) com a sombra embaixo e o cordão que sobe dela (o .rolo.deitado do momentos.js l.84): o laço sobe
  //    até ~4k px da borda de cima (o respiro de 10k), inteiro na tela
  const vara = g.createLinearGradient(0, yV, 0, yVara);
  vara.addColorStop(0, "#FFF8EA"); vara.addColorStop(0.38, "#E3D3B0"); vara.addColorStop(1, "#7A5A3A");
  g.fillStyle = vara; g.fillRect(0, yV, W, yVara - yV);
  const sombra = g.createLinearGradient(0, yVara, 0, yVara + 3 * k);
  sombra.addColorStop(0, "rgba(20,12,6,.35)"); sombra.addColorStop(1, "rgba(20,12,6,0)");
  g.fillStyle = sombra; g.fillRect(0, yVara, W, 3 * k);
  const meio = W / 2;
  g.strokeStyle = "#B8913E"; g.lineWidth = Math.max(fio, 1.2 * k); g.beginPath();
  g.moveTo(meio - 7 * k, yV + 2 * k); g.bezierCurveTo(meio - 6 * k, yV - 8 * k, meio - 1.5 * k, yV - 8 * k, meio, yV);
  g.bezierCurveTo(meio + 1.5 * k, yV - 8 * k, meio + 6 * k, yV - 8 * k, meio + 7 * k, yV + 2 * k); g.stroke();
  // 10. o bokashi: os últimos 32% dissolvem no azul da página (o fim do frente() do cena.js l.481-483)
  const b0 = H * 0.68, bok = g.createLinearGradient(0, b0, 0, H);
  bok.addColorStop(0, rgba(chao, 0)); bok.addColorStop(0.45, rgba(chao, 0.42)); bok.addColorStop(0.82, rgba(chao, 0.94)); bok.addColorStop(1, rgba(chao, 1));
  g.fillStyle = bok; g.fillRect(0, b0, W, H - b0 + 2);
  return {ms: Math.round((relogioMs() - t0) * 10) / 10, fibras, plano: pl};
}

// ==== no navegador ======================================================================================================
const estado = {escolha: "auto", tema: "", store: null, armado: false, ouvindo: false, assentado: false, topoAssin: ""};
let relogio = 0, topoUrl = "", topoChave = "", topoPronto = "", topoAssin = "";
const medidas = {};
let ultimaMedida = null;
function medir(tema, onde, ms) { ultimaMedida = medidas[onde] = {tema, onde, ms: Math.round(ms * 10) / 10}; }
function medida(onde) { return onde ? medidas[onde] || null : ultimaMedida; }
const temDoc = () => typeof document !== "undefined" && !!document.documentElement;
function temaAtual() { return estado.armado && estado.tema ? estado.tema : resolver(ler(estado.store), new Date()); }
function marcar(tema) { if (temDoc() && document.documentElement.dataset.fundo !== tema) document.documentElement.dataset.fundo = tema; }
function avisar() {
  try { document.dispatchEvent(new CustomEvent("orq:fundo", {detail: {escolha: estado.escolha, tema: estado.tema}})); } catch (e) { /* sem DOM */ }
}
// O Automático: um único setTimeout até a próxima virada; a volta do fundo (visibilitychange) e o pageshow recalculam,
// porque o iOS congela os temporizadores da página no fundo. Nenhum laço de minuto.
function armarRelogio() {
  clearTimeout(relogio); relogio = 0;
  if (estado.escolha === "auto") relogio = setTimeout(conferir, proximaTroca(new Date()) + 250);
}
function conferir() {
  armarRelogio();
  const novo = resolver(estado.escolha, new Date());
  if (novo !== estado.tema) { estado.tema = novo; marcar(novo); avisar(); }
}
function armar(op = {}) {
  if (op.store) estado.store = op.store;
  estado.escolha = ler(estado.store);
  estado.tema = resolver(estado.escolha, new Date());
  marcar(estado.tema);
  armarRelogio();
  if (!estado.ouvindo && temDoc()) {
    estado.ouvindo = true;
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") conferir(); });
    addEventListener("pageshow", () => conferir());
  }
  estado.armado = true;
  return {escolha: estado.escolha, tema: estado.tema};
}
function aplicar(escolha, op = {}) {
  if (op.store) estado.store = op.store;
  const antes = estado.escolha + "|" + estado.tema;
  estado.escolha = gravar(estado.store, escolha);
  estado.tema = resolver(estado.escolha, new Date());
  estado.armado = true;
  marcar(estado.tema);
  armarRelogio();
  if (antes !== estado.escolha + "|" + estado.tema) avisar();   // a troca não anima: só redesenha (DIRECAO §2)
  return {escolha: estado.escolha, tema: estado.tema};
}

// Os retângulos ([x, y, w, h], em px do desenho) do texto e dos botões que ficam por cima do fundo: os elementos do seletor
// que aparecem, medidos a partir de (dx, dy) (o canto do lugar pintado na tela), só os que cruzam a altura H.
function retangulos(els, dx, dy, H) {
  const out = [];
  for (const e of els || []) {
    if (!e || typeof e.getBoundingClientRect !== "function" || !e.getClientRects().length) continue;
    const r = e.getBoundingClientRect(), y = r.top - dy;
    if (r.width < 1 || r.height < 1 || y >= H || y + r.height <= 0) continue;
    out.push([Math.round(r.left - dx), Math.round(y), Math.round(r.width), Math.round(r.height)]);
  }
  return out;
}
const planos = {};   // o último plano de cada lugar (o sol, o selo, o papel e o respiro), para os testes e a conferência

// Pinta no el o fundo resolvido: a vila (dia ou noite) pelo Aldeia.montar, ou o pergaminho num canvas só. A chave
// WxH:tema fica em el.dataset.fundo (não repinta à toa: o chat chama a cada volta); a pintura troca no lugar.
// 20/12: op.vila ("konoha", "suna" ou "kumo"; outra coisa é Konoha) diz qual vila: ela vai ao Aldeia.montar e entra na
// chave ("390x360:dia:suna"; a de Konoha fica "390x360:dia"). A troca de vila é a mesma troca de chave: os planos novos
// são pintados fora da tela e entram de uma vez no lugar dos velhos (replaceChildren), sem quadro vazio no meio.
// No pergaminho, op.evitar (um seletor, medido em relação ao el, ou a lista de retângulos) e op.enfeites dizem onde o sol
// e o selo podem ir (ou op.plano, o plano já decidido: o topo e a prévia); o plano escolhido fica em el.dataset.fundoPlano
// e repinta só quando muda.
function montar(el, op = {}) {
  if (!el || !temDoc()) return null;
  const W = Math.round(op.largura || el.clientWidth), H = Math.round(op.altura || el.clientHeight);
  if (!W || !H) return null;
  const tema = TEMAS.includes(op.tema) ? op.tema : temaAtual(), vila = vilaDoTema(tema, op.vila), chave = `${W}x${H}:${tema}${naChave(vila)}`;
  let pl = null, assin = "";
  if (tema === "pergaminho") {
    let evitar = op.evitar;
    if (typeof evitar === "string") {
      const b = el.isConnected ? el.getBoundingClientRect() : {left: 0, top: 0};
      try { evitar = retangulos(document.querySelectorAll(evitar), b.left, b.top, H); } catch (e) { evitar = []; }
    }
    pl = op.plano && typeof op.plano === "object" ? {sol: op.plano.sol || null, selo: op.plano.selo || null}
      : plano(W, H, {evitar, enfeites: op.enfeites, margem: op.margem});
    assin = assinatura(pl);
  }
  if (el.dataset.fundo === chave && (el.dataset.fundoPlano || "") === assin && el.firstChild) return raiz.Aldeia && tema !== "pergaminho" ? raiz.Aldeia.pontos() : null;
  const t0 = relogioMs();
  let volta = null;
  if (tema === "pergaminho") {
    const dpr = Math.min(2, raiz.devicePixelRatio || 1), c = document.createElement("canvas");
    c.className = "plano"; c.dataset.plano = "pergaminho";
    c.width = Math.ceil(W * dpr); c.height = Math.ceil(H * dpr);
    c.style.width = W + "px"; c.style.height = H + "px";
    const g = c.getContext("2d");
    g.scale(dpr, dpr);
    pintarPergaminho(g, W, H, {dpr, chao: op.chao, plano: pl, margem: op.margem});
    el.replaceChildren(c);
    delete el.dataset.aldeia;   // a vila que estava aqui sai: o Aldeia.montar não pode achar que ainda está pintada
    const G = geometria(W, H, {margem: op.margem});
    planos[op.onde || el.id || "?"] = {sol: pl.sol, selo: pl.selo, papel: [G.x0, G.yIchi, G.pw, G.ph], respiro: G.yV, W, H};
    el.dataset.fundoPlano = assin;
  } else {
    if (!raiz.Aldeia) return null;
    // 20/12: a pintura que falhar (o aldeia.js velho na casca, sem a vila) não derruba o chat: fica a pintura de antes
    try { volta = raiz.Aldeia.montar(el, {...op, largura: W, altura: H, tema, vila}); } catch (e) { return null; }
    if (!el.firstChild) return null;
    delete el.dataset.fundoPlano;
  }
  el.dataset.fundo = chave;
  medir(tema, op.onde || el.id || "?", relogioMs() - t0);
  return volta;
}
function limpar(el) { if (el) { el.replaceChildren(); delete el.dataset.fundo; delete el.dataset.aldeia; delete el.dataset.fundoPlano; } }

// O que fica por cima da faixa do topo (07/12, a conferência final, telas 18 e 21): o texto (o retângulo de cada linha de
// cada texto) e as peças com corpo (botão, link, chip, cartão com fundo ou borda, imagem, ícone) do cabeçalho e da tela
// aberta, e a barra de status do iPhone (o --top). O vazio entre eles fica livre: antes o retângulo da linha inteira
// ("Atualizado … ↻ … Mostrar") e o do cartão inteiro tiravam o céu todo, e o sol sumia do topo mesmo com um PC só.
// A imagem fica no alto da página e rola com ela: o retângulo na tela mais o scroll.
const SEL_TOPO = "header, main > section:not(.hidden)";
const CORPO = new Set(["BUTTON", "A", "INPUT", "SELECT", "TEXTAREA", "IMG", "SVG", "CANVAS", "VIDEO", "PICTURE"]);
function alfa(cor) {
  const m = /rgba?\(([^)]+)\)/.exec(String(cor || ""));
  if (!m) return 0;
  const p = m[1].split(/[\s,/]+/).filter(Boolean);
  return p.length > 3 ? parseFloat(p[3]) : 1;
}
function comCorpo(e, cs) {
  if (CORPO.has(String(e.tagName).toUpperCase()) || e.getAttribute("role") === "button" || (e.classList && e.classList.contains("pc"))) return true;
  return alfa(cs.backgroundColor) > 0.02 || cs.backgroundImage !== "none" || cs.boxShadow !== "none"
    || ["Top", "Right", "Bottom", "Left"].some(l => parseFloat(cs["border" + l + "Width"]) > 0 && alfa(cs["border" + l + "Color"]) > 0.02);
}
// a altura da barra de status do iPhone (o --top é env(safe-area-inset-top), que o getPropertyValue não resolve): uma
// sonda invisível com height:var(--top), fora do header e do main (o vigia não a vê)
let sonda = null;
function barraDeStatus() {
  try {
    if (!sonda || !sonda.isConnected) {
      sonda = document.createElement("div");
      sonda.setAttribute("aria-hidden", "true");
      sonda.style.cssText = "position:absolute;left:0;top:0;width:1px;height:var(--top,0px);visibility:hidden;pointer-events:none";
      document.body.append(sonda);
    }
    return sonda.offsetHeight || 0;
  } catch (e) { return 0; }
}
function evitarDoTopo(H, W) {
  const out = [];
  try {
    const sx = raiz.scrollX || 0, sy = raiz.scrollY || 0;
    const caixa = r => { const y = r.top + sy; if (r.width >= 1 && r.height >= 1 && y < H && y + r.height > 0) out.push([Math.round(r.left + sx), Math.round(y), Math.round(r.width), Math.round(r.height)]); };
    const visitar = (el, prof) => {
      if (!el.getClientRects().length) return;
      const r = el.getBoundingClientRect();
      if (r.top + sy >= H || prof > 40) return;   // abaixo da faixa (a tela vem de cima para baixo): nem olha os filhos
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.opacity === "0") return;
      if (prof > 0 && comCorpo(el, cs)) { caixa(r); return; }
      for (const n of el.childNodes) {
        if (n.nodeType === 1) visitar(n, prof + 1);
        else if (n.nodeType === 3 && n.textContent.trim()) {
          const g = document.createRange(); g.selectNodeContents(n);
          for (const q of g.getClientRects()) caixa(q);
        }
      }
    };
    for (const r of document.querySelectorAll(SEL_TOPO)) visitar(r, 0);
    const barra = barraDeStatus();   // o relógio e a bateria do iPhone
    if (barra > 0 && sy < barra) out.push([0, 0, Math.round(W || innerWidth), Math.round(barra - sy)]);
  } catch (e) { /* sem medida: o plano vê o papel vazio */ }
  return out;
}
// O Início: o plano que o topo dele tem (o sol e o selo onde ficam ou não ficam), guardado mesmo nos outros fundos; é o que
// a prévia do pergaminho em Ajustes › Aparência mostra ("a prévia tem de bater com o resultado").
let inicioPlano = null;
const abertaAgora = () => document.querySelector("main > section:not(.hidden)");
const naInicio = () => { const s = abertaAgora(); return !!s && s.id === "tabInicio"; };
// Assentado: a página já desenhou a tela aberta (o Início com os blocos, o cabeçalho com os PCs). Antes disso o topo sai sem
// o sol e sem o selo, para não piscar o sol atrás do "Mostrar" ou da chip que ainda vão chegar (07/12, tela orq-f4).
const temConteudo = () => { const s = abertaAgora(); return !!s && (s.id !== "tabInicio" || !!s.querySelector(".bloco, .esp-linha")); };
const SEM = {sol: null, selo: null};
// Com o topo pintado, o cabeçalho e a tela aberta mudam (os PCs chegam, a aba troca, o Mostrar aparece): um
// MutationObserver (sem laço, só quando o DOM muda; espera 300 ms) mede de novo e repinta só se o sol ou o selo tiverem
// de mudar de lugar (no pergaminho). Nos outros fundos ele só guarda o plano do Início (a prévia do pergaminho).
let vigia = null, vigiaT = 0, topoOp = {};
// sem DOM novo, a medida de novo em 600 ms até a tela ter o que mostrar (o mesmo temporizador do vigia: um só por vez)
function esperarAssentar(ms) { if (!estado.assentado && !vigiaT) vigiaT = setTimeout(assentar, ms); }
function assentar() {
  vigiaT = 0;
  if (temConteudo()) estado.assentado = true;
  topo(topoOp);
  esperarAssentar(600);
}
function vigiarTopo() {
  if (vigia || typeof MutationObserver !== "function") return;
  const alvos = [document.querySelector("header"), document.querySelector("main")].filter(Boolean);
  if (!alvos.length) return;
  vigia = new MutationObserver(() => { clearTimeout(vigiaT); vigiaT = setTimeout(assentar, 300); });
  for (const a of alvos) vigia.observe(a, {childList: true, subtree: true, attributes: true, attributeFilter: ["class", "hidden"]});
}
// A cor e a força do véu do fundo (o degradê do body): [r, g, b] e [no alto, a 45%]
const veuDe = (tema, vila) => ({cor: VEU_COR[tema] || VEU_COR.noite, a: (VEU_VILA[vila] || {})[tema] || VEU[tema] || VEU.noite});
// O véu pintado num canvas (a prévia): o mesmo degradê do body, da cor do fundo a a1 no alto, a2 a 45% e o azul da
// página (#050C24) no fim da faixa.
function pintarVeu(g, w, h, tema) {
  const {cor, a} = veuDe(tema), d = g.createLinearGradient(0, 0, 0, h);
  d.addColorStop(0, rgba(cor, a[0])); d.addColorStop(0.45, rgba(cor, a[1])); d.addColorStop(1, rgba(CHAO, 1));
  g.fillStyle = d; g.fillRect(0, 0, w, h);
}

// 20/12: as imagens do topo já pintadas, por chave e plano (a vila, o tema e o tamanho): voltar a uma vila já vista (o
// Hokage depois do Kazekage, na aba Chat) só troca a imagem, na hora, sem pintar de novo. Poucas (cada uma é um JPEG de
// umas dezenas de KB na memória); a mais velha sai, e o blob dela é solto se não estiver na tela.
const topoGuardado = new Map(), TOPO_GUARDA = 6;
function guardarTopo(id, url) {
  const velha = topoGuardado.get(id);
  topoGuardado.delete(id); topoGuardado.set(id, url);
  if (velha && velha !== url && velha !== topoUrl) URL.revokeObjectURL(velha);
  for (const [id2, u] of topoGuardado) {
    if (topoGuardado.size <= TOPO_GUARDA) break;
    topoGuardado.delete(id2);
    if (u !== topoUrl) URL.revokeObjectURL(u);
  }
}
// põe a imagem (e o véu do tema) no fundo do body; a de antes é solta se não ficou guardada
function usarTopo(url, H, tema, chave, assin, vila) {
  const html = document.documentElement, {cor, a} = veuDe(tema, vila), antes = topoUrl;
  html.style.setProperty("--aldeia", `url("${url}")`);
  html.style.setProperty("--aldeia-h", H + "px");
  html.style.setProperty("--fundo-veu-cor", cor.join(","));
  html.style.setProperty("--fundo-veu-1", String(a[0]));
  html.style.setProperty("--fundo-veu-2", String(a[1]));
  topoUrl = url;
  topoPronto = chave;
  estado.topoAssin = assin;
  if (antes && antes !== url && ![...topoGuardado.values()].includes(antes)) URL.revokeObjectURL(antes);
}

// A faixa do topo das telas principais: os planos pintados fora da tela, compostos numa imagem só (JPEG .88, um blob:
// na memória) posta em --aldeia, como o desenharAldeiaTopo da página (index.html l.6841-6866), com o véu do fundo.
// 20/12: op.vila (o nome, ou uma função que a página chama na hora de pintar: o vigia repinta com o op guardado e assim
// pega a vila de agora) é a vila do topo: a do Kage aceso na aba Chat; nas outras telas, Konoha.
function topo(op = {}) {
  try {
    if (!temDoc()) return;
    topoOp = op;
    const W = Math.round(op.largura || innerWidth), H = Math.round(op.altura || 168);
    const tema = temaAtual(), vila = vilaDoTema(tema, op.vila), chave = `${W}x${H}:${tema}${naChave(vila)}`;
    marcar(tema);
    vigiarTopo();
    esperarAssentar(600);
    const evitar = evitarDoTopo(H, W), pl = plano(W, H, {evitar, folga: FOLGA_TOPO});
    if (estado.assentado && naInicio()) inicioPlano = {W, H, sol: pl.sol, selo: pl.selo, assin: assinatura(pl)};
    const usado = tema === "pergaminho" && estado.assentado ? pl : SEM;
    const assin = tema === "pergaminho" ? assinatura(usado) : "";
    if (!W || !H || (chave === topoChave && assin === topoAssin)) return;
    const id = chave + "|" + assin, ja = topoGuardado.get(id);
    if (ja) { topoChave = chave; topoAssin = assin; usarTopo(ja, H, tema, chave, assin, vila); return; }   // já pintada: na hora
    const t0 = relogioMs(), lugar = document.createElement("div");
    montar(lugar, {largura: W, altura: H, tema, onde: "topo", plano: usado, vila});
    if (!lugar.firstChild) return;   // sem o aldeia.js: fica o fundo de sempre
    const dpr = Math.min(2, raiz.devicePixelRatio || 1), cv = document.createElement("canvas");
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const g = cv.getContext("2d");
    for (const plano of lugar.children) g.drawImage(plano, 0, 0);   // os planos já saem na escala do dpr (o corte é do canvas)
    medir(tema, "topo", relogioMs() - t0);
    topoChave = chave; topoAssin = assin;
    cv.toBlob(b => {
      if (!b) return;
      const url = URL.createObjectURL(b);
      guardarTopo(id, url);   // a resposta velha (outra troca já pediu outra imagem) não entra na tela, mas fica guardada
      if (topoChave === chave && topoAssin === assin) usarTopo(url, H, tema, chave, assin, vila);
    }, "image/jpeg", 0.88);
  } catch (e) { /* o topo é enfeite: nunca derruba a página */ }
}

// ==== Ajustes › Aparência: os 4 cartões (radiogroup) ===================================================================
// A prévia é o topo em miniatura (07/12, a conferência final: "a prévia tem de bater com o resultado"): pintada a 390 x 168
// (a mesma proporção de 168 x 72) e reduzida, COM o véu que o topo põe por cima (a cor e a força de cada fundo) e, no
// pergaminho, com o sol e o selo onde o topo do Início os põe (o plano dele, na escala da prévia; sem lugar livre no topo,
// a prévia também fica sem). O Automático parte a prévia na diagonal (dia e noite). Pintadas na primeira vez que o Ajustes
// abre, uma por vez (um temporizador de 0 ms cada); a do pergaminho de novo quando o plano do Início muda (os PCs chegam, o Mostrar aparece).
const PREVIA = {W: 390, H: 168, w: 168, h: 72};
function no(doc, tag, cls, texto) { const e = doc.createElement(tag); if (cls) e.className = cls; if (texto != null) e.textContent = texto; return e; }
// o plano do Início na escala da prévia (o x muda com a largura; o y, o raio e o lado vêm da altura, a mesma 168)
function planoDaPrevia() {
  const p = inicioPlano;
  if (!p || !p.W) return plano(PREVIA.W, PREVIA.H, {});
  const f = PREVIA.W / p.W, k = PREVIA.H / p.H;
  return {sol: p.sol ? {x: p.sol.x * f, y: p.sol.y * k, r: p.sol.r * k} : null,
    selo: p.selo ? {x: p.selo.x * f, y: p.selo.y * k, lado: p.selo.lado * k} : null};
}
function pintarPrevias(cartoes, doc, quais = ["dia", "noite", "pergaminho", "auto"], telas = {}) {
  const dpr = Math.min(2, raiz.devicePixelRatio || 1), fila = quais.slice();
  const tela = () => { const c = doc.createElement("canvas"); c.width = Math.round(PREVIA.w * dpr); c.height = Math.round(PREVIA.h * dpr); return c; };
  const passo = () => {
    const v = fila.shift();
    if (!v) return;
    try {
      const cv = tela(), g = cv.getContext("2d");
      if (v === "auto") {
        if (telas.dia) g.drawImage(telas.dia, 0, 0);
        if (telas.noite) {   // a metade de baixo à direita é a noite
          g.save(); g.beginPath(); g.moveTo(cv.width * 0.62, 0); g.lineTo(cv.width, 0); g.lineTo(cv.width, cv.height); g.lineTo(cv.width * 0.38, cv.height); g.closePath(); g.clip();
          g.drawImage(telas.noite, 0, 0); g.restore();
        }
      } else {
        const lugar = doc.createElement("div"), pl = v === "pergaminho" ? planoDaPrevia() : undefined;
        montar(lugar, {largura: PREVIA.W, altura: PREVIA.H, tema: v, onde: "previa", plano: pl});
        const f = PREVIA.w / PREVIA.W;
        for (const plano of lugar.children) g.drawImage(plano, 0, 0, plano.width * f, plano.height * f);
        pintarVeu(g, cv.width, cv.height, v);
        telas[v] = cv;
        if (v === "pergaminho") cartoes[v].b.dataset.previaPlano = assinatura(pl);   // o planoDe("previa") guarda o resto
      }
      cv.toBlob(b => {
        if (!b) return;
        const img = cartoes[v].img, velha = img.src;
        img.onload = () => { img.hidden = false; if (velha && velha.startsWith("blob:")) URL.revokeObjectURL(velha); };
        img.src = URL.createObjectURL(b);
      }, "image/jpeg", 0.9);
    } catch (e) { /* a prévia é enfeite: o cartão fica com o degradê */ }
    setTimeout(passo, 0);
  };
  setTimeout(passo, 0);
  return telas;
}
function ligarAjustes(el, op = {}) {
  const vazio = {mostrar() {}, redesenhar() {}};
  if (!el || !temDoc()) return vazio;
  if (op.store) estado.store = op.store;
  const doc = el.ownerDocument || document, cartoes = {};
  el.setAttribute("role", "radiogroup");
  if (!el.getAttribute("aria-label") && !el.getAttribute("aria-labelledby")) el.setAttribute("aria-label", "Fundo");
  el.classList.add("fd-grade");
  el.replaceChildren(...ESCOLHAS.map(v => {
    const b = no(doc, "button", "fd-cartao");
    b.type = "button"; b.dataset.fundo = v;
    b.setAttribute("role", "radio");
    const pv = no(doc, "span", "fd-previa fd-p-" + v), img = no(doc, "img");
    pv.setAttribute("aria-hidden", "true");
    img.alt = ""; img.hidden = true; img.decoding = "async";
    pv.append(img);
    const ok = no(doc, "i", "fd-ok", "✓"), sub = no(doc, "span", "fd-sub", SUB[v]);
    ok.setAttribute("aria-hidden", "true");
    b.append(pv, no(doc, "b", "fd-nome", ROTULO[v]), sub, ok);
    cartoes[v] = {b, img, sub};
    return b;
  }));
  const escolhida = () => estado.armado ? estado.escolha : ler(estado.store);
  function redesenhar() {
    const e = escolhida();
    for (const v of ESCOLHAS) {
      const on = v === e;
      cartoes[v].b.setAttribute("aria-checked", String(on));
      cartoes[v].b.tabIndex = on ? 0 : -1;
    }
    cartoes.auto.sub.textContent = legendaAuto(new Date());
  }
  el.addEventListener("click", ev => {
    const b = ev.target.closest && ev.target.closest(".fd-cartao");
    if (!b || !el.contains(b)) return;
    aplicar(b.dataset.fundo);
    redesenhar();
  });
  el.addEventListener("keydown", ev => {   // as setas mudam a escolha (o radiogroup do WAI-ARIA)
    const d = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[ev.key];
    if (!d) return;
    ev.preventDefault();
    const v = ESCOLHAS[(ESCOLHAS.indexOf(escolhida()) + d + ESCOLHAS.length) % ESCOLHAS.length];
    aplicar(v);
    redesenhar();
    cartoes[v].b.focus();
  });
  doc.addEventListener("orq:fundo", redesenhar);
  let telas = null;
  function mostrar() {
    redesenhar();
    if (!telas) { telas = pintarPrevias(cartoes, doc); return; }
    // o topo do Início mudou desde a última prévia (o sol achou lugar ou perdeu): só a do pergaminho de novo
    if (cartoes.pergaminho.b.dataset.previaPlano !== assinatura(planoDaPrevia())) pintarPrevias(cartoes, doc, ["pergaminho"], telas);
  }
  redesenhar();
  return {mostrar, redesenhar};
}

// ==== CSS (o <style id="estiloFundo"> do próprio módulo; só os tokens da página) ======================================
// nos fundos claros (o dia e o papel), o seletor vale só com html[data-fundo] de um deles
const claros = sel => ["dia", "pergaminho"].map(t => sel.split(",").map(x => `html[data-fundo="${t}"] ${x.trim()}`).join(",")).join(",");
const CSS = `
/* 07/12 · o fundo trocável (fundo.js): o véu do topo por fundo, o reforço do chat do Hokage e da Batelada, os cartões */
html[data-fundo] body{background:linear-gradient(rgba(var(--fundo-veu-cor,5,12,36),var(--fundo-veu-1,.62)),rgba(var(--fundo-veu-cor,5,12,36),var(--fundo-veu-2,.5)) 45%,#050C24 100%) 0 0/100% var(--aldeia-h,168px) no-repeat,var(--aldeia,none) 0 0/100% var(--aldeia-h,168px) no-repeat,#050C24}
${TEMAS.map(t => `html[data-fundo="${t}"]{--fundo-veu-cor:${VEU_COR[t].join(",")};--fundo-veu-1:${VEU[t][0]};--fundo-veu-2:${VEU[t][1]}}`).join("\n")}
${claros("#detalhe.aldeia .chat-topo,#ladoPessoal.aldeia .chat-topo")}{background:linear-gradient(rgba(5,12,36,.94),rgba(5,12,36,.82))}
${claros("#detalhe.aldeia .msgs-caixa::before,#ladoPessoal.aldeia .msgs-caixa::before")}{background:linear-gradient(rgba(5,12,36,.3),rgba(5,12,36,.66) 38%,rgba(5,12,36,.9))}
${claros("#batelada .ar-topo")}{background:linear-gradient(rgba(5,12,36,.9),rgba(5,12,36,.55))}
${claros("#batelada .bt-cena::after")}{content:"";position:absolute;inset:0;background:rgba(5,12,36,.38)}
/* sobre o fundo claro, o texto pequeno do topo (as chips dos PCs, a linha "Atualizado" e o 1º título da aba, que caem na
   faixa da imagem) sai do --muted para o --ink: medido no test_web_fundo.py, o --muted caía a 2,6:1 sobre o dia e o papel
   (sobre a noite, 5,2:1) */
${claros("header .pc,.painel-topo,.painel-topo button,#app > section > h2:first-child")}{color:var(--ink)}
${claros(".painel-topo .err")}{color:#FFD9D5}
/* 07/12 (a conferência dos prints, telas 14, 22, 24 e 31): as linhas de aviso do chat do Hokage (as ferramentas, os avisos
   do sistema, a fala de outra sessão) ganham o véu do "Hoje" (o .dia span do chat): sobre a vila de dia e o papel o
   --muted caía a 2,6:1; com o véu, >= 4,5:1 nos 3 fundos (medido no test_web_fundo) */
html[data-fundo] #detalhe.aldeia .msgs .aviso span,html[data-fundo] #ladoPessoal.aldeia .msgs .aviso span{background:rgba(11,30,63,.9)}
html[data-fundo] #detalhe.aldeia .msgs .aviso.sessao span,html[data-fundo] #ladoPessoal.aldeia .msgs .aviso.sessao span{background:rgba(16,40,78,.92)}
/* 20/12 (o fundo do chat na vila do Kage): a faixa dos Kages (o #dKages do kages_chat.js) fica logo abaixo do topo do chat,
   sobre a vila, com o véu de .46. Medido no test_web_fundo (VilasDoChatTest.test_5): no dia e no papel ele não bastava nem em
   Konoha (2,8:1 contra o --ink sobre a nuvem branca, já na main de 20/12); de noite, a lua alta da câmera de Suna fica atrás
   do Raikage (3,2:1) e, com o recorte do iPhone (--top 47), a de Konoha atrás dos nomes das vilas (2,4:1 com o --muted
   deles). Aqui o véu do topo do chat, nas três vilas: a faixa e o topo leem como uma banda só, e o nome da vila (o --muted,
   no botão aceso com o dourado por cima) fica >= 4,5:1 com a cor de verdade, também sobre o sol e a lua */
${claros("#detalhe.aldeia #dKages")}{background:rgba(5,12,36,.92)}
html[data-fundo="noite"] #detalhe.aldeia #dKages{background:rgba(5,12,36,.9)}
/* de noite, a lua da câmera alta de Suna e de Kumo fica atrás do topo do chat: com o recorte do iPhone, nos de 402 a 440 px,
   o «Parado» do #dChip caía a 3,5:1 contra o --ink. Nessas duas, o véu do dia no topo do chat também de noite */
html[data-fundo="noite"] #detalhe.aldeia[data-fundo-vila="suna"] .chat-topo,html[data-fundo="noite"] #detalhe.aldeia[data-fundo-vila="kumo"] .chat-topo{background:linear-gradient(rgba(5,12,36,.94),rgba(5,12,36,.82))}
/* a mesma faixa no alto da aba Chat (o «Chat vazio»), sobre o topo: no dia e no papel, o nome do Kage cinza (o --muted) caía
   a 4,2:1 com a cor de verdade (já na main, em Konoha). Um fundo escuro nos botões, com o dourado do aceso por cima */
${claros("#tabChat .kc-bt")}{background-color:rgba(5,12,36,.5)}
${claros("#tabChat .kc-bt.on")}{background:linear-gradient(rgba(226,184,74,.15),rgba(226,184,74,.15)) rgba(5,12,36,.5)}
.fd-grade{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 8px}
.fd-cartao{position:relative;display:flex;flex-direction:column;align-items:stretch;gap:2px;min-width:0;min-height:44px;padding:6px 6px 9px;
  border-radius:14px;background:var(--glass);box-shadow:inset 0 0 0 1px var(--stroke);color:var(--ink);text-align:left;transition:box-shadow .15s}
.fd-cartao[aria-checked="true"]{box-shadow:inset 0 0 0 2px var(--gold),0 0 0 1px var(--gold)}
.fd-cartao:focus-visible{outline:2px solid var(--gold-2);outline-offset:2px}
.fd-previa{display:block;position:relative;width:100%;aspect-ratio:168/72;border-radius:10px;overflow:hidden;background:#0B1130}
.fd-previa img{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover}
.fd-p-auto{background:linear-gradient(118deg,#8CC4E2 0 50%,#1F2A58 50% 100%)}
.fd-p-dia{background:linear-gradient(#3F8FC9,#F9E7C1)}
.fd-p-noite{background:linear-gradient(#0B1130,#4A4C7C)}
.fd-p-pergaminho{background:linear-gradient(#E3D3B0 0 8%,#22304F 8% 22%,#EFE2C4 26%,#D9C49B)}
.fd-nome{display:block;margin:5px 4px 0;font-size:14.5px;font-weight:700;line-height:1.25}
.fd-sub{display:block;margin:0 4px;font-size:12px;line-height:1.3;color:var(--muted)}
.fd-ok{position:absolute;top:10px;right:10px;display:none;place-items:center;width:22px;height:22px;border-radius:50%;
  background:var(--gold);color:#241A02;font-size:13px;font-weight:800;font-style:normal;box-shadow:0 1px 4px rgba(0,0,0,.45)}
.fd-cartao[aria-checked="true"] .fd-ok{display:grid}
@media (prefers-reduced-motion:reduce){.fd-cartao{transition:none}}
`;
function instalarCss(doc) {
  doc = doc || (typeof document !== "undefined" ? document : null);
  if (!doc || !doc.head || doc.getElementById("estiloFundo")) return;
  const s = doc.createElement("style");
  s.id = "estiloFundo"; s.textContent = CSS;
  doc.head.append(s);
}

const Fundo = {CHAVE, ESCOLHAS, TEMAS, ROTULO, SUB, VEU, VEU_VILA, NOTA, FOLGA, FOLGA_TOPO, VILAS, validaVila, valida, ler, gravar, temaDaHora, resolver, proximaTroca, legendaAuto,
  geometria, plano, pintarPergaminho, montar, limpar, topo, armar, aplicar, ligarAjustes, medida, CSS, instalarCss, SEL_TOPO, VEU_COR,
  pintarVeu, evitarDoTopo: (H = 168, W) => evitarDoTopo(H, W),
  planoDe: onde => planos[onde] ? JSON.parse(JSON.stringify(planos[onde])) : null,
  estado: () => ({escolha: estado.escolha, tema: estado.tema, armado: estado.armado, topo: topoPronto, assentado: estado.assentado,
    plano: estado.topoAssin, inicio: inicioPlano ? inicioPlano.assin : ""})};
if (typeof module !== "undefined" && module.exports) module.exports = Fundo;
else raiz.Fundo = Fundo;
})(typeof window !== "undefined" ? window : globalThis);
