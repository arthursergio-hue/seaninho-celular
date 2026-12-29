// Seaninho no celular: as mensagens fixadas no chat do Hokage (CONTRATO-fixadas.md do konoha, 07/12/2026). Pedido do
// Arthur: fixar mensagens no chat do Hokage como no WhatsApp e no Slack (ele e o Hokage), dar OK numa fixada quando o
// assunto se resolve, iguais na Orquestradora e no celular.
//
// Referência ("Não crie, copie"): a faixa de mensagem fixada do WhatsApp e do Telegram no iPhone. Embaixo do topo da
// conversa, uma faixa fina com as barrinhas à esquerda (uma por fixada, a de agora acesa, como no Telegram), o pino, o
// "Fixada · Hokage · 09:12" e o começo do texto numa linha, e o "2/7" à direita. O toque leva ao balão e passa para a
// próxima (o Telegram anda da mais nova para a mais antiga); o balão fora da tela (ou de uma conversa anterior) abre a
// folha com o texto inteiro, OK, Tirar e Responder (o "Ver mensagem fixada" do WhatsApp). No balão, o selo pequeno ao
// lado da hora ("📌 Fixada · Hokage", "✓ OK às 10:05"), como o pino do WhatsApp perto da hora.
//
// - As regras puras são as do konoha (fixadas.py): valido (3.3), dobrar (3.4: por alvo, o 1º fechamento pela hora, as
//   ativas da mais antiga para a mais nova) e casar (3.5: pelo id ou pelo pedido, sem o "m:"; senão pela assinatura das
//   reações, o Reacoes.casar: o mesmo "de", os 48 primeiros caracteres normalizados, até 900 s, o t mais perto). Os
//   casos comuns no fixadas-casos.json.
// - A página recebe a lista pronta do agente (d.msg_fixadas, até 15 ativas, 7.2) e põe por cima as minhas ações que
//   ainda andam (otimista): a dobra das duas, como registros. Sem d.msg_fixadas (agente antigo), faixa e folha só para
//   ler, com "precisa do agente novo no <PC da central>" (nada de versão com número; os dois PCs têm central).
// - Mandar: cel_pedir({pc, tipo: "acao", texto: {"acao": "fixada", op, alvo?, msg, de_msg, t_msg, hora_msg, trecho,
//   texto, substituir?}}) (7.3), 5 s depois do toque (o Desfazer do aviso cancela antes de sair, como o "Desfazer envio"
//   do Gmail); sem rede, espera e manda de novo (a fila no localStorage "seaninho.msgfixadas", no molde do reacoes.js).
// Tudo o que vem de fora entra como texto (esc), nunca como HTML; nada de caminho de arquivo na tela.
(function (raiz) {
"use strict";

const NO_NODE = typeof module !== "undefined" && module.exports;
const R = NO_NODE ? require("./reacoes.js") : raiz.Reacoes;
const C = NO_NODE ? require("./chat.js") : raiz.Chat;

const ACOES = ["fixar", "tirar", "ok"], QUEM = ["arthur", "hokage"];
const MAX = {arthur: 10, hokage: 5};
const DE_CONTRATO = {eu: "eu", hokage: "claude", outra: "sessao", claude: "claude", sessao: "sessao"};
const LETRAS = 48, TRECHO = 120, TEXTO_MAX = 4000, TITULO = 80;
const CHAVE = "seaninho.msgfixadas";                 // nunca a "seaninho.fixadas" (os atalhos do Início)
const ESPERA_MS = 5000;                              // o Desfazer do aviso segura a ação aqui até sair
const DESFAZER_PC_MS = 8000;                         // depois de sair, o "desfazer" ao PC (o agente aceita 8 s, 3.6)
const FEITO_MS = 3 * 60 * 1000;                      // o PC disse "entregue" e a lista ainda não trouxe: a lista vence
const OKS_MAX = 40, OKS_S = 24 * 3600;               // os OK dados daqui, para o "OK às HH:MM" do balão
const ID_FORA = /^(p:|local|perm:|dia:)/;           // o balão que ainda não está na conversa do PC
const PRECISA = "precisa do agente novo nesse PC";
// o nome curto do PC da central ("WIN" para o WIN-EAD6OD66GE7): os dois PCs têm central, e o aviso diz qual atualizar
const nomePc = pc => { const s = String(pc ?? "").trim(); return /^WIN-/i.test(s) ? "WIN" : [...s].slice(0, 20).join(""); };
// 19/12 (o cético da Kumo, K4): a Kumo (a VPS, a vila do Raikage) não fixa mensagens na v1 (CONTRATO-kumo-conversa.md
// §15): nenhuma atualização resolve, então o aviso não manda «atualizar o agente». A vila pelo Pcs.vilaChave (o vilas.js,
// quando está); sem o pcs.js, a mesma regra dele (o nome que começa com «vps»)
const NA_KUMO = "a Kumo ainda não fixa mensagens";
const VILA_KUMO = /^vps(?:$|[-_ ])/i;
function naKumo(pc) {
  const P = NO_NODE ? (() => { try { return require("./pcs.js"); } catch (e) { return null; } })() : raiz.Pcs;
  if (P && typeof P.vilaChave === "function") { try { return P.vilaChave(pc) === "kumo"; } catch (e) { /* a regra daqui */ } }
  return VILA_KUMO.test(String(pc ?? "").trim());
}
const precisa = pc => naKumo(pc) ? NA_KUMO : nomePc(pc) ? `precisa do agente novo no ${nomePc(pc)}` : PRECISA;
const TEXTOS = {
  vazio: "Nenhuma mensagem fixada. Toque e segure um balão e escolha Fixar.",
  espera: "Mandando ao PC…",
  erro: "Não consegui fixar",
  cheio: "Você já tem 10 fixadas. Substituir a mais antiga?",
  semAgente: PRECISA,
  anterior: "conversa anterior",
};

// ---- As regras puras ---------------------------------------------------------------------------------------------
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const num = v => (typeof v === "number" && Number.isFinite(v)) ? v : null;   // o booleano não vale
const temTexto = s => typeof s === "string" && s.trim() !== "";
const semM = i => { i = String(i ?? ""); return i.startsWith("m:") ? i.slice(2) : i; };
const umaLinha = t => String(t ?? "").replace(/\s+/g, " ").trim();
const cortar = (t, n) => { t = umaLinha(t); return [...t].length <= n ? t : [...t].slice(0, n - 1).join("").trimEnd() + "…"; };
// Cada caminho de arquivo vira "arquivo" (8 do contrato): do disco (C:\, H:\…), da rede (\\pc\…) ou de uma variável
// (%APPDATA%\…) até o fim do nome do arquivo depois da última barra da linha.
const CAMINHO = /(?:\b[A-Za-z]:|\\\\[^\\\s]+|%[A-Za-z_]+%)[\\/][^\n]*[\\/][^\s\\/]*|\b[A-Za-z]:[\\/][^\s\\/]*/g;
// e o do Git Bash (/c/Users/…), sem lookbehind (o Safari antigo não entende): o caractere de antes fica
const BASH = /(^|[^\w/.:~%-])\/[A-Za-z]\/[^\s]*/g;
const semCaminho = t => String(t ?? "").replace(CAMINHO, "arquivo").replace(BASH, "$1arquivo");
const horaDe = t => (R && R.horaDe ? R.horaDe(t) : "");
const normalizar = t => (R && R.normalizar ? R.normalizar(t) : String(t ?? "").replace(/\s+/g, " ").trim().toLowerCase());
const chaveConversa = c => { const s = String(c ?? ""), i = s.indexOf("|");
  return i < 0 ? `${s.trim().toUpperCase()}|` : `${s.slice(0, i).trim().toUpperCase()}|${s.slice(i + 1).trim().toLowerCase()}`; };

// 3.3: o registro que abre ou fecha alguma coisa.
function valido(r) {
  if (!r || typeof r !== "object" || Array.isArray(r)) return false;
  if (("v" in r ? r.v : 1) !== 1) return false;
  if (!temTexto(r.id) || !ACOES.includes(r.acao) || !QUEM.includes(r.quem) || num(r.em) === null) return false;
  return r.acao === "fixar" ? temTexto(r.conversa) : temTexto(r.alvo);
}

// 3.4: {fixar: Map id -> {k, r}, fechos: Map alvo -> {em, k, r}, desfaz: Set, ativas: [r] (a mais antiga primeiro)}.
function dobrar(linhas) {
  const fixar = new Map(), fechos = new Map(), desfaz = new Set();
  (linhas || []).forEach((r, k) => {
    if (!valido(r)) return;
    if (r.acao === "fixar") {
      if (fixar.has(r.id)) return;                       // eco de quem gravou duas vezes: vale a 1ª linha
      fixar.set(r.id, {k, r});
      if (typeof r.desfaz === "string" && r.desfaz) desfaz.add(r.desfaz);
    } else {
      const a = fechos.get(r.alvo);
      if (!a || r.em < a.em || (r.em === a.em && k < a.k)) fechos.set(r.alvo, {em: r.em, k, r});
    }
  });
  const ativas = [...fixar.entries()].filter(([id]) => !fechos.has(id)).map(([, x]) => x)
    .sort((a, b) => a.r.em - b.r.em || a.k - b.k).map(x => x.r);
  return {fixar, fechos, desfaz, ativas};
}

// O "assin" do msg_fixadas (7.2): FNV-1a de 32 bits dos 48 primeiros caracteres (code points) do normalizar, em 8 hex
// (o assinatura_de do fixadas_celular.py). É o que casa quando o trecho publicado perdeu o caminho ou o segredo.
function assinHash(t) {
  const a = [...normalizar(t)].slice(0, LETRAS);
  if (!a.length) return "";
  let h = 0x811c9dc5;
  for (const ch of a) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, "0");
}
// A assinatura de cada balão ({s: os 48 primeiros, h: o hash deles}), guardada entre as pinturas (o normalizar do texto
// inteiro custa no celular).
const assinaturas = new Map();
function assinatura(b) {
  const t = String(b.texto ?? ""), k = `${b.id}|${b.de}|${b.t}|${t.length}|${t.slice(0, 64)}`;
  let a = assinaturas.get(k);
  if (a === undefined) { if (assinaturas.size > 4000) assinaturas.clear(); a = {s: normalizar(t).slice(0, LETRAS), h: assinHash(t)}; assinaturas.set(k, a); }
  return a;
}

// 3.5: o balão de uma fixada: pelo id (o msg ou o pedido, sem o "m:", contra o id e depois contra o pedido do balão);
// senão, pela assinatura das reações (Reacoes.casar: o mesmo "de", os 48 primeiros, até 900 s, o t mais perto e, no
// empate, o mais novo). Texto vazio casa só pelo id.
function casador(baloes) {
  const validos = (baloes || []).filter(b => b && typeof b === "object" && DE_CONTRATO[b.de]);
  const porId = new Map(), porPedido = new Map();
  for (const b of validos) { const i = semM(b.id), p = semM(b.pedido); if (i) porId.set(i, b); if (p) porPedido.set(p, b); }
  const peloId = (...cs) => {
    cs = cs.map(semM).filter(Boolean);
    for (const c of cs) if (porId.has(c)) return porId.get(c);
    for (const c of cs) if (porPedido.has(c)) return porPedido.get(c);
    return null;
  };
  const alvo = f => {
    const b = peloId(f.msg, f.pedido);
    if (b) return b;
    const a = normalizar(f.trecho).slice(0, LETRAS), h = typeof f.assin === "string" ? f.assin : "";
    if ((!a && !h) || typeof f.de_msg !== "string") return null;
    // só os que já batem no "de" e nos 48 primeiros (ou no hash deles, o "assin" do agente) vão ao Reacoes.casar, que
    // escolhe pela hora (a regra das reações)
    const bate = m => { const x = assinatura(m); return (!!a && x.s === a) || (!!h && x.h === h); };
    const cands = validos.filter(m => DE_CONTRATO[m.de] === f.de_msg && bate(m))
      .map(m => ({id: String(m.id), de: DE_CONTRATO[m.de], texto: m.texto, t: m.t, _b: m}));
    if (!cands.length || !R || !R.casar) return null;
    // casou só pelo hash: o trecho do balão (todos os candidatos têm a mesma assinatura) no lugar do publicado
    const trecho = a && assinatura(cands[0]._b).s === a ? f.trecho : String(cands[0].texto ?? "");
    const reg = {msg: "\u0000", trecho, de_msg: f.de_msg, t_msg: num(f.t_msg) ?? 0, quem: "arthur", acao: "por", emoji: "📌", em: 1};
    const por = R.casar(cands, [reg]);
    const achado = cands.find(m => (por[m.id] || []).length);
    return achado ? achado._b : null;
  };
  return {alvo, peloId};
}

// Só a conversa de agora (e os aliases, ex. "<PC>|central"); o item da lista do agente traz "atual" no lugar dela.
function daAgora(f, convs) {
  if (!convs || !f) return true;
  return typeof f.conversa === "string" ? convs.has(chaveConversa(f.conversa)) : f.atual !== false;
}

// {selos: {id do balão: fixada}, oks: {id do balão: em do OK}}: o selo da mais antiga; o "OK às" só no balão sem
// fixada ativa, o OK mais novo que foi o 1º fechamento da fixada e não foi desfeito.
function casar(baloes, d, conversa = null, aliases = []) {
  if (!d || Array.isArray(d)) d = dobrar(d || []);
  const convs = conversa == null ? null : new Set([conversa, ...(aliases || [])].map(chaveConversa));
  const cas = casador(baloes), selos = {}, oks = {};
  for (const f of d.ativas) {
    if (!daAgora(f, convs)) continue;
    const b = cas.alvo(f);
    if (b && !Object.prototype.hasOwnProperty.call(selos, String(b.id))) selos[String(b.id)] = f;
  }
  for (const [alvo, {em, r: fecho}] of d.fechos) {
    if (fecho.acao !== "ok" || d.desfaz.has(fecho.id)) continue;
    const par = d.fixar.get(alvo), f = par ? par.r : null;
    if (!daAgora(f || fecho, convs)) continue;
    const b = f ? cas.alvo(f) : cas.peloId(fecho.msg, fecho.pedido);
    if (b) { const id = String(b.id); oks[id] = Math.max(oks[id] || 0, em); }
  }
  for (const k of Object.keys(oks)) if (Object.prototype.hasOwnProperty.call(selos, k)) delete oks[k];
  return {selos, oks};
}

// Os itens da lista do agente (7.2) como registros "fixar" (a conversa sai do "atual"): entram na mesma dobra das
// minhas ações andando.
function registrosDaLista(lista, conversa) {
  const pc = String(conversa).split("|")[0];
  return (Array.isArray(lista) ? lista : []).filter(x => x && temTexto(x.id) && QUEM.includes(x.quem)).map(x => ({
    v: 1, id: x.id, acao: "fixar", conversa: x.atual === false ? `${pc}|anterior` : conversa, central: true,
    msg: String(x.msg ?? ""), pedido: x.pedido || "", de_msg: x.de_msg, t_msg: num(x.t_msg) ?? 0, hora_msg: String(x.hora_msg ?? ""),
    trecho: String(x.trecho ?? ""), quem: x.quem, onde: x.onde || "", em: num(x.em) ?? 0, titulo: String(x.titulo ?? ""),
    nome: String(x.nome ?? ""), n_imagens: num(x.n_imagens) ?? 0, atual: x.atual !== false, assin: typeof x.assin === "string" ? x.assin : ""}));
}

// O que a faixa e a folha mostram de uma fixada (sem caminho de arquivo).
function rotulo(f) { return f && f.quem === "hokage" ? "Hokage" : "você"; }
// quem escreveu a mensagem: a fala do Claude na central é do Hokage; a de outra sessão, o nome dela
function autorDe(f, nomes = {}) {
  if (f.de_msg === "eu") return "você";
  if (f.de_msg === "sessao") return cortar(f.nome || "", 30) || "outra sessão";
  return nomes.hokage || "Hokage";
}
function cabecalho(f, nomes = {}) {
  return ["Fixada", autorDe(f, nomes), f.hora_msg || horaDe(f.t_msg), f.atual === false ? TEXTOS.anterior : ""].filter(Boolean).join(" · ");
}
const trechoDe = (f, n = 400) => cortar(semCaminho(f.titulo && !f.trecho ? f.titulo : f.trecho || f.titulo || ""), n);
// O selo do balão: quem FIXOU ("📌 Fixada pelo Hokage" ou "📌 Fixada por você") e, sem fixada ativa, "✓ OK às 10:05".
function seloHtml(fixada, okEm, nomes = {}) {
  if (fixada) return `<span class="fx-selo" data-fx-selo="${esc(fixada.id)}">📌 Fixada ${esc(fixada.quem === "hokage" ? `pelo ${nomes.hokage || "Hokage"}` : "por você")}</span>`;
  if (num(okEm)) return `<span class="fx-selo fx-ok">✓ OK às ${esc(horaDe(okEm))}</span>`;
  return "";
}
// A faixa (WhatsApp/Telegram): barrinhas, pino, "Fixada · Hokage · 09:12 · trecho" e "2/7". `i`: a de agora na ordem
// da faixa (a mais nova primeiro).
function faixaHtml(lista, i = 0, {pode = true, nomes = {}, pend = new Set()} = {}) {
  if (!lista || !lista.length) return "";
  i = Math.max(0, Math.min(lista.length - 1, i));
  // as barrinhas como no Telegram: a mais nova (1/N) é a de baixo, e a marca sobe a cada toque
  const f = lista[i], barras = Math.min(lista.length, 4), acesa = barras - 1 - Math.min(barras - 1, Math.floor(i * barras / lista.length));
  const txt = cortar(semCaminho(f.titulo || f.trecho || ""), 90);
  return `<div class="fx-barras" aria-hidden="true">${Array.from({length: barras}, (_, k) => `<i${k === acesa ? ' class="on"' : ""}></i>`).join("")}</div>`
    + `<button type="button" class="fx-ir${pend.has(f.id) ? " fx-pend" : ""}" data-fx-ir="${esc(f.id)}" aria-label="${esc(`Fixada ${i + 1} de ${lista.length}: ${cabecalho(f, nomes)}. ${txt}`)}">`
    + `<span class="fx-pino" aria-hidden="true">📌</span><span class="fx-txt"><b>${esc(cabecalho(f, nomes))}</b><span>${esc(txt)}</span></span></button>`
    + (lista.length > 1 ? `<span class="fx-n" aria-hidden="true">${i + 1}/${lista.length}</span>` : "")
    + `<button type="button" class="fx-abrir" data-fx-folha="${esc(f.id)}" aria-label="Ver a fixada inteira${pode ? "" : " (só para ler)"}">☰</button>`;
}
// A folha de uma fixada: o texto inteiro, OK, Tirar, Responder, Ir para a mensagem e a volta pelas outras.
function folhaHtml(lista, i, {pode = true, naTela = false, nomes = {}, pend = new Set(), pc = ""} = {}) {
  if (!lista || !lista.length) return `<div class="fx-folha-topo"><b>Fixadas</b><button type="button" class="fx-x" data-fx-fechar aria-label="Fechar">✕</button></div><p class="fx-vazio">${esc(TEXTOS.vazio)}</p>`;
  i = Math.max(0, Math.min(lista.length - 1, i));
  const f = lista[i], andando = pend.has(f.id);
  const meta = [f.n_imagens ? `+ ${f.n_imagens} ${f.n_imagens === 1 ? "imagem" : "imagens"}` : "",
    f.em ? `fixada por ${rotulo(f)} às ${horaDe(f.em)}` : "", andando ? TEXTOS.espera : ""].filter(Boolean).join(" · ");
  return `<div class="fx-folha-topo"><b>${esc(cabecalho(f, nomes))}</b><button type="button" class="fx-x" data-fx-fechar aria-label="Fechar">✕</button></div>`
    + `<div class="fx-folha-txt" tabindex="0">${esc(semCaminho(f.trecho || f.titulo || ""))}</div>`
    + (meta ? `<div class="fx-meta">${esc(meta)}</div>` : "")
    + (pode ? `<div class="fx-acoes"><button type="button" class="fx-bt fx-bt-ok" data-fx-op="ok" data-fx-id="${esc(f.id)}"${andando ? " disabled" : ""}>✓ OK</button>`
      + `<button type="button" class="fx-bt" data-fx-op="tirar" data-fx-id="${esc(f.id)}"${andando ? " disabled" : ""}>Tirar</button>`
      + `<button type="button" class="fx-bt" data-fx-responder="${esc(f.id)}">↩ Responder</button>`
      + (naTela && f.atual !== false ? `<button type="button" class="fx-bt" data-fx-irmsg="${esc(f.id)}">Ir para a mensagem</button>` : "") + `</div>`
      : `<div class="fx-acoes"><button type="button" class="fx-bt" data-fx-responder="${esc(f.id)}">↩ Responder</button></div><p class="fx-velho">${esc(precisa(pc))}</p>`)
    + (lista.length > 1 ? `<div class="fx-nav"><button type="button" class="fx-bt-nav" data-fx-ver="${i - 1}" aria-label="Fixada anterior"${i ? "" : " disabled"}>‹</button>`
      + `<span>${i + 1}/${lista.length}</span><button type="button" class="fx-bt-nav" data-fx-ver="${i + 1}" aria-label="Próxima fixada"${i < lista.length - 1 ? "" : " disabled"}>›</button></div>` : "");
}
// Os itens do menu do balão (no #dMenuBalao, depois de "Responder" e "Copiar").
function menuHtml(info, fixada, pode, pc = "") {
  if (!info) return "";
  if (!pode) return `<button role="menuitem" type="button" data-fx-menu="nada" disabled aria-disabled="true">📌 Fixar</button><span class="fx-menu-velho">${esc(precisa(pc))}</span>`;
  if (fixada) return `<button role="menuitem" type="button" data-fx-menu="tirar">📌 Desafixar</button><button role="menuitem" type="button" data-fx-menu="ok">✓ OK (resolvido)</button>`;
  return `<button role="menuitem" type="button" data-fx-menu="fixar">📌 Fixar</button>`;
}
// O balão pode ser fixado? (eu, Claude ou sessão; o aviso, a permissão e o meu pedido andando, não)
const fixavel = l => !!l && !!DE_CONTRATO[l.de] && l.de !== "aviso" && !l.permissao && !ID_FORA.test(String(l.id ?? "")) && String(l.id ?? "") !== "";

// A ação do celular (7.3) e o registro otimista que a acompanha.
// slack_chat 29/12 (a junção; o cético do PR #114): a marca do Slack logo depois da citação («— [slack · canal … · de …] ») é
// da citação: não vai nem ao trecho nem ao texto da fixada (com o agente de antes, ela ficaria crua no título e na cópia). A
// citação continua no texto, como sempre (o agente a tira).
const MARCA_DEPOIS_DA_CITA = /^(\s*↩\uFE0F? Respondendo a \([^)]*\): ".*?" — )\[slack · canal [CDG][A-Z0-9]{6,15} · ts \d{10}\.\d{6} · thread (?:\d{10}\.\d{6}|-) · de (?:[UBW][A-Z0-9]{6,15}|-)\][ \t]*/s;
const semMarcaSlack = t => String(t ?? "").replace(MARCA_DEPOIS_DA_CITA, "$1");
function acaoDe(op, info, extra = {}) {
  const texto = semMarcaSlack(info.texto);
  // slack_chat 28/12: a marca do Slack depois da citação já saiu (o semMarcaSlack); o trecho é o texto sem a citação
  const vis = umaLinha(texto.replace(/^\s*↩\uFE0F? Respondendo a \([^)]*\): ".*?" — /s, "").replace(/^\s*\[(imagem|pdf): [^\]]*\]\s*$/gm, " "));
  // o agente grava "m:<id do balão>" (3.6): a minha fala (o uuid da linha), a imagem "i:…", o PDF "d:…" ganham o "m:"
  const idMsg = String(info.msg ?? info.id ?? "");
  const a = {acao: "fixada", op, msg: idMsg && !idMsg.startsWith("m:") ? "m:" + idMsg : idMsg, de_msg: DE_CONTRATO[info.de] || info.de_msg || "",
    t_msg: num(info.t) ?? num(info.t_msg) ?? 0, hora_msg: info.hora_msg || horaDe(info.t ?? info.t_msg),
    trecho: cortar(info.trecho ?? vis, TRECHO), texto: [...(info.texto_inteiro != null ? semMarcaSlack(info.texto_inteiro) : texto)].slice(0, TEXTO_MAX).join("")};
  if (extra.alvo) a.alvo = extra.alvo;
  if (extra.substituir) a.substituir = true;
  return a;
}
function novoId(pre, ms = Date.now()) {
  let hex = "";
  try { hex = [...crypto.getRandomValues(new Uint8Array(2))].map(b => b.toString(16).padStart(2, "0")).join(""); }
  catch { hex = Math.floor(Math.random() * 65536).toString(16).padStart(4, "0"); }
  return `${pre}-${Math.round(ms)}-${hex}`;
}

