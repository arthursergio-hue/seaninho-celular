"use strict";
// A aldeia da Orquestradora (Konoha) no celular: a MESMA paisagem pintada em canvas do konoha-local\web\cena.js
// (cópia deste arquivo com 4 mudanças: monta onde a página mandar, de noite, ou de dia com `op.tema = "dia"` (07/12, o
// fundo trocável do fundo.js: a paleta DIA do cena.js l.48-60), sem ouvir a janela nem o tema, e sem o dispatchEvent).
// Paisagem original, sem personagem, símbolo nem prédio de anime. Cada pintura é uma vez por tamanho e tema.
// Referências (o nível, não a peça): folhagem em três valores (Kazuo Oga), perspectiva do ar (Firewatch), telhados e
// fios de ladeira (Onomichi, Jiufen), noite índigo com poucas janelas quentes (Kawase Hasui).
window.Aldeia = (() => {
  const semente = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  function sorteio(n) {   // mulberry32: o mesmo desenho a cada abertura
    let a = n >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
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
  // as serras de longe e o paredão de rocha com a cachoeira (rocha lisa: nada esculpido nela)
  function serras(g, e) {
    const {W, H, P, k, vx0, vw, dpr} = e, R = sorteio(311);
    const s0 = crista(R, W, 60 * k, H * 0.58, H * 0.06, [[vx0 + vw * 0.04, 150 * k, H * 0.22], [vx0 + vw * 0.8, 190 * k, H * 0.24], [vx0 + vw * 1.14, 150 * k, H * 0.2], [vx0 - vw * 0.4, 200 * k, H * 0.2]], 1.3);
    g.fillStyle = P.longe[0]; g.fill(new Path2D(fechar(curva(s0), W, H)));
    const neb = (y, a, op) => { const d = g.createLinearGradient(0, y, 0, y + a); d.addColorStop(0, alfa(P.ceu[2], 0)); d.addColorStop(0.55, alfa(P.ceu[2], op)); d.addColorStop(1, alfa(P.ceu[2], 0)); ret(g, 0, y, W, a, d); };
    neb(H * 0.36, H * 0.26, 0.72);

    const mesa = (x0, x1, topo, base, forcaAr, sem) => {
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
      // terraços: uma saliência clara com a sombra embaixo e mata em cima, em alturas diferentes
      for (let i = 0; i < 5; i++) {
        const x = x0 + (i + r() * 0.7) * w / 5, y = topo + (base - topo) * (0.18 + r() * 0.34), l = w * (0.08 + r() * 0.1);
        poli(o, [[x, y], [x + l, y - 2 * k], [x + l * 0.9, y + 5 * k], [x + l * 0.12, y + 6 * k]], P.rocha[3]);
        poli(o, [[x + l * 0.12, y + 6 * k], [x + l * 0.9, y + 5 * k], [x + l * 0.6, y + 17 * k], [x + l * 0.28, y + 14 * k]], alfa(P.rocha[2], 0.8));
        for (let j = 0; j < 3; j++) copa(o, r, x + l * (0.2 + j * 0.3), y - 3 * k, (6 + r() * 8) * k, (4 + r() * 4) * k, P.mataL, k * 0.65, 0.7);
      }
      for (let i = 0; i < 20; i++) copa(o, r, x0 + r() * w, topo + (base - topo) * (0.25 + r() * 0.7), (6 + r() * 12) * k, (4 + r() * 7) * k, P.mataL, k * 0.7, 0.5);
      o.restore();
      // a mata no alto do paredão
      for (let i = 0; i < crest.length - 1; i++) {
        const [ax, ay] = crest[i];
        copa(o, r, ax + w / passos / 2, ay - 1 * k, w / passos * (0.7 + r() * 0.4), (7 + r() * 8) * k, P.mataL, k * 0.72, 0.8);
        if (r() > 0.6) conifera(o, r, ax + r() * 20 * k, ay - 5 * k, (14 + r() * 14) * k, P.mataL, k);
      }
      o.globalCompositeOperation = "source-atop";
      const ar = o.createLinearGradient(0, topo, 0, base);
      ar.addColorStop(0, alfa(P.ar, forcaAr * 0.55)); ar.addColorStop(1, alfa(P.ar, Math.min(0.92, forcaAr * 2.1)));
      ret(o, 0, 0, W, H, ar);
      g.drawImage(c, 0, 0, W, H);
    };
    mesa(vx0 - vw * 0.56, vx0 - vw * 0.2, H * 0.4, H * 0.84, 0.36, 19);
    mesa(vx0 + vw * 0.94, vx0 + vw * 1.36, H * 0.44, H * 0.84, 0.36, 23);
    const m0 = vx0 + vw * 0.2, m1 = vx0 + vw * 0.66, topo = H * 0.29;
    mesa(m0, m1, topo, H * 0.82, 0.2, 7);
    // a cachoeira
    const ax = vx0 + vw * 0.505, aw = 13 * k, ay = topo + 3 * k, ab = H * 0.74;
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
    for (const [dx, dy, rx, ry] of [[-0.44, 0.66, 0.4, 0.17], [0.46, 0.62, 0.38, 0.16], [-0.18, 0.85, 0.46, 0.2], [0.3, 0.83, 0.42, 0.19], [0.04, 0.98, 0.36, 0.16], [0.02, 0.7, 0.4, 0.17]])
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
      astro: [n(sx), n(sy), n(sr)], galho: [n(gx), n(60 * k)], janela: [vx0, vx0 + vw], ms: 0};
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


  return {montar, limpar, pontos: () => pontos};
})();
