// Seaninho no celular: o cartão "Chegou ao limite" (07/12/2026, especificação B, tarefa 5; pedido do Arthur de 04/12: o aviso
// em português com Continuar, igual ao da Orquestradora do PC). "Não crie, copie": é o port do konoha-local.
//   - As contas (traduzir, parseVolta, cartaoDe) são o avisos.py do Konoha linha a linha: o horário (avisos.py 66-125), a
//     tabela dos avisos (134-159, a ordem importa: o primeiro que casa vence), o traduzir (164-192) e o cartão (204-218). O
//     test_limite.cjs roda os casos do test_avisos.py e compara com o avisos.py de verdade quando ele está neste PC.
//   - O cartão (htmlCartao, faltam, linhaVolta, o "Continuar" um por aviso, "Enviado ✓" e a saída em 650 ms, o erro em
//     palavras, o espaço do "Entrar de novo") é o web/limite.js do Konoha 1-121; o CSS é o web/limite.css 1-32 no tema da
//     noite daqui (o degradê igual, a base no azul do app, o botão no coral com o texto escuro, como os botões cheios do app).
//   - Diferença consciente (especificação B, 2.9): aqui a conversa é a do conversa.py (o aviso chega em inglês, sem
//     "alerta"), então o cartão traduz o texto; as linhas de ferramenta depois do aviso não tiram o cartão; e o "já mandou
//     depois" olha também a fila local (o 🕓 que ainda não chegou ao banco).
// Sem tela e sem rede nas contas (rodam no Node). O DOM só no ligar/pintar. Todo texto de fora entra por esc().
// 11/12 (o chat reserva, chat_reserva.js; contrato docs/CHAT-RESERVA.md do konoha-local): (1) as duas conversas do chat
// reserva (o lado do IA Hub e o do Nemotron) nunca ganham este cartão nem o «no limite»: o erro delas é do porteiro da
// reserva, e o «Continuar» só gerava outro erro; a causa vai na faixa delas (ChatReserva.causaCurta). (2) No cartão da
// central (no chat dela e no Início), o lugar reservado do «Entrar de novo» recebe o «🛟 Usar o chat reserva» (o mesmo
// botão do limite.js do Konoha), que só ABRE a conversa do chat reserva (nunca manda nada); no login ele vem primeiro,
// porque o «Continuar» não resolve o token revogado. (3) Sem o cartão, o central_fora do retrato do Konoha (a central sem
// responder, ctx.centralFora) vira o cartão «fora», com o texto do Konoha, o «há N min» e o mesmo botão.
(function (raiz) {
"use strict";

const BRASILIA_MS = -3 * 3600e3;   // America/Sao_Paulo não tem horário de verão desde 2019: UTC-3 fixo (avisos.py 15-16, 23)
const DIA_MS = 86400e3;
const MESES = {jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12};
const CARTAO_TIPOS = ["limite5h", "limite_semana", "limite_modelo", "limite", "login"];
const SAI_MS = 650;                // "Enviado ✓" fica isso antes do cartão sair (limite.js do Konoha 78)
const GUARDA_MS = 12 * 3600e3, GUARDA_MAX = 30;   // os escondidos e enviados guardados no aparelho
const CHAVE = "seaninho.limite";

const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]));
const dois = n => String(n).padStart(2, "0");
// 11/12: a conversa é do chat reserva? (o ChatReserva da página; sem ele, nenhuma é)
const daReserva = s => { try { const C = raiz.ChatReserva; return !!(C && typeof C.lado === "function" && C.lado(s)); } catch (e) { return false; } };
const RESERVA = "Usar o chat reserva";

// ---- o horário de volta (avisos.py 66-125) -------------------------------------------------------------------------
const RESETS = /(?:(?<mes>[A-Za-z]{3,9})\.?\s+(?<dia>\d{1,2})(?:,|\s+at|\s+às)?\s+)?(?:at\s+)?(?<h>\d{1,2})(?::(?<m>\d{2}))?\s*(?<ap>[ap]\.?m\.?)?(?:\s*\((?<tz>[^)]+)\))?/i;
const RESETS_LINHA = /resets?\s*(?:at\s*)?(?<r>[\s\S]*)$/i;
const SEGREDO_EPOCH = /\|(\d{9,11})\b/;   // "Claude AI usage limit reached|1733170800"

