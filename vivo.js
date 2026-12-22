"use strict";
// Blocos vivos no celular (07/12/2026, especificação C §4, tarefa C4: "o lote de decisões que tem bloco vivo abre na tela
// nova, com os widgets, e a resposta volta estruturada"). "Não crie, copie": é o web/vivo.js da Orquestradora do PC
// (C:\dev\konoha-local\web\vivo.js) trazido para o celular, no protocolo do C:\dev\konoha-local\docs\BLOCOS-VIVOS.md (v1):
//  - a fórmula do slider sem eval: vivo.js l.35-48, com o rigor do avaliar() do vivo.py l.157-220 (símbolo estranho,
//    sobra de texto e divisão por zero dão null);
//  - a conferência de defesa (normalizarBloco): o validar() do vivo.py l.419-459 e os _w_* l.224-410, aqui sem levantar
//    (o widget com problema vira "?"; o html vira "só no PC", BLOCOS-VIVOS §4.13);
//  - o valor inicial: o inicial() do vivo.py l.463-485; o "ajustado" de uma versão nova (ajustar): vivo.js l.95-97,
//    123-125, 167-176, 218-222, 256-262, 320-324, 370-371, 442-447 e 498-500, e o BLOCOS-VIVOS §6;
//  - valido/coletar: vivo.js l.667-679; o pedido do lote: o coletar da Batelada, vivo.js l.795, e o BLOCOS-VIVOS §5;
//  - os widgets (FAB): vivo.js l.93-548 (aqui os de escolher, medir e mostrar; os de arrastar estão no vivo_mais.js);
//  - o bloco, o estado por id, o "ao vivo" e o rodapé: vivo.js l.580-731; a tela do lote: vivo.js l.761-815;
//  - o CSS: web/vivo.css (estreito l.57, 107, 128, 142, 168, 220; prefers-reduced-motion l.222), no tema escuro da página.
// O que muda no celular: o lote vem do agente 0.9.0.34 (hoje.painel.vivos); as imagens são ids "i:<hex>" da tabela fotos
// (a miniatura "media" só quando aparece, a "alta" só no toque, pelo visor do chat); o envio é um cel_pedir
// "vivo_responder" ao PC do lote, com o andamento das Decisões ("Enviando ao WIN…", "✓ …", "Tentar de novo"); nada em
// laço (o "andamento" do processo pulsa 3 vezes e para; nenhum setInterval); o lote grande e o card com problema mandam
// ao PC. Todo texto de fora entra por textContent; abrir, mexer e atualizar nunca mandam nada: só o botão do Arthur envia.
// As contas (sem DOM, sem rede, sem relógio implícito) rodam no Node: test_vivo.cjs. O desenho: test_web_vivo.py.
// 18/12: o bloco vivo no chat (vivo_chat.js) usa daqui o formato do Konoha (lerBlocoChat, validarEnvio, mensagemDecisao,
// iguais ao vivo.py: test_vivo_chat.cjs), o armazém, a fábrica de imagens e o bloco com o próprio «Enviar decisão».
(function (raiz) {
"use strict";

// ---- limites (os do vivo.py l.18-30 e das Decisões) -----------------------------------------------------------------
const MAX_ITENS = 12, MAX_OPCOES = 40, MAX_LINHAS = 200, MAX_PINOS = 100, MAX_CARTOES = 30, MAX_LOTES = 40;
const MAX_PEDIDO = 8000;            // o texto do cel_pedir (o mesmo teto das Decisões, decisoes.js l.21)
const MAX_COMENTARIO = 1500;        // o do rodapé do Konoha (vivo.js l.697) e do validar_envio (vivo.py l.625)
const GUARDA_MS = 7 * 86400e3, MAX_GUARDADOS = 40, MAX_ENVIOS = 20;
const ENVIO_SEM_ID_MS = 60e3, PC_MUDO_MS = 15 * 60e3;   // os mesmos do dcFase (index.html, "Não sei se saiu", 15 min)
// 18/12: o «-» também vale no id de widget, parte e coluna, como no vivo.py desde 11/12 (o RE_WID de lá): no chat, os ids
// como «v1-laje» vêm do jeito que a central escreve (o agente já troca o «-» por «_» nos lotes da Batelada)
const RE_ID = /^[a-z0-9][a-z0-9-]{2,59}$/, RE_WID = /^[a-z0-9_-]{1,40}$/, RE_OID = /^[A-Za-z0-9_-]{1,40}$/;
const RE_IMG = /^i:[0-9a-f]{16,40}$/;
const TONS = ["ok", "andamento", "espera", "erro", "decisao"];
const ESTADOS = ["feito", "andamento", "espera", "erro", "pulado"];
const SEM_VALOR = new Set(["processo", "progresso", "contador", "nota", "separador", "?"]);
const NOTA_AGENTE = "Para responder daqui, precisa do Seaninho do PC atualizado.";
const CTRL = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f\u2028\u2029]/g;

const objeto = v => !!v && typeof v === "object" && !Array.isArray(v);
const txt = (v, n = 400) => (v == null || typeof v === "object" ? "" : String(v)).replace(CTRL, "").trim().slice(0, n);
const num = (v, padrao) => (typeof v === "number" && Number.isFinite(v) ? v : padrao);
const limita = (v, mn, mx) => Math.min(mx, Math.max(mn, v));
const copia = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const fmt = n => Number(n).toLocaleString("pt-BR", {maximumFractionDigits: 2});
const passoDe = (v, mn, passo) => { const n = Math.round((v - mn) / passo) * passo + mn; return Math.round(n * 1e6) / 1e6; };
const lista = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);
const tres = v => Math.round(limita(Number(v) || 0, 0, 1) * 1000) / 1000;
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const juntarE = l => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " e " + l[l.length - 1]);
const msDe = t => { const v = Date.parse(String(t || "")); return Number.isFinite(v) ? v : 0; };
// itens com id válido e único (o _ids_unicos do vivo.py l.130-137, sem levantar: o repetido e o ruim saem)
function unicos(itens, rx) {
  const vistos = new Set();
  return itens.filter(x => {
    if (!objeto(x) || (typeof x.id !== "string" && typeof x.id !== "number")) return false;
    const id = String(x.id);
    if (!rx.test(id) || vistos.has(id)) return false;
    vistos.add(id);
    return true;
  });
}

// ---- a fórmula do slider (a gramática do vivo.py l.154-220: só `valor`, números e + - * / ( ); nada de eval) --------
// 18/12 (o cético de igualdade): o avaliarPy é o avaliar() do vivo.py com os MESMOS motivos (o lerBlocoChat recusa a
// fórmula ruim como a Konoha: «widget s: fórmula: símbolo não aceito»); o avaliar de sempre dá null no lugar do motivo
function avaliarPy(formula, valor) {
  // o str() do Python: o que falta é "" (o e.get("formula", "")), o None vira "None" e o bool "True"/"False"
  const f = formula === undefined ? "" : formula === null ? "None" : typeof formula === "boolean" ? (formula ? "True" : "False")
    : typeof formula === "object" ? "{}" : String(formula);
  if (cps(f).length > 120) throw erroVivo("fórmula grande demais");
  const toks = [], rx = /\s*(?:(\d+(?:\.\d+)?)|(valor)|([-+*/()]))/y;
  let pos = 0;
  while (pos < f.length) {
    if (!tiraPontas(f.slice(pos))) break;
    rx.lastIndex = pos;
    const m = rx.exec(f);
    if (!m) throw erroVivo("fórmula: símbolo não aceito");
    toks.push(m[1] || m[2] || m[3]);
    pos = rx.lastIndex;
  }
  if (!toks.length) throw erroVivo("fórmula vazia");
  const v0 = Number(valor);
  let i = 0;
  const expr = d => {
    if (d > 20) throw erroVivo("fórmula funda demais");
    let v = termo(d);
    while (toks[i] === "+" || toks[i] === "-") { const o = toks[i++], w = termo(d); v = o === "+" ? v + w : v - w; }
    return v;
  };
  const termo = d => {
    let v = un(d);
    while (toks[i] === "*" || toks[i] === "/") {
      const o = toks[i++], w = un(d);
      if (o === "/" && w === 0) throw erroVivo("fórmula: divisão por zero");
      v = o === "*" ? v * w : v / w;
    }
    return v;
  };
  const un = d => {
    const t = toks[i];
    if (t === "-") { i++; return -un(d); }
    if (t === "(") { i++; const v = expr(d + 1); if (toks[i] !== ")") throw erroVivo("fórmula: falta )"); i++; return v; }
    if (t === "valor") { i++; return v0; }
    if (t !== undefined && /^\d+(?:\.\d+)?$/.test(t)) { i++; return parseFloat(t); }
    throw erroVivo("fórmula incompleta");
  };
  const r = expr(0);
  if (i !== toks.length) throw erroVivo("fórmula: sobrou texto");
  return r;
}
function avaliar(formula, valor) {
  try {
    const r = avaliarPy(typeof formula === "string" || typeof formula === "number" ? formula : "", valor);
    return Number.isFinite(r) ? r : null;
  } catch (e) { return null; }
}

// ---- a conferência de defesa (o validar do vivo.py, sem levantar) ----------------------------------------------------
// A imagem na página: só "i:<hex>" (a id da tabela fotos que o agente pôs) ou "i:erro:<motivo>: <nome>". Caminho do PC,
// URL ou data: nunca viram <img> (vira o "erro", sem repetir o caminho).
function img(v) {
  const s = typeof v === "string" ? v.trim() : "";
  if (!s) return "";
  if (RE_IMG.test(s)) return s;
  if (s.startsWith("i:erro:")) return "i:erro:" + (txt(s.slice(7), 160) || "imagem não veio");
  return "i:erro:" + (/^(?:[a-z]:[\\/]|[\\/])/i.test(s) || s.includes("\\") ? "caminho do PC não vem ao celular" : "imagem em formato desconhecido");
}
function numeros(v) {   // até 8: número ou texto curto (vivo.py l.229-232)
  const out = {};
  if (!objeto(v)) return out;
  for (const [k, x] of Object.entries(v).slice(0, 8)) {
    const kk = txt(k, 24);
    if (kk) out[kk] = typeof x === "number" && Number.isFinite(x) ? x : txt(x, 24);
  }
  return out;
}
const tom = v => (TONS.includes(v) ? v : "");

// uma função por widget: o item cru -> os campos limpos, ou null (o widget vira "?" com o nome e "com problema")
const NORM = {
  escolha: it => {
    const ops = unicos(lista(it.opcoes, MAX_OPCOES * 2), RE_OID).slice(0, MAX_OPCOES);
    if (!ops.length) return null;
    return {opcoes: ops.map(o => ({id: String(o.id), rotulo: txt(o.rotulo, 60) || String(o.id), imagem: img(o.imagem), numeros: numeros(o.numeros),
      nota: txt(o.nota, 120), recomendada: o.recomendada === true})),
      multipla: it.multipla === true, layout: ["lado-a-lado", "lista", "grade"].includes(it.layout) ? it.layout : "lado-a-lado"};
  },
  slider: it => {
    const mn = num(it.min, 0), mx = num(it.max, 100), passo = num(it.passo, 1);
    if (!(mx > mn) || !(passo > 0) || (mx - mn) / passo > 100000) return null;
    const efeito = lista(it.efeito, 6).filter(e => objeto(e) && avaliar(e.formula, mn) !== null)
      .map(e => ({rotulo: txt(e.rotulo, 40), formula: String(e.formula).slice(0, 120), formato: txt(e.formato, 40) || "{v}"}));
    return {min: mn, max: mx, passo, unidade: txt(it.unidade, 8), inicial: limita(num(it.inicial, mn), mn, mx), recomendado: num(it.recomendado, null), efeito};
  },
  numero: it => {
    const mn = num(it.min, 0), mx = num(it.max, 100), passo = num(it.passo, 1);
    if (mx < mn || !(passo > 0)) return null;
    return {min: mn, max: mx, passo, inicial: limita(num(it.inicial, mn), mn, mx)};
  },
  slider_divisao: it => {
    const ps = unicos(lista(it.partes, 16), RE_WID).slice(0, 8), total = num(it.total, 100);
    if (ps.length < 2 || !(total > 0)) return null;
    const partes = ps.map(p => ({id: String(p.id), rotulo: txt(p.rotulo, 40) || String(p.id), inicial: num(p.inicial, 0)}));
    if (Math.abs(partes.reduce((s, p) => s + p.inicial, 0) - total) > 0.5) return null;
    // o recomendado do vivo.py: as partes que existem e têm número; a que falta vale 0, e só a soma precisa bater (18/12)
    let rec = null;
    if (objeto(it.recomendado)) {
      const ids = new Set(partes.map(p => p.id));
      rec = {};
      for (const [k, x] of Object.entries(it.recomendado)) if (ids.has(k) && num(x, null) !== null) rec[k] = x;
      if (Math.abs(Object.values(rec).reduce((s, x) => s + x, 0) - total) > 0.5) rec = null;
    }
    return {partes, total, unidade: txt(it.unidade, 8), recomendado: rec};
  },
  caixas: it => {
    const li = unicos(lista(it.itens, MAX_OPCOES * 2), RE_OID).slice(0, MAX_OPCOES);
    if (!li.length) return null;
    return {modo: it.modo === "tri" ? "tri" : "bin", itens: li.map(x => ({id: String(x.id), rotulo: txt(x.rotulo, 80) || String(x.id),
      marcado: x.marcado === true, bloqueado: x.bloqueado === true, nota: txt(x.nota, 80)}))};
  },
  ordenar: it => {
    const li = unicos(lista(it.itens, MAX_OPCOES * 2), RE_OID).slice(0, MAX_OPCOES);
    if (li.length < 2) return null;
    const ids = li.map(x => String(x.id));
    return {itens: li.map(x => ({id: String(x.id), rotulo: txt(x.rotulo, 60) || String(x.id), nota: txt(x.nota, 80)})),
      topo_rotulo: txt(it.topo_rotulo, 20) || "primeiro", base_rotulo: txt(it.base_rotulo, 20) || "depois",
      fixos: [...new Set(lista(it.fixos, MAX_OPCOES).map(String).filter(f => ids.includes(f)))]};
  },
  colunas: it => {
    const cs = unicos(lista(it.colunas, 10), RE_OID).slice(0, 5), li = unicos(lista(it.itens, MAX_OPCOES * 2), RE_OID).slice(0, MAX_OPCOES);
    if (cs.length < 2 || !li.length) return null;
    const cid = cs.map(c => String(c.id));
    return {colunas: cs.map(c => ({id: String(c.id), rotulo: txt(c.rotulo, 30) || String(c.id), tom: tom(c.tom)})),
      itens: li.map(x => ({id: String(x.id), rotulo: txt(x.rotulo, 60) || String(x.id), imagem: img(x.imagem), coluna: cid.includes(x.coluna) ? x.coluna : cid[0]})),
      comentario_por_item: it.comentario_por_item === true};
  },
  antes_depois: it => {
    const a = img(it.antes), d = img(it.depois);
    if (!a || !d) return null;
    return {antes: a, depois: d, rotulo_antes: txt(it.rotulo_antes, 30) || "antes", rotulo_depois: txt(it.rotulo_depois, 30) || "depois",
      divisor: limita(num(it.divisor, 50), 0, 100), aprovar: [...new Set(lista(it.aprovar, 4).map(x => txt(x, 20)).filter(Boolean))]};
  },
  processo: it => {
    const et = unicos(lista(it.etapas, 40), RE_OID).slice(0, 20);
    if (!et.length) return null;
    return {etapas: et.map(e => ({id: String(e.id), rotulo: txt(e.rotulo, 50) || String(e.id), estado: ESTADOS.includes(e.estado) ? e.estado : "espera",
      detalhe: txt(e.detalhe, 120), quando: txt(e.quando, 12), progresso: num(e.progresso, null) === null ? null : limita(e.progresso, 0, 100)})),
      direcao: it.direcao === "vertical" ? "vertical" : "horizontal", interativo: it.interativo === true};
  },
  tabela: it => {
    const cs = unicos(lista(it.colunas, 16), RE_WID).slice(0, 8), ls = unicos(lista(it.linhas, MAX_LINHAS * 2), RE_OID).slice(0, MAX_LINHAS);
    if (!cs.length || !ls.length) return null;
    const cols = cs.map(c => ({id: String(c.id), rotulo: txt(c.rotulo, 30) || String(c.id), tipo: c.tipo === "num" ? "num" : "texto", editavel: c.editavel === true}));
    const linhas = ls.map(l => {
      const r = {id: String(l.id)};
      for (const c of cols) r[c.id] = c.tipo === "num" ? num(l[c.id], null) : txt(l[c.id], 80);
      return r;
    });
    const total = {};
    if (objeto(it.total)) for (const [k, v] of Object.entries(it.total)) if (v === "soma" && cols.some(c => c.id === k)) total[k] = "soma";
    return {colunas: cols, linhas, total, ordenavel: it.ordenavel === true, selecionavel: ["uma", "varias"].includes(it.selecionavel) ? it.selecionavel : "nenhuma"};
  },
  progresso: it => {
    const total = num(it.total, 100);
    if (!(total > 0)) return null;
    return {valor: num(it.valor, 0), total, rotulo: txt(it.rotulo, 40) || "{valor} de {total}", tom: tom(it.tom) || "andamento"};
  },
  contador: it => ({valor: num(it.valor, 0), unidade: txt(it.unidade, 12), meta: num(it.meta, null), delta: num(it.delta, null)}),
  planta: it => {
    const imagem = img(it.imagem);
    if (!imagem) return null;
    const ps = unicos(lista(it.pinos, MAX_PINOS * 2), RE_OID).slice(0, MAX_PINOS);
    const modo = ["ver", "marcar", "colocar"].includes(it.modo) ? it.modo : "ver", mx = num(it.maximo, null);
    return {imagem, pinos: ps.map(p => ({id: String(p.id), x: tres(num(p.x, 0)), y: tres(num(p.y, 0)), rotulo: txt(p.rotulo, 30), estado: p.estado === "marcado" ? "marcado" : ""})),
      modo, maximo: mx !== null && mx >= 0 ? Math.floor(mx) : null, pode_criar: modo === "colocar" || it.pode_criar === true};
  },
  texto: it => ({max: Math.floor(limita(num(it.max, 200), 1, 2000)), multilinha: it.multilinha === true}),
  nota: it => { const t = txt(it.texto, 400); return t ? {texto: t} : null; },
  separador: () => ({}),
  acao: it => { const r = txt(it.rotulo, 60); return r ? {rotulo: r, tom: tom(it.tom) || "decisao"} : null; },
};

