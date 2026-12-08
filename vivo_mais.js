"use strict";
// Blocos vivos no celular: os widgets de arrastar (07/12/2026, especificação C §4.5, tarefa C5). Carrega DEPOIS do
// vivo.js e registra as fábricas em Vivo.FAB; sem este arquivo (casca velha), o bloco mostra "widget não suportado" no
// lugar deles e o resto funciona. "Não crie, copie": são os widgets do web/vivo.js da Orquestradora do PC
// (C:\dev\konoha-local\web\vivo.js) e o estreito do web/vivo.css:
//  - ordenar: vivo.js l.254-318 (css l.96-109): ▲▼ sempre visíveis (o "(hover:none)" do css l.107 vale sempre no
//    celular), arrasto só pela alça ≡, setas do teclado com o item focado; os "fixos" não saem do lugar (aqui nem
//    empurrados: o item pula por cima deles);
//  - colunas: vivo.js l.319-367 (css l.111-128): no estreito, abas com a contagem ("Gostei (1) | Talvez (1) | Não (1)",
//    BLOCOS-VIVOS §8) e os botões "mover para" em cada carta; o arrasto (pela alça) solta numa aba ou numa coluna;
//    comentário por item;
//  - antes_depois: vivo.js l.369-389 (css l.130-142): no estreito as duas imagens empilhadas com o rótulo, "ampliar
//    antes · ampliar depois" e os botões do veredito; no largo, o divisor;
//  - tabela: vivo.js l.441-495 (css l.177-181): célula editável (o número inválido não entra e diz por quê), a soma no
//    rodapé, a seleção de uma ou várias linhas, a rolagem só dentro da tabela;
//  - planta: vivo.js l.497-530 (css l.182-185): pinos de 44 px, os modos ver / marcar / colocar, x e y em fração com 3
//    casas e o "maximo".
// As contas de cada um são puras (moverOrdem, passoOrdem, moverColuna, alternarVeredito, somaTabela, editarCelula,
// selecionarLinha, alternarPino, criarPino, tirarCriado) e rodam no Node (test_vivo_mais.cjs). Todo texto por textContent.
(function (raiz) {
"use strict";

const objeto = v => !!v && typeof v === "object" && !Array.isArray(v);
const copia = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const limita = (v, mn, mx) => Math.min(mx, Math.max(mn, v));
const tres = v => Math.round(limita(Number(v) || 0, 0, 1) * 1000) / 1000;
const MAX_PINOS = 100;

// ---- ordenar ------------------------------------------------------------------------------------------------------
// Leva `id` para a posição `para` (índice da lista inteira). Os fixos ficam no lugar de antes (nem empurrados); o alvo
// não pode ser um fixo. Devolve uma lista nova (igual à de antes quando não muda).
function moverOrdem(ordem, id, para, fixos) {
  const o = Array.isArray(ordem) ? ordem.slice() : [], fx = new Set(Array.isArray(fixos) ? fixos : []), de = o.indexOf(id), n = o.length;
  if (de < 0 || fx.has(id)) return o;
  para = limita(Math.round(Number(para) || 0), 0, n - 1);
  if (para === de || fx.has(o[para])) return o;
  const res = new Array(n).fill(undefined);
  o.forEach((x, i) => { if (fx.has(x)) res[i] = x; });
  res[para] = id;
  const resto = o.filter(x => !fx.has(x) && x !== id);
  let k = 0;
  for (let i = 0; i < n; i++) if (res[i] === undefined) res[i] = resto[k++];
  return res;
}
// Um passo para cima (-1) ou para baixo (+1), pulando os fixos; no fim da lista, não anda.
function passoOrdem(ordem, id, delta, fixos) {
  const o = Array.isArray(ordem) ? ordem : [], fx = new Set(Array.isArray(fixos) ? fixos : []), de = o.indexOf(id);
  if (de < 0 || fx.has(id) || !delta) return o.slice();
  let p = de + (delta < 0 ? -1 : 1);
  while (p >= 0 && p < o.length && fx.has(o[p])) p += delta < 0 ? -1 : 1;
  return p < 0 || p >= o.length ? o.slice() : moverOrdem(o, id, p, fixos);
}

// ---- colunas ------------------------------------------------------------------------------------------------------
// valor: {item: {coluna, comentario}}. Muda a coluna (se for uma das `colunas`) e/ou o comentário (até 300 letras).
function moverColuna(valor, id, coluna, comentario, colunas) {
  const v = objeto(valor) ? copia(valor) : {};
  if (!objeto(v[id])) return v;
  if (coluna !== undefined && coluna !== null) {
    if (Array.isArray(colunas) && !colunas.includes(coluna)) return v;
    v[id].coluna = String(coluna);
  }
  if (typeof comentario === "string") v[id].comentario = comentario.slice(0, 300);
  return v;
}
const contarColunas = (valor, colunas) => Object.fromEntries((colunas || []).map(c => [c, Object.values(objeto(valor) ? valor : {}).filter(x => objeto(x) && x.coluna === c).length]));

// ---- antes e depois -------------------------------------------------------------------------------------------------
const alternarVeredito = (v, ap, aprovar) => (Array.isArray(aprovar) && !aprovar.includes(ap) ? v : v === ap ? null : ap);

// ---- tabela -------------------------------------------------------------------------------------------------------
const valorCelula = (it, ed, rid, cid) => {
  const l = it.linhas.find(x => x.id === rid);
  return objeto(ed) && objeto(ed[rid]) && cid in ed[rid] ? ed[rid][cid] : l ? l[cid] : null;
};
// A soma de cada coluna com "total": "soma", com as edições por cima (o vazio conta 0).
function somaTabela(it, ed) {
  const out = {};
  for (const c of it.colunas) if (it.total && it.total[c.id] === "soma") out[c.id] = Math.round(it.linhas.reduce((s, l) => s + (Number(valorCelula(it, ed, l.id, c.id)) || 0), 0) * 1e6) / 1e6;
  return out;
}
// Edita uma célula: {ok, ed (as edições novas), msg}. Número inválido não entra; vazio volta ao original; igual ao
// original tira a edição (só vai o que mudou).
function editarCelula(it, ed, rid, cid, texto) {
  const e = objeto(ed) ? copia(ed) : {};
  const col = it.colunas.find(c => c.id === cid && c.editavel), linha = it.linhas.find(l => l.id === rid);
  if (!col || !linha) return {ok: false, ed: e, msg: "essa célula não se edita"};
  let x;
  if (col.tipo === "num") {
    const s = String(texto === undefined || texto === null ? "" : texto).trim().replace(",", ".");
    if (s === "") x = linha[cid];
    else {
      x = /^-?\d+(?:\.\d+)?$/.test(s) ? Number(s) : NaN;
      if (!Number.isFinite(x) || Math.abs(x) > 1e12) return {ok: false, ed: e, msg: `“${String(texto).slice(0, 20)}” não é um número: ficou o de antes`};
    }
  } else x = String(texto === undefined || texto === null ? "" : texto).slice(0, 80);
  if (x === linha[cid]) {
    if (e[rid]) { delete e[rid][cid]; if (!Object.keys(e[rid]).length) delete e[rid]; }
  } else {
    if (!e[rid]) e[rid] = {};
    e[rid][cid] = x;
  }
  return {ok: true, ed: e, msg: ""};
}
function selecionarLinha(it, sel, rid, marcado) {
  const s = Array.isArray(sel) ? sel.filter(i => it.linhas.some(l => l.id === i)) : [];
  if (it.selecionavel === "nenhuma" || !it.linhas.some(l => l.id === rid)) return s;
  if (it.selecionavel === "uma") return marcado ? [rid] : s.filter(i => i !== rid);
  return marcado ? (s.includes(rid) ? s : [...s, rid]) : s.filter(i => i !== rid);
}

// ---- planta -------------------------------------------------------------------------------------------------------
// valor: {marcados: [ids], criados: [{x, y, rotulo}]}
const nPinos = v => (v.marcados || []).length + (v.criados || []).length;
function alternarPino(it, valor, id) {
  const v = {marcados: [...(valor.marcados || [])], criados: copia(valor.criados || [])};
  if (it.modo !== "marcar" || !it.pinos.some(p => p.id === id)) return v;
  if (v.marcados.includes(id)) v.marcados = v.marcados.filter(x => x !== id);
  else if (it.maximo === null || it.maximo === undefined || nPinos(v) < it.maximo) v.marcados.push(id);
  return v;
}
function criarPino(it, valor, x, y) {
  const v = {marcados: [...(valor.marcados || [])], criados: copia(valor.criados || [])};
  if (!it.pode_criar || !Number.isFinite(Number(x)) || !Number.isFinite(Number(y))) return v;
  if ((it.maximo !== null && it.maximo !== undefined && nPinos(v) >= it.maximo) || v.criados.length >= MAX_PINOS) return v;
  v.criados.push({x: tres(x), y: tres(y), rotulo: ""});
  return v;
}
function tirarCriado(valor, k) {
  const v = {marcados: [...(valor.marcados || [])], criados: copia(valor.criados || [])};
  if (k >= 0 && k < v.criados.length) v.criados.splice(k, 1);
  return v;
}

// ==== as fábricas (só no navegador; registradas no Vivo.FAB) ==========================================================
const V = raiz.Vivo || (typeof module !== "undefined" && typeof require === "function" ? (() => { try { return require("./vivo.js"); } catch (e) { return null; } })() : null);
const FAB = {};
if (V && V._ui) {
  const {el, btn, ico, I, fmt, reduz, flip, arrasto, igual} = V._ui;
  const leitor = () => { const p = el("p", "vv-sr"); p.setAttribute("aria-live", "polite"); return p; };

  FAB.ordenar = (it, c) => {
    const porId = Object.fromEntries(it.itens.map(x => [x.id, x])), fixos = it.fixos || [], a = V.ajustar(it, c.v0);
    let ordem = a.valor.slice();
    const caixa = el("div", "vv-ord"), ol = el("ol", "vv-ord-l"), nos = {}, fala = leitor();
    ol.setAttribute("aria-label", it.titulo || "ordem");
    const pinta = () => {
      [...ol.children].forEach((li, i) => {
        const id = li.dataset.id, fixo = fixos.includes(id);
        li.dataset.n = i + 1;
        li.querySelector(".vv-pos").textContent = String(i + 1);
        li.setAttribute("aria-label", `${porId[id].rotulo}, posição ${i + 1} de ${ordem.length}${fixo ? ", fixo" : ""}`);
        li.querySelector("[data-ord='sobe']").disabled = fixo || igual(passoOrdem(ordem, id, -1, fixos), ordem);
        li.querySelector("[data-ord='desce']").disabled = fixo || igual(passoOrdem(ordem, id, 1, fixos), ordem);
      });
    };
    const aplicar = (nova, quem) => {
      if (igual(nova, ordem)) return false;
      flip(ol, "li", () => { for (const id of nova) ol.append(nos[id]); });
      ordem = nova; pinta(); c.tocar();
      fala.textContent = `${porId[quem].rotulo}: posição ${ordem.indexOf(quem) + 1} de ${ordem.length}`;
      return true;
    };
    for (const id of ordem) {
      const x = porId[id], fixo = fixos.includes(id), li = el("li", "vv-ord-i" + (fixo ? " fixo" : ""));
      li.dataset.id = id; li.tabIndex = 0;
      const g = el("span", "vv-grip"); g.dataset.toque = "1"; g.setAttribute("aria-hidden", "true"); g.append(ico(I.grip));
      const t = el("span", "vv-ord-t"); t.append(el("b", "", x.rotulo));
      if (x.nota) t.append(el("small", "", x.nota));
      if (fixo) t.append(el("small", "vv-fixo", "fixo"));
      const ud = el("span", "vv-ord-ud");
      const s = btn("", "", () => { aplicar(passoOrdem(ordem, id, -1, fixos), id); (s.disabled ? li : s).focus({preventScroll: true}); });
      const d = btn("", "", () => { aplicar(passoOrdem(ordem, id, 1, fixos), id); (d.disabled ? li : d).focus({preventScroll: true}); });
      s.dataset.ord = "sobe"; d.dataset.ord = "desce";
      s.append(ico(I.cima)); d.append(ico(I.baixo)); s.setAttribute("aria-label", "subir " + x.rotulo); d.setAttribute("aria-label", "descer " + x.rotulo);
      ud.append(s, d);
      li.append(el("span", "vv-pos"), g, t, ud);
      li.addEventListener("keydown", e => {
        if (e.target !== li || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
        e.preventDefault(); aplicar(passoOrdem(ordem, id, e.key === "ArrowUp" ? -1 : 1, fixos), id); li.focus({preventScroll: true});
      });
      if (!fixo) {   // o arrasto (vivo.js l.288-309): o item segue o dedo; os outros abrem espaço; os fixos não se mexem
        let grab = 0, desloc = 0, antes = null;
        arrasto(li, e => {
          li.style.transform = "";
          const r = li.getBoundingClientRect(), topo = e.clientY - grab, centro = topo + r.height / 2;
          const outros = [...ol.children].filter(f => f !== li);
          let para = outros.length;
          for (let k = 0; k < outros.length; k++) { const b = outros[k].getBoundingClientRect(); if (centro < b.top + b.height / 2) { para = k; break; } }
          const nova = moverOrdem(ordem, id, para, fixos);
          if (!igual(nova, ordem)) { flip(ol, "li", () => { for (const k2 of nova) ol.append(nos[k2]); }, li); ordem = nova; pinta(); }
          desloc = topo - li.getBoundingClientRect().top;
          li.style.transform = `translateY(${desloc}px)`;
        }, (e, e0, cancelou) => {
          li.classList.remove("arrastando"); li.style.transform = "";
          if (!reduz() && li.animate) li.animate([{transform: `translateY(${desloc}px)`}, {transform: "none"}], {duration: 160});
          if (cancelou && antes) { for (const k2 of antes) ol.append(nos[k2]); ordem = antes; pinta(); }
          else if (!igual(antes, ordem)) { c.tocar(); fala.textContent = `${x.rotulo}: posição ${ordem.indexOf(id) + 1} de ${ordem.length}`; }
        }, e0 => { antes = ordem.slice(); grab = e0.clientY - li.getBoundingClientRect().top; li.classList.add("arrastando"); });
      }
      nos[id] = li; ol.append(li);
    }
    pinta();
    caixa.append(el("div", "vv-ord-ex", "▲ " + it.topo_rotulo), ol, el("div", "vv-ord-ex", "▼ " + it.base_rotulo), fala);
    return {el: caixa, valor: () => ordem.slice(), ajuste: a.ajuste,
      definir: x => { ordem = V.ajustar(it, x).valor; for (const k of ordem) ol.append(nos[k]); pinta(); }};
  };

  FAB.colunas = (it, c) => {
    const a = V.ajustar(it, c.v0), cid = it.colunas.map(x => x.id), porCol = Object.fromEntries(it.colunas.map(x => [x.id, x]));
    let v = copia(a.valor);
    const caixa = el("div", "vv-colw"), abas = el("div", "vv-abas"), cols = el("div", "vv-cols"), fala = leitor();
    abas.setAttribute("role", "tablist"); abas.setAttribute("aria-label", it.titulo || "colunas");
    // a aba aberta: a coluna com mais itens (onde eles começam, como "Talvez"); empate, a primeira
    const contagem = () => contarColunas(v, cid);
    let aba = cid.reduce((m, k) => (contagem()[k] > contagem()[m] ? k : m), cid[0]);
    const zonas = {}, secs = {}, abasEl = {}, cartas = {};
    const pinta = () => {
      const n = contagem();
      for (const k of cid) {
        abasEl[k].querySelector(".vv-aba-n").textContent = String(n[k]);
        abasEl[k].setAttribute("aria-selected", String(k === aba)); abasEl[k].tabIndex = k === aba ? 0 : -1;
        abasEl[k].setAttribute("aria-label", `${porCol[k].rotulo}: ${n[k]}`);
        secs[k].querySelector(".vv-col-n").textContent = String(n[k]);
        secs[k].classList.toggle("vazia", !n[k]); secs[k].classList.toggle("fora-aba", k !== aba);
      }
    };
    const escolherAba = k => { aba = k; pinta(); };
    const poe = (id, col) => {
      const nova = moverColuna(v, id, col, undefined, cid);
      if (igual(nova, v)) return;
      flip(cols, ".vv-carta", () => {
        v = nova; zonas[col].append(cartas[id]); cartas[id].dataset.col = col;
        cartas[id].querySelectorAll(".vv-mv button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.col === col)));
      }, cartas[id]);
      pinta(); c.tocar();
      fala.textContent = `${it.itens.find(x => x.id === id).rotulo} foi para ${porCol[col].rotulo}`;
      if (!reduz()) { abasEl[col].classList.add("recebeu"); setTimeout(() => abasEl[col].classList.remove("recebeu"), 700); }
    };
    for (const col of it.colunas) {
      const b = btn("vv-aba", "", () => escolherAba(col.id));
      b.setAttribute("role", "tab"); b.dataset.col = col.id; if (col.tom) b.dataset.tom = col.tom;
      b.append(el("span", "vv-aba-r", col.rotulo), el("b", "vv-aba-n", "0"));
      b.addEventListener("keydown", e => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        const k = cid[(cid.indexOf(col.id) + (e.key === "ArrowRight" ? 1 : cid.length - 1)) % cid.length];
        escolherAba(k); abasEl[k].focus();
      });
      abasEl[col.id] = b; abas.append(b);
      const s = el("section", "vv-col"); s.dataset.id = col.id; if (col.tom) s.dataset.tom = col.tom;
      s.setAttribute("role", "tabpanel"); s.setAttribute("aria-label", col.rotulo);
      const h = el("header"); h.append(el("b", "", col.rotulo), el("span", "vv-col-n", "0"));
      const z = el("div", "vv-col-z");
      zonas[col.id] = z; secs[col.id] = s; s.append(h, z, el("p", "vv-col-vazio", "Nada aqui")); cols.append(s);
    }
    for (const x of it.itens) {
      const ca = el("article", "vv-carta"); ca.dataset.id = x.id; ca.dataset.col = v[x.id].coluna;
      if (x.imagem) { const w = el("div", "vv-carta-img"), lu = c.lupa(x.imagem, x.rotulo); w.append(c.imagem(x.imagem, x.rotulo)); if (lu) w.append(lu); ca.append(w); }
      const cab = el("div", "vv-carta-cab"), g = el("span", "vv-grip"); g.dataset.toque = "1"; g.setAttribute("aria-hidden", "true"); g.append(ico(I.grip));
      cab.append(el("b", "vv-carta-t", x.rotulo), g); ca.append(cab);
      const mv = el("div", "vv-mv"); mv.setAttribute("role", "group"); mv.setAttribute("aria-label", "mover " + x.rotulo + " para");
      for (const col of it.colunas) {
        const b = btn("", col.rotulo, () => poe(x.id, col.id)); b.dataset.col = col.id; if (col.tom) b.dataset.tom = col.tom;
        b.setAttribute("aria-pressed", String(v[x.id].coluna === col.id)); mv.append(b);
      }
      ca.append(mv);
      if (it.comentario_por_item) {
        const t = el("input", "vv-campo vv-mini"); t.type = "text"; t.maxLength = 300; t.placeholder = "comentário…"; t.value = v[x.id].comentario;
        t.setAttribute("aria-label", "comentário sobre " + x.rotulo);
        t.addEventListener("input", () => { v = moverColuna(v, x.id, undefined, t.value); c.tocar(); });
        ca.append(t);
      }
      // o arrasto (vivo.js l.349-362): um fantasma segue o dedo; solta numa coluna (largo) ou numa aba (estreito)
      let fantasma = null, sobre = null;
      arrasto(ca, e => {
        fantasma.style.transform = `translate(${e.clientX - fantasma._gx}px,${e.clientY - fantasma._gy}px) rotate(2deg)`;
        const alvo = document.elementFromPoint(e.clientX, e.clientY), z = alvo && alvo.closest(".vv-col:not(.fora-aba), .vv-aba");
        const novo = z && caixa.contains(z) ? z : null;
        if (novo !== sobre) { if (sobre) sobre.classList.remove("alvo"); sobre = novo; if (sobre) sobre.classList.add("alvo"); }
      }, (e, e0, cancelou) => {
        if (fantasma) fantasma.remove();
        fantasma = null; ca.classList.remove("arrastando");
        if (sobre) sobre.classList.remove("alvo");
        if (!cancelou && sobre) poe(x.id, sobre.dataset.id || sobre.dataset.col);
        sobre = null;
      }, e0 => {
        const r = ca.getBoundingClientRect();
        fantasma = ca.cloneNode(true); fantasma.classList.add("vv-fantasma"); fantasma.setAttribute("aria-hidden", "true");
        fantasma.style.width = r.width + "px"; fantasma.style.left = r.left + "px"; fantasma.style.top = r.top + "px";
        fantasma._gx = e0.clientX; fantasma._gy = e0.clientY; ca.classList.add("arrastando"); document.body.append(fantasma);
      });
      cartas[x.id] = ca; zonas[v[x.id].coluna].append(ca);
    }
    pinta();
    caixa.append(abas, cols, fala);
    return {el: caixa, valor: () => copia(v), ajuste: a.ajuste,
      definir: x => { v = V.ajustar(it, x).valor; for (const id in v) { zonas[v[id].coluna].append(cartas[id]); cartas[id].querySelectorAll(".vv-mv button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.col === v[id].coluna))); } pinta(); }};
  };

  FAB.antes_depois = (it, c) => {
    const a = V.ajustar(it, c.v0);
    let v = a.valor;
    const caixa = el("div", "vv-ad"), pal = el("div", "vv-ad-palco");
    const ia = c.imagem(it.antes, it.rotulo_antes), id = c.imagem(it.depois, it.rotulo_depois);
    ia.classList.add("vv-ad-a"); id.classList.add("vv-ad-d");
    const r = el("input", "vv-ad-range"); r.type = "range"; r.min = 0; r.max = 100; r.value = it.divisor; r.setAttribute("aria-label", "divisor entre antes e depois");
    const linha = el("i", "vv-ad-linha"), la = el("span", "vv-ad-et a", it.rotulo_antes), ld = el("span", "vv-ad-et d", it.rotulo_depois);
    const pos = () => pal.style.setProperty("--pos", r.value + "%");
    r.addEventListener("input", pos); pos();
    pal.append(ia, la, id, ld, linha, r); caixa.append(pal);
    const amp = el("div", "vv-ad-amp");
    amp.append(btn("vv-link", "ampliar antes", () => c.ampliar(it.antes, `${it.titulo || "Antes"} · ${it.rotulo_antes}`)),
      btn("vv-link", "ampliar depois", () => c.ampliar(it.depois, `${it.titulo || "Depois"} · ${it.rotulo_depois}`)));
    caixa.append(amp);
    const bs = {};
    const pinta = () => { for (const k in bs) { bs[k].setAttribute("aria-pressed", String(v === k)); bs[k].classList.toggle("on", v === k); } };
    if (it.aprovar.length) {
      const g = el("div", "vv-veredito"); g.setAttribute("role", "group"); g.setAttribute("aria-label", "veredito");
      for (const ap of it.aprovar) { const b = btn("vv-vb", ap, () => { v = alternarVeredito(v, ap, it.aprovar); pinta(); c.tocar(); }); bs[ap] = b; g.append(b); }
      caixa.append(g);
    }
    pinta();
    return {el: caixa, valor: () => v, ajuste: a.ajuste, definir: x => { v = V.ajustar(it, x).valor; pinta(); }};
  };

  FAB.tabela = (it, c) => {
    const a = V.ajustar(it, c.v0);
    let ed = copia(a.valor.linhas_editadas), sel = a.valor.selecionadas.slice(), ordem = {col: null, asc: true};
    const caixa = el("div", "vv-tabw"), wrap = el("div", "vv-tab-wrap"), t = el("table", "vv-tab"), thead = el("thead"), trh = el("tr"), tb = el("tbody"), tf = el("tfoot");
    const aviso = el("p", "vv-tab-aviso"); aviso.setAttribute("role", "status");
    const corpo = () => {
      const ls = it.linhas.slice();
      if (ordem.col) {
        const col = ordem.col;
        ls.sort((x, y) => {
          const p = valorCelula(it, ed, x.id, col.id), q = valorCelula(it, ed, y.id, col.id);
          return (col.tipo === "num" ? (Number(p) || 0) - (Number(q) || 0) : String(p).localeCompare(String(q), "pt-BR")) * (ordem.asc ? 1 : -1);
        });
      }
      tb.replaceChildren(...ls.map(l => {
        const tr = el("tr"); if (sel.includes(l.id)) tr.classList.add("sel");
        if (it.selecionavel !== "nenhuma") {
          const td = el("td", "vv-tab-s"), lab = el("label"), b = el("input");
          b.type = it.selecionavel === "uma" ? "radio" : "checkbox"; b.name = "sel-" + it.id + "-" + Math.random().toString(36).slice(2, 6);
          b.checked = sel.includes(l.id); b.setAttribute("aria-label", "selecionar a linha " + (l[it.colunas[0].id] ?? l.id));
          b.addEventListener("change", () => { sel = selecionarLinha(it, sel, l.id, b.checked); c.tocar(); corpo(); });
          lab.append(b); td.append(lab); tr.append(td);
        }
        for (const col of it.colunas) {
          const td = el("td", col.tipo === "num" ? "n" : ""), x = valorCelula(it, ed, l.id, col.id);
          if (col.editavel) {
            const i = el("input", "vv-campo vv-cel");
            i.type = "text"; i.inputMode = col.tipo === "num" ? "decimal" : "text"; i.value = x === null || x === undefined ? "" : String(x);
            i.setAttribute("aria-label", `${col.rotulo} de ${l[it.colunas[0].id] ?? l.id}`);
            if (ed[l.id] && col.id in ed[l.id]) i.classList.add("edit");
            i.addEventListener("change", () => {
              const r = editarCelula(it, ed, l.id, col.id, i.value);
              if (!r.ok) { aviso.textContent = r.msg; i.classList.add("erro"); const y = valorCelula(it, ed, l.id, col.id); i.value = y === null || y === undefined ? "" : String(y); return; }
              aviso.textContent = ""; i.classList.remove("erro");
              ed = r.ed; c.tocar(); total();
              const y = valorCelula(it, ed, l.id, col.id); i.value = y === null || y === undefined ? "" : String(y);
              i.classList.toggle("edit", !!(ed[l.id] && col.id in ed[l.id]));
            });
            td.append(i);
          } else td.textContent = col.tipo === "num" && x !== null && x !== undefined ? fmt(x) : String(x === null || x === undefined ? "" : x);
          tr.append(td);
        }
        return tr;
      }));
    };
    const total = () => {
      if (!Object.keys(it.total).length) return;
      const s = somaTabela(it, ed), tr = el("tr");
      if (it.selecionavel !== "nenhuma") tr.append(el("td"));
      it.colunas.forEach((col, k) => { const td = el("td", col.tipo === "num" ? "n" : ""); if (col.id in s) td.textContent = fmt(s[col.id]); else if (!k) td.textContent = "Total"; tr.append(td); });
      tf.replaceChildren(tr);
    };
    if (it.selecionavel !== "nenhuma") { const th = el("th"); th.append(el("span", "vv-sr", "seleção")); trh.append(th); }
    for (const col of it.colunas) {
      const th = el("th", col.tipo === "num" ? "n" : ""); th.scope = "col";
      if (it.ordenavel) {
        const b = btn("vv-th", col.rotulo, () => {
          ordem = {col, asc: ordem.col === col ? !ordem.asc : true};
          trh.querySelectorAll("th").forEach(x => x.removeAttribute("aria-sort"));
          th.setAttribute("aria-sort", ordem.asc ? "ascending" : "descending"); corpo();
        });
        th.append(b);
      } else th.textContent = col.rotulo;
      trh.append(th);
    }
    thead.append(trh); t.append(thead, tb, tf); wrap.append(t); caixa.append(wrap, aviso); corpo(); total();
    return {el: caixa, valor: () => copia({linhas_editadas: ed, selecionadas: sel}), ajuste: a.ajuste};
  };

  FAB.planta = (it, c) => {
    const a = V.ajustar(it, c.v0);
    let val = copia(a.valor);
    const caixa = el("div", "vv-planta"), palco = el("div", "vv-pl-palco" + (it.pode_criar ? " criar" : "")), box = c.imagem(it.imagem, it.titulo || "planta");
    const pins = el("div", "vv-pl-pins"), info = el("div", "vv-resumo"), fala = leitor();
    box.classList.add("vv-pl-img");
    palco.append(box, pins);
    const lu = c.lupa(it.imagem, it.titulo || "planta");
    if (lu) palco.append(lu);
    const cheio = () => it.maximo !== null && it.maximo !== undefined && nPinos(val) >= it.maximo;
    const pinta = () => {
      pins.replaceChildren();
      it.pinos.forEach((p, k) => {
        const on = val.marcados.includes(p.id);
        const b = btn("vv-pino" + (on ? " on" : ""), "", () => {
          const nova = alternarPino(it, val, p.id);
          if (igual(nova, val)) { fala.textContent = cheio() ? `Já são ${it.maximo}: tire um antes` : ""; return; }
          val = nova; pinta(); c.tocar();
        });
        b.append(el("span", "", String(k + 1)));
        b.style.left = p.x * 100 + "%"; b.style.top = p.y * 100 + "%";
        b.setAttribute("aria-label", `${p.rotulo || "pino " + (k + 1)}${on ? ", marcado" : ""}`); b.setAttribute("aria-pressed", String(on));
        if (it.modo !== "marcar") b.disabled = true;
        pins.append(b);
      });
      val.criados.forEach((p, k) => {
        const b = btn("vv-pino on novo", "", () => { val = tirarCriado(val, k); pinta(); c.tocar(); });
        b.append(el("span", "", "+"));
        b.style.left = p.x * 100 + "%"; b.style.top = p.y * 100 + "%"; b.setAttribute("aria-label", "tirar este pino");
        pins.append(b);
      });
      const n = nPinos(val);
      info.textContent = `${n} marcado${n === 1 ? "" : "s"}` + (it.maximo !== null && it.maximo !== undefined ? ` (máx. ${it.maximo})` : "") + (it.pode_criar ? " · toque na imagem para colocar" : "");
    };
    if (it.pode_criar) palco.addEventListener("click", e => {
      if (e.target.closest(".vv-pino") || e.target.closest(".vv-lupa")) return;
      const r = box.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const nova = criarPino(it, val, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
      if (igual(nova, val)) { fala.textContent = cheio() ? `Já são ${it.maximo}: tire um antes` : ""; return; }
      val = nova; pinta(); c.tocar();
    });
    caixa.append(palco, info, fala); pinta();
    return {el: caixa, valor: () => copia(val), ajuste: a.ajuste};
  };

  Object.assign(V.FAB, FAB);
}

const CSS = `
/* os widgets de arrastar dos blocos vivos (vivo_mais.js; o estreito do vivo.css da Orquestradora, no tema escuro) */
.vv-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.vv-grip{width:44px;height:44px;flex:none;display:grid;place-items:center;color:var(--muted);touch-action:none;cursor:grab}
/* ordenar */
.vv-ord{display:flex;flex-direction:column;gap:4px}
.vv-ord-ex{font-size:12.5px;color:var(--muted);text-transform:uppercase;letter-spacing:.06em}
.vv-ord-l{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px}
.vv-ord-i{position:relative;display:flex;align-items:center;gap:4px;min-height:52px;padding:4px 4px 4px 8px;border:1px solid var(--stroke-2);border-radius:12px;
  background:rgba(255,255,255,.04);user-select:none;-webkit-user-select:none;touch-action:pan-y}
.vv-ord-i .vv-pos{width:28px;height:28px;flex:none;display:grid;place-items:center;border-radius:50%;background:var(--glass-2);box-shadow:inset 0 0 0 1px var(--stroke-2);font-size:13px;font-weight:750;font-variant-numeric:tabular-nums}
.vv-ord-t{display:flex;flex-direction:column;flex:1;min-width:0}.vv-ord-t b{font-size:15px;overflow-wrap:anywhere}.vv-ord-t small{color:var(--muted);font-size:12.5px}
.vv-fixo{color:var(--gold-2)!important}
.vv-ord-ud{display:flex;gap:2px;flex:none}
.vv-ord-ud button{width:44px;height:44px;display:grid;place-items:center;padding:0;border-radius:50%;border:1px solid var(--stroke-2);background:var(--glass-2)}
.vv-ord-ud button:disabled{opacity:.3;cursor:default}
.vv-ord-i.fixo{background:rgba(255,255,255,.02);border-style:dashed}.vv-ord-i.fixo .vv-grip{opacity:.3;cursor:default}
.vv-ord-i.arrastando{z-index:5;border-color:var(--gold);background:#13264F;box-shadow:0 10px 28px rgba(0,0,0,.55);transition:none}
/* colunas: no largo as colunas lado a lado; no estreito, as abas com a contagem e uma coluna por vez */
.vv-colw{display:flex;flex-direction:column;gap:8px;min-width:0}
.vv-abas{display:none}
.vv-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,11rem),1fr));gap:8px;align-items:start}
.vv-col{display:flex;flex-direction:column;gap:8px;min-height:7rem;padding:8px;border:1px dashed var(--stroke-2);border-radius:12px;background:rgba(255,255,255,.03)}
.vv-col header{display:flex;justify-content:space-between;align-items:center;font-size:14px}
.vv-col[data-tom=ok] header b{color:#86E8AE}.vv-col[data-tom=erro] header b{color:#FFA49C}
.vv-col-n{font-size:12.5px;color:var(--muted);background:var(--glass-2);border-radius:99px;padding:0 8px}
.vv-col-z{display:flex;flex-direction:column;gap:8px;min-height:2rem}
.vv-col-vazio{display:none;margin:0;font-size:13px;color:var(--muted)}
.vv-col.vazia .vv-col-vazio{display:block}
.vv-col.alvo,.vv-aba.alvo{outline:2px solid #8FD0FF;outline-offset:1px;background:rgba(143,208,255,.12)}
.vv-carta{display:flex;flex-direction:column;gap:6px;padding:8px;border:1px solid var(--stroke-2);border-radius:12px;background:rgba(255,255,255,.05);box-shadow:0 2px 10px rgba(0,0,0,.25);user-select:none;-webkit-user-select:none}
.vv-carta-img{position:relative;aspect-ratio:16/10;border-radius:8px;overflow:hidden;background:rgba(255,255,255,.06)}
.vv-carta-cab{display:flex;align-items:center;gap:4px}
.vv-carta-t{flex:1;min-width:0;font-size:14.5px;overflow-wrap:anywhere}
.vv-carta.arrastando{opacity:.35}
.vv-fantasma{position:fixed;z-index:60;margin:0;pointer-events:none;opacity:.95;box-shadow:0 14px 34px rgba(0,0,0,.6)}
.vv-mv{display:flex;gap:4px}
.vv-mv button{flex:1 1 0;min-width:0;min-height:44px;padding:0 6px;border:1px solid var(--stroke-2);border-radius:999px;font-size:13px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vv-mv button[aria-pressed=true]{background:var(--ink);border-color:var(--ink);color:#0B1E3F;font-weight:650}
.vv-mv button[aria-pressed=true][data-tom=ok]{background:var(--green);border-color:var(--green);color:#06210F}
.vv-mv button[aria-pressed=true][data-tom=erro]{background:var(--coral);border-color:var(--coral);color:#2A0603}
.vv-mini{min-height:44px;font-size:16px}
@media (max-width:640px){
  .vv-abas{display:flex;gap:3px;padding:3px;border-radius:999px;border:1px solid var(--stroke);background:rgba(0,0,0,.25);overflow-x:auto}
  .vv-aba{flex:1 0 auto;min-width:0;min-height:44px;display:flex;align-items:center;justify-content:center;gap:6px;padding:0 10px;border-radius:999px;font-size:13.5px;font-weight:650;color:var(--muted)}
  .vv-aba-n{min-width:20px;padding:0 6px;border-radius:99px;background:var(--glass-2);font-size:12.5px;font-variant-numeric:tabular-nums}
  .vv-aba[aria-selected=true]{background:var(--glass-2);color:var(--ink);box-shadow:inset 0 0 0 1px var(--stroke-2)}
  .vv-aba[data-tom=ok][aria-selected=true] .vv-aba-r{color:#86E8AE}.vv-aba[data-tom=erro][aria-selected=true] .vv-aba-r{color:#FFA49C}
  .vv-aba.recebeu{animation:vv-recebe .7s ease-out}
  .vv-cols{display:block}
  .vv-col{min-height:0;padding:0;border:0;background:none}
  .vv-col header{display:none}
  .vv-col.fora-aba{display:none}
}
@keyframes vv-recebe{0%{background:rgba(72,214,128,.45)}}
/* antes e depois: o divisor no largo; empilhado no estreito */
.vv-ad{display:flex;flex-direction:column;gap:8px}
.vv-ad-palco{--pos:50%;position:relative;aspect-ratio:16/10;border-radius:12px;overflow:hidden;background:rgba(255,255,255,.06);user-select:none;-webkit-user-select:none}
.vv-ad-palco .vv-imgbox{position:absolute;inset:0}
.vv-ad-d{clip-path:inset(0 0 0 var(--pos))}
.vv-ad-linha{position:absolute;top:0;bottom:0;left:var(--pos);width:3px;margin-left:-1.5px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.3);pointer-events:none}
.vv-ad-et{position:absolute;top:8px;z-index:1;font-size:12.5px;font-weight:650;color:#fff;background:rgba(8,14,30,.72);border-radius:999px;padding:2px 10px;pointer-events:none}
.vv-ad-et.a{left:8px}.vv-ad-et.d{right:8px}
.vv-ad-range{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:ew-resize;-webkit-appearance:none;appearance:none}
.vv-ad-amp{display:flex;gap:12px;flex-wrap:wrap}
.vv-veredito{display:flex;gap:8px;flex-wrap:wrap}
.vv-vb{min-height:44px;padding:0 20px;border:1.5px solid var(--stroke-2);border-radius:999px;font-weight:650}
.vv-vb.on{background:var(--ink);border-color:var(--ink);color:#0B1E3F}
@media (max-width:520px){
  .vv-ad-palco{aspect-ratio:auto;display:flex;flex-direction:column;gap:6px;overflow:visible;background:none}
  .vv-ad-palco .vv-imgbox{position:relative;inset:auto;aspect-ratio:16/10;border-radius:12px;overflow:hidden;clip-path:none}
  .vv-ad-linha,.vv-ad-range{display:none}
  .vv-ad-et{position:relative;top:auto;left:auto!important;right:auto!important;align-self:flex-start;margin:-36px 0 8px 8px}
}
/* tabela: a rolagem fica dentro dela */
.vv-tabw{display:flex;flex-direction:column;gap:4px;min-width:0}
.vv-tab-wrap{overflow-x:auto;border:1px solid var(--stroke);border-radius:12px;overscroll-behavior-x:contain}
.vv-tab{border-collapse:collapse;width:100%;font-size:14px}
.vv-tab th,.vv-tab td{padding:3px 8px;border-bottom:1px solid var(--stroke);text-align:left;white-space:nowrap}
.vv-tab .n{text-align:right;font-variant-numeric:tabular-nums}
.vv-tab thead th{background:rgba(255,255,255,.06);font-weight:650}
.vv-th{min-height:44px;min-width:44px;padding:0 2px;font-weight:650;color:var(--ink);text-align:left}
.vv-tab th[aria-sort] .vv-th::after{content:" ▲"}.vv-tab th[aria-sort=descending] .vv-th::after{content:" ▼"}
.vv-tab tfoot td{font-weight:750;background:rgba(255,255,255,.06)}
.vv-tab tr.sel{background:rgba(143,208,255,.1)}
.vv-tab-s{width:44px;padding:0!important}.vv-tab-s label{display:grid;place-items:center;width:44px;height:44px;cursor:pointer}
.vv-tab-s input{width:20px;height:20px;margin:0;accent-color:var(--gold)}
.vv-cel{width:5.5rem;min-height:44px;padding:.3rem .5rem;text-align:right}
.vv-cel.edit{border-color:var(--gold-2);background:rgba(246,215,126,.1)}.vv-cel.erro{border-color:var(--coral)}
.vv-tab-aviso{margin:0;font-size:12.5px;color:#FFA49C}.vv-tab-aviso:empty{display:none}
/* planta: os pinos de 44 px por cima da imagem */
.vv-planta{display:flex;flex-direction:column;gap:6px}
.vv-pl-palco{position:relative;min-height:120px;border-radius:12px;overflow:hidden;background:rgba(255,255,255,.06)}
.vv-pl-palco.criar{cursor:crosshair}
.vv-pl-palco .vv-imgbox.vv-pl-img{height:auto}
.vv-pl-palco .vv-pl-img .vv-img{height:auto;object-fit:contain}
.vv-pl-pins{position:absolute;inset:0;pointer-events:none}
.vv-pino{position:absolute;width:44px;height:44px;transform:translate(-50%,-50%);display:grid;place-items:center;padding:0;border-radius:50%;pointer-events:auto}
.vv-pino span{width:28px;height:28px;display:grid;place-items:center;border-radius:50%;border:2px solid #fff;background:rgba(8,14,30,.66);color:#fff;font-size:12.5px;font-weight:750;box-shadow:0 2px 8px rgba(0,0,0,.45)}
.vv-pino.on span{background:var(--gold);color:#241A02}.vv-pino.novo span{background:var(--green);color:#06210F}
.vv-pino:disabled{cursor:default}
@media (prefers-reduced-motion:reduce){.vv-ord *,.vv-colw *,.vv-ad *,.vv-planta *,.vv-fantasma,.vv-ord *::before,.vv-colw *::before,.vv-ad *::after{animation:none!important;transition:none!important}}
`;
function instalarCss(doc) {
  doc = doc || (typeof document !== "undefined" ? document : null);
  if (!doc || doc.getElementById("estiloVivoMais")) return;
  const s = doc.createElement("style");
  s.id = "estiloVivoMais";
  s.textContent = CSS;
  doc.head.append(s);
}

const VivoMais = {moverOrdem, passoOrdem, moverColuna, contarColunas, alternarVeredito, valorCelula, somaTabela, editarCelula, selecionarLinha,
  alternarPino, criarPino, tirarCriado, FAB, CSS, instalarCss};
if (typeof module !== "undefined" && module.exports) module.exports = VivoMais;
else raiz.VivoMais = VivoMais;
})(typeof window !== "undefined" ? window : globalThis);