// O fuso: Brasília fixo (como o avisos._fuso) ou um do Intl; null quando o Intl não conhece o nome
function fuso(nome) {
  const n = String(nome || "").trim();
  if (!n || ["America/Sao_Paulo", "America/Bahia", "Brazil/East"].includes(n)) return {brasilia: true, off: () => BRASILIA_MS};
  let f;
  try {
    f = new Intl.DateTimeFormat("en-US", {timeZone: n, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric",
      hour: "numeric", minute: "numeric", second: "numeric"});
  } catch (e) { return null; }
  // o deslocamento do fuso num instante: a hora de parede lá menos a hora UTC
  const off = ms => {
    const p = {};
    for (const x of f.formatToParts(new Date(ms))) p[x.type] = Number(x.value);
    const parede = Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second);
    return parede - Math.floor(ms / 1000) * 1000;
  };
  return {brasilia: false, off};
}
// hora de parede (ms "como se fosse UTC") -> instante, como o datetime com fuso do Python (fold=0)
const paraInstante = (fz, parede) => { const g = parede - fz.off(parede); return parede - fz.off(g); };
const paraParede = (fz, ms) => ms + fz.off(ms);
const hhmm = d => d.getUTCMinutes() ? `${d.getUTCHours()}h${dois(d.getUTCMinutes())}` : `${d.getUTCHours()}h`;
const diaBr = ms => { const d = new Date(ms + BRASILIA_MS); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); };
// "" no mesmo dia, "amanhã " no seguinte, "05/12 " nos outros (o dia em Brasília, relativo a t)
function rotuloDia(alvoMs, tMs) {
  const a = diaBr(alvoMs), h = diaBr(tMs);
  if (a === h) return "";
  if (a === h + DIA_MS) return "amanhã ";
  const d = new Date(alvoMs + BRASILIA_MS);
  return `${dois(d.getUTCDate())}/${dois(d.getUTCMonth() + 1)} `;
}

// O que vem depois de "resets" ("6:50pm (America/Sao_Paulo)", "Dec 5, 3pm") -> {ts, hora, dia} no horário de Brasília
function parseVolta(resto, t) {
  const m = RESETS.exec(String(resto || "").trim());
  if (!m) return null;
  const g = m.groups;
  let h = Number(g.h);
  const mi = Number(g.m || 0), ap = String(g.ap || "").toLowerCase().replace(/\./g, "");
  if ((ap && !(h >= 1 && h <= 12)) || (!ap && h > 23) || mi > 59) return null;
  if (ap) h = h % 12 + (ap === "pm" ? 12 : 0);
  else if (!g.m) return null;   // "3" solto não é hora
  const fz = fuso(g.tz);
  if (!fz) return {ts: null, hora: `${h}h${dois(mi)}`.replace("h00", "h") + ` (${g.tz})`, dia: ""};
  const tMs = t * 1000, base = new Date(paraParede(fz, tMs));
  const mes = MESES[String(g.mes || "").slice(0, 3).toLowerCase()];
  const valida = (y, mo, d) => { const x = new Date(Date.UTC(y, mo - 1, d)); return x.getUTCMonth() === mo - 1 && x.getUTCDate() === d; };
  let alvo;
  if (mes && g.dia) {
    let y = base.getUTCFullYear();
    const dia = Number(g.dia);
    if (!valida(y, mes, dia)) return null;
    alvo = paraInstante(fz, Date.UTC(y, mes - 1, dia, h, mi));
    const ontem = paraInstante(fz, paraParede(fz, tMs) - DIA_MS);
    if (alvo < ontem) {
      y += 1;
      if (!valida(y, mes, dia)) return null;
      alvo = paraInstante(fz, Date.UTC(y, mes - 1, dia, h, mi));
    }
  } else {
    const parede = Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate(), h, mi);
    alvo = paraInstante(fz, parede);
    if (alvo <= tMs) alvo = paraInstante(fz, parede + DIA_MS);
  }
  return {ts: Math.trunc(alvo / 1000), hora: hhmm(new Date(alvo + BRASILIA_MS)), dia: rotuloDia(alvo, tMs)};
}
function falaVolta(v) {
  if (!v) return "";
  const sufixo = v.ts ? " (horário de Brasília)" : "", dia = v.dia;
  const quando = dia.startsWith("amanhã") ? "amanhã às" : dia ? `em ${dia.trim()} às` : "às";
  return ` · volta ${quando} ${v.hora}${sufixo}`;
}

