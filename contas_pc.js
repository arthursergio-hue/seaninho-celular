// Seaninho no celular: a aba Contas (uma aba por PC) e as Contas em resumo no Início (07/12/2026, especificação B, tarefa 4;
// pedido do Arthur de 04/12: "a página de contas no rodapé, com uma aba por PC"). "Não crie, copie":
//   - o painel de cada PC imita o Contas e IA da Orquestradora do PC (konoha-local\web\modo.js de 07/12: as frases 17-40, o
//     medidor 61-67 e o cartão 87-143, com o indicativo do pool 68-86 quando o agente um dia publicar) e a "Conta do Claude"
//     do telas.js 230-266 (os dois medidores com os risquinhos e o "zera às …"; os risquinhos ficam onde a cor muda no
//     ContasIa.nivelPct, lidos dele: hoje 45% e 60%, a régua do medidor do Konoha, modo.js 62 e telas.js 233);
//   - as abas por PC imitam o controle segmentado do iOS (Apple HIG, segmented controls): 2 a 5 segmentos, o escolhido
//     aceso; deslizar para o lado no painel troca (o mesmo gesto das Decisões, decisoes.js 27-29: |dx| > 1,4 |dy|);
//   - o cartão de cada PC é o de hoje: o ContasIa.cartao (contas_ia.js, sem mudar nada nele) ou, quando a página tem o
//     cartão de vidro da Conta do Claude 2.0 (window.ContaGlass + cartaoVidro, pro-116, de outra sessão), o de vidro. Os
//     toques são os de sempre: ⇄ (data-mia-abrir: a folha do Modo da IA com o ensaio) e ↻ (data-trocar: a confirmação).
// Nada novo no agente (0.9.0.32): os dados são hoje.modo_ia, hoje.conta, as sessões e o visto_em de cada PC. Sem tela e sem
// rede nas contas (rodam no Node: test_contas_pc.cjs); o DOM só no ligar. Todo texto de fora entra por esc().
(function (raiz) {
"use strict";

const CHAVE_ABA = "seaninho.contas.aba";
const SEM_SINAL_MS = 10 * 60000;   // o ponto do rodapé: PC sem sinal há mais disso
const CHEIA = 95;                  // o ponto do rodapé: conta a 95% ou mais (5 h ou semana)
const LIMITE_LINHAS = 4;           // sessões no limite listadas no painel
const RISCOS_RESERVA = [45, 60];   // os risquinhos sem o contas_ia.js (a régua do Konoha, telas.js 233)
const DESLIZE_PX = 60, RAZAO = 1.4;
const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const TX = {
  titulo: "Contas e IA",
  resumo: "Contas",
  abrir: "abrir ›",
  nenhum: "Nenhum PC publicou ainda.",
  semModulo: "As contas aparecem quando a página terminar de atualizar.",
  conta: "Conta do Claude",
  semContaLida: "conta ainda não lida",
  sessoes: "Ninjas nesta vila",
  nenhumaSessao: "Nenhum ninja aberto nesta vila.",
  modo: "Modo da IA",
  reabrir: "Os ninjas do Claude Code abertos antes seguem no modo antigo até reabrir.",   // modo.js do Konoha 29
  ultimo: "último resultado",
  saude: "Saúde do PC", saudeSub: "RAM, disco, energia",
  vps: "Atividade da VPS",
  agente: v => `agente ${v || "?"}`,
  agenteVelho: v => `precisa do Seaninho do PC atualizado (${v})`,
  cinco: "5 horas", semana: "semana", cincoCurto: "5 h",
  semHora: "sem hora de zerar nesta leitura",
};
const POOL_CLS = q => !q || q.estado === "sem_leitura" || !q.fresco ? "sem" : q.estado === "livre" ? "ok" : "fora";   // modo.js 69

const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]));
const ls = v => Array.isArray(v) ? v : [];
const dois = n => String(n).padStart(2, "0");
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const fn = (f, ...a) => typeof f === "function" ? f(...a) : undefined;

// Os módulos de que este depende: o contas_ia.js (e o modo_ia.js, só para a linha da última troca). No navegador, os da
// página; no Node, os arquivos ao lado.
const carregados = {};
function modulo(nome, arquivo) {
  if (raiz[nome]) return raiz[nome];
  if (!(nome in carregados)) {
    carregados[nome] = null;
    if (typeof require === "function") { try { carregados[nome] = require("./" + arquivo); } catch (e) { carregados[nome] = null; } }
  }
  return carregados[nome];
}
const CI = () => modulo("ContasIa", "contas_ia.js");
const MI = () => modulo("ModoIa", "modo_ia.js");
// kages 15/12: os Kages das vilas e a Kumogakure (a VPS) como 3ª aba (kages.js); sem ele, as Contas de antes
const KG = () => modulo("Kages", "kages.js");
const kumoDe = ctx => KG() && ctx && ctx.kumo && ctx.kumo.pc ? ctx.kumo : null;