// ---- A tela (com a página: ligar(ctx)) ---------------------------------------------------------------------------
let ctx = null;
const pendentes = new Map();   // chave -> {reg, acao, pc, conversa, estado: espera|mandando|fila|enviado|feito, pedido, sairEm, feitoEm, desde}
let oksRecentes = [];          // [{f (o registro da fixada), em}] os OK dados daqui (o "OK às" do balão)
let ultimas = {};              // conversa -> a última lista do agente (a faixa para ler com o agente antigo)
let estado = vazio();
let posFaixa = 0, folhaI = -1, alvoMenu = null;
const els = {};

function vazio() { return {conversa: "", pc: "", sessao: "", pode: false, ativas: [], faixa: [], selos: {}, oks: {}, linhas: new Map(), porBalao: new Map(), pend: new Set(), nomes: {}}; }
const agoraS = () => Date.now() / 1000;

function lerTudo() { try { const o = JSON.parse((ctx && ctx.store && ctx.store.get(CHAVE)) || "null"); return o && typeof o === "object" ? o : {}; } catch { return {}; } }
function guardar() {
  if (!ctx || !ctx.store) return;
  try { const o = lerTudo(); o.fx = {p: [...pendentes], oks: oksRecentes, ult: ultimas}; ctx.store.set(CHAVE, JSON.stringify(o)); } catch {}
}
function aviso(msg, o = {}) { if (ctx && ctx.avisar) ctx.avisar(msg, o); }
function redesenhar() { if (ctx && ctx.redesenhar) ctx.redesenhar(); else desenharFaixa(); }
const semRede = e => !!(e && (e.rede || e.name === "TypeError" || e.name === "AbortError")) || (ctx && ctx.online && !ctx.online());
function motivo(e, pc = "") {
  const m = String((e && (e.message || e.erro)) || e || "").trim();
  if (/desconhecida|ainda não dá para fazer/i.test(m)) return `o celular desse PC ainda não sabe fixar (${precisa(pc)})`;
  return semCaminho(m) || "o PC não conseguiu";
}
// o código "cheio" da API do konoha ou a frase do agente ("Você já tem 10 fixadas: substituir a mais antiga?")
const ehCheio = e => /\bcheio\b|já tem \d+ fixadas|substituir a mais antiga/i.test(String((e && (e.message || e.erro || e.codigo)) || e || ""));

