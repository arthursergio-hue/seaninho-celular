// Seaninho no celular: o card "⏱ Tarefas rodando" do Início (07/12/2026; pedido do Arthur no Monitor geral, 16h19 e 16h21:
// "tudo que você está rodando, o que está parado, o que está indo... com uma barrinha de progresso", "a atividade que está
// rodando, percentual, estimativa de finalização"). Pela regra "Monitor e celular compatíveis", é o MESMO card da
// Orquestradora do PC (C:\dev\konoha-local, web/tarefas.js e web/tarefas.css; contrato docs/TAREFAS-RODANDO.md, §2 e §7).
// "Não crie, copie":
//   - os grupos (Esperando você > Rodando > Parada > Na fila > Terminadas, a última recolhida), os títulos, os estados em
//     palavras, a ordem dos botões, os ícones em traço e a linha "~38% · termina ~17h40" são os do tarefas.js do Konoha
//     (TITULOS, ESTADOS, ORDEM, I, pintarBarra l.439-477); os casos de como a página escreve são os do
//     tarefas-casos.json de lá (a cópia em celular/casos/, conferida no test_tarefas.cjs);
//   - a lista copia a de execuções do GitHub Actions (ícone de estado com o spinner no que roda, nome, metadados, tempo à
//     direita) e a barra copia a de etapas da Vercel e o progresso por fases do Linear (um segmento por fase, o atual se
//     enchendo; sem base real, o trilho listrado e "sem estimativa", o "sem barra para não inventar" do Ao vivo);
//   - o "Desfazer" de 5 s do "Por que parou?" copia o "Desfazer envio" do Gmail (e o do Para você daqui, pvAvisoDesfazer);
//   - o "Continuar" vai ao Hokage pela caixa dele (mzEnviar, o caminho do cartão de limite), mas como o do Konoha quando
//     não há Herdr (pedidoContinuar do tarefas.js de lá, o cético de 07/12, F2/T3/F8): a tarefa citada no começo e
//     «Continuar só esta sessão (<dono>, no <PC>): … Não acorde as outras sessões.», NUNCA o «continuar» solto (que pela
//     regra do Arthur acorda todas as paradas dos dois PCs); a folha de confirmação é a de lá ("Mandar continuar para
//     trancoso-360? A conta volta às 17h00." e "Vai pelo Hokage, com a referência desta tarefa: ele acorda só esta sessão");
//   - a referência acima da caixa é a citação do "↩ Responder" do chat (Chat.citacao, o citando do Para você).
// Diferenças conscientes do PC (o celular não tem o Herdr nem o Ao vivo passo a passo): tocar no item abre a conversa da
// sessão no app (o abrir(pc, id) da galeria); o "⌄" ao lado do tempo abre o item no lugar (o pedido inteiro, as fases, a
// base do percentual e todos os botões); "Abrir" é a conversa no app; sem "Ao vivo". Nada aqui para, fecha ou apaga sessão.
// Fonte: hoje.painel.tarefas de cada PC (o tarefas_celular.py do agente, que lê o orquestradora-tarefas.json do Konoha).
// Sem o campo (agente antigo ou Konoha sem o arquivo), o card não aparece e o Andamento fica como sempre; com o arquivo
// velho (a Orquestradora do PC fechada), o card diz "parado desde HHhMM" (com o dia, se não é de hoje) e o Andamento
// aparece também; com o card escondido pelo ✕ do Início, o Andamento também volta (escondido(), na linha // tarefas).
// O freio do "Continuar" (3 min) é POR ITEM, como o do servidor do Konoha (um por item a cada 3 min): o pedido de um item
// não segura o dos outros (ele acorda só aquela sessão). O «continuar» solto que a página viu ir ao Hokage (o cartão de
// limite do Início, ou digitado) acorda todas as paradas: esse segura o Continuar de todos os itens por 3 min.
// O estado "espera" (grupo "parada", «esperando outra frente»: o STATUS: precisa que espera outra frente, não o Arthur) tem
// o relógio do Konoha; o "fontes_falhas" do retrato (["herdr"]) vira a nota «O Herdr não respondeu: a lista pode estar
// incompleta» e, sem item, «Não consegui ver as sessões agora» (nunca «Nada rodando agora», T6 do cético de lá).
// As contas e o HTML são puros (testados no Node: test_tarefas.cjs); a tela (pintar, ligar) só no navegador
// (test_web_tarefas.py). Todo texto de fora entra por esc().
(function (raiz) {
"use strict";

const VELHO_S = 15 * 60;            // o retrato sem regravar há mais disso: a Orquestradora daquele PC está fechada
const DESFAZER_MS = 5000, FEITO_MS = 4000, CONTINUAR_MS = 180000;
const GRUPOS = ["voce", "rodando", "parada", "fila", "feita"];
const TITULOS = {voce: () => "Esperando você", rodando: () => "Rodando", parada: n => n > 1 ? "Paradas" : "Parada",
  fila: () => "Na fila", feita: () => "Terminadas na última hora"};
// as chips cabem numa linha só (o F1 do cético do Konoha, contrato §6): o rótulo curto na tela e o longo na dica
const CHIPS = {voce: n => `${n} você`, rodando: n => `${n} rodando`, parada: n => n > 1 ? `${n} paradas` : `${n} parada`,
  fila: n => `${n} na fila`};
const CHIPS_DICA = {voce: n => n > 1 ? `${n} esperam você` : `${n} espera você`, rodando: n => `${n} rodando`,
  parada: n => n > 1 ? `${n} paradas` : `${n} parada`, fila: n => `${n} na fila`};
const ESTADOS = {pergunta: "perguntou uma coisa", permissao: "pediu permissão", rodando: "rodando", limite: "limite da conta",
  login: "login vencido", erro: "erro da API", ociosa: "parou sem terminar", fila: "na fila", feita: "terminou", falhou: "o Workflow falhou",
  espera: "esperando outra frente"};
// a ordem dos botões em cada grupo (a do Konoha sem o "Ao vivo"); os de ACAO aparecem já no item fechado de quem espera ou parou
const ORDEM = {voce: ["abrir", "porque", "perguntar", "prova"], parada: ["continuar", "porque", "abrir", "perguntar", "prova"],
  rodando: ["perguntar", "abrir", "prova"], fila: ["perguntar"], feita: ["prova", "perguntar", "abrir"]};
const ACAO = new Set(["continuar", "abrir", "porque"]);
const ROTULOS = {porque: "Por que parou?", perguntar: "Perguntar ao Hokage", abrir: "Abrir", continuar: "Continuar", prova: "Ver prova"};
const DICAS = {porque: "Mandar ao Hokage a pergunta pronta, com a referência desta tarefa (dá para desfazer por 5 s)",
  perguntar: "Abrir o chat do Hokage com a tarefa citada acima da caixa, sem mandar", abrir: "Abrir a conversa do ninja",
  continuar: "Pedir ao Hokage para continuar só este ninja, com a referência dele (pede confirmação)", prova: "Ver a entrega na tela Entregas"};
const CHAVE_FEITAS = "seaninho.tarefas.feitas";

// os ícones em traço (viewBox 24), os do tarefas.js do Konoha (os do "agora" são os do aovivo.js, pelo campo agora.icone)
const I = {
  ia: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8ZM18.5 16l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7Z",
  render: "M12 3l8 4.5v9L12 21l-8-4.5v-9ZM12 12l8-4.5M12 12 4 7.5M12 12v9",
  comando: "M4 5h16v14H4zM7.5 9.5 10.5 12l-3 2.5M12.5 15h4",
  ler: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12ZM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z",
  arquivo: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6",
  editar: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6",
  fluxo: "M5 5h5v5H5zM14 14h5v5h-5zM10 7.5h2.5a2 2 0 0 1 2 2V14",
  mensagem: "M4 5.5h16v11H10l-4.5 3.5v-3.5H4Z",
  pergunta: "M4 5.5h16v11H10l-4.5 3.5v-3.5H4Z",
  lista: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01",
  espera: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7.5V12l3 2",
  fala: "M4 5.5h16v11H10l-4.5 3.5v-3.5H4ZM8.5 11h.01M12 11h.01M15.5 11h.01",
  lapis: "M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19ZM13.5 7l3.5 3.5",
  voce: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7.5V13M12 16.4h.01",
  parada: "M12 3.5 21.5 20h-19ZM12 10v4.5M12 17.4h.01",
  falhou: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM9.2 9.2l5.6 5.6M14.8 9.2l-5.6 5.6",
  ociosa: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM10 9v6M14 9v6",
  fila: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5l3 2",
  feita: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM8 12.4l2.8 2.8L16.2 9.8",
  continuar: "M7.5 5.5v13l10.5-6.5Z",
  abrir: "M13.5 4H20v6.5M20 4l-9 9M18 14.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h4.5",
  porque: "M4 5.5h16v11H10l-4.5 3.5v-3.5H4ZM10.2 9.2a1.9 1.9 0 1 1 2.6 1.8c-.5.2-.8.6-.8 1.2M12 13.9h.01",
  perguntar: "M9.5 7 4.5 12l5 5M4.5 12H14a5.5 5.5 0 0 1 5.5 5.5V19",
  prova: "M4 5h16v14H4zM4 16l4.5-4.5 3.5 3.5 3-3 5 5M15 9.5h.01",
  toque: "M9 11V5.5a1.5 1.5 0 0 1 3 0V10l4.6.9a2 2 0 0 1 1.6 2.3L17.5 18a3 3 0 0 1-3 2.5h-2.3a3 3 0 0 1-2.4-1.2L6 14.5a1.4 1.4 0 0 1 2.1-1.8Z",
  folha: "M4 20C4 11 10.5 4.5 20 4c0 9.5-6.5 16-15 16.2ZM6.5 17.5C10 13 13 10.5 16.5 8.5",
};

// ---- pequenas ajudas ------------------------------------------------------------------------------------------------
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]));
const umaLinha = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const curto = (s, n = 60) => { const t = umaLinha(s); return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t; };
const obj = v => !!v && typeof v === "object" && !Array.isArray(v);
const arr = v => Array.isArray(v) ? v : [];
const fn = f => typeof f === "function";
const seg = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? (n > 1e11 ? n / 1000 : n) : 0; };
const inteiro = v => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n > 0 ? n : 0; };
const pct = p => Math.max(0, Math.min(100, Math.round(Number(p) * 100)));
const temPct = p => !!p && p.pct !== null && p.pct !== undefined && p.pct !== "" && Number.isFinite(Number(p.pct));
const painelDe = p => (p && p.hoje && obj(p.hoje.painel) && p.hoje.painel) || {};
// "Kpi do dia" e "kpi-do-dia" são o mesmo nome (o chaveNome do Konoha, F5): a linha do dono não repete o nome, e a do
// pedido some quando o nome já é o pedido
const chaveNome = s => umaLinha(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");
const svg = (nome, classe = "trf-svg") => `<svg viewBox="0 0 24 24" class="${classe}" aria-hidden="true"><path d="${I[nome] || I.comando}"/></svg>`;
const SPINNER = `<svg viewBox="0 0 24 24" class="trf-svg" aria-hidden="true"><circle cx="12" cy="12" r="9" opacity=".25"/><path class="gira" d="M12 3a9 9 0 0 1 9 9"/></svg>`;

// "16h19" (a hora local do aparelho; o PC e o celular estão no mesmo fuso)
function hhmm(t) {
  t = seg(t);
  if (!t) return "";
  const d = new Date(t * 1000);
  return `${String(d.getHours()).padStart(2, "0")}h${String(d.getMinutes()).padStart(2, "0")}`;
}
// "18h33" se é de hoje; "05/12 18h33" se não (o cético de 07/12, C8: o retrato de dias atrás dizia só a hora). agora: ms.
function quando(t, agora) {
  t = seg(t);
  if (!t) return "";
  const d = new Date(t * 1000), h = new Date(Number(agora) || Date.now());
  const hoje = d.getFullYear() === h.getFullYear() && d.getMonth() === h.getMonth() && d.getDate() === h.getDate();
  return hoje ? hhmm(t) : `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")} ${hhmm(t)}`;
}
// "agora", "há 40 s", "há 3 min", "há 2 h 05", "há 2 d" (o ha() do tarefas.js do Konoha l.113-123). agora: ms.
function ha(t, agora) {
  t = seg(t);
  if (!t) return "";
  const s = Math.max(0, Math.round((Number(agora) || Date.now()) / 1000 - t));
  if (s < 5) return "agora";
  if (s < 60) return `há ${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  if (h < 24) return r ? `há ${h} h ${String(r).padStart(2, "0")}` : `há ${h} h`;
  return `há ${Math.floor(h / 24)} d`;
}
const grupoDe = it => GRUPOS.includes(it.grupo) ? it.grupo : "rodando";

// ---- juntar os PCs: o retrato de cada um (hoje.painel.tarefas) num só ------------------------------------------------
// ctx: {agora (ms), online(pc), nomePc(pc)}. Devolve {estado: "nenhum" | "parado" | "ativo", itens, contagem, reservadas,
// cortadas, gerado, parados: [{pc, gerado}], semSinal: [{nome, visto}], semHerdr: [pc] (os PCs vivos cujo retrato diz
// fontes_falhas: ["herdr"]: a lista de lá pode estar incompleta), varios}. Cada item ganha _k (a chave única na
// tela: o PC + o id), _pc (o PC da sessão no app) e _rotPc (o PC no selo: o de fora sempre; com dois PCs, todos).
// - "parado": o retrato velho (gerado há mais de 15 min, ou marcado "parado" pelo agente) ou o PC fora do ar;
// - o item do outro PC (r:<PC>:<sid>) sai quando aquele PC publica o próprio retrato (vivo): ele é a fonte.
function juntar(pcs, ctx = {}) {
  const agoraS = (Number(ctx.agora) || Date.now()) / 1000;
  const online = fn(ctx.online) ? ctx.online : () => true;
  const nomePc = fn(ctx.nomePc) ? ctx.nomePc : x => x;
  const lista = (Array.isArray(pcs) ? pcs : Object.values(pcs || {})).filter(p => p && p.pc);
  const pubs = [];
  for (const p of lista) {
    const t = painelDe(p).tarefas;
    if (!obj(t) || t.v !== 1) continue;
    const gerado = seg(t.gerado);
    const parado = t.parado === true || t.ok === false || !online(p.pc) || !gerado || agoraS - gerado > VELHO_S;
    pubs.push({pc: String(p.pc), t, gerado, parado});
  }
  const vazio = {itens: [], contagem: Object.fromEntries(GRUPOS.map(g => [g, 0])), reservadas: 0, cortadas: 0, parados: [], semSinal: [], semHerdr: [], varios: false};
  if (!pubs.length) return {...vazio, estado: "nenhum", gerado: 0};
  const vivos = pubs.filter(x => !x.parado), parados = pubs.filter(x => x.parado).map(x => ({pc: x.pc, gerado: x.gerado}));
  if (!vivos.length) return {...vazio, estado: "parado", parados, gerado: Math.max(...pubs.map(x => x.gerado))};
  const varios = vivos.length > 1;
  const nomes = new Set();
  for (const x of vivos) { nomes.add(x.pc.toLowerCase()); if (typeof x.t.pc === "string" && x.t.pc) nomes.add(x.t.pc.toLowerCase()); }
  const itens = [], vistos = new Set(), semSinal = [], semHerdr = [];
  let reservadas = 0, cortadas = 0;
  for (const x of vivos) {
    reservadas += inteiro(x.t.reservadas);
    cortadas += inteiro(x.t.cortadas);
    if (arr(x.t.fontes_falhas).includes("herdr")) semHerdr.push(x.pc);   // o Herdr de lá não respondeu (T6)
    for (const it of arr(x.t.itens)) {
      if (!obj(it) || typeof it.id !== "string" || !it.id || !GRUPOS.includes(it.grupo)) continue;
      const fora = typeof it.pc === "string" ? it.pc.trim() : "";
      if (fora && nomes.has(fora.toLowerCase())) continue;   // o outro PC publica o próprio retrato
      const k = `${fora ? "r" : x.pc}|${it.id}`;
      if (vistos.has(k)) continue;
      vistos.add(k);
      itens.push({...it, _k: k, _pc: fora || x.pc, _rotPc: fora ? String(nomePc(fora)) : varios ? String(nomePc(x.pc)) : ""});
    }
    const o = x.t.outro_pc;
    if (obj(o) && o.sem_sinal === true && typeof o.nome === "string" && o.nome && !nomes.has(o.nome.toLowerCase())
        && !semSinal.some(s => s.nome === o.nome)) semSinal.push({nome: o.nome, visto: seg(o.visto)});
  }
  // a ordem do contrato: os grupos; no "voce", a mais antiga primeiro; nos outros, a ordem de cada PC (com dois PCs, o que
  // mexeu por último primeiro)
  const t0 = it => seg(it.agora && it.agora.t) || seg(it.desde) || seg(it.inicio);
  itens.sort((a, b) => {
    const ga = GRUPOS.indexOf(a.grupo), gb = GRUPOS.indexOf(b.grupo);
    if (ga !== gb) return ga - gb;
    if (a.grupo === "voce") return (seg(a.desde) || Infinity) - (seg(b.desde) || Infinity);
    return varios ? t0(b) - t0(a) : 0;
  });
  // a contagem: com um PC, a dele (conta também o que passou dos 30 do celular); com dois, a dos itens juntos
  const conta = !varios && obj(vivos[0].t.contagem) ? vivos[0].t.contagem : null;
  const contagem = Object.fromEntries(GRUPOS.map(g => [g, conta ? inteiro(conta[g]) : itens.filter(i => i.grupo === g).length]));
  return {estado: "ativo", itens, contagem, reservadas, cortadas, gerado: Math.max(...vivos.map(x => x.gerado)), parados, semSinal, semHerdr, varios};
}
// O vazio (a lista sem item): «Nada rodando agora»; com o Herdr de um PC fora, não dá para saber: «Não consegui ver as
// sessões agora» (o vazio do tarefas.js do Konoha, T6)
function vazioDe(d) {
  return d && arr(d.semHerdr).length
    ? {titulo: "Não consegui ver os ninjas agora", sub: "o Herdr não respondeu: os ninjas dele não estão nesta lista · tentando de novo"}
    : {titulo: "Nada rodando agora", sub: "as tarefas aparecem aqui quando um ninja ou um Workflow começa"};
}

// ---- o que cada linha diz -------------------------------------------------------------------------------------------
// A barra (pintarBarra do Konoha): "~38% · termina ~17h40" rodando; "73% · parada"; "70% · esperando você"; "sem estimativa".
// Devolve {mostra, tipo: "cheia" | "fases" | "sem", n (0-100 ou null), partes: [{b: "~38%"} | " · termina ~17h40"], texto}.
function barra(it) {
  const g = grupoDe(it), pr = obj(it.progresso) ? it.progresso : null;
  const mostra = !!pr && g !== "fila" && g !== "feita" && (temPct(pr) || g === "rodando");
  if (!mostra) return {mostra: false, tipo: "", n: null, partes: [], texto: "", fases: []};
  const n = temPct(pr) ? pct(pr.pct) : null;
  const fases = n !== null && arr(pr.fases).length > 1 ? arr(pr.fases).slice(0, 12).filter(obj) : [];
  const tipo = n === null ? "sem" : fases.length > 1 ? "fases" : "cheia";
  const partes = [];
  if (n === null) partes.push("sem estimativa");
  else if (g === "rodando") {
    const fim = umaLinha(pr.fim_txt);
    partes.push({b: `~${n}%`});
    if (/^terminando/i.test(fim) || (!fim && n >= 95)) partes.push(" · terminando");
    else if (fim) partes.push(` · termina ${fim}`);
  } else partes.push({b: `${n}%`}, g === "voce" ? " · esperando você" : " · parada");
  return {mostra, tipo, n, partes, fases, texto: partes.map(p => typeof p === "string" ? p : p.b).join("")};
}
// O resumo do estado na linha de metadados (metaDe do Konoha)
function metaDe(it) {
  const pr = obj(it.progresso) ? it.progresso : null;
  return {
    voce: ESTADOS[it.estado] || "espera você",
    rodando: [it.tipo === "workflow" ? "Workflow" : "", umaLinha(pr && pr.texto)].filter(Boolean).join(" · ") || "rodando",
    parada: umaLinha(it.motivo) || ESTADOS[it.estado] || "parada",
    fila: umaLinha(it.motivo) || "com o Hokage · ainda sem ninja",
    feita: umaLinha(it.motivo) || (it.desde ? `terminou às ${hhmm(it.desde)}` : "terminou"),
  }[grupoDe(it)] || ESTADOS[it.estado] || "";
}
function iconeDe(it) {
  const g = grupoDe(it);
  if (g === "rodando") return "gira";
  if (g === "voce" || g === "fila" || g === "feita") return g;
  // a que espera outra frente leva o relógio (o iconeDe do Konoha), não o ⚠ da parada
  return it.estado === "falhou" ? "falhou" : it.estado === "ociosa" ? "ociosa" : it.estado === "espera" ? "fila" : "parada";
}
// O tempo à direita: rodando conta do começo; espera e parada, de quando parou; fila, a hora do pedido. A dica leva o dia
// quando não é de hoje («começou às 05/12 18h33»: o hhmm do Konoha, F4). agora: ms.
function tempoDe(it, agora) {
  const g = grupoDe(it);
  if (g === "fila") return {t: 0, texto: (it.pedido && umaLinha(it.pedido.hora)) || hhmm(it.desde || it.inicio), dica: "hora do pedido"};
  const t = g === "rodando" ? seg(it.inicio) || seg(it.desde) : seg(it.desde) || seg(it.inicio), q = quando(t, agora);
  return {t, dica: !t ? "" : g === "rodando" ? `começou às ${q}` : g === "feita" ? `terminou às ${q}` : `desde ${q}`};
}
// O dono na linha de metadados: não repete o nome («Kpi do dia» / «kpi-do-dia») e some na fila (o meta já diz «com o
// Hokage»): o vestir do Konoha, F5
function donoDe(it) {
  const d = umaLinha(it.dono);
  return d && grupoDe(it) !== "fila" && chaveNome(d) !== chaveNome(it.nome) ? d : "";
}
// A linha do pedido: some na fila e quando o nome já É o pedido (o item sem descrição de Workflow ganha o nome pelo
// pedido); então a hora do pedido vai na dica do nome e o pedido inteiro aparece no item aberto (o vestir do Konoha)
function pedidoDe(it) {
  const pd = obj(it.pedido) && umaLinha(it.pedido.texto) && grupoDe(it) !== "fila" ? it.pedido : null;
  const kn = chaveNome(it.nome);
  const doNome = !!pd && kn.length >= 8 && chaveNome(pd.texto).startsWith(kn);
  return {linha: doNome ? null : pd, dicaNome: doNome ? `Seu pedido${pd.hora ? " · " + umaLinha(pd.hora) : ""}: «${umaLinha(pd.texto)}»` : ""};
}
// A linha de agora: quem espera você mostra a pergunta; os outros, o último passo ("há N" só no que roda)
function agoraDe(it) {
  const g = grupoDe(it);
  if (g === "fila") return null;
  if (g === "voce" && umaLinha(it.motivo)) return {icone: "mensagem", texto: `«${umaLinha(it.motivo)}»`, t: 0};
  if (obj(it.agora) && umaLinha(it.agora.texto)) {
    const icone = typeof it.agora.icone === "string" && I[it.agora.icone] ? it.agora.icone : "comando";
    return {icone, texto: (g === "rodando" ? "" : "Último passo: ") + umaLinha(it.agora.texto), t: g === "rodando" ? seg(it.agora.t) : 0};
  }
  return null;
}

// ---- a sessão do item no app ----------------------------------------------------------------------------------------
// A sessão pela id inteira (sem diferença de maiúsculas) ou pelo começo único de 8+ letras, no PC dela (o sessaoDaFrente
// do andamento.js). sessoes: o todasSessoes() da página.
function acharSessao(sessoes, pc, sid) {
  sid = String(sid || "").toLowerCase();
  if (!sid) return null;
  const p = String(pc || "").toLowerCase();
  const ss = arr(sessoes).filter(s => obj(s) && s.id && (!p || String(s.pc || "").toLowerCase() === p));
  const exata = ss.find(s => String(s.id).toLowerCase() === sid);
  if (exata || sid.length < 8) return exata || null;
  const c = ss.filter(s => { const id = String(s.id).toLowerCase(); return id.startsWith(sid.slice(0, 8)) && (id.length < sid.length ? sid.startsWith(id) : id.startsWith(sid)); });
  return c.length === 1 ? c[0] : null;
}

// ---- os botões -------------------------------------------------------------------------------------------------------
// Só os que o PC mandou em `botoes`, no que o celular faz: "Abrir" (e o "Ao vivo" do PC) é a conversa no app, e só com a
// sessão na lista do celular; "Continuar" só no limite ou no login; "Ver prova" só com a entrega na tela Entregas.
// ctx: {sessao(it) -> {pc, id} | null, temEntrega(id) -> bool}. Devolve [{acao, rotulo, dica, forte, extra}].
function botoesDe(it, ctx = {}) {
  const g = grupoDe(it), quer = new Set(arr(it.botoes));
  const tem = {
    abrir: (quer.has("abrir") || quer.has("aovivo")) && !!(fn(ctx.sessao) && ctx.sessao(it)),
    porque: quer.has("porque") && (g === "voce" || g === "parada"),
    perguntar: quer.has("perguntar"),
    continuar: quer.has("continuar") && (it.estado === "limite" || it.estado === "login"),
    prova: quer.has("prova") && obj(it.entrega) && !!it.entrega.id && fn(ctx.temEntrega) && !!ctx.temEntrega(String(it.entrega.id)),
  };
  const ordem = (ORDEM[g] || []).filter(b => tem[b]);
  const forte = g === "voce" && ordem.includes("abrir") ? "abrir" : g === "parada" && ordem.includes("continuar") ? "continuar" : "";
  return ordem.map(b => ({acao: b, rotulo: ROTULOS[b], dica: DICAS[b], forte: b === forte, extra: !ACAO.has(b)}));
}

// ---- o Continuar: SÓ esta sessão, pelo Hokage, com a referência do item ---------------------------------------------------
// O PC da sessão: o do retrato (o _pc do juntar) ou o do item (o r:<PC>:…)
const pcDe = it => umaLinha(it._pc || it.pc);
const quemDe = it => umaLinha(it.dono) || umaLinha(it.nome) || "a sessão";
// «Continuar só esta sessão (<dono>, no <PC>)»: o começo do pedido, que também acha o pedido já mandado (o freio sem o
// que o aparelho guarda)
const marcaContinuar = it => `Continuar só esta sessão (${quemDe(it)}${pcDe(it) ? `, no ${pcDe(it)}` : ""})`;
// o pedidoContinuar do Konoha (o caminho "via: hokage"), com o PC sempre: do celular, o Hokage pode estar no outro PC
const pedidoContinuar = it => `${marcaContinuar(it)}: ela parou pelo ${it.estado === "login" ? "login" : "limite"} da conta. `
  + "Retome de onde ela parou, sem refazer o que já ficou pronto. Não acorde as outras sessões.";
// A chave do freio de um item: o PC e a sessão (o sid; sem ele, a id), como a do servidor do Konoha (sid ou id): o item do
// outro PC (r:<PC>:…) e o mesmo item publicado pelo próprio PC (s:…) seguram o mesmo freio
const chaveFreio = it => `${pcDe(it).toLowerCase()}|${String(it.sid || it.id || "").toLowerCase()}`;

// ---- a referência (a citação do chat) e a pergunta pronta --------------------------------------------------------------
// As linhas do contexto (o linhasDoItem do Konoha): "dono · estado · desde HHhMM · NN%", o motivo, o pedido e o último passo
function linhasDe(it) {
  const pr = obj(it.progresso) ? it.progresso : null, L = [];
  L.push([umaLinha(it.dono), it._rotPc || it.pc || "", ESTADOS[it.estado] || it.grupo, it.desde ? `desde ${hhmm(it.desde)}` : "",
    temPct(pr) ? `${pct(pr.pct)}%` : ""].filter(Boolean).join(" · "));
  if (umaLinha(it.motivo)) L.push(umaLinha(it.motivo));
  if (obj(it.pedido) && umaLinha(it.pedido.texto)) L.push(`Pedido${it.pedido.hora ? " " + it.pedido.hora : ""}: «${curto(it.pedido.texto, 120)}»`);
  if (obj(it.agora) && umaLinha(it.agora.texto)) L.push(`Último passo: ${umaLinha(it.agora.texto)}`);
  return L.filter(Boolean);
}
function chatJs() {
  if (raiz.Chat && fn(raiz.Chat.citacao)) return raiz.Chat;
  if (typeof module !== "undefined" && module.exports && typeof require === "function") {
    try { return require("./chat.js"); } catch (e) { return null; }
  }
  return null;
}
// A citação na frente da mensagem, no formato do "↩ Responder" do chat (uma linha só: o Hokage lê sem ambiguidade)
function citacaoDe(it, agora) {
  const C = chatJs(), t = seg(it.desde) || seg(it.inicio) || (Number(agora) || Date.now()) / 1000;
  const d = new Date(t * 1000), hora = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  const nome = `Tarefa · ${curto(it.nome, 60) || "sem nome"}`, texto = linhasDe(it).join(" · ");
  if (C) return C.citacao({nome, hora, texto});
  return `↩ Respondendo a (${nome.replace(/[,()]/g, " ").trim()}, ${hora}): "${curto(texto.replace(/"/g, "'"), 200) || "mensagem"}"`;
}
const perguntaDe = it => `Por que a tarefa «${curto(it.nome, 80)}» parou? ` + (grupoDe(it) === "voce" ? "O que ela espera de mim?" : "O que falta para ela seguir?");
function mensagemPorQue(it, agora) {
  const C = chatJs(), cita = citacaoDe(it, agora);
  return C ? C.comCitacao(cita, perguntaDe(it)) : `${cita} — ${perguntaDe(it)}`;
}
// O Continuar ao Hokage: a tarefa citada no começo (o ↩ do chat, como o "Por que parou?") e o pedido de continuar SÓ esta
// sessão. Começa pelo "↩", nunca por "continuar": não é o «continuar» solto (nem para o Hokage, nem para o freio de todos)
function mensagemContinuar(it, agora) {
  const C = chatJs(), cita = citacaoDe(it, agora);
  return C ? C.comCitacao(cita, pedidoContinuar(it)) : `${cita} — ${pedidoContinuar(it)}`;
}

