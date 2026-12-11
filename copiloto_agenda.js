// Seaninho no celular: o card «📅 Copiloto» do Início, com as próximas reuniões do dia (08/12/2026). Pedido do Arthur no
// Monitor (06h36, com o print do card Copiloto da Orquestradora do PC: «Sem reunião agora · Última: Reunião manual 16:47 ·
// Acorda 10 min antes da próxima»): «faz dizer aqui as próximas reuniões». Pela regra «Monitor e celular iguais», o
// celular mostra o mesmo que o card do PC (C:\dev\konoha-local, web/copiloto_card.js) no estado "dormindo":
//   - linha 1 (o título grande): «Próxima: 09:30 · Daily Lançamentos»;
//   - linha 2: «em 42 min · acorda às 09:20» (ou «agora», se já começou);
//   - embaixo, compactas, as outras do dia («11:00 Weekly», «14:30 compromisso») e o «+N» se houver mais;
//   - sem mais hoje: «Sem mais reuniões hoje» e «Amanhã: 09:00 · Daily» (ou «Sem reunião amanhã», só com o amanhã lido
//     de verdade, o "amanha_lido" do PC; sem ele a linha 2 fica vazia, como no PC);
//   - sem leitura nenhuma ainda (o bloco null): «Sem reunião agora» e «Acorda 10 min antes da próxima», como o card de hoje.
// O assunto pessoal nunca leva o título: só «compromisso» (o agente já troca; aqui de novo, na dúvida é pessoal).
// O selo é o do estado do copiloto no PC (o "estado" do bloco, o mesmo ESTADO_TXT do copiloto_ui.py), nunca adivinhado
// pelo relógio. Os textos são os do PC, conferidos pelos casos comuns (copiloto-agenda-casos.json, cópia igual à do
// konoha-local): «em 1 h 05», «+N».
// "Não crie, copie": as duas linhas são as do card do PC (o .cp-reuniao e o .cp-hora/.cp-linha do copiloto_card.js, com o
// selo «Esperando reunião» do ESTADO_TXT do copiloto_ui.py); a lista compacta, com a hora à esquerda e o filete de cor, é a
// do widget «A seguir» do Calendário do iPhone (o próximo grande em cima, os de depois em linhas de uma linha só).
// Fonte: hoje.painel.copiloto_agenda de cada PC (o copiloto_agenda_celular.py do agente, que lê o bloco "copiloto_agenda"
// do orquestradora-celular.json que a Orquestradora do PC grava). Sem o campo em nenhum PC (agente ou Orquestradora
// antigos), o card não aparece. A página refaz o «em N min» pelo relógio do celular a partir do "inicio" (o agente segura
// o bloco quando só o "agora" e o "falta_min" andaram) e tira a reunião que já acabou. Os dados de outro dia não valem.
// As contas são puras (testadas no Node: test_copiloto_agenda.cjs); o desenho usa createElement e textContent (nada de
// texto de fora como HTML) e é testado na página inteira (test_web_copiloto_agenda.py).
(function (raiz) {
"use strict";

const CHAVE = "copiloto_agenda";
const PESSOAL = "compromisso";
const SEM_MAIS = "Sem mais reuniões hoje";
const SEM_AGORA = "Sem reunião agora";
const ACORDA = "Acorda 10 min antes da próxima";
// o selo: o ESTADO_TXT do copiloto_ui.py do PC (o "estado" do bloco); sem o campo (o PC de antes), «Esperando reunião»
const ESTADO_TXT = {dormindo: "Esperando reunião", previa: "Prévia da reunião", escutando: "Escutando", pensando: "Pensando",
  avisando: "Tem aviso para você"};
const SELO = {espera: ESTADO_TXT.dormindo};
const seloDe = ag => { const e = ag && tem(ESTADO_TXT, ag.estado) ? ag.estado : "dormindo"; return {selo: ESTADO_TXT[e], seloE: e === "dormindo" ? "espera" : "agora"}; };
const SEM_FIM_MIN = 60;                 // a reunião sem "fim" sai da lista 1 h depois de começar
const TITULO_MAX = 60;

const obj = v => !!v && typeof v === "object" && !Array.isArray(v);
const arr = v => Array.isArray(v) ? v : [];
const fn = f => typeof f === "function";
const umaLinha = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const curto = (s, n = TITULO_MAX) => { const t = umaLinha(s); return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t; };
const hora = v => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : "";
const minutos = h => hora(h) ? Number(h.slice(0, 2)) * 60 + Number(h.slice(3)) : null;
const inteiro = v => { const n = Number(v); return typeof v !== "boolean" && v !== null && v !== "" && Number.isFinite(n) ? Math.trunc(n) : null; };
const painelDe = p => (p && p.hoje && obj(p.hoje.painel) && p.hoje.painel) || {};
const tem = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const doDia = (a, b) => { const x = new Date(a), y = new Date(b); return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate(); };
// o título que a tela mostra: só o "pessoal": false mostra o título (o resto é «compromisso»)
const rotulo = r => r && r.pessoal === false ? (curto(r.titulo) || "reunião") : PESSOAL;
// a leitura velha: o "lido" do PC é "HH:MM" (de hoje) ou "dd/mm HH:MM" (de outro dia)
function notaLido(v) {
  const m = typeof v === "string" ? /^(?:((?:0[1-9]|[12]\d|3[01])\/(?:0[1-9]|1[0-2])) )?(([01]\d|2[0-3]):[0-5]\d)$/.exec(v) : null;
  return !m ? "Agenda sem leitura recente" : m[1] ? `Agenda lida em ${m[1]} às ${m[2]}` : `Agenda lida às ${m[2]}`;
}
// «42 min», «1 h 05», «2 h» (o mesmo do card do PC e do «há 2 h 05» das Tarefas, no PC e aqui)
function duracao(m) {
  m = Math.max(0, Math.round(Number(m) || 0));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h} h ${String(r).padStart(2, "0")}` : `${h} h`;
}

// Os PCs que publicam o campo (pcs: a lista da página, cada um {pc, visto_em, hoje: {painel}}); ctx: {agora (ms),
// online(pc)}. Fica o melhor: o PC ligado, com o bloco, com a leitura em dia, o visto mais novo. Os dados que não são de
// hoje não valem (o PC desligou ontem: a «Próxima» de ontem já passou). Devolve null sem nenhum.
function escolher(pcs, ctx = {}) {
  const agora = Number(ctx.agora) || Date.now();
  const online = fn(ctx.online) ? ctx.online : () => true;
  const cands = [];
  for (const p of (Array.isArray(pcs) ? pcs : Object.values(pcs || {}))) {
    if (!p || !p.pc) continue;
    const painel = painelDe(p);
    if (!tem(painel, CHAVE)) continue;
    const ag = painel[CHAVE];
    if (ag !== null && !(obj(ag) && ag.v === 1)) continue;
    const visto = Date.parse(p.visto_em) || 0;
    if (!visto || !doDia(visto, agora)) continue;
    cands.push({pc: String(p.pc), ag, online: !!online(p.pc), visto});
  }
  if (!cands.length) return null;
  const nota = c => [c.online ? 1 : 0, c.ag ? 1 : 0, c.ag && c.ag.ok === true ? 1 : 0, c.visto];
  cands.sort((a, b) => { const x = nota(a), y = nota(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return y[i] - x[i]; return 0; });
  return cands[0];
}

// O que o card escreve. c: o escolher(); ctx: {agora (ms), nomePc(pc)}. Devolve null (sem card) ou
// {estado: "sem" | "lista" | "livre", selo, seloE: "espera" | "agora", l1, l2, outras: [{hora, titulo, pessoal}], mais, nota}.
function modelo(c, ctx = {}) {
  if (!c) return null;
  const agora = new Date(Number(ctx.agora) || Date.now());
  const nomePc = fn(ctx.nomePc) ? ctx.nomePc : x => x;
  const agoraMin = agora.getHours() * 60 + agora.getMinutes();
  const notas = [];
  if (!c.online) notas.push(`${nomePc(c.pc)} desligado: o copiloto não acorda`);
  const ag = c.ag;
  if (!ag) return {estado: "sem", selo: SELO.espera, seloE: "espera", l1: SEM_AGORA, l2: ACORDA, outras: [], mais: 0, nota: notas.join(" · ")};
  const {selo, seloE} = seloDe(ag);
  if (ag.ok !== true && c.online) notas.push(notaLido(ag.lido));
  // as que não acabaram, com o «falta» pelo relógio do celular (o "falta_min" do PC só sem o "inicio")
  const fila = [];
  for (const r of arr(ag.hoje)) {
    if (!obj(r)) continue;
    let ini = minutos(r.inicio);
    if (ini === null) continue;
    let fim = minutos(r.fim);
    if (fim !== null && fim <= ini) {   // passa da meia-noite
      const pcFalta = inteiro(r.falta_min);
      // depois da 00:00, a que o PC já dava por começada (falta_min <= 0) começou ONTEM e segue até o fim; senão é a de hoje à noite
      if (pcFalta !== null && pcFalta <= 0 && agoraMin < ini) ini -= 1440;
      else fim += 1440;
    }
    const falta = ini - agoraMin;
    if (fim !== null ? agoraMin >= fim : falta <= -SEM_FIM_MIN) continue;   // já acabou
    fila.push({...r, _falta: falta});
  }
  const mais = Math.max(0, inteiro(ag.mais) || 0);
  if (!fila.length) {
    // o PC mandou o dia vazio (aí o "amanha" vale); ou as que vieram já passaram pelo relógio daqui
    const doPc = !arr(ag.hoje).length;
    const a = obj(ag.amanha) && hora(ag.amanha.inicio) ? ag.amanha : null;
    if (!doPc && mais > 0) return {estado: "sem", selo, seloE, l1: SEM_AGORA, l2: ACORDA, outras: [], mais: 0, nota: notas.join(" · ")};
    // «Sem reunião amanhã» só com o amanhã lido de verdade (o PC lido de ontem, ou a 00:05 com a leitura das 23:58, não
    // sabe: a linha fica vazia, como no PC)
    return {estado: "livre", selo, seloE, l1: SEM_MAIS,
      l2: a ? `Amanhã: ${a.inicio} · ${rotulo(a)}` : !doPc ? ACORDA : ag.amanha_lido === true ? "Sem reunião amanhã" : "",
      outras: [], mais: 0, nota: notas.join(" · ")};
  }
  const p = fila[0], comecou = p._falta <= 0;
  // o «acorda às» só com o PC ligado (desligado, o copiloto não acorda) e se ainda não passou
  const acorda = c.online && p.copiloto === true ? hora(p.acorda) : "";
  const l2 = comecou ? "agora" : `em ${duracao(p._falta)}` + (acorda && minutos(acorda) > agoraMin ? ` · acorda às ${acorda}` : "");
  return {estado: "lista", selo, seloE,
    l1: `Próxima: ${p.inicio} · ${rotulo(p)}`, l2,
    outras: fila.slice(1).map(r => ({hora: r.inicio, titulo: rotulo(r), pessoal: r.pessoal !== false})), mais, nota: notas.join(" · ")};
}

// Tudo de uma vez (o que a página chama): lista = os PCs, ctx = {agora, online, nomePc}
const juntar = (pcs, ctx = {}) => modelo(escolher(pcs, ctx), ctx);

// ---- o desenho (só no navegador) ----------------------------------------------------------------------------------------
function criar(doc, tag, classe, texto) {
  const el = doc.createElement(tag);
  if (classe) el.className = classe;
  if (texto !== undefined && texto !== null) el.textContent = texto;
  return el;
}
const ICONE = "M7 3v3M17 3v3M4 9h16M5.5 5h13A1.5 1.5 0 0 1 20 6.5v12a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-12A1.5 1.5 0 0 1 5.5 5ZM8 13h3v3H8Z";
function casca(doc) {
  const sec = criar(doc, "section", "bloco cpa");
  sec.setAttribute("aria-label", "Copiloto: as próximas reuniões");
  const h = criar(doc, "h3", "cpa-h");
  const ns = "http://www.w3.org/2000/svg", s = doc.createElementNS(ns, "svg"), path = doc.createElementNS(ns, "path");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "cpa-ic"); s.setAttribute("aria-hidden", "true");
  path.setAttribute("d", ICONE); s.append(path);
  const selo = criar(doc, "span", "cpa-selo"); selo.setAttribute("role", "status");
  h.append(s, criar(doc, "span", "cpa-h-t", "Copiloto"), selo);
  const corpo = criar(doc, "div", "cpa-corpo");
  corpo.append(criar(doc, "b", "cpa-l1"), criar(doc, "span", "cpa-l2"));
  const lista = criar(doc, "ul", "cpa-outras"); lista.setAttribute("aria-label", "As outras reuniões de hoje");
  sec.append(h, corpo, lista, criar(doc, "p", "cpa-nota"));
  return sec;
}
const texto = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
// O desenho a cada desenharInicio: m = juntar(...). Sem card (null), o lugar fica vazio. O h3 é o 1º filho da seção (o
// Espaco põe o ▾ e o ✕ em volta dele); o resto se refaz só quando o que ele mostra muda.
function pintar(el, m) {
  if (!el) return;
  if (!m) { if (el.firstChild) el.replaceChildren(); el._html = ""; el._cpa = ""; return; }
  const doc = el.ownerDocument || raiz.document;
  let sec = el.querySelector("section.cpa");
  if (!sec) { el.replaceChildren(casca(doc)); el._html = null; el._cpa = ""; sec = el.querySelector("section.cpa"); }
  const marca = JSON.stringify(m);
  if (el._cpa === marca) return;
  el._cpa = marca;
  sec.dataset.estado = m.estado;
  const selo = sec.querySelector(".cpa-selo");
  texto(selo, m.selo);
  selo.dataset.e = m.seloE;
  texto(sec.querySelector(".cpa-l1"), m.l1);
  const l2 = sec.querySelector(".cpa-l2");
  texto(l2, m.l2);
  l2.hidden = !m.l2;
  const lista = sec.querySelector(".cpa-outras");
  const itens = m.outras.map(o => {
    const li = criar(doc, "li", "cpa-o" + (o.pessoal ? " pessoal" : ""));
    li.append(criar(doc, "span", "cpa-o-h", o.hora), criar(doc, "span", "cpa-o-t", o.titulo));
    li.title = `${o.hora} ${o.titulo}`;
    return li;
  });
  if (m.mais > 0) itens.push(criar(doc, "li", "cpa-mais", `+${m.mais}`));
  lista.replaceChildren(...itens);
  lista.hidden = !itens.length;
  const nota = sec.querySelector(".cpa-nota");
  texto(nota, m.nota || "");
  nota.hidden = !m.nota;
}

const CopilotoAgenda = {CHAVE, PESSOAL, SEM_MAIS, SEM_AGORA, ACORDA, SELO, ESTADO_TXT, ROTULO: "📅 Copiloto", duracao, escolher, modelo, juntar, pintar, rotulo};
if (typeof module !== "undefined" && module.exports) module.exports = CopilotoAgenda;
else raiz.CopilotoAgenda = CopilotoAgenda;
})(typeof window !== "undefined" ? window : globalThis);
