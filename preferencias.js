"use strict";
// As Preferências do Hokage no celular (07/12/2026, especificação C, tarefa C2: Ajustes › Hokage › 📌 Preferências).
// A lista viva do que o Arthur já disse sobre como o Hokage deve agir (o %APPDATA%\SeaninhoPro\preferencias-arthur.json do
// PC), por escopo, com liga/desliga, editar, nova, apagar, busca e "Copiar preferências".
//
// "Não crie, copie": a tela da Orquestradora do PC, C:\dev\konoha-local\web\preferencias.js (l.1-131) e preferencias.css
// (l.1-36), com os prints prova\preferencias-estreito.png e preferencias-busca.png:
//   - os grupos por escopo, "Geral" primeiro e o resto pelo nome em pt-BR (l.86-105), com "ativas/total" no cabeçalho;
//   - a chave liga/desliga (role=switch, l.53-55; css l.29-33), a edição (l.56-69; aqui numa folha que sobe de baixo, como a
//     #dcFolha das Decisões, porque a 390 px a edição no lugar espreme o texto), apagar com "Apagar? Sim / Não" no lugar
//     (l.75-79), "+ nova" (l.33-40 e 108-112), a busca sem acento (l.7 e 90), "Copiar preferências" com a reserva do
//     textarea escondido (l.114-123) e os nomes dos escopos (l.10-12);
//   - o bloco do Copiar é o Preferencias.bloco() do konoha-local/preferencias.py (l.150-158, com o _curta l.41-44), letra
//     por letra (o test_preferencias.cjs compara com o Python), e o escopo novo é o _escopo (l.35-38);
//   - sem o agente 0.9.0.34, o resumo do cartão do dia que o konoha-local/celular.py publica (cartoes_prefs l.238-247:
//     "Preferências do Arthur" · "N ativas de M" + as 5 últimas, juntado no grupo win-5-outros).
// O tema é o escuro da página (os tokens --ink, --muted, --glass… do index.html), não o papel claro do Konoha.
//
// Contas puras (sem DOM, sem rede, sem relógio implícito) testadas no Node (test_preferencias.cjs); o desenho fica no ligar(),
// que só roda no navegador e monta tudo com createElement + textContent (o texto de fora nunca vira marcação). Rede só pela
// cola: o ligar() recebe pedir/pedido/copiar/avisar. Nada sai sozinho: só o toque do Arthur manda pedido.
(function (raiz) {
"use strict";

const ACAO = "preferencia";
const AGENTE_NOVO = "0.9.0.34";   // só referência: a lista liga pela presença do hoje.painel.preferencias
const MAX_PEDIDO = 8000;                       // o texto do cel_pedir (decisoes.js l.21: letras, não bytes)
const MAX_TITULO = 90, MAX_REGRA = 700, MIN_REGRA = 3;   // os limites do preferencias.py do Konoha (l.22)
const ESCOPO = /^[a-z0-9][a-z0-9:_-]{0,39}$/;  // o ESCOPO do preferencias.py (l.21)
const SEM_ID_MS = 60e3;                        // o pedido que não ganhou id em 1 min: "Não sei se saiu"
const SEM_RESPOSTA_MS = 15 * 60e3;             // o pedido que o PC não pegou em 15 min (como as Decisões)
const ASSENTAR_MS = 30e3;                      // entregue e o painel ainda não trouxe: espera até 30 s, depois solta
const CHAVE_ABERTOS = "orq.pref.abertos", CHAVE_FONTE = "orq.pref.fonte";
const TX = {
  precisa: "precisa do Seaninho do PC atualizado",
  semAgente: "Para ver a lista inteira e mudar daqui, o Seaninho do PC precisa estar atualizado. "
    + "Até lá, mude pela Orquestradora do PC.",
  soLeitura: "Só leitura: para mudar daqui, o Seaninho do PC precisa estar atualizado.",
  cartaoCurto: "O cartão do dia traz só o começo de cada uma (…); o texto inteiro também abre aqui com o Seaninho do PC atualizado.",
  segredo: "Tem texto escondido (parece senha ou chave): edite no PC",
  longo: "Texto longo: edite no PC",
  vazia: "Nenhuma preferência ainda.",
  nada: "Nada com esse nome.",
  copiado: "Copiado: cole na outra sessão",
  semCopia: "Não consegui copiar",
};
// Os nomes dos escopos (Konoha web/preferencias.js l.10-12)
const NOMES = {geral: "Geral", chat: "Conversa com o Hokage", imagens: "Imagens", slack: "Slack e mensagens", conta: "Conta e permissões",
  janela: "Janela e painel", monitor: "Monitor e celular", decisoes: "Decisões e Batelada", entregas: "Entregas", sessoes: "Sessões",
  "uso-ia": "Uso de IA", projeto: "Projetos"};

const txt = v => (v == null ? "" : String(v));
const objeto = v => !!v && typeof v === "object" && !Array.isArray(v);
const num = v => (typeof v === "number" && Number.isFinite(v) ? v : null);
const letras = t => Array.from(txt(t)).length;   // como o len() do Python e o length() do Postgres (o emoji conta 1)
const corta = (t, n) => { const a = Array.from(txt(t)); return a.length > n ? a.slice(0, n).join("") : txt(t); };
// 07/12 (o cético das ações, A5): sem internet? (o ehRede da página: o erro do fetch, o tempo esgotado de 15 s, ou a mensagem
// do fetch que o banco devolve) e o id fixo do pedido (o uuid v4 que o cel_pedir aceita, como o arroba.js)
const ehRede = e => !!(e && (e.rede || /failed to fetch|network|load failed|demorou demais/i.test(String((e && e.message) || e))));
function novoUuid() {
  const c = raiz.crypto;
  if (c && typeof c.randomUUID === "function") return c.randomUUID().toLowerCase();
  const b = new Uint8Array(16);
  if (c && typeof c.getRandomValues === "function") c.getRandomValues(b); else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map(x => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
// O espaço do Python (str.isspace e o \s do re em texto): o \s do JS sem o \ufeff e com o \x1c-\x1f e o \x85
const ESP = "[\\t\\n\\v\\f\\r \\x1c-\\x1f\\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000]";
const ESP_PONTAS = new RegExp(`^${ESP}+|${ESP}+$`, "g"), ESP_VARIOS = new RegExp(`${ESP}+`, "g");
const FIM_FRASE = new RegExp(`[.;]${ESP}`);
const tira = s => txt(s).replace(ESP_PONTAS, "");   // o .strip() do Python

const semAcento = s => String(s).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();   // Konoha l.7
const nomeEscopo = e => { e = txt(e); return NOMES[e] || (e.startsWith("projeto:") ? "Projeto · " + e.slice(8).replace(/^./, c => c.toUpperCase()) : e); };
const dataBr = iso => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso || ""); return m ? `${m[3]}/${m[2]}/${m[1]}` : ""; };   // Konoha l.14

// O _escopo do Konoha (preferencias.py l.35-38): sem acento, minúsculo, espaços viram "-", fora da regra vira "geral"
function normalizarEscopo(v) {
  let e = String(v || "geral").normalize("NFD").replace(/[^\x00-\x7f]/g, "").toLowerCase();
  e = tira(e).replace(ESP_VARIOS, "-");
  return ESCOPO.test(e) ? e : "geral";
}
// O _curta do Konoha (preferencias.py l.41-44): a primeira frase da regra; passou do limite, corta na última palavra com "…"
function curta(regra, limite = 120) {
  const s = tira(regra), m = FIM_FRASE.exec(s);
  const r = m ? s.slice(0, m.index + 1) : s;
  const a = Array.from(r);
  if (a.length <= limite) return r;
  const corte = a.slice(0, limite - 1).join(""), i = corte.lastIndexOf(" ");
  return (i >= 0 ? corte.slice(0, i) : corte) + "…";
}
// O bloco para colar em outras sessões: o Preferencias.bloco() do Konoha (l.150-158), só das ativas
function bloco(itens) {
  const grupos = new Map();
  for (const x of Array.isArray(itens) ? itens : []) {
    if (!objeto(x) || x.ativa === false || x.ativa === 0 || x.ativa === null || x.ativa === "") continue;
    const e = txt(x.escopo) || "geral";
    if (!grupos.has(e)) grupos.set(e, []);
    grupos.get(e).push(x);
  }
  const linhas = ["Preferências do Arthur (siga; a lista viva fica em %APPDATA%\\SeaninhoPro\\preferencias-arthur.json):"];
  const ordem = [...grupos.keys()].sort((a, b) => (a !== "geral") - (b !== "geral") || (a < b ? -1 : a > b ? 1 : 0));
  for (const e of ordem) {
    linhas.push(`[${e}]`);
    for (const x of grupos.get(e)) linhas.push(`- ${txt(x.titulo)}: ${curta(x.regra)}`);
  }
  return linhas.join("\n");
}

// ---- os dados ----------------------------------------------------------------------------------------------------------
// hoje.painel.preferencias de um PC, conferido (o agente já confere; aqui é a defesa da página). null se não serve.
function normalizarDados(raw) {
  if (!objeto(raw) || !Array.isArray(raw.itens)) return null;
  const itens = [], vistos = new Set();
  for (const x of raw.itens) {
    if (!objeto(x)) continue;
    const id = corta(x.id, 80);
    if (!id || vistos.has(id)) continue;
    vistos.add(id);
    itens.push({id, titulo: corta(x.titulo, 2 * MAX_TITULO), regra: corta(x.regra, 2 * MAX_REGRA), citacao: corta(x.citacao, 800),
      data: corta(x.data, 10), escopo: corta(x.escopo, 40) || "geral", ativa: x.ativa !== false, h: corta(x.h, 16),
      mascarado: x.mascarado === true, regra_cortada: x.regra_cortada === true});
  }
  const ativas = itens.filter(x => x.ativa).length;
  return {versao: num(raw.versao) || 1, pode_editar: raw.pode_editar === true, atualizado: txt(raw.atualizado), marca: txt(raw.marca),
    n: num(raw.n) != null ? raw.n : itens.length, ativas: num(raw.ativas) != null ? raw.ativas : ativas,
    cortado: txt(raw.cortado), faltam: Math.max(0, num(raw.faltam) || 0), itens};
}
const quando = v => { const n = num(v); if (n != null) return n < 1e12 ? n * 1000 : n; const t = Date.parse(txt(v)); return Number.isFinite(t) ? t : null; };

// O resumo do cartão do dia (o agente 0.9.0.32 já publica): o grupo dos cartões externos que traz "📌 Preferências do
// Arthur" ("N ativas de M") e, logo depois, as até 5 últimas ("•"). O mais novo entre os PCs.
// Quantas ativas o cartão não mostra (07/12, a conferência final: "73 ativas de 73" com 5 na tela, sem dizer das outras 68)
function faltamNoCartao(r) {
  if (!r || !Number.isFinite(r.ativas)) return 0;
  return Math.max(0, r.ativas - (Array.isArray(r.ultimas) ? r.ultimas.length : 0));
}
function resumoDoCartao(lista) {
  let melhor = null;
  for (const [chave, p] of lista) {
    const grupos = p && p.hoje && p.hoje.painel && p.hoje.painel.cartoes_externos;
    for (const g of Array.isArray(grupos) ? grupos : []) {
      const cs = objeto(g) && Array.isArray(g.cartoes) ? g.cartoes : [];
      const i = cs.findIndex(c => objeto(c) && (/(^|-)prefs-total$/.test(txt(c.id)) || (txt(c.icone) === "📌" && txt(c.titulo) === "Preferências do Arthur")));
      if (i < 0) continue;
      const ultimas = [];
      for (let k = i + 1; k < cs.length && ultimas.length < 5; k++) {
        const c = cs[k];
        if (!objeto(c) || !(/(^|-)prefs-pref-\d+$/.test(txt(c.id)) || txt(c.icone) === "•")) break;
        ultimas.push({titulo: txt(c.titulo), linha: txt(c.linha)});
      }
      const linha = txt(cs[i].linha), m = /(\d+)\s+ativas?\s+de\s+(\d+)/.exec(linha);
      const r = {pc: txt(p.pc) || chave, linha, ultimas, atualizado: quando(g.atualizado), ativas: m ? +m[1] : null, n: m ? +m[2] : null};
      if (!melhor || (r.atualizado || 0) > (melhor.atualizado || 0)) melhor = r;
    }
  }
  return melhor;
}
// A fonte da tela: o PC que publica a lista (com os dois, o de "atualizado" mais novo, ou o escolhido na chip).
// {pc, dados, outros: [{pc, atualizado, marca}], diferentes, maisNova, resumoCartao}
function escolherFonte(pcs, preferido = "") {
  const lista = Object.entries(objeto(pcs) ? pcs : {}).filter(([, p]) => objeto(p));
  const com = [];
  for (const [chave, p] of lista) {
    const d = normalizarDados(p.hoje && p.hoje.painel && p.hoje.painel.preferencias);
    if (d) com.push({pc: txt(p.pc) || chave, dados: d, t: quando(d.atualizado) || 0});
  }
  com.sort((a, b) => b.t - a.t || (a.pc < b.pc ? -1 : a.pc > b.pc ? 1 : 0));
  const esc = com.find(c => c.pc === preferido) || com[0] || null;
  const outros = com.filter(c => c !== esc).map(c => ({pc: c.pc, atualizado: c.dados.atualizado, marca: c.dados.marca}));
  return {pc: esc ? esc.pc : "", dados: esc ? esc.dados : null, outros, diferentes: !!esc && outros.some(o => o.marca !== esc.dados.marca),
    maisNova: !!esc && esc === com[0], resumoCartao: resumoDoCartao(lista)};
}
// Os grupos da tela: [{escopo, nome, ativas, total, itens}] ("Geral" primeiro, o resto pelo nome em pt-BR, como o Konoha
// l.97); a busca sem acento em título, regra, citação e escopo (Konoha l.90; aqui também o nome do escopo, que é o que
// aparece no cabeçalho); filtro "todas" | "ligadas" | "desligadas". As contas do cabeçalho são do que aparece (Konoha l.100).
function agrupar(itens, {busca = "", filtro = "todas"} = {}) {
  const q = semAcento(txt(busca).trim()), grupos = new Map();
  for (const x of Array.isArray(itens) ? itens : []) {
    if (!objeto(x)) continue;
    if (filtro === "ligadas" && !x.ativa) continue;
    if (filtro === "desligadas" && x.ativa) continue;
    const e = txt(x.escopo) || "geral";
    if (q && !semAcento(`${txt(x.titulo)} ${txt(x.regra)} ${txt(x.citacao)} ${e} ${nomeEscopo(e)}`).includes(q)) continue;
    if (!grupos.has(e)) grupos.set(e, {escopo: e, nome: nomeEscopo(e), ativas: 0, total: 0, itens: []});
    const g = grupos.get(e);
    g.itens.push(x); g.total++; if (x.ativa) g.ativas++;
  }
  return [...grupos.values()].sort((a, b) => (a.escopo === "geral" ? -1 : b.escopo === "geral" ? 1 : a.nome.localeCompare(b.nome, "pt-BR")));
}
function resumo(dados) {
  if (!dados) return "";
  const itens = Array.isArray(dados.itens) ? dados.itens : [];
  const cheio = !dados.faltam;
  const n = cheio ? itens.length : num(dados.n) || itens.length, a = cheio ? itens.filter(x => x.ativa).length : num(dados.ativas) || 0;
  return `${a} ${a === 1 ? "ativa" : "ativas"} de ${n}`;
}
// A hora curta de "atualizado": "08:12" no mesmo dia, "06/12 08:12" em outro (o relógio entra como argumento)
function horaCurta(v, agora) {
  const t = quando(v);
  if (t == null) return "";
  const d = new Date(t), h = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  const a = new Date(num(agora) != null ? agora : t);
  return d.toDateString() === a.toDateString() ? h : `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")} ${h}`;
}

// ---- o pedido ----------------------------------------------------------------------------------------------------------
// O objeto do cel_pedir (o texto vai em JSON). op: "ativa" | "editar" | "criar" | "apagar". Só os campos que mudaram; o
// "h" (a versão do item que a tela mostrou) vai no editar e no apagar. Recusa ({erro}) o que está travado ou vazio.
function pedido(op, item, campos = {}) {
  campos = objeto(campos) ? campos : {};
  if (op === "criar") {
    const texto = tira(campos.texto);
    if (letras(texto) < MIN_REGRA) return {erro: "Escreva a preferência"};
    if (letras(texto) > MAX_REGRA) return {erro: `A preferência passa de ${MAX_REGRA} letras: encurte`};
    return {acao: ACAO, op: "criar", texto, escopo: normalizarEscopo(campos.escopo)};
  }
  if (!objeto(item) || !txt(item.id)) return {erro: "Não achei essa preferência"};
  const id = txt(item.id);
  if (op === "ativa") return {acao: ACAO, op: "atualizar", id, ativa: !!campos.ativa};
  if (op === "apagar") return item.h ? {acao: ACAO, op: "apagar", id, h: txt(item.h)} : {acao: ACAO, op: "apagar", id};
  if (op !== "editar") return {erro: "Pedido desconhecido"};
  const out = {acao: ACAO, op: "atualizar", id};
  if (item.h) out.h = txt(item.h);
  let mudou = false;
  if ("titulo" in campos) {
    const t = tira(campos.titulo);
    if (t !== txt(item.titulo)) {
      if (item.mascarado) return {erro: TX.segredo};
      if (!t) return {erro: "O título não pode ficar vazio"};
      if (letras(t) > MAX_TITULO) return {erro: `O título passa de ${MAX_TITULO} letras: encurte`};
      out.titulo = t; mudou = true;
    }
  }
  if ("regra" in campos) {
    const r = tira(campos.regra);
    if (r !== txt(item.regra)) {
      if (item.mascarado) return {erro: TX.segredo};
      if (item.regra_cortada) return {erro: TX.longo};
      if (!r) return {erro: "A regra não pode ficar vazia"};
      if (letras(r) > MAX_REGRA) return {erro: `A regra passa de ${MAX_REGRA} letras: encurte`};
      out.regra = r; mudou = true;
    }
  }
  if ("escopo" in campos) {
    const e = normalizarEscopo(campos.escopo);
    if (e !== txt(item.escopo)) { out.escopo = e; mudou = true; }
  }
  return mudou ? out : {erro: "Nada mudou", nada: true};
}
function cabe(obj) {
  const n = letras(typeof obj === "string" ? obj : JSON.stringify(obj == null ? "" : obj));
  return {ok: n <= MAX_PEDIDO, letras: n};
}

// ---- as mudanças em voo (otimistas) ------------------------------------------------------------------------------------
// pendentes: [{chave, op, id, campos}] (op "ativa" | "editar" | "apagar" | "criar"). Devolve a lista como a tela mostra:
// o item com a mudança por cima e "pendente" marcado; o criado entra no fim com a chave "novo:N". Não muda nada recebido.
function comPendentes(itens, pendentes) {
  const ps = (Array.isArray(pendentes) ? pendentes : []).filter(objeto);
  const porId = new Map();
  for (const p of ps) if (p.op !== "criar" && p.id) porId.set(txt(p.id), p);
  const out = (Array.isArray(itens) ? itens : []).map(x => {
    const p = porId.get(txt(x.id));
    if (!p) return x;
    const c = objeto(p.campos) ? p.campos : {};
    if (p.op === "ativa") return {...x, ativa: !!c.ativa, pendente: "ativa"};
    if (p.op === "editar") {
      const y = {...x, pendente: "editar"};
      for (const k of ["titulo", "regra", "escopo"]) if (k in c) y[k] = txt(c[k]);
      return y;
    }
    if (p.op === "apagar") return {...x, pendente: "apagar"};
    return x;
  });
  for (const p of ps) {
    if (p.op !== "criar") continue;
    const c = objeto(p.campos) ? p.campos : {}, regra = tira(c.texto);
    out.push({id: txt(p.chave), titulo: curta(regra, 60).replace(/[.;]+$/, ""), regra, citacao: "", data: "", escopo: txt(c.escopo) || "geral",
      ativa: true, h: "", mascarado: false, regra_cortada: false, pendente: "criar"});
  }
  return out;
}
// O painel já mostra a mudança? (o item com o valor pedido; o apagado sumiu; o criado apareceu com outra id)
function assentado(p, dados) {
  const itens = dados && Array.isArray(dados.itens) ? dados.itens : null;
  if (!objeto(p) || !itens) return false;
  const c = objeto(p.campos) ? p.campos : {}, x = itens.find(i => i.id === p.id);
  if (p.op === "ativa") return !!x && x.ativa === !!c.ativa;
  if (p.op === "editar") return !!x && ["titulo", "regra", "escopo"].every(k => !(k in c) || x[k] === txt(c[k]));
  if (p.op === "apagar") return !x;
  if (p.op === "criar") {
    const base = new Set(Array.isArray(p.base) ? p.base : []);
    return itens.some(i => !base.has(i.id) && i.regra === tira(c.texto));
  }
  return false;
}
// O andamento de uma mudança (como o dcFase das Decisões, index.html l.7745-7759): {fase: "enviando" | "ok" | "erro",
// texto, fim}. fim: a mudança sai da lista das em voo (ok: a frase do agente vira o aviso; erro: a chave volta e avisa).
function fase(p, dados, pedidoBanco, agora) {
  if (!objeto(p)) return {fase: "erro", texto: "", fim: true};
  // 07/12 (o cético das ações, A5): sem rede (o tempo esgotado de 15 s também) o banco pode ter gravado: "não sei se saiu"
  if (p.erroLocal) return {fase: "erro", texto: p.duvida ? "Não sei se saiu do celular: confira e tente de novo." : `Não saiu do celular: ${p.erroLocal}`, fim: true};
  const b = objeto(pedidoBanco) ? pedidoBanco : null, ok = assentado(p, dados);
  if (b && (b.estado === "erro" || b.estado === "cancelado")) return {fase: "erro", texto: txt(b.erro) || "o PC não conseguiu", fim: true};
  if (b && b.estado === "entregue") {
    const t = quando(b.atualizado_em);
    return {fase: "ok", texto: tira(b.resposta), fim: ok || t == null || agora - t > ASSENTAR_MS};
  }
  if (ok && agora - p.t > SEM_ID_MS) return {fase: "ok", texto: "", fim: true};   // o painel mostra e o pedido sumiu da lista
  if (!p.pedido && agora - p.t > SEM_ID_MS) return {fase: "erro", texto: "Não sei se saiu do celular: confira e tente de novo.", fim: true};
  if (p.pedido && !b && agora - p.t > SEM_RESPOSTA_MS) return {fase: "erro", texto: "O PC não respondeu. Confira na Orquestradora do PC antes de mandar de novo.", fim: true};
  return {fase: "enviando", texto: "", fim: false};
}

// ---- o desenho (só no navegador) ---------------------------------------------------------------------------------------
function ligar(op) {
  op = op || {};
  const corpo = op.corpo, doc = corpo.ownerDocument, tela = corpo.parentNode || corpo;
  const store = op.store || {get: () => "", set: () => {}};
  const nomePc = pc => (typeof op.nomePc === "function" ? op.nomePc(pc) : txt(pc)) || "PC";
  const online = pc => (typeof op.online === "function" ? !!op.online(pc) : true);
  const avisar = (m, o) => { if (typeof op.avisar === "function") op.avisar(m, o || {}); };
  const dados = () => { try { return typeof op.dados === "function" ? op.dados() : {}; } catch (e) { return {}; } };
  const el = (tag, cls, texto) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (texto != null && texto !== "") e.textContent = String(texto); return e; };
  const btn = (cls, texto, ao, rotulo) => { const b = el("button", cls, texto); b.type = "button"; if (ao) b.addEventListener("click", ao); if (rotulo) b.setAttribute("aria-label", rotulo); return b; };
  const lerJson = (k, padrao) => { try { const v = JSON.parse(store.get(k) || "null"); return v == null ? padrao : v; } catch (e) { return padrao; } };

  let filtro = "todas", busca = "", confirmando = "", fonte = txt(store.get(CHAVE_FONTE)), assin = "", seq = 0;
  let abertos = new Set(Array.isArray(lerJson(CHAVE_ABERTOS, null)) ? lerJson(CHAVE_ABERTOS, []).map(String) : ["geral"]);
  const voo = new Map();   // chave -> a mudança em voo {chave, op, id, campos, pc, obj, t, pedido, erroLocal, base}
  let fonteAtual = {pc: "", dados: null, outros: [], resumoCartao: null};

  // ---- o esqueleto (feito uma vez: o que a pessoa digita não se perde a cada volta da página)
  const sub = el("div", "pf-sub");
  const avisos = el("div", "pf-avisos");
  const semAgente = el("div", "pf-sem");
  const busca1 = el("div", "pf-busca-caixa");
  const lupa = el("span", "", "🔍"); lupa.setAttribute("aria-hidden", "true");
  const campoBusca = el("input", "pf-busca");
  campoBusca.type = "search"; campoBusca.placeholder = "Buscar preferência…"; campoBusca.autocomplete = "off"; campoBusca.spellcheck = false;
  campoBusca.setAttribute("aria-label", "Buscar preferência"); campoBusca.setAttribute("enterkeyhint", "search");
  busca1.append(lupa, campoBusca);
  const chips = el("div", "pf-chips");
  chips.setAttribute("role", "group"); chips.setAttribute("aria-label", "Mostrar");
  const FILTROS = [["todas", "Todas"], ["ligadas", "Ligadas"], ["desligadas", "Desligadas"]];
  const botoesFiltro = FILTROS.map(([v, r]) => { const b = btn("pf-chip", r, () => { filtro = v; desenhar(true); }); b.dataset.filtro = v; return b; });
  const copiar = btn("pf-chip pf-copiar", "Copiar", () => fazerCopia(), "Copiar preferências (o bloco para colar em outra sessão)");
  chips.append(...botoesFiltro, copiar);
  const status = el("p", "pf-status"); status.setAttribute("role", "status"); status.setAttribute("aria-live", "polite");
  const nova = el("form", "pf-nova");
  nova.setAttribute("aria-label", "Nova preferência");
  const campoNova = el("textarea", "pf-nova-txt");
  campoNova.rows = 2; campoNova.maxLength = MAX_REGRA;
  campoNova.placeholder = "+ nova: escreva o que o Hokage deve fazer (ou não fazer)"; campoNova.setAttribute("aria-label", "Nova preferência");
  const escNova = el("select", "pf-escopo"); escNova.setAttribute("aria-label", "Escopo da nova preferência");
  const outroNova = el("input", "pf-escopo-outro"); outroNova.maxLength = 40; outroNova.placeholder = "escopo (ex.: projeto:arraial)";
  outroNova.setAttribute("aria-label", "Outro escopo"); outroNova.hidden = true; outroNova.autocomplete = "off";
  const salvarNova = el("button", "pf-adicionar", "Adicionar"); salvarNova.type = "submit";
  nova.append(campoNova, escNova, salvarNova, outroNova);
  const lista = el("div", "pf-grupos");
  corpo.replaceChildren(sub, avisos, semAgente, busca1, chips, status, nova, lista);

  // ---- a folha de editar (sobe de baixo, como a #dcFolha)
  const fundo = el("div", "pf-folha-fundo"); fundo.hidden = true;
  const folha = el("div", "pf-folha");
  folha.setAttribute("role", "dialog"); folha.setAttribute("aria-modal", "true"); folha.setAttribute("aria-labelledby", "pfFolhaTitulo");
  const fCab = el("div", "pf-folha-cab"), fTit = el("h3", "", "Editar preferência"); fTit.id = "pfFolhaTitulo";
  const fFechar = btn("pf-x", "✕", () => fecharFolha(), "Fechar sem salvar");
  fCab.append(fTit, fFechar);
  const rotulo = (texto, para) => { const l = el("label", "pf-rot", texto); l.htmlFor = para; return l; };
  const fTitulo = el("input", "pf-campo"); fTitulo.id = "pfEdTitulo"; fTitulo.maxLength = MAX_TITULO; fTitulo.autocomplete = "off";
  const fRegra = el("textarea", "pf-campo"); fRegra.id = "pfEdRegra"; fRegra.rows = 5; fRegra.maxLength = MAX_REGRA;
  const fConta = el("span", "pf-conta");
  const fEscopo = el("select", "pf-campo"); fEscopo.id = "pfEdEscopo";
  const fOutro = el("input", "pf-campo pf-escopo-outro"); fOutro.maxLength = 40; fOutro.hidden = true; fOutro.autocomplete = "off";
  fOutro.setAttribute("aria-label", "Outro escopo"); fOutro.placeholder = "escopo (ex.: projeto:arraial)";
  const fTrava = el("p", "pf-trava"); fTrava.hidden = true;
  const linhaRegra = el("div", "pf-rot-linha"); linhaRegra.append(rotulo("Regra", "pfEdRegra"), fConta);
  const fPe = el("div", "pf-folha-pe");
  const fStatus = el("p", "pf-folha-status"); fStatus.setAttribute("role", "status"); fStatus.setAttribute("aria-live", "polite");
  folha.append(el("div", "pf-pega"), fCab, rotulo("Título", "pfEdTitulo"), fTitulo, linhaRegra, fRegra, rotulo("Escopo", "pfEdEscopo"), fEscopo, fOutro, fTrava, fPe, fStatus);
  fundo.append(folha);
  tela.append(fundo);
  let editando = null, folhaVoo = "", folhaApagar = false, voltarFoco = null;

  // ---- ajudas
  const dizer = (t, erro) => { status.textContent = t || ""; status.className = "pf-status" + (erro ? " erro" : ""); };
  const salvarAbertos = () => store.set(CHAVE_ABERTOS, JSON.stringify([...abertos].slice(-40)));
  const dadosDe = pc => { const p = Object.values(dados()).find(x => objeto(x) && txt(x.pc) === pc); return p ? normalizarDados(p.hoje && p.hoje.painel && p.hoje.painel.preferencias) : null; };
  const escopos = itens => { const s = new Set(Object.keys(NOMES).filter(k => k !== "projeto")); for (const x of itens) s.add(txt(x.escopo) || "geral"); return [...s].sort((a, b) => (a === "geral" ? -1 : b === "geral" ? 1 : nomeEscopo(a).localeCompare(nomeEscopo(b), "pt-BR"))); };
  function opcoesEscopo(sel, lista1, atual) {
    const os = lista1.map(e => { const o = el("option", "", nomeEscopo(e)); o.value = e; return o; });
    const outro = el("option", "", "outro…"); outro.value = "__outro";
    sel.replaceChildren(...os, outro);
    sel.value = lista1.includes(atual) ? atual : "geral";
  }
  const valorEscopo = (sel, outro) => (sel.value === "__outro" ? outro.value : sel.value);
  escNova.addEventListener("change", () => { outroNova.hidden = escNova.value !== "__outro"; if (!outroNova.hidden) outroNova.focus(); });
  fEscopo.addEventListener("change", () => { fOutro.hidden = fEscopo.value !== "__outro"; if (!fOutro.hidden) fOutro.focus(); });
  const contar = () => { fConta.textContent = `${letras(fRegra.value)}/${MAX_REGRA}`; };
  fRegra.addEventListener("input", contar);

  // ---- mandar uma mudança ao PC da lista (otimista: a tela muda na hora)
  function enviar(pc, obj, info) {
    if (!obj || obj.erro) { dizer(obj ? obj.erro : "", true); return null; }
    const c = cabe(obj);
    if (!c.ok) { dizer(`O pedido ficou com ${c.letras} letras (o celular manda até ${MAX_PEDIDO}): encurte`, true); return null; }
    const chave = info.op === "criar" ? `novo:${++seq}` : txt(info.id);
    // 07/12 (o cético das ações, A5): o pedido vai com um id fixo, e o "Tentar de novo" reusa o MESMO id: o banco devolve o
    // pedido que já existe (banco-v9, como o @) e a mesma regra não fica duas vezes no Hokage quando o 1º envio só perdeu a resposta
    const idPedido = txt(info.idPedido) || novoUuid();
    const p = {chave, op: info.op, id: info.op === "criar" ? "" : txt(info.id), campos: info.campos || {}, base: info.base || [], pc, obj,
      t: Date.now(), pedido: "", erroLocal: "", duvida: false, idPedido};
    voo.set(chave, p);
    if (!online(pc)) avisar(`O ${nomePc(pc)} está desligado: vai quando ele ligar`, {});
    let r;
    try { r = Promise.resolve(op.pedir(pc, obj, idPedido)); } catch (e) { r = Promise.reject(e); }
    r.then(id => { p.pedido = txt(id); if (!p.pedido) p.erroLocal = "o banco não deu o número do pedido"; desenhar(true); },
      e => { p.erroLocal = txt(e && e.message) || "sem rede"; p.duvida = ehRede(e); desenhar(true); });
    desenhar(true);
    return chave;
  }
  const rotuloErro = p => ({ativa: "Não mudou a preferência", editar: "Não salvou", criar: "Não criou a preferência", apagar: "Não apagou"})[p.op] || "Não saiu";
  function conferirVoo() {
    const agora = Date.now();
    for (const [k, p] of [...voo]) {
      const banco = p.pedido && typeof op.pedido === "function" ? op.pedido(p.pedido) : null;
      const f = fase(p, dadosDe(p.pc), banco, agora);
      p.fase = f.fase;
      if (!f.fim) continue;
      voo.delete(k);
      if (f.fase === "erro") {
        const de_novo = () => enviar(p.pc, p.obj, {op: p.op, id: p.id, campos: p.campos, base: p.base, idPedido: p.idPedido});
        avisar(`${rotuloErro(p)}: ${f.texto}`, {erro: true, fica: true, acao: de_novo, rotulo: "Tentar de novo"});
        if (folhaVoo === k) { fStatus.textContent = `${rotuloErro(p)}: ${f.texto}`; fStatus.className = "pf-folha-status erro"; folhaVoo = ""; pintarPe(); }
      } else {
        if (f.texto) avisar("✓ " + f.texto, {ok: true});
        if (folhaVoo === k) {
          folhaVoo = "";
          fStatus.textContent = `✓ Salva no ${nomePc(p.pc)}`; fStatus.className = "pf-folha-status ok";
          const id = editando;
          setTimeout(() => { if (editando === id && !folhaVoo) fecharFolha(); }, 900);
        }
      }
    }
  }

  // ---- a folha
  function itemDaTela(id) { return comPendentes(fonteAtual.dados ? fonteAtual.dados.itens : [], [...voo.values()].filter(p => p.pc === fonteAtual.pc)).find(x => x.id === id) || null; }
  function pintarPe() {
    const x = editando ? itemDaTela(editando) : null, emVoo = !!folhaVoo;
    if (folhaApagar) {
      fPe.replaceChildren(el("span", "pf-pergunta", "Apagar?"),
        btn("pf-bt pf-sim", "Sim, apagar", () => { const it = itemDaTela(editando); folhaApagar = false; if (it) { confirmando = ""; enviar(fonteAtual.pc, pedido("apagar", it), {op: "apagar", id: it.id}); } fecharFolha(); }),
        btn("pf-bt", "Não", () => { folhaApagar = false; pintarPe(); }));
      return;
    }
    const apagar = btn("pf-bt pf-perigo", "Apagar", () => { folhaApagar = true; pintarPe(); });
    const cancelar = btn("pf-bt", "Cancelar", () => fecharFolha());
    const salvar = btn("pf-bt pf-cheio", "Salvar", () => salvarFolha());
    apagar.disabled = salvar.disabled = emVoo || !x || !!x.pendente;
    fPe.replaceChildren(apagar, el("span", "pf-vao"), cancelar, salvar);
  }
  function abrirFolha(x, de) {
    editando = x.id; folhaVoo = ""; folhaApagar = false; voltarFoco = de || null;
    fTitulo.value = x.titulo; fRegra.value = x.regra; contar();
    opcoesEscopo(fEscopo, escopos(fonteAtual.dados ? fonteAtual.dados.itens : []), x.escopo); fOutro.hidden = true; fOutro.value = "";
    const travaTexto = !!x.mascarado, travaRegra = travaTexto || !!x.regra_cortada;
    fTitulo.disabled = travaTexto; fRegra.disabled = travaRegra;
    fTrava.hidden = !travaRegra;
    fTrava.textContent = travaTexto ? `🔒 ${TX.segredo}. Ligar, desligar, mudar o escopo e apagar continuam.` : travaRegra ? `✂ ${TX.longo} (a regra veio cortada).` : "";
    fStatus.textContent = ""; fStatus.className = "pf-folha-status";
    pintarPe();
    fundo.hidden = false;
    setTimeout(() => { try { (travaTexto ? fEscopo : fTitulo).focus({preventScroll: true}); } catch (e) { /* sem foco */ } }, 0);
  }
  function fecharFolha() {
    if (fundo.hidden) return;
    fundo.hidden = true; editando = null; folhaVoo = ""; folhaApagar = false;
    if (voltarFoco && voltarFoco.isConnected) { try { voltarFoco.focus({preventScroll: true}); } catch (e) { /* sem foco */ } }
    voltarFoco = null;
  }
  function salvarFolha() {
    const x = editando ? itemDaTela(editando) : null;
    if (!x) { fecharFolha(); return; }
    const campos = {escopo: valorEscopo(fEscopo, fOutro)};
    if (!fTitulo.disabled) campos.titulo = fTitulo.value;
    if (!fRegra.disabled) campos.regra = fRegra.value;
    const obj = pedido("editar", x, campos);
    if (obj.nada) { fecharFolha(); return; }
    if (obj.erro) { fStatus.textContent = obj.erro; fStatus.className = "pf-folha-status erro"; return; }
    const mudou = {}; for (const k of ["titulo", "regra", "escopo"]) if (k in obj) mudou[k] = obj[k];
    const chave = enviar(fonteAtual.pc, obj, {op: "editar", id: x.id, campos: mudou});
    if (!chave) return;
    folhaVoo = chave;
    fStatus.textContent = `Salvando no ${nomePc(fonteAtual.pc)}…${online(fonteAtual.pc) ? "" : " (desligado: vai quando ele ligar)"}`;
    fStatus.className = "pf-folha-status";
    pintarPe();
  }
  fundo.addEventListener("click", e => { if (e.target === fundo) fecharFolha(); });
  doc.addEventListener("keydown", e => { if (e.key === "Escape" && !fundo.hidden && fundo.isConnected) { e.preventDefault(); fecharFolha(); } });

  // ---- copiar (Konoha l.114-123)
  function fazerCopia() {
    const d = fonteAtual.dados;
    if (!d) return;
    const texto = bloco(d.itens);
    const ok = () => dizer(d.faltam ? `${TX.copiado} (faltaram ${d.faltam} que não couberam no celular)` : TX.copiado);
    const reserva = () => {
      const ta = el("textarea", "pf-oculto"); ta.value = texto; ta.setAttribute("readonly", ""); ta.setAttribute("aria-hidden", "true");
      tela.append(ta); ta.select();
      let feito = false; try { feito = doc.execCommand("copy"); } catch (e) { /* sem cópia */ }
      ta.remove(); if (feito) ok(); else dizer(TX.semCopia, true);
    };
    try { Promise.resolve(typeof op.copiar === "function" ? op.copiar(texto) : Promise.reject(new Error("sem copiar"))).then(ok, reserva); }
    catch (e) { reserva(); }
  }

  // ---- os eventos do esqueleto
  campoBusca.addEventListener("input", () => { busca = campoBusca.value; desenhar(true); });
  nova.addEventListener("submit", e => {
    e.preventDefault();
    const obj = pedido("criar", null, {texto: campoNova.value, escopo: valorEscopo(escNova, outroNova)});
    if (obj.erro) { dizer(obj.erro, true); campoNova.focus(); return; }
    const base = fonteAtual.dados ? fonteAtual.dados.itens.map(x => x.id) : [];
    if (enviar(fonteAtual.pc, obj, {op: "criar", campos: {texto: obj.texto, escopo: obj.escopo}, base})) {
      campoNova.value = "";
      dizer(`Mandada ao ${nomePc(fonteAtual.pc)}: entra com a data de hoje`);
    }
  });
  campoNova.addEventListener("input", () => { if (status.classList.contains("erro")) dizer(""); });
  campoNova.addEventListener("keydown", e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); nova.requestSubmit(); } });

  // ---- um item da lista (Konoha l.50-84)
  function linhaItem(x, pode) {
    const li = el("li", "pf-item" + (x.ativa ? "" : " off") + (x.pendente ? " pend" : ""));
    li.dataset.id = x.id;
    const chave = btn("pf-chave", "", () => {
      const it = itemDaTela(x.id); if (!it) return;
      enviar(fonteAtual.pc, pedido("ativa", it, {ativa: !it.ativa}), {op: "ativa", id: it.id, campos: {ativa: !it.ativa}});
    });
    chave.setAttribute("role", "switch"); chave.setAttribute("aria-checked", String(!!x.ativa));
    chave.setAttribute("aria-label", (x.ativa ? "Desligar: " : "Ligar: ") + x.titulo);
    chave.disabled = !pode || x.pendente === "apagar" || x.pendente === "criar";
    const trilho = el("span", "pf-trilho"); trilho.append(el("i")); chave.append(trilho);
    const corpo1 = el("div", "pf-txt");
    const tit = el("b", "pf-titulo", x.titulo);
    corpo1.append(tit, el("p", "pf-regra", x.regra));
    if (x.citacao) corpo1.append(el("blockquote", "pf-cita", x.citacao));
    if (x.mascarado || !x.ativa || x.regra_cortada) {   // as marcas numa linha própria (o rodapé fica só com a data e as ações)
      const tags = el("div", "pf-tags");
      if (!x.ativa) tags.append(el("span", "pf-tag", "desligada"));
      if (x.mascarado) tags.append(el("span", "pf-tag", "🔒 texto escondido"));
      if (x.regra_cortada) tags.append(el("span", "pf-tag", "✂ regra cortada"));
      corpo1.append(tags);
    }
    const rod = el("div", "pf-rodape");
    rod.append(el("small", "pf-data", dataBr(x.data)));
    if (x.pendente) {
      const off = !online(fonteAtual.pc);
      rod.append(el("span", "pf-salvando", x.pendente === "apagar" ? "apagando…" : x.pendente === "criar" ? "criando…" : off ? `vai quando o ${nomePc(fonteAtual.pc)} ligar` : "salvando…"));
    }
    if (pode && confirmando === x.id && !x.pendente) {
      rod.append(el("span", "pf-pergunta", "Apagar?"),
        btn("pf-acao pf-sim", "Sim", () => { confirmando = ""; const it = itemDaTela(x.id); if (it) enviar(fonteAtual.pc, pedido("apagar", it), {op: "apagar", id: it.id}); }, `Sim, apagar: ${x.titulo}`),
        btn("pf-acao", "Não", () => { confirmando = ""; desenhar(true); }, "Não apagar"));
    } else if (pode && !x.pendente) {
      const ed = btn("pf-acao", "✎ Editar", null, `Editar: ${x.titulo}`);
      ed.addEventListener("click", () => { const it = itemDaTela(x.id); if (it) abrirFolha(it, ed); });
      rod.append(ed, btn("pf-acao pf-perigo", "Apagar", () => { confirmando = x.id; desenhar(true); }, `Apagar: ${x.titulo}`));
    }
    li.append(chave, corpo1, rod);
    return li;
  }

  // ---- o desenho da tela (a cada volta da página; só refaz a lista quando algo mudou)
  function desenhar(forcar = false) {
    const pcs = dados();
    fonteAtual = escolherFonte(pcs, fonte);
    conferirVoo();
    const f = fonteAtual, d = f.dados, agora = Date.now();
    const vooDaFonte = [...voo.values()].filter(p => p.pc === f.pc);
    const itens = d ? comPendentes(d.itens, vooDaFonte) : [];
    const pode = !!d && d.pode_editar;
    const nova1 = JSON.stringify([f.pc, d && d.marca, d && d.atualizado, d && d.pode_editar, f.outros, vooDaFonte.map(p => [p.chave, p.op, p.campos]),
      filtro, busca, [...abertos], confirmando, f.resumoCartao, online(f.pc), horaCurta(d && d.atualizado, agora)]);
    linha();
    if (!forcar && nova1 === assin) return;
    assin = nova1;
    for (const b of botoesFiltro) b.setAttribute("aria-pressed", String(b.dataset.filtro === filtro));

    // o cabeçalho: "73 ativas de 73 · do WIN · 08:12" e a chip que troca de PC
    const off = d && !online(f.pc) ? " (desligado)" : "";
    sub.replaceChildren();
    if (d) {
      sub.append(el("span", "", `${resumo({...d, itens})} · do ${nomePc(f.pc)}${off} · ${horaCurta(d.atualizado, agora) || "sem hora"}`));
      if (f.outros.length) {
        const prox = f.outros[0].pc;
        sub.append(btn("pf-fonte", `do ${nomePc(f.pc)} ▾`, () => { fonte = prox; store.set(CHAVE_FONTE, prox); confirmando = ""; fecharFolha(); desenhar(true); },
          `Mostrar a lista do ${nomePc(prox)}`));
      }
    }
    // os avisos (listas diferentes nos dois PCs, o teto, só leitura)
    const av = [];
    if (d && f.diferentes) av.push(f.maisNova ? `Os dois PCs têm listas diferentes: mostrando a do ${nomePc(f.pc)}, mais nova.`
      : `Os dois PCs têm listas diferentes: mostrando a do ${nomePc(f.pc)} (a do ${nomePc(f.outros[0].pc)} é mais nova).`);
    if (d && d.faltam) av.push(`${d.faltam} ${d.faltam === 1 ? "preferência não coube" : "preferências não couberam"} no celular: veja no PC.`);
    else if (d && d.cortado === "regra") av.push("Regras longas vêm cortadas (✂): edite no PC.");
    else if (d && d.cortado === "citacao") av.push("As citações ficaram no PC (a lista passou do tamanho do celular).");
    if (d && !pode) av.push(TX.soLeitura);
    avisos.replaceChildren(...av.map(t => el("p", "pf-aviso", t)));

    // sem a lista (agente 0.9.0.32): o aviso e o resumo do cartão do dia
    busca1.hidden = chips.hidden = lista.hidden = !d;
    nova.hidden = !pode;
    semAgente.hidden = !!d;
    if (!d) {
      const r = f.resumoCartao, partes = [el("p", "pf-aviso", `⚠ ${TX.semAgente}`)];
      if (r) {
        const quandoTx = horaCurta(r.atualizado, agora);
        partes.push(el("p", "pf-sem-de", `Do cartão do dia (${nomePc(r.pc)}${quandoTx ? ", " + quandoTx : ""}):`));
        const ul = el("ul", "pf-sem-lista");
        const li0 = el("li", "pf-sem-total"); li0.append(el("span", "", "📌"), el("b", "", r.linha || "Preferências do Arthur")); ul.append(li0);
        for (const u of r.ultimas) {
          const li = el("li"); const t = el("div");
          t.append(el("b", "", u.titulo)); if (u.linha) t.append(el("small", "", u.linha));
          li.append(el("span", "", "•"), t); ul.append(li);
        }
        // 07/12 (a conferência final, tela 26: "73 ativas de 73" e só 5 na tela): quantas o cartão não traz, e onde ver
        const resto = faltamNoCartao(r);
        if (resto > 0) {
          const li = el("li", "pf-sem-resto");
          li.append(el("span", "", "+"), el("div", "", `e mais ${resto} ${resto === 1 ? "ativa" : "ativas"}: a lista inteira abre aqui com o Seaninho do PC atualizado`));
          ul.append(li);
        }
        partes.push(ul);
        if (r.ultimas.some(u => /…$/.test(u.titulo) || /…$/.test(u.linha))) partes.push(el("p", "pf-sem-nota", TX.cartaoCurto));
      }
      semAgente.replaceChildren(...partes);
      dizer("");
      return;
    }
    // o + nova: os escopos que existem + "outro…" (guarda o que estava escolhido)
    const antes = escNova.value;
    opcoesEscopo(escNova, escopos(d.itens), antes && antes !== "__outro" ? antes : "geral");
    if (antes === "__outro") escNova.value = "__outro";
    // os grupos
    const grupos = agrupar(itens, {busca, filtro});
    if (!grupos.length) { lista.replaceChildren(el("p", "pf-vazia", d.itens.length ? TX.nada : TX.vazia)); return; }
    const q = !!busca.trim();
    lista.replaceChildren(...grupos.map(g => {
      const sec = el("section", "pf-grupo"), aberto = q || abertos.has(g.escopo);
      const ul = el("ul", "pf-lista"); ul.id = "pfG-" + g.escopo.replace(/[^a-z0-9_-]/g, "_");
      const cab = btn("pf-grupo-cab", "", () => { if (abertos.has(g.escopo)) abertos.delete(g.escopo); else abertos.add(g.escopo); salvarAbertos(); desenhar(true); });
      cab.setAttribute("aria-expanded", String(aberto)); cab.setAttribute("aria-controls", ul.id);
      cab.append(el("span", "", g.nome), el("small", "", `${g.ativas}/${g.total}`), el("i", "", aberto ? "▾" : "▸"));
      cab.lastChild.setAttribute("aria-hidden", "true");
      ul.hidden = !aberto;
      if (aberto) ul.append(...g.itens.map(x => linhaItem(x, pode)));
      sec.append(cab, ul);
      return sec;
    }));
    if (editando && !itemDaTela(editando) && !folhaVoo) fecharFolha();   // o item sumiu (apagado em outro lugar)
  }

  // ---- a linha do Ajustes ("📌 Preferências  73/73 ›")
  function linha() {
    if (!op.linha) return;
    const f = escolherFonte(dados(), fonte), d = f.dados, r = f.resumoCartao, agora = Date.now();
    const itens = d ? comPendentes(d.itens, [...voo.values()].filter(p => p.pc === f.pc)) : [];
    const n = d ? `${d.faltam ? d.ativas : itens.filter(x => x.ativa).length}/${d.faltam ? d.n : itens.length}`
      : r && r.n != null ? `${r.ativas}/${r.n}` : "";
    const quandoTx = d ? horaCurta(d.atualizado, agora) : r ? horaCurta(r.atualizado, agora) : "";
    const subTx = d ? `o que o Hokage segue · ${nomePc(f.pc)}${quandoTx ? " " + quandoTx : ""}`
      : r ? `do cartão do dia · ${nomePc(r.pc)}${quandoTx ? " " + quandoTx : ""} · ${TX.precisa}` : TX.precisa;
    const ass = JSON.stringify([n, subTx]);
    if (op.linha.dataset.pfAss === ass && op.linha.firstChild) return;
    op.linha.dataset.pfAss = ass;
    const b = btn("pf-linha", "", () => { if (typeof op.abrir === "function") op.abrir(); }, `Preferências do Hokage${n ? ": " + n + " ativas" : ""}`);
    const meio = el("span", "pf-linha-meio"); meio.append(el("b", "", "Preferências"), el("small", "", subTx));
    const ic = el("span", "pf-linha-ic", "📌"); ic.setAttribute("aria-hidden", "true");
    const seta = el("i", "", "›"); seta.setAttribute("aria-hidden", "true");
    b.append(ic, meio);
    if (n) b.append(el("span", "pf-linha-n", n));
    b.append(seta);
    op.linha.replaceChildren(b);
  }

  // 07/12 (o cético dos fluxos, F2): há algo a perder? A folha de editar aberta, o "+ nova" com texto ou uma mudança que
  // ainda não ganhou o número do pedido. A recarga da versão nova (index.html, visibilitychange) espera.
  const ocupado = () => !fundo.hidden || !!campoNova.value.trim() || [...voo.values()].some(p => !p.pedido && !p.erroLocal);
  return {desenhar, linha, fecharFolha, ocupado};
}

