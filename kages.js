// Seaninho no celular: os Kages das vilas e a VPS como Kumogakure no card Contas e IA (15/12/2026, pedido do Arthur às
// 09h36, no Monitor geral: «Eu queria que aqui aparecesse a VPS também… diz o nome do Kage de lá também… Nas outras duas
// aqui também aparecer quem é o Kage de lá. E ter um botão pra falar com ele diretamente… O da VPS seria bom ter o botão de
// conectar a VPS quando ela estiver desconectada.»). É a mesma frente do konoha-local (web/kages.js, docs/KAGES.md), com os
// textos dos dois lados no kages-casos.json (cópia byte a byte nos dois repositórios, conferida no test_kages.cjs).
//   - Konohagakure → o Hokage (a central do Konoha, o WIN); Sunagakure → o Kazekage (a central do Suna, o notebook);
//     Kumogakure (Vila Oculta da Nuvem) → o Raikage (a fila da VPS).
//   - Nada novo no agente nem no banco: o Kage de cada PC é a central que o PC já publica (Pcs.centrais, a mesma do Menu e do
//     Chat); a VPS é a máquina que o celular já recebe (hoje.maquina, Maquinas.normalizar/situacao).
//   - «💬 Falar com o <Kage>» reaproveita os envios de sempre: aos Kages dos PCs, o envio a uma sessão (o enviarLocal da
//     página, direto, na central daquele PC; o recibo é o estado do pedido, o Chat.estadoDoPedido); ao Raikage, a ação
//     maquina/enviar do maquinas.js (Maquinas.pedido + o cel_pedir; o recibo é o Maquinas.lerPedido, com o id da tarefa).
//   - «🔌 Conectar VPS»: o celular não abre o Chrome do PC. Quando a VPS pede o login e o cartão da máquina já traz o link do
//     Tailscale (o «Abrir o login» do Maquinas.htmlCartao), o botão é esse mesmo link; sem link, a frase «conecte pelo
//     Konoha (🔌)».
// As contas e o HTML rodam no Node (test_kages.cjs); o DOM só no ligar. Todo texto de fora entra por esc() (o HTML) ou por
// textContent (o andamento da folha).
(function (raiz) {
"use strict";

// ---- os nomes (vilas-casos.json, com a Kumo) e os textos comuns (kages-casos.json) -------------------------------------
const VILAS = {
  konoha: {curto: "Konoha", longo: "Konohagakure", apelido: "Vila Oculta da Folha"},
  suna: {curto: "Suna", longo: "Sunagakure", apelido: "Vila Oculta da Areia"},
  kumo: {curto: "Kumo", longo: "Kumogakure", apelido: "Vila Oculta da Nuvem"},
};
const ORDEM = ["konoha", "suna", "kumo"];
// a regra do vilas.js (KonohaVilas) quando ele não está na página: o WIN, o notebook e a VPS
const VILA_RE = {konoha: /^win(?:$|[-_ ])/i, suna: /seazone\s*192|notebook/i, kumo: /^vps(?:$|[-_ ])/i};
const CASOS = {
  versao: 1,
  kages: {konoha: {titulo: "Hokage", quem: "central do Konoha"}, suna: {titulo: "Kazekage", quem: "central do Suna"},
    kumo: {titulo: "Raikage", quem: "fila da VPS"}},
  linha_kage: "Kage: {titulo} · {quem}",
  botoes: {falar: "💬 Falar com o {titulo}", conectar: "🔌 Conectar VPS", enviar: "Enviar", cancelar: "Cancelar", tentar: "Tentar de novo"},
  tipos_kumo: {recado: "Recado (rápido)", tarefa: "Tarefa completa (Opus, máximo)"},
  vps_frases: {online: "conectada", login: "pede o seu login no Tailscale", sem_tailscale: "o Tailscale está desligado neste PC",
    fora: "fora do ar", erro: "não deu para ler a VPS", sem_leitura: "sem leitura da VPS",
    pelo_suna: "conectada pelo Suna; o Konoha ainda pede o login"},
  conectar_frases: {abrindo: "abrindo o login no seu Chrome…", confirme: "Abri o login do Tailscale no seu Chrome pessoal: confirme lá. Confiro de novo em {s} s.",
    conferindo: "conferindo…", ok: "conectada", falhou: "ainda não conectou: {causa}"},
  recibo: {entregue: "entregue", na_fila: "na fila", enviado: "enviado", enviando: "enviando…"},
};
// as frases que só o celular diz (o Konoha não tem): o Conectar sem o link e o andamento da folha
const TX = {
  conecteNoKonoha: "conecte pelo Konoha (🔌)",
  conectarLink: "o 🔌 abre no seu navegador o login do Tailscale que o {por} pediu (o mesmo «Abrir o login» do cartão da VPS)",
  falarVolta: "O 💬 Falar volta com a VPS conectada",   // o porquê do Falar apagado, junto da nota do Conectar
  conecteAntes: "conecte a VPS primeiro",
  desligado: v => `o ${v} está desligado`,
  semCentral: v => `sem central no ${v}`,
  centralFechada: v => `a central do ${v} não está entre as sessões abertas`,
  semVps: "a VPS não está na lista",
  vila: "Vila",
  vps: "VPS",
  atividade: "Atividade da VPS",
  pelo: v => `pelo ${v}`,
  visto: h => `visto ${h}`,
  dica: (quem, curto) => `Vai direto à ${quem}${curto ? ` (sessão ${curto})` : ""}, como uma mensagem sua.`,
  dicaKumo: "Vai para a fila da VPS como uma tarefa nova; a VPS não publica nada (sem push, PR nem mensagem).",
  vazio: "Escreva a mensagem.",
  grande: n => `A mensagem ficou com ${n.toLocaleString("pt-BR")} letras; o envio leva até ${TEXTO_MAX.toLocaleString("pt-BR")}. Encurte.`,
  pedido: id => `pedido ${id}`,
  tarefa: id => `tarefa ${id}`,
  semRede: "sem internet: sai sozinho quando a rede voltar",
  // 15/12 (o cético): a frase da demora é uma para os PCs e outra para a VPS (o Hokage e o Kazekage não têm cartão da VPS)
  demora: "sem novidade em 2 min; o pedido segue. Veja depois na conversa da central.",
  demoraKumo: "sem novidade em 2 min; o pedido segue. Veja depois no cartão da VPS.",
  cancelado: "Pedido cancelado.",
  tentado: h => `tentado ${h}`,
  // 15/12 (o cético): no celular, o «sem_tailscale» vem do PC que lê a VPS (o Suna): «neste PC» apontaria para o celular
  semTailscaleEm: pc => `o Tailscale está desligado no ${pc}`,
  fechouComErro: (titulo, erro) => `${titulo}: ${erro} (o rascunho ficou guardado)`,
  // 15/12 (a conferência): o rascunho já tem outro texto dele; o que não saiu vai no aviso (o começo), para não sumir
  fechouSemRascunho: (titulo, erro, texto) => `${titulo}: ${erro} (não saiu: «${[...String(texto || "").trim()].slice(0, 80).join("")}${[...String(texto || "").trim()].length > 80 ? "…" : ""}»)`,
  naoSaiu: "não saiu do celular",
  placeholder: "Escreva a mensagem…",
  placeholderKumo: "O que fazer, e como saber que ficou pronto.",
  rotuloTexto: "Mensagem",
  tipo: "Tipo",
};
const TITULO_MAX = 60;           // a 1ª linha da tarefa da VPS: «# Título», até 60 letras (a skill mandar-tarefa-vps)
const FRESCO_MS = 15 * 60e3;     // a fila e o custo de fora só com a última leitura boa de até 15 min (o SUNA_FRESCO_S do Konoha)
const TEXTO_MAX = 4000;          // o PC entrega até 4.000 letras (o mandar() do chat); a VPS também (Maquinas.TEXTO_MAX)
const RECIBO_MS = 5000, RECIBO_ATE_MS = 120000;   // o recibo se relê a cada 5 s, até 2 min (o mesmo da página do PC)
const ROSTO = {konoha: "orq/hokage-rosto-96.png", suna: "orq/kazekage-rosto-96.png"};   // o Raikage não tem rosto: o selo ⚡
const CHAVE_RASCUNHO = v => `seaninho.kage.rascunho.${v}`;

const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]));
const obj = v => !!v && typeof v === "object" && !Array.isArray(v);
const num = v => typeof v === "number" && Number.isFinite(v) ? v : null;
const dois = n => String(n).padStart(2, "0");
const letras = s => [...String(s || "")].length;
const virgula = (v, casas) => v.toFixed(casas).replace(".", ",");
const formatar = (modelo, vars) => String(modelo).replace(/\{(\w+)\}/g, (m, k) => (vars && k in vars ? String(vars[k]) : m));
const pcCurto = pc => { const t = String(pc || ""); return t.length > 11 && t.includes("-") ? t.split("-")[0] : t; };