// Os OK das últimas 24 h que o agente traz (d.msg_fixadas_ok, de qualquer escritor: a Orquestradora, o outro
// aparelho): a fixada fechada e o ok dela, como registros, para o "✓ OK às HH:MM" ser igual no PC e no celular.
function registrosOk(lista, conversa) {
  const out = [], itens = (Array.isArray(lista) ? lista : []).slice(0, OKS_MAX).filter(x => x && num(x.ok_em));
  const regs = registrosDaLista(itens, conversa);
  for (const r of regs) {
    const x = itens.find(y => y.id === r.id);
    out.push(r, {v: 1, id: "ok-" + r.id, acao: "ok", alvo: r.id, conversa: r.conversa, msg: r.msg, quem: "arthur", em: num(x.ok_em)});
  }
  return out;
}

// As minhas ações andando nesta conversa, como registros, e os OK dados daqui (das últimas 24 h).
function registrosLocais(conversa, agora = agoraS()) {
  const k = chaveConversa(conversa), out = [];
  for (const x of oksRecentes) if (x && x.f && chaveConversa(x.f.conversa) === k && agora - num(x.em) < OKS_S)
    out.push(x.f, {v: 1, id: "ok-" + x.f.id, acao: "ok", alvo: x.f.id, conversa: x.f.conversa, msg: x.f.msg, quem: "arthur", em: x.em});
  for (const p of pendentes.values()) if (chaveConversa(p.conversa) === k) out.push(...(p.regs || [p.reg]));
  return out;
}