// ---- o CSS (o tema escuro da página; nada no #estiloV24, que a página reescreve) -----------------------------------------
const CSS = `
/* As Preferências do Hokage (preferencias.js): a tela cheia, como as Decisões, com o céu da página atrás */
#preferencias{position:fixed;inset:0;z-index:6;display:flex;flex-direction:column;padding-left:var(--esq,0px);padding-right:var(--dir,0px);color:var(--ink);
  background:#050C24 var(--ceu,linear-gradient(170deg,#0E224A,#08142E 60%)) 0 0/100vw auto no-repeat}
#preferencias [hidden]{display:none!important}
#preferencias .ar-topo button{width:44px;height:44px;flex:none}
#preferencias .ar-topo b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#preferencias .ar-corpo{overflow-x:hidden;overscroll-behavior:contain;padding-bottom:calc(var(--bottom) + 28px)}
#preferencias button:focus-visible,#preferencias input:focus-visible,#preferencias textarea:focus-visible,#preferencias select:focus-visible{outline:2px solid var(--gold-2);outline-offset:2px}
.pf-sub{display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px;margin:-2px 2px 10px;font-size:13.5px;color:var(--muted);text-shadow:0 1px 6px rgba(0,0,0,.6)}
.pf-sub>span{min-width:0}
.pf-fonte{min-height:44px;padding:0 14px;border-radius:999px;border:1px solid var(--stroke-2);background:rgba(8,20,46,.9);color:var(--ink);font-size:13.5px;font-weight:650}
.pf-aviso{margin:0 0 10px;padding:10px 12px;border-radius:12px;background:rgba(40,32,10,.92);border:1px solid rgba(226,184,74,.45);color:var(--gold-2);font-size:14px;line-height:1.4}
#preferencias .pf-busca-caixa{position:relative;display:flex;align-items:center;margin:0 0 10px}
.pf-busca-caixa>span{position:absolute;left:14px;font-size:15px;pointer-events:none}
.pf-busca{width:100%;min-height:46px;padding:0 14px 0 42px;border-radius:999px;border:1px solid var(--stroke-2);background:rgba(8,20,46,.94);color:var(--ink);font-size:16px}
.pf-busca::placeholder,.pf-nova-txt::placeholder,.pf-escopo-outro::placeholder{color:var(--muted);opacity:1}
.pf-chips{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 6px}
.pf-chip{min-height:44px;padding:0 13px;border-radius:999px;border:1px solid var(--stroke-2);background:rgba(8,20,46,.92);color:var(--ink);font-size:14px;font-weight:650}
.pf-chip[aria-pressed="true"]{background:var(--gold);border-color:var(--gold);color:#241A02}
.pf-copiar{margin-left:auto}
.pf-status{min-height:1.3em;margin:0 2px 8px;font-size:13.5px;color:#86E8AE;text-shadow:0 1px 6px rgba(0,0,0,.6)}
.pf-status.erro{color:#FFB3AD}
.pf-nova{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;margin:0 0 14px;padding:12px;border-radius:14px;background:rgba(14,28,62,.94);border:1px solid var(--stroke-2)}
#preferencias .pf-nova-txt{grid-column:1 / -1;width:100%;min-height:64px;resize:vertical;padding:10px 12px;border-radius:12px;border:1px solid var(--stroke-2);background:rgba(0,0,0,.28);color:var(--ink);font-size:16px;line-height:1.4}
.pf-escopo,.pf-escopo-outro{min-width:0;min-height:44px;padding:0 10px;border-radius:12px;border:1px solid var(--stroke-2);background:rgba(0,0,0,.28);color:var(--ink);font-size:16px}
.pf-escopo option{background:#10264F;color:var(--ink)}
.pf-escopo-outro{grid-column:1 / -1}
.pf-adicionar{min-height:44px;padding:0 16px;border-radius:12px;background:var(--gold);color:#241A02;font-weight:750;font-size:15px}
.pf-grupo{margin:0 0 10px;border-radius:14px;background:rgba(14,28,62,.94);border:1px solid var(--stroke-2);overflow:hidden}
.pf-grupo-cab{display:flex;align-items:center;gap:8px;width:100%;min-height:48px;padding:0 14px;text-align:left;font-size:15.5px;font-weight:700;color:var(--ink)}
.pf-grupo-cab span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pf-grupo-cab small{font-size:13px;font-weight:650;color:var(--muted)}
.pf-grupo-cab i{font-style:normal;color:var(--gold-2);width:16px;text-align:center}
.pf-lista{list-style:none;margin:0;padding:0 12px 2px}
.pf-item{display:grid;grid-template-columns:48px minmax(0,1fr);gap:2px 10px;padding:10px 0;border-top:1px solid var(--stroke)}
.pf-chave{grid-row:1 / span 2;width:48px;height:44px;display:grid;place-items:center;padding:0;border-radius:12px}
.pf-trilho{position:relative;display:block;width:42px;height:26px;border-radius:999px;background:rgba(255,255,255,.24);transition:background .15s}
.pf-trilho i{position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#F4F6FB;box-shadow:0 1px 2px rgba(0,0,0,.4);transition:transform .15s}
.pf-chave[aria-checked="true"] .pf-trilho{background:var(--green)}
.pf-chave[aria-checked="true"] .pf-trilho i{transform:translateX(16px)}
.pf-chave:disabled{opacity:.55}
.pf-txt{min-width:0;display:flex;flex-direction:column;gap:3px;padding-top:3px}
.pf-titulo{font-size:15.5px;font-weight:700;line-height:1.3;overflow-wrap:anywhere}
.pf-regra{margin:0;font-size:14px;line-height:1.45;color:var(--muted);overflow-wrap:anywhere}
.pf-cita{margin:2px 0 0;padding-left:9px;border-left:3px solid var(--stroke-2);font-size:13px;line-height:1.4;color:var(--muted);font-style:italic;overflow-wrap:anywhere}
.pf-item.off .pf-titulo{color:var(--muted);font-weight:650}
.pf-item.pend .pf-titulo{color:var(--gold-2)}
.pf-rodape{grid-column:2;display:flex;align-items:center;flex-wrap:wrap;gap:2px 6px;min-width:0}
.pf-data{font-size:12.5px;color:var(--muted);margin-right:auto}
.pf-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:3px}
.pf-tag{font-size:12px;padding:2px 8px;border-radius:999px;background:var(--glass-2);color:var(--muted)}
.pf-salvando{font-size:12.5px;font-weight:650;color:var(--gold-2)}
.pf-acao{min-height:44px;min-width:44px;padding:0 10px;border-radius:10px;color:var(--gold-2);font-size:14px;font-weight:650}
.pf-perigo{color:#FFB3AD}
.pf-pergunta{font-size:14px;font-weight:750;color:#FFB3AD}
.pf-sim{background:var(--coral);color:#1E0402}
.pf-vazia{padding:16px 14px;border-radius:14px;background:rgba(14,28,62,.9);border:1px solid var(--stroke);color:var(--muted)}
.pf-sem-de{margin:14px 2px 6px;font-size:13.5px;color:var(--muted);text-shadow:0 1px 6px rgba(0,0,0,.6)}
.pf-sem-lista{list-style:none;margin:0;padding:6px 12px;border-radius:14px;background:rgba(14,28,62,.94);border:1px solid var(--stroke-2)}
.pf-sem-lista li{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-top:1px solid var(--stroke)}
.pf-sem-lista li:first-child{border-top:0}
.pf-sem-lista li>div{min-width:0;display:flex;flex-direction:column;gap:2px}
.pf-sem-lista b{font-weight:650;overflow-wrap:anywhere}
.pf-sem-lista small{font-size:13px;color:var(--muted);overflow-wrap:anywhere}
/* 07/12 (a conferência final, tela 26): o que o cartão não traz (o "e mais N") e a nota do começo cortado */
.pf-sem-lista li.pf-sem-resto>div{font-size:13.5px;color:var(--ink)}
.pf-sem-nota{margin:8px 2px 0;font-size:12.5px;color:var(--muted);text-shadow:0 1px 6px rgba(0,0,0,.6)}
.pf-sem-lista li>span{flex:none;width:20px;text-align:center;color:var(--gold-2)}
/* a folha de editar (sobe de baixo, como a #dcFolha) */
.pf-folha-fundo{position:fixed;inset:0;z-index:7;background:rgba(0,0,0,.55);display:flex;align-items:flex-end}
.pf-folha{width:100%;max-height:88vh;overflow:auto;overscroll-behavior:contain;background:#10264F;border-radius:18px 18px 0 0;padding:8px 16px calc(var(--bottom) + 14px);
  box-shadow:0 -10px 30px rgba(0,0,0,.45);animation:pfSobe .18s ease-out}
@keyframes pfSobe{from{transform:translateY(28px);opacity:.6}to{transform:none;opacity:1}}
.pf-pega{width:38px;height:5px;border-radius:999px;background:var(--stroke-2);margin:2px auto 8px}
.pf-folha-cab{display:flex;align-items:center;gap:8px}
.pf-folha-cab h3{flex:1;margin:0;font-size:17px}
.pf-x{width:44px;height:44px;border-radius:50%;font-size:18px;color:var(--muted);background:var(--glass)}
.pf-rot{display:block;margin:12px 2px 6px;font-size:13px;font-weight:650;color:var(--muted)}
.pf-rot-linha{display:flex;align-items:baseline;justify-content:space-between}
.pf-conta{font-size:12.5px;color:var(--muted)}
.pf-campo{width:100%;min-height:44px;padding:10px 12px;border-radius:12px;border:1px solid var(--stroke-2);background:rgba(0,0,0,.28);color:var(--ink);font-size:16px;line-height:1.4}
textarea.pf-campo{resize:vertical;min-height:120px}
.pf-campo:disabled{color:var(--muted);background:rgba(255,255,255,.04)}
.pf-campo option{background:#10264F;color:var(--ink)}
.pf-folha .pf-escopo-outro{margin-top:8px}
.pf-trava{margin:10px 0 0;padding:9px 11px;border-radius:10px;background:rgba(40,32,10,.92);border:1px solid rgba(226,184,74,.45);color:var(--gold-2);font-size:13.5px;line-height:1.4}
.pf-folha-pe{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-top:16px;padding-top:12px;border-top:1px solid var(--stroke)}
.pf-vao{flex:1}
.pf-bt{min-height:44px;padding:0 15px;border-radius:12px;border:1px solid var(--stroke-2);background:var(--glass-2);color:var(--ink);font-weight:650;font-size:15px}
.pf-bt.pf-cheio{background:var(--gold);border-color:var(--gold);color:#241A02}
.pf-bt.pf-perigo{color:#FFB3AD}
.pf-bt.pf-sim{background:var(--coral);border-color:var(--coral);color:#1E0402}
.pf-bt:disabled{opacity:.5}
.pf-folha-status{min-height:1.3em;margin:10px 2px 0;font-size:14px;color:var(--muted)}
.pf-folha-status.ok{color:#86E8AE}
.pf-folha-status.erro{color:#FFB3AD}
.pf-oculto{position:fixed;left:-9999px;top:0;opacity:0}
/* a linha no Ajustes */
.pf-linha{display:flex;align-items:center;gap:12px;width:100%;min-height:60px;padding:12px 14px;margin:0 0 10px;border-radius:16px;background:rgba(14,28,62,.9);border:1px solid var(--stroke);text-align:left;color:var(--ink)}
.pf-linha-ic{flex:none;font-size:20px}
.pf-linha-meio{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.pf-linha-meio b{font-weight:650}
.pf-linha-meio small{font-size:12.5px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pf-linha-n{flex:none;font-size:14px;font-weight:700;color:var(--gold-2)}
.pf-linha>i{flex:none;font-style:normal;font-size:22px;color:var(--gold)}
@media (prefers-reduced-motion:reduce){.pf-trilho,.pf-trilho i{transition:none}.pf-folha{animation:none}}
`;
function instalarCss(d) {
  d = d || (typeof document !== "undefined" ? document : null);
  if (!d || d.getElementById("estiloPref")) return;
  const s = d.createElement("style");
  s.id = "estiloPref";
  s.textContent = CSS;
  (d.head || d.documentElement).appendChild(s);
}

const Preferencias = {ACAO, AGENTE_NOVO, MAX_PEDIDO, NOMES, TX, nomeEscopo, semAcento, dataBr, normalizarEscopo, curta, bloco, normalizarDados,
  resumoDoCartao, faltamNoCartao, escolherFonte, agrupar, resumo, horaCurta, pedido, cabe, comPendentes, assentado, fase, ligar, CSS, instalarCss, ehRede, novoUuid};
if (typeof module !== "undefined" && module.exports) module.exports = Preferencias;
else raiz.Preferencias = Preferencias;
})(typeof window !== "undefined" ? window : globalThis);