// ---- as contas ---------------------------------------------------------------------------------------------------------
// As partes de um instante no horário de Brasília (America/Sao_Paulo pelo Intl; sem ele, UTC-3 fixo, como o avisos.py)
let fmtSP;
function partesSP(ms) {
  try {
    if (fmtSP === undefined) {
      fmtSP = new Intl.DateTimeFormat("en-US", {timeZone: "America/Sao_Paulo", hourCycle: "h23", year: "numeric", month: "numeric",
        day: "numeric", hour: "numeric", minute: "numeric"});
    }
    const p = {};
    for (const x of fmtSP.formatToParts(new Date(ms))) p[x.type] = Number(x.value);
    return {y: p.year, mo: p.month, d: p.day, h: p.hour % 24, mi: p.minute};
  } catch (e) {
    fmtSP = null;
    const d = new Date(ms - 3 * 3600e3);
    return {y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes()};
  }
}
// "zera às 13h", "zera amanhã às 2h", "zera sex 17h", "zera em 15/12 às 9h"; já passou: "já zerou"; sem hora: ""
function zera(iso, agora) {
  const t = typeof iso === "number" ? iso : Date.parse(String(iso || ""));
  if (!Number.isFinite(t) || !iso) return "";
  agora = agora || Date.now();
  if (t <= agora) return "já zerou";
  const a = partesSP(t), h = partesSP(agora);
  const hora = a.mi ? `${a.h}h${dois(a.mi)}` : `${a.h}h`;
  const dias = Math.round((Date.UTC(a.y, a.mo - 1, a.d) - Date.UTC(h.y, h.mo - 1, h.d)) / 864e5);
  if (dias <= 0) return `zera às ${hora}`;
  if (dias === 1) return `zera amanhã às ${hora}`;
  if (dias < 7) return `zera ${DIAS[new Date(Date.UTC(a.y, a.mo - 1, a.d)).getUTCDay()]} ${hora}`;
  return `zera em ${dois(a.d)}/${dois(a.mo)} às ${hora}`;
}
// "conta lida agora", "conta lida há 3 min", "conta lida há 2 h"; a época em segundos (o hoje.conta.lido); sem leitura, ""
function lidaHa(epoca, agora) {
  const n = Number(epoca);
  if (!Number.isFinite(n) || n <= 0) return "";
  const ms = n > 1e12 ? n : n * 1000, min = Math.max(0, Math.floor(((agora || Date.now()) - ms) / 60000));
  if (min < 1) return "conta lida agora";
  if (min < 60) return `conta lida há ${min} min`;
  if (min < 48 * 60) return `conta lida há ${Math.floor(min / 60)} h`;
  return `conta lida há ${Math.floor(min / 1440)} dias`;
}
// A aba escolhida: a guardada no aparelho se o PC ainda está na lista; senão, a 1ª
function abaEscolhida(lista, guardada) {
  const pcs = ls(lista).map(p => p && p.pc).filter(Boolean);
  return guardada && pcs.includes(guardada) ? guardada : (pcs[0] || "");
}
const ordenar = lista => ls(lista).filter(p => p && p.pc).slice().sort((a, b) => String(a.pc).localeCompare(String(b.pc)));
const nomeDe = (p, ctx) => fn(ctx.nome, p) || (String(p.pc).length > 11 && String(p.pc).includes("-") ? String(p.pc).split("-")[0] : String(p.pc));
const porDe = (p, ctx) => Object.assign({}, typeof ctx.por === "function" ? ctx.por(p) : {});
const sessoesDe = (pc, ctx) => ls(fn(ctx.sessoes, pc)).filter(s => s && !s.desligado);
const limiteDe = (s, ctx) => typeof ctx.limite === "function" ? ctx.limite(s) : (s && s.limite ? {} : null);
const vistoMs = p => { const t = p && p.visto_em ? Date.parse(p.visto_em) : NaN; return Number.isFinite(t) ? t : NaN; };
// O modo do PC pelo ContasIa (o mesmo cartão e o mesmo rótulo de hoje)
function modoDe(p, ctx) {
  const ci = CI();
  return ci ? ci.modoDe(p, Object.assign({}, ctx, porDe(p, ctx))) : {chave: "desconhecido", rotulo: "?", vivo: true, motivo: ""};
}
// A cor do ponto da aba e do resumo: "off" sem sinal; no Pool, verde (o PC no ar, o mesmo sinal do ponto do topo: a saúde
// do proxy não pinta quem não está nele; o cético da etapa 2 viu a aba âmbar com "proxy lento" e o topo verde); no Proxy, a
// saúde dele (ok, lento, fora; "sem" sem medida), que é a do modo em uso; no Proxy pessoal e sem leitura do modo, "sem"
function corDe(m) {
  if (!m.vivo) return "off";
  if (m.chave === "pool") return "ok";
  if (m.chave !== "proxy") return "sem";
  return ({ok: "ok", lento: "lento", fora: "fora"})[(m.saude || {}).estado] || "sem";
}
const nomeConta = c => String(c.nome || "").replace(/^tecnologia\./, "");   // "tecnologia.claude07" -> "claude07" (o vidro faz igual)
const plano = v => { const s = String(v || "").replace(/_/g, " ").trim(); return s ? s.charAt(0).toUpperCase() + s.slice(1) : ""; };
const nivel = pct => { const ci = CI(); return ci && pct != null ? ci.nivelPct(pct) : ""; };

