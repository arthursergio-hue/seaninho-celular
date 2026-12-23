// Seaninho no celular: a seção Computadores (0.9.0), sem tela. O estado de cada PC, o que a folha de desligar avisa,
// quando os botões de energia valem, o "Ligar" e o histórico (testada no Node: test_pcs.cjs). A página desenha.
// Pedido do Arthur pelo celular (02/11/2026): juntar num lugar só os PCs, a saúde e as contas, com ligar e desligar.
(function (raiz) {
"use strict";

const ONLINE_MS = 150000;        // o mesmo online() da página
const DESLIGADO_MS = 600000;     // e o desligadoHa
// v24 (12/11, o corte de tráfego): o agente olha os pedidos a cada 2,5 s só nos 3 min depois do último pedido; parado
// (ninguém usando o celular), a cada 10 s. O pedido de energia costuma chegar no ritmo devagar: até ~12 s para o
// agente pegar, mais a volta da página que traz o "recebi" (4 s). Com 15 s, o cartão dizia "não pegou" de um PC ligado.
// Agente 0.9.0.55 (23/12, a cota de log): sem pedido do celular há 10 min, a cada 15 s. O primeiro pedido espera até
// 15 s mais a volta do laço (~3 s; ~7 s com o PC lento), mais os 4 s da página: 35 s de folga. Agente 0.9.0.56: a
// cada 30 s parado: até ~30 + 7 + 4 = 41 s, mais as chamadas; 55 s de folga (o cético: com 45, sobravam 2 a 4 s).
const PEGAR_MS = 55000;
const NAO_VOLTOU_MS = 6 * 60000; // reiniciou e não deu sinal nisso: "não voltou"
const RECENTE_MS = 10 * 60000;   // o pedido que ainda muda o estado do cartão
const AGENTE_ENERGIA = "0.9.0";
const ACAO = {
  hibernar: {rot: "Hibernar", verbo: "hiberna", ando: "Hibernando", feito: "Hibernado", passado: "hibernou",
             desc: "Guarda tudo. Quando ligar, volta como estava."},
  reiniciar: {rot: "Reiniciar", verbo: "reinicia", ando: "Reiniciando", feito: "Reiniciado", passado: "reiniciou",
              desc: "O Seaninho só volta quando você entrar no Windows."},
  desligar: {rot: "Desligar", verbo: "desliga", ando: "Desligando", feito: "Desligado", passado: "desligou",
             desc: "Fecha tudo. Depois, só liga pelo botão do PC."},
  bloquear: {rot: "Bloquear", verbo: "bloqueia", ando: "Bloqueando", feito: "Bloqueado", passado: "bloqueou",
             desc: "A tela de bloqueio. Tudo continua rodando."},
  forcar: {rot: "Forçar", verbo: "desliga à força", ando: "Forçando", feito: "Forçado", passado: "forçou",
           desc: "Fecha os programas sem salvar."},
};
const EVENTO = {ligou: "Ligou", desligou: "Desligou", caiu: "Caiu (desligou sem avisar)", dormiu: "Dormiu",
  acordou: "Acordou", pediu_desligar: "Desligar pedido", pediu_reiniciar: "Reiniciar pedido",
  pediu_hibernar: "Hibernar pedido", pediu_bloquear: "Bloquear pedido", pediu_forcar_desligar: "Forçar pedido"};
const POR = {celular: "pelo celular", iniciar: "pelo Iniciar", comando: "por um comando",
  "atualização do Windows": "pela atualização do Windows"};

const versaoN = v => String(v || "").split("-")[0].split(".").map(x => parseInt(x, 10) || 0);
function compararVersao(a, b) {
  const x = versaoN(a), y = versaoN(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
  return 0;
}
const energiaDe = p => (p && p.hoje && p.hoje.painel && p.hoje.painel.energia) || {};
const online = (p, agora) => agora - (Date.parse(p && p.visto_em) || 0) < ONLINE_MS;
const json = s => { try { const v = JSON.parse(s || "{}"); return v && typeof v === "object" ? v : {}; } catch { return {}; } };
const acaoDe = ped => (ped ? json(ped.texto).acao : "") || "";
const doisDig = n => String(n).padStart(2, "0");
const hm = ms => { const d = new Date(ms); return `${doisDig(d.getHours())}:${doisDig(d.getMinutes())}`; };
const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${doisDig(s % 60)}`; };
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const DIA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
function dia(ms, agora) {   // "hoje", "ontem" ou "qui"
  const d = new Date(ms), h = new Date(agora), o = new Date(agora - 86400000);
  if (d.toDateString() === h.toDateString()) return "hoje";
  if (d.toDateString() === o.toDateString()) return "ontem";
  return DIA[d.getDay()];
}
const quando = (ms, agora) => `${dia(ms, agora) === "hoje" ? "" : dia(ms, agora) + " "}${hm(ms)}`;
// 0.9.0.3 (pedido do Arthur, 04/11 15h30: "redirecionando ainda para maestro não para o hokage"): desde 03/11 o maestro
// se chama hokage (o "maestro" do ciclo.json, que o painel publica), e a conversa antiga com o título MAESTRO continua
// aberta no mesmo PC. O agente até a 0.9.0.2 publicava a antiga como a sessão do maestro: comparava o nome do ciclo
// ("hokage") com o da sessão ("HOKAGE") com as maiúsculas, e o título MAESTRO ganhava. A sessão do maestro é a do PC
// dele com o nome do ciclo (no nome ou no título, sem diferença de maiúsculas); a antiga com o título MAESTRO só vale
// quando o ciclo não dá outro nome, e nunca no lugar da que tem o nome.
const nomeDoCiclo = o => String((o && o.maestro) || "").trim().toLowerCase();
const comNome = (s, nome) => !!nome && [s.nome, s.titulo].some(x => String(x || "").trim().toLowerCase() === nome);
const daPonte = s => String(s.pasta || "").toLowerCase() === "ponte-claude"
  || /(^|[\\/])ponte-claude$/i.test(String(s.cwd || "").replace(/[\\/]+$/, ""));
function sessaoDoMaestro(o, sessoes) {
  if (!o) return "";
  const nome = nomeDoCiclo(o), publicada = String(o.sessao || "");
  // 14/12: o agente achou a central pelo sessao-central.json do PC (a do Konoha e do Monitor geral; no WIN, a do Herdr
  // fora da ponte-claude): ela vale, mesmo com outra sessão chamada "hokage" no PC
  if (o.fonte === "central" && publicada) return publicada;
  if (!nome || nome === "maestro") return publicada;
  const lista = (sessoes || []).filter(s => s && s.id);
  const achada = lista.find(s => comNome(s, nome) && daPonte(s)) || lista.find(s => comNome(s, nome));
  if (achada) return String(achada.id);
  const pub = lista.find(s => s.id === publicada);
  return pub && comNome(pub, "maestro") ? "" : publicada;   // a antiga, com o maestro de nome novo fechado: ninguém
}
// O nome que os botões mostram: o do ciclo ("hokage" -> "Hokage") quando é uma palavra; senão (um nome automático, como
// "ponte-claude-98"), "Maestro".
// no meio da frase: o nome próprio ("ao Hokage") ou, sem ele, o substantivo ("ao maestro")
const nomeNoMeio = o => { const n = nomeDoMaestro(o); return n === "Maestro" ? "maestro" : n; };
function nomeDoMaestro(o) {
  const n = String((o && o.maestro) || "").trim();
  return /^[A-Za-zÀ-ÿ]{2,24}$/.test(n) ? n[0].toUpperCase() + n.slice(1).toLowerCase() : "Maestro";
}
// ---- 14/12 (pedido do Arthur às 17h09, pelo celular: «Quero o Hokage que win aqui.»): o Hokage do app é a central do
// WIN, e a do notebook fica à parte (desde 17/12, com o nome do PC: o Kazekage) -------------------------------------------
// Cada PC publica a orquestra dele (hoje.painel.orquestra; o agente de 14/12 põe no WIN a central do sessao-central.json,
// a do Herdr em C:\dev\_maquina). A página usava a orquestra do PRIMEIRO PC da lista (o SEAZONE192, pela ordem do banco)
// para tudo. Agora a PRINCIPAL (o Chat, o "Reabrir", o nome nos botões) é a do WIN quando ela tem sessão; sem ela, a de
// antes (a primeira que publica, como o orquestraDe da página). O nome vai pelo PC (o nomeDaCentral: Suna, o Kazekage).
// O Para você e o quadro continuam com a orquestra do próprio PC (o orquestraDe), sem misturar com a sessão do WIN.
const PC_DO_HOKAGE = "WIN-EAD6OD66GE7";
// a regra do vilas.js (KonohaVilas, a frente das vilas, com os vilas-casos.json) enquanto ele não está na página. 19/12 (a
// Kumo como conversa, CONTRATO-kumo-conversa.md §8.2): a VPS (vps-arthursergio) é a Kumo, a vila do Raikage, também sem o
// vilas.js (antes, sem ele, a VPS ficava sem vila e a central dela sairia «Hokage · vps»)
const VILA_KONOHA = /^win(?:$|[-_ ])/i, VILA_SUNA = /seazone\s*192|notebook/i, VILA_KUMO = /^vps(?:$|[-_ ])/i;
const VILA_CURTO = {konoha: "Konoha", suna: "Suna", kumo: "Kumo"};
function vilaChave(pc) {   // "konoha", "suna", "kumo" ou "" (a chave do mapa do vilas.js; sem ele, a mesma regra)
  const t = String(pc || "").trim(), V = raiz.KonohaVilas;
  if (!t) return "";
  if (V && typeof V.vila === "function" && V.VILAS) {
    const v = V.vila(t);
    return v && V.VILAS[v] ? String(v) : "";
  }
  return VILA_KONOHA.test(t) ? "konoha" : VILA_SUNA.test(t) ? "suna" : VILA_KUMO.test(t) ? "kumo" : "";
}
function vilaDe(pc) {   // "Konoha", "Suna", "Kumo" ou "" (o PC sem vila)
  const v = vilaChave(pc), V = raiz.KonohaVilas;
  if (!v) return "";
  if (V && typeof V.vila === "function" && V.VILAS) return String(V.VILAS[v].curto || "");
  return VILA_CURTO[v] || "";
}
// 19/12 (§8.2, D15): a linha de uma máquina de fila (a VPS): o «kit » do versao ou o bloco maquina, a mesma regra do
// Maquinas.ehMaquina (o maquina_vps.eh_maquina do agente); com o maquinas.js na página, vale o dele
const objeto = v => !!v && typeof v === "object" && !Array.isArray(v);
function ehMaquina(p) {
  const M = raiz.Maquinas;
  if (M && typeof M.ehMaquina === "function") { try { return !!M.ehMaquina(p); } catch (e) { /* a regra daqui */ } }
  if (!objeto(p)) return false;
  return /^kit /.test(String(p.versao || "")) || (objeto(p.hoje) && objeto(p.hoje.maquina)) || objeto(p.maquina);
}
const pcCurto = pc => { const t = String(pc || ""); return t.length > 11 && t.includes("-") ? t.split("-")[0] : t; };
// O nome de uma central na tela. 17/12 (a junção dos personagens, celular-naruto-0812): vai pelo PC, como no PC (o
// personagens.py do konoha-local: a central de Konoha é o Hokage e a de Suna o Kazekage; o pedido do Arthur às 13h06 de
// 09/12: «Lá não chama Hokage, lá vai chamar Kazekage»). O «Hokage do Suna» de 14/12 saiu: do 14/12 fica só qual central
// abre no Chat (a principal). Konoha: o nome dela ("Hokage"); Suna: "Kazekage", seja ou não a do Chat. Num PC sem vila:
// a principal, o nome dela; as outras, com o PC ("Hokage · SALA", como era). O Kazekage vai pela chave da vila («suna»),
// não pelo nome curto (o vilas.js pode chamá-la de outro jeito na tela). 19/12 (§8.2): a central da Kumo (a VPS) é o
// Raikage, no cabeçalho e no pé do balão («Raikage · ● Opus 5.5», o pePorModelo da página)
const KAGE_DA_VILA = {suna: "Kazekage", kumo: "Raikage"};
function nomeDaCentral(nome, pc, principal = false) {
  const n = String(nome || "").trim() || "Hokage";
  const v = vilaDe(pc), k = vilaChave(pc);
  if (k && Object.prototype.hasOwnProperty.call(KAGE_DA_VILA, k)) return KAGE_DA_VILA[k];
  if (v || principal) return n;
  return `${n} · ${pcCurto(pc)}`;
}
const orquestraDoPainel = p => {
  const o = p && p.hoje && p.hoje.painel && p.hoje.painel.orquestra;
  return o && typeof o === "object" && !Array.isArray(o) ? o : null;
};
// As centrais, uma por PC que publica a orquestra, na ordem da lista: [{pc, sessao, base, nome, principal, ligado,
// orquestra}] (base: o nome do ciclo, "Hokage" ou "Maestro"; nome: o da tela, com a vila nas que não são a principal).
// opcoes.online(p): o PC está ligado (o online() da página); sem ele, todos contam como ligados.
// A principal (o cético de 14/12: o WIN desligado, como em 08/12 às 22h29, prendia o Chat na central morta dele, e a do
// Suna, a única viva, virava «Hokage do Suna»): 1) a do WIN com sessão e ligado; 2) a primeira com sessão num PC ligado;
// 3) nenhuma ligada com sessão: a do WIN com sessão (a última conhecida); 4) a primeira com sessão; 5) a primeira que
// publica (o orquestraDe).
// 19/12 (a Kumo como conversa, §8.2 e D15; o crítico, achado 9): a VPS passa a publicar a central dela (o Raikage) e entra
// na lista com maquina: true, mas NUNCA é a principal, em nenhum dos 5 passos: com o WIN e o Suna sem sinal, o passo 2 a
// escolheria, e o Chat do rodapé, o Para você, as Revisões e o Foco virariam da VPS. Sem PC com orquestra, não há principal
// (o Raikage abre pelo seletor dos Kages e pelo Menu).
function centrais(lista, opcoes) {
  const on = opcoes && typeof opcoes.online === "function"
    ? p => { try { return !!opcoes.online(p); } catch (e) { return false; } } : () => true;
  const out = [];
  for (const p of Array.isArray(lista) ? lista : []) {
    const o = orquestraDoPainel(p);
    if (!o || !p.pc) continue;
    out.push({pc: String(p.pc), sessao: sessaoDoMaestro(o, p.sessoes || []), base: nomeDoMaestro(o), ligado: on(p), orquestra: o,
      maquina: ehMaquina(p)});
  }
  const doWin = c => c.pc.trim().toUpperCase() === PC_DO_HOKAGE;
  const pode = c => !c.maquina;
  let i = out.findIndex(c => pode(c) && c.sessao && c.ligado && doWin(c));
  if (i < 0) i = out.findIndex(c => pode(c) && c.sessao && c.ligado);
  if (i < 0) i = out.findIndex(c => pode(c) && c.sessao && doWin(c));
  if (i < 0) i = out.findIndex(c => pode(c) && c.sessao);
  if (i < 0) i = out.findIndex(pode);
  return out.map((c, k) => ({...c, principal: k === i, nome: nomeDaCentral(c.base, c.pc, k === i)}));
}
// A central principal (a do Chat): a do WIN com sessão e ligado; senão a de um PC ligado (ver centrais). null sem nenhuma.
const principal = (lista, opcoes) => centrais(lista, opcoes).find(c => c.principal) || null;
const ehMaestro = (s, orquestra) => {
  const nome = nomeDoCiclo(orquestra);
  if (nome && nome !== "maestro") return comNome(s, nome) || !!(orquestra.sessao && orquestra.sessao === s.id);
  return String(s.titulo || "").trim().toUpperCase() === "MAESTRO" || !!(orquestra && orquestra.sessao && orquestra.sessao === s.id);
};

// O pedido de energia mais novo deste PC (o cel_estado traz os do último dia).
function pedidoDe(pedidos, pc) {
  return (pedidos || []).filter(x => x && x.tipo === "energia" && x.pc === pc)
    .sort((a, b) => String(b.criado_em).localeCompare(String(a.criado_em)))[0] || null;
}
const emCurso = ped => !!ped && ["novo", "escrevendo"].includes(ped.estado);

// O estado do cartão: {k, texto, cor (ok|espera|anda|erro|off), cancelar?, ate?, forcar?, sub?}.
function estado(p, {agora, ped = null, vizinhos = [], dispensado = 0} = {}) {
  const e = energiaDe(p), visto = Date.parse(p.visto_em) || 0, dt = agora - visto, on = dt < ONLINE_MS;
  if (ped) {
    const acao = acaoDe(ped), A = ACAO[acao] || ACAO.desligar;
    const criado = Date.parse(ped.criado_em) || 0, atual = Date.parse(ped.atualizado_em) || criado;
    if (ped.estado === "novo") return agora - criado < PEGAR_MS
      ? {k: "pedindo", texto: "Pedindo ao PC…", cor: "anda", cancelar: true}
      : {k: "nao_pegou", texto: `O PC não pegou o pedido em ${PEGAR_MS / 1000} s: talvez já esteja desligado`, cor: "erro", cancelar: true};
    if (ped.estado === "escrevendo") {
      const r = json(ped.resposta);
      if (r.estado === "esperando") return {k: "esperando", cor: "anda", cancelar: true,
        texto: `${A.rot} quando terminarem · ${(r.trabalhando || []).length || 1} trabalhando · até ${hm(r.ate * 1000)}`};
      if (r.estado === "contando") return {k: "contando", cor: "espera", cancelar: true, ate: r.ate * 1000, acao,
        texto: `${A.verbo[0].toUpperCase() + A.verbo.slice(1)} em ${mmss(r.ate * 1000 - agora)}`};
      return {k: "recebido", texto: "O PC recebeu o pedido…", cor: "anda", cancelar: true};
    }
    if (ped.estado === "entregue" && acao !== "bloquear" && agora - atual < RECENTE_MS) {
      const voltou = visto > atual + 20000;
      if (!voltou) {
        if (on && !e.nao_apagou) return {k: "executando", texto: `${A.ando}…`, cor: "anda"};
        if (!on) {
          if (acao === "reiniciar") return agora - atual < NAO_VOLTOU_MS
            ? {k: "reiniciando", texto: "Reiniciando… o Seaninho volta quando você entrar no Windows", cor: "anda"}
            : {k: "nao_voltou", texto: `Reiniciou e não voltou em 6 min (falta entrar no Windows?)`, cor: "erro"};
          return {k: "apagado", texto: `${A.feito} pelo celular às ${hm(atual)}`, cor: "off"};
        }
      }
    }
    if (ped.estado === "cancelado" && agora - atual < 5 * 60000)
      return on ? {k: "cancelado", texto: ped.erro ? ped.erro : "Cancelado pelo celular", cor: "ok"}
        : {k: "cancelado", texto: ped.erro || "Cancelado", cor: "off"};
    if (ped.estado === "erro" && agora - atual < 5 * 60000)
      return {k: "erro", texto: `Não ${A.passado}: ${ped.erro || "o PC não conseguiu"}`, cor: "erro"};
  }
  if (on && e.nao_apagou && e.nao_apagou.t * 1000 > dispensado) {
    const apps = e.nao_apagou.apps || [];
    return {k: "nao_apagou", cor: "erro", forcar: true, texto: `Não ${e.nao_apagou.acao === "reiniciar" ? "reiniciou" : "desligou"}: ${
      apps.length ? `${apps.slice(0, 2).join(" e ")} ${apps.length === 1 ? "está" : "estão"} impedindo` : "um programa segurou"}`};
  }
  if (on) return e.usando ? {k: "em_uso", texto: "Ligado · em uso", cor: "ok"}
    : {k: "ligado", texto: e.bloqueado ? "Ligado · bloqueado" : "Ligado", cor: "ok"};
  if (dt < DESLIGADO_MS) return {k: "sem_sinal", texto: `Sem sinal há ${Math.max(1, Math.round(dt / 60000))} min`, cor: "espera"};
  const ip = ((e.placas || []).find(x => x && x.conectada && x.ip) || {}).ip;
  if (ip && vizinhos.includes(ip)) return {k: "sem_agente", texto: "Ligado, sem o Seaninho", cor: "espera",
    sub: "A rede vê o PC, mas o Seaninho do celular dele está parado."};
  return {k: "desligado", texto: `Desligado · visto ${quando(visto, agora)}`, cor: "off"};
}

// Os IPs que os outros PCs ligados veem na rede (pela ponte de cópias).
const vizinhosDe = (todos, agora) => [...new Set((todos || []).filter(x => online(x, agora)).flatMap(x => energiaDe(x).vizinhos || []))];

// Os botões de energia valem? {ok, motivo}. O motivo aparece no lugar do botão (ele não some).
function podeEnergia(p, {agora, bancoV9, aprovado, rede = true, ped = null} = {}) {
  // a frase vai para a tela do Arthur: sem "v9" nem outro código interno (corretor final de 12/11)
  if (!bancoV9) return {ok: false, motivo: "Chega com a próxima atualização do banco"};
  if (!aprovado) return {ok: false, motivo: "Este celular ainda não pode ligar e desligar os PCs (⚙ Ajustes)"};
  if (rede === false) return {ok: false, motivo: "Sem internet"};
  if (!online(p, agora)) return {ok: false, motivo: "PC sem sinal"};
  if (compararVersao(p.versao, AGENTE_ENERGIA) < 0) return {ok: false, motivo: "Atualize o Seaninho do celular neste PC"};
  if (emCurso(ped)) return {ok: false, motivo: "Já tem um pedido em andamento"};
  return {ok: true, motivo: ""};
}

// O que a folha avisa antes de hibernar, reiniciar ou desligar (só o que valer). {ico, texto, forte?}
function avisosDaFolha(p, {sessoes = [], orquestra = null, acao = "desligar"} = {}) {
  const e = energiaDe(p), out = [];
  const minhas = sessoes.filter(s => s.pc === p.pc && !s.desligado);
  const trab = minhas.filter(s => s.estado === "trabalhando" && !ehMaestro(s, orquestra));
  const luas = minhas.reduce((n, s) => n + (Array.isArray(s.luas) ? s.luas.length : 0), 0) + (e.sem_janela || 0);
  const esperando = minhas.filter(s => s.estado === "perguntando" || s.permissao || s.enquete).length;
  if (trab.length) out.push({ico: "⚙️", forte: true, texto: `Trabalhando: ${trab.slice(0, 3).map(s => s.titulo || "sessão").join(", ")}${
    trab.length > 3 ? ` e mais ${trab.length - 3}` : ""}`});
  if (luas) out.push({ico: "🌙", texto: `${plural(luas, "tarefa", "tarefas")} em segundo plano`});
  if (esperando) out.push({ico: "🔔", texto: `Esperando você: ${esperando}`});
  if (orquestra && orquestra.pc === p.pc) out.push({ico: "🎼", forte: true, texto: `O ${nomeNoMeio(orquestra)} roda aqui: a orquestra para`});
  if (p.hoje && p.hoje.principal) out.push({ico: "📣", texto: "Os avisos do Seaninho, o AI Rats e as Tarefas Claude saem deste PC"});
  if (e.usando) out.push({ico: "👤", forte: true, texto: "Alguém está usando este PC agora"});
  else if (e.bloqueado) out.push({ico: "🔒", texto: "Bloqueado: ninguém aí vê o aviso da contagem"});
  if ((e.apps || []).length) out.push({ico: "📂", texto: `Aberto: ${e.apps.join(", ")} (pode ter algo sem salvar)`});
  if (e.tomada === false) out.push({ico: "🔋", texto: `Na bateria${e.bateria != null ? ` (${e.bateria}%)` : ""}`});
  if (e.reinicio_pendente && acao !== "hibernar") out.push({ico: "⬆️", texto: "Há atualização do Windows esperando: pode demorar"});
  if (acao === "reiniciar") out.push({ico: "🔑", forte: true, texto: "O Seaninho só volta quando você entrar no Windows aí"});
  else out.push({ico: "⏻", forte: true, texto: "Depois, só liga pelo botão do PC"});
  return out;
}

// 16/11 (agente 0.9.0.19): o outro PC que chega sem a central (o Para você de lá) ou sem as decisões pela rede local, e
// por quê. Quem vê a falta é o PC que recebe: ele publica hoje.painel.rede_local.avisos [{pc, motivo, texto}], e o aviso
// aparece no cartão do PC de quem falta. {texto, critico, completo}; a ponte antiga é crítica (só a troca dela resolve).
const FALTA_CURTA = {ponte_antiga: q => `a central daqui não chega ao ${q}: a ponte de cópias daqui é antiga`,
  sem_central: q => `a central daqui não chega ao ${q} pela rede local`,
  sem_rede: q => `sem rede local com o ${q}: a central daqui não chega lá`,
  agente_parado: q => `o agente do celular daqui está parado: a central não chega ao ${q}`,
  decisoes: q => `as decisões daqui não chegam ao ${q}`};
// Revisão de 16/11 (o cético, PT1): só quem viu a falta e ainda está no ar (visto há menos de ONLINE_MS, pelo relógio
// `agora` da página) conta: a página guarda o "hoje" do PC que sumiu, e o aviso dele ficaria no cartão do outro para
// sempre (e o "sem_rede" de um PC desligado é só ruído).
function avisosDaRede(p, todos = [], agora = Date.now()) {
  const meu = String((p && p.pc) || "").toLowerCase(), out = [];
  if (!meu) return out;
  for (const q of todos || []) {
    const avisos = (((q && q.hoje && q.hoje.painel) || {}).rede_local || {}).avisos;
    if (!q || String(q.pc || "").toLowerCase() === meu || !online(q, agora) || !Array.isArray(avisos)) continue;
    for (const a of avisos) {
      if (!a || String(a.pc || "").toLowerCase() !== meu || !a.texto) continue;
      const curta = Object.prototype.hasOwnProperty.call(FALTA_CURTA, a.motivo) ? FALTA_CURTA[a.motivo](q.pc) : "";
      out.push({texto: curta || `${q.pc}: ${String(a.texto).slice(0, 120)}`, critico: a.motivo === "ponte_antiga",
                completo: String(a.texto).slice(0, 300)});
    }
  }
  return out;
}

// Ligar pelo celular: ainda não nesta versão; o cartão diz o que este PC precisaria.
function podeLigar(p) {
  const l = energiaDe(p).ligar || {};
  return {pode: false, agora: "Ligar pelo celular chega numa próxima versão",
          motivo: l.motivo || "O PC ainda não contou se dá para ligar pela rede (agente 0.9.0)", daria: !!l.pode};
}

// Os últimos eventos de energia do PC (o log do Windows mais os pedidos do celular), do mais novo.
function historico(p, agora, n = 5) {
  return (energiaDe(p).historico || []).filter(x => x && EVENTO[x.e] && agora - x.t * 1000 < 7 * 86400000)
    .slice(0, n).map(x => ({quando: quando(x.t * 1000, agora), texto: EVENTO[x.e] + (x.por ? ` ${POR[x.por] || "por " + x.por}` : "")}));
}

const Pcs = {AGENTE_ENERGIA, ACAO, ONLINE_MS, energiaDe, pedidoDe, emCurso, estado, vizinhosDe, podeEnergia,
  avisosDaFolha, podeLigar, historico, mmss, hm, compararVersao, ehMaestro, sessaoDoMaestro, nomeDoMaestro, nomeNoMeio,
  avisosDaRede, PC_DO_HOKAGE, vilaDe, nomeDaCentral, centrais, principal,
  KAGE_DA_VILA, vilaChave, ehMaquina};   // 19/12 (§8.2): a vila «kumo» e a marca de máquina, para a cola da página
if (typeof module !== "undefined" && module.exports) module.exports = Pcs;
raiz.Pcs = Pcs;
})(typeof window !== "undefined" ? window : globalThis);