// Antes de desenhar a conversa (desenharMensagens, depois do Reacoes.preparar): as fixadas da conversa central, os
// selos e a faixa. s: a sessão (com d.msg_fixadas); linhas: as do Chat.montar.
function pintar(s, linhas, agoraMs = Date.now()) {
  const central = !!s && (!ctx || !ctx.ehCentral || ctx.ehCentral(s));
  if (!central) { estado = vazio(); desenharFaixa(); return estado; }
  const pc = s.pc || (ctx && ctx.pcDe ? ctx.pcDe(s) : "") || "", conversa = `${pc}|${s.id}`, k = chaveConversa(conversa);
  const pode = Array.isArray(s.msg_fixadas);
  if (pode && JSON.stringify(ultimas[k] || []) !== JSON.stringify(s.msg_fixadas)) { ultimas = {[k]: s.msg_fixadas.slice(0, 15)}; guardar(); }
  const lista = pode ? s.msg_fixadas : (ultimas[k] || []);
  const doAgente = registrosDaLista(lista, conversa);
  const msgsDoAgente = new Set(doAgente.map(r => semM(r.msg)).filter(Boolean));
  // a minha fixada andando que o agente já trouxe não vale duas vezes
  const minhas = registrosLocais(conversa, agoraMs / 1000).filter(r => !(r.acao === "fixar" && String(r.id).startsWith("local-") && msgsDoAgente.has(semM(r.msg))));
  const d = dobrar([...doAgente, ...registrosOk(s.msg_fixadas_ok, conversa), ...minhas]);
  const msgs = (linhas || []).filter(l => l && (l.tipo === undefined || l.tipo === "msg") && DE_CONTRATO[l.de]);
  const {selos, oks} = casar(msgs, d, conversa, [`${pc}|central`]);
  const porBalao = new Map(Object.entries(selos));
  const mapa = new Map();
  for (const l of msgs) if (fixavel(l)) mapa.set(String(l.id), {id: String(l.id), de: l.de, texto: l.texto || "", t: num(l.t) ?? 0, pc, sessao: s.id});
  const pend = new Set([...pendentes.values()].filter(p => ["espera", "mandando", "fila", "enviado"].includes(p.estado)).flatMap(p => [p.reg.id, p.reg.alvo]).filter(Boolean));
  const nomes = ctx && ctx.nomeHokage ? {hokage: ctx.nomeHokage(s) || "Hokage"} : {};
  estado = {conversa, pc, sessao: s.id, pode, ativas: d.ativas, faixa: [...d.ativas].reverse(), selos, oks, linhas: mapa, porBalao, pend, nomes};
  if (posFaixa >= estado.faixa.length) posFaixa = 0;
  desenharFaixa();
  if (folhaI >= 0) desenharFolha();
  return estado;
}