// O ponto do botão Contas no rodapé (especificação B, 2.1): PC sem sinal há mais de 10 min, conta a 95% ou mais, sessão
// parada no limite, proxy fora. {ponto, motivo (as frases juntas, para o aria-label), motivos}
function alerta(lista, ctx) {
  ctx = ctx || {};
  const agora = ctx.agora || Date.now(), motivos = [], ci = CI();
  let noLimite = 0, login = 0;
  for (const p of ordenar(lista)) {
    const nome = nomeDe(p, ctx), visto = vistoMs(p), m = modoDe(p, ctx);
    if (!Number.isFinite(visto) || agora - visto > SEM_SINAL_MS) {
      motivos.push(Number.isFinite(visto) ? `${nome} sem sinal há ${Math.floor((agora - visto) / 60000)} min` : `${nome} sem sinal`);
      continue;
    }
    if (m.vivo && m.chave === "proxy" && (m.saude || {}).estado === "fora") motivos.push(`proxy fora no ${nome}`);
    if (m.vivo && m.chave !== "proxy" && m.chave !== "pessoal" && ci) {
      const c = ci.contaDe(p);
      if (c && c.cinco != null && c.cinco >= CHEIA) motivos.push(`conta do ${nome} a ${c.cinco}% (5 h)`);
      else if (c && c.semana != null && c.semana >= CHEIA) motivos.push(`conta do ${nome} a ${c.semana}% (semana)`);
    }
    for (const s of sessoesDe(p.pc, ctx)) {
      const l = limiteDe(s, ctx);
      if (l && l.tipo === "login") login += 1; else if (l) noLimite += 1;
    }
  }
  if (noLimite) motivos.push(noLimite === 1 ? "1 ninja parado no limite" : `${noLimite} ninjas parados no limite`);
  if (login) motivos.push(login === 1 ? "1 ninja com login vencido" : `${login} ninjas com login vencido`);
  return {ponto: motivos.length > 0, motivo: motivos.join(" · "), motivos};
}

// ---- o resumo no Início (2.7.1): uma linha por PC, toque = a aba dele; nada se troca daqui ------------------------------
// a porcentagem com a cor do nível ("5h 34%"): só números e classes nossas no HTML
const pctHtml = (rot, pct) => pct == null ? "" : `${esc(rot)} <b class="${nivel(pct)}">${Number(pct)}%</b>`;
function linhaResumo(p, ctx) {
  const ci = CI(), m = modoDe(p, ctx), cor = corDe(m), nome = nomeDe(p, ctx), agora = ctx.agora || Date.now();
  let info, falado;   // o HTML da 2ª linha e a mesma coisa em texto (para o leitor de tela)
  if (!m.vivo) info = esc(falado = `sem sinal · ${ci.vistoTxt(p, agora)}`);
  else if (m.chave === "pool") {
    const c = ci.contaDe(p);
    if (c) {
      info = [esc(nomeConta(c)), pctHtml("5h", c.cinco), pctHtml("sem", c.semana)].filter(Boolean).join(" · ");
      falado = [nomeConta(c), c.cinco != null ? `5 horas ${c.cinco}%` : "", c.semana != null ? `semana ${c.semana}%` : ""].filter(Boolean).join(", ");
    } else info = esc(falado = ci.TX.semContaLida);
  } else if (m.chave === "proxy") info = esc(falado = ci.saudeCurta(m.saude));
  else info = esc(falado = m.motivo || "");
  const cls = m.chave === "sem_sinal" || m.chave === "desconhecido" ? "sem" : m.chave;
  return `<button type="button" class="cp-lin cp-s-${cor}" data-contas-ir="${esc(p.pc)}" aria-label="${esc(`${nome}, ${m.rotulo}${falado ? ", " + falado : ""}. Abrir a aba do PC`)}">`
    + `<i class="cp-ponto" aria-hidden="true"></i><span class="cp-lin-t"><b><span class="cp-lin-n">${esc(nome)}</span><span class="ci-modo m-${esc(cls)}">${esc(m.rotulo)}</span></b>`
    + `<small>${info}</small></span><i class="cp-seta" aria-hidden="true">›</i></button>`;
}
function resumo(lista, ctx) {
  ctx = ctx || {};
  const ci = CI(), pcs = ordenar(lista);
  if (!ci || !pcs.length) return "";
  const linhas = [];
  for (const p of pcs) {
    linhas.push(linhaResumo(p, ctx));
    const m = modoDe(p, ctx), b = m.bloco;
    if (m.vivo && b && b.modo === "proxy" && b.sugestao === "pool") {
      linhas.push(`<button type="button" class="cp-lin cp-sug" data-contas-ir="${esc(p.pc)}"><i class="cp-ponto" aria-hidden="true"></i>`
        + `<span class="cp-lin-t"><b><span class="cp-lin-n">${esc(nomeDe(p, ctx))}</span><span class="cp-sug-t">${esc(ci.TX.sugestao((m.saude || {}).estado))}</span></b></span><i class="cp-seta" aria-hidden="true">›</i></button>`);
    }
  }
  const kumo = kumoDe(ctx);   // kages 15/12: a linha da Kumo (a VPS), toque = a aba dela
  if (kumo) linhas.push(KG().linhaResumoKumo(kumo, ctx));
  return `<section class="bloco cp-resumo"><button type="button" class="bloco-cab" data-contas-ir=""><h3>🔀 ${esc(TX.resumo)} <span class="ir">${esc(TX.abrir)}</span></h3></button>`
    + `<div class="cp-linhas">${linhas.join("")}</div></section>`;
}

