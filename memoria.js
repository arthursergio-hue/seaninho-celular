// Seaninho no celular: o painel «🧠 Memória» (16/12/2026; pedido do Arthur: «a mesma tela no app do celular»). Pela regra
// "Monitor e celular compatíveis", é o MESMO cartão do PC (C:\dev\konoha-local, web/memoria.js e memoria.css; contrato
// docs/MEMORIA.md de lá, §4, §8 e §9; os casos comuns em memoria-casos.json, byte a byte iguais nos dois lados): a barra
// de uso com a marca do piso de 6 GB, «28,2 de 31,1 GB · livre 2,9 GB · reserva 96%», o aviso, o «Pode fechar» com o motivo
// e o ✕, a lista dos maiores (🔒 nos protegidos), a confirmação dentro da própria linha, «Fechando…» e «Forçar».
// O caminho é o das ações do app no PC (o cel_pedir tipo "acao", como o ↻ do Foco e o chat reserva; nada de rede nova):
//   1. o PC publica hoje.painel.memoria ({v, lido, mem, grupos (até 12), pode_fechar, liberavel_gb, ok, pode}: o agente com
//      o url.txt da Orquestradora, conferido campo a campo pelo memoria_celular.py);
//   2. o ✕ pede a esse PC a ação {"acao": "memoria_fechar", "id", "confirmado", "forcar", "t"}; o agente leva à rota local
//      POST /api/memoria/fechar da Orquestradora (só 127.0.0.1, o token do url.txt) e devolve na resposta do pedido
//      {"v", "ok", "msg", "precisa"?: "confirmar", "fechando"?, "id", "hora"};
//   3. com «precisa confirmar», a linha vira a pergunta (Fechar / Cancelar); com «fechando», ela fica apagada com o giro até
//      o grupo sumir do retrato («liberou 1,2 GB» no aviso) ou até 15 s («Não fechou…», com o «Forçar»).
// "Não crie, copie": o Monitor de Atividade do macOS (a barra de pressão, a lista por memória, o ✕ «Encerrar» com «Forçar
// encerramento»), o Gerenciador de Tarefas do Windows 11 (agrupado, memória privada) e o iStat Menus (o resumo compacto).
// Texto só por textContent. A parte pura (sem DOM) é testada no Node (test_memoria.cjs, com o memoria-casos.json); a tela, no
// Edge sem janela (prova do cartão).
(function (raiz) {
"use strict";

const ACAO = "memoria_fechar";          // a do ganchos_orq.ACAO_MEMORIA (o agente)
const CHAVE = "memoria";                // hoje.painel[CHAVE] (o memoria_celular.CHAVE)
const MAIORES = 8;                      // «mostra os 8 maiores; ver todos (N)» (§8)
const NAO_FECHOU_MS = 15000;            // «fechando» sem o grupo sumir: «não fechou em 12 s» + o Forçar
const SEM_RESPOSTA_MS = 120000;         // o pedido sem fim depois disso: «o PC não respondeu»
const FREIO_MS = 4000;                  // a linha que acabou de pedir não pede de novo
const PISO_PADRAO_GB = 6.0;
const FIM = ["entregue", "erro", "cancelado"];
const RX_ID = /^(n|d|a|s|k|h|p):[a-z0-9:._-]{1,48}$/;
const RX_HORA = /^([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/;
const PROTEGIDOS = ["p", "k", "h"];
const ICONES = {ninja: "🥷", blender: "🧊", revit: "🏛️", chrome: "🌐", edge: "🌐", slack: "💬", code: "💻", photoshop: "🎨",
  claude: "✳️", whatsapp: "📱", teams: "👥", node: "🟩", python: "🐍", terminal: "⌨️", drive: "☁️", seaninho: "🍃", herdr: "🪟",
  konoha: "🍥", app: "🧩"};

const obj = v => !!v && typeof v === "object" && !Array.isArray(v);
const arr = v => Array.isArray(v) ? v : [];
const fn = f => typeof f === "function";
const umaLinha = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const curto = (s, n) => { const t = umaLinha(s); return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t; };
const num = v => typeof v === "number" && Number.isFinite(v) ? v : 0;
const painelDe = p => (p && p.hoje && obj(p.hoje.painel) && p.hoje.painel) || {};

// ==== a parte pura (as regras do memoria-casos.json) =====================================================================
// GB com 1 casa, meio para cima, com a vírgula: 2.9 -> «2,9»
const virgula = n => (Math.round(n * 10 + 1e-9) / 10).toFixed(1).replace(".", ",");
// MB -> «812 MB» ou «1,2 GB» (o §4.2: a conta em inteiros, meio para cima: 1280 MB = «1,3 GB»)
function tamanho(mb) {
  const n = Math.max(0, Math.trunc(num(mb)));
  if (n < 1000) return `${n} MB`;
  const d = Math.floor((n * 10 + 512) / 1024);
  return `${Math.floor(d / 10)},${d % 10} GB`;
}
// bytes -> GB com 1 casa, meio para cima (o §4.2)
function gb(bytes) {
  const n = Math.max(0, Math.trunc(num(bytes)));
  return Math.floor((n * 10 + 2 ** 29) / 2 ** 30) / 10;
}
// vermelho: livre < 3 ou commit >= 95; amarelo: livre < 6 ou commit >= 90; senão verde
const cor = (livreGb, commitPct) => (livreGb < 3 || commitPct >= 95) ? "vermelho" : (livreGb < 6 || commitPct >= 90) ? "amarelo" : "verde";
const semZero = n => Number.isInteger(n) ? String(n) : String(n).replace(".", ",");
function aviso(livreGb, commitPct, pisoGb) {
  const piso = pisoGb > 0 ? pisoGb : PISO_PADRAO_GB;
  if (commitPct >= 95) return `Reserva do Windows em ${Math.trunc(commitPct)}%: perto do limite, programa pode fechar sozinho`;
  if (livreGb < piso) return `Abaixo do piso de ${semZero(piso)} GB livres: Revit e jobs pesados esperam`;
  return "";
}
const liberou = mb => { const n = Math.max(0, Math.trunc(num(mb))); return n > 0 ? `Fechou: liberou ${tamanho(n)}` : "Fechou"; };
// a hora em palavras do PC («10h24», «9h05»): o card mostra o motivo que o PC mandou; aqui só a regra comum
const horaTexto = (hh, mm) => `${Math.trunc(hh)}h${String(Math.trunc(mm)).padStart(2, "0")}`;
const paradaHa = min => min >= 120 ? `parada há ${Math.floor(min / 60)} h` : `parada há ${Math.trunc(min)} min`;
const semUsoHa = min => min >= 120 ? `sem uso há ${Math.floor(min / 60)} h` : `sem uso há ${Math.trunc(min)} min`;

// «28,2 de 31,1 GB · livre 2,9 GB · reserva 96%»
function linhaMem(m) {
  if (!obj(m)) return "";
  return `${virgula(num(m.usada_gb))} de ${virgula(num(m.total_gb))} GB · livre ${virgula(num(m.livre_gb))} GB · reserva ${Math.trunc(num(m.commit_pct))}%`;
}
// a largura da barra e o lugar da marca do piso (a fração usada em que sobram os 6 GB livres), em %
const larguraBarra = m => Math.max(0, Math.min(100, Math.round(num(m && m.pct))));
function marcaPiso(m) {
  const t = num(m && m.total_gb), p = num(m && m.piso_gb) || PISO_PADRAO_GB;
  return t > 0 ? Math.max(0, Math.min(100, Math.round(((t - p) / t) * 1000) / 10)) : 0;
}
const podeLiberar = b => obj(b) && num(b.liberavel_gb) > 0 && arr(b.pode_fechar).length > 0 ? `libera até ${virgula(num(b.liberavel_gb))} GB` : "";

// O PC que mostra o painel: o que pode agir primeiro (o WIN), depois o fresco, depois o ligado. ctx: {online(pc)}.
function sinal(pcs, ctx = {}) {
  const online = fn(ctx.online) ? ctx.online : () => true;
  const out = [];
  for (const p of (Array.isArray(pcs) ? pcs : Object.values(pcs || {}))) {
    if (!p || !p.pc) continue;
    const b = painelDe(p)[CHAVE];
    if (!obj(b) || b.v !== 1 || !obj(b.mem)) continue;
    out.push({pc: String(p.pc), b, pode: b.pode === true, ok: b.ok === true, online: !!online(String(p.pc))});
  }
  out.sort((a, c) => (c.pode - a.pode) || (c.ok - a.ok) || (c.online - a.online));
  return out[0] || null;
}
// O texto do pedido (o cel_pedir tipo "acao"); agora: ms (o agente confere o prazo de 2 min com ele)
const pedido = (id, confirmado, forcar, agora) => ({acao: ACAO, id: String(id), confirmado: confirmado === true, forcar: forcar === true,
  t: Math.round(Number(agora) || Date.now())});
const idValido = id => typeof id === "string" && RX_ID.test(id);
const protegido = g => !obj(g) || g.protegido === true || PROTEGIDOS.includes(String(g.id || "").charAt(0));
// O ✕ aparece? O PC pode fechar o grupo, o celular pode pedir (o PC que age) e não está fechando
const temX = (g, b) => obj(g) && obj(b) && b.pode === true && g.pode_fechar === true && !protegido(g) && !g.fechando && idValido(g.id);

// A linha do pedido (a do banco: {estado, resposta, erro}) -> {tipo: ok|precisa|nao|erro, msg}; null enquanto anda.
function resultado(row) {
  if (!obj(row) || !FIM.includes(row.estado)) return null;
  if (row.estado === "cancelado") return {tipo: "erro", msg: "O pedido foi cancelado."};
  if (row.estado === "erro") return {tipo: "erro", msg: curto(row.erro, 200) || "O PC não conseguiu fechar."};
  let r = null;
  try { r = JSON.parse(String(row.resposta || "")); } catch (e) { r = null; }
  if (!obj(r)) return {tipo: "erro", msg: "O PC respondeu torto: tente de novo."};
  const msg = curto(r.msg, 200);
  if (r.ok === true) return {tipo: "ok", msg: msg || "Fechando…"};
  if (r.precisa === "confirmar") return {tipo: "precisa", msg: msg || "Fechar mesmo?"};
  return {tipo: "nao", msg: msg || "O Konoha não fechou."};
}
// A pergunta do «Forçar» (o Revit perde o que não foi salvo; os outros, o mesmo em palavras comuns)
const perguntaForcar = g => obj(g) && g.icone === "revit" ? "Forçar perde o que não foi salvo no Revit. Forçar mesmo?"
  : "Forçar fecha à força: o que não foi salvo se perde. Forçar mesmo?";
// Os grupos na ordem do PC (mb, do maior para o menor); os primeiros MAIORES, ou todos
function visiveis(grupos, todos) {
  const g = arr(grupos).filter(x => obj(x) && idValido(x.id));
  return todos ? g : g.slice(0, MAIORES);
}
// Para a barrinha de cada linha: a fração do maior (0 a 1)
const fracao = (g, maior) => maior > 0 ? Math.max(0.02, Math.min(1, num(g && g.mb) / maior)) : 0;

// 17/12 e 18/12 (pedido do Arthur: «Lembra de dar nome aos ninjas» e, pelo celular, «Não só esse mas todos! Foto e nome
// certinho»): a linha da ninja com personagem mostra o ROSTO dele no lugar do 🥷, o NOME grande e o «assunto» menor ao lado
// («Kankuro» · «360 altos»), como no PC (o textosDe do web/memoria.js do konoha-local, copiado). O sub perde o «<Personagem> ·
// » do começo (o PC o manda para o celular de antes, que não conhece o assunto); o nome técnico vai ao title e ao aria. Sem
// personagem (programa, cópia, pessoal), como antes. `pf`: a linha do «Pode fechar», que mostra o motivo no lugar do sub.
const PESSOAL = /pessoal/i;
const pessoalDe = g => !obj(g) || PESSOAL.test(umaLinha(g.nome)) || PESSOAL.test(umaLinha(g.sub)) || PESSOAL.test(umaLinha(g.de));
function textosDe(g, pf) {
  g = obj(g) ? g : {};
  const tecnico = umaLinha(g.nome), pers = g.tipo === "ninja" && !pessoalDe(g) ? Array.from(umaLinha(g.personagem)).slice(0, 40).join("") : "";
  const motivo = pf && g.motivo ? String(g.motivo) : "";
  let sub = motivo || String(g.sub || "");
  if (pers && !motivo) {
    if (sub === pers) sub = "";
    else if (sub.startsWith(pers + " · ")) sub = sub.slice(pers.length + 3);
  }
  const assunto = pers ? Array.from(umaLinha(g.assunto)).slice(0, 40).join("") : "";
  return {nome: pers || tecnico, assunto, sub, titulo: pers ? tecnico : "",
          rotulo: pers ? (tecnico && tecnico !== pers ? `${pers} (${tecnico})` : pers) : tecnico};
}
// O rosto da linha: {src, reserva} pelo slug que o agente conferiu (personagem_slug), só da lista do personagens.js (ou de
// uma central); null sem ele (fica o ícone de sempre). P: o window.Personagens (no node, o require dos testes).
function rostoDe(g, P) {
  if (!obj(g) || g.tipo !== "ninja" || pessoalDe(g) || !P || !fn(P.avatar)) return null;
  const slug = typeof g.personagem_slug === "string" ? g.personagem_slug : "";
  const central = arr(P.CENTRAIS).includes(slug);
  if (!slug || (!central && !(fn(P.valido) && P.valido(slug)))) return null;
  const src = P.avatar(slug);
  if (!src) return null;
  const reserva = central ? (P.HOKAGE_ANTES && P.HOKAGE_ANTES.p) || "" : fn(P.ninjaDe) ? P.ninjaDe(slug) : "";
  return {src, reserva};
}

const PURO = {ACAO, CHAVE, MAIORES, NAO_FECHOU_MS, SEM_RESPOSTA_MS, ICONES, virgula, tamanho, gb, cor, aviso, liberou, horaTexto,
  paradaHa, semUsoHa, linhaMem, larguraBarra, marcaPiso, podeLiberar, sinal, pedido, idValido, protegido, temX, resultado,
  perguntaForcar, visiveis, fracao, textosDe, rostoDe};

// ==== a tela (só no navegador) ==========================================================================================
// estado por id: {fase: conf|pedindo|andando|fechando|nao, pergunta, forcar, pedido, desde, msg, livre0, nome, pc}
const E = {op: null, doc: null, el: null, partes: null, lista: [], sinal: null, estado: new Map(), todos: false, linhas: new Map(),
  tid: 0, relogio: 0, sigCorpo: "", freio: new Map()};
const agoraMs = () => (E.op && fn(E.op.agora) ? Number(E.op.agora()) || Date.now() : Date.now());
const nomePc = pc => (E.op && fn(E.op.nomePc) ? E.op.nomePc(pc) : String(pc || "PC")) || "PC";
const avisar = (m, o) => { if (E.op && fn(E.op.avisar)) E.op.avisar(m, o); };

function h(doc, tag, cls, texto, attrs) {
  const e = doc.createElement(tag);
  if (cls) e.className = cls;
  if (texto != null && texto !== "") e.textContent = texto;
  for (const k of Object.keys(attrs || {})) e.setAttribute(k, attrs[k]);
  return e;
}
const texto = (el, s) => { if (el && el.textContent !== s) el.textContent = s; };
const attr = (el, k, v) => { if (el && el.getAttribute(k) !== v) el.setAttribute(k, v); };

function criar(doc) {
  const sec = h(doc, "section", "bloco mem", "", {"aria-label": "Memória"});
  const cab = h(doc, "h3", "", "", {id: "mem-titulo"});
  const t = h(doc, "span", "mem-t", "🧠 Memória"), hora = h(doc, "span", "mem-hora", "");
  cab.append(t, hora);
  const corpo = h(doc, "div", "mem-corpo");
  const barra = h(doc, "div", "mem-barra", "", {role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100"});
  const uso = h(doc, "i", "mem-uso"), piso = h(doc, "i", "mem-piso", "", {title: "Piso de 6 GB livres: abaixo dele Revit e jobs pesados esperam"});
  barra.append(uso, piso);
  const linha = h(doc, "p", "mem-linha"), av = h(doc, "p", "mem-aviso", "", {role: "status"}), nota = h(doc, "p", "mem-nota");
  const pode = h(doc, "div", "mem-pode");
  const podeH = h(doc, "div", "mem-pode-h");
  const podeT = h(doc, "b", "", "Pode fechar"), podeL = h(doc, "span", "mem-pode-n");
  podeH.append(podeT, podeL);
  const podeUl = h(doc, "ul", "mem-ul", "", {role: "list"});
  pode.append(podeH, podeUl);
  const lista = h(doc, "ul", "mem-ul mem-lista", "", {role: "list"});
  const todos = h(doc, "button", "mem-todos", "", {type: "button", "data-mem-todos": ""});
  const resto = h(doc, "p", "mem-resto");
  corpo.append(barra, linha, av, nota, pode, lista, todos, resto);
  sec.append(cab, corpo);
  E.partes = {sec, hora, barra, uso, piso, linha, av, nota, pode, podeL, podeUl, lista, todos, resto};
  E.el = sec;
  return sec;
}

// A linha de um grupo (sempre refeita quando o que ela mostra muda: a lista não recria as outras)
// O ícone da linha: o rosto do personagem (a <img> com a reserva que o Personagens.ligar põe no lugar se não abrir) ou o
// emoji de sempre
function iconeDe(doc, g) {
  const r = rostoDe(g, raiz.Personagens);
  if (!r) return h(doc, "span", "mem-ic", ICONES[g.icone] || ICONES.app, {"aria-hidden": "true"});
  const ic = h(doc, "span", "mem-ic mem-pn", "", {"aria-hidden": "true"});
  const img = h(doc, "img", "", "", {src: r.src, alt: "", width: "28", height: "28", decoding: "async", draggable: "false"});
  if (r.reserva) img.setAttribute("data-reserva", r.reserva);
  ic.append(img);
  return ic;
}
// O nome grande e o assunto menor (18/12), numa linha; o nome técnico no title
function cabDe(doc, g, tx) {
  const cab = h(doc, "div", "mem-cab");
  const nome = h(doc, "span", "mem-nome", tx.nome);
  if (tx.titulo) nome.title = tx.titulo;
  cab.append(nome);
  if (tx.assunto) cab.append(h(doc, "span", "mem-ass", tx.assunto));
  return cab;
}
function linhaDe(doc, g, b, st, maior) {
  const li = h(doc, "li", "mem-l", "", {"data-id": g.id, "data-fase": st ? st.fase : g.fechando ? "fechando" : ""});
  if (g.protegido) li.classList.add("prot");
  const tx = textosDe(g, false);
  const ic = iconeDe(doc, g);
  const meio = h(doc, "div", "mem-meio");
  const nome = cabDe(doc, g, tx);
  const sub = h(doc, "div", "mem-sub");
  const lado = h(doc, "div", "mem-lado");
  lado.append(h(doc, "span", "mem-mb", tamanho(g.mb)));
  const fase = st ? st.fase : g.fechando ? "fechando" : "";
  if (fase === "conf") {
    li.classList.add("conf");
    sub.textContent = st.pergunta;
    const bt = h(doc, "div", "mem-bts");
    bt.append(h(doc, "button", "mem-bt perigo", st.forcar ? "Forçar" : "Fechar", {type: "button", "data-mem": "sim", "data-id": g.id}),
      h(doc, "button", "mem-bt", "Cancelar", {type: "button", "data-mem": "nao", "data-id": g.id}));
    meio.append(nome, sub, bt);
  } else if (fase === "pedindo" || fase === "andando" || fase === "fechando") {
    li.classList.add("fechando");
    sub.textContent = (st && st.msg) || (g.fechando && g.fechando.msg) || "Fechando…";
    li.setAttribute("aria-busy", "true");
    lado.append(h(doc, "span", "mem-gira", "", {"aria-hidden": "true"}));
    meio.append(nome, sub);
  } else if (fase === "nao") {
    li.classList.add("nao");
    sub.textContent = (st && st.msg) || "Não fechou.";
    meio.append(nome, sub);
    if ((g.pode_forcar || (st && st.forcavel)) && g.fechar !== "forcar" && b.pode === true) {
      const bts = h(doc, "div", "mem-bts");
      bts.append(h(doc, "button", "mem-bt perigo", "Forçar", {type: "button", "data-mem": "forcar", "data-id": g.id}),
        h(doc, "button", "mem-bt", "Deixar", {type: "button", "data-mem": "nao", "data-id": g.id}));
      meio.append(bts);
    } else meio.append(h(doc, "button", "mem-bt", "Deixar", {type: "button", "data-mem": "nao", "data-id": g.id}));
  } else {
    sub.textContent = g.pode_fechar && g.motivo ? g.motivo : tx.sub || "";
    meio.append(nome, sub);
    if (g.pode_fechar && g.motivo && g.sub) nome.title = [tx.titulo, g.sub].filter(Boolean).join(" · ");
  }
  const bar = h(doc, "i", "mem-bar");
  bar.style.width = Math.round(fracao(g, maior) * 100) + "%";
  meio.append(bar);
  if (g.protegido) {
    lado.append(h(doc, "span", "mem-cad", "🔒", {title: g.protecao || "Protegido", role: "img", "aria-label": `Protegido: ${g.protecao || "sem ✕"}`}));
  } else if (temX(g, b) && !fase) {
    lado.append(h(doc, "button", "mem-x", "✕", {type: "button", "data-mem": "x", "data-id": g.id, "aria-label": `Fechar ${tx.rotulo || g.nome}`}));
  }
  li.append(ic, meio, lado);
  return li;
}

// Põe as linhas na ordem certa sem recriar as que não mudaram (a chave: seção + id; a assinatura: o que a linha mostra)
function ordenar(doc, ul, secao, itens, b, maior) {
  const novos = new Map();
  const velhos = E.linhas;
  const vistos = new Set();
  itens.forEach(g => {
    const k = secao + "|" + g.id, st = E.estado.get(g.id) || null;
    const sig = JSON.stringify([g, b.pode === true, st && [st.fase, st.pergunta, st.msg, st.forcavel, st.forcar], maior]);
    let r = velhos.get(k);
    if (!r || r.sig !== sig) r = {sig, el: linhaDe(doc, g, b, st, maior)};
    novos.set(k, r);
    vistos.add(k);
  });
  let i = 0;
  for (const [k, r] of novos) {
    if (ul.children[i] !== r.el) ul.insertBefore(r.el, ul.children[i] || null);
    velhos.set(k, r);
    i++;
  }
  for (const k of [...velhos.keys()]) if (k.startsWith(secao + "|") && !vistos.has(k)) { const r = velhos.get(k); if (r.el.parentNode === ul) r.el.remove(); velhos.delete(k); }
  while (ul.children.length > itens.length) ul.lastElementChild.remove();
}

function pintarCartao() {
  const doc = E.doc, s = E.sinal, host = doc && doc.getElementById("p-memoria");
  if (!host) return;
  if (!s) { if (E.el && E.el.parentNode) { E.el.remove(); E.el = null; E.linhas.clear(); } return; }
  if (!E.el || !E.el.isConnected) { E.linhas.clear(); host.textContent = ""; host.append(criar(doc)); }
  const P = E.partes, b = s.b, m = b.mem;
  const cr = cor(num(m.livre_gb), num(m.commit_pct));
  texto(P.hora, b.lido ? `às ${b.lido}` : "");
  attr(P.barra, "data-cor", cr);
  attr(P.barra, "aria-valuenow", String(larguraBarra(m)));
  attr(P.barra, "aria-label", `Memória em uso: ${larguraBarra(m)}%`);
  const larg = larguraBarra(m) + "%", piso = marcaPiso(m) + "%";
  if (P.uso.style.width !== larg) P.uso.style.width = larg;
  if (P.piso.style.left !== piso) P.piso.style.left = piso;
  texto(P.linha, linhaMem(m));
  const av = aviso(num(m.livre_gb), num(m.commit_pct), num(m.piso_gb));
  texto(P.av, av);
  P.av.hidden = !av;
  attr(P.av, "data-cor", cr);
  // a nota: o PC que só lê, o retrato velho, o PC desligado
  let nota = "";
  if (!s.online) nota = `${nomePc(s.pc)} fora do ar · o que está aqui é de ${b.lido || "antes"}`;
  else if (!s.ok) nota = `retrato parado desde ${b.lido || "antes"}: o Konoha de ${nomePc(s.pc)} não está atualizando`;
  else if (!s.pode) nota = "só leitura aqui: o ✕ vale no Konoha (o WIN)";
  texto(P.nota, nota);
  P.nota.hidden = !nota;
  const grupos = arr(b.grupos).filter(g => obj(g) && idValido(g.id));
  const porId = new Map(grupos.map(g => [g.id, g]));
  const maior = Math.max(1, ...grupos.map(g => num(g.mb)));
  const pode = arr(b.pode_fechar).map(i => porId.get(i)).filter(g => g && !g.protegido);
  P.pode.hidden = !pode.length;
  texto(P.podeL, podeLiberar(b));
  ordenar(doc, P.podeUl, "pode", pode, b, maior);
  const itens = visiveis(grupos, E.todos);
  ordenar(doc, P.lista, "lista", itens, b, maior);
  const falta = grupos.length - MAIORES;
  P.todos.hidden = falta <= 0;
  texto(P.todos, E.todos ? "ver só os maiores" : `ver todos (${grupos.length})`);
  attr(P.todos, "aria-expanded", String(E.todos));
  texto(P.resto, "");
  P.resto.hidden = true;
}

// A cada leitura: quem fechou saiu do retrato; quem não saiu em 15 s não fechou
function checar() {
  const agora = Date.now(), b = E.sinal && E.sinal.b;
  const grupos = new Map(arr(b && b.grupos).filter(g => obj(g) && idValido(g.id)).map(g => [g.id, g]));
  let mudou = false, ativo = false;
  for (const [id, st] of [...E.estado]) {
    if (st.fase === "andando") {
      const row = E.op && fn(E.op.pedido) ? E.op.pedido(st.pedido) : null;
      const r = resultado(row);
      if (r) {
        if (r.tipo === "ok") Object.assign(st, {fase: "fechando", desde: agora, msg: "Fechando…"});
        else if (r.tipo === "precisa") Object.assign(st, {fase: "conf", pergunta: r.msg, forcar: st.forcar});
        else { Object.assign(st, {fase: "nao", msg: r.msg}); if (r.tipo === "erro") avisar(`Não fechei ${st.nome}: ${r.msg}`, {erro: true}); }
        mudou = true;
      } else if (agora - st.desde > SEM_RESPOSTA_MS) {
        Object.assign(st, {fase: "nao", msg: `O ${nomePc(st.pc)} não respondeu: tente de novo daqui a pouco.`});
        mudou = true;
      }
    }
    if (st.fase === "fechando" || st.fase === "andando" || st.fase === "pedindo") {
      const g = grupos.get(id);
      if (st.fase === "fechando" && b && !g) {   // sumiu do retrato: fechou
        const ganho = Math.max(0, Math.round((num(b.mem && b.mem.livre_gb) - num(st.livre0)) * 1024));
        avisar(ganho > 0 ? `${st.nome} fechou: liberou ${tamanho(ganho)}` : `${st.nome} fechou`);
        E.estado.delete(id);
        mudou = true;
        continue;
      }
      if (st.fase === "fechando" && g && (g.pode_forcar === true || agora - st.desde > NAO_FECHOU_MS)) {
        Object.assign(st, {fase: "nao", forcavel: true, msg: "Não fechou em 12 s: a janela pode estar perguntando algo."});
        mudou = true;
      } else ativo = true;
    }
  }
  relogio(ativo);
  return mudou;
}
function relogio(ligar) {
  if (ligar && !E.relogio) E.relogio = setInterval(() => { checar(); pintarCartao(); }, 1000);
  if (!ligar && E.relogio) { clearInterval(E.relogio); E.relogio = 0; }
}

function achar(id) {
  const g = arr(E.sinal && E.sinal.b && E.sinal.b.grupos).find(x => obj(x) && x.id === id);
  return g || null;
}
async function enviar(id, confirmado, forcar) {
  const s = E.sinal, g = achar(id);
  if (!s || !g || protegido(g)) return;
  const agora = Date.now();
  if (E.freio.get(id) > agora) return;
  if (!s.online) return avisar(`O ${nomePc(s.pc)} está desligado: tente quando ele ligar.`, {erro: true});
  E.freio.set(id, agora + FREIO_MS);
  const st = {fase: "pedindo", desde: agora, msg: "Pedindo ao " + nomePc(s.pc) + "…", nome: textosDe(g).nome, pc: s.pc, forcar, pedido: "",
    livre0: num(s.b.mem && s.b.mem.livre_gb), pergunta: ""};
  E.estado.set(id, st);
  pintarCartao();
  try {
    st.pedido = String(await E.op.pedir(s.pc, pedido(id, confirmado, forcar, agoraMs())) || "");
    if (!st.pedido) throw new Error("o banco não devolveu o pedido");
    st.fase = "andando";
    st.msg = `Esperando o ${nomePc(s.pc)}…`;
    relogio(true);
    if (fn(E.op.volta)) E.op.volta();
  } catch (e) {
    Object.assign(st, {fase: "nao", msg: fn(E.op.motivo) ? E.op.motivo(e) : String((e && e.message) || "sem rede")});
    avisar(`Não saiu do celular: ${st.msg}`, {erro: true});
  }
  pintarCartao();
}
function tocar(acao, id) {
  const g = achar(id), st = E.estado.get(id);
  if (acao === "x") {
    if (!g || !E.sinal || !temX(g, E.sinal.b) || (st && st.fase !== "nao")) return;
    if (g.confirmar) E.estado.set(id, {fase: "conf", pergunta: g.confirmar, forcar: false, nome: textosDe(g).nome, desde: Date.now()});
    else return enviar(id, false, false);
  } else if (acao === "sim") {
    if (!st || st.fase !== "conf") return;
    return enviar(id, true, st.forcar === true);
  } else if (acao === "nao") {
    E.estado.delete(id);
  } else if (acao === "forcar") {
    if (!g) return;
    E.estado.set(id, {fase: "conf", pergunta: perguntaForcar(g), forcar: true, nome: textosDe(g).nome, desde: Date.now()});
  }
  pintarCartao();
}

// A cada desenho do Início (a página chama depois do Foco.pintar): o PC que mostra, o cartão no lugar, o pedido que andou.
function pintar(lista) {
  if (!E.doc) return;
  E.lista = Array.isArray(lista) ? lista : Object.values(lista || {});
  E.sinal = sinal(E.lista, {online: pc => !(E.op && fn(E.op.online)) || !!E.op.online(pc)});
  checar();
  pintarCartao();
}
// op: {doc, pedir(pc, obj) -> Promise<id do pedido>, pedido(id) -> a linha do banco | null, volta(), online(pc), nomePc(pc),
//      avisar(msg, opcoes), motivo(erro) -> frase, agora() -> ms}
function ligar(op) {
  E.op = op || {};
  const doc = (op && op.doc) || raiz.document;
  if (!doc || E.doc) return;
  E.doc = doc;
  doc.addEventListener("click", e => {
    const alvo = e.target && e.target.closest ? e.target.closest("#p-memoria [data-mem], #p-memoria [data-mem-todos]") : null;
    if (!alvo) return;
    e.preventDefault();
    e.stopPropagation();
    if (alvo.hasAttribute("data-mem-todos")) { E.todos = !E.todos; return pintarCartao(); }
    tocar(alvo.getAttribute("data-mem"), alvo.getAttribute("data-id") || "");
  });
  doc.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    const abertos = [...E.estado].filter(([, st]) => st.fase === "conf");
    if (!abertos.length || !doc.querySelector("#p-memoria .mem-l.conf")) return;
    abertos.forEach(([id]) => E.estado.delete(id));
    pintarCartao();
  });
}

const Memoria = {...PURO, ligar, pintar, tocar, _E: E};
if (typeof module !== "undefined" && module.exports) module.exports = Memoria;
else raiz.Memoria = Memoria;
})(typeof window !== "undefined" ? window : globalThis);