// ---- o HTML ----------------------------------------------------------------------------------------------------------
// st: {aberto (a _k aberta), pendentes (Set das _k no Desfazer), saindo (Set), feitos ({_k: {acao, texto}}), continuou
// (o «continuar» solto foi ao Hokage há menos de 3 min: ele acorda todas as paradas, o Continuar de TODOS fica "Mandado
// ✓"), freados (Set das _k cujo pedido de continuar saiu há menos de 3 min: só o Continuar daquele item)}
function htmlBotoes(it, bts, st = {}) {
  const k = it._k || it.id, feito = st.feitos && st.feitos[k];
  return bts.map(b => {
    let rot = b.rotulo, desl = false, dica = b.dica, cls = "trf-b" + (b.forte ? " forte" : "") + (b.extra ? " extra" : "");
    if (feito && feito.acao === b.acao) { rot = feito.texto; desl = true; }
    else if (b.acao === "continuar" && st.continuou) { rot = "Mandado ✓"; desl = true; dica = "O «continuar» já foi ao Hokage há pouco: ele acorda todas as paradas"; }
    else if (b.acao === "continuar" && st.freados && st.freados.has(k)) { rot = "Mandado ✓"; desl = true; dica = "O pedido de continuar este ninja já foi ao Hokage há pouco"; }
    else if (b.acao === "porque" && st.pendentes && st.pendentes.has(k)) {
      if (st.saindo && st.saindo.has(k)) { rot = "Mandando…"; desl = true; } else { rot = "Desfazer"; cls += " desfazer"; }
    }
    return `<button type="button" class="${cls}" data-trf-b="${esc(b.acao)}" data-trf-k="${esc(k)}" title="${esc(dica)}"${desl ? " disabled" : ""}>`
      + `<span>${svg(b.acao)}${esc(rot)}</span></button>`;
  }).join("");
}
// personagens 08/12 (docs/PERSONAGENS.md do konoha-local, §4 e §7): o personagem do item de sessão, SÓ PARA LER (a
// pergunta ao Hokage, o «Continuar» e a citação continuam com o nome de verdade). A sessão aberta que a página diz ser a
// central: o Naruto Hokage; o que o PC mandou no item (personagem e rótulo); a sessão aberta (ctx.personagemDe); sem
// nada, a reserva pelo sid. A pessoal (a página não dá personagem a ela): nenhum.
function pers() {
  if (raiz.Personagens && fn(raiz.Personagens.daSessao)) return raiz.Personagens;
  if (typeof module !== "undefined" && module.exports && typeof require === "function") {
    try { return require("./personagens.js"); } catch (e) { /* sem o personagens.js: o nome de sempre */ }
  }
  return null;
}
function personagemDoItem(it, ctx = {}) {
  const P = pers();
  if (!P || !obj(it) || (it.tipo && it.tipo !== "sessao")) return null;
  try {
    const s = fn(ctx.sessao) ? ctx.sessao(it) : null;
    const daPagina = s && fn(ctx.personagemDe) ? ctx.personagemDe(s) : undefined;
    if (s && fn(ctx.personagemDe) && !daPagina) return null;            // a página não dá personagem (a pessoal)
    if (daPagina && daPagina.central) return daPagina;
    if (P.valido(it.personagem)) return P.daSessao({id: it.sid || it.id, personagem: it.personagem, rotulo: it.rotulo, assunto: it.assunto, titulo: it.nome}, {});
    if (daPagina) return daPagina;
    return it.sid ? P.daSessao({id: it.sid, titulo: it.nome}, {}) : null;
  } catch (e) { return null; }
}
// O item (o que vai dentro do <div class="trf-i">). ctx: {agora (ms), sessao(it), temEntrega(id), personagemDe(s)?}; st: o
// estado da tela.
function htmlItem(it, ctx = {}, st = {}) {
  const k = it._k || it.id, g = grupoDe(it), agora = Number(ctx.agora) || Date.now();
  const q = personagemDoItem(it, ctx), P = q ? pers() : null;   // personagens 08/12
  // 18/12 (o contrato dos nomes, «grande Kankuro, menor 360 altos»): com personagem, o nome dele grande e, menor ao lado, o
  // que a tarefa faz (o nome do item; sem ele, o assunto da ninja); sem personagem, o nome do item como antes
  const tarefa = umaLinha(it.nome), pNome = q ? umaLinha(q.nome) : "";
  const aberto = st.aberto === k, nome = pNome || (q && umaLinha(q.rotulo)) || tarefa || "Tarefa";
  // (o nome técnico, sem espaço, como «trancoso-vistas», vai em palavras: o humanizar do personagens.js, «Trancoso vistas»)
  const tarefaVer = tarefa && !/\s/.test(tarefa) && P && fn(P.humanizar) ? P.humanizar(tarefa) : tarefa;
  const assunto = pNome ? ((tarefaVer && tarefaVer.toLowerCase() !== pNome.toLowerCase() ? tarefaVer : "") || umaLinha(q.assunto)) : "";
  // 09/12 (pedido do Arthur às 08h30, «aparecer foto aqui dos ninjas»): a foto do ninja da sessão à esquerda, 32 px, com o
  // anel na cor do estado e o ícone de estado como selo no canto (igual à Orquestradora: KonohaNaruto.avatar + tarefas.css)
  const retrato = q && P ? P.retratoHtml(q, {lado: 32, classe: "trf-pn", trabalhando: g === "rodando"}) : "";
  const ic = iconeDe(it), tm = tempoDe(it, agora), ag = agoraDe(it), br = barra(it), ped = pedidoDe(it);
  // 18/12: com o personagem, o dono (o nome técnico da ninja) não aparece: quem é já está no nome grande e no rosto
  const meta = metaDe(it), dono = pNome ? "" : donoDe(it), pcRot = umaLinha(it._rotPc);
  let h = (retrato ? `<span class="trf-av">${retrato}</span>` : "")
    + `<span class="trf-ic" data-ic="${ic}">${ic === "gira" ? SPINNER : svg(ic)}</span>`
    + `<span class="trf-nome"${ped.dicaNome ? ` title="${esc(ped.dicaNome)}"` : ""}>${esc(nome)}${assunto ? `<span class="trf-ass"> ${esc(assunto)}</span>` : ""}</span>`
    + `<span class="trf-meta">${pcRot ? `<span class="trf-pc">${esc(pcRot)}</span>` : ""}${dono ? `<span class="dono">${esc(dono)}</span>${meta ? " · " : ""}` : ""}${esc(meta)}</span>`;
  if (ag) h += `<span class="trf-agora"><i>${svg(ag.icone)}</i><span class="trf-agora-t">${esc(ag.texto)}</span>`
    + (ag.t ? `<em data-trf-t="${ag.t}" data-trf-modo="agora">· ${esc(ha(ag.t, agora))}</em>` : "") + `</span>`;
  if (br.mostra) {
    let trilho;
    if (br.tipo === "cheia") trilho = `<u data-trf-p style="--p:${br.n}%"></u>`;
    else if (br.tipo === "fases") trilho = br.fases.map(f => {
      const s = f.estado === "ok" ? "ok" : f.estado === "vai" ? "vai" : "";
      const p = s === "vai" ? (Number.isFinite(Number(f.pct)) ? pct(f.pct) : 30) : null;
      return `<b class="${s}"${p !== null ? ` data-trf-p style="--p:${p}%"` : ""} title="${esc(umaLinha(f.titulo) + (s === "ok" ? " · feita" : s === "vai" ? " · agora" : ""))}"></b>`;
    }).join("");
    else trilho = "";
    const voz = br.n === null ? `aria-valuetext="sem estimativa"` : `aria-valuenow="${br.n}" aria-valuetext="${br.n}%"`;
    h += `<span class="trf-barra"><span class="trf-trilho ${br.tipo}" role="progressbar" aria-valuemin="0" aria-valuemax="100" ${voz}>${trilho}</span>`
      + `<span class="trf-pct${br.n === null ? " sem" : ""}">${br.partes.map(p => typeof p === "string" ? esc(p) : `<b>${esc(p.b)}</b>`).join("")}</span></span>`;
  }
  const pd = ped.linha;
  if (pd) h += `<span class="trf-ped"><b>Seu pedido${pd.hora ? " · " + esc(umaLinha(pd.hora)) : ""}</b> «${esc(umaLinha(pd.texto))}»</span>`;
  const voz = [nome + (assunto ? ` (${assunto})` : ""), TITULOS[g](1).toLowerCase(), pcRot, dono, br.n !== null ? `${br.n}%` + (umaLinha(it.progresso && it.progresso.fim_txt) ? `, ${umaLinha(it.progresso.fim_txt)}` : "") : br.mostra ? "sem estimativa" : ""]
    .filter(Boolean).join(", ");
  const temSessao = !!(fn(ctx.sessao) && ctx.sessao(it));
  const toque = `<button type="button" class="trf-toque" data-trf-item="${esc(k)}" aria-label="${esc(voz)}" aria-description="${temSessao ? "Toque para abrir a conversa" : "Toque para ver os detalhes"}">${h}</button>`;
  const tempo = tm.t ? `<span class="trf-t" data-trf-t="${tm.t}" data-trf-modo="ha">${esc(ha(tm.t, agora))}</span>` : `<span class="trf-t">${esc(tm.texto || "")}</span>`;
  const det = `<button type="button" class="trf-det" data-trf-det="${esc(k)}" aria-expanded="${aberto}" aria-label="${aberto ? "Fechar" : "Ver"} os detalhes de ${esc(nome)}"${tm.dica ? ` title="${esc(tm.dica)}"` : ""}>${tempo}<i class="trf-chev" aria-hidden="true"></i></button>`;
  const bts = botoesDe(it, ctx);
  const abre = aberto ? htmlAberto(it, ctx, temSessao) : "";
  const bt = bts.length ? `<div class="trf-bt">${htmlBotoes(it, bts, st)}</div>` : "";
  return toque + det + abre + bt;
}
// O item aberto no lugar: o pedido inteiro, a pergunta, as fases, a base do percentual e de onde é
function htmlAberto(it, ctx, temSessao) {
  const g = grupoDe(it), pr = obj(it.progresso) ? it.progresso : null, L = [];
  if (obj(it.pedido) && umaLinha(it.pedido.texto))
    L.push(`<p class="trf-abre-ped"><b>Seu pedido${it.pedido.hora ? " · " + esc(umaLinha(it.pedido.hora)) : ""}</b> «${esc(umaLinha(it.pedido.texto))}»</p>`);
  if (g === "voce" && umaLinha(it.motivo)) L.push(`<p class="trf-abre-motivo">${esc(umaLinha(it.motivo))}</p>`);
  if (pr && arr(pr.fases).length > 1)
    L.push(`<p class="trf-abre-fases">${arr(pr.fases).slice(0, 12).filter(obj).map(f => `<span class="${f.estado === "ok" ? "ok" : f.estado === "vai" ? "vai" : ""}">${esc(umaLinha(f.titulo))}${f.estado === "ok" ? " ✓" : f.estado === "vai" ? " (agora)" : ""}</span>`).join(" → ")}</p>`);
  if (pr && umaLinha(pr.texto) && temPct(pr)) L.push(`<p class="trf-abre-nota">Base do percentual: ${esc(umaLinha(pr.texto))}</p>`);
  else if (pr && g === "rodando") L.push(`<p class="trf-abre-nota">Sem base real para o percentual${umaLinha(pr.texto) ? ` (${esc(umaLinha(pr.texto))})` : ""}: sem estimativa.</p>`);
  const tm = tempoDe(it, ctx && ctx.agora), onde = [tm.dica ? esc(tm.dica.charAt(0).toUpperCase() + tm.dica.slice(1)) : "", it._rotPc ? `no ${esc(umaLinha(it._rotPc))}` : ""].filter(Boolean).join(" · ");
  if (onde) L.push(`<p class="trf-abre-nota">${onde}</p>`);
  if (!temSessao) L.push(`<p class="trf-abre-nota">${g === "fila" ? "Ainda sem ninja: o pedido está com o Hokage."
    : it.tipo === "workflow" ? "Workflow de uma conversa que o celular não lista (a do VS Code): pergunte ao Hokage."
    : "O ninja não está na lista do celular agora: pergunte ao Hokage."}</p>`);
  return `<div class="trf-abre">${L.join("")}</div>`;
}
// As linhas de baixo da lista: o Herdr que não respondeu (a lista pode estar incompleta, T6), a nota do PC sem sinal (ou
// parado), as reservadas e as que não couberam (a ordem do pintarOutroPc do Konoha: o Herdr primeiro)
function htmlNotas(d, ctx = {}) {
  const nomePc = fn(ctx.nomePc) ? ctx.nomePc : x => x, L = [], ag = ctx.agora;
  for (const pc of arr(d.semHerdr)) L.push(`<p class="trf-nota herdr">${svg("espera")}<span>${d.varios ? `O Herdr do ${esc(nomePc(pc))}` : "O Herdr"} não respondeu: a lista pode estar incompleta · tentando de novo</span></p>`);
  for (const p of arr(d.parados)) L.push(`<p class="trf-nota">${svg("espera")}<span>${esc(nomePc(p.pc))} parado desde ${esc(quando(p.gerado, ag) || "há pouco")} · os itens de lá voltam quando a Orquestradora de lá abrir</span></p>`);
  for (const o of arr(d.semSinal)) L.push(`<p class="trf-nota">${svg("espera")}<span>${esc(nomePc(o.nome))} sem sinal${o.visto ? ` desde ${esc(quando(o.visto, ag))}` : ""} · os itens de lá voltam quando ele aparecer</span></p>`);
  if (d.reservadas) L.push(`<p class="trf-res">${d.reservadas > 1 ? `+${d.reservadas} reservadas · pastas pessoais, só a contagem` : "+1 reservada · pasta pessoal, só a contagem"}</p>`);
  if (d.cortadas) L.push(`<p class="trf-res">+${d.cortadas} ${d.cortadas > 1 ? "tarefas não couberam" : "tarefa não coube"} no celular · veja no PC</p>`);
  return L.join("");
}
function htmlChips(d) {
  const c = obj(d.contagem) ? d.contagem : {};
  return ["voce", "rodando", "parada", "fila"].map(g => {
    const n = inteiro(c[g]);
    if (!n) return "";
    const t = CHIPS[g](n), i = t.indexOf(" ");
    return `<span class="trf-chip${g === "voce" ? " voce" : ""}" title="${esc(CHIPS_DICA[g](n))}"><b>${esc(t.slice(0, i))}</b>${esc(t.slice(i))}</span>`;
  }).join("");
}
// O retrato velho: o card encolhe numa nota (o Andamento de sempre aparece logo abaixo)
function htmlParado(d, ctx = {}) {
  const nomePc = fn(ctx.nomePc) ? ctx.nomePc : x => x, ps = arr(d.parados);
  const quem = ps.length === 1 ? `do ${esc(nomePc(ps[0].pc))}` : "dos PCs";
  return `<div class="trf-parado">${svg("ociosa")}<div><b>Parado${d.gerado ? ` desde ${esc(quando(d.gerado, ctx.agora))}` : ""}</b>`
    + `<span>A Orquestradora ${quem} não está atualizando as tarefas. Elas voltam quando ela abrir no PC; enquanto isso, o Andamento logo abaixo mostra o que o celular vê.</span></div></div>`;
}
// A casca do card: o título (com o selo), as chips, a lista com os 5 grupos, o vazio, as notas e o rodapé
function htmlCasca() {
  const grupos = GRUPOS.map(g => g === "feita"
    ? `<div class="trf-g" data-g="feita" role="group" aria-labelledby="trf-g-feita" hidden><button type="button" class="trf-mais" id="trf-g-feita" data-trf-feitas aria-expanded="false"><span class="trf-mais-t"></span><span class="trf-mais-v">ver</span></button><div class="trf-gl" hidden></div></div>`
    : `<div class="trf-g" data-g="${g}" role="group" aria-labelledby="trf-g-${g}" hidden><div class="trf-gt${g === "voce" ? " voce" : ""}" id="trf-g-${g}"><span class="trf-gt-t">${esc(TITULOS[g](1))}</span><span class="n"></span></div><div class="trf-gl"></div></div>`).join("");
  return `<section class="bloco trf" aria-label="Tarefas rodando"><h3 id="trf-titulo"><span class="trf-h-t">⏱ Tarefas rodando</span><span class="trf-vivo" data-e="vivo">ao vivo</span></h3>`
    + `<div class="trf-conta" aria-live="polite"></div>`
    + `<div class="trf-lista" role="list" aria-labelledby="trf-titulo">${grupos}`
    + `<div class="trf-vazio" hidden><span class="trf-vazio-ic">${svg("folha")}</span><div><b>${esc(vazioDe(null).titulo)}</b><span>${esc(vazioDe(null).sub)}</span></div></div>`
    + `<div class="trf-paradobox" hidden></div></div><div class="trf-notas"></div>`
    + `<div class="trf-rodape"><span class="trf-dica">${svg("toque")}<span>toque num item para abrir a conversa</span></span><span class="trf-lido" data-trf-modo="lido"></span></div></section>`;
}
// ==== a tela (só no navegador) =========================================================================================
const T = {op: null, el: null, d: null, ctx: null, mapa: new Map(), itens: new Map(), aberto: "", feitas: false,
  pendentes: new Map(), saindo: new Set(), feitos: {}, primeira: true, desvio: 0, relogio: 0,
  continuados: {}, freioTid: 0, obs: null, obsEl: null};