// ---- a aba Contas (2.7) -------------------------------------------------------------------------------------------------
function abas(lista, escolhida, ctx) {
  ctx = ctx || {};
  const pcs = ordenar(lista), kumo = kumoDe(ctx);
  if (pcs.length + (kumo ? 1 : 0) < 2) return "";   // um PC só: sem o controle segmentado (o HIG pede 2 ou mais)
  return `<div class="cp-abas${kumo ? " kg-tres" : ""}" role="tablist" aria-label="Computadores">${pcs.map((p, i) => {
    const m = modoDe(p, ctx), on = p.pc === escolhida;
    return `<button type="button" role="tab" id="cp-aba-${i}" class="cp-aba cp-s-${corDe(m)}" aria-selected="${on}" aria-controls="cp-painel" tabindex="${on ? 0 : -1}" data-contas-aba="${esc(p.pc)}">`
      + `<i class="cp-ponto" aria-hidden="true"></i><span class="cp-aba-n">${esc(nomeDe(p, ctx))}</span><span class="cp-aba-m">${kumo ? "" : "· "}${esc(m.rotulo)}</span></button>`;   // kages 15/12: com 3 abas, o modo na 2ª linha
  }).join("")}${kumo ? KG().abaKumo(kumo, escolhida, pcs.length, ctx) : ""}</div>`;   // kages 15/12: a aba da Kumo por último
}
// Os risquinhos: onde o ContasIa.nivelPct muda de cor (o 1º "alto" e o 1º "critico"), para a barra e a cor dizerem o mesmo
function riscos() {
  const ci = CI();
  if (!ci) return RISCOS_RESERVA.slice();
  const out = [];
  for (const n of ["alto", "critico"]) {
    for (let v = 1; v <= 100; v++) if (ci.nivelPct(v) === n) { out.push(v); break; }
  }
  return out.length === 2 ? out : RISCOS_RESERVA.slice();
}
// O medidor grande: rótulo, a barra com os dois risquinhos, a porcentagem e o "zera às …" embaixo
function medidor(rotulo, pct, quando) {
  if (pct == null) return "";
  return `<div class="cp-med ${nivel(pct)}"><span class="cp-med-r">${esc(rotulo)}</span>`
    + `<span class="cp-barra" role="img" aria-label="${esc(rotulo)}: ${pct}%"><i style="width:${Math.max(2, Math.min(100, pct))}%"></i>${riscos().map(v => `<u style="left:${v}%"></u>`).join("")}</span>`
    + `<b>${pct}%</b><small class="cp-zera">${esc(quando || TX.semHora)}</small></div>`;
}
// O cartão do PC: o de vidro (pro-116), quando a página tem, ou o ContasIa.cartao de hoje
function statusHtml(st) {
  if (!st) return "";
  return `<div class="status${st.tipo === "erro" ? " err" : st.tipo === "ok" ? " ok" : ""}">${st.tipo === "andando" ? `<span class="spin"></span>` : ""}${esc(st.texto)}</div>`;
}
function cartaoDoPc(p, cx, m) {
  const conta = p.hoje && p.hoje.conta;
  const vidro = typeof cx.vidro === "function" ? cx.vidro
    : raiz.ContaGlass && typeof raiz.cartaoVidro === "function"
      ? (pp, c2) => raiz.cartaoVidro(pp, pp.hoje.conta, {status: statusHtml(c2.statusConta), ocupado: !!c2.ocupadoConta, noProxy: m.chave === "proxy"}) : null;
  if (vidro && m.vivo && (m.chave === "pool" || m.chave === "proxy") && conta && conta.email) {
    try { const h = vidro(p, cx); if (h) return {html: h, vidro: true}; } catch (e) { /* o de vidro falhou: o de hoje */ }
  }
  return {html: CI().cartao(p, cx), vidro: false};
}
function painel(p, ctx) {
  ctx = ctx || {};
  const ci = CI();
  if (!ci || !p) return "";
  const agora = ctx.agora || Date.now(), ss = sessoesDe(p.pc, ctx);
  const cx = Object.assign({}, ctx, {sessoes: ss.length}, porDe(p, ctx));
  const m = ci.modoDe(p, cx), b = m.bloco || null;
  const card = cartaoDoPc(p, cx, m);
  const out = [`<div class="cp-cartao">${card.html}</div>`];
  const kg = KG() && typeof ctx.kage === "function" ? KG().secaoKage(p, ctx) : "";   // kages 15/12: a vila, o Kage e o 💬 Falar
  if (kg) out.push(kg);
  if (m.vivo) {
    // (2) a conta em detalhe
    const c = ci.contaDe(p), conta = p.hoje && p.hoje.conta || {}, sec = [];
    // no Proxy, uma frase só: o cartão de hoje (.ci) já diz "sem conta do pool em uso: o limite é o do proxy" (o cético da
    // etapa 2 viu a frase repetida logo embaixo); o de vidro diz só "Proxy", e a frase vem aqui
    if (m.chave === "proxy") { if (card.vidro) sec.push(`<p class="cp-nota">${esc(ci.TX.semContaNoProxy)}</p>`); }
    else if (m.chave === "pessoal") sec.push(`<p class="cp-nota">${esc(ci.TX.pessoal)}</p>`);
    else if (c && card.vidro) {
      // 07/12 (o cético do pedido, F2): com o vidro, a conta e os dois números já estão nele (Sessão e Semana, com o tempo
      // que falta); aqui só o que ele não mostra: a HORA em que cada um zera (o "reinicia" do vidro fica num title, que não
      // abre no toque) e quando a conta foi lida, numa linha, sem barra nem %. A régua do cartão do PC (konoha-local
      // web/modo.js:62: alto a 45%, crítico a 60%) segue na cor de cada parte (o vidro só acende a 80/95%).
      const z = (rot, pct, volta) => { const q = zera(volta, agora); return q ? `<span class="cp-z ${nivel(pct)}">${esc(rot)} ${esc(q)}</span>` : ""; };
      const lida = lidaHa(c.lido, agora);
      const partes = [z(TX.cincoCurto, c.cinco, conta.sessao && conta.sessao.volta), z(TX.semana, c.semana, conta.semana && conta.semana.volta),
        lida ? esc(lida) : ""].filter(Boolean);
      if (partes.length) sec.push(`<p class="cp-lida">${partes.join(" · ")}</p>`);
      if (m.chave === "pool") sec.push(`<p class="cp-nota">${esc(ci.TX.notaPool)}</p>`);
    } else if (c) {
      sec.push(`<p class="cp-conta-n">${esc(c.nome)}${c.plano ? ` · ${esc(plano(c.plano))}` : ""}</p>`);
      sec.push(medidor(TX.cinco, c.cinco, zera(conta.sessao && conta.sessao.volta, agora)));
      sec.push(medidor(TX.semana, c.semana, zera(conta.semana && conta.semana.volta, agora)));
      const lida = lidaHa(c.lido, agora);
      if (lida) sec.push(`<p class="cp-lida">${esc(lida)}</p>`);
      if (m.chave === "pool") sec.push(`<p class="cp-nota">${esc(ci.TX.notaPool)}</p>`);
    } else sec.push(`<p class="cp-nota">${esc(ci.TX.semContaLida)}</p>`);
    const q = b && b.pool && typeof b.pool === "object" ? b.pool : null;   // o indicativo do pool (modo.js 68-86), quando o agente publicar
    if (q && q.frase) sec.push(`<p class="cp-pool p-${POOL_CLS(q)}"><i class="cp-ponto" aria-hidden="true"></i><span><b>${esc(q.frase)}</b>${q.detalhe ? ` <small>${esc(q.detalhe)}</small>` : ""}</span></p>`);
    if (sec.length) out.push(`<section class="cp-sec" aria-label="${esc(TX.conta)}"><h3>${esc(TX.conta)}</h3>${sec.join("")}</section>`);
    // (3) as sessões do PC, com as paradas no limite
    const trab = ss.filter(s => fn(ctx.estado, s) === "trabalhando").length, esp = ss.filter(s => fn(ctx.estado, s) === "esperando").length;
    const lim = ss.map(s => ({s, l: limiteDe(s, ctx)})).filter(x => x.l)
      .sort((x, y) => (x.l.volta_ts || Infinity) - (y.l.volta_ts || Infinity));
    const nLogin = lim.filter(x => x.l.tipo === "login").length, nLim = lim.length - nLogin;
    const cont = ss.length ? [plural(ss.length, "aberto", "abertos"), esp ? plural(esp, "espera você", "esperam você") : "", trab ? `${trab} trabalhando` : "",
      nLim ? `${nLim} no limite` : "", nLogin ? `${nLogin} com login vencido` : ""].filter(Boolean).join(" · ") : TX.nenhumaSessao;
    const linhas = lim.slice(0, LIMITE_LINHAS).map(({s, l}) => {
      const volta = l.rotulo ? String(l.rotulo).replace(/^no limite · /, "") : "no limite";
      return `<button type="button" class="cp-ses" data-abrir-pc="${esc(p.pc)}" data-abrir="${esc(s.id)}"><b aria-hidden="true">${l.tipo === "login" ? "🔑" : "⌛"}</b><span>${esc(s.titulo || "sessão")}</span><small>${esc(volta)}</small><i aria-hidden="true">›</i></button>`;
    }).join("");
    const mais = lim.length > LIMITE_LINHAS ? `<p class="cp-nota">e mais ${lim.length - LIMITE_LINHAS} no limite</p>` : "";
    out.push(`<section class="cp-sec" aria-label="${esc(TX.sessoes)}"><h3>${esc(TX.sessoes)}</h3><p class="cp-cont">${esc(cont)}</p>${linhas}${mais}</section>`);
    // (4) o Modo da IA: a nota da reabertura e a última troca
    const mi = MI(), ult = b && b.ultima && mi ? mi.ultimaTxt(b.ultima) : "";
    const res = !ult && card.vidro && cx.res ? cx.res : null;   // o cartão de hoje já mostra o resultado com o ×; o de vidro, não
    const linhaUlt = ult ? `<p class="cp-ultima${/^✗/.test(ult) ? " erro" : ""}">${esc(ult)} <small>(${esc(TX.ultimo)})</small></p>`
      : res ? `<p class="cp-ultima${res.ok ? "" : " erro"}">${esc(res.linha)}${res.falta ? ` <small>${esc(res.falta)}</small>` : ""}</p>` : "";
    out.push(`<section class="cp-sec" aria-label="${esc(TX.modo)}"><h3>${esc(TX.modo)}</h3><p class="cp-nota">${esc(TX.reabrir)}</p>${linhaUlt}</section>`);
  }
  // (5) a saúde do PC, (6) a versão do agente e (7) a VPS
  out.push(`<button type="button" class="cp-ir" data-pcs-abrir="${esc(p.pc)}"><b aria-hidden="true">💻</b><span>${esc(TX.saude)}<small>${esc(TX.saudeSub)}</small></span><i aria-hidden="true">›</i></button>`);
  const velho = ctx.agenteAtual && compararVersao(p.versao, ctx.agenteAtual) < 0;
  out.push(`<p class="cp-agente">${esc(TX.agente(p.versao))}${velho ? ` · <span class="cp-velho">${esc(TX.agenteVelho(ctx.agenteAtual))}</span>` : ""}</p>`);
  if (m.vivo) for (const v of ls(ctx.vps)) {
    out.push(`<button type="button" class="cp-ir" data-va-abrir="${esc(v)}"><b aria-hidden="true">☁</b><span>${esc(TX.vps)}${ls(ctx.vps).length > 1 ? `<small>${esc(v)}</small>` : ""}</span><i aria-hidden="true">›</i></button>`);
  }
  return out.join("");
}
function compararVersao(a, b) {   // o Lista.compararVersao (lista.js 150-157)
  const pa = String(a || "0").split(".").map(Number), pb = String(b || "0").split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d > 0 ? 1 : -1;
  }
  return 0;
}
// A aba Contas inteira (o #tabContas): o título, as abas e o painel do PC escolhido
function tela(lista, ctx) {
  ctx = ctx || {};
  const pcs = ordenar(lista), cab = `<h2 class="cp-h">${esc(TX.titulo)}</h2>`;
  if (!CI()) return `<div class="cp-tela">${cab}<p class="cp-vazio">${esc(TX.semModulo)}</p></div>`;
  if (!pcs.length) return `<div class="cp-tela">${cab}<p class="cp-vazio">${esc(TX.nenhum)}</p></div>`;
  const kumo = kumoDe(ctx), todas = kumo ? pcs.concat([kumo]) : pcs;   // kages 15/12: a Kumo é a última aba
  const escolhida = abaEscolhida(todas, ctx.escolhida), i = todas.findIndex(p => p.pc === escolhida);
  const naKumo = !!kumo && escolhida === kumo.pc;
  const rot = todas.length > 1 ? ` aria-labelledby="cp-aba-${i}"` : ` aria-label="${esc(nomeDe(pcs[i], ctx))}"`;
  return `<div class="cp-tela">${cab}${abas(pcs, escolhida, ctx)}`
    + `<div class="cp-painel" id="cp-painel" role="tabpanel"${rot} data-contas-painel="${esc(escolhida)}">${naKumo ? KG().painelKumo(kumo, ctx) : painel(todas[i], ctx)}</div></div>`;
}

