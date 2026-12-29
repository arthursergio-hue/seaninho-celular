"use strict";
// As últimas mensagens do chat do Hokage no celular (08/12/2026, pedido do Arthur às 06h38 no chat da Orquestradora:
// «adicionar aqui no chat o comando de seta para cima buscar os últimos comandos»; o detalhe do Hokage-win: no celular, um
// botão de histórico, o relógio, que abre a lista das últimas e põe a escolhida na caixa, sem mandar).
//
// De onde vêm as últimas (juntadas, a mais nova em cima, cada texto uma vez só, até 50):
//   1. as do PC: o que o Arthur mandou pelo «Mandar» da Orquestradora (konoha-local; %LOCALAPPDATA%\konoha-local\
//      chat-historico.json), que o agente com o historico_celular.py publica em hoje.painel.chat_historico;
//   2. SÓ DE RESERVA, quando o PC da conversa aberta (o s.pc) não publica a 1 (o agente antigo): as falas do Arthur na
//      conversa do Hokage que o celular já recebe (s.conversa, de "eu"), sem as marcas que a recepção, o @ e a citação
//      põem ([Monitor geral · …], ↩ Respondendo a…, a tarefa citada "> **…**", a marca do @, [imagem: …]) e sem o que ele
//      não digitou (o cartão de decisão, o lote montado, a cópia do @, a fala de outra sessão ou de rotina, pelo
//      Grupo.origemDe, e o que só sai por botão: o «continuar» do cartão de limite, o «Por que parou?» e o «Continuar» do
//      card Tarefas). Com a 1 do PC dela no ar, a conversa não entra: ela repetiria a mesma mensagem com as marcas (achado
//      do cético de 08/12). O PC que publica não cala a conversa do outro (o notebook no agente antigo e o WIN no novo:
//      a lista tem as do WIN e a conversa do notebook; revisão do PR #72);
//   3. as que este celular mandou ao Hokage (localStorage "orq.historico.v1", {"v":1,"itens":[{t,texto}]}: o mesmo formato
//      do arquivo do PC, até 50, a mais nova no fim, sem duas seguidas iguais depois de tirar os espaços das pontas), pelo
//      limpar: sem a citação, a marca do @ e o "Segue a imagem." que o «✎ Editar» devolve à caixa.
// Sem o agente novo valem a 2 e a 3: nada quebra, só a lista fica com as falas que a conversa publicada ainda tem.
//
// "Não crie, copie":
//   - o botão dentro da caixa, à direita do texto: o ícone dentro da pílula de texto do WhatsApp (a câmera no fim do campo,
//     que sai quando se começa a escrever), no tamanho do @ deste app (arroba.js: 36 px à vista + o ::after de 4 px = 44 px
//     de toque). Com texto na caixa ele sai: a frase não perde largura e a conta do @ da página não pisca;
//   - o desenho do ícone: o "history" do Lucide (o relógio com a seta que volta), no traço 1,9 dos ícones do rodapé;
//   - a lista: a área de transferência do Gboard (o ícone abre as últimas copiadas; o toque põe no campo e não manda), no
//     desenho da lista do @ deste app (arroba.js .ar-lista: no fluxo, em cima da caixa, que o teclado do iPhone não cobre;
//     até 38vh, o cabeçalho "nome · nota", itens de 48 px; ↑ ↓ Enter Esc no teclado físico);
//   - o rascunho que não se perde: o ↓ da Orquestradora do PC volta ao que ele escrevia; aqui também (↓ no teclado
//     físico) e, se ele apagou a caixa depois de andar pelas últimas, a lista mostra "Seu rascunho" no alto, para voltar;
//   - ↑ e ↓ no teclado físico (iPad), como na Orquestradora do PC e no histórico do bash: ↑ com o cursor no começo (ou a
//     caixa vazia) traz a anterior, ↑ de novo a de antes, ↓ volta até o rascunho.
// Todo texto entra por textContent e o DOM é montado com createElement (o ícone também): nenhum HTML vindo de fora.
// Contas puras testadas no Node (test_historico.cjs); a tela, no Chromium (test_web_historico.py).
(function (raiz) {
"use strict";

const MAX = 50, MAX_TEXTO = 4000, CHAVE = "orq.historico.v1", CAMPO_PC = "chat_historico";
const ROTULO = "Últimas mensagens", VAZIO = "Nada mandado ainda", DICA = "toque para pôr na caixa";
const RASCUNHO = "Seu rascunho";
const MARCA_FIM = "encaminhada pelo Monitor: não reenvie, só complemente se precisar";   // arroba.js MARCA_FIM (origem.py:84)

const txt = v => (v == null ? "" : String(v));
const objeto = v => !!v && typeof v === "object" && !Array.isArray(v);
const arr = v => (Array.isArray(v) ? v : []);
const fn = v => typeof v === "function";
const num = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
// a mesma mensagem: as pontas sem espaço (o contrato do PC); para juntar as três fontes, os espaços de dentro também juntos
const pontas = t => txt(t).trim();
const chaveDe = t => txt(t).replace(/\s+/g, " ").trim();

// ---- 1. O texto que ele digitou, a partir da fala da conversa ---------------------------------------------------------
// O \b do Python depois de uma palavra é o (?![\p{L}\p{N}_]) (como no grupo.js)
const MONITOR = /^\s*\[Monitor geral(?![\p{L}\p{N}_])[^\]\n]*\]\s*/u;            // a recepção que digitou o que ficou na caixa
const VOZ = /^\s*\[Voz(?![\p{L}\p{N}_])[^\]\n]*\]\s*/u;                           // o ditado do Monitor ("[Voz · 10:02] …")
const DO_CELULAR = /^\s*Do Arthur, pelo celular(?![\p{L}\p{N}_])(?:\s*\[cel:[^\]\n]*\])?\s*:?\s*/iu;
// o que não foi digitado na caixa: o cartão de decisão, o lote montado (o texto cru é o que ele escreveu, guardado à parte),
// a cópia do @ às sessões marcadas e a marca sozinha
const NAO_DIGITADA = /^\s*(?:\[Decisão \d{1,2}:\d{2} · id(?![\p{L}\p{N}_])|\[lote\s|\[Celular\s*·|\[para @)/iu;
// a citação: a do Konoha (reagir.linha_citacao: "(nome, HH:MM)" ou só "(nome)") e a do celular (Chat.citacao)
const CITA = /^↩️?\s*Respondendo a \([^()\n]*\):\s*"[^"\n]*"\s*(?:—\s*)?/u;
const CITA_MD = /^>\s*↩[^\n]*\n(?:>[^\n]*\n)*\s*/u;
// slack_chat 28/12: a marca do Slack logo depois da citação (a resposta a um balão do Slack, o slack-chat-casos.json)
const MARCA_SLACK = /^\[slack · canal [CDG][A-Z0-9]{6,15} · ts \d{10}\.\d{6} · thread (?:\d{10}\.\d{6}|-) · de (?:[UBW][A-Z0-9]{6,15}|-)\][ \t]*/u;
// a tarefa citada que a Orquestradora do PC põe NA FRENTE do que ele digitou (tarefas.js blocoDe: "> **título** · PC",
// as linhas "> …" e uma linha em branco antes do texto)
const TAREFA_MD = /^>\s*\*\*[^\n]*\n(?:>[^\n]*\n)*\s*\n/u;
// o que só sai por botão da página (a conversa não diz se foi digitado): o «continuar» do cartão de limite, o «Por que
// parou?» e o «Continuar» do card Tarefas (tarefas.js perguntaDe e pedidoContinuar, no PC e aqui). Só vale para as falas da
// conversa (a reserva do agente antigo); o que ele digita no celular e o que o PC guardou entram como estão.
const BOTAO = /^(?:continuar|Por que a tarefa «[^»\n]*» parou\? (?:O que ela espera de mim\?|O que falta para ela seguir\?)|Continuar só esta sessão \([^\n]*\): ela parou pelo (?:login|limite) da conta\.[^\n]*)$/iu;
const MARCA = new RegExp("\\s*\\[para @[^\\]\\n]*·\\s*" + MARCA_FIM.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\]\\s*$", "u");
const ANEXO = /^[ \t]*\[(?:imagem|pdf):[^\]\n]*\][ \t]*$/gimu;
const SO_ANEXO = /^(?:📷 Imagem|Segue a imagem\.|Seguem as imagens\.)$/u;   // central.IMAGE_ONLY e o "Segue a imagem." do celular

function limpar(texto) {
  let t = txt(texto).replace(/\r\n?/g, "\n");
  if (NAO_DIGITADA.test(t)) return "";
  t = t.replace(MONITOR, "");
  if (NAO_DIGITADA.test(t)) return "";
  t = t.replace(VOZ, "").replace(DO_CELULAR, "").replace(CITA, "").replace(MARCA_SLACK, "").replace(CITA_MD, "").replace(TAREFA_MD, "").replace(MARCA, "").replace(ANEXO, "");
  t = t.replace(/\n{3,}/g, "\n\n").trim();
  return !t || SO_ANEXO.test(t) ? "" : t;
}

// os módulos irmãos: na página, o window; no Node, o require (sem eles, só o que dá sem eles)
const mods = {};
function irmao(nome, arquivo) {
  if (mods[nome]) return mods[nome];
  if (raiz[nome]) return (mods[nome] = raiz[nome]);
  if (typeof module !== "undefined" && module.exports && typeof require === "function") {
    try { return (mods[nome] = require(arquivo)); } catch (e) { /* sem o irmão */ }
  }
  return null;
}

// As falas do Arthur na conversa da central: [{t, texto}] na ordem da conversa
function daConversa(s) {
  if (!objeto(s)) return [];
  const C = irmao("Chat", "./chat.js"), G = irmao("Grupo", "./grupo.js");
  const linhas = C && fn(C.conversaDe) ? C.conversaDe(s) : arr(s.conversa);
  const out = [];
  for (const m of arr(linhas)) {
    if (!objeto(m) || m.de !== "eu") continue;
    if (G && fn(G.origemDe) && G.origemDe({...m, tipo: "msg"}, {central: true})) continue;   // outra sessão ou rotina
    const texto = limpar(m.texto);
    if (texto && !BOTAO.test(texto)) out.push({t: num(m.t), texto});
  }
  return out;
}
// O PC da conversa aberta publica as do PC (hoje.painel.chat_historico, mesmo vazio)? Então a conversa não entra: a lista
// do PC já é só o que ele digitou (sem botão, sem tarefa citada), e a conversa repetiria a mesma mensagem com as marcas.
// Decide o PC da conversa (o s.pc), não "algum PC" (revisão do PR #72, item 4): com o WIN no agente novo e o notebook no
// antigo, a conversa do Hokage do notebook continua a reserva dele, e o histórico do notebook não some. Sem o pc (a
// conversa sem PC), vale o de antes: algum PC publica.
const mesmoPc = (a, b) => txt(a).trim().toLowerCase() === txt(b).trim().toLowerCase();
function publica(p) { return objeto(p) && objeto(p.hoje) && objeto(p.hoje.painel) && objeto(p.hoje.painel[CAMPO_PC]); }
function pcPublica(pcs, pc) {
  const qual = txt(pc).trim();
  return arr(pcs).some(p => publica(p) && (!qual || mesmoPc(p.pc, qual)));
}

// As do PC (o hoje.painel.chat_historico de cada PC que publica): [{t, texto}]
function doPainel(pcs) {
  const out = [];
  for (const p of arr(pcs)) {
    const h = objeto(p) && objeto(p.hoje) && objeto(p.hoje.painel) ? p.hoje.painel[CAMPO_PC] : null;
    if (!objeto(h)) continue;
    for (const it of arr(h.itens)) if (objeto(it)) out.push({t: num(it.t), texto: txt(it.texto)});
  }
  return out;
}

// ---- 2. O que este celular mandou (o mesmo formato do arquivo do PC) ----------------------------------------------------
const lsPadrao = () => { try { return raiz.localStorage || null; } catch (e) { return null; } };
const store = s => (s && fn(s.get) && fn(s.set) ? s : null);
function lerLocal(s) {
  let bruto = "";
  try {
    const st = store(s);
    bruto = st ? st.get(CHAVE) : (lsPadrao() ? lsPadrao().getItem(CHAVE) : "");
  } catch (e) { return []; }
  let d;
  try { d = JSON.parse(bruto || "null"); } catch (e) { return []; }
  if (!objeto(d) || !Array.isArray(d.itens)) return [];
  // o limpar também aqui: o que um celular antigo guardou com a citação, a marca do @ ou o "Segue a imagem." sai limpo
  return d.itens.filter(objeto).map(it => ({t: num(it.t), texto: limpar(it.texto)}))
    .filter(it => it.texto && it.texto.length <= MAX_TEXTO).slice(-MAX);
}
function gravarLocal(s, itens) {
  const corpo = JSON.stringify({v: 1, itens});
  try {
    const st = store(s);
    if (st) st.set(CHAVE, corpo);
    else if (lsPadrao()) lsPadrao().setItem(CHAVE, corpo);
    return true;
  } catch (e) { return false; }   // sem armazenamento (aba privada, cheio): fica a conversa e o PC
}
// Guarda o texto que ele mandou ao Hokage pelo celular (o da caixa, pelo limpar: depois do «✎ Editar» de uma mensagem que
// não saiu, a caixa volta com a citação, a marca do @ ou o "Segue a imagem." da foto sozinha, e nada disso ele digitou).
// Vazio, só espaço ou só anexo não entra; igual ao último (depois de tirar as pontas) não entra de novo; até 50, a mais
// nova no fim. true quando guardou.
function guardar(texto, o = {}) {
  const t = limpar(texto);
  estado.rascunho = null; estado.nav = null; estado.carregado = "";
  if (!t || t.length > MAX_TEXTO) return false;
  const s = o.store || (ctx && ctx.store), agora = num(o.agora) || Date.now();
  const itens = lerLocal(s);
  if (itens.length && itens[itens.length - 1].texto === t) return false;
  itens.push({t: Math.round(agora) / 1000, texto: t});   // em segundos, com os milésimos (duas no mesmo segundo ficam em ordem)
  return gravarLocal(s, itens.slice(-MAX));
}

// ---- 3. A lista: as três fontes juntas ------------------------------------------------------------------------------
// fontes: listas de {t, texto}. A mais nova primeiro; cada texto uma vez (a mais nova); vazio e acima de 4.000 fora; até 50.
function juntar(fontes, o = {}) {
  const max = num(o.max) || MAX, todos = [];
  for (const f of arr(fontes)) for (const it of arr(f)) {
    if (!objeto(it)) continue;
    const texto = pontas(it.texto);
    if (texto && texto.length <= MAX_TEXTO) todos.push({t: num(it.t), texto, i: todos.length});
  }
  // no mesmo segundo, a que veio depois na lista (a conversa e o aparelho vêm em ordem de tempo) é a mais nova
  todos.sort((a, b) => b.t - a.t || b.i - a.i);
  const vistos = new Set(), out = [];
  for (const it of todos) {
    const k = chaveDe(it.texto);
    if (vistos.has(k)) continue;
    vistos.add(k); out.push({t: it.t, texto: it.texto});
    if (out.length >= max) break;
  }
  return out;
}
// A lista da central aberta: o PC (todos os PCs que publicam) e o aparelho; a conversa só de reserva, quando o PC dela não
// publica (o agente antigo, sem o historico_celular.py): o notebook no agente antigo fica com a conversa dele, mesmo com o
// WIN publicando as do WIN
function itensDe(s, pcs, st) {
  const pc = objeto(s) ? s.pc : "";
  return juntar([doPainel(pcs), pcPublica(pcs, pc) ? [] : daConversa(s), lerLocal(st)]);
}

// A hora ao lado: "06:38" hoje, "ontem 21:10", "05/12 14:02" (o relógio do aparelho)
const dois = n => String(n).padStart(2, "0");
function rotuloHora(t, agora) {
  t = num(t);
  if (!t) return "";
  const d = new Date(t * 1000), hoje = new Date(num(agora) || Date.now());
  const hm = `${dois(d.getHours())}:${dois(d.getMinutes())}`;
  if (d.toDateString() === hoje.toDateString()) return hm;
  const ontem = new Date(hoje); ontem.setDate(hoje.getDate() - 1);
  if (d.toDateString() === ontem.toDateString()) return `ontem ${hm}`;
  return `${dois(d.getDate())}/${dois(d.getMonth() + 1)} ${hm}`;
}
// o que aparece na linha (até 2 linhas, o resto vira "…" pelo CSS): os espaços e as quebras juntos
const previa = t => chaveDe(t).slice(0, 400);

// ---- 4. A tela ------------------------------------------------------------------------------------------------------
const estado = {chave: "", aberta: false, sel: 0, itens: [], rascunho: null, nav: null, indice: -1, carregado: "", proprio: false,
  botaoVisto: null, teclado: false};
let ctx = null;
const el = nome => (ctx ? ctx[nome] : null);
const docDe = () => (ctx && ctx.doc) || (typeof document !== "undefined" ? document : null);

const SVG_NS = "http://www.w3.org/2000/svg";
function icone(doc) {   // o "history" do Lucide (ISC), no traço 1,9 do rodapé
  const svg = doc.createElementNS(SVG_NS, "svg");
  for (const [k, v] of [["viewBox", "0 0 24 24"], ["fill", "none"], ["stroke", "currentColor"], ["stroke-width", "1.9"],
    ["stroke-linecap", "round"], ["stroke-linejoin", "round"], ["aria-hidden", "true"], ["focusable", "false"]]) svg.setAttribute(k, v);
  for (const d of ["M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8", "M3 3v5h5", "M12 7v5l4 2"]) {
    const p = doc.createElementNS(SVG_NS, "path");
    p.setAttribute("d", d);
    svg.appendChild(p);
  }
  return svg;
}

function sessaoAgora() { try { return ctx && fn(ctx.sessao) ? ctx.sessao() : null; } catch (e) { return null; } }
function pcsAgora() { try { return ctx && fn(ctx.pcs) ? ctx.pcs() || [] : []; } catch (e) { return []; } }
function itensAgora() { return itensDe(sessaoAgora(), pcsAgora(), ctx && ctx.store); }
const arrobaAberta = () => { const l = el("arrobaLista"); return !!(l && !l.classList.contains("hidden")); };

function mostrarBotao() {
  const b = el("botao");
  if (!b) return;
  const ver = !!estado.chave;
  if (estado.botaoVisto !== ver) { b.classList.toggle("hidden", !ver); estado.botaoVisto = ver; }
}
// A conversa aberta é a central? ("pc|id" ou ""). Trocar de conversa fecha a lista e esquece o rascunho guardado.
function naCentral(chave) {
  chave = txt(chave);
  if (chave.toLowerCase() !== estado.chave.toLowerCase()) {
    fechar();
    Object.assign(estado, {chave, rascunho: null, nav: null, indice: -1, carregado: ""});
  }
  mostrarBotao();
}

function item(doc, texto, hora, i, extra) {
  const b = doc.createElement("button");
  b.type = "button"; b.className = "hi-item" + (extra ? " " + extra : ""); b.setAttribute("role", "option");
  b.dataset.hiI = String(i);
  b.setAttribute("aria-selected", i === estado.sel ? "true" : "false");
  if (i === estado.sel) b.classList.add("sel");
  const corpo = doc.createElement("span"); corpo.className = "hi-texto"; corpo.textContent = previa(texto);
  const h = doc.createElement("span"); h.className = "hi-hora"; h.textContent = hora;
  b.append(corpo, h);
  return b;
}
// As linhas da lista: o rascunho guardado (se houver) e as últimas
function linhas() {
  const out = [];
  if (estado.rascunho && pontas(estado.rascunho)) out.push({texto: estado.rascunho, hora: RASCUNHO, rasc: true});
  for (const it of estado.itens) out.push({texto: it.texto, hora: rotuloHora(it.t), rasc: false});
  return out;
}
function pintar() {
  const lista = el("lista"), doc = docDe();
  if (!lista || !doc) return;
  const ls = linhas();
  if (estado.sel >= ls.length) estado.sel = Math.max(0, ls.length - 1);
  const cab = doc.createElement("div"); cab.className = "hi-cab";
  const nome = doc.createElement("b"); nome.textContent = ROTULO;
  const nota = doc.createElement("span"); nota.textContent = ls.length ? DICA : "";
  cab.append(nome, nota);
  const filhos = [cab];
  if (!ls.length) {
    const v = doc.createElement("div"); v.className = "hi-vazio"; v.textContent = VAZIO; filhos.push(v);
  } else ls.forEach((l, i) => filhos.push(item(doc, l.texto, l.hora, i, l.rasc ? "hi-rasc" : "")));
  lista.replaceChildren(...filhos);
  lista.classList.remove("hidden");
  const s = lista.querySelector(".hi-item.sel");
  if (s && fn(s.scrollIntoView) && estado.teclado) s.scrollIntoView({block: "nearest"});
}

function abrir() {
  if (!estado.chave || !el("lista")) return;
  estado.itens = itensAgora(); estado.sel = 0; estado.aberta = true;
  pintar();
  const b = el("botao");
  if (b) b.setAttribute("aria-expanded", "true");
  ajustar();
}
function fechar() {
  const lista = el("lista"), b = el("botao");
  const estava = estado.aberta;
  estado.aberta = false; estado.teclado = false;
  if (lista) { lista.classList.add("hidden"); lista.replaceChildren(); }
  if (b) b.setAttribute("aria-expanded", "false");
  if (estava) ajustar();
}
function ajustar() { if (ctx && fn(ctx.ajustar)) { try { ctx.ajustar(); } catch (e) { /* na próxima */ } } }

// Põe o texto na caixa (cursor no fim, sem mandar) e avisa a página (o input: a altura, o rascunho da sessão, o botão Enviar)
function carregar(texto) {
  const campo = el("campo");
  if (!campo) return;
  estado.proprio = true;
  try {
    campo.value = texto;
    estado.carregado = texto;
    if (typeof Event === "function" && fn(campo.dispatchEvent)) campo.dispatchEvent(new Event("input", {bubbles: true}));
  } finally { estado.proprio = false; }
  if (fn(campo.focus)) { try { campo.focus({preventScroll: true}); } catch (e) { campo.focus(); } }
  if (fn(campo.setSelectionRange)) { const n = campo.value.length; campo.setSelectionRange(n, n); }
}
function escolher(i) {
  const l = linhas()[i];
  if (!l) return;
  const campo = el("campo"), v = campo ? campo.value : "";
  if (l.rasc) estado.rascunho = null;
  else if (pontas(v) && chaveDe(v) !== chaveDe(l.texto) && !(estado.indice >= 0 && v === estado.carregado)) estado.rascunho = v;
  estado.nav = null; estado.indice = -1;
  fechar();
  carregar(l.texto);
}

function tocarBotao(e) {
  if (e && fn(e.preventDefault)) e.preventDefault();
  if (estado.aberta) fechar(); else abrir();
}
function tocarLista(e) {
  const b = e.target && fn(e.target.closest) ? e.target.closest("[data-hi-i]") : null;
  if (!b) return;
  e.preventDefault();
  escolher(Number(b.dataset.hiI));
}
// fora da lista e do botão: fecha (o toque no campo também)
function tocarFora(e) {
  if (!estado.aberta) return;
  const lista = el("lista"), b = el("botao"), alvo = e.target;
  if (alvo && ((lista && lista.contains(alvo)) || (b && b.contains(alvo)))) return;
  fechar();
}
const segurarFoco = e => e.preventDefault();   // o toque no relógio e na lista não tira o teclado do iPhone

// As teclas na caixa: com a lista aberta, ↑ ↓ Enter Esc são dela; fechada, ↑ e ↓ andam pelas últimas (teclado físico)
function tecla(e) {
  const campo = el("campo");
  if (!campo || e.target !== campo || !estado.chave || e.isComposing || e.altKey || e.ctrlKey || e.metaKey) return;
  if (estado.aberta) {
    const n = linhas().length;
    if (e.key === "Escape") { e.preventDefault(); fechar(); return; }
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !e.shiftKey) {
      e.preventDefault();
      if (n) { estado.sel = (estado.sel + (e.key === "ArrowDown" ? 1 : n - 1)) % n; estado.teclado = true; pintar(); }
      return;
    }
    if (e.key === "Enter" && !e.shiftKey && n) { e.preventDefault(); escolher(estado.sel); return; }
    return;
  }
  if (e.shiftKey || arrobaAberta()) return;
  const v = campo.value, navegando = estado.indice >= 0 && estado.nav && v === estado.carregado;
  if (e.key === "ArrowUp") {
    const noComeco = campo.selectionStart === 0 && campo.selectionEnd === 0;
    if (!navegando && !(v === "" || noComeco)) return;
    if (!navegando) { estado.nav = itensAgora(); estado.indice = -1; estado.rascunho = v; }
    if (!estado.nav.length) return;
    e.preventDefault();
    if (estado.indice + 1 >= estado.nav.length) return;   // já na mais antiga
    estado.indice += 1;
    carregar(estado.nav[estado.indice].texto);
  } else if (e.key === "ArrowDown") {
    if (!navegando) return;
    e.preventDefault();
    estado.indice -= 1;
    if (estado.indice >= 0) { carregar(estado.nav[estado.indice].texto); return; }
    const r = estado.rascunho || "";
    estado.nav = null; estado.rascunho = null;
    carregar(r);
    estado.carregado = "";
  }
}
// Escreveu na caixa (não fomos nós): a lista fecha e o ↑ volta a contar do começo
function digitou() {
  if (estado.proprio) return;
  if (estado.aberta) fechar();
  const campo = el("campo");
  if (estado.indice >= 0 && campo && campo.value !== estado.carregado) { estado.nav = null; estado.indice = -1; }
}
function teclaDoc(e) { if (estado.aberta && e.key === "Escape") { e.preventDefault(); fechar(); } }

const CSS = `
/* As últimas mensagens do chat do Hokage (historico.js): o relógio dentro da caixa, à direita, e a lista em cima da caixa.
   O botão no tamanho do @ (arroba.js: 36 px à vista + o ::after de 4 px = 44 px de toque); a lista no desenho da do @
   (.ar-lista), nas cores escuras do chat (a conversa do Hokage é sempre escura, nos três fundos). */
.bt-hist{position:relative;flex:none;width:36px;height:36px;margin:2px 0 2px 4px;padding:0;border:0;border-radius:50%;background:none;
  color:var(--muted);display:grid;place-items:center;-webkit-tap-highlight-color:transparent}
.bt-hist::after{content:"";position:absolute;inset:-4px}
.bt-hist svg{width:21px;height:21px}
.bt-hist:active,.bt-hist[aria-expanded="true"]{background:rgba(226,184,74,.16);color:var(--gold-2)}
.bt-hist:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
/* com texto na caixa, o relógio sai (a câmera da pílula do WhatsApp): a frase ganha a largura dele, e a conta do @ (o
   caixaEnxuta da página) mede sempre a mesma caixa. Pelo :placeholder-shown, vale também quando a página apaga o campo */
.caixa textarea:not(:placeholder-shown)+.bt-hist{display:none}
.hi-lista{position:relative;margin:0 0 8px;padding:6px;border-radius:14px;background:#13254A;border:1px solid var(--stroke-2);
  box-shadow:0 8px 24px rgba(0,0,0,.45);max-height:38vh;overflow-y:auto;overscroll-behavior:contain;animation:hi-sobe .16s ease-out}
@keyframes hi-sobe{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.hi-cab{display:flex;justify-content:space-between;align-items:baseline;gap:8px;padding:2px 6px 6px;font-size:12.5px;color:#B7C2D9}
.hi-cab b{color:var(--ink);font-size:14px;font-weight:650}
.hi-item{display:flex;align-items:flex-start;gap:10px;width:100%;min-height:48px;margin:0;padding:7px 8px;border:0;border-radius:10px;
  background:none;color:var(--ink);text-align:left;font:inherit;-webkit-tap-highlight-color:transparent}
.hi-item+.hi-item{margin-top:2px}
.hi-item.sel{background:rgba(226,184,74,.12);box-shadow:inset 0 0 0 1.5px var(--gold)}
.hi-item:active{background:rgba(255,255,255,.08)}
.hi-texto{flex:1;min-width:0;font-size:14.5px;line-height:1.35;overflow:hidden;overflow-wrap:anywhere;display:-webkit-box;
  -webkit-line-clamp:2;-webkit-box-orient:vertical}
.hi-hora{flex:none;padding-top:2px;font-size:12px;color:#B7C2D9;font-variant-numeric:tabular-nums;white-space:nowrap}
.hi-rasc .hi-texto{font-style:italic}
.hi-rasc .hi-hora{color:var(--gold-2);font-weight:650}
.hi-vazio{padding:10px 8px 12px;font-size:14px;color:#B7C2D9}
@media (prefers-reduced-motion:reduce){.hi-lista{animation:none}}
`;
function instalarCss(doc) {
  doc = doc || docDe();
  if (!doc || !doc.head || doc.getElementById("estiloHistorico")) return;
  const s = doc.createElement("style");
  s.id = "estiloHistorico"; s.textContent = CSS;
  doc.head.append(s);
}

// ctx = {doc, campo (#texto), store, sessao() (a central aberta ou null), pcs() (os PCs, com o hoje), arrobaLista?,
// ajustar?}. Cria o relógio (depois do campo, na .caixa) e a lista (em cima da .compor) uma vez.
const ligados = typeof WeakSet === "function" ? new WeakSet() : new Set();
function ligar(c) {
  ctx = Object.assign({}, c || {});
  const doc = docDe(), campo = ctx.campo;
  if (!doc || !campo || !fn(doc.createElement)) return null;
  instalarCss(doc);
  let b = doc.getElementById("dHist");
  if (!b) {
    b = doc.createElement("button");
    b.type = "button"; b.id = "dHist"; b.className = "bt-hist hidden";
    b.setAttribute("aria-label", ROTULO); b.setAttribute("title", ROTULO);
    b.setAttribute("aria-haspopup", "listbox"); b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", "dHistLista");
    b.appendChild(icone(doc));
    campo.after(b);
  }
  let lista = doc.getElementById("dHistLista");
  if (!lista) {
    lista = doc.createElement("div");
    lista.id = "dHistLista"; lista.className = "hi-lista hidden";
    lista.setAttribute("role", "listbox"); lista.setAttribute("aria-label", ROTULO);
    const compor = campo.closest(".compor");
    (compor && compor.parentNode ? compor.parentNode : campo.parentNode).insertBefore(lista, compor || campo);
  }
  ctx.botao = b; ctx.lista = lista;
  estado.botaoVisto = null; mostrarBotao();
  if (!ligados.has(b)) {
    ligados.add(b);
    b.addEventListener("mousedown", segurarFoco);
    b.addEventListener("click", tocarBotao);
  }
  if (!ligados.has(lista)) {
    ligados.add(lista);
    lista.addEventListener("mousedown", segurarFoco);
    lista.addEventListener("click", tocarLista);
  }
  if (!ligados.has(campo)) {
    ligados.add(campo);
    campo.addEventListener("keydown", tecla);
    campo.addEventListener("input", digitou);
  }
  if (!ligados.has(doc)) {
    ligados.add(doc);
    doc.addEventListener("pointerdown", tocarFora, true);
    doc.addEventListener("keydown", teclaDoc);
  }
  return {botao: b, lista};
}

const Historico = {MAX, MAX_TEXTO, CHAVE, CAMPO_PC, ROTULO, VAZIO, DICA, RASCUNHO, limpar, daConversa, doPainel, pcPublica, lerLocal, guardar,
  juntar, itensDe, rotuloHora, previa, chaveDe, CSS, instalarCss, ligar, naCentral, abrir, fechar,
  aberta: () => estado.aberta,
  _estado: estado, _eventos: {tocarBotao, tocarLista, tocarFora, tecla, digitou, escolher},
  _zerar() {
    Object.assign(estado, {chave: "", aberta: false, sel: 0, itens: [], rascunho: null, nav: null, indice: -1, carregado: "",
      proprio: false, botaoVisto: null, teclado: false});
    ctx = null;
  }};
if (typeof module !== "undefined" && module.exports) module.exports = Historico;
else raiz.Historico = Historico;
})(typeof window !== "undefined" ? window : globalThis);
