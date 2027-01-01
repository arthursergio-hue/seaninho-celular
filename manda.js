"use strict";
// «Manda / Não manda» embaixo do balão do Hokage que pede o «Manda?» de um rascunho, no chat do Hokage do celular (14/12,
// o Arthur às 13h15, sobre o print de um rascunho em bloco de código que termina em «Manda?»: «Aqui devia aparecer um botão
// manda / não manda.»). Monitor e celular iguais: o mesmo da Orquestradora do PC (konoha-local web/manda.js e
// docs/MANDA.md, que vale sobre este arquivo). Em resumo:
//   - a página acha sozinha o pedido (pede): a fala do Hokage termina em «Manda?» (com ou sem negrito; o rodapé da entrega
//     depois dele não conta, 01/01) e tem um bloco de código antes (o ```vivo não conta: o bloco vivo tem os botões dele).
//     Nada muda para a central nem para o agente;
//   - «Manda» sai pela resposta citada de sempre do celular (o enviarLocal da página, direto, sem o ✨ Melhorar), citando o
//     balão («↩ Respondendo a (Hokage, HH:MM): "trecho" — Manda»), com «Desfazer» por 5 s no aviso e no próprio balão (o
//     padrão das fixadas e do Ficar em dia). «Não manda» abre antes o motivo (opcional); sai «Não manda» ou «Não manda:
//     <motivo>». Um envio por vez; o que não sai volta a valer, com o aviso «nada foi mandado»;
//   - a resposta que já está na conversa (respostas) marca e trava o par: o balão dele que cita este pedido e diz manda ou
//     não manda, ou o «manda» solto (sem citação) logo depois do pedido mais novo. Não se toca duas vezes, nem depois de
//     recarregar, nem se ele digitou «manda» na caixa, no PC ou aqui;
//   - nada sai sozinho: só o toque dele. Texto só por textContent (o DOM com createElement); nenhum HTML da conversa.
// A regra pura (pede, veredito, respostas, textoDe) é a MESMA do konoha-local (cópia fiel), presa pelos casos comuns do
// celular/manda-casos.json (byte a byte igual ao manda-casos.json do konoha-local). O que é só do celular: a conversa daqui
// virar a lista do contrato (paraContrato: a citação está no texto da fala, e quem acha o balão citado é a página, como o
// reagir.ligar_citacoes do PC faz no servidor) e a tela. Testes: test_manda.cjs (Node) e test_web_manda.py (Chromium).
(function (raiz) {
"use strict";

// ---- 1. A regra pura, cópia fiel do konoha-local (web/manda.js) ----------------------------------------------------------
const RE_FIM = /(?:^|[\s>(:—–-])(?:\*\*|__|\*|_)?manda\?(?:\*\*|__|\*|_)?\s*$/i;
const RE_VIVO = /```vivo\b[\s\S]*?```/g;
const RE_BLOCO = /```[^\n`]*\n[\s\S]*?```/;
// a resposta dele. «manda»: a mensagem inteira («Manda», «pode mandar», «manda sim», «manda, por favor»); «manda o link
// junto» é pedido, não resposta. «não»: «não manda…» (com o motivo que for) e o «manda não» do ditado
const RE_SIM = /^(pode\s+)?mand(a|e|ar)(\s*,?\s*(sim|já|ja|aí|ai|agora|pode|por\s+favor|pf|pfv))*\s*[!.»"”']*$/u;
const RE_NAO = /^(n[aã]o(\s+pode)?\s+mand(a|e|ar)|mand(a|e)\s+n[aã]o)(?![\p{L}\p{N}])/u;

const fim = t => String(t || "").replace(/\s+$/, "");
// (01/01, a revisão diária do chat) o rodapé que a regra da entrega manda colar DEPOIS da pergunta (a fala de 31/12 11h12
// veio com «ENTREGA: …» embaixo do «Manda?» e ficou sem os botões): as linhas ENTREGA:, TASKDEX: e STATUS:, um caminho de
// arquivo sozinho na linha (C:\…, H:\…, G:/…; o último pedaço sem espaço, com extensão ou a pasta com a barra no fim), um
// link sozinho (http/https, também <…> ou [texto](…)) e as vazias saem do fim antes de procurar a pergunta. O negrito e a
// crase em volta não contam; qualquer outra linha depois do «Manda?» continua sem os botões
const RE_RODAPE = /^\s*(?:(?:ENTREGA|TASKDEX|STATUS):.*|[A-Za-z]:[\\/](?:[^:?*"<>|\r\n]*[\\/])?(?:[^\s\\/:?*"<>|]+|[^\\/:?*"<>|\r\n]*\.[A-Za-z0-9]{1,8})?|<?https?:\/\/[^\s<>]+>?|\[[^\]\r\n]+\]\(https?:\/\/[^\s)]+\))\s*$/;
const rodape = l => !l.trim() || RE_RODAPE.test(l.replace(/\*\*|__|`/g, ""));
function semRodape(texto) {
  const ls = fim(texto).split("\n");
  while (ls.length && rodape(ls[ls.length - 1])) ls.pop();
  return fim(ls.join("\n"));
}
// termina em «Manda?» (com ou sem rascunho), tirado o rodapé
const pergunta = texto => RE_FIM.test(semRodape(texto));
// o pedido: termina em «Manda?» (tirado o rodapé) e tem um bloco de código (o rascunho) antes da pergunta
function pede(texto) {
  const t = semRodape(texto);
  const m = RE_FIM.exec(t);
  return !!m && RE_BLOCO.test(t.slice(0, m.index).replace(RE_VIVO, ""));   // os blocos vivos saem antes: dois seguidos não viram «rascunho»
}
const limpo = t => String(t || "").normalize("NFC").replace(/\*\*|__|~~|`/g, "").replace(/^[\s"'«»“”.,!:;—–-]+/, "").trim().toLowerCase();
// "manda" | "nao" | null
function veredito(texto) {
  const t = limpo(texto);
  if (RE_NAO.test(t)) return "nao";
  if (RE_SIM.test(t)) return "manda";
  return null;
}
// o texto para achar o pedido pelo trecho da citação (o trecho nasce do texto sem as marcas e sem a cerca do bloco)
const chao = t => String(t || "").normalize("NFC").replace(/```[\w-]*\n?/g, " ").replace(/[*_`~>#|"']/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
function pedidoDoTrecho(cita, pedidos) {
  const t = chao(String(cita.trecho || "").replace(/[….\s]+$/, "")).slice(0, 60);
  if (t.length < 8) return null;
  for (let k = pedidos.length - 1; k >= 0; k--) if (chao(pedidos[k].texto).includes(t)) return pedidos[k].id;
  return null;
}
// id do pedido -> {r, hora, de}: a primeira resposta de cada pedido na conversa.
//   - a citada vale para o pedido citado (pelo id que o servidor ligou; sem id, pelo trecho; sem achar, para nenhum);
//   - a solta (sem citação) vale para o pedido mais novo desde a fala anterior dele. Uma fala dele no meio, ou outro
//     «Manda?» do Hokage sem rascunho, tira a vez: o «manda» solto é da pergunta mais nova;
//   - o balão dele que não chegou à central (visto «erro») não responde nada
function respostas(lista) {
  const out = new Map(), pedidos = [];
  let ultimo = null;
  for (const m of lista || []) {
    if (!m || !m.id) continue;
    if (m.de === "hokage") {
      if (pede(m.texto)) { pedidos.push({id: m.id, texto: m.texto}); ultimo = m.id; }
      else if (pergunta(m.texto)) ultimo = null;
      continue;
    }
    if (m.de !== "eu" || m.visto === "erro") continue;
    const r = veredito(m.texto), c = m.cita && typeof m.cita === "object" ? m.cita : null;
    const alvo = !c ? ultimo : c.id ? (pedidos.some(p => p.id === c.id) ? c.id : null) : pedidoDoTrecho(c, pedidos);
    if (r && alvo && !out.has(alvo)) out.set(alvo, {r, hora: String(m.hora || "").slice(-5), de: m.id});
    ultimo = null;
  }
  return out;
}
const textoDe = (r, motivo) => r === "manda" ? "Manda" : (String(motivo || "").trim() ? `Não manda: ${String(motivo).trim()}` : "Não manda");

// ---- 2. A conversa do celular na lista do contrato (só do celular) -------------------------------------------------------
// No PC, o servidor já entrega cada fala com "de" (hokage/eu/outra), a "hora" e a "cita" ligada ao balão citado (o
// reagir.ligar_citacoes). Aqui a conversa vem do agente (conversa.py: "claude", "eu", "sessao"), a citação está no começo do
// texto da fala dele e a página acha o balão citado do mesmo jeito do PC: o trecho (sem marcas, até 80 letras) dentro do
// texto de um balão do mesmo autor, de antes; na mesma hora primeiro; sem a hora, só um trecho de 8 letras ou mais.
const txt = v => (v == null ? "" : String(v));
const objeto = v => !!v && typeof v === "object" && !Array.isArray(v);
const cps = t => Array.from(txt(t));
const temAlgo = v => (Array.isArray(v) ? v.length > 0 : !!v);
const dois = n => String(n).padStart(2, "0");
const horaPadrao = t => { const n = Number(t); if (!n) return ""; const d = new Date(n * 1000); return `${dois(d.getHours())}:${dois(d.getMinutes())}`; };
const horaCurta = h => { const m = /(\d{1,2})[:h](\d{2})\s*$/.exec(txt(h)); return m ? `${dois(Number(m[1]))}:${m[2]}` : ""; };

// As marcas que a recepção põe na frente da fala dele (as mesmas do historico.js e do grupo.js)
const MONITOR = /^\s*\[Monitor geral(?![\p{L}\p{N}_])[^\]\n]*\]\s*/u;
const VOZ = /^\s*\[Voz(?![\p{L}\p{N}_])[^\]\n]*\]\s*/u;
const DO_CELULAR = /^\s*Do Arthur, pelo celular(?![\p{L}\p{N}_])(?:\s*\[cel:[^\]\n]*\])?\s*:?\s*/iu;
const semRecepcao = t => txt(t).replace(/\r\n?/g, "\n").replace(MONITOR, "").replace(VOZ, "").replace(DO_CELULAR, "");
// a citação: a do celular (Chat.citacao: "(nome, HH:MM)") e a do PC (reagir.linha_citacao: com ou sem a hora); o "—" ou a
// quebra de linha separam o texto
const CITA = /^\s*(?:>\s*)?↩\uFE0F?\s*Respondendo a \(([^()\r\n]{1,80}?)(?:,\s*(\d{1,2}[:h]\d{2}))?\):?\s*"([^"\r\n]{0,400})"\s*(?:[—–-]\s*)?([\s\S]*)$/u;
function lerCita(texto) {
  const t = txt(texto), m = CITA.exec(t);
  if (!m) return {cita: null, texto: t.trim()};
  return {cita: {nome: m[1].trim(), hora: horaCurta(m[2]), trecho: m[3]}, texto: m[4].trim()};
}
// a marca do @ no fim (arroba.js / origem.py) e os anexos ([imagem: …], [pdf: …]) não são o que ele escreveu
const MARCA_ARROBA = /\s*\[para @[^\]\n]*·\s*encaminhada pelo Monitor: não reenvie, só complemente se precisar\]\s*$/u;
const ANEXO = /^[ \t]*\[(?:imagem|pdf):[^\]\n]*\][ \t]*$/gimu;
const semExtras = t => txt(t).replace(MARCA_ARROBA, "").replace(ANEXO, "").trim();

// O semMarcas do PC (reagir.sem_marcas): o texto sem as marcas do markdown
function semMarcas(t) {
  let s = txt(t);
  for (const [r, por] of [[/```[\w-]*\n?/g, ""], [/`([^`\n]*)`/g, "$1"], [/\*\*|__|~~/g, ""], [/^#{1,6}\s+/gm, ""],
    [/^\s*>\s?(?:\[![A-Za-z]+\]\s*)?/gm, ""], [/\[([^\]\n]+)\]\([^)\n]+\)/g, "$1"]]) s = s.replace(r, por);
  return s;
}
// o texto para achar o balão citado (reagir._chao do PC): NFC, aspas duplas como simples, sem marcas, espaços juntos,
// minúsculas. (O `chao` da regra pura, acima, é o do pedidoDoTrecho do PC: os dois existem lá também.)
const chaoCita = t => txt(t).normalize("NFC").replace(/"/g, "'").replace(/[*_`~>#|]/g, " ").split(/\s+/).filter(Boolean).join(" ").toLowerCase();