const CSS = `
/* 07/12: a aba Contas (contas_pc.js): o controle segmentado por PC (iOS), o cartão de hoje maior, a conta com os medidores
   grandes e os risquinhos onde a cor muda (o telas.js do Konoha 230-266), e as Contas em resumo no Início */
.cp-tela{padding:0 0 8px}
.cp-h{margin:2px 2px 12px;font-size:22px;font-weight:700;color:var(--ink);text-transform:none;letter-spacing:0}
.cp-vazio{margin:24px 4px;color:var(--muted);font-size:15px;text-align:center}
.cp-abas{display:flex;gap:4px;padding:4px;margin:0 0 12px;border-radius:14px;background:rgba(3,8,24,.55);border:1px solid var(--stroke)}
.cp-aba{flex:1 1 0;min-width:0;display:flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:0 8px;border-radius:10px;color:var(--muted);font-size:14px;font-weight:600;white-space:nowrap}
.cp-aba-n{min-width:0;overflow:hidden;text-overflow:ellipsis}
.cp-aba-m{flex:none;font-weight:500}
.cp-aba[aria-selected="true"]{background:var(--glass-2);color:var(--ink);box-shadow:inset 0 0 0 1px var(--stroke-2)}
.cp-aba:focus-visible,.cp-lin:focus-visible,.cp-ir:focus-visible,.cp-ses:focus-visible{outline:2px solid var(--gold-2);outline-offset:1px}
.cp-ponto{flex:none;display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--faint)}
.cp-s-ok .cp-ponto,.cp-pool.p-ok .cp-ponto{background:var(--green)} .cp-s-lento .cp-ponto{background:var(--gold)} .cp-s-fora .cp-ponto,.cp-pool.p-fora .cp-ponto{background:var(--coral)}
.cp-s-off .cp-ponto{background:transparent;box-shadow:inset 0 0 0 1.5px var(--faint)}
.cp-painel{touch-action:pan-y}
/* o deslize que começa no busto do ninja (o cartão de vidro) não vira o arrastar da imagem (que cancela o gesto) nem o menu
   de salvar a imagem do iPhone */
.cp-cartao img{-webkit-user-drag:none;-webkit-touch-callout:none;user-select:none}
.cp-cartao .ci{font-size:13px;padding:12px;border-radius:16px;gap:6px}
.cp-cartao .ci-nome{font-size:17px}
.cp-cartao .ci-modo{font-size:12.5px;padding:2px 10px}
.cp-cartao .ci-barra{width:44px}
.cp-cartao .ci-med small{font-size:12px}
.cp-cartao .ci-visto{font-size:12.5px;color:var(--muted)}
.cp-cartao .ci-bts{flex-direction:row;flex-wrap:wrap;gap:8px}
.cp-cartao .ci-bt{flex:1 1 140px;min-height:44px;font-size:14px}
.cp-sec{margin-top:12px;padding:12px 14px;border-radius:16px;background:var(--glass);border:1px solid var(--stroke)}
.cp-sec h3{margin:0 0 8px;font-size:13px;font-weight:650;color:var(--muted);text-transform:uppercase;letter-spacing:.5px}
.cp-conta-n{margin:0;font-size:15px;font-weight:650;color:var(--ink);overflow-wrap:anywhere}
.cp-med{display:grid;grid-template-columns:62px minmax(0,1fr) 48px;align-items:center;gap:3px 10px;margin-top:10px}
.cp-med-r{font-size:13.5px;color:var(--muted)}
.cp-barra{position:relative;display:block;height:8px;border-radius:99px;background:rgba(255,255,255,.1)}
.cp-barra i{position:absolute;left:0;top:0;bottom:0;border-radius:99px;background:var(--green)}
.cp-barra u{position:absolute;top:-3px;bottom:-3px;width:2px;margin-left:-1px;border-radius:1px;background:rgba(255,255,255,.5)}
.cp-med b{font-size:15px;font-weight:700;text-align:right;font-variant-numeric:tabular-nums;color:var(--ink)}
.cp-med .cp-zera{grid-column:2 / 4;font-size:12.5px;color:var(--muted)}
.cp-med.alto .cp-barra i{background:var(--gold)} .cp-med.alto b{color:var(--gold-2)}
.cp-med.critico .cp-barra i{background:var(--coral)} .cp-med.critico b{color:#FFB1AA}
.cp-lida,.cp-nota{margin:8px 0 0;font-size:13px;line-height:1.4;color:var(--muted)}
.cp-z{white-space:nowrap} .cp-z.alto{color:var(--gold-2)} .cp-z.critico{color:#FFB1AA}   /* 07/12 (F2): a régua do cartão do PC na linha compacta */
.cp-sec .cp-nota:first-of-type{margin-top:0}
.cp-pool{display:flex;align-items:center;gap:8px;margin:10px 0 0;font-size:13.5px;color:var(--ink)}
.cp-pool small{color:var(--muted)} .cp-pool.p-fora b{color:#FFB1AA}
.cp-cont{margin:0;font-size:14.5px;color:var(--ink)}
.cp-ses{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;margin-top:6px;padding:4px 2px;text-align:left;border-top:1px solid var(--stroke);font-size:14.5px}
.cp-ses span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cp-ses small{flex:none;font-size:13px;color:var(--gold-2)}
.cp-ses i,.cp-ir i,.cp-seta{flex:none;font-style:normal;font-size:20px;line-height:1;color:var(--gold-2)}
.cp-ultima{margin:8px 0 0;font-size:13.5px;color:var(--green)}
.cp-ultima.erro{color:#FFB1AA}
.cp-ultima small{color:var(--muted)}
.cp-ir{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;margin-top:12px;padding:8px 14px;border-radius:14px;background:var(--glass);border:1px solid var(--stroke);text-align:left;font-size:15px;font-weight:600}
.cp-ir span{flex:1;min-width:0}
.cp-ir small{display:block;font-size:12.5px;font-weight:500;color:var(--muted)}
.cp-agente{margin:12px 2px 0;font-size:12.5px;color:var(--muted)}
.cp-velho{color:var(--gold-2);font-weight:600}
/* o resumo no Início: uma linha por PC (48 px), toque = a aba dele; o cabeçalho também com 44 px de toque */
.cp-resumo>.bloco-cab,.cp-resumo>.esp-cab>.bloco-cab{display:flex;align-items:center;min-height:44px;margin:-8px 0 0}
.cp-resumo .bloco-cab h3{flex:1;margin:0}
.cp-linhas{display:flex;flex-direction:column}
.cp-lin{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;column-gap:10px;width:100%;min-height:48px;padding:6px 2px;text-align:left;border-top:1px solid var(--stroke)}
.cp-lin:first-child{border-top:0;padding-top:0}
.cp-lin-t{display:flex;flex-direction:column;min-width:0}
.cp-lin-t b{display:flex;align-items:center;gap:8px;min-width:0;font-size:15px;font-weight:650}
.cp-lin-n{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cp-lin-t small{font-size:12.5px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cp-lin-t small b{display:inline;font-size:inherit;font-weight:650;color:var(--ink)}
.cp-lin-t small b.alto{color:var(--gold-2)} .cp-lin-t small b.critico{color:#FFB1AA}
.cp-lin .ci-modo{flex:none}
.cp-sug .cp-ponto{background:var(--gold)}
.cp-sug-t{min-width:0;font-size:13.5px;font-weight:650;color:var(--gold-2);white-space:normal}
`;