// {chaveFreio: ms} dos pedidos de continuar que saíram daqui, por item (o freio sobrevive ao recarregar). O valor antigo
// (um número só: o «continuar» solto de antes) não é um mapa e fica de fora (o op.continuadoHa ainda o vê no banco).
const CHAVE_CONTINUAR = "seaninho.tarefas.continuar";
const MAX_CONTINUADOS = 60;
function lerContinuados(store) {
  let o = null;
  try { const v = store && store.get(CHAVE_CONTINUAR); o = v ? JSON.parse(v) : null; } catch (e) { o = null; }
  const agora = Date.now(), r = {};
  if (obj(o)) for (const [c, t] of Object.entries(o).slice(-MAX_CONTINUADOS)) {
    const n = Number(t);
    if (n > 0 && n <= agora + 60000 && agora - n < CONTINUAR_MS) r[c] = n;
  }
  return r;
}
function guardarContinuados() {
  const agora = Date.now();
  for (const [c, t] of Object.entries(T.continuados)) if (!(agora - t < CONTINUAR_MS)) delete T.continuados[c];
  try { if (T.op && T.op.store) T.op.store.set(CHAVE_CONTINUAR, Object.keys(T.continuados).length ? JSON.stringify(T.continuados) : ""); } catch (e) { /* sem armazenamento: fica na memória */ }
  agendarFimFreio();
}
// o fim do freio mais próximo: o Continuar daquele item volta a valer sem esperar a rede
function agendarFimFreio() {
  clearTimeout(T.freioTid);
  const resta = Object.values(T.continuados).map(t => CONTINUAR_MS - (Date.now() - t)).filter(ms => ms > 0);
  if (resta.length) T.freioTid = setTimeout(() => { guardarContinuados(); repintar(); }, Math.min(...resta) + 50);
}
// Há quantos s a página viu ir ao Hokage uma mensagem que passa no teste (op.continuadoHa: o balão daqui e o pedido do
// banco; sem teste, o «continuar» solto). Infinity: nenhuma.
function haHokage(teste) {
  const hk = T.op && fn(T.op.hokage) ? T.op.hokage() : null;
  if (!hk || !fn(T.op.continuadoHa)) return Infinity;
  try { const s = Number(teste ? T.op.continuadoHa(hk.pc, hk.id, teste) : T.op.continuadoHa(hk.pc, hk.id)); return s >= 0 ? s : Infinity; } catch (e) { return Infinity; }
}
// O freio de todos (o cético de 07/12, C8): o «continuar» solto que a página viu ir ao Hokage (o cartão de limite do
// Início, ou digitado) acorda TODAS as paradas; o Continuar de um item, em menos de 3 min, só repetiria. Os ms que faltam.
const freioGeralMs = () => Math.max(0, CONTINUAR_MS - haHokage(null) * 1000);
// O freio de um item (o do servidor do Konoha: um por item a cada 3 min): o pedido daquele item que saiu daqui (guardado
// no aparelho) ou que a página viu ir ao Hokage (o texto com a marca dele: «Continuar só esta sessão (<dono>, no <PC>)»)
function freioItemMs(it) {
  let ha = (Date.now() - (Number(T.continuados[chaveFreio(it)]) || 0)) / 1000;
  const marca = marcaContinuar(it), visto = haHokage(x => String(x || "").includes(marca));
  if (visto < ha) ha = visto;
  return Math.max(0, CONTINUAR_MS - ha * 1000);
}
// o freio que vale para o item: {ms, geral}
function freioDe(it) {
  const g = freioGeralMs(), i = freioItemMs(it);
  return g >= i ? {ms: g, geral: true} : {ms: i, geral: false};
}
const calmo = () => !!(raiz.matchMedia && raiz.matchMedia("(prefers-reduced-motion: reduce)").matches);
const agoraTela = () => Date.now() + T.desvio;
function por(el, html) { if (el && el._trfHtml !== html) { el._trfHtml = html; el.innerHTML = html; } }
function texto(el, t) {   // troca só o texto (o nó de texto: o MutationObserver do Início não acorda a cada segundo)
  if (!el) return;
  const n = el.firstChild;
  if (n && n.nodeType === 3 && !n.nextSibling) { if (n.data !== t) n.data = t; }
  else if (el.textContent !== t) el.textContent = t;
}
// o estado da tela para o HTML; os freados só entre os itens com o Continuar (limite ou login)
function estadoTela(itens = []) {
  const freados = new Set();
  for (const it of itens) if (arr(it.botoes).includes("continuar") && (it.estado === "limite" || it.estado === "login") && freioItemMs(it) > 0) freados.add(it._k || it.id);
  return {aberto: T.aberto, pendentes: new Set(T.pendentes.keys()), saindo: T.saindo, feitos: T.feitos, continuou: freioGeralMs() > 0, freados};
}
// O card escondido pelo ✕ do Início (espaco.js: a classe esp-oculto na caixa): conta como sem tarefas, e o Andamento volta
// (o cético de 07/12, C5)
const escondido = el => !!(el && el.classList && el.classList.contains("esp-oculto"));
// Esconder ou mostrar o card redesenha o Início na hora (o Andamento aparece ou some): o observador na caixa do card
function vigiarCaixa(el) {
  if (!el || T.obsEl === el || !raiz.MutationObserver) return;
  if (T.obs) T.obs.disconnect();
  let antes = escondido(el);
  T.obsEl = el;
  T.obs = new raiz.MutationObserver(() => {
    const agora = escondido(el);
    if (agora === antes) return;
    antes = agora;
    if (T.op && fn(T.op.redesenhar)) setTimeout(T.op.redesenhar, 0);
  });
  T.obs.observe(el, {attributes: true, attributeFilter: ["class"]});
}