// 18/12 (o «widget não suportado» do bloco kpi-repost-0607, às 07h17, no celular e no Konoha): a central escreveu
// "tipo": "escolha" no lugar do "w". O "tipo" vale igual, só quando o item não tem o "w" (o "tipo" das colunas da tabela
// e o do "devolve" do html ficam dentro deles: não são este). O Konoha lê igual (vivo.py, tipo_do_widget).
const tipoDoWidget = it => ("w" in it ? it.w : it.tipo);
function normalizarWidget(it) {
  const t = tipoDoWidget(it), w = typeof t === "string" ? t : "", base = {w, id: String(it.id), titulo: txt(it.titulo, 90), ajuda: txt(it.ajuda, 160)};
  if (w === "html") return {w: "?", id: base.id, titulo: base.titulo, ajuda: "", nome: "html (só no PC)"};
  if (w === "?") return {w: "?", id: base.id, titulo: base.titulo, ajuda: "", nome: txt(it.nome, 40) || "sem tipo"};   // o agente já trocou (o html vira "?")
  if (!NORM[w]) return {w: "?", id: base.id, titulo: base.titulo, ajuda: "", nome: txt(w, 30) || "sem tipo"};
  let r = null;
  try { r = NORM[w](it); } catch (e) { r = null; }
  return r ? Object.assign(base, r) : {w: "?", id: base.id, titulo: base.titulo, ajuda: "", nome: `${w} com problema`};
}
// O bloco que chegou do agente -> o bloco limpo, ou null (sem "vivo": 1, id ruim, versão ruim, nenhum widget). Nunca
// levanta. Além do 12º widget, o resto sai e `cortado` diz quantos; widget de id ruim ou repetido sai (`fora`).
function normalizarBloco(b) {
  try {
    if (!objeto(b) || b.vivo !== 1) return null;
    const id = typeof b.id === "string" ? b.id : "";
    if (!RE_ID.test(id)) return null;
    const versao = b.versao === undefined ? 1 : b.versao;
    if (!Number.isInteger(versao) || versao < 1) return null;
    const vistos = new Set(), itens = [];
    let cortado = 0, fora = 0;
    for (const it of lista(b.itens, 200)) {
      const wid = objeto(it) && (typeof it.id === "string" || typeof it.id === "number") ? String(it.id) : "";
      if (!RE_WID.test(wid) || vistos.has(wid)) { fora++; continue; }
      if (itens.length >= MAX_ITENS) { cortado++; continue; }
      vistos.add(wid);
      itens.push(normalizarWidget(it));
    }
    if (!itens.length) return null;
    const ns = b.nenhum_serve;
    return {vivo: 1, id, titulo: txt(b.titulo, 90) || "Decisão", subtitulo: txt(b.subtitulo, 160), versao, projeto: txt(b.projeto, 30), itens,
      nenhum_serve: objeto(ns) && ns.por_item ? {por_item: true} : ns !== false, comentario: b.comentario !== false,
      enviar: typeof b.enviar === "string" ? txt(b.enviar, 30) : "Enviar decisão",
      cortado: cortado ? `${plural(cortado, "widget a mais ficou", "widgets a mais ficaram")} de fora (o limite é ${MAX_ITENS}): veja no PC` : "", fora};
  } catch (e) { return null; }
}

// ---- os valores (a resposta do Arthur) ----------------------------------------------------------------------------
function inicial(w) {
  if (!objeto(w)) return null;
  switch (w.w) {
    case "escolha": return w.multipla ? [] : null;
    case "slider": case "numero": return w.inicial;
    case "slider_divisao": return Object.fromEntries(w.partes.map(p => [p.id, p.inicial]));
    case "caixas": return Object.fromEntries(w.itens.map(x => [x.id, w.modo === "tri" ? (x.marcado ? "sim" : null) : x.marcado]));
    case "ordenar": return w.itens.map(x => x.id);
    case "colunas": return Object.fromEntries(w.itens.map(x => [x.id, {coluna: x.coluna, comentario: ""}]));
    case "tabela": return {linhas_editadas: {}, selecionadas: []};
    case "planta": return {marcados: w.pinos.filter(p => p.estado === "marcado").map(p => p.id), criados: []};
    case "texto": return "";
    case "acao": return false;
    default: return null;
  }
}
// O valor que o Arthur tinha mexido, contra o widget de agora (a versão nova ou o mesmo): {valor, ajuste}. O que não
// cabe mais vai ao mais próximo, e `ajuste` diz o que mudou ("era 40%", "“c2” saiu das opções"); sem valor guardado
// (undefined), o inicial. Nunca descarta sem avisar (BLOCOS-VIVOS §6).
function ajustar(w, v0) {
  const ini = inicial(w);
  if (v0 === undefined || !objeto(w)) return {valor: ini, ajuste: ""};
  switch (w.w) {
    case "escolha": {
      const ids = w.opcoes.map(o => o.id);
      if (w.multipla) {
        const a = Array.isArray(v0) ? v0 : [], n = [...new Set(a.filter(x => ids.includes(x)))];
        return {valor: n, ajuste: n.length !== a.length ? "uma opção saiu" : ""};
      }
      if (v0 !== null && !ids.includes(v0)) return {valor: null, ajuste: `“${txt(v0, 40)}” saiu das opções`};
      return {valor: v0, ajuste: ""};
    }
    case "slider": case "numero": {
      if (typeof v0 !== "number" || !Number.isFinite(v0)) return {valor: ini, ajuste: ""};
      if (v0 < w.min || v0 > w.max) return {valor: limita(v0, w.min, w.max), ajuste: `era ${fmt(v0)}${w.unidade || ""}`};
      return {valor: v0, ajuste: ""};
    }
    case "slider_divisao": {
      const antigo = objeto(v0) ? v0 : null, v = {};
      for (const p of w.partes) v[p.id] = antigo && num(antigo[p.id], null) !== null ? antigo[p.id] : p.inicial;
      const soma = Object.values(v).reduce((a, b) => a + b, 0);
      if (Math.abs(soma - w.total) > 0.5 || (antigo && Object.keys(antigo).length !== w.partes.length)) {
        const k = soma ? w.total / soma : 0;
        w.partes.forEach(p => { v[p.id] = soma ? Math.round(v[p.id] * k) : p.inicial; });
        v[w.partes[w.partes.length - 1].id] += w.total - Object.values(v).reduce((a, b) => a + b, 0);
        return {valor: v, ajuste: antigo ? "as partes mudaram: refeito proporcional" : ""};
      }
      return {valor: v, ajuste: ""};
    }
    case "caixas": {
      const tri = w.modo === "tri", a = objeto(v0) ? v0 : {}, ids = w.itens.map(x => x.id), v = {};
      const serve = x => (tri ? ["sim", "nao", "depois", null].includes(x) : typeof x === "boolean");
      for (const x of w.itens) v[x.id] = x.bloqueado || !(x.id in a) || !serve(a[x.id]) ? (tri ? (x.marcado ? "sim" : null) : x.marcado) : a[x.id];
      return {valor: v, ajuste: Object.keys(a).some(k => !ids.includes(k)) ? "um item saiu da lista" : ""};
    }
    case "ordenar": {
      const ids = w.itens.map(x => x.id);
      if (!Array.isArray(v0)) return {valor: ids, ajuste: ""};
      const antigos = [...new Set(v0.filter(i => ids.includes(i)))], novos = ids.filter(i => !antigos.includes(i));
      return {valor: [...antigos, ...novos], ajuste: antigos.length !== v0.length || novos.length ? "a lista mudou: o que é novo entrou no fim" : ""};
    }
    case "colunas": {
      const cid = w.colunas.map(c => c.id), a = objeto(v0) ? v0 : {}, v = {};
      for (const x of w.itens) {
        const o = a[x.id];
        v[x.id] = objeto(o) && cid.includes(o.coluna) ? {coluna: o.coluna, comentario: typeof o.comentario === "string" ? o.comentario.slice(0, 300) : ""}
          : {coluna: x.coluna, comentario: ""};
      }
      const saiu = Object.keys(a).some(k => !w.itens.some(x => x.id === k) || !objeto(a[k]) || !cid.includes(a[k].coluna));
      return {valor: v, ajuste: saiu ? "algo saiu: refeito com o que ficou" : ""};
    }
    case "antes_depois":
      if (v0 !== null && !w.aprovar.includes(v0)) return {valor: null, ajuste: `“${txt(v0, 30)}” saiu`};
      return {valor: v0, ajuste: ""};
    case "tabela": {
      const a = objeto(v0) ? v0 : {}, orig = new Set(w.linhas.map(l => l.id)), ed = {};
      const edit = new Map(w.colunas.filter(c => c.editavel).map(c => [c.id, c]));
      const brutas = objeto(a.linhas_editadas) ? a.linhas_editadas : {};
      for (const [rid, cel] of Object.entries(brutas)) {
        if (!orig.has(rid) || !objeto(cel)) continue;
        for (const [cc, x] of Object.entries(cel)) {
          const col = edit.get(cc);
          if (!col || (col.tipo === "num" ? num(x, null) === null : typeof x !== "string")) continue;
          if (!ed[rid]) ed[rid] = {};
          ed[rid][cc] = col.tipo === "num" ? x : x.slice(0, 80);
        }
      }
      let sel = [...new Set((Array.isArray(a.selecionadas) ? a.selecionadas : []).filter(i => orig.has(i)))];
      if (w.selecionavel === "nenhuma") sel = []; else if (w.selecionavel === "uma") sel = sel.slice(0, 1);
      return {valor: {linhas_editadas: ed, selecionadas: sel}, ajuste: Object.keys(brutas).some(k => !orig.has(k)) ? "uma linha saiu" : ""};
    }
    case "planta": {
      if (!objeto(v0)) return {valor: ini, ajuste: ""};
      const ids = w.pinos.map(p => p.id), mc = Array.isArray(v0.marcados) ? v0.marcados : [];
      let marc = [...new Set(mc.filter(i => ids.includes(i)))];
      let criados = w.pode_criar ? lista(v0.criados, MAX_PINOS).filter(c => objeto(c) && num(c.x, null) !== null && num(c.y, null) !== null)
        .map(c => ({x: tres(c.x), y: tres(c.y), rotulo: txt(c.rotulo, 30)})) : [];
      let ajuste = mc.some(i => !ids.includes(i)) ? "um pino saiu" : "";
      if (w.maximo !== null && marc.length + criados.length > w.maximo) {
        marc = marc.slice(0, w.maximo); criados = criados.slice(0, Math.max(0, w.maximo - marc.length));
        ajuste = `o máximo agora é ${w.maximo}`;
      }
      return {valor: {marcados: marc, criados}, ajuste};
    }
    case "texto": return {valor: typeof v0 === "string" ? v0.slice(0, w.max) : "", ajuste: ""};
    case "acao": return {valor: v0 === true, ajuste: ""};
    default: return {valor: null, ajuste: ""};
  }
}

// ---- o estado de um card e a resposta -------------------------------------------------------------------------------
// estado: {bloco, tocados ([ids] ou Set), valores ({id: valor}, os mexidos), comentario, nenhum, nenhumItem ({id: true})}
const tocadosDe = est => new Set(est && est.tocados instanceof Set ? est.tocados : est && Array.isArray(est.tocados) ? est.tocados : []);
function valorAtual(est, w) {
  return tocadosDe(est).has(w.id) && objeto(est.valores) && w.id in est.valores ? est.valores[w.id] : inicial(w);
}
// o card pode ir (vivo.js l.667-672): bloco só de mostrar sempre; "Nenhum serve" pede comentário; algo mexido ou escrito
function valido(est) {
  const b = est && est.bloco;
  if (!objeto(b) || !Array.isArray(b.itens)) return false;
  if (!b.itens.some(w => !SEM_VALOR.has(w.w) && w.w !== "acao")) return true;
  const com = String(est.comentario || "").trim(), nItem = Object.values(est.nenhumItem || {}).some(Boolean);
  if (est.nenhum) return com.length > 0;
  if (nItem && !com) return false;
  return tocadosDe(est).size > 0 || com.length > 0 || nItem;
}
// 21/12 (o Arthur, 22h2x, com print: «aqui acho que altou um botão»; o bloco tinha "comentario": true e "enviar": ""):
// caixa de comentário à vista = botão de enviar à vista, como no Konoha (vivo.js, temCaixa e soPelaCaixa). O "enviar": ""
// só tira o botão do bloco SEM caixa (sem «Nenhum serve» e sem comentário: o só de mostrar de verdade); com a caixa, o
// botão do chat vem como «Enviar». O lote (as Decisões) não muda: o botão é o dele, e o valido acima segue o mesmo
// (cético, 21/12) a caixa só conta quando serve: o comentário, o «Nenhum serve» geral, ou o {"por_item": true} num bloco
// com algum widget de valor (o «Nenhum serve» de cada item só nasce nele; num bloco só de mostrar não há onde marcar, e o
// texto sem "comentario" o validarEnvio jogaria fora). Igual ao Konoha (vivo.js, temCaixa)
const decide = w => objeto(w) && !SEM_VALOR.has(w.w) && w.w !== "acao";
const temCaixa = b => !!(objeto(b) && (b.comentario || b.nenhum_serve === true
  || (b.nenhum_serve && (!b.nenhum_serve.por_item || (Array.isArray(b.itens) && b.itens.some(decide))))));
const soPelaCaixa = b => objeto(b) && b.enviar === "" && temCaixa(b);   // o botão está ali só por causa da caixa
// o texto escrito que o validarEnvio (o do vivo.py) descartaria (bloco sem "comentario" e nenhum «Nenhum serve» marcado),
// no «Enviar» que veio só pela caixa: segura o botão, com o aviso, em vez de ser recusado («nada foi respondido») ou de
// sumir calado da resposta
const textoSemLugar = est => !!(est && soPelaCaixa(est.bloco) && !est.bloco.comentario && !est.nenhum
  && !Object.values(est.nenhumItem || {}).some(Boolean) && String(est.comentario || "").trim().length > 0);
const SEM_LUGAR = "Este bloco não leva comentário: marque «Nenhum serve» ou apague o texto";
// o «Enviar» do próprio bloco (o do chat). Fora do botão só pela caixa, o valido de sempre. Com ele, nunca vazio nem um
// texto que não vai: o comentário só conta quando o bloco o aceita ("comentario") ou com um «Nenhum serve» marcado; tocar
// um item (inclusive um «acao») também liga. Igual ao valido do Konoha
function validoNoChat(est) {
  const b = est && est.bloco;
  if (!objeto(b) || !Array.isArray(b.itens)) return false;
  if (!soPelaCaixa(b)) return valido(est);
  const com = String(est.comentario || "").trim().length > 0, nItem = Object.values(est.nenhumItem || {}).some(Boolean);
  if (est.nenhum) return com;
  if (nItem && !com) return false;
  if (textoSemLugar(est)) return false;
  return tocadosDe(est).size > 0 || com || nItem;
}
// o que vai de um card (vivo.js l.673-679): um valor por widget que tem valor (o não mexido com o inicial), os mexidos
function coletar(est) {
  const b = est.bloco, toc = tocadosDe(est), respostas = {}, mudou = [];
  for (const w of b.itens) {
    if (SEM_VALOR.has(w.w)) continue;
    respostas[w.id] = copia(valorAtual(est, w));
    if (toc.has(w.id)) mudou.push(w.id);
  }
  const nada = Object.entries(est.nenhumItem || {}).filter(([k, x]) => x && b.itens.some(w => w.id === k));
  return {id: b.id, versao: b.versao, respostas, mudou, comentario: String(est.comentario || "").slice(0, MAX_COMENTARIO),
    nenhum_serve: est.nenhum ? true : nada.length ? Object.fromEntries(nada.map(([k]) => [k, true])) : false};
}
// O pedido do lote ao PC (especificação C §4.2; os campos do coletar do Konoha). estados: Map ou {id do card: estado}.
function pedido(lote, estados) {
  const de = id => (estados instanceof Map ? estados.get(id) : objeto(estados) ? estados[id] : null);
  const cartoes = [];
  for (const c of lote.cartoes || []) {
    const est = de(c.id);
    if (!c.bloco || !objeto(est)) continue;
    const r = coletar(Object.assign({}, est, {bloco: est.bloco || c.bloco}));
    cartoes.push({cartao: c.id, bloco: r.id, versao: r.versao, respostas: r.respostas, nenhum_serve: r.nenhum_serve, comentario: r.comentario, mudou: r.mudou});
  }
  return {acao: "vivo_responder", id: lote.id, marca: lote.marca, cartoes};
}
// Cabe no cel_pedir? Passou: nada é cortado; a frase diz quais cards encurtar (os maiores primeiro).
function cabe(p) {
  let s = "";
  try { s = JSON.stringify(p); } catch (e) { return {ok: false, letras: 0, msg: "A resposta não pôde ser montada."}; }
  const letras = s.length;
  if (letras <= MAX_PEDIDO) return {ok: true, letras, msg: ""};
  // as letras de comentário de cada card (o do rodapé e os por item, como os das colunas): os maiores até cobrir o excesso
  const deComentario = v => (typeof v === "string" ? 0 : Array.isArray(v) ? v.reduce((s, x) => s + deComentario(x), 0)
    : objeto(v) ? Object.entries(v).reduce((s, [k, x]) => s + (k === "comentario" && typeof x === "string" ? x.length : deComentario(x)), 0) : 0);
  let falta = letras - MAX_PEDIDO;
  const grandes = [];
  for (const c of (p.cartoes || []).map(c => [c.cartao, deComentario(c)]).filter(c => c[1] > 0).sort((a, b) => b[1] - a[1])) {
    grandes.push(c[0]);
    falta -= c[1];
    if (falta <= 0) break;
  }
  if (!grandes.length) return {ok: false, letras, msg: `A resposta passou do limite do celular (${fmt(letras)} de ${fmt(MAX_PEDIDO)} letras): responda este lote no PC.`};
  return {ok: false, letras, msg: `A resposta passou do limite do celular (${fmt(letras)} de ${fmt(MAX_PEDIDO)} letras): encurte os comentários `
    + `${grandes.length === 1 ? "do card" : "dos cards"} ${juntarE(grandes)}. Nada foi cortado.`};
}

// ---- os lotes do agente (hoje.painel.vivos de cada PC) ------------------------------------------------------------
const listaPcs = pcs => (Array.isArray(pcs) ? pcs : objeto(pcs) ? Object.values(pcs) : []).filter(objeto);
function vivosDe(p) {
  const v = p && p.hoje && p.hoje.painel && p.hoje.painel.vivos;
  return objeto(v) ? v : null;
}
// Os lotes com bloco vivo, de todos os PCs, o mais novo primeiro, com a chave das Decisões ("<pc>|<id>", decisoes.js
// l.128). Cada PC publica só os lotes dele; o card com bloco ruim fica com bloco null (o lote vai ao PC).
function lotes(pcs) {
  const out = [], vistos = new Set();
  for (const p of listaPcs(pcs)) {
    const v = vivosDe(p), pc = txt(p.pc, 80);
    if (!v || !pc || !Array.isArray(v.lotes)) continue;
    for (const l of v.lotes.slice(0, MAX_LOTES)) {
      const id = objeto(l) ? txt(l.id, 80) : "", k = pc.toLowerCase() + "|" + id;
      if (!id || vistos.has(k)) continue;
      vistos.add(k);
      const ids = new Set(), cartoes = [];
      for (const c of lista(l.cartoes, MAX_CARTOES * 2)) {
        if (cartoes.length >= MAX_CARTOES) break;
        const cid = objeto(c) ? txt(c.id, 40) : "";
        if (!cid || ids.has(cid)) continue;
        ids.add(cid);
        cartoes.push({id: cid, bloco: normalizarBloco(c.bloco)});
      }
      out.push({chave: `${pc}|${id}`, pc, id, marca: txt(l.marca, 64), titulo: txt(l.titulo, 90) || id, sessao: txt(l.sessao, 60),
        projeto: txt(l.projeto, 30), criado: txt(l.criado, 40), versao: num(l.versao, 1), grande: l.grande === true || !cartoes.length,
        responder: v.responder === true, cartoes});
    }
  }
  return out.sort((a, b) => msDe(b.criado) - msDe(a.criado) || a.chave.localeCompare(b.chave));
}
function doLote(pcs, chave) {
  const k = String(chave || ""), i = k.indexOf("|");
  if (i < 1) return null;
  const pc = k.slice(0, i).trim().toLowerCase(), id = k.slice(i + 1);
  return lotes(pcs).find(l => l.pc.toLowerCase() === pc && l.id === id) || null;
}
function temResponder(pcs, pc) {
  const p = listaPcs(pcs).find(x => txt(x.pc, 80).toLowerCase() === String(pc || "").trim().toLowerCase());
  const v = p ? vivosDe(p) : null;
  return !!(v && v.responder === true);
}

