// Seaninho no celular: o seletor dos Kages no Chat (18/12/2026, pedido do Arthur às 13h0x, pela central-nova-1155: «No
// Seaninho celular, na aba chat. Coloque para eu escolher entre as 3 opções Hokage, kazekage e Raikage»; contrato
// C:/dev/_scratch/raio-no-chat-1812/CONTRATO-seletor-kages.md, passo A1).
//   - Uma faixa logo abaixo do cabeçalho da conversa de uma central (o #dKages do #detalhe) e no alto do «Chat vazio» do
//     NavOrq (o #tabChat): «Hokage · Konoha», «Kazekage · Suna», «Raikage · Kumo», cada um com o rosto (o Naruto e o Gaara
//     pelas funções do personagens.js; o ⚡ no Raikage, como o kages.js), o ponto do estado (cinza = fora, com o porquê no
//     title) e o selo de não lidas (o NavOrq.naoLidas, com a última fala vista de cada Kage).
//   - Nada novo no agente nem no banco: o Kage de cada PC é o Kages.kageDoPc (a central do Pcs.centrais achada pelo
//     NavOrq.acharSessao, o que a página já calcula no kageInfo); o Raikage é o Kages.estadoVps da máquina da VPS.
//   - Tocar num Kage guarda a escolha no aparelho (seaninho.chat.kage) e a página abre a central daquele PC (ou o Chat vazio
//     dele); o Raikage abre no Chat a conversa da fila da VPS (passo A2, abaixo).
//   - Sem escolha guardada, vale a principal de hoje (o hokageDe da página).
//   - Passo A2: a «conversa» do Raikage é a fila da VPS. Cada tarefa mandada deste celular (o pedido maquina/enviar, na
//     lista de pedidos da página) e as tarefas que o bloco maquina traz viram um par de balões: o texto à direita; o estado
//     e o resumo da VPS à esquerda, com a hora. A caixa manda pela ação maquina/enviar do maquinas.js, como o «Falar com o
//     Raikage» do kages.js (o Kages.pedidoKumo), com o «Recado (rápido)» / «Tarefa completa (Opus, máximo)» guardado no
//     aparelho; o recibo pelo Maquinas.lerPedido. Com a VPS pedindo o login, a caixa fica apagada com a frase e o «Abrir o
//     login» do cartão da máquina (só o do Tailscale, nunca aberto sozinho) ou «conecte pelo Konoha (🔌)». Nada vai direto à VPS daqui.
// As contas e o HTML rodam no Node (test_kages_chat.cjs); o DOM só no ligar. Todo texto de fora entra por esc().
(function (raiz) {
"use strict";

const ORDEM = ["konoha", "suna", "kumo"];
const NOMES = {konoha: {titulo: "Hokage", vila: "Konoha"}, suna: {titulo: "Kazekage", vila: "Suna"}, kumo: {titulo: "Raikage", vila: "Kumo"}};
const CHAVE = "seaninho.chat.kage";                       // a escolha: "konoha", "suna" ou "kumo"
const CHAVE_VISTO = v => `seaninho.chat.kage.visto.${v}`;  // {id, t, sessao}: a última fala vista na central daquele Kage
const CHAVE_VISTO_CHAT = "seaninho.chat.visto";           // a do NavOrq (a central do Chat): vale quando é a mesma sessão
const TETO = 99;
const ESTADO_TX = {trabalhando: "trabalhando", esperando: "espera você", ociosa: "parado", parada: "parado"};
const TX = {
  desligado: pc => `${pc} desligado`,
  semPc: v => `o ${v} não está na lista`,
  semCentral: v => `sem central no ${v}`,
  fechada: v => `a central do ${v} não está entre as sessões abertas`,
  semVps: "a VPS não está na lista",
  vps: {login: "a VPS pede o seu login", fora: "a VPS está fora do ar", erro: "não deu para ler a VPS", sem_leitura: "sem leitura da VPS"},
  conectada: "conectada",
  grupo: "Escolher com quem falar",
  novas: n => (n === 1 ? "1 fala nova" : `${n} falas novas`),
  filaTitulo: "Raikage · fila da VPS",
  conversaVazia: "Nenhuma tarefa na fila ainda. Escreva abaixo: o recado ou a tarefa vai para a fila da VPS.",
  abrirLogin: "Abrir o login",
  conecteNoKonoha: "conecte pelo Konoha (🔌)",
  visto: h => `visto ${h}`,
  pelo: v => `pelo ${v}`,
  // A2: a conversa e a caixa do Raikage
  tag: {recado: "Recado", tarefa: "Tarefa completa", fila: "da fila"},
  tipos: {recado: "Recado (rápido)", tarefa: "Tarefa completa (Opus, máximo)"},
  tipo: "Tipo",
  caixa: "Mensagem ao Raikage",
  placeholder: "O que fazer, e como saber que ficou pronto.",
  enviar: "Enviar ao Raikage",
  enviando: "enviando…",
  semRede: "Sem internet: o pedido não sai do celular agora.",
  naoSaiu: "não saiu do celular",
  // 18/12 (o cético do A2): a rede caiu no meio do envio: o banco pode ter gravado o pedido. Nunca «não saiu» aqui
  talvezSaiu: "a resposta do banco não chegou: o pedido pode ter saído. Confira na conversa antes de mandar de novo (o texto está no balão acima)",
  demora: "sem novidade em 2 min; o pedido segue: acompanhe aqui na conversa",
  verTudo: "toque para ver tudo",
};
const TAREFA_ICONE = {"na-fila": "🕓", esperando: "🕓", rodando: "⏳", pronto: "✓", precisa: "❗", falhou: "✕", caiu: "✕", parada: "⏸"};
// o estado de cada tarefa da fila, como a pílula do cartão da máquina (maquinas.js), e a cor do balão
const TAREFA_TX = {"na-fila": "na fila", esperando: "esperando", rodando: "rodando", pronto: "pronto", precisa: "precisa de resposta",
  falhou: "falhou", caiu: "caiu", parada: "parada"};
const TAREFA_COR = {"na-fila": "esp", esperando: "esp", rodando: "anda", pronto: "ok", precisa: "esp", falhou: "erro", caiu: "erro", parada: "off"};
const CHAVE_TIPO = "seaninho.chat.kumo.tipo";            // o tipo do envio ao Raikage: "recado" (o padrão) ou "tarefa"
const CHAVE_RASCUNHO = "seaninho.chat.kumo.rascunho";    // o texto ainda não mandado ao Raikage
const CONVERSA_MAX = 30;                                 // os 30 pares mais novos
const LONGO = 400;                                       // o texto maior que isso aparece cortado (o toque abre)
const RECIBO_MS = 5000, RECIBO_ATE_MS = 120000;          // o recibo se relê a cada 5 s, até 2 min (o mesmo do kages.js)

const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]));
const obj = v => !!v && typeof v === "object" && !Array.isArray(v);
const arr = v => Array.isArray(v) ? v : [];
const txt = v => (v == null ? "" : String(v));
const pcCurto = pc => { const t = txt(pc).trim(); return t.length > 11 && t.includes("-") ? t.split("-")[0] : t; };
const chamar = (f, ...a) => { try { return typeof f === "function" ? f(...a) : undefined; } catch (e) { return undefined; } };
const msDe = iso => { const t = Date.parse(txt(iso)); return Number.isFinite(t) ? t : 0; };
const letras = s => [...txt(s)].length;