// Os módulos de que este depende (o Maquinas e o Chat): no navegador, os da página; no Node, os arquivos ao lado
const carregados = {};
function modulo(nome, arquivo) {
  if (raiz[nome]) return raiz[nome];
  if (!(nome in carregados)) {
    carregados[nome] = null;
    if (typeof require === "function") { try { carregados[nome] = require("./" + arquivo); } catch (e) { carregados[nome] = null; } }
  }
  return carregados[nome];
}
const MQ = () => modulo("Maquinas", "maquinas.js");
const CH = () => modulo("Chat", "chat.js");

// ---- as vilas --------------------------------------------------------------------------------------------------------
// "konoha", "suna", "kumo" ou "" (o PC sem vila). O vilas.js da página vale quando ele conhece o nome; a VPS, que o vilas.js
// de 09/12 não conhece, cai na regra daqui
function vila(pc) {
  const t = String(pc || "").trim();
  if (!t) return "";
  const V = raiz.KonohaVilas;
  if (V && typeof V.vila === "function") {
    try { const v = V.vila(t); if (v && VILAS[v]) return v; } catch (e) { /* a regra daqui */ }
  }
  for (const k of ORDEM) if (VILA_RE[k].test(t)) return k;
  return "";
}
const curto = pc => { const v = vila(pc); return v ? VILAS[v].curto : pcCurto(pc); };
const longo = pc => { const v = vila(pc); return v ? `${VILAS[v].longo} (${VILAS[v].apelido})` : String(pc || "").trim(); };
const kageDe = v => CASOS.kages[v] || null;
const linhaKage = v => { const k = kageDe(v); return k ? formatar(CASOS.linha_kage, k) : ""; };
const rotuloFalar = v => { const k = kageDe(v); return k ? formatar(CASOS.botoes.falar, k) : ""; };

// ---- a hora de Brasília (o "feitas hoje", a semana do custo e a hora do recado) --------------------------------------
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
const diaSP = ms => { const p = partesSP(ms); return Date.UTC(p.y, p.mo - 1, p.d); };   // a meia-noite (em UTC) do dia de Brasília
const horaSP = ms => { const p = partesSP(ms); return `${dois(p.h)}:${dois(p.mi)}`; };
const msDe = iso => { const t = Date.parse(String(iso || "")); return Number.isFinite(t) ? t : 0; };