// FLIP: o item que troca de grupo (ou que outro empurrou) desliza do lugar antigo para o novo (o do Konoha)
function medir(sec) {
  const m = new Map();
  if (calmo() || T.primeira || !sec) return m;
  for (const [k, el] of T.mapa) if (el.isConnected && el.offsetParent) m.set(k, el.getBoundingClientRect().top);
  for (const t of sec.querySelectorAll(".trf-gt, .trf-mais")) if (t.offsetParent) m.set("g:" + t.id, t.getBoundingClientRect().top);
  return m;
}
function animar(sec, antes) {
  if (!antes.size || !sec) return;
  const els = new Map([...T.mapa, ...[...sec.querySelectorAll(".trf-gt, .trf-mais")].map(t => ["g:" + t.id, t])]);
  for (const [k, y0] of antes) {
    const el = els.get(k);
    if (!el || !el.offsetParent || !el.animate) continue;
    const dy = y0 - el.getBoundingClientRect().top;
    if (Math.abs(dy) > 2) el.animate([{transform: `translateY(${dy}px)`}, {transform: "none"}], {duration: 340, easing: "cubic-bezier(.2,.8,.2,1)"});
  }
}
// Troca o miolo do item guardando a largura das barras: a nova entra por transition (a barra anda, não pula)
function vestir(el, html) {
  const antes = [...el.querySelectorAll("[data-trf-p]")].map(b => b.style.getPropertyValue("--p"));
  const ativoEl = raiz.document && raiz.document.activeElement, ds = ativoEl && el.contains(ativoEl) ? ativoEl.dataset || {} : null;
  const foco = ds ? (ds.trfB || (ds.trfDet ? "det" : ds.trfItem ? "item" : "")) : "";
  el.innerHTML = html;
  const novas = [...el.querySelectorAll("[data-trf-p]")];
  if (!calmo() && antes.length === novas.length) {
    const alvo = novas.map(b => b.style.getPropertyValue("--p"));
    novas.forEach((b, i) => { if (antes[i] && antes[i] !== alvo[i]) b.style.setProperty("--p", antes[i]); });
    void el.offsetWidth;
    novas.forEach((b, i) => { if (antes[i] !== alvo[i]) b.style.setProperty("--p", alvo[i]); });
  }
  if (foco) {
    const f = foco === "det" ? el.querySelector("[data-trf-det]") : foco === "item" ? el.querySelector("[data-trf-item]") : el.querySelector(`[data-trf-b="${foco}"]`);
    if (f && !f.disabled) f.focus({preventScroll: true});
  }
}
// O desenho (a cada desenharInicio): d = juntar(...), ctx = {agora, nomePc, sessao(it), temEntrega(id)}
function pintar(el, d, ctx = {}) {
  if (!el) return;
  vigiarCaixa(el);
  T.el = el; T.d = d; T.ctx = ctx;
  T.desvio = (Number(ctx.agora) || Date.now()) - Date.now();
  if (!d || d.estado === "nenhum") {
    if (el.firstChild) el.replaceChildren();
    el._html = ""; T.mapa.clear(); T.itens.clear(); T.primeira = true;   // (o _html é o do por() da página)
    return;
  }
  let sec = el.querySelector("section.trf");
  if (!sec) { el.innerHTML = htmlCasca(); el._html = null; sec = el.querySelector("section.trf"); T.mapa.clear(); T.primeira = true; }
  const q = s => sec.querySelector(s);
  const vivo = d.estado === "ativo";
  const selo = q(".trf-vivo");
  if (selo) {
    const s = vivo ? "vivo" : "parado";
    if (selo.dataset.e !== s) selo.dataset.e = s;
    texto(selo, vivo ? "ao vivo" : "parado");   // o "parado desde HHhMM" vai no corpo (no título, cortava o nome do card a 390)
    selo.title = vivo ? "O PC regrava as tarefas quando elas mudam" : "A Orquestradora do PC não atualiza as tarefas agora";
  }
  sec.classList.toggle("parado", !vivo);
  por(q(".trf-conta"), vivo ? htmlChips(d) : "");
  const caixaParado = q(".trf-paradobox");
  caixaParado.hidden = vivo;
  por(caixaParado, vivo ? "" : htmlParado(d, ctx));
  const antes = medir(sec);
  const vivos = new Set(), st = estadoTela(vivo ? d.itens : []);
  T.itens = new Map();
  for (const g of GRUPOS) {
    const caixa = q(`.trf-g[data-g="${g}"]`), corpo = caixa.querySelector(".trf-gl");
    const doGrupo = vivo ? d.itens.filter(i => grupoDe(i) === g) : [];
    caixa.hidden = !doGrupo.length;
    if (g === "feita") {
      const b = caixa.querySelector(".trf-mais");
      texto(b.querySelector(".trf-mais-t"), doGrupo.length === 1 ? "1 terminada na última hora" : `${doGrupo.length} terminadas na última hora`);
      texto(b.querySelector(".trf-mais-v"), T.feitas ? "esconder" : "ver");
      if (b.getAttribute("aria-expanded") !== String(T.feitas)) b.setAttribute("aria-expanded", String(T.feitas));
      corpo.hidden = !T.feitas;
    } else {
      texto(caixa.querySelector(".trf-gt-t"), TITULOS[g](doGrupo.length));
      texto(caixa.querySelector(".n"), String(doGrupo.length));
    }
    doGrupo.forEach((it, i) => {
      const k = it._k || it.id;
      T.itens.set(k, it);
      let e = T.mapa.get(k);
      const novo = !e;
      if (novo) {
        e = raiz.document.createElement("div");
        e.className = "trf-i"; e.setAttribute("role", "listitem"); e.dataset.trfK = k;
        T.mapa.set(k, e);
      }
      const gg = grupoDe(it), temSessao = !!(fn(ctx.sessao) && ctx.sessao(it));
      const bts = botoesDe(it, ctx);
      const marca = JSON.stringify([it, T.aberto === k, temSessao, bts.map(b => b.acao), htmlBotoes(it, bts, st)]);
      if (e._marca !== marca) { e._marca = marca; vestir(e, htmlItem(it, {...ctx, agora: agoraTela()}, st)); }
      if (e.dataset.g !== gg) e.dataset.g = gg;
      if (e.dataset.e !== String(it.estado || gg)) e.dataset.e = String(it.estado || gg);
      e.classList.toggle("aberto", T.aberto === k);
      e.classList.toggle("acao", (gg === "voce" || gg === "parada") && bts.some(b => ACAO.has(b.acao)));
      e.classList.toggle("remoto", !!it._rotPc);
      if (corpo.children[i] !== e) corpo.insertBefore(e, corpo.children[i] || null);
      if (novo && !T.primeira && !calmo() && e.animate) e.animate([{opacity: 0, transform: "translateY(6px)"}, {opacity: 1, transform: "none"}], {duration: 260, easing: "cubic-bezier(.2,.8,.2,1)"});
      vivos.add(k);
    });
  }
  for (const [k, e] of T.mapa) if (!vivos.has(k)) { e.remove(); T.mapa.delete(k); if (T.aberto === k) T.aberto = ""; }
  const vz = q(".trf-vazio");
  vz.hidden = !vivo || d.itens.length > 0;
  if (!vz.hidden) { const v = vazioDe(d); texto(vz.querySelector("b"), v.titulo); texto(vz.querySelector("b + span"), v.sub); }   // sem o Herdr, nunca "Nada rodando agora" (T6)
  por(q(".trf-notas"), vivo ? htmlNotas(d, ctx) : "");
  q(".trf-rodape").hidden = !vivo;
  const lido = q(".trf-lido");
  if (lido) { lido.dataset.trfT = String(d.gerado || ""); texto(lido, lidoTexto(d.gerado)); }
  animar(sec, antes);
  T.primeira = false;
}
const lidoTexto = g => { const h = ha(g, agoraTela()); return !h ? "" : h === "agora" ? "atualizado agora" : `atualizado ${h}`; };
// "há N" conta sozinho (a cada segundo, com a página à vista), sem redesenhar o card
function relogio() {
  if (!T.el || !T.el.isConnected || (raiz.document && raiz.document.hidden) || !T.el.offsetParent) return;
  for (const e of T.el.querySelectorAll("[data-trf-t]")) {
    const t = Number(e.dataset.trfT), modo = e.dataset.trfModo;
    if (!t) continue;
    texto(e, modo === "agora" ? `· ${ha(t, agoraTela())}` : modo === "lido" ? lidoTexto(t) : ha(t, agoraTela()));
  }
}
function repintar() { if (T.el && T.d) pintar(T.el, T.d, {...T.ctx, agora: agoraTela()}); }