// O gancho do desenharMensagens: o selo dentro da bolha, antes da hora (como o ☺ das reações); no recado de outra
// sessão, no fim do texto.
function enfeitar(html, l) {
  html = String(html ?? "");
  if (!html || !l) return html;
  const id = String(l.id), f = estado.porBalao.get(id), ok = estado.oks[id] ?? (num(l.ok_em) || null);
  const selo = seloHtml(f, ok, estado.nomes);
  if (!selo) return html;
  const i = html.lastIndexOf('<span class="hora">');
  if (i > 0) return html.slice(0, i) + selo + html.slice(i);
  const j = html.lastIndexOf("</span></div>");
  return j > 0 ? html.slice(0, j) + " " + selo + html.slice(j) : html;
}

function desenharFaixa() {
  const el = els.faixa;
  if (!el) return;
  const lista = estado.faixa;
  el.classList.toggle("hidden", !lista.length);
  el.innerHTML = lista.length ? faixaHtml(lista, posFaixa, {pode: estado.pode, nomes: estado.nomes, pend: estado.pend}) : "";
}
function desenharFolha() {
  const f = els.folha;
  if (!f) return;
  const lista = estado.faixa, item = lista[folhaI];
  f.innerHTML = folhaHtml(lista, folhaI, {pode: estado.pode, naTela: !!(item && naTela(item)), nomes: estado.nomes, pend: estado.pend, pc: estado.pc});
}