// ---- a tela (só no navegador) --------------------------------------------------------------------------------------------
let op = null;
function ir(pc) {
  if (!op) return;
  if (pc && op.store) op.store.set(CHAVE_ABA, pc);
  if (typeof op.mostrarAba === "function") op.mostrarAba("Contas");
}
function escolher(pc, foco) {
  if (!op || !pc) return;
  if (op.store) op.store.set(CHAVE_ABA, pc);
  if (typeof op.desenhar === "function") op.desenhar();
  if (foco && op.doc) {
    const b = [...op.doc.querySelectorAll("[data-contas-aba]")].find(x => x.dataset.contasAba === pc);
    if (b) b.focus();
  }
}
const abasNaTela = () => op && op.doc ? [...op.doc.querySelectorAll("[data-contas-aba]")].map(b => b.dataset.contasAba) : [];
function vizinha(pc, passo) {
  const l = abasNaTela(), i = l.indexOf(pc);
  if (i < 0 || !l.length) return "";
  const j = i + passo;
  return j < 0 || j >= l.length ? "" : l[j];
}
// ctx: {doc, store, mostrarAba(nome), desenhar()}
function ligar(ctx) {
  if (op && op.doc && op.ouvir) for (const [ev, f, c] of op.ouvir) op.doc.removeEventListener(ev, f, c);
  op = Object.assign({}, ctx);
  const doc = op.doc;
  if (!doc) return;
  let ini = null, engolir = 0;
  const clique = e => {
    const t = e.target && e.target.closest ? e.target : null;
    if (!t) return;
    if (engolir && Date.now() < engolir && t.closest(".cp-painel")) { e.preventDefault(); e.stopPropagation(); engolir = 0; return; }
    const r = t.closest("[data-contas-ir]");
    if (r) { e.preventDefault(); return ir(r.dataset.contasIr); }
    const a = t.closest("[data-contas-aba]");
    if (a) { e.preventDefault(); return escolher(a.dataset.contasAba); }
  };
  // as setas, o Home e o End andam pelas abas (o padrão das abas da WAI-ARIA)
  const tecla = e => {
    const a = e.target && e.target.closest ? e.target.closest("[data-contas-aba]") : null;
    if (!a) return;
    const l = abasNaTela(), i = l.indexOf(a.dataset.contasAba);
    const j = e.key === "ArrowRight" ? Math.min(l.length - 1, i + 1) : e.key === "ArrowLeft" ? Math.max(0, i - 1)
      : e.key === "Home" ? 0 : e.key === "End" ? l.length - 1 : -1;
    if (j < 0 || j === i) return;
    e.preventDefault();
    escolher(l[j], true);
  };
  // deslizar para o lado no painel: o PC seguinte (para a esquerda) ou o anterior (para a direita)
  const baixo = e => {
    const p = e.target && e.target.closest ? e.target.closest(".cp-painel") : null;
    ini = p && (e.isPrimary !== false) ? {x: e.clientX, y: e.clientY, pc: p.dataset.contasPainel} : null;
  };
  const cima = e => {
    if (!ini) return;
    const dx = e.clientX - ini.x, dy = e.clientY - ini.y, pc = ini.pc;
    ini = null;
    if (Math.abs(dx) < DESLIZE_PX || Math.abs(dx) <= RAZAO * Math.abs(dy)) return;
    const outra = vizinha(pc, dx < 0 ? 1 : -1);
    if (!outra) return;
    engolir = Date.now() + 400;   // o clique que vem do mesmo gesto não aperta o botão de baixo
    escolher(outra);
  };
  const cancela = () => { ini = null; };
  op.ouvir = [["click", clique, true], ["keydown", tecla, false], ["pointerdown", baixo, false], ["pointerup", cima, false], ["pointercancel", cancela, false]];
  for (const [ev, f, c] of op.ouvir) doc.addEventListener(ev, f, c);
}

const ContasPc = {CHAVE_ABA, TX, riscos, zera, lidaHa, abaEscolhida, alerta, resumo, abas, painel, tela, CSS, ligar, ir, esc};
if (typeof module !== "undefined" && module.exports) module.exports = ContasPc;
else raiz.ContasPc = ContasPc;
})(typeof window !== "undefined" ? window : globalThis);