// O andamento do envio (o dcFase das Decisões): null, {fase: "enviando" | "ok" | "erro", texto}. e: {t, pc, nome,
// pedido (id), ok, erroLocal}; p: o pedido no banco (ou null); o: {emVoo, desligado}.
function faseEnvio(e, p, agora, o) {
  if (!objeto(e)) return null;
  o = o || {};
  const nome = txt(e.nome, 40) || txt(e.pc, 40) || "PC";
  if (e.ok) return {fase: "ok", texto: String(e.ok)};
  if (objeto(p) && p.estado === "entregue") return {fase: "ok", texto: txt(p.resposta, 400) || `Resposta entregue no ${nome}`};
  if (e.erroLocal) return {fase: "erro", texto: `Não saiu do celular: ${e.erroLocal}`};
  if (!e.pedido && (!o.emVoo || agora - num(e.t, 0) > ENVIO_SEM_ID_MS)) return {fase: "erro", texto: "Não sei se saiu do celular: confira e tente de novo."};
  if (objeto(p) && ["erro", "cancelado"].includes(p.estado)) return {fase: "erro", texto: txt(p.erro, 400) || `O ${nome} não conseguiu`};
  if (!p && e.pedido && agora - num(e.t, 0) > PC_MUDO_MS) return {fase: "erro", texto: "O PC não respondeu. Confira no Monitor geral antes de mandar de novo."};
  return {fase: "enviando", texto: `Enviando ao ${nome}…${o.desligado ? " (desligado: vai quando ele ligar)" : ""}`};
}
// O que fica no aparelho: os mais novos que 7 dias, até 40. indice: {chave: t} -> {fica: {...}, sai: [chaves]}
function podar(indice, agora, max = MAX_GUARDADOS) {
  const fica = {}, sai = [];
  Object.entries(objeto(indice) ? indice : {}).sort((a, b) => num(b[1], 0) - num(a[1], 0)).forEach(([k, t], i) => {
    if (i < max && agora - num(t, 0) < GUARDA_MS) fica[k] = t; else sai.push(k);
  });
  return {fica, sai};
}