// quem foi citado (reagir.ligar_citacoes): "eu", "hokage" ou "outra". O celular cita o próprio balão como "minha mensagem"
// e o do Hokage como "Claude"; o PC, como "Você" e "Hokage"; a central do outro PC vem como "Hokage · notebook"
function quem(nome, nomeCentral) {
  const n = chaoCita(nome).split(" · ")[0].trim(), c = chaoCita(nomeCentral).split(" · ")[0].trim();
  if (["você", "voce", "arthur", "eu", "minha mensagem"].includes(n)) return "eu";
  return n === "hokage" || n === "claude" || (!!c && n === c) ? "hokage" : "outra";
}
const FOTO_CEL = /^foto (\S+)(?:: ([\s\S]*))?$/u;                                       // Chat.citacao: "foto <nome>: trecho"
const FOTO_PC = /^(?:📷 )?(?:\d+ )?(?:fotos?|imagem|imagens|pdf)(?: \S+)?$/iu;          // reagir.citacao_de: "foto", "2 fotos", "PDF"
// O balão citado entre os de antes do mesmo autor, ou null
function acharCitado(cita, antes) {
  const hora = horaCurta(cita.hora);
  let tr = txt(cita.trecho).trim(), soFoto = FOTO_PC.test(tr);
  const fc = FOTO_CEL.exec(tr);
  if (fc) { tr = txt(fc[2]).trim(); soFoto = !tr; }
  if (soFoto) {
    const com = antes.filter(x => x._foto), mesma = com.filter(x => x.hora === hora);
    const vale = mesma.length ? mesma : com;
    return vale.length ? vale[vale.length - 1] : null;
  }
  const t = cps(chaoCita(tr.replace(/[…. ]+$/u, ""))).slice(0, 80).join("");
  if (!t) return null;
  const achadas = antes.filter(x => x._chao.some(c => c.includes(t)));
  const mesma = achadas.filter(x => x.hora === hora);
  const vale = mesma.length ? mesma : cps(t).length >= 8 ? achadas : [];   // sem a hora, um "ok" não aponta um balão
  return vale.length ? vale[vale.length - 1] : null;
}
const FOTOS = ["fotos", "minis", "mini", "grandes", "grande", "n_imagens", "docs", "imagens", "pdfNome"];
const temFoto = l => FOTOS.some(k => temAlgo(l[k]));
// a fala do Hokage (o Claude da central), sem o cartão de permissão e a linha da orquestra
const ehHokage = l => objeto(l) && (!l.tipo || l.tipo === "msg") && l.de === "claude" && !l.permissao && !l.orqPedido
  && !/^perm:/.test(txt(l.id));