// ---- os toques ----------------------------------------------------------------------------------------------------------
const avisar = (msg, o) => { if (T.op && fn(T.op.avisar)) T.op.avisar(msg, o || {}); };
const itemDe = k => T.itens.get(k) || null;
const sessaoDe = it => (T.ctx && fn(T.ctx.sessao) ? T.ctx.sessao(it) : null);
function alternar(k) {
  T.aberto = T.aberto === k ? "" : k;
  repintar();
  const e = T.mapa.get(k);
  if (T.aberto && e && e.scrollIntoView) requestAnimationFrame(() => e.scrollIntoView({block: "nearest", behavior: calmo() ? "auto" : "smooth"}));
}
function tocarItem(k) {
  const it = itemDe(k);
  if (!it) return;
  const s = sessaoDe(it);
  if (s && T.op && fn(T.op.abrir)) return T.op.abrir(s.pc, s.id);
  alternar(k);   // sem a sessão na lista do celular (a fila, o Workflow do VS Code): abre os detalhes no lugar
}
function marcarFeito(k, acao, txt, ms = FEITO_MS) {
  T.feitos[k] = {acao, texto: txt, ate: Date.now() + ms};
  repintar();
  setTimeout(() => { if (T.feitos[k] && T.feitos[k].ate <= Date.now()) { delete T.feitos[k]; repintar(); } }, ms + 50);
}
const hokage = () => (T.op && fn(T.op.hokage) ? T.op.hokage() : null);
function enviar(hk, txt) {
  let foi;
  try { foi = T.op && fn(T.op.enviar) ? T.op.enviar(hk.pc, hk.id, txt) : false; } catch (e) { foi = false; }
  return Promise.resolve(foi).catch(() => false);
}
// "Por que parou?": a pergunta pronta, pelo MESMO envio da caixa do Hokage, com "Desfazer" por 5 s antes de sair
function porQue(it) {
  const k = it._k || it.id;
  if (T.pendentes.has(k)) return desfazer(k);
  if (!hokage()) return avisar("O Hokage não está aberto agora: a pergunta não saiu. Abra o Chat e tente de novo.", {erro: true});
  const msg = `Vou perguntar ao Hokage por que «${curto(it.nome, 48)}» parou.`;
  const p = {it, msg, tid: setTimeout(() => sair(k), DESFAZER_MS)};
  T.pendentes.set(k, p);
  repintar();
  avisar(msg, {ok: true, rotulo: "Desfazer", acao: () => desfazer(k), passa: true});
}
function desfazer(k) {
  const p = T.pendentes.get(k);
  if (!p || T.saindo.has(k)) return;
  clearTimeout(p.tid);
  T.pendentes.delete(k);
  if (T.op && fn(T.op.tirarAviso)) T.op.tirarAviso(p.msg);
  repintar();
  avisar("Pergunta desfeita: nada foi mandado.", {ok: true});
}
function sair(k) {
  const p = T.pendentes.get(k);
  if (!p || T.saindo.has(k)) return;
  clearTimeout(p.tid);
  const hk = hokage();
  if (!hk) { T.pendentes.delete(k); repintar(); return avisar("O Hokage não está aberto agora: a pergunta não saiu.", {erro: true}); }
  T.saindo.add(k);
  repintar();
  if (T.op && fn(T.op.tirarAviso)) T.op.tirarAviso(p.msg);
  const atual = itemDe(k) || p.it;
  enviar(hk, mensagemPorQue(atual, agoraTela())).then(ok => {
    T.saindo.delete(k); T.pendentes.delete(k);
    if (ok) { marcarFeito(k, "porque", "Perguntado ✓"); avisar("Perguntei ao Hokage: a resposta chega no Chat.", {ok: true}); }
    else { repintar(); avisar("Não deu para mandar a pergunta agora. Tente de novo.", {erro: true}); }
  });
}
// O app foi para o fundo dentro dos 5 s (o iOS pode fechar a página): o que esperava sai na hora, como no Para você
function mandarPendentes() { for (const k of [...T.pendentes.keys()]) sair(k); }
// "Perguntar ao Hokage": o chat do Hokage com a tarefa citada acima da caixa; nada sai sozinho
function perguntar(it) {
  const hk = hokage();
  if (!hk) return avisar("O Hokage não está aberto agora: abra o Chat e cite a tarefa de lá.", {erro: true});
  const cita = citacaoDe(it, agoraTela());
  if (T.op && fn(T.op.citar)) T.op.citar(hk, {nome: `Tarefa · ${curto(it.nome, 60)}`, texto: linhasDe(it).join(" · "), cita, k: it._k || it.id});
  avisar("Tarefa citada acima da caixa: escreva a pergunta e mande. Nada sai sozinho.", {ok: true});
}
// "Continuar" (só limite ou login): a folha de confirmação e, pelo Hokage, o pedido de continuar SÓ esta sessão, com a
// tarefa citada (o caminho "via: hokage" do Konoha; nunca o «continuar» solto, que acorda todas as paradas)
// O aviso do freio: o «continuar» solto foi há pouco (o cartão de limite, ou digitado), ou o pedido deste item
function avisoFreio(f, it) {
  const min = Math.max(1, Math.ceil(f.ms / 60000));
  avisar(f.geral ? `O «continuar» já foi ao Hokage há pouco: ele acorda todas as paradas de uma vez. Dá para mandar de novo em ${min} min.`
    : `Já pedi ao Hokage para continuar ${quemDe(it)} há pouco: dá para pedir de novo em ${min} min.`, {});
}
// A folha de confirmação (a do Konoha): "Mandar continuar para trancoso-360? A conta volta às 17h00." e o caminho. ctx:
// {agora (ms), nomePc(pc)}
function htmlFolhaContinuar(it, ctx = {}) {
  const k = it._k || it.id, agoraS = (Number(ctx.agora) || Date.now()) / 1000, v = seg(it.volta);
  const volta = v && v > agoraS ? ` A conta volta às ${hhmm(v)}.` : v ? " O horário da volta já passou." : it.estado === "login" ? " Confira se já entrou de novo na conta." : "";
  const pc = pcDe(it), onde = pc ? ` no ${(fn(ctx.nomePc) ? ctx.nomePc(pc) : pc)}` : "";
  return `<div class="pega"></div><h4 class="trf-conf-t">Mandar continuar?</h4>`
    + `<p class="trf-conf">Mandar continuar para ${esc(quemDe(it))}?${esc(volta)}</p>`
    + `<p class="trf-conf-nota">Vai pelo Hokage, com a referência desta tarefa: ele acorda só este ninja${esc(onde)}, não os outros parados. Ele retoma de onde parou, sem refazer o que já ficou pronto.</p>`
    + `<button type="button" class="btn" data-trf-confirma="${esc(k)}">Mandar continuar</button>`
    + `<button type="button" class="op en-nao" data-nf-fechar>Cancelar</button>`;
}
function pedirContinuar(it) {
  if (!hokage()) return avisar("O Hokage não está aberto agora: o pedido de continuar não saiu. Abra o Chat e tente de novo.", {erro: true});
  const f = freioDe(it);
  if (f.ms > 0) return avisoFreio(f, it);
  if (T.op && fn(T.op.folha)) T.op.folha(htmlFolhaContinuar(it, {agora: agoraTela(), nomePc: T.ctx && T.ctx.nomePc}));
}
function continuar(k) {
  const it = itemDe(k);
  if (T.op && fn(T.op.fecharFolha)) T.op.fecharFolha();
  // a tarefa saiu da lista com a folha aberta (a sessão já voltou, ou passou para outro grupo): o motivo certo
  if (!it) return avisar("Essa tarefa já saiu da lista: nada foi mandado.", {});
  const hk = hokage();
  if (!hk) return avisar("O Hokage não está aberto agora: o pedido de continuar não saiu.", {erro: true});
  const f = freioDe(it);
  if (f.ms > 0) return avisoFreio(f, it);   // o cartão de limite (ou este item, de outra aba) mandou com a folha aberta
  const c = chaveFreio(it);
  marcarFeito(k, "continuar", "Mandando…", 30000);
  T.continuados[c] = Date.now();             // já freia este item enquanto sai (dois toques não mandam dois)
  guardarContinuados();
  enviar(hk, mensagemContinuar(it, agoraTela())).then(ok => {
    if (ok) { marcarFeito(k, "continuar", "Mandado ✓", CONTINUAR_MS); avisar("Pedi ao Hokage para continuar só este ninja.", {ok: true}); }
    else { delete T.continuados[c]; guardarContinuados(); delete T.feitos[k]; repintar(); avisar("Não deu para mandar o pedido de continuar agora. Tente de novo.", {erro: true}); }
  });
}
function apertar(acao, k) {
  const it = itemDe(k);
  if (!it) return;
  if (acao === "abrir") { const s = sessaoDe(it); if (s && T.op && fn(T.op.abrir)) T.op.abrir(s.pc, s.id); return; }
  if (acao === "porque") return porQue(it);
  if (acao === "perguntar") return perguntar(it);
  if (acao === "continuar") return pedirContinuar(it);
  if (acao === "prova" && obj(it.entrega) && T.op && fn(T.op.prova)) return T.op.prova(String(it.entrega.id));
}
// op: {doc, store, abrir(pc, id), hokage() -> {pc, id} | null, enviar(pc, id, texto) -> bool | Promise, citar(hk, {nome,
// texto, cita}), prova(id), folha(html), fecharFolha(), avisar(msg, opções), tirarAviso(msg), continuadoHa(pc, id,
// teste?) -> s desde a última mensagem que o celular mandou àquela sessão e passa no teste (sem teste: o «continuar»
// solto; Infinity: nenhuma), redesenhar() (o desenharInicio)}
function ligar(op) {
  const doc = (op && op.doc) || raiz.document;
  if (!doc) return null;
  if (T.op && T.op.ouvinte && T.op.doc) T.op.doc.removeEventListener("click", T.op.ouvinte);
  T.op = Object.assign({}, op, {doc});
  try { T.feitas = !!(op.store && op.store.get(CHAVE_FEITAS) === "1"); } catch (e) { T.feitas = false; }
  T.continuados = lerContinuados(op.store);   // os pedidos de continuar que saíram antes de recarregar (por item)
  agendarFimFreio();
  T.op.ouvinte = e => {
    const a = e.target && e.target.closest ? e.target : null;
    if (!a) return;
    const conf = a.closest("[data-trf-confirma]");
    if (conf) { e.preventDefault(); return continuar(conf.dataset.trfConfirma); }
    if (!a.closest("#p-tarefas")) return;
    const b = a.closest("[data-trf-b]");
    if (b) { e.preventDefault(); if (!b.disabled) apertar(b.dataset.trfB, b.dataset.trfK); return; }
    const det = a.closest("[data-trf-det]");
    if (det) { e.preventDefault(); return alternar(det.dataset.trfDet); }
    const f = a.closest("[data-trf-feitas]");
    if (f) {
      e.preventDefault();
      T.feitas = !T.feitas;
      try { if (op.store) op.store.set(CHAVE_FEITAS, T.feitas ? "1" : ""); } catch (x) { /* sem armazenamento */ }
      return repintar();
    }
    const item = a.closest("[data-trf-item]");
    if (item) { e.preventDefault(); return tocarItem(item.dataset.trfItem); }
  };
  doc.addEventListener("click", T.op.ouvinte);
  doc.addEventListener("visibilitychange", () => { if (doc.visibilityState === "hidden") mandarPendentes(); else relogio(); });
  if (raiz.addEventListener) raiz.addEventListener("pagehide", mandarPendentes);
  clearInterval(T.relogio);
  T.relogio = setInterval(relogio, 1000);
  return {repintar, mandarPendentes};
}
const ocupado = () => T.pendentes.size > 0;
// o card mostra os itens (o Andamento desenha vazio): só com um retrato vivo
const ativo = d => !!d && d.estado === "ativo";

const Tarefas = {VELHO_S, DESFAZER_MS, CONTINUAR_MS, GRUPOS, TITULOS, ESTADOS, ORDEM, ROTULOS, CHAVE_FEITAS, CHAVE_CONTINUAR, hhmm,
  quando, ha, juntar, vazioDe, barra, metaDe, iconeDe, tempoDe, donoDe, pedidoDe, agoraDe, acharSessao, botoesDe, linhasDe,
  citacaoDe, perguntaDe, mensagemPorQue, marcaContinuar, pedidoContinuar, mensagemContinuar, chaveFreio, htmlFolhaContinuar,
  htmlItem, htmlAberto, htmlBotoes, htmlNotas, htmlChips, htmlParado, htmlCasca, pintar, ligar, ocupado, ativo,
  escondido, esc,
  _estado: () => ({aberto: T.aberto, feitas: T.feitas, pendentes: [...T.pendentes.keys()], feitos: {...T.feitos}, itens: [...T.mapa.keys()],
    continuados: {...T.continuados}, freioGeralMs: freioGeralMs()})};
if (typeof module !== "undefined" && module.exports) module.exports = Tarefas;
else raiz.Tarefas = Tarefas;
})(typeof window !== "undefined" ? window : globalThis);