// Os módulos de que este depende: no navegador, os da página; no Node, os arquivos ao lado
const carregados = {};
function modulo(nome, arquivo) {
  if (raiz[nome]) return raiz[nome];
  if (!(nome in carregados)) {
    carregados[nome] = null;
    if (typeof require === "function") { try { carregados[nome] = require("./" + arquivo); } catch (e) { carregados[nome] = null; } }
  }
  return carregados[nome];
}
const KG = () => modulo("Kages", "kages.js");
const MQ = () => modulo("Maquinas", "maquinas.js");
const NO = () => modulo("NavOrq", "nav_orq.js");
const PE = () => modulo("Personagens", "personagens.js");

const vilaDe = pc => { const K = KG(); return K ? K.vila(pc) : ""; };
const valida = v => ORDEM.includes(v) ? v : "";

// ---- os três Kages --------------------------------------------------------------------------------------------------
// d (a página monta): {pcs: os PCs de verdade, info(p): o kageInfo da página ({publicou, sessao, achada, ligado, titulo,
// estado}), sessoes: todasSessoes(), estadoDe(s): o Lista.estadoDe, maquina: a linha da VPS (ou null), agora, pcsMapa,
// visto(v): {id, t, sessao} da última fala vista na central daquele Kage (ou null)}
// → [{vila, titulo, nomeVila, pc, sessao (o id, "" sem central), cinza, cor (ok|trab|esp|fora), porque, estado, n, nota}]
function kagePc(v, d) {
  const K = KG(), N = NO(), nm = NOMES[v];
  const p = arr(d.pcs).find(x => obj(x) && vilaDe(x.pc) === v);
  const base = {vila: v, titulo: nm.titulo, nomeVila: nm.vila, pc: p ? txt(p.pc) : "", sessao: "", cinza: true, cor: "fora", porque: "", estado: "", n: 0, nota: ""};
  if (!p || !K) return {...base, porque: TX.semPc(nm.vila)};
  const info = obj(chamar(d.info, p)) ? chamar(d.info, p) : {};
  const k = K.kageDoPc(p, info);
  const s = info.sessao && N ? N.acharSessao(arr(d.sessoes), p.pc, info.sessao) : null;
  const est = s ? txt(chamar(d.estadoDe, s) || s.estado) : "";
  const estado = ESTADO_TX[est] || "";
  // o porquê do cinza: o PC desligado (a conversa abre só para ler), sem central, a central fora da lista
  let porque = "";
  if (info.ligado === false) porque = TX.desligado(pcCurto(p.pc));
  else if (!info.publicou || !info.sessao) porque = TX.semCentral(nm.vila);
  else if (!s) porque = TX.fechada(nm.vila);
  const cor = porque ? "fora" : est === "trabalhando" ? "trab" : est === "esperando" ? "esp" : "ok";
  const vis = obj(chamar(d.visto, v)) ? chamar(d.visto, v) : null;
  const n = s && vis && N ? N.naoLidas(s.conversa, vis.id, vis.t) : 0;
  return {...base, sessao: s ? txt(s.id) : "", cinza: !!porque, cor, porque, estado, n: Math.min(TETO, n),
    nota: porque || [estado, k && k.curto ? `sessão ${k.curto}` : ""].filter(Boolean).join(" · ")};
}
function kageKumo(d) {
  const K = KG(), M = MQ(), nm = NOMES.kumo;
  const base = {vila: "kumo", titulo: nm.titulo, nomeVila: nm.vila, pc: "", sessao: "", cinza: true, cor: "fora", porque: TX.semVps, estado: "", n: 0, nota: ""};
  const m = d.maquina && M ? M.normalizar(d.maquina) : null;
  if (!m || !m.pc || !K) return {...base, porque: m ? TX.vps.sem_leitura : TX.semVps};
  const agora = d.agora || Date.now(), e = K.estadoVps(m, agora, d.pcsMapa || {});
  const f = e.conectada ? K.filaVps(m, agora) : null;
  const porque = e.conectada ? "" : e.estado === "sem_tailscale" ? e.frase : (TX.vps[e.estado] || TX.vps.erro);
  return {...base, pc: m.pc, cinza: !e.conectada, cor: e.conectada ? "ok" : "fora", porque, estado: e.conectada ? TX.conectada : "",
    nota: porque || [TX.conectada, f ? K.linhaFila(f) : ""].filter(Boolean).join(" · ")};
}
function kages(d) {
  d = obj(d) ? d : {};
  return ORDEM.map(v => (v === "kumo" ? kageKumo(d) : kagePc(v, d)));
}
// O Kage aceso: o da conversa aberta (a central de um PC); no Chat vazio, a escolha guardada; sem ela, a principal (hokageDe)
function acesa(escolha, principalPc) { return valida(escolha) || vilaDe(principalPc) || "konoha"; }