// As linhas do chat (Chat.montar + Arroba.injetar) na lista do contrato: [{id, de: "hokage"|"eu"|"outra", texto, hora,
// cita?: {nome, hora, trecho, id?}, visto?: "erro"}]. o = {horaDe(t), nomeCentral, origemDe(l)}: o origemDe
// (Grupo.origemDe) diz que a fala "eu" foi digitada por outra sessão ou rotina na central (não é dele). O balão dele que
// não chegou (⚠, o sinal "erro" do Chat.montar) vai com o visto "erro" do PC: não responde nada; o que espera (🕓, a fila
// sem rede) responde.
function paraContrato(linhas, o = {}) {
  o = o || {};
  const horaDe = typeof o.horaDe === "function" ? o.horaDe : horaPadrao;
  const out = [], de = {hokage: [], eu: [], outra: []};
  const junta = (k, l, texto, extra = {}) => {
    const it = {id: txt(l.id), de: k, texto, hora: horaCurta(horaDe(l.t)), ...extra};
    out.push(it);
    de[k].push({id: it.id, hora: it.hora, _chao: [chaoCita(texto), chaoCita(semMarcas(texto))], _foto: temFoto(l)});
  };
  for (const l of Array.isArray(linhas) ? linhas : []) {
    if (!objeto(l) || (l.tipo && l.tipo !== "msg") || !l.id) continue;
    if (ehHokage(l)) { junta("hokage", l, txt(l.texto)); continue; }
    if (l.de === "eu" && !l.orqPedido) {
      let outro = null;
      try { outro = typeof o.origemDe === "function" ? o.origemDe(l) : null; } catch (e) { outro = null; }
      if (outro) { junta("outra", l, txt(outro.texto)); continue; }
      const {cita, texto} = lerCita(semRecepcao(l.texto));
      const extra = l.sinal === "erro" ? {visto: "erro"} : {};
      if (cita) {
        const alvo = acharCitado(cita, de[quem(cita.nome, o.nomeCentral)]);
        extra.cita = {nome: cita.nome, hora: cita.hora, trecho: cita.trecho, ...(alvo ? {id: alvo.id} : {})};
      }
      junta("eu", l, semExtras(texto), extra);
      continue;
    }
    if (l.de === "sessao" && !l.orqPedido) junta("outra", l, txt(l.texto));
    // o resto (o aviso das ferramentas, a linha do @, o cartão de permissão) não conta
  }
  return out;
}
// A resposta citada ao balão l (o mesmo Chat.citacao do ↩ do celular, com o nome do PC: "Hokage"), e o texto do toque. O
// trecho sai sem as marcas do markdown e sem a cerca do bloco, como o reagir.citacao_de do PC: a central recebe a MESMA
// linha que receberia do Konoha (e o balão daqui mostra «Rascunho para a Rachel: Oi, Rachel!…», sem os ```)
function citacaoDe(l, horaDe) {
  const C = chatMod();
  const hora = (typeof horaDe === "function" ? horaDe : horaPadrao)(l && l.t), limpo = semMarcas(l && l.texto);
  if (C && typeof C.citacao === "function") return C.citacao({nome: NOME, hora, texto: limpo});
  const trecho = limpo.replace(/\s+/g, " ").trim().replace(/"/g, "'") || "mensagem";
  return `↩ Respondendo a (${NOME}, ${hora}): "${trecho.length > 200 ? trecho.slice(0, 199).trimEnd() + "…" : trecho}"`;
}
const corpoDe = (l, r, motivo, horaDe) => `${citacaoDe(l, horaDe)} — ${textoDe(r, motivo)}`;
const NOME = "Hokage";
let ChatMod = null;
function chatMod() {
  if (ChatMod) return ChatMod;
  if (raiz.Chat && typeof raiz.Chat.citacao === "function") return (ChatMod = raiz.Chat);
  if (typeof module !== "undefined" && module.exports && typeof require === "function") {
    try { return (ChatMod = require("./chat.js")); } catch (e) { /* sem o chat.js: a cópia acima */ }
  }
  return null;
}

// ---- 3. Na página ----------------------------------------------------------------------------------------------------------
const ESPERA_MS = 5000;   // o «Desfazer» (o mesmo prazo do PC e das fixadas daqui)
const espera = () => Number(raiz.__mandaEsperaMs) > 0 ? Number(raiz.__mandaEsperaMs) : ESPERA_MS;   // os testes encurtam
const ROTULO = {manda: "Manda", nao: "Não manda"};
let ctx = null;
let daConversa = new Map();   // as respostas que já estão na conversa (a cada desenho)
const local = new Map();      // id do balão -> {fase: "motivo"|"espera"|"indo"|"foi", r, motivo, hora, focar?}
let pendente = null;          // o envio que espera o Desfazer ou está saindo (um por vez)
let vista = null;             // {s, pedem: Map id -> linha, pedidos: [{id, texto}]}: a conversa do Hokage desenhada agora

const fn = v => typeof v === "function";
const chamar = (f, ...a) => { try { return fn(f) ? f(...a) : undefined; } catch (e) { return undefined; } };
const avisar = (msg, o) => chamar(ctx && ctx.avisar, msg, o || {});
const horaDeCtx = t => (ctx && fn(ctx.horaDe) ? ctx.horaDe(t) : horaPadrao(t));
const hhmm = () => horaPadrao(Date.now() / 1000);
const docDe = () => (ctx && ctx.doc) || (typeof document !== "undefined" ? document : null);

function estado(id) {
  const c = daConversa.get(id);
  if (c) return {fase: "foi", r: c.r, hora: c.hora};   // a conversa manda (vale também no outro aparelho e depois de recarregar)
  return local.get(id) || {fase: "livre"};
}
// a marca do que está pintado: o par só se repinta quando muda (o redesenho do chat não troca o botão debaixo do dedo)
const marca = s => `${s.fase}|${s.r || ""}|${s.hora || ""}`;

// A cada desenho do chat (antes do innerHTML): as respostas da conversa e os pedidos. Só na conversa do Hokage. Os pares que
// já estão na tela (o chat não refez o HTML) se repintam aqui, se o estado deles mudou.
function preparar(s, linhas) {
  if (!ctx || !objeto(s) || !chamar(ctx.ehCentral, s)) { vista = null; return; }
  const o = {horaDe: horaDeCtx, nomeCentral: chamar(ctx.nomeCentral, s) || "", origemDe: ctx.origemDe};
  const lista = paraContrato(linhas, o);
  daConversa = respostas(lista);
  const pedem = new Map(), pedidos = [];
  // 30/12 (2ª revisão do «— novo —»): a fala que veio do cache de outra sessão da central (a de antes da troca, l.outra_sessao,
  // do ChatVisto.comCache) não ganha o par: o toque iria à sessão nova, que não escreveu aquele rascunho
  for (const l of Array.isArray(linhas) ? linhas : []) if (ehHokage(l) && pede(l.texto) && !l.outra_sessao) { pedem.set(txt(l.id), l); pedidos.push({id: txt(l.id), texto: txt(l.texto)}); }
  for (const [id, x] of [...local]) {
    if (x.fase !== "foi") continue;
    if (daConversa.has(id)) local.delete(id);   // já chegou: vale a da conversa
    // o balão dele com a resposta terminou em erro (não chegou à central): o par volta a valer
    else if (lista.some(m => m.de === "eu" && m.visto === "erro" && m.cita && (m.cita.id ? m.cita.id === id : pedidoDoTrecho(m.cita, pedidos) === id))) local.delete(id);
  }
  vista = {s, pedem, pedidos};
  const msgs = ctx.msgs;
  if (msgs && fn(msgs.querySelectorAll)) for (const g of msgs.querySelectorAll(".mnd[data-mnd]")) {
    const l = pedem.get(g.dataset.mnd);
    if (!l) continue;
    g._m = l;
    if (g._marca !== marca(estado(g.dataset.mnd))) pintar(g, l);
  }
}

// Depois do innerHTML do chat: o par embaixo de cada balão do Hokage que pede (antes da hora). Devolve quantos pôs.
function enfeitarDom(caixa) {
  if (!vista || !caixa || !fn(caixa.querySelectorAll)) return 0;
  let n = 0;
  for (const el of caixa.querySelectorAll(".linha-msg[data-id]")) {
    const l = vista.pedem.get(el.dataset.id);
    if (!l) continue;
    const b = [...el.children].find(x => x.classList && x.classList.contains("bolha"));
    if (!b || [...b.children].some(x => x.classList && x.classList.contains("mnd"))) continue;
    const g = montar(l, el.ownerDocument || docDe());
    b.insertBefore(g, [...b.children].find(x => x.classList && x.classList.contains("hora")) || null);
    b.classList.add("tem-manda");
    n++;
  }
  return n;
}

const el = (doc, tag, classe, texto) => {
  const e = doc.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== undefined) e.textContent = texto;
  return e;
};
function montar(l, doc) {
  const g = el(doc, "div", "mnd");
  g.dataset.mnd = txt(l.id);
  g.setAttribute("role", "group");
  g.setAttribute("aria-label", "Responder ao rascunho: manda ou não manda");
  g._m = l;
  pintar(g, l);
  return g;
}
// o toque logo depois de arrastar o balão (responder) ou do toque longo (menu) não é toque
const arrastou = () => { const h = chamar(ctx && ctx.arrastouHa); return typeof h === "number" && h < 350; };
function pintar(g, l) {
  const doc = g.ownerDocument || docDe(), id = txt(l.id);
  const s = estado(id), trava = s.fase === "espera" || s.fase === "indo" || s.fase === "foi";
  const linha = el(doc, "div", "mnd-linha");
  for (const r of ["manda", "nao"]) {
    const b = el(doc, "button", "mnd-bt mnd-" + r, ROTULO[r]);
    b.type = "button";
    const on = s.r === r && s.fase !== "livre";
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", String(on));
    b.disabled = trava;
    b.title = r === "manda" ? "Mandar ao Hokage «Manda», citando este rascunho (Desfazer por 5 s)" : "Mandar ao Hokage «Não manda», com um motivo se quiser";
    b.onclick = e => { e.stopPropagation(); if (arrastou()) return; r === "manda" ? escolher(g._m || l, "manda") : abrirMotivo(g._m || l); };
    linha.append(b);
  }
  const msg = el(doc, "span", "mnd-msg");
  msg.setAttribute("role", "status");
  if (s.fase === "espera") {
    msg.textContent = `«${textoDe(s.r, s.motivo)}» sai em 5 s`;
    const d = el(doc, "button", "mnd-link", "Desfazer");
    d.type = "button";
    d.onclick = e => { e.stopPropagation(); desfazer(); };
    linha.append(msg, d);
  } else if (s.fase === "indo") { msg.textContent = "Mandando…"; linha.append(msg); }
  else if (s.fase === "foi") { msg.textContent = `Você respondeu «${ROTULO[s.r]}»${s.hora ? " às " + s.hora : ""}`; msg.classList.add("ok"); linha.append(msg); }
  const nos = [linha];
  if (s.fase === "motivo") nos.push(caixaMotivo(g, l, s));
  g.replaceChildren(...nos);
  g.classList.toggle("feito", s.fase === "foi");
  g._marca = marca(s);
}
// foco: o que recebe o foco depois (o botão que ele apertou sumiu no redesenho: no teclado, o foco não cai no body). No
// toque, o foco vai DENTRO do toque (o iPhone só abre o teclado assim), e o motivo rola para ficar à vista.
function repintar(id, foco) {
  const msgs = ctx && ctx.msgs;
  if (!msgs || !fn(msgs.querySelectorAll)) return;
  for (const g of msgs.querySelectorAll(".mnd[data-mnd]")) {
    if (g.dataset.mnd !== id || !g._m) continue;
    pintar(g, g._m);
    const alvo = foco && g.querySelector(foco);
    if (alvo) {
      try { alvo.focus({preventScroll: true}); } catch (e) { alvo.focus(); }
      if (alvo.classList.contains("mnd-campo") && alvo.parentNode) aVista(alvo.parentNode);
    }
  }
}
// o motivo aberto pelo toque dele: o foco no campo agora (não no setTimeout do redesenho)
function abrirComFoco(id) {
  const x = local.get(id);
  if (x) x.focar = false;
  repintar(id, ".mnd-campo");
}