// ==== o bloco vivo no chat (18/12/2026, CONTRATO-vivo-no-chat-celular.md) ===========================================
// O app desenhava o ```vivo da fala do Claude como caixa de código com o JSON cru (o print do bloco kpi-repost-0607 que o
// Arthur mandou às 08h1x); a Orquestradora do PC desenha os widgets e o «Enviar decisão». Monitor e celular iguais: aqui o
// mesmo formato do Konoha, "não crie, copie" (C:\dev\konoha-local\vivo.py e web/vivo.js):
//  - lerBlocoChat: o validar() do vivo.py no que derruba o bloco inteiro, com o MESMO motivo curto («bloco vivo com
//    problema: <motivo>»); o resto é o normalizarBloco de sempre (o html fica "só no PC");
//  - validarEnvio / corpoEnvio / cabecalho / mensagemDecisao: o validar_envio, o corpo_envio, o cabecalho e o mensagem do
//    vivo.py (l.636-725), com o JSON escrito como o json.dumps(ensure_ascii=False, separators=(",", ":")) do Python
//    (jsonPy: a ordem das chaves do Python e os números como ele escreve). Os mesmos casos dão o mesmo texto (o
//    test_vivo_chat.cjs compara com o vivo.py de verdade);
//  - decisaoDe / textoDecisao: a minha mensagem [Decisão …] na conversa (o _RE_DEC e o selo curto do servidor.py, l.410-432).
const MAX_BLOCO = 64 * 1024, MAX_MSG_JSON = 3400, MAX_BLOCOS_FALA = 4;   // vivo.py l.18-21; o servidor.py lê 4 blocos por fala
const PC_CHAT = "celular";   // o "pc" da resposta (no Konoha, o nome do PC): o navegador do iPhone não diz o nome do aparelho
const erroVivo = msg => { const e = new Error(msg); e.vivo = true; return e; };
const cps = s => [...String(s)];   // as letras como o Python conta (code points)
// o str.strip() do Python (o trim do JS também tira o U+FEFF, que o Python deixa)
const tiraPontas = s => s.replace(/^[\t\n\v\f\r \u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+|[\t\n\v\f\r \u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+$/g, "");
// o _txt do vivo.py: None, dict e list viram "", o bool vira "True"/"False", sem os de controle, aparado, até n letras
function txtPy(v, n) {
  const s = v === null || v === undefined || typeof v === "object" ? "" : typeof v === "boolean" ? (v ? "True" : "False") : String(v);
  return cps(tiraPontas(s.replace(CTRL, ""))).slice(0, n).join("");
}
// O número como o json.dumps escreve: o inteiro que veio da página é int lá (os dígitos); o resto é o repr do float, que
// passa a 1e-05 abaixo de 0,0001 (o JS só abaixo de 0,000001, e com 1e-7 no lugar de 1e-07)
function expoPy(n) {   // 1e-05, 1.5e+16: o expoente com sinal e dois dígitos
  const [m, e] = n.toExponential().split("e");
  const x = Number(e);
  return `${m}e${x < 0 ? "-" : "+"}${String(Math.abs(x)).padStart(2, "0")}`;
}
function numPy(n) {
  if (!Number.isFinite(n)) return n > 0 ? "Infinity" : n < 0 ? "-Infinity" : "NaN";
  if (Number.isInteger(n) && Math.abs(n) < 1e21) return String(n);
  const a = Math.abs(n);
  if (a !== 0 && (a < 1e-4 || a >= 1e16)) return expoPy(n);
  return String(n);
}
// 18/12 (o cético de igualdade): o número que no bloco veio com «.», «e» ou «E» é float no json.loads do Python, e o repr
// dele leva o «.0» (o 50.0 do bloco volta 50.0 na mensagem); o JSON.parse do JS perde isso. O FloatPy leva a marca do
// lerJsonPy até o jsonPy (só no valor inicial que vai na mensagem: o widget que o Arthur não mexeu)
class FloatPy { constructor(v) { this.v = v; } }
const valorPy = x => (x instanceof FloatPy ? x.v : x);
function floatPy(n) {
  if (!Number.isFinite(n) || !Number.isInteger(n)) return numPy(n);
  if (Object.is(n, -0)) return "-0.0";
  return Math.abs(n) >= 1e16 ? expoPy(n) : String(n) + ".0";
}
// O json.dumps(..., ensure_ascii=False, separators=(",", ":")): o Map na ordem em que entrou (a ordem do dict do Python),
// o objeto na ordem do JS (o que veio da página: o Python guarda a ordem em que recebeu), o texto como o JSON.stringify.
function jsonPy(v) {
  if (v === null || v === undefined) return "null";
  if (typeof v === "boolean") return v ? "true" : "false";
  if (typeof v === "number") return numPy(v);
  if (v instanceof FloatPy) return floatPy(v.v);
  if (typeof v === "string") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(jsonPy).join(",") + "]";
  if (v instanceof Map) return "{" + [...v].map(([k, x]) => JSON.stringify(String(k)) + ":" + jsonPy(x)).join(",") + "}";
  if (typeof v === "object") return "{" + Object.keys(v).map(k => JSON.stringify(k) + ":" + jsonPy(v[k])).join(",") + "}";
  return "null";
}
// o == do Python entre o que a resposta tem e a recomendação (o dict sem ordem; a lista com ordem; 1 == 1.0)
function igualPy(a, b) {
  a = valorPy(a); b = valorPy(b);   // 50 == 50.0 no Python
  const dict =x => (x instanceof Map ? x : objeto(x) ? new Map(Object.entries(x)) : null);
  const da = dict(a), db = dict(b);
  if (da || db) return !!(da && db) && da.size === db.size && [...da].every(([k, x]) => db.has(k) && igualPy(x, db.get(k)));
  if (Array.isArray(a) || Array.isArray(b)) return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => igualPy(x, b[i]));
  return a === b;
}
const temChave = (o, k) => objeto(o) && Object.prototype.hasOwnProperty.call(o, k);
const bytesUtf8 = s => { let n = 0; for (const c of String(s)) { const p = c.codePointAt(0); n += p < 0x80 ? 1 : p < 0x800 ? 2 : p < 0x10000 ? 3 : 4; } return n; };

// O JSON do bloco lido como o json.loads do Python, com as marcas dos floats: {v, marcas}, marcas = objeto -> as chaves
// cujo número veio com «.», «e» ou «E». A mesma árvore do JSON.parse (a chave repetida fica na 1ª posição com o último
// valor, como lá e como no dict do Python). Levanta se o texto não for JSON (quem chama já leu com o JSON.parse antes).
function lerJsonPy(s) {
  const marcas = new WeakMap(), RX_NUM = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
  let i = 0, flt = false;
  const falha = () => { throw new Error("json"); };
  const ws = () => { while (i < s.length && (s[i] === " " || s[i] === "\t" || s[i] === "\n" || s[i] === "\r")) i++; };
  const texto = () => {
    const ini = i++;
    while (i < s.length && s[i] !== '"') i += s[i] === "\\" ? 2 : 1;
    if (i >= s.length) falha();
    return JSON.parse(s.slice(ini, ++i));
  };
  const valor = () => {
    ws(); flt = false;
    const c = s[i];
    if (c === "{") {
      i++; ws();
      const o = {}, f = new Set();
      if (s[i] === "}") { i++; return o; }
      for (;;) {
        ws(); if (s[i] !== '"') falha();
        const k = texto(); ws();
        if (s[i++] !== ":") falha();
        const v = valor();
        Object.defineProperty(o, k, {value: v, writable: true, enumerable: true, configurable: true});
        if (flt) f.add(k); else f.delete(k);
        ws();
        if (s[i] === ",") { i++; continue; }
        if (s[i++] !== "}") falha();
        break;
      }
      if (f.size) marcas.set(o, f);
      flt = false;
      return o;
    }
    if (c === "[") {
      i++; ws();
      const a = [];
      if (s[i] === "]") { i++; return a; }
      for (;;) { a.push(valor()); ws(); if (s[i] === ",") { i++; continue; } if (s[i++] !== "]") falha(); break; }
      flt = false;
      return a;
    }
    if (c === '"') return texto();
    for (const [p, x] of [["true", true], ["false", false], ["null", null]]) if (s.startsWith(p, i)) { i += p.length; return x; }
    RX_NUM.lastIndex = i;
    const m = RX_NUM.exec(s);
    if (!m) falha();
    i = RX_NUM.lastIndex; flt = /[.eE]/.test(m[0]);
    return Number(m[0]);
  };
  const v = valor(); ws();
  if (i !== s.length) falha();
  return {v, marcas};
}

// ---- a conferência do vivo.py que derruba o bloco (os _w_* l.227-413, com o MESMO motivo) ----------------------------
// 18/12 (o cético de igualdade): o NORM do celular é tolerante (a opção sem rótulo vira o id, o id ruim sai, o número em
// texto vira o padrão, a lista longa é cortada), e o vivo.py recusa o bloco inteiro nesses casos. No chat, o bloco que a
// Konoha mostra como «bloco vivo com problema» não pode virar widget nem mandar [Decisão …] daqui. O que depende das
// pastas do PC (a imagem fora das pastas permitidas ou que não existe) fica de fora: aqui ela vira o aviso da imagem.
const getPy = (o, k, d) => (temChave(o, k) ? o[k] : d);
function numChk(v, nome) {   // o _num
  if (typeof v !== "number" || !Number.isFinite(v)) throw erroVivo(`${nome}: precisa ser número`);
  return v;
}
function listaChk(v, mn, mx, nome) {   // o _lista
  if (!Array.isArray(v) || v.length < mn || v.length > mx) throw erroVivo(`${nome}: precisa de ${mn} a ${mx} itens`);
  return v;
}
function idsChk(itens, rx, nome) {   // o _ids_unicos (o id que não é texto nem número não passa)
  const vistos = new Set();
  for (const x of itens) {
    const id = objeto(x) && (typeof x.id === "string" || typeof x.id === "number") ? String(x.id) : "";
    if (!rx.test(id)) throw erroVivo(`${nome}: id inválido`);
    const k = (typeof x.id) + ":" + id;
    if (vistos.has(k)) throw erroVivo(`${nome}: id repetido (${id})`);
    vistos.add(k);
  }
}
function rotuloChk(v, n, nome = "rotulo") { if (!txtPy(v, n)) throw erroVivo(`${nome}: vazio`); }   // o _txt obrigatório
const IMG_DATA_MAX = 400 * 1024;
function imgChk(v) {   // o _img e o começo do registrar: devolve se tem imagem
  if (ouPy(v, "") === "") return false;
  if (typeof v !== "string") throw erroVivo("imagem: caminho ou tipo não aceito");   // o str() de número ou objeto não é caminho
  const s = tiraPontas(v);
  if (s.startsWith("data:image/png;base64,")) {
    if (cps(s).length > IMG_DATA_MAX * 1.4) throw erroVivo("imagem: data URI grande demais");
    return true;
  }
  if (!s) return false;
  if (RE_IMG.test(s)) return true;   // a id da tabela fotos (o lote do agente; o teste com o Python aceita igual)
  if (cps(s).length > 400 || s.includes("\x00") || !["png", "jpg", "jpeg", "webp", "gif"].includes(s.toLowerCase().split(".").pop()))
    throw erroVivo("imagem: caminho ou tipo não aceito");
  return true;
}
const CONFERIR_PY = {
  escolha: it => {
    const ops = listaChk(getPy(it, "opcoes"), 1, MAX_OPCOES, "opcoes");
    idsChk(ops, RE_OID, "opcao");
    for (const o of ops) { rotuloChk(getPy(o, "rotulo"), 60); imgChk(getPy(o, "imagem")); }
  },
  slider: it => {
    const mn = numChk(getPy(it, "min", 0), "min"), mx = numChk(getPy(it, "max", 100), "max");
    if (mx <= mn) throw erroVivo("slider: max precisa passar de min");
    const passo = numChk(getPy(it, "passo", 1), "passo");
    if (passo <= 0) throw erroVivo("slider: passo precisa ser positivo");
    if ((mx - mn) / passo > 100000) throw erroVivo("slider: passos demais (máx. 100 mil)");
    numChk(getPy(it, "inicial", mn), "inicial");
    if (Array.isArray(it.efeito)) for (const e of it.efeito.slice(0, 6)) if (objeto(e)) avaliarPy(getPy(e, "formula", ""), mn);
  },
  slider_divisao: it => {
    const ps = listaChk(getPy(it, "partes"), 2, 8, "partes");
    idsChk(ps, RE_WID, "parte");
    const total = numChk(getPy(it, "total", 100), "total");
    if (total <= 0) throw erroVivo("slider_divisao: total precisa ser positivo");
    let soma = 0;
    for (const p of ps) { rotuloChk(getPy(p, "rotulo"), 40); soma += numChk(getPy(p, "inicial", 0), "inicial"); }
    if (Math.abs(soma - total) > 0.5) throw erroVivo("slider_divisao: os valores iniciais não somam o total");
  },
  caixas: it => {
    const li = listaChk(getPy(it, "itens"), 1, MAX_OPCOES, "itens");
    idsChk(li, RE_OID, "item");
    for (const x of li) rotuloChk(getPy(x, "rotulo"), 80);
  },
  ordenar: it => {
    const li = listaChk(getPy(it, "itens"), 2, MAX_OPCOES, "itens");
    idsChk(li, RE_OID, "item");
    for (const x of li) rotuloChk(getPy(x, "rotulo"), 60);
  },
  colunas: it => {
    const cs = listaChk(getPy(it, "colunas"), 2, 5, "colunas");
    idsChk(cs, RE_OID, "coluna");
    const li = listaChk(getPy(it, "itens"), 1, MAX_OPCOES, "itens");
    idsChk(li, RE_OID, "item");
    for (const c of cs) rotuloChk(getPy(c, "rotulo"), 30);
    for (const x of li) { rotuloChk(getPy(x, "rotulo"), 60); imgChk(getPy(x, "imagem")); }
  },
  antes_depois: it => {
    const a = imgChk(getPy(it, "antes")), d = imgChk(getPy(it, "depois"));
    if (!a || !d) throw erroVivo("antes_depois: faltam as duas imagens");
    numChk(getPy(it, "divisor", 50), "divisor");
  },
  processo: it => {
    const et = listaChk(getPy(it, "etapas"), 1, 20, "etapas");
    idsChk(et, RE_OID, "etapa");
    for (const e of et) rotuloChk(getPy(e, "rotulo"), 50);
  },
  tabela: it => {
    const cs = listaChk(getPy(it, "colunas"), 1, 8, "colunas");
    idsChk(cs, RE_WID, "coluna");
    idsChk(listaChk(getPy(it, "linhas"), 1, MAX_LINHAS, "linhas"), RE_OID, "linha");
    for (const c of cs) rotuloChk(getPy(c, "rotulo"), 30);
  },
  progresso: it => {
    numChk(getPy(it, "valor", 0), "valor");
    if (numChk(getPy(it, "total", 100), "total") <= 0) throw erroVivo("progresso: total precisa ser positivo");
  },
  contador: it => { numChk(getPy(it, "valor", 0), "valor"); },
  planta: it => {
    const ps = listaChk(getPy(it, "pinos", []), 0, MAX_PINOS, "pinos");
    idsChk(ps, RE_OID, "pino");
    if (!imgChk(getPy(it, "imagem"))) throw erroVivo("planta: falta a imagem");
    for (const p of ps) { numChk(getPy(p, "x"), "x"); numChk(getPy(p, "y"), "y"); }
  },
  texto: it => { numChk(getPy(it, "max", 200), "max"); },
  numero: it => {
    const mn = numChk(getPy(it, "min", 0), "min"), mx = numChk(getPy(it, "max", 100), "max");
    if (mx < mn) throw erroVivo("numero: max menor que min");
    if (numChk(getPy(it, "passo", 1), "passo") <= 0) throw erroVivo("numero: passo precisa ser positivo");
    numChk(getPy(it, "inicial", mn), "inicial");
  },
  nota: it => rotuloChk(getPy(it, "texto"), 400, "texto"),
  separador: () => {},
  acao: it => rotuloChk(getPy(it, "rotulo"), 60),
  html: it => {
    const h = getPy(it, "html");
    if (typeof h !== "string" || !tiraPontas(h) || bytesUtf8(h) > 48 * 1024) throw erroVivo("html: vazio ou maior que 48 KB");
    numChk(getPy(it, "altura", 240), "altura");
  },
};
// as marcas que o envio usa, fora do JSON do bloco (não enumeráveis: o desenho e o armazém não veem): o inicial float do
// slider e do número (o min(max(ini, mn), mx) do Python devolve o objeto que ganha), as partes float da divisão e o html
const oculto = (o, k, v) => Object.defineProperty(o, k, {value: v, enumerable: false, configurable: true, writable: true});
function marcarPy(w, it, marcas) {
  const fl = (o, k) => { const s = marcas && objeto(o) ? marcas.get(o) : null; return !!(s && s.has(k)); };
  if (tipoDoWidget(it) === "html") { oculto(w, "pyHtml", true); return; }
  if (w.w === "slider" || w.w === "numero") {
    const tem = temChave(it, "inicial");
    let x = tem ? it.inicial : w.min, f = tem ? fl(it, "inicial") : fl(it, "min");
    if (w.min > x) { x = w.min; f = fl(it, "min"); }
    if (w.max < x) f = fl(it, "max");
    oculto(w, "floatsPy", {inicial: f});
  } else if (w.w === "slider_divisao") {
    const partes = new Set();
    w.partes.forEach((p, j) => { if (fl(it.partes[j], "inicial")) partes.add(p.id); });
    oculto(w, "floatsPy", {partes, total: fl(it, "total")});
  }
}

// O bloco da cerca ```vivo do chat: {bloco} (o normalizarBloco) ou {erro: motivo, bruto}. O que derruba o bloco é o mesmo
// do validar() do vivo.py l.435-475, com o mesmo texto: o JSON, o "vivo": 1, o id, a versão, o título, 1 a 12 itens com id
// de widget bom e sem repetir, e o widget conhecido com dados que não servem. O widget de tipo desconhecido e o html não
// derrubam (lá viram "widget não suportado"; o html, aqui, "só no PC").
function lerBlocoChat(bruto) {
  const cru = typeof bruto === "string" ? bruto : "";
  const ruim = erro => ({erro, bruto: cru.slice(0, 500)});
  try {
    let b = bruto, marcas = null;
    if (typeof bruto === "string") {
      if (bytesUtf8(bruto) > MAX_BLOCO) return ruim("bloco maior que 64 KB");
      try { b = JSON.parse(bruto); } catch (e) { return ruim(`JSON inválido (${txt(e && e.message, 60)})`); }
      try { const r = lerJsonPy(bruto); b = r.v; marcas = r.marcas; } catch (e) { marcas = null; }   // sem as marcas, os números como o JS
    }
    if (!objeto(b)) return ruim("o bloco precisa ser um objeto JSON");
    if (b.vivo !== 1) return ruim('falta "vivo": 1');
    const id = b.id === undefined ? "" : typeof b.id === "string" ? b.id : Number.isInteger(b.id) ? String(b.id) : "?";
    if (!RE_ID.test(id)) return ruim("id inválido (a-z, 0-9 e -, de 3 a 60)");
    const ver = b.versao === undefined ? 1 : b.versao;
    if (!Number.isInteger(ver) || ver < 1) return ruim("versao precisa ser inteiro >= 1");
    if (!Array.isArray(b.itens) || b.itens.length < 1 || b.itens.length > MAX_ITENS) return ruim(`itens: precisa de 1 a ${MAX_ITENS} itens`);
    const vistos = new Set();
    for (const it of b.itens) {
      // o str() do Python: o número vira os dígitos, o bool vira "True"/"False" (não passa), None e o resto não passam
      const wid = !objeto(it) || it.id === undefined || it.id === null || typeof it.id === "object" ? "" : typeof it.id === "boolean" ? String(it.id ? "True" : "False") : String(it.id);
      if (!objeto(it) || !RE_WID.test(wid)) return ruim("widget: id inválido");
      if (vistos.has(wid)) return ruim(`widget: id repetido (${wid})`);
      vistos.add(wid);
    }
    for (const it of b.itens) {   // os _w_* do vivo.py, na ordem dos widgets: o 1º problema derruba o bloco
      const t = tipoDoWidget(it);
      if (typeof t !== "string" || !temChave(CONFERIR_PY, t)) continue;
      try { CONFERIR_PY[t](it); } catch (e) {
        if (e && e.vivo) return ruim(`widget ${typeof it.id === "boolean" ? (it.id ? "True" : "False") : String(it.id)}: ${e.message}`);
        throw e;
      }
    }
    const bloco = normalizarBloco(Object.assign({}, b, {id, versao: ver, itens: b.itens.map(it => Object.assign({}, it, {id: String(it.id)}))}));
    if (!bloco) return ruim("o bloco não pôde ser lido");
    bloco.itens.forEach((w, k) => marcarPy(w, b.itens[k], marcas));   // os itens na mesma ordem (todos passaram acima)
    const quebrado = bloco.itens.find(w => w.w === "?" && / com problema$/.test(w.nome || ""));
    if (quebrado) return ruim(`widget ${quebrado.id}: os dados do ${String(quebrado.nome).replace(/ com problema$/, "")} não servem`);
    if (!txtPy(b.titulo, 90)) return ruim("titulo: vazio");   // o vivo.py confere o título depois dos widgets
    return {bloco};
  } catch (e) { return ruim("o bloco não pôde ser lido"); }
}

// ---- a resposta (o validar_envio do vivo.py, l.479-673): os valores conferidos contra o bloco, o dict como Map ---------
const SEM_VALOR_PY = new Set(["processo", "progresso", "contador", "nota", "separador"]);
function inicialPy(w) {   // o inicial() do vivo.py, com o dict na ordem dele (o objeto do JS põe as chaves "1", "2" na frente)
  const f = w.floatsPy;
  if (w.pyHtml) return null;
  switch (w.w) {
    case "slider": case "numero": return f && f.inicial ? new FloatPy(w.inicial) : w.inicial;
    case "slider_divisao": return new Map(w.partes.map(p => [p.id, f && f.partes.has(p.id) ? new FloatPy(p.inicial) : p.inicial]));
    case "caixas": return new Map(w.itens.map(x => [x.id, w.modo === "tri" ? (x.marcado ? "sim" : null) : x.marcado]));
    case "colunas": return new Map(w.itens.map(x => [x.id, {coluna: x.coluna, comentario: ""}]));
    case "acao": return false;
    case "antes_depois": return null;
    default: return inicial(w);
  }
}
function numPag(v, mn, mx, nome) {   // o _p_num
  if (typeof v !== "number" || !Number.isFinite(v)) throw erroVivo(`${nome}: número inválido`);
  if (!(mn - 1e-9 <= v && v <= mx + 1e-9)) throw erroVivo(`${nome}: fora do intervalo`);
  return v;
}
const ehDict = v => objeto(v);
// o `v or []` do Python: None, False, 0, "", [] e {} são falsos (no JS, [] e {} são verdadeiros)
const ouPy = (v, d) => (v === null || v === undefined || v === false || v === 0 || v === "" || (Array.isArray(v) && !v.length) || (objeto(v) && !Object.keys(v).length) ? d : v);
function normalizarPy(w, v) {   // o normalizar(): o valor que a página mandou contra o widget (o Erro com o mesmo texto)
  const t = w.w, nome = w.id;
  if (SEM_VALOR_PY.has(t)) return null;
  switch (t) {
    case "escolha": {
      const ids = new Set(w.opcoes.map(o => o.id));
      if (w.multipla) {
        if (!Array.isArray(v) || v.some(x => !ids.has(x)) || new Set(v).size !== v.length) throw erroVivo(`${nome}: opções inválidas`);
        return v.slice();
      }
      if (v !== null && !ids.has(v)) throw erroVivo(`${nome}: opção inválida`);
      return v;
    }
    case "slider": case "numero": return numPag(v, w.min, w.max, nome);
    case "slider_divisao": {
      const ids = w.partes.map(p => p.id);
      if (!ehDict(v) || Object.keys(v).length !== ids.length || !ids.every(k => temChave(v, k))) throw erroVivo(`${nome}: partes inválidas`);
      const out = new Map(Object.keys(v).map(k => [k, numPag(v[k], 0, w.total, nome)]));
      if (Math.abs([...out.values()].reduce((s, x) => s + x, 0) - w.total) > 0.5)
        throw erroVivo(`${nome}: não soma ${w.floatsPy && w.floatsPy.total ? floatPy(w.total) : numPy(w.total)}`);
      return out;
    }
    case "caixas": {
      const ids = new Set(w.itens.map(x => x.id));
      if (!ehDict(v) || Object.keys(v).some(k => !ids.has(k))) throw erroVivo(`${nome}: itens inválidos`);
      const out = new Map();
      for (const k of Object.keys(v)) {
        const x = v[k];
        if (w.modo === "tri" ? !["sim", "nao", "depois", null].includes(x) : typeof x !== "boolean") throw erroVivo(`${nome}: valor inválido`);
        out.set(k, x);
      }
      return out;
    }
    case "ordenar": {
      const ids = w.itens.map(x => x.id);
      if (!Array.isArray(v) || igual(v.map(String).sort(), ids.slice().sort()) === false) throw erroVivo(`${nome}: ordem inválida`);
      return v.slice();
    }
    case "colunas": {
      const cid = new Set(w.colunas.map(c => c.id)), ids = w.itens.map(x => x.id);
      if (!ehDict(v) || Object.keys(v).length !== ids.length || !ids.every(k => temChave(v, k))) throw erroVivo(`${nome}: itens inválidos`);
      const out = new Map();
      for (const k of Object.keys(v)) {
        const x = v[k];
        if (!ehDict(x) || !cid.has(x.coluna)) throw erroVivo(`${nome}: coluna inválida`);
        out.set(k, {coluna: x.coluna, comentario: txtPy(x.comentario, 300)});
      }
      return out;
    }
    case "antes_depois":
      if (v !== null && !w.aprovar.includes(v)) throw erroVivo(`${nome}: veredito inválido`);
      return v;
    case "tabela": {
      if (!ehDict(v)) throw erroVivo(`${nome}: valor inválido`);
      const cols = new Map(w.colunas.filter(c => c.editavel).map(c => [c.id, c])), linhas = new Set(w.linhas.map(l => l.id)), ed = new Map();
      const brutas = ehDict(ouPy(v.linhas_editadas, {})) ? ouPy(v.linhas_editadas, {}) : {};
      for (const rid of Object.keys(brutas)) {
        const cel = brutas[rid];
        if (!linhas.has(rid) || !ehDict(cel)) throw erroVivo(`${nome}: linha inválida`);
        const linha = new Map();
        ed.set(rid, linha);
        for (const cid of Object.keys(cel)) {
          if (!cols.has(cid)) throw erroVivo(`${nome}: coluna não editável`);
          linha.set(cid, cols.get(cid).tipo === "num" ? numPag(cel[cid], -1e12, 1e12, nome) : txtPy(cel[cid], 80));
        }
      }
      const sel = ouPy(v.selecionadas, []);
      if (!Array.isArray(sel) || sel.some(s => !linhas.has(s)) || (w.selecionavel !== "varias" && sel.length > 1) || (w.selecionavel === "nenhuma" && sel.length))
        throw erroVivo(`${nome}: seleção inválida`);
      return {linhas_editadas: ed, selecionadas: sel.slice()};
    }
    case "planta": {
      if (!ehDict(v)) throw erroVivo(`${nome}: valor inválido`);
      const ids = new Set(w.pinos.map(p => p.id)), mc = ouPy(v.marcados, []), cr = ouPy(v.criados, []);
      if (!Array.isArray(mc) || mc.some(x => !ids.has(x)) || !Array.isArray(cr) || cr.length > MAX_PINOS || (cr.length && !w.pode_criar))
        throw erroVivo(`${nome}: pinos inválidos`);
      if (w.maximo !== null && mc.length + cr.length > w.maximo) throw erroVivo(`${nome}: mais pinos que o máximo`);
      return {marcados: mc.slice(), criados: cr.filter(ehDict).map(c => ({x: numPag(c.x, 0, 1, nome), y: numPag(c.y, 0, 1, nome), rotulo: txtPy(c.rotulo, 30)}))};
    }
    case "texto": return txtPy(v, w.max);
    case "acao": return v === true;
    default: return null;
  }
}
function recomendacaoPy(w) {   // o _recomendacao
  if (w.w === "escolha") { const r = w.opcoes.filter(o => o.recomendada).map(o => o.id); return r.length ? (w.multipla ? r : r[0]) : null; }
  if (w.w === "slider" || w.w === "slider_divisao") return w.recomendado === undefined ? null : w.recomendado;
  return null;
}
// dados: o coletar() de sempre ({respostas, nenhum_serve, comentario, mudou}); levanta o Erro (e.vivo) com o texto do vivo.py
function validarEnvio(bloco, dados) {
  if (!objeto(dados)) throw erroVivo("envio inválido");
  // o html (aqui "só no PC") conta como no Konoha: vai null nas respostas e nos intocados (o Arthur não mexe nele daqui)
  const ws = new Map(bloco.itens.filter(w => w.w !== "?" || w.pyHtml).map(w => [w.id, w]));
  let com = txtPy(dados.comentario, MAX_COMENTARIO), ns = dados.nenhum_serve;
  if (objeto(ns)) {
    const m = new Map(Object.keys(ns).filter(k => ns[k] === true && ws.has(k)).map(k => [k, true]));
    ns = m.size ? m : false;
  } else ns = ns === true;
  if (ns && !bloco.nenhum_serve) throw erroVivo("este bloco não tem “Nenhum serve”");
  if (ns && !com) throw erroVivo("“Nenhum serve” pede um comentário");
  if (com && !bloco.comentario && !ns) com = "";
  let mudou = (Array.isArray(dados.mudou) ? dados.mudou : []).filter(m => ws.has(m) && !SEM_VALOR_PY.has(ws.get(m).w)).slice(0, MAX_ITENS);
  const env = objeto(dados.respostas) ? dados.respostas : {};
  const resp = new Map(), intocados = [], seguiu = new Map();
  if (ns !== true) {
    for (const [wid, w] of ws) {
      if (SEM_VALOR_PY.has(w.w) || (ns instanceof Map && ns.has(wid))) continue;
      if (temChave(env, wid) && mudou.includes(wid)) resp.set(wid, normalizarPy(w, env[wid]));
      else { resp.set(wid, inicialPy(w)); if (w.w !== "acao") intocados.push(wid); }
      const rec = recomendacaoPy(w);
      if (rec !== null && mudou.includes(wid)) seguiu.set(wid, igualPy(resp.get(wid), rec));
    }
    mudou = mudou.filter(m => resp.has(m));
    if (resp.size && !mudou.length && !com && !ns && [...ws].some(([k, w]) => resp.has(k) && w.w !== "acao")) throw erroVivo("nada foi respondido");
  }
  return {respostas: resp, nenhum_serve: ns, comentario: com, mudou, intocados, recomendacao_seguida: seguiu};
}
// a hora do PC (o celular): a do Konoha é o time.localtime do Python
const dois = n => String(n).padStart(2, "0");
function agoraIso(agora) {   // o _agora_iso: 2026-12-18T08:20:00-03:00
  const d = new Date(agora === undefined ? Date.now() : agora), tz = -d.getTimezoneOffset();
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}T${dois(d.getHours())}:${dois(d.getMinutes())}:${dois(d.getSeconds())}`
    + `${tz >= 0 ? "+" : "-"}${dois(Math.floor(Math.abs(tz) / 60))}:${dois(Math.abs(tz) % 60)}`;
}
function cabecalho(id, versao, agora) {
  const d = new Date(agora === undefined ? Date.now() : agora);
  return `[Decisão ${dois(d.getHours())}:${dois(d.getMinutes())} · id ${id} · v${versao}]`;
}
// o corpo_envio: {"id", "versao", "enviado", "pc", e o que o validarEnvio devolveu}
function corpoEnvio(bloco, v, pc, agora) {
  return Object.assign({id: bloco.id, versao: bloco.versao, enviado: agoraIso(agora), pc: txt(pc, 80) || PC_CHAT}, v);
}
// O mensagem: o cabeçalho e o JSON numa linha só. Grande demais (o MAX_MSG_JSON), o mesmo resumo do Konoha; aqui sem o
// arquivo do JSON completo (o celular não tem a pasta do PC): o resumo é o do mensagem() sem a pasta_completa
function mensagemDecisao(corpo, id, versao, agora) {
  const j = jsonPy(corpo), cab = cabecalho(id, versao, agora);
  if (cps(j).length <= MAX_MSG_JSON) return {texto: `${cab}\n${j}`, resumo: false};
  const resumo = {id, versao, nenhum_serve: corpo.nenhum_serve, mudou: corpo.mudou, comentario: cps(corpo.comentario || "").slice(0, 300).join(""), completo: true};
  return {texto: `${cab}\n${jsonPy(resumo)}`, resumo: true};
}
// a minha mensagem [Decisão HH:MM · id <id> · v<n>] na conversa (a recepção na frente sai: o [Monitor geral …], o [Voz …] e
// o «Do Arthur, pelo celular:»): {hora, id, versao, json} ou null
const RE_DEC = /^\[Decisão (\d\d:\d\d) · id ([a-z0-9-]+) · v(\d+)\]\n?([\s\S]*)$/;
const RECEPCAO = [/^\s*\[Monitor geral(?![\p{L}\p{N}_])[^\]\n]*\]\s*/u, /^\s*\[Voz(?![\p{L}\p{N}_])[^\]\n]*\]\s*/u,
  /^\s*Do Arthur, pelo celular(?![\p{L}\p{N}_])(?:\s*\[cel:[^\]\n]*\])?\s*:?\s*/iu];
function decisaoDe(texto) {
  let t = typeof texto === "string" ? texto.replace(/\r\n?/g, "\n") : "";
  for (const r of RECEPCAO) t = t.replace(r, "");
  const m = RE_DEC.exec(t);
  if (!m) return null;
  let j = {};
  try { j = JSON.parse(m[4].split("\n")[0]); } catch (e) { j = {}; }
  return {hora: m[1], id: m[2], versao: Number(m[3]), json: objeto(j) ? j : {}};
}
// o selo curto do servidor.py (l.420-432): «Decisão enviada · <id> · v<n>» e, embaixo, «Nenhum serve» / «N cartões» / «N
// respostas», com o comentário entre aspas
function textoDecisao(texto) {
  const d = decisaoDe(texto);
  if (!d) return "";
  const j = d.json, quem = Array.isArray(j.cartoes) ? j.cartoes : null;
  const resumo = j.nenhum_serve === true ? "Nenhum serve" : quem && quem.length ? `${quem.length} cartões` : `${(Array.isArray(j.mudou) ? j.mudou : []).length} respostas`;
  const com = typeof j.comentario === "string" ? j.comentario : "";
  return `Decisão enviada · ${d.id} · v${d.versao}\n${resumo}` + (com ? ` · “${cps(com).slice(0, 140).join("")}”` : "");
}

// ==== o desenho (só no navegador) ================================================================================
const temDom = typeof document !== "undefined";
const reduz = () => { try { return !!(raiz.matchMedia && raiz.matchMedia("(prefers-reduced-motion:reduce)").matches); } catch (e) { return false; } };
const hora = () => new Date().toLocaleTimeString("pt-BR", {hour: "2-digit", minute: "2-digit"});
function el(tag, cls, texto) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (texto !== undefined && texto !== null && texto !== "") e.textContent = String(texto);
  return e;
}
function btn(cls, texto, fn) { const b = el("button", cls, texto); b.type = "button"; if (fn) b.addEventListener("click", fn); return b; }
function ico(d, cls) {
  const ns = "http://www.w3.org/2000/svg", s = document.createElementNS(ns, "svg"), p = document.createElementNS(ns, "path");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "vv-ico " + (cls || "")); s.setAttribute("aria-hidden", "true");
  p.setAttribute("d", d); s.append(p);
  return s;
}
const I = {ok: "M5 12.5l4.5 4.5L19 7.5", x: "M6 6l12 12M18 6 6 18", traco: "M6 12h12", lupa: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.5 15.5 20 20",
  cima: "M12 19V6M6 11l6-6 6 6", baixo: "M12 5v13M6 13l6 6 6-6", grip: "M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01",
  estrela: "M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7Z", relogio: "M12 7v5l3 2", ponto: "M12 12h.01"};

// o movimento (vivo.js l.51-87): FLIP curto, o número que rola e o arrasto por ponteiro (no toque, só pela alça)
function flip(caixa, seletor, mutar, fora) {
  const els = [...caixa.querySelectorAll(seletor)], antes = new Map(els.map(e => [e, e.getBoundingClientRect()]));
  mutar();
  if (reduz()) return;
  for (const e of els) {
    if (e === fora) continue;
    const a = antes.get(e), b = e.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
    if ((dx || dy) && e.animate) e.animate([{transform: `translate(${dx}px,${dy}px)`}, {transform: "none"}], {duration: 200, easing: "cubic-bezier(.2,.8,.2,1)"});
  }
}
function rolar(no, de, para, fmtFn = fmt, ms = 650) {
  if (reduz() || de === para || de == null || typeof requestAnimationFrame !== "function") { no.textContent = fmtFn(para); return; }
  const t0 = performance.now();
  const passo = t => { const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); no.textContent = fmtFn(de + (para - de) * e); if (k < 1) requestAnimationFrame(passo); };
  requestAnimationFrame(passo);
}
let arrastando = 0;   // quantos arrastos estão em curso: a tela não se refaz no meio deles
function arrasto(alvo, aoMover, aoSoltar, aoComecar) {
  alvo.addEventListener("pointerdown", e => {
    const ctl = e.target.closest("button,input,textarea,select,a");
    if (e.button !== 0 || (ctl && ctl !== alvo)) return;
    if (e.pointerType === "touch" && !e.target.closest("[data-toque]")) return;   // no toque, só pela alça (o resto rola a página)
    const e0 = e;
    let andou = false;
    const mexe = ev => {
      if (!andou && Math.hypot(ev.clientX - e0.clientX, ev.clientY - e0.clientY) < 4) return;
      if (!andou) { andou = true; arrastando++; if (aoComecar) aoComecar(e0); }
      ev.preventDefault();
      aoMover(ev, e0);
    };
    const fim = ev => {
      raiz.removeEventListener("pointermove", mexe); raiz.removeEventListener("pointerup", fim); raiz.removeEventListener("pointercancel", fim);
      if (andou) { arrastando = Math.max(0, arrastando - 1); aoSoltar(ev, e0, ev.type === "pointercancel"); }
    };
    raiz.addEventListener("pointermove", mexe, {passive: false}); raiz.addEventListener("pointerup", fim); raiz.addEventListener("pointercancel", fim);
  });
}

// ==== os widgets (fábrica: (item, ctx) -> {el, valor(), ajuste?, definir?}) ===========================================
// ctx: {v0 (o valor mexido, ou undefined), prev (o item anterior do mesmo tipo, para os de só mostrar), tocar(),
//       imagem(s, nome) (a caixa da miniatura), lupa(s, nome) (o botão de ampliar), ampliar(s, nome)}
const FAB = {};

FAB.escolha = (it, c) => {
  const a = ajustar(it, c.v0);
  let v = copia(a.valor);
  const caixa = el("div", "vv-ops vv-lay-" + it.layout.replace("-a-lado", "")), nos = {};
  caixa.setAttribute("role", it.multipla ? "group" : "radiogroup");
  if (it.titulo) caixa.setAttribute("aria-label", it.titulo);
  const pinta = () => {
    for (const o of it.opcoes) {
      const on = it.multipla ? v.includes(o.id) : v === o.id;
      nos[o.id].setAttribute("aria-checked", String(on)); nos[o.id].classList.toggle("on", on);
    }
  };
  const toca = o => { v = it.multipla ? (v.includes(o.id) ? v.filter(x => x !== o.id) : [...v, o.id]) : (v === o.id ? null : o.id); pinta(); c.tocar(); };
  it.opcoes.forEach((o, k) => {
    // a opção é um "radio" (não um <button>: dentro dela fica o botão de ampliar, e botão dentro de botão não vale)
    const b = el("div", "vv-op");
    b.tabIndex = 0; b.setAttribute("role", it.multipla ? "checkbox" : "radio"); b.dataset.op = o.id; b.style.setProperty("--k", k);
    b.addEventListener("click", e => { if (!e.target.closest(".vv-lupa")) toca(o); });
    b.addEventListener("keydown", e => { if (e.target === b && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); toca(o); } });
    if (o.imagem) { const w = el("span", "vv-op-img"), lu = c.lupa(o.imagem, o.rotulo); w.append(c.imagem(o.imagem, o.rotulo)); if (lu) w.append(lu); b.append(w); }
    const t = el("span", "vv-op-txt");
    t.append(el("b", "", o.rotulo));
    if (o.recomendada) { const s = el("span", "vv-selo"); s.append(ico(I.estrela), "Hokage recomenda"); t.append(s); }
    const nums = Object.entries(o.numeros || {});
    if (nums.length) {
      const n = el("span", "vv-nums");
      nums.forEach(([k2, v2]) => { const x = el("span", "vv-num"); x.append(el("b", "", typeof v2 === "number" ? fmt(v2) : v2), el("small", "", k2)); n.append(x); });
      t.append(n);
    }
    if (o.nota) t.append(el("small", "vv-nota-op", o.nota));
    const marca = el("span", "vv-marca"); marca.append(ico(I.ok));
    b.append(t, marca);
    nos[o.id] = b; caixa.append(b);
  });
  pinta();
  return {el: caixa, valor: () => copia(v), ajuste: a.ajuste, definir: x => { v = copia(x); pinta(); }};
};

FAB.slider = (it, c) => {
  const mn = it.min, mx = it.max, passo = it.passo, a = ajustar(it, c.v0);
  let v = a.valor;
  const caixa = el("div", "vv-slider"), topo = el("div", "vv-sl-topo"), valorNo = el("output", "vv-sl-valor"), r = el("input", "vv-range");
  r.type = "range"; r.min = mn; r.max = mx; r.step = passo; r.value = v; r.setAttribute("aria-label", it.titulo || "valor");
  const trilha = el("div", "vv-sl-trilha");
  const efs = it.efeito.map(ef => [ef, el("b")]);
  const pinta = () => {
    r.style.setProperty("--p", ((v - mn) / (mx - mn) * 100) + "%");
    valorNo.textContent = fmt(v) + (it.unidade ? " " + it.unidade : "");
    efs.forEach(([ef, no]) => { const x = avaliar(ef.formula, v); no.textContent = x === null ? "—" : ef.formato.replace("{v}", fmt(x)); });
  };
  r.addEventListener("input", () => { v = passoDe(Number(r.value), mn, passo); pinta(); c.tocar(); });
  topo.append(valorNo);
  if (it.recomendado !== null && it.recomendado !== undefined) {
    const s = el("span", "vv-selo vv-sl-rec"); s.append(ico(I.estrela), `Hokage: ${fmt(it.recomendado)}${it.unidade || ""}`);
    const usar = btn("vv-link", "usar", () => { v = limita(it.recomendado, mn, mx); r.value = v; pinta(); c.tocar(); });
    usar.setAttribute("aria-label", "usar o valor que o Hokage recomenda");
    topo.append(s, usar);
    const tick = el("i", "vv-tick"); tick.style.left = (limita((it.recomendado - mn) / (mx - mn), 0, 1) * 100) + "%"; trilha.append(tick);
  }
  trilha.append(r);
  const escala = el("div", "vv-sl-esc"); escala.append(el("span", "", fmt(mn)), el("span", "", fmt(mx)));
  caixa.append(topo, trilha, escala);
  if (efs.length) { const l = el("ul", "vv-efeitos"); efs.forEach(([ef, no]) => { const li = el("li"); li.append(el("span", "", ef.rotulo), no); l.append(li); }); caixa.append(l); }
  pinta();
  return {el: caixa, valor: () => v, ajuste: a.ajuste, definir: x => { v = x; r.value = x; pinta(); }};
};

FAB.numero = (it, c) => {
  const a = ajustar(it, c.v0);
  let v = a.valor;
  const caixa = el("div", "vv-numero"), i = el("input", "vv-campo"), menos = btn("vv-mm", "−"), mais = btn("vv-mm", "+");
  i.type = "number"; i.inputMode = "decimal"; i.min = it.min; i.max = it.max; i.step = it.passo; i.value = v; i.setAttribute("aria-label", it.titulo || "número");
  const poe = x => { v = limita(passoDe(x, it.min, it.passo), it.min, it.max); i.value = v; c.tocar(); };
  i.addEventListener("change", () => poe(Number.isFinite(Number(i.value)) && i.value !== "" ? Number(i.value) : v));
  menos.addEventListener("click", () => poe(v - it.passo)); mais.addEventListener("click", () => poe(v + it.passo));
  menos.setAttribute("aria-label", "menos"); mais.setAttribute("aria-label", "mais");
  caixa.append(menos, i, mais);
  return {el: caixa, valor: () => v, ajuste: a.ajuste, definir: x => { v = x; i.value = x; }};
};

FAB.slider_divisao = (it, c) => {
  const total = it.total, cores = ["azul", "verde", "laranja", "roxo", "marrom", "amarelo", "preto", "cinza"], a = ajustar(it, c.v0);
  let v = copia(a.valor);
  const caixa = el("div", "vv-div"), barra = el("div", "vv-div-barra"), legenda = el("ul", "vv-div-leg"), segs = {}, hs = [], nums = {};
  it.partes.forEach((p, k) => {
    const s = el("div", "vv-seg"); s.dataset.cor = cores[k % cores.length]; s.append(el("span", "vv-seg-r", p.rotulo)); segs[p.id] = s; barra.append(s);
    const li = el("li"); li.dataset.cor = cores[k % cores.length]; li.append(el("i"), el("span", "", p.rotulo)); nums[p.id] = el("b"); li.append(nums[p.id]); legenda.append(li);
  });
  const pinta = () => {
    let acc = 0;
    it.partes.forEach((p, k) => {
      segs[p.id].style.flexBasis = (v[p.id] / total * 100) + "%";
      nums[p.id].textContent = fmt(v[p.id]) + (it.unidade || "");
      acc += v[p.id];
      if (k < it.partes.length - 1) { hs[k].style.left = (acc / total * 100) + "%"; hs[k].setAttribute("aria-valuenow", String(Math.round(acc))); }
    });
  };
  const move = (k, delta) => {   // entre a parte k e a k+1; as outras não mudam (vivo.js l.192-197)
    const pa = it.partes[k].id, pb = it.partes[k + 1].id;
    delta = limita(delta, -v[pa], v[pb]);
    if (!delta) return;
    v[pa] += delta; v[pb] -= delta; pinta(); c.tocar();
  };
  for (let k = 0; k < it.partes.length - 1; k++) {
    const h = el("div", "vv-div-h"); h.dataset.toque = "1"; h.tabIndex = 0; h.setAttribute("role", "slider");
    h.setAttribute("aria-label", `divisor entre ${it.partes[k].rotulo} e ${it.partes[k + 1].rotulo}`);
    h.setAttribute("aria-valuemin", "0"); h.setAttribute("aria-valuemax", String(total));
    h.addEventListener("keydown", e => {
      const d = e.shiftKey ? 5 : 1;
      if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); move(k, -d); } else if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); move(k, d); }
    });
    arrasto(h, e => {
      const r = barra.getBoundingClientRect(), alvo = limita((e.clientX - r.left) / r.width * total, 0, total);
      let acc = 0;
      for (let j = 0; j <= k; j++) acc += v[it.partes[j].id];
      move(k, Math.round(alvo) - Math.round(acc));
    }, () => {});
    h.addEventListener("pointerdown", e => { e.preventDefault(); h.focus({preventScroll: true}); });
    hs.push(h); barra.append(h);
  }
  caixa.append(barra, legenda);
  if (it.recomendado) {
    const s = el("div", "vv-div-rec"), lab = el("span", "vv-selo");
    lab.append(ico(I.estrela), "Hokage sugere: " + it.partes.map(p => fmt(num(it.recomendado[p.id], 0))).join(" / "));
    const usar = btn("vv-link", "usar", () => { it.partes.forEach(p => { v[p.id] = num(it.recomendado[p.id], 0); }); pinta(); c.tocar(); });
    usar.setAttribute("aria-label", "usar a divisão que o Hokage sugere");
    s.append(lab, usar); caixa.append(s);
  }
  pinta();
  return {el: caixa, valor: () => copia(v), ajuste: a.ajuste, definir: x => { v = copia(x); pinta(); }};
};

FAB.caixas = (it, c) => {
  const tri = it.modo === "tri", a = ajustar(it, c.v0);
  let v = copia(a.valor);
  const ul = el("ul", "vv-caixas"), linhas = {}, resumo = el("div", "vv-resumo");
  const pinta = () => {
    for (const x of it.itens) {
      const li = linhas[x.id], val = v[x.id];
      if (tri) li.querySelectorAll(".vv-seg3 button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === val)));
      else li.querySelector(".vv-chk").setAttribute("aria-checked", String(!!val));
      li.classList.toggle("on", tri ? val === "sim" : !!val);
    }
    resumo.textContent = tri ? `${it.itens.filter(x => v[x.id] === "sim").length} sim · ${it.itens.filter(x => v[x.id] === "nao").length} não · ${it.itens.filter(x => v[x.id] === "depois").length} depois`
      : `${it.itens.filter(x => v[x.id]).length} de ${it.itens.length}`;
  };
  for (const x of it.itens) {
    const li = el("li", "vv-cx" + (x.bloqueado ? " bloq" : "")), t = el("span", "vv-cx-t");
    t.append(el("b", "", x.rotulo)); if (x.nota) t.append(el("small", "", x.nota));
    if (tri) {
      const g = el("span", "vv-seg3"); g.setAttribute("role", "group"); g.setAttribute("aria-label", x.rotulo);
      [["sim", "Sim"], ["nao", "Não"], ["depois", "Depois"]].forEach(([k, r]) => {
        const b = btn("", r, () => { v[x.id] = v[x.id] === k ? null : k; pinta(); c.tocar(); }); b.dataset.v = k; b.disabled = x.bloqueado; g.append(b);
      });
      li.append(t, g);
    } else {
      const b = btn("vv-chk", "", () => { v[x.id] = !v[x.id]; pinta(); c.tocar(); });
      b.setAttribute("role", "checkbox"); b.setAttribute("aria-label", x.rotulo); b.disabled = x.bloqueado;
      const q = el("span", "vv-chk-q"); q.append(ico(I.ok)); b.append(q);
      li.append(b, t); li.addEventListener("click", e => { if (!x.bloqueado && (e.target === li || e.target.closest(".vv-cx-t"))) b.click(); });
    }
    linhas[x.id] = li; ul.append(li);
  }
  const caixa = el("div"); caixa.append(ul, resumo); pinta();
  return {el: caixa, valor: () => copia(v), ajuste: a.ajuste, definir: x => { v = copia(x); pinta(); }};
};

FAB.texto = (it, c) => {
  let v = ajustar(it, c.v0).valor;
  const i = el(it.multilinha ? "textarea" : "input", "vv-campo");
  if (!it.multilinha) i.type = "text"; else i.rows = 3;
  i.maxLength = it.max; i.value = v; i.setAttribute("aria-label", it.titulo || "texto");
  i.addEventListener("input", () => { v = i.value; c.tocar(); });
  return {el: i, valor: () => v, definir: x => { v = x; i.value = x; }};
};
FAB.nota = it => ({el: el("p", "vv-notinha", it.texto), valor: () => null});
FAB.separador = () => ({el: el("hr", "vv-sep"), valor: () => null});
FAB.acao = (it, c) => {
  let v = ajustar(it, c.v0).valor;
  const b = btn("vv-acao", it.rotulo, () => { v = !v; pinta(); c.tocar(); }); b.dataset.tom = it.tom;
  const pinta = () => { b.setAttribute("aria-pressed", String(v)); b.classList.toggle("on", v); };
  pinta();
  return {el: b, valor: () => v, definir: x => { v = !!x; pinta(); }};
};
FAB["?"] = it => {
  const d = el("div", "vv-erro");
  d.append(el("b", "", /só no PC/.test(it.nome || "") ? "Este widget só aparece no PC" : "widget não suportado"), el("small", "", it.nome || ""));
  return {el: d, valor: () => null};
};

const ESTADO_ICO = {feito: I.ok, andamento: I.relogio, erro: I.x, espera: I.ponto, pulado: I.traco};
const ESTADO_TXT = {feito: "feito", andamento: "em andamento", erro: "com erro", espera: "esperando", pulado: "pulado"};
FAB.processo = (it, c) => {
  const prev = c.prev ? Object.fromEntries(c.prev.etapas.map(e => [e.id, e])) : null;
  const ol = el("ol", "vv-proc " + it.direcao + (it.interativo ? " inter" : ""));
  it.etapas.forEach((e, k) => {
    const antes = prev && prev[e.id], mudou = antes && (antes.estado !== e.estado || antes.progresso !== e.progresso), novo = !prev || !antes;
    const li = el("li", "vv-et " + e.estado + (novo ? " entra" : "") + (mudou ? " muda" : ""));
    li.style.setProperty("--k", novo ? k : 0);
    const no = el("span", "vv-et-no"); no.append(ico(ESTADO_ICO[e.estado] || I.traco));
    const t = el("span", "vv-et-t"); t.append(el("b", "", e.rotulo));
    if (e.detalhe) t.append(el("small", "", e.detalhe));
    if (e.quando) t.append(el("small", "vv-quando", e.quando));
    if (e.progresso !== null && e.progresso !== undefined) {
      const p = el("span", "vv-barra"), f = el("i");
      p.setAttribute("role", "progressbar"); p.setAttribute("aria-valuenow", String(e.progresso)); p.setAttribute("aria-valuemin", "0"); p.setAttribute("aria-valuemax", "100");
      const de = antes && antes.progresso !== null && antes.progresso !== undefined ? antes.progresso : 0;
      f.style.width = (reduz() ? e.progresso : de) + "%"; p.append(f); t.append(p, el("small", "vv-pct", fmt(e.progresso) + "%"));
      if (!reduz() && typeof requestAnimationFrame === "function") requestAnimationFrame(() => requestAnimationFrame(() => { f.style.width = e.progresso + "%"; }));
    }
    li.append(no, t);
    li.setAttribute("aria-label", `${e.rotulo}: ${ESTADO_TXT[e.estado] || e.estado}${e.detalhe ? ", " + e.detalhe : ""}`);
    if (it.interativo) {
      li.tabIndex = 0;
      li.addEventListener("click", () => li.classList.toggle("aberto"));
      li.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); li.classList.toggle("aberto"); } });
    }
    ol.append(li);
  });
  return {el: ol, valor: () => null};
};
FAB.progresso = (it, c) => {
  const caixa = el("div", "vv-prog"), tx = el("div", "vv-prog-t"), barra = el("div", "vv-barra grande"), f = el("i");
  caixa.dataset.tom = it.tom;
  barra.setAttribute("role", "progressbar"); barra.setAttribute("aria-valuemin", "0"); barra.setAttribute("aria-valuemax", String(it.total));
  barra.setAttribute("aria-valuenow", String(it.valor)); barra.setAttribute("aria-label", it.titulo || "progresso");
  const escrever = n => it.rotulo.replace("{valor}", fmt(Math.round(n))).replace("{total}", fmt(it.total));
  const pct = x => limita(x / it.total * 100, 0, 100);
  const de = c.prev ? c.prev.valor : 0, parado = reduz() || typeof requestAnimationFrame !== "function";
  f.style.width = (parado ? pct(it.valor) : pct(de)) + "%"; barra.append(f); tx.textContent = escrever(parado ? it.valor : de);
  caixa.append(tx, barra);
  if (!parado) requestAnimationFrame(() => requestAnimationFrame(() => { f.style.width = pct(it.valor) + "%"; rolar(tx, de, it.valor, escrever); }));
  return {el: caixa, valor: () => null};
};
FAB.contador = (it, c) => {
  const caixa = el("div", "vv-cont"), n = el("b", "vv-cont-n"), info = el("span", "vv-cont-i");
  n.setAttribute("aria-live", "polite");
  if (it.unidade) info.append(el("small", "", it.unidade));
  if (it.meta !== null && it.meta !== undefined) { const m = el("span", "vv-pill", "meta " + fmt(it.meta)); m.dataset.tom = it.valor >= it.meta ? "ok" : "espera"; info.append(m); }
  if (it.delta !== null && it.delta !== undefined && it.delta !== 0) { const d = el("span", "vv-pill", (it.delta > 0 ? "+" : "−") + fmt(Math.abs(it.delta))); d.dataset.tom = it.delta > 0 ? "ok" : "erro"; info.append(d); }
  caixa.append(n, info);
  rolar(n, c.prev ? c.prev.valor : 0, it.valor);
  return {el: caixa, valor: () => null};
};

// ==== o bloco de um card (vivo.js l.588-731, sem o botão próprio: quem envia é o pé do lote) =========================
function valoresDe(inst) {
  const o = {};
  for (const [id, w] of inst.w) if (!SEM_VALOR.has(w.item.w) && inst.tocados.has(id)) o[id] = w.valor();
  return o;
}
const estadoDe = inst => ({bloco: inst.spec, tocados: [...inst.tocados], valores: valoresDe(inst), comentario: inst.comentario, nenhum: inst.nenhum,
  nenhumItem: Object.assign({}, inst.nenhumItem)});

// op (18/12, o chat): {enviar(inst)} põe o «Enviar decisão» no rodapé do bloco (no lote, o Enviar é o do pé do lote)
function novoBloco(spec, chave, ui, aoMudar, op) {
  const salvo = ui.ler(chave);
  const inst = {spec, chave, ui, aoMudar, op: objeto(op) ? op : null, w: new Map(), tocados: new Set(), valores: {}, nenhum: false, nenhumItem: {}, comentario: "", enviado: null};
  if (objeto(salvo) && num(salvo.versao, 0) >= 1 && salvo.versao <= spec.versao) {
    inst.tocados = new Set(Array.isArray(salvo.tocados) ? salvo.tocados.map(String) : []);
    inst.valores = objeto(salvo.valores) ? salvo.valores : {};
    inst.comentario = typeof salvo.comentario === "string" ? salvo.comentario.slice(0, MAX_COMENTARIO) : "";
    inst.nenhum = salvo.nenhum === true;
    inst.nenhumItem = objeto(salvo.nenhumItem) ? salvo.nenhumItem : {};
    if (objeto(salvo.enviado) && salvo.enviado.versao === spec.versao) inst.enviado = {versao: salvo.enviado.versao, hora: txt(salvo.enviado.hora, 8)};
  }
  inst.el = el("article", "vv"); inst.el.dataset.id = spec.id;
  const cab = el("header", "vv-cab"), h = el("h3", "", spec.titulo), ver = el("span", "vv-v"), sel = el("span", "vv-aviso");
  sel.setAttribute("role", "status");
  const sub = el("p", "vv-sub"), corte = el("p", "vv-corte"), itens = el("div", "vv-itens"), pe = el("footer", "vv-pe");
  cab.append(h, ver, sel); inst.el.append(cab, sub, corte, itens, pe);
  inst.q = {h, ver, sel, sub, corte, itens, pe};
  let t0 = 0;
  inst.salvar = () => {
    clearTimeout(t0);
    t0 = setTimeout(() => ui.gravar(chave, {versao: inst.spec.versao, tocados: [...inst.tocados], valores: valoresDe(inst), comentario: inst.comentario,
      nenhum: inst.nenhum, nenhumItem: inst.nenhumItem, enviado: inst.enviado, t: Date.now()}), 250);
  };
  desenharBloco(inst, false);
  rodape(inst);
  if (inst.enviado) { travar(inst, true); selo(inst); }
  return inst;
}
function secao(inst, item, prevW, novo) {
  const s = el("section", "vw vw-" + item.w.replace("?", "x") + (novo ? " vv-novo" : "")); s.dataset.w = item.w; s.dataset.id = item.id;
  if (item.titulo && item.w !== "nota" && item.w !== "separador") {
    const hd = el("div", "vw-cab"); hd.append(el("h4", "", item.titulo)); s.append(hd);
    if (item.ajuda) s.append(el("p", "vw-ajuda", item.ajuda));
  } else if (item.w === "separador" && item.titulo) s.append(el("h4", "vw-sep-t", item.titulo));
  const ctx = {
    v0: inst.tocados.has(item.id) ? (prevW ? prevW.valor() : inst.valores[item.id]) : undefined,
    prev: prevW && prevW.item.w === item.w && SEM_VALOR.has(item.w) ? prevW.item : null,
    tocar: () => { inst.tocados.add(item.id); s.classList.add("mexido"); inst.salvar(); atualizarPe(inst); },
    imagem: inst.ui.imagem, lupa: inst.ui.lupa, ampliar: inst.ui.ampliar,
  };
  // sem a fábrica (o vivo_mais.js não carregou: casca velha) o widget vira "não suportado", e o resto do bloco funciona
  const fab = FAB[item.w];
  let w;
  if (!fab) w = FAB["?"]({nome: `${item.w} (este celular ainda não desenha)`});
  else { try { w = fab(item, ctx, inst); } catch (e) { w = FAB["?"]({nome: `${item.w} com problema`}); } }
  w.item = item; w.sec = s;
  if (w.ajuste) s.append(el("p", "vv-ajuste", "ajustado: " + w.ajuste));
  s.append(w.el);
  if (inst.tocados.has(item.id)) s.classList.add("mexido");
  if (inst.spec.nenhum_serve && inst.spec.nenhum_serve.por_item && !SEM_VALOR.has(item.w) && item.w !== "acao") {
    const hd = s.querySelector(".vw-cab"), b = btn("vv-nenhum-i", "Nenhum serve", () => {
      inst.nenhumItem[item.id] = !inst.nenhumItem[item.id];
      b.setAttribute("aria-pressed", String(!!inst.nenhumItem[item.id])); s.classList.toggle("vv-nada", !!inst.nenhumItem[item.id]);
      inst.salvar(); atualizarPe(inst);
    });
    b.setAttribute("aria-pressed", String(!!inst.nenhumItem[item.id])); s.classList.toggle("vv-nada", !!inst.nenhumItem[item.id]);
    (hd || s).append(b);
  }
  return w;
}
function desenharBloco(inst, antigo) {
  const {spec, q} = inst;
  q.h.textContent = spec.titulo;
  q.ver.textContent = `${spec.projeto ? spec.projeto + " · " : ""}v${spec.versao}`;
  q.sub.textContent = spec.subtitulo || ""; q.sub.hidden = !spec.subtitulo;
  q.corte.textContent = spec.cortado || ""; q.corte.hidden = !spec.cortado;
  const novos = new Map(), ids = new Set(spec.itens.map(i => i.id));
  for (const item of spec.itens) {
    const velho = inst.w.get(item.id), mesmo = velho && velho.item.w === item.w;
    const w = secao(inst, item, mesmo ? velho : null, !!antigo && !velho);
    novos.set(item.id, w);
    if (mesmo && velho.sec.parentNode === q.itens) {   // 18/12: o pai, não o isConnected (no chat, o bloco se atualiza fora da página, entre dois desenhos)
      velho.sec.replaceWith(w.sec);
      if (antigo && !reduz() && w.sec.animate) w.sec.animate([{opacity: 0.2, transform: "translateY(4px)"}, {opacity: 1, transform: "none"}], {duration: 220, easing: "cubic-bezier(.2,.8,.2,1)"});
    } else q.itens.append(w.sec);
  }
  for (const [id, w] of inst.w) if (!ids.has(id)) { w.sec.remove(); inst.tocados.delete(id); }
  for (const item of spec.itens) q.itens.append(novos.get(item.id).sec);   // a ordem do bloco novo
  inst.w = novos;
}
// a versão nova do mesmo bloco (BLOCOS-VIVOS §6): troca o desenho e guarda o que o Arthur mexeu (vivo.js l.650-660)
function atualizarBloco(inst, spec) {
  if (spec.versao <= inst.spec.versao) return false;
  const estavaEnviado = !!inst.enviado;
  inst.spec = spec;
  desenharBloco(inst, true);
  rodape(inst);
  if (estavaEnviado) { inst.enviado = null; travar(inst, false); inst.q.sel.textContent = "atualizado: envie de novo"; inst.q.sel.className = "vv-aviso on"; }
  else {
    inst.q.sel.textContent = "atualizado"; inst.q.sel.className = "vv-aviso on";
    setTimeout(() => { if (!inst.enviado) inst.q.sel.className = "vv-aviso"; }, 4000);
  }
  inst.salvar();
  return true;
}
function travar(inst, sim) {
  inst.el.classList.toggle("vv-travado", !!sim);
  inst.q.itens.inert = !!sim;
  if (sim) inst.q.itens.setAttribute("aria-disabled", "true"); else inst.q.itens.removeAttribute("aria-disabled");
  inst.q.pe.querySelectorAll("textarea,button").forEach(x => { x.disabled = !!sim; });
  if (inst.q.env) inst.q.env.disabled = !!sim || !podeEnviar(inst);   // destravado, o Enviar só vale com algo respondido
}
// o «Enviar decisão» do bloco (o do chat) pode ir: algo respondido (o validoNoChat), nada saindo e ainda não enviado
const podeEnviar = inst => !inst.enviado && !inst.enviando && !inst.el.classList.contains("vv-travado") && validoNoChat(estadoDe(inst));
function selo(inst) {
  inst.q.sel.className = "vv-aviso on ok";
  inst.q.sel.textContent = `enviado v${inst.enviado.versao}${inst.enviado.hora ? " · " + inst.enviado.hora : ""}`;
}
function rodape(inst) {
  const {spec, q} = inst;
  q.pe.replaceChildren(); q.pe.hidden = false;
  const recs = spec.itens.filter(i => (i.w === "escolha" && i.opcoes.some(o => o.recomendada)) || (i.w === "slider" && i.recomendado !== null && i.recomendado !== undefined)
    || (i.w === "slider_divisao" && i.recomendado));
  const linha = el("div", "vv-pe-l");
  if (recs.length) {
    const b = btn("vv-link vv-rec", "", () => {
      for (const i of recs) {
        const w = inst.w.get(i.id);
        if (!w || !w.definir) continue;
        w.definir(i.w === "escolha" ? (i.multipla ? i.opcoes.filter(o => o.recomendada).map(o => o.id) : i.opcoes.find(o => o.recomendada).id)
          : i.w === "slider" ? limita(i.recomendado, i.min, i.max) : Object.fromEntries(i.partes.map(p => [p.id, num(i.recomendado[p.id], 0)])));
        inst.tocados.add(i.id); w.sec.classList.add("mexido");
      }
      inst.salvar(); atualizarPe(inst);
    });
    b.append(ico(I.estrela), el("span", "", "Seguir as recomendações do Hokage"));
    linha.append(b);
  }
  const com = el("textarea", "vv-campo vv-com");
  if (spec.nenhum_serve === true || (spec.nenhum_serve && !spec.nenhum_serve.por_item)) {
    const b = btn("vv-nenhum", "Nenhum serve", () => {
      inst.nenhum = !inst.nenhum; inst.el.classList.toggle("vv-nada", inst.nenhum); b.setAttribute("aria-pressed", String(inst.nenhum));
      atualizarPe(inst); inst.salvar();
      if (inst.nenhum) com.focus({preventScroll: false});
    });
    b.setAttribute("aria-pressed", String(inst.nenhum)); b.title = "Nenhuma das opções serve: escreva o que faltou";
    inst.el.classList.toggle("vv-nada", inst.nenhum);
    linha.append(b);
  }
  com.rows = 1; com.maxLength = MAX_COMENTARIO; com.value = inst.comentario; com.setAttribute("aria-label", "Comentário do card");
  const crescer = () => { com.style.height = "auto"; com.style.height = Math.max(46, Math.min(140, com.scrollHeight + 2)) + "px"; };
  com.addEventListener("input", () => { inst.comentario = com.value; crescer(); atualizarPe(inst); inst.salvar(); });
  if (inst.comentario) setTimeout(crescer, 0);
  inst.q.com = null; inst.q.env = null; inst.q.msg = null;
  if (temCaixa(spec)) { q.pe.append(linha, com); inst.q.com = com; }
  else if (linha.childNodes.length) q.pe.append(linha);
  // 18/12 (o chat): o «Enviar decisão» do próprio bloco e o aviso dele, como no Konoha (vivo.js, rodape). 21/12: "enviar": ""
  // só tira o botão do bloco sem caixa (o só de mostrar de verdade); com a caixa à vista, o botão vem como «Enviar»
  if (inst.op && typeof inst.op.enviar === "function" && (spec.enviar !== "" || temCaixa(spec))) {
    const rotulo = spec.enviar || (spec.enviar === "" ? "Enviar" : "Enviar decisão");
    const l2 = el("div", "vv-pe-l vv-pe-env"), b = btn("vv-enviar", rotulo, () => { if (podeEnviar(inst)) inst.op.enviar(inst); });
    const aviso = el("div", "vv-msg");
    aviso.setAttribute("role", "status"); aviso.setAttribute("aria-live", "polite"); aviso.hidden = true;
    l2.append(b, aviso); q.pe.append(l2);
    inst.q.env = b; inst.q.msg = aviso;
  }
  q.pe.hidden = !q.pe.childNodes.length;
  atualizarPe(inst);
}
function atualizarPe(inst) {
  const com = inst.q.com;
  if (com) {
    // com o botão só pela caixa, a dica diz o que liga o «Enviar» (nunca «opcional» num campo que é a própria resposta)
    com.placeholder = inst.nenhum || Object.values(inst.nenhumItem).some(Boolean) ? "Diga o que faltou (obrigatório)"
      : inst.q.env && soPelaCaixa(inst.spec) ? (inst.spec.comentario ? "Escreva sua resposta" : "Marque «Nenhum serve» e diga o que faltou")
      : "Comentário (opcional)";
    com.classList.toggle("falta", (inst.nenhum || Object.values(inst.nenhumItem).some(Boolean)) && !inst.comentario.trim());
  }
  // (cético, 21/12) o texto que não iria: o porquê do botão desligado ao lado dele (a dica some quando ele escreve)
  const m = inst.q.msg;
  if (m && inst.q.env) {
    if (textoSemLugar(estadoDe(inst))) { m.textContent = SEM_LUGAR; m.className = "vv-msg nota"; m.hidden = false; m.dataset.semLugar = "1"; }
    else if (m.dataset.semLugar) { m.textContent = ""; m.className = "vv-msg"; m.hidden = true; delete m.dataset.semLugar; }
  }
  if (inst.q.env) inst.q.env.disabled = !podeEnviar(inst);
  if (inst.aoMudar) inst.aoMudar(inst);
}

// ==== a tela do lote (vivo.js l.761-815, com o andamento das Decisões) =================================================
// op = {corpo, pe, titulo, store, dados: () => pcs, foto(id, tam) -> Promise<url>, ampliar(id, mini, nome),
//       pedir(pc, obj) -> Promise<id>, pedido(id) -> {estado, resposta, erro} | null, nomePc(pc), online(pc), avisar,
//       abrir(), fechar()}. Devolve {abrir(chave) -> bool, desenhar(forcar), ocupado()}.
// O que fica no aparelho (o localStorage da página, sempre com try/catch: sem ele, tudo funciona sem guardar): ler, gravar e
// o guardarEstado, que poda os rascunhos (os 40 mais novos, de até 7 dias). Os mesmos do lote e do chat (18/12).
function armazem(store) {
  const S = store && typeof store.get === "function" ? store : {get: () => "", set: () => {}};
  const lerJ = (k, d) => { try { const v = S.get(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const gravarJ = (k, v) => { try { S.set(k, v === null || v === undefined ? "" : JSON.stringify(v)); } catch (e) { /* sem armazenamento */ } };
  function guardarEstado(k, v) {
    const ind = lerJ("orq.vv.estados", {}), agora = Date.now();
    const {fica, sai} = podar(Object.assign(objeto(ind) ? ind : {}, {[k]: agora}), agora);
    for (const x of sai) gravarJ(x, null);
    gravarJ(k, v); gravarJ("orq.vv.estados", fica);
  }
  return {lerJ, gravarJ, guardarEstado};
}

// As imagens de um bloco: a miniatura só quando aparece (IntersectionObserver), a grande só no toque (o visor da página).
// op = {foto(id, tam) -> Promise<url>, ampliar(id, mini, nome)}; raiz() = onde os <img> estão (o corpo do lote, o chat).
// Devolve {imagem, lupa, ampliar, retomar()}: o retomar() pede de novo as que ainda não vieram (a rede voltou).
function fabricaImagens(op, raizImgs) {
  const fotos = new Map(), falhou = new Map(), pedindo = new Set(), naTela = new Set();
  const io = typeof IntersectionObserver === "function" ? new IntersectionObserver(entradas => {
    for (const e of entradas) {
      if (e.isIntersecting) { naTela.add(e.target); pedirMini(e.target); }
      else { naTela.delete(e.target); if (!e.target.isConnected) io.unobserve(e.target); }
    }
  }, {rootMargin: "120px"}) : null;
  function pintarFoto(id, url) {
    for (const x of raizImgs().querySelectorAll(`img[data-vv-foto="${id}"]`)) {
      const box = x.parentNode;
      if (url) { x.src = url; box.classList.remove("carregando", "falhou"); } else { box.classList.remove("carregando"); box.classList.add("falhou"); }
    }
  }
  function pedirMini(im) {
    const id = im.dataset.vvFoto;
    if (!id || !im.isConnected) return;
    if (fotos.has(id)) { if (im.getAttribute("src") !== fotos.get(id)) pintarFoto(id, fotos.get(id)); return; }
    if (pedindo.has(id) || (falhou.get(id) || 0) > Date.now() || typeof op.foto !== "function") return;
    pedindo.add(id);
    Promise.resolve().then(() => op.foto(id, "media")).then(url => {
      if (typeof url === "string" && /^(data:image\/|blob:)/.test(url)) { fotos.set(id, url); pintarFoto(id, url); }
      else { falhou.set(id, Date.now() + 60e3); pintarFoto(id, ""); }
    }, () => { falhou.set(id, Date.now() + 20e3); }).then(() => pedindo.delete(id));
  }
  function imagem(s, nome) {
    const box = el("span", "vv-imgbox");
    if (!RE_IMG.test(String(s))) {
      box.classList.add("erro");
      box.append(el("small", "vv-img-erro", "imagem não veio (" + (String(s).startsWith("i:erro:") ? String(s).slice(7) : "formato desconhecido") + ")"));
      return box;
    }
    const id = String(s).slice(2), im = el("img", "vv-img");
    im.alt = nome || ""; im.draggable = false; im.decoding = "async"; im.dataset.vvFoto = id;
    box.append(im, el("small", "vv-img-falhou", "a imagem não veio · toque na lupa"));
    if (fotos.has(id)) im.src = fotos.get(id);
    else { box.classList.add("carregando"); if (io) io.observe(im); else setTimeout(() => pedirMini(im), 0); }
    return box;
  }
  function ampliar(s, nome) {
    if (!RE_IMG.test(String(s)) || typeof op.ampliar !== "function") return;
    const id = String(s).slice(2);
    op.ampliar(id, fotos.get(id) || "", nome || "Imagem");
  }
  function lupa(s, nome) {
    if (!RE_IMG.test(String(s))) return null;
    const b = btn("vv-lupa", "", e => { e.stopPropagation(); e.preventDefault(); ampliar(s, nome); });
    b.setAttribute("aria-label", "Ampliar" + (nome ? " " + nome : " a imagem")); b.append(ico(I.lupa));
    return b;
  }
  const retomar = () => { for (const im of naTela) if (!im.isConnected) naTela.delete(im); else if (!im.getAttribute("src")) pedirMini(im); };
  return {imagem, lupa, ampliar, retomar};
}

function ligar(op) {
  if (!temDom || !op || !op.corpo) return null;
  instalarCss(document);
  const {lerJ, gravarJ, guardarEstado} = armazem(op.store);
  let envios = lerJ("orq.vv.envios", {});
  if (!objeto(envios)) envios = {};
  const emVoo = new Set();
  const st = {chave: "", lote: null, montado: "", cards: new Map(), msg: ""};
  const nomePc = pc => (typeof op.nomePc === "function" ? op.nomePc(pc) : pc);

  // ---- o que fica no aparelho ----
  function salvarEnvios() {
    const agora = Date.now();
    envios = Object.fromEntries(Object.entries(envios).filter(([, e]) => objeto(e) && agora - num(e.t, 0) < GUARDA_MS)
      .sort((a, b) => b[1].t - a[1].t).slice(0, MAX_ENVIOS));
    gravarJ("orq.vv.envios", Object.keys(envios).length ? envios : null);
  }

  // ---- as imagens: a miniatura só quando aparece; a grande só no toque (o visor da página) ----
  const {imagem, lupa, ampliar, retomar} = fabricaImagens(op, () => op.corpo);
  const ui = {imagem, lupa, ampliar, ler: k => lerJ(k, null), gravar: guardarEstado};

  // ---- montar e atualizar os cards ----
  function cardNovo(lote, c, k) {
    const sec = el("section", "vv-card"), n = el("span", "vv-card-n", c.id);
    sec.dataset.card = c.id;
    n.setAttribute("aria-label", "card " + c.id);
    if (!c.bloco) {
      const d = el("div", "vv vv-bloco-ruim");
      d.append(el("b", "", "Este card veio com problema"), el("small", "", "Responda este lote no PC (a Orquestradora ou o Monitor geral)."));
      sec.append(n, d);
      return {sec, inst: null};
    }
    const inst = novoBloco(c.bloco, `vv:${lote.pc}|${lote.id}|${c.id}|${c.bloco.id}`, ui, () => pintarPe());
    sec.append(n, inst.el);
    if (!reduz() && sec.animate) sec.animate([{opacity: 0, transform: "translateY(8px)"}, {opacity: 1, transform: "none"}], {duration: 240, delay: 40 * k, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards"});
    return {sec, inst};
  }
  function montar(lote) {
    st.cards = new Map(); st.montado = lote.chave; st.msg = "";
    const sub = el("p", "vv-lote-sub", [plural(lote.cartoes.length, "card", "cards"), lote.sessao, nomePc(lote.pc)].filter(Boolean).join(" · "));
    const nos = [sub];
    lote.cartoes.forEach((c, k) => { const x = cardNovo(lote, c, k); st.cards.set(c.id, x); nos.push(x.sec); });
    op.corpo.replaceChildren(...nos);
    op.corpo.scrollTop = 0;
  }
  function atualizarCards(lote) {
    let antes = null;
    lote.cartoes.forEach((c, k) => {
      const x = st.cards.get(c.id);
      if (!x) { const novo = cardNovo(lote, c, k); st.cards.set(c.id, novo); (antes ? antes.after(novo.sec) : op.corpo.append(novo.sec)); antes = novo.sec; return; }
      if (x.inst && c.bloco && c.bloco.id === x.inst.spec.id && atualizarBloco(x.inst, c.bloco)) {
        x.sec.classList.add("atualizou");
        setTimeout(() => x.sec.classList.remove("atualizou"), 2500);
      } else if ((!x.inst && c.bloco) || (x.inst && c.bloco && c.bloco.id !== x.inst.spec.id)) {
        const novo = cardNovo(lote, c, 0); x.sec.replaceWith(novo.sec); st.cards.set(c.id, novo); antes = novo.sec; return;
      }
      antes = x.sec;
    });
    const ids = new Set(lote.cartoes.map(c => c.id));
    for (const [id, x] of st.cards) if (!ids.has(id)) { x.sec.remove(); st.cards.delete(id); }
  }

  // ---- o pé do lote: "k de n respondidos", o Enviar e o andamento ----
  const pe = op.pe || el("div");
  const peL1 = el("div", "vv-pe-l1"), res = el("span", "vv-lote-res"), env = btn("vv-enviar", "Enviar decisão", () => enviar());
  const msg = el("div", "vv-msg"), msgT = el("span"), retentar = btn("vv-retentar", "Tentar de novo", () => enviar(true));
  msg.setAttribute("role", "status"); msg.setAttribute("aria-live", "polite");
  peL1.append(res, env); msg.append(msgT, retentar);
  pe.replaceChildren(peL1, msg);
  const cardsOk = () => [...st.cards.values()].filter(x => x.inst && valido(estadoDe(x.inst))).length;
  function faseAgora() {
    const e = envios[st.chave];
    if (!e) return null;
    const p = e.pedido && typeof op.pedido === "function" ? op.pedido(e.pedido) : null;
    const f = faseEnvio(e, p, Date.now(), {emVoo: emVoo.has(st.chave), desligado: typeof op.online === "function" ? !op.online(e.pc) : false});
    if (f && f.fase === "ok" && !e.ok) { e.ok = f.texto; e.hora = e.hora || hora(); salvarEnvios(); }
    return f;
  }
  function motivoTravado(lote, presente) {
    if (!lote) return "Este lote saiu da fila.";
    if (!presente) return "Este lote foi respondido ou saiu da fila.";
    if (!lote.responder) return NOTA_AGENTE;
    const ruins = lote.cartoes.filter(c => !c.bloco).map(c => c.id);
    if (ruins.length) return `${ruins.length === 1 ? "O card" : "Os cards"} ${juntarE(ruins)} ${ruins.length === 1 ? "veio" : "vieram"} com problema: responda este lote no PC.`;
    return "";
  }
  function pintarPe() {
    if (!st.chave) return;
    const lote = st.lote, presente = !!(lote && st.presente), n = st.cards.size, ok = cardsOk();
    for (const x of st.cards.values()) x.sec.classList.toggle("pronto", !!(x.inst && valido(estadoDe(x.inst))));
    res.textContent = n ? `${ok} de ${n} respondido${n === 1 ? "" : "s"}` : "";
    const f = faseAgora(), motivo = motivoTravado(lote, presente);
    if (f && f.fase === "ok") {   // os cards travados, com o selo "enviado vN · HH:MM" em cada um
      const e = envios[st.chave];
      for (const x of st.cards.values()) {
        if (!x.inst || x.inst.enviado) continue;
        x.inst.enviado = {versao: x.inst.spec.versao, hora: (e && e.hora) || hora()};
        travar(x.inst, true); selo(x.inst); x.inst.salvar();
      }
    }
    env.hidden = !!(f && f.fase === "ok");
    env.disabled = !!motivo || !lote || ok < n || !!(f && f.fase !== "erro") || emVoo.has(st.chave);
    retentar.hidden = !(f && f.fase === "erro");
    msg.className = "vv-msg" + (f ? " " + f.fase : st.msg ? " erro" : motivo ? " nota" : "");
    msgT.textContent = f ? (f.fase === "ok" ? "✓ " : f.fase === "erro" ? "⚠ " : "") + f.texto : st.msg || motivo;
    msg.classList.toggle("anda", !!(f && f.fase === "enviando"));
    msg.hidden = !msgT.textContent;
  }
  function enviar(deNovo) {
    const lote = doLote(op.dados ? op.dados() : {}, st.chave);
    if (!lote || motivoTravado(lote, true) || emVoo.has(st.chave)) return;
    const f = faseAgora();
    if (f && f.fase !== "erro" && !deNovo) return;
    const estados = new Map();
    for (const [id, x] of st.cards) if (x.inst) estados.set(id, estadoDe(x.inst));
    if ([...estados.values()].some(e => !valido(e)) || estados.size < lote.cartoes.length) return;
    const p = pedido(lote, estados), c = cabe(p);
    if (!c.ok) { st.msg = c.msg; pintarPe(); return; }
    st.msg = "";
    const k = st.chave, e = {t: Date.now(), pc: lote.pc, nome: nomePc(lote.pc), pedido: "", marca: lote.marca, ok: "", erroLocal: "", hora: ""};
    envios[k] = e; emVoo.add(k); salvarEnvios(); pintarPe();
    Promise.resolve().then(() => op.pedir(lote.pc, p)).then(id => { e.pedido = String(id || ""); if (!e.pedido) e.erroLocal = "o banco não devolveu o pedido"; },
      err => { e.erroLocal = txt(err && err.message ? err.message : err, 200) || "sem rede"; })
      .then(() => { emVoo.delete(k); salvarEnvios(); if (st.chave === k) pintarPe(); });
  }

  // ---- a tela ----
  function ocupado() {
    if (arrastando > 0) return true;
    const a = document.activeElement;
    return !!(a && op.corpo.contains(a) && (a.tagName === "TEXTAREA" || (a.tagName === "INPUT" && /^(text|number|search)$/.test(a.type))));
  }
  function desenhar(forcar) {
    if (!st.chave) return;
    if (!forcar && ocupado()) { pintarPe(); return; }
    const l = doLote(op.dados ? op.dados() : {}, st.chave), e = envios[st.chave];
    // o lote mudou no PC depois de uma resposta que já chegou: vale de novo (a sessão regravou o pendente)
    if (l && e && e.ok && e.marca && l.marca && e.marca !== l.marca) { delete envios[st.chave]; salvarEnvios(); }
    st.presente = !!l;
    if (l) st.lote = l;
    const lote = st.lote;
    if (!lote) { op.corpo.replaceChildren(el("p", "vv-vazio", "Este lote saiu da fila (respondido no PC ou em outro aparelho).")); st.montado = ""; pintarPe(); return; }
    if (op.titulo) op.titulo.textContent = "🍃 " + lote.titulo;
    if (lote.grande) {
      op.corpo.replaceChildren(el("p", "vv-vazio", "Lote grande demais para o celular: abra no PC (ou responda pelos cards simples nas Decisões)."));
      st.montado = ""; st.cards = new Map(); pintarPe(); return;
    }
    if (st.montado !== lote.chave) montar(lote); else if (l) atualizarCards(l);
    retomar();   // a rede voltou: as imagens que não vieram pedem de novo
    pintarPe();
  }
  function abrir(chave) {
    const l = doLote(op.dados ? op.dados() : {}, chave);
    if (!l || l.grande || !l.cartoes.some(c => c.bloco)) return false;   // sem bloco aproveitável: as Decisões (os cards de reserva) cuidam
    if (st.chave !== l.chave) { st.chave = l.chave; st.montado = ""; st.lote = null; st.cards = new Map(); }
    if (typeof op.abrir === "function") op.abrir(); else desenhar(true);
    return true;
  }
  return {abrir, desenhar, ocupado, chave: () => st.chave};
}

// ==== o CSS (web/vivo.css do Konoha no tema escuro da página: --papel → --glass, --tinta → --ink, ação → --gold) =====
const CSS = `
/* blocos vivos (vivo.js, cópia do vivo.css da Orquestradora do PC no tema escuro do celular) */
#vivoLote,.vv,.vv-pe-lote{--papel:var(--glass);--papel-2:var(--glass-2);--tinta:var(--ink);--tinta-2:var(--muted);--tinta-3:var(--muted);--linha:var(--stroke);--linha-2:var(--stroke-2);
  --acao:var(--gold);--acao-sobre:#241A02;--selo:var(--gold-2);--folha:var(--green);--erro:var(--coral);--ocre:var(--gold-2);--indigo:#8FD0FF;--fundo-card:rgba(11,24,54,.95);
  --c-azul:#2F6FD0;--c-verde:#2F7D3B;--c-laranja:#E07B1F;--c-roxo:#7A4FB5;--c-marrom:#86563A;--c-amarelo:#E0AE34;--c-preto:#4A4F5E;--c-cinza:#B9B3A6}
#vivoLote{position:fixed;inset:0;z-index:6;display:flex;flex-direction:column;padding-left:var(--esq,0px);padding-right:var(--dir,0px);color:var(--ink);
  background:#050C24 var(--ceu,linear-gradient(170deg,#0E224A,#08142E 60%)) 0 0/100vw auto no-repeat}
#vivoLote .ar-topo button{width:44px;height:44px;flex:none}
#vivoLote .ar-topo b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#vivoLote .ar-corpo{display:flex;flex-direction:column;gap:16px;padding:12px 14px 18px;overscroll-behavior:contain;overflow-x:hidden}
.vv-lote-sub{margin:0 2px;font-size:13px;color:var(--muted)}
.vv-vazio{margin:24px 4px;color:var(--muted);font-size:15px}
.vv-pe-lote{flex:none;display:flex;flex-direction:column;gap:6px;padding:10px 14px calc(var(--bottom,0px) + 10px);border-top:1px solid var(--stroke-2);background:rgba(7,16,40,.97)}
.vv-pe-l1{display:flex;align-items:center;gap:10px}
.vv-lote-res{flex:1;min-width:0;font-weight:650;font-size:14.5px}
.vv-enviar{flex:none;min-height:46px;padding:0 20px;border-radius:999px;background:var(--gold);color:#241A02;font-weight:750;font-size:15px;white-space:nowrap}
.vv-enviar:disabled{opacity:.42;cursor:not-allowed}
.vv-msg{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:13.5px;line-height:1.35;color:var(--muted)}
.vv-msg.ok{color:#86E8AE}.vv-msg.erro{color:#FFA49C}.vv-msg.nota{color:var(--gold-2)}
.vv-msg.anda span::before{content:"";display:inline-block;width:9px;height:9px;margin-right:7px;border-radius:50%;background:#8FD0FF;vertical-align:1px;animation:vv-pisca 1s ease-in-out 6}
@keyframes vv-pisca{50%{opacity:.25}}
.vv-retentar{min-height:44px;padding:0 14px;border-radius:999px;border:1px solid rgba(255,90,79,.55);color:#FFD0CB;font-weight:650;font-size:13.5px}
/* o card */
.vv-card{position:relative;display:flex;flex-direction:column;gap:6px;min-width:0}
.vv-card-n{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:var(--glass-2);box-shadow:inset 0 0 0 1px var(--stroke-2);font-size:13px;font-weight:750}
.vv-card.pronto .vv-card-n{background:var(--green);color:#06210F;box-shadow:none}
.vv-card.atualizou .vv{box-shadow:0 0 0 2px var(--gold-2)}
.vv{position:relative;display:flex;flex-direction:column;gap:12px;min-width:0;max-width:100%;padding:14px 13px 10px;border:1px solid var(--stroke-2);border-radius:16px;
  background:linear-gradient(var(--glass),var(--glass)),var(--fundo-card);box-shadow:0 4px 18px rgba(0,0,0,.35);color:var(--ink);text-align:left;overflow:hidden}
.vv-cab{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
.vv-cab h3{margin:0;font-size:17px;line-height:1.25;flex:1 1 12rem;min-width:0;overflow-wrap:anywhere}
.vv-v{font-size:12.5px;color:var(--muted);font-variant-numeric:tabular-nums}
.vv-aviso{display:none;font-size:12.5px;font-weight:650;padding:2px 10px;border-radius:999px;background:rgba(246,215,126,.16);color:var(--gold-2)}
.vv-aviso.on{display:inline-block;animation:vv-pop .3s cubic-bezier(.3,1.4,.5,1)}
.vv-aviso.ok{background:rgba(72,214,128,.16);color:#86E8AE}
.vv-sub{margin:-6px 0 0;font-size:14px;color:var(--muted)}
.vv-itens{display:flex;flex-direction:column;gap:18px;min-width:0}
.vw{display:flex;flex-direction:column;gap:8px;min-width:0;position:relative}
.vw-cab{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.vw-cab h4{margin:0;font-size:15px;font-weight:650;line-height:1.3;flex:1 1 10rem;min-width:0}
.vw-ajuda{margin:-4px 0 0;font-size:13.5px;color:var(--muted)}
.vw.mexido>.vw-cab h4::after{content:"";display:inline-block;width:7px;height:7px;margin-left:.5em;border-radius:50%;background:var(--green);vertical-align:middle}
.vv-novo{animation:vv-novo 1.6s ease-out}
@keyframes vv-novo{0%{box-shadow:0 0 0 0 rgba(246,215,126,.55);background:rgba(246,215,126,.12)}100%{box-shadow:0 0 0 14px transparent;background:transparent}}
.vv-ajuste,.vv-corte{margin:0;align-self:flex-start;font-size:12.5px;color:var(--gold-2);background:rgba(246,215,126,.12);border-radius:8px;padding:3px 9px}
.vv-corte[hidden]{display:none}
.vv-nenhum-i{min-height:44px;padding:0 12px;font-size:12.5px;border:1px dashed var(--stroke-2);border-radius:999px;color:var(--muted)}
.vv-nenhum-i[aria-pressed=true]{border-style:solid;color:#FFA49C;border-color:var(--coral)}
.vw.vv-nada>*:not(.vw-cab){opacity:.4}
.vv-selo{display:inline-flex;align-items:center;gap:4px;align-self:flex-start;font-size:12.5px;font-weight:650;color:var(--selo);border:1.5px solid var(--selo);border-radius:6px;padding:0 6px;transform:rotate(-2deg);background:rgba(246,215,126,.08)}
.vv-ico{width:1.1em;height:1.1em;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.vv-link{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;min-width:44px;padding:0 6px;border:0;background:none;color:#A9DCFF;font-size:13.5px;font-weight:650;text-decoration:underline;text-underline-offset:3px}
.vv-campo{font:inherit;font-size:16px;width:100%;min-height:44px;border:1px solid var(--stroke-2);border-radius:12px;background:rgba(0,0,0,.25);color:var(--ink);padding:.55rem .7rem;resize:none}
.vv textarea.vv-campo{min-height:44px;resize:none;padding:.6rem .7rem;border-radius:12px;line-height:1.4}
.vv textarea.vv-com{height:46px;max-height:140px}
.vv-travado .vv-pe .vv-pe-l{display:none}
.vv-travado .vv-pe textarea:disabled{opacity:.75}
.vv-campo::placeholder{color:#8E9CB9}
.vv-campo:focus-visible,#vivoLote button:focus-visible,.vv-op:focus-visible,.vv-ord-i:focus-visible,.vv-cx:focus-visible,.vv-et:focus-visible,.vv-div-h:focus-visible{outline:2px solid #8FD0FF;outline-offset:2px}
.vv-campo.falta{border-color:var(--coral)}
/* as imagens (a miniatura da tabela fotos; a lupa abre o visor) */
.vv-imgbox{position:relative;display:block;width:100%;height:100%;background:rgba(255,255,255,.06)}
.vv-img{display:block;width:100%;height:100%;object-fit:cover}
.vv-imgbox.carregando .vv-img,.vv-imgbox.falhou .vv-img{visibility:hidden}
.vv-img-falhou{display:none}
.vv-imgbox.falhou .vv-img-falhou,.vv-imgbox.erro .vv-img-erro{position:absolute;inset:0;display:grid;place-items:center;padding:8px;text-align:center;font-size:12.5px;color:var(--muted)}
.vv-imgbox.erro .vv-img-erro{position:static;min-height:72px}
.vv-lupa{position:absolute;right:6px;bottom:6px;width:44px;height:44px;border-radius:50%;background:rgba(8,14,30,.72);color:#fff;display:grid;place-items:center;padding:0;z-index:1}
.vv-lupa .vv-ico{width:20px;height:20px}
/* escolha */
.vv-ops{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr))}
.vv-lay-lista{grid-template-columns:1fr}.vv-lay-grade{grid-template-columns:repeat(auto-fill,minmax(min(100%,10rem),1fr))}
.vv-op{position:relative;display:flex;flex-direction:column;gap:8px;min-height:44px;padding:8px;text-align:left;border:1.5px solid var(--stroke-2);border-radius:12px;background:rgba(255,255,255,.04);cursor:pointer;
  transition:transform .2s ease-out,box-shadow .2s,border-color .12s;animation:vv-sobe .3s ease-out backwards;animation-delay:calc(var(--k,0)*50ms)}
.vv-lay-lista .vv-op{flex-direction:row;align-items:center}
.vv-op.on{border-color:var(--gold);box-shadow:0 0 0 2px rgba(226,184,74,.3)}
.vv-op-img{position:relative;display:block;aspect-ratio:16/10;border-radius:8px;overflow:hidden;background:rgba(255,255,255,.06)}
.vv-lay-lista .vv-op-img{width:7rem;flex:none}
.vv-op-txt{display:flex;flex-direction:column;gap:4px;min-width:0;padding-right:30px}
.vv-op-txt b{font-size:15.5px;overflow-wrap:anywhere}
.vv-nums{display:flex;gap:12px;flex-wrap:wrap}.vv-num{display:flex;flex-direction:column;line-height:1.1}.vv-num b{font-size:17px;font-variant-numeric:tabular-nums}.vv-num small{font-size:12.5px;color:var(--muted)}
.vv-nota-op{color:var(--muted);font-size:12.5px}
.vv-marca{position:absolute;top:8px;right:8px;width:26px;height:26px;border-radius:50%;background:var(--gold);color:#241A02;display:grid;place-items:center;transform:scale(0);transition:transform .2s cubic-bezier(.3,1.4,.5,1)}
.vv-op.on .vv-marca{transform:scale(1)}
.vv-op-img~.vv-marca{top:14px;right:14px}
@keyframes vv-sobe{from{opacity:0;transform:translateY(8px)}}
@keyframes vv-pop{from{transform:scale(.8);opacity:0}}
@media (max-width:520px){.vv-lay-lado{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:8px;padding-bottom:4px;overscroll-behavior-x:contain}.vv-lay-lado .vv-op{flex:0 0 82%;scroll-snap-align:center}}
/* slider */
.vv-slider{display:flex;flex-direction:column;gap:6px}
.vv-sl-topo{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.vv-sl-valor{font-size:26px;font-weight:700;line-height:1;font-variant-numeric:tabular-nums}
.vv-sl-trilha{position:relative}
.vv-range{-webkit-appearance:none;appearance:none;display:block;width:100%;height:44px;margin:0;background:transparent;cursor:pointer}
.vv-range::-webkit-slider-runnable-track{height:10px;border-radius:99px;background:linear-gradient(to right,var(--gold) var(--p,0%),rgba(255,255,255,.12) var(--p,0%))}
.vv-range::-moz-range-track{height:10px;border-radius:99px;background:linear-gradient(to right,var(--gold) var(--p,0%),rgba(255,255,255,.12) var(--p,0%))}
.vv-range::-webkit-slider-thumb{-webkit-appearance:none;width:28px;height:28px;margin-top:-9px;border-radius:50%;background:#0B1E3F;border:3px solid var(--gold);box-shadow:0 2px 8px rgba(0,0,0,.4)}
.vv-range::-moz-range-thumb{width:24px;height:24px;border-radius:50%;background:#0B1E3F;border:3px solid var(--gold)}
.vv-tick{position:absolute;top:8px;width:2px;height:28px;background:var(--gold-2);opacity:.7;transform:translateX(-1px);pointer-events:none}
.vv-sl-esc{display:flex;justify-content:space-between;font-size:12.5px;color:var(--muted)}
.vv-efeitos{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:8px 18px}.vv-efeitos li{display:flex;flex-direction:column;font-size:12.5px;color:var(--muted)}.vv-efeitos b{font-size:17px;color:var(--ink);font-variant-numeric:tabular-nums}
.vv-numero{display:flex;gap:8px;align-items:center}.vv-numero .vv-campo{width:6.5rem;text-align:center}
.vv-mm{width:44px;height:44px;flex:none;border-radius:50%;border:1px solid var(--stroke-2);background:var(--glass-2);font-size:20px}
/* slider_divisao */
.vv-div-barra{position:relative;display:flex;height:48px;border-radius:12px;overflow:hidden;box-shadow:inset 0 0 0 1px var(--stroke-2);user-select:none;-webkit-user-select:none}
.vv-seg{flex:1 1 0;min-width:0;display:flex;align-items:center;justify-content:center;overflow:hidden;white-space:nowrap;color:#fff;font-size:12.5px;font-weight:650;background:var(--cor);transition:flex-basis 60ms linear}
.vv-seg[data-cor=azul]{--cor:var(--c-azul)}.vv-seg[data-cor=verde]{--cor:var(--c-verde)}.vv-seg[data-cor=laranja]{--cor:var(--c-laranja);color:#1B1208}.vv-seg[data-cor=roxo]{--cor:var(--c-roxo)}
.vv-seg[data-cor=marrom]{--cor:var(--c-marrom)}.vv-seg[data-cor=amarelo]{--cor:var(--c-amarelo);color:#1B1208}.vv-seg[data-cor=preto]{--cor:var(--c-preto)}.vv-seg[data-cor=cinza]{--cor:var(--c-cinza);color:#1B1208}
.vv-div-h{position:absolute;top:0;bottom:0;width:44px;margin-left:-22px;cursor:ew-resize;touch-action:none;display:grid;place-items:center;z-index:1}
.vv-div-h::before{content:"";width:6px;height:62%;border-radius:3px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.4)}
.vv-div-leg{list-style:none;margin:6px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:6px 16px}
.vv-div-leg li{display:flex;align-items:center;gap:6px;font-size:14px}.vv-div-leg i{width:12px;height:12px;border-radius:3px;background:var(--cor)}.vv-div-leg b{font-variant-numeric:tabular-nums}
.vv-div-leg li[data-cor=azul]{--cor:var(--c-azul)}.vv-div-leg li[data-cor=verde]{--cor:var(--c-verde)}.vv-div-leg li[data-cor=laranja]{--cor:var(--c-laranja)}.vv-div-leg li[data-cor=roxo]{--cor:var(--c-roxo)}
.vv-div-leg li[data-cor=marrom]{--cor:var(--c-marrom)}.vv-div-leg li[data-cor=amarelo]{--cor:var(--c-amarelo)}.vv-div-leg li[data-cor=preto]{--cor:var(--c-preto)}.vv-div-leg li[data-cor=cinza]{--cor:var(--c-cinza)}
.vv-div-rec{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
/* caixas */
.vv-caixas{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px}
.vv-cx{display:flex;align-items:center;gap:8px;padding:2px 6px;border-radius:12px;min-height:48px;cursor:pointer;flex-wrap:wrap}
.vv-cx.on{background:rgba(72,214,128,.09)}.vv-cx.bloq{opacity:.6;cursor:default}
.vv-cx-t{display:flex;flex-direction:column;flex:1 1 9rem;min-width:0}.vv-cx-t small{color:var(--muted);font-size:12.5px}
.vv-chk{width:44px;height:44px;flex:none;display:grid;place-items:center;padding:0;color:transparent}
.vv-chk-q{width:26px;height:26px;display:grid;place-items:center;border:2px solid var(--stroke-2);border-radius:7px;transition:background .12s,transform .2s cubic-bezier(.3,1.4,.5,1)}
.vv-chk[aria-checked=true]{color:#06210F}.vv-chk[aria-checked=true] .vv-chk-q{background:var(--green);border-color:var(--green);transform:scale(1.06)}
.vv-seg3{display:inline-flex;flex:none;border:1px solid var(--stroke-2);border-radius:999px;overflow:hidden}
.vv-seg3 button{min-height:44px;min-width:44px;padding:0 11px;font-size:13px;font-weight:650;color:var(--muted)}
.vv-seg3 button[aria-pressed=true][data-v=sim]{background:var(--green);color:#06210F}.vv-seg3 button[aria-pressed=true][data-v=nao]{background:var(--coral);color:#2A0603}.vv-seg3 button[aria-pressed=true][data-v=depois]{background:var(--gold-2);color:#241A02}
.vv-resumo{margin-top:4px;font-size:12.5px;color:var(--muted)}
/* processo (o pergaminho que se desenrola; vertical no estreito) */
.vv-proc{list-style:none;margin:0;display:flex;gap:0;position:relative;padding:14px 10px;border-radius:12px;background:rgba(226,184,74,.06);box-shadow:inset 0 0 0 1px rgba(226,184,74,.22)}
.vv-proc::before,.vv-proc::after{content:"";position:absolute;top:8px;bottom:8px;width:6px;border-radius:5px;background:rgba(226,184,74,.32)}
.vv-proc::before{left:2px}.vv-proc::after{right:2px}
/* 07/12 (a conferência final, tela 28): no estreito (vertical) as varetas dos lados pareciam uma borda dupla cor de oliva
   dentro da caixa: fica só a borda da caixa (as varetas são do rolo deitado, no largo) */
.vv-proc.vertical::before,.vv-proc.vertical::after{display:none}
.vv-et{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;position:relative;padding:0 4px}
.vv-et::before{content:"";position:absolute;top:1.15rem;left:-50%;width:100%;height:3px;background:rgba(255,255,255,.14);transform-origin:left;z-index:0}
.vv-et:first-child::before{display:none}
.vv-et.feito::before,.vv-et.andamento::before{background:var(--green)}
.vv-et-no{width:2.3rem;height:2.3rem;flex:none;border-radius:50%;display:grid;place-items:center;z-index:1;background:#0B1E3F;box-shadow:0 0 0 2px var(--cor-e,var(--muted));color:var(--cor-e,var(--muted))}
.vv-et.feito{--cor-e:var(--green)}.vv-et.andamento{--cor-e:#8FD0FF}.vv-et.erro{--cor-e:var(--coral)}.vv-et.pulado{--cor-e:var(--muted)}
.vv-et.feito .vv-et-no{background:var(--green);color:#06210F}.vv-et.erro .vv-et-no{background:var(--coral);color:#2A0603}
.vv-et.andamento .vv-et-no{animation:vv-pulsa 1.6s ease-in-out 3}
@keyframes vv-pulsa{50%{box-shadow:0 0 0 2px #8FD0FF,0 0 0 8px rgba(143,208,255,.22)}}
.vv-et-t{display:flex;flex-direction:column;gap:2px;min-width:0;width:100%}.vv-et-t b{font-size:14px;overflow-wrap:anywhere}.vv-et-t small{font-size:12.5px;color:var(--muted);overflow-wrap:anywhere}
.vv-quando,.vv-pct{font-variant-numeric:tabular-nums}
.vv-et.espera b{color:#C9D2E4}
.vv-barra{display:block;height:7px;margin-top:3px;border-radius:99px;background:rgba(255,255,255,.12);overflow:hidden}
.vv-barra i{display:block;height:100%;width:0;border-radius:99px;background:#8FD0FF;transition:width .9s ease-out}
.vv-barra.grande{height:12px}
.vv-et.entra{animation:vv-desenrola .5s ease-out backwards;animation-delay:calc(var(--k,0)*150ms)}
.vv-et.entra::before{animation:vv-cresce .45s ease-out backwards;animation-delay:calc(var(--k,0)*150ms)}
.vv-et.muda .vv-et-no{animation:vv-pop .5s cubic-bezier(.3,1.4,.5,1)}
@keyframes vv-desenrola{from{opacity:0;transform:translateX(-14px)}}
@keyframes vv-cresce{from{transform:scaleX(0)}}
.vv-proc.inter .vv-et{cursor:pointer}.vv-proc.inter .vv-et small{display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}.vv-proc.inter .vv-et.aberto small{-webkit-line-clamp:unset}
.vv-proc.vertical{flex-direction:column;gap:14px;padding-left:16px}.vv-proc.vertical .vv-et{flex-direction:row;text-align:left;align-items:flex-start}
.vv-proc.vertical .vv-et-t{align-items:flex-start}.vv-proc.vertical .vv-et::before{left:1.15rem;top:-1.1rem;width:3px;height:1.4rem;transform-origin:top}
.vv-proc.vertical .vv-et.entra::before{animation-name:vv-cresce-v}.vv-proc.vertical .vv-et-t .vv-barra{width:100%}
@media (max-width:640px){.vv-proc{flex-direction:column;gap:14px;padding-left:16px}.vv-proc::before,.vv-proc::after{display:none}.vv-et{flex-direction:row;text-align:left;align-items:flex-start}.vv-et-t{align-items:flex-start}
  .vv-et::before{left:1.15rem;top:-1.1rem;width:3px;height:1.4rem;transform-origin:top}.vv-et.entra::before{animation-name:vv-cresce-v}.vv-et-t .vv-barra{width:100%}}
@keyframes vv-cresce-v{from{transform:scaleY(0)}}
.vv-prog{display:flex;flex-direction:column;gap:4px}.vv-prog-t{font-size:14px;font-variant-numeric:tabular-nums}
.vv-prog[data-tom=ok] .vv-barra i{background:var(--green)}.vv-prog[data-tom=erro] .vv-barra i{background:var(--coral)}.vv-prog[data-tom=decisao] .vv-barra i{background:var(--gold-2)}
.vv-cont{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap}.vv-cont-n{font-size:32px;line-height:1;font-weight:750;font-variant-numeric:tabular-nums}
.vv-cont-i{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.vv-cont-i small{color:var(--muted)}
.vv-pill{font-size:12.5px;font-weight:650;border-radius:999px;padding:2px 10px;background:rgba(255,255,255,.08);color:var(--muted)}
.vv-pill[data-tom=ok]{background:rgba(72,214,128,.16);color:#86E8AE}.vv-pill[data-tom=erro]{background:rgba(255,90,79,.17);color:#FFA49C}
/* texto, ação, nota, o não suportado */
.vv-acao{align-self:flex-start;min-height:44px;padding:0 18px;border:1.5px solid var(--gold-2);border-radius:999px;color:var(--gold-2);font-weight:650}
.vv-acao.on{background:var(--gold-2);color:#241A02}
.vv-notinha{margin:0;font-size:14px;color:var(--muted);white-space:pre-line}
.vv-sep{width:100%;border:0;border-top:1px solid var(--stroke-2);margin:0}.vw-sep-t{margin:0;font-size:12.5px;color:var(--muted);text-transform:uppercase;letter-spacing:.06em}
.vv-erro{display:flex;flex-direction:column;gap:2px;padding:10px 12px;border:1px dashed rgba(255,90,79,.6);border-radius:12px;color:#FFB4AC}.vv-erro small{color:var(--muted)}
.vv-bloco-ruim{border-style:dashed;border-color:rgba(255,90,79,.6);gap:4px}.vv-bloco-ruim b{color:#FFB4AC}.vv-bloco-ruim small{color:var(--muted)}
/* o rodapé do card: Seguir as recomendações, Nenhum serve, o comentário */
.vv-pe{display:flex;flex-direction:column;gap:6px;padding-top:8px;border-top:1px solid var(--stroke)}
.vv-pe[hidden]{display:none}
.vv-pe-l{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.vv-nenhum{min-height:44px;padding:0 16px;border:1.5px dashed var(--stroke-2);border-radius:999px;font-weight:650;font-size:14px;color:var(--muted)}
.vv-nenhum[aria-pressed=true]{border-style:solid;border-color:var(--coral);color:#FFB4AC;background:rgba(255,90,79,.1)}
.vv.vv-nada>.vv-itens{opacity:.38;pointer-events:none}
.vv-travado>.vv-itens{opacity:.82}
.vv-msg[hidden],.vv-sub[hidden],.vv-enviar[hidden],.vv-retentar[hidden]{display:none}
`;
const CSS_REDUZ = `
@media (prefers-reduced-motion:reduce){
  #vivoLote,#vivoLote *,#vivoLote *::before,#vivoLote *::after,.vv,.vv *,.vv *::before,.vv *::after,.vv-pe-lote,.vv-pe-lote *,.vv-pe-lote *::before{animation:none!important;transition:none!important}
  .vv-et.andamento .vv-et-no{box-shadow:0 0 0 2px #8FD0FF,0 0 0 6px rgba(143,208,255,.22)}
}`;
function instalarCss(doc) {
  doc = doc || (temDom ? document : null);
  if (!doc || doc.getElementById("estiloVivo")) return;
  const s = doc.createElement("style");
  s.id = "estiloVivo";
  s.textContent = CSS + CSS_REDUZ;
  doc.head.append(s);
}

const Vivo = {MAX_ITENS, MAX_OPCOES, MAX_PEDIDO, NOTA_AGENTE, SEM_VALOR, avaliar, normalizarBloco, normalizarWidget, img, inicial, ajustar, valido, validoNoChat, temCaixa, soPelaCaixa, coletar,
  pedido, cabe, lotes, doLote, temResponder, faseEnvio, podar, FAB, ligar, CSS: CSS + CSS_REDUZ, instalarCss,
  // o bloco vivo no chat (vivo_chat.js, 18/12): o formato do Konoha e o que o chat reaproveita do lote
  PC_CHAT, MAX_MSG_JSON, MAX_BLOCOS_FALA, lerBlocoChat, validarEnvio, corpoEnvio, cabecalho, agoraIso, mensagemDecisao, jsonPy, decisaoDe, textoDecisao, lerJsonPy, avaliarPy,
  armazem, fabricaImagens, novoBloco, atualizarBloco, travar, selo, estadoDe, atualizarPe, jaEnviado: inst => !!inst.enviado,
  // o que o vivo_mais.js usa para desenhar os widgets de arrastar do mesmo jeito
  _ui: {el, btn, ico, I, fmt, reduz, flip, rolar, arrasto, limita, copia, igual, passoDe, tres, txt, ocupadoArrasto: () => arrastando > 0}};
if (typeof module !== "undefined" && module.exports) module.exports = Vivo;
else raiz.Vivo = Vivo;
})(typeof window !== "undefined" ? window : globalThis);