// ---- a tabela dos avisos (avisos.py 134-159): regex em minúsculas, tipo, título, cartão? --------------------------------
const LIMITES = [
  [/(?:5[- ]?hour|five[- ]?hour|session) limit/, "limite5h", "Você chegou ao limite de 5 horas"],
  [/(?:weekly|7[- ]?day|seven[- ]?day|week) limit|weekly usage/, "limite_semana", "Você chegou ao limite da semana"],
  [/opus limit/, "limite_modelo", "Você chegou ao limite do Opus"],
  [/sonnet limit/, "limite_modelo", "Você chegou ao limite do Sonnet"],
  [/out of extra usage|extra usage (?:limit|is)/, "limite", "Acabou o uso extra da conta"],
  [/hit your (?:usage )?limit|usage limit (?:reached|exceeded)|limit reached|you'?ve hit|reached your .{0,20}limit/, "limite", "Você chegou ao limite de uso da conta"],
];
const LOGIN = /login expired|please run \/login|not logged in|oauth (?:session|token)|failed to authenticate|authentication[_ ]error|invalid api key|invalid x-api-key|could not be refreshed/;
const ERROS = [
  [/credit balance is too low/, "O saldo de créditos da conta está baixo demais"],
  [/prompt is too long|context (?:window|length)/, "A conversa ficou grande demais para o modelo (use /compact)"],
  [/request timed out|timed out|\b408\b/, "O pedido demorou demais e foi cancelado (408). Tente de novo"],
  [/connection (?:lost|error|reset|closed)|econnreset|network error|fetch failed/, "A conexão caiu. Confira o que já ficou gravado antes de refazer"],
  [/overloaded|\b529\b/, "Os servidores da Anthropic estão sobrecarregados (529). Tente de novo em instantes"],
  [/\b429\b|rate[_ ]limit|too many requests/, "Muitos pedidos de uma vez (429). Espere um pouco e tente de novo"],
  [/\b503\b|service unavailable/, "Serviço indisponível no momento (503). Tente de novo em instantes"],
  [/\b50[024]\b|\b52\d\b|internal server error|bad gateway|gateway time/, "Erro nos servidores (5xx). Tente de novo em instantes"],
  [/\b401\b|\b403\b|permission denied|forbidden/, "A conta não tem acesso a este pedido (401/403)"],
  [/could not process image|image .{0,30}too large|invalid.*image/, "Não deu para processar a imagem enviada"],
  [/invalid[_ ]request/, "O pedido foi recusado como inválido"],
  [/model .{0,40}(?:not found|not available|has been suspended)/, "O modelo pedido não está disponível para esta conta"],
];

// Um aviso de sistema em português. Sempre devolve algo: o que não está na tabela vira "Aviso do sistema:" com o original.
function traduzir(texto, t) {
  const original = String(texto == null ? "" : texto).replace(/\s+/g, " ").trim();
  const baixo = original.toLowerCase();
  t = Number(t) || Date.now() / 1000;
  const r = RESETS_LINHA.exec(original);
  let volta = r ? parseVolta(r.groups.r, t) : null;
  if (!volta) {
    const e = SEGREDO_EPOCH.exec(original);
    if (e) {
      const ts = Number(e[1]);
      volta = {ts, hora: hhmm(new Date(ts * 1000 + BRASILIA_MS)), dia: rotuloDia(ts * 1000, t * 1000)};
    }
  }
  for (const [padrao, tipo, titulo] of LIMITES) {
    if (padrao.test(baixo)) {
      return {texto: titulo + falaVolta(volta), titulo, tipo, cartao: true, volta_ts: volta ? volta.ts : null,
        volta_hora: volta ? volta.hora : null, volta_dia: volta ? volta.dia : ""};
    }
  }
  if (LOGIN.test(baixo)) {
    const titulo = "Login vencido";
    const detalhe = baixo.includes("/login") || baixo.includes("login") ? "entre de novo na conta (/login)" : "a conta precisa ser autenticada de novo";
    return {texto: `${titulo} · ${detalhe}`, titulo, tipo: "login", cartao: true, volta_ts: null, volta_hora: null, volta_dia: ""};
  }
  for (const [padrao, frase] of ERROS) {
    if (padrao.test(baixo)) return {texto: frase, titulo: frase, tipo: "erro", cartao: false, volta_ts: null, volta_hora: null, volta_dia: ""};
  }
  return {texto: "Aviso do sistema:", titulo: "Aviso do sistema", tipo: "desconhecido", cartao: false, volta_ts: null,
    volta_hora: null, volta_dia: "", original: original.slice(0, 300)};
}
const reconhecido = texto => traduzir(texto).tipo !== "desconhecido";

// ---- o cartão (avisos.cartao 204-218, na conversa do conversa.py) -----------------------------------------------------
// A linha de ferramenta ("🔧 Bash · Edit +2": aviso sem texto, com "ferramentas") não conta como fala (especificação 2.9).
const ehFerramenta = m => m && m.de === "aviso" && !String(m.texto || "").trim() && Array.isArray(m.ferramentas);
// O cartão só existe enquanto a ÚLTIMA fala é um aviso de limite ou de login; falou outra coisa, ou o Arthur já mandou algo
// depois (o.jaMandouDepois(t) ou true), null.
function cartaoDe(conversa, o) {
  o = o || {};
  const lista = Array.isArray(conversa) ? conversa : [];
  for (let i = lista.length - 1; i >= 0; i--) {
    const m = lista[i];
    if (!m || typeof m !== "object" || m.de === "direcionada" || ehFerramenta(m)) continue;
    if (m.de !== "aviso" || !String(m.texto || "").trim()) return null;
    const a = m.alerta && typeof m.alerta === "object" && CARTAO_TIPOS.includes(m.alerta.tipo) ? m.alerta : null;   // o formato do Konoha, se um dia vier
    const info = a || traduzir(m.texto, m.t);
    if (!CARTAO_TIPOS.includes(info.tipo)) return null;
    const ja = typeof o.jaMandouDepois === "function" ? o.jaMandouDepois(Number(m.t) || 0) : !!o.jaMandouDepois;
    if (ja) return null;
    return {id: String(m.id == null ? "" : m.id), tipo: info.tipo, titulo: info.titulo || "", volta_ts: info.volta_ts == null ? null : info.volta_ts,
      volta_hora: info.volta_hora || null, volta_dia: info.volta_dia || "", texto: a ? m.texto : info.texto, original: m.texto,
      acao: "continuar", t: m.t == null ? null : m.t};
  }
  return null;
}

// ---- as frases do cartão (limite.js do Konoha 9-39) --------------------------------------------------------------------
const TITULOS = {limite5h: "Chegou ao limite de 5 horas", limite_semana: "Chegou ao limite da semana", login: "Login vencido"};
const PERGUNTAS = {login: "Já entrou de novo na conta?"};
const titulo = c => TITULOS[c.tipo] || String(c.titulo || "Chegou ao limite").replace(/^Você\s+/i, "").replace(/^./, x => x.toUpperCase());
// "1 h 50 min", "45 min", "2 h"; já passou: ""
function faltam(ts, agora) {
  const min = Math.ceil((ts * 1000 - agora) / 60000);
  if (!(min > 0)) return "";
  const h = Math.floor(min / 60), m = min % 60;
  return h ? (m ? `${h} h ${dois(m)} min` : `${h} h`) : `${m} min`;
}
// "Volta às 18h50 (em 1 h 50 min)", "Volta amanhã às 2h", "Volta em 05/12 às 15h (o horário já passou)"; sem horário, ""
function linhaVolta(c, agora) {
  if (!c || !c.volta_hora) return "";
  const dia = c.volta_dia ? (/^amanhã/.test(c.volta_dia) ? "amanhã " : `em ${String(c.volta_dia).trim()} `) : "";
  const em = c.volta_ts ? faltam(c.volta_ts, agora) : "";
  return `Volta ${dia}às ${c.volta_hora}` + (em ? ` (em ${em})` : c.volta_ts ? " (o horário já passou)" : "");
}
const rotuloBotao = (c, agora) => c.volta_ts && c.volta_ts * 1000 > agora ? "Continuar mesmo assim" : "Continuar";
// No Início: "O Hokage parou no limite de 5 horas", "O Hokage parou: login vencido"
function tituloDe(c, nome) {
  const t = titulo(c);
  if (!nome) return t;
  return /^Chegou ao limite/.test(t) ? `${nome} parou no limite${t.slice("Chegou ao limite".length)}` : `${nome} parou: ${t.charAt(0).toLowerCase()}${t.slice(1)}`;
}

// A peça da galeria, o Andamento, o topo do chat e a aba Contas: {tipo, volta_*, rotulo} da sessão parada; com s.limite (o
// "limited" do scripto) e sem aviso legível, {} ("no limite" sem hora); sem nada, null. ctx (opcional, o da página): o
// jaMandouDepois(pc, id, t) do cartão, para os quatro lugares dizerem o mesmo que ele (o "continuar" já mandado tira o limite)
function daSessao(s, agora, ctx) {
  if (!s || daReserva(s)) return null;   // 11/12: o chat reserva não fica «no limite» (o erro é do porteiro, com a causa)
  agora = agora || Date.now();
  const ja = ctx && typeof ctx.jaMandouDepois === "function" ? t => ctx.jaMandouDepois(s.pc, s.id, t) : null;
  const c = cartaoDe(s.conversa, ja ? {jaMandouDepois: ja} : undefined);
  if (!c) return s.limite ? {} : null;
  let rotulo;
  if (c.tipo === "login") rotulo = "login vencido";
  else if (c.volta_ts && c.volta_ts * 1000 <= agora) rotulo = "no limite · já pode continuar";
  else if (c.volta_hora) rotulo = `no limite · volta ${c.volta_dia ? (/^amanhã/.test(c.volta_dia) ? "amanhã " : String(c.volta_dia).trim() + " ") : ""}${c.volta_hora}`;
  else rotulo = "no limite";
  return {id: c.id, tipo: c.tipo, titulo: titulo(c), volta_ts: c.volta_ts, volta_hora: c.volta_hora, volta_dia: c.volta_dia, rotulo};
}

// O relógio de areia (limite.js do Konoha 15-25), em texto SVG
const AMPULHETA = `<svg viewBox="0 0 32 32" width="40" height="40" aria-hidden="true" focusable="false"><path d="M9 4h14M9 28h14M10 4c0 7 6 8 6 12s-6 5-6 12M22 4c0 7-6 8-6 12s6 5 6 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.4 24.5c1.2-1.6 2.4-2 3.6-2s2.4.4 3.6 2z" fill="currentColor" opacity=".85"/></svg>`;
const ERRO_ENVIO = "Não deu para confirmar o envio. Confira a conversa antes de tentar de novo.";

// O cartão em HTML. o: {agora, estado ("enviando"|"ok"|"erro"|""), pc, sessao, noInicio, nomeSessao, entra, reserva (11/12:
// o «🛟 Usar o chat reserva», só no cartão da central)}
function htmlCartao(c, o) {
  if (!c) return "";
  o = o || {};
  if (c.tipo === "fora") return htmlFora(c, o);
  const agora = o.agora || Date.now(), estado = o.estado || "";
  const volta = linhaVolta(c, agora);
  const rot = estado === "enviando" ? "Enviando…" : estado === "ok" ? "Enviado ✓" : rotuloBotao(c, agora);
  const tit = o.noInicio ? tituloDe(c, o.nomeSessao || "O Hokage") : titulo(c);
  const base = o.noInicio ? "" : `<p class="lim-pergunta">${esc(PERGUNTAS[c.tipo] || "Já trocou de conta?")}</p>`;
  // o espaço do "Entrar de novo" (login), como no Konoha: o Arthur ainda vai decidir; nada abre navegador nem mexe em conta
  const ver = o.noInicio ? "" : `<button type="button" class="lim-ver" data-lim-ver="">Ver sessões paradas</button>`;
  // 11/12: o «Usar o chat reserva» no lugar reservado; no login ele vem primeiro (o Continuar não resolve o token revogado)
  const login = c.tipo === "login", res = o.reserva ? `<button type="button" class="lim-reserva${login ? " principal" : ""}" data-lim-reserva="${esc(c.tipo)}">🛟 ${RESERVA}</button>` : "";
  return `<section class="lim-cartao${o.noInicio ? " lim-inicio" : ""}${o.entra ? " entra" : ""}" data-tipo="${esc(c.tipo)}" data-lim-id="${esc(c.id)}" data-rotulo="${esc(rotuloBotao(c, agora))}" aria-label="Aviso de limite da conta">`
    + `<div class="lim-topo"><div class="lim-ic">${AMPULHETA}</div><div class="lim-tx"><h3 class="lim-titulo">${esc(tit)}</h3>`
    + `<p class="lim-volta"${volta ? "" : " hidden"}>${esc(volta)}</p></div></div>`
    + `<div class="lim-base">${base}<div class="lim-bts">${login ? res : ""}`
    + `<button type="button" class="lim-continuar${login && res ? " sec" : ""}" data-lim-continuar="${esc(c.id)}" data-pc="${esc(o.pc || "")}" data-sessao="${esc(o.sessao || "")}"${estado === "enviando" || estado === "ok" ? " disabled" : ""}>${esc(rot)}</button>`
    + `${login ? "" : res}<!-- aqui entra o "Entrar de novo" (login), quando o Arthur decidir -->${ver}</div>`
    + `<p class="lim-erro" role="alert">${estado === "erro" ? esc(ERRO_ENVIO) : ""}</p></div></section>`;
}
// 11/12: o cartão «fora» (a central sem responder, o central_fora do Konoha já passado pelo ChatReserva.centralFora:
// {motivo, texto, quando, id}): o texto do Konoha, o «há N min» e o «Usar o chat reserva»; sem como usar, a frase de onde
// ele roda. «Agora não» esconde este (o id; um id novo traz o cartão de volta).
function htmlFora(c, o) {
  const f = c.fora || {};
  const bt = o.reserva ? `<button type="button" class="lim-reserva principal" data-lim-reserva="${esc(f.motivo || "fora")}">🛟 ${RESERVA}</button>`
    : `<p class="lim-pergunta">O chat reserva roda em Konoha, com o Konoha aberto no WIN.</p>`;
  return `<section class="lim-cartao lim-fora${o.noInicio ? " lim-inicio" : ""}${o.entra ? " entra" : ""}" data-tipo="fora" data-motivo="${esc(f.motivo)}" data-lim-id="${esc(c.id)}" aria-label="A central não está respondendo">`
    + `<div class="lim-topo"><div class="lim-ic">${AMPULHETA}</div><div class="lim-tx"><h3 class="lim-titulo">${esc(f.texto)}</h3>`
    + `<p class="lim-volta"${f.quando ? "" : " hidden"}>${esc(f.quando)}</p></div></div>`
    + `<div class="lim-base"><div class="lim-bts">${bt}<button type="button" class="lim-ver" data-lim-fora-x="${esc(c.id)}">Agora não</button></div></div></section>`;
}

const CSS = `
/* 07/12: o cartão de limite (limite.js), o web/limite.css do Konoha 1-32 no tema da noite: o degradê do âmbar queimado ao
   vermelho-telha, a base no azul do app, o Continuar em coral com o texto escuro (5,4:1), "Ver sessões paradas" sublinhado */
.lim-cartao{display:block;margin:8px 0 6px;border-radius:16px;overflow:hidden;background:rgba(14,28,62,.94);border:1px solid var(--stroke-2);box-shadow:0 8px 24px rgba(0,0,0,.38);text-align:left}
.lim-cartao.entra{animation:lim-entra .3s cubic-bezier(.2,.8,.2,1)}
.lim-cartao.saindo{animation:lim-sai .3s ease-in forwards;pointer-events:none}
.lim-topo{display:flex;align-items:center;gap:12px;padding:12px 14px;color:#fff;background:linear-gradient(135deg,#A65F1E 0%,#B5553A 52%,#8E3F2E 100%)}
.lim-cartao[data-tipo="login"] .lim-topo,.lim-cartao[data-tipo="login"]>.esp-cab{background:linear-gradient(135deg,#8E3F2E 0%,#B5553A 55%,#A65F1E 100%)}
.lim-ic{flex:none;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.16);box-shadow:inset 0 0 0 1px rgba(255,255,255,.28)}
.lim-ic svg{width:30px;height:30px}
.lim-tx{min-width:0}
.lim-titulo{margin:0;font-size:17px;font-weight:700;line-height:1.25;color:#fff;text-transform:none;letter-spacing:0;text-shadow:0 1px 2px rgba(60,20,10,.35)}
.lim-volta{margin:3px 0 0;font-size:14.5px;color:#fff;font-variant-numeric:tabular-nums}
.lim-base{padding:12px 14px}
.lim-pergunta{margin:0;font-size:16px;font-weight:600;color:var(--ink)}
.lim-bts{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin-top:10px}
.lim-continuar{flex:1 1 100%;min-height:48px;padding:0 18px;border-radius:999px;background:var(--coral);color:var(--navy);font-size:16px;font-weight:700;
  box-shadow:0 4px 14px -4px rgba(255,90,79,.7);transition:transform .12s,filter .12s}
.lim-continuar:active:not(:disabled){transform:scale(.98)}
.lim-continuar:disabled{opacity:.85;cursor:default}
.lim-continuar:focus-visible,.lim-ver:focus-visible{outline:2px solid var(--gold-2);outline-offset:2px}
.lim-ver{min-height:44px;padding:0 4px;color:var(--muted);font-size:14px;text-decoration:underline;text-underline-offset:3px}
/* 11/12: o «🛟 Usar o chat reserva» (o principal no login e no cartão «fora»; o Continuar passa a secundário) */
.lim-reserva{flex:1 1 100%;min-height:48px;padding:0 18px;border-radius:999px;background:rgba(255,255,255,.1);border:1px solid var(--stroke-2);color:var(--ink);font-size:16px;font-weight:700}
.lim-reserva.principal{background:var(--coral);color:var(--navy);border-color:transparent;box-shadow:0 4px 14px -4px rgba(255,90,79,.7)}
.lim-continuar.sec{background:rgba(255,255,255,.1);color:var(--ink);border:1px solid var(--stroke-2);box-shadow:none}
.lim-reserva:focus-visible{outline:2px solid var(--gold-2);outline-offset:2px}
.lim-reserva:active{transform:scale(.98)}
.lim-fora .lim-topo,.lim-inicio.lim-fora>.esp-cab{background:linear-gradient(135deg,#34497F 0%,#54478A 55%,#6E4483 100%)}
.lim-erro{margin:6px 0 0;font-size:13.5px;color:#FFB1AA}
.lim-erro:empty{display:none}
/* no Início: só o topo e o botão (o "Já trocou de conta?" fica no chat); o ▾ do Início organizável entra no degradê */
#p-limite .lim-cartao{margin:0 0 12px}
.lim-inicio>.esp-cab{margin:0!important;padding-left:12px;background:linear-gradient(135deg,#A65F1E 0%,#B5553A 52%,#8E3F2E 100%)}
.lim-inicio>.esp-cab .lim-topo{flex:1;background:none;padding-left:2px}
#tabInicio .lim-inicio>.esp-cab .esp-rec{color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.35)}   /* 07/12: o ▾ branco sobre o laranja, 4,9:1 (o #tabInicio .esp-rec, mais forte, deixava o --faint: 1,1:1) */
.lim-inicio .lim-bts{margin-top:0}
#dLimite:empty{display:none}
#dLimite .lim-cartao{margin:6px 8px 8px}
/* o pisca das sessões paradas (limite.css 27-30) */
.lim-pisca{animation:lim-pisca 1.6s ease-out}
@keyframes lim-entra{from{opacity:0;transform:translateY(10px) scale(.985)}}
@keyframes lim-sai{to{opacity:0;transform:translateY(8px) scale(.97)}}
@keyframes lim-fundir{from{opacity:0}}
@keyframes lim-fundir-sai{to{opacity:0}}
@keyframes lim-pisca{0%,100%{box-shadow:none}30%{box-shadow:0 0 0 3px rgba(226,184,74,.6)}}
@media (prefers-reduced-motion:reduce){.lim-cartao.entra{animation:lim-fundir .2s linear}.lim-cartao.saindo{animation:lim-fundir-sai .2s linear forwards}.lim-pisca{animation:none;outline:3px solid rgba(226,184,74,.6);outline-offset:2px}}
`;

// ---- a tela (só no navegador) -------------------------------------------------------------------------------------------
const estados = {};                 // id do aviso -> "enviando" | "ok" | "erro"
const animados = new Set();         // o "entra" só na primeira vez de cada aviso
let guardados = {esc: {}, env: {}}; // id -> quando (ms): os que saíram (escondidos) e os enviados, no aparelho por 12 h
let op = null;

function limpar(g, agora) {
  const um = o => Object.fromEntries(Object.entries(o && typeof o === "object" ? o : {})
    .filter(([k, v]) => k && typeof v === "number" && agora - v < GUARDA_MS).sort((a, b) => b[1] - a[1]).slice(0, GUARDA_MAX));
  return {esc: um(g && g.esc), env: um(g && g.env)};
}
function ler(store) {
  try { return limpar(JSON.parse((store && store.get(CHAVE)) || "{}"), Date.now()); } catch (e) { return {esc: {}, env: {}}; }
}
function gravar() {
  guardados = limpar(guardados, Date.now());
  try { if (op && op.store) op.store.set(CHAVE, JSON.stringify(guardados)); } catch (e) { /* o aparelho sem espaço: fica na memória */ }
}
const escondido = id => !!guardados.esc[id];
const enviado = id => !!guardados.env[id] || estados[id] === "enviando" || estados[id] === "ok";

// O cartão da hora para uma sessão: o do cartaoDe; o que acabou de ser mandado continua até sair ("Enviado ✓")
function cartaoDaHora(s, ctx) {
  if (!s || daReserva(s)) return null;   // 11/12: o chat reserva tem a faixa dele (a causa do porteiro), nunca este cartão
  const ja = ctx && typeof ctx.jaMandouDepois === "function" ? t => ctx.jaMandouDepois(s.pc, s.id, t) : null;
  const c = cartaoDe(s.conversa, {jaMandouDepois: ja});
  if (c) return escondido(c.id) ? null : c;
  const c0 = ja ? cartaoDe(s.conversa) : null;
  return c0 && !escondido(c0.id) && (estados[c0.id] === "enviando" || estados[c0.id] === "ok") ? c0 : null;
}
// 11/12: ctx.reserva (bool ou função) diz se o chat reserva está à mão; ctx.ehCentral(s), se a conversa é a da central;
// ctx.centralFora (o objeto ou a função), a tira «central fora» já pronta ({motivo, texto, quando, id}: o
// ChatReserva.centralFora do retrato). O botão e o cartão «fora» só na central (e no Início, que é dela).
const valor = v => { try { return typeof v === "function" ? v() : v; } catch (e) { return null; } };
const daCentral = (s, ctx) => !!(s && ctx && typeof ctx.ehCentral === "function" && ctx.ehCentral(s));
function foraDaHora(s, ctx, noInicio) {
  if (!ctx || !(noInicio || daCentral(s, ctx))) return null;
  const f = valor(ctx.centralFora);
  if (!f || typeof f !== "object" || !String(f.texto || "").trim()) return null;
  const id = "fora:" + String(f.id || f.motivo || "central");
  return escondido(id) ? null : {id, tipo: "fora", fora: f};
}
const todos = (doc, id) => [...doc.querySelectorAll(".lim-cartao")].filter(x => x.dataset.limId === id);
function sair(el) {
  if (!el || el.classList.contains("saindo")) return;
  el.classList.add("saindo");
  const tira = () => { if (el.isConnected) el.remove(); };
  el.addEventListener("animationend", tira, {once: true});
  setTimeout(tira, 500);
}
function sumir(id) {
  guardados.esc[id] = Date.now();
  gravar();
  if (op && op.doc) {
    todos(op.doc, id).forEach(sair);
    if (linhaEscondida(op.doc).startsWith(linhaDoAviso(id) + "{")) esconderLinha(op.doc, "");   // o cartão saiu: a linha volta
  }
}
// O botão e o erro de todos os cartões daquele aviso (o do chat e o do Início), sem redesenhar
function rotular(id, c, agora) {
  if (!op || !op.doc) return;
  for (const card of todos(op.doc, id)) {
    const b = card.querySelector(".lim-continuar"), e = card.querySelector(".lim-erro"), st = estados[id] || "";
    if (b) {
      const t = st === "enviando" ? "Enviando…" : st === "ok" ? "Enviado ✓" : c ? rotuloBotao(c, agora || Date.now()) : card.dataset.rotulo || "Continuar";
      if (b.textContent !== t) b.textContent = t;
      b.disabled = st === "enviando" || st === "ok";
    }
    if (e) e.textContent = st === "erro" ? ERRO_ENVIO : "";
  }
}
function continuar(b) {
  const id = b.dataset.limContinuar, pc = b.dataset.pc, sessao = b.dataset.sessao;
  if (!id || !op || enviado(id)) return;   // um "continuar" por cartão
  estados[id] = "enviando";
  rotular(id);
  let vai;
  try { vai = op.enviar ? op.enviar(pc, sessao, "continuar") : false; } catch (e) { vai = false; }
  Promise.resolve(vai).then(ok => {
    if (!ok) throw new Error("não foi");
    estados[id] = "ok";
    guardados.env[id] = Date.now(); gravar();
    rotular(id);
    setTimeout(() => sumir(id), SAI_MS);
  }).catch(() => {
    estados[id] = "erro";   // o botão volta a valer, com o rótulo de antes, e o erro em palavras (limite.js do Konoha 79-84)
    rotular(id);
  });
}

// 07/12 (a conferência dos prints, telas 14, 22, 24 e 31): com o cartão em português na tela, a linha crua do aviso na
// conversa ("You've hit your 5-hour limit · resets …") some (a mesma coisa duas vezes, uma em inglês). É uma regra de CSS
// pelo id do aviso, posta depois do desenho: vale também quando a conversa se redesenha sem passar por aqui; o cartão
// saiu, a linha volta. id "" tira a regra.
const cssTexto = v => String(v).replace(/[\\"]/g, "\\$&").replace(/[\n\r\f]/g, " ");
const linhaDoAviso = id => `.msgs .aviso[data-id="${cssTexto(id)}"]`;
function esconderLinha(doc, id) {
  if (!doc || !doc.head || typeof doc.createElement !== "function") return;
  let s = doc.getElementById("estiloLimDup");
  const css = id ? `${linhaDoAviso(id)}{display:none}` : "";
  if (!s) {
    if (!css) return;
    s = doc.createElement("style"); s.id = "estiloLimDup"; doc.head.appendChild(s);
  }
  if (s.textContent !== css) s.textContent = css;
}
const linhaEscondida = doc => { const s = doc && doc.getElementById && doc.getElementById("estiloLimDup"); return s ? s.textContent : ""; };

// O #dLimite da conversa aberta: aparece, se atualiza (a linha da volta e o botão, sem refazer) e sai sozinho
function pintar(el, s, ctx) {
  if (!el) return;
  ctx = ctx || {};
  const agora = ctx.agora || Date.now(), c = cartaoDaHora(s, ctx) || foraDaHora(s, ctx), doc = el.ownerDocument || (op && op.doc);
  const atual = el.querySelector(".lim-cartao:not(.saindo)");
  esconderLinha(doc, c && c.tipo !== "fora" ? c.id : "");
  if (!c) { if (atual) sair(atual); return; }
  const reserva = !!(valor(ctx.reserva) && daCentral(s, ctx));   // 11/12: o «Usar o chat reserva» só na conversa da central
  if (atual && atual.dataset.limId === c.id && !!atual.querySelector("[data-lim-reserva]") === reserva) {
    const v = atual.querySelector(".lim-volta"), lv = c.tipo === "fora" ? String(c.fora.quando || "") : linhaVolta(c, agora);
    if (v) { if (v.textContent !== lv) v.textContent = lv; v.hidden = !lv; }
    if (c.tipo === "fora") return;
    atual.dataset.rotulo = rotuloBotao(c, agora);
    rotular(c.id, c, agora);
    return;
  }
  if (atual) atual.remove();
  const entra = !animados.has(c.id);
  animados.add(c.id);
  el.innerHTML = htmlCartao(c, {agora, estado: estados[c.id], pc: s.pc, sessao: s.id, entra, reserva});
}
// O bloco "limite" do Início: só o da central do Chat (o Hokage); "" sem aviso
// 11/12: sem o cartão de limite, o «fora» (o central_fora do retrato, mesmo com a central fora da lista); o «Usar o chat
// reserva» em ambos, quando o ctx.reserva diz que dá
function blocoInicio(central, ctx) {
  ctx = ctx || {};
  const c = cartaoDaHora(central, ctx) || foraDaHora(central, ctx, true);
  if (!c) return "";
  const agora = ctx.agora || Date.now();
  const nomeSessao = /^maestro/i.test(String((central && (central.titulo || central.nome)) || "")) && central.pc
    ? `O maestro do ${typeof ctx.nomePc === "function" ? ctx.nomePc(central.pc) : central.pc}` : "O Hokage";
  const entra = !animados.has("i:" + c.id);
  animados.add("i:" + c.id);
  return htmlCartao(c, {agora, estado: estados[c.id], pc: central ? central.pc : "", sessao: central ? central.id : "", noInicio: true, nomeSessao,
    entra, reserva: !!valor(ctx.reserva)});
}
// O pisca das sessões paradas (quando a galeria não está: o bloco inteiro)
function piscar(el) {
  if (!el) return;
  el.classList.remove("lim-pisca");
  void el.offsetWidth;
  el.classList.add("lim-pisca");
  setTimeout(() => el.classList.remove("lim-pisca"), 1600);
}
// ctx: {doc, store, enviar(pc, id, texto) -> bool | Promise<bool>, verParadas(), reserva(motivo) (11/12: abre o chat
// reserva; nunca manda nada)}
function ligar(ctx) {
  if (op && op.doc && op.ouvinte) op.doc.removeEventListener("click", op.ouvinte);
  op = Object.assign({}, ctx);
  guardados = ler(op.store);
  op.ouvinte = e => {
    const alvo = e.target && e.target.closest ? e.target : null;
    if (!alvo) return;
    const b = alvo.closest("[data-lim-continuar]");
    if (b) { e.preventDefault(); if (!b.disabled) continuar(b); return; }
    const r = alvo.closest("[data-lim-reserva]");   // 11/12
    if (r) { e.preventDefault(); if (typeof op.reserva === "function") op.reserva(r.dataset.limReserva || ""); return; }
    const x = alvo.closest("[data-lim-fora-x]");     // 11/12: «Agora não» no cartão «fora»
    if (x) { e.preventDefault(); sumir(x.dataset.limForaX); return; }
    if (alvo.closest("[data-lim-ver]")) { e.preventDefault(); if (typeof op.verParadas === "function") op.verParadas(); }
  };
  if (op.doc) op.doc.addEventListener("click", op.ouvinte);
}

const Limite = {CARTAO_TIPOS, TITULOS, ERRO_ENVIO, RESERVA, traduzir, parseVolta, reconhecido, cartaoDe, daSessao, faltam, linhaVolta,
  rotuloBotao, titulo, tituloDe, htmlCartao, htmlFora, CSS, ligar, pintar, blocoInicio, piscar, linhaDoAviso,
  _estado: () => ({estados: Object.assign({}, estados), guardados: JSON.parse(JSON.stringify(guardados))}), esc};
if (typeof module !== "undefined" && module.exports) module.exports = Limite;
else raiz.Limite = Limite;
})(typeof window !== "undefined" ? window : globalThis);
