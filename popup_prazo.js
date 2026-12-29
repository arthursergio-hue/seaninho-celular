// Seaninho no celular: o popup do que vence (21/12/2026, celular-popup-ok-2112, o agente 0.9.0.48; contrato em
// CONTRATO-popup-prazo.md). Pedido do Arthur (21/12, 18h4x, com o print do card «SEANINHO NO CHROME PEDE O SEU OK» que
// venceu no Início sem ele ver): «Isso aqui deveria aparecer num popup na minha cara aqui no celular. Algo altamente. Eu
// estava aqui no app olhando outras coisas e não vi isso.» O princípio vale para tudo o que espera a mão dele E vence:
// - o OK do Seaninho no Chrome e do Seaninho no Desktop (hoje.ok_chrome / hoje.ok_desktop: Permitir e Negar);
// - a decisão com prazo (o "prazo" do lote em hoje.painel.decisoes: as opções de 1 pergunta ou «Decidir agora»);
// - a Ação sua com prazo (o "prazo" do item do Para você: «⚡ Rodar no PC» e «Abrir»);
// - a reunião do copiloto (hoje.painel.copiloto_agenda: de 5 min antes até 3 min depois do início: «Entrar» e «Ciente»).
// O que não tem prazo continua só no card, como antes. O popup fica na frente de qualquer aba (inclusive com o chat
// aberto), com o bipe e a vibração; «Ver depois» encolhe numa pílula no alto, como a ilha do iPhone, e ele reabre sozinho
// com item novo e quando um encolhido entra no último minuto (uma vez).
// "Não crie, copie":
// - a janela de OK do Seaninho no Desktop (C:\dev\Seaninho\Desktop\scripts\seaninho_desktop\janela_ok.py): título curto,
//   a ação e o alvo, a contagem («Fecha sozinha em N s») e o Permitir que só arma 1 s depois de a janela aparecer (o toque
//   que já ia cair ali não vale);
// - o alerta do iOS (UIAlertController): o cartão centrado, o título forte, os botões grandes lado a lado (dois) ou
//   empilhados (as opções), o «Ver depois» como o botão de cancelar, sem fechar no toque fora;
// - o vidro 2.0 da página: os tokens --av-* dos avisos (index.html, o dia e a noite já resolvidos) com o raio 24 e o
//   blur 22 do .cg-card da Conta do Claude 2.0 (conta_glass.css), e as reservas de acessibilidade do vidro;
// - a pílula encolhida: a Dynamic Island do iPhone (a pílula preta no alto, o ícone e «N esperando você · m:ss»).
// As contas são puras (testadas no Node: test_popup_prazo.cjs); o desenho e o laço ficam no ligar() (testados na página
// inteira: test_web_popup_prazo.py). Tudo o que vem dos PCs é desconfiado (o formato e os tetos) e escapado. Nos testes
// antigos da página, window.__semPopup = true desliga o módulo (o ligar() devolve null).
(function (raiz) {
"use strict";

const OK = raiz.OkChrome || (typeof require === "function" ? require("./ok_chrome.js") : null);

const TIPOS = ["ok_chrome", "ok_desktop", "decisao", "para_voce", "reuniao"];
const ANTES_REUNIAO_MS = 5 * 60000;     // a reunião entra 5 min antes do início…
const DEPOIS_REUNIAO_MS = 3 * 60000;    // …e sai 3 min depois
const ARMA_MS = 1000;                   // o botão que faz (Permitir, a opção, ⚡) só vale 1 s depois de aparecer (janela_ok.py)
const RESULTADO_MS = 1500;              // «✓ Permitido», «Venceu», «Resolvido no PC» ficam ~1,5 s
const ERRO_MS = 4000;                   // o erro fica um pouco mais (dá para ler a frase)
const ULTIMO_MINUTO_MS = 60000;         // o encolhido que entra no último minuto reabre (uma vez)
const BIPE_DE_NOVO_MS = 30000;          // o bipe de novo com 30 s para vencer (uma vez)
const HORA_MS = 3600000;                // mais de 1 h: «vence às HH:MM»
const PRAZO_MAX_MS = 31 * 86400000;     // o agente publica até 30 dias à frente: o resto não vale
const INTEIRO_PERTO_MS = 10 * 60000;    // o inteiro a cada ~15 s (volta.js) só com item que vence em até 10 min
const SEM_RESPOSTA_MS = 30000;          // o «Permitindo no PC…» que não volta em 30 s vira a frase
const MAX_ITENS = 20;
const CIENTES = "seaninho.prazo.cientes";   // o «Ciente» de cada reunião, no aparelho (1 dia e meio)
const CIENTE_MS = 36 * 3600000;
// 21/12 (o cético da frente): o popup modal e o bipe só para o que vence em até 1 h (o OK já é assim; a reunião, 5 min).
// A decisão e a Ação sua de dias ficam na pílula (com o dia) até entrarem na última hora, e então abrem uma vez. O
// «visto» e o «Ver depois» de cada item (pela chave e o prazo) ficam no aparelho: o iOS fecha o app no fundo, e a
// página nova abria o modal e bipava de novo a cada visita
const QUENTE_MS = HORA_MS;
const VISTOS = "seaninho.prazo.vistos";
const VISTOS_MAX = 60;
// 21/12 (o cético, ALTO): o push do OK com o app aberto abre uma janela curta de «espero o item»: se o inteiro que o
// «mudou» pediu ainda não trouxe o card, outro a cada ~5 s, por até 20 s (o agente manda o push depois do pc_publicar,
// isto é a folga do banco e da rede)
const ESPERA_MS = 20000;
const ESPERA_CADA_MS = 5000;
// o link de reunião que vira «Entrar» (o Meet da Seazone e os de sempre); outro link não entra
const HOST_REUNIAO = /^(?:meet\.google\.com|(?:[a-z0-9-]+\.)*zoom\.us|teams\.microsoft\.com|teams\.live\.com|(?:[a-z0-9-]+\.)*webex\.com|whereby\.com)$/i;

const TX = {
  titulo: {ok_chrome: "Seaninho no Chrome pede o seu OK", ok_desktop: "Seaninho no Desktop pede o seu OK", decisao: "Decisão com prazo",
    acao: "Ação sua", para_voce: "Para você", reuniao: "Hora da reunião"},
  ico: {ok_chrome: "🔐", ok_desktop: "🖥", decisao: "🗳", acao: "🔧", para_voce: "📌", reuniao: "📅"},
  permitir: "✓ Permitir", negar: "✕ Negar", depois: "Ver depois", decidir: "Decidir agora", abrirLote: "Abrir o lote",
  rodar: "⚡ Rodar no PC", abrir: "Abrir", entrar: "Entrar", ciente: "Ciente", sim: "👍 Sim", nao: "👎 Não (reavaliar)",
  rec: "★ recomendada", de: (i, n) => `${i} de ${n}`, esperando: n => `${n} esperando você`,
  vence: "vence em", venceu: "Venceu", vencido: "venceu", comeca: "começa em", comecou: "começou", as: "às", ate: "até",
  agora: "agora", ninja: "ninja", em: "em", compromisso: "compromisso", reuniao: "reunião", perguntas: n => `${n} perguntas`,
  decidindo: "Enviando a decisão ao PC…", decidido: r => `✓ Decisão enviada${r ? `: ${r}` : ""}`, resolvido: "Resolvido em outro lugar",
  semResposta: "O PC ainda não respondeu: veja o card no Início", naoSaiu: "A decisão não saiu: veja nas Decisões",
  semSinal: pc => `o ${pc} está sem sinal (desligado?)`, pcDesligado: pc => `o ${pc} está desligado: a resposta vai quando ele ligar`,
  anterior: "Anterior", proximo: "Próximo",
  confira: "Confira antes de enviar", enviar: "Enviar", voltar: "Voltar",
};

const obj = v => !!v && typeof v === "object" && !Array.isArray(v);
const arr = v => Array.isArray(v) ? v : [];
const fn = f => typeof f === "function";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const doisDig = n => (n < 10 ? "0" : "") + n;
const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${doisDig(s % 60)}`; };
const hm = ms => { const d = new Date(ms); return `${doisDig(d.getHours())}:${doisDig(d.getMinutes())}`; };
const dm = ms => { const d = new Date(ms); return `${doisDig(d.getDate())}/${doisDig(d.getMonth() + 1)}`; };
const mesmoDia = (a, b) => { const x = new Date(a), y = new Date(b); return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate(); };
const isoDia = ms => { const d = new Date(ms); return `${d.getFullYear()}-${doisDig(d.getMonth() + 1)}-${doisDig(d.getDate())}`; };
const msDe = v => { const t = typeof v === "string" ? Date.parse(v) : NaN; return Number.isFinite(t) ? t : 0; };
const horaHM = v => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : "";
// uma linha de texto com teto (o linha do ok_chrome.js: os invisíveis saem, as quebras viram espaço, o «…» no corte)
function linha(v, n) {
  if (typeof v === "number" && Number.isFinite(v)) v = String(v);
  if (OK && OK.linha) return OK.linha(v, n);
  if (typeof v !== "string") return "";
  const t = v.replace(/\s+/g, " ").trim(), l = [...t];
  return l.length <= n ? t : l.slice(0, n - 1).join("").trimEnd() + "…";
}
// a id de um card ou de uma opção (texto ou número, sem espaços nas pontas; até 60 letras)
const ident = v => (typeof v === "string" || (typeof v === "number" && Number.isFinite(v))) ? linha(String(v), 60) : "";
function fnv(t) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h.toString(36);
}
const prazoValido = (ms, agora) => Number.isFinite(ms) && ms > agora && ms - agora <= PRAZO_MAX_MS;

// ---- As chaves ------------------------------------------------------------------------------------------------------
// "<tipo>|<pc>|<id>" (a mesma do #prazo= que o sw.js abre e do recado ao app aberto)
const chaveDe = (tipo, pc, id) => `${tipo}|${pc}|${id}`;
function lerChave(s) {
  const t = typeof s === "string" ? s.slice(0, 300) : "";
  const [tipo, pc, ...r] = t.split("|");
  return TIPOS.includes(tipo) ? {tipo, pc: pc || "", id: r.join("|")} : null;
}
// a tag da notificação do sistema do mesmo item (a que o agente manda), para fechá-la quando ele sai
const tagDe = it => !obj(it) ? "" : it.tipo === "ok_chrome" ? `okc:${it.id}` : it.tipo === "ok_desktop" ? `okd:${it.id}`
  : it.tipo === "decisao" ? `dc:${String(it.pc).toUpperCase()}|${it.id}`.slice(0, 80) : it.tipo === "para_voce" ? `pv:${it.id}` : "";

// ---- Quem entra (as contas puras) -------------------------------------------------------------------------------------
// O OK de cada PC (tipo "ok_chrome" ou "ok_desktop"): o card pendente (o do agente e o da página) com o prazo no futuro.
// d: {agora, online(p), okc, okd} (os estados da página depois do toque, os mesmos mapas do card do Início).
function itensOk(lista, d, tipo, agora) {
  if (!OK) return [];
  const estados = obj(tipo === "ok_desktop" ? d.okd : d.okc) ? (tipo === "ok_desktop" ? d.okd : d.okc) : {};
  const out = [];
  for (const p of arr(lista)) {
    if (!obj(p) || typeof p.pc !== "string" || !p.pc) continue;
    const pc = p.pc, comSinal = fn(d.online) ? !!d.online(p) : agora - msDe(p.visto_em) < OK.ONLINE_MS;
    for (const c of OK.doPc(p, tipo)) {
      const e = OK.estadoDe(c, estados[OK.chave(pc, c.id)], agora, tipo === "ok_desktop" ? "desktop" : "");
      if (e.estado !== "pendente" || !prazoValido(c.prazoMs, agora) || c.prazoMs - agora > HORA_MS) continue;
      out.push({tipo, chave: chaveDe(tipo, pc, c.id), pc, id: c.id, card: c, comSinal, online: comSinal, vence: c.prazoMs,
        alvo: c.prazoMs, desde: c.desdeMs && c.desdeMs < c.prazoMs ? c.desdeMs : c.prazoMs - OK.PRAZO_PEDIDO_MS});
    }
  }
  return out;
}
// A decisão com prazo (o item do lote como as Decisões juntam: o dcPendentes da página, que já tira o mandado daqui).
// Lote de 1 pergunta, sem bloco vivo e com o conteúdo: as opções (até 6; a recomendada marcada) ou o Sim/Não do card
// sem opções. Senão (várias, grande, só o índice, pessoal, bloco vivo): «Decidir agora», que abre o lote.
// 21/12 (o cético da frente): também «Decidir agora» quando o card tem o que o popup não mostra: o desenho de alguma
// opção (a regra «Decisões em cards» do Arthur: cada opção com o esquemático) ou o contexto e o porquê. O "ver" e a
// "marca" vão junto: a conferência do popup manda a marca do que ele viu (a trava «o lote mudou» das Decisões).
const textoDe = v => (typeof v === "string" || typeof v === "number") && String(v).trim() !== "";
function itemDecisao(l, agora) {
  if (!obj(l)) return null;
  const vence = msDe(l.prazo);
  if (!prazoValido(vence, agora)) return null;
  const pc = linha(l.pc, 60), id = ident(l.id);
  if (!pc || !id) return null;
  const conteudo = l.pessoal !== true && obj(l.lote) ? l.lote : null;
  const cartoes = conteudo ? arr(conteudo.cartoes).filter(c => obj(c) && ident(c.id)).slice(0, 31) : [];
  const soNoLote = c => !!c.bloco || textoDe(c.contexto) || textoDe(c.porque)
    || arr(c.opcoes).some(o => obj(o) && (textoDe(o.img) || textoDe(o.img_erro) || textoDe(o.falta)));
  let pergunta = null;
  if (cartoes.length === 1 && !soNoLote(cartoes[0])) {
    const c = cartoes[0], vistos = new Set(), opcoes = [];
    for (const o of arr(c.opcoes).slice(0, 24)) {
      if (opcoes.length >= 6) break;
      const oid = obj(o) ? ident(o.id) : "";
      if (!oid || vistos.has(oid) || oid.startsWith("__")) continue;
      vistos.add(oid);
      opcoes.push({id: oid, titulo: linha(o.titulo, 80), efeito: linha(o.efeito, 100)});
    }
    const rec = ident(c.recomendada);
    pergunta = {cartao: ident(c.id), titulo: linha(c.titulo, 160) || `Card ${ident(c.id)}`, opcoes, rec: opcoes.some(o => o.id === rec) ? rec : ""};
  }
  const criado = msDe(l.criado);
  const n = cartoes.length || Math.min(99, Math.max(0, Math.trunc(Number(l.n) || 0)));
  return {tipo: "decisao", chave: chaveDe("decisao", pc, id), pc, id, lote: typeof l.chave === "string" && l.chave ? l.chave.slice(0, 200) : `${pc}|${id}`,
    ver: typeof l.ver === "string" ? l.ver.slice(0, 200) : "", marca: typeof l.marca === "string" ? l.marca.slice(0, 80) : "",
    titulo: linha(l.titulo, 120) || id, sessao: l.pessoal === true ? "" : linha(l.sessao, 80), n, pergunta, pessoal: l.pessoal === true,
    online: l.online !== false, comSinal: true, vence, alvo: vence, desde: criado && criado < vence ? criado : vence - HORA_MS};
}
// A Ação sua com prazo (o item do Para você como a página junta: {chave, base, pc, titulo, texto, prazo, comando,
// podeRodar, porque}): o texto sem os blocos de código (o comando aparece na folha do Rodar, não aqui).
function itemParaVoce(it, agora) {
  if (!obj(it)) return null;
  const vence = msDe(it.prazo);
  if (!prazoValido(vence, agora)) return null;
  const pv = typeof it.chave === "string" ? it.chave.slice(0, 200) : "";
  const pc = linha(it.pc, 60), base = linha(typeof it.base === "string" && it.base ? it.base : pv, 120);
  if (!pv || !base) return null;
  const semCodigo = v => typeof v === "string" ? v.replace(/```[\s\S]*?(?:```|$)/g, " ").replace(/`([^`]*)`/g, "$1") : "";
  const titulo = linha(semCodigo(it.titulo), 120), texto = linha(semCodigo(it.texto), 240);
  const acao = it.comando === true;
  return {tipo: "para_voce", chave: chaveDe("para_voce", pc, base), pc, id: base, pv, acao, titulo: titulo || texto || "Para você",
    texto: titulo ? texto : "", podeRodar: acao && it.podeRodar === true, porque: acao && it.podeRodar !== true ? linha(it.porque, 140) : "",
    comSinal: true, online: true, vence, alvo: vence, desde: vence - HORA_MS};
}
// O link de reunião (https, sem usuário/senha, num host de reunião) ou "".
function linkSeguro(u) {
  if (typeof u !== "string" || u.length > 600 || !/^https:\/\//i.test(u)) return "";
  try {
    const x = new URL(u);
    return x.protocol === "https:" && !x.username && !x.password && HOST_REUNIAO.test(x.hostname) ? x.href : "";
  } catch (_) { return ""; }
}
// O «Entrar»: o link do evento do Google Agenda de algum PC (hoje.agenda) que começa no mesmo minuto, hoje.
function linkDaReuniao(lista, hora, agora) {
  for (const p of arr(lista)) {
    if (!obj(p) || !obj(p.hoje)) continue;
    for (const e of arr(p.hoje.agenda).slice(0, 60)) {
      if (!obj(e)) continue;
      const ini = msDe(e.inicio);
      if (!ini || !mesmoDia(ini, agora) || hm(ini) !== hora) continue;
      const l = linkSeguro(e.link);
      if (l) return l;
    }
  }
  return "";
}
// A reunião de hoje do card do Copiloto de cada PC (hoje.painel.copiloto_agenda, v 1, do PC visto hoje), de 5 min antes
// do início até 3 min depois, uma vez cada (os dois PCs publicam a mesma agenda), menos a que levou o «Ciente». A pessoal
// mostra só «compromisso» (a regra do card do Copiloto) e nunca tem «Entrar».
function itensReuniao(lista, agora, cientes) {
  const out = [], vistos = new Set(), ci = obj(cientes) ? cientes : {};
  const hoje = new Date(agora), dia = isoDia(agora);
  const pcs = arr(lista).filter(p => obj(p) && typeof p.pc === "string" && p.pc).slice().sort((a, b) => a.pc.localeCompare(b.pc));
  for (const p of pcs) {
    const vis = msDe(p.visto_em);
    if (!vis || !mesmoDia(vis, agora)) continue;
    const ag = obj(p.hoje) && obj(p.hoje.painel) ? p.hoje.painel.copiloto_agenda : null;
    if (!obj(ag) || ag.v !== 1) continue;
    for (const r of arr(ag.hoje).slice(0, 40)) {
      if (!obj(r)) continue;
      const h = horaHM(r.inicio);
      if (!h) continue;
      const ini = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate(), Number(h.slice(0, 2)), Number(h.slice(3))).getTime();
      if (agora < ini - ANTES_REUNIAO_MS || agora >= ini + DEPOIS_REUNIAO_MS) continue;
      const pessoal = r.pessoal !== false, rot = pessoal ? TX.compromisso : (linha(r.titulo, 80) || TX.reuniao);
      const id = `${dia}T${h}~${fnv(rot)}`;
      if (vistos.has(id) || ci[id]) continue;
      vistos.add(id);
      out.push({tipo: "reuniao", chave: chaveDe("reuniao", p.pc, id), pc: p.pc, id, hora: h, titulo: rot, pessoal,
        link: pessoal ? "" : linkDaReuniao(pcs, h, agora), inicioMs: ini, comSinal: true, online: true,
        vence: ini + DEPOIS_REUNIAO_MS, alvo: ini, desde: ini - ANTES_REUNIAO_MS});
    }
  }
  return out;
}
const ordem = (a, b) => a.vence - b.vence || (a.chave < b.chave ? -1 : a.chave > b.chave ? 1 : 0);
// A lista de urgentes de todos os PCs, o mais perto de vencer primeiro. d: {agora, lista (os PCs da página), online(p),
// okc, okd (os estados do OK depois do toque), lotes (as decisões pendentes), paraVoce (os itens), cientes}.
function urgentes(d, cientes) {
  if (!obj(d)) return [];
  const agora = Number.isFinite(d.agora) ? d.agora : Date.now();
  const lista = arr(d.lista);
  const itens = [...itensOk(lista, d, "ok_chrome", agora), ...itensOk(lista, d, "ok_desktop", agora),
    ...arr(d.lotes).slice(0, 60).map(l => itemDecisao(l, agora)).filter(Boolean),
    ...arr(d.paraVoce).slice(0, 80).map(it => itemParaVoce(it, agora)).filter(Boolean),
    ...itensReuniao(lista, agora, obj(cientes) ? cientes : d.cientes)];
  const vistos = new Set();
  return itens.filter(x => !vistos.has(x.chave) && vistos.add(x.chave)).sort(ordem).slice(0, MAX_ITENS);
}

// ---- Os textos ------------------------------------------------------------------------------------------------------
// A contagem: «vence em m:ss · até HH:MM»; mais de 1 h, «vence às HH:MM» (com o dia, se for outro); a reunião, «começa
// em m:ss · às HH:MM» e depois «começou · às HH:MM». {conta, ate}
function textoPrazo(it, agora) {
  if (it.tipo === "reuniao") {
    const r = it.inicioMs - agora;
    return {conta: r > 0 ? `${TX.comeca} ${mmss(r)}` : TX.comecou, ate: `· ${TX.as} ${it.hora}`};
  }
  const r = it.vence - agora;
  if (r <= 0) return {conta: TX.vencido, ate: ""};
  if (r < HORA_MS) return {conta: `${TX.vence} ${mmss(r)}`, ate: `· ${TX.ate} ${hm(it.vence)}`};
  return {conta: mesmoDia(it.vence, agora) ? `vence ${TX.as} ${hm(it.vence)}` : `vence ${dm(it.vence)} ${TX.as} ${hm(it.vence)}`, ate: ""};
}
// O quanto ainda falta (1 cheio → 0 vencido), para a barra
function fracao(it, agora) {
  const total = it.alvo - it.desde;
  return total > 0 ? Math.min(1, Math.max(0, (it.alvo - agora) / total)) : 0;
}
const nivel = f => f > 0.5 ? "ok" : f > 0.2 ? "meio" : "fim";
// A pílula: «⏱ N esperando você · m:ss» (o que vence primeiro; mais de 1 h, «até HH:MM», e o dia se for outro (21/12,
// o cético: «até 20:11» de daqui a 3 dias parecia hoje); a reunião começada, «agora»)
function textoPilula(itens, agora) {
  const l = arr(itens);
  if (!l.length) return "";
  const x = l.reduce((a, b) => (b.alvo - agora > 0 ? b.alvo : b.vence) < (a.alvo - agora > 0 ? a.alvo : a.vence) ? b : a);
  const r = x.alvo - agora;
  const fim = r <= 0 ? TX.agora : r < HORA_MS ? mmss(r)
    : `${TX.ate} ${mesmoDia(x.vence, agora) ? "" : `${dm(x.vence)} `}${hm(x.vence)}`;
  return `⏱ ${TX.esperando(l.length)} · ${fim}`;
}
const tituloDe = it => it.tipo === "para_voce" ? (it.acao ? TX.titulo.acao : TX.titulo.para_voce) : TX.titulo[it.tipo] || "";
const icoDe = it => it.tipo === "para_voce" ? (it.acao ? TX.ico.acao : TX.ico.para_voce) : TX.ico[it.tipo] || "⏱";

// ---- O HTML ---------------------------------------------------------------------------------------------------------
// O corpo de cada tipo (o que é, de onde, o alvo)
function corpoDe(it) {
  if (it.tipo === "ok_chrome" || it.tipo === "ok_desktop") {
    const c = it.card, alvo = c.alvo.slice(0, 4), mais = c.alvo.length - alvo.length;
    return `<p class="pp-texto" id="ppTexto">${esc(c.acao)}${c.site ? ` <span class="pp-em">${TX.em}</span> <b>${esc(c.site)}</b>` : ""}</p>`
      + (alvo.length ? `<ul class="pp-alvo">${alvo.map(x => `<li>📄 ${esc(x)}</li>`).join("")}${mais > 0 ? `<li class="pp-mais">+${mais}</li>` : ""}</ul>` : "")
      + (c.sessao ? `<p class="pp-ninja">${TX.ninja}: ${esc(c.sessao)}</p>` : "");
  }
  if (it.tipo === "decisao") {
    return `<p class="pp-texto" id="ppTexto"><b>${esc(it.titulo)}</b></p>`
      + (it.pergunta ? `<p class="pp-pergunta">${esc(it.pergunta.titulo)}</p>` : it.n > 1 ? `<p class="pp-sub">${esc(TX.perguntas(it.n))}</p>` : "")
      + (it.sessao ? `<p class="pp-ninja">${TX.ninja}: ${esc(it.sessao)}</p>` : "");
  }
  if (it.tipo === "para_voce") {
    return `<p class="pp-texto" id="ppTexto">${esc(it.titulo)}</p>` + (it.texto ? `<p class="pp-sub">${esc(it.texto)}</p>` : "");
  }
  return `<p class="pp-texto" id="ppTexto"><b>${esc(it.hora)}</b> · ${esc(it.titulo)}</p>`;
}
// Os botões de cada tipo (data-pp = a ação; data-pp-arma = só vale 1 s depois de aparecer). 21/12 (o cético): o Negar
// também arma (o toque que ia numa tecla e caiu no meio da tela, onde ele fica, negava o OK sem ele querer)
function botoesDe(it, curto) {
  if (it.tipo === "ok_chrome" || it.tipo === "ok_desktop") {
    const dis = it.comSinal ? "" : " disabled";
    return `<div class="pp-bts dois"><button type="button" class="pp-b pp-sim" data-pp="permitir" data-pp-arma${dis}>${TX.permitir}</button>`
      + `<button type="button" class="pp-b pp-nao" data-pp="negar" data-pp-arma${dis}>${TX.negar}</button></div>`
      + (it.comSinal ? "" : `<p class="pp-nota">${esc(TX.semSinal(curto))}</p>`);
  }
  if (it.tipo === "decisao") {
    const nota = it.online ? "" : `<p class="pp-nota">${esc(TX.pcDesligado(curto))}</p>`;
    const p = it.pergunta;
    if (!p) return `<div class="pp-bts"><button type="button" class="pp-b pp-pri" data-pp="abrir">${TX.decidir}</button></div>${nota}`;
    const ops = p.opcoes.length
      ? p.opcoes.map(o => `<button type="button" class="pp-b pp-op${o.id === p.rec ? " rec" : ""}" data-pp="opcao" data-pp-op="${esc(o.id)}" data-pp-arma>`
          + `<span class="pp-op-id">${esc(o.id)}</span><span class="pp-op-t">${esc(o.titulo || `opção ${o.id}`)}${o.id === p.rec ? ` <em class="pp-rec">${TX.rec}</em>` : ""}`
          + `${o.efeito ? `<small>${esc(o.efeito)}</small>` : ""}</span></button>`).join("")
      : `<button type="button" class="pp-b pp-sim" data-pp="opcao" data-pp-op="__sim" data-pp-arma>${TX.sim}</button>`
        + `<button type="button" class="pp-b pp-nao" data-pp="opcao" data-pp-op="__nao" data-pp-arma>${TX.nao}</button>`;
    return `<div class="pp-bts${p.opcoes.length ? " pilha" : " dois"}">${ops}</div>`
      + `<button type="button" class="pp-link" data-pp="abrir">${TX.abrirLote}</button>${nota}`;
  }
  if (it.tipo === "para_voce") {
    return `<div class="pp-bts${it.podeRodar ? " dois" : ""}">${it.podeRodar ? `<button type="button" class="pp-b pp-pri" data-pp="rodar" data-pp-arma>${TX.rodar}</button>` : ""}`
      + `<button type="button" class="pp-b ${it.podeRodar ? "pp-sec" : "pp-pri"}" data-pp="abrir">${TX.abrir}</button></div>`
      + (it.porque ? `<p class="pp-nota fraca">${esc(it.porque)}</p>` : "");
  }
  return `<div class="pp-bts${it.link ? " dois" : ""}">${it.link ? `<button type="button" class="pp-b pp-pri" data-pp="entrar">${TX.entrar}</button>` : ""}`
    + `<button type="button" class="pp-b ${it.link ? "pp-sec" : "pp-pri"}" data-pp="ciente">${TX.ciente}</button></div>`;
}
// 21/12 (o cético da frente): a conferência da decisão, como a folha «Confira antes de enviar» das Decisões (o toque
// numa opção só marca; o Enviar manda). conf: {linhas: [{ico, resumo, comentario}]} (o Decisoes.conferencia da página).
function htmlConf(conf) {
  const linhas = arr(conf.linhas).slice(0, 4).map(l => obj(l) ? `<li><span aria-hidden="true">${esc(linha(l.ico, 4))}</span> ${esc(linha(l.resumo, 200))}`
    + `${l.comentario ? `<small>comentário: ${esc(linha(l.comentario, 200))}</small>` : ""}</li>` : "").join("");
  return `<div class="pp-conf" role="group" aria-label="${TX.confira}"><p class="pp-conf-t">${TX.confira}</p><ul class="pp-conf-l">${linhas}</ul></div>`
    + `<div class="pp-bts dois"><button type="button" class="pp-b pp-pri" data-pp="enviar" data-pp-arma>${TX.enviar}</button>`
    + `<button type="button" class="pp-b pp-sec" data-pp="voltar">${TX.voltar}</button></div>`;
}
// O cartão de um item. o: {agora, i, n, fim (o estado depois do toque ou do fim: {fase, texto}), conf (a conferência
// da decisão), nomePc(pc)}
function htmlItem(it, o = {}) {
  const agora = Number.isFinite(o.agora) ? o.agora : Date.now();
  const nomePc = fn(o.nomePc) ? o.nomePc : (OK ? OK.nomeCurto : x => x);
  // 21/12 (o cético): a reunião não leva o PC (é o que publicou a agenda: não diz nada sobre a reunião)
  const curto = it.pc && it.tipo !== "reuniao" ? String(nomePc(it.pc) || it.pc) : "";
  const n = Math.max(1, Number(o.n) || 1), i = Math.min(n - 1, Math.max(0, Number(o.i) || 0));
  const nav = n > 1 ? `<div class="pp-nav"><button type="button" class="pp-seta" data-pp="ant" aria-label="${TX.anterior}">‹</button>`
    + `<span class="pp-n">${TX.de(i + 1, n)}</span><button type="button" class="pp-seta" data-pp="prox" aria-label="${TX.proximo}">›</button></div>` : "";
  const topo = `<div class="pp-topo">${curto ? `<span class="pp-pc" title="${esc(it.pc)}">${esc(curto)}</span>` : "<span></span>"}${nav}</div>`;
  const tp = textoPrazo(it, agora), f = fracao(it, agora);
  const prazo = `<div class="pp-prazo"><b class="pp-conta" data-pp-conta>${esc(tp.conta)}</b>${tp.ate ? ` <span class="pp-ate">${esc(tp.ate)}</span>` : ""}</div>`
    + `<div class="pp-barra ${nivel(f)}" data-pp-barra aria-hidden="true"><i style="transform:scaleX(${f.toFixed(3)})"></i></div>`;
  const fim = o.fim
    ? `<div class="pp-est ${esc(o.fim.fase)}" role="status">${o.fim.fase === "indo" ? `<span class="spin"></span>` : ""}${esc(o.fim.texto)}</div>`
    : (o.conf && it.tipo === "decisao" ? htmlConf(o.conf) : botoesDe(it, curto))
      + `<button type="button" class="pp-depois" data-pp="depois">${TX.depois}</button>`;
  return `${topo}<div class="pp-ico" aria-hidden="true">${icoDe(it)}</div><h2 class="pp-titulo" id="ppTitulo">${esc(tituloDe(it))}</h2>`
    + `${corpoDe(it)}${prazo}${fim}`;
}
// O que muda o cartão (para não refazer o DOM a cada volta: o foco e o toque ficam)
function assinatura(it) {
  return JSON.stringify([it.chave, it.comSinal, it.online, it.vence, it.titulo, it.texto, it.podeRodar, it.porque, it.link, it.sessao,
    it.card ? [it.card.acao, it.card.site, it.card.alvo, it.card.sessao] : null, it.pergunta, it.ver, it.marca]);
}
// 21/12 (o cético da frente): o que muda os botões que fazem algo (as opções, o sinal do PC, o fim e a conferência): o
// popup arma de novo (1 s) quando isso muda, e não só quando muda o item. Sem isto, a opção que a sessão trocou no mesmo
// lugar, o «A decisão não saiu» que some e o Permitir que liga quando o PC volta nasciam já armados sob o dedo
function assinaturaArma(it, fim, conf) {
  return JSON.stringify([it.chave, it.pergunta, it.comSinal, it.online, it.podeRodar, it.link, !!fim, conf ? conf.op : ""]);
}

// ---- O CSS (o vidro --av-* da página com o raio e o blur do .cg-card; o tema dia/pergaminho/noite) --------------------
const CSS = `
.pp{position:fixed;inset:0;z-index:70;display:flex;align-items:center;justify-content:center;box-sizing:border-box;
  padding:calc(env(safe-area-inset-top,0px) + 14px) 16px calc(env(safe-area-inset-bottom,0px) + 14px);
  --pp-veu:rgba(2,6,18,.62);--pp-tinta:rgba(10,22,48,.82);--pp-pri:#E2B84A;--pp-pri-ink:#0B1E3F;--pp-sim:#48D680;--pp-sim-ink:#0b1a10;
  --pp-conta:#F6D77E;--pp-rec:#F6D77E}
html[data-fundo="dia"] .pp{--pp-veu:rgba(16,36,74,.38);--pp-tinta:rgba(244,248,255,.86);--pp-conta:#7A5300;--pp-rec:#7A5300}
html[data-fundo="pergaminho"] .pp{--pp-veu:rgba(52,36,12,.40);--pp-tinta:rgba(250,244,230,.88);--pp-conta:#7A4A00;--pp-rec:#7A4A00}
.pp.hidden,.pp-pilula.hidden{display:none!important}
.pp-veu{position:absolute;inset:0;background:var(--pp-veu);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}
.pp-cartao{position:relative;width:min(360px,100%);max-height:100%;overflow-y:auto;overscroll-behavior:contain;box-sizing:border-box;
  padding:12px 16px 6px;border-radius:24px;text-align:center;color:var(--av-ink,#F4F7FD);
  background:linear-gradient(150deg,var(--av-brilho-a,rgba(255,255,255,.10)),var(--av-brilho-b,rgba(255,255,255,.02))),var(--pp-tinta);
  -webkit-backdrop-filter:blur(22px) saturate(165%);backdrop-filter:blur(22px) saturate(165%);border:1px solid var(--av-borda,rgba(255,255,255,.30));
  box-shadow:inset 0 1px 0 var(--av-realce,rgba(255,255,255,.45)),inset 0 -1px 0 var(--av-base,rgba(255,255,255,.10)),0 18px 40px rgba(3,10,30,.5),0 2px 6px rgba(3,10,30,.3);
  animation:pp-entra .24s cubic-bezier(.2,.9,.3,1.15)}
@keyframes pp-entra{from{opacity:0;transform:scale(1.08)}}
.pp-topo{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:36px}
.pp-pc{min-width:0;max-width:55%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;font-weight:700;letter-spacing:.3px;
  padding:3px 9px;border-radius:7px;background:var(--av-selo-fundo,rgba(255,255,255,.14));color:var(--av-muted,rgba(226,234,250,.92))}
.pp-nav{display:flex;align-items:center;gap:0;margin-left:auto}
.pp-seta{min-width:44px;min-height:44px;border-radius:12px;font-size:24px;line-height:1;color:var(--av-ink,#F4F7FD)}
.pp-seta:active{background:var(--av-btn-toque,rgba(255,255,255,.28))}
.pp-n{font-size:13px;font-weight:650;color:var(--av-muted,rgba(226,234,250,.92));font-variant-numeric:tabular-nums;white-space:nowrap}
.pp-ico{font-size:34px;line-height:1.1;margin:0 0 6px}
.pp-titulo{margin:0;font-size:19px;line-height:1.25;font-weight:760;color:var(--av-ink,#F4F7FD);overflow-wrap:anywhere;text-transform:none;letter-spacing:0}
.pp-texto{margin:8px 0 0;font-size:16px;line-height:1.35;overflow-wrap:anywhere}
.pp-em{color:var(--av-muted,rgba(226,234,250,.92))}
.pp-pergunta{margin:6px 0 0;font-size:15.5px;line-height:1.35;font-weight:600;overflow-wrap:anywhere}
.pp-sub,.pp-ninja{margin:4px 0 0;font-size:13.5px;line-height:1.35;color:var(--av-muted,rgba(226,234,250,.92));overflow-wrap:anywhere}
.pp-alvo{list-style:none;margin:8px 0 0;padding:8px 10px;border-radius:12px;background:var(--av-btn,rgba(255,255,255,.16));text-align:left;font-size:13.5px;line-height:1.4}
.pp-alvo li{overflow-wrap:anywhere}
.pp-mais{color:var(--av-muted,rgba(226,234,250,.92))}
.pp-prazo{margin-top:12px;font-size:16px;font-variant-numeric:tabular-nums}
.pp-conta{color:var(--pp-conta);font-weight:800}
.pp-ate{color:var(--av-muted,rgba(226,234,250,.92))}
.pp-barra{height:5px;margin:8px 6px 0;border-radius:999px;background:var(--av-btn,rgba(255,255,255,.16));overflow:hidden}
.pp-barra i{display:block;height:100%;border-radius:inherit;transform-origin:left center;background:var(--pp-sim);transition:transform 1s linear}
.pp-barra.meio i{background:var(--pp-pri)} .pp-barra.fim i{background:var(--av-erro,#FF5A4F)}
.pp-bts{display:flex;flex-direction:column;gap:8px;margin-top:14px}
.pp-bts.dois{flex-direction:row} .pp-bts.dois .pp-b{flex:1;min-width:0}
.pp-b{display:block;width:100%;min-height:50px;margin:0;padding:12px 10px;border-radius:14px;border:1px solid transparent;font:700 16.5px/1.2 var(--font,system-ui);
  color:var(--av-ink,#F4F7FD);background:var(--av-btn,rgba(255,255,255,.16));overflow-wrap:anywhere}
.pp-b:active{filter:brightness(1.12)}
.pp-sim{background:var(--pp-sim);color:var(--pp-sim-ink)}
.pp-pri{background:var(--pp-pri);color:var(--pp-pri-ink)}
.pp-nao,.pp-sec,.pp-op{background:var(--av-btn,rgba(255,255,255,.16));border-color:var(--av-btn-borda,rgba(255,255,255,.30));color:var(--av-ink,#F4F7FD)}
.pp-op{display:flex;align-items:flex-start;gap:10px;text-align:left;font-size:15.5px;font-weight:650}
.pp-op.rec{border-color:var(--pp-pri);box-shadow:inset 0 0 0 1px var(--pp-pri)}
.pp-op-id{flex:none;min-width:26px;height:26px;padding:0 6px;border-radius:8px;display:grid;place-items:center;font-size:13px;font-weight:800;background:var(--av-selo-fundo,rgba(255,255,255,.14))}
.pp-op-t{flex:1;min-width:0}
.pp-op-t small{display:block;margin-top:2px;font-size:13px;font-weight:500;color:var(--av-muted,rgba(226,234,250,.92))}
.pp-rec{font-style:normal;font-size:12.5px;font-weight:750;color:var(--pp-rec);white-space:nowrap}
.pp-b:disabled{opacity:.45}
.pp:not(.armado) [data-pp-arma]{opacity:.62}
.pp-link{display:block;width:100%;min-height:44px;margin-top:6px;font:650 15px var(--font,system-ui);color:var(--pp-conta);text-decoration:underline;text-underline-offset:3px}
.pp-conf{margin-top:14px;padding:10px 12px;border-radius:14px;background:var(--av-btn,rgba(255,255,255,.16));text-align:left}
.pp-conf-t{margin:0 0 4px;font-size:13px;font-weight:750;letter-spacing:.2px;color:var(--av-muted,rgba(226,234,250,.92))}
.pp-conf-l{list-style:none;margin:0;padding:0;font-size:15px;line-height:1.35;font-weight:650;overflow-wrap:anywhere}
.pp-conf-l small{display:block;margin-top:2px;font-size:13px;font-weight:500;color:var(--av-muted,rgba(226,234,250,.92))}
.pp-cartao:focus{outline:none}
.pp-nota{margin:8px 0 0;font-size:13.5px;line-height:1.35;color:var(--av-erro,#FF5A4F)}
.pp-nota.fraca{color:var(--av-muted,rgba(226,234,250,.92))}
.pp-est{margin:14px 0 8px;padding:13px 12px;border-radius:14px;display:flex;align-items:center;justify-content:center;gap:4px;font-size:16px;font-weight:700;
  background:var(--av-btn,rgba(255,255,255,.16));overflow-wrap:anywhere}
.pp-est.ok{background:var(--av-ok-fundo,rgba(72,214,128,.18));color:var(--av-ok,#48D680)}
.pp-est.falha,.pp-est.venceu{background:var(--av-erro-fundo,rgba(255,90,79,.18));color:var(--av-erro,#FF5A4F)}
.pp-est.nao,.pp-est.resolvido,.pp-est.indo{color:var(--av-muted,rgba(226,234,250,.92))}
.pp-depois{display:block;width:100%;min-height:46px;margin-top:4px;font:650 15.5px var(--font,system-ui);color:var(--av-muted,rgba(226,234,250,.92))}
.pp-depois:active,.pp-link:active{background:var(--av-btn-toque,rgba(255,255,255,.28));border-radius:12px}
.pp-b:focus-visible,.pp-depois:focus-visible,.pp-link:focus-visible,.pp-seta:focus-visible,.pp-pilula:focus-visible{outline:2px solid var(--pp-conta);outline-offset:2px}
.pp-b:focus:not(:focus-visible),.pp-depois:focus:not(:focus-visible),.pp-seta:focus:not(:focus-visible){outline:none}
/* a tela baixa (o iPhone SE, 568 px; o teclado aberto): sem o ícone, a letra e os botões um pouco menores, o alvo rola */
@media (max-height:640px){
  .pp-ico{display:none}
  .pp-titulo{font-size:17px} .pp-texto{font-size:15px} .pp-prazo{margin-top:8px;font-size:15px}
  .pp-alvo{max-height:78px;overflow-y:auto;font-size:13px}
  .pp-bts{margin-top:10px} .pp-b{min-height:46px;padding:10px 8px;font-size:16px} .pp-depois{min-height:44px}
}
.pp-pilula{position:fixed;z-index:70;top:calc(env(safe-area-inset-top,0px) + 6px);left:50%;transform:translateX(-50%);max-width:calc(100vw - 32px);
  height:34px;padding:0 15px;border-radius:999px;border:1px solid rgba(255,255,255,.16);background:#000;color:#fff;
  font:700 14px/32px var(--font,system-ui);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums;
  box-shadow:0 6px 18px rgba(0,0,0,.35);animation:pp-ilha .26s ease-out}
.pp-pilula::after{content:"";position:absolute;inset:-6px -2px}
.pp-pilula.urgente{box-shadow:0 0 0 2px #FF5A4F,0 6px 18px rgba(0,0,0,.35)}
@keyframes pp-ilha{from{opacity:0;transform:translateX(-50%) scale(.8)}}
html.pp-trava,html.pp-trava body{overflow:hidden!important;overscroll-behavior:none}
@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){
  .pp-cartao{background:var(--av-reserva,rgba(14,28,58,.94))}
}
@media (prefers-reduced-transparency:reduce),(prefers-contrast:more){
  .pp-cartao{background:var(--av-reserva,rgba(14,28,58,.94));-webkit-backdrop-filter:none;backdrop-filter:none}
  .pp-veu{-webkit-backdrop-filter:none;backdrop-filter:none}
}
@media (forced-colors:active){
  .pp-cartao{background:Canvas;color:CanvasText;border:2px solid CanvasText;-webkit-backdrop-filter:none;backdrop-filter:none;box-shadow:none}
  .pp-b,.pp-pilula,.pp-depois,.pp-seta,.pp-link{border:1px solid ButtonText;forced-color-adjust:auto}
  .pp-barra{border:1px solid CanvasText}
}
`;
function estilo(d) {
  d = d || (typeof document !== "undefined" ? document : null);
  if (!d || !d.head || d.getElementById("estiloPopupPrazo")) return;
  const s = d.createElement("style");
  s.id = "estiloPopupPrazo";
  s.textContent = CSS;
  d.head.appendChild(s);
}

// ---- O laço na página -------------------------------------------------------------------------------------------------
// op: {doc, store ({get, set}), dados() -> d (o de urgentes), nomePc(pc), responder(item, "permitir"|"negar") (o
// acaoOkChrome/acaoOkDesktop da página), conferir(item, opcao) -> {ok, linhas, texto, abriu} (21/12: a linha da
// conferência das Decisões, com o rascunho), decidir(item, opcao, {ver, marca}) -> Promise<{ok, texto}>, abrir(item),
// rodar(item), entrar(item), topoPilula() -> px (21/12: o pé do cabeçalho do chat aberto, ou null), aoAbrir(item) (29/12:
// chamado uma vez quando o popup vai aparecer; a página tira a vista do Pessoal)}. Devolve
// {sincronizar, tic, focar, querFocar, esperar, aberto, ocupado, pedeInteiro, estado} ou null (sem documento, ou com
// window.__semPopup).
function ligar(op) {
  if (!obj(op) || raiz.__semPopup) return null;
  const doc = op.doc || (typeof document !== "undefined" ? document : null);
  if (!doc || !doc.body || !fn(doc.createElement)) return null;
  const win = doc.defaultView || raiz;
  estilo(doc);
  const caixa = doc.createElement("div");
  caixa.id = "popupPrazo";
  caixa.className = "pp hidden";
  caixa.setAttribute("role", "alertdialog");
  caixa.setAttribute("aria-modal", "true");
  caixa.setAttribute("aria-labelledby", "ppTitulo");
  caixa.setAttribute("aria-describedby", "ppTexto");
  // o cartão recebe o foco (tabindex -1), nunca um botão: ver o focarCartao
  caixa.innerHTML = `<div class="pp-veu"></div><div class="pp-cartao" id="ppCartao" tabindex="-1"></div>`;
  const cartao = caixa.querySelector(".pp-cartao");
  const pilula = doc.createElement("button");
  pilula.type = "button";
  pilula.id = "popupPrazoPilula";
  pilula.className = "pp-pilula hidden";
  doc.body.appendChild(caixa);
  doc.body.appendChild(pilula);

  // encolhido: o popup não está na frente (a pílula mostra o que espera). Começa encolhido: só o que vence em até 1 h
  // abre o popup (QUENTE_MS). peloToque: ele mesmo abriu (a pílula, o push), e o popup fica aberto mesmo sem nada quente.
  // quentes: os que já entraram na última hora (abrem uma vez). conf: a conferência da decisão ({chave, op, rotulo,
  // linhas, ver, marca}). espera: até quando o push do OK espera o card chegar (o inteiro a cada ESPERA_CADA_MS).
  const st = {itens: [], fim: new Map(), vistos: new Set(), quentes: new Set(), ultimoMin: new Set(), bipe30: new Set(),
    semFim: new Set(), atual: "", encolhido: true, peloToque: false, visivel: false, assin: "", cartaoChave: "", armaAssin: "",
    armaEm: 0, armado: null, focar: "", focoAntes: null, conf: null, espera: 0, bipes: 0, vibrou: 0, erros: 0, fechadas: [],
    audio: null, cientes: lerCientes(), guardados: lerGuardados()};

  function lerCientes() {
    try {
      const o = JSON.parse((op.store && op.store.get(CIENTES)) || "{}");
      if (!obj(o)) return {};
      const agora = Date.now(), out = {};
      for (const [k, t] of Object.entries(o)) if (typeof t === "number" && agora - t < CIENTE_MS) out[k] = t;
      return out;
    } catch (_) { return {}; }
  }
  function marcarCiente(it) {
    st.cientes[it.id] = Date.now();
    try { if (op.store) op.store.set(CIENTES, JSON.stringify(st.cientes)); } catch (_) { /* o aparelho sem espaço: fica só nesta visita */ }
  }
  // 21/12 (o cético da frente): o «visto» (o modal já abriu: sem bipe de novo) e o «Ver depois» (o modal não abre sozinho
  // de novo) de cada item, pela chave e o prazo ("<chave>|<vence>"), no aparelho, até 1 h depois de vencer
  const chaveG = it => `${it.chave}|${it.vence}`;
  function lerGuardados() {
    try {
      const o = JSON.parse((op.store && op.store.get(VISTOS)) || "{}");
      if (!obj(o)) return {};
      const agora = Date.now(), out = {};
      for (const [k, g] of Object.entries(o).slice(-VISTOS_MAX)) {
        if (obj(g) && Number.isFinite(g.v) && g.v > agora - HORA_MS) out[k] = {v: g.v, d: g.d === 1 ? 1 : 0};
      }
      return out;
    } catch (_) { return {}; }
  }
  function guardar(it, depois) {
    const k = chaveG(it), g = st.guardados[k];
    if (g && (g.d || !depois)) return;
    st.guardados[k] = {v: it.vence, d: depois ? 1 : 0};
    const agora = Date.now();
    for (const [x, y] of Object.entries(st.guardados)) if (y.v <= agora - HORA_MS) delete st.guardados[x];
    const ks = Object.keys(st.guardados);
    for (const x of ks.slice(0, Math.max(0, ks.length - VISTOS_MAX))) delete st.guardados[x];
    try { if (op.store) op.store.set(VISTOS, JSON.stringify(st.guardados)); } catch (_) { /* fica só nesta visita */ }
  }
  function lerDados() {
    let d = null;
    try { d = fn(op.dados) ? op.dados() : null; } catch (e) { st.erros++; try { console.warn("popup_prazo: dados", e); } catch (_) {} }
    if (!obj(d)) return null;
    if (!Number.isFinite(d.agora)) d.agora = Date.now();
    return d;
  }
  const ehOk = it => it.tipo === "ok_chrome" || it.tipo === "ok_desktop";
  // o estado do OK agora: o card de agora nos dados (o estado que o agente publicou) ou, se ele saiu, o do item; com o
  // estado da página depois do toque (o mesmo do card do Início)
  function estadoOk(it, d, agora) {
    if (!OK || !obj(d)) return null;
    const est = obj(it.tipo === "ok_desktop" ? d.okd : d.okc) ? (it.tipo === "ok_desktop" ? d.okd : d.okc) : {};
    const p = arr(d.lista).find(x => obj(x) && x.pc === it.pc);
    const c = (p && OK.doPc(p, it.tipo).find(x => x.id === it.id)) || it.card;
    return OK.estadoDe(c, est[OK.chave(it.pc, it.id)], agora, it.tipo === "ok_desktop" ? "desktop" : "");
  }
  function faseDoOk(e) {
    const fase = e.estado === "permitido" ? "ok" : e.estado === "negado" ? "nao" : e.estado === "erro" ? "falha" : "resolvido";
    return {fase, texto: e.texto || TX.resolvido};
  }
  // os que a tela mostra: os pendentes e os que estão mostrando o fim (respondido, vencido, resolvido), na ordem
  function mostrados() {
    const l = st.itens.filter(x => !st.fim.has(x.chave));
    for (const f of st.fim.values()) l.push(f.item);
    return l.sort(ordem);
  }
  // ---- o som e a vibração (o bipe do Web Audio, sem arquivo; destravado num toque na página) ----
  // 21/12 (o cético da frente): no iPhone, o pointerdown de um toque não é o gesto que libera o áudio (pela regra de
  // ativação do HTML, só o touchend, o pointerup, o click e o keydown). Antes, o 1º pointerdown criava o contexto, tirava
  // os ouvintes, e o contexto ficava «suspended» para sempre. Agora cada um desses tenta (cria o contexto se falta e chama
  // o resume()), e os ouvintes só saem quando o contexto diz "running". Com a chave de silêncio do iPhone ligada, o Web
  // Audio fica mudo (o banner do push e o popup continuam).
  const eventos = ["touchend", "pointerup", "click", "keydown"];
  function soltarOuvintes() { for (const ev of eventos) doc.removeEventListener(ev, destravar, true); }
  function destravar() {
    const AC = win.AudioContext || win.webkitAudioContext;
    if (!AC) return soltarOuvintes();
    try {
      if (!st.audio) st.audio = new AC();
      const a = st.audio;
      const b = a.createBuffer(1, 1, 22050), s = a.createBufferSource();
      s.buffer = b; s.connect(a.destination); s.start(0);
      const pronto = () => { if (a.state === "running") soltarOuvintes(); };
      if (a.state !== "running" && fn(a.resume)) {
        const p = a.resume();
        if (p && fn(p.then)) p.then(pronto, () => {}); else pronto();
      } else pronto();
    } catch (_) { /* tenta de novo no próximo toque */ }
  }
  for (const ev of eventos) doc.addEventListener(ev, destravar, true);
  function bipe() {
    st.bipes++;
    if (fn(raiz.__popupSom)) { try { raiz.__popupSom(); } catch (_) {} return; }   // o dublê dos testes
    const a = st.audio;
    if (!a) return;
    try {
      if (a.state === "suspended" && a.resume) a.resume().catch(() => {});
      const t0 = a.currentTime + 0.02;
      // dois tons curtos (lá 880 Hz e mi 1318 Hz), com a entrada e a saída suaves (sem estalo)
      for (const [f, d, dur] of [[880, 0, 0.13], [1318.5, 0.17, 0.17]]) {
        const o = a.createOscillator(), g = a.createGain();
        o.type = "sine"; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0 + d);
        g.gain.exponentialRampToValueAtTime(0.3, t0 + d + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + dur);
        o.connect(g); g.connect(a.destination);
        o.start(t0 + d); o.stop(t0 + d + dur + 0.03);
      }
    } catch (_) { /* sem som: a vibração e o popup avisam */ }
  }
  function alertar() {
    bipe();
    const n = win.navigator;
    if (n && fn(n.vibrate)) { try { n.vibrate([180, 90, 180]); st.vibrou++; } catch (_) {} }   // o iPhone não tem
  }
  // a notificação do sistema do mesmo item (a tag do agente) sai junto, quando ele sai daqui
  function fecharNotificacao(it) {
    const tag = tagDe(it);
    if (!tag) return;
    st.fechadas.push(tag);
    if (st.fechadas.length > 30) st.fechadas.shift();
    try {
      const sw = win.navigator && win.navigator.serviceWorker;
      if (!sw || !sw.ready || !fn(sw.ready.then)) return;
      sw.ready.then(r => r && fn(r.getNotifications) ? r.getNotifications({tag}) : [])
        .then(ns => { for (const x of ns || []) { try { x.close(); } catch (_) {} } }).catch(() => {});
    } catch (_) { /* sem service worker (o Safari fora da Tela de Início): nada a fechar */ }
  }
  // ---- o desenho ----
  function travar(on) { doc.documentElement.classList.toggle("pp-trava", on); }
  // 21/12 (o cético da frente): o foco vai ao cartão (o alertdialog lê o título), nunca ao Permitir. Antes, o foco no 1º
  // botão fazia o espaço ou o Enter da frase que ele continuava digitando (teclado físico: iPad, computador) virarem o
  // clique no Permitir; no iPhone, tirar o foco da caixa de texto fecha o teclado na tela, como antes.
  function focarCartao() { try { cartao.focus({preventScroll: true}); } catch (_) { try { cartao.focus(); } catch (_e) { /* sem foco */ } } }
  function esconderCaixa() {
    if (!st.visivel) return;
    st.visivel = false;
    caixa.classList.add("hidden");
    travar(false);
    const antes = st.focoAntes;
    st.focoAntes = null;
    // o foco volta a quem estava (o alertdialog), menos à caixa de texto: no iPhone, o foco nela no toque abre o teclado
    const texto = antes && antes.matches && antes.matches("textarea, input, [contenteditable='true']");
    if (antes && !texto && antes !== doc.body && doc.contains(antes) && fn(antes.focus)) { try { antes.focus({preventScroll: true}); } catch (_) {} }
  }
  function pintarArma(agora) {
    const armado = agora >= st.armaEm;
    if (st.armado === armado) return;
    st.armado = armado;
    caixa.classList.toggle("armado", armado);
    for (const b of cartao.querySelectorAll("[data-pp-arma]")) b.setAttribute("aria-disabled", armado ? "false" : "true");
  }
  // 21/12 (o cético): com o chat aberto, a pílula fica logo abaixo do cabeçalho dele (antes cobria o nome da conversa, e
  // o toque no título abria o popup). O op.topoPilula() da página diz onde o cabeçalho acaba (null: o alto de sempre).
  function posicionarPilula() {
    let top = "";
    try {
      const y = fn(op.topoPilula) ? op.topoPilula() : null;
      if (Number.isFinite(y) && y > 0) top = `${Math.round(y + 6)}px`;
    } catch (_) { /* o alto de sempre */ }
    if (pilula.style.top !== top) pilula.style.top = top;
  }
  function pintarContas(agora) {
    const it = mostrados().find(x => x.chave === st.atual);
    if (it && st.visivel) {
      const tp = textoPrazo(it, agora), f = fracao(it, agora);
      const c = cartao.querySelector("[data-pp-conta]");
      if (c && c.textContent !== tp.conta) c.textContent = tp.conta;
      const b = cartao.querySelector("[data-pp-barra]");
      if (b) {
        const cls = `pp-barra ${nivel(f)}`;
        if (b.className !== cls) b.className = cls;
        const i = b.firstElementChild, t = `scaleX(${f.toFixed(3)})`;
        if (i && i.style.transform !== t) i.style.transform = t;
      }
    }
    if (!pilula.classList.contains("hidden")) {
      const t = textoPilula(st.itens, agora);
      if (pilula.textContent !== t) pilula.textContent = t;
      pilula.classList.toggle("urgente", st.itens.some(x => x.alvo - agora > 0 && x.alvo - agora <= ULTIMO_MINUTO_MS));
      posicionarPilula();
    }
  }
  function desenhar(agora) {
    const mostra = mostrados(), n = mostra.length;
    if (!n) {
      esconderCaixa();
      pilula.classList.add("hidden");
      st.assin = ""; st.cartaoChave = ""; st.armaAssin = ""; st.conf = null;
      // 21/12 (o cético final): a lista vazia (sem item e sem o fim mostrado) volta ao começo: encolhido, e não «aberto
      // por ele». Sem isto, depois de abrir pela pílula ou pelo push, o próximo item de longe (a decisão de amanhã)
      // abria o modal em vez de ficar só na pílula
      st.encolhido = true; st.peloToque = false;
      return;
    }
    if (st.encolhido) {
      esconderCaixa();
      if (st.itens.length) {
        pilula.classList.remove("hidden");
        pilula.setAttribute("aria-label", `${TX.esperando(st.itens.length)}: toque para abrir`);
      } else pilula.classList.add("hidden");
      pintarContas(agora);
      return;
    }
    pilula.classList.add("hidden");
    let i = mostra.findIndex(x => x.chave === st.atual);
    if (i < 0) i = 0;
    const it = mostra[i], fim = st.fim.get(it.chave) || null;
    st.atual = it.chave;
    const conf = st.conf && st.conf.chave === it.chave && !fim ? st.conf : null;
    const abriu = !st.visivel;
    // o armar de 1 s: ao abrir e sempre que mudam os botões que fazem algo (assinaturaArma), não só o item
    const armaAssin = assinaturaArma(it, fim, conf);
    if (abriu || armaAssin !== st.armaAssin) { st.armaEm = agora + ARMA_MS; st.armado = null; st.armaAssin = armaAssin; }
    const assin = JSON.stringify([assinatura(it), fim && [fim.fase, fim.texto], i, n, conf && [conf.op, conf.linhas]]);
    if (abriu || assin !== st.assin || st.cartaoChave !== it.chave) {
      const tinhaFoco = cartao.contains(doc.activeElement);
      st.assin = assin; st.cartaoChave = it.chave;
      cartao.className = `pp-cartao pp-${it.tipo}`;
      cartao.dataset.chave = it.chave;
      cartao.innerHTML = htmlItem(it, {agora, i, n, fim, conf, nomePc: op.nomePc});
      st.armado = null;
      pintarArma(agora);
      if (!abriu && tinhaFoco) focarCartao();
    }
    if (abriu) {
      // 29/12 (o lado Pessoal do celular): a página fica sabendo que o popup vai aparecer (a vista do Pessoal sai)
      if (fn(op.aoAbrir)) { try { op.aoAbrir(it); } catch (e) { st.erros++; } }
      st.focoAntes = doc.activeElement;
      st.visivel = true;
      caixa.classList.remove("hidden");
      travar(true);
      focarCartao();
    }
    pintarContas(agora);
  }
  function verDepois() {
    // 21/12 (o cético): o «Ver depois» fica guardado no aparelho (a página nova não abre o modal de novo por ele); na
    // reunião, vale como o Ciente (ela não volta nem bipa de novo)
    for (const x of st.itens) if (st.quentes.has(x.chave)) guardar(x, true);
    const cur = st.itens.find(x => x.chave === st.atual);
    st.encolhido = true; st.peloToque = false; st.conf = null;
    if (cur && cur.tipo === "reuniao") { marcarCiente(cur); st.semFim.add(cur.chave); return sinc(); }
    desenhar(Date.now());
  }
  function mover(dir) {
    const mostra = mostrados();
    if (mostra.length < 2) return;
    const i = Math.max(0, mostra.findIndex(x => x.chave === st.atual));
    st.atual = mostra[(i + dir + mostra.length) % mostra.length].chave;
    st.conf = null;
    desenhar(Date.now());
    focarCartao();
  }
  function acharFoco(k, mostra) {
    if (!k) return null;
    if (k === "ok") return mostra.find(ehOk) || null;
    const c = lerChave(k);
    if (!c) return null;
    const pc = c.pc.toLowerCase();
    return mostra.find(x => x.tipo === c.tipo && x.id === c.id && (!pc || x.pc.toLowerCase() === pc))
      || mostra.find(x => x.tipo === c.tipo && x.id === c.id) || null;
  }

  // ---- a volta (a cada desenharTudo da página, depois de um toque e quando a contagem cruza um limite) ----
  function sinc() {
    const d = lerDados();
    if (!d) return;
    const agora = d.agora;
    const lista = urgentes(d, st.cientes);
    const novas = new Set(lista.map(x => x.chave));
    // quem saiu: respondido no PC ou em outro lugar, vencido, ou sumiu dos dados. O que estava na tela mostra o fim por
    // ~1,5 s ("Venceu", "Resolvido em outro lugar"); o resto sai calado. A notificação do sistema dele fecha junto.
    for (const x of st.itens) {
      if (novas.has(x.chave)) continue;
      fecharNotificacao(x);
      if (st.fim.has(x.chave) || st.semFim.has(x.chave)) continue;
      if (st.visivel && x.chave === st.atual) {
        const venceu = x.vence <= agora + 500;
        let texto = venceu ? TX.venceu : TX.resolvido;
        if (!venceu && ehOk(x)) { const e = estadoOk(x, d, agora); if (e && e.estado !== "pendente" && e.texto) texto = e.texto; }
        st.fim.set(x.chave, {item: x, fase: venceu ? "venceu" : "resolvido", texto, ate: agora + RESULTADO_MS});
      }
    }
    st.semFim.clear();
    // o que está andando (o toque daqui): o OK lê o estado da página (o mesmo do card); a decisão volta pela promessa
    for (const [k, f] of st.fim) {
      if (f.fase === "indo" && ehOk(f.item)) {
        const e = estadoOk(f.item, d, agora);
        if (e && e.estado !== "enviando" && e.estado !== "pendente") Object.assign(f, faseDoOk(e), {ate: agora + (e.estado === "erro" ? ERRO_MS : RESULTADO_MS)});
        if (!novas.has(k)) fecharNotificacao(f.item);
      }
      if (f.fase === "indo" && agora - (f.t || agora) > SEM_RESPOSTA_MS) Object.assign(f, {fase: "falha", texto: TX.semResposta, ate: agora + ERRO_MS});
      if (f.ate && f.ate <= agora) st.fim.delete(k);
    }
    // a conferência de um item que saiu ou cujo lote mudou (outra versão no PC): volta às opções
    if (st.conf) {
      const c = lista.find(x => x.chave === st.conf.chave);
      if (!c || c.ver !== st.conf.ver || c.marca !== st.conf.marca) st.conf = null;
    }
    const quente = x => x.alvo - agora <= QUENTE_MS;
    const novos = lista.filter(x => !st.vistos.has(x.chave));
    for (const x of novos) {
      st.vistos.add(x.chave);
      const r = x.alvo - agora;
      if (r <= BIPE_DE_NOVO_MS) st.bipe30.add(x.chave);
      if (r <= ULTIMO_MINUTO_MS) st.ultimoMin.add(x.chave);
    }
    // os que pedem a cara dele agora (uma vez cada): o novo que vence em até 1 h e o de antes que entrou na última hora.
    // O que vence depois disso (a decisão de amanhã) fica na pílula, sem bipe
    const chegam = lista.filter(x => quente(x) && !st.quentes.has(x.chave));
    for (const x of chegam) st.quentes.add(x.chave);
    st.itens = lista;
    let abrir = null, tocar = false;
    for (const x of chegam) {
      const g = st.guardados[chaveG(x)];
      if (!g || !g.d) abrir = abrir || x;   // o «Ver depois» (desta visita ou de outra) não reabre sozinho
      if (!g) tocar = true;                 // o que já tocou noutra visita não bipa de novo
      guardar(x, false);
    }
    if (abrir) {
      if (!st.visivel || st.encolhido) st.atual = abrir.chave;   // com o popup na frente, o que está sob o dedo não troca
      st.encolhido = false;
    }
    if (tocar) alertar();
    if (st.espera && novos.some(ehOk)) st.espera = 0;   // o OK que o push anunciou chegou
    // o toque no push (#prazo=…): o popup abre nesse item
    if (st.focar) {
      const f = acharFoco(st.focar, mostrados());
      if (f) { st.atual = f.chave; st.encolhido = false; st.peloToque = true; st.focar = ""; }
    }
    // aberto sem nada quente (o OK respondido, e sobrou a decisão de amanhã): encolhe na pílula, a não ser que ele mesmo
    // tenha aberto (a pílula, o push)
    if (!st.encolhido && !st.peloToque && !mostrados().some(x => st.fim.has(x.chave) || quente(x))) st.encolhido = true;
    // a memória do que já foi visto não cresce sem fim (só os que ainda estão nos dados)
    if (st.vistos.size > 200) st.vistos = new Set([...st.vistos].filter(k => novas.has(k) || st.fim.has(k)));
    if (st.quentes.size > 200) st.quentes = new Set([...st.quentes].filter(k => novas.has(k)));
    desenhar(agora);
  }
  function sincronizar() {
    try { sinc(); } catch (e) { st.erros++; try { console.warn("popup_prazo", e); } catch (_) {} }
  }
  // a cada 1 s (o tic da página): a contagem, a barra, o armar e os limites (30 s: o bipe de novo; o último minuto: o
  // encolhido reabre, uma vez; a última hora: abre, uma vez; vencido ou o fim mostrado: a volta). A reunião não bipa de
  // novo nem reabre sozinha (21/12, o cético: o modal com bipe 5 min antes já avisa)
  function tic(agora) {
    try {
      agora = Number.isFinite(agora) ? agora : Date.now();
      if (!st.itens.length && !st.fim.size) return;
      let volta = false;
      for (const x of st.itens) {
        const r = x.alvo - agora;
        if (x.vence <= agora) volta = true;
        if (!st.quentes.has(x.chave) && r <= QUENTE_MS) volta = true;
        if (x.tipo === "reuniao") continue;
        if (r > 0 && r <= BIPE_DE_NOVO_MS && !st.bipe30.has(x.chave)) { st.bipe30.add(x.chave); alertar(); }
        if (r > 0 && r <= ULTIMO_MINUTO_MS && !st.ultimoMin.has(x.chave)) {
          st.ultimoMin.add(x.chave);
          if (st.encolhido) { st.encolhido = false; st.atual = x.chave; volta = true; }
        }
      }
      for (const f of st.fim.values()) if ((f.ate && f.ate <= agora) || (f.fase === "indo" && agora - (f.t || agora) > SEM_RESPOSTA_MS)) volta = true;
      if (volta) return sinc();
      pintarArma(agora);
      pintarContas(agora);
    } catch (e) { st.erros++; try { console.warn("popup_prazo", e); } catch (_) {} }
  }

  // ---- os toques ----
  function decidir(it, conf, agora) {
    const f = {item: it, fase: "indo", texto: TX.decidindo, t: agora};
    st.conf = null;
    st.fim.set(it.chave, f);
    desenhar(agora);
    let p;
    try { p = op.decidir(it, conf.op, {ver: conf.ver, marca: conf.marca}); } catch (e) { p = {ok: false, texto: TX.naoSaiu}; }
    Promise.resolve(p).then(r => r, () => null).then(r => {
      if (st.fim.get(it.chave) !== f) return;
      const ok = !!(r && r.ok);
      Object.assign(f, {fase: ok ? "ok" : "falha", texto: ok ? TX.decidido(conf.rotulo) : linha(r && r.texto, 200) || TX.naoSaiu,
        ate: Date.now() + (ok ? RESULTADO_MS : ERRO_MS)});
      if (ok) fecharNotificacao(it);
      sincronizar();
    });
  }
  function acao(a, b) {
    const agora = Date.now();
    if (a === "depois") return verDepois();
    if (a === "ant" || a === "prox") return mover(a === "prox" ? 1 : -1);
    const it = mostrados().find(x => x.chave === st.atual);
    if (!it || st.fim.has(it.chave)) return;
    if (b.hasAttribute("data-pp-arma") && agora < st.armaEm) return;   // ainda não armou: o toque que já ia cair ali não vale
    if ((a === "permitir" || a === "negar") && ehOk(it)) {
      if (!it.comSinal) return;
      st.fim.set(it.chave, {item: it, fase: "indo", texto: OK.TX.enviando(a), t: agora});
      desenhar(agora);
      try { if (fn(op.responder)) op.responder(it, a); } catch (e) { st.erros++; }
      // a página não aceitou o toque (o PC caiu agora: o aviso dela diz): os botões voltam
      const e = estadoOk(it, lerDados(), Date.now());
      if (!e || e.estado === "pendente") st.fim.delete(it.chave);
      return sinc();
    }
    // 21/12 (o cético da frente): a opção só MARCA; a conferência (a linha que vai, com o comentário do rascunho) mostra
    // o Enviar e o Voltar, como a folha «Confira antes de enviar» das Decisões, e guarda a versão do lote que ele viu
    if (a === "opcao" && it.tipo === "decisao" && it.pergunta && fn(op.decidir)) {
      const id = String(b.dataset.ppOp || ""), o = it.pergunta.opcoes.find(x => x.id === id);
      if (!o && !(it.pergunta.opcoes.length === 0 && (id === "__sim" || id === "__nao"))) return;
      const rotulo = id === "__sim" ? "Sim" : id === "__nao" ? "Não (reavaliar)" : `${id}${o.titulo ? ` · ${o.titulo}` : ""}`;
      let c = null;
      try { c = fn(op.conferir) ? op.conferir(it, id) : null; } catch (e) { st.erros++; c = {ok: false, texto: TX.naoSaiu}; }
      if (c && c.ok === false) {
        if (c.abriu) return verDepois();   // a página abriu o lote nas Decisões (o lote mudou, a folha aberta)
        st.fim.set(it.chave, {item: it, fase: "falha", texto: linha(c.texto, 200) || TX.naoSaiu, ate: agora + ERRO_MS});
        return desenhar(agora);
      }
      const linhas = c && Array.isArray(c.linhas) && c.linhas.length ? c.linhas
        : [{ico: id === "__nao" ? "👎" : "👍", resumo: rotulo, comentario: ""}];
      st.conf = {chave: it.chave, op: id, rotulo, linhas, ver: it.ver || "", marca: it.marca || ""};
      return desenhar(agora);
    }
    if (a === "voltar" && st.conf) { st.conf = null; return desenhar(agora); }
    if (a === "enviar" && it.tipo === "decisao" && st.conf && st.conf.chave === it.chave && fn(op.decidir)) return decidir(it, st.conf, agora);
    if (a === "abrir") { verDepois(); if (fn(op.abrir)) op.abrir(it); return; }
    if (a === "rodar" && it.tipo === "para_voce" && it.podeRodar) { verDepois(); if (fn(op.rodar)) op.rodar(it); return; }
    if ((a === "ciente" || a === "entrar") && it.tipo === "reuniao") {
      if (a === "entrar" && it.link) {
        if (fn(op.entrar)) op.entrar(it);
        else { try { win.open(it.link, "_blank", "noopener"); } catch (_) {} }
      }
      marcarCiente(it);
      st.semFim.add(it.chave);
      return sinc();
    }
  }
  caixa.addEventListener("click", e => {
    const b = e.target && e.target.closest ? e.target.closest("[data-pp]") : null;
    if (!b || b.disabled || !caixa.contains(b)) return;
    // 21/12 (o cético da frente): o Permitir do OK não vale pelo teclado (o clique sem ponteiro, o detail 0 do Enter e do
    // espaço), como a janela de OK do Desktop (janela_ok.py: «Nada de teclado»): só o dedo ou o mouse
    if (b.dataset.pp === "permitir" && e.detail === 0) return;
    acao(b.dataset.pp, b);
  });
  pilula.addEventListener("click", () => { st.encolhido = false; st.peloToque = true; desenhar(Date.now()); });
  // o Esc é o «Ver depois»; o Tab fica dentro do popup (o aria-modal)
  doc.addEventListener("keydown", e => {
    if (!st.visivel) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); verDepois(); return; }   // o Esc não fecha o que está por baixo
    if (e.key !== "Tab") return;
    const bs = [...cartao.querySelectorAll("button:not([disabled])")];
    if (!bs.length) return;
    const i = bs.indexOf(doc.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); bs[bs.length - 1].focus(); }
    else if (!e.shiftKey && (i < 0 || i === bs.length - 1)) { e.preventDefault(); bs[0].focus(); }
  }, true);

  return {
    sincronizar, tic,
    // o toque no push: abre o popup no item (k: "<tipo>|<pc>|<id>", ou "ok" para qualquer OK). Devolve se abriu.
    focar(k) {
      const quer = st.focar;   // o item do push (#prazo=) vale mais que o "ok" genérico do recado de antes
      sincronizar();
      // (o "ok" sem o item, do recado de antes ou do hash que a volta já aplicou: o OK que está na tela fica)
      const mostra = mostrados(), alvo = acharFoco(quer, mostra) || (k === "ok" && mostra.find(x => x.chave === st.atual && ehOk(x)))
        || acharFoco(String(k || ""), mostra);
      if (!alvo) return false;
      st.focar = ""; st.atual = alvo.chave; st.encolhido = false; st.peloToque = true;
      desenhar(Date.now());
      return true;
    },
    querFocar(k) { st.focar = typeof k === "string" ? k.slice(0, 300) : ""; },
    // 21/12 (o cético, ALTO): o push do OK chegou com o app aberto: por ESPERA_MS, o inteiro a cada ESPERA_CADA_MS até
    // o card aparecer (o pedeInteiro)
    esperar(agora) { st.espera = (Number.isFinite(agora) ? agora : Date.now()) + ESPERA_MS; },
    aberto: () => st.visivel,
    // o popup na frente, ou um toque daqui ainda andando: a página nova não recarrega por baixo
    ocupado: () => st.visivel || [...st.fim.values()].some(f => f.fase === "indo"),
    // o inteiro: a cada ESPERA_CADA_MS na espera do push do OK (um número: o intervalo); a cada ~15 s (volta.js, true)
    // com item que vence logo (não a reunião, que não muda no PC)
    pedeInteiro: agora => {
      agora = Number.isFinite(agora) ? agora : Date.now();
      if (st.espera > agora) return ESPERA_CADA_MS;
      if (st.espera) st.espera = 0;
      return st.itens.some(x => x.tipo !== "reuniao" && x.vence - agora <= INTEIRO_PERTO_MS)
        || [...st.fim.values()].some(f => f.fase === "indo" && ehOk(f.item));
    },
    estado: () => ({visivel: st.visivel, encolhido: st.encolhido && st.itens.length > 0, atual: st.atual, itens: st.itens.map(x => x.chave),
      fim: [...st.fim.values()].map(f => [f.item.chave, f.fase, f.texto]), bipes: st.bipes, vibrou: st.vibrou, erros: st.erros,
      armado: Date.now() >= st.armaEm, fechadas: st.fechadas.slice(), cientes: Object.keys(st.cientes), conf: st.conf ? st.conf.op : "",
      espera: st.espera, audio: st.audio ? String(st.audio.state || "") : ""}),
  };
}

const PopupPrazo = {TIPOS, ANTES_REUNIAO_MS, DEPOIS_REUNIAO_MS, ARMA_MS, RESULTADO_MS, ERRO_MS, ULTIMO_MINUTO_MS, BIPE_DE_NOVO_MS, HORA_MS,
  PRAZO_MAX_MS, INTEIRO_PERTO_MS, SEM_RESPOSTA_MS, MAX_ITENS, CIENTES, QUENTE_MS, VISTOS, ESPERA_MS, ESPERA_CADA_MS, TX, CSS, chaveDe,
  lerChave, tagDe, itensOk, itemDecisao, itemParaVoce, itensReuniao, linkSeguro, linkDaReuniao, urgentes, textoPrazo, fracao, textoPilula,
  htmlItem, htmlConf, assinatura, assinaturaArma, estilo, ligar, esc, mmss, hm};
if (typeof module !== "undefined" && module.exports) module.exports = PopupPrazo;
raiz.PopupPrazo = PopupPrazo;
})(typeof window !== "undefined" ? window : globalThis);