// O balão da fixada está na conversa desenhada? (o id dele, pelo selo)
function balaoDe(f) { for (const [id, x] of estado.porBalao) if (x && x.id === f.id) return id; return null; }
const naTela = f => !!balaoDe(f);
function irPara(id) {
  if (ctx && ctx.irPara) return !!ctx.irPara(id);
  const box = ctx && ctx.msgs;
  if (!box || !box.querySelectorAll) return false;
  const el = [...box.querySelectorAll(".linha-msg[data-id],.aviso[data-id]")].find(x => x.dataset && x.dataset.id === id);
  if (!el) return false;
  if (el.scrollIntoView) el.scrollIntoView({block: "center", behavior: "smooth"});
  el.classList.remove("destacada"); void el.offsetWidth; el.classList.add("destacada");
  setTimeout(() => el.classList.remove("destacada"), 1700);
  return true;
}
// O toque na faixa: vai ao balão e passa para a próxima; fora da tela, abre a folha.
function tocarFaixa(fid) {
  const lista = estado.faixa, i = Math.max(0, lista.findIndex(f => f.id === fid)), f = lista[i];
  if (!f) return "nada";
  const b = f.atual !== false ? balaoDe(f) : null;
  if (b && irPara(b)) { posFaixa = lista.length > 1 ? (i + 1) % lista.length : 0; desenharFaixa(); return "foi"; }
  abrirFolha(i);
  return "folha";
}
function abrirFolha(i = posFaixa) {
  if (!els.folha) return;
  folhaI = Math.max(0, Math.min(estado.faixa.length - 1, i));
  desenharFolha();
  els.folha.classList.remove("hidden");
  if (els.fundo) els.fundo.classList.remove("hidden");
  const b = els.folha.querySelector && els.folha.querySelector("[data-fx-fechar]");
  if (b && b.focus) b.focus();
}
function fecharFolha() {
  folhaI = -1;
  if (els.folha) els.folha.classList.add("hidden");
  if (els.fundo) els.fundo.classList.add("hidden");
}
const folhaAberta = () => folhaI >= 0;

// A citação do Responder (a mesma do "↩ Responder" do chat): o cola põe em citando e dá foco no campo.
function citandoDe(f) {
  const nome = f.quem === "hokage" ? (estado.nomes.hokage || "Hokage") : (f.nome || "Hokage");
  const texto = semCaminho(f.trecho || f.titulo || "");
  return {id: "fx:" + f.id, nome: `📌 Fixada · ${nome}`, texto: cortar(texto, 200), mini: "",
          cita: C && C.citacao ? C.citacao({nome: f.nome || nome, hora: f.hora_msg || horaDe(f.t_msg), texto}) : ""};
}

// No toque longo (o abrirMenuBalao, ANTES de medir o menu): os itens Fixar, Desafixar e OK.
function noMenu(linhaEl, menu) {
  const box = els.menu;
  if (!box) return null;
  const id = String((linhaEl && linhaEl.dataset && linhaEl.dataset.id) || (menu && menu.dataset && menu.dataset.id) || "");
  const info = estado.conversa ? estado.linhas.get(id) : null;
  alvoMenu = info || null;
  box.classList.toggle("hidden", !info);
  box.innerHTML = info ? menuHtml(info, estado.porBalao.get(id) || null, estado.pode, estado.pc) : "";
  return info ? {info, fixada: estado.porBalao.get(id) || null} : null;
}