function caixaMotivo(g, l, s) {
  const doc = g.ownerDocument || docDe(), id = txt(l.id);
  const f = el(doc, "div", "mnd-motivo");
  const campo = el(doc, "input", "mnd-campo");
  campo.type = "text"; campo.maxLength = 500; campo.placeholder = "Motivo (opcional): o que mudar ou por que não";
  campo.setAttribute("aria-label", "Motivo do «Não manda» (opcional)");
  campo.setAttribute("enterkeyhint", "send");
  campo.autocomplete = "off";
  campo.value = s.motivo || "";
  campo.oninput = () => { const x = local.get(id); if (x) x.motivo = campo.value; };
  const vai = el(doc, "button", "mnd-vai", "Mandar «Não manda»");
  vai.type = "button";
  const sai = el(doc, "button", "mnd-sai", "Cancelar");
  sai.type = "button";
  const fechar = () => { local.delete(id); repintar(id, ".mnd-nao"); };
  vai.onclick = e => { e.stopPropagation(); escolher(g._m || l, "nao", campo.value); };
  sai.onclick = e => { e.stopPropagation(); fechar(); };
  campo.onkeydown = e => {
    if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); e.stopPropagation(); escolher(g._m || l, "nao", campo.value); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fechar(); }
  };
  f.append(campo, vai, sai);
  // o foco e a rolagem só quando ELE abre: o toque e o Desfazer põem o foco na hora (abrirComFoco); aqui, só o motivo que
  // volta sozinho depois de um envio que não saiu. O redesenho do chat não puxa o foco nem o teclado
  if (s.focar) {
    s.focar = false;
    setTimeout(() => { if (!campo.isConnected) return; aVista(f); try { campo.focus({preventScroll: true}); } catch (e) { campo.focus(); } }, 0);
  }
  return f;
}
// o motivo nasce embaixo do balão: a conversa rola só o necessário para ele ficar à vista
function aVista(no) {
  const conv = ctx && ctx.msgs;
  if (!conv || !fn(conv.getBoundingClientRect) || !conv.contains(no)) { if (fn(no.scrollIntoView)) no.scrollIntoView({block: "nearest"}); return; }
  const r = no.getBoundingClientRect(), c = conv.getBoundingClientRect();
  if (r.bottom > c.bottom) conv.scrollTop += Math.ceil(r.bottom - c.bottom + 8);
  else if (r.top < c.top) conv.scrollTop -= Math.ceil(c.top - r.top + 8);
}
function abrirMotivo(l) {
  const id = txt(l.id);
  if (pendente) { avisar("Espere o envio anterior sair (ou desfaça ele antes).", {erro: true}); return; }
  if (estado(id).fase === "foi") return;
  const x = local.get(id);
  if (x && x.fase === "motivo") { local.delete(id); repintar(id, ".mnd-nao"); return; }   // o segundo toque fecha
  local.set(id, {fase: "motivo", r: "nao", motivo: (x && x.motivo) || ""});
  chamar(ctx && ctx.vibrar);
  abrirComFoco(id);
}

