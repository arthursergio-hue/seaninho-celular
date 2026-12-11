// Seaninho no celular: o painel «🎯 Foco · Trancoso, 4 imagens» no alto do Início (08/12/2026; pedido do Arthur às 06h16,
// cobrado às 06h52: «e os cards com as imagens fixadas na tela?»). Pela regra "Monitor e celular compatíveis", é o MESMO
// painel da Orquestradora do PC (C:\dev\konoha-local, web/foco.js e web/foco.css; o manifesto no docs/FOCO-IMAGENS.md de
// lá): as 4 imagens em que estamos trabalhando, cada uma na versão mais nova do processo, com o selo da etapa em cor, a
// linha de estado («modelo v2l2 montando», «render na fila», «no revisor», «nas Prévias»), o PC, o «há N» e o nome do
// arquivo. Tocar abre a imagem grande com a anterior ao lado (antes × depois), no visor de foto do app (marcar.js).
// "Não crie, copie":
//   - os quadros copiam os do foco.css do PC (que copiam a grade de revisão do Frame.io): a imagem inteira num fundo
//     neutro, o rótulo da vista no canto de cima à esquerda, o selo de status colorido no da direita («cru», «no revisor»,
//     «aprovada»), o nome do arquivo e o «PC · há N min» embaixo; as cores de cada etapa são as de lá (--fc-c), no tom do
//     vidro escuro do app;
//   - a linha de estado copia a .fc-linha do PC (a linha fina no pé da imagem), aqui logo abaixo dela (a 390 px o quadro
//     tem ~170 px: em cima da imagem ela cobriria metade); a da reprovada é a fita vermelha do Frame.io;
//   - o antes × depois copia o «Compare versions» do Frame.io no visor do app (marcar.js: a faixa de miniaturas embaixo,
//     deslizar para o lado), aberto na versão de agora;
//   - a fila das miniaturas (2 por vez, a que falhou espera 1 min) é a do Andamento (andamento.js, vigiar);
//   - o «há N» é o ha() do tarefas.js daqui (o do Konoha).
// Fonte: hoje.painel.foco de cada PC (o foco_celular.py do agente, que lê o foco-imagens.json do Konoha). Sem o campo
// (agente antigo, ou o PC sem o manifesto), o bloco não aparece. Com os dois PCs publicando, cada vista mostra a versão
// mais nova dos dois. Só lê: nada aqui grava, manda ou apaga. Todo texto de fora entra por esc(). As contas e o HTML são
// puros (testados no Node: test_foco.cjs); a tela (pintar, ligar) só no navegador (test_web_foco.py).
(function (raiz) {
"use strict";

const ETAPAS = ["modelo", "cru", "revisor", "reprovada", "aprovada", "previas"];
const ROTULOS = {modelo: "modelo", cru: "cru", revisor: "no revisor", reprovada: "reprovada", aprovada: "aprovada", previas: "nas Prévias"};
const DICAS = {modelo: "Modelo: o 3D antes do render", cru: "Cru: o render saiu, ainda sem revisão", revisor: "No revisor: esperando a conferência",
  reprovada: "Reprovada pelo revisor", aprovada: "Aprovada pelo revisor", previas: "Nas Prévias: já foi para o painel de prévias"};
const TITULO = "Foco · Trancoso, 4 imagens";
const RX_FOTO = /^[0-9a-f]{16,40}$/;
const MAX_VISTAS = 12;

const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]));
const umaLinha = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const curto = (s, n) => { const t = umaLinha(s); return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t; };
const obj = v => !!v && typeof v === "object" && !Array.isArray(v);
const arr = v => Array.isArray(v) ? v : [];
const fn = f => typeof f === "function";
const seg = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? (n > 1e11 ? n / 1000 : n) : 0; };
const painelDe = p => (p && p.hoje && obj(p.hoje.painel) && p.hoje.painel) || {};
// "aérea", "AEREA" e "Aérea " são a mesma vista (o chave_vista do foco.py)
const chaveVista = s => umaLinha(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const dois = n => String(n).padStart(2, "0");

// "06h40" (a hora local do aparelho; o PC e o celular estão no mesmo fuso); "07/12 · 22h40" quando não é de hoje
function quando(t, agora) {
  t = seg(t);
  if (!t) return "";
  const d = new Date(t * 1000), h = new Date(Number(agora) || Date.now()), hm = `${dois(d.getHours())}h${dois(d.getMinutes())}`;
  const hoje = d.getFullYear() === h.getFullYear() && d.getMonth() === h.getMonth() && d.getDate() === h.getDate();
  return hoje ? hm : `${dois(d.getDate())}/${dois(d.getMonth() + 1)} · ${hm}`;
}
// "agora", "há 40 s", "há 3 min", "há 2 h 05", "há 2 d" (o ha() do tarefas.js daqui). agora: ms.
function ha(t, agora) {
  t = seg(t);
  if (!t) return "";
  const s = Math.max(0, Math.round((Number(agora) || Date.now()) / 1000 - t));
  if (s < 5) return "agora";
  if (s < 60) return `há ${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  if (h < 24) return r ? `há ${h} h ${dois(r)}` : `há ${h} h`;
  return `há ${Math.floor(h / 24)} d`;
}

// ---- juntar os PCs ------------------------------------------------------------------------------------------------------
// Uma versão como veio do agente, conferida campo a campo (o que não é do formato sai); null quando não vale.
function versao(x) {
  if (!obj(x)) return null;
  const etapa = ETAPAS.includes(x.etapa) ? x.etapa : "";
  if (!etapa) return null;
  const foto = typeof x.foto === "string" && RX_FOTO.test(x.foto) ? x.foto : null;
  // ruim: o PC tentou e a imagem não abre (corrompida, cortada, grande demais): o quadro diz isso em vez do brilho de
  // «carregando» (o foco_celular.py manda "ruim": true com a foto null; vale até o arquivo mudar)
  return {etapa, rotulo: ROTULOS[etapa], pc: curto(x.pc, 20), quando: seg(x.quando), motivo: curto(x.motivo, 200),
    nome: curto(x.nome, 120), foto, ruim: !foto && x.ruim === true};
}
// pcs: os PCs da página (cada um com hoje.painel.foco); ctx: {online(pc)}. Devolve null (nenhum PC publica o foco) ou
// {titulo, gerado, vistas: [{vista, etapa, rotulo, pc, quando, motivo, nome, foto, ruim, anterior, _pub}], pcs, vivo}.
// Com dois PCs publicando, cada vista fica com a versão mais nova (o "quando"); a ordem e o título são os do PC que
// gravou o manifesto por último; vivo: algum PC que publica está ligado.
function juntar(pcs, ctx = {}) {
  const online = fn(ctx.online) ? ctx.online : () => true;
  const lista = (Array.isArray(pcs) ? pcs : Object.values(pcs || {})).filter(p => p && p.pc);
  const pubs = [];
  for (const p of lista) {
    const f = painelDe(p).foco;
    if (!obj(f) || f.v !== 1 || !Array.isArray(f.vistas)) continue;
    pubs.push({pc: String(p.pc), f, gerado: seg(f.gerado)});
  }
  if (!pubs.length) return null;
  pubs.sort((a, b) => b.gerado - a.gerado);
  const ordem = [], porChave = new Map();
  for (const x of pubs) {
    for (const v of x.f.vistas) {
      if (!obj(v)) continue;
      const nome = curto(v.vista, 24), k = chaveVista(nome);
      if (!k) continue;
      const atual = versao(v), ant = atual ? versao(v.anterior) : null;
      // (11/12) só o telhado: a vista sem o cenário à vista vem vazia com o aviso «sem versão com telhado ainda» (falta)
      const falta = !atual && typeof v.falta === "string" ? curto(v.falta, 60) : "";
      const item = {vista: nome, ...(atual || {etapa: "", rotulo: "", pc: "", quando: 0, motivo: "", nome: "", foto: null, ruim: false}),
        ...(falta ? {falta} : {}), anterior: ant, _pub: x.pc};
      const ja = porChave.get(k);
      if (!ja) {
        if (ordem.length >= MAX_VISTAS) continue;
        ordem.push(k);
        porChave.set(k, item);
      } else if ((item.etapa && !ja.etapa) || (item.etapa && item.quando > ja.quando)) porChave.set(k, {...item, vista: ja.vista});   // o nome é o da ordem
    }
  }
  if (!ordem.length) return null;
  return {titulo: curto(pubs[0].f.titulo, 80) || TITULO, gerado: pubs[0].gerado, vistas: ordem.map(k => porChave.get(k)),
    pcs: pubs.map(x => x.pc), vivo: pubs.some(x => online(x.pc))};
}

// ---- o HTML -------------------------------------------------------------------------------------------------------------
// A linha de baixo do quadro: «WIN · há 14 min» (o «há N» anda sozinho pelo data-fc-t)
// semRelogio: o «há N» fica vazio (a tela compara o HTML sem ele, e o contar() escreve)
const metaDe = (v, agora, semRelogio) => `${v.pc ? `<b class="fc-pc">${esc(v.pc)}</b>` : ""}${v.quando ? `<time class="fc-ha" data-fc-t="${v.quando}" title="${esc(quando(v.quando, agora))}">${semRelogio ? "" : esc(ha(v.quando, agora))}</time>` : ""}`;
// Cada quadro é um item da lista com o botão dentro (<div role="listitem"><button>): o leitor de tela anuncia «botão» e a
// posição na lista. Copia a grade das skills do Estoque daqui (estoque.js, o .es-sk-item com o botão dentro); o
// role="listitem" no próprio <button> trocava o papel de botão pelo de item (o papel explícito vence o do elemento).
const ITEM = conteudo => `<div role="listitem">${conteudo}</div>`;
// (11/12) só o telhado: o agente manda «V3 · telhado»; o canto mostra o nome da vista e, logo abaixo, a etiqueta «telhado»
// (a .fc-cen-tag do Foco do Konoha, que põe a vista e o «telhado» separados). Numa linha só, a 390 px o nome comprido
// («AÉREA · telhado») passava por baixo do selo da etapa. Sem o « · », como antes.
function rotuloVista(nome) {
  const i = nome.lastIndexOf(" · ");
  return i > 0 ? `${esc(nome.slice(0, i))}<span class="fc-cen-tag">${esc(nome.slice(i + 3))}</span>` : esc(nome);
}
function htmlQuadro(v, ctx = {}) {
  const ag = ctx.agora;
  if (!v.etapa) {
    // (11/12) só o telhado: a vista que só tem o 01 diz «sem versão com telhado ainda» (o 01 nunca aparece)
    const falta = umaLinha(v.falta);
    return ITEM(`<div class="fc-q sem${falta ? " fc-falta" : ""}" data-fc-vista="${esc(v.vista)}"><span class="fc-foto"><span class="fc-vista">${rotuloVista(v.vista)}</span>`
      + `<span class="fc-vazio">${esc(falta || "ainda sem imagem")}</span></span><span class="fc-linha vazia">${falta ? "aparece aqui assim que um ninja gravar" : "as sessões ainda não marcaram esta vista"}</span></div>`);
  }
  const rot = `${v.vista}, ${v.rotulo}${v.motivo ? `: ${v.motivo}` : ""}${v.pc ? `, no ${v.pc}` : ""}${v.quando && !ctx.semRelogio ? `, ${ha(v.quando, ag)}` : ""}`;
  // sem foto: a imagem que não abriu no PC (ruim), a que ainda não chegou a ele (tem nome) ou nenhuma; o .fc-vazio desliga
  // o brilho de «carregando»
  const foto = v.foto
    ? `<img alt="" draggable="false" decoding="async" data-fc-foto="${esc(v.foto)}">`
    : `<span class="fc-vazio">${v.ruim ? "a imagem não abriu" : v.nome ? "a imagem ainda não chegou a este PC" : "sem imagem"}</span>`;
  return ITEM(`<button type="button" class="fc-q" data-fc-vista="${esc(v.vista)}" data-e="${esc(v.etapa)}" aria-label="${esc(rot + " · tocar para ver antes × depois")}">`
    + `<span class="fc-foto">${foto}<span class="fc-vista">${rotuloVista(v.vista)}</span>`
    + `<span class="fc-selo" title="${esc(DICAS[v.etapa] || "")}">${esc(v.rotulo)}</span></span>`
    + (v.motivo ? `<span class="fc-linha">${esc(v.motivo)}</span>` : "")
    + `<span class="fc-nome" title="${esc(v.nome)}">${esc(v.nome)}</span>`
    + `<span class="fc-meta">${metaDe(v, ag, ctx.semRelogio)}</span></button>`);
}
// O bloco inteiro (sem o campo: "" e o bloco não aparece). ctx: {agora (ms), semRelogio}.
function htmlBloco(d, ctx = {}) {
  if (!d || !arr(d.vistas).length) return "";
  const vivo = d.vivo !== false;
  return `<section class="bloco fc" aria-label="${esc(d.titulo)}"><h3><span class="fc-h-t">🎯 ${esc(d.titulo)}</span>`
    + `<span class="fc-vivo" data-e="${vivo ? "vivo" : "parado"}" title="${vivo ? "ao vivo: o PC está ligado" : "o PC que publica o foco está fora do ar"}">${vivo ? "ao vivo" : "PC fora do ar"}</span></h3>`
    + `<div class="fc-grade" role="list">${d.vistas.map(v => htmlQuadro(v, ctx)).join("")}</div>`
    + `<p class="fc-dica">toque numa imagem para ver antes × depois</p></section>`;
}

// As fotos do visor para uma vista: [a anterior (se tem foto), a de agora], cada uma {id, rotulo, nome, sub}; o índice da
// de agora. Sem nenhuma foto: lista vazia.
// O sub começa pelo motivo (a da reprovada com «Reprovada: »): é o único lugar do celular em que a reprovação da versão
// anterior aparece (o quadro só mostra a de agora). Copia o visor de comparação do Foco do PC (a legenda de cada lado com
// o estado e o motivo) e a nota de revisão do «Compare versions» do Frame.io. O marcar.js escreve o sub por textContent.
const motivoDe = x => x.motivo ? (x.etapa === "reprovada" ? `Reprovada: ${x.motivo}` : x.motivo) : "";
function fotosDe(v, agora) {
  if (!v || !v.etapa) return {lista: [], indice: 0};
  const um = (x, lado) => x && x.foto ? {id: x.foto, rotulo: lado === "antes" ? "Antes" : "Agora",
    nome: `${v.vista} · ${lado} · ${x.rotulo}`, sub: [motivoDe(x), x.pc, quando(x.quando, agora), x.nome].filter(Boolean).join(" · "), motivo: x.motivo} : null;
  const lista = [um(v.anterior, "antes"), um(v, "agora")].filter(Boolean);
  return {lista, indice: Math.max(0, lista.length - 1)};
}

// ==== a tela (só no navegador) =========================================================================================
const F = {op: null, d: null, cache: new Map(), voando: new Set(), falhou: new Map(), fila: [], relogio: 0};
const agoraTela = () => (F.op && fn(F.op.agora) ? Number(F.op.agora()) || Date.now() : Date.now());

function porFoto(id, url) {
  if (!raiz.document) return;
  for (const im of raiz.document.querySelectorAll(`#p-foco img[data-fc-foto="${id}"]`)) {
    if (url && im.getAttribute("src") !== url) { im.src = url; im.closest(".fc-foto") && im.closest(".fc-foto").classList.add("ok"); }
  }
}
function bombear() {
  while (F.voando.size < 2 && F.fila.length) {
    const id = F.fila.shift();
    if (F.cache.has(id) || F.voando.has(id)) continue;
    F.voando.add(id);
    Promise.resolve().then(() => F.op.foto(id, "media")).then(url => {
      if (typeof url === "string" && /^(data:image\/|blob:)/.test(url)) {
        F.cache.set(id, url);
        if (F.cache.size > 40) F.cache.delete(F.cache.keys().next().value);
        porFoto(id, url);
      } else F.falhou.set(id, Date.now() + 60000);   // o banco ainda não tem: 1 min
    }, () => F.falhou.set(id, Date.now() + 20000))   // sem rede: 20 s
      .finally(() => { F.voando.delete(id); bombear(); });
  }
}
function pedir(id) {
  if (!F.op || !fn(F.op.foto) || !RX_FOTO.test(id) || F.cache.has(id) || F.voando.has(id) || F.fila.includes(id) || (F.falhou.get(id) || 0) > Date.now()) return;
  F.fila.push(id);
  bombear();
}
// As miniaturas do bloco: a que está na memória entra na hora; as outras pela fila (2 por vez)
function vigiar(el) {
  if (!el || !el.querySelectorAll) return;
  for (const im of el.querySelectorAll("img[data-fc-foto]")) {
    const id = im.dataset.fcFoto;
    if (F.cache.has(id)) porFoto(id, F.cache.get(id)); else pedir(id);
  }
}
function contar() {   // o «há N» anda sozinho (só o texto)
  const doc = raiz.document;
  if (!doc) return;
  const ag = agoraTela();
  for (const t of doc.querySelectorAll("#p-foco [data-fc-t]")) {
    const s = ha(Number(t.dataset.fcT), ag);
    if (t.textContent !== s) t.textContent = s;
  }
}
// Pinta o bloco (só quando o HTML muda: a imagem já carregada não pisca) e pede as miniaturas que faltam
function pintar(el, d, ctx = {}) {
  if (!el) return;
  F.d = d;
  const html = htmlBloco(d, {...ctx, semRelogio: true});   // o «há N» fica fora da comparação (o contar() escreve)
  if (el._html !== html) {   // a mesma marca do por() da página: o Início vazio (por(el, "")) e o foco de volta redesenham
    el._html = html;
    el.innerHTML = html;
    for (const [id, url] of F.cache) porFoto(id, url);
  }
  contar();
  vigiar(el);
}
async function abrir(vista) {
  const v = F.d && arr(F.d.vistas).find(x => x.vista === vista);
  if (!v || !v.etapa) return;
  const {lista, indice} = fotosDe(v, agoraTela());
  if (!lista.length) {
    if (F.op && fn(F.op.avisar)) F.op.avisar(v.ruim ? `A imagem de ${v.vista} não abriu no PC (o arquivo pode estar estragado); a próxima versão dela entra sozinha.`
      : v.nome ? `A imagem de ${v.vista} ainda não chegou a este PC (a do notebook vem pelo Drive).` : `${v.vista} ainda não tem imagem.`);
    return;
  }
  // as miniaturas das duas (a anterior quase nunca está na memória): espera no máximo 1,2 s e abre assim mesmo
  const minis = lista.map(f => F.cache.has(f.id) ? Promise.resolve(F.cache.get(f.id))
    : Promise.resolve().then(() => F.op.foto(f.id, "media")).then(u => { if (typeof u === "string" && u) F.cache.set(f.id, u); return u || ""; }, () => ""));
  await Promise.race([Promise.all(minis), new Promise(r => setTimeout(r, 1200))]);
  const fotos = lista.map(f => ({...f, mini: F.cache.get(f.id) || ""}));
  if (F.op && fn(F.op.ver)) F.op.ver(fotos, indice);
}
// op: {doc, foto(id, tamanho) -> Promise<url>, ver(fotos, indice), avisar(msg), agora() -> ms}
function ligar(op) {
  F.op = op || {};
  const doc = (op && op.doc) || raiz.document;
  if (!doc || F.ligado) return;
  F.ligado = true;
  doc.addEventListener("click", e => {
    const q = e.target && e.target.closest && e.target.closest("#p-foco button.fc-q[data-fc-vista]");
    if (!q) return;
    e.preventDefault();
    abrir(q.dataset.fcVista);
  });
  F.relogio = setInterval(contar, 20000);
}

const Foco = {ETAPAS, ROTULOS, DICAS, TITULO, juntar, versao, rotuloVista, htmlQuadro, htmlBloco, fotosDe, ha, quando, chaveVista, pintar, vigiar, ligar, abrir, _F: F};
if (typeof module !== "undefined" && module.exports) module.exports = Foco;
else raiz.Foco = Foco;
})(typeof window !== "undefined" ? window : globalThis);