// ---- As ações (otimistas) -----------------------------------------------------------------------------------------
function minhasAtivas() { return estado.ativas.filter(f => f.quem === "arthur"); }
// Fixar o balão (info do mapa). Com 10 minhas, pergunta "Substituir a mais antiga?".
function fixar(info, {substituir = false, ms = Date.now()} = {}) {
  if (!ctx || !info || !estado.pode) { if (info && !estado.pode) aviso(`Não dá para fixar daqui: ${precisa(estado.pc)}.`, {erro: true}); return null; }
  if (estado.porBalao.get(info.id)) return null;                     // já está fixada
  const minhas = minhasAtivas();
  if (minhas.length >= MAX.arthur && !substituir) {
    aviso(TEXTOS.cheio, {erro: true, acao: () => fixar(info, {substituir: true}), rotulo: "Substituir"});
    return "cheio";
  }
  const conversa = estado.conversa, em = Math.round(ms) / 1000;
  const reg = {v: 1, id: novoId("local-fx", ms), acao: "fixar", conversa, central: true, msg: info.id, pedido: "", de_msg: DE_CONTRATO[info.de],
    t_msg: info.t, hora_msg: horaDe(info.t), trecho: acaoDe("fixar", info).trecho, quem: "arthur", onde: "celular", em,
    titulo: cortar(acaoDe("fixar", info).trecho, TITULO), nome: info.de === "eu" ? "Você" : (estado.nomes.hokage || "Hokage"), atual: true};
  const regs = [reg];
  if (minhas.length >= MAX.arthur && substituir)
    regs.unshift({v: 1, id: novoId("local-fx", ms), acao: "tirar", alvo: minhas[0].id, conversa, msg: minhas[0].msg, quem: "arthur", em, motivo: "substituir"});
  return agendar({reg, regs, acao: acaoDe("fixar", info, {substituir: substituir && minhas.length >= MAX.arthur}), conversa}, "📌 Fixada", ms);
}
// Tirar ou dar OK numa fixada ativa (a do agente; a minha ainda na espera é só cancelada).
function fechar(op, fid, {ms = Date.now()} = {}) {
  if (!ctx || !["tirar", "ok"].includes(op)) return null;
  const f = estado.ativas.find(x => x.id === fid);
  if (!f) return null;
  if (!estado.pode) { aviso(`Não dá daqui: ${precisa(estado.pc)}.`, {erro: true}); return null; }
  if (String(f.id).startsWith("local-")) {
    const k = [...pendentes].find(([, p]) => p.reg.id === f.id);
    if (k && k[1].estado === "espera") { pendentes.delete(k[0]); guardar(); redesenhar(); return "cancelada"; }
    aviso("Espere o PC confirmar a fixada e tente de novo.", {erro: true});
    return null;
  }
  const reg = {v: 1, id: novoId("local-fx", ms), acao: op, alvo: f.id, conversa: estado.conversa, msg: f.msg, quem: "arthur", onde: "celular", em: Math.round(ms) / 1000};
  const info = {msg: f.msg, de_msg: f.de_msg, t_msg: f.t_msg, hora_msg: f.hora_msg, trecho: f.trecho, texto: f.trecho};
  return agendar({reg, regs: [reg], acao: acaoDe(op, info, {alvo: f.id}), conversa: estado.conversa, fixada: f}, op === "ok" ? "✓ OK na fixada" : "Fixada tirada", ms);
}
function agendar(p, texto, ms) {
  const chave = p.reg.id;
  // o id que o agente grava (7.3 aceita o "id" proposto): o reenvio depois de fechar a página não grava duas vezes nem
  // volta "Essa fixada já saiu."; e o Desfazer depois de sair manda o "desfazer" desse id
  const acao = {...p.acao, id: novoId("fx", ms)};
  pendentes.set(chave, {...p, acao, pc: String(p.conversa).split("|")[0], estado: "espera", pedido: "", desde: ms, sairEm: ms + ESPERA_MS, feitoEm: 0});
  guardar();
  if (ctx.vibrar) ctx.vibrar();
  // o aviso diz de qual (dois "📌 Fixada" seguidos não viram um só na tela) e some sozinho (o Desfazer do Gmail)
  const f = p.fixada || p.reg, sobre = cortar(semCaminho(f.titulo || f.trecho || ""), 32);
  aviso(sobre ? `${texto} · ${sobre}` : texto, {ok: true, acao: () => desfazer(chave), rotulo: "Desfazer", passa: true});
  const t = (ctx.agendar || ((fn, d) => setTimeout(fn, d)))(() => volta(), ESPERA_MS + 50);
  if (t && t.unref) t.unref();
  redesenhar();
  return chave;
}
// O Desfazer do aviso: a ação que ainda não saiu (ou está na fila sem rede) some sem nada ir ao PC; a que já saiu manda
// o "desfazer" do id dela, que o agente aceita até 8 s depois de gravar (3.6, o mesmo prazo do aviso ao Hokage).
function desfazer(chave, agoraMs = Date.now()) {
  const p = pendentes.get(chave);
  if (!p) return false;
  if (p.estado === "espera" || (p.estado === "fila" && !p.pedido)) { pendentes.delete(chave); guardar(); redesenhar(); return true; }
  if (p.acao.op === "desfazer" || !p.acao.id || agoraMs - p.sairEm > DESFAZER_PC_MS) {
    aviso(p.acao.op === "ok" || p.acao.op === "tirar" ? "Passou o tempo de desfazer: fixe de novo pelo menu do balão." : "Passou o tempo de desfazer: tire pela faixa.", {erro: true});
    return false;
  }
  pendentes.delete(chave);
  const k = novoId("local-fx", agoraMs), reg = {v: 1, id: k, acao: "nada", conversa: p.conversa, quem: "arthur", em: agoraMs / 1000};
  pendentes.set(k, {reg, regs: [], acao: {acao: "fixada", op: "desfazer", alvo: p.acao.id}, conversa: p.conversa, pc: p.pc,
    estado: "mandando", pedido: "", desde: agoraMs, sairEm: agoraMs, feitoEm: 0});
  guardar(); redesenhar();
  enviar(k);
  return true;
}
async function enviar(chave) {
  const p = pendentes.get(chave);
  if (!p || !ctx || !ctx.rpc) return;
  p.estado = "mandando";
  try {
    const id = await ctx.rpc("cel_pedir", {pc: p.pc, tipo: "acao", texto: JSON.stringify(p.acao)});
    if (pendentes.get(chave) !== p) return;
    p.pedido = String(id ?? ""); p.estado = "enviado";
  } catch (e) {
    if (pendentes.get(chave) !== p) return;
    if (semRede(e)) { p.estado = "fila"; guardar(); redesenhar(); return; }
    return falhou(chave, p, e);
  }
  guardar(); redesenhar();
}
function falhou(chave, p, e) {
  pendentes.delete(chave); guardar();
  if (p.acao.op === "fixar" && ehCheio(e)) {
    const info = estado.linhas.get(String(p.reg.msg));
    aviso(TEXTOS.cheio, {erro: true, acao: () => fixar(info || {id: p.reg.msg, de: p.reg.de_msg, t: p.reg.t_msg, texto: p.reg.trecho}, {substituir: true}), rotulo: "Substituir"});
  } else aviso(`${p.acao.op === "fixar" ? TEXTOS.erro : p.acao.op === "ok" ? "Não consegui dar OK" : p.acao.op === "desfazer" ? "Não consegui desfazer" : "Não consegui tirar"}: ${motivo(e, p.pc)}`, {erro: true});
  redesenhar();
}
// A lista do agente já trouxe a minha ação?
function confirmada(p) {
  const lista = ultimas[chaveConversa(p.conversa)];
  if (!Array.isArray(lista)) return false;
  if (p.acao.op === "fixar") return lista.some(x => x && x.quem === "arthur" && semM(x.msg) === semM(p.reg.msg));
  return !lista.some(x => x && x.id === p.reg.alvo);
}
// A cada volta da página (com o Reacoes.volta): a ação que esperou o Desfazer sai, a fila sem rede, o fim de cada pedido.
function volta(agoraMs = Date.now()) {
  if (!ctx) return;
  const pedidos = (ctx.pedidos && ctx.pedidos()) || [], online = !ctx.online || ctx.online();
  let mudou = false;
  for (const [chave, p] of [...pendentes]) {
    if (p.estado === "espera") { if (agoraMs >= p.sairEm && online) enviar(chave); else if (agoraMs >= p.sairEm) { p.estado = "fila"; mudou = true; } continue; }
    if (p.estado === "fila") { if (online) enviar(chave); continue; }
    if (p.estado === "enviado") {
      const ped = pedidos.find(x => x && x.id === p.pedido);
      if (ped && ["erro", "cancelado"].includes(ped.estado)) { falhou(chave, p, ped.erro || "cancelado"); continue; }
      if (ped && ped.estado === "entregue") { p.estado = "feito"; p.feitoEm = agoraMs; mudou = true; }
    }
    if (["enviado", "feito"].includes(p.estado) && (confirmada(p) || (p.estado === "feito" && agoraMs - p.feitoEm > FEITO_MS))) {
      if (p.acao.op === "ok" && p.fixada) oksRecentes = [{f: {...p.fixada, conversa: p.conversa}, em: p.reg.em}, ...oksRecentes.filter(x => x.f && x.f.id !== p.fixada.id)].slice(0, OKS_MAX);
      pendentes.delete(chave); mudou = true;
    }
  }
  if (mudou) { guardar(); redesenhar(); }
}

