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

  // 20/12 (o pedido do Arthur às 12h50, com o print do chat do Kazekage: «o fundo aqui do Chat não muda de acordo com a
  // Vila»): op.vila diz qual vila pintar, como o montar() do cena.js (l.1445-1470), que a pega do data-vila do PC. "suna"
  // pinta Sunagakure com o que já veio de lá em 09/12 (as paletas AREIA_DIA e AREIA_NOITE e os PLANOS_AREIA, no fim deste
  // arquivo) e o sol mais alto do montar() de lá (l.1457-1458); sem op.vila, Konoha, como sempre. A vila entra na chave (a
  // mesma caixa repintada noutra vila troca a pintura, sem ficar presa na de antes); a chave de Konoha fica a de sempre.
  // 20/12: "kumo" pinta Kumogakure (KUMO_DIA, KUMO_NOITE e PLANOS_KUMO, também no fim), com a câmera de Suna: o sol alto,
  // porque os picos de pedra dos lados também são altos.
  function montar(el, op = {}) {
    if (!el) return null;
    const W = Math.round(op.largura || el.clientWidth), H = Math.round(op.altura || el.clientHeight);
    if (!W || !H) return null;
    const vx0 = 0, vw = W, noite = op.tema !== "dia";   // 07/12: op.tema "dia" pinta a paleta DIA (a do cena.js); sem ele, a noite de sempre
    const chao = op.chao || "#08142E";
    const vila = op.vila === "suna" || op.vila === "kumo" ? op.vila : "konoha", suna = vila === "suna", kumo = vila === "kumo";
    const chave = `${W}x${H}:${noite ? "n" : "d"}${vila === "konoha" ? "" : ":" + vila}`;
    if (el.dataset.aldeia === chave && el.firstChild) return pontos;
    const inicio = performance.now();
    const k = Math.max(0.52, Math.min(1.25, H / 340, W / 560)), dpr = Math.min(2, devicePixelRatio || 1);
    // na areia o sol fica mais alto (o paredão dos lados é alto e o esconderia nas janelas estreitas): o cena.js l.1457-1458
    const alto = suna || kumo;
    const sr = Math.max(11, 23 * k), sx = vx0 + vw * (vw < 600 ? (alto ? 0.8 : 0.84) : 0.72), sy = H * (alto ? (vw < 600 ? 0.22 : 0.2) : (vw < 600 ? 0.4 : 0.235));
    const gx = vx0 + vw - 4;
    const p = {W, H, k, kv: k, chao: n(H * 0.86), centros: [n(vx0 + vw * 0.25), n(vx0 + vw * 0.72)], lanternas: [], respiros: [], acesas: [], bandeiras: [], cachoeira: null,
      monumento: [], nichos: [], astro: [n(sx), n(sy), n(sr)], galho: [n(gx), n(60 * k)], janela: [vx0, vx0 + vw], vila, ms: 0};
    const P = suna ? (noite ? AREIA_NOITE : AREIA_DIA) : kumo ? (noite ? KUMO_NOITE : KUMO_DIA) : (noite ? NOITE : DIA);
    const e = {W, H, k, vx0, vw, noite, chao, dpr, sx, sy, sr, gx, P, pontos: p, R: null, Rj: null, frente: false};
    const nos = [];
    for (const [nome, pintar] of suna ? PLANOS_AREIA : kumo ? PLANOS_KUMO : PLANOS) {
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
  // window.Aldeia. Acrescentado no fim para as linhas de cima não mudarem de lugar (o fundo.js cita os números). O
  // test_fundo.cjs confere que o texto é o do cena.js e que o desenho sai o mesmo, chamada por chamada (quando o de lá está
  // neste PC). 20/12: o montar() daqui também pinta Suna, com op.vila "suna" (o fundo do chat do Kazekage); sem ela, Konoha.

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

  // ==== Kumogakure, a vila oculta da nuvem (20/12) =====================================================
  // O fundo do chat do Raikage (a central da Kumo, a VPS): a mesma câmera de Suna, os mesmos seis planos e o mesmo traço
  // de Konoha, nos picos de pedra acima das nuvens. Desenho próprio, sem personagem, símbolo nem texto: nada copiado de
  // quadro nem da arte oficial. No lugar da mesa com a cachoeira, um pico de granito de alto redondo, partido em blocos,
  // com a vila subindo a escarpa em terraços (mais clara e azulada quanto mais alto, porque fica mais longe): os muros de
  // arrimo, as escadarias em zigue-zague, as casas caiadas (uma ou outra de ocre ou de vermelho-terra) com a faixa escura
  // de madeira no alto, as janelas de madeira e os telhados de ardósia e de cobre, o templo grande no meio e uma galeria
  // de madeira presa na pedra por estacas; dos lados, pilares menores saindo do mar de nuvens, e fiapos de nuvem passando
  // pela face. No lugar das árvores grandes e das dunas altas, os penhascos de perto com os pinheiros de escarpa deitados
  // para o vão; no lugar do chão, o mar de nuvens. A luz vem do mesmo lado (da direita, onde fica o sol): a face dos
  // blocos virada para lá pega a luz quente; a da esquerda, a sombra fria. Ao longe, à esquerda, uma nuvem de tempestade
  // com a bigorna puxada para um lado só e a cortina de chuva, e nela um raio fino e ramificado, com a ponta sumindo atrás
  // de um pilar: só um detalhe, nunca o foco (a caixa dele vai em pontos.raio).
  // Referências (o nível, não a peça):
  // - o granito de alto redondo partido em blocos, os pinheiros de copa chata saindo das fendas e o mar de nuvens
  //   (yúnhǎi): Huangshan;
  // - os pilares de pedra saindo do mar de nuvens: Zhangjiajie (Hunan); a casinha no alto de um pilar: Meteora;
  // - a vila agarrada na escarpa, as paredes caiadas com a faixa escura no alto, as janelas de moldura preta e as
  //   janelas de madeira saltadas: o Taktsang (Butão) e o Thiksey (Ladakh);
  // - a galeria de madeira em estacas na parede de pedra: o Templo Suspenso de Hengshan (Xuankong);
  // - as escadarias presas na pedra: o Huashan;
  // - a noite índigo com poucas janelas quentes: Kawase Hasui, como em Konoha.
  const KUMO_DIA = {
    ceu: ["#2A71BB", "#82BBE3", "#EAF1EE"], astro: "#FFF8DC", halo: "255,240,198",
    nuvem: ["#B6C7DD", "#EEF2F5", "#FFFEF8"], cumulo: ["#A6B9D2", "#DFE7EF", "#FFFDF4"], mar: ["#9AABC2", "#BFCAD8", "#F7F5EE"],
    tormenta: ["#7A849D", "#98A1B6", "#BCC3D0"], raio: "#FFFBEC", clarao: "255,246,222",
    longe: ["#A9C2DB", "#93AECB"], ar: "#D8E5EF",
    rocha: ["#C3B59D", "#8F8F96", "#535A6C", "#EBDCC0"], perto: ["#938878", "#646366", "#363A47", "#C2AF90"],
    muro: ["#B1A794", "#6E6964"],
    paredes: ["#F7F4ED", "#F0EBE1", "#FAF7F1", "#EAE4D8", "#F4EFE6", "#E7E1D5", "#E6C792", "#B8644A"],
    telhas: ["#44516A", "#3D8A7F", "#57647A", "#8A4B3B", "#317068", "#4F5A70"],
    faixa: "#5E2D29", madeira: "#5A3B2C", linha: "rgba(40,36,48,.55)", sombra: "rgba(58,66,104,.26)", luz: "rgba(255,247,226,.42)",
    janela: "#3D3A45", moldura: "#2A2424", metal: "#8C8F93", ouro: "#D9AE55", verm: "#A9453A",
    mata: ["#1E3A33", "#2E5246", "#4A735A", "#86A574"], mataL: ["#45655F", "#5A7B71", "#7A9886", "#A9C2A0"],
    tronco: ["#4C3B33", "#76604F", "#2E2421"],
    panos: ["#3F6FAE", "#F1ECE2", "#C04A3B", "#4E8F5F", "#DDB13F"],
  };
  const KUMO_NOITE = {
    ceu: NOITE.ceu, astro: NOITE.astro, halo: NOITE.halo, nuvem: NOITE.nuvem,
    cumulo: ["#1F284F", "#2C3765", "#435089"], mar: ["#1F2850", "#2A345F", "#3C4980"],
    tormenta: ["#1B2244", "#262E58", "#36416F"], raio: "#EEF2FF", clarao: "196,210,255",
    longe: ["#2B3866", "#232E56"], ar: "#363F6E",
    rocha: ["#434C78", "#323A5E", "#1F2440", "#58628E"], perto: ["#30344D", "#24273D", "#141628", "#454868"],
    muro: ["#454A6A", "#333657"],
    paredes: ["#5D638A", "#585E84", "#62688E", "#545A7F", "#5F658B", "#51577B", "#5E5B7C", "#4E4466"],
    telhas: ["#1E2537", "#1B3A44", "#272E42", "#3A2531", "#163337", "#242B3C"],
    faixa: "#2A1C29", madeira: "#1E1620", linha: "rgba(6,6,16,.6)", sombra: "rgba(5,6,22,.4)", luz: "rgba(150,165,235,.16)",
    janela: "#151624", moldura: "#100F19", metal: "#3E4256", ouro: "#6F6A70", verm: "#3A2430",
    mata: ["#09131C", "#101F29", "#1A2E37", "#2C4651"], mataL: ["#16283A", "#1E3548", "#2A4858", "#3D6076"],
    tronco: NOITE.tronco,
    panos: ["#2A3658", "#5B5F80", "#4A2633", "#24402F", "#58502F"],
  };

  // muitos riscos da mesma cor num traço só: cada risco é [x0, y0, x1, y1]
  function riscosKumo(g, l, cor, larg) {
    if (!l.length) return;
    g.strokeStyle = cor; g.lineWidth = larg; g.lineCap = "round"; g.beginPath();
    for (const [a, b, c, d] of l) { g.moveTo(a, b); g.lineTo(c, d); }
    g.stroke();
  }
  const topoKumo = t => t.reduce((m, p) => p[1] < m[1] ? p : m, t[0]);
  // o cel do nuvem() para um monte de elipses [x, y, rx, ry]: a silhueta na cor da sombra; por dentro dela, o corpo e a
  // luz puxados para o sol (para cima, à direita). Os pratos dos pinheiros grandes da frente usam este
  function celKumo(g, formas, cores) {
    const p = new Path2D();
    for (const [x, y, rx, ry] of formas) { p.moveTo(x + rx, y); p.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU); }
    g.fillStyle = cores[0]; g.fill(p);
    g.save(); g.clip(p);
    const camada = (cor, dx, dy, f) => { g.fillStyle = cor; g.beginPath(); for (const [x, y, rx, ry] of formas) { const cx = x + rx * dx, cy = y - ry * dy; g.moveTo(cx + rx * f, cy); g.ellipse(cx, cy, Math.max(0.1, rx * f), Math.max(0.1, ry * f), 0, 0, TAU); } g.fill(); };
    camada(cores[1], 0.1, 0.2, 0.92);
    if (cores[2]) camada(cores[2], 0.26, 0.42, 0.58);
    g.restore();
  }

  // ---- a geometria comum: as serras pintam os picos, a vila sobe nos terraços do pico do meio, o raio cai no vão da esquerda
  // o perfil de uma coluna de pedra [cx, meia largura, topo, torto, forma]: forma ~2 é o alto redondo do granito (maior, o
  // topo mais chato; menor, mais pontudo)
  function colunaKumo([cx, hw, topo, torto, p = 2.2], x, base) {
    const t = (x - cx) / hw;
    if (Math.abs(t) >= 1) return Infinity;
    const u = Math.min(1, Math.abs(t + torto * (1 - t * t) * 0.5));
    return base - (base - topo) * Math.pow(Math.max(0, 1 - Math.pow(u, p)), 0.12 * p + 0.1);
  }
  function geoKumo(e) {
    const {H, k, vx0, vw} = e, R = sorteio(316);
    // o pico ocupa uns dois terços da janela e o cume fica a ~0,22 da altura: sobra céu dos dois lados (o do sol e o da
    // tempestade), como em volta da mesa de Konoha
    const hw = Math.min(vw * 0.34, H * 0.78), cx = vx0 + vw * 0.52, base = H * 0.9, X = d => cx + d * hw, Y = t => H * (0.9 - (0.9 - t) * 0.93);
    // o pico do meio: o corpo largo da montanha (três domos que se fundem) e, por cima dele, as agulhas: a parede da
    // esquerda (a da galeria), o cume um pouco à esquerda com a agulha do lado, a agulha fina, o ombro da direita e os
    // blocos que descem para o sol; cada agulha com um ombro mais baixo encostado (a silhueta em degraus)
    const colunas = [[0.02, 1.02, 0.54, 0, 1.35], [-0.24, 0.62, 0.31, 0.05, 1.5], [0.3, 0.52, 0.37, -0.05, 1.6],
      [-0.58, 0.19, 0.33, -0.25, 2.6], [-0.36, 0.12, 0.245, -0.1, 2], [-0.12, 0.25, 0.165, 0.05, 2.3], [0.08, 0.14, 0.225, 0.2, 2.2], [0.2, 0.055, 0.255, 0.1, 1.8],
      [0.37, 0.2, 0.31, -0.1, 2.4], [0.6, 0.16, 0.43, 0.15, 2.2], [0.8, 0.13, 0.55, 0, 2.2]].map(([d, l, t, torto, p]) => [X(d), l * hw, Y(t), torto, p]);
    for (const [x, l, t] of colunas.slice(3, 10)) { const s = R() > 0.5 ? 1 : -1; colunas.push([x + s * l * (0.5 + R() * 0.2), l * (0.42 + R() * 0.15), t + H * (0.03 + R() * 0.04), (R() - 0.5) * 0.4, 2 + R() * 0.6]); }
    const pico = x => Math.min(base, ...colunas.map(c => colunaKumo(c, x, base)));
    // o vão da esquerda, entre o penhasco de perto e o pico do meio: a nuvem de tempestade [x do meio, base, largura, altura]
    const borda = vx0 + H * 0.1, vao = X(-0.78) - borda;
    const tormenta = [borda + vao * 0.8, H * 0.42, H * 0.2, H * 0.14];
    // os pilares menores dos lados, mais longe (de topo um pouco mais chato que o das agulhas): grupos de dois ou três, mais
    // baixos para fora; no alto de alguns, uma ermida. O que cai embaixo do raio baixa: só a ponta dele some atrás da pedra
    const lados = [], ermidas = [], xr = tormenta[0] - tormenta[2] * 0.2, yr = tormenta[1] + tormenta[3] * 1.1 * 0.72;
    for (const s of [-1, 1]) {
      for (let x = X(s * 1.1), i = 0; s < 0 ? x > vx0 - H * 0.2 : x < vx0 + vw + H * 0.2; i++) {
        const l = H * (0.035 + R() * 0.025), t0 = H * (0.42 + R() * 0.07 + Math.min(i, 3) * 0.03), topo = s < 0 && Math.abs(x - xr) < l * 2.6 ? Math.max(t0, yr) : t0, grupo = [[x, l, topo, (R() - 0.5) * 0.2, 2.8 + R() * 0.8]];
        grupo.push([x - s * l * 1.5, l * (0.75 + R() * 0.3), topo + H * (0.05 + R() * 0.06), (R() - 0.5) * 0.3, 2.4 + R() * 0.8]);
        if (R() > 0.35) grupo.push([x + s * l * 1.6, l * (0.65 + R() * 0.3), topo + H * (0.09 + R() * 0.06), (R() - 0.5) * 0.3, 2.4 + R() * 0.8]);
        lados.push(grupo);
        const soGalho = x > vx0 + vw - 190 * Math.max(0.7, k) && topo < 120 * Math.max(0.7, k);   // (nem embaixo do galho)
        if (i % 2 === 0 && x > vx0 + H * 0.1 && x < vx0 + vw - H * 0.17 && !soGalho) ermidas.push([x, topo, l * 1.7]);   // (não atrás dos penhascos de perto)
        x += s * (l * 5 + H * (0.05 + R() * 0.1));
      }
    }
    // os terraços de cada fileira: [x0, x1, piso, altura do muro]
    const T = (a, b, y, m) => [X(a), X(b), H * y, H * m];
    const terracos = {
      fundo: [T(-0.2, 0.04, 0.385, 0.035), T(0.26, 0.44, 0.44, 0.035)],
      meio: [T(-0.32, -0.04, 0.6, 0.045), T(0.5, 0.72, 0.645, 0.045)],
      frente: [T(-0.74, -0.3, 0.805, 0.045), T(-0.24, 0.22, 0.78, 0.045), T(0.28, 0.72, 0.8, 0.045), T(0.78, 1.04, 0.825, 0.045)],
    };
    const cume = [colunas[5][0] + hw * 0.02, pico(colunas[5][0] + hw * 0.02)];
    const marcos = {galeria: [X(-0.78), X(-0.47), H * 0.52], templo: [X(0.27), H * 0.585, Math.min(hw * 0.42, 85 * k), H * 0.21], torre: [X(0.62), H * 0.645, H * 0.18], cume};
    // as escadarias: [x, y de baixo, y de cima, largura do lance, subida do lance]; lances iguais, e o de cima chega ao piso
    // do terraço (o do fundo em número ímpar, para acabar do lado de dentro dele); a do cume em quatro lances curtos
    const escadas = {
      meio: [[X(-0.14), H * 0.78, H * 0.6, hw * 0.1, H * 0.045], [X(0.1), H * 0.78, marcos.templo[1], hw * 0.08, (H * 0.78 - marcos.templo[1]) / 4]],
      fundo: [[X(-0.25), H * 0.6, H * 0.385, hw * 0.1, H * 0.215 / 5], [X(-0.08), H * 0.385, cume[1] + 3 * k, hw * 0.07, (H * 0.385 - cume[1] - 3 * k) / 4]],
    };
    return {cx, hw, base, colunas, pico, lados, ermidas: ermidas.filter(([x]) => Math.abs(x - tormenta[0]) > tormenta[2] * 0.8), terracos, marcos, escadas, tormenta};
  }

  // ---- céu, nuvens e o raio ----
  // o céu de altitude: o degradê, os raios largos do sol (os de Konoha), o céu que clareia em volta dele e o ar úmido no pé
  // (os de Suna); de noite, as estrelas e a lua
  function ceuKumo(g, e) {
    const {W, H, P, noite, sx, sy, sr} = e;
    const d = g.createLinearGradient(0, 0, 0, H * 0.72);
    d.addColorStop(0, P.ceu[0]); d.addColorStop(0.55, P.ceu[1]); d.addColorStop(1, P.ceu[2]);
    ret(g, 0, 0, W, H, d);
    if (noite) {   // no alto, mais estrelas
      const R = sorteio(79);
      for (let i = 0; i < Math.round(W / 9); i++) disco(g, R() * W, R() * H * 0.55, (0.35 + R() * R() * 1.2), `rgba(240,236,220,${n(0.2 + R() * 0.65)})`);
    } else {
      g.save(); g.translate(sx, sy);
      for (let i = 0; i < 7; i++) {
        const a = 0.6 + i * 0.36, l = H * 2.2, ab = 0.045 + (i % 3) * 0.022;
        const f = g.createLinearGradient(0, 0, Math.cos(a) * l, Math.sin(a) * l);
        f.addColorStop(0, `rgba(${P.halo},.28)`); f.addColorStop(0.6, `rgba(${P.halo},0)`);
        poli(g, [[0, 0], [Math.cos(a - ab) * l, Math.sin(a - ab) * l], [Math.cos(a + ab) * l, Math.sin(a + ab) * l]], f);
      }
      g.restore();
      const c = g.createRadialGradient(sx, sy, 0, sx, sy, H * 0.95);
      c.addColorStop(0, `rgba(${P.halo},.4)`); c.addColorStop(1, `rgba(${P.halo},0)`);
      ret(g, 0, 0, W, H, c);
    }
    const p = g.createLinearGradient(0, H * 0.3, 0, H * 0.66);
    p.addColorStop(0, alfa(P.ar, 0)); p.addColorStop(1, alfa(P.ar, noite ? 0.2 : 0.45));
    ret(g, 0, H * 0.3, W, H * 0.7, p);
    const rh = sr * (noite ? 5.5 : 6.5), h = g.createRadialGradient(sx, sy, 0, sx, sy, rh);
    h.addColorStop(0, `rgba(${P.halo},${noite ? 0.85 : 0.9})`); h.addColorStop(0.24, `rgba(${P.halo},.33)`); h.addColorStop(1, `rgba(${P.halo},0)`);
    disco(g, sx, sy, rh, h);
    disco(g, sx, sy, sr, P.astro);
    if (noite) { disco(g, sx - sr * 0.3, sy - sr * 0.15, sr * 0.2, "rgba(150,140,160,.22)"); disco(g, sx + sr * 0.26, sy + sr * 0.3, sr * 0.13, "rgba(150,140,160,.2)"); disco(g, sx + sr * 0.12, sy - sr * 0.42, sr * 0.09, "rgba(150,140,160,.18)"); }
  }
  // o raio: um só, fino e ramificado, descendo da barriga da nuvem em passos curtos e tortos; os galhos saem do tronco e se
  // apagam. O brilho largo e fraco por baixo, o fio claro por cima (discreto; de noite, sob o véu do topo, mais ainda). Cabe
  // em 6% da largura (aperta em volta do x de cima); devolve a caixa [x0, y0, x1, y1]
  function raioKumo(g, R, x, y, alt, P, k, noite, W) {
    const passo = Math.max(1.6, alt / 14), deriva = (R() - 0.5) * 0.3, tronco = [[x, y]];
    for (let px = x, py = y; py < y + alt;) { py += passo * (0.6 + R() * 0.8); px += passo * ((R() - 0.5) * 1.1 + deriva); tronco.push([px, Math.min(py, y + alt)]); }
    const galhos = [];
    for (let i = 0; i < 3; i++) {
      const j = 1 + Math.floor(R() * tronco.length * 0.55), lado = i % 2 ? -1 : 1, pts = [tronco[j]];
      let [qx, qy] = tronco[j];
      for (let s = 0, q = 4 - i + Math.floor(R() * 2); s < q; s++) { qy += passo * (0.5 + R() * 0.6); qx += lado * passo * (0.45 + R() * 0.6); pts.push([qx, qy]); }
      galhos.push(pts);
    }
    const xs = [...tronco, ...galhos.flat()].map(p => p[0]), cabe = Math.min(1, W * 0.06 / Math.max(1, Math.max(...xs) - Math.min(...xs)));
    const ap = l => l.map(([px, py]) => [x + (px - x) * cabe, py]), T = ap(tronco), Gs = galhos.map(ap);
    const brilho = noite ? 0.08 : 0.12, fio = noite ? 0.4 : 0.62;   // de noite, sob o véu do topo, mais apagado (não puxa o olho depois da lua)
    for (const p of Gs) traco(g, p, `rgba(${P.clarao},${brilho * 0.6})`, Math.max(1.1, 2 * k));
    traco(g, T, `rgba(${P.clarao},${brilho})`, Math.max(1.5, 2.8 * k));
    for (const p of Gs) traco(g, p, alfa(P.raio, fio * 0.75), Math.max(0.5, 0.55 * k));
    traco(g, T, alfa(P.raio, fio), Math.max(0.7, 0.95 * k));
    const todos = [...T, ...Gs.flat()];
    return [Math.min(...todos.map(p => p[0])), y, Math.max(...todos.map(p => p[0])), Math.max(...todos.map(p => p[1]))];
  }
  // a nuvem de tempestade ao longe (o cumulonimbo): a base larga de montes, a torre encaroçada em couve-flor que estreita
  // para cima e o alto achatado que o vento de cima puxa para um lado só (a bigorna nascendo, para a direita, em cunha);
  // em cel (a silhueta na sombra, o corpo em montes e a luz numa beira fina do lado do sol), a barriga escura e chata, e
  // apagada pelo ar (está longe). Embaixo, a cortina de chuva inclinada; o raio desce por ela e o clarão dele acende a
  // barriga. `x` o meio da nuvem, `y` a base, `w` a largura, `h` a altura; devolve a caixa do raio
  function tormentaKumo(g, e, R, x, y, w, h) {
    const {P, dpr, k, noite} = e, T = P.tormenta, folga = h * 0.3, chuva = h * 1.1, cw = w + folga * 2, ch = h + folga * 2 + chuva;
    const ox = x - w / 2 - folga, oy = y - h - folga, c = document.createElement("canvas");
    c.width = Math.ceil(cw * dpr); c.height = Math.ceil(ch * dpr);
    const o = c.getContext("2d"); o.scale(dpr, dpr);
    const base = h + folga, x0 = folga, montes = [];
    for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9, corpo = Math.sin(Math.PI * t) ** 0.7, r = h * (0.1 + 0.12 * corpo * (0.7 + R() * 0.6)); montes.push([x0 + w * (0.04 + t * 0.78), base - r * (0.6 + R() * 0.25), r]); }
    for (let i = 0; i < 11; i++) { const t = R(), sobe = 0.22 + 0.5 * (i / 10) + R() * 0.06, larg = 0.5 - 0.22 * (i / 10); montes.push([x0 + w * (0.42 - larg / 2 + t * larg), base - h * sobe, h * (0.13 + R() * 0.07)]); }
    const big = [[0.42, 0.79, 0.2, 0.1], [0.58, 0.84, 0.17, 0.075], [0.73, 0.87, 0.13, 0.05], [0.84, 0.885, 0.08, 0.03]].map(([bx, by, rx, ry]) => [x0 + w * bx, base - h * by, w * rx, h * ry]);
    // a luz: a silhueta inteira na cor da luz e, por cima, a mesma silhueta puxada para longe do sol, na sombra; a luz fica
    // só na beira de cima (e um pouco da direita), uma faixa fina e contínua que segue os montes, sem bolinhas soltas por
    // dentro. O corpo em montes vai deslocado com a sombra (fica dentro dela; a beira da sombra embaixo à esquerda de cada um)
    const forma = (dx, dy) => {
      const p = new Path2D();
      for (const [mx, my, r] of montes) { p.moveTo(mx + dx + r, my + dy); p.arc(mx + dx, my + dy, r, 0, TAU); }
      for (const [bx, by, rx, ry] of big) { p.moveTo(bx + dx + rx * Math.cos(0.03), by + dy - rx * Math.sin(0.03)); p.ellipse(bx + dx, by + dy, rx, ry, -0.03, 0, TAU); }
      p.rect(x0 + w * 0.05 + dx, base - h * 0.14 + dy, w * 0.74, h * 0.14);
      return p;
    };
    const dl = h * 0.065, longe = forma(-dl * 0.45, dl * 0.9);
    o.save(); o.beginPath(); o.rect(0, 0, cw, base); o.clip();   // a base chata
    o.fillStyle = T[2]; o.fill(forma(0, 0));
    o.globalCompositeOperation = "source-atop";
    o.fillStyle = T[0]; o.fill(longe);
    o.fillStyle = T[1]; o.beginPath();
    for (const [mx, my, r] of montes) { const cx = mx - dl * 0.45 + r * 0.05, cy = my + dl * 0.9 - r * 0.1; o.moveTo(cx + r * 0.9, cy); o.arc(cx, cy, r * 0.9, 0, TAU); }
    for (const [bx, by, rx, ry] of big) { const cx = bx - dl * 0.45 + rx * 0.03, cy = by + dl * 0.9 - ry * 0.2; o.moveTo(cx + rx * 0.95 * Math.cos(0.03), cy - rx * 0.95 * Math.sin(0.03)); o.ellipse(cx, cy, rx * 0.95, ry * 0.78, -0.03, 0, TAU); }
    o.fill();
    const b = o.createLinearGradient(0, base - h * 0.45, 0, base);
    b.addColorStop(0, alfa(T[0], 0)); b.addColorStop(1, alfa(T[0], 0.95));
    ret(o, 0, base - h * 0.45, cw, h * 0.45, b);
    const xr = x0 + w * 0.3, cl = o.createRadialGradient(xr, base - h * 0.1, 0, xr, base - h * 0.1, h * 0.45);
    cl.addColorStop(0, `rgba(${P.clarao},${noite ? 0.5 : 0.34})`); cl.addColorStop(1, `rgba(${P.clarao},0)`);
    ret(o, 0, 0, cw, base, cl);
    o.restore();
    // a cortina de chuva, inclinada para a esquerda: o degradê sai do meio da barriga e some para baixo e para os dois lados
    // (a elipse de um degradê radial, deitada na inclinação da chuva); o raio aparece contra ela
    const lc = chuva * 0.95, l = [], a = noite ? 0.6 : 0.5;
    o.save(); o.translate(x0 + w * 0.43, base - 1); o.transform(1, 0, -0.13 * w / lc, 1, 0, 0); o.scale(w * 0.4 / lc, 1);
    const v = o.createRadialGradient(0, 0, 0, 0, 0, lc);
    v.addColorStop(0, alfa(T[0], a)); v.addColorStop(0.4, alfa(T[0], a * 0.86)); v.addColorStop(1, alfa(T[0], 0));
    o.fillStyle = v; o.fillRect(-lc, 0, lc * 2, lc + 1);
    o.restore();
    for (let i = 0; i < 9; i++) { const t = 0.14 + R() * 0.56; l.push([x0 + w * t, base, x0 + w * (t - 0.07), base + chuva * (0.5 + R() * 0.4)]); }
    riscosKumo(o, l, alfa(T[0], 0.22), Math.max(0.5, 0.8 * k));
    o.globalCompositeOperation = "source-atop"; ret(o, 0, 0, cw, ch, alfa(P.ar, noite ? 0.1 : 0.22)); o.globalCompositeOperation = "source-over";
    g.drawImage(c, ox, oy, cw, ch);
    return raioKumo(g, R, ox + xr, y - 1.5 * k, chuva, P, k, noite, e.W);
  }
  // a vila da nuvem tem mais nuvem que Konoha: o banco de cúmulos atrás do ombro direito do pico, que pega o sol (no cel
  // mais marcado do P.cumulo), os do horizonte, um pequeno no alto e, ao longe à esquerda, a tempestade com o raio; os
  // fiapos altos, de pincel quase seco
  function nuvensKumo(g, e) {
    const {H, P, k, vx0, vw, dpr, noite} = e, R = sorteio(46), G = geoKumo(e), f = noite ? 0.8 : 0.95, Pc = {...P, nuvem: P.cumulo};
    for (const [fx, fy, fw, fh] of [[0.56, 0.575, 0.17, 0.13], [0.66, 0.56, 0.14, 0.19], [0.75, 0.58, 0.15, 0.12]]) nuvem(g, R, vx0 + vw * fx, H * fy, vw * fw, H * fh, Pc, dpr, f);
    // o de trás do pico (nas telas largas, só um pedaço sai da borda da pedra): a sombra e a luz perto do tom do corpo, para
    // os montes não virarem esferas claras soltas
    nuvem(g, R, vx0 + vw * 0.3, H * 0.52, vw * 0.2, H * 0.12, {...P, nuvem: [mistura(P.cumulo[0], P.cumulo[1], 0.45), P.cumulo[1], mistura(P.cumulo[1], P.cumulo[2], 0.3)]}, dpr, f * 0.85);
    nuvem(g, R, vx0 + vw * 1.0, H * 0.55, vw * 0.26, H * 0.18, Pc, dpr, f * 0.9);
    nuvem(g, R, vx0 + vw * 0.56, H * 0.12, vw * 0.1, H * 0.05, P, dpr, f * 0.7);
    const [tx, ty, tw, th] = G.tormenta;
    e.pontos.raio = tormentaKumo(g, e, R, tx, ty, tw, th).map(n);
    for (const [fx, fy, l] of [[0.5, 0.08, 0.13], [0.6, 0.13, 0.2], [0.92, 0.06, 0.15], [1.08, 0.11, 0.2], [0.3, 0.05, 0.09]])
      for (let i = 0; i < 4; i++) elipse(g, vx0 + vw * fx + i * 22 * k, H * fy + i * 3.4 * k, vw * l * (0.5 - i * 0.08), (2.2 - i * 0.4) * k, -0.025, alfa(P.nuvem[2], (noite ? 0.34 : 0.46) - i * 0.08));
  }

  // ---- a pedra, os pinheiros e o mar de nuvens ----
  // as colunas de pedra coladas umas nas outras (o granito de Huangshan), pintadas como blocos: a silhueta lascada em retas;
  // a face em fileiras de blocos desencontrados, e o valor de cada bloco vem de onde ele fica no domo (à direita do eixo, a
  // luz quente com a quina de cima mais clara; perto da borda esquerda, a sombra fria; no meio, o tom da pedra). As juntas
  // deitadas acompanham o alto redondo perto do cume e se endireitam embaixo. No alto, o crescente da sombra; onde uma
  // coluna encosta na outra, a fenda escura; uma fenda torta desce a face (a beira clara do lado do sol) e a água escorre.
  // Devolve os trechos do alto de cada coluna e as saliências (para os pinheiros). `vila` = [x0, y0, x1, y1] de cada terraço
  // com as casas: ali o bloco claro desce um tom, ganha a faceta de sombra embaixo à esquerda e as juntas mais fortes (a
  // pedra não se confunde com as paredes caiadas e de ocre)
  function granitoKumo(o, R, colunas, base, P, k, vila = null) {
    const x0 = Math.min(...colunas.map(c => c[0] - c[1])), x1 = Math.max(...colunas.map(c => c[0] + c[1])), perfil = [], de = [], passo = Math.max(1.5, 2 * k);
    for (let x = x0; x < x1 + passo; x += passo) {
      const xx = Math.min(x, x1 - 0.01);
      let m = base, d = -1;
      colunas.forEach((c, j) => { const y = colunaKumo(c, xx, base); if (y < m) { m = y; d = j; } });
      perfil.push([xx, m]); de.push(d);
    }
    for (let i0 = 0, y0 = perfil[0][1]; i0 < perfil.length - 1;) {   // a silhueta lascada
      const i1 = Math.min(perfil.length - 1, i0 + Math.max(2, Math.round((5 + R() * 7) * k / passo))), y1 = Math.min(base, perfil[i1][1] + (i1 < perfil.length - 1 ? (R() - 0.5) * 1.6 * k : 0));
      for (let m = i0 + 1; m < i1; m++) perfil[m][1] = y0 + (y1 - y0) * (m - i0) / (i1 - i0);
      perfil[i1][1] = y1; i0 = i1; y0 = y1;
    }
    const forma = [...perfil, [x1, base + 4], [x0, base + 4]], em = x => perfil[Math.max(0, Math.min(perfil.length - 1, Math.round((x - x0) / passo)))][1];
    // perto da vila, o bloco claro com dois cantos opostos lascados (o de cima de um lado e o de baixo do outro): pedra
    // cortada, não parede de casa. Sorteio à parte (`Rc`), para o resto da pedra sair igual
    const Rc = sorteio(Math.round(x0 * 13 + base * 7) >>> 0);
    const lasca = ([[ax, ay], [bx, by], [cx, cy], [dx, dy]]) => {
      const lw = bx - ax, c1 = Math.max(0, Math.min(lw * 0.3, (cy - by) * 0.45, (1.8 + Rc() * 2.6) * k)), c2 = Math.max(0, Math.min(lw * 0.25, (cy - by) * 0.35, (1.2 + Rc() * 2) * k)), f = c1 * 1.3 / lw;
      return Rc() < 0.55 ? [[ax, ay + c1], [ax + c1 * 1.3, ay + (by - ay) * f], [bx, by], [cx, cy - c2], [cx - c2 * 1.3, cy], [dx, dy], c1 * 1.3, 0]
        : [[ax, ay], [bx - c1 * 1.3, by - (by - ay) * f], [bx, by + c1], [cx, cy], [dx + c2 * 1.3, dy], [dx, dy - c2], 0, c1 * 1.3];
    };
    poli(o, forma, P.rocha[1]);
    o.save(); caminho(o, forma); o.clip();
    const trechos = [], saliencias = [], juntas = [], juntasV = [], quinas = [], fendas = [], labios = [], manchas = [];
    const naVila = (x, y) => !!vila && vila.some(([a, b, c, d]) => x > a && x < c && y > b && y < d), luzV = mistura(P.rocha[0], P.rocha[1], 0.14);
    for (let i = 0, ini = 0; i <= perfil.length; i++) if (i === perfil.length || de[i] !== de[ini]) { if (de[ini] >= 0 && i - ini > 2) trechos.push([perfil.slice(ini, i), colunas[de[ini]]]); ini = i; }
    for (const [t, col] of trechos) {
      const xa = t[0][0], xb = t[t.length - 1][0], lw = xb - xa, cc = col[0], ch = col[1];
      let iTopo = 0; t.forEach((p, i) => { if (p[1] < t[iTopo][1]) iTopo = i; });
      const alto = t[iTopo][1], fundo = base - alto;
      const curva = (x, y) => y + (em(x) - alto) * Math.max(0, 1 - (y - alto) / (fundo * 0.4)) * 0.9;
      // o capacete do alto: a luz à direita do eixo
      const xc = Math.max(xa, cc - ch * 0.05), cima = t.filter(p => p[0] >= xc);
      let ya = alto + (5 + R() * 7) * k;
      if (cima.length > 1) poli(o, [...cima, [xb + 1, curva(xb, ya)], [xc, curva(xc, ya)]], P.rocha[0]);
      // os blocos: mais largos e com menos juntas que um muro (a pedra lê pelas massas de luz e de sombra, não pelas linhas)
      // os blocos de cada valor num caminho só por trecho (não se sobrepõem: o mesmo desenho, com menos pinturas)
      const luz = new Path2D(), escuro = new Path2D(), leve = new Path2D(), claros = new Path2D(), facetas = new Path2D();
      const quad = (p, q) => { p.moveTo(q[0][0], q[0][1]); p.lineTo(q[1][0], q[1][1]); p.lineTo(q[2][0], q[2][1]); p.lineTo(q[3][0], q[3][1]); p.closePath(); };
      for (let j = 0; ya < base; j++) {
        const yb = Math.min(base + 6, ya + (10 + R() * 14) * k * (1 + j * 0.22));
        for (let ba = xa - R() * 14 * k; ba < xb;) {
          const bb = Math.min(xb + 1, ba + (15 + R() * 24) * k * (1 + j * 0.08)), u = ((ba + bb) / 2 - cc) / ch + (R() - 0.5) * 0.34;
          const q = [[ba, curva(ba, ya)], [bb, curva(bb, ya)], [bb, curva(bb, yb)], [ba, curva(ba, yb)]], nv = naVila((ba + bb) / 2, (q[0][1] + q[3][1]) / 2), jt = nv ? juntasV : juntas;
          if (u > -0.06) {
            const l = nv ? lasca(q) : q, ea = l[6] || 0, eb = l[7] || 0;
            if (nv) { claros.moveTo(l[0][0], l[0][1]); for (let m = 1; m < 6; m++) claros.lineTo(l[m][0], l[m][1]); claros.closePath(); }
            else quad(luz, q);
            if (nv) { const h = q[3][1] - q[0][1]; facetas.moveTo(ba, q[3][1]); facetas.lineTo(ba, q[0][1] + h * 0.42); facetas.lineTo(ba + (bb - ba) * 0.3, q[3][1] - h * 0.3); facetas.lineTo(ba + (bb - ba) * 0.62, q[3][1]); facetas.closePath(); }
            if (R() < 0.7) quinas.push([ba + Math.max(1.2 * k, ea), q[0][1] + 1.1 * k + (q[1][1] - q[0][1]) * ea / (bb - ba), bb - Math.max(0.8 * k, eb), q[1][1] + 1.1 * k - (q[1][1] - q[0][1]) * eb / (bb - ba)]);
            if (ya < base - 8 * k && ya > em((ba + bb) / 2) + 4 * k && bb - ba > 8 * k) saliencias.push([(ba + bb) / 2, q[0][1]]);
          } else if (u < -0.6) quad(escuro, q);
          else if (R() < 0.18) quad(leve, q);
          if (ba > xa + 2 * k && R() < 0.7) jt.push([ba, q[0][1], ba + (R() - 0.5) * 1.2 * k, q[3][1]]);
          if (R() < 0.45) jt.push([ba, q[3][1], bb, q[2][1]]);
          ba = bb;
        }
        ya = yb;
      }
      o.fillStyle = P.rocha[0]; o.fill(luz); o.fillStyle = alfa(P.rocha[2], 0.42); o.fill(escuro); o.fillStyle = alfa(P.rocha[2], 0.14); o.fill(leve);
      if (vila) { o.fillStyle = luzV; o.fill(claros); o.fillStyle = alfa(P.rocha[1], 0.34); o.fill(facetas); }
      // o crescente da sombra no flanco esquerdo do alto e a fenda escura do encontro com a vizinha
      const s = Math.max(2.5 * k, lw * 0.11);
      poli(o, [...t.slice(0, iTopo + 1), ...t.slice(0, iTopo + 1).reverse().map(([x, y], i) => [x + s * (0.2 + 0.8 * Math.min(1, i / (iTopo + 1) * 2.2)), y + s * 0.6])], alfa(P.rocha[2], 0.75));
      const ys0 = t[0][1], fim = Math.min(base + 4, ys0 + (base - ys0) * (0.28 + R() * 0.3));
      poli(o, [[xa - 0.5 * k, ys0], [xa + s * 0.9, ys0 + 3 * k], [xa + s * 0.4, (ys0 + fim) / 2], [xa + s * 0.15, fim], [xa - s * 0.3, fim]], alfa(P.rocha[2], 0.85));
      // uma fenda torta descendo pela face
      if (lw > 22 * k) { let x = xa + lw * (0.3 + R() * 0.55), y = em(x) + (6 + R() * 14) * k; const y1 = Math.min(base, y + fundo * (0.3 + R() * 0.4));
        while (y < y1) { const nx = x + (R() - 0.5) * 3 * k, ny = Math.min(y1, y + (8 + R() * 10) * k); fendas.push([x, y, nx, ny]); if (R() < 0.6) labios.push([x - 1.1 * k, y + 1.5 * k, nx - 1.1 * k, ny - 1 * k]); x = nx; y = ny; } }
      { const x = xa + lw * (0.15 + R() * 0.7), y = em(x) + fundo * (0.08 + R() * 0.35); manchas.push([x, y, x + (R() - 0.5) * 2 * k, y + fundo * (0.12 + R() * 0.3)]); }
    }
    riscosKumo(o, manchas, alfa(P.rocha[2], 0.1), 2.6 * k);
    riscosKumo(o, juntas, alfa(P.rocha[2], 0.38), Math.max(0.6, 0.9 * k));
    riscosKumo(o, juntasV, alfa(P.rocha[2], 0.55), Math.max(0.7, 1.05 * k));
    riscosKumo(o, quinas, alfa(P.rocha[3], 0.6), Math.max(0.6, 1 * k));
    riscosKumo(o, fendas, alfa(P.rocha[2], 0.65), Math.max(0.6, 1 * k));
    riscosKumo(o, labios, alfa(P.rocha[3], 0.55), Math.max(0.5, 0.8 * k));
    o.restore();
    // o brilho da borda do alto, do cume para a direita
    for (const [t] of trechos) {
      let iTopo = 0; t.forEach((p, i) => { if (p[1] < t[iTopo][1]) iTopo = i; });
      const fim = Math.max(iTopo + 2, Math.round(t.length * 0.9));
      if (fim - iTopo > 2) traco(o, t.slice(Math.max(0, iTopo - 2), fim).map(([x, y]) => [x - 0.5 * k, y + 1.1 * k]), alfa(P.rocha[3], 0.85), Math.max(0.6, 1.3 * k));
    }
    trechos.saliencias = saliencias;
    return trechos;
  }
  // o pinheiro de escarpa (Huangshan): o tronco torto saindo da fenda e a copa em pratos chatos nas pontas dos galhos
  // deitados, em três valores (a massa escura embaixo, o tom do meio em montinhos e a luz no alto à direita); de longe, só
  // o tufo baixo de dois pratos (sem o tronco comprido, que de longe vira alfinete)
  function pinheiroKumo(g, R, x, y, h, cores, tronco, k, lado = 1) {
    if (h < 13 * k) {
      const a = [x + lado * h * 0.16, y - h * 0.42], b = [x + lado * h * 0.05, y - h * 0.68];
      traco(g, [[x, y], a], tronco[0], Math.max(0.6, h * 0.09));
      elipse(g, a[0], a[1], h * 0.5, h * 0.19, 0, cores[0]); elipse(g, b[0], b[1], h * 0.36, h * 0.16, 0, cores[0]);
      elipse(g, a[0] + h * 0.08, a[1] - h * 0.06, h * 0.36, h * 0.11, 0, cores[1]); elipse(g, b[0] + h * 0.07, b[1] - h * 0.05, h * 0.25, h * 0.09, 0, cores[1]);
      elipse(g, b[0] + h * 0.13, b[1] - h * 0.08, h * 0.11, h * 0.055, 0, cores[2]);
      return;
    }
    const larg = Math.max(0.6, h * 0.045), c1 = [x + lado * h * 0.28, y - h * 0.38], fim = [x + lado * h * (0.14 + R() * 0.2), y - h], esp = [];
    for (let i = 0; i <= 6; i++) { const t = i / 6, u = 1 - t; esp.push([u * u * x + 2 * u * t * c1[0] + t * t * fim[0], u * u * y + 2 * u * t * c1[1] + t * t * fim[1], larg * (1 - t * 0.6)]); }
    poli(g, [...esp.map(([px, py, l]) => [px - l, py]), ...esp.slice().reverse().map(([px, py, l]) => [px + l, py])], tronco[0]);
    if (h > 16 * k) traco(g, esp.map(([px, py, l]) => [px + l * 0.45, py]), tronco[1], Math.max(0.5, larg * 0.4));
    const pratos = [[fim[0], fim[1], h * 0.24, h * 0.08]], q = h > 22 * k ? 4 : 2;
    for (let i = 0; i < q; i++) {
      const [px, py] = esp[2 + Math.floor(i * 3.4 / q)], s = i % 2 ? -lado : lado, l = h * (0.34 - i * 0.04) * (0.8 + R() * 0.4) * (s === lado ? 1 : 0.65);
      const fx = px + s * l, fy = py - h * (0.02 + R() * 0.06);
      traco(g, [[px, py], [px + s * l * 0.5, fy + h * 0.035], [fx, fy]], tronco[0], Math.max(0.5, larg * 0.55));
      pratos.push([fx, fy, h * (0.15 + R() * 0.08), h * (0.055 + R() * 0.025)]);
    }
    for (const [px, py, rx, ry] of pratos) elipse(g, px, py, rx, ry, 0, cores[0]);
    for (const [px, py, rx, ry] of pratos) for (let j = -1; j <= 1; j++) elipse(g, px + rx * (j * 0.44 + 0.06), py - ry * (0.3 + (j === 0 ? 0.15 : 0)), rx * 0.42, ry * 0.62, 0, cores[1]);
    for (const [px, py, rx, ry] of pratos) elipse(g, px + rx * 0.32, py - ry * 0.55, rx * 0.34, ry * 0.4, 0, cores[2]);
  }
  // o pinheiro grande da beira do penhasco, visto de perto: o tronco sobe um pouco e se deita para o vão (`lado`), com um
  // ramo que sobe; a copa em pratos chatos e largos abertos de lado, cada um no cel (a massa escura, o tom do meio puxado
  // para o sol e a luz no alto à direita), com as agulhas penduradas embaixo
  function pinheiroLadoKumo(g, R, x, y, h, lado, P, k, cores = P.mata) {
    const L = lado, t0 = [x, y], t1 = [x + L * h * 0.08, y - h * 0.3], t2 = [x + L * h * 0.16, y - h * 0.5], t3 = [x + L * h * 0.7, y - h * 0.56];
    const u0 = bez(t0, t1, t2, t3, 0.45), u1 = [u0[0] - L * h * 0.08, u0[1] - h * 0.22], u2 = [x + L * h * 0.12, y - h * 0.9];
    const esp = Math.max(1.2, h * 0.085);
    const ramo = (a, b, c, d, l) => { g.strokeStyle = P.tronco[0]; g.lineWidth = l; g.lineCap = "round"; g.beginPath(); g.moveTo(...a); g.bezierCurveTo(...b, ...c, ...d); g.stroke();
      g.strokeStyle = alfa(P.tronco[1], 0.85); g.lineWidth = l * 0.34; g.beginPath(); g.moveTo(a[0] + l * 0.2, a[1]); g.bezierCurveTo(b[0] + l * 0.2, b[1] - l * 0.2, c[0] + l * 0.1, c[1] - l * 0.3, d[0], d[1] - l * 0.3); g.stroke(); };
    ramo(t0, t1, t2, t3, esp);
    ramo(u0, [u0[0] - L * h * 0.02, u0[1] - h * 0.1], u1, u2, esp * 0.6);
    const m = bez(t0, t1, t2, t3, 0.78);
    for (const [cx, cy, rx] of [[t3[0] + L * h * 0.04, t3[1] - h * 0.04, h * 0.3], [m[0], m[1] - h * 0.07, h * 0.2], [u2[0], u2[1], h * 0.26], [u1[0] + L * h * 0.04, u1[1] + h * 0.02, h * 0.16]]) {
      const ry = rx * 0.3, formas = [[cx, cy, rx * 0.8, ry]];
      for (let i = 0; i < 5; i++) formas.push([cx + (i / 4 - 0.5) * rx * 1.3 + (R() - 0.5) * rx * 0.2, cy + (R() - 0.2) * ry * 0.6, rx * (0.3 + R() * 0.18), ry * (0.7 + R() * 0.35)]);
      celKumo(g, formas, cores);
      const agulhas = [];
      for (let i = 0; i < 8; i++) { const ax = cx - rx * 0.8 + R() * rx * 1.6; agulhas.push([ax, cy + ry * 0.5, ax + (R() - 0.5) * 1.6 * k, cy + ry * (0.85 + R() * 0.25)]); }
      riscosKumo(g, agulhas, cores[0], Math.max(0.6, 0.9 * k));
      for (let i = 0; i < 3; i++) elipse(g, cx + rx * (0.05 + R() * 0.5), cy - ry * (0.35 + R() * 0.3), rx * 0.1, ry * 0.26, 0, cores[3]);
    }
  }
  // os pinheiros no alto de cada coluna e um ou outro numa saliência da face. `livre` = [x, meia largura]: o trecho do alto
  // onde fica o pavilhão do cume; o pinheiro que cairia nele desce pela borda da pedra para o lado (o mesmo sorteio)
  function pinhosKumo(o, R, trechos, cores, tronco, k, dens = 1, livre = null) {
    const fora = (t, x, y, dy) => {
      if (!livre || Math.abs(x - livre[0]) >= livre[1]) return [x, y + dy];
      const s = x < livre[0] ? -1 : 1, alvo = livre[0] + s * livre[1];
      let i = t.findIndex(p => s > 0 ? p[0] >= alvo : p[0] > alvo) - (s > 0 ? 0 : 1);
      if (i < 0 || i >= t.length) i = s > 0 ? t.length - 1 : 0;
      return [t[i][0], t[i][1] + dy];
    };
    for (const [t] of trechos) {
      if (t.length < 5) continue;
      let iTopo = 0; t.forEach((p, i) => { if (p[1] < t[iTopo][1]) iTopo = i; });
      const [x, y] = t[iTopo], lw = t[t.length - 1][0] - t[0][0];
      if (R() < 0.85 * dens) { const [px, py] = fora(t, x + (R() - 0.3) * lw * 0.3, y, 2 * k); pinheiroKumo(o, R, px, py, (9 + R() * 9) * k, cores, tronco, k, R() > 0.4 ? 1 : -1); }
      if (R() < 0.4 * dens) { const i = Math.max(0, iTopo - 1 - Math.floor(R() * iTopo * 0.6)), [px, py] = fora(t, t[i][0], t[i][1], 2.5 * k); pinheiroKumo(o, R, px, py, (7 + R() * 5) * k, cores, tronco, k, -1); }
    }
    // nas saliências da face (a quina de cima de um bloco), poucos, saindo da fenda para o lado do sol
    for (const [x, y] of trechos.saliencias || []) if (R() < 0.08 * dens) pinheiroKumo(o, R, x, y + 1.5 * k, (6 + R() * 7) * k, cores, tronco, k, R() > 0.3 ? 1 : -1);
  }
  // o mar de nuvens (yúnhǎi): fileiras de montes miúdos e colados, numa linha que ondula (uns trechos sobem); cada fileira
  // em cel como o nuvem() (a silhueta na cor da sombra e, por dentro dela, o corpo e a luz puxados para o sol) e a da
  // frente cobre o pé da de trás; `relevo(x)` ergue o mar em morros (os cúmulos que sobem dele). cores = [sombra, corpo,
  // luz]; `sol` = [x, raio]: a luz dos montes só forte do lado do sol, sumindo para longe dele
  function marKumo(g, R, x0, x1, y, r, fileiras, cores, fundo, relevo = null, sol = null) {
    for (let f = 0; f < fileiras; f++) {
      const rr = r * (1 + f * 0.6), yy = y + f * r * 1.6, fase = R() * 6, onda = rr * (1.4 + R() * 1), montes = [];
      for (let x = x0 - rr; x < x1 + rr; x += rr * (0.42 + R() * 0.4)) {
        const sobe = Math.pow(Math.max(0, Math.sin(x / (rr * 6) + fase)), 1.5) * onda + (relevo ? relevo(x) / (1 + f) : 0), mr = rr * (0.4 + R() * 0.5) * (1 + Math.min(1.2, sobe / onda * 0.5));
        montes.push([x, yy - sobe - mr * 0.2 + R() * rr * 0.25, mr]);
      }
      const p = new Path2D();
      for (const [mx, my, mr] of montes) { p.moveTo(mx + mr, my); p.arc(mx, my, mr, 0, TAU); if (my < yy) p.rect(mx - mr * 0.92, my, mr * 1.84, yy - my + 1); }
      p.rect(x0 - rr * 2, yy, x1 - x0 + rr * 4, fundo - yy);
      g.fillStyle = cores[0]; g.fill(p);
      g.save(); g.clip(p);
      g.fillStyle = cores[1]; g.beginPath();
      for (const [mx, my, mr] of montes) { g.moveTo(mx + mr, my - mr * 0.2); g.arc(mx + mr * 0.12, my - mr * 0.2, mr * 0.88, 0, TAU); }
      g.fill();
      if (sol) { const s = g.createRadialGradient(sol[0], yy, 0, sol[0], yy, sol[1]); s.addColorStop(0, alfa(cores[2], 1)); s.addColorStop(1, alfa(cores[2], 0.2)); g.fillStyle = s; }
      else g.fillStyle = cores[2];
      g.beginPath();
      for (const [mx, my, mr] of montes) { g.moveTo(mx + mr * 0.82, my - mr * 0.42); g.arc(mx + mr * 0.3, my - mr * 0.42, mr * 0.52, 0, TAU); }
      g.fill();
      g.restore();
    }
  }
  // o fiapo de nuvem que passa pela face do pico (o véu baixo e comprido, como os fiapos altos e a neb, só que num trecho):
  // faixas deitadas umas sobre as outras, a de baixo na sombra e as de cima na luz, cada uma mais curta e puxada para o
  // sol, as pontas sumindo no ar (o degradê de um lado ao outro). Nada de fundo reto
  function fiapoKumo(g, x, y, l, r, cores, a = 1) {
    const tinta = (cor, f, i0, i1) => { const d = g.createLinearGradient(i0, 0, i1, 0); d.addColorStop(0, alfa(cor, 0)); d.addColorStop(0.35, alfa(cor, f)); d.addColorStop(0.65, alfa(cor, f)); d.addColorStop(1, alfa(cor, 0)); return d; };
    elipse(g, x + l * 0.03, y + r * 0.55, l * 0.48, r * 0.6, -0.012, tinta(cores[0], a * 0.4, x - l / 2, x + l / 2));
    for (let i = 0; i < 3; i++) { const li = l * (1 - i * 0.2), xi = x + i * l * 0.05; elipse(g, xi, y - i * r * 0.38, li * 0.5, r * (1 - i * 0.26), -0.012, tinta(cores[i ? 2 : 1], a * (1 - i * 0.2), xi - li / 2, xi + li / 2)); }
  }
  // uma camada de pedra pintada à parte para receber o ar (como a mesa() de Konoha e a camada() de Suna): os grupos de
  // colunas, os pinheiros e o que mais estiver nela (`extra`) e, por cima, o véu do ar, mais forte no pé; `pe` = [cor, y]:
  // o pé chega à cor do mar de nuvens em y (os pilares saem do mar, não pousam nele)
  function camadaKumo(g, e, grupos, base, forcaAr, sem, extra, brilho = 0, pe = null, livre = null, vila = null) {
    const {W, H, P, k, dpr} = e, r = sorteio(sem), c = document.createElement("canvas");
    c.width = Math.ceil(W * dpr); c.height = Math.ceil(H * dpr);
    const o = c.getContext("2d"); o.scale(dpr, dpr);
    for (const colunas of grupos) pinhosKumo(o, r, granitoKumo(o, r, colunas, base, P, k, vila), P.mataL, P.tronco, k, 1, livre);
    if (extra) extra(o, r);
    o.globalCompositeOperation = "source-atop";
    const y0 = Math.min(...grupos.flat().map(l => l[2])), ar = o.createLinearGradient(0, y0, 0, pe ? pe[1] : base);
    ar.addColorStop(0, alfa(P.ar, forcaAr * 0.55));
    if (pe) { ar.addColorStop(0.6, alfa(P.ar, Math.min(0.9, forcaAr * 1.6))); ar.addColorStop(1, alfa(pe[0], 0.92)); }
    else ar.addColorStop(1, alfa(P.ar, Math.min(0.92, forcaAr * 2.1)));
    ret(o, 0, 0, W, H, ar);
    if (brilho) { const {sx, sy} = e, b = o.createRadialGradient(sx, sy, 0, sx, sy, Math.max(W, H) * 0.85); b.addColorStop(0, `rgba(${P.halo},${brilho})`); b.addColorStop(1, `rgba(${P.halo},0)`); ret(o, 0, 0, W, H, b); }
    g.drawImage(c, 0, 0, W, H);
  }
  // as serras, do mais longe para o mais perto: o horizonte, o mar de nuvens, os pilares dos lados, o mar do meio e o pico
  // com os fiapos de nuvem
  function serrasKumo(g, e) {
    const {W, H, P, k, sx} = e, R = sorteio(315), G = geoKumo(e), X = d => G.cx + d * G.hw;
    const neb = (y, a, op) => { const d = g.createLinearGradient(0, y, 0, y + a); d.addColorStop(0, alfa(P.ceu[2], 0)); d.addColorStop(0.55, alfa(P.ceu[2], op)); d.addColorStop(1, alfa(P.ceu[2], 0)); ret(g, 0, y, W, a, d); };
    // longe: os picos no horizonte em dois tons (o de trás mais apagado), pilares de topo irregular com os tufos dos
    // pinheiros e uns domos largos no meio; a face da direita um nada mais clara
    for (const [cor, y0, a0, a1, esc] of [[mistura(P.longe[0], P.ceu[2], 0.5), H * 0.56, 0.07, 0.12, 0.85], [mistura(P.longe[0], P.ceu[2], 0.15), H * 0.6, 0.04, 0.1, 1]]) {
      const pts = [[-60, H], [-60, y0]], luz = [];
      for (let x = -50 - R() * 20; x < W + 50;) {
        const domo = R() < 0.45, l = (domo ? 30 + R() * 46 : 8 + R() * 12) * k * esc, t = y0 - H * (domo ? a0 * 0.7 + R() * 0.035 : a0 + R() * (a1 - a0));
        const b = l * (domo ? 0.22 : 0.12), tt = [];
        for (let i = 0, q = domo ? 9 : 6; i <= q; i++) { const u = i / q, alto = domo ? Math.sin(Math.PI * u) ** 0.7 : Math.sin(Math.PI * u) ** 0.45 * (0.82 + R() * 0.18); tt.push([x + b + (l - 2 * b) * u, y0 - (y0 - t) * alto - (i % 2 ? R() * 1.8 * k : 0)]); }
        pts.push([x, y0], ...tt, [x + l, y0]);
        luz.push([tt[Math.floor(tt.length * 0.6)], ...tt.slice(Math.floor(tt.length * 0.6) + 1), [x + l, y0], [x + b + (l - 2 * b) * 0.6, y0]]);
        x += l + (R() < 0.45 ? (12 + R() * 40) * k : (0.5 + R() * 3) * k);
      }
      pts.push([W + 60, y0], [W + 60, H]);
      poli(g, pts, cor);
      for (const p of luz) poli(g, p, mistura(cor, P.ceu[2], 0.25));
    }
    neb(H * 0.42, H * 0.22, 0.5);
    // o mar de nuvens do horizonte (a luz forte só do lado do sol)
    const longe = t => P.mar.map(c => mistura(c, P.ceu[2], t));
    marKumo(g, R, -30, W + 30, H * 0.585, 3.6 * k, 2, longe(0.4), H, null, [sx, W * 0.55]);
    // os pilares menores dos lados, mais longe que o pico do meio (mais ar), com as ermidas no alto de alguns; o pé chega
    // à cor do mar de nuvens do meio
    const meio = longe(0.2);
    e.R = sorteio(317); e.Rj = sorteio(318); e.frente = false;
    camadaKumo(g, e, G.lados, H * 0.9, 0.27, 319, o => { for (const [x, y, w] of G.ermidas) ermidaKumo(o, e, x, y, w, k * 0.5); }, 0, [meio[1], H * 0.67]);
    // o mar de nuvens do meio, no pé deles
    marKumo(g, R, -30, W + 30, H * 0.68, 5.5 * k, 2, meio, H, null, [sx, W * 0.6]);
    neb(H * 0.6, H * 0.2, 0.26);
    // o pico do meio e os fiapos de nuvem que passam pela face dele (atrás da vila)
    // (perto da vila, a pedra atrás dos terraços: do piso até o alto das casas de cada fileira, e o templo)
    const [tx, ty, tw, th] = G.marcos.templo, vila = [...[["fundo", 0.6], ["meio", 0.8], ["frente", 1]].flatMap(([f, kf]) => G.terracos[f].map(([a, b, y, m]) => [a - 8 * k, y - 50 * k * kf, b + 8 * k, y + m])),
      [tx - tw * 0.75, ty - th * 0.9, tx + tw * 0.75, ty + H * 0.05]];
    camadaKumo(g, e, [G.colunas], G.base, 0.13, 320, null, e.noite ? 0.05 : 0.22, null, [G.marcos.cume[0], 17 * k], vila);
    const fi = longe(0.06), fa = e.noite ? 0.55 : 0.75;
    for (const [d, y, l] of [[-0.85, 0.655, 0.95], [-0.55, 0.7, 0.7], [0.78, 0.53, 0.8], [0.35, 0.735, 0.6]]) fiapoKumo(g, X(d), H * y, G.hw * l, 4.6 * k, fi, fa);
    neb(H * 0.74, H * 0.2, 0.2);
  }

  // ---- a vila na escarpa ----
  // a parede caiada, um pouco inclinada (mais larga embaixo): a sombra à esquerda, a luz na beira da direita, o pé
  function paredeKumo(g, e, x, y, w, h, cor, k) {
    const P = e.P, t = Math.min(w * 0.06, 2.4 * k), forma = [[x - w / 2, y], [x - w / 2 + t, y - h], [x + w / 2 - t, y - h], [x + w / 2, y]];
    poli(g, forma, cor);
    g.save(); caminho(g, forma); g.clip();
    ret(g, x - w / 2, y - h, w * 0.26, h, P.sombra);
    ret(g, x + w / 2 - 2.6 * k, y - h, 2.6 * k, h, P.luz);
    ret(g, x - w / 2, y - 2.6 * k, w, 2.6 * k, P.sombra);
    g.restore();
    g.strokeStyle = P.linha; g.lineWidth = 0.9; caminho(g, forma); g.stroke();
    return t;
  }
  // a faixa escura de madeira no alto da parede (o friso das casas do Butão e do Ladakh), com a viga clara embaixo
  function faixaKumo(g, e, x0, x1, y, h, k, cor = e.P.faixa) {
    const P = e.P;
    ret(g, x0, y, x1 - x0, h, cor);
    ret(g, x0, y, (x1 - x0) * 0.26, h, P.sombra);
    ret(g, x0 - 0.6 * k, y + h, x1 - x0 + 1.2 * k, Math.max(0.6, 0.9 * k), mistura(P.madeira, "#ffffff", e.noite ? 0.05 : 0.35));
  }
  // a janela: o vão escuro com a moldura preta mais larga embaixo, a cruz da caixilharia e a verga de madeira; de noite,
  // algumas acesas
  function janelaKumo(g, e, x, y, w, h, k, guardar = true) {
    const P = e.P, aceso = e.noite && e.Rj() > 0.5, m = Math.max(0.55, 1 * k);
    poli(g, [[x - m * 0.5, y - m * 0.3], [x + w + m * 0.5, y - m * 0.3], [x + w + m * 1.3, y + h + m], [x - m * 1.3, y + h + m]], P.moldura);
    ret(g, x, y, w, h, aceso ? (e.Rj() > 0.5 ? "#FFC66E" : "#F7A84F") : P.janela);
    if (!aceso && !e.noite) poli(g, [[x + w, y], [x + w, y + h * 0.7], [x + w * 0.2, y]], alfa(P.ceu[1], 0.42));
    riscosKumo(g, [[x + w / 2, y, x + w / 2, y + h], [x, y + h * 0.42, x + w, y + h * 0.42]], P.madeira, Math.max(0.5, 0.6 * k));
    ret(g, x - m * 1.1, y - m * 1.4, w + m * 2.2, m * 1.1, P.madeira);
    if (aceso && guardar && e.frente) e.pontos.acesas.push([n(x), n(y), n(w), n(h)]);
  }
  // a porta: a moldura preta, as duas folhas de madeira e a verga; às vezes, o pano liso pendurado no vão (com a barra
  // clara no alto)
  function portaKumo(g, e, x, y, w, h, k, pano = null) {
    const P = e.P, m = Math.max(0.6, 1.1 * k);
    poli(g, [[x - w / 2 - m * 0.5, y - h - m], [x + w / 2 + m * 0.5, y - h - m], [x + w / 2 + m * 1.3, y], [x - w / 2 - m * 1.3, y]], P.moldura);
    ret(g, x - w / 2, y - h, w, h, mistura(P.faixa, P.madeira, 0.5));
    if (pano) {
      ret(g, x - w / 2, y - h, w, h * 0.78, pano);
      ret(g, x - w / 2, y - h + h * 0.1, w, Math.max(0.6, 1 * k), mistura(pano, "#ffffff", e.noite ? 0.08 : 0.45));
    }
    ret(g, x - w / 2, y - h, w * 0.4, h, P.sombra);
    if (!pano) traco(g, [[x, y - h], [x, y]], P.moldura, Math.max(0.5, 0.6 * k));
    ret(g, x - w / 2 - m * 1.4, y - h - m * 2.2, w + m * 2.8, m * 1.2, P.madeira);
  }
  // a janela de madeira saltada do andar de cima (o rabsel das casas do Butão): a caixa de madeira escura um pouco para
  // fora da parede, com a fileira de vãos, a cornija clara em cima e a sombra que ela joga embaixo
  function rabselKumo(g, e, x, y, w, h, k) {
    const P = e.P, q = Math.max(2, Math.round(w / (5.2 * k))), madeira = mistura(P.madeira, P.faixa, 0.4);
    ret(g, x - w / 2 + 1 * k, y + h, w - 1 * k, 2.2 * k, P.sombra);
    ret(g, x - w / 2, y, w, h, madeira);
    for (let i = 0; i < q; i++) { const vx = x - w / 2 + 1.2 * k + i * (w - 2.4 * k) / q, vw = (w - 2.4 * k) / q - 1 * k; janelaVaoKumo(g, e, vx, y + 1.6 * k, vw, h - 3 * k); }
    ret(g, x - w / 2, y, w * 0.22, h, P.sombra);
    ret(g, x - w / 2 - 1 * k, y - 1.2 * k, w + 2 * k, 1.4 * k, mistura(P.madeira, "#ffffff", e.noite ? 0.06 : 0.38));
    g.strokeStyle = P.linha; g.lineWidth = 0.9; g.strokeRect(x - w / 2, y, w, h);
  }
  // um vão da janela de madeira: escuro (de dia, o reflexo do céu no alto; de noite, um ou outro aceso)
  function janelaVaoKumo(g, e, x, y, w, h) {
    const P = e.P, aceso = e.noite && e.Rj() > 0.56;
    ret(g, x, y, w, h, aceso ? (e.Rj() > 0.5 ? "#FFC66E" : "#F7A84F") : P.janela);
    if (!aceso && !e.noite) ret(g, x, y, w, h * 0.34, alfa(P.ceu[1], 0.3));
    if (aceso && e.frente) e.pontos.acesas.push([n(x), n(y), n(w), n(h)]);
  }
  // o telhado das casas da escarpa (como os do Butão): baixo, de quatro águas, com o beiral largo; embaixo dele, o vão
  // escuro do sótão aberto com os pilaretes. Devolve o y do alto
  function telhadoKumo(g, e, x, y, w, rh, cor, k, vao = true) {
    const P = e.P, o = w * 0.12 + 2.4 * k, x0 = x - w / 2, x1 = x + w / 2, vh = vao ? Math.max(1.6, 2.8 * k) : 0, yb = y - vh;
    if (vao) {
      ret(g, x0 + 0.5 * k, yb, w - 1 * k, vh, P.janela);
      const l = [];
      for (let px = x0 + 2 * k; px < x1 - 1.5 * k; px += 3.6 * k) l.push([px, yb, px, y]);
      riscosKumo(g, l, mistura(P.madeira, "#ffffff", e.noite ? 0.04 : 0.3), Math.max(0.5, 0.8 * k));
    }
    ret(g, x0, y, w, 2.6 * k, P.sombra);
    const c = w * 0.36, forma = [[x0 - o, yb + 1.6 * k], [x - c / 2, yb - rh], [x + c / 2, yb - rh], [x1 + o, yb + 1.6 * k]];
    poli(g, forma, cor);
    g.save(); caminho(g, forma); g.clip();
    ret(g, x0 - o, yb - rh, (w + 2 * o) * 0.34, rh + 3 * k, P.sombra);
    const l = [];
    for (let ty = yb - rh + 2.4 * k; ty < yb + 1.6 * k; ty += 2.4 * k) l.push([x0 - o, ty, x1 + o, ty]);
    riscosKumo(g, l, P.luz, Math.max(0.5, 0.7 * k));
    g.restore();
    g.strokeStyle = P.linha; g.lineWidth = 0.9; caminho(g, forma); g.stroke();
    traco(g, [[x0 - o, yb + 1.6 * k], [x1 + o, yb + 1.6 * k]], mistura(cor, "#0c0c14", 0.5), Math.max(0.8, 1.4 * k));
    ret(g, x - c / 2 - 0.8 * k, yb - rh - 1.2 * k, c + 1.6 * k, 1.6 * k, mistura(cor, "#0c0c14", 0.35));
    return yb - rh - 1.2 * k;
  }
  // o remate dourado no alto de um telhado: o pé curto e a ponta dourada de uma peça só (o lado esquerdo na sombra)
  function remateKumo(g, e, x, y, k) {
    const P = e.P;
    ret(g, x - 0.5 * k, y - 2.4 * k, 1 * k, 2.4 * k, P.madeira);
    poli(g, [[x - 1.7 * k, y - 2.2 * k], [x + 1.7 * k, y - 2.2 * k], [x + 0.5 * k, y - 4.6 * k], [x, y - 7.2 * k], [x - 0.5 * k, y - 4.6 * k]], P.ouro);
    poli(g, [[x - 1.7 * k, y - 2.2 * k], [x, y - 2.2 * k], [x, y - 7.2 * k], [x - 0.5 * k, y - 4.6 * k]], P.sombra);
  }
  // a casa caiada da escarpa: as paredes inclinadas, as janelas de moldura preta (no andar de cima, às vezes a janela de
  // madeira saltada), a porta de um lado (nunca no meio, embaixo de duas janelas), a faixa escura e o telhado baixo de
  // ardósia ou de cobre (ou o teto chato com o parapeito, como no Ladakh)
  function casaKumo(g, e, x, y, w, h, parede, cor, k) {
    const P = e.P, R = e.R, t = paredeKumo(g, e, x, y, w, h, parede, k), fh = Math.max(2, 3.8 * k), jw = 4.6 * k, jh = 6.2 * k, passo = 12.5 * k;
    const andares = Math.max(1, Math.floor((h - fh - 7 * k) / passo)), quantas = Math.max(1, Math.floor((w - 4 * k) / (11.5 * k)));
    const xj = i => x - w / 2 + 2 * k + (i + 0.5) * (w - 4 * k) / quantas;
    const porta = h > 17 * k && R() > 0.35 ? (quantas > 1 ? (R() < 0.5 ? 0 : quantas - 1) : -1) : -2;   // -1: ao lado da janela única
    const rabsel = quantas > 1 && h > 18 * k && R() > 0.5;
    for (let a = 0; a < andares; a++) {
      const yy = y - h + fh + 4 * k + a * passo;
      if (a === 0 && rabsel) { rabselKumo(g, e, x, yy - 0.6 * k, Math.min(w - 2 * t - 3 * k, (quantas - 0.9) * (w - 4 * k) / quantas), jh + 2.6 * k, k); continue; }
      for (let i = 0; i < quantas; i++) if (!(a === andares - 1 && i === porta) && R() > 0.18) janelaKumo(g, e, xj(i) - jw / 2, yy, jw, jh, k);
    }
    if (porta > -2) {
      const px = porta >= 0 ? xj(porta) : x + (R() < 0.5 ? -1 : 1) * w * 0.28;
      portaKumo(g, e, px, y, 5.2 * k, Math.min(8.5 * k, h * 0.42), k, R() < 0.4 ? P.panos[Math.floor(R() * P.panos.length)] : null);
    }
    faixaKumo(g, e, x - w / 2 + t, x + w / 2 - t, y - h, fh, k);
    if (R() > 0.3) {
      const yt = telhadoKumo(g, e, x, y - h, w - 2 * t, Math.min(w * 0.2, (5 + R() * 4) * k), cor, k);
      if (R() > 0.6) remateKumo(g, e, x, yt, k);
      if (e.frente && R() > 0.5) e.pontos.respiros.push([n(x + w * 0.2), n(yt + 1 * k)]);
    } else {   // o teto chato: o parapeito claro, o respiro e, às vezes, o mastro com o pano comprido (liso, de um lado só)
      const x0 = x - w / 2 + t - 0.8 * k, x1 = x + w / 2 - t + 0.8 * k;
      ret(g, x0, y - h - 2.4 * k, x1 - x0, 2.4 * k, parede);
      ret(g, x0, y - h - 2.4 * k, (x1 - x0) * 0.26, 2.4 * k, P.sombra);
      const cx = x + (R() - 0.5) * w * 0.5;
      ret(g, cx - 1.6 * k, y - h - 6.5 * k, 3.2 * k, 4.2 * k, parede); ret(g, cx - 1.6 * k, y - h - 6.5 * k, 1.2 * k, 4.2 * k, P.sombra);
      if (e.frente) e.pontos.respiros.push([n(cx), n(y - h - 6.5 * k)]);
      if (R() < 0.45) mastroKumo(g, e, cx < x ? x1 - 2 * k : x0 + 2 * k, y - h - 2.4 * k, 20 * k, P.panos[Math.floor(R() * P.panos.length)], k);
    }
    if (e.frente && w > 26 * k) for (const l of [-0.4, 0.4]) e.pontos.lanternas.push([n(x + w * l), n(y - h + fh + 2 * k)]);
  }
  // o mastro fino com o pano comprido e liso pendurado de um lado só (sem travessa), o lado esquerdo na sombra
  function mastroKumo(g, e, x, y, h, cor, k) {
    const P = e.P, pw = 2.6 * k, ph = h * 0.62;
    poli(g, [[x + 0.6 * k, y - h + 1.5 * k], [x + 0.6 * k + pw, y - h + 2.5 * k], [x + 0.6 * k + pw * 1.1, y - h + 1.5 * k + ph], [x + 0.6 * k, y - h + 1.5 * k + ph * 0.94]], cor);
    ret(g, x + 0.6 * k, y - h + 1.5 * k, pw * 0.35, ph * 0.94, P.sombra);
    traco(g, [[x, y], [x, y - h]], P.madeira, Math.max(0.6, 0.8 * k));
  }
  // a torre estreita e maciça (como as dos dzongs): as janelas só no alto, alternando de lado, as seteiras embaixo, a faixa
  // escura e o telhado baixo; o mastro no alto (onde o momentos.js põe a flâmula)
  function torreKumo(g, e, x, y, w, h, parede, cor, k, mastro = false) {
    const t = paredeKumo(g, e, x, y, w, h, parede, k), fh = Math.max(2.2, 4.4 * k), sl = [];
    for (let yy = y - h + fh + 4 * k, i = 0; yy < y - 8 * k; yy += 11 * k, i++) {
      if (yy < y - h * 0.5) janelaKumo(g, e, x + (i % 2 ? 0.04 : -0.32) * w, yy, 4.2 * k, 5.6 * k, k);
      else if (i % 2) sl.push([x - w * 0.08, yy + 1 * k, x - w * 0.08, yy + 3.6 * k]);
    }
    riscosKumo(g, sl, e.P.moldura, Math.max(0.6, 1 * k));
    faixaKumo(g, e, x - w / 2 + t, x + w / 2 - t, y - h, fh, k);
    const yt = telhadoKumo(g, e, x, y - h, w - 2 * t, Math.min(w * 0.36, 7 * k), cor, k);
    if (mastro) { ret(g, x - 0.8 * k, yt - 24 * k, 1.6 * k, 24 * k, e.P.madeira); e.pontos.bandeiras.push([n(x), n(yt - 24 * k), n(k)]); }
    else remateKumo(g, e, x, yt, k);
  }
  // o muro de arrimo do terraço: a pedra assentada em fiadas desencontradas (umas pedras mais claras do lado do sol, outras
  // mais escuras), um pouco inclinado, o mato no pé da beira; em cima, a beira do piso pegando luz
  function muroKumo(g, e, xa, xb, y, h, k) {
    const P = e.P, t = h * 0.12, forma = [[xa - t, y + h], [xa, y], [xb, y], [xb + t, y + h]], R = e.R, l = [], claras = [], escuras = [];
    poli(g, forma, P.muro[0]);
    g.save(); caminho(g, forma); g.clip();
    for (let yy = y + 3.4 * k, i = 0; yy < y + h + 3 * k; yy += 3.4 * k, i++) {
      l.push([xa - t, yy, xb + t, yy]);
      for (let xx = xa + ((i % 2) * 3 + R() * 2) * k; xx < xb + t;) {
        const pw = (5 + R() * 5) * k, q = R();
        if (q < 0.22) claras.push([xx + 0.4 * k, yy - 3 * k, pw - 0.8 * k, 2.6 * k]); else if (q < 0.4) escuras.push([xx + 0.4 * k, yy - 3 * k, pw - 0.8 * k, 2.6 * k]);
        if (R() < 0.7) l.push([xx, yy - 3.4 * k, xx, yy]);
        xx += pw;
      }
    }
    g.fillStyle = alfa(P.rocha[3], 0.35); g.beginPath(); for (const [a, b, c, d] of claras) g.rect(a, b, c, d); g.fill();
    g.fillStyle = alfa(P.muro[1], 0.3); g.beginPath(); for (const [a, b, c, d] of escuras) g.rect(a, b, c, d); g.fill();
    riscosKumo(g, l, alfa(P.muro[1], 0.3), Math.max(0.5, 0.55 * k));
    ret(g, xa - t, y, (xb - xa) * 0.2, h, P.sombra);
    ret(g, xb - 2.4 * k, y, 2.4 * k + t, h, P.luz);
    const pe = g.createLinearGradient(0, y + h * 0.3, 0, y + h);
    pe.addColorStop(0, alfa(P.rocha[1], 0)); pe.addColorStop(1, alfa(P.rocha[1], 0.85));
    ret(g, xa - t, y, xb - xa + 2 * t, h, pe);
    g.restore();
    g.strokeStyle = P.linha; g.lineWidth = 0.9; g.beginPath(); g.moveTo(xa - t, y + h); g.lineTo(xa, y); g.lineTo(xb, y); g.lineTo(xb + t, y + h); g.stroke();
    ret(g, xa - 1 * k, y - 0.6 * k, xb - xa + 2 * k, 1.4 * k, mistura(P.muro[0], "#ffffff", e.noite ? 0.06 : 0.4));
    ret(g, xa - 0.4 * k, y + 0.8 * k, xb - xa + 0.8 * k, 1.1 * k, alfa(P.muro[1], 0.55));
    // o mato que desce da beira, aqui e ali
    for (let xx = xa + R() * 8 * k; xx < xb - 3 * k; xx += (9 + R() * 16) * k) if (R() < 0.55) { const r = (2 + R() * 2.2) * k; elipse(g, xx, y + 1.4 * k, r * 1.3, r * 0.75, 0, P.mataL[0]); elipse(g, xx + r * 0.25, y + 1 * k, r * 0.8, r * 0.45, 0, P.mataL[1]); }
  }
  // a escadaria em zigue-zague na pedra (como as do Huashan): cada lance sobe na diagonal com os degraus marcados, a
  // mureta de pedra do lado de fora e a sombra que ela joga; nas voltas, o patamar
  // `faixa` = [y de cima, y de baixo]: pinta só essa faixa (o trecho que sobe pela frente do muro do terraço de cima, pintado
  // de novo depois do muro, para a escada chegar ao piso)
  function escadaKumo(g, e, [x, y0, y1, larg, passo], k, faixa = null) {
    const P = e.P, pts = [[x, y0]], esp = Math.max(1.8, 2.8 * k), degraus = [], mureta = [];
    for (let y = y0, xx = x, lado = 1; y > y1 + 0.5;) { const d = Math.min(passo, y - y1); y -= d; xx += lado * larg * d / passo; pts.push([xx, y]); lado = -lado; }
    if (faixa) { g.save(); g.beginPath(); g.rect(x - larg - 6 * k, faixa[0], larg * 2 + 12 * k, faixa[1] - faixa[0]); g.clip(); }
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      if (faixa && (ay + esp * 2 < faixa[0] || by - k > faixa[1])) continue;
      poli(g, [[ax, ay + esp], [bx, by + esp], [bx, by + esp * 2], [ax, ay + esp * 2]], P.sombra);
      poli(g, [[ax, ay], [bx, by], [bx, by + esp], [ax, ay + esp]], P.muro[0]);
      const q = Math.max(2, Math.round(Math.abs(bx - ax) / (2.2 * k)));
      for (let j = 1; j < q; j++) { const u = j / q, px = ax + (bx - ax) * u, py = ay + (by - ay) * u; degraus.push([px, py + esp * 0.15, px, py + esp * 0.85]); }
      mureta.push([ax, ay + esp, bx, by + esp]);
      poli(g, [[bx - 2 * k, by - 0.4 * k], [bx + 2 * k, by - 0.4 * k], [bx + 2 * k, by + esp], [bx - 2 * k, by + esp]], P.muro[0]);
    }
    riscosKumo(g, degraus, alfa(P.muro[1], 0.6), Math.max(0.5, 0.6 * k));
    riscosKumo(g, mureta, mistura(P.muro[0], P.muro[1], 0.5), Math.max(0.8, 1.1 * k));
    if (faixa) g.restore();
  }
  // a escada reta de pedra na frente do muro, até a porta: os degraus (a quina clara em cima, a sombra embaixo), as
  // muretas dos lados e a sombra que ela joga no muro, à esquerda
  function degrausKumo(g, e, x, y, h, w, k) {
    const P = e.P, q = Math.max(3, Math.round(h / (2.4 * k))), l = [], c = [];
    poli(g, [[x - w * 0.5 - 2 * k, y], [x - w * 0.5, y], [x - w * 0.62, y + h], [x - w * 0.62 - 3 * k, y + h]], P.sombra);
    poli(g, [[x - w * 0.5, y], [x + w * 0.5, y], [x + w * 0.62, y + h], [x - w * 0.62, y + h]], mistura(P.muro[0], P.rocha[3], 0.25));
    for (let i = 1; i <= q; i++) { const t = i / q, yy = y + h * t, m = w * (0.5 + 0.12 * t); l.push([x - m, yy - 0.2 * k, x + m, yy - 0.2 * k]); c.push([x - m, yy - h / q + 0.6 * k, x + m, yy - h / q + 0.6 * k]); }
    riscosKumo(g, l, alfa(P.muro[1], 0.55), Math.max(0.5, 0.7 * k));
    riscosKumo(g, c, alfa(P.rocha[3], 0.6), Math.max(0.5, 0.6 * k));
    for (const s of [-1, 1]) poli(g, [[x + s * w * 0.5, y - 1.4 * k], [x + s * (w * 0.5 + 1.8 * k), y - 1.4 * k], [x + s * (w * 0.62 + 2 * k), y + h], [x + s * w * 0.62, y + h]], s < 0 ? P.muro[1] : P.muro[0]);
  }
  // o cordão de bandeirinhas lisas entre dois pontos (sem nada escrito nem desenhado): a corda em curva e os panos
  // pequenos nas cinco cores, o lado esquerdo de cada um na sombra
  function bandeirinhasKumo(g, e, a, b, k) {
    const P = e.P, c = [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + Math.abs(b[0] - a[0]) * 0.14];
    g.strokeStyle = alfa(e.noite ? "#05060f" : "#4a3a32", 0.6); g.lineWidth = 0.7; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(c[0], c[1], b[0], b[1]); g.stroke();
    const q = Math.max(3, Math.floor(Math.abs(b[0] - a[0]) / (4 * k)));
    for (let i = 1; i < q; i++) {
      const t = i / q, u = 1 - t, px = u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], py = u * u * a[1] + 2 * u * t * c[1] + t * t * b[1], fw = 2.6 * k, fh = 3.4 * k;
      ret(g, px - fw / 2, py, fw, fh, P.panos[i % P.panos.length]);
      ret(g, px - fw / 2, py, fw * 0.35, fh, P.sombra);
    }
  }
  // o templo grande (o marco do meio, como um dzong do Butão ou o alto do Thiksey): o corpo largo de paredes bem inclinadas,
  // a metade de baixo quase cega (só as seteiras), o andar de cima com as janelas de madeira saltadas, a faixa escura e o
  // teto chato; no meio, o salão mais alto com a faixa vermelha larga e o telhado de cobre em dois andares, com o remate
  function temploKumo(g, e, x, y, w, h, k) {
    const P = e.P, parede = P.paredes[1], h1 = h * 0.54, fh = Math.max(2.6, 5 * k);
    const t = paredeKumo(g, e, x, y, w, h1, parede, k);
    const q = Math.max(3, Math.floor((w - 6 * k) / (11 * k))), xj = i => x - w / 2 + 3 * k + (i + 0.5) * (w - 6 * k) / q;
    // as janelas de madeira em duas alas, com a parede lisa no meio (onde fica a porta)
    const ya = y - h1 + fh + 3.4 * k, jh = 7 * k, ala = (w - 2 * t) * 0.34;
    for (const l of [-1, 1]) rabselKumo(g, e, x + l * (w / 2 - t - ala / 2 - 2 * k), ya, ala, jh, k);
    for (let i = 0; i < q; i++) if (i % 3 !== 1) janelaKumo(g, e, xj(i) - 2.1 * k, ya + jh + 4.6 * k, 4.2 * k, 5.6 * k, k);
    const sl = [];
    for (let i = 1; i < q; i += 2) sl.push([xj(i), y - h1 * 0.32, xj(i), y - h1 * 0.32 + 3 * k]);
    riscosKumo(g, sl, P.moldura, Math.max(0.6, 1 * k));
    portaKumo(g, e, x + w * 0.12, y, 6.4 * k, 9.6 * k, k, P.panos[2]);
    faixaKumo(g, e, x - w / 2 + t, x + w / 2 - t, y - h1, fh, k);
    const p0 = x - w / 2 + t - 0.8 * k, p1 = x + w / 2 - t + 0.8 * k;
    ret(g, p0, y - h1 - 2.6 * k, p1 - p0, 2.6 * k, parede); ret(g, p0, y - h1 - 2.6 * k, (p1 - p0) * 0.26, 2.6 * k, P.sombra);
    // o mastro no teto, do lado do sol (a outra flâmula do momentos.js)
    const mx = x + w * 0.3;
    ret(g, mx - 0.7 * k, y - h1 - 30 * k, 1.4 * k, 28 * k, P.madeira); e.pontos.bandeiras.push([n(mx), n(y - h1 - 30 * k), n(k)]);
    // as alas: um telhadinho em cada canto
    for (const l of [-1, 1]) telhadoKumo(g, e, x + l * (w / 2 - t - w * 0.1), y - h1 - 2.6 * k, w * 0.2, 4.5 * k, P.telhas[0], k, false);
    // o salão do meio
    const w2 = w * 0.46, h2 = h * 0.3, y2 = y - h1 - 2.6 * k, t2 = paredeKumo(g, e, x, y2, w2, h2, parede, k);
    rabselKumo(g, e, x, y2 - h2 * 0.5, w2 * 0.62, h2 * 0.3, k);
    faixaKumo(g, e, x - w2 / 2 + t2, x + w2 / 2 - t2, y2 - h2, h2 * 0.36, k, P.verm);
    const l = [];
    for (let px = x - w2 / 2 + t2 + 2.5 * k; px < x + w2 / 2 - t2 - 1.5 * k; px += 3.4 * k) l.push([px, y2 - h2 + h2 * 0.1, px, y2 - h2 + h2 * 0.26]);
    riscosKumo(g, l, alfa(P.ouro, e.noite ? 0.4 : 0.75), Math.max(0.6, 1 * k));
    const yt1 = telhadoKumo(g, e, x, y2 - h2, w2 + 2 * k, 6 * k, P.telhas[1], k);
    const w3 = w2 * 0.46;
    ret(g, x - w3 / 2, yt1 - 4.4 * k, w3, 4.6 * k, P.verm); ret(g, x - w3 / 2, yt1 - 4.4 * k, w3 * 0.3, 4.6 * k, P.sombra);
    const yt2 = telhadoKumo(g, e, x, yt1 - 4.4 * k, w3, 4.4 * k, P.telhas[1], k, false);
    remateKumo(g, e, x, yt2, k * 1.2);
  }
  // a galeria de madeira presa na parede de pedra (como o Templo Suspenso de Hengshan): a sombra que ela joga na pedra,
  // as estacas finas descendo até a rocha com as escoras, o piso, as salinhas de madeira vermelha com o telhado curvo de
  // ardósia (o telhado() de Konoha) e o guarda-corpo
  // (a vila a põe onde a pedra já cobre o alto dos telhados até 5k à esquerda dela: a sombra jogada cai toda na pedra)
  function galeriaKumo(g, e, xa, xb, y, k) {
    const P = e.P, R = e.R, w = xb - xa, estacas = [], escoras = [];
    poli(g, [[xa - 1 * k, y - 16 * k], [xb - 3 * k, y - 16 * k], [xb - 7 * k, y + 7 * k], [xa - 5 * k, y + 7 * k]], P.sombra);
    for (let x = xa + 2 * k; x < xb - 1 * k; x += (5 + R() * 2.5) * k) estacas.push([x, y, x - 1.2 * k, y + (12 + R() * 12) * k]);
    for (let i = 0; i + 1 < estacas.length; i += 2) escoras.push([estacas[i][0], estacas[i][1] + 2 * k, estacas[i + 1][2], estacas[i + 1][3] - 3 * k]);
    riscosKumo(g, estacas, P.madeira, Math.max(0.6, 1 * k));
    riscosKumo(g, escoras, alfa(P.madeira, 0.75), Math.max(0.5, 0.7 * k));
    ret(g, xa - 1.5 * k, y - 1 * k, w + 3 * k, 2.4 * k, P.madeira);
    for (const [f, fw] of [[0.2, 0.3], [0.6, 0.34], [0.9, 0.18]]) {
      const sx = xa + w * f, sw = w * fw, sh = (8 + R() * 3) * k;
      paredeLisa(g, e, sx, y - 1 * k, sw, sh, P.verm, k);
      const l = [];
      for (let px = sx - sw * 0.3; px < sx + sw * 0.32; px += 2.4 * k) l.push([px, y - 1 * k - sh * 0.72, px, y - 1 * k - sh * 0.32]);
      riscosKumo(g, l, alfa(e.noite ? "#FFC66E" : P.paredes[0], e.noite ? 0.55 : 0.7), Math.max(0.5, 0.7 * k));
      telhado(g, e, sx, y - 1 * k - sh, sw, 5.5 * k, P.telhas[0], k, 0.5);
      e.pontos.lanternas.push([n(sx + sw * 0.5), n(y - 3 * k)]);
    }
    const gc = mistura(P.madeira, "#ffffff", e.noite ? 0.05 : 0.25), postes = [];
    for (let px = xa; px <= xb; px += 3 * k) postes.push([px, y - 5 * k, px, y - 1 * k]);
    riscosKumo(g, postes, gc, Math.max(0.5, 0.6 * k));
    traco(g, [[xa - 1 * k, y - 5 * k], [xb + 1 * k, y - 5 * k]], gc, Math.max(0.6, 0.9 * k));
  }
  // o pavilhão aberto no cume (como os mirantes de Huangshan): a plataforma de pedra, os pilares vermelhos, o guarda-corpo e
  // o telhado curvo de cobre com o remate
  function pavilhaoKumo(g, e, x, y, w, k) {
    const P = e.P, h = w * 0.4;
    poli(g, [[x - w * 0.62, y + 2 * k], [x + w * 0.62, y + 2 * k], [x + w * 0.56, y - 1.5 * k], [x - w * 0.56, y - 1.5 * k]], P.muro[0]);
    const pil = [];
    for (const f of [-0.4, -0.13, 0.13, 0.4]) pil.push([x + f * w, y - 1.5 * k, x + f * w, y - 1.5 * k - h]);
    riscosKumo(g, pil, P.verm, Math.max(0.7, 1.4 * k));
    traco(g, [[x - w * 0.44, y - 1.5 * k - h * 0.35], [x + w * 0.44, y - 1.5 * k - h * 0.35]], P.verm, Math.max(0.5, 0.9 * k));
    telhado(g, e, x, y - 1.5 * k - h, w * 0.94, w * 0.32, P.telhas[1], k, 0.24);
    remateKumo(g, e, x, y - 1.5 * k - h - w * 0.32 - 1.6 * k, k);   // o pé encostado na cumeeira (o alto dela fica 2k acima do telhado)
  }
  // a ermida no alto de um pilar (como os mosteiros de Meteora): o muro na beira da pedra, a casinha caiada com a faixa e o
  // telhado de telha, e a torrinha do lado
  function ermidaKumo(g, e, x, y, w, k) {
    const P = e.P;
    muroKumo(g, e, x - w * 0.5, x + w * 0.5, y + 1.5 * k, 5 * k, k);
    torreKumo(g, e, x + w * 0.28, y + 1.5 * k, w * 0.26, w * 0.62, P.paredes[1], P.telhas[3], k);
    casaKumo(g, e, x - w * 0.12, y + 1.5 * k, w * 0.62, w * 0.34, P.paredes[0], P.telhas[3], k);
  }
  // uma fileira de terraços, pintada à parte para receber o ar (como a fileira() de Konoha): em cada terraço, o muro de
  // arrimo e, em cima dele, as casas lado a lado encostadas na pedra; `antes` pinta o que fica atrás delas (as escadarias) e
  // `sobre(o, y, m)` o que passa na frente do muro do terraço (o último lance das escadarias que chegam nele)
  function fileiraKumo(g, e, {k, ar, frente, sem, terracos, topo, antes, sobre}) {
    const {W, H, P, dpr} = e, c = document.createElement("canvas");
    c.width = Math.ceil(W * dpr); c.height = Math.ceil(H * dpr);
    const o = c.getContext("2d"); o.scale(dpr, dpr);
    const R = sorteio(sem);
    e.R = R; e.Rj = sorteio(sem + 5); e.frente = frente;
    if (antes) antes(o);
    for (const [xa, xb, y, m] of terracos) {
      // primeiro as casas (onde cada uma fica), depois o muro só embaixo delas, os pinheirinhos das pontas e as casas
      const casas = [];
      for (let x = xa + (1 + R() * 3) * k; x < xb - 10 * k;) {
        const s = R(), tipo = s < 0.76 ? "casa" : s < 0.88 ? "torre" : "pinheiro";
        let w = (tipo === "torre" ? 16 + R() * 6 : tipo === "pinheiro" ? 9 + R() * 6 : 27 + R() * 22) * k;
        if (x + w > xb - 1 * k) w = xb - 1 * k - x;
        if (w < 9 * k) break;
        const hh = (19 + R() * 17) * k, pr = R(), nc = casas.length + (sem % 3);   // a cal em quase todas; uma casa de cada cinco de ocre ou de vermelho-terra
        casas.push([tipo, x + w / 2, w, hh, P.paredes[nc % 5 === 3 ? 6 + Math.floor(pr * 2) : Math.floor(pr * 6)], P.telhas[Math.floor(R() * P.telhas.length)]]);
        x += w + (0.5 + R() * 3.5) * k;
      }
      if (!casas.length) continue;
      const a = casas[0][1] - casas[0][2] / 2 - (3 + R() * 4) * k, b = casas[casas.length - 1][1] + casas[casas.length - 1][2] / 2 + (3 + R() * 4) * k;
      muroKumo(o, e, a, b, y, m, k);
      if (sobre) sobre(o, y, m);
      if (R() < 0.6) pinheiroKumo(o, R, b - 2 * k, y, (16 + R() * 10) * k, P.mata, P.tronco, k, 1);
      if (R() < 0.4) pinheiroKumo(o, R, a + 2 * k, y, (14 + R() * 8) * k, P.mata, P.tronco, k, -1);
      for (const [tipo, cx, w, h, parede, cor] of casas) {
        if (tipo === "casa") casaKumo(o, e, cx, y, w, h, parede, cor, k);
        else if (tipo === "torre") torreKumo(o, e, cx, y, w, h * 1.4, parede, cor, k);
        else pinheiroKumo(o, R, cx, y, w * 1.7, P.mata, P.tronco, k, R() > 0.5 ? 1 : -1);
      }
    }
    return {c, o, R, aplicar() {
      if (ar > 0) {
        o.globalCompositeOperation = "source-atop";
        const d = o.createLinearGradient(0, topo, 0, H * 0.92);
        d.addColorStop(0, alfa(P.ar, ar * 0.75)); d.addColorStop(1, alfa(P.ar, Math.min(0.9, ar * 1.45)));
        ret(o, 0, 0, W, H, d);
        o.globalCompositeOperation = "source-over";
      }
      g.drawImage(c, 0, 0, W, H);
    }};
  }
  // a vila: três fileiras de terraços subindo a escarpa, cada uma com o ar da distância dela (no nível das fileiras de
  // Konoha e de Suna: as do alto ficam mais longe, mais claras e azuladas); os marcos na do meio; entre o meio e a frente,
  // a névoa
  function vilaKumo(g, e) {
    const {W, H, k, P} = e, G = geoKumo(e), M = G.marcos, kv = k;
    // o trecho das escadarias que chegam num terraço, pintado de novo por cima do muro dele: a escada sobe pela frente do
    // muro e chega ao piso (antes, o muro cobria o último lance e ela acabava no pé dele)
    const chegam = (l, kk) => (o, y, m) => { for (const esc of l) if (Math.abs(esc[2] - y) < 0.5) escadaKumo(o, e, esc, kk, [y - 2 * kk, y + m + 1]); };
    // fundo: os terraços do alto, as escadarias até o cume e o pavilhão lá em cima
    const fundo = fileiraKumo(g, e, {k: kv * 0.6, ar: 0.34, frente: false, sem: 103, terracos: G.terracos.fundo, topo: H * 0.16,
      antes: o => { for (const esc of G.escadas.fundo) escadaKumo(o, e, esc, kv * 0.6); }, sobre: chegam(G.escadas.fundo, kv * 0.6)});
    e.R = sorteio(59); e.Rj = sorteio(60);
    pavilhaoKumo(fundo.o, e, M.cume[0], M.cume[1] + 1 * kv, 24 * kv * 0.6, kv * 0.6);
    fundo.aplicar();
    // meio: a galeria nas estacas, o templo grande e a torre de vigia (os marcos da silhueta)
    const meio = fileiraKumo(g, e, {k: kv * 0.8, ar: 0.2, frente: false, sem: 239, terracos: G.terracos.meio, topo: H * 0.34,
      antes: o => { for (const esc of G.escadas.meio) escadaKumo(o, e, esc, kv * 0.8); }, sobre: chegam(G.escadas.meio, kv * 0.8)});
    e.R = sorteio(61); e.Rj = sorteio(62);
    const [gx0, gx1, gy] = M.galeria, [tx, ty, tw, th] = M.templo, [rx, ry, rh] = M.torre;
    // a galeria começa e termina na pedra: a ponta esquerda vai até onde a pedra já cobre o alto dos telhados, com 5k de
    // folga (o piso, os telhados, as estacas e a sombra jogada ficam todos na pedra), e ela anda inteira para lá, do mesmo
    // tamanho
    let ga = gx0;
    while (ga < gx1 && G.pico(ga) > gy - 22 * kv * 0.8) ga += 0.5;
    ga = Math.max(gx0, ga + 5 * kv * 0.8);
    galeriaKumo(meio.o, e, ga, gx1 + (ga - gx0), gy, kv * 0.8);
    muroKumo(meio.o, e, tx - tw * 0.62, tx + tw * 0.62, ty, H * 0.05, kv * 0.8);
    chegam(G.escadas.meio, kv * 0.8)(meio.o, ty, H * 0.05);
    degrausKumo(meio.o, e, tx + tw * 0.12, ty, H * 0.05, 9 * kv * 0.8, kv * 0.8);
    temploKumo(meio.o, e, tx, ty, tw, th, kv * 0.8);
    torreKumo(meio.o, e, rx, ry, 20 * kv * 0.8, rh, P.paredes[0], P.telhas[0], kv * 0.8, true);
    bandeirinhasKumo(meio.o, e, [tx + tw * 0.2, ty - th * 0.66], [rx - 4 * kv, ry - rh * 0.86], kv * 0.8);
    meio.aplicar();
    // a névoa entre o meio e a frente: a frente fica na frente de verdade
    const d = g.createLinearGradient(0, H * 0.64, 0, H * 0.8);
    d.addColorStop(0, alfa(P.ceu[2], 0)); d.addColorStop(0.6, alfa(P.ceu[2], e.noite ? 0.14 : 0.22)); d.addColorStop(1, alfa(P.ceu[2], 0));
    ret(g, 0, H * 0.64, W, H * 0.16, d);
    // frente: os terraços de baixo, as casas maiores, e as bandeirinhas
    const frente = fileiraKumo(g, e, {k: kv, ar: 0, frente: true, sem: 413, terracos: G.terracos.frente, topo: H * 0.6});
    const [a, b] = G.terracos.frente;
    bandeirinhasKumo(frente.o, e, [a[0] + (a[1] - a[0]) * 0.3, a[2] - 26 * kv], [b[0] + (b[1] - b[0]) * 0.2, b[2] - 30 * kv], kv);
    frente.aplicar();
  }

  // ---- a frente: os penhascos de perto, o mar de nuvens e o galho ----
  function frenteKumo(g, e) {
    const {W, H, P, k, vx0, vw, chao, dpr, sx} = e, R = sorteio(909), perto = {...P, rocha: P.perto};
    // os penhascos de granito de perto emoldurando a janela (no lugar das árvores grandes de Konoha e das dunas de Suna): à
    // esquerda um alto e um baixo na frente dele; à direita um médio, embaixo do galho. Os pinheiros grandes se deitam para o
    // vão, abaixo do alto da janela (o canto do título fica livre) e longe do galho. Pintados à parte: a névoa do mar de
    // nuvens sobe no pé deles
    const c = document.createElement("canvas");
    c.width = Math.ceil(W * dpr); c.height = Math.ceil(H * dpr);
    const o = c.getContext("2d"); o.scale(dpr, dpr);
    for (const [cols, lado, hp] of [[[[vx0, H * 0.1, H * 0.34, 0.15, 2.4], [vx0 + H * 0.125, H * 0.05, H * 0.56, -0.2, 2]], 1, H * 0.14],
      [[[vx0 + vw, H * 0.11, H * 0.42, -0.1, 2.4], [vx0 + vw - H * 0.13, H * 0.055, H * 0.63, 0.2, 2]], -1, H * 0.13]]) {
      const tr = granitoKumo(o, R, cols, H + 4, perto, k * 1.3).sort((a, b) => topoKumo(a[0])[1] - topoKumo(b[0])[1]);
      tr.forEach(([t], i) => { const [x, y] = topoKumo(t); if (i) pinheiroKumo(o, R, x, y + 3 * k, H * 0.08, P.mata, P.tronco, k, lado); else pinheiroLadoKumo(o, R, x - lado * 3 * k, y + 3 * k, hp, lado, P, k); });
      for (const [x, y] of tr.saliencias) if (y < H * 0.8 && R() < 0.1) pinheiroKumo(o, R, x, y + 2 * k, H * (0.045 + R() * 0.03), P.mata, P.tronco, k, lado);
    }
    o.globalCompositeOperation = "source-atop";
    const nv = o.createLinearGradient(0, H * 0.6, 0, H * 0.86);
    nv.addColorStop(0, alfa(P.mar[1], 0)); nv.addColorStop(1, alfa(P.mar[1], e.noite ? 0.5 : 0.6));
    ret(o, 0, H * 0.6, W, H * 0.4, nv);
    g.drawImage(c, 0, 0, W, H);
    // o mar de nuvens embaixo, que sobe em morros nas bordas, no pé dos penhascos; a luz só do lado do sol
    const morro = (x, cx, l, a) => a * Math.exp(-(((x - cx) / l) ** 2));
    marKumo(g, R, -30, W + 30, H * 0.86, 8 * k, 2, P.mar, H + 2, x => morro(x, vx0 + vw * 0.04, H * 0.2, H * 0.11) + morro(x, vx0 + vw * 0.95, H * 0.17, H * 0.09), [sx, W * 0.6]);
    // a pintura se dissolve no chão da página (bokashi)
    const d = g.createLinearGradient(0, H * 0.84, 0, H);
    d.addColorStop(0, alfa(chao, 0)); d.addColorStop(0.45, alfa(chao, 0.42)); d.addColorStop(0.82, alfa(chao, 0.94)); d.addColorStop(1, alfa(chao, 1));
    ret(g, 0, H * 0.84, W, H * 0.16 + 2, d);
  }
  // o galho de pinheiro no canto de cima (de um pinheiro de escarpa fora do quadro): os ramos tortos de casca escura, com a
  // luz por cima, e as agulhas em tufos (a massa escura, o tom do meio e as pontas claras viradas para o sol). O ramo grande
  // no lugar e no tamanho do galho de Konoha e de Suna; os pendurados mais curtos, com poucos tufos espaçados, cada um num
  // graveto curto, um de cada lado, abertos para cima (para a luz), e o último na ponta (nada de graveto pelado); o da
  // esquerda, que nasce em cima do sol, é só um raminho curto: o sol do topo aparece inteiro, como em Suna
  function galhoKumo(g, e) {
    const {P, k, gx} = e, R = sorteio(11), ks = Math.max(0.7, k);
    const PT = (a, b) => [gx + a * ks, b * ks];
    const ramos = [[PT(40, -10), PT(-30, 22), PT(-96, 8), PT(-178, 34)], [PT(-40, 12), PT(-52, 30), PT(-46, 50), PT(-60, 72)],
      [PT(40, 40), PT(14, 52), PT(4, 74), PT(-4, 98)], [PT(-100, 14), PT(-108, 22), PT(-118, 28), PT(-130, 31)]];
    const tufos = [], gravetos = [];
    ramos.forEach(([a, b, c, d], j) => {
      g.strokeStyle = P.tronco[2]; g.lineWidth = (j ? 2.4 : 4.4) * ks; g.lineCap = "round"; g.beginPath(); g.moveTo(...a); g.bezierCurveTo(...b, ...c, ...d); g.stroke();
      if (!j) { g.strokeStyle = alfa(P.tronco[1], 0.8); g.lineWidth = 1.2 * ks; g.beginPath(); g.moveTo(a[0], a[1] - 1.4 * ks); g.bezierCurveTo(b[0], b[1] - 1.4 * ks, c[0], c[1] - 1.4 * ks, d[0], d[1] - 1.4 * ks); g.stroke(); }
      if (!j) for (let i = 0; i < 8; i++) { const [x, y] = bez(a, b, c, d, 0.22 + i / 8 * 0.8); tufos.push([x + (R() - 0.5) * 6 * ks, y + (R() - 0.3) * 6 * ks, (9 + R() * 5) * ks, 0]); }
      else for (let i = 0, q = j < 3 ? 3 : 2; i < q; i++) {   // (o da esquerda, que nasce em cima do sol, é um raminho curto)
        if (i === q - 1) { tufos.push([d[0], d[1] - 2 * ks, (9 + R() * 3) * ks, 1]); continue; }
        const [x, y] = bez(a, b, c, d, q < 3 ? 0.5 : 0.34 + i * 0.3), s = q < 3 || (i + j) % 2 === 0 ? -1 : 1, tx = x + s * (7 + R() * 3) * ks, ty = y - (3 + R() * 3) * ks;
        gravetos.push([x, y, tx, ty]); tufos.push([tx, ty, (9 + R() * 4) * ks, 1]);
      }
    });
    riscosKumo(g, gravetos, P.tronco[2], 1.4 * ks);
    // nos pendurados (`cima` = 1), o tufo abre para cima: as agulhas de baixo mais curtas e a massa escura mais alta
    const escuras = [], medias = [], claras = [];
    for (const [x, y, r, cima] of tufos) {
      elipse(g, x, y + r * (0.1 - cima * 0.16), r * 0.7, r * 0.42, 0, alfa(P.mata[0], 0.85));
      for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + R() * 0.3, l = r * (0.65 + R() * 0.35) * (cima && Math.sin(a) > 0.35 ? 0.5 : 1); escuras.push([x, y, x + Math.cos(a) * l, y + Math.sin(a) * l * 0.6]); }
      for (let i = 0; i < 11; i++) { const a = -2.9 + R() * 3, l = r * (0.5 + R() * 0.4); medias.push([x + r * 0.05, y - r * 0.08, x + Math.cos(a) * l, y - r * 0.08 + Math.sin(a) * l * 0.6]); }
      for (let i = 0; i < 6; i++) { const a = -1.7 + R() * 1.5, l = r * (0.4 + R() * 0.35); claras.push([x + r * 0.12, y - r * 0.12, x + r * 0.12 + Math.cos(a) * l, y - r * 0.12 + Math.sin(a) * l * 0.6]); }
    }
    riscosKumo(g, escuras, P.mata[0], 1.1 * ks);
    riscosKumo(g, medias, P.mata[1], 1 * ks);
    riscosKumo(g, claras, P.mata[2], 0.9 * ks);
    // duas pinhas penduradas
    for (const i of [3, 9]) {
      const [x, y] = tufos[i];
      elipse(g, x + 2 * ks, y + 7 * ks, 2.4 * ks, 3.6 * ks, 0.2, P.tronco[1]);
      elipse(g, x + 1.3 * ks, y + 6.4 * ks, 1.1 * ks, 2.6 * ks, 0.2, P.tronco[0]);
    }
  }

  // Kumogakure: os mesmos nomes de plano (o momentos.js põe a névoa, a fumaça e as lanternas entre eles), outra pintura
  const PLANOS_KUMO = [["ceu", ceuKumo], ["nuvens", nuvensKumo], ["serras", serrasKumo], ["vila", vilaKumo], ["frente", frenteKumo], ["galho", galhoKumo]];

  return {montar, limpar, retrato, pontos: () => pontos};
})();