// Os avisos daqui na fila do chat: o «Vou mandar…» com o Desfazer não fica na tela depois de desfeito ou de sair (a fila
// do aviso mostraria um Desfazer que não vale mais, e o «Desfeito» chegaria por cima do envio seguinte). Antes de um aviso
// novo, os de antes saem.
const meus = new Set();
function aviso(msg, o) {
  for (const m of meus) chamar(ctx && ctx.tirarAviso, m);
  meus.clear();
  meus.add(msg);
  avisar(msg, o);
}
function tirar(msg) { if (meus.delete(msg)) chamar(ctx && ctx.tirarAviso, msg); }

function desfazer() {
  const p = pendente;
  if (!p || p.fase !== "espera") return false;
  clearTimeout(p.tid);
  pendente = null;
  voltar(p);
  if (p.r === "nao") abrirComFoco(p.id);   // o «Não manda» volta com o motivo e o foco nele
  else repintar(p.id, ".mnd-manda");
  aviso("Desfeito: nada foi mandado.", {ok: true});
  return true;
}
// o que não saiu volta a ser escolha dele: o «Não manda» reabre o motivo com o texto que ele tinha escrito
function voltar(p) {
  if (p.r === "nao") local.set(p.id, {fase: "motivo", r: "nao", motivo: p.motivo || "", focar: true});
  else local.delete(p.id);
}
function escolher(l, r, motivo) {
  const id = txt(l.id);
  if (pendente) { avisar("Espere o envio anterior sair (ou desfaça ele antes).", {erro: true}); return false; }
  if (estado(id).fase === "foi") return false;   // já respondido: não vai duas vezes
  const s = vista && vista.s;
  if (!s || !ctx || !fn(ctx.enviar)) return false;
  const nao = chamar(ctx.semEnvio, s);
  if (nao) { aviso(`Não dá para mandar daqui agora: ${nao}`, {erro: true}); return false; }
  const texto = textoDe(r, motivo);
  const p = pendente = {id, r, motivo: txt(motivo).trim(), fase: "espera", tid: 0, s, l};
  p.aviso = `Vou mandar ao Hokage: «${texto}», citando o rascunho.`;
  local.set(id, p);
  chamar(ctx.vibrar);
  repintar(id, ".mnd-link");   // no teclado, o foco vai ao Desfazer do balão
  // o Desfazer do aviso vale só para ESTE envio (o aviso velho de um envio já desfeito não cancela o seguinte)
  aviso(p.aviso, {ok: true, acao: () => { if (pendente === p) desfazer(); }, rotulo: "Desfazer", passa: true});
  p.tid = setTimeout(() => sair(p, texto), espera());
  return true;
}
// a resposta que entrou na conversa durante a espera (digitada na caixa, no PC ou aqui) vale: não vai de novo
function largar(p) {
  pendente = null;
  local.delete(p.id);
  repintar(p.id);
  aviso("Este rascunho já tem resposta na conversa: não mandei de novo.", {ok: true});
}
async function sair(p, texto) {
  if (pendente !== p) return;
  if (daConversa.has(p.id)) { largar(p); return; }
  p.fase = "indo";
  tirar(p.aviso);   // passou o prazo: o Desfazer do aviso não vale mais
  repintar(p.id);
  let res;
  try { res = await ctx.enviar(corpoDe(p.l, p.r, p.motivo, horaDeCtx), p.s); }
  catch (e) { res = {ok: false, msg: txt((e && e.message) || e)}; }
  if (pendente !== p) return;
  pendente = null;
  if (res && res.ok) {
    p.fase = "foi"; p.hora = hhmm();
    if (res.fila) aviso(`«${texto}» espera a rede: sai sozinho quando ela voltar.`, {ok: true});
  } else {
    voltar(p);
    aviso(`«${texto}» não saiu: nada foi mandado${res && res.msg ? ` (${res.msg})` : ""}. Tente de novo.`, {erro: true});
  }
  repintar(p.id);
}