// ---- Os eventos ---------------------------------------------------------------------------------------------------
function tocarNaFaixa(e) {
  const t = e.target;
  if (!t || !t.closest) return;
  const ab = t.closest("[data-fx-folha]");
  if (ab) { e.preventDefault && e.preventDefault(); const i = estado.faixa.findIndex(f => f.id === ab.dataset.fxFolha); return abrirFolha(i < 0 ? posFaixa : i); }
  const ir = t.closest("[data-fx-ir]");
  if (ir) { e.preventDefault && e.preventDefault(); tocarFaixa(ir.dataset.fxIr); }
}
function tocarNaFolha(e) {
  const t = e.target;
  if (!t || !t.closest) return;
  if (t.closest("[data-fx-fechar]")) return fecharFolha();
  const ver = t.closest("[data-fx-ver]");
  if (ver) { folhaI = Math.max(0, Math.min(estado.faixa.length - 1, Number(ver.dataset.fxVer) || 0)); return desenharFolha(); }
  const op = t.closest("[data-fx-op]");
  if (op && !op.disabled) { fecharFolha(); return fechar(op.dataset.fxOp, op.dataset.fxId); }
  const resp = t.closest("[data-fx-responder]");
  if (resp) { const f = estado.faixa.find(x => x.id === resp.dataset.fxResponder); fecharFolha(); if (f && ctx && ctx.citar) ctx.citar(citandoDe(f)); return; }
  const irm = t.closest("[data-fx-irmsg]");
  if (irm) { const f = estado.faixa.find(x => x.id === irm.dataset.fxIrmsg); fecharFolha(); const b = f && balaoDe(f); if (b) irPara(b); }
}
function tocarNoMenu(e) {
  const b = e.target && e.target.closest ? e.target.closest("[data-fx-menu]") : null;
  const info = alvoMenu;
  if (!b || !info || b.disabled) return;
  const op = b.dataset.fxMenu, f = estado.porBalao.get(info.id);
  if (op === "fixar") fixar(info);
  else if ((op === "tirar" || op === "ok") && f) fechar(op, f.id);
}
function tecla(e) {
  if (!folhaAberta()) return;
  if (e.key === "Escape") { e.preventDefault && e.preventDefault(); e.stopPropagation && e.stopPropagation(); fecharFolha(); }
  else if (e.key === "ArrowLeft" && folhaI > 0) { folhaI--; desenharFolha(); }
  else if (e.key === "ArrowRight" && folhaI < estado.faixa.length - 1) { folhaI++; desenharFolha(); }
}

// Liga a tela: ctx = {doc, msgs (o #dMsgs), menu (o #dMenuBalao), rpc, store {get, set}, avisar(msg, {erro, ok, acao,
// rotulo}), redesenhar(), pedidos(), online(), ehCentral(s), pcDe(s)?, nomeHokage(s)?, citar(citando), irPara(id)?,
// vibrar()?, agendar(fn, ms)?}. Põe a faixa acima do #dMsgs (antes da caixa dele), a folha no body e os itens no menu.
function ligar(c) {
  ctx = c;
  const doc = c.doc;
  if (doc && doc.createElement) {
    const novo = (id, cls, role) => { const el = doc.createElement("div"); el.id = id; el.className = cls + " hidden"; if (role) el.setAttribute("role", role); return el; };
    els.faixa = novo("fxFaixa", "fx-faixa", "region");
    els.faixa.setAttribute("aria-label", "Mensagens fixadas");
    const caixa = c.msgs && c.msgs.parentNode, topo = caixa && caixa.parentNode;
    if (topo && topo.insertBefore) topo.insertBefore(els.faixa, caixa);
    else if (c.msgs && c.msgs.parentNode) c.msgs.parentNode.insertBefore(els.faixa, c.msgs);
    els.fundo = novo("fxFundo", "fx-fundo");
    els.folha = novo("fxFolha", "fx-folha", "dialog");
    els.folha.setAttribute("aria-modal", "true");
    els.folha.setAttribute("aria-label", "Mensagem fixada");
    if (doc.body) { doc.body.appendChild(els.fundo); doc.body.appendChild(els.folha); }
    els.menu = novo("fxMenu", "fx-menu", "group");
    if (c.menu) c.menu.appendChild(els.menu);
    els.faixa.addEventListener("click", tocarNaFaixa);
    els.folha.addEventListener("click", tocarNaFolha);
    els.fundo.addEventListener("click", fecharFolha);
    els.menu.addEventListener("click", tocarNoMenu);
    if (doc.addEventListener) doc.addEventListener("keydown", tecla, true);
  }
  try {   // as ações que não saíram (sem rede, ou a página fechou no meio) voltam à fila
    const o = lerTudo().fx || {};
    for (const [k, p] of o.p || []) if (p && p.reg && p.acao && p.acao.acao === "fixada") pendentes.set(k, {...p, estado: p.estado === "feito" ? "feito" : p.pedido ? "enviado" : "fila"});
    oksRecentes = Array.isArray(o.oks) ? o.oks.filter(x => x && x.f && num(x.em)).slice(0, OKS_MAX) : [];
    ultimas = o.ult && typeof o.ult === "object" ? o.ult : {};
  } catch {}
}

const FixadasMsg = {MAX, CHAVE, PRECISA, precisa, registrosOk, TEXTOS, ESPERA_MS, DE_CONTRATO, valido, dobrar, casar, casador, registrosDaLista, semCaminho, assinHash,
  cabecalho, seloHtml, faixaHtml, folhaHtml, menuHtml, fixavel, acaoDe, citandoDe, chaveConversa,
  ligar, pintar, enfeitar, noMenu, tocarFaixa, abrirFolha, fecharFolha, folhaAberta, fixar, fechar, desfazer, volta, pendentes,
  get estado() { return estado; }, get oksRecentes() { return oksRecentes; }, _eventos: {tocarNaFaixa, tocarNaFolha, tocarNoMenu, tecla},
  _zerar() { ctx = null; pendentes.clear(); oksRecentes = []; ultimas = {}; estado = vazio(); posFaixa = 0; folhaI = -1; alvoMenu = null; for (const k of Object.keys(els)) delete els[k]; }};
if (NO_NODE) module.exports = FixadasMsg;
else raiz.FixadasMsg = FixadasMsg;
})(typeof window !== "undefined" ? window : globalThis);
