"use strict";
// O @ no chat do Hokage, no celular (04/12/2026, pedido do Arthur às 07h33: "o chat único, como grupo de WhatsApp, podendo
// marcar @"). Na conversa da central, "@" (ou o botão @ ao lado do Lote) abre a lista das sessões dos dois PCs; a escolhida
// vira um chip "Para". A mensagem vai ao Hokage como sempre, com a MESMA marca do Konoha no fim do texto; o celular manda
// uma cópia a cada sessão marcada (um cel_pedir por sessão, com id fixo: o banco não duplica na repetição) e mostra a
// resposta de cada uma no chat, logo depois da pergunta: o balão dela citando a pergunta (1 marcada) ou o bloco "Respostas
// à pergunta de HH:MM" (2 ou mais). Funciona com o agente 0.9.0.32, sem banco novo.
//
// "Não crie, copie" (a referência é a Orquestradora do PC, C:\dev\konoha-local):
//   - a marca: origem.py:81-109 (MARCA_FIM, apelido, montar_marca, tirar_marca) — a MESMA string, porque o Konoha
//     (central.py:303) e o Hokage já a leem; o apelido aceita letra de qualquer língua, como o \w do Python;
//   - a lista, os chips e o botão: web/arroba.js:28-62 (lista: rostinho, nome, estado, ponto), :64-104 (abre com "@" no
//     começo ou depois de espaço, filtra sem espaço, até 40 letras; escolher tira o "@consulta"), :106-121 (chips "Para",
//     × tira), :123-156 (botão @ ao lado do Lote; ↑ ↓ Enter Tab Esc; Backspace no começo tira o último), com toque de 44 px;
//   - o envio: servidor.py:359-385 (com @, Lote proibido; texto + "\n\n" + marca) e direcionar.py:271-277 (a cópia
//     "[Monitor geral · HH:MM · Arthur → @apelido] texto"; aqui "[Celular · …]", sem a citação, como lá);
//   - o andamento: direcionar.py:53-61 (ui: esperando, respondendo, respondeu, na fila, falhou) e :390-416 (acha a fala
//     entregue na conversa dela, pega o último texto depois; "respondeu" quando o turno termina);
//   - no chat: direcionar.py:454-489 (sem_copias esconde a cópia ao Hokage; 1 marcada = balão dela citando "Você · HH:MM";
//     2+ = bloco) e web/arroba.js:159-226 (selo, "Tentar de novo", cartão com "ver mais" acima de 320 letras ou 6 linhas,
//     "N de M responderam"); o CSS é o de web/arroba.css:1-80 nas cores escuras do app.
// O @ que nasceu no Konoha do PC: a página tira a marca e põe os chips "Para @nome" já; com o agente 0.9.0.34 (que publica
// s.direcionadas na central) entra o bloco ao vivo e a cópia informativa ao Hokage some; sem ele, a nota "precisa do
// Seaninho do PC atualizado" e a cópia fica como balão da sessão (o grupo.js desenha).
//
// Contas puras (testadas no Node: test_arroba.cjs) e o HTML de cada peça. Todo texto de fora entra por esc() ou pelo
// markdown seguro do chat.js (Chat.marcacao); a lista e os chips são montados em string já escapada.
(function (raiz) {
"use strict";

const MAX = 6, CHAVE = "orq.arroba.v1", MAX_TEXTO = 4000;
const MARCA_FIM = "encaminhada pelo Monitor: não reenvie, só complemente se precisar";   // origem.py:84
const AGENTE_VIVO = "0.9.0.34";                       // o agente que publica s.direcionadas (o @ do Konoha ao vivo); o 0.9.0.33 da pro-108/pro-125 não publica: a nota fica
const NOTA_PC = "as respostas chegam como balão de cada ninja; o andamento ao vivo precisa do Seaninho do PC atualizado";
const JANELA_CASAR = 300;      // s: a fala entregue pode ter hora um pouco antes do pedido (relógios), como o chat.js
const JANELA_PERGUNTA = 600;   // s: o balão do Arthur e o registro da pergunta (|t − criado|)
const SUMIU_S = 120;           // s: a sessão fora da lista há mais que isso, sem resposta: "a sessão fechou"
const SEM_NOTICIA_S = 1800;    // s: 30 min sem notícia: "abra a conversa dela"
const VIVE_S = 24 * 3600, MAX_REGS = 30;   // o registro no aparelho: 24 h e 30 perguntas
const RESPOSTA_MAX = 3000;     // letras da resposta guardada (a conversa publicada guarda só as últimas falas)
const MAIS_LETRAS = 320, MAIS_LINHAS = 6;  // o "ver mais" do cartão (konoha web/arroba.js:206)
const TENTA_REDE_MS = 15000, TENTA_REDE_MAX = 40;   // sem internet: de 15 em 15 s, até 40 vezes (~10 min); depois só no "online"
const MOTIVO_PERGUNTA = "ele fez uma pergunta: responda no chat dele";
const MOTIVO_FILA = "ele está trabalhando: entra quando terminar";
const SEM_NOTICIA = "sem notícia há 30 min: abra a conversa dele";
const ESPERANDO = "Esperando: ";   // o "erro" do pedido que o PC ainda vai tentar de novo (chat.js:12)
const ROTULO_ESTADO = {esperando: "esperando a resposta", respondendo: "respondendo…", respondeu: "respondeu", "na fila": "na fila",
  falhou: "não entrou"};       // konoha web/arroba.js:159
const ESTADOS = Object.keys(ROTULO_ESTADO);
const ROTULO_LISTA = {esperando: "esperando você", trabalhando: "trabalhando", ociosa: "em repouso", parada: "parado"};
const ORDEM_LISTA = {esperando: 0, trabalhando: 1, ociosa: 2, parada: 3};
const PARADA_S = 3600;         // a régua do Lista.estadoDe (lista.js:16-21)

const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]));
const txt = v => (v == null ? "" : String(v));
const objeto = v => !!v && typeof v === "object" && !Array.isArray(v);
const fn = v => typeof v === "function";
const num = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const seg = ms => Math.floor(num(ms) / 1000);
const semAcento = t => txt(t).normalize("NFD").replace(/\p{M}+/gu, "").toLowerCase();
const mesmoPc = (a, b) => txt(a).trim().toLowerCase() === txt(b).trim().toLowerCase();
const cps = t => Array.from(txt(t));
const dois = n => String(n).padStart(2, "0");
const horaHHMM = ms => { const d = new Date(num(ms) || Date.now()); return `${dois(d.getHours())}:${dois(d.getMinutes())}`; };
const horaPadrao = t => t ? new Date(t * 1000).toLocaleTimeString("pt-BR", {hour: "2-digit", minute: "2-digit"}) : "";
const pcCurto = pc => (typeof window !== "undefined" && window.KonohaVilas) ? window.KonohaVilas.curto(txt(pc)) : (/^WIN-/i.test(txt(pc)) ? "WIN" : txt(pc));   // 09/12: Konoha / Suna (vilas.js)
// sem internet? (o ehRede da página: o erro do fetch, ou a mensagem dele quando o banco devolve "Failed to fetch")
const ehRede = e => !!(e && (e.rede || /failed to fetch|network|load failed|demorou demais/i.test(String((e && e.message) || e))));
const RECEM_S = 180;           // s: o pedido aceito há pouco que ainda não voltou na lista do banco: "na fila · mandando"
// 07/12 (o cético das ações, A1 e A2): a cópia que não saiu do celular há mais de 12 h não sai sozinha (a mesma régua do
// FILA_MAX_H da página para a mensagem ao Hokage: "horas sem rede: não sai sozinha; o Arthur decide"). A idade se mede
// pelo item (o desde, que o "Tentar de novo" renova), não pelo registro.
const VELHA_S = 12 * 3600;
const MOTIVO_VELHA_REDE = "Não saiu do celular: ficou horas sem rede";
const MOTIVO_VELHA_DUVIDA = "Não sei se saiu do celular: confira e tente de novo";
const MOTIVO_CANCELADA = "não mandada: você tirou antes de sair";
const MOTIVO_SAIU_DA_LISTA = "o ninja saiu da lista do PC: abra a conversa dele";
const NA_FILA_DO_PC = ["novo", "escrevendo", "pronto", "enviar"];   // o que o cel_cancelar ainda para