// ctx = {doc, msgs (#dMsgs), ehCentral(s), nomeCentral(s), origemDe(l), horaDe(t), enviar(corpo, s) -> Promise<{ok, fila?,
// msg?}>, semEnvio(s) -> "" ou o porquê, avisar(msg, o), tirarAviso(msg), arrastouHa(), vibrar()}
function ligar(c) {
  ctx = objeto(c) ? {...c} : null;
  return ctx;
}

const Manda = {
  // a regra pura (a mesma do konoha-local) e o que é só do celular
  pede, pergunta, veredito, respostas, textoDe, chao, pedidoDoTrecho,
  paraContrato, lerCita, semRecepcao, semMarcas, chaoCita, quem, citacaoDe, corpoDe, ESPERA_MS, NOME,
  // a página
  ligar, preparar, enfeitarDom, desfazer,
  // com ele DENTRO do motivo (o foco no campo ou nos botões dele), o chat não troca os balões (o escrevendoEm da página só
  // vê o campo). O motivo aberto e largado não congela o chat: o texto fica guardado aqui e o redesenho o devolve
  editando: () => { const d = docDe(), a = d && d.activeElement; return !!(a && fn(a.closest) && a.closest(".mnd-motivo")); },
  // a página (que só se recarrega indo para o fundo, «se não houver nada a perder») espera o envio esperando o Desfazer ou
  // saindo e o motivo com texto; o motivo aberto e vazio não prende (o «segura» do PC)
  ocupado: () => !!pendente || [...local.values()].some(x => x.fase === "motivo" && txt(x.motivo).trim()),
  estado: id => { const s = estado(txt(id)); return {fase: s.fase, r: s.r, hora: s.hora, motivo: s.motivo}; },
  _zerar() { if (pendente) clearTimeout(pendente.tid); pendente = null; local.clear(); meus.clear(); daConversa = new Map(); vista = null; ctx = null; },
};
if (typeof module !== "undefined" && module.exports) module.exports = Manda;
else raiz.Manda = Manda;
})(typeof window !== "undefined" ? window : globalThis);