// ---- a VPS (Kumogakure) a partir da linha da máquina -----------------------------------------------------------------
// m: o Maquinas.normalizar da linha. {estado (online|login|sem_tailscale|fora|erro|sem_leitura), conectada, frase, cor,
// visto ("HH:MM" ou "dd/mm HH:MM" da última leitura boa), fonte (a vila de quem traz: "Suna"), link (só no login, o do cartão)}
function estadoVps(m, agora, pcs) {
  const Mq = MQ();
  agora = agora || Date.now();
  if (!m || !m.pc || !Mq) return {estado: "sem_leitura", conectada: false, frase: CASOS.vps_frases.sem_leitura, cor: "sem", visto: "", tentado: "", fonte: "", fresco: false, link: ""};
  const s = Mq.situacao(m, agora, pcs || {});
  let estado;
  if (s.semNoticia || m.carregando) estado = "sem_leitura";
  else if (m.novo) estado = "erro";
  else if (m.estado === "online" || m.estado === "kit_antigo") estado = "online";
  else if (m.estado === "login") estado = "login";
  else if (m.estado === "sem_tailscale") estado = "sem_tailscale";
  else if (m.estado === "fora") estado = "fora";
  else estado = "erro";   // o chave_mudou e o erro
  const cor = {online: "ok", login: "lento", sem_leitura: "sem"}[estado] || "fora";
  // o «visto» é o da última leitura boa da VPS (m.visto); sem ela, o «tentado» (a última tentativa), nunca a batida do agente
  // do PC (m.vistoEm), que diria «visto agora» de uma VPS que nunca respondeu (15/12, o cético)
  const visto = m.visto ? Mq.quando(m.visto * 1000, agora) : "", tentado = !m.visto && m.tentado ? Mq.quando(m.tentado * 1000, agora) : "";
  const fonte = m.por ? curto(m.por) : "";
  const frase = estado === "sem_tailscale" ? TX.semTailscaleEm(fonte || "PC que lê a VPS") : CASOS.vps_frases[estado];
  // os números de fora (a fila, o custo) valem com a VPS conectada ou com a última leitura boa de até 15 min (o Konoha)
  const fresco = estado !== "sem_leitura" && (estado === "online" || (!!m.visto && agora - m.visto * 1000 <= FRESCO_MS));
  return {estado, conectada: estado === "online", frase, cor, visto, tentado, fonte, fresco,
    link: estado === "login" && m.link && Mq.LINK_RE.test(m.link) ? m.link : "", responde: !!s.responde};
}
// A fila: {rodando, na_fila, feitas_hoje, pausada} ou null sem a leitura da fila. "Feitas hoje": as tarefas prontas com o
// fim hoje, no horário de Brasília (das que o bloco traz: as 12 mais novas)
function filaVps(m, agora) {
  const b = m && m.batida, f = b && b.fila;
  if (!f) return null;
  const hoje = diaSP(agora || Date.now());
  const feitas = (b.tarefas || []).filter(t => t && t.estado === "pronto" && msDe(t.fim) && diaSP(msDe(t.fim)) === hoje).length;
  return {rodando: f.rodando == null ? 0 : f.rodando, na_fila: f.esperando == null ? 0 : f.esperando, feitas_hoje: feitas, pausada: !!f.pausada};
}
const linhaFila = f => !f ? "" : `fila: ${f.rodando} rodando · ${f.na_fila} na fila · ${f.feitas_hoje} ${f.feitas_hoje === 1 ? "feita" : "feitas"} hoje${f.pausada ? " · pausada" : ""}`;
// O custo da semana: a soma do custo_usd das tarefas criadas desde segunda 00h00 (Brasília). {usd, parcial} ou null sem
// nenhuma tarefa da semana com custo. parcial: o bloco traz só as 12 mais novas, e todas são desta semana (pode haver mais)
function custoSemana(m, agora) {
  const ts = (m && m.batida && m.batida.tarefas) || [];
  agora = agora || Date.now();
  const hoje = diaSP(agora), dow = new Date(hoje).getUTCDay(), segunda = hoje - ((dow + 6) % 7) * 864e5;
  const daSemana = t => msDe(t.criada) && diaSP(msDe(t.criada)) >= segunda;
  const comCusto = ts.filter(t => t && daSemana(t) && num(t.custo_usd) != null);
  if (!comCusto.length) return null;
  const usd = Math.round(comCusto.reduce((s, t) => s + t.custo_usd, 0) * 100) / 100;
  return {usd, parcial: ts.length >= 12 && ts.every(t => t && daSemana(t))};
}
const linhaCusto = c => !c ? "" : `custo da semana: ${c.parcial ? "ao menos " : ""}US$ ${virgula(c.usd, 2)}`;

// ---- o Kage de um PC ----------------------------------------------------------------------------------------------------
// info (a página monta, do Pcs.centrais e das sessões): {publicou (o PC publica a orquestra), sessao (a central), achada (a
// sessão está na lista do PC), ligado, titulo (o da sessão), estado (o da sessão)}
// → {vila, pc, titulo, quem, sessao, curto, sessaoTitulo, estado, pode_falar, motivo}
function kageDoPc(p, info) {
  const v = vila(p && p.pc);
  if (!v || v === "kumo") return null;
  const k = kageDe(v), i = obj(info) ? info : {}, nome = VILAS[v].curto, sessao = String(i.sessao || "");
  const motivo = i.ligado === false ? TX.desligado(nome) : !i.publicou || !sessao ? TX.semCentral(nome) : !i.achada ? TX.centralFechada(nome) : "";
  return {vila: v, pc: String(p.pc), titulo: k.titulo, quem: k.quem, sessao, curto: sessao.slice(0, 8), sessaoTitulo: String(i.titulo || ""),
    estado: String(i.estado || ""), pode_falar: !motivo, motivo};
}
// O Raikage: pode falar quando a VPS responde e aceita o "enviar" (o mesmo do Mandar tarefa)
function kageKumo(m, e) {
  const k = kageDe("kumo"), pode = !!(m && e && e.conectada && e.responde && (m.acoes || []).includes("enviar"));
  return {vila: "kumo", pc: m ? m.pc : "", titulo: k.titulo, quem: k.quem, sessao: "", curto: "", pode_falar: pode,
    motivo: pode ? "" : m ? TX.conecteAntes : TX.semVps};
}