// Os módulos irmãos: na página, os do window; no Node (testes), o require.
const mods = {};
function irmao(nome, arquivo) {
  if (raiz[nome]) return raiz[nome];
  if (nome in mods) return mods[nome];
  mods[nome] = null;
  if (typeof module !== "undefined" && module.exports && typeof require === "function") {
    try { mods[nome] = require(arquivo); } catch (e) { mods[nome] = null; }
  }
  return mods[nome];
}
const chatMod = () => irmao("Chat", "./chat.js");
const grupoMod = () => irmao("Grupo", "./grupo.js");
const normalizar = t => { const C = chatMod(); return C && fn(C.normalizar) ? C.normalizar(t) : txt(t).replace(/\s+/g, " ").trim(); };
const semCitacao = t => { const C = chatMod(); return C && fn(C.separarCitacao) ? C.separarCitacao(t).texto : txt(t); };
function versaoMin(v, minimo) {
  const C = chatMod();
  if (C && fn(C.versaoMin)) return !!txt(v) && C.versaoMin(v, minimo);
  const a = (txt(v).match(/\d+/g) || []).slice(0, 4).map(Number), b = (minimo.match(/\d+/g) || []).map(Number);
  if (!a.length) return false;
  while (a.length < 4) a.push(0);
  for (let i = 0; i < 4; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return true;
}

// ---- 1. A marca do @ (konoha origem.py:81-109) -----------------------------------------------------------------
// O nome da sessão como vai na marca: sem espaço nem pontuação. O \w do Python (str) é letra/número de qualquer língua
// e o "_"; a faixa À-ÿ do Python fica (inclui o × e o ÷); o \p{M} guarda o acento solto (NFD).
function apelido(nome) {
  const s = txt(nome || "sessão").replace(/[^\p{L}\p{N}\p{M}_.\-\u00C0-\u00FF]+/gu, "_").replace(/^[_.]+|[_.]+$/g, "");
  return cps(s).slice(0, 40).join("") || "sessao";
}
// "[para @nome1#id1 @nome2#id2 · encaminhada pelo Monitor: …]" para a lista [{id, nome}]
function montarMarca(sessoes) {
  return "[para " + (sessoes || []).map(s => `@${apelido(s && s.nome)}#${cps(s && s.id).slice(0, 8).join("")}`).join(" ") + ` · ${MARCA_FIM}]`;
}
const RX_MARCA = new RegExp("\\s*\\[para (@\\S+(?:\\s+@\\S+)*)\\s*·\\s*" + MARCA_FIM.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\]\\s*$", "u");
// {texto (sem a marca do fim), para: [{nome, id}]}. Só vale no FIM do texto; sem marca, o texto igual e a lista vazia.
function tirarMarca(texto) {
  const t = txt(texto), m = RX_MARCA.exec(t);
  if (!m) return {texto: t, para: []};
  const para = m[1].split(/\s+/).filter(Boolean).map(tok => {
    const corpo = tok.slice(1), i = corpo.indexOf("#");
    const nome = i < 0 ? corpo : corpo.slice(0, i), id = i < 0 ? "" : corpo.slice(i + 1);
    return {nome: nome.replace(/_/g, " "), id};
  });
  return {texto: t.slice(0, m.index).replace(/\s+$/, ""), para};
}
// A cópia que cada sessão marcada recebe (direcionar.py:271-277, com "Celular" no lugar de "Monitor geral")
function textoDaCopia(hora, nome, texto, imagens = 0) {
  const n = Math.max(0, Math.floor(num(imagens)));
  const nota = n ? `\n(+${n} ${n === 1 ? "imagem foi" : "imagens foram"} só ao Hokage)` : "";
  return `[Celular · ${txt(hora)} · Arthur → @${apelido(nome)}] ${txt(texto).trim()}${nota}`;
}

// ---- 2. A lista do @ -----------------------------------------------------------------------------------------------
// A consulta: "@" no começo ou depois de espaço, até o cursor (konoha web/arroba.js:81-89). {ancora, filtro} ou null.
function consulta(valor, cursor) {
  const v = txt(valor), c = cursor == null ? v.length : Math.max(0, Math.min(v.length, Math.floor(num(cursor))));
  const antes = v.slice(0, c), m = /(^|\s)@([^\s@]{0,40})$/u.exec(antes);
  return m ? {ancora: antes.length - m[2].length - 1, filtro: m[2]} : null;
}
// A sessão é pessoal? (as pastas do CLAUDE.md: C:\dev\pessoal, selah-app, whatsapp-mcp, LinkedIn - Postagens e o Drive
// pessoal, que é o H: no SEAZONE192 e o G: no WIN-EAD6OD66GE7). Nada é mandado a elas daqui.
// 07/12 (o cético das ações, A4): a regra fecha como a do agente (agente.py, "Sem a pasta não dá para saber, e conta como
// pessoal") e a do orq.mascarar ("Falha fechado… sem_pasta"): sem a pasta, é pessoal. E o C:\AppsClaude do WIN, que é
// pessoal pelo orq.PRIVADAS_POR_PC; o "C:\Apps Claude", com espaço, é a junção do 3D_Tour (Seazone) e NÃO entra.
function pessoal(s) {
  if (!objeto(s)) return false;
  if (s.pessoal) return true;
  const c = txt(s.cwd).trim().replace(/\//g, "\\").toLowerCase().replace(/\\+$/, "");
  if (!c) return true;
  if (/^c:\\dev\\(?:pessoal|selah-app|whatsapp-mcp)(?:\\|$)/.test(c)) return true;
  if (/(?:^|\\)linkedin - postagens(?:\\|$)/.test(c)) return true;
  const pc = txt(s.pc).trim().toUpperCase();
  if (pc === "WIN-EAD6OD66GE7" && (c === "c:\\appsclaude" || c.startsWith("c:\\appsclaude\\"))) return true;
  const drive = pc === "SEAZONE192" ? "h:" : pc === "WIN-EAD6OD66GE7" ? "g:" : "";
  return !!drive && (c === drive || c.startsWith(drive + "\\"));
}
const rotuloDe = s => txt(s && (s.titulo || s.nome)).trim() || "sessão";
const baseDe = s => txt(s && (s.nome || s.titulo || s.id)).trim() || "sessão";   // o nome que dá o rostinho (o da galeria)
function estadoLista(s, agoraS) {
  if (s.estado === "perguntando" || s.permissao || s.enquete || s.paraVoce) return "esperando";
  if (s.estado === "trabalhando") return "trabalhando";
  return agoraS - num(s.desde) > PARADA_S ? "parada" : "ociosa";
}
function ha(segundos) {
  const s = Math.max(0, Math.floor(num(segundos)));
  if (s < 60) return "agora";
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  return `há ${Math.floor(s / 86400)} d`;
}
// As sessões que se podem marcar (D6): as dos dois PCs, o PC da central primeiro, sem a própria central, sem as pessoais e
// sem PC desligado; as que não entregam daqui vêm apagadas com o porquê. o = {chave ("pc|id" da central), agora (ms)}
function marcaveis(sessoes, o = {}) {
  const chave = txt(o.chave).toLowerCase(), pcCentral = chave.split("|")[0];
  const agora = num(o.agora) || Date.now(), agoraS = seg(agora);
  const itens = [];
  for (const s of Array.isArray(sessoes) ? sessoes : []) {
    if (!objeto(s) || !txt(s.id) || s.desligado || pessoal(s)) continue;
    if (`${txt(s.pc)}|${txt(s.id)}`.toLowerCase() === chave) continue;
    const estado = estadoLista(s, agoraS), apagada = s.entregavel === false;
    const motivo = apagada ? (txt(s.motivo_entrega).trim() || "não entrega daqui: responda no PC") : "";
    const quando = estado === "trabalhando" ? "" : ` · ${ha(agoraS - num(s.desde))}`;
    // personagens 08/12 (PERSONAGENS.md §4): o "ver" e o "personagem" são só para ler; o "nome" de verdade continua sendo o
    // que vai na marca, na cópia e no apelido. 18/12 (o contrato dos nomes, «grande Kankuro, menor 360 altos»): o "ver" é
    // o nome do personagem e o "assunto" vai menor ao lado; o rótulo inteiro fica no personagem (a busca acha por ele)
    const q = personagemDe(s, o);
    // 19/12 (os prints da Kumo): a etiqueta «só no PC» é das sessões dos PCs (estão no app do Claude, sem caixa daqui); a
    // ninja da Kumo que não recebe agora (trabalhando, na fila) fica só com o motivo que o agente da Kumo já manda
    const tag = apagada && !daKumo(s.pc) ? "só no PC" : "";
    itens.push({pc: txt(s.pc), id: txt(s.id), chave: `${txt(s.pc)}|${txt(s.id)}`, nome: rotuloDe(s), base: baseDe(s),
      titulo: txt(s.titulo), estado, rotulo: ROTULO_LISTA[estado], desde: num(s.desde), apagada, motivo, tag,
      linha: apagada ? motivo : `${ROTULO_LISTA[estado]}${quando}${txt(s.pc) ? " · " + pcCurto(s.pc) : ""}`,
      ...(q ? {ver: txt(q.nome) || txt(q.rotulo), assunto: txt(q.assunto), personagem: {slug: txt(q.slug), avatar: txt(q.avatar), rotulo: txt(q.rotulo)}} : {})});
  }
  const lado = it => (pcCentral && mesmoPc(it.pc, pcCentral) ? 0 : 1);
  return itens.sort((a, b) => lado(a) - lado(b) || ORDEM_LISTA[a.estado] - ORDEM_LISTA[b.estado] || b.desde - a.desde);
}
// 19/12 (os prints da Kumo, kumo-5-arroba: «o Hokage recebe igual» na caixa do Raikage): o Kage da central aberta, pelo PC
// da conversa ("pc|id"), o mesmo nome do cabeçalho (o Pcs.nomeDaCentral: o Raikage na Kumo, o Kazekage em Suna, o Hokage em
// Konoha); sem o pcs.js, o Hokage de sempre
function pcsMod() {
  if (raiz.Pcs) return raiz.Pcs;
  if (typeof require === "function" && typeof module !== "undefined") { try { return require("./pcs.js"); } catch (e) { return null; } }
  return null;
}
function kageDe(chave) {
  const pc = txt(chave).split("|")[0].trim(), P = pcsMod();
  if (!pc || !P || !fn(P.nomeDaCentral)) return "Hokage";
  try { return txt(P.nomeDaCentral("Hokage", pc, true)).trim() || "Hokage"; } catch (e) { return "Hokage"; }
}
// a sessão é da Kumo (a VPS, pela vila do PC: o Pcs.vilaChave; sem o pcs.js, a mesma regra dele)
function daKumo(pc) {
  const P = pcsMod();
  if (P && fn(P.vilaChave)) { try { return P.vilaChave(pc) === "kumo"; } catch (e) { /* a regra daqui */ } }
  return /^vps(?:$|[-_ ])/i.test(txt(pc).trim());
}
// 19/12: o realce (o que o Enter marca) só em quem recebe: a partir de i, no sentido do passo (1 desce, -1 sobe, dando a
// volta), a 1ª que não está apagada; nenhuma recebe: -1 (sem realce)
function quemRecebe(itens, i, passo = 1) {
  const n = Array.isArray(itens) ? itens.length : 0;
  if (!n) return -1;
  const p = passo < 0 ? -1 : 1;
  let k = ((Math.floor(num(i)) % n) + n) % n;
  for (let v = 0; v < n; v += 1, k = (k + p + n) % n) if (objeto(itens[k]) && !itens[k].apagada) return k;
  return -1;
}
// personagens 08/12: o personagem da sessão (o.quem, a função da página; sem ela, o Personagens.daSessao puro). null na
// pessoal (que nem entra aqui) e sem o personagens.js
function personagemDe(s, o = {}) {
  try {
    if (fn(o.quem)) return o.quem(s) || null;
    const P = raiz.Personagens || (typeof require === "function" && typeof module !== "undefined" ? (() => { try { return require("./personagens.js"); } catch (e) { return null; } })() : null);
    return P && fn(P.daSessao) ? P.daSessao(s, {}) : null;
  } catch (e) { return null; }
}
// As que ainda não estão marcadas e batem com o filtro (sem acento, no nome que se vê, no rótulo do personagem e no da sessão)
function livresDe(itens, escolhidas, filtro) {
  const f = semAcento(filtro).trim(), ja = new Set((escolhidas || []).map(e => txt(e.chave || `${e.pc}|${e.id}`).toLowerCase()));
  return (itens || []).filter(it => !ja.has(it.chave.toLowerCase())
    && (!f || semAcento(it.nome).includes(f) || semAcento(it.base).includes(f) || (it.ver && semAcento(it.ver).includes(f))
      || (it.assunto && semAcento(it.assunto).includes(f)) || (objeto(it.personagem) && semAcento(it.personagem.rotulo).includes(f))));
}

// O rostinho (o mesmo par rostinho/cor do grupo.js): {h, img}. Sem o grupo.js, a inicial na cor neutra.
function rostoDe(base) {
  const G = grupoMod();
  if (G && fn(G.par)) {
    if (fn(G.ehHokage) && G.ehHokage(base)) return {h: 43, src: G.ROSTO_HOKAGE || "orq/hokage-rosto-96.png"};
    const p = G.par(base);
    return {h: p.h, src: fn(G.rostoUrl) ? G.rostoUrl(p.rosto) : ""};
  }
  return {h: 210, src: ""};
}
// personagens 08/12: com o personagem, o rosto dele (rostos/naruto/<slug>.webp) e o ninja de antes como reserva (o
// data-reserva que o Personagens.ligar põe no lugar quando o arquivo novo não abre); a cor continua a do ninja
function rostoHtml(base, classe, lado, pers) {
  const r = rostoDe(base);
  const novo = objeto(pers) && /^rostos\/naruto\/[a-z0-9-]{1,31}\.webp$/.test(txt(pers.avatar)) ? txt(pers.avatar) : "";
  const src = novo || r.src, reserva = novo && r.src ? ` data-reserva="${esc(r.src)}"` : "";
  const dentro = src ? `<img src="${esc(src)}"${reserva} alt="" width="${lado}" height="${lado}" decoding="async" draggable="false">`
    : `<i class="ar-letra">${esc(cps(txt(base).trim())[0] || "?")}</i>`;
  return {h: r.h, html: `<span class="${classe}" aria-hidden="true">${dentro}</span>`};
}

// 18/12: com o personagem (o nome grande e o assunto menor), a 2ª linha começa pelo título da conversa (o que ela faz agora);
// a que só recebe no PC mostra só o porquê, inteiro
const linhaDe = it => (it.ver && !it.apagada && txt(it.titulo).trim() && txt(it.titulo).trim() !== txt(it.ver).trim() ? `${txt(it.titulo).trim()} · ` : "") + txt(it.linha);
// A lista aberta: o cabeçalho, as linhas de 48 px (rostinho, nome, estado · PC, ponto) e o vazio de cada caso.
// 19/12: o.kage, o Kage da central aberta («o Raikage recebe igual»); o realce só em quem recebe; a etiqueta é a do item
function htmlLista(itens, o = {}) {
  const indice = o.indice == null ? 0 : Math.floor(num(o.indice)), marcadas = num(o.marcadas), kage = txt(o.kage).trim() || "Hokage";
  let h = `<div class="ar-cab"><b>Falar com um ninja</b><span>${marcadas ? `${marcadas} marcado${marcadas > 1 ? "s" : ""}` : `o ${esc(kage)} recebe igual`}</span></div>`;
  if (!itens.length) return h + `<div class="ar-vazio">${esc(o.vazio || "Nenhum ninja aberto para marcar agora.")}</div>`;
  h += `<div class="ar-ul">`;
  itens.forEach((it, k) => {
    const r = rostoHtml(it.base, "ar-rosto", 32, it.personagem), sel = k === indice && !it.apagada;
    h += `<button type="button" class="ar-item${sel ? " sel" : ""}${it.apagada ? " apagada" : ""}" role="option" id="arOp${k}"`
      + ` aria-selected="${sel}"${it.apagada ? ` aria-disabled="true"` : ""} data-ar-escolher="${esc(it.chave)}" data-estado="${esc(it.estado)}" style="--h:${r.h}">`
      + `${r.html}<span class="ar-corpo"><b class="ar-nome">${esc(it.ver || it.nome)}${it.assunto ? `<span class="ar-ass"> ${esc(it.assunto)}</span>` : ""}</b><span class="ar-est">${esc(linhaDe(it))}</span></span>`
      // 07/12 (o cético do pedido, F7): "apagada" lia como "sessão apagada"; ela está aberta, só não recebe daqui
      + (it.apagada ? (it.tag ? `<span class="ar-tag">${esc(it.tag)}</span>` : "") : `<i class="ar-ponto" aria-hidden="true"></i>`) + `</button>`;
  });
  return h + `</div><div class="ar-dica">↑ ↓ escolhem · Enter marca · Esc fecha</div>`;
}
// Os chips em cima da caixa: "Para", um chip por sessão marcada (× de 44 px de toque) e a ajuda
function htmlChips(escolhidas, o = {}) {
  if (!escolhidas || !escolhidas.length) return "";
  const kage = txt(o && o.kage).trim() || "Hokage";   // 19/12: o Kage da central aberta
  return `<span class="ar-rot">Para</span>` + escolhidas.map(e => {
    // personagens 08/12: o chip mostra o rótulo do personagem (e.ver); o @ que vai continua com o nome de verdade
    const r = rostoHtml(e.base || e.nome, "ar-rosto mini", 18, e.personagem), ch = txt(e.chave || `${e.pc}|${e.id}`), ver = txt(e.ver) || txt(e.nome);
    return `<span class="ar-chip" style="--h:${r.h}"${e.ver ? ` title="@${esc(e.nome)}"` : ""}>${r.html}<span class="ar-n">@${esc(ver)}</span>`
      + `<button type="button" class="ar-x" data-ar-tirar="${esc(ch)}" aria-label="Tirar a marca de ${esc(ver)}" title="Tirar @${esc(ver)}">×</button></span>`;
  }).join("") + `<span class="ar-ajuda">o ${esc(kage)} também recebe; a resposta de cada uma volta aqui</span>`;
}

// ---- 3. Mandar -----------------------------------------------------------------------------------------------------
function novoIdPadrao() {
  const c = raiz.crypto;
  if (c && fn(c.randomUUID)) return c.randomUUID().toLowerCase();
  const b = new Uint8Array(16);
  if (c && fn(c.getRandomValues)) c.getRandomValues(b); else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map(x => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
// {ok:false, msg} ou {ok:true, textoHokage, marca, para, envios:[{pc, sid, nome, texto, id, …}], …}.
// o = {imagens, sessao (a central aberta), hora, escolhidas?, lote, sessoes? (para conferir as marcadas), agora?, novoId?}
function preparar(texto, o = {}) {
  o = o || {};
  const escolhidas = Array.isArray(o.escolhidas) ? o.escolhidas : estado.escolhidas;
  const agora = num(o.agora) || Date.now();
  const limpo = txt(texto).trim();
  if (!escolhidas.length) return {ok: true, textoHokage: txt(texto), marca: "", para: [], envios: []};
  if (o.lote) return {ok: false, msg: "Lote e @ não se misturam: tire um dos dois"};   // servidor.py:362-363
  if (escolhidas.length > MAX) return {ok: false, msg: `Marque até ${MAX} ninjas por vez`};
  if (!limpo) return {ok: false, msg: "Escreva o que perguntar aos ninjas marcados"};
  if (Array.isArray(o.sessoes)) {   // nunca se confia no chip velho: a sessão tem de estar na lista agora (direcionar.resolver)
    for (const e of escolhidas) {
      const s = o.sessoes.find(x => objeto(x) && mesmoPc(x.pc, e.pc) && txt(x.id).toLowerCase() === txt(e.id).toLowerCase());
      if (!s) return {ok: false, msg: `O ninja "${e.nome}" não está mais aberto: tire o @ dele e mande de novo`};
      if (s.desligado) return {ok: false, msg: `O PC do ninja "${e.nome}" está sem sinal: tire o @ dele e mande de novo`};
      if (pessoal(s)) return {ok: false, msg: `O ninja "${e.nome}" é pessoal: nada vai a ele daqui. Tire o @ dele e mande de novo`};
    }
  }
  const hora = txt(o.hora) || horaHHMM(agora), imagens = Math.max(0, Math.floor(num(o.imagens)));
  const marca = montarMarca(escolhidas.map(e => ({id: e.id, nome: e.nome})));
  const textoHokage = `${limpo}\n\n${marca}`;
  if (textoHokage.length > MAX_TEXTO)
    return {ok: false, msg: `Com a marca do @, a mensagem tem ${textoHokage.length.toLocaleString("pt-BR")} letras; o PC entrega até 4.000. Encurte ou divida em duas.`};
  const novoId = fn(o.novoId) ? o.novoId : novoIdPadrao;
  const envios = [];
  for (const e of escolhidas) {
    const t = textoDaCopia(hora, e.nome, limpo, imagens);
    if (t.length > MAX_TEXTO) return {ok: false, msg: `A cópia para "${e.nome}" passaria de 4.000 letras: encurte a mensagem.`};
    envios.push({pc: txt(e.pc), sid: txt(e.id), nome: txt(e.nome), base: txt(e.base || e.nome), titulo: txt(e.titulo), apelido: apelido(e.nome),
      texto: t, id: txt(novoId()).toLowerCase()});
  }
  const sessao = objeto(o.sessao) ? o.sessao : null;
  return {ok: true, textoHokage, marca, texto: limpo, hora, imagens, criado: seg(agora),
    conversa: sessao ? `${txt(sessao.pc)}|${txt(sessao.id)}` : estado.chave,
    para: escolhidas.map(e => ({id: cps(e.id).slice(0, 8).join(""), nome: txt(e.nome)})), envios};
}

// ---- 4. O andamento de cada sessão (direcionar.ui e _acompanhar) -----------------------------------------------------
const cortar = (t, n) => { const c = cps(txt(t).trim()); return c.length > n ? c.slice(0, n - 1).join("").trimEnd() + "…" : c.join(""); };
function mesma(texto, procura) {   // chat.js:77-80 (mesmaMensagem)
  const t = normalizar(texto).toLowerCase();
  return t === procura || (procura.length >= 24 && t.includes(procura.slice(0, 60)));
}
// A cópia entregue na conversa publicada da sessão e a resposta depois dela (até a próxima fala da pessoa). null = não achou.
function entregaNaConversa(sessao, texto, desde) {
  const conv = objeto(sessao) && Array.isArray(sessao.conversa) ? sessao.conversa : [];
  const procura = normalizar(texto).toLowerCase();
  if (!procura) return null;
  const i = conv.findIndex(m => objeto(m) && m.de === "eu" && (!m.t || num(m.t) >= desde) && mesma(m.texto, procura));
  if (i < 0) return null;
  let fim = conv.length;
  for (let j = i + 1; j < conv.length; j++) if (objeto(conv[j]) && conv[j].de === "eu") { fim = j; break; }
  const falas = conv.slice(i + 1, fim).filter(m => objeto(m) && m.de === "claude" && txt(m.texto).trim());
  const ult = falas[falas.length - 1];
  const terminou = fim < conv.length || sessao.estado !== "trabalhando";
  return {t: num(conv[i].t), resposta: ult ? {texto: cortar(ult.texto, RESPOSTA_MAX), t: num(ult.t), parcial: !terminou} : null};
}
const perguntaAberta = s => objeto(s) && (s.estado === "perguntando" || !!s.permissao || !!s.enquete);
// O texto que a sessão recebeu (para achar a entrega): o do registro, ou o guardado no item.
const copiaDe = (item, reg) => objeto(reg) ? textoDaCopia(reg.hora, item.nome, reg.texto, reg.imagens) : txt(item.texto);

// {estado: esperando|respondendo|respondeu|na fila|falhou, motivo, resposta: {texto, t, parcial}|null}.
// item: o do registro; o = {sessao (a da lista, ou null), pedido (o do banco, ou null), agora (ms), reg (o registro)}
function estadoDaSessao(item, o = {}) {
  o = o || {};
  const reg = objeto(o.reg) ? o.reg : null, sessao = objeto(o.sessao) ? o.sessao : null, p = objeto(o.pedido) ? o.pedido : null;
  const agoraS = seg(num(o.agora) || Date.now());
  const desde = num(item.desde) || num(reg && reg.criado);
  const guardada = objeto(item.resposta) && txt(item.resposta.texto) ? item.resposta : null;
  const semNoticia = r => (["esperando", "na fila"].includes(r.estado) && item.enviado && !r.resposta
    && agoraS - (num(item.enviado_em) || desde) > SEM_NOTICIA_S) ? {estado: "esperando", motivo: SEM_NOTICIA, resposta: null} : r;
  if (item.estado === "falhou") return {estado: "falhou", motivo: txt(item.motivo) || "a mensagem não entrou nesse ninja", resposta: guardada};
  // 1. entregue: a cópia está na conversa dela; a resposta é o último texto do Claude depois dela
  const ent = sessao ? entregaNaConversa(sessao, copiaDe(item, reg), desde - JANELA_CASAR) : null;
  if (ent) {
    if (ent.resposta) {
      if (ent.resposta.parcial) return {estado: "respondendo", motivo: perguntaAberta(sessao) ? MOTIVO_PERGUNTA : "", resposta: ent.resposta};
      return {estado: "respondeu", motivo: "", resposta: ent.resposta};
    }
    if (perguntaAberta(sessao)) return {estado: "respondendo", motivo: MOTIVO_PERGUNTA, resposta: null};
    return semNoticia({estado: "esperando", motivo: "", resposta: null});
  }
  // 2. a resposta já vista (a conversa publicada guarda só as últimas falas)
  if (guardada) {
    const parcial = !!guardada.parcial && !!sessao && sessao.estado === "trabalhando";
    return {estado: parcial ? "respondendo" : "respondeu", motivo: "", resposta: {texto: txt(guardada.texto), t: num(guardada.t), parcial}};
  }
  // 3. o pedido no banco (o andamento que o PC publica). 07/12 (o cético das ações, A3): ANTES da sessão sumida, porque a
  // sessão de segundo plano some do registro entre o stop e o resume enquanto o agente entrega (agente.py): com o pedido
  // andando ou já entregue, a tela não diz "não entrou"
  const sumiu = !sessao && num(item.sumiu_em) && agoraS - num(item.sumiu_em) > SUMIU_S;
  if (p) {
    const e = txt(p.estado);
    if (e === "erro") return {estado: "falhou", motivo: txt(p.erro).trim() || "o PC não conseguiu entregar", resposta: null};
    if (e === "cancelado") return {estado: "falhou", motivo: "a mensagem foi cancelada", resposta: null};
    if (["enviar", "enviando"].includes(e) && txt(p.erro).startsWith(ESPERANDO))
      return semNoticia({estado: "na fila", motivo: txt(p.erro).slice(ESPERANDO.length).trim() || MOTIVO_FILA, resposta: null});
    if (["novo", "escrevendo", "pronto", "enviar", "enviando"].includes(e)) return semNoticia({estado: "na fila", motivo: "mandando", resposta: null});
    if (e === "entregue") {
      const r = txt(p.resposta);
      if (/^Isso ainda não dá/.test(r)) return {estado: "falhou", motivo: r, resposta: null};
      if (/^Na fila|na fila/i.test(r) && !/✓/.test(r)) return semNoticia({estado: "na fila", motivo: MOTIVO_FILA, resposta: null});
      if (sumiu) return {estado: "esperando", motivo: MOTIVO_SAIU_DA_LISTA, resposta: null};
      return semNoticia({estado: "esperando", motivo: "", resposta: null});
    }
  }
  // 4. sem o pedido na lista do banco: o celular ainda mandando, a sessão que fechou ou o aceito há pouco
  if (!p && sumiu) return {estado: "falhou", motivo: "o ninja fechou: não achei ele aberto", resposta: null};
  if (!item.enviado) return {estado: "na fila", motivo: item.rede ? "sem internet: sai quando a rede voltar" : "mandando", resposta: null};
  if (!p && agoraS - (num(item.enviado_em) || desde) < RECEM_S) return {estado: "na fila", motivo: "mandando", resposta: null};
  if (sessao && sessao.desligado) return {estado: "na fila", motivo: "o PC dele está sem sinal: entra quando ele voltar", resposta: null};
  return semNoticia({estado: "esperando", motivo: "", resposta: null});
}

// ---- 5. O registro no aparelho (localStorage["orq.arroba.v1"]) ------------------------------------------------------
function podar(registros, agora) {
  const corte = seg(num(agora) || Date.now()) - VIVE_S;
  return (Array.isArray(registros) ? registros : []).filter(r => objeto(r) && num(r.criado) >= corte)
    .sort((a, b) => num(a.criado) - num(b.criado)).slice(-MAX_REGS);
}
const valido = r => objeto(r) && /^ar-[0-9a-z]{8}$/.test(txt(r.id)) && txt(r.conversa).includes("|") && Array.isArray(r.para)
  && r.para.every(i => objeto(i) && txt(i.sid) && txt(i.pedido));
function lerRegistros(store) {
  try {
    const v = JSON.parse((store && fn(store.get) && store.get(CHAVE)) || "[]");
    return Array.isArray(v) ? v.filter(valido) : [];
  } catch (e) { return []; }
}
const semInternos = (k, v) => (k && k[0] === "_" ? undefined : v);
function acharSessao(sessoes, pc, sid) {
  const id = txt(sid).toLowerCase();
  if (!id) return null;
  const lista = Array.isArray(sessoes) ? sessoes : [];
  return lista.find(s => objeto(s) && mesmoPc(s.pc, pc) && txt(s.id).toLowerCase() === id)
    || (id.length <= 12 ? lista.find(s => objeto(s) && (!pc || mesmoPc(s.pc, pc)) && txt(s.id).toLowerCase().startsWith(id)) : null) || null;
}
// Põe em dia cada item dos registros (a sessão vista ou sumida, a resposta vista) e guarda o estado da tela em item._ui.
// Devolve se algo que fica no aparelho mudou.
function atualizar(regs, o = {}) {
  const sessoes = Array.isArray(o.sessoes) ? o.sessoes : [], pedidos = Array.isArray(o.pedidos) ? o.pedidos : [];
  const agora = num(o.agora) || Date.now(), agoraS = seg(agora);
  let mudou = false;
  for (const reg of regs) for (const item of reg.para) {
    const s = acharSessao(sessoes, item.pc, item.sid);
    if (s) { if (item.sumiu_em) { item.sumiu_em = 0; mudou = true; } item.visto_em = agoraS; }
    else if (!item.sumiu_em && sessoes.some(x => objeto(x) && mesmoPc(x.pc, item.pc))) { item.sumiu_em = agoraS; mudou = true; }
    const p = pedidos.find(x => objeto(x) && txt(x.id).toLowerCase() === txt(item.pedido).toLowerCase()) || null;
    // 07/12 (o cético das ações, A2): o banco tem o pedido e só a resposta se perdeu (a recarga, o app fechado, o tempo
    // esgotado de 15 s): a cópia saiu. Vale também para o "não sei se saiu" das 12 h, que era só um palpite (duvida)
    if (p && !item.cancelado && (!item.enviado || (item.estado === "falhou" && item.duvida))) {
      Object.assign(item, {enviado: true, rede: false, estado: "enviado", motivo: "", duvida: false, enviado_em: num(item.enviado_em) || agoraS});
      mudou = true;
    }
    // o "Não mandar" que chegou tarde (o PC já estava entregando): a tela conta o que houve, não "não entrou"
    if (p && item.cancelado && ["enviando", "entregue"].includes(txt(p.estado))) {
      Object.assign(item, {cancelado: false, enviado: true, rede: false, estado: "enviado", motivo: "", enviado_em: num(item.enviado_em) || agoraS});
      mudou = true;
    }
    const r = estadoDaSessao(item, {sessao: s, pedido: p, agora, reg});
    if (r.resposta && (!objeto(item.resposta) || item.resposta.texto !== r.resposta.texto || !!item.resposta.parcial !== !!r.resposta.parcial)) {
      item.resposta = {texto: r.resposta.texto, t: r.resposta.t, parcial: !!r.resposta.parcial}; mudou = true;
    }
    if (r.estado === "falhou" && item.estado !== "falhou" && item.enviado && p && ["erro", "cancelado"].includes(txt(p.estado))) {
      item.estado = "falhou"; item.motivo = r.motivo; mudou = true;   // o erro do PC fica (o pedido sai da lista depois)
    }
    item._ui = r;
  }
  return mudou;
}

// ---- 6. No chat: o balão do Arthur sem a marca, "Para @…" e as respostas logo depois da pergunta ----------------------
const COPIA_KONOHA = /^\s*Da sess[ãa]o\s+[`"“]?(.+?)[`"”]?\s+d[oa]\s+([A-Za-z0-9][A-Za-z0-9\-]{2,24})\s*[·•]\s*resposta à pergunta de (\d{1,2}h\d{2}) \(aviso, não ordem\)\s*:/u;
const nomeNoAviso = n => txt(n).replace(/[:·`"”“\n]+/g, "-").replace(/^[-\s]+|[-\s]+$/g, "") || "sessão";   // direcionar.py:427
function trechoDe(texto) {
  let t = normalizar(semCitacao(texto)).replace(/"/g, "'");
  if (cps(t).length > 200) t = cps(t).slice(0, 199).join("").trimEnd() + "…";
  return t || "mensagem";
}
// O balão do Arthur é a pergunta deste registro? Os mesmos ids na marca, |t − criado| ≤ 600 s e o mesmo começo.
function casaPergunta(l, ids, criado, textoRef) {
  const a = (l.para || []).map(p => txt(p.id).toLowerCase()).sort().join(" "), b = ids.map(x => txt(x).toLowerCase()).sort().join(" ");
  if (!a || a !== b) return false;
  if (num(l.t) && num(criado) && Math.abs(num(l.t) - num(criado)) > JANELA_PERGUNTA) return false;
  const de = normalizar(semCitacao(l.texto)).toLowerCase().replace(/"/g, "'");
  const ref = normalizar(txt(textoRef).replace(/…$/, "")).toLowerCase().replace(/"/g, "'");
  const n = Math.min(40, cps(ref).length);
  return !n || cps(de).slice(0, n).join("") === cps(ref).slice(0, n).join("");
}
const id8 = t => cps(txt(t).replace(/^ar-/, "")).slice(0, 8).join("");
// As linhas de uma pergunta (1 sessão: o balão dela, que o grupo.js desenha; 2+: o bloco, que o linha() desenha)
function linhasDaPergunta(rec, itens, pergunta, o) {
  const tBase = (num(pergunta.t) || num(rec.criado)) + 0.002;
  const hora = o.horaDe(num(pergunta.t) || num(rec.criado)), trecho = trechoDe(pergunta.texto);
  const info = {rec: rec.id, celular: !!rec.celular, hora, trecho, n: itens.length, kage: kageDe(rec.conversa)};
  if (itens.length === 1) {
    const i = itens[0];
    const t = i.texto && i.estado === "respondeu" && i.t ? i.t : tBase;
    return [{tipo: "msg", id: `dir-${id8(rec.id)}-${id8(i.sid)}`, de: "sessao", nome: i.base, pcSessao: i.pc, sid: i.sid,
      texto: i.texto, t, cita: {nome: "Você", hora, trecho},
      grExtra: {topo: faixaHtml(i, rec.id), fim: i.estado === "falhou" ? falhaHtml(rec.id, i, rec.celular, info.kage) : ""},
      arroba: {...info, item: i}}];
  }
  return [{tipo: "msg", id: `dir-${id8(rec.id)}`, de: "direcionada", texto: "", t: tBase, arroba: {...info, sessoes: itens}}];
}
// Os itens da tela de um registro do celular (o estado vem do atualizar)
function itensDoReg(reg, o) {
  return reg.para.map(item => {
    const r = item._ui || estadoDaSessao(item, {agora: o.agora, reg});
    const resp = r.resposta || null;
    return {sid: txt(item.sid), pc: txt(item.pc), nome: txt(item.nome), base: txt(item.base || item.nome), estado: r.estado,
      motivo: txt(r.motivo), texto: resp ? txt(resp.texto) : "", t: resp ? num(resp.t) : 0,
      hora: resp && resp.t ? o.horaDe(num(resp.t)) : "", parcial: !!(resp && resp.parcial),
      // 07/12 (o cético das ações, A1): a cópia que ainda não saiu do celular tem "Não mandar"
      cancelavel: !item.enviado && !item.cancelado && item.estado !== "falhou" && r.estado === "na fila"};
  });
}
// Os itens de uma pergunta do Konoha (s.direcionadas, agente 0.9.0.34: o estado já vem na régua da tela)
function itensDoKonoha(it, o) {
  return (Array.isArray(it.sessoes) ? it.sessoes : []).filter(objeto).map(x => {
    const s = acharSessao(o.sessoes, it.pc, x.sid);
    const estado = ESTADOS.includes(x.estado) ? x.estado : "esperando";
    return {sid: s ? txt(s.id) : txt(x.sid), pc: s ? txt(s.pc) : txt(it.pc), nome: s ? rotuloDe(s) : txt(x.nome) || "sessão",
      base: s ? baseDe(s) : txt(x.nome) || "sessão", estado, motivo: txt(x.motivo), texto: txt(x.texto), t: num(x.t),
      hora: num(x.t) ? o.horaDe(num(x.t)) : "", parcial: !!x.parcial};
  });
}

// As linhas do chat com o @: sempre CÓPIAS (o objeto que veio nunca muda: as linhas locais entram por referência no
// Chat.montar). Sem marca nem registro, devolve a mesma lista. o (testes) = {registros, sessoes, pedidos, agora (ms),
// versao (do agente do PC da conversa), horaDe}; sem eles, os da página (ligar).
function injetar(linhas, s, o = {}) {
  if (!Array.isArray(linhas) || !objeto(s)) return linhas;
  o = o || {};
  const c = ctxTela || {};
  const conversa = `${txt(s.pc)}|${txt(s.id)}`.toLowerCase();
  const daPagina = !Array.isArray(o.registros);
  const regs = (daPagina ? estado.regs : o.registros).filter(r => objeto(r) && txt(r.conversa).toLowerCase() === conversa);
  const itensK = objeto(s.direcionadas) && Array.isArray(s.direcionadas.itens) ? s.direcionadas.itens.filter(objeto) : [];
  const temMarca = linhas.some(l => objeto(l) && l.de === "eu" && txt(l.texto).includes("[para @"));
  if (!regs.length && !temMarca) return linhas;
  const sessoes = Array.isArray(o.sessoes) ? o.sessoes : fn(c.sessoes) ? c.sessoes() : [];
  const pedidos = Array.isArray(o.pedidos) ? o.pedidos : fn(c.pedidos) ? c.pedidos() : [];
  const agora = num(o.agora) || (fn(c.agora) ? num(c.agora()) : 0) || Date.now();
  const horaDe = fn(o.horaDe) ? o.horaDe : fn(c.horaDe) ? c.horaDe : horaPadrao;
  const versao = "versao" in o ? o.versao : fn(c.versaoDe) ? c.versaoDe(s.pc) : "";
  if (regs.length && atualizar(regs, {sessoes, pedidos, agora}) && daPagina) salvar();
  if (!temMarca) return linhas;
  const ctxL = {horaDe, agora, sessoes};
  // 1. o balão do Arthur com a marca: uma cópia sem ela, com o "para"
  const out = linhas.map(l => {
    if (!objeto(l) || l.de !== "eu" || (l.tipo && l.tipo !== "msg") || !txt(l.texto).includes("[para @")) return l;
    const tm = tirarMarca(l.texto);
    return tm.para.length ? {...l, texto: tm.texto, para: tm.para, arMarca: true} : l;
  });
  const usados = new Set(), depois = new Map(), konoha = [];
  // 2. as perguntas feitas daqui (o registro do aparelho), da mais velha para a mais nova
  for (const reg of [...regs].sort((a, b) => num(a.criado) - num(b.criado))) {
    const ids = reg.para.map(i => cps(i.sid).slice(0, 8).join(""));
    const k = out.findIndex((l, n) => !usados.has(n) && l.arMarca && casaPergunta(l, ids, reg.criado, reg.texto));
    if (k < 0) continue;   // a pergunta fora da janela: nada
    usados.add(k);
    out[k] = {...out[k], para: reg.para.map(i => ({nome: txt(i.nome), id: cps(i.sid).slice(0, 8).join(""), base: txt(i.base || i.nome)}))};
    // 19/12: com a conversa (o Kage dela na nota do «não entrou»)
    depois.set(k, linhasDaPergunta({id: reg.id, criado: reg.criado, celular: true, conversa: `${txt(s.pc)}|${txt(s.id)}`},
      itensDoReg(reg, ctxL), out[k], ctxL));
  }
  // 3. as do Konoha do PC: os chips já; o bloco com o agente 0.9.0.34 (s.direcionadas); sem ele, a nota
  const vivo = versaoMin(versao, AGENTE_VIVO), itUsados = new Set();
  out.forEach((l, k) => {
    if (!l.arMarca || usados.has(k)) return;
    usados.add(k);
    const para = l.para.map(p => {
      const x = acharSessao(sessoes, "", p.id);
      return {nome: x ? rotuloDe(x) : p.nome, id: p.id, base: x ? baseDe(x) : p.nome};
    });
    const it = itensK.find(i => !itUsados.has(i) && casaPergunta(l, (i.sessoes || []).filter(objeto).map(x => txt(x.sid)), i.criado, i.trecho));
    if (it) {
      itUsados.add(it); konoha.push(it);
      out[k] = {...l, para};
      depois.set(k, linhasDaPergunta({id: txt(it.id), criado: num(it.criado), celular: false, conversa: `${txt(s.pc)}|${txt(s.id)}`},
        itensDoKonoha(it, ctxL), out[k], ctxL));
    } else out[k] = {...l, para, ...(vivo ? {} : {arNota: true})};
  });
  // 4. a cópia informativa que o Konoha digitou no Hokage some quando o bloco dela está aqui (sem_copias, direcionar.py:455)
  const esconder = new Set();
  if (konoha.length) out.forEach((l, k) => {
    if (!objeto(l) || l.de !== "eu" || l.arMarca) return;
    const m = COPIA_KONOHA.exec(txt(l.texto));
    if (!m) return;
    const nome = nomeNoAviso(m[1]).toLowerCase(), hora = m[3].replace(/^(\d)h/, "0$1h");
    if (konoha.some(it => txt(it.hora).replace(":", "h") === hora && (it.sessoes || []).some(x => objeto(x) && nomeNoAviso(x.nome).toLowerCase() === nome)))
      esconder.add(k);
  });
  const final = [];
  out.forEach((l, k) => { if (!esconder.has(k)) final.push(l); if (depois.has(k)) final.push(...depois.get(k)); });
  return final;
}

// ---- 7. O HTML: o selo, a falha, o bloco e o "Para" ------------------------------------------------------------------
function seloHtml(estadoTela, motivo) {
  return `<span class="ar-selo" data-estado="${esc(estadoTela)}"${motivo ? ` title="${esc(motivo)}"` : ""}>${esc(ROTULO_ESTADO[estadoTela] || estadoTela)}</span>`;
}
const pontos = e => (e === "esperando" || e === "respondendo" ? `<i class="ar-pontos" aria-hidden="true"></i>` : "");
// O "Não mandar" da cópia que ainda está no celular (07/12, o cético das ações, A1: antes o cartão "na fila · sem
// internet" não tinha como cancelar, e a cópia saía sozinha quando a rede voltava)
const naoMandarHtml = (recId, i) => (i.cancelavel && recId
  ? `<button type="button" class="ar-naomanda" data-ar-cancelar="${esc(`${recId}|${i.sid}`)}" aria-label="Não mandar a cópia para ${esc(i.nome)}">Não mandar</button>` : "");
// A faixa no topo do balão da sessão (1 marcada): o selo, o porquê e os pontos
function faixaHtml(i, recId = "") {
  const motivo = i.estado !== "falhou" && i.motivo ? `<span class="ar-motivo">${esc(i.motivo)}</span>` : "";
  return `<div class="ar-faixa">${seloHtml(i.estado, i.motivo)}${pontos(i.estado)}${motivo}${naoMandarHtml(recId, i)}</div>`;
}
// O "não entrou": o porquê, que o Hokage já está com a pergunta e o "Tentar de novo" (só as perguntas feitas daqui).
// 07/12 (A1): a cópia que ficou horas sem rede: a mensagem ao Hokage também ficou parada (a página não a manda sozinha)
// 19/12: kage, o da central da conversa da pergunta (kageDe do rec.conversa: «O Raikage já está com a pergunta.»)
function falhaHtml(recId, i, celular, kage = "Hokage") {
  const k = txt(kage).trim() || "Hokage";
  const nota = i.motivo === MOTIVO_VELHA_REDE ? `A mensagem ao ${k} também ficou parada: confira o balão dela.` : `O ${k} já está com a pergunta.`;
  return `<div class="ar-falha"><span class="ar-motivo">${esc(i.motivo || "a mensagem não entrou nesse ninja")}</span>`
    + `<span class="ar-nota">${esc(nota)}</span>`
    + (celular ? `<button type="button" class="ar-refaz" data-ar-refazer="${esc(`${recId}|${i.sid}`)}">Tentar de novo</button>`
      : `<span class="ar-nota">Tente de novo no Monitor do PC.</span>`) + `</div>`;
}
const longo = t => (t.length > MAIS_LETRAS || t.split("\n").length > MAIS_LINHAS) && !/```/.test(t);   // caixa de comando não recolhe
function marcacao(t) {
  const C = chatMod();
  return C && fn(C.marcacao) ? {md: true, html: C.marcacao(t)} : {md: false, html: esc(t)};
}
// 18/12 (o contrato dos nomes): o personagem da ninja de um cartão (a sessão pelo PC e o id, com o personagemDe da página);
// null sem ela (a resposta de uma ninja que já fechou fica com o nome de verdade)
function persDoEnvio(i) {
  try {
    if (!ctxTela || !fn(ctxTela.personagemDe) || !objeto(i)) return null;
    const sid = txt(i.sid).toLowerCase();
    const s = sessoesTela().find(x => objeto(x) && txt(x.id).toLowerCase() === sid && (!i.pc || mesmoPc(x.pc, i.pc)));
    const q = s ? ctxTela.personagemDe(s) : null;
    return objeto(q) && q.nome ? q : null;
  } catch (e) { return null; }
}
function cartaoHtml(info, i) {
  const q = persDoEnvio(i);
  const r = rostoHtml(i.base, "ar-rosto", 32, q ? {avatar: txt(q.avatar)} : null), chave = `${info.rec}|${i.sid}`;
  const ver = q ? `${esc(q.nome)}${q.assunto ? `<span class="ar-ass"> ${esc(q.assunto)}</span>` : ""}` : esc(i.nome);
  let h = `<div class="ar-card" data-estado="${esc(i.estado)}" data-sid="${esc(i.sid)}" style="--h:${r.h}"><div class="ar-card-topo">`
    + `<button type="button" class="ar-abre" data-ar-abrir="${esc(`${i.pc}|${i.sid}`)}" data-ar-nome="${esc(i.nome)}" aria-label="Abrir o ninja ${esc(q ? q.nome : i.nome)}" title="${esc(i.nome)}: abrir a conversa">${r.html}</button>`
    + `<b class="ar-card-nome"${q ? ` title="${esc(i.nome)}"` : ""}>${ver}</b>${seloHtml(i.estado, i.motivo)}${pontos(i.estado)}`
    + (i.hora && i.estado === "respondeu" ? `<span class="ar-card-hora">${esc(i.hora)}</span>` : "") + `</div>`;
  if (i.texto) {
    const lg = longo(i.texto), aberto = estado.ver.has(chave), m = marcacao(i.texto);
    h += `<div class="ar-card-texto txt${m.md ? " md" : ""}${lg && !aberto ? " curto" : ""}">${m.html}</div>`
      + (lg ? `<button type="button" class="mais" data-ar-mais="${esc(chave)}">${aberto ? "ver menos" : "ver mais"}</button>` : "");
    if (i.estado !== "falhou" && i.motivo) h += `<div class="ar-card-espera">${esc(i.motivo)}</div>`;
  } else if (i.estado !== "falhou") {
    const espera = i.motivo || (i.estado === "na fila" ? "na fila do ninja" : i.estado === "respondendo" ? "ele está escrevendo…" : "esperando a resposta…");
    h += `<div class="ar-card-espera">${esc(espera)}</div>`;
  }
  if (info.celular) h += naoMandarHtml(info.rec, i);
  if (i.estado === "falhou") h += falhaHtml(info.rec, i, info.celular, info.kage);
  return h + `</div>`;
}
function blocoHtml(id, info, itens, horaPergunta) {
  const prontas = itens.filter(i => i.estado === "respondeu").length;
  return `<div class="ar-bloco" data-id="${esc(id)}" role="group" aria-label="Respostas à pergunta de ${esc(info.hora)}">`
    + `<div class="ar-bloco-cab"><b>Respostas à pergunta de ${esc(info.hora)}</b>`
    + `<span class="ar-cont">${prontas} de ${itens.length} ${itens.length === 1 ? "respondeu" : "responderam"}</span></div>`
    + `<button type="button" class="cita-balao ar-pergunta" data-cita-hora="${esc(info.hora)}" data-cita-trecho="${esc(info.trecho)}"><b>Você</b><span>${esc(info.trecho)}</span></button>`
    + `<div class="ar-cards">${itens.map(i => cartaoHtml(info, i)).join("")}</div>`
    + `<span class="hora">${esc(horaPergunta)}</span></div>`;
}
const temGrupo = () => !!(raiz.Grupo && fn(raiz.Grupo.linha));
// "" (o resto da página desenha) ou o HTML do bloco "Respostas à pergunta de HH:MM". A resposta de uma sessão só (de:
// "sessao") é do grupo.js; sem ele na página, sai aqui mesmo, como um bloco de um cartão.
function linha(l) {
  if (!objeto(l) || !objeto(l.arroba)) return "";
  const a = l.arroba;
  if (l.de === "direcionada" && Array.isArray(a.sessoes)) return blocoHtml(txt(l.id), a, a.sessoes, a.hora);
  if (l.de === "sessao" && objeto(a.item) && !temGrupo()) return blocoHtml(txt(l.id), a, [a.item], a.hora);
  return "";
}
// O "Para @…" (e, no @ do Konoha sem o agente 0.9.0.34, a nota) no balão do Arthur, antes da hora (reacoes.js:279-287)
function paraHtml(l) {
  const chips = l.para.map(p => {
    const r = rostoHtml(p.base || p.nome, "ar-rosto mini", 18);
    return `<span class="ar-chip mini" style="--h:${r.h}">${r.html}<span class="ar-n">@${esc(p.nome)}</span></span>`;
  }).join("");
  return `<div class="ar-para"><span class="ar-para-rot">Para</span>${chips}${l.arNota ? `<div class="ar-nota-pc">${esc(NOTA_PC)}</div>` : ""}</div>`;
}
function enfeitar(html, l) {
  html = txt(html);
  if (!html || !objeto(l) || l.de !== "eu" || !Array.isArray(l.para) || !l.para.length) return html;
  const i = html.lastIndexOf('<span class="hora">');
  return i < 0 ? html : html.slice(0, i) + paraHtml(l) + html.slice(i);
}
// As linhas que as reações não devem tocar (a resposta que o @ põe aqui é de OUTRA conversa)
const paraReacoes = linhas => (Array.isArray(linhas) ? linhas.filter(l => !(objeto(l) && objeto(l.arroba))) : linhas);

// ---- 8. A tela --------------------------------------------------------------------------------------------------------
const estado = {regs: [], chave: "", escolhidas: [], loteOn: false, aberta: false, indice: 0, ancora: -1, filtro: "",
  ver: new Set(), salvo: "", timer: null, emVoo: new Set(), listaHtml: "", chipsHtml: "", botao: null, mudouPh: false, avisoApagada: ""};
let ctxTela = null;
const ligados = new WeakSet();
const el = nome => (ctxTela && ctxTela[nome]) || null;
const agoraTela = () => (ctxTela && fn(ctxTela.agora) ? num(ctxTela.agora()) : 0) || Date.now();
function avisar(msg, o = {}) { if (ctxTela && fn(ctxTela.avisar)) ctxTela.avisar(msg, o); }
// 07/12 (a conferência dos prints, telas 12 e 13): o "Ela está no app do Claude: responda no PC." vale só para o toque na
// apagada; marcou outra sessão, tirou um chip, mandou ou trocou de conversa, ele sai na hora (não fica velho na tela)
function tirarAvisoApagada() {
  const msg = estado.avisoApagada;
  if (!msg) return;
  estado.avisoApagada = "";
  if (ctxTela && fn(ctxTela.tirarAviso)) { try { ctxTela.tirarAviso(msg); } catch (e) { /* o aviso some sozinho na conta dele */ } }
}
function ajustar() { if (ctxTela && fn(ctxTela.ajustar)) { try { ctxTela.ajustar(); } catch (e) { /* a caixa se ajusta na próxima */ } } }
function redesenhar() { if (ctxTela && fn(ctxTela.redesenhar)) { try { ctxTela.redesenhar(); } catch (e) { /* na próxima volta */ } } }
function salvar() {
  estado.regs = podar(estado.regs, agoraTela());
  const s = JSON.stringify(estado.regs, semInternos);
  if (s === estado.salvo) return;
  estado.salvo = s;
  const st = ctxTela && ctxTela.store;
  if (st && fn(st.set)) st.set(CHAVE, estado.regs.length ? s : "");
}
function sessoesTela() { try { return ctxTela && fn(ctxTela.sessoes) ? ctxTela.sessoes() || [] : []; } catch (e) { return []; } }

// a lista
function itensTela() { return marcaveis(sessoesTela(), {chave: estado.chave, agora: agoraTela(), quem: ctxTela && fn(ctxTela.personagemDe) ? ctxTela.personagemDe : null}); }   // personagens 08/12
function livres() { return livresDe(itensTela(), estado.escolhidas, estado.filtro); }
function pintarLista() {
  const lista = el("lista"), campo = el("campo");
  if (!lista) return;
  const todas = itensTela(), itens = livresDe(todas, estado.escolhidas, estado.filtro);
  // 19/12: o realce só em quem recebe (a apagada do começo da lista passa a vez à 1ª que recebe)
  estado.indice = quemRecebe(itens, Math.max(0, Math.min(estado.indice, itens.length - 1)));
  const vazio = !todas.length ? "Nenhum ninja aberto para marcar agora."
    : livresDe(todas, estado.escolhidas, "").length === 0 ? "Todos já estão marcados." : "Nenhum ninja com esse nome.";
  const h = htmlLista(itens, {indice: estado.indice, marcadas: estado.escolhidas.length, vazio, kage: kageDe(estado.chave)});
  if (h !== estado.listaHtml || lista.classList.contains("hidden")) { lista.innerHTML = h; estado.listaHtml = h; }
  lista.classList.remove("hidden");
  if (campo) {
    campo.setAttribute("aria-expanded", "true"); campo.setAttribute("aria-controls", lista.id || "dArrobaLista");
    if (estado.indice >= 0) campo.setAttribute("aria-activedescendant", `arOp${estado.indice}`); else campo.removeAttribute("aria-activedescendant");
  }
  const b = el("botao");
  if (b) b.setAttribute("aria-expanded", "true");
  acertarAltura(lista);
  const sel = lista.querySelector && lista.querySelector(".ar-item.sel");
  if (sel && fn(sel.scrollIntoView)) sel.scrollIntoView({block: "nearest"});
  marcarRola(lista);
  if (!estado.aberta) { estado.aberta = true; ajustar(); }
}
// 07/12 (a conferência final, tela 11: a 4ª sessão cortada na borda de baixo, sem nada dizer que a lista rola): com mais
// sessões do que cabem no teto (38vh), a altura fecha com o item seguinte pela METADE (o pedaço à mostra diz "tem mais") e,
// enquanto falta rolar, o fim esmaece (.ar-rola); no fim da lista, o esmaecido sai e o último item fica inteiro.
function acertarAltura(lista) {
  if (!lista || !lista.style || !fn(lista.querySelectorAll)) return;
  lista.style.maxHeight = "";
  const teto = lista.clientHeight, itens = [...lista.querySelectorAll(".ar-item")];
  if (!teto || lista.scrollHeight <= teto + 1 || !itens.length) return;
  let k = itens.findIndex(it => it.offsetTop + it.offsetHeight > teto);
  if (k < 0) return;
  if (k > 0 && itens[k].offsetTop >= teto - 12) k -= 1;   // a borda do teto caiu entre dois itens: a metade é do de cima
  const corte = Math.round(itens[k].offsetTop + itens[k].offsetHeight * 0.5);
  if (corte > 48 && corte < teto) lista.style.maxHeight = (corte + 2 * (lista.clientTop || 0)) + "px";
}
function marcarRola(lista) {
  if (!lista || !lista.classList) return;
  lista.classList.toggle("ar-rola", lista.scrollHeight - lista.scrollTop - lista.clientHeight > 2);
}
function fechar() {
  const lista = el("lista"), campo = el("campo"), b = el("botao");
  const estava = estado.aberta;
  estado.aberta = false; estado.ancora = -1; estado.filtro = ""; estado.indice = 0;
  if (lista && !lista.classList.contains("hidden")) {
    lista.classList.add("hidden"); lista.classList.remove("ar-rola"); lista.innerHTML = ""; estado.listaHtml = "";
    if (lista.style) lista.style.maxHeight = "";
  }
  if (campo) { campo.removeAttribute("aria-expanded"); campo.removeAttribute("aria-controls"); campo.removeAttribute("aria-activedescendant"); }
  if (b) b.setAttribute("aria-expanded", "false");
  if (estava) ajustar();
}
// "@" no começo ou depois de espaço, até o cursor: abre (ou filtra); sem ela, fecha
function olhar() {
  const campo = el("campo");
  if (!campo || !estado.chave || estado.loteOn) { if (estado.aberta) fechar(); return; }
  const q = consulta(campo.value, campo.selectionStart);
  if (!q) { if (estado.aberta) fechar(); return; }
  if (!estado.aberta || q.filtro !== estado.filtro) estado.indice = 0;
  estado.ancora = q.ancora; estado.filtro = q.filtro;
  pintarLista();
}
function escolher(it) {
  const campo = el("campo");
  if (!it) return;
  if (it.apagada) {
    const msg = it.motivo || "não entrega daqui: responda no PC";
    if (estado.avisoApagada && estado.avisoApagada !== msg) tirarAvisoApagada();
    estado.avisoApagada = msg;
    avisar(msg, {erro: true});
    return;
  }
  if (estado.escolhidas.length >= MAX) { avisar(`Marque até ${MAX} ninjas por vez.`, {erro: true}); return; }
  tirarAvisoApagada();
  if (campo && estado.ancora >= 0) {   // tira o "@consulta" do texto
    const v = campo.value, c = campo.selectionStart == null ? v.length : campo.selectionStart;
    const antes = v.slice(0, estado.ancora);
    let depois = v.slice(Math.max(c, estado.ancora));
    if (antes.endsWith(" ") && depois.startsWith(" ")) depois = depois.slice(1);
    campo.value = antes + depois;
    if (fn(campo.setSelectionRange)) campo.setSelectionRange(antes.length, antes.length);
  }
  if (!estado.escolhidas.some(e => e.chave.toLowerCase() === it.chave.toLowerCase()))
    estado.escolhidas.push({pc: it.pc, id: it.id, chave: it.chave, nome: it.nome, base: it.base, titulo: it.titulo,
      ...(it.ver ? {ver: it.ver, personagem: it.personagem} : {})});   // personagens 08/12: o "ver" e o rosto, só para ler
  fechar(); pintarChips();
  if (campo) {
    if (fn(campo.focus)) campo.focus();
    if (fn(campo.dispatchEvent) && typeof Event === "function") campo.dispatchEvent(new Event("input", {bubbles: true}));
  }
}
function tirar(chave) {
  tirarAvisoApagada();
  estado.escolhidas = estado.escolhidas.filter(e => e.chave.toLowerCase() !== txt(chave).toLowerCase());
  pintarChips();
  const campo = el("campo");
  if (campo && fn(campo.focus)) campo.focus();
}
// os chips, o botão aceso, o Lote e o ✨ escondidos com chips (com @ a mensagem vai como foi escrita), o placeholder
function pintarChips() {
  const chips = el("chips"), b = el("botao"), campo = el("campo"), d = el("doc");
  const n = estado.escolhidas.length;
  if (chips) {
    const h = htmlChips(estado.escolhidas, {kage: kageDe(estado.chave)});
    if (h !== estado.chipsHtml) { chips.innerHTML = h; estado.chipsHtml = h; }
    chips.classList.toggle("hidden", !n);
  }
  if (b) b.classList.toggle("ligado", n > 0);
  if (d && fn(d.getElementById)) for (const id of ["dLote", "melhorar"]) { const x = d.getElementById(id); if (x) x.classList.toggle("ar-some", n > 0); }
  if (campo) {
    const caixa = fn(campo.closest) ? campo.closest(".caixa") : null;
    if (caixa) caixa.classList.toggle("ar-on", n > 0);
  }
  aplicarPh();
  ajustar();
}
// o placeholder com chips (o desenharLote reescreve "Mensagem" a cada volta: o lote() o põe de novo)
function aplicarPh() {
  const campo = el("campo"), n = estado.escolhidas.length;
  if (!campo) return;
  const kage = kageDe(estado.chave);   // 19/12: o Kage da central aberta
  if (n) { campo.placeholder = n > 1 ? `Fale com o ${kage} e com os ninjas marcados…` : `Fale com o ${kage} e com ${estado.escolhidas[0].nome}…`; estado.mudouPh = true; }
  else if (estado.mudouPh) { if (!estado.loteOn) campo.placeholder = "Mensagem"; estado.mudouPh = false; }
}
function mostrarBotao() {
  const b = el("botao"), ver = !!estado.chave && !estado.loteOn;
  if (b && estado.botao !== ver) { b.classList.toggle("hidden", !ver); estado.botao = ver; }
}
// A conversa aberta é a central? ("pc|id" ou ""). Trocar de conversa apaga os chips (eles são da conversa).
function naCentral(chave) {
  chave = txt(chave);
  if (chave.toLowerCase() !== estado.chave.toLowerCase()) {
    tirarAvisoApagada();
    estado.chave = chave; estado.escolhidas = []; fechar(); pintarChips();
  }
  mostrarBotao();
  if (estado.aberta) pintarLista();   // o estado das sessões muda a cada volta
}
// O Lote ligado (desenharLote): o @ some e a lista fecha. Chamado a cada desenharLote, que reescreve o placeholder.
function lote(ligado) {
  estado.loteOn = !!ligado;
  if (estado.loteOn && estado.aberta) fechar();
  mostrarBotao();
  if (estado.escolhidas.length && !estado.loteOn) aplicarPh();
}
const quantas = () => (estado.chave ? estado.escolhidas.length : 0);
const ids = () => estado.escolhidas.map(e => e.id);
function depois() { tirarAvisoApagada(); estado.escolhidas = []; fechar(); pintarChips(); }

// O envio das cópias: um cel_pedir por sessão, com o id já gerado (repetir com o mesmo id não duplica no banco)
function mandarCopia(reg, item) {
  const c = ctxTela;
  if (!c || !fn(c.rpc) || estado.emVoo.has(item.pedido)) return Promise.resolve(false);
  const pedido = item.pedido;
  estado.emVoo.add(pedido);
  const args = {pc: item.pc, sessao: item.sid, titulo: cortar(item.titulo || item.nome, 200), texto: copiaDe(item, reg), direto: true, id: pedido};
  return Promise.resolve().then(() => c.rpc("cel_pedir", args)).then(id => {
    if (item.pedido !== pedido) return false;   // o "Tentar de novo" trocou o pedido no meio
    if (item.cancelado) {   // o "Não mandar" no meio do envio: o banco gravou agora; para de novo (em segundo plano)
      Promise.resolve().then(() => c.rpc("cel_cancelar", {id: pedido})).catch(() => {});
      return false;
    }
    Object.assign(item, {enviado: true, rede: false, estado: "enviado", motivo: "", duvida: false, enviado_em: seg(agoraTela())});
    if (fn(c.acompanhar)) c.acompanhar(txt(id) || pedido);
    return true;
  }, e => {
    if (item.pedido !== pedido || item.cancelado) return false;
    if (ehRede(e)) { Object.assign(item, {rede: true, estado: "mandando"}); item.tentativasRede = num(item.tentativasRede) + 1; agendar(); }
    else Object.assign(item, {estado: "falhou", rede: false, motivo: `não saiu do celular: ${cortar((e && e.message) || e || "erro", 140)}`});
    return false;
  }).then(ok => { estado.emVoo.delete(pedido); salvar(); redesenhar(); return ok; });
}
// Encaminha a pergunta preparada: grava o registro, manda as cópias e apaga os chips. Devolve o registro (ou null).
function encaminhar(prep) {
  if (!objeto(prep) || !prep.ok || !Array.isArray(prep.envios) || !prep.envios.length) return null;
  const hex = novoIdPadrao().replace(/-/g, "").slice(0, 8);
  const reg = {id: `ar-${hex}`, conversa: txt(prep.conversa), criado: num(prep.criado) || seg(agoraTela()), hora: txt(prep.hora),
    texto: txt(prep.texto), marca: txt(prep.marca), trecho: trechoDe(prep.texto), imagens: num(prep.imagens),
    para: prep.envios.map(e => ({pc: e.pc, sid: e.sid, nome: e.nome, base: e.base || e.nome, titulo: e.titulo || "", apelido: e.apelido,
      pedido: e.id, tentativa: 1, estado: "mandando", motivo: "", enviado: false, rede: false, desde: num(prep.criado) || seg(agoraTela()),
      enviado_em: 0, resposta: null, visto_em: num(prep.criado), sumiu_em: 0}))};
  estado.regs.push(reg);
  salvar();
  for (const item of reg.para) mandarCopia(reg, item);
  depois();
  redesenhar();
  return reg;
}
// A idade da cópia (s): pelo item (o "Tentar de novo" renova o desde; o criado do registro fica velho)
const idadeDe = (reg, item, agoraS) => agoraS - (num(item.desde) || num(reg && reg.criado));
function pedidosTela() { try { return ctxTela && fn(ctxTela.pedidos) ? ctxTela.pedidos() || [] : []; } catch (e) { return []; } }
const pedidoTela = id => pedidosTela().find(x => objeto(x) && txt(x.id).toLowerCase() === txt(id).toLowerCase()) || null;
// As cópias que ficaram sem internet saem de novo, com o MESMO id. Devolve quantas tentou.
// 07/12 (o cético das ações, A1 e A2): com mais de 12 h sem sair, nada sai sozinho: se o banco já tem o pedido (o tempo
// esgotado de 15 s conta como rede e o banco pode ter gravado), ela saiu; senão, "não saiu" com o "Tentar de novo". Na
// abertura do app (inicio), entram também as interrompidas no meio do envio (o app fechado ou recarregado antes da
// resposta: "mandando" sem rede e sem envio em voo): saem de novo com o MESMO id (o banco não duplica).
function tique(inicio = false) {
  let n = 0, mudou = false;
  const agoraS = seg(agoraTela());
  for (const reg of estado.regs) for (const item of reg.para) {
    if (item.enviado || item.cancelado || item.estado === "falhou" || estado.emVoo.has(item.pedido)) continue;
    if (!item.rede && !inicio) continue;   // mandando agora: quem manda (o encaminhar, o refazer) cuida
    if (idadeDe(reg, item, agoraS) > VELHA_S) {
      if (pedidoTela(item.pedido)) Object.assign(item, {enviado: true, rede: false, estado: "enviado", motivo: "", enviado_em: agoraS});
      else Object.assign(item, {estado: "falhou", rede: false, duvida: true, motivo: item.rede ? MOTIVO_VELHA_REDE : MOTIVO_VELHA_DUVIDA});
      delete item._ui;
      mudou = true;
      continue;
    }
    n++; mandarCopia(reg, item);
  }
  if (mudou) { salvar(); redesenhar(); }
  return n;
}
function agendar() {
  if (estado.timer || typeof setTimeout !== "function") return;
  const agoraS = seg(agoraTela());
  const falta = estado.regs.some(r => r.para.some(i => !i.enviado && !i.cancelado && i.rede && i.estado !== "falhou"
    && num(i.tentativasRede) < TENTA_REDE_MAX && idadeDe(r, i, agoraS) <= VELHA_S));
  if (!falta) return;
  estado.timer = setTimeout(() => { estado.timer = null; tique(); }, TENTA_REDE_MS);
}
const acharItem = (recId, sid) => {
  const reg = estado.regs.find(r => r.id === recId);
  return {reg, item: reg && reg.para.find(i => txt(i.sid).toLowerCase() === txt(sid).toLowerCase())};
};
// "Tentar de novo" (só nas perguntas feitas daqui): um pedido novo, só para aquela sessão.
// 07/12 (o cético das ações, A3): o pedido anterior que ainda está na fila do PC é cancelado ANTES (senão a sessão recebe
// a mesma cópia duas vezes quando volta); o que o PC já está entregando, ou já entregou, não ganha outro.
function refazer(recId, sid) {
  const {reg, item} = acharItem(recId, sid);
  if (!item) { avisar("Essa pergunta já saiu do registro do celular: mande de novo.", {erro: true}); return false; }
  const antigo = item.pedido, p = pedidoTela(antigo), e = p ? txt(p.estado) : "";
  if (e === "enviando" || (e === "entregue" && !/^Isso ainda não dá/.test(txt(p.resposta)))) {
    avisar("O PC ainda está entregando (ou já entregou) a anterior: confira no PC", {erro: true});
    redesenhar();
    return false;
  }
  const seguir = () => {
    if (item.pedido !== antigo) return false;   // outro toque já refez
    Object.assign(item, {pedido: novoIdPadrao(), tentativa: num(item.tentativa) + 1, estado: "mandando", motivo: "", enviado: false,
      rede: false, tentativasRede: 0, resposta: null, sumiu_em: 0, desde: seg(agoraTela()), enviado_em: 0, cancelado: false, duvida: false});
    delete item._ui;
    salvar();
    mandarCopia(reg, item);
    redesenhar();
    avisar("Mandando de novo para o ninja", {ok: true});
    return true;
  };
  if (NA_FILA_DO_PC.includes(e) && ctxTela && fn(ctxTela.rpc)) {
    Promise.resolve().then(() => ctxTela.rpc("cel_cancelar", {id: antigo})).then(ok => {
      if (ok === true) return seguir();
      avisar("A anterior não parou no PC: confira lá antes de mandar de novo", {erro: true});
      redesenhar();
      return false;
    }, err => {
      avisar(ehRede(err) ? "Sem internet: tente de novo quando a rede voltar" : `Não consegui parar a anterior: ${cortar((err && err.message) || err || "erro", 140)}`, {erro: true});
      redesenhar();
      return false;
    });
    return true;
  }
  return seguir();
}
// "Não mandar" (07/12, o cético das ações, A1): a cópia que ainda não saiu do celular não sai mais. Fica como "não
// entrou" (com o "Tentar de novo", se o Arthur mudar de ideia) e o pedido, se o banco já tiver gravado (o tempo esgotado
// conta como rede), é cancelado em segundo plano (o cel_cancelar devolve false no que já andou, sem efeito ruim).
function cancelar(recId, sid) {
  const {item} = acharItem(recId, sid);
  if (!item || item.enviado || item.cancelado || item.estado === "falhou") { redesenhar(); return false; }
  Object.assign(item, {cancelado: true, rede: false, estado: "falhou", motivo: MOTIVO_CANCELADA});
  delete item._ui;
  salvar();
  redesenhar();
  const c = ctxTela, pedido = item.pedido;
  if (c && fn(c.rpc)) Promise.resolve().then(() => c.rpc("cel_cancelar", {id: pedido})).catch(() => {});
  avisar("A cópia não vai mais para o ninja", {ok: true});
  return true;
}
function abrirSessao(chave, nome) {
  const ch = txt(chave), i = ch.indexOf("|");
  const s = i >= 0 ? acharSessao(sessoesTela(), ch.slice(0, i), ch.slice(i + 1)) : null;
  if (s && ctxTela && fn(ctxTela.abrir)) { ctxTela.abrir(s.pc, s.id); return true; }
  avisar(`O ninja "${nome || "?"}" não está aberto agora.`, {erro: true});
  return false;
}

// os toques e as teclas
function tocarMsgs(e) {
  const alvo = e.target && fn(e.target.closest) ? e.target.closest("[data-ar-refazer],[data-ar-cancelar],[data-ar-mais],[data-ar-abrir]") : null;
  if (!alvo || !ctxTela) return;
  e.preventDefault(); e.stopPropagation();   // não é toque no balão nem na citação
  if (fn(ctxTela.arrastouHa) && ctxTela.arrastouHa() < 350) return;   // o fim de um arrasto não é toque
  const d = alvo.dataset || {};
  if (d.arRefazer) {
    const k = d.arRefazer.lastIndexOf("|");
    alvo.disabled = true;
    refazer(d.arRefazer.slice(0, k), d.arRefazer.slice(k + 1));
  } else if (d.arCancelar) {
    const k = d.arCancelar.lastIndexOf("|");
    alvo.disabled = true;
    cancelar(d.arCancelar.slice(0, k), d.arCancelar.slice(k + 1));
  } else if (d.arMais) {
    if (estado.ver.has(d.arMais)) estado.ver.delete(d.arMais); else estado.ver.add(d.arMais);
    redesenhar();
  } else abrirSessao(d.arAbrir, d.arNome);
}
function tocarLista(e) {
  const b = e.target && fn(e.target.closest) ? e.target.closest("[data-ar-escolher]") : null;
  if (!b) return;
  e.preventDefault();
  const it = itensTela().find(x => x.chave === b.dataset.arEscolher);
  if (it) escolher(it); else { avisar("Esse ninja saiu da lista agora.", {erro: true}); pintarLista(); }
}
function tocarChips(e) {
  const b = e.target && fn(e.target.closest) ? e.target.closest("[data-ar-tirar]") : null;
  if (b) { e.preventDefault(); tirar(b.dataset.arTirar); }
}
function tocarBotao() {
  const campo = el("campo");
  if (!campo || !estado.chave || estado.loteOn) return;
  if (fn(campo.focus)) campo.focus();
  if (estado.aberta) { fechar(); return; }
  const v = campo.value, c = campo.selectionStart == null ? v.length : campo.selectionStart, f = campo.selectionEnd == null ? c : campo.selectionEnd;
  const pre = c > 0 && !/\s/.test(v[c - 1]) ? " " : "";
  campo.value = v.slice(0, c) + pre + "@" + v.slice(f);
  const p = c + pre.length + 1;
  if (fn(campo.setSelectionRange)) campo.setSelectionRange(p, p);
  if (fn(campo.dispatchEvent) && typeof Event === "function") campo.dispatchEvent(new Event("input", {bubbles: true}));
  olhar();
}
// com a lista aberta, as setas, Enter, Tab e Esc são dela (na captura, antes de qualquer tecla da página)
function tecla(e) {
  const campo = el("campo");
  if (!campo || e.target !== campo) return;
  if (estado.aberta) {
    const n = livres().length;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault(); e.stopPropagation();
      // 19/12: as setas pulam as que não recebem daqui (o realce é só de quem recebe)
      if (n) { const desce = e.key === "ArrowDown"; estado.indice = quemRecebe(livres(), estado.indice + (desce ? 1 : -1), desce ? 1 : -1); pintarLista(); }
      return;
    }
    if ((e.key === "Enter" || e.key === "Tab") && !e.isComposing && !e.shiftKey) {
      e.preventDefault(); e.stopPropagation();
      const it = livres()[estado.indice];
      if (it) escolher(it); else fechar();
      return;
    }
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fechar(); return; }
  }
  if (e.key === "Backspace" && estado.escolhidas.length && campo.selectionStart === 0 && campo.selectionEnd === 0) {
    e.preventDefault(); estado.escolhidas.pop(); pintarChips();
  }
}
const segurarFoco = e => e.preventDefault();   // o toque na lista, nos chips e no @ não tira o teclado do iPhone

const CSS = `
/* O @ no chat do Hokage (arroba.js): o botão ao lado do Lote, a lista das sessões, os chips "Para", o "Para @…" no balão
   do Arthur e as respostas de cada sessão (a faixa do balão dela e o bloco "Respostas à pergunta de HH:MM"). Port de
   konoha-local/web/arroba.css:1-80 nas cores escuras do app (o ouro no lugar da folha e do ocre; --tag-* da página nos
   selos). --h é o matiz do par rostinho/cor da sessão (o do grupo.js). Toques de 44 px (36 px à vista + o ::after). */
.bt-arroba{position:relative;flex:none;width:36px;height:36px;margin:2px 4px 2px 0;padding:0;border-radius:50%;border:1px solid var(--stroke-2);
  background:var(--glass);color:var(--muted);font-size:17px;font-weight:700;line-height:1;display:grid;place-items:center;-webkit-tap-highlight-color:transparent}
.bt-arroba::after{content:"";position:absolute;inset:-4px}
.bt-arroba.ligado,.bt-arroba[aria-expanded="true"]{background:rgba(226,184,74,.16);border-color:var(--gold);color:var(--gold-2)}
.bt-arroba:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
/* 07/12 (o cético da etapa 2): o Lote e o @ com folga entre eles (8 px: as áreas de 44 px de toque, o ::after de 4 px de
   cada um, não se cobrem) e o Lote afastado do clipe (4 px: o ::after dele encosta, não cobre) */
.caixa .bt-lote-chip{margin-left:4px;margin-right:4px}   /* 07/12: o texto não cola no ícone do Lote quando o @ sai */
.caixa .bt-lote-chip+.bt-arroba{margin-left:4px}   /* os 4 do Lote + estes 4: os mesmos 8 px entre os dois */
#dLote.ar-some,#melhorar.ar-some{display:none!important}
.caixa.ar-on{border-color:rgba(226,184,74,.55)}
/* a lista, no fluxo, em cima da caixa (o teclado do iPhone não a cobre) */
.ar-lista{position:relative;margin:0 0 8px;padding:6px;border-radius:14px;background:#13254A;border:1px solid var(--stroke-2);box-shadow:0 8px 24px rgba(0,0,0,.45);
  max-height:38vh;overflow-y:auto;overscroll-behavior:contain;animation:ar-sobe .16s ease-out}
/* 07/12 (a conferência final, tela 11): a lista que rola mostra que rola: o item seguinte pela metade (a altura, no
   acertarAltura) e o fim esmaecido enquanto falta rolar (sai no fim, com o último item inteiro) */
.ar-lista.ar-rola::after{content:"";position:sticky;bottom:-6px;display:block;height:34px;margin:-34px -6px -6px;border-radius:0 0 13px 13px;
  background:linear-gradient(rgba(19,37,74,0),rgba(19,37,74,.92) 70%,#13254A);pointer-events:none}
/* 07/12 (a conferência final, tela 11: o Lote e o @ tomavam ~45% da caixa a 390 e a frase curta ia para 2 linhas): o Lote é
   um ícone; com a lista do @ aberta, ele sai (os dois não andam juntos); e o @ sai quando a frase não cabe com ele na
   caixa (a "@" digitada abre a mesma lista; com sessão marcada ele fica aceso). Quem decide é o ajustarCaixa da página. */
.caixa.ar-listando .bt-lote-chip{display:none}
.caixa.ar-escrevendo .bt-arroba{display:none}
@keyframes ar-sobe{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.ar-cab{display:flex;justify-content:space-between;align-items:baseline;gap:8px;padding:2px 6px 6px;font-size:12.5px;color:#B7C2D9}
.ar-cab b{color:var(--ink);font-size:14px;font-weight:650}
.ar-item{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;margin:0;padding:6px 8px;border:0;border-radius:10px;background:none;
  color:var(--ink);text-align:left;font:inherit;-webkit-tap-highlight-color:transparent}
.ar-item+.ar-item{margin-top:2px}
.ar-item.sel{background:rgba(226,184,74,.12);box-shadow:inset 0 0 0 1.5px var(--gold)}
.ar-item:active{background:rgba(255,255,255,.08)}
.ar-corpo{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.25}
.ar-nome{font-weight:650;font-size:14.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ar-ass{font-size:12.5px;font-weight:500;color:#B7C2D9}   /* 18/12: o assunto, menor, depois do personagem («Kankuro» · «360 altos») */
.ar-est{font-size:12.5px;color:#B7C2D9;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ar-ponto{flex:none;width:9px;height:9px;border-radius:50%;background:#6B7A99}
.ar-item[data-estado="trabalhando"] .ar-ponto{background:var(--green)}
.ar-item[data-estado="esperando"] .ar-ponto{background:var(--gold)}
.ar-item.apagada .ar-nome{color:#B7C2D9;font-weight:600}
.ar-item.apagada .ar-rosto{filter:grayscale(1);opacity:.55}
.ar-tag{flex:none;font-size:11.5px;color:#B7C2D9;border:1px solid var(--stroke-2);border-radius:999px;padding:1px 7px;white-space:nowrap}
/* 07/12 (o cético do pedido, F7): o porquê da que só recebe no PC em até duas linhas, inteiro (antes cortado no "respon…") */
.ar-item.apagada .ar-est{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.ar-vazio{padding:10px 8px;font-size:14px;color:#B7C2D9}
.ar-dica{display:none;padding:4px 8px 0;font-size:12px;color:#B7C2D9}
@media (hover:hover) and (pointer:fine){.ar-dica{display:block}}
/* o rostinho de ninja (o mesmo do balão da sessão) */
.ar-rosto{--aro:hsl(var(--h,210) 45% 58%);flex:none;width:32px;height:32px;border-radius:50%;overflow:hidden;background:#1E2C4D;
  box-shadow:0 0 0 2px var(--aro);display:grid;place-items:center}
.ar-rosto img{width:100%;height:100%;display:block;object-fit:cover}
.ar-rosto.mini{width:18px;height:18px;box-shadow:0 0 0 1.5px var(--aro)}
.ar-letra{font-style:normal;font-weight:700;font-size:13px;color:hsl(var(--h,210) 62% 76%)}
/* os chips em cima da caixa */
.ar-chips{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:0 0 8px;font-size:13.5px}
.ar-rot{font-size:11.5px;font-weight:700;color:#B7C2D9;text-transform:uppercase;letter-spacing:.05em}
.ar-chip{--bolha:hsl(var(--h,210) 24% 22%);--nome:hsl(var(--h,210) 62% 76%);display:inline-flex;align-items:center;gap:6px;min-width:0;max-width:100%;
  padding:0 0 0 4px;border-radius:999px;background:var(--bolha);color:var(--nome);font-weight:650;border:1px solid hsl(var(--h,210) 40% 45% / .45)}
.ar-chip .ar-n{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:15rem}
.ar-x{position:relative;flex:none;width:36px;height:36px;margin:0;padding:0;border:0;border-radius:50%;background:none;color:inherit;font-size:19px;line-height:1;
  display:grid;place-items:center;-webkit-tap-highlight-color:transparent}
.ar-x::after{content:"";position:absolute;inset:-4px}
.ar-x:active{background:rgba(255,255,255,.1)}
.ar-ajuda{flex-basis:100%;font-size:12.5px;color:#B7C2D9}
/* o "Para @…" no balão do Arthur */
.ar-para{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;margin:6px 0 2px;font-size:12.5px;color:#D5D7CC}
.ar-para-rot{font-weight:650}
.ar-chip.mini{padding:2px 9px 2px 3px;font-size:12.5px;border:0;gap:5px}
.ar-nota-pc{flex-basis:100%;font-size:12px;line-height:1.35;color:#D5D7CC;margin-top:2px}
/* o andamento: a faixa no topo do balão da sessão, os selos e o "não entrou" */
.ar-faixa{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;margin:2px 0 6px}
.ar-selo{display:inline-block;flex:none;font-size:12px;font-weight:650;padding:2px 9px;border-radius:999px;white-space:nowrap;background:var(--tag-anda-f);color:var(--tag-anda)}
.ar-selo[data-estado="respondeu"]{background:var(--tag-ok-f);color:var(--tag-ok)}
.ar-selo[data-estado="na fila"]{background:var(--tag-espera-f);color:var(--tag-espera)}
.ar-selo[data-estado="falhou"]{background:var(--tag-erro-f);color:var(--tag-erro)}
.ar-motivo{font-size:12.5px;color:#B7C2D9}
.ar-pontos{display:inline-block;flex:none;width:22px;height:6px;background:radial-gradient(circle,#B7C2D9 45%,transparent 50%) 0 0/7px 6px repeat-x;
  animation:ar-pisca 1.2s ease-in-out infinite}
@keyframes ar-pisca{50%{opacity:.25}}
.ar-falha{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin:6px 0 2px;padding:8px 10px;border-radius:10px;background:rgba(255,90,79,.12);
  border:1px solid rgba(255,90,79,.35);font-size:13.5px}
.ar-falha .ar-motivo{color:#FFD2CD;font-size:13.5px}
.ar-nota{font-size:12.5px;color:#B7C2D9}
.ar-refaz{margin-left:auto;min-height:44px;min-width:44px;padding:0 14px;border:0;border-radius:999px;background:var(--gold);color:#241A02;font-weight:700;font-size:14px}
.ar-refaz:disabled{opacity:.6}
/* 07/12 (o cético das ações, A1): o "Não mandar" da cópia que ainda está no celular (44 px de toque) */
.ar-naomanda{flex:none;min-height:44px;min-width:44px;margin:0 0 0 auto;padding:0 14px;border:1px solid var(--stroke-2);border-radius:999px;
  background:rgba(255,255,255,.06);color:var(--ink);font:inherit;font-weight:650;font-size:13.5px}
.ar-card .ar-naomanda{align-self:flex-start;margin:2px 0 0}
.ar-naomanda:disabled{opacity:.6}
/* o bloco "Respostas à pergunta de HH:MM" (sem .linha-msg: o gesto do balão não o pega) */
.ar-bloco{position:relative;margin:8px 0 0;padding:10px 10px 6px 12px;border-radius:12px;background:rgba(11,30,63,.94);border:1px solid var(--stroke);
  border-left:4px solid var(--gold);box-shadow:0 2px 10px rgba(0,0,0,.35);min-width:0}
.ar-bloco-cab{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:2px 10px}
.ar-bloco-cab b{font-size:14.5px;color:var(--ink)}
.ar-cont{font-size:12.5px;color:#B7C2D9;font-variant-numeric:tabular-nums}
.ar-bloco .ar-pergunta{margin:6px 0 8px}
.ar-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr));gap:8px}
.ar-card{--bolha:hsl(var(--h,210) 24% 20%);--nome:hsl(var(--h,210) 62% 74%);min-width:0;display:flex;flex-direction:column;gap:4px;padding:4px 10px 8px;
  border-radius:10px;background:var(--bolha);box-shadow:inset 3px 0 0 hsl(var(--h,210) 45% 58%)}
.ar-card[data-estado="falhou"]{box-shadow:inset 3px 0 0 var(--coral)}
.ar-card-topo{display:flex;align-items:center;gap:6px;min-width:0}
.ar-abre{flex:none;width:44px;height:44px;margin:0 -4px 0 -8px;padding:0;border:0;background:none;display:grid;place-items:center;-webkit-tap-highlight-color:transparent}
.ar-abre:focus-visible{outline:2px solid var(--gold);outline-offset:-4px;border-radius:50%}
.ar-card-nome{flex:1;min-width:0;color:var(--nome);font-size:13.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ar-card-hora{flex:none;font-size:12px;color:#B7C2D9;font-variant-numeric:tabular-nums}
.ar-card-texto{font-size:14.5px;line-height:1.4;color:var(--ink);overflow-wrap:anywhere;white-space:normal}
.ar-card-texto.curto{max-height:8.5em;overflow:hidden;-webkit-mask-image:linear-gradient(#000 70%,transparent);mask-image:linear-gradient(#000 70%,transparent)}
.ar-card-espera{font-size:13.5px;color:#B7C2D9;font-style:italic}
.ar-card .mais{align-self:flex-start;min-height:36px;min-width:72px;margin:0;padding:6px 0;border:0;background:none;color:var(--gold);font-size:14px;font-weight:650;text-align:left}
.ar-bloco > .hora{float:none;display:block;text-align:right;font-size:11.5px;color:#B7C2D9;margin:4px 0 0}
@media (prefers-reduced-motion:reduce){.ar-lista,.ar-pontos{animation:none!important}.bt-arroba,.ar-item,.ar-x,.ar-abre{transition:none!important}}
`;

// O <style id="estiloArroba"> no <head>, uma vez (no Node, sem document, não faz nada).
function instalarCss(d) {
  d = d || (typeof document !== "undefined" ? document : null);
  if (!d || !d.head || !fn(d.createElement) || d.getElementById("estiloArroba")) return;
  const s = d.createElement("style");
  s.id = "estiloArroba";
  s.textContent = CSS;
  d.head.appendChild(s);
}
const ouvir = (alvo, ev, f, opc) => { if (alvo && fn(alvo.addEventListener)) alvo.addEventListener(ev, f, opc); };

// Liga a tela. ctx = {doc, campo, lista, chips, botao, msgs, sessoes(), aberta(), ehCentral(s), pedidos(), versaoDe(pc), rpc,
// acompanhar(id), store, avisar(msg, o), redesenhar(), abrir(pc, id), ajustar(), horaDe?, agora?, arrastouHa?}
function ligar(c = {}) {
  ctxTela = c || {};
  instalarCss(ctxTela.doc);
  estado.regs = podar(lerRegistros(ctxTela.store), agoraTela());
  estado.salvo = JSON.stringify(estado.regs, semInternos);
  const {campo, lista, chips, botao, msgs, doc} = ctxTela;
  if (campo && !ligados.has(campo)) {
    ligados.add(campo);
    ouvir(campo, "input", olhar);
    ouvir(campo, "click", olhar);
    ouvir(campo, "keyup", e => { if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) olhar(); });
    ouvir(campo, "blur", () => setTimeout(() => {
      const ativo = doc && doc.activeElement;
      if (estado.aberta && ativo !== campo && !(lista && fn(lista.contains) && lista.contains(ativo))) fechar();
    }, 200));
  }
  if (doc && !ligados.has(doc)) { ligados.add(doc); ouvir(doc, "keydown", tecla, true); }
  if (lista && !ligados.has(lista)) {
    ligados.add(lista); ouvir(lista, "mousedown", segurarFoco); ouvir(lista, "click", tocarLista);
    ouvir(lista, "scroll", () => marcarRola(lista));   // 07/12: o esmaecido de baixo sai no fim da lista
  }
  if (chips && !ligados.has(chips)) { ligados.add(chips); ouvir(chips, "mousedown", segurarFoco); ouvir(chips, "click", tocarChips); }
  if (botao && !ligados.has(botao)) {
    ligados.add(botao);
    ouvir(botao, "mousedown", segurarFoco);
    ouvir(botao, "click", e => { e.preventDefault(); tocarBotao(); });
    estado.botao = null; mostrarBotao();
  }
  if (msgs && !ligados.has(msgs)) { ligados.add(msgs); ouvir(msgs, "click", tocarMsgs, true); }
  const win = typeof window !== "undefined" ? window : null;
  if (win && !ligados.has(win)) { ligados.add(win); ouvir(win, "online", () => tique()); }
  tique(true);   // as que ficaram sem internet (ou interrompidas no meio do envio) na última vez que o app estava aberto
}

const Arroba = {MAX, CHAVE, MARCA_FIM, AGENTE_VIVO, NOTA_PC, ROTULO_ESTADO, apelido, montarMarca, tirarMarca, textoDaCopia, consulta,
  semAcento, pessoal, marcaveis, livresDe, htmlLista, htmlChips, preparar, estadoDaSessao, entregaNaConversa, atualizar, injetar,
  kageDe, daKumo, quemRecebe, falhaHtml,   // 19/12 (os prints da Kumo)
  linha, enfeitar, paraReacoes, podar, lerRegistros, CSS, instalarCss, ligar, naCentral, lote, quantas, ids, depois, encaminhar,
  tique, refazer, cancelar, esc, tirarAvisoApagada, VELHA_S, MOTIVO_VELHA_REDE, MOTIVO_VELHA_DUVIDA, MOTIVO_CANCELADA,
  emVoo: () => estado.emVoo.size,   // 07/12 (A2): a recarga da versão nova espera a cópia em voo
  _estado: estado, _eventos: {tocarMsgs, tocarLista, tocarChips, tocarBotao, tecla, olhar},
  _zerar() {
    if (estado.timer && typeof clearTimeout === "function") clearTimeout(estado.timer);
    Object.assign(estado, {regs: [], chave: "", escolhidas: [], loteOn: false, aberta: false, indice: 0, ancora: -1, filtro: "",
      ver: new Set(), salvo: "", timer: null, emVoo: new Set(), listaHtml: "", chipsHtml: "", botao: null, mudouPh: false, avisoApagada: ""});
    ctxTela = null;
  }};
if (typeof module !== "undefined" && module.exports) module.exports = Arroba;
else raiz.Arroba = Arroba;
})(typeof window !== "undefined" ? window : globalThis);
