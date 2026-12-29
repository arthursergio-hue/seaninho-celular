// Seaninho no celular: o cartão «💰 Custos» do Início (29/12/2026). Pedido do Arthur às 09h2x, no painel da direita do
// Konoha, apontando a linha do Escrivão (Gemini) dentro de «Contas e IA» e a barra «Chave do IA Hub US$ 40,99 de 500 · 8%»:
// «essa parte de custos junta elas para um lugar só». Pela regra «Monitor e celular compatíveis», é o MESMO cartão da
// lateral do PC (C:\dev\konoha-local: web/custos.js, custos.py; contrato docs/CUSTOS.md de lá, que vale sobre este
// arquivo; os casos comuns em custos-casos.json, byte a byte iguais nos dois lados), no mesmo lugar: logo depois das
// Contas e IA e logo antes do Copiloto.
//
// As linhas, nesta ordem (uma por custo, cada uma com o número, o fio quando há teto e a hora da leitura):
//   - Chave do IA Hub, Escrivão (Gemini) e Central na reserva: o texto pronto do PC (a régua única, o custos.py), que o
//     agente traz do retrato do Konoha em hoje.painel.custos (o custos_celular.py, conferido campo a campo);
//   - VPS (Kumo): o custo da semana que o próprio celular conta pelo hoje.maquina (as tarefas da batida da VPS, o
//     Kages.custoSemana, só com a leitura fresca, como era no card Kumo), escrito com a MESMA regra do PC (linhaVps).
// O «custo da semana» saiu das linhas da aba Kumo de Contas e IA (kages.js), como no PC. O «Hub N%» da faixa do chat
// reserva fica (é de uma conversa, não do painel).
// Retrato velho (o Konoha do PC parado há mais de 45 min, ou o PC fora do ar): as horas das linhas do PC dizem «desde HH:MM»
// em itálico e a nota embaixo diz desde quando, como o Memória e o Copiloto fazem. A VPS segue a hora dela (velha a mais de
// 10 min). Linha sem dado some; nenhuma linha, o cartão some.
// 29/12, os consertos dos céticos: os dois PCs publicando, o PC que vale é estável (o da central do Chat, sem o «visto» que
// alternava) e o título diz qual («💰 Custos · Konoha»); uma forma só de linha em toda largura (o nome e a hora em cima, o
// número embaixo à esquerda); a hora em --muted (7,3:1; o --faint dava 4,1:1 e, velho, 2:1); o resumo do cabeçalho
// recolhido («Hub 8% · VPS US$ 0,63», em vermelho com algum teto estourado).
//
// "Não crie, copie": a parte pura é a do web/custos.js do PC, copiada como está (ORDEM, din, linhaVps, limpa, aVista); o
// desenho segue as linhas das Contas em resumo daqui (o .cp-lin do contas_pc.js: 48 px, o nome em 15 px, o detalhe em
// 12,5 px, o fio entre as linhas) com o medidor que já existe (o trilho e as cores do .cp-barra) num fio fino no pé, como a
// linha recolhida da Chave do IA Hub do PC. Texto só por textContent (nada de texto de fora como HTML). A parte pura é
// testada no Node (test_custos.cjs, com o custos-casos.json); a tela, na página inteira (test_web_custos.py).
(function (raiz) {
"use strict";

// ==== a parte pura do PC (konoha-local web/custos.js, copiada como está) ================================================
const ORDEM = ["hub", "escrivao", "central", "vps"];
const ESTADOS = ["verde", "amarelo", "vermelho", "neutro"];
const HORA = /^(\d\d\/\d\d )?\d{1,2}:\d\d$/;
const VELHO_VPS_MIN = 10;
const num = v => (typeof v === "number" && Number.isFinite(v)) ? v : null;
const pad = n => String(n).padStart(2, "0");
// o dinheiro em pt-BR com 2 casas: os centavos arredondados meio para cima (a MESMA régua do chave_hub e do custos.py)
function centavos(v) { const n = num(v) ?? 0; return Math.floor(Math.abs(n) * 100 + 0.5 + 1e-9) * (n < 0 ? -1 : 1); }
const milhar = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
function din(v) { const c = centavos(v), a = Math.abs(c); return (c < 0 ? "-" : "") + milhar(Math.floor(a / 100)) + "," + pad(a % 100); }
const texto = (v, n) => { const s = String(v ?? "").split(/\s+/).filter(Boolean).join(" "); return s.length <= n ? s : s.slice(0, n - 1).trimEnd() + "…"; };
const inteiro = v => { const n = num(v); return n !== null && n >= 0 && n === Math.floor(n) ? n : null; };
// a VPS (Kumo): {custo_semana_usd, visto, visto_min, fonte} → a linha (sem o custo, null). Sem teto e sem fio; vista há
// mais de 10 min (ou sem dizer há quanto), velha
function linhaVps(v) {
  if (!v || typeof v !== "object") return null;
  const custo = num(v.custo_semana_usd);
  if (custo === null || custo < 0) return null;
  const vm = inteiro(v.visto_min), visto = String(v.visto ?? "").trim();
  return {id: "vps", rotulo: "VPS (Kumo)", valor: `US$ ${din(custo)} na semana · sem teto`, pct: null, estado: "neutro",
    sub: v.fonte === "suna" ? "pelo Suna" : "", aviso: "", lido: HORA.test(visto) ? visto : "",
    velho: vm === null || vm > VELHO_VPS_MIN};
}
// uma linha do retrato (ou do /api/custos), conferida campo a campo; null sem id conhecido, sem rótulo ou sem valor
function limpa(x) {
  if (!x || typeof x !== "object" || !ORDEM.includes(x.id)) return null;
  const rotulo = texto(x.rotulo, 60), valor = texto(x.valor, 60);
  if (!rotulo || !valor) return null;
  const p = num(x.pct), pct = p === null ? null : Math.floor(p);
  const lido = texto(x.lido, 20);
  return {id: x.id, rotulo, numero: valor + (pct !== null ? ` · ${pct}%` : ""), fio: pct === null ? null : Math.min(100, Math.max(0, pct)),
    estado: ESTADOS.includes(x.estado) ? x.estado : "neutro", sub: texto(x.sub, 140), aviso: texto(x.aviso, 140),
    hora: HORA.test(lido) ? lido : "", velho: x.velho === true};
}
// o retrato → as linhas à vista, na ordem do cartão (a 1ª de cada id vale). `vps` (o celular): o bloco da VPS que ele
// conta, posto pela linhaVps no lugar de qualquer «vps» do retrato; sem o argumento (a página), vale a do servidor
function aVista(bloco, vps) {
  const linhas = bloco && typeof bloco === "object" && Array.isArray(bloco.linhas) ? bloco.linhas : [];
  const por = {};
  for (const x of linhas) { const l = limpa(x); if (l && !(l.id in por)) por[l.id] = l; }
  if (vps !== undefined) { delete por.vps; const v = limpa(linhaVps(vps)); if (v) por.vps = v; }
  return ORDEM.filter(id => por[id]).map(id => por[id]);
}
// ==== fim da parte do PC ================================================================================================

const CHAVE = "custos";                 // hoje.painel[CHAVE] (o custos_celular.CHAVE do agente)
const ROTULO = "💰 Custos";
// o celular só vê as 12 tarefas mais novas da batida da VPS: quando todas são desta semana, pode haver mais (o «ao menos»
// que o card Kumo dizia), à parte da regra comum
const PARCIAL = "ao menos isso: o celular vê só as 12 tarefas mais novas";
const obj = v => !!v && typeof v === "object" && !Array.isArray(v);
const fn = f => typeof f === "function";
const painelDe = p => (p && p.hoje && obj(p.hoje.painel) && p.hoje.painel) || {};
const carregados = {};
function modulo(nome, arquivo) {
  if (raiz[nome]) return raiz[nome];
  if (!(nome in carregados)) {
    carregados[nome] = null;
    if (typeof require === "function") { try { carregados[nome] = require("./" + arquivo); } catch (e) { carregados[nome] = null; } }
  }
  return carregados[nome];
}

// A VPS a partir da linha da máquina (a Kumo): {custo_semana_usd, visto, visto_min, fonte, parcial} ou null. A mesma conta
// do card Kumo de antes (o Kages.custoSemana: as tarefas criadas desde segunda 00h00 em Brasília) e a mesma condição (só
// com a leitura fresca: a VPS conectada ou a última leitura boa de até 15 min); o visto é o da última leitura boa da VPS e
// a fonte, a vila de quem a traz («suna» vira «pelo Suna»; a VPS direta, nenhuma). ctx: {agora (ms), pcsMapa}.
function vpsDe(row, ctx = {}) {
  const K = modulo("Kages", "kages.js"), Mq = modulo("Maquinas", "maquinas.js");
  if (!row || !K || !Mq || !fn(K.custoSemana) || !fn(K.estadoVps)) return null;
  const m = Mq.normalizar(row);
  if (!m || !m.pc) return null;
  const agora = Number(ctx.agora) || Date.now();
  const e = K.estadoVps(m, agora, ctx.pcsMapa || {});
  if (!e || !e.fresco) return null;
  const c = K.custoSemana(m, agora);
  if (!c) return null;
  const vistoMs = num(m.visto) && m.visto > 0 ? m.visto * 1000 : 0;
  return {custo_semana_usd: c.usd, visto: e.visto || "", visto_min: vistoMs ? Math.max(0, Math.floor((agora - vistoMs) / 60000)) : null,
    fonte: e.direto || !m.por ? "" : (K.vila(m.por) || ""), parcial: !!c.parcial};
}

// O PC que mostra (pcs: a lista da página, cada um {pc, visto_em, hoje: {painel}}): o ligado, com o retrato fresco, o da
// central do Chat (ctx.principal: o PC dela), o de mais linhas e, no empate, o nome do PC. 29/12 (o cético de regressão):
// antes o último desempate era o visto mais novo, que alterna a cada publicação dos agentes, e com os dois PCs publicando o
// cartão pulava entre os números do Konoha e os do Suna sem dizer de qual eram; agora a escolha só muda quando muda o que
// importa (o PC cai, o retrato para, a central troca de PC), e o cartão diz o PC quando mais de um publica (o modelo).
// ctx: {online(pc), principal}. → {pc, b, …, de: quantos PCs publicam} ou null sem nenhum.
function escolher(pcs, ctx = {}) {
  const online = fn(ctx.online) ? ctx.online : () => true, principal = String(ctx.principal || "");
  const cands = [];
  for (const p of (Array.isArray(pcs) ? pcs : Object.values(pcs || {}))) {
    if (!p || !p.pc) continue;
    const b = painelDe(p)[CHAVE];
    if (!obj(b) || b.v !== 1 || !aVista(b).length) continue;
    cands.push({pc: String(p.pc), b, online: !!online(String(p.pc)), ok: b.ok !== false, n: aVista(b).length});
  }
  const nota = c => [c.online ? 1 : 0, c.ok ? 1 : 0, principal && c.pc === principal ? 1 : 0, c.n];
  cands.sort((a, b) => {
    const x = nota(a), y = nota(b);
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return y[i] - x[i];
    return a.pc < b.pc ? -1 : a.pc > b.pc ? 1 : 0;
  });
  return cands[0] ? {...cands[0], de: cands.length} : null;
}

// O que o cartão mostra. pcs: a lista da página; ctx: {agora, online(pc), nomePc(pc), kumo (a linha da VPS), pcsMapa,
// principal (o PC da central do Chat)}. → {linhas: [as do aVista, com «velho» nas do PC quando o retrato está parado],
// nota, pc (o nome do PC das linhas da chave, do escrivão e da central quando mais de um PC publica; "" com um só), resumo
// (o do cabeçalho recolhido), alerta (alguma linha no vermelho)} ou null (sem card).
function modelo(pcs, ctx = {}) {
  const s = escolher(pcs, ctx), nomePc = fn(ctx.nomePc) ? ctx.nomePc : x => x;
  const v = ctx.kumo ? vpsDe(ctx.kumo, ctx) : null;
  const linhas = aVista(s ? s.b : null, v);
  if (!linhas.length) return null;
  let nota = "";
  if (s && !s.online) nota = `${nomePc(s.pc)} fora do ar · os custos são de ${s.b.retrato || s.b.lido || "antes"}`;
  else if (s && !s.ok) nota = `sem leitura nova do ${nomePc(s.pc)} desde ${s.b.retrato || s.b.lido || "antes"}`;
  for (const l of linhas) {
    if (l.id !== "vps" && nota) l.velho = true;   // o retrato parado: as horas do PC apagadas
    if (l.id === "vps" && v && v.parcial) l.sub = [l.sub, PARCIAL].filter(Boolean).join(" · ");
  }
  const pc = s && s.de > 1 && linhas.some(l => l.id !== "vps") ? String(nomePc(s.pc) || s.pc) : "";
  return {linhas, nota, pc, resumo: resumoDe(linhas), alerta: linhas.some(l => l.estado === "vermelho")};
}
const juntar = modelo;
// 29/12 (o cético do pedido): o resumo do cabeçalho com o bloco recolhido (o ▾ do Início organizável), como os outros blocos
// trazem o deles: o que está no vermelho e no amarelo primeiro, depois na ordem do cartão, até 3 («Hub 8% · Escrivão 9% ·
// VPS US$ 0,63»); o vermelho pinta o resumo (o data-esp-resumo-alerta do espaco.js)
const CURTO = {hub: "Hub", escrivao: "Escrivão", central: "Central", vps: "VPS"};
const PESO = {vermelho: 0, amarelo: 1};
function resumoDe(linhas) {
  const ls = (Array.isArray(linhas) ? linhas : []).map((l, i) => ({l, i}))
    .sort((a, b) => ((PESO[a.l.estado] ?? 2) - (PESO[b.l.estado] ?? 2)) || a.i - b.i).map(x => x.l);
  return ls.slice(0, 3).map(l => {
    const pct = l.fio !== null ? /(\d+)%$/.exec(l.numero) : null, usd = /US\$ [\d.,]+/.exec(l.numero);
    return `${CURTO[l.id] || l.rotulo} ${pct ? pct[1] + "%" : usd ? usd[0] : l.numero}`;
  }).join(" · ");
}

// O title/aria de uma linha: o número e a hora em palavras («lido às 09:40», ou «sem leitura nova desde 09:40»)
const frase = (h, velho) => velho ? (h ? `sem leitura nova desde ${h}` : "sem leitura nova") : (h ? `lido às ${h}` : "");
function falado(l) {
  return [`${l.rotulo}: ${l.numero}`, l.sub, l.aviso, frase(l.hora, l.velho)].filter(Boolean).join(", ");
}

// ---- o desenho (só no navegador) ----------------------------------------------------------------------------------------
function criar(doc, tag, classe, t) {
  const el = doc.createElement(tag);
  if (classe) el.className = classe;
  if (t !== undefined && t !== null) el.textContent = t;
  return el;
}
function casca(doc) {
  const sec = criar(doc, "section", "bloco cu");
  sec.setAttribute("aria-label", "Custos");
  const h = criar(doc, "h3", "cu-h", ROTULO), pc = criar(doc, "span", "cu-pc");
  pc.hidden = true;
  h.append(pc);
  sec.append(h, criar(doc, "div", "cu-linhas"), criar(doc, "p", "cu-nota"));
  return sec;
}
// 29/12 (o cético do pedido): uma forma só em toda largura do celular, a das Contas em resumo: na 1ª linha o nome, com a hora
// à direita; na 2ª, o número («US$ … · N%») à esquerda; depois o detalhe, o aviso e o fio. Antes o número ia à direita do
// nome e, quando não cabia (a 390 px, a Central e a VPS), descia sozinho alinhado à direita: duas formas no mesmo cartão.
function linhaEl(doc, id) {
  const el = criar(doc, "div", "cu-l");
  el.dataset.id = id;
  el.setAttribute("role", "group");
  const l1 = criar(doc, "div", "cu-l1"), n = criar(doc, "div", "cu-num");
  n.append(criar(doc, "span", "cu-valor"), criar(doc, "span", "cu-pct"));
  l1.append(criar(doc, "span", "cu-nome"), criar(doc, "span", "cu-hora"));
  const fio = criar(doc, "i", "cu-fio");
  fio.setAttribute("aria-hidden", "true");
  fio.append(criar(doc, "i", "cu-fio-cheio"));
  el.append(l1, n, criar(doc, "p", "cu-sub"), criar(doc, "p", "cu-aviso"), fio);
  return el;
}
const pt = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
// O desenho a cada desenharInicio: m = juntar(...). Sem card (null), o lugar fica vazio. O h3 é o 1º filho da seção (o
// Espaco põe o ▾ e o ✕ em volta dele); as linhas se refazem só quando o que elas mostram muda.
function pintar(el, m) {
  if (!el) return;
  if (!m) { if (el.firstChild) el.replaceChildren(); el._html = ""; el._cu = ""; return; }
  const doc = el.ownerDocument || raiz.document;
  let sec = el.querySelector("section.cu");
  if (!sec) { el.replaceChildren(casca(doc)); el._html = null; el._cu = ""; sec = el.querySelector("section.cu"); }
  const marca = JSON.stringify(m);
  if (el._cu === marca) return;
  el._cu = marca;
  const caixa = sec.querySelector(".cu-linhas");
  const tem = new Map([...caixa.children].map(x => [x.dataset.id, x]));
  const els = m.linhas.map(l => {
    const x = tem.get(l.id) || linhaEl(doc, l.id);
    x.dataset.estado = l.estado;
    if (l.velho) x.dataset.velho = "1"; else delete x.dataset.velho;
    const i = l.numero.lastIndexOf(" · "), comPct = l.fio !== null && i > 0;
    pt(x.querySelector(".cu-nome"), l.rotulo);
    pt(x.querySelector(".cu-valor"), comPct ? l.numero.slice(0, i) : l.numero);
    pt(x.querySelector(".cu-pct"), comPct ? l.numero.slice(i) : "");
    // a hora da leitura; a velha diz «desde» (o cético do pedido: antes ela só ficava mais apagada, quase invisível)
    const h = x.querySelector(".cu-hora");
    pt(h, l.hora && l.velho ? `desde ${l.hora}` : l.hora);
    h.hidden = !l.hora;
    if (l.hora) h.setAttribute("aria-label", frase(l.hora, l.velho)); else h.removeAttribute("aria-label");
    const sub = x.querySelector(".cu-sub"), av = x.querySelector(".cu-aviso");
    pt(sub, l.sub); sub.hidden = !l.sub;
    pt(av, l.aviso); av.hidden = !l.aviso;
    const fio = x.querySelector(".cu-fio");
    fio.hidden = l.fio === null;
    const larg = `${l.fio ?? 0}%`, cheio = x.querySelector(".cu-fio-cheio");
    if (cheio.style.width !== larg) cheio.style.width = larg;
    x.setAttribute("aria-label", falado(l));
    x.title = [l.numero, frase(l.hora, l.velho)].filter(Boolean).join("\n");
    return x;
  });
  caixa.replaceChildren(...els);
  sec.dataset.vermelho = m.linhas.some(l => l.estado === "vermelho") ? "1" : "";
  // 29/12 (o cético de regressão): com os dois PCs publicando, o PC das linhas no título («💰 Custos · Konoha»)
  const pc = sec.querySelector(".cu-pc");
  if (pc) { pt(pc, m.pc ? `· ${m.pc}` : ""); pc.hidden = !m.pc; }
  sec.setAttribute("aria-label", m.pc ? `Custos do ${m.pc}` : "Custos");
  // o resumo do cabeçalho recolhido (o espaco.js lê) e o vermelho dele
  sec.dataset.espResumo = m.resumo || "";
  sec.dataset.espResumoAlerta = m.alerta ? "1" : "";
  const nota = sec.querySelector(".cu-nota");
  pt(nota, m.nota || "");
  nota.hidden = !m.nota;
}

const Custos = {ORDEM, din, linhaVps, limpa, aVista, CHAVE, ROTULO, PARCIAL, vpsDe, escolher, modelo, juntar, resumoDe, falado, frase, pintar};
if (typeof module !== "undefined" && module.exports) module.exports = Custos;
else raiz.Custos = Custos;
})(typeof window !== "undefined" ? window : globalThis);
