"use strict";
// A aldeia da Orquestradora (Konoha) no celular: a MESMA paisagem pintada em canvas do konoha-local\web\cena.js
// (cópia deste arquivo com 4 mudanças: monta onde a página mandar, de noite, ou de dia com `op.tema = "dia"` (07/12, o
// fundo trocável do fundo.js: a paleta DIA do cena.js l.48-60), sem ouvir a janela nem o tema, e sem o dispatchEvent).
// Paisagem original; no paredão, o monumento dos 7 Hokages (08/12, o do cena.js: desenho próprio, sem símbolo nem texto). Uma pintura por tamanho e tema.
// Referências (o nível, não a peça): folhagem em três valores (Kazuo Oga), perspectiva do ar (Firewatch), telhados e
// fios de ladeira (Onomichi, Jiufen), noite índigo com poucas janelas quentes (Kawase Hasui).
window.Aldeia = (() => {
  const semente = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  function sorteio(n) {   // mulberry32: o mesmo desenho a cada abertura; sorteio(r.estado()) continua a mesma sequência de r
    let a = n >>> 0;
    return Object.assign(() => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, {estado: () => a});
  }
  const n = v => Math.round(v * 10) / 10;
  const TAU = Math.PI * 2;

  // curva suave (Catmull-Rom em Bézier) pelos pontos
  function curva(p) {
    let d = `M${n(p[0][0])} ${n(p[0][1])}`;
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
      d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
    }
    return d;
  }
  const fechar = (d, W, H) => `${d}L${n(W + 60)} ${H + 2}L-60 ${H + 2}Z`;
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

  // ==== cores ==========================================================================================
  const DIA = {
    ceu: ["#3F8FC9", "#8CC4E2", "#F9E7C1"], astro: "#FFF6CF", halo: "255,236,170",
    nuvem: ["#BFD3EA", "#F4EFE6", "#FFFDF6"],
    longe: ["#8DB4CE", "#6F9BAE"], ar: "#CFE0DF",
    rocha: ["#E7BE88", "#C9946A", "#96685A", "#F4D7A6"],
    agua: ["#EAF7FB", "#A9D3E6"],
    paredes: ["#F5E6C6", "#EFCDA2", "#E3E2CB", "#D69A72", "#F8F0DC", "#C9D5C4"],
    telhas: ["#C34E37", "#DD8139", "#3C827C", "#6E8246", "#8C4A55", "#4F6A8C", "#B96A3C"],
    madeira: "#6B4731", linha: "rgba(62,34,28,.5)", sombra: "rgba(64,36,74,.24)", luz: "rgba(255,244,205,.34)",
    janela: "#5A4A55", vidro: "#8FB7C4", metal: "#8C8F93",
    mata: ["#1F4630", "#336338", "#578A3E", "#9DBB55"], mataL: ["#3E6F57", "#548A5F", "#76A468", "#ABC77D"],
    tronco: ["#5A3D2C", "#7D5A3E", "#3B281E"],
  };
  const NOITE = {
    ceu: ["#0B1130", "#1F2A58", "#4A4C7C"], astro: "#F3EBD2", halo: "196,204,255",
    nuvem: ["#232C56", "#303B6B", "#4A5890"],
    longe: ["#2A3764", "#202B4E"], ar: "#3B4272",
    rocha: ["#4B4668", "#363353", "#242340", "#615B82"],
    agua: ["#9FB4E4", "#56689C"],
    paredes: ["#37334C", "#3C304A", "#2F3448", "#35283A", "#3D3B55", "#2C3144"],
    telhas: ["#4C2A3A", "#533626", "#1D3A45", "#283628", "#3D2744", "#222F4E", "#472F30"],
    madeira: "#1E1620", linha: "rgba(6,6,16,.6)", sombra: "rgba(5,6,22,.4)", luz: "rgba(150,165,235,.16)",
    janela: "#171826", vidro: "#2B3552", metal: "#3E4256",
    mata: ["#08131A", "#0F2127", "#193338", "#2E5054"], mataL: ["#17283C", "#1F364A", "#2C4A5A", "#40627A"],
    tronco: ["#17111A", "#241B26", "#0C0910"],
  };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mistura = (a, b, t) => { const x = rgb(a), y = rgb(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
  const alfa = (h, a) => `rgba(${rgb(h).join(",")},${a})`;

  // ==== pincéis ========================================================================================
  function caminho(g, pts) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); }
  function poli(g, pts, cor) { g.fillStyle = cor; caminho(g, pts); g.fill(); }
  const ret = (g, x, y, w, h, cor) => { g.fillStyle = cor; g.fillRect(x, y, w, h); };
  function disco(g, x, y, r, cor) { g.fillStyle = cor; g.beginPath(); g.arc(x, y, Math.max(0.1, r), 0, TAU); g.fill(); }
  function elipse(g, x, y, rx, ry, giro, cor) { g.fillStyle = cor; g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), giro, 0, TAU); g.fill(); }
  const traco = (g, pts, cor, larg) => { g.strokeStyle = cor; g.lineWidth = larg; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke(); };

  // copa pintada: a massa escura, depois toques médios e de luz no alto e à direita de cada tufo
  function copa(g, R, cx, cy, rx, ry, cores, k, dens = 1) {
    const tufos = [], quantos = Math.max(4, Math.round(rx * ry / (95 * k * k) * dens));
    for (let i = 0; i < Math.min(quantos, 26); i++) {
      const a = R() * TAU, d = Math.sqrt(R());
      tufos.push([cx + Math.cos(a) * d * rx * 0.78, cy + Math.sin(a) * d * ry * 0.72, Math.min(rx, ry) * (0.26 + R() * 0.22)]);
    }
    tufos.sort((a, b) => a[1] - b[1]);
    const folha = (x, y, t, cor) => elipse(g, x, y, t, t * 0.52, -0.5 + (R() - 0.5) * 1.3, cor);
    elipse(g, cx, cy + ry * 0.08, rx * 0.82, ry * 0.78, 0, cores[0]);
    for (const [x, y, r] of tufos) {
      disco(g, x, y, r, cores[0]);
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + R(); folha(x + Math.cos(a) * r, y + Math.sin(a) * r, (2.1 + R() * 2.2) * k, cores[0]); }
    }
    for (const [x, y, r] of tufos) {
      elipse(g, x + r * 0.16, y - r * 0.2, r * 0.74, r * 0.6, -0.3, cores[1]);
      for (let i = 0; i < 11; i++) { const a = -2.7 + R() * 2.9; folha(x + r * 0.12 + Math.cos(a) * r * 0.82, y - r * 0.14 + Math.sin(a) * r * 0.74, (1.9 + R() * 2) * k, cores[1]); }
      for (let i = 0; i < 10; i++) { const a = -1.9 + R() * 1.55, d = 0.35 + R() * 0.55; folha(x + Math.cos(a) * r * d, y + Math.sin(a) * r * d, (1.5 + R() * 1.7) * k, cores[2]); }
      if (R() > 0.45) for (let i = 0; i < 4; i++) { const a = -1.5 + R() * 0.9; folha(x + Math.cos(a) * r * (0.6 + R() * 0.3), y + Math.sin(a) * r * (0.6 + R() * 0.3), (1.2 + R() * 1.1) * k, cores[3]); }
    }
  }
  function conifera(g, R, x, y, h, cores, k) {
    const w = h * 0.36;
    for (let i = 0; i < 5; i++) {
      const t = i / 5, yy = y - h * t, ww = w * (1 - t * 0.72), alt = h * 0.34;
      poli(g, [[x - ww / 2, yy], [x - ww * 0.12, yy - alt * 0.55], [x, yy - alt], [x + ww * 0.14, yy - alt * 0.55], [x + ww / 2, yy]], cores[0]);
      poli(g, [[x, yy - alt], [x + ww * 0.14, yy - alt * 0.55], [x + ww / 2, yy], [x + ww * 0.08, yy - alt * 0.18]], cores[1]);
    }
  }

  // ==== céu, nuvens e longe ============================================================================
  function ceu(g, e) {
    const {W, H, P, k, noite, sx, sy, sr} = e;
    const d = g.createLinearGradient(0, 0, 0, H * 0.8);
    d.addColorStop(0, P.ceu[0]); d.addColorStop(0.52, P.ceu[1]); d.addColorStop(1, P.ceu[2]);
    ret(g, 0, 0, W, H, d);
    if (noite) {
      const R = sorteio(77);
      for (let i = 0; i < Math.round(W / 11); i++) disco(g, R() * W, R() * H * 0.52, (0.35 + R() * R() * 1.2), `rgba(240,236,220,${n(0.2 + R() * 0.65)})`);
    } else {   // raios largos e quase invisíveis saindo do sol
      g.save(); g.translate(sx, sy);
      for (let i = 0; i < 7; i++) {
        const a = 0.55 + i * 0.36, l = H * 2.2, ab = 0.05 + (i % 3) * 0.024;
        const f = g.createLinearGradient(0, 0, Math.cos(a) * l, Math.sin(a) * l);
        f.addColorStop(0, `rgba(${P.halo},.30)`); f.addColorStop(0.6, `rgba(${P.halo},0)`);
        poli(g, [[0, 0], [Math.cos(a - ab) * l, Math.sin(a - ab) * l], [Math.cos(a + ab) * l, Math.sin(a + ab) * l]], f);
      }
      g.restore();
    }
    const h = g.createRadialGradient(sx, sy, 0, sx, sy, sr * 5.5);
    h.addColorStop(0, `rgba(${P.halo},.85)`); h.addColorStop(0.24, `rgba(${P.halo},.32)`); h.addColorStop(1, `rgba(${P.halo},0)`);
    disco(g, sx, sy, sr * 5.5, h);
    disco(g, sx, sy, sr, P.astro);
    if (noite) { disco(g, sx - sr * 0.3, sy - sr * 0.15, sr * 0.2, "rgba(150,140,160,.22)"); disco(g, sx + sr * 0.26, sy + sr * 0.3, sr * 0.13, "rgba(150,140,160,.2)"); disco(g, sx + sr * 0.12, sy - sr * 0.42, sr * 0.09, "rgba(150,140,160,.18)"); }
  }
  // cúmulo em cel: a silhueta na cor da sombra; por dentro dela, o corpo e a luz deslocados para o sol
  function nuvem(g, R, x, y, w, h, P, dpr, forca) {
    const folga = h * 0.5, c = document.createElement("canvas");
    c.width = Math.ceil((w + folga * 2) * dpr); c.height = Math.ceil((h + folga * 2) * dpr);
    const o = c.getContext("2d");
    o.scale(dpr, dpr);
    const base = h + folga * 0.4, montes = [];
    const quantos = 13;
    for (let i = 0; i < quantos; i++) {
      const t = (i + 0.5) / quantos, corpo = Math.sin(Math.PI * t) ** 0.8;
      const r = h * (0.13 + 0.32 * corpo * (0.62 + R() * 0.6));
      montes.push([folga + w * t + (R() - 0.5) * w * 0.05, base - r * (0.62 + R() * 0.2) - (i % 3 === 1 ? h * 0.2 * corpo : 0), r]);
    }
    o.save(); o.beginPath(); o.rect(0, 0, w + folga * 2, base); o.clip();
    for (const [mx, my, r] of montes) disco(o, mx, my, r, P.nuvem[0]);
    ret(o, folga + w * 0.04, base - h * 0.2, w * 0.92, h * 0.2, P.nuvem[0]);
    o.globalCompositeOperation = "source-atop";
    for (const [mx, my, r] of montes) disco(o, mx + r * 0.1, my - r * 0.2, r * 0.92, P.nuvem[1]);
    for (const [mx, my, r] of montes) disco(o, mx + r * 0.26, my - r * 0.42, r * 0.58, P.nuvem[2]);
    o.restore();
    g.globalAlpha = forca; g.drawImage(c, x - folga, y - base, w + folga * 2, h + folga * 2); g.globalAlpha = 1;
  }
  function nuvens(g, e) {
    const {H, P, k, vx0, vw, dpr, noite} = e, R = sorteio(44), f = noite ? 0.8 : 0.97;
    nuvem(g, R, vx0 - vw * 0.03, H * 0.54, vw * 0.3, H * 0.44, P, dpr, f);
    nuvem(g, R, vx0 + vw * 0.36, H * 0.34, vw * 0.15, H * 0.12, P, dpr, f * 0.85);
    nuvem(g, R, vx0 + vw * 0.66, H * 0.6, vw * 0.34, H * 0.4, P, dpr, f);
    nuvem(g, R, vx0 - vw * 0.46, H * 0.3, vw * 0.24, H * 0.16, P, dpr, f * 0.8);
    nuvem(g, R, vx0 + vw * 1.08, H * 0.38, vw * 0.3, H * 0.2, P, dpr, f * 0.85);
    // fiapos altos, de pincel quase seco
    for (const [fx, fy, l] of [[0.18, 0.17, 0.17], [0.52, 0.1, 0.12], [0.58, 0.14, 0.2], [-0.3, 0.12, 0.2]])
      for (let i = 0; i < 4; i++) elipse(g, vx0 + vw * fx + i * 22 * k, H * fy + i * 3.4 * k, vw * l * (0.5 - i * 0.08), (2.4 - i * 0.4) * k, -0.025, alfa(P.nuvem[2], 0.5 - i * 0.08));
  }
  // ==== o monumento dos 7 Hokages ======================================================================
  // Sete rostos de pedra esculpidos no paredão, lado a lado, do 1º ao 7º da esquerda para a direita, como o monumento
  // da vila. Desenho próprio, no traço desta paisagem: nada copiado de quadro nem da arte oficial, sem símbolo e sem
  // texto. É relevo na cor da rocha: a base em rocha[1], o miolo virado para a luz (que vem da esquerda, como nos blocos)
  // em rocha[0], a sombra jogada e as cavidades em rocha[2], o brilho das bordas em rocha[3] e um contorno fino como as
  // fendas. Cada um se reconhece pelo traço: 1º cabelo longo e liso; 2º espetado, com as marcas nas bochechas; 3º o mais
  // velho, com as rugas e o cavanhaque; 4º a franja espetada e longa; 5º a marquinha na testa e o cabelo preso;
  // 6º a máscara até o queixo e o cabelo espetado de lado; 7º espetado, com os bigodinhos nas bochechas.
  // Referência (o nível, não a peça): os relevos de rosto em penhasco (Mount Rushmore, os budas de Longmen), lidos de longe
  // pela luz de um lado só.
  const vazio = {beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {}, stroke() {}, arc() {}, ellipse() {}};
  const toca = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  // um contexto que não pinta: guarda a caixa [x0, y0, x1, y1] de cada forma preenchida (mede a mata da crista antes dela)
  function medidor() {
    const caixas = [];
    let c = null;
    const pt = (x, y) => { if (!c) c = [x, y, x, y]; else { c[0] = Math.min(c[0], x); c[1] = Math.min(c[1], y); c[2] = Math.max(c[2], x); c[3] = Math.max(c[3], y); } };
    return {caixas, beginPath() { c = null; }, closePath() {}, moveTo: pt, lineTo: pt, stroke() { c = null; },
      arc(x, y, r) { pt(x - r, y - r); pt(x + r, y + r); },
      ellipse(x, y, rx, ry, giro) { const co = Math.cos(giro), si = Math.sin(giro), hx = Math.hypot(rx * co, ry * si), hy = Math.hypot(rx * si, ry * co); pt(x - hx, y - hy); pt(x + hx, y + hy); },
      fill() { if (c) caixas.push(c); c = null; }};
  }
  // a caixa de cada rosto: largura s, altura 1,2·s; entre um e outro, 0,12·s; o nicho passa 0,3·s de cada ponta
  const ROSTO_ALT = 1.2, ROSTO_VAO = 0.12, ROSTO_NICHO = 0.3;
  // as copas das árvores grandes da frente (frente(): arvoreGrande), em [dx, dy, rx, ry] da largura e da altura
  const COPAS_ARVORE = [[-0.44, 0.66, 0.4, 0.17], [0.46, 0.62, 0.38, 0.16], [-0.18, 0.85, 0.46, 0.2], [0.3, 0.83, 0.42, 0.19], [0.04, 0.98, 0.36, 0.16], [0.02, 0.7, 0.4, 0.17]];

  // o que é pintado na frente do paredão e sobe alto (vila(), frente(), galho() e a serra de perto), do lado seguro
  function naFrente(e) {
    const {W, H, k, vx0, vw} = e, caixas = [];
    // o telhado mais alto que cada fileira alcança: a torre redonda (parede 1,1·h1, telhado 1,34·r com r até 29, ponta 11,7,
    // onda do chão 10, tudo no k da fileira); os postes da rua da frente começam em 0,66·H
    const telhados = Math.min(H * 0.725 - (1.1 * 62 + 60.7) * 0.6 * k, H * 0.81 - (1.1 * 58 + 60.7) * 0.8 * k, H * 0.9 - (1.1 * 48 + 60.7) * k, H * 0.66);
    // os marcos da silhueta (vila()): pagode, torre redonda e torre de vigia, com a flâmula do momentos.js, que abre à esquerda
    const pg = vx0 + vw * 0.285, rd = vx0 + vw * 0.61, tv = vx0 + vw * 0.765;
    caixas.push([pg - 34 * k, H * 0.79 - 116 * k, pg + 34 * k, H], [rd - 38 * k, H * 0.61 - 49 * k, rd + 38 * k, H], [tv - 36 * k, H * 0.49 - 48 * k, tv + 21 * k, H]);
    // as árvores grandes que emolduram a janela (frente())
    const arvores = [[vx0 + vw * 0.035, H * 0.98, H * 0.6, 150 * k], [vx0 + vw * 0.985, H * 0.98, H * 0.5, 128 * k]];
    if (vx0 > 300) arvores.push([vx0 * 0.3, H, H * 0.58, 130 * k], [vx0 + vw + (W - vx0 - vw) * 0.72, H, H * 0.54, 120 * k]);
    for (const [x, base, h, larg] of arvores) {   // o tronco, e cada copa com o galho que vai até ela
      caixas.push([x - larg * 0.13, base - h * 0.72, x + larg * 0.13, H]);
      for (const [dx, dy, rx, ry] of COPAS_ARVORE) {
        const RX = rx * larg, RY = ry * h, m = 0.48 * Math.min(RX, RY) + 5 * k, cx = x + dx * larg, cy = base - h * dy;
        caixas.push([cx - 0.82 * RX - m, cy - 0.72 * RY - m, cx + 0.82 * RX + m, H], [Math.min(x, x + dx * larg * 0.8) - 3 * k, cy - 3 * k, Math.max(x, x + dx * larg * 0.8) + 3 * k, H]);
      }
    }
    // o galho do canto de cima (galho(): até 178 para a esquerda e 126 para baixo, mais as folhas)
    const ks = Math.max(0.7, k), gx = vx0 + vw - 4;
    caixas.push([gx - 215 * ks, -H, gx + 80 * ks, 165 * ks]);
    // a serra de perto (s2 de serras(), pintada depois da mesa): base 0,72·H menos 0,05·H e os dois picos, e as copas dela
    const picos = [[vx0 + vw * 0.08, 110 * k, H * 0.1], [vx0 + vw * 0.9, 140 * k, H * 0.11]];
    const serra = (a, b) => H * 0.67 - 19 * k - picos.reduce((s, [c, l, alt]) => s + alt * Math.exp(-(Math.abs((Math.min(Math.max(c, a - 26 * k), b + 26 * k) - c) / l) ** 1.6)), 0);
    return {telhados, caixas, serra};
  }

  // Onde ficam os 7 rostos: na parte larga da mesa central, entre a mata da crista e os telhados, sem encostar na cachoeira
  // nem em nada da frente. Procura o maior tamanho em que os 7 cabem (do mesmo tamanho, sempre na ordem): de preferência
  // todos de um lado da cachoeira; se assim ficarem bem menores (menos de 80% do melhor), divide entre os dois lados.
  // `mata` são as caixas da mata da crista, já medidas (o rosto fica abaixo dela e da borda da rocha).
  // Devolve as caixas [x, y, s, 1,2·s, n] e os retângulos de cada grupo (para não pintar terraço nem moita ali).
  function faixaMonumento(e, crest, ax, aw, mata) {
    const {H, k} = e, x0 = crest[0][0], x1 = crest[crest.length - 1][0], w = x1 - x0, seg = w / (crest.length - 1);
    const {telhados, caixas, serra} = naFrente(e);
    // o teto de cada coluna de 1 px: o fim da mata da crista e a borda da rocha (um ponto da crista vale um passo para cada lado)
    const ini = Math.floor(x0 - seg - 2), teto = new Float64Array(Math.ceil(w + 2 * seg) + 6).fill(-Infinity);
    const subir = (a, b, y) => { for (let i = Math.max(0, Math.floor(a) - ini), f = Math.min(teto.length - 1, Math.ceil(b) - ini); i <= f; i++) if (y > teto[i]) teto[i] = y; };
    for (const [c0, , c2, c3] of mata) subir(c0, c2, c3);
    for (const [x, y] of crest) subir(x - seg, x + seg, y + 2 * k);
    // a tabela do máximo por trecho (cada nível guarda o máximo de 2^j colunas): a busca pergunta milhares de trechos
    const tab = [teto];
    for (let j = 1; (1 << j) <= teto.length; j++) {
      const ant = tab[j - 1], meia = 1 << (j - 1), cur = new Float64Array(teto.length - (1 << j) + 1);
      for (let i = 0; i < cur.length; i++) cur[i] = Math.max(ant[i], ant[i + meia]);
      tab.push(cur);
    }
    // a rocha livre [cima, baixo] para uma fileira de a até b
    const janela = (a, b) => {
      const i = Math.max(0, Math.floor(a) - ini), f = Math.min(teto.length - 1, Math.ceil(b) - ini), j = 31 - Math.clz32(Math.max(1, f - i + 1));
      let cima = f < i ? -Infinity : Math.max(tab[j][i], tab[j][f - (1 << j) + 1]), baixo = Math.min(telhados, serra(a, b));
      for (const [c0, c1, c2, c3] of caixas) if (c0 < b && c2 > a) { if (c1 <= cima) cima = Math.max(cima, c3); else baixo = Math.min(baixo, c1); }
      return [cima + 1.5 * k, baixo - 2 * k];
    };
    // a largura de n rostos com o nicho em volta (0,3·s de cada lado, onde ficam a borda e a sombra do último)
    const largura = (n, s) => s * (n + (n - 1) * ROSTO_VAO + 2 * ROSTO_NICHO);
    const sMax = 53 * k;
    // onde n rostos de tamanho s cabem no vão [A, B]: cada posição p com a rocha livre [c, b] dela
    const caber = (n, A, B, s) => {
      if (!n) return [[A, -Infinity, Infinity]];
      const G = largura(n, s), passo = Math.max(1, (B - A - G) / 40), ok = [];
      for (let p = A; p <= B - G + 0.01; p += passo) { const [c, b] = janela(p, p + G); if (b - c >= s * ROSTO_ALT) ok.push([p, c, b]); }
      return ok;
    };
    // nL rostos à esquerda da cachoeira e 7 - nL à direita, todos na mesma altura: o par de posições mais perto do meio
    // de cada vão em que os dois grupos têm a mesma faixa livre (ou null)
    const L = [x0 + w * 0.03, ax - aw * 1.5], R = [ax + aw * 1.5, x1 - w * 0.03];
    const arranjo = (nL, s) => {
      const okL = caber(nL, ...L, s), okR = caber(7 - nL, ...R, s), alto = s * ROSTO_ALT;
      const meio = (n, [A, B]) => (A + B - largura(n, s)) / 2, mL = meio(nL, L), mR = meio(7 - nL, R);
      let melhor = null;
      for (const l of okL) for (const r of okR) {
        const c = Math.max(l[1], r[1]), b = Math.min(l[2], r[2]);
        if (b - c < alto) continue;
        const d = (nL ? Math.abs(l[0] - mL) : 0) + (nL < 7 ? Math.abs(r[0] - mR) : 0);
        if (!melhor || d < melhor.d) melhor = {d, pL: l[0], pR: r[0], c, b};
      }
      return melhor;
    };
    const maior = nL => {   // o maior s desse arranjo
      let lo = 0, hi = sMax;
      for (const [n, [A, B]] of [[nL, L], [7 - nL, R]]) if (n) hi = Math.min(hi, (B - A) / (n + (n - 1) * ROSTO_VAO + 2 * ROSTO_NICHO));
      if (hi <= 0) return 0;
      if (arranjo(nL, hi)) return hi;
      for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (arranjo(nL, m)) lo = m; else hi = m; }
      return lo;
    };
    const tam = [];
    for (let nL = 0; nL <= 7; nL++) tam.push([nL, maior(nL)]);
    const melhor = Math.max(...tam.map(t => t[1]));
    let [nL, s] = tam[7][1] >= melhor * 0.8 ? tam[7] : tam.filter(t => t[1] >= melhor - 0.01).pop();
    s = Math.max(1, s * 0.995);
    // a mesma altura para os dois grupos, os rostos logo abaixo da mata, com um respiro; cada grupo num nicho desbastado na
    // rocha, um pouco maior que os rostos (a área onde não entra terraço nem moita)
    const ar = arranjo(nL, s), alto = s * ROSTO_ALT, rostos = [], areas = [];
    if (!ar) return {rostos, areas, s};   // nenhum lugar livre (não acontece nos tamanhos da página): sem monumento
    const y = ar.c + Math.max(0, ar.b - ar.c - alto) * 0.3;
    for (const [n, p, de] of [[nL, ar.pL, 0], [7 - nL, ar.pR, nL]]) {
      if (!n) continue;
      for (let i = 0; i < n; i++) rostos.push([p + s * (ROSTO_NICHO + i * (1 + ROSTO_VAO)), y, s, alto, de + i + 1]);
      areas.push([p, y - 0.12 * s, p + largura(n, s), y + 1.42 * s]);
    }
    return {rostos, areas, s};
  }

  // ---- os rostos, em unidades da largura (x de -0,5 a 0,5; y de 0, o alto do cabelo, a 1,2, o queixo) ----
  // a cara comum; o 3º é um pouco mais longo e magro
  const CARA = [[-0.3, 0.36], [0, 0.33], [0.3, 0.36], [0.35, 0.5], [0.36, 0.68], [0.32, 0.86], [0.24, 1.01], [0.12, 1.12], [0, 1.16], [-0.12, 1.12], [-0.24, 1.01], [-0.32, 0.86], [-0.36, 0.68], [-0.35, 0.5]];
  const CARA_VELHA = [[-0.29, 0.34], [0, 0.31], [0.29, 0.34], [0.33, 0.5], [0.34, 0.68], [0.3, 0.88], [0.22, 1.03], [0.11, 1.13], [0, 1.16], [-0.11, 1.13], [-0.22, 1.03], [-0.3, 0.88], [-0.34, 0.68], [-0.33, 0.5]];
  // cada rosto: atras (o que fica atrás da cara: cabelo comprido, as mechas presas), cara, cabelo (na frente da cara),
  // fios (riscos de sombra no cabelo), luz (riscos de brilho, do lado da luz) e traco (o sinal de cada um: marcas,
  // rugas, cavanhaque, máscara...), que recebe o pincel do rosto
  const ROSTOS = [
    {   // 1º: cabelo longo e liso, repartido ao meio, caindo dos dois lados até abaixo do queixo
      atras: [[[-0.47, 1.2], [-0.48, 0.62], [-0.44, 0.27], [-0.27, 0.06], [0, 0.02], [0.27, 0.06], [0.44, 0.27], [0.48, 0.62], [0.47, 1.2], [0.33, 1.17], [0.32, 0.7], [-0.32, 0.7], [-0.33, 1.17]]],
      cabelo: [[[0, 0.05], [-0.05, 0.2], [-0.16, 0.33], [-0.31, 0.41], [-0.38, 0.62], [-0.42, 0.36], [-0.33, 0.15], [-0.17, 0.07]],
        [[0, 0.05], [0.05, 0.2], [0.16, 0.33], [0.31, 0.41], [0.38, 0.62], [0.42, 0.36], [0.33, 0.15], [0.17, 0.07]]],
      fios: [[[0, 0.06], [0, 0.22]], [[-0.12, 0.12], [-0.25, 0.34]], [[0.12, 0.12], [0.25, 0.34]], [[-0.41, 0.66], [-0.42, 1.14]], [[0.41, 0.66], [0.42, 1.14]], [[-0.36, 0.74], [-0.37, 1.1]], [[0.36, 0.74], [0.37, 1.1]]],
      luz: [[[-0.45, 0.32], [-0.46, 0.62], [-0.45, 1.14]], [[-0.06, 0.1], [-0.18, 0.25]]],
    },
    {   // 2º: cabelo curto e espetado para cima; duas marcas riscadas em cada bochecha e uma no queixo
      cabelo: [[[-0.36, 0.52], [-0.4, 0.33], [-0.5, 0.22], [-0.36, 0.19], [-0.38, 0.03], [-0.22, 0.13], [-0.14, 0], [-0.03, 0.11], [0.08, 0], [0.16, 0.12], [0.32, 0.03], [0.32, 0.19], [0.48, 0.22], [0.4, 0.33], [0.36, 0.52], [0.3, 0.4], [0.17, 0.35], [0.05, 0.39], [-0.06, 0.35], [-0.19, 0.38], [-0.3, 0.4]]],
      fios: [[[-0.3, 0.3], [-0.38, 0.16]], [[-0.15, 0.27], [-0.14, 0.08]], [[0.04, 0.27], [0.08, 0.07]], [[0.22, 0.27], [0.3, 0.1]]],
      luz: [[[-0.41, 0.31], [-0.46, 0.23]], [[-0.35, 0.18], [-0.36, 0.07]], [[-0.13, 0.08], [-0.05, 0.14]]],
      traco(p) { for (const l of [-1, 1]) { p.risco([[l * 0.16, 0.72], [l * 0.15, 0.88]], 2, 0.04); p.risco([[l * 0.24, 0.71], [l * 0.23, 0.85]], 2, 0.04); } p.risco([[0, 1.04], [0, 1.12]], 2, 0.035); },
    },
    {   // 3º: o mais velho: testa alta com rugas, o cabelo baixo e ralo dos lados, as bochechas marcadas e o cavanhaque
      cara: CARA_VELHA,
      cabelo: [[[-0.35, 0.58], [-0.38, 0.33], [-0.3, 0.17], [-0.12, 0.1], [0, 0.12], [0.12, 0.1], [0.3, 0.17], [0.38, 0.33], [0.35, 0.58], [0.31, 0.44], [0.24, 0.32], [0.1, 0.26], [0, 0.29], [-0.1, 0.26], [-0.24, 0.32], [-0.31, 0.44]]],
      fios: [[[-0.3, 0.3], [-0.2, 0.2]], [[0.3, 0.3], [0.2, 0.2]], [[-0.06, 0.2], [0.06, 0.2]]],
      luz: [[[-0.36, 0.36], [-0.32, 0.22], [-0.18, 0.14]]],
      traco(p) {
        for (const y of [0.37, 0.43]) p.risco([[-0.17, y + 0.01], [0, y - 0.005], [0.17, y + 0.01]], 2, 0.03);
        for (const l of [-1, 1]) { p.risco([[l * 0.1, 0.84], [l * 0.17, 0.98]], 2, 0.035); p.risco([[l * 0.25, 0.62], [l * 0.3, 0.66]], 2, 0.025); }
        p.poli([[-0.13, 1.03], [0, 1.06], [0.13, 1.03], [0.1, 1.12], [0.03, 1.2], [-0.03, 1.2], [-0.1, 1.12]], 1, 0.9);
        p.poli([[-0.11, 1.05], [0, 1.08], [0.02, 1.18], [-0.04, 1.18], [-0.09, 1.11]], 0, 0.9);
        p.risco([[0.02, 1.08], [0.02, 1.18]], 2, 0.03); p.risco([[0.08, 1.07], [0.05, 1.15]], 2, 0.025);
      },
    },
    {   // 4º: espetado em cima, com a franja longa em pontas caindo pela testa e mechas compridas dos lados do rosto
      cabelo: [[[-0.42, 0.98], [-0.42, 0.62], [-0.5, 0.36], [-0.39, 0.29], [-0.46, 0.1], [-0.25, 0.15], [-0.2, 0], [-0.05, 0.1], [0.07, 0], [0.17, 0.13], [0.36, 0.05], [0.35, 0.25], [0.5, 0.33], [0.43, 0.58], [0.43, 0.98], [0.34, 0.72], [0.3, 0.46], [0.24, 0.42], [0.18, 0.58], [0.1, 0.4], [0.02, 0.6], [-0.07, 0.4], [-0.15, 0.6], [-0.22, 0.42], [-0.3, 0.46], [-0.34, 0.72]]],
      fios: [[[-0.38, 0.5], [-0.4, 0.86]], [[0.38, 0.5], [0.4, 0.86]], [[-0.2, 0.2], [-0.15, 0.5]], [[0.02, 0.18], [0.02, 0.5]], [[0.2, 0.2], [0.17, 0.5]]],
      luz: [[[-0.44, 0.38], [-0.43, 0.62], [-0.42, 0.9]], [[-0.42, 0.13], [-0.27, 0.19]], [[-0.18, 0.04], [-0.08, 0.13]]],
    },
    {   // 5º: cabelo liso preso em duas mechas atrás das orelhas, repartido ao meio; a marquinha em losango na testa
      atras: [[[-0.47, 1.18], [-0.52, 0.98], [-0.47, 0.8], [-0.38, 0.82], [-0.36, 1.12]], [[0.47, 1.18], [0.52, 0.98], [0.47, 0.8], [0.38, 0.82], [0.36, 1.12]]],
      cabelo: [[[-0.36, 0.6], [-0.41, 0.3], [-0.29, 0.11], [0, 0.05], [0.29, 0.11], [0.41, 0.3], [0.36, 0.6], [0.31, 0.44], [0.24, 0.35], [0.1, 0.32], [0, 0.36], [-0.1, 0.32], [-0.24, 0.35], [-0.31, 0.44]],
        [[-0.42, 0.74], [-0.37, 0.7], [-0.37, 0.86], [-0.44, 0.86]], [[0.42, 0.74], [0.37, 0.7], [0.37, 0.86], [0.44, 0.86]]],
      fios: [[[0, 0.07], [0, 0.34]], [[-0.15, 0.13], [-0.28, 0.36]], [[0.15, 0.13], [0.28, 0.36]], [[-0.46, 0.92], [-0.42, 1.12]], [[0.46, 0.92], [0.42, 1.12]]],
      luz: [[[-0.39, 0.3], [-0.3, 0.14], [-0.12, 0.08]], [[-0.5, 0.96], [-0.47, 1.14]]],
      traco(p) { p.poli([[0, 0.39], [0.045, 0.445], [0, 0.5], [-0.045, 0.445]], 2, 0.95); p.poli([[0, 0.405], [-0.03, 0.445], [0, 0.48]], 3, 0.9); },
    },
    {   // 6º: a máscara cobrindo do nariz ao queixo; o cabelo espetado e jogado para um lado, caindo sobre um olho
      cabelo: [[[0.37, 0.58], [0.4, 0.3], [0.3, 0.12], [0.12, 0.08], [-0.08, 0.04], [-0.28, 0.04], [-0.5, 0.09], [-0.37, 0.15], [-0.52, 0.26], [-0.38, 0.3], [-0.5, 0.42], [-0.36, 0.43], [-0.4, 0.6], [-0.27, 0.5], [-0.24, 0.62], [-0.14, 0.5], [-0.06, 0.4], [0.1, 0.37], [0.24, 0.38], [0.31, 0.46]]],
      fios: [[[0.2, 0.15], [-0.1, 0.24]], [[0.25, 0.28], [-0.06, 0.32]], [[-0.18, 0.4], [-0.26, 0.52]], [[-0.3, 0.2], [-0.44, 0.27]]],
      luz: [[[-0.48, 0.1], [-0.3, 0.07], [-0.1, 0.07]], [[-0.49, 0.28], [-0.4, 0.31]]],
      traco(p) {
        const mascara = [[-0.355, 0.68], [-0.18, 0.66], [-0.03, 0.62], [0, 0.6], [0.03, 0.62], [0.18, 0.66], [0.355, 0.68], [0.32, 0.86], [0.24, 1.01], [0.12, 1.12], [0, 1.16], [-0.12, 1.12], [-0.24, 1.01], [-0.32, 0.86]];
        p.poli(mascara, 1, 1);
        p.poli([[-0.33, 0.7], [-0.03, 0.645], [0, 0.63], [-0.01, 0.84], [-0.08, 1.06], [-0.2, 1.0], [-0.29, 0.86]], 0, 1);
        p.risco(mascara.slice(0, 7), 2, 0.035);
        p.risco([[0.015, 0.63], [0.05, 0.8], [0.02, 0.86]], 2, 0.03);
        p.risco([[-0.015, 0.64], [-0.03, 0.8]], 3, 0.025);
      },
      semBoca: true, semNariz: true,
    },
    {   // 7º: bem espetado, com pontas para todos os lados e caindo na testa; três bigodinhos em cada bochecha
      cabelo: [[[-0.37, 0.6], [-0.5, 0.48], [-0.4, 0.4], [-0.52, 0.26], [-0.38, 0.22], [-0.44, 0.04], [-0.24, 0.12], [-0.16, -0.0], [-0.06, 0.1], [0.06, -0.0], [0.13, 0.11], [0.3, 0.02], [0.28, 0.19], [0.5, 0.2], [0.4, 0.33], [0.52, 0.46], [0.37, 0.6], [0.32, 0.44], [0.22, 0.48], [0.18, 0.36], [0.07, 0.46], [0.02, 0.35], [-0.08, 0.47], [-0.13, 0.35], [-0.24, 0.48], [-0.29, 0.41]]],
      fios: [[[-0.32, 0.34], [-0.42, 0.25]], [[-0.18, 0.26], [-0.18, 0.08]], [[0.02, 0.24], [0.05, 0.06]], [[0.2, 0.26], [0.26, 0.09]], [[0.33, 0.36], [0.44, 0.3]]],
      luz: [[[-0.44, 0.44], [-0.49, 0.29]], [[-0.4, 0.2], [-0.42, 0.07]], [[-0.16, 0.05], [-0.07, 0.13]]],
      traco(p) { for (const l of [-1, 1]) for (const [y, d] of [[0.76, -0.02], [0.82, 0], [0.88, 0.025]]) p.risco([[l * 0.15, y], [l * 0.3, y + d]], 2, 0.03); },
    },
  ];

  // pinta os rostos já posicionados, dentro da mesa (antes do véu de ar, para pegar a mesma perspectiva)
  function monumento(g, e, faixa) {
    const P = e.P, roc = P.rocha, s0 = faixa.s;
    // o nicho de cada grupo: a rocha desbastada em volta das cabeças (em arco sobre cada uma), um pouco funda: a borda de
    // cima e a da esquerda na sombra, a da direita pegando luz; embaixo ela some de volta no paredão, sem moldura
    for (const [a0, , a1] of faixa.areas) {
      const de = faixa.rostos.filter(r => r[0] >= a0 && r[0] < a1), y = de[0][1], s = s0, m = 0.06 * s;
      const x0 = de[0][0] - 0.2 * s, x1 = de[de.length - 1][0] + 1.2 * s, yB = y + 1.36 * s;
      const cima = [[x0 - m * 0.5, y + 0.34 * s]];
      for (const [bx] of de) cima.push([bx - 0.08 * s, y + 0.13 * s], [bx + 0.14 * s, y - 0.01 * s], [bx + 0.5 * s, y - 0.09 * s], [bx + 0.86 * s, y - 0.01 * s], [bx + 1.08 * s, y + 0.13 * s]);
      cima.push([x1 + m * 0.5, y + 0.34 * s]);
      const baixo = [];
      for (let i = 0, q = Math.max(2, de.length * 2); i <= q; i++) baixo.push([x1 - (x1 - x0) * i / q, yB + ((i * 5) % 3 - 1) * 0.035 * s]);
      poli(g, [...cima, ...baixo], roc[1]);
      traco(g, cima.map(([x, yy]) => [x, yy + 0.05 * s]), alfa(roc[2], 0.5), Math.max(0.8, 0.1 * s));
      poli(g, [cima[0], [x0 + m, y + 0.3 * s], [x0 + m * 1.2, yB], [x0, yB]], alfa(roc[2], 0.45));
      poli(g, [[x1 - m * 1.2, y + 0.3 * s], cima[cima.length - 1], [x1, yB], [x1 - m * 1.1, yB]], alfa(roc[0], 0.9));
      traco(g, [[x0, yB], ...cima, [x1, yB]], alfa(roc[2], 0.7), Math.max(0.6, 0.03 * s));
    }
    for (const [bx, by, s, , num] of faixa.rostos) {
      const d = ROSTOS[num - 1], cara = d.cara || CARA, cx = bx + s / 2;
      const M = ([x, y]) => [cx + x * s, by + y * s];
      const larg = l => Math.max(0.55, l * s);
      const pincel = {
        poli: (pts, c, a = 1) => poli(g, pts.map(M), a < 1 ? alfa(roc[c], a) : roc[c]),
        risco: (pts, c, l, a = 0.85) => traco(g, pts.map(M), alfa(roc[c], a), larg(l)),
      };
      // volume: a base, o miolo puxado para a luz (em cima, à esquerda) e o contorno de fenda
      const volume = (pts, contorno = true) => {
        const mx = pts.reduce((t, p) => t + p[0], 0) / pts.length, my = pts.reduce((t, p) => t + p[1], 0) / pts.length;
        pincel.poli(pts, 1);
        pincel.poli(pts.map(([x, y]) => [mx + (x - mx) * 0.8 - 0.04, my + (y - my) * 0.84 - 0.025]), 0);
        if (contorno) pincel.risco([...pts, pts[0]], 2, 0.028, 0.75);
      };
      const tudo = [...(d.atras || []), cara, ...(d.cabelo || [])];
      // a sombra que a cabeça joga no nicho (para a direita e para baixo)
      for (const pts of tudo) pincel.poli(pts.map(([x, y]) => [x + 0.08, y + 0.05]), 2, 0.6);
      // o pescoço, que sai da rocha e some no lábio do nicho, com a sombra do queixo
      pincel.poli([[-0.2, 0.9], [0.2, 0.9], [0.25, 1.36], [-0.25, 1.36]], 1);
      pincel.poli([[-0.2, 0.9], [-0.02, 0.9], [-0.04, 1.36], [-0.25, 1.36]], 0);
      pincel.poli([[0.12, 0.9], [0.2, 0.9], [0.25, 1.36], [0.15, 1.36]], 2, 0.5);
      elipse(g, cx + 0.04 * s, by + 1.17 * s, 0.2 * s, 0.06 * s, 0, alfa(roc[2], 0.75));
      for (const pts of d.atras || []) volume(pts);
      for (const l of [-1, 1]) if (!d.atras) { const [ox, oy] = M([l * 0.37, 0.7]); elipse(g, ox, oy, 0.055 * s, 0.1 * s, 0, roc[l < 0 ? 0 : 1]); }
      // a cara: a base, o lado da luz, a sombra do lado direito, o brilho da borda esquerda
      pincel.poli(cara, 1);
      pincel.poli([cara[0], [0.02, 0.34], [0.09, 0.5], [0.11, 0.68], [0.08, 0.88], [0.02, 1.07], [0, 1.14], ...cara.slice(9)], 0);
      pincel.poli([[0.24, 0.4], cara[3], cara[4], cara[5], cara[6], cara[7], [0.1, 1.04], [0.2, 0.86], [0.23, 0.66]], 2, 0.55);
      pincel.risco(cara.slice(10).concat([cara[0]]).map(([x, y]) => [x + 0.03, y]), 3, 0.03, 0.8);
      // olhos (as órbitas na sombra da testa), nariz e boca
      for (const l of [-1, 1]) { const [ox, oy] = M([l * 0.15, 0.6]); elipse(g, ox, oy, 0.095 * s, 0.045 * s, 0, alfa(roc[2], 0.9)); pincel.risco([[l * 0.25 - 0.02, 0.535], [l * 0.06 - 0.01, 0.52]], l < 0 ? 3 : 0, 0.03, 0.9); }
      if (!d.semNariz) {
        pincel.poli([[0.01, 0.6], [0.05, 0.62], [0.09, 0.82], [0.03, 0.86]], 2, 0.8);
        pincel.risco([[-0.01, 0.62], [-0.03, 0.82]], 3, 0.03);
        const [nx, ny] = M([0.02, 0.875]); elipse(g, nx, ny, 0.075 * s, 0.022 * s, 0, alfa(roc[2], 0.85));
      }
      if (!d.semBoca) { pincel.risco([[-0.1, 0.965], [0, 0.975], [0.1, 0.96]], 2, 0.032, 0.9); pincel.risco([[-0.06, 1.0], [0.03, 1.0]], 3, 0.022, 0.7); }
      if (d.traco) d.traco(pincel);
      pincel.risco([...cara, cara[0]], 2, 0.026, 0.7);
      // o cabelo da frente, os fios e o brilho
      for (const pts of d.cabelo || []) volume(pts);
      for (const f of d.fios || []) pincel.risco(f, 2, 0.026, 0.7);
      for (const f of d.luz || []) pincel.risco(f, 3, 0.03, 0.85);
    }
  }

  // as serras de longe e o paredão de rocha com a cachoeira; no paredão do meio, o monumento dos 7 Hokages
  function serras(g, e) {
    const {W, H, P, k, vx0, vw, dpr} = e, R = sorteio(311);
    const s0 = crista(R, W, 60 * k, H * 0.58, H * 0.06, [[vx0 + vw * 0.04, 150 * k, H * 0.22], [vx0 + vw * 0.8, 190 * k, H * 0.24], [vx0 + vw * 1.14, 150 * k, H * 0.2], [vx0 - vw * 0.4, 200 * k, H * 0.2]], 1.3);
    g.fillStyle = P.longe[0]; g.fill(new Path2D(fechar(curva(s0), W, H)));
    const neb = (y, a, op) => { const d = g.createLinearGradient(0, y, 0, y + a); d.addColorStop(0, alfa(P.ceu[2], 0)); d.addColorStop(0.55, alfa(P.ceu[2], op)); d.addColorStop(1, alfa(P.ceu[2], 0)); ret(g, 0, y, W, a, d); };
    neb(H * 0.36, H * 0.26, 0.72);

    const mesa = (x0, x1, topo, base, forcaAr, sem, agua) => {
      const r = sorteio(sem), c = document.createElement("canvas");
      c.width = Math.ceil(W * dpr); c.height = Math.ceil(H * dpr);
      const o = c.getContext("2d"); o.scale(dpr, dpr);
      const w = x1 - x0, crest = [], passos = 18;
      let degrau = 0;
      for (let i = 0; i <= passos; i++) {
        if (r() > 0.68) degrau = (r() - 0.5) * H * 0.065;
        const t = i / passos, ombro = (t < 0.09 ? (0.09 - t) * H * 1.5 : 0) + (t > 0.91 ? (t - 0.91) * H * 1.5 : 0);
        crest.push([x0 + w * t, topo + degrau + ombro + (r() - 0.5) * 3 * k]);
      }
      const forma = [[x0 - 40 * k, base], [x0 - 14 * k, (base + topo) / 2], ...crest, [x1 + 12 * k, (base + topo) / 2], [x1 + 46 * k, base]];
      poli(o, forma, P.rocha[1]);
      o.save(); caminho(o, forma); o.clip();
      // blocos verticais: face ao sol, face na sombra e a fenda entre eles
      for (let x = x0 - 20 * k; x < x1 + 30 * k; x += (16 + r() * 30) * k) {
        const lw = (7 + r() * 17) * k, y = topo - 12 * k + r() * H * 0.09, fim = base - r() * H * 0.1;
        poli(o, [[x, y], [x + lw * 0.5, y + 3 * k], [x + lw * (0.5 + (r() - 0.5) * 0.4), fim], [x - lw * 0.12, fim]], P.rocha[0]);
        poli(o, [[x + lw * 0.5, y + 3 * k], [x + lw, y + 8 * k], [x + lw * 0.88, fim], [x + lw * 0.5, fim]], P.rocha[2]);
        traco(o, [[x - 1, y + 5 * k], [x - 1 + (r() - 0.5) * 5 * k, (y + fim) / 2], [x - 2 * k, fim]], alfa(P.rocha[2], 0.75), 1.2 * k);
        traco(o, [[x + 1.2 * k, y + 2 * k], [x + 1.2 * k, y + (fim - y) * (0.25 + r() * 0.3)]], P.rocha[3], 1.3 * k);
      }
      for (let i = 0; i < 12; i++) { const y = topo + r() * (base - topo), x = x0 + r() * w; traco(o, [[x, y], [x + (20 + r() * 50) * k, y + (r() - 0.5) * 3 * k]], alfa(P.rocha[2], 0.5), 1.4 * k); }
      // terraços (uma saliência clara com a sombra embaixo e mata em cima, em alturas diferentes) e moitas no paredão;
      // `onde` diz em que contexto cada um vai (o `vazio` não pinta, mas o sorteio anda igual)
      const enfeites = (rr, onde) => {
        for (let i = 0; i < 5; i++) {
          const x = x0 + (i + rr() * 0.7) * w / 5, y = topo + (base - topo) * (0.18 + rr() * 0.34), l = w * (0.08 + rr() * 0.1);
          const t = onde([x - 21 * k, y - 17 * k, x + l + 21 * k, y + 18 * k]);
          poli(t, [[x, y], [x + l, y - 2 * k], [x + l * 0.9, y + 5 * k], [x + l * 0.12, y + 6 * k]], P.rocha[3]);
          poli(t, [[x + l * 0.12, y + 6 * k], [x + l * 0.9, y + 5 * k], [x + l * 0.6, y + 17 * k], [x + l * 0.28, y + 14 * k]], alfa(P.rocha[2], 0.8));
          for (let j = 0; j < 3; j++) copa(t, rr, x + l * (0.2 + j * 0.3), y - 3 * k, (6 + rr() * 8) * k, (4 + rr() * 4) * k, P.mataL, k * 0.65, 0.7);
        }
        for (let i = 0; i < 20; i++) {
          const cx = x0 + rr() * w, cy = topo + (base - topo) * (0.25 + rr() * 0.7), rx = (6 + rr() * 12) * k, ry = (4 + rr() * 7) * k;
          copa(onde([cx - 1.3 * rx - 3.5 * k, cy - 1.25 * ry - 3.5 * k, cx + 1.3 * rx + 3.5 * k, cy + 1.25 * ry + 3.5 * k]), rr, cx, cy, rx, ry, P.mataL, k * 0.7, 0.5);
        }
      };
      // a mata no alto do paredão
      const mata = (rr, t) => {
        for (let i = 0; i < crest.length - 1; i++) {
          const [ax, ay] = crest[i];
          copa(t, rr, ax + w / passos / 2, ay - 1 * k, w / passos * (0.7 + rr() * 0.4), (7 + rr() * 8) * k, P.mataL, k * 0.72, 0.8);
          if (rr() > 0.6) conifera(t, rr, ax + rr() * 20 * k, ay - 5 * k, (14 + rr() * 14) * k, P.mataL, k);
        }
      };
      // no paredão do meio, o monumento: antes de pintar, uma cópia do sorteio mede onde a mata da crista vai descer; na
      // faixa dos rostos não entra terraço nem moita (vão para o `vazio`, e o sorteio segue na mesma ordem: fora da faixa,
      // o mesmo desenho de sempre)
      let faixa = null;
      if (agua) {
        const copia = sorteio(r.estado()), med = medidor();
        enfeites(copia, () => vazio);
        mata(copia, med);
        faixa = faixaMonumento(e, crest, agua[0], agua[1], med.caixas);
      }
      enfeites(r, cx => faixa && faixa.areas.some(a => toca(a, cx)) ? vazio : o);
      if (faixa) {
        monumento(o, e, faixa);
        e.pontos.monumento = faixa.rostos.map(([x, y, s, h, num]) => [n(x), n(y), n(s), n(h), num]);
        e.pontos.nichos = faixa.areas.map(a => a.map(n));
      }
      o.restore();
      mata(r, o);
      o.globalCompositeOperation = "source-atop";
      const ar = o.createLinearGradient(0, topo, 0, base);
      ar.addColorStop(0, alfa(P.ar, forcaAr * 0.55)); ar.addColorStop(1, alfa(P.ar, Math.min(0.92, forcaAr * 2.1)));
      ret(o, 0, 0, W, H, ar);
      g.drawImage(c, 0, 0, W, H);
    };
    mesa(vx0 - vw * 0.56, vx0 - vw * 0.2, H * 0.4, H * 0.84, 0.36, 19);
    mesa(vx0 + vw * 0.94, vx0 + vw * 1.36, H * 0.44, H * 0.84, 0.36, 23);
    const m0 = vx0 + vw * 0.2, m1 = vx0 + vw * 0.66, topo = H * 0.29;
    const ax = vx0 + vw * 0.505, aw = 13 * k;   // onde a cachoeira cai: o monumento fica fora dela
    mesa(m0, m1, topo, H * 0.82, 0.2, 7, [ax, aw]);
    // a cachoeira
    const ay = topo + 3 * k, ab = H * 0.74;
    const q = g.createLinearGradient(0, ay, 0, ab);
    q.addColorStop(0, P.agua[0]); q.addColorStop(1, alfa(P.agua[1], 0.85));
    poli(g, [[ax - aw * 0.4, ay], [ax + aw * 0.4, ay], [ax + aw * 0.55, (ay + ab) / 2], [ax + aw * 0.9, ab], [ax - aw * 0.9, ab], [ax - aw * 0.55, (ay + ab) / 2]], q);
    for (let i = 0; i < 7; i++) { const x = ax - aw * 0.42 + R() * aw * 0.84, y = ay + R() * (ab - ay) * 0.6; traco(g, [[x, y], [x + (x - ax) * 0.25, y + (14 + R() * 40) * k]], alfa(P.agua[0], 0.9), 1.1 * k); }
    traco(g, [[ax - aw * 0.18, ay + 4 * k], [ax - aw * 0.26, ab - 10 * k]], alfa(P.agua[1], 0.8), 1.6 * k);
    for (let i = 0; i < 9; i++) { const x = ax + (R() - 0.5) * aw * 3.4, y = ab - R() * 9 * k, r = (6 + R() * 11) * k; const m = g.createRadialGradient(x, y, 0, x, y, r); m.addColorStop(0, alfa(P.agua[0], 0.75)); m.addColorStop(1, alfa(P.agua[0], 0)); disco(g, x, y, r, m); }
    e.pontos.cachoeira = [n(ax - aw * 0.5), n(ay), n(aw), n(ab - ay)];
    neb(H * 0.56, H * 0.24, 0.5);
    const s2 = crista(R, W, 52 * k, H * 0.72, H * 0.05, [[vx0 + vw * 0.08, 110 * k, H * 0.1], [vx0 + vw * 0.9, 140 * k, H * 0.11]], 1.6);
    g.fillStyle = mistura(P.longe[1], P.mataL[1], 0.55); g.fill(new Path2D(fechar(curva(s2), W, H)));
    for (let x = -20; x < W + 20; x += (11 + R() * 15) * k) copa(g, R, x, altura(s2, x) + 3 * k, (9 + R() * 9) * k, (6 + R() * 6) * k, P.mataL, k * 0.66, 0.6);
    neb(H * 0.64, H * 0.16, 0.42);
  }

  // ==== a vila =========================================================================================
  // telhado de beiral curvo, com fiadas de telha, cumeeira e a sombra que ele joga
  function telhado(g, e, x, y, w, rh, cor, k, topo = 0.56) {
    const o = w * 0.15, x0 = x - w / 2, x1 = x + w / 2, P = e.P;
    ret(g, x0, y, w, 4.5 * k, P.sombra);
    const forma = new Path2D();
    forma.moveTo(x0 - o, y - 4.5 * k);
    forma.bezierCurveTo(x0 - o * 0.2, y - 1 * k, x - w * topo / 2, y - rh * 0.35, x - w * topo / 2, y - rh);
    forma.lineTo(x + w * topo / 2, y - rh);
    forma.bezierCurveTo(x + w * topo / 2, y - rh * 0.35, x1 + o * 0.2, y - 1 * k, x1 + o, y - 4.5 * k);
    forma.lineTo(x1 + o * 0.75, y + 2.5 * k);
    forma.quadraticCurveTo(x, y - 0.5 * k, x0 - o * 0.75, y + 2.5 * k);
    forma.closePath();
    g.fillStyle = cor; g.fill(forma);
    g.save(); g.clip(forma);
    ret(g, x0 - o, y - rh, w * 0.42, rh + 4 * k, P.sombra);
    for (let tx = x0 - o; tx < x1 + o; tx += 5.2 * k) traco(g, [[x + (tx - x) * topo * 0.95, y - rh], [tx, y + 3 * k]], "rgba(40,14,20,.2)", 1.15 * k);
    for (let ty = y - rh + 5 * k; ty < y; ty += 5.6 * k) traco(g, [[x0 - o, ty - 1.5 * k], [x1 + o, ty - 1.5 * k]], P.luz, 0.8 * k);
    g.restore();
    g.strokeStyle = P.linha; g.lineWidth = 0.9; g.stroke(forma);
    // cumeeira com as pontas viradas
    const c0 = x - w * topo / 2, c1 = x + w * topo / 2;
    poli(g, [[c0 - 4 * k, y - rh - 5 * k], [c0 + 2 * k, y - rh - 2 * k], [c1 - 2 * k, y - rh - 2 * k], [c1 + 4 * k, y - rh - 5 * k], [c1 + 1 * k, y - rh + 2.5 * k], [c0 - 1 * k, y - rh + 2.5 * k]], mistura(cor, "#1c0d12", 0.38));
    traco(g, [[x0 - o * 0.72, y + 2.2 * k], [x, y - 0.2 * k], [x1 + o * 0.72, y + 2.2 * k]], mistura(cor, "#1c0d12", 0.46), 1.8 * k);
  }
  function janela(g, e, x, y, w, h, k, guardar = true) {
    const P = e.P, aceso = e.noite && e.Rj() > 0.5;
    ret(g, x - 1.3 * k, y - 1.3 * k, w + 2.6 * k, h + 2.6 * k, P.madeira);
    ret(g, x, y, w, h, aceso ? (e.Rj() > 0.5 ? "#FFC66E" : "#F7A84F") : e.noite ? P.janela : P.vidro);
    if (!aceso && !e.noite) poli(g, [[x, y], [x + w * 0.75, y], [x, y + h * 0.75]], P.janela);
    traco(g, [[x + w / 2, y], [x + w / 2, y + h]], P.madeira, 0.9 * k);
    traco(g, [[x, y + h * 0.45], [x + w, y + h * 0.45]], P.madeira, 0.8 * k);
    ret(g, x - 2 * k, y + h + 0.8 * k, w + 4 * k, 1.6 * k, mistura(P.madeira, "#ffffff", e.noite ? 0.05 : 0.2));
    if (aceso && guardar && e.frente) e.pontos.acesas.push([n(x), n(y), n(w), n(h)]);
  }
  function paredeLisa(g, e, x, y, w, h, cor, k) {
    ret(g, x - w / 2, y - h, w, h, cor);
    ret(g, x - w / 2, y - h, w * 0.3, h, e.P.sombra);
    ret(g, x + w / 2 - 2 * k, y - h, 2 * k, h, e.P.luz);
    g.strokeStyle = e.P.linha; g.lineWidth = 0.9; g.strokeRect(x - w / 2, y - h, w, h);
  }
  function varanda(g, e, x, y, w, k) {
    const P = e.P;
    ret(g, x - w / 2 - 3 * k, y, w + 6 * k, 3 * k, P.madeira);
    ret(g, x - w / 2 - 3 * k, y - 9 * k, w + 6 * k, 1.8 * k, P.madeira);
    for (let px = x - w / 2 - 2 * k; px <= x + w / 2 + 2 * k; px += 5.4 * k) ret(g, px, y - 9 * k, 1.3 * k, 9 * k, P.madeira);
    ret(g, x - w / 2, y + 3 * k, w, 3.6 * k, P.sombra);
  }
  function noren(g, e, x, y, w, k) {
    const cor = e.R() > 0.5 ? (e.noite ? "#33244a" : "#35557E") : (e.noite ? "#4a2230" : "#B4432F"), gomos = 3;
    for (let i = 0; i < gomos; i++) ret(g, x - w / 2 + i * w / gomos + 0.4 * k, y, w / gomos - 0.8 * k, 8 * k + (i % 2) * 1.2 * k, cor);
    ret(g, x - w / 2 - 1 * k, y - 1.4 * k, w + 2 * k, 1.8 * k, e.P.madeira);
  }
  function casa(g, e, x, y, w, h, parede, cor, k) {
    paredeLisa(g, e, x, y, w, h, parede, k);
    const R = e.R, andares = Math.max(1, Math.floor(h / (22 * k)));
    for (let a = 0; a < andares; a++) {
      const yy = y - h + 7 * k + a * 21 * k;
      if (a) ret(g, x - w / 2, yy - 5.5 * k, w, 1.8 * k, e.P.madeira);
      const quantas = Math.max(1, Math.floor(w / (19 * k)));
      for (let i = 0; i < quantas; i++) if (R() > 0.12) janela(g, e, x - w / 2 + (i + 0.5) * w / quantas - 3.6 * k, yy, 7.2 * k, 9.5 * k, k);
      if (a === 0 && andares > 1 && R() > 0.45) varanda(g, e, x, yy + 13.5 * k, w * 0.82, k);
    }
    if (R() > 0.5) noren(g, e, x + (R() - 0.5) * w * 0.4, y - 17 * k, 13 * k, k);
    for (const lado of [-0.5, 0.5]) ret(g, x + lado * (w - 2.4 * k) - 1.2 * k, y - h, 2.4 * k, h, e.P.madeira);
    const rh = Math.min(w * 0.34, (16 + R() * 13) * k);
    if (e.frente && w > 40 * k) { e.pontos.respiros.push([n(x + w * 0.14), n(y - h - rh - 4 * k)]); for (const l of [-0.42, 0.42]) e.pontos.lanternas.push([n(x + w * l), n(y - h + 2 * k)]); }
    telhado(g, e, x, y - h, w, rh, cor, k, 0.4 + R() * 0.28);
    if (R() > 0.68) { const cx = x + w * 0.16; ret(g, cx - 2.8 * k, y - h - rh - 9 * k, 5.6 * k, 10 * k, e.P.metal); ret(g, cx - 4.2 * k, y - h - rh - 11 * k, 8.4 * k, 2.6 * k, e.P.madeira); }
  }
  function redonda(g, e, x, y, r, h, parede, cor, k) {
    const P = e.P, R = e.R, yt = y - h;
    ret(g, x - r, yt, r * 2, h, parede);
    ret(g, x - r, yt, r * 0.52, h, P.sombra); ret(g, x - r, yt, r * 0.24, h, P.sombra);
    ret(g, x + r * 0.5, yt, r * 0.26, h, P.luz);
    g.strokeStyle = P.linha; g.lineWidth = 0.9; g.strokeRect(x - r, yt, r * 2, h);
    const andares = Math.max(1, Math.floor(h / (23 * k)));
    for (let a = 0; a < andares; a++) {
      const yy = yt + 8 * k + a * 22 * k;
      for (const f of [-0.52, 0.08, 0.62]) janela(g, e, x + r * f - 3 * k, yy + (1 - f * f) * 1.8 * k, 6 * k * (1 - Math.abs(f) * 0.35), 8.6 * k, k);
      if (a) { g.strokeStyle = mistura(cor, "#1c0d12", 0.3); g.lineWidth = 3.4 * k; g.beginPath(); g.moveTo(x - r - 3 * k, yy - 7 * k); g.quadraticCurveTo(x, yy - 3 * k, x + r + 3 * k, yy - 7 * k); g.stroke(); }
    }
    ret(g, x - r, yt, r * 2, 5 * k, P.sombra);
    const rh = r * (0.75 + R() * 0.45), o = r * 0.26, conico = R() > 0.55, forma = new Path2D();
    forma.moveTo(x - r - o, yt - 2 * k);
    if (conico) { forma.quadraticCurveTo(x - r * 0.35, yt - rh * 0.3, x, yt - rh * 1.12); forma.quadraticCurveTo(x + r * 0.35, yt - rh * 0.3, x + r + o, yt - 2 * k); }
    else { forma.bezierCurveTo(x - r * 0.85, yt - rh * 0.45, x - r * 0.55, yt - rh, x, yt - rh); forma.bezierCurveTo(x + r * 0.55, yt - rh, x + r * 0.85, yt - rh * 0.45, x + r + o, yt - 2 * k); }
    forma.quadraticCurveTo(x, yt + 7 * k, x - r - o, yt - 2 * k);
    g.fillStyle = cor; g.fill(forma);
    g.save(); g.clip(forma);
    ret(g, x - r - o, yt - rh * 1.2, r * 0.9, rh * 1.4, P.sombra);
    for (let i = -4; i <= 4; i++) traco(g, [[x, yt - rh * 1.1], [x + i * (r + o) / 4.2, yt + 6 * k]], "rgba(40,14,20,.22)", 1.2 * k);
    elipse(g, x + r * 0.36, yt - rh * 0.55, r * 0.14, rh * 0.28, 0.6, P.luz);
    g.restore();
    g.strokeStyle = P.linha; g.lineWidth = 0.9; g.stroke(forma);
    const ponta = yt - rh * (conico ? 1.12 : 1);
    ret(g, x - 1.2 * k, ponta - 9 * k, 2.4 * k, 10 * k, P.madeira); disco(g, x, ponta - 9 * k, 2.7 * k, mistura(cor, "#fff1c0", 0.35));
    if (e.frente) e.pontos.respiros.push([n(x + r * 0.45), n(yt - rh * 0.8)]);
  }
  function laje(g, e, x, y, w, h, parede, cor, k) {
    const P = e.P, R = e.R;
    paredeLisa(g, e, x, y, w, h, parede, k);
    for (let yy = y - h + 9 * k; yy < y - 12 * k; yy += 19 * k) for (let px = x - w / 2 + 6 * k; px < x + w / 2 - 8 * k; px += 13 * k) janela(g, e, px, yy, 6.4 * k, 8 * k, k);
    ret(g, x - w / 2 - 2.5 * k, y - h - 4 * k, w + 5 * k, 5 * k, cor);
    ret(g, x - w / 2 - 2.5 * k, y - h + 1 * k, w + 5 * k, 3 * k, P.sombra);
    for (let px = x - w / 2; px <= x + w / 2; px += 6 * k) ret(g, px, y - h - 10 * k, 1.1 * k, 6 * k, P.madeira);
    ret(g, x - w / 2 - 1 * k, y - h - 10.5 * k, w + 2 * k, 1.5 * k, P.madeira);
    const cx = x + (R() - 0.5) * w * 0.35, cr = Math.min(13 * k, w * 0.22), ch = (14 + R() * 8) * k, cy = y - h - 4 * k;
    for (const l of [-0.75, 0.75]) ret(g, cx + l * cr - 1 * k, cy - 9 * k, 2 * k, 9 * k, P.madeira);
    ret(g, cx - cr, cy - 9 * k - ch, cr * 2, ch, e.noite ? "#33384e" : "#B7B9AE");
    ret(g, cx - cr, cy - 9 * k - ch, cr * 0.6, ch, P.sombra);
    for (let i = 1; i < 3; i++) ret(g, cx - cr, cy - 9 * k - ch + i * ch / 3, cr * 2, 1.1 * k, P.metal);
    elipse(g, cx, cy - 9 * k - ch, cr * 1.08, cr * 0.34, 0, mistura(cor, "#1c0d12", 0.2));
    const px = x + w * 0.36;
    traco(g, [[px, y], [px, y - h * 0.55], [px - 7 * k, y - h * 0.62], [px - 7 * k, y - h - 4 * k]], P.metal, 2.2 * k);
  }
  function sobrado(g, e, x, y, w, h, parede, cor, k) {
    const h1 = h * 0.58, w2 = w * (0.58 + e.R() * 0.12), h2 = h * 0.42;
    casa(g, e, x, y, w, h1, parede, cor, k);
    const y2 = y - h1 - Math.min(w * 0.34, 18 * k) * 0.82;
    paredeLisa(g, e, x, y2, w2, h2, parede, k);
    for (const f of [-0.24, 0.24]) janela(g, e, x + w2 * f - 3.4 * k, y2 - h2 + 6 * k, 6.8 * k, 8.4 * k, k);
    telhado(g, e, x, y2 - h2, w2, 16 * k, cor, k, 0.38);
  }
  function pagode(g, e, x, y, w, andares, parede, cor, k) {
    let yy = y, ww = w;
    for (let a = 0; a < andares; a++) {
      const h = (21 - a) * k;
      paredeLisa(g, e, x, yy, ww * 0.74, h, parede, k);
      for (const f of [-0.2, 0.2]) janela(g, e, x + ww * f - 2.8 * k, yy - h + 6 * k, 5.6 * k, 8 * k, k);
      telhado(g, e, x, yy - h, ww * 0.88, 10.5 * k, cor, k, 0.7);
      yy -= h + 9.5 * k; ww *= 0.83;
    }
    ret(g, x - 1.1 * k, yy - 15 * k, 2.2 * k, 17 * k, e.P.madeira);
    for (let i = 0; i < 3; i++) elipse(g, x, yy - 4 * k - i * 3.8 * k, (4.4 - i) * k, 1.3 * k, 0, mistura(cor, "#ffe9b0", 0.45));
  }
  function torreVigia(g, e, x, y, h, cor, k) {
    const P = e.P, madeira = mistura(P.madeira, "#b98a5c", e.noite ? 0.05 : 0.25);
    for (const l of [-1, 1]) traco(g, [[x + l * 16 * k, y], [x + l * 9 * k, y - h]], madeira, 3.2 * k);
    for (let i = 0; i < 4; i++) { const a = y - i * h / 4, b = y - (i + 1) * h / 4, wa = 16 - i * 1.75, wb = 16 - (i + 1) * 1.75; traco(g, [[x - wa * k, a], [x + wb * k, b]], madeira, 1.5 * k); traco(g, [[x + wa * k, a], [x - wb * k, b]], madeira, 1.5 * k); traco(g, [[x - wb * k, b], [x + wb * k, b]], madeira, 2 * k); }
    paredeLisa(g, e, x, y - h, 26 * k, 17 * k, e.P.paredes[1], k);
    for (const f of [-6, 6]) janela(g, e, x + (f - 3) * k, y - h - 13 * k, 6 * k, 8 * k, k);
    varanda(g, e, x, y - h, 28 * k, k);
    telhado(g, e, x, y - h - 17 * k, 30 * k, 15 * k, cor, k, 0.2);
    e.pontos.bandeiras.push([n(x), n(y - h - 17 * k - 32 * k), n(k)]);
    ret(g, x - 0.9 * k, y - h - 17 * k - 33 * k, 1.8 * k, 20 * k, P.madeira);
  }

  // uma fileira de construções, pintada à parte para receber o ar (quanto mais atrás, mais clara)
  function fileira(g, e, {base, k, h0, h1, ar, frente, sem, vao}) {
    const {W, H, P, dpr, vx0, vw} = e, c = document.createElement("canvas");
    c.width = Math.ceil(W * dpr); c.height = Math.ceil(H * dpr);
    const o = c.getContext("2d"); o.scale(dpr, dpr);
    const R = sorteio(sem);
    e.R = R; e.Rj = sorteio(sem + 5); e.frente = frente;
    const chao = x => base + Math.sin(x / (170 * k) + sem) * 7 * k + Math.sin(x / (63 * k) + sem * 2) * 3 * k;
    let x = -30 * k, antes = "";
    while (x < W + 30 * k) {
      const s = R();
      let tipo = s < 0.38 ? "casa" : s < 0.57 ? "redonda" : s < 0.72 ? "sobrado" : s < 0.85 ? "laje" : "arvore";
      if (tipo === antes && tipo !== "casa") tipo = "casa";
      antes = tipo;
      const parede = P.paredes[Math.floor(R() * P.paredes.length)], cor = P.telhas[Math.floor(R() * P.telhas.length)];
      const h = (h0 + R() * (h1 - h0)) * k, w = (tipo === "redonda" ? 34 + R() * 24 : tipo === "arvore" ? 26 + R() * 24 : 44 + R() * 42) * k;
      const cx = x + w / 2, y = chao(cx);
      if (tipo === "casa") casa(o, e, cx, y, w, h * 0.78, parede, cor, k);
      else if (tipo === "redonda") redonda(o, e, cx, y, w / 2, h * 1.1, parede, cor, k);
      else if (tipo === "sobrado") sobrado(o, e, cx, y, w, h * 1.12, parede, cor, k);
      else if (tipo === "laje") laje(o, e, cx, y, w * 0.92, h * 0.86, parede, cor, k);
      else copa(o, R, cx, y - h * 0.4, w * 0.8, h * 0.55, P.mata, k, 0.8);
      if (R() > 0.55) copa(o, R, cx + w * 0.55, y - 5 * k, (12 + R() * 16) * k, (11 + R() * 13) * k, P.mata, k * 0.9, 0.7);
      x += w * (vao + R() * 0.28);
    }
    return {c, o, R, chao, aplicar() {
      if (ar > 0) {
        o.globalCompositeOperation = "source-atop";
        const d = o.createLinearGradient(0, base - h1 * k * 1.3, 0, base + 12 * k);
        d.addColorStop(0, alfa(P.ar, ar * 0.75)); d.addColorStop(1, alfa(P.ar, Math.min(0.9, ar * 1.45)));
        ret(o, 0, 0, W, H, d);
        o.globalCompositeOperation = "source-over";
      }
      g.drawImage(c, 0, 0, W, H);
    }};
  }
  function vila(g, e) {
    const {H, k, vx0, vw, P} = e, kv = k;
    const fundo = fileira(g, e, {base: H * 0.725, k: kv * 0.6, h0: 28, h1: 62, ar: 0.4, frente: false, sem: 101, vao: 0.82});
    fundo.aplicar();
    const meio = fileira(g, e, {base: H * 0.81, k: kv * 0.8, h0: 28, h1: 58, ar: 0.17, frente: false, sem: 237, vao: 0.9});
    // os marcos da silhueta: pagode, torre de vigia e uma torre redonda alta, em alturas diferentes
    e.R = sorteio(55); e.Rj = sorteio(56);
    pagode(meio.o, e, vx0 + vw * 0.285, H * 0.79, 66 * kv * 0.84, 4, P.paredes[0], P.telhas[2], kv * 0.88);
    torreVigia(meio.o, e, vx0 + vw * 0.765, H * 0.8, H * 0.31, P.telhas[1], kv * 0.86);
    redonda(meio.o, e, vx0 + vw * 0.61, H * 0.81, 28 * kv, H * 0.2, P.paredes[1], P.telhas[6], kv * 0.86);
    meio.aplicar();
    const frente = fileira(g, e, {base: H * 0.9, k: kv, h0: 26, h1: 48, ar: 0, frente: true, sem: 411, vao: 0.98});
    // postes e fios na rua da frente
    const o = frente.o, R = sorteio(73), postes = [];
    for (let x = vx0 - vw * 0.08; x < vx0 + vw * 1.15; x += (170 + R() * 90) * kv) postes.push([x, H * (0.66 + R() * 0.07)]);
    for (let i = 0; i < postes.length; i++) {
      const [x, y] = postes[i];
      ret(o, x - 1.5 * kv, y, 3 * kv, H - y, P.madeira);
      for (const d of [3, 10]) ret(o, x - 9 * kv, y + d * kv, 18 * kv, 2 * kv, P.madeira);
      const prox = postes[i + 1];
      if (!prox) continue;
      for (const d of [3, 10]) { o.strokeStyle = alfa(e.noite ? "#05060f" : "#3b2a2a", 0.55); o.lineWidth = 0.9; o.beginPath(); o.moveTo(x, y + d * kv); o.quadraticCurveTo((x + prox[0]) / 2, Math.max(y, prox[1]) + (d + 17) * kv, prox[0], prox[1] + d * kv); o.stroke(); }
    }
    frente.aplicar();
  }

  // ==== a mata da frente ===============================================================================
  function arvoreGrande(g, R, x, base, h, larg, P, k) {
    const t = P.tronco, tw = larg * 0.1;
    const tronco = new Path2D();
    tronco.moveTo(x - tw, base); tronco.bezierCurveTo(x - tw * 0.5, base - h * 0.3, x - tw * 0.9, base - h * 0.45, x - tw * 0.35, base - h * 0.7);
    tronco.lineTo(x + tw * 0.35, base - h * 0.7); tronco.bezierCurveTo(x + tw * 0.3, base - h * 0.4, x + tw * 0.7, base - h * 0.2, x + tw * 1.15, base); tronco.closePath();
    g.fillStyle = t[0]; g.fill(tronco);
    traco(g, [[x + tw * 0.35, base - h * 0.62], [x + tw * 0.28, base - h * 0.35], [x + tw * 0.7, base - h * 0.08]], t[1], 3 * k);
    for (const [dx, dy] of [[-0.4, 0.72], [0.34, 0.8], [-0.14, 0.92], [0.46, 0.62]]) traco(g, [[x, base - h * 0.45], [x + dx * larg * 0.35, base - h * (dy - 0.1)], [x + dx * larg * 0.8, base - h * dy]], t[0], 4.2 * k);
    for (const [dx, dy, rx, ry] of COPAS_ARVORE)   // (a lista também diz ao monumento onde as copas ficam)
      copa(g, R, x + dx * larg, base - h * dy, rx * larg, ry * h, P.mata, k * 1.05, 1.25);
  }
  function frente(g, e) {
    const {W, H, P, k, vx0, vw, chao} = e, R = sorteio(907);
    // grandes árvores emoldurando a janela, e copas mais baixas no meio para a vila aparecer
    arvoreGrande(g, R, vx0 + vw * 0.035, H * 0.98, H * 0.6, 150 * k, P, k);
    arvoreGrande(g, R, vx0 + vw * 0.985, H * 0.98, H * 0.5, 128 * k, P, k);
    if (vx0 > 300) { arvoreGrande(g, R, vx0 * 0.3, H, H * 0.58, 130 * k, P, k); arvoreGrande(g, R, vx0 + vw + (W - vx0 - vw) * 0.72, H, H * 0.54, 120 * k, P, k); }
    for (let x = -30; x < W + 30; x += (24 + R() * 30) * k) {
      const onda = Math.sin(x / (150 * k)) * 0.5 + Math.sin(x / (57 * k) + 2) * 0.5;
      copa(g, R, x, H * (0.915 - Math.max(0, onda) * 0.045), (22 + R() * 22) * k, (15 + R() * 12 + Math.max(0, onda) * 10) * k, P.mata, k, 0.95);
      if (R() > 0.86) conifera(g, R, x + 12 * k, H * 0.93, (38 + R() * 30) * k, P.mata, k);
    }
    for (let x = 0; x < W + 30; x += (34 + R() * 34) * k) copa(g, R, x, H * 0.99, (30 + R() * 24) * k, (15 + R() * 10) * k, P.mata, k * 1.1, 0.8);
    // a pintura se dissolve no chão da página (bokashi)
    const d = g.createLinearGradient(0, H * 0.84, 0, H);
    d.addColorStop(0, alfa(chao, 0)); d.addColorStop(0.45, alfa(chao, 0.42)); d.addColorStop(0.82, alfa(chao, 0.94)); d.addColorStop(1, alfa(chao, 1));
    ret(g, 0, H * 0.84, W, H * 0.16 + 2, d);
  }

  // o galho em primeiro plano, no canto de cima da janela
  function galho(g, e) {
    const {P, k, gx} = e, R = sorteio(9), ks = Math.max(0.7, k);
    const folha = (x, y, a, t, cor, nervo) => {
      g.save(); g.translate(x, y); g.rotate(a); g.scale(t * ks, t * ks);
      g.fillStyle = cor; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(6, -8, 19, -9, 31, -1); g.bezierCurveTo(21, 8, 8, 8, 0, 0); g.fill();
      traco(g, [[1, 0], [24, -1]], nervo, 0.8);
      g.restore();
    };
    const PT = (a, b) => [gx + a * ks, b * ks];
    const ramos = [[PT(40, -10), PT(-30, 22), PT(-96, 8), PT(-178, 34)], [PT(-40, 12), PT(-54, 40), PT(-44, 66), PT(-66, 96)], [PT(40, 40), PT(12, 56), PT(0, 86), PT(-8, 126)], [PT(-100, 14), PT(-118, 28), PT(-124, 46), PT(-132, 74)]];
    ramos.forEach(([a, b, c, d], j) => {
      g.strokeStyle = P.tronco[2]; g.lineWidth = (j ? 2.2 : 4) * ks; g.lineCap = "round"; g.beginPath(); g.moveTo(...a); g.bezierCurveTo(...b, ...c, ...d); g.stroke();
      const quantas = j ? 15 : 24;
      for (let i = 0; i < quantas; i++) {
        const t = 0.12 + (i / quantas) * 0.88, u = 1 - t;
        const x = u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0];
        const y = u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1];
        const q = R();
        folha(x + (R() - 0.5) * 9 * ks, y + (R() - 0.5) * 9 * ks, (105 + (i % 2 ? 58 : -34) + (R() - 0.5) * 54) * Math.PI / 180, 0.55 + R() * 0.5, q < 0.42 ? P.mata[1] : q < 0.76 ? P.mata[2] : q < 0.9 ? P.mata[0] : P.mata[3], alfa(P.mata[0], 0.6));
      }
      folha(d[0], d[1], 2.6, 0.8, P.mata[2], alfa(P.mata[0], 0.6));
    });
  }

  // Os planos da paisagem (multiplano): a mesma composição, em canvas empilhados. Entre eles o momentos.js põe a névoa,
  // as lanternas, a fumaça, a água e as folhas; aqui nada se mexe. `pontos` diz onde essas coisas ficam.
  let pontos = null;
  const PLANOS = [["ceu", ceu], ["nuvens", nuvens], ["serras", serras], ["vila", vila], ["frente", frente], ["galho", galho]];

  function montar(el, op = {}) {
    if (!el) return null;
    const W = Math.round(op.largura || el.clientWidth), H = Math.round(op.altura || el.clientHeight);
    if (!W || !H) return null;
    const vx0 = 0, vw = W, noite = op.tema !== "dia";   // 07/12: op.tema "dia" pinta a paleta DIA (a do cena.js); sem ele, a noite de sempre
    const chao = op.chao || "#08142E";
    const chave = `${W}x${H}:${noite ? "n" : "d"}`;
    if (el.dataset.aldeia === chave && el.firstChild) return pontos;
    const inicio = performance.now();
    const k = Math.max(0.52, Math.min(1.25, H / 340, W / 560)), dpr = Math.min(2, devicePixelRatio || 1);
    const sr = Math.max(11, 23 * k), sx = vx0 + vw * (vw < 600 ? 0.84 : 0.72), sy = H * (vw < 600 ? 0.4 : 0.235);
    const gx = vx0 + vw - 4;
    const p = {W, H, k, kv: k, chao: n(H * 0.86), centros: [n(vx0 + vw * 0.25), n(vx0 + vw * 0.72)], lanternas: [], respiros: [], acesas: [], bandeiras: [], cachoeira: null,
      monumento: [], nichos: [], astro: [n(sx), n(sy), n(sr)], galho: [n(gx), n(60 * k)], janela: [vx0, vx0 + vw], ms: 0};
    const e = {W, H, k, vx0, vw, noite, chao, dpr, sx, sy, sr, gx, P: noite ? NOITE : DIA, pontos: p, R: null, Rj: null, frente: false};
    const nos = [];
    for (const [nome, pintar] of PLANOS) {
      const c = document.createElement("canvas"), sobra = nome === "nuvens" ? Math.ceil(70 * k) : 0;
      c.className = "plano"; c.dataset.plano = nome;
      c.width = Math.ceil((W + sobra) * dpr); c.height = Math.ceil(H * dpr);
      c.style.width = W + sobra + "px"; c.style.height = H + "px";
      const g = c.getContext("2d");
      g.scale(dpr, dpr);
      pintar(g, e);
      if (nome === "galho") c.style.transformOrigin = `${gx}px 0px`;
      nos.push(c);
    }
    const visivel = l => l.filter(([x]) => x > vx0 + 6 && x < vx0 + vw - 6);
    const espalhar = (l, q) => l.length <= q ? l : Array.from({length: q}, (_, i) => l[Math.floor(i * l.length / q)]);
    p.acesas = espalhar(visivel(p.acesas), 14);
    p.lanternas = espalhar(visivel(p.lanternas), 12);
    p.respiros = espalhar(visivel(p.respiros), 9);
    p.ms = Math.round(performance.now() - inicio);
    pontos = p;
    el.replaceChildren(...nos);
    el.dataset.aldeia = chave;
    return p;
  }
  function limpar(el) { if (el) { el.replaceChildren(); delete el.dataset.aldeia; } }


  // ==== 09/12: a Vila da Areia e o retrato, copiados do cena.js do PC (konoha-local, commit 85b47ee) ==================
  // O pedido do Arthur às 11h26 de 09/12 (lido de novo pelo Hokage-win): no cartão Contas e IA, o bloco de cada PC com a
  // sua vila ao fundo (o WIN, Konoha: a vila da Folha; o notebook, Suna: a Vila Oculta da Areia). Daqui até o return, cópia
  // literal do cena.js: o bloco de Sunagakure (as paletas AREIA_DIA e AREIA_NOITE e os planos ceuAreia, nuvensAreia,
  // serrasAreia, vilaAreia, frenteAreia e galhoAreia), o PLANOS_AREIA e o retrato(W, H, vila, noite), exportado no
  // window.Aldeia. O montar() daqui não muda: o fundo do app continua Konoha. Acrescentado no fim para as linhas de cima
  // não mudarem de lugar (o fundo.js cita os números). O test_fundo.cjs confere que o texto é o do cena.js e que o
  // desenho sai o mesmo, chamada por chamada (quando o de lá está neste PC).

  // ==== Sunagakure, a vila oculta da areia (09/12) =====================================================
  // O fundo do outro PC (o notebook): a mesma câmera, os mesmos seis planos e o mesmo traço de Konoha, num deserto.
  // Desenho próprio, sem símbolo e sem texto: nada copiado de quadro nem da arte oficial. No lugar da mesa com a
  // cachoeira, um paredão de arenito alto e arredondado que cerca a vila; no lugar das casas de telhado, o adobe redondo;
  // no lugar da mata, dunas com as marcas do vento, poucas plantas secas e palmeiras baixas. A luz vem do mesmo lado
  // (da direita, onde fica o sol) e o vento sopra da direita para a esquerda, como o das folhas do momentos.js: a face de
  // queda das dunas, a da sombra, fica à esquerda.
  // Referências (o nível, não a peça):
  // - o arenito arredondado e em camadas, lido pela luz de um lado só: os domos das Bungle Bungles e o Wadi Rum;
  // - as cúpulas e os cilindros de barro, as janelas redondas e as torres de vento: Yazd (Irã), Siwa e Shali (Egito);
  // - as vigas que saem da parede de barro: Djenné (Mali); as casas-colmeia: Harran (Turquia);
  // - os panos coloridos esticados entre as casas e os toldos listrados: os souks de Marrakech;
  // - as dunas de crista viva com as marcas do vento: o Erg Chebbi (Marrocos);
  // - a noite índigo com poucas janelas quentes e a areia azulada: Kawase Hasui, como em Konoha.
  const AREIA_DIA = {
    ceu: ["#5F9DC8", "#B5CFD6", "#F4D6A4"], astro: "#FFFCEE", halo: "255,238,186", poeira: "#F1CF9C",
    nuvem: ["#DCC2A2", "#F6EADA", "#FFFBF2"],
    longe: ["#D9B08A", "#C39878"], ar: "#F1D8B4",
    rocha: ["#E4A26F", "#C67E57", "#8E5343", "#F3C592"],
    areia: ["#F3D29C", "#E2B47B", "#BF865C", "#FBE6BC"],
    paredes: ["#EFD3A6", "#E6C08E", "#F3DFBA", "#DDB283", "#F6E7C8", "#D9AD84"],
    toldos: ["#B9432F", "#2C7C84", "#3D5897", "#D88A2A", "#8C3C64", "#5B8A4C"],
    madeira: "#6B4731", linha: "rgba(98,56,34,.42)", sombra: "rgba(124,66,48,.22)", luz: "rgba(255,248,224,.45)",
    janela: "#4B2F2C", fundoJanela: "#6E4A3C", metal: "#8C8F93",
    mata: ["#56602F", "#77823C", "#A0A553", "#CFC984"], palma: ["#36552B", "#567A35", "#82A04A", "#B6C66F"],
    tronco: ["#6C4B33", "#93714D", "#4A3222"], seca: ["#9A7140", "#C49C5A", "#77532F"], tamara: "#B8692E", camadas: 1,
  };
  const AREIA_NOITE = {
    ceu: NOITE.ceu, astro: NOITE.astro, halo: NOITE.halo, poeira: "#4C4A7A",
    nuvem: NOITE.nuvem,
    longe: ["#323B69", "#29315A"], ar: "#3E4677",
    rocha: ["#58517A", "#423D63", "#292645", "#6F6892"],
    areia: ["#5D6597", "#495083", "#333963", "#737CAC"],
    paredes: ["#3E3A57", "#433B55", "#383850", "#3C334C", "#46425F", "#363852"],
    toldos: ["#4C2A3A", "#1D3A45", "#222F4E", "#533626", "#3D2744", "#283628"],
    madeira: "#1E1620", linha: "rgba(6,6,16,.6)", sombra: "rgba(5,6,22,.4)", luz: "rgba(150,165,235,.16)",
    janela: "#141522", fundoJanela: "#1C1D2E", metal: "#3E4256",
    mata: ["#131A2A", "#1B2638", "#28374D", "#3A4C66"], palma: ["#0E1825", "#162434", "#213648", "#324D67"],
    tronco: NOITE.tronco, seca: ["#2D2940", "#3D3752", "#211D30"], tamara: "#3A2A3A", camadas: 0.5,
  };
  const PANO_CLARO = "#FFF3D6";
  const bez = (a, b, c, d, t) => { const u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]; };
  const amostra = (a, b, c, d, q) => Array.from({length: q + 1}, (_, i) => bez(a, b, c, d, i / q));

  // ---- céu, nuvens e o paredão ----
  function ceuAreia(g, e) {
    const {W, H, P, noite, sx, sy, sr} = e;
    const d = g.createLinearGradient(0, 0, 0, H * 0.84);
    d.addColorStop(0, P.ceu[0]); d.addColorStop(0.48, P.ceu[1]); d.addColorStop(1, P.ceu[2]);
    ret(g, 0, 0, W, H, d);
    if (noite) {
      const R = sorteio(78);
      for (let i = 0; i < Math.round(W / 10); i++) disco(g, R() * W, R() * H * 0.5, (0.35 + R() * R() * 1.2), `rgba(240,236,220,${n(0.2 + R() * 0.65)})`);
    } else {   // o sol forte: raios largos e quase invisíveis para todo lado, e o céu que clareia em volta dele
      g.save(); g.translate(sx, sy);
      for (let i = 0; i < 11; i++) {
        const a = i / 11 * TAU + 0.3, l = H * 2.4, ab = 0.035 + (i % 3) * 0.02;
        const f = g.createLinearGradient(0, 0, Math.cos(a) * l, Math.sin(a) * l);
        f.addColorStop(0, `rgba(${P.halo},.34)`); f.addColorStop(0.55, `rgba(${P.halo},0)`);
        poli(g, [[0, 0], [Math.cos(a - ab) * l, Math.sin(a - ab) * l], [Math.cos(a + ab) * l, Math.sin(a + ab) * l]], f);
      }
      g.restore();
      const c = g.createRadialGradient(sx, sy, 0, sx, sy, H * 1.1);
      c.addColorStop(0, `rgba(${P.halo},.5)`); c.addColorStop(1, `rgba(${P.halo},0)`);
      ret(g, 0, 0, W, H, c);
    }
    // a poeira no pé do céu: o ar do deserto, mais quente e enevoado
    const p = g.createLinearGradient(0, H * 0.28, 0, H * 0.78);
    p.addColorStop(0, alfa(P.poeira, 0)); p.addColorStop(1, alfa(P.poeira, noite ? 0.3 : 0.6));
    ret(g, 0, H * 0.28, W, H * 0.72, p);
    const rh = sr * (noite ? 5.5 : 7), h = g.createRadialGradient(sx, sy, 0, sx, sy, rh);
    h.addColorStop(0, `rgba(${P.halo},${noite ? 0.85 : 0.95})`); h.addColorStop(0.22, `rgba(${P.halo},.36)`); h.addColorStop(1, `rgba(${P.halo},0)`);
    disco(g, sx, sy, rh, h);
    disco(g, sx, sy, sr, P.astro);
    if (noite) { disco(g, sx - sr * 0.3, sy - sr * 0.15, sr * 0.2, "rgba(150,140,160,.22)"); disco(g, sx + sr * 0.26, sy + sr * 0.3, sr * 0.13, "rgba(150,140,160,.2)"); disco(g, sx + sr * 0.12, sy - sr * 0.42, sr * 0.09, "rgba(150,140,160,.18)"); }
  }
  // o deserto quase não tem cúmulo: umas nuvens baixas e chatas no horizonte e os fiapos altos, de pincel seco
  function nuvensAreia(g, e) {
    const {H, P, k, vx0, vw, dpr, noite} = e, R = sorteio(45), f = noite ? 0.75 : 0.9;
    nuvem(g, R, vx0 + vw * 0.02, H * 0.44, vw * 0.16, H * 0.1, P, dpr, f);
    nuvem(g, R, vx0 - vw * 0.42, H * 0.42, vw * 0.18, H * 0.1, P, dpr, f * 0.85);
    nuvem(g, R, vx0 + vw * 1.04, H * 0.44, vw * 0.2, H * 0.11, P, dpr, f * 0.85);
    for (const [fx, fy, l, giro] of [[0.06, 0.14, 0.22, -0.02], [0.32, 0.08, 0.16, -0.03], [0.48, 0.2, 0.18, -0.015], [0.86, 0.1, 0.2, -0.025], [-0.36, 0.12, 0.24, -0.02], [1.2, 0.16, 0.22, -0.02]])
      for (let i = 0; i < 5; i++) elipse(g, vx0 + vw * fx + i * 26 * k, H * fy + i * 2.6 * k, vw * l * (0.5 - i * 0.07), (2.2 - i * 0.3) * k, giro, alfa(P.nuvem[2], (noite ? 0.32 : 0.55) - i * 0.07));
  }
  // o paredão de arenito: uma muralha só, com o alto arredondado em lóbulos (os domos colados uns nos outros), pintada
  // como a mesa de Konoha: a rocha no tom do meio; em cada lóbulo, a face ao sol (à direita), a sombra em crescente no
  // flanco esquerdo do alto e a garganta escura onde ele encosta no vizinho; as camadas do arenito correm a muralha toda.
  // `lobos` = [cx, meia largura, topo, torto]
  function paredao(o, R, lobos, base, P, k) {
    const yDe = (l, x) => {
      const [cx, hw, topo, torto] = l, t = (x - cx) / hw;
      if (Math.abs(t) >= 1) return Infinity;
      const u = t + torto * (1 - t * t) * 0.5;
      return base - (base - topo) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.4)), 0.42);
    };
    const dono = x => { let m = Infinity, d = -1; lobos.forEach((l, j) => { const y = yDe(l, x); if (y < m) { m = y; d = j; } }); return [Math.min(base, m), d]; };
    const x0 = Math.min(...lobos.map(l => l[0] - l[1])), x1 = Math.max(...lobos.map(l => l[0] + l[1])), perfil = [], de = [];
    for (let x = x0; x < x1 + 3; x += 3) { const [y, d] = dono(Math.min(x, x1 - 0.01)); perfil.push([x, y]); de.push(d); }
    const forma = [...perfil, [x1, base + 4], [x0, base + 4]];
    poli(o, forma, P.rocha[1]);
    o.save(); caminho(o, forma); o.clip();
    // os trechos do alto, um por lóbulo que aparece
    const trechos = [];
    for (let i = 0, ini = 0; i <= perfil.length; i++) if (i === perfil.length || de[i] !== de[ini]) { if (de[ini] >= 0 && i - ini > 2) trechos.push(perfil.slice(ini, i)); ini = i; }
    for (const t of trechos) {
      const xa = t[0][0], xb = t[t.length - 1][0], lw = xb - xa, alto = Math.min(...t.map(p => p[1]));
      let iTopo = 0; t.forEach((p, i) => { if (p[1] < t[iTopo][1]) iTopo = i; });
      // a face ao sol: do alto (um pouco à esquerda do cume) até a borda direita, descendo em coluna até o pé
      const iL = Math.max(0, Math.round(iTopo * 0.55)), xl = t[iL][0], ondas = [];
      for (let y = t[iL][1]; y < base + 4; y += (10 + R() * 14) * k) ondas.push([xl + Math.min(lw * 0.025, 2.5 * k) * Math.sin(y / (13 * k) + xa) + (y - t[iL][1]) * 0.05, y]);
      poli(o, [...t.slice(iL), [xb - 1, base + 4], ...ondas.reverse()], P.rocha[0]);
      // a sombra em crescente no flanco esquerdo do alto e a garganta escura que desce do encontro com o vizinho
      const s = Math.max(3 * k, lw * 0.09);
      poli(o, [...t.slice(0, iTopo + 1), ...t.slice(0, iTopo + 1).reverse().map(([x, y], i) => [x + s * (0.2 + 0.8 * Math.min(1, i / (iTopo + 1) * 2.2)), y + s * 0.7])], alfa(P.rocha[2], 0.9));
      const ys = t[0][1], fundo = Math.min(base + 4, ys + (base - ys) * (0.55 + R() * 0.45));
      poli(o, [[xa - 0.5 * k, ys], [xa + s * 0.9, ys + 4 * k], [xa + s * 0.35 + (R() - 0.5) * 3 * k, (ys + fundo) / 2], [xa + s * 0.1, fundo], [xa - s * 0.3, fundo], [xa - s * 0.15, (ys + fundo) / 2]], alfa(P.rocha[2], 0.85));
      // uma ou duas fendas finas na face, com a beirada ao sol
      for (let i = 0, f = lw > 60 * k ? 2 : 1; i < f; i++) {
        const x = xl + (xb - xl) * (0.25 + R() * 0.6), y0 = alto + (base - alto) * (0.08 + R() * 0.2), y1 = y0 + (base - alto) * (0.25 + R() * 0.4);
        traco(o, [[x, y0], [x + (R() - 0.5) * 4 * k, (y0 + y1) / 2], [x + (R() - 0.5) * 5 * k, y1]], alfa(P.rocha[2], 0.5), 1.1 * k);
        traco(o, [[x + 1.4 * k, y0 + 3 * k], [x + 1.4 * k, y0 + (y1 - y0) * 0.45]], alfa(P.rocha[3], 0.55), 0.9 * k);
      }
      // os buracos que o vento cava no arenito (poucos)
      if (R() > 0.5) { const x = xa + lw * (0.2 + R() * 0.5), y = alto + (base - alto) * (0.3 + R() * 0.3), r = (1.8 + R() * 2.4) * k; elipse(o, x, y, r * 1.4, r, 0, alfa(P.rocha[2], 0.8)); elipse(o, x - r * 0.3, y + r * 0.45, r * 0.9, r * 0.4, 0, alfa(P.rocha[1], 0.7)); }
    }
    // as camadas do arenito, de ponta a ponta da muralha (uma faixa clara ou escura, ondulando um nada)
    const yMin = Math.min(...perfil.map(p => p[1]));
    for (let y = yMin + (2 + R() * 4) * k; y < base; y += (4.5 + R() * 6.5) * k) {
      const esp = (1.1 + R() * 2.6) * k, claro = R() > 0.6, l = [];
      for (let x = x0 - 6; x <= x1 + 40 * k; x += 40 * k) l.push([x, y + (R() - 0.5) * 1.6 * k]);
      poli(o, [...l, ...l.map(([x, yy]) => [x, yy + esp]).reverse()], claro ? alfa(P.rocha[3], 0.2 * P.camadas) : alfa(P.rocha[2], (0.12 + R() * 0.1) * (0.4 + 0.6 * P.camadas)));
    }
    o.restore();
    // o brilho da borda do alto, do cume para a direita de cada lóbulo
    for (const t of trechos) {
      let iTopo = 0; t.forEach((p, i) => { if (p[1] < t[iTopo][1]) iTopo = i; });
      const fim = Math.max(iTopo + 2, Math.round(t.length * 0.92));
      if (fim - iTopo > 2) traco(o, t.slice(Math.max(0, iTopo - 2), fim).map(([x, y]) => [x - 0.6 * k, y + 1.2 * k]), alfa(P.rocha[3], 0.85), 1.4 * k);
    }
  }
  function serrasAreia(g, e) {
    const {W, H, P, k, vx0, vw, dpr} = e, R = sorteio(313);
    const neb = (y, a, op) => { const d = g.createLinearGradient(0, y, 0, y + a); d.addColorStop(0, alfa(P.ceu[2], 0)); d.addColorStop(0.55, alfa(P.ceu[2], op)); d.addColorStop(1, alfa(P.ceu[2], 0)); ret(g, 0, y, W, a, d); };
    // longe: os planaltos de topo chato no horizonte, apagados pelo ar (aparecem onde o paredão baixa)
    const longe = [[-60, H + 2], [-60, H * 0.6]];
    for (let x = -60; x < W + 60;) {
      const vao = (24 + R() * 60) * k, larg = (50 + R() * 110) * k, alt = H * (0.08 + R() * 0.1), y0 = H * 0.6, s = Math.min(larg * 0.18, 12 * k);
      x += vao; longe.push([x, y0 - R() * H * 0.015]);
      longe.push([x + s, y0 - alt * 0.78], [x + s * 1.7, y0 - alt], [x + larg - s * 1.7, y0 - alt + (R() - 0.5) * H * 0.01], [x + larg - s, y0 - alt * 0.8]);
      x += larg; longe.push([x, y0 - R() * H * 0.015]);
    }
    longe.push([W + 80, H * 0.6], [W + 80, H + 2]);
    poli(g, longe, P.longe[0]);
    neb(H * 0.36, H * 0.3, 0.7);
    // o paredão de arenito em volta da vila: os domos de trás (longe, mais apagados) baixam no meio, onde aparecem o
    // longe e a cúpula do líder; os dos lados (perto, mais fortes) sobem para as bordas e fecham a vila como uma muralha
    const camada = (grupos, sem, base, forcaAr) => {
      const r = sorteio(sem), c = document.createElement("canvas");
      c.width = Math.ceil(W * dpr); c.height = Math.ceil(H * dpr);
      const o = c.getContext("2d"); o.scale(dpr, dpr);
      for (const lobos of grupos) if (lobos.length) paredao(o, r, lobos, base, P, k);
      o.globalCompositeOperation = "source-atop";
      const ar = o.createLinearGradient(0, Math.min(...grupos.flat().map(l => l[2])), 0, H * 0.84);
      ar.addColorStop(0, alfa(P.ar, forcaAr * 0.5)); ar.addColorStop(1, alfa(P.ar, Math.min(0.92, forcaAr * 2.2)));
      ret(o, 0, 0, W, H, ar);
      g.drawImage(c, 0, 0, W, H);
    };
    const vale = vx0 + vw * 0.55, tras = [];
    for (let x = -80 - R() * 40 * k; x < W + 160;) {
      const hw = H * (0.24 + R() * 0.2), d = (x - vale) / (vw * 0.16);
      tras.push([x, hw, H * (0.31 + 0.14 * Math.exp(-d * d) + R() * 0.06), (R() - 0.5) * 0.6]);
      x += hw * (1.05 + R() * 0.6);
    }
    camada([tras], 29, H * 0.84, 0.32);
    neb(H * 0.5, H * 0.3, 0.3);
    const esq = [], dir = [], ini0 = vx0 + vw * 0.15, ini1 = vx0 + vw * 0.85;
    for (let x = ini0; x > -180;) { const hw = H * (0.26 + R() * 0.18), fora = Math.min(1, (ini0 - x) / (vw * 0.26)); esq.push([x, hw, H * (0.3 - 0.16 * fora - R() * 0.04), (R() - 0.5) * 0.6]); x -= hw * (0.95 + R() * 0.45); }
    for (let x = ini1; x < W + 180;) { const hw = H * (0.26 + R() * 0.18), fora = Math.min(1, (x - ini1) / (vw * 0.26)); dir.push([x, hw, H * (0.3 - 0.16 * fora - R() * 0.04), (R() - 0.5) * 0.6]); x += hw * (0.95 + R() * 0.45); }
    camada([esq, dir], 31, H * 0.86, 0.15);
    // o chão entre o paredão e a vila: a areia baixa, umas moitas secas e as palmeiras do oásis
    const s2 = crista(R, W, 64 * k, H * 0.735, H * 0.025, [[vx0 + vw * 0.12, 130 * k, H * 0.045], [vx0 + vw * 0.88, 150 * k, H * 0.05]], 1.6);
    g.fillStyle = mistura(P.areia[1], P.longe[1], 0.4); g.fill(new Path2D(fechar(curva(s2), W, H)));
    g.save(); g.translate(0, 1.2 * k); g.strokeStyle = alfa(P.areia[3], 0.5); g.lineWidth = 1.3 * k; g.stroke(new Path2D(curva(s2))); g.restore();
    for (let x = -20; x < W + 20; x += (22 + R() * 40) * k) {
      const y = altura(s2, x) + (3 + R() * 6) * k, q = R();
      if (q > 0.84) palmeira(g, R, x, y + 2 * k, (22 + R() * 14) * k, P, k * 0.55);
      else if (q > 0.4) copa(g, R, x, y, (4 + R() * 6) * k, (3 + R() * 3) * k, P.mata, k * 0.55, 0.5);
    }
    neb(H * 0.64, H * 0.16, 0.4);
  }

  // ---- o adobe ----
  // a parede de barro: um pouco mais larga embaixo, os cantos de cima gastos e arredondados à mão
  function barro(x, y, w, h, k) {
    const x0 = x - w / 2, x1 = x + w / 2, yt = y - h, t = Math.min(2.2 * k, h * 0.05), r = Math.min(5 * k, w * 0.14, h * 0.3), p = new Path2D();
    p.moveTo(x0, y); p.lineTo(x0 + t, yt + r);
    p.quadraticCurveTo(x0 + t, yt, x0 + t + r, yt - 0.3 * k);
    p.quadraticCurveTo(x, yt - 1.4 * k, x1 - t - r, yt - 0.3 * k);
    p.quadraticCurveTo(x1 - t, yt, x1 - t, yt + r);
    p.lineTo(x1, y); p.closePath();
    return p;
  }
  function paredeBarro(g, e, x, y, w, h, cor, k) {
    const P = e.P, p = barro(x, y, w, h, k);
    g.fillStyle = cor; g.fill(p);
    g.save(); g.clip(p);
    ret(g, x - w / 2, y - h - 2 * k, w * 0.24, h + 2 * k, P.sombra);
    ret(g, x + w / 2 - 3.6 * k, y - h - 2 * k, 2.4 * k, h + 2 * k, P.luz);
    ret(g, x - w / 2, y - 3.5 * k, w, 3.5 * k, P.sombra);   // a areia que o vento joga no pé da parede
    g.restore();
    g.strokeStyle = P.linha; g.lineWidth = 0.9; g.stroke(p);
  }
  // a janela redonda: o buraco escuro na parede grossa, a borda pegando luz embaixo à direita; de noite, algumas acesas
  function olho(g, e, x, y, r, k, sx = 1) {
    const P = e.P, aceso = e.noite && e.Rj() > 0.55;
    elipse(g, x + 0.5 * k, y + 0.6 * k, r * sx + 1.3 * k, r + 1.3 * k, 0, e.noite ? "rgba(0,0,0,.28)" : P.luz);
    elipse(g, x - 0.3 * k, y - 0.3 * k, r * sx + 0.7 * k, r + 0.7 * k, 0, P.sombra);
    elipse(g, x, y, r * sx, r, 0, aceso ? (e.Rj() > 0.5 ? "#FFC66E" : "#F7A84F") : P.janela);
    if (!aceso) elipse(g, x + r * sx * 0.15, y + r * 0.5, r * sx * 0.62, r * 0.28, 0, P.fundoJanela);
    if (aceso && e.frente) e.pontos.acesas.push([n(x - r * sx), n(y - r), n(2 * r * sx), n(2 * r)]);
  }
  // a janelinha em arco (algumas casas têm essas no lugar das redondas), com o peitoril de madeira
  function janelaArco(g, e, x, y, w, h, k) {
    const P = e.P, aceso = e.noite && e.Rj() > 0.55, r = w / 2, p = new Path2D();
    p.moveTo(x - r, y + h / 2); p.lineTo(x - r, y - h / 2 + r); p.arc(x, y - h / 2 + r, r, Math.PI, 0); p.lineTo(x + r, y + h / 2); p.closePath();
    g.save(); g.translate(0.6 * k, 0.6 * k); g.fillStyle = e.noite ? "rgba(0,0,0,.28)" : P.luz; g.fill(p); g.restore();
    g.fillStyle = aceso ? (e.Rj() > 0.5 ? "#FFC66E" : "#F7A84F") : P.janela; g.fill(p);
    ret(g, x - r - 1.4 * k, y + h / 2, w + 2.8 * k, 1.5 * k, P.madeira);
    if (aceso && e.frente) e.pontos.acesas.push([n(x - r), n(y - h / 2), n(w), n(h)]);
  }
  // a porta em arco, funda; às vezes com o pano pendurado no vão, meio aberto
  function portaArco(g, e, x, y, w, h, pano, k) {
    const P = e.P, r = w / 2, p = new Path2D();
    p.moveTo(x - r, y); p.lineTo(x - r, y - h + r); p.arc(x, y - h + r, r, Math.PI, 0); p.lineTo(x + r, y); p.closePath();
    g.save(); g.translate(1 * k, 0.8 * k); g.fillStyle = e.noite ? "rgba(0,0,0,.25)" : P.luz; g.fill(p); g.restore();
    const pintada = e.R() > 0.62;   // a porta de madeira pintada (azul ou verde-água), fechada
    g.fillStyle = pintada ? P.toldos[e.R() > 0.5 ? 1 : 2] : P.janela; g.fill(p);
    if (pintada) {
      g.save(); g.clip(p);
      ret(g, x - r, y - h, r * 0.7, h, P.sombra);
      for (const f of [-0.35, 0.3]) traco(g, [[x + r * f, y - h + r * 0.4], [x + r * f, y]], alfa(P.janela, 0.45), Math.max(0.5, 0.6 * k));
      disco(g, x + r * 0.55, y - h * 0.45, Math.max(0.5, 0.7 * k), "#E8C066");
      g.restore();
      return;
    }
    if (pano && e.R() > 0.45) {
      poli(g, [[x - r, y - h + r], [x + r * 0.2, y - h + r], [x + r * 0.05, y - h * 0.3], [x - r * 0.4, y - 1 * k], [x - r, y - 1 * k]], pano);
      traco(g, [[x - r, y - h + r + 2 * k], [x + r * 0.15, y - h + r + 2 * k]], mistura(pano, PANO_CLARO, e.noite ? 0.1 : 0.5), 1.2 * k);
    }
  }
  // o toldo listrado: o pano inclinado, a barra em ondas e a sombra que ele joga na parede
  function toldo(g, e, x, y, w, cor, k) {
    const P = e.P, d = 6.5 * k, claro = mistura(cor, PANO_CLARO, e.noite ? 0.12 : 0.6), x0 = x - w / 2, x1 = x + w / 2, l = w + 5 * k;
    ret(g, x0 + 1 * k, y + d, w - 2 * k, 3.6 * k, P.sombra);
    const listras = Math.max(3, Math.round(w / (3.2 * k)));
    for (let i = 0; i < listras; i++) {
      const a = i / listras, b = (i + 1) / listras;
      poli(g, [[x0 + w * a, y], [x0 + w * b, y], [x0 - 2.5 * k + l * b, y + d], [x0 - 2.5 * k + l * a, y + d]], i % 2 ? claro : cor);
      elipse(g, x0 - 2.5 * k + l * (a + b) / 2, y + d, l / listras / 2, 1.8 * k, 0, i % 2 ? claro : cor);
    }
    poli(g, [[x0, y], [x0 + w * 0.3, y], [x0 - 2.5 * k + l * 0.3, y + d], [x0 - 2.5 * k, y + d]], P.sombra);
    traco(g, [[x0, y], [x1, y]], mistura(cor, "#1c0d12", 0.4), 1.2 * k);
    if (e.frente) e.pontos.lanternas.push([n(x0 - 1.5 * k), n(y + d)], [n(x1 + 1.5 * k), n(y + d)]);
  }
  // o pano comprido pendurado do alto: as listras perto das pontas e o rabo em V, sem símbolo
  function bandeirola(g, e, x, y, w, h, cor, k) {
    const forma = [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x, y + h - w * 0.6], [x - w / 2, y + h]], claro = mistura(cor, PANO_CLARO, e.noite ? 0.12 : 0.55);
    poli(g, forma, cor);
    g.save(); caminho(g, forma); g.clip();
    ret(g, x - w / 2, y + h * 0.12, w, 1.6 * k, claro); ret(g, x - w / 2, y + h * 0.7, w, 1.2 * k, claro);
    ret(g, x - w / 2, y, w * 0.32, h, e.P.sombra);
    g.restore();
    ret(g, x - w / 2 - 1 * k, y - 1 * k, w + 2 * k, 2 * k, e.P.madeira);
  }
  // a cúpula de barro: a base, a sombra em crescente do lado esquerdo e o brilho em cima à direita, em três valores
  function cupulaTopo(g, e, x, yt, r, rh, cor, k) {
    const P = e.P, p = new Path2D();
    p.moveTo(x - r, yt);
    p.bezierCurveTo(x - r, yt - rh * 0.72, x - r * 0.56, yt - rh, x, yt - rh);
    p.bezierCurveTo(x + r * 0.56, yt - rh, x + r, yt - rh * 0.72, x + r, yt);
    p.closePath();
    g.fillStyle = cor; g.fill(p);
    g.save(); g.clip(p);
    elipse(g, x - r * 0.58, yt - rh * 0.05, r * 0.72, rh * 1.3, 0, P.sombra);
    elipse(g, x - r * 0.85, yt, r * 0.45, rh * 1.3, 0, P.sombra);
    elipse(g, x + r * 0.34, yt - rh * 0.64, r * 0.3, rh * 0.2, 0.45, P.luz);
    elipse(g, x + r * 0.36, yt - rh * 0.66, r * 0.14, rh * 0.09, 0.45, P.luz);
    g.restore();
    g.strokeStyle = P.linha; g.lineWidth = 0.9; g.stroke(p);
  }
  // a casa de barro de teto chato: o parapeito, as vigas que saem da parede, as janelas redondas, a porta com o toldo e,
  // no teto, a chaminé (de onde sai a fumaça), o pote d'água ou uma cupulazinha
  function casaBarro(g, e, x, y, w, h, parede, pano, k, comPorta = true) {
    const P = e.P, R = e.R, x0 = x - w / 2, yt = y - h;
    paredeBarro(g, e, x, y, w, h, parede, k);
    ret(g, x0 + 2.5 * k, yt + 3.2 * k, w - 5 * k, 1.4 * k, P.sombra);
    if (R() > 0.4) for (let px = x0 + 5 * k; px < x0 + w - 6 * k; px += 7.6 * k) { ret(g, px, yt + 5.6 * k, 2.2 * k, 1.9 * k, P.madeira); ret(g, px + 0.4 * k, yt + 7.5 * k, 2.2 * k, 1.5 * k, P.sombra); }
    const andares = Math.max(1, Math.floor((h - 6 * k) / (19 * k))), quantas = Math.max(1, Math.floor(w / (17 * k)));
    const pv = comPorta && h > 22 * k ? Math.floor(R() * quantas) : -1, arco = R() > 0.62;
    for (let a = 0; a < andares; a++) {
      const yy = yt + 14 * k + a * 19 * k;
      for (let i = 0; i < quantas; i++) if (!(a === andares - 1 && i === pv) && R() > 0.18) {
        if (arco) janelaArco(g, e, x0 + (i + 0.5) * w / quantas, yy, 5.4 * k, 8.4 * k, k);
        else olho(g, e, x0 + (i + 0.5) * w / quantas, yy, 3.3 * k, k);
      }
    }
    if (pv >= 0) {
      const xx = x0 + (pv + 0.5) * w / quantas, ph = Math.min(16 * k, h * 0.55), pw = 8.5 * k;
      portaArco(g, e, xx, y, pw, ph, pano, k);
      if (R() > 0.35) toldo(g, e, xx, y - ph - 3 * k, pw + 9 * k, pano, k);
    }
    const q = R(), cx = x + (R() - 0.5) * w * 0.6;
    if (q < 0.42) {
      const ch = (7 + R() * 4) * k;
      paredeBarro(g, e, cx, yt + 1 * k, 5.6 * k, ch, parede, k);
      ret(g, cx - 1.6 * k, yt - ch + 2.4 * k, 3.2 * k, 1.6 * k, P.janela);
      if (e.frente) e.pontos.respiros.push([n(cx), n(yt - ch)]);
    } else if (q < 0.62) {
      elipse(g, cx, yt - 3.4 * k, 4.2 * k, 3.8 * k, 0, mistura(parede, "#8a4b2e", e.noite ? 0.1 : 0.35));
      elipse(g, cx - 1.2 * k, yt - 3.6 * k, 2 * k, 3 * k, 0, P.sombra);
      ret(g, cx - 1.6 * k, yt - 8 * k, 3.2 * k, 1.4 * k, mistura(parede, "#8a4b2e", 0.45));
    } else if (q < 0.78) cupulaTopo(g, e, cx, yt + 0.5 * k, 8 * k, 7.5 * k, mistura(parede, PANO_CLARO, e.noite ? 0.03 : 0.14), k);
  }
  // a casa redonda: o tambor de barro, a porta, as janelas que acompanham a curva e a cúpula em cima
  function casaCupula(g, e, x, y, r, h, parede, pano, k) {
    const P = e.P, R = e.R, yt = y - h, rh = r * (0.78 + R() * 0.3);
    ret(g, x - r, yt, r * 2, h, parede);
    ret(g, x - r, yt, r * 0.5, h, P.sombra); ret(g, x - r, yt, r * 0.2, h, P.sombra);
    ret(g, x + r * 0.46, yt, r * 0.26, h, P.luz);
    ret(g, x - r, y - 3.5 * k, r * 2, 3.5 * k, P.sombra);
    g.strokeStyle = P.linha; g.lineWidth = 0.9; g.strokeRect(x - r, yt, r * 2, h);
    const andares = Math.max(1, Math.floor((h - 4 * k) / (17 * k))), porta = h > 20 * k;
    for (let a = 0; a < andares; a++) {
      const yy = yt + 9 * k + a * 17 * k;
      for (const f of [-0.56, 0.04, 0.6]) if (R() > 0.22 && !(porta && a === andares - 1 && Math.abs(f) < 0.1)) olho(g, e, x + r * f, yy, 3.1 * k, k, Math.sqrt(1 - f * f));
    }
    if (porta) { const ph = Math.min(14 * k, h * 0.6); portaArco(g, e, x + r * 0.04, y, 8 * k, ph, pano, k); if (R() > 0.45) toldo(g, e, x + r * 0.04, y - ph - 3 * k, 16 * k, pano, k); }
    ret(g, x - r - 1.6 * k, yt - 1.2 * k, r * 2 + 3.2 * k, 3 * k, mistura(parede, PANO_CLARO, e.noite ? 0.04 : 0.3));
    ret(g, x - r - 1.6 * k, yt + 1.8 * k, r * 2 + 3.2 * k, 1.6 * k, P.sombra);
    cupulaTopo(g, e, x, yt - 1.2 * k, r * 0.98, rh, mistura(parede, PANO_CLARO, e.noite ? 0.03 : 0.14), k);
    disco(g, x, yt - 1.2 * k - rh - 1.4 * k, 1.8 * k, mistura(parede, "#7a4a30", 0.3));
    if (R() > 0.55) {   // o respiro de barro na cúpula
      const vx = x + r * 0.5, vy = yt - rh * 0.55;
      ret(g, vx - 1.8 * k, vy - 5 * k, 3.6 * k, 5.5 * k, mistura(parede, "#7a4a30", 0.2));
      ret(g, vx - 1.8 * k, vy - 5 * k, 1.4 * k, 5.5 * k, P.sombra);
      if (e.frente) e.pontos.respiros.push([n(vx), n(vy - 5 * k)]);
    }
  }
  // o sobrado: a casa de baixo e, em cima, um volume menor ou uma cúpula, recuados
  function sobradoBarro(g, e, x, y, w, h, parede, pano, k) {
    const R = e.R, h1 = h * 0.56, w2 = w * (0.48 + R() * 0.16), dx = (R() - 0.5) * (w - w2) * 0.7;
    casaBarro(g, e, x, y, w, h1, parede, pano, k);
    if (R() > 0.5) casaCupula(g, e, x + dx, y - h1, w2 / 2, h * 0.2, parede, null, k);
    else casaBarro(g, e, x + dx, y - h1, w2, h * 0.36, parede, pano, k, false);
  }
  // a torre de barro: alta, um pouco mais larga embaixo, janelinhas alternadas, as ameias redondas e às vezes o mastro
  function torreBarro(g, e, x, y, r, h, parede, pano, k, mastro = false) {
    const P = e.P, R = e.R, yt = y - h, forma = [[x - r * 1.1, y], [x - r, yt], [x + r, yt], [x + r * 1.1, y]];
    poli(g, forma, parede);
    g.save(); caminho(g, forma); g.clip();
    ret(g, x - r * 1.1, yt, r * 0.55, h, P.sombra); ret(g, x - r * 1.1, yt, r * 0.25, h, P.sombra); ret(g, x + r * 0.45, yt, r * 0.28, h, P.luz);
    ret(g, x - r * 1.1, y - 3.5 * k, r * 2.2, 3.5 * k, P.sombra);
    g.restore();
    g.strokeStyle = P.linha; g.lineWidth = 0.9; caminho(g, forma); g.stroke();
    for (let yy = yt + 10 * k, i = 0; yy < y - 12 * k; yy += 14 * k, i++) olho(g, e, x + r * (i % 2 ? 0.3 : -0.25), yy, 2.8 * k, k, 0.9);
    if (pano && R() > 0.5) bandeirola(g, e, x + r * 0.5, yt + 5 * k, 5 * k, h * 0.3, pano, k);
    for (let i = 0; i < 4; i++) {
      const mx = x - r + (i + 0.5) * r / 2, mw = r * 0.17;
      ret(g, mx - mw, yt - 3.5 * k, mw * 2, 3.6 * k, parede); disco(g, mx, yt - 3.5 * k, mw, parede);
      ret(g, mx - mw, yt - 3.5 * k, mw * 0.8, 3.6 * k, P.sombra);
    }
    ret(g, x - r - 1.2 * k, yt - 0.6 * k, 2 * r + 2.4 * k, 2.4 * k, mistura(parede, PANO_CLARO, e.noite ? 0.04 : 0.3));
    if (mastro) { ret(g, x - 0.8 * k, yt - 30 * k, 1.6 * k, 27 * k, P.madeira); e.pontos.bandeiras.push([n(x), n(yt - 30 * k), n(k)]); }
  }
  // a casa-colmeia: o cone arredondado de tijolo de barro, com as fiadas, o respiro no alto e a portinha
  function colmeia(g, e, x, y, r, h, parede, k) {
    const P = e.P, p = new Path2D();
    p.moveTo(x - r, y); p.bezierCurveTo(x - r * 1.02, y - h * 0.6, x - r * 0.28, y - h * 0.96, x, y - h);
    p.bezierCurveTo(x + r * 0.28, y - h * 0.96, x + r * 1.02, y - h * 0.6, x + r, y); p.closePath();
    g.fillStyle = parede; g.fill(p);
    g.save(); g.clip(p);
    elipse(g, x - r * 0.62, y - h * 0.3, r * 0.7, h * 0.9, 0, P.sombra);
    elipse(g, x - r * 0.95, y - h * 0.2, r * 0.4, h * 0.9, 0, P.sombra);
    for (let yy = y - 5 * k; yy > y - h; yy -= 5 * k) traco(g, [[x - r, yy + 1.5 * k], [x, yy], [x + r, yy + 1.5 * k]], P.sombra, 0.8 * k);
    elipse(g, x + r * 0.3, y - h * 0.62, r * 0.2, h * 0.16, 0.3, P.luz);
    g.restore();
    g.strokeStyle = P.linha; g.lineWidth = 0.9; g.stroke(p);
    disco(g, x, y - h * 0.86, Math.max(0.8, 1.2 * k), P.janela);
    portaArco(g, e, x + r * 0.1, y, 6 * k, Math.min(10 * k, h * 0.45), null, k);
  }
  // a palmeira baixa: o tronco em anéis, inclinado, e a copa de folhas em arco, em três valores (a massa escura, o tom do
  // meio e as folhas viradas para o sol mais claras), com o cacho de tâmaras embaixo
  function palmeira(g, R, x, base, h, P, k, inclina = (R() - 0.5) * 0.4) {
    const c = [x + h * inclina, base - h], m = [x + h * inclina * 0.15, base - h * 0.55], esp = [];
    const l0 = Math.max(1.1, 3.4 * k), l1 = Math.max(0.8, 2.1 * k);
    for (let i = 0; i <= 10; i++) { const t = i / 10, u = 1 - t; esp.push([u * u * x + 2 * u * t * m[0] + t * t * c[0], u * u * base + 2 * u * t * m[1] + t * t * c[1], l0 + (l1 - l0) * t]); }
    poli(g, [...esp.map(([px, py, l]) => [px - l, py]), ...esp.slice().reverse().map(([px, py, l]) => [px + l, py])], P.tronco[0]);
    poli(g, [...esp.map(([px, py, l]) => [px + l * 0.25, py]), ...esp.slice().reverse().map(([px, py, l]) => [px + l, py])], P.tronco[1]);
    for (let i = 1; i < esp.length; i++) { const [px, py, l] = esp[i]; traco(g, [[px - l, py + 0.6 * k], [px + l, py - 0.4 * k]], alfa(P.tronco[2], 0.7), Math.max(0.5, 0.8 * k)); }
    const folhas = [];
    for (const a of [-3.35, -2.95, -2.55, -2.15, -1.8, -1.45, -1.1, -0.75, -0.4, 0.15]) {
      const L = h * (0.36 + R() * 0.14), dx = Math.cos(a), dy = Math.sin(a), cai = L * (0.18 + 0.3 * Math.abs(dx));
      const fim = [c[0] + dx * L, c[1] + dy * L * 0.7 + cai], ctrl = [c[0] + dx * L * 0.55, c[1] + dy * L * 0.75];
      const pts = [];
      for (let i = 0; i <= 8; i++) { const t = i / 8, u = 1 - t; pts.push([u * u * c[0] + 2 * u * t * ctrl[0] + t * t * fim[0], u * u * c[1] + 2 * u * t * ctrl[1] + t * t * fim[1], L * 0.13 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.1)), 0.7)]); }
      folhas.push({a, pts});
    }
    const folha = (pts, cor, dy = 0) => {
      const cima = [], baixo = [];
      for (let i = 0; i < pts.length; i++) {
        const [px, py, w] = pts[i], [qx, qy] = pts[Math.min(pts.length - 1, i + 1)], [rx, ry] = pts[Math.max(0, i - 1)];
        const tx = qx - rx, ty = qy - ry, tl = Math.hypot(tx, ty) || 1, nx = -ty / tl, ny = tx / tl, s = ny < 0 ? -1 : 1;   // a normal que aponta para baixo
        cima.push([px - nx * s * w * 0.35, py - ny * s * w * 0.35 + dy]); baixo.push([px + nx * s * w + tx / tl * w * 0.4, py + ny * s * w + dy]);
      }
      poli(g, [...cima, ...baixo.reverse()], cor);
    };
    for (const f of folhas) folha(f.pts, P.palma[0], 1.4 * k);
    for (const f of folhas) folha(f.pts, f.a > -1.6 ? P.palma[2] : P.palma[1]);
    for (const f of folhas) if (f.a > -1.6) traco(g, f.pts.slice(0, 7).map(([px, py]) => [px, py - 0.4 * k]), alfa(P.palma[3], 0.75), Math.max(0.5, 0.8 * k));
    for (let i = 0; i < 5; i++) disco(g, c[0] + (R() - 0.5) * 5 * k, c[1] + (2 + R() * 4) * k, Math.max(0.7, 1.3 * k), P.tamara);
    disco(g, c[0], c[1], Math.max(1, 2.4 * k), P.palma[0]);
  }
  // a cisterna em cúpula com as duas torres de vento (os badgirs de Yazd), com as fendas no alto: o marco da esquerda
  function cisterna(g, e, x, y, r, k) {
    const P = e.P, parede = P.paredes[2], cor = mistura(parede, PANO_CLARO, e.noite ? 0.03 : 0.12);
    for (const [l, th] of [[-1, 70], [1, 56]]) {
      const tx = x + l * (r + 5 * k), w = 13 * k, hh = th * k;
      paredeBarro(g, e, tx, y, w, hh, parede, k);
      for (let i = 0; i < 3; i++) ret(g, tx - w * 0.32 + i * w * 0.32 - 0.9 * k, y - hh + 6 * k, 1.8 * k, hh * 0.28, P.janela);
      ret(g, tx - w / 2 - 1.2 * k, y - hh - 1.4 * k, w + 2.4 * k, 2.6 * k, mistura(parede, PANO_CLARO, e.noite ? 0.04 : 0.3));
    }
    ret(g, x - r, y - 9 * k, 2 * r, 9 * k, parede);
    ret(g, x - r, y - 9 * k, r * 0.5, 9 * k, P.sombra); ret(g, x + r * 0.5, y - 9 * k, r * 0.26, 9 * k, P.luz);
    cupulaTopo(g, e, x, y - 9 * k, r, r * 0.66, cor, k);
  }
  // a torre do líder da vila: o tambor largo de barro com o beiral em volta, os panos compridos, o tambor de cima com as
  // janelas grandes e a maior cúpula da vila; no alto, o mastro com a flâmula (que o momentos.js faz ondular)
  function torreLider(g, e, x, y, r, h, k) {
    const P = e.P, parede = P.paredes[2], cor = mistura(parede, PANO_CLARO, e.noite ? 0.04 : 0.22);
    const hb = h * 0.5, y1 = y - hb, r2 = r * 0.82, h2 = h * 0.2, y2 = y1 - 4 * k - h2, rh = r * 0.86;
    const corpo = [[x - r * 1.06, y], [x - r, y1], [x + r, y1], [x + r * 1.06, y]];
    poli(g, corpo, parede);
    g.save(); caminho(g, corpo); g.clip();
    ret(g, x - r * 1.06, y1, r * 0.5, hb, P.sombra); ret(g, x - r * 1.06, y1, r * 0.22, hb, P.sombra); ret(g, x + r * 0.5, y1, r * 0.24, hb, P.luz);
    ret(g, x - r * 1.1, y - 4 * k, r * 2.2, 4 * k, P.sombra);
    g.restore();
    g.strokeStyle = P.linha; g.lineWidth = 0.9; caminho(g, corpo); g.stroke();
    for (const [yy, fs] of [[y1 + 12 * k, [-0.74, -0.37, 0.37, 0.74]], [y1 + 29 * k, [-0.72, 0.72]]]) if (yy < y - 24 * k) for (const f of fs) olho(g, e, x + r * f, yy, 3.8 * k, k, Math.sqrt(1 - f * f));
    for (const [f, c] of [[-0.42, P.toldos[2]], [0.42, P.toldos[0]]]) bandeirola(g, e, x + r * f, y1 + 3 * k, 7 * k, hb * 0.5, c, k);
    portaArco(g, e, x, y, 13 * k, 21 * k, null, k);
    toldo(g, e, x, y - 24 * k, 24 * k, P.toldos[3], k);
    ret(g, x - r - 3.5 * k, y1 - 2 * k, 2 * r + 7 * k, 4 * k, mistura(parede, PANO_CLARO, e.noite ? 0.05 : 0.32));
    ret(g, x - r - 3.5 * k, y1 + 2 * k, 2 * r + 7 * k, 2.4 * k, P.sombra);
    for (let px = x - r + 3 * k; px < x + r - 3 * k; px += 8 * k) ret(g, px, y1 + 4.4 * k, 2.2 * k, 2.2 * k, P.madeira);
    ret(g, x - r2, y2, 2 * r2, h2 + 4 * k, parede);
    ret(g, x - r2, y2, r2 * 0.5, h2 + 4 * k, P.sombra); ret(g, x - r2, y2, r2 * 0.2, h2 + 4 * k, P.sombra); ret(g, x + r2 * 0.5, y2, r2 * 0.24, h2 + 4 * k, P.luz);
    g.strokeStyle = P.linha; g.strokeRect(x - r2, y2, 2 * r2, h2 + 4 * k);
    for (const f of [-0.66, -0.33, 0, 0.33, 0.66]) olho(g, e, x + r2 * f, y2 + h2 * 0.55, 4.4 * k, k, Math.sqrt(1 - f * f));
    ret(g, x - r2 - 2 * k, y2 - 1.6 * k, 2 * r2 + 4 * k, 3.2 * k, mistura(parede, PANO_CLARO, e.noite ? 0.05 : 0.32));
    ret(g, x - r2 - 2 * k, y2 + 1.6 * k, 2 * r2 + 4 * k, 1.6 * k, P.sombra);
    cupulaTopo(g, e, x, y2 - 1.6 * k, r2 * 1.04, rh, cor, k);
    const yt = y2 - 1.6 * k - rh;
    disco(g, x, yt - 2 * k, 2.6 * k, mistura(parede, "#7a4a30", 0.35));
    ret(g, x - 0.8 * k, yt - 28 * k, 1.6 * k, 26 * k, P.madeira);
    e.pontos.bandeiras.push([n(x), n(yt - 28 * k), n(k)]);
  }

  // uma fileira de construções de barro, pintada à parte para receber o ar (quanto mais atrás, mais clara)
  function fileiraAreia(g, e, {base, k, h0, h1, ar, frente, sem, vao}) {
    const {W, H, P, dpr} = e, c = document.createElement("canvas");
    c.width = Math.ceil(W * dpr); c.height = Math.ceil(H * dpr);
    const o = c.getContext("2d"); o.scale(dpr, dpr);
    const R = sorteio(sem);
    e.R = R; e.Rj = sorteio(sem + 5); e.frente = frente;
    const chao = x => base + Math.sin(x / (170 * k) + sem) * 6 * k + Math.sin(x / (63 * k) + sem * 2) * 2.5 * k;
    let x = -30 * k, antes = "";
    while (x < W + 30 * k) {
      const s = R();
      let tipo = s < 0.32 ? "casa" : s < 0.54 ? "cupula" : s < 0.66 ? "sobrado" : s < 0.76 ? "torre" : s < 0.88 ? "colmeia" : "palmeira";
      if (tipo === antes && tipo !== "casa") tipo = "casa";
      antes = tipo;
      const parede = P.paredes[Math.floor(R() * P.paredes.length)], pano = P.toldos[Math.floor(R() * P.toldos.length)];
      const h = (h0 + R() * (h1 - h0)) * k;
      const w = (tipo === "cupula" ? 34 + R() * 22 : tipo === "torre" ? 18 + R() * 10 : tipo === "colmeia" ? 24 + R() * 14 : tipo === "palmeira" ? 26 + R() * 20 : 42 + R() * 40) * k;
      const cx = x + w / 2, y = chao(cx);
      if (tipo === "casa") casaBarro(o, e, cx, y, w, h * 0.74, parede, pano, k);
      else if (tipo === "cupula") casaCupula(o, e, cx, y, w / 2, h * 0.62, parede, pano, k);
      else if (tipo === "sobrado") sobradoBarro(o, e, cx, y, w, h, parede, pano, k);
      else if (tipo === "torre") torreBarro(o, e, cx, y, w / 2, h * 1.25, parede, pano, k);
      else if (tipo === "colmeia") colmeia(o, e, cx, y, w / 2, h * 0.8, parede, k);
      else palmeira(o, R, cx, y + 2 * k, h * 1.05, P, k * 0.8);
      x += w * (vao + R() * 0.28);
    }
    return {c, o, R, chao, aplicar() {
      if (ar > 0) {
        o.globalCompositeOperation = "source-atop";
        const d = o.createLinearGradient(0, base - h1 * k * 1.3, 0, base + 12 * k);
        d.addColorStop(0, alfa(P.ar, ar * 0.75)); d.addColorStop(1, alfa(P.ar, Math.min(0.9, ar * 1.45)));
        ret(o, 0, 0, W, H, d);
        o.globalCompositeOperation = "source-over";
      }
      g.drawImage(c, 0, 0, W, H);
    }};
  }
  function vilaAreia(g, e) {
    const {H, k, vx0, vw, P} = e, kv = k;
    const fundo = fileiraAreia(g, e, {base: H * 0.725, k: kv * 0.6, h0: 26, h1: 56, ar: 0.42, frente: false, sem: 102, vao: 0.8});
    fundo.aplicar();
    const meio = fileiraAreia(g, e, {base: H * 0.81, k: kv * 0.8, h0: 26, h1: 54, ar: 0.18, frente: false, sem: 238, vao: 0.88});
    // os marcos da silhueta: a cisterna com as torres de vento, a torre de vigia com a flâmula e, no meio, a torre do líder
    e.R = sorteio(57); e.Rj = sorteio(58);
    cisterna(meio.o, e, vx0 + vw * 0.25, H * 0.8, 28 * kv * 0.86, kv * 0.86);
    torreBarro(meio.o, e, vx0 + vw * 0.77, H * 0.805, 13 * kv * 0.86, H * 0.3, P.paredes[1], P.toldos[1], kv * 0.86, true);
    torreLider(meio.o, e, vx0 + vw * 0.5, H * 0.815, 47 * kv * 0.86, H * 0.38, kv * 0.86);
    meio.aplicar();
    const frente = fileiraAreia(g, e, {base: H * 0.9, k: kv, h0: 24, h1: 46, ar: 0, frente: true, sem: 412, vao: 0.96});
    // os mastros e as cordas com os panos coloridos (e umas lanternas) na rua da frente
    const o = frente.o, R = sorteio(74), mastros = [];
    for (let x = vx0 - vw * 0.06; x < vx0 + vw * 1.12; x += (150 + R() * 90) * kv) mastros.push([x, H * (0.64 + R() * 0.07)]);
    for (let i = 0; i < mastros.length; i++) {
      const [x, y] = mastros[i];
      traco(o, [[x - 0.6 * kv, H], [x, y]], P.madeira, 2.6 * kv);
      disco(o, x, y, 1.8 * kv, P.madeira);
      const prox = mastros[i + 1];
      if (!prox) continue;
      const a = [x, y + 3 * kv], b = [prox[0], prox[1] + 3 * kv], c = [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + 18 * kv];
      o.strokeStyle = alfa(e.noite ? "#05060f" : "#4a3222", 0.6); o.lineWidth = 0.9; o.beginPath(); o.moveTo(...a); o.quadraticCurveTo(...c, ...b); o.stroke();
      const q = 3 + Math.floor(R() * 3);
      for (let j = 0; j < q; j++) {
        const t = (j + 0.5 + (R() - 0.5) * 0.4) / q, u = 1 - t, px = u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], py = u * u * a[1] + 2 * u * t * c[1] + t * t * b[1];
        if (R() > 0.66) { e.pontos.lanternas.push([n(px), n(py)]); continue; }
        const w = (6 + R() * 6) * kv, hh = (8 + R() * 9) * kv, cor = P.toldos[Math.floor(R() * P.toldos.length)], ondula = (R() - 0.5) * 3 * kv;
        poli(o, [[px - w / 2, py], [px + w / 2, py], [px + w / 2 + ondula, py + hh], [px + ondula * 0.4, py + hh + 1.2 * kv], [px - w / 2 + ondula, py + hh]], cor);
        if (R() > 0.4) ret(o, px - w / 2 + ondula * 0.3, py + hh * 0.3, w, 1.4 * kv, mistura(cor, PANO_CLARO, e.noite ? 0.1 : 0.5));
        poli(o, [[px - w / 2, py], [px - w / 6, py], [px - w / 6 + ondula, py + hh], [px - w / 2 + ondula, py + hh]], P.sombra);
      }
    }
    frente.aplicar();
  }

  // ---- a frente: dunas, plantas secas e o galho ----
  // uma duna: o pé esquerdo, a crista e o pé direito. A face de vento (à direita, na luz) desce macia e leva as marcas do
  // vento; a face de queda (à esquerda, na sombra) é lisa, separada pela crista que desce em S até o chão. Devolve a
  // altura da areia em cada x (para pôr as plantas em cima)
  function duna(g, xa, xc, xb, yc, base, P, k, baixa = false) {
    const alto = base - yc, C = [xc, yc], R = sorteio(Math.round(xc * 7 + yc));
    const esq = amostra([xa, base], [xa + (xc - xa) * 0.5, base - alto * 0.1], [xc - (xc - xa) * 0.14, yc + alto * 0.1], C, 14);
    const dir = amostra(C, [xc + (xb - xc) * 0.27, yc + alto * 0.01], [xc + (xb - xc) * 0.56, base - alto * 0.16], [xb, base], 18);
    const contorno = [...esq, ...dir.slice(1)];
    const xr = xc - (xc - xa) * 0.18, queda = amostra(C, [xc + (xb - xc) * 0.03, yc + alto * 0.36], [xr + (xc - xr) * 0.6, base - alto * 0.3], [xr, base], 12);
    poli(g, contorno, baixa ? mistura(P.areia[0], P.areia[1], 0.45) : P.areia[0]);
    g.save(); caminho(g, contorno); g.clip();
    poli(g, contorno.map(([x, y]) => [x + alto * 0.35, y + alto * 0.42]), P.areia[1]);   // a encosta que vira para longe do sol
    const esp = Math.max(3.2, 5.2 * k);
    for (let d = esp * (0.6 + R() * 0.6), j = 0; d < alto * 0.95; d += esp * (0.75 + R() * 0.6), j++) {   // as marcas do vento: a sombra embaixo e a luz em cima de cada ondinha
      const fase = R() * 6, amp = (0.6 + R()) * k;
      const l = dir.map(([x, y], i) => [x - d * 0.25, y + d + Math.sin(i * 1.1 + fase) * amp]);
      traco(g, l, alfa(P.areia[2], 0.22 + R() * 0.12), Math.max(0.6, 0.9 * k));
      traco(g, l.map(([x, y]) => [x, y - 1.1 * k]), alfa(P.areia[3], 0.5), Math.max(0.5, 0.7 * k));
    }
    poli(g, [...esq, ...queda.slice(1)], baixa ? mistura(P.areia[1], P.areia[2], 0.9) : P.areia[2]);
    g.restore();
    traco(g, queda.slice(0, 9).map(([x, y]) => [x + 0.9 * k, y]), alfa(P.areia[3], 0.9), Math.max(0.8, 1.3 * k));
    return x => altura(contorno, x);
  }
  // a touceira de capim seco: talos finos em leque, em três tons
  function touceira(g, R, x, y, P, k) {
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (i / 8 - 0.5) * 1.9 + (R() - 0.5) * 0.25, l = (5 + R() * 8) * k * (1 - Math.abs(i / 8 - 0.5));
      traco(g, [[x, y], [x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.55], [x + Math.cos(a) * l + (R() - 0.3) * 2 * k, y + Math.sin(a) * l]], P.mata[1 + i % 3], Math.max(0.7, 1.1 * k));
    }
  }
  // a pedra de arenito meio enterrada, com a sombra jogada na areia (para a esquerda)
  function pedra(g, x, y, r, P) {
    elipse(g, x - r * 0.4, y + r * 0.42, r * 1.15, r * 0.2, 0, alfa(P.areia[2], 0.55));
    elipse(g, x, y, r, r * 0.62, 0, P.rocha[2]);
    elipse(g, x + r * 0.16, y - r * 0.1, r * 0.82, r * 0.5, 0, P.rocha[1]);
    elipse(g, x + r * 0.32, y - r * 0.22, r * 0.48, r * 0.28, 0, P.rocha[0]);
  }
  function frenteAreia(g, e) {
    const {W, H, P, k, vx0, vw, chao} = e, R = sorteio(908), base = H + 2;
    // as dunas altas que emolduram a janela, no lugar das árvores grandes; a largura vem da altura (o mesmo feitio em
    // qualquer tela), um pouco mais curta nas janelas estreitas
    const larga = Math.min(2.6, Math.max(1.6, vw / H * 0.9));
    const alta = (xc, yc) => duna(g, xc - (base - yc) * 1.1, xc, xc + (base - yc) * larga, yc, base, P, k);
    if (vx0 > 300) { alta(vx0 * 0.4, H * 0.52); alta(vx0 + vw + (W - vx0 - vw) * 0.6, H * 0.54); }
    const d0 = alta(vx0 + vw * 0.035, H * 0.61), d1 = alta(vx0 + vw * 0.965, H * 0.63);
    // poucas palmeiras baixas, nas dunas dos lados
    palmeira(g, R, vx0 + vw * 0.085, d0(vx0 + vw * 0.085) + 4 * k, H * 0.3, P, k, 0.1);
    palmeira(g, R, vx0 + vw * 0.13, d0(vx0 + vw * 0.13) + 6 * k, H * 0.18, P, k * 0.85, -0.12);
    palmeira(g, R, vx0 + vw * 0.915, d1(vx0 + vw * 0.915) + 5 * k, H * 0.26, P, k, -0.12);
    // o chão da frente: dunas baixas, para a vila aparecer por cima
    for (let x = -60; x < W + 60;) { const l = (170 + R() * 150) * k; duna(g, x, x + l * 0.5, x + l * 1.5, H * (0.875 + R() * 0.03), base, P, k, true); x += l * (1.05 + R() * 0.35); }
    // as plantas secas: touceiras de capim, moitas e umas pedras de arenito
    for (let x = -10; x < W + 10; x += (26 + R() * 46) * k) {
      const y = H * (0.925 + R() * 0.05), q = R();
      if (q < 0.45) touceira(g, R, x, y, P, k);
      else if (q < 0.7) copa(g, R, x, y - 4 * k, (8 + R() * 9) * k, (5 + R() * 4) * k, P.mata, k * 0.75, 0.6);
      else if (q < 0.82) pedra(g, x, y, (4 + R() * 6) * k, P);
    }
    // a pintura se dissolve no chão da página (bokashi)
    const d = g.createLinearGradient(0, H * 0.84, 0, H);
    d.addColorStop(0, alfa(chao, 0)); d.addColorStop(0.45, alfa(chao, 0.42)); d.addColorStop(0.82, alfa(chao, 0.94)); d.addColorStop(1, alfa(chao, 1));
    ret(g, 0, H * 0.84, W, H * 0.16 + 2, d);
  }
  // o galho seco no canto de cima (de uma acácia fora do quadro): ramos tortos e finos, espinhos e poucas folhinhas secas
  function galhoAreia(g, e) {
    const {P, k, gx} = e, R = sorteio(10), ks = Math.max(0.7, k);
    const PT = (a, b) => [gx + a * ks, b * ks];
    const ramos = [[PT(44, -12), PT(-26, 16), PT(-90, 2), PT(-172, 30)], [PT(-46, 10), PT(-58, 34), PT(-52, 56), PT(-72, 84)], [PT(36, 34), PT(10, 48), PT(2, 74), PT(-10, 108)], [PT(-104, 12), PT(-120, 24), PT(-128, 40), PT(-140, 62)]];
    ramos.forEach(([a, b, c, d], j) => {
      g.strokeStyle = P.tronco[2]; g.lineWidth = (j ? 1.8 : 3.6) * ks; g.lineCap = "round"; g.beginPath(); g.moveTo(...a); g.bezierCurveTo(...b, ...c, ...d); g.stroke();
      if (!j) { g.strokeStyle = alfa(P.tronco[1], 0.8); g.lineWidth = 1.1 * ks; g.beginPath(); g.moveTo(a[0], a[1] - 1.2 * ks); g.bezierCurveTo(b[0], b[1] - 1.2 * ks, c[0], c[1] - 1.2 * ks, d[0], d[1] - 1.2 * ks); g.stroke(); }
      const q = j ? 4 : 7;
      for (let i = 0; i < q; i++) {
        const [x, y] = bez(a, b, c, d, 0.2 + i / q * 0.78), ang = (i % 2 ? 1.9 : 0.9) + (R() - 0.5) * 0.6, l = (8 + R() * 10) * ks;
        const ponta = [x + Math.cos(ang) * l, y + Math.sin(ang) * l];
        traco(g, [[x, y], [x + Math.cos(ang) * l * 0.55, y + Math.sin(ang) * l * 0.55 + R() * 2 * ks], ponta], P.tronco[2], 0.9 * ks);
        traco(g, [[x + Math.cos(ang) * l * 0.4, y + Math.sin(ang) * l * 0.4], [x + Math.cos(ang - 0.9) * l * 0.55, y + Math.sin(ang - 0.9) * l * 0.55]], alfa(P.seca[1], 0.8), 0.6 * ks);   // o espinho
        if (R() > 0.35) for (let f = 0; f < 4; f++) elipse(g, ponta[0] + (R() - 0.5) * 6 * ks, ponta[1] + (R() - 0.5) * 3 * ks, (2.2 + R() * 1.4) * ks, (0.9 + R() * 0.4) * ks, (R() - 0.5) * 0.6, P.seca[f % 3]);
      }
    });
  }

  // Sunagakure: os mesmos nomes de plano (o momentos.js põe a névoa, a fumaça e as lanternas entre eles), outra pintura
  const PLANOS_AREIA = [["ceu", ceuAreia], ["nuvens", nuvensAreia], ["serras", serrasAreia], ["vila", vilaAreia], ["frente", frenteAreia], ["galho", galhoAreia]];

  // ---- retrato(W, H, vila, noite): a cena inteira (sem o galho) num quadro só, para o FUNDO de um cartão ----------------
  // 09/12 (o pedido do Arthur às 11h26, lido de novo pelo Hokage-win): no cartão Contas e IA, o bloco do notebook (Suna) tem
  // ao fundo a Vila da Areia e o do WIN (Konoha) a vila da Folha. Os mesmos planos do banner, pintados um sobre o outro num
  // canvas do tamanho do bloco; o montar() do banner não muda. Devolve o data: URL (PNG), guardado por tamanho, vila e tema.
  const retratos = new Map();
  function retrato(W, H, vila = "konoha", noite = false) {
    W = Math.round(W); H = Math.round(H);
    if (!(W > 20 && H > 20)) return "";
    const suna = vila === "suna", chave = `${W}x${H}:${suna ? "suna" : "konoha"}:${noite ? "n" : "d"}`;
    if (retratos.has(chave)) return retratos.get(chave);
    const k = Math.max(0.52, Math.min(1.25, H / 340, W / 560)), dpr = Math.min(2, devicePixelRatio || 1);
    const vx0 = 0, vw = W, chao = noite ? "#11131B" : "#E9E2D3";
    const sr = Math.max(11, 23 * k), sx = vw * (vw < 600 ? (suna ? 0.8 : 0.84) : 0.72), sy = H * (suna ? (vw < 600 ? 0.22 : 0.2) : (vw < 600 ? 0.4 : 0.235));
    const p = {W, H, k, kv: k, chao: n(H * 0.86), centros: [n(vw * 0.25), n(vw * 0.72)], lanternas: [], respiros: [], acesas: [], bandeiras: [], cachoeira: null,
      monumento: [], nichos: [], astro: [n(sx), n(sy), n(sr)], galho: [n(W - 4), n(60 * k)], janela: [0, vw], vila: suna ? "suna" : "konoha", ms: 0};
    const P = suna ? (noite ? AREIA_NOITE : AREIA_DIA) : (noite ? NOITE : DIA);
    const e = {W, H, k, vx0, vw, noite, chao, dpr, sx, sy, sr, gx: W - 4, P, pontos: p, R: null, Rj: null, frente: false};
    const c = document.createElement("canvas");
    c.width = Math.ceil(W * dpr); c.height = Math.ceil(H * dpr);
    const g = c.getContext("2d");
    g.scale(dpr, dpr);
    for (const [nome, pintar] of suna ? PLANOS_AREIA : PLANOS) {
      if (nome === "galho") continue;   // o galho do canto é do banner; no cartão ele cobriria o texto
      g.save(); pintar(g, e); g.restore();
    }
    let url = "";
    try { url = c.toDataURL("image/png"); } catch (_) { url = ""; }
    if (retratos.size > 24) retratos.clear();
    retratos.set(chave, url);
    return url;
  }

  return {montar, limpar, retrato, pontos: () => pontos};
})();