// ---- o HTML ---------------------------------------------------------------------------------------------------------
// O rosto: o Naruto do Hokage e o Gaara do Kazekage pelas funções do personagens.js (sem ele, o rosto do kages.js); o ⚡ no
// Raikage, como o kages.js
function rosto(v) {
  if (v === "kumo") return `<span class="kc-rosto kc-raio" aria-hidden="true">⚡</span>`;
  const P = PE();
  if (P && typeof P.retratoHtml === "function" && typeof P.avatar === "function") {
    const q = v === "suna" ? P.CENTRAL_SUNA : P.CENTRAL;
    if (q && q.slug) return P.retratoHtml({...q, central: true, avatar: P.avatar(q.slug)}, {lado: 28, classe: "kc-rosto"});
  }
  const K = KG(), src = K && K.ROSTO ? K.ROSTO[v] : "";
  return src ? `<img class="kc-rosto" src="${esc(src)}" alt="" width="28" height="28" decoding="async">` : `<span class="kc-rosto" aria-hidden="true"></span>`;
}
function botao(k, on) {
  const titulo = `${k.titulo} · ${k.nomeVila}${k.nota ? `: ${k.nota}` : ""}`;
  const leitor = `${k.titulo}, ${k.nomeVila}${k.cinza ? `, fora: ${k.porque}` : k.estado ? `, ${k.estado}` : ""}${k.n ? `, ${TX.novas(k.n)}` : ""}`;
  return `<button type="button" class="kc-bt${on ? " on" : ""}${k.cinza ? " cinza" : ""}" data-kc="${esc(k.vila)}" data-kc-cor="${esc(k.cor)}"`
    + ` aria-pressed="${on ? "true" : "false"}" title="${esc(titulo)}" aria-label="${esc(leitor)}">`
    + `<span class="kc-cara">${rosto(k.vila)}<i class="kc-ponto kc-${esc(k.cor)}" aria-hidden="true"></i>`
    + `${k.n ? `<b class="kc-n" aria-hidden="true">${k.n >= TETO ? "99+" : k.n}</b>` : ""}</span>`
    + `<span class="kc-nomes"><b>${esc(k.titulo)}</b><small>${esc(k.nomeVila)}</small></span></button>`;
}
function htmlFaixa(lista, acesoV) {
  const ks = arr(lista).filter(obj);
  if (!ks.length) return "";
  return `<div class="kc-faixa" role="group" aria-label="${esc(TX.grupo)}">${ks.map(k => botao(k, k.vila === acesoV)).join("")}</div>`;
}
// ---- a conversa do Raikage: a fila da VPS (passo A2) -------------------------------------------------------------------
// A hora do balão: «10:42» no mesmo dia (Brasília); de outro dia, «14/12 22:10»
let fmtDia;
function diaTx(ms) {
  try {
    if (fmtDia === undefined) fmtDia = new Intl.DateTimeFormat("pt-BR", {timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit"});
    return fmtDia ? fmtDia.format(new Date(ms)) : "";
  } catch (e) { fmtDia = null; return ""; }
}
function quandoTx(ms, agora) {
  const K = KG();
  if (!ms || !K) return "";
  const h = K.horaSP(ms), d = diaTx(ms);
  return d && d !== diaTx(agora || Date.now()) ? `${d} ${h}` : h;
}
// O pedido maquina/enviar (o que a caixa, o «Falar com o Raikage» e o «Mandar tarefa» do cartão mandam): a ação lida do
// texto do pedido, ou null
function acaoEnviar(p) {
  if (!obj(p) || p.tipo !== "acao") return null;
  let a = null;
  try { a = JSON.parse(txt(p.texto)); } catch (e) { return null; }
  return obj(a) && a.acao === "maquina" && a.modo === "enviar" && typeof a.texto === "string" ? a : null;
}
// O texto como ele escreveu: sem o título e o «Termine com a linha STATUS.» que o Kages.textoKumo põe sozinho
function textoMandado(corpo) {
  return txt(corpo).replace(/\r\n/g, "\n").replace(/^# (?:Recado|Tarefa) do Arthur pelo celular · \d\d:\d\d\n+/, "")
    .replace(/\n+Termine com a linha STATUS\.\s*$/, "").trim();
}
// recado ou tarefa: pelo título do pedido («VPS · recado (💬 Raikage)»); sem ele, pelos campos (o recado é o sonnet, esforço
// baixo e sem ultracode)
function tipoDe(p, a) {
  const t = txt(p && p.titulo);
  if (/· tarefa \(/.test(t)) return "tarefa";
  if (/· recado \(/.test(t)) return "recado";
  return a && a.modelo === "sonnet" && a.esforco === "low" && a.ultracode === false ? "recado" : "tarefa";
}
// O resumo de uma tarefa da fila: o motivo (falhou, caiu, precisa, parada), os commits, o custo e o tempo
function resumoTarefa(t, agora) {
  const M = MQ(), dur = s => (M ? M.duracao(s) : "");
  const motivo = ["falhou", "caiu", "precisa", "parada"].includes(t.estado) ? txt(t.motivo) : "";
  const ini = msDe(t.inicio), fim = msDe(t.fim);
  const tempo = t.estado === "rodando" ? (ini ? `há ${dur((agora - ini) / 1000)}` : "")
    : dur(typeof t.duracao_s === "number" ? t.duracao_s : ini && fim ? (fim - ini) / 1000 : null);
  const custo = typeof t.custo_usd === "number" && Number.isFinite(t.custo_usd) ? `US$ ${t.custo_usd.toFixed(2).replace(".", ",")}` : "";
  const commits = t.commits ? `${t.commits} ${t.commits === 1 ? "commit" : "commits"}` : "";
  return [motivo, commits, custo, tempo].filter(Boolean).join(" · ");
}
// O balão da VPS (à esquerda): {cor (ok|anda|esp|erro|off), icone, frase, resumo, hora, tarefa}
function balaoTarefa(t, agora) {
  return {cor: TAREFA_COR[t.estado] || "off", icone: TAREFA_ICONE[t.estado] || "•", frase: TAREFA_TX[t.estado] || txt(t.estado) || "?",
    resumo: resumoTarefa(t, agora), hora: quandoTx(msDe(t.fim || t.inicio || t.criada), agora), tarefa: txt(t.id)};
}
// O de um pedido: o Maquinas.lerPedido (esperando o PC pegar, a VPS fazendo, o erro); aceito, a tarefa da fila com o id da
// resposta (o estado e o resumo dela) ou, sem ela no bloco, a frase da VPS («Na fila da VPS: …»)
function balaoPedido(p, m, agora, ts) {
  const M = MQ(), hora = quandoTx(msDe(p.atualizado_em || p.criado_em), agora);
  const lp = M ? M.lerPedido(p, {agora, m}) : {fase: "espera", msg: ""};
  if (lp.fase === "ok") {
    const tid = lp.resposta && lp.resposta.id ? txt(lp.resposta.id) : "";
    const t = tid ? ts.find(x => x.id === tid) : null;
    return t ? {...balaoTarefa(t, agora), usada: t.id} : {cor: "esp", icone: "🕓", frase: txt(lp.msg), resumo: "", hora, tarefa: tid};
  }
  if (lp.fase === "erro") return {cor: "erro", icone: "✕", frase: txt(lp.msg), resumo: "", hora, tarefa: ""};
  return {cor: lp.fase === "anda" ? "anda" : "esp", icone: lp.fase === "anda" ? "⏳" : "🕓", frase: txt(lp.msg), resumo: "", hora, tarefa: ""};
}
// A conversa: d (o mesmo do kages) + pedidos (a lista de pedidos da página) e local (o envio desta página que ainda não
// está na lista: {pid, t, texto, tipo, rec}). → [{id, t, eu: {texto, tag, hora}, vps: {cor, icone, frase, resumo, hora}}],
// do mais velho ao mais novo, os 30 mais novos. As tarefas do bloco só com a leitura fresca (a regra do kages.js)
function conversaKumo(d) {
  d = obj(d) ? d : {};
  const K = KG(), M = MQ(), agora = d.agora || Date.now();
  const m = d.maquina && M ? M.normalizar(d.maquina) : null;
  if (!m || !m.pc || !K) return [];
  const e = K.estadoVps(m, agora, d.pcsMapa || {});
  const ts = e.fresco ? arr(m.batida && m.batida.tarefas).filter(t => obj(t) && t.id) : [];
  const itens = [], vistos = new Set(), usadas = new Set();
  for (const p of arr(d.pedidos)) {
    const a = obj(p) && txt(p.pc) === m.pc && !vistos.has(txt(p.id)) ? acaoEnviar(p) : null;
    if (!a) continue;
    vistos.add(txt(p.id));
    const vps = balaoPedido(p, m, agora, ts), t0 = msDe(p.criado_em);
    if (vps.usada) usadas.add(vps.usada);
    itens.push({id: `p:${txt(p.id)}`, t: t0, eu: {texto: textoMandado(a.texto), tag: tipoDe(p, a), hora: quandoTx(t0, agora)}, vps});
  }
  const l = obj(d.local) ? d.local : null;
  if (l && txt(l.texto).trim() && !(l.pid && vistos.has(txt(l.pid)))) {
    const t0 = Number(l.t) || agora, r = obj(l.rec) ? l.rec : {};
    const frase = r.fase === "enviando" || !l.pid ? TX.enviando : K.linhaRecibo(r, "");
    itens.push({id: `l:${txt(l.pid) || t0}`, t: t0, eu: {texto: txt(l.texto).trim(), tag: l.tipo === "tarefa" ? "tarefa" : "recado", hora: quandoTx(t0, agora)},
      vps: {cor: "esp", icone: "🕓", frase, resumo: "", hora: quandoTx(t0, agora), tarefa: ""}});
  }
  for (const t of ts) {
    if (usadas.has(t.id)) continue;
    const t0 = msDe(t.criada) || msDe(t.inicio);
    itens.push({id: `t:${t.id}`, t: t0, eu: {texto: t.titulo || t.id, tag: "fila", hora: quandoTx(t0, agora)}, vps: balaoTarefa(t, agora)});
  }
  return itens.sort((x, y) => x.t - y.t).slice(-CONVERSA_MAX);
}
// Um par: o texto à direita (o tipo em cima, a hora embaixo), o estado e o resumo da VPS à esquerda. O texto longo aparece
// cortado; o toque abre (aberto: o id está nos abertos)
function htmlPar(it, aberto) {
  const v = obj(it.vps) ? it.vps : {}, longo = letras(it.eu.texto) > LONGO;
  const corte = longo ? ` kc-longo${aberto ? " kc-aberto" : ""}" data-kc-longo="${esc(it.id)}" role="button" tabindex="0" aria-expanded="${aberto ? "true" : "false"}" title="${esc(TX.verTudo)}` : "";
  const eu = `<div class="linha-msg eu kc-eu"><div class="bolha kc-bolha"><span class="kc-tag">${esc(TX.tag[it.eu.tag] || "")}</span>`
    + `<div class="txt kc-txt${corte}">${esc(it.eu.texto)}</div><span class="hora">${esc(it.eu.hora)}</span></div></div>`;
  const ele = `<div class="linha-msg ele kc-ele"><div class="bolha kc-bolha kc-vps kc-c-${esc(v.cor || "off")}"><div class="txt kc-txt">`
    + `<b class="kc-v">${v.icone ? `<span aria-hidden="true">${esc(v.icone)}</span> ` : ""}${esc(v.frase)}</b>`
    + `${v.resumo ? `<small class="kc-res">${esc(v.resumo)}</small>` : ""}</div><span class="hora">${esc(v.hora || "")}</span></div></div>`;
  return `<div class="kc-par" data-kc-par="${esc(it.id)}">${eu}${ele}</div>`;
}
// O painel do Raikage no Chat: o cabeçalho (o estado, quem traz a leitura, a fila) e a conversa da fila
function htmlKumo(d) {
  d = obj(d) ? d : {};
  const K = KG(), M = MQ(), k = kageKumo(d);
  const m = d.maquina && M ? M.normalizar(d.maquina) : null, agora = d.agora || Date.now();
  const e = m && m.pc && K ? K.estadoVps(m, agora, d.pcsMapa || {}) : null;
  const f = e && e.fresco ? K.filaVps(m, agora) : null;
  const pe = e ? [e.visto ? TX.visto(e.visto) : "", e.fonte ? TX.pelo(e.fonte) : ""].filter(Boolean).join(" · ") : "";
  const abertos = d.abertos instanceof Set ? d.abertos : new Set(arr(d.abertos));
  const itens = conversaKumo(d);
  const conv = itens.length ? itens.map(it => htmlPar(it, abertos.has(it.id))).join("") : `<p class="kc-vazia">${esc(TX.conversaVazia)}</p>`;
  return `<div class="kc-kumo" data-kc-painel="kumo" data-estado="${esc(e ? e.estado : "sem_vps")}">`
    + `<div class="kc-cab"><span class="kc-raio-g" aria-hidden="true">⚡</span><div class="kc-cab-t"><p class="kc-titulo">${esc(TX.filaTitulo)}</p>`
    + `<p class="kc-est">${esc(k.cinza ? k.porque : TX.conectada)}${pe ? ` · ${esc(pe)}` : ""}</p>`
    + (f ? `<p class="kc-fila">${esc(K.linhaFila(f))}</p>` : "") + `</div></div>`
    + `<div class="kc-conv" data-kc-conv>${conv}</div></div>`;
}
// O que a caixa do Raikage pode: {pode, porque, link (só o do Tailscale, do cartão), conecte (o login sem o link)}
function caixaEstado(d) {
  d = obj(d) ? d : {};
  const K = KG(), M = MQ(), k = kageKumo(d);
  const m = d.maquina && M ? M.normalizar(d.maquina) : null;
  const e = m && m.pc && K ? K.estadoVps(m, d.agora || Date.now(), d.pcsMapa || {}) : null;
  const kk = e ? K.kageKumo(m, e) : null;
  if (kk && kk.pode_falar) return {pode: true, porque: "", link: "", conecte: false};
  const login = !!(e && e.estado === "login");
  return {pode: false, porque: k.cinza ? k.porque : (kk && kk.motivo) || TX.semVps, link: login ? txt(e.link) : "", conecte: login && !e.link};
}
const SETA = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M3.4 20.4 21 12 3.4 3.6l-.01 6.5L15 12 3.39 13.9z" fill="currentColor"/></svg>`;
// A caixa: o tipo (Recado / Tarefa completa), o texto e o Enviar. Apagada (sem envio): a frase do porquê e, no login, o
// «Abrir o login» do cartão ou «conecte pelo Konoha (🔌)». O HTML não leva o texto nem o tipo marcado (a página só o
// troca quando o estado muda; o texto e o tipo voltam do aparelho)
function htmlCaixa(s) {
  s = obj(s) ? s : {pode: false, porque: TX.semVps};
  const dis = s.pode ? "" : " disabled";
  const porque = s.pode ? "" : `<p class="kc-porque" role="status">${esc(s.porque)}`
    + `${s.link ? ` <a class="kc-login" href="${esc(s.link)}" target="_blank" rel="noopener noreferrer">${esc(TX.abrirLogin)}</a>` : s.conecte ? ` · ${esc(TX.conecteNoKonoha)}` : ""}</p>`;
  return `<div class="kc-caixa${s.pode ? "" : " kc-off"}" data-kc-caixa="${s.pode ? "1" : "0"}">${porque}`
    + `<div class="kc-tipos" role="radiogroup" aria-label="${esc(TX.tipo)}">${["recado", "tarefa"].map(x =>
      `<label class="kc-tipo"><input type="radio" name="kcTipo" value="${x}"${dis}><span>${esc(TX.tipos[x])}</span></label>`).join("")}</div>`
    + `<div class="kc-compor"><textarea id="kcTexto" class="kc-texto" rows="1" aria-label="${esc(TX.caixa)}" placeholder="${esc(s.pode ? TX.placeholder : s.porque)}"${dis}></textarea>`
    + `<button type="button" class="kc-mandar" data-kc-mandar aria-label="${esc(TX.enviar)}" disabled>${SETA}</button></div>`
    + `<p class="kc-recibo" id="kcRecibo" aria-live="polite"></p></div>`;
}

// ---- o CSS (a página junta no #estiloV24) -----------------------------------------------------------------------------
const CSS = `
/* 18/12: o seletor dos Kages no Chat (kages_chat.js): três botões numa linha, a 390 px sem rolagem lateral, toques de 44 px */
#dKages{flex:none;position:relative;z-index:1}
.kc-faixa{display:flex;gap:6px;padding:6px 10px 8px;box-sizing:border-box;width:100%}
#detalhe.aldeia #dKages{background:rgba(5,12,36,.46)}
#tabChat .kc-faixa{padding:8px 0 2px}
.kc-bt{flex:1 1 0;min-width:0;min-height:46px;display:flex;align-items:center;gap:6px;padding:4px 6px;box-sizing:border-box;border-radius:12px;
  border:1px solid var(--stroke);background:var(--glass);color:var(--ink);font:inherit;text-align:left;cursor:pointer}
.kc-bt.on{border-color:var(--gold);background:rgba(226,184,74,.15);box-shadow:inset 0 0 0 1px rgba(226,184,74,.35)}
.kc-bt:focus-visible{outline:2px solid var(--gold);outline-offset:1px}
.kc-cara{position:relative;flex:none;display:grid;place-items:center;width:28px;height:28px}
.kc-rosto{width:28px;height:28px;border-radius:50%}
img.kc-rosto{display:block;object-fit:cover;background:#1E2C4D}
.kc-raio{display:grid;place-items:center;background:rgba(246,215,126,.16);font-size:16px;line-height:1}
.kc-bt.cinza .kc-rosto{filter:grayscale(1);opacity:.55}
.kc-bt.cinza .kc-nomes{color:var(--muted)}
.kc-ponto{position:absolute;right:-2px;bottom:-1px;width:10px;height:10px;border-radius:50%;box-sizing:border-box;border:2px solid #0B1E3F;background:var(--faint)}
.kc-ponto.kc-ok,.kc-ponto.kc-trab{background:var(--green)}
.kc-ponto.kc-esp{background:var(--gold)}
.kc-ponto.kc-fora{background:#7C879C}
.kc-n{position:absolute;top:-6px;right:-9px;min-width:17px;height:17px;padding:0 4px;box-sizing:border-box;border-radius:999px;background:var(--selo);
  color:#fff;font-size:10.5px;font-weight:700;line-height:17px;text-align:center;font-variant-numeric:tabular-nums}
.kc-nomes{min-width:0;display:flex;flex-direction:column;line-height:1.15}
.kc-nomes b{font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kc-nomes small{font-size:11px;color:var(--muted);white-space:nowrap}
/* A2: a conversa do Raikage (a fila da VPS) e a caixa, que fica presa embaixo, acima do rodapé */
.kc-kumo{padding:4px 0 8px}
.kc-cab{display:flex;align-items:center;gap:10px;padding:8px 2px 10px;border-bottom:1px solid var(--stroke)}
.kc-raio-g{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:rgba(246,215,126,.14);font-size:20px}
.kc-cab-t{min-width:0}
.kc-titulo{margin:0;font-size:16px;font-weight:700;color:var(--ink)}
.kc-est,.kc-fila{margin:1px 0 0;font-size:13px;line-height:1.35;color:var(--muted)}
.kc-conv{display:flex;flex-direction:column;padding:2px 0 6px}
.kc-vazia{margin:18px 8px;text-align:center;font-size:14.5px;line-height:1.4;color:var(--muted)}
.kc-par{display:flex;flex-direction:column;padding-top:6px}
.kc-ele{margin-top:4px}
.kc-tag{display:block;font-size:11px;font-weight:650;letter-spacing:.2px;color:var(--gold-2);margin-bottom:1px}
.kc-txt.kc-longo{max-height:11em;overflow:hidden;cursor:pointer;-webkit-mask-image:linear-gradient(#000 70%,transparent);mask-image:linear-gradient(#000 70%,transparent)}
.kc-txt.kc-longo.kc-aberto{max-height:none;-webkit-mask-image:none;mask-image:none}
.kc-v{font-weight:650}
.kc-res{display:block;margin-top:2px;font-size:13px;line-height:1.35;color:var(--muted)}
.kc-vps.kc-c-ok{border-color:rgba(72,214,128,.45)}
.kc-vps.kc-c-anda{border-color:rgba(127,211,255,.4)}
.kc-vps.kc-c-esp{border-color:rgba(226,184,74,.4)}
.kc-vps.kc-c-erro{border-color:rgba(255,90,79,.55)}
.kc-c-ok .kc-v{color:#86E8AE}
.kc-c-erro .kc-v{color:#FFA49C}
#tabChatKumo{position:sticky;bottom:calc(var(--bottom) + 64px);z-index:2}
.kc-caixa{padding:8px;border-radius:16px;background:rgba(8,20,46,.97);border:1px solid var(--stroke);box-shadow:0 -6px 16px rgba(0,0,0,.35)}
.kc-porque{margin:0 2px 8px;font-size:13.5px;line-height:1.4;color:var(--muted)}
.kc-login{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;margin-left:4px;border-radius:12px;background:var(--gold);color:var(--navy);
  font-weight:650;text-decoration:none}
.kc-tipos{display:flex;gap:6px;margin-bottom:8px}
.kc-tipo{position:relative;flex:1 1 0;min-width:0;display:flex;align-items:center;justify-content:center;min-height:44px;padding:4px 8px;box-sizing:border-box;border-radius:12px;
  border:1px solid var(--stroke);background:var(--glass);font-size:12.5px;line-height:1.2;text-align:center;cursor:pointer}
.kc-tipo input{position:absolute;opacity:0;pointer-events:none;width:1px;height:1px}
.kc-tipo.on{border-color:var(--gold);background:rgba(226,184,74,.15);color:var(--gold-2);font-weight:650}
.kc-tipo:focus-within{outline:2px solid var(--gold);outline-offset:1px}
.kc-compor{display:flex;align-items:flex-end;gap:6px}
.kc-texto{flex:1;min-width:0;min-height:44px;max-height:140px;box-sizing:border-box;resize:none;padding:11px 14px;border-radius:22px;
  border:1px solid var(--stroke-2);background:rgba(255,255,255,.07);color:var(--ink);font:inherit;font-size:16px;line-height:1.35}
.kc-texto:focus{outline:none;border-color:var(--gold)}
.kc-mandar{flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:var(--gold);color:var(--navy);border:0;cursor:pointer}
.kc-mandar:disabled{opacity:.4;cursor:default}
.kc-off .kc-tipos,.kc-off .kc-compor{opacity:.45}
.kc-recibo{margin:6px 4px 0;font-size:13px;line-height:1.35;color:var(--muted)}
.kc-recibo:empty{display:none}
.kc-recibo.kc-erro{color:#FFA49C}
`;

// ---- a tela (só no navegador) ----------------------------------------------------------------------------------------
let C = null;
const ligados = new WeakSet();
function ler(k) { try { return txt(C && C.store ? C.store.get(k) : raiz.localStorage.getItem(k)); } catch (e) { return ""; } }
function gravar(k, v) { try { if (C && C.store) C.store.set(k, v); else raiz.localStorage.setItem(k, v); } catch (e) { /* sem armazenamento */ } }
const escolha = () => valida(ler(CHAVE));
function lerVisto(v) {
  for (const k of [CHAVE_VISTO(v), CHAVE_VISTO_CHAT]) {
    const t = ler(k);
    if (!t || t[0] !== "{") continue;
    try { const j = JSON.parse(t); if (obj(j) && j.id) return {id: txt(j.id), t: Number(j.t) || 0, sessao: txt(j.sessao)}; } catch (e) { /* o próximo */ }
  }
  return null;
}
// O visto de um Kage vale só para a central dele (a sessão guardada): a do NavOrq de outra central não conta
function vistoDe(v, sessao) { const x = lerVisto(v); return x && (!x.sessao || !sessao || x.sessao === sessao) ? x : null; }
// A conversa da central de um Kage foi desenhada: a última fala vira a vista (o app no fundo não lê)
function marcarVisto(v, s) {
  if (!valida(v) || v === "kumo" || !obj(s)) return;
  const d = C && C.doc;
  if (d && d.visibilityState === "hidden") return;
  const ult = arr(s.conversa).filter(x => obj(x) && txt(x.id)).pop();
  if (!ult) return;
  const a = lerVisto(v);
  if (a && a.id === txt(ult.id) && a.sessao === txt(s.id)) return;
  gravar(CHAVE_VISTO(v), JSON.stringify({id: txt(ult.id), t: Number(ult.t) || 0, sessao: txt(s.id)}));
}
function dados() {
  const d = obj(chamar(C && C.dados)) ? chamar(C.dados) : {};
  return {...d, local: localKumo(), abertos, visto: v => { const k = kagePc(v, {...d, visto: null}); return vistoDe(v, k.sessao); }};
}
const lista = () => kages(dados());
function faixa(acesoV) { return htmlFaixa(lista(), acesoV); }
function painelKumo() { return htmlKumo(dados()); }

// ---- A2: a caixa do Raikage ------------------------------------------------------------------------------------------
// envio: o envio em curso (ou o último): {pid, t, desde, hora, texto, tipo, rec (o Kages.reciboKumo), demora, sem (falhou
// antes de virar pedido: fora da conversa)}. abertos: os pares com o texto longo aberto
let envio = null;
const abertos = new Set();
const tipoGuardado = () => (ler(CHAVE_TIPO) === "tarefa" ? "tarefa" : "recado");
const localKumo = () => (envio && !envio.sem ? {pid: envio.pid, t: envio.t, texto: envio.texto, tipo: envio.tipo, rec: envio.rec} : null);
const ocupado = () => !!(envio && !envio.sem && !envio.pid && envio.rec && envio.rec.fase === "enviando");
const caixaKumo = () => htmlCaixa(caixaEstado(dados()));
const elCaixa = () => (C && C.doc ? C.doc.querySelector("[data-kc-caixa]") : null);
// A linha do recibo embaixo da caixa: {t, erro}
function linhaRecibo() {
  const K = KG(), r = envio && envio.rec;
  if (!r) return {t: "", erro: false};
  if (r.fase === "erro") return {t: txt(r.erro), erro: true};
  const base = r.fase === "enviando" || !K ? TX.enviando : K.linhaRecibo(r, envio.hora);
  return {t: envio.demora ? `${base} · ${TX.demora}` : base, erro: false};
}
// O Enviar acende com o texto que o Kages.conferir aceita; o grande demais diz o porquê
function conferirCaixa() {
  const cx = elCaixa(), K = KG();
  if (!cx) return;
  const ta = cx.querySelector("#kcTexto"), bt = cx.querySelector("[data-kc-mandar]"), rec = cx.querySelector("#kcRecibo");
  if (ta && ta.style) { ta.style.height = "auto"; ta.style.height = `${Math.min(140, Math.max(44, ta.scrollHeight || 0))}px`; }
  const c = ta && !ta.disabled && K ? K.conferir("kumo", ta.value, tipoGuardado(), K.horaSP(Date.now())) : {ok: false, n: 0, msg: ""};
  if (bt) bt.disabled = !c.ok || ocupado();
  if (!rec) return;
  const grande = !!(K && c.n > K.TEXTO_MAX), l = grande ? {t: c.msg, erro: true} : linhaRecibo();
  rec.textContent = l.t;
  rec.classList.toggle("kc-erro", l.erro);
  rec.setAttribute("role", l.erro ? "alert" : "status");
}
// Depois de a página pôr a caixa (o HTML dela só muda com o estado da VPS): o texto e o tipo guardados, o Enviar, o
// recibo; entrando no Raikage, a conversa rola até o fim (a caixa fica presa embaixo)
function pintarCaixa(cx, entrando) {
  cx = (cx && cx.querySelector && cx.querySelector("[data-kc-caixa]")) || elCaixa();
  if (!cx || !C) return;
  const ta = cx.querySelector("#kcTexto");
  if (ta && !ta.disabled && !ta.value && C.doc.activeElement !== ta) ta.value = ler(CHAVE_RASCUNHO);
  const tipo = tipoGuardado();
  for (const i of cx.querySelectorAll('input[name="kcTipo"]')) {
    i.checked = i.value === tipo;
    if (i.parentNode && i.parentNode.classList) i.parentNode.classList.toggle("on", i.checked);
  }
  conferirCaixa();
  if (entrando) rolarAoFim();
}
function rolarAoFim() {
  const w = C && C.doc && C.doc.defaultView;
  if (!w || typeof w.requestAnimationFrame !== "function") return;
  w.requestAnimationFrame(() => { try { w.scrollTo(0, C.doc.documentElement.scrollHeight); } catch (e) { /* sem rolar */ } });
}
function redesenhar(rolar) {
  if (C && typeof C.redesenhar === "function") chamar(C.redesenhar);
  else pintarCaixa(null, false);
  if (rolar) rolarAoFim();
}
// O erro devolve o texto à caixa (e ao rascunho), se ele não escreveu outro depois
function devolver(e) {
  const cx = elCaixa(), ta = cx && cx.querySelector("#kcTexto");
  if (ta && !ta.disabled && !ta.value.trim()) { ta.value = e.texto; gravar(CHAVE_RASCUNHO, e.texto); }
  else if (!ta && !ler(CHAVE_RASCUNHO).trim()) gravar(CHAVE_RASCUNHO, e.texto);
}
const dormir = () => new Promise(ok => setTimeout(ok, typeof raiz.__kagesReciboMs === "number" ? raiz.__kagesReciboMs : RECIBO_MS));
// O envio: o Kages.pedidoKumo (o mesmo do «Falar com o Raikage»: o texto no formato do kit, o recado no sonnet, a tarefa no
// padrão do bloco) pela ação maquina/enviar (o cel_pedir da página); o recibo pelo Maquinas.lerPedido, a cada 5 s até 2 min
async function mandarKumo() {
  if (!C || ocupado()) return;
  const cx = elCaixa(), ta = cx && cx.querySelector("#kcTexto");
  if (!ta || ta.disabled) return;
  const K = KG(), M = MQ(), d = dados();
  if (!K || !M) return;
  const m = d.maquina ? M.normalizar(d.maquina) : null;
  const e = m && m.pc ? K.estadoVps(m, d.agora || Date.now(), d.pcsMapa || {}) : null;
  const kk = e ? K.kageKumo(m, e) : null, tipo = tipoGuardado(), texto = ta.value, hora = K.horaSP(Date.now());
  const falhou = msg => { envio = {pid: "", t: Date.now(), hora, texto: "", tipo, rec: {fase: "erro", erro: msg}, sem: true}; conferirCaixa(); };
  if (!kk || !kk.pode_falar) return falhou((kk && kk.motivo) || TX.semVps);
  if (typeof C.rede === "function" && !C.rede()) return falhou(TX.semRede);
  const r = K.pedidoKumo(m, texto, tipo, hora);
  if (!r.ok) return falhou(r.msg);
  const meu = envio = {pid: "", t: Date.now(), desde: Date.now(), hora, texto: texto.trim(), tipo, rec: {fase: "enviando"}};
  ta.value = "";
  gravar(CHAVE_RASCUNHO, "");
  redesenhar(true);
  try { meu.pid = txt(await C.pedirKumo(m.pc, r)); }
  catch (err) {
    if (envio !== meu) return;
    meu.sem = true;
    if (err && err.rede) {
      // 18/12 (o cético do A2): a resposta caiu, mas o banco pode ter gravado o pedido. Devolver o texto à caixa com o
      // «não saiu» levava a um 2º toque e a uma 2ª tarefa na VPS (Opus no máximo). Aqui: a frase de conferir, o texto fica
      // só no balão do envio (nem na caixa, nem no rascunho, que a caixa relê ao se desenhar) e a releitura dos pedidos,
      // que mostra o par se ele foi gravado
      meu.rec = {fase: "erro", erro: TX.talvezSaiu, incerto: true};
      chamar(C.volta);
      return redesenhar();
    }
    meu.rec = {fase: "erro", erro: `${TX.naoSaiu}: ${(err && err.message) || "erro"}`};
    devolver(meu);
    return redesenhar();
  }
  chamar(C.volta);
  for (;;) {
    if (envio !== meu) return;
    const rec = meu.rec = K.reciboKumo(M.lerPedido(chamar(C.pedido, meu.pid) || null, {agora: Date.now(), desde: meu.desde, m}), meu.pid);
    if (rec.fase === "erro") { if (!rec.semResposta) devolver(meu); return redesenhar(); }
    redesenhar();
    if (rec.estado === "na_fila" && rec.tarefa) return;
    if (Date.now() - meu.desde > RECIBO_ATE_MS) { meu.demora = true; return redesenhar(); }
    await dormir();
    if (envio !== meu) return;
    if (typeof C.olhar === "function") { try { await C.olhar(meu.pid); } catch (err) { /* a próxima volta */ } }
  }
}
function tocar(v) {
  v = valida(v);
  if (!v || !C) return;
  gravar(CHAVE, v);
  const k = lista().find(x => x.vila === v);
  chamar(C.escolher, v, k || null);
}
// ctx: {doc, store, dados() (ver kages; com os pedidos da página), escolher(vila, kage), e, para a caixa do Raikage (A2):
// pedirKumo(pc, r) (o cel_pedir da ação maquina/enviar: devolve o id), pedido(id) (a linha da lista de pedidos), olhar(id)
// (relê um pedido), volta(), rede() (há internet?), redesenhar() (a página refaz o #tabChat)}
function ligar(ctx) {
  C = obj(ctx) ? ctx : {};
  const d = C.doc;
  if (!d || ligados.has(d)) return;
  ligados.add(d);
  d.addEventListener("click", e => {
    const t = e.target && e.target.closest ? e.target : null;
    if (!t) return;
    const b = t.closest("[data-kc]");
    if (b) { e.preventDefault(); return tocar(b.dataset.kc); }
    const mb = t.closest("[data-kc-mandar]");
    if (mb) { e.preventDefault(); if (!mb.disabled) mandarKumo(); return; }
    const lg = t.closest("[data-kc-longo]");
    if (lg) alternarLongo(lg);
  });
  d.addEventListener("input", e => {
    if (!e.target || e.target.id !== "kcTexto") return;
    gravar(CHAVE_RASCUNHO, e.target.value);
    if (envio && envio.sem) envio = null;   // o erro de antes (vazio, sem rede) sai quando ele volta a escrever
    conferirCaixa();
  });
  d.addEventListener("change", e => {
    if (!e.target || e.target.name !== "kcTipo") return;
    gravar(CHAVE_TIPO, e.target.value === "tarefa" ? "tarefa" : "recado");
    pintarCaixa(null, false);
  });
  d.addEventListener("keydown", e => {
    if (!e.target) return;
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && e.target.id === "kcTexto") { e.preventDefault(); mandarKumo(); }
    else if ((e.key === "Enter" || e.key === " ") && e.target.dataset && e.target.dataset.kcLongo) { e.preventDefault(); alternarLongo(e.target); }
  });
}
// O texto longo do par: o toque abre e fecha (fica aberto nas próximas pinturas)
function alternarLongo(el) {
  const id = txt(el.dataset.kcLongo);
  if (!id) return;
  if (abertos.has(id)) abertos.delete(id); else abertos.add(id);
  el.classList.toggle("kc-aberto", abertos.has(id));
  el.setAttribute("aria-expanded", abertos.has(id) ? "true" : "false");
}

const KagesChat = {ORDEM, NOMES, CHAVE, CHAVE_VISTO, CHAVE_VISTO_CHAT, CHAVE_TIPO, CHAVE_RASCUNHO, TX, CSS, TETO, esc, kages, kagePc, kageKumo,
  acesa, rosto, htmlFaixa, htmlKumo, ligar, escolha, faixa, painelKumo, marcarVisto, lerVisto, vistoDe, tocar,
  conversaKumo, textoMandado, acaoEnviar, tipoDe, resumoTarefa, htmlPar, caixaEstado, htmlCaixa, caixaKumo, pintarCaixa, mandarKumo};
if (typeof module !== "undefined" && module.exports) module.exports = KagesChat;
else raiz.KagesChat = KagesChat;
})(typeof window !== "undefined" ? window : globalThis);