// ---- o texto que sai --------------------------------------------------------------------------------------------------
// Aos Kages dos PCs: o rótulo (no molde do Konoha: «Do Arthur, digitado no Konoha (💬 Falar com o Kazekage) · HH:MM:»), uma
// linha em branco e o texto dele. NUNCA «Do Arthur, pelo celular»: essa é a frase reservada do CLAUDE.md geral para o recado
// do agente do celular, que não vale para «manda», push, apagar nem aprovar plano; o que ele digita aqui vale como digitado
// (15/12, o cético)
function rotular(v, texto, hora) {
  const k = kageDe(v);
  return `Do Arthur, digitado no celular (💬 Falar com o ${k ? k.titulo : "Kage"}) · ${hora}:\n\n${String(texto || "").trim()}`;
}
// Ao Raikage: a tarefa no formato do kit (1ª linha «# Título», uma linha em branco, o corpo que termina pedindo a linha
// STATUS), sem repo:. O recado vai no sonnet, esforço baixo e sem ultracode; a tarefa completa, no padrão do bloco (Opus,
// máximo). O orçamento é o padrão do bloco nos dois. Devolve o Maquinas.pedido("enviar", …): {ok, titulo, texto} ou {ok: false, msg}
function textoKumo(texto, tipo, hora) {
  // o título próprio vazio («#» sozinho na 1ª linha, ou com espaços) sai: cai no título padrão, nunca «# #» (15/12, a conferência)
  const t = String(texto || "").trim().replace(/^#[ \t]*(\r?\n|$)/, "").trim();
  if (!t) return "";
  const proprio = /^#[ \t]+\S/.test(t);
  const titulo = `${tipo === "tarefa" ? "Tarefa" : "Recado"} do Arthur pelo celular · ${hora}`;
  // o título próprio («# …») corta em 60 letras, como o do kit; o resto do texto segue inteiro
  const cortar = linha => { const x = linha.replace(/^#\s+/, "").trim(); return `# ${[...x].slice(0, TITULO_MAX).join("").trimEnd()}`; };
  const corpo = proprio ? t.replace(/^[^\n]*/, cortar) : `# ${titulo}\n\n${t}`;
  // o pedido da linha STATUS só fica de fora quando o texto já traz uma linha «STATUS:» (em maiúsculas, no começo da
  // linha) ou uma linha «Termine com …» que cite a STATUS (a palavra no meio de uma frase, «qual o STATUS da fila?», a
  // pergunta «status: …» e o «Termine com o print» não bastam: sem a linha, o kit marca a tarefa como «precisa»; 15/12)
  return /^[ \t]*(STATUS:|Termine com\b.*\bSTATUS\b)/m.test(corpo) ? corpo : `${corpo}\n\nTermine com a linha STATUS.`;
}
function camposKumo(m, tipo) {
  const Mq = MQ(), modelos = m && m.modelos && m.modelos.length ? m.modelos : Mq.MODELOS;
  const esforcos = m && m.esforcos && m.esforcos.length ? m.esforcos : Mq.ESFORCOS, p = (m && m.padrao) || Mq.PADRAO;
  const o = (m && m.orcamento) || Mq.ORC;
  if (tipo === "tarefa") return {modelo: p.modelo, esforco: p.esforco, ultracode: p.ultracode !== false, orcamento: o.padrao, alta: false};
  return {modelo: modelos.includes("sonnet") ? "sonnet" : p.modelo, esforco: esforcos.includes("low") ? "low" : esforcos[0],
    ultracode: false, orcamento: o.padrao, alta: false};
}
function pedidoKumo(m, texto, tipo, hora) {
  const Mq = MQ(), corpo = textoKumo(texto, tipo, hora);
  if (!corpo) return {ok: false, msg: TX.vazio};
  if (letras(corpo) > TEXTO_MAX) return {ok: false, msg: TX.grande(letras(corpo))};
  const r = Mq.pedido("enviar", {texto: corpo, ...camposKumo(m, tipo)}, m);
  return r.ok ? {...r, titulo: `${(m && m.rotulo) || "VPS"} · ${tipo === "tarefa" ? "tarefa" : "recado"} (💬 Raikage)`} : r;
}
// O que a caixa aceita: {ok, n (as letras do que sai), msg}
function conferir(v, texto, tipo, hora) {
  const t = String(texto || "").trim();
  if (!t) return {ok: false, n: 0, msg: TX.vazio};
  const sai = v === "kumo" ? textoKumo(t, tipo, hora) : rotular(v, t, hora), n = letras(sai);
  if (!sai) return {ok: false, n: 0, msg: TX.vazio};   // o «#» sozinho ao Raikage não tem o que mandar
  return n > TEXTO_MAX ? {ok: false, n, msg: TX.grande(n)} : {ok: true, n, msg: ""};
}

// ---- o recibo --------------------------------------------------------------------------------------------------------
// {fase: "enviando"|"recibo"|"erro", estado (entregue|na_fila|enviado), frase, id, erro}
// Aos PCs: local (o balão do enviarLocal: sinal, erro, fila, pedidoId) e o pedido do banco (a linha da lista de pedidos)
function reciboPc(local, p) {
  const R = CASOS.recibo;
  if (!local) return {fase: "enviando", estado: "", frase: R.enviando, id: "", erro: ""};
  if (local.sinal === "erro") return {fase: "erro", estado: "", frase: "", id: "", erro: String(local.erro || TX.naoSaiu)};
  if (local.fila && !local.pedidoId) return {fase: "recibo", estado: "na_fila", frase: `${R.na_fila} · ${TX.semRede}`, id: "", erro: ""};
  if (!local.pedidoId) return {fase: "enviando", estado: "", frase: R.enviando, id: "", erro: ""};
  const id = String(local.pedidoId).slice(0, 8), C = CH();
  if (!p || !C) return {fase: "recibo", estado: "enviado", frase: R.enviado, id, erro: ""};
  if (p.estado === "cancelado") return {fase: "erro", estado: "", frase: "", id, erro: TX.cancelado};   // como o Maquinas.lerPedido
  const e = C.estadoDoPedido(p);
  if (e.sinal === "erro") return {fase: "erro", estado: "", frase: "", id, erro: String(e.erro || TX.naoSaiu)};
  const estado = e.sinal === "entregue" || e.sinal === "lido" ? "entregue" : e.sinal === "fila" || e.sinal === "esperando" ? "na_fila" : "enviado";
  return {fase: "recibo", estado, frase: R[estado], id, erro: ""};
}
// Ao Raikage: o Maquinas.lerPedido do pedido (lp) e o id do pedido (pid). A VPS aceitou: «na fila», com o id da tarefa
function reciboKumo(lp, pid) {
  const R = CASOS.recibo, id = String(pid || "").slice(0, 8);
  if (!pid) return {fase: "enviando", estado: "", frase: R.enviando, id: "", erro: ""};
  if (!lp || lp.fase === "espera" || lp.fase === "anda") return {fase: "recibo", estado: "enviado", frase: R.enviado, id, erro: ""};
  if (lp.fase === "ok") {
    const tarefa = lp.resposta && lp.resposta.id ? lp.resposta.id : "";
    return {fase: "recibo", estado: "na_fila", frase: R.na_fila, id, tarefa, erro: ""};
  }
  return {fase: "erro", estado: "", frase: "", id, erro: String(lp.msg || TX.naoSaiu), semResposta: !!lp.semResposta};
}
// A linha do recibo na folha: «✓ entregue · pedido 1a2b3c4d · 10:42» (ou «· tarefa 1215-…»)
function linhaRecibo(r, hora) {
  if (!r || r.fase === "erro") return r ? r.erro : "";
  if (r.fase === "enviando") return r.frase;
  const marca = r.estado === "entregue" ? "✓ " : r.estado === "na_fila" ? "🕓 " : "";
  return [marca + r.frase, r.tarefa ? TX.tarefa(r.tarefa) : r.id ? TX.pedido(r.id) : "", hora || ""].filter(Boolean).join(" · ");
}

// ---- HTML ---------------------------------------------------------------------------------------------------------------
function rosto(v) {
  if (ROSTO[v]) return `<img class="kg-rosto" src="${ROSTO[v]}" alt="" width="28" height="28" decoding="async">`;
  return `<span class="kg-rosto kg-raio" aria-hidden="true">⚡</span>`;
}
// «VILA Kumogakure (Vila Oculta da Nuvem)», como no Konoha: o «Vila» no rótulo da seção, o nome sem a caixa-alta
const cabVila = v => `<h3 class="kg-h">${esc(TX.vila)} <b class="kg-nome">${esc(VILAS[v].longo)}</b> <small>(${esc(VILAS[v].apelido)})</small></h3>`;
function botaoFalar(k) {
  return `<button type="button" class="ci-bt kg-falar" data-kage-falar="${esc(k.vila)}"${k.pode_falar ? "" : ` disabled title="${esc(k.motivo)}"`}>${esc(rotuloFalar(k.vila))}</button>`;
}
function linhaKageHtml(k) {
  const tt = [k.curto ? `sessão ${k.curto}` : "", k.estado].filter(Boolean).join(" · ");
  return `<p class="kg-linha"${tt ? ` title="${esc(tt)}"` : ""}>${rosto(k.vila)}<span>${esc(linhaKage(k.vila))}</span></p>`;
}
// A seção do Kage no painel de um PC (a aba de cada vila): a vila, a linha do Kage e o botão (apagado com o porquê)
function secaoKage(p, ctx) {
  ctx = ctx || {};
  const info = typeof ctx.kage === "function" ? ctx.kage(p) : null;
  const k = kageDoPc(p, info);
  if (!k) return "";
  return `<section class="cp-sec kg-sec kg-${k.vila}" aria-label="${esc(`${TX.vila} ${VILAS[k.vila].longo}`)}">${cabVila(k.vila)}${linhaKageHtml(k)}`
    + `<div class="kg-bts">${botaoFalar(k)}</div>${k.motivo ? `<p class="cp-nota kg-motivo">${esc(k.motivo)}</p>` : ""}</section>`;
}
// A linha da máquina para o resto do card: o Maquinas.normalizar da linha (null sem máquina)
const maquinaDe = row => { const Mq = MQ(); return row && Mq ? Mq.normalizar(row) : null; };
// O painel da aba Kumo: o cartão (como o dos PCs: o nome, o selo VPS, o estado, a fila, o custo e o visto), a seção do
// Raikage (a vila, a linha do Kage, o Falar e o Conectar) e a Atividade da VPS de sempre
function painelKumo(row, ctx) {
  ctx = ctx || {};
  const agora = ctx.agora || Date.now(), m = maquinaDe(row);
  if (!m || !m.pc) return "";
  // a fila e o custo só com a leitura fresca: a fila de 5 h atrás não aparece como a de agora (15/12, o cético)
  const e = estadoVps(m, agora, ctx.pcsMapa), f = e.fresco ? filaVps(m, agora) : null, c = e.fresco ? custoSemana(m, agora) : null;
  const k = kageKumo(m, e), pc = esc(m.pc);
  const cls = {ok: "", lento: " ci-s-lento", fora: " ci-s-fora", sem: ""}[e.cor] || "";
  const pe = [e.visto ? TX.visto(e.visto) : e.tentado ? TX.tentado(e.tentado) : "", e.fonte ? TX.pelo(e.fonte) : ""].filter(Boolean).join(" · ");
  const card = `<div class="ci ci-${e.cor === "sem" ? "off" : e.cor} kg-kumo" data-pc="${pc}" data-vila="kumo" data-estado="${esc(e.estado)}">`
    + `<div class="ci-cab"><b class="ci-nome" title="${pc}">${esc(VILAS.kumo.curto)}</b><span class="ci-modo m-vps">${esc(TX.vps)}</span></div>`
    + `<div class="ci-l2"><i class="ci-ponto"></i><span class="ci-l2t${cls}">${esc(e.frase)}</span></div>`
    + (f ? `<div class="kg-num">${esc(linhaFila(f))}</div>` : "") + (c ? `<div class="kg-num">${esc(linhaCusto(c))}</div>` : "")
    + (pe ? `<div class="ci-pe"><span class="ci-visto">${esc(pe)}</span></div>` : "") + `</div>`;
  let conectar = "", nota = "";
  if (!e.conectada) {   // a nota diz o porquê do Falar apagado e o que fazer (o link do cartão ou o Konoha)
    if (e.link) {
      conectar = `<a class="ci-bt kg-conectar" href="${esc(e.link)}" target="_blank" rel="noopener" data-kage-conectar="kumo">${esc(CASOS.botoes.conectar)}</a>`;
      nota = `${TX.falarVolta}: ${formatar(TX.conectarLink, {por: e.fonte || "PC"})}.`;
    } else nota = `${TX.falarVolta}: ${TX.conecteNoKonoha}.`;
  }
  const sec = `<section class="cp-sec kg-sec kg-kumo-sec" aria-label="${esc(`${TX.vila} ${VILAS.kumo.longo}`)}">${cabVila("kumo")}${linhaKageHtml(k)}`
    + `<div class="kg-bts">${botaoFalar(k)}${conectar}</div>`
    + (nota ? `<p class="cp-nota kg-conectar-nota">${esc(nota)}</p>` : k.motivo ? `<p class="cp-nota kg-motivo">${esc(k.motivo)}</p>` : "") + `</section>`;
  const atv = `<button type="button" class="cp-ir" data-va-abrir="${pc}"><b aria-hidden="true">☁</b><span>${esc(TX.atividade)}</span><i aria-hidden="true">›</i></button>`;
  return `<div class="cp-cartao">${card}</div>${sec}${atv}`;
}
// A aba da Kumo no controle segmentado (o mesmo botão das abas dos PCs)
function abaKumo(row, escolhida, i, ctx) {
  const m = maquinaDe(row);
  if (!m || !m.pc) return "";
  const e = estadoVps(m, (ctx && ctx.agora) || Date.now(), ctx && ctx.pcsMapa), on = m.pc === escolhida;
  const cor = e.cor === "sem" ? "off" : e.cor;
  return `<button type="button" role="tab" id="cp-aba-${i}" class="cp-aba cp-s-${cor}" aria-selected="${on}" aria-controls="cp-painel" tabindex="${on ? 0 : -1}" data-contas-aba="${esc(m.pc)}">`
    + `<i class="cp-ponto" aria-hidden="true"></i><span class="cp-aba-n">${esc(VILAS.kumo.curto)}</span><span class="cp-aba-m">${esc(TX.vps)}</span></button>`;
}
// A linha da Kumo nas Contas em resumo do Início (toque = a aba dela)
function linhaResumoKumo(row, ctx) {
  const m = maquinaDe(row);
  if (!m || !m.pc) return "";
  const agora = (ctx && ctx.agora) || Date.now(), e = estadoVps(m, agora, ctx && ctx.pcsMapa), f = e.conectada ? filaVps(m, agora) : null;
  const cor = e.cor === "sem" ? "off" : e.cor;
  const info = [e.frase, f ? `${f.rodando} rodando` : ""].filter(Boolean).join(" · ");
  return `<button type="button" class="cp-lin cp-s-${cor}" data-contas-ir="${esc(m.pc)}" aria-label="${esc(`${VILAS.kumo.curto}, ${TX.vps}, ${info}. Abrir a aba da VPS`)}">`
    + `<i class="cp-ponto" aria-hidden="true"></i><span class="cp-lin-t"><b><span class="cp-lin-n">${esc(VILAS.kumo.curto)}</span><span class="ci-modo m-vps">${esc(TX.vps)}</span></b>`
    + `<small>${esc(info)}</small></span><i class="cp-seta" aria-hidden="true">›</i></button>`;
}

// A folha «💬 Falar com o <Kage>». estado: {id, fase: "escrever"|"enviando"|"recibo"|"erro", texto, tipo, quem, curto, rec}
function folha(v, estado) {
  const k = kageDe(v), s = obj(estado) ? estado : {};
  if (!k) return "";
  const t = typeof s.texto === "string" ? s.texto : "", tipo = s.tipo === "tarefa" ? "tarefa" : "recado";
  const escrever = !s.fase || s.fase === "escrever" || s.fase === "erro";
  const ok = conferir(v, t, tipo, s.hora || "00:00");
  const tipos = v !== "kumo" ? "" : `<div class="kg-tipos" role="radiogroup" aria-label="${esc(TX.tipo)}">${["recado", "tarefa"].map(x =>
    `<label class="kg-tipo${x === tipo ? " on" : ""}"><input type="radio" name="kgTipo" value="${x}"${x === tipo ? " checked" : ""}${escrever ? "" : " disabled"}><span>${esc(CASOS.tipos_kumo[x])}</span></label>`).join("")}</div>`;
  const dica = v === "kumo" ? TX.dicaKumo : TX.dica(k.quem, s.curto || "");
  const st = s.fase === "erro" ? `<div class="status err kg-status" id="kgStatus" role="alert">${esc(s.rec ? s.rec.erro : "")}</div>`
    : s.fase === "enviando" || s.fase === "recibo" ? `<div class="status${s.rec && s.rec.estado === "entregue" ? " ok" : ""} kg-status" id="kgStatus" role="status">${s.fase === "enviando" ? `<span class="spin"></span>` : ""}<span id="kgRecibo">${esc(linhaRecibo(s.rec, s.horaEnvio))}</span></div>`
    : `<div class="kg-status" id="kgStatus" aria-live="polite"></div>`;
  const bts = s.fase === "recibo" ? `<button class="op en-nao" data-nf-fechar>Fechar</button>`
    : s.fase === "enviando" ? `<button class="op en-nao" data-nf-fechar>Fechar</button>`
    : `<div class="dupla"><button class="btn sec" data-nf-fechar>${esc(CASOS.botoes.cancelar)}</button><button class="btn" id="kgEnviar" data-kg="${s.fase === "erro" ? "tentar" : "enviar"}"${ok.ok ? "" : " disabled"}>${esc(s.fase === "erro" ? CASOS.botoes.tentar : CASOS.botoes.enviar)}</button></div>`;
  return `<div class="pega"></div><div class="kg-folha" data-kg-folha="${esc(s.id || "")}" data-vila="${esc(v)}">`
    + `<h4 class="en-titulo kg-titulo">${rosto(v)}<span>${esc(rotuloFalar(v))}</span></h4><p class="en-dica">${esc(dica)}</p>${tipos}`
    + `<label class="mq-rot" for="kgTexto">${esc(TX.rotuloTexto)}</label>`
    + `<textarea id="kgTexto" class="pv-rasc kg-texto" rows="6" maxlength="${TEXTO_MAX + 200}" placeholder="${esc(v === "kumo" ? TX.placeholderKumo : TX.placeholder)}"${escrever ? "" : " readonly"}>${esc(t)}</textarea>`
    + `<div class="mq-contador${ok.n > TEXTO_MAX ? " erro" : ""}" id="kgConta" aria-live="polite">${ok.n}/${TEXTO_MAX}</div>${st}${bts}</div>`;
}

const CSS = `
/* 15/12: os Kages das vilas e a Kumogakure (a VPS) no card Contas e IA (kages.js) */
.ci-modo.m-vps{color:#D3C6FF;background:rgba(170,150,255,.18)}
.kg-sec .kg-h{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 6px}
.kg-sec .kg-h .kg-nome{font-size:16px;font-weight:750;text-transform:none;letter-spacing:0;color:var(--ink)}
.kg-sec .kg-h small{font-size:11.5px;font-weight:600;text-transform:none;letter-spacing:0;color:var(--muted)}
.kg-linha{display:flex;align-items:center;gap:10px;margin:0;font-size:15px;font-weight:650;color:var(--ink)}
.kg-linha span{min-width:0;overflow-wrap:anywhere}
.kg-rosto{flex:none;width:28px;height:28px;border-radius:50%;object-fit:cover;background:rgba(255,255,255,.08);box-shadow:0 0 0 1.5px rgba(255,255,255,.18)}
.kg-raio{display:inline-flex;align-items:center;justify-content:center;font-size:16px;line-height:1;background:rgba(170,150,255,.22);box-shadow:0 0 0 1.5px rgba(211,198,255,.45)}
.kg-bts{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.kg-bts .ci-bt{flex:1 1 auto;min-height:44px;font-size:14px;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center;text-decoration:none}
.kg-bts .ci-bt[disabled]{opacity:.55}
.kg-conectar{background:var(--gold);color:var(--navy);box-shadow:none}
.kg-num{font-size:13px;color:var(--ink);line-height:1.35;font-variant-numeric:tabular-nums}
.cp-cartao .kg-kumo .kg-num{font-size:13.5px}
.kg-motivo,.kg-conectar-nota{margin-top:8px}
.kg-folha .kg-titulo{display:flex;align-items:center;gap:10px}
.kg-tipos{display:flex;gap:6px;margin:4px 0 10px;padding:4px;border-radius:14px;background:rgba(3,8,24,.55);border:1px solid var(--stroke)}
.kg-tipo{flex:1 1 0;min-width:0;display:flex;align-items:center;justify-content:center;min-height:44px;padding:0 8px;border-radius:10px;font-size:13.5px;font-weight:600;color:var(--muted);text-align:center;cursor:pointer}
.kg-tipo input{position:absolute;opacity:0;pointer-events:none}
.kg-tipo.on{background:var(--glass-2);color:var(--ink);box-shadow:inset 0 0 0 1px var(--stroke-2)}
.kg-tipo:focus-within{outline:2px solid var(--gold-2);outline-offset:1px}
.kg-texto{width:100%;font-size:16px}
.cp-abas.kg-tres .cp-aba{flex-wrap:wrap;align-content:center;gap:0 5px;padding:4px 6px;line-height:1.2}
.cp-abas.kg-tres .cp-aba-m{flex-basis:100%;text-align:center;font-size:12px}
.kg-status{margin:8px 0}
.kg-status:empty{display:none}
`;

// ---- a tela (só no navegador) --------------------------------------------------------------------------------------------
// op: {doc, folha() (o #folha), fundo() (o #folhaFundo), abrir(html), store, agora(), alvo(vila) (o kageDoPc do PC daquela
// vila, com a central), maquina() (a linha da VPS), enviarPc(alvo, corpo) (o enviarLocal da página: devolve o balão),
// pedirKumo(pc, r) (o cel_pedir da ação maquina/enviar: devolve o id), pedido(id) (a linha da lista de pedidos),
// olhar(id) (relê um pedido), volta(), rede() (há internet?), avisar(msg, erro), tirarBalao(local) (o erro que chegou depois
// e aparece na folha: tira da conversa o balão daquele envio, o local e o pedido do banco)}
let op = null, F = null, nF = 0;
const vivo = f => !!(op && F === f && op.fundo && !op.fundo().classList.contains("hidden") && op.folha().querySelector(`[data-kg-folha="${f.id}"]`));
const lerRascunho = v => {
  try { const r = JSON.parse((op && op.store && op.store.get(CHAVE_RASCUNHO(v))) || "{}"); return obj(r) ? r : {}; } catch (e) { return {}; }
};
const gravarRascunho = (v, r) => {
  try { if (op && op.store) op.store.set(CHAVE_RASCUNHO(v), r && String(r.texto || "").trim() ? JSON.stringify(r) : ""); } catch (e) { /* sem guardar */ }
};
// O rascunho sai no toque do Enviar (a folha reaberta no «enviando…» não traz o texto que já está saindo) e volta no erro,
// mas só se ele não escreveu outro texto depois (15/12, a conferência). Devolve se o rascunho guarda o texto que falhou
function devolverRascunho(f) {
  const c = f.copia;
  f.copia = null;
  if (!c) return true;
  const r = lerRascunho(f.v), agora = typeof r.texto === "string" ? r.texto : "";
  if (agora.trim() && agora !== c.texto) return false;
  gravarRascunho(f.v, c);
  return true;
}
const agoraOp = () => (op && typeof op.agora === "function" ? op.agora() : Date.now());
// A folha só se redesenha enquanto está aberta (vivo); a 1ª pintura é a do abrirFalar. Fechada (o «Fechar», o toque no
// fundo, outra folha por cima), o erro que chega depois vira um aviso e o F zera: nunca reabre por cima de outra folha
// (15/12, o cético: o op.abrir faz o fecharFolha da página, que apagava a folha que estivesse aberta)
function pintar(f, primeira) {
  if (!op) return;
  // o erro depois do toque no Enviar: o texto volta ao rascunho (se ele não escreveu outro na folha reaberta)
  const depois = f.fase === "erro" && !!f.copia, guardou = f.fase === "erro" ? devolverRascunho(f) : true;
  // e o balão daquele envio sai da conversa (o local e o pedido do banco): o erro que chega DEPOIS (a fila que o banco
  // recusa ao drenar, o pedido aceito que vira erro no PC) não deixa dois balões com o «Tentar de novo» da folha. Sem o
  // texto no rascunho (ele escreveu outro), o balão fica: é onde o texto está (15/12, a conferência)
  if (depois && guardou && f.local && typeof op.tirarBalao === "function") { try { op.tirarBalao(f.local); } catch (e) { /* a conversa segue */ } }
  if (F !== f || (!primeira && !vivo(f))) {
    if (F === f) F = null;
    // fechada (ou outra folha do Kage aberta depois): o erro vira aviso; «o rascunho ficou guardado» só quando ficou
    if (f.fase === "erro" && f.rec && f.rec.erro && typeof op.avisar === "function")
      op.avisar(guardou ? TX.fechouComErro(rotuloFalar(f.v), f.rec.erro) : TX.fechouSemRascunho(rotuloFalar(f.v), f.rec.erro, f.texto), true);
    // a folha do mesmo Kage reaberta no «enviando…» e ainda vazia recebe de volta o texto que não saiu (15/12, a 2ª
    // conferência): com o campo vazio na tela, o 1º toque nela gravava o rascunho vazio por cima do devolvido
    if (depois && guardou && F && F !== f && F.v === f.v && F.fase === "escrever" && vivo(F) && !String(F.texto || "").trim()) {
      F.texto = f.texto; F.tipo = f.tipo;
      pintar(F);
    }
    return;
  }
  op.abrir(folha(f.v, {...f, hora: horaSP(Date.now())}));
  const ta = op.folha().querySelector("#kgTexto");
  if (ta && (f.fase === "escrever" || f.fase === "erro")) { try { ta.focus({preventScroll: true}); ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) { /* sem foco */ } }
}
// o andamento sem refazer a folha (o texto continua onde está): só a linha do recibo e a classe
function pintarRecibo(f) {
  if (!vivo(f)) return;
  if (f.fase === "erro" || (f.fase === "recibo" && !op.folha().querySelector("#kgRecibo"))) return pintar(f);
  const el = op.folha().querySelector("#kgRecibo"), st = op.folha().querySelector("#kgStatus");
  if (el) el.textContent = linhaRecibo(f.rec, f.horaEnvio);
  if (st) {
    st.classList.toggle("ok", !!(f.rec && f.rec.estado === "entregue"));
    const spin = st.querySelector(".spin");
    if (spin && f.fase !== "enviando") spin.remove();
  }
}
function abrirFalar(v) {
  if (!op || !kageDe(v)) return;
  let alvo = null;
  if (v === "kumo") {
    const m = maquinaDe(typeof op.maquina === "function" ? op.maquina() : null), e = estadoVps(m, agoraOp(), op.pcsMapa ? op.pcsMapa() : {});
    alvo = kageKumo(m, e);
    alvo.m = m;
  } else alvo = typeof op.alvo === "function" ? op.alvo(v) : null;
  if (!alvo || !alvo.pode_falar) return void (op.avisar && op.avisar((alvo && alvo.motivo) || TX.semCentral(VILAS[v].curto), true));
  const r = lerRascunho(v);
  F = {id: `kg${++nF}`, v, alvo, fase: "escrever", texto: typeof r.texto === "string" ? r.texto : "", tipo: r.tipo === "tarefa" ? "tarefa" : "recado",
    quem: kageDe(v).quem, curto: alvo.curto || "", rec: null};
  pintar(F, true);
}
function lerCaixa(f) {
  const ta = op.folha().querySelector("#kgTexto"), tp = op.folha().querySelector('input[name="kgTipo"]:checked');
  if (ta) f.texto = ta.value;
  if (tp) f.tipo = tp.value === "tarefa" ? "tarefa" : "recado";
}
function contar(f) {
  if (!vivo(f) || (f.fase !== "escrever" && f.fase !== "erro")) return;
  lerCaixa(f);
  gravarRascunho(f.v, {texto: f.texto, tipo: f.tipo});
  const c = conferir(f.v, f.texto, f.tipo, horaSP(Date.now())), el = op.folha().querySelector("#kgConta"), bt = op.folha().querySelector("#kgEnviar");
  if (el) { el.textContent = `${c.n}/${TEXTO_MAX}`; el.classList.toggle("erro", c.n > TEXTO_MAX); }
  if (bt) bt.disabled = !c.ok;
  for (const l of op.folha().querySelectorAll(".kg-tipo")) { const i = l.querySelector("input"); l.classList.toggle("on", !!(i && i.checked)); }
}
async function enviar(f) {
  if (!vivo(f) || f.fase === "enviando" || f.fase === "recibo") return;
  lerCaixa(f);
  f.copia = null;   // o erro de antes do toque (vazio, grande, sem internet) não mexe no rascunho
  // a hora do rótulo e do recibo é a do relógio, a hora em que ele escreveu (o agora() da página é o agoraRede, que sem rede
  // devolve a hora da última leitura boa: serve às contas de frescor, não ao rótulo; 15/12, o cético)
  const hora = horaSP(Date.now()), c = conferir(f.v, f.texto, f.tipo, hora);
  if (!c.ok) { f.fase = "erro"; f.rec = {fase: "erro", erro: c.msg}; return pintar(f); }
  if (typeof op.rede === "function" && !op.rede() && f.v === "kumo") { f.fase = "erro"; f.rec = {fase: "erro", erro: "Sem internet: o pedido não sai do celular agora."}; return pintar(f); }
  f.horaEnvio = hora; f.fase = "enviando"; f.rec = {fase: "enviando", frase: CASOS.recibo.enviando};
  // o rascunho sai já no toque (a cópia volta no erro): a folha reaberta durante o envio vem vazia, e o fim do envio não
  // apaga o texto novo que ele escrever nela (15/12, a conferência)
  f.copia = {texto: f.texto, tipo: f.tipo}; f.local = null;
  gravarRascunho(f.v, null);
  pintar(f);
  const desde = Date.now();
  if (f.v === "kumo") {
    const m = maquinaDe(op.maquina()) || f.alvo.m, r = pedidoKumo(m, f.texto, f.tipo, hora);
    if (!r.ok) { f.fase = "erro"; f.rec = {fase: "erro", erro: r.msg}; return pintar(f); }
    try { f.pid = await op.pedirKumo(m.pc, r); }
    catch (e) { f.fase = "erro"; f.rec = {fase: "erro", erro: `${TX.naoSaiu}: ${(e && e.message) || "erro"}`}; return pintar(f); }
    if (typeof op.volta === "function") op.volta();
    const ler = () => reciboKumo(MQ().lerPedido(op.pedido(f.pid), {agora: Date.now(), desde, m}), f.pid);
    return esperar(f, ler, desde);
  }
  const corpo = rotular(f.v, f.texto, hora);
  let local = null;
  try { local = await op.enviarPc(f.alvo, corpo); }
  catch (e) { f.fase = "erro"; f.rec = {fase: "erro", erro: `${TX.naoSaiu}: ${(e && e.message) || "erro"}`}; return pintar(f); }
  f.local = local;
  // recusado na hora: o erro aparece mesmo com a folha fechada ou com outra do Kage aberta (o kageEnviarPc já tirou o balão)
  if (local && local.sinal === "erro") { f.fase = "erro"; f.rec = reciboPc(local, null); return pintar(f); }
  const ler = () => reciboPc(f.local, f.local && f.local.pedidoId ? op.pedido(f.local.pedidoId) : null);
  return esperar(f, ler, desde);
}
// relê o recibo a cada 5 s, até 2 min (ou o fim: entregue, a tarefa na fila, o erro), enquanto a folha estiver aberta
async function esperar(f, ler, desde) {
  for (;;) {
    if (F !== f) return;
    const r = ler();
    f.rec = r;
    f.fase = r.fase === "erro" ? "erro" : r.fase === "enviando" ? "enviando" : "recibo";
    if (f.fase === "erro") { f.texto = f.texto || ""; return pintar(f); }
    pintarRecibo(f);
    const fim = r.estado === "entregue" || (f.v === "kumo" && r.estado === "na_fila" && r.tarefa);
    if (fim) return;
    if (Date.now() - desde > RECIBO_ATE_MS) {
      const el = vivo(f) && op.folha().querySelector("#kgRecibo");
      if (el) el.textContent = `${linhaRecibo(f.rec, f.horaEnvio)} · ${f.v === "kumo" ? TX.demoraKumo : TX.demora}`;
      return;
    }
    await new Promise(ok => setTimeout(ok, typeof raiz.__kagesReciboMs === "number" ? raiz.__kagesReciboMs : RECIBO_MS));
    if (!vivo(f)) return;   // a folha fechou: o pedido segue, a espera não
    const pid = f.v === "kumo" ? f.pid : f.local && f.local.pedidoId;
    if (pid && typeof op.olhar === "function") { try { await op.olhar(pid); } catch (e) { /* a próxima volta */ } }
  }
}
function ligar(ctx) {
  if (op && op.ouvir) for (const [alvo, ev, fn, c] of op.ouvir) alvo.removeEventListener(ev, fn, c);
  op = Object.assign({}, ctx);
  F = null;
  const doc = op.doc;
  if (!doc) return;
  const clique = e => {
    const t = e.target && e.target.closest ? e.target : null;
    if (!t) return;
    const b = t.closest("[data-kage-falar]");
    if (b) { e.preventDefault(); if (!b.disabled) abrirFalar(b.dataset.kageFalar); return; }
    const k = t.closest("[data-kg]");
    if (k && F && !k.disabled && op.folha().contains(k)) { e.preventDefault(); enviar(F); }
  };
  const digitar = e => { if (F && e.target && (e.target.id === "kgTexto" || e.target.name === "kgTipo")) contar(F); };
  const tecla = e => {
    if (!F || !vivo(F)) return;
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && e.target && e.target.id === "kgTexto") { e.preventDefault(); enviar(F); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); if (typeof op.fechar === "function") op.fechar(); F = null; }
  };
  op.ouvir = [[doc, "click", clique, false], [doc, "input", digitar, false], [doc, "change", digitar, false], [doc, "keydown", tecla, true]];
  for (const [alvo, ev, fn, c] of op.ouvir) alvo.addEventListener(ev, fn, c);
}
const aberta = () => !!(F && vivo(F));

const Kages = {VILAS, CASOS, TX, TEXTO_MAX, TITULO_MAX, FRESCO_MS, ROSTO, CHAVE_RASCUNHO, vila, curto, longo, kageDe, linhaKage, rotuloFalar, formatar,
  estadoVps, filaVps, linhaFila, custoSemana, linhaCusto, kageDoPc, kageKumo, rotular, textoKumo, camposKumo, pedidoKumo,
  conferir, reciboPc, reciboKumo, linhaRecibo, secaoKage, painelKumo, abaKumo, linhaResumoKumo, folha, horaSP, CSS, ligar,
  abrirFalar, aberta, esc};
if (typeof module !== "undefined" && module.exports) module.exports = Kages;
else raiz.Kages = Kages;
})(typeof window !== "undefined" ? window : globalThis);
