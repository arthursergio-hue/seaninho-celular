// Seaninho no celular: o rodapé de 4 (Início · Chat · Contas · Menu), a folha do Menu e a abertura do Chat do Hokage
// (07/12/2026, etapa 2 da Orquestradora no celular, especificação B-home-contas.md, tarefa 1; pedido do Arthur de 04/12:
// "Sessões vira chat"). Puro (testado no Node: test_nav_orq.cjs) + a parte de tela em ligar(ctx) (test_web_nav_orq.py).
//
// "Não crie, copie": cada parte imita uma referência real.
// - O MENU é o Menu da Orquestradora do PC trazido para baixo, onde o polegar alcança: konoha-local\web\telas.js 676-753
//   (as seções, desde 29/12 «Ir para / Telas / Contas e máquinas / Ajustes», como a paleta de comandos do VS Code e o Cmd+K
//   do Linear; a busca "Buscar tela ou sessão…", as sessões na busca, "Nada com esse nome.", o item que ainda não existe
//   apagado com a nota, no fim do grupo) e 746-750 (setas e Enter andam pela lista); o CSS do app.css 321-330 (.menu-busca,
//   .menu-secao, .menu-item, a nota à direita em números tabulares); o desenho em konoha-local\design\DIRECAO.md 222-225
//   (Raycast, action panel: busca em cima, itens em seções). No celular vira folha que sobe de baixo, como a folha do
//   próprio app (#folhaFundo, index.html .folha / .pega) e a sheet do iOS com o puxador (Apple HIG, sheets: grabber).
// - O RODAPÉ é o nav de hoje (index.html, a regra `nav{…}` e `nav button{…}`), com 4 botões em vez de 7, como a barra de
//   abas do iOS (Apple HIG, tab bars). O ponto sem número do Contas é o "ponto --acao no Menu" do Konoha
//   (DIRECAO.md 157-159: "só para PC desligado, conta no limite, erro de envio"), posto onde a coisa se resolve.
// - O CHAT abre a conversa da central (o Hokage), na ordem da especificação 2.5: a orquestra publicada, a central de um PC
//   ligado com o nome hokage/maestro antes (a regra _MAESTRO do konoha-local\galeria.py 40: ^(hokage|maestro)), e a última
//   conhecida. O selo de falas novas conta como o WhatsApp (as falas depois da última vista).
// Todo texto de fora entra por esc(); nada de innerHTML com dado de fora sem escapar.
(function (raiz) {
"use strict";

const ABAS_DO_MENU = ["Workflows", "Hoje", "Pedir", "Copias", "Feed", "Claude", "Ajustes"];
const CHAVE_VISTO = "seaninho.chat.visto";     // {id, t, sessao}: a última fala vista na conversa do Hokage
const CHAVE_HOKAGE = "seaninho.chat.hokage";   // {pc, t}: quando o Hokage foi visto aberto pela última vez (o "Visto por último")
const CHAVE_MAESTRO = "seaninho.maestro";      // o ultimoMaestro da página ({pc, sessao, cwd}), só lido aqui
const NOTA_V24 = "precisa do agente 0.9.0.14";
const MAX_SESSOES_BUSCA = 12;
const LIMIAR_ARRASTO = 80;                     // px para baixo no puxador: a folha fecha
const TETO_NAO_LIDAS = 99;

const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]));
const arr = v => Array.isArray(v) ? v : [];
const obj = v => !!v && typeof v === "object" && !Array.isArray(v);
const txt = v => (v == null ? "" : String(v));
const pad = n => String(n).padStart(2, "0");
// sem acento nem caixa (o "semAcento" do telas.js 679): "Trânçoso" acha "tranc"
const semAcento = s => txt(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const pcCurto = pc => (typeof window !== "undefined" && window.KonohaVilas) ? window.KonohaVilas.curto(txt(pc)) : (txt(pc).length > 11 && txt(pc).includes("-") ? txt(pc).split("-")[0] : txt(pc));   // 09/12: Konoha / Suna
// a pasta pessoal (o Lista.grupoDe da página: C:\dev\pessoal\…) ou a sessão que a página já marcou
const ehPessoal = s => !!(obj(s) && (s.pessoal === true || /\\dev\\pessoal(\\|$)/.test(txt(s.cwd).replace(/\//g, "\\").toLowerCase())));
const tituloDe = s => txt(obj(s) && (s.titulo || s.nome)).trim() || "Sessão";

// ---- os ícones do rodapé (traço 1.9, como os de hoje; a cola copia para o HTML estático) ------------------------
const ICONES = {
  inicio: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/></svg>`,
  // o balão do botão Sessões de hoje
  chat: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 4V16h0A1.5 1.5 0 0 1 4 14.5z"/><path d="M8 9h8M8 12h5" stroke-linecap="round"/></svg>`,
  // ⇄ em traço (a troca de modo e de conta)
  contas: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h14.5M15 4.5 18.5 8 15 11.5"/><path d="M20 16H5.5M9 12.5 5.5 16 9 19.5"/></svg>`,
  // ☰ em traço
  menu: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M4.5 7h15M4.5 12h15M4.5 17h15"/></svg>`,
  lupa: `<svg class="mo-lupa" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/></svg>`,
};
// O rodapé inteiro, exatamente como a cola põe no index.html (o HTML fica estático na página, para a casca velha sem este
// módulo não ficar sem rodapé). #nAsk continua existindo (a página o preenche), escondido de vez pelo CSS daqui e pelo
// style na própria tag (a página sem este módulo também não o mostra solto dentro do Menu).
function rodapeHtml() {
  return `<nav id="nav" class="hidden">
  <button data-tab="Inicio" class="on">${ICONES.inicio}<span>Início</span><span class="n hidden" id="nInicio"></span></button>
  <button data-tab="Chat">${ICONES.chat}<span>Chat</span><span class="n hidden" id="nChat"></span><span class="n lote hidden" id="nChatLote"></span></button>
  <button data-tab="Contas">${ICONES.contas}<span>Contas</span><span class="n ponto hidden" id="nContas"></span></button>
  <button data-tab="Menu" aria-haspopup="dialog" aria-expanded="false" aria-controls="menuOrq">${ICONES.menu}<span>Menu</span><span class="n hidden" id="nWf"></span><span class="hidden" id="nAsk" style="display:none"></span></button>
</nav>`;
}

// ---- as contas puras ---------------------------------------------------------------------------------------------
// O botão do rodapé que fica aceso para a aba aberta. As abas que moram no Menu acendem o Menu. "Chat" só é aba quando
// não há Hokage (o #tabChat vazio); com o Hokage, a conversa abre por cima e nenhuma aba muda.
function botaoDaAba(aba) {
  if (aba === "Inicio" || aba === "Contas" || aba === "Chat") return aba;
  return ABAS_DO_MENU.includes(aba) ? "Menu" : null;
}

// A sessão de um PC pela id publicada: a id inteira (sem caixa, o mesmaSessao do mosaico.js 37) ou o começo único de 8+
// letras (o maestro às vezes guarda só o começo: o sinalDaSessao do workflows.js 1209-1220).
function acharSessao(sessoes, pc, sid) {
  const s = txt(sid).toLowerCase();
  if (!s || !pc) return null;
  const doPc = arr(sessoes).filter(x => obj(x) && x.pc === pc && x.id);
  const exata = doPc.find(x => txt(x.id).toLowerCase() === s);
  if (exata) return exata;
  if (s.length < 8) return null;
  const k = doPc.filter(x => txt(x.id).toLowerCase().startsWith(s));
  return k.length === 1 ? k[0] : null;
}
// 0 = hokage, 1 = maestro, 2 = outra central (a regra _MAESTRO do galeria.py 40, com o "spinner" do título tirado, 32)
function nivelNome(s) {
  let melhor = 2;
  for (const n of [s && s.nome, s && s.titulo]) {
    const m = /^(hokage|maestro)(?:[-_ ·].*)?$/.exec(txt(n).replace(/^[^\p{L}\p{N}_([]+/u, "").trim().toLowerCase());
    if (m) melhor = Math.min(melhor, m[1] === "hokage" ? 0 : 1);
  }
  return melhor;
}
// Qual conversa o Chat abre (especificação 2.5). {orquestra: o orquestraDe da página ({pc, sessao}), centrais: o
// Mosaico.centrais ([{pc, sessao}]), sessoes: todasSessoes(), ultimo: o ultimoMaestro ({pc, sessao}), online(pc)}.
// Devolve {pc, id} (id = a da lista) ou {pc, id, velho: true} (a última conhecida) ou null (o #tabChat vazio).
// A última conhecida só vale se a sessão ainda está na lista (o PC desligado mostra a última lista dele); fechada no PC
// ligado, o #tabChat oferece "Reabrir" (a conversa de uma sessão fora da lista abriria como "Fechada").
function centralParaChat(o) {
  o = obj(o) ? o : {};
  const ss = arr(o.sessoes), on = pc => (typeof o.online === "function" ? !!o.online(pc) : true);
  const q = o.orquestra;
  if (obj(q) && q.pc && q.sessao) {
    const s = acharSessao(ss, q.pc, q.sessao);
    if (s) return {pc: s.pc, id: txt(s.id)};
  }
  const cand = [];
  for (const c of arr(o.centrais)) {
    if (!obj(c) || !c.pc || !on(c.pc)) continue;
    const s = acharSessao(ss, c.pc, c.sessao);
    if (s && !cand.includes(s)) cand.push(s);
  }
  if (cand.length) {
    const h = cand.map((s, i) => ({s, i, n: nivelNome(s)})).sort((a, b) => a.n - b.n || a.i - b.i)[0].s;
    return {pc: h.pc, id: txt(h.id)};
  }
  const u = o.ultimo;
  if (obj(u) && u.pc && (u.sessao || u.id)) {
    const s = acharSessao(ss, u.pc, u.sessao || u.id);
    if (s) return {pc: s.pc, id: txt(s.id), velho: true};
  }
  return null;
}

// Falas novas desde a vista: as do Claude e as das sessões no grupo ("claude" e "sessao"); as minhas ("eu") e os avisos
// (ferramentas, limite…) não contam. Vista fora da lista = 0, a não ser que venha a hora dela (vistoT, em s): aí contam as
// falas depois dessa hora (a conversa publicada tem só as últimas falas e a vista pode ter saído da janela). Teto 99.
function naoLidas(conversa, vistoId, vistoT) {
  const c = arr(conversa).filter(obj), vid = txt(vistoId);
  if (!vid) return 0;
  const i = c.findIndex(x => txt(x.id) === vid);
  let depois;
  if (i >= 0) depois = c.slice(i + 1);
  else if (Number(vistoT) > 0) depois = c.filter(x => Number(x.t) > Number(vistoT));
  else return 0;
  return Math.min(TETO_NAO_LIDAS, depois.filter(x => x.de === "claude" || x.de === "sessao").length);
}

// 23/12 (a v67, a rodada 2 da central, o item 10): o selo conta o que o chat mostra, a conversa sem os bastidores (o
// Chat.conversaDe: o TESTE e a passagem com o turno da central, o retomador, o «No response requested.»), e não a crua: a
// fala escondida não chama o Arthur para o chat. Sem o chat.js (a casca velha, um teste sem ele), a crua, como antes. O
// visto (marcarLido) segue com a crua: a vista que ficou escondida conta pela hora dela (o vistoT do naoLidas)
let chatDoNode;
function moduloChat() {
  if (raiz.Chat) return raiz.Chat;
  if (chatDoNode === undefined) {
    chatDoNode = null;
    if (typeof module !== "undefined" && module.exports && typeof require === "function") {
      try { chatDoNode = require("./chat.js"); } catch (e) { /* sem o chat.js */ }
    }
  }
  return chatDoNode;
}
function conversaVisivel(s) {
  if (!obj(s) || !Array.isArray(s.conversa)) return [];
  const Ch = moduloChat();
  if (Ch && typeof Ch.conversaDe === "function") {
    try { return arr(Ch.conversaDe(s)); } catch (e) { /* a crua */ }
  }
  return s.conversa;
}
// as falas novas da sessão s desde a vista, na conversa que o chat mostra
const naoLidasDe = (s, vistoId, vistoT) => naoLidas(conversaVisivel(s), vistoId, vistoT);

// As escolhas de fundo que o ⚙ › Aparência já tem (fundo.js: ESCOLHAS e ROTULO), no Menu como as do Menu do PC (telas.js:
// «Automático, pela hora», «Dia na folhagem», «Noite de gravura»), com o nome do celular
const FUNDOS = [["auto", "🌗", "Automático, pela hora"], ["dia", "☀", "Vila de dia"], ["noite", "🌙", "Vila de noite"], ["pergaminho", "📜", "Pergaminho"]];
// As seções do Menu. dados: {nWf, nSessoes, nDecisoes, nEntregasNovas, temV24, temPreferencias, prefResumo, temChatReserva,
// chatReservaNota, temEmDia, emDiaNota, temTarefas, tarefasDestino ("tarefas" | "andamento" | ""), temCustos, custosNota,
// fundo, pcs: [{pc, nome, modo}], vps: [pc], centrais (14/12: ver
// secaoHokage)}. Item: {id, icone, texto, nota, arg?, busca?, fica?, apagado?, notaApagado?}.
// 07/12 (o cético do pedido, F6): como no Menu do Konoha (telas.js:687 e :693), a busca acha "Preferências" (só com o
// módulo na página), "Contas" (os itens de cada PC dizem "Contas e IA") e "pergaminho"/"fundo" (a Aparência)
// 29/12 (pedido do Arthur, 09h04: «Deixa esse menu mais organizadinho e tire a batelada e as faixas de iA também»): o mesmo
// desenho do Menu do PC, copiado da paleta de comandos do VS Code e do Cmd+K do Linear: grupos curtos com título, na ordem
// de uso («Ir para», «Telas», «Contas e máquinas», «Ajustes»), a nota à direita, nenhum item repetido e nada morto no meio
// (o apagado vai para o fim do grupo). Saiu a «Batelada»: o «Decisões» abre a tela dos lotes (a do 🍃 do chat da central),
// e a busca por «batelada» e «lote» acha ele. O celular não tem as faixas de uso de IA, o Planejador, a Apresentação nem as
// Conexões, e por isso não as mostra; o que só ele tem (Workflows, Hoje, Pedir, Cópias, Novidades, o chat reserva, as
// Revisões, os Meus pedidos, o Computadores, a VPS, os Blocos do Início e o Atualizar agora) fica no grupo do mesmo jeito.
function secoes(dados) {
  const d = obj(dados) ? dados : {};
  const n = v => Math.max(0, Math.floor(Number(v) || 0));
  const nota = v => (n(v) ? String(n(v)) : "");
  const v24 = !!d.temV24;
  const dep = it => (v24 ? it : {...it, apagado: true, notaApagado: NOTA_V24});
  const vivosPrimeiro = its => [...its.filter(i => !i.apagado), ...its.filter(i => i.apagado)];   // nada morto no meio do caminho
  const ne = n(d.nEntregasNovas), nd = n(d.nDecisoes);
  // 29/12 (o cético do pedido): o «Pedidos na fila» diz o lugar a que leva de verdade (o card Tarefas ou o Andamento do Início)
  // e some sem nenhum dos dois; a página de antes (sem o tarefasDestino) segue com o «no card Tarefas» de sempre
  const destino = d.tarefasDestino === undefined ? (d.temTarefas ? "tarefas" : "") : txt(d.tarefasDestino);
  const notaFila = {tarefas: "no card Tarefas", andamento: "no Andamento"}[destino] || "";
  const irPara = [
    // o que chegou enquanto você não olhava (emdia.js: a folha do «Em dia» do chat da central), com o número de hoje
    ...(d.temEmDia ? [{id: "emdia", icone: "📥", texto: "Ficar em dia", nota: txt(d.emDiaNota), busca: "em dia novidades chegou"}] : []),
    // os lotes de decisões do Hokage: a tela dos lotes (a do 🍃 do chat da central), com os que esperam («2 esperando», a
    // frase do Menu do PC)
    dep({id: "decisoes", icone: "🗳", texto: "Decisões", nota: nd ? `${nd} esperando` : "nada esperando", busca: "batelada lote lotes pendentes"}),
    // a fila do Hokage: o card Tarefas rodando do Início (tarefas.js), como o «Pedidos na fila» do PC
    ...(notaFila ? [{id: "tarefas", icone: "⏱", texto: "Pedidos na fila", nota: notaFila, busca: "tarefas rodando fila andamento"}] : []),
    dep({id: "entregas", icone: "📦", texto: "Entregas", nota: ne ? (ne === 1 ? "1 nova" : `${ne} novas`) : ""}),
    // 29/12 (o cético do pedido; o Menu do PC tem o mesmo): o cartão que juntou os custos, achado pelo Menu e pela busca; a
    // nota é o % da chave do IA Hub («chave 8%»), como a do PC
    ...(d.temCustos ? [{id: "custos", icone: "💰", texto: "Custos", nota: txt(d.custosNota),
      busca: "custo gasto dinheiro dolar chave hub escrivao gemini central reserva vps"}] : []),
    {id: "sessoes", icone: "💬", texto: "Todos os ninjas", nota: nota(d.nSessoes), busca: "lista sessoes"},
  ];
  const telas = [
    {id: "workflows", icone: "🧭", texto: "Workflows", nota: nota(d.nWf)},
    {id: "hoje", icone: "📅", texto: "Hoje", nota: ""},
    {id: "pedir", icone: "✨", texto: "Pedir", nota: ""},
    {id: "copias", icone: "📋", texto: "Cópias", nota: ""},
    {id: "novidades", icone: "🔔", texto: "Novidades", nota: ""},
    // 11/12: o chat reserva (chat_reserva.js; só com o módulo na página): a conversa do IA Hub ou do Nemotron quando a
    // central está fora; a nota é o modelo da conversa aberta ou «fechado»
    ...(d.temChatReserva ? [{id: "chat_reserva", icone: "🛟", texto: "Chat reserva", nota: txt(d.chatReservaNota)}] : []),
    dep({id: "revisoes", icone: "✓", texto: "Revisões", nota: ""}),
    dep({id: "pedidos", icone: "📝", texto: "Meus pedidos", nota: ""}),
  ];
  const vps = [...new Set(arr(d.vps).filter(v => typeof v === "string" && v))].sort((a, b) => a.localeCompare(b));
  const pcs = arr(d.pcs).filter(p => obj(p) && p.pc).slice().sort((a, b) => txt(a.pc).localeCompare(txt(b.pc)));
  const contas = [
    ...pcs.map(p => ({id: "contas", icone: "🔀", texto: ["Contas e IA", txt(p.nome) || pcCurto(p.pc), txt(p.modo)].filter(Boolean).join(" · "), nota: "",
      arg: p.pc, busca: "conta do claude modo da ia"})),
    {id: "computadores", icone: "💻", texto: "Computadores", nota: ""},
    ...vps.map(pc => ({id: "vps", icone: "☁", texto: vps.length > 1 ? `Atividade da VPS · ${pcCurto(pc)}` : "Atividade da VPS", nota: "", arg: pc})),
  ];
  const fundo = FUNDOS.some(([v]) => v === d.fundo) ? d.fundo : "";
  const ajustes = [
    ...(d.temPreferencias ? [{id: "preferencias", icone: "📌", texto: "Preferências", nota: txt(d.prefResumo), busca: "do hokage"}] : []),
    // as escolhas de fundo: o toque troca e o Menu fica aberto, com o «em uso» andando (o fica do Menu do PC)
    ...(fundo ? FUNDOS.map(([v, icone, texto]) => ({id: "fundo", icone, texto, nota: v === fundo ? "em uso" : "", arg: v, fica: true, busca: "aparencia fundo"})) : []),
    {id: "mostrar", icone: "👁", texto: "Blocos do Início", nota: ""},
    {id: "ajustes", icone: "⚙", texto: "Todos os ajustes", nota: "notificações", busca: "notificacoes avisos aparencia fundo vila de dia de noite pergaminho"},   // 07/12: o fundo e o Hokage no alto do Ajustes
    {id: "atualizar", icone: "↻", texto: "Atualizar agora", nota: ""},
  ];
  const hokage = secaoHokage(d.centrais);
  // 29/12 (o cético do pedido): «Contas e máquinas» (no PC, «Contas e conexões»: lá o grupo tem as Conexões, que o celular
  // não tem; aqui são as contas de cada PC, os Computadores e a VPS)
  return [...(hokage ? [hokage] : []), ["Ir para", vivosPrimeiro(irPara)], ["Telas", vivosPrimeiro(telas)], ["Contas e máquinas", contas], ["Ajustes", ajustes]];
}
// 14/12 (pedido do Arthur às 17h09, pelo celular: «Quero o Hokage que win aqui.»): o Chat abre a central do WIN; a do
// notebook fica à parte (desde 17/12 com o nome do PC, o Kazekage), nesta seção no alto do Menu (e na busca). centrais: [{pc, id, nome, nota,
// principal}] (a página dá o nome e a nota, pelo Pcs.centrais, só com a sessão aberta). Só com duas ou mais: com uma, o
// Chat já abre ela. A principal primeiro; o toque abre a conversa pelo mesmo "sessao" da busca.
function secaoHokage(lista) {
  const cs = arr(lista).filter(c => obj(c) && txt(c.pc) && txt(c.id) && txt(c.nome).trim());
  if (cs.length < 2) return null;
  const ordem = [...cs.filter(c => c.principal), ...cs.filter(c => !c.principal)];
  return ["Hokage", ordem.map(c => ({id: "sessao", icone: "🎼", texto: txt(c.nome).trim(), nota: txt(c.nota), arg: {pc: txt(c.pc), id: txt(c.id)}}))];
}

const ESTADO_NOTA = {perguntando: "espera você", trabalhando: "trabalhando"};
// O filtro da busca (telas.js 709-716): sem a busca, as seções como estão; com ela, só os itens cujo texto tem todas as
// palavras (sem acento) e, no fim, a seção "Sessões" (título, nome, pasta ou PC). A sessão pessoal entra com o 🔒, como
// na lista (o celular é só do Arthur). [] = nada achado ("Nada com esse nome.").
// nomeDe(s) (opcional, 07/12, o cético do pedido, F1): o nome que a página dá à sessão (a central diz "Hokage", não o título
// automático do Claude Code): entra na busca e no texto do resultado
function filtrar(secs, q, sessoes, nomeDe) {
  const termos = semAcento(q).split(" ").filter(Boolean);
  if (!termos.length) return arr(secs);
  const bate = t => { const x = semAcento(t); return termos.every(w => x.includes(w)); };
  const out = [];
  for (const sec of arr(secs)) {
    const [titulo, itens] = arr(sec);
    const achados = arr(itens).filter(i => obj(i) && bate(`${txt(i.texto)} ${txt(i.busca)}`));   // 29/12: e as palavras de busca do item (o «busca» do Menu do PC)
    if (achados.length) out.push([titulo, achados]);
  }
  const nome = s => { if (typeof nomeDe !== "function") return ""; try { return txt(nomeDe(s)); } catch (e) { return ""; } };
  const ss = arr(sessoes).filter(s => obj(s) && s.id && s.pc && bate([nome(s), s.titulo, s.nome, s.pasta, s.pc, pcCurto(s.pc)].map(txt).join(" ")))
    .slice(0, MAX_SESSOES_BUSCA);
  if (ss.length) {
    out.push(["Ninjas", ss.map(s => {
      const pessoal = ehPessoal(s);
      const nota = [pcCurto(s.pc), s.desligado ? "PC desligado" : ESTADO_NOTA[s.estado] || ""].filter(Boolean).join(" · ");
      return {id: "sessao", icone: pessoal ? "🔒" : "💬", texto: nome(s).trim() || tituloDe(s), nota, arg: {pc: s.pc, id: txt(s.id)}, pessoal};
    })]);
  }
  return out;
}
// Os itens que se escolhem, na ordem da tela (os apagados ficam de fora): o índice daqui é o data-mo-k do HTML.
const achatar = secs => arr(secs).flatMap(sec => arr(arr(sec)[1]).filter(i => obj(i) && !i.apagado));

// A lista (as seções e os itens), sozinha: é ela que se refaz a cada letra da busca.
function htmlLista(secs, o) {
  o = obj(o) ? o : {};
  const ativo = Math.max(0, Math.floor(Number(o.ativo) || 0));
  let k = 0, g = 0;
  const partes = [];
  for (const sec of arr(secs)) {
    const [titulo, itens] = arr(sec);
    const lista = arr(itens).filter(obj);
    if (!lista.length) continue;
    const sid = `mo-s-${g++}`;
    partes.push(`<div class="mo-grupo" role="group" aria-labelledby="${sid}"><div class="mo-secao" id="${sid}">${esc(titulo)}</div>`
      + lista.map(it => {
        const apagado = !!it.apagado, nota = apagado ? txt(it.notaApagado) : txt(it.nota);
        const icone = `<span class="mo-ico" aria-hidden="true">${esc(it.icone)}</span>`;
        const corpo = `${icone}<span class="mo-t">${esc(it.texto)}</span>${nota ? `<small class="mo-nota">${esc(nota)}</small>` : ""}`;
        if (apagado) return `<button type="button" class="mo-item apagado" role="option" aria-disabled="true" aria-selected="false" tabindex="-1">${corpo}</button>`;
        const eu = k++;
        return `<button type="button" class="mo-item${eu === ativo ? " ativo" : ""}" role="option" id="mo-i-${eu}" data-mo-k="${eu}" aria-selected="${eu === ativo}" tabindex="-1">${corpo}</button>`;
      }).join("") + `</div>`);
  }
  return partes.length ? partes.join("") : `<p class="mo-nada" role="status">Nada com esse nome.</p>`;
}
// A folha inteira: o puxador, o título com ✕, a busca (sem foco automático: o teclado não sobe sozinho) e a lista.
function htmlMenu(secs, o) {
  o = obj(o) ? o : {};
  return `<div class="mo-folha" tabindex="-1">`
    + `<div class="mo-cabeca" data-mo-puxar><div class="mo-pega" aria-hidden="true"></div>`
    + `<div class="mo-topo"><h2 class="mo-h">Menu</h2><button type="button" class="mo-x" data-mo-fechar aria-label="Fechar o menu">✕</button></div></div>`
    + `<div class="mo-busca-c">${ICONES.lupa}<input class="mo-busca" type="text" inputmode="search" enterkeyhint="go" autocomplete="off" autocapitalize="off"`
    + ` spellcheck="false" placeholder="Buscar tela ou ninja…" aria-label="Buscar tela ou ninja" role="combobox" aria-expanded="true"`
    + ` aria-controls="mo-lista" aria-autocomplete="list" value="${esc(o.q)}"></div>`
    + `<div class="mo-lista${o.realce ? " realce" : ""}" id="mo-lista" role="listbox" aria-label="Telas e ninjas">${htmlLista(secs, o)}</div></div>`;
}

// "às 08:12", "ontem às 08:12" ou "em 05/12 às 08:12" (o relógio do aparelho)
function quandoTxt(t, agora) {
  const d = new Date(Number(t)), a = new Date(agora == null ? Date.now() : Number(agora));
  if (!Number(t) || !Number.isFinite(d.getTime())) return "";
  const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const dia = x => `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`;
  if (dia(d) === dia(a)) return `às ${hm}`;
  const ontem = new Date(a.getTime()); ontem.setDate(ontem.getDate() - 1);
  if (dia(d) === dia(ontem)) return `ontem às ${hm}`;
  return `em ${pad(d.getDate())}/${pad(d.getMonth() + 1)} às ${hm}`;
}
// O #tabChat sem o Hokage aberto (especificação 2.5). o: {ultimo ({pc, sessao}), pcLigado, quando ("às 08:12"), nome
// ("Hokage"), rosto (HTML da página: o Orq.ocio), aberto (o Hokage voltou enquanto a tela estava aqui)}.
function htmlChatVazio(o) {
  o = obj(o) ? o : {};
  const nome = esc(txt(o.nome) || "Hokage"), u = obj(o.ultimo) ? o.ultimo : null, pc = u && u.pc ? pcCurto(u.pc) : "";
  const rosto = txt(o.rosto) || `<span class="no-rosto" aria-hidden="true">${ICONES.chat}</span>`;
  if (o.aberto) {
    return `<div class="no-chatv">${rosto}<p class="no-chatv-t">O ${nome} está aberto.</p>`
      + `<button type="button" class="btn no-chatv-bt" data-chat-abrir>Abrir a conversa</button>`
      + `<button type="button" class="no-chatv-todas" data-chat-todas>Ver todos os ninjas ›</button></div>`;
  }
  let linhas;
  if (pc) {
    linhas = `<p class="no-chatv-s">Visto por último no ${esc(pc)}${o.quando ? " " + esc(o.quando) : ""}.</p>`
      + (o.pcLigado ? "" : `<p class="no-chatv-s">O ${esc(pc)} está sem sinal agora: o Reabrir volta quando ele ligar.</p>`);
  } else linhas = `<p class="no-chatv-s">Nenhuma conversa do ${nome} foi vista neste celular ainda.</p>`;
  return `<div class="no-chatv">${rosto}<p class="no-chatv-t">O ${nome} não está aberto agora.</p>${linhas}`
    + (pc && o.pcLigado ? `<button type="button" class="btn no-chatv-bt" data-chat-reabrir="${esc(u.pc)}">Reabrir o ${nome} no ${esc(pc)}</button>` : "")
    + `<button type="button" class="no-chatv-todas" data-chat-todas>Ver todos os ninjas ›</button></div>`;
}

// ---- o CSS (a cola junta no #estiloV24) ----------------------------------------------------------------------------
const CSS = `
/* 07/12: o rodapé de 4 (nav_orq.js): Início · Chat · Contas · Menu, alvos maiores que os 7 de antes; o rótulo apagado em
   --muted (~7:1 sobre o rodapé), e não --faint (~3,6:1): DIRECAO §1, texto ≥ 4,5:1 */
nav button{min-height:48px;font-size:11.5px;letter-spacing:.1px;color:var(--muted)}
nav .n.ponto{min-width:0;width:10px;height:10px;padding:0;top:3px;left:calc(50% + 9px);line-height:0;box-shadow:0 0 0 2px rgba(8,20,46,.92)}
/* 29/12 (o cético do pedido): os lotes que esperam no Chat com outra cara, o chip dourado «🍃2» à esquerda do ícone (a cor do
   🍃 do chat); o vermelho do lado direito fica só para as falas novas, e zera ao abrir a conversa */
nav .n.lote{left:auto;right:calc(50% + 9px);padding:0 5px 0 3px;background:var(--gold);color:#241A02;font-weight:700;letter-spacing:0}
#nAsk{display:none!important}
html.mo-trava{overflow:hidden}
/* a folha do Menu (o Menu do Konoha, telas.js 676-753 e app.css 321-330, como folha que sobe de baixo) */
#menuOrq{position:fixed;inset:0;z-index:7;display:flex;flex-direction:column;justify-content:flex-end;background:rgba(0,0,0,0);transition:background-color .22s ease}
#menuOrq.mo-aberto{background:rgba(0,0,0,.5)}
#menuOrq .mo-folha{position:relative;display:flex;flex-direction:column;width:100%;max-width:560px;margin:0 auto;max-height:86vh;max-height:86dvh;
  box-sizing:border-box;padding-bottom:var(--bottom,0px);background:#10264F;border-radius:18px 18px 0 0;box-shadow:0 -10px 30px rgba(0,0,0,.45);
  transform:translateY(100%);transition:transform .22s cubic-bezier(.2,.8,.2,1);outline:none}
#menuOrq.mo-aberto .mo-folha{transform:none}
#menuOrq .mo-folha.mo-arrastando{transition:none}
.mo-cabeca{flex:none;padding:6px 16px 0;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}
.mo-pega{width:38px;height:5px;border-radius:999px;background:var(--stroke-2);margin:2px auto 6px}
.mo-topo{display:flex;align-items:center;justify-content:space-between;gap:8px}
.mo-h{margin:0;font-size:20px;font-weight:700;color:var(--ink);text-transform:none;letter-spacing:0}   /* o h2 da página é caixa-alta pequena */
.mo-x{flex:none;display:grid;place-items:center;width:44px;height:44px;margin-right:-8px;border-radius:50%;font-size:17px;color:var(--muted);background:var(--glass)}
.mo-busca-c{flex:none;position:relative;padding:8px 16px 6px}
.mo-lupa{position:absolute;left:28px;top:50%;width:18px;height:18px;margin-top:-8px;color:var(--muted);pointer-events:none}
.mo-busca{display:block;width:100%;box-sizing:border-box;min-height:44px;padding:10px 12px 10px 38px;font-size:16px;border-radius:12px;
  border:1px solid var(--stroke-2);background:rgba(255,255,255,.07);color:var(--ink);outline:none;-webkit-appearance:none;appearance:none}
.mo-busca::placeholder{color:var(--muted);opacity:1}
.mo-busca:focus-visible{border-color:var(--gold)}
.mo-lista{flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:2px 8px 14px}
.mo-secao{padding:14px 8px 4px;font-size:12px;font-weight:650;letter-spacing:.5px;text-transform:uppercase;color:var(--muted)}
.mo-item{display:flex;align-items:center;gap:12px;width:100%;min-height:48px;padding:6px 8px;box-sizing:border-box;border:0;border-radius:12px;
  background:none;text-align:left;font-size:16px;color:var(--ink)}
.mo-item:active{background:var(--glass-2)}
.mo-lista.realce .mo-item.ativo{background:var(--glass-2);box-shadow:inset 0 0 0 1px var(--stroke-2)}
.mo-item:focus-visible{outline:2px solid var(--gold);outline-offset:-2px}
.mo-ico{flex:none;width:26px;text-align:center;font-size:18px}
.mo-t{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mo-nota{flex:0 1 auto;max-width:48%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;color:var(--muted);font-variant-numeric:tabular-nums}
.mo-item.apagado{color:var(--muted);cursor:default}
.mo-item.apagado .mo-ico{opacity:.55}
.mo-item.apagado .mo-nota{font-style:italic}
.mo-nada{margin:0;padding:18px 8px;color:var(--muted);text-align:center}
@media (prefers-reduced-motion:reduce){#menuOrq,#menuOrq .mo-folha{transition:none}}
/* o Chat sem o Hokage aberto (#tabChat) */
.no-chatv{display:flex;flex-direction:column;align-items:center;gap:8px;padding:44px 8px 24px;text-align:center}
.no-chatv .orq-ocio{width:84px;height:84px}
.no-rosto{display:grid;place-items:center;width:84px;height:84px;border-radius:50%;background:var(--glass-2);color:var(--muted)}
.no-rosto svg{width:40px;height:40px}
.no-chatv-t{margin:6px 0 0;font-size:19px;font-weight:700;color:var(--ink)}
.no-chatv-s{margin:0;max-width:330px;font-size:15px;line-height:1.4;color:var(--muted)}
.no-chatv-bt{width:100%;max-width:340px;min-height:48px;margin-top:12px}
.no-chatv-todas{min-height:44px;padding:0 12px;font-weight:600;color:var(--gold-2)}
`;

// ---- a tela (só no navegador) ----------------------------------------------------------------------------------------
let C = null;
const ligados = new WeakSet();   // os elementos (e o documento) que já têm os ouvintes daqui: ligar() duas vezes não dobra
const st = {aberto: false, q: "", ativo: 0, realce: false, secs: [], opcoes: [], arrasto: null, fecharT: 0, voltar: null};
const docDe = () => (C && C.doc) || (typeof document !== "undefined" ? document : null);
const guardar = (k, v) => { try { if (C && C.store) C.store.set(k, v); else raiz.localStorage.setItem(k, v); } catch (e) { /* sem armazenamento */ } };
const ler = k => { try { return (C && C.store ? C.store.get(k) : raiz.localStorage.getItem(k)) || ""; } catch (e) { return ""; } };
const lerJson = k => { const v = ler(k); if (!v) return null; try { return JSON.parse(v); } catch (e) { return null; } };
const calmo = () => { try { return !!(raiz.matchMedia && raiz.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; } };
const chamar = (f, ...a) => { try { return typeof f === "function" ? f(...a) : undefined; } catch (e) { return undefined; } };
const sessoesAgora = () => arr(chamar(C && C.sessoes));
const botaoMenu = () => { const d = docDe(); return d && d.querySelector("nav button[data-tab='Menu']"); };

// A central da hora ({pc, id} ou {pc, id, velho}), para o Chat e para o bloco de limite do Início.
function centralAgora() {
  const c = C ? chamar(C.central) : null;
  return obj(c) && c.pc && c.id ? {pc: c.pc, id: txt(c.id), ...(c.velho ? {velho: true} : {})} : null;
}
function lerVisto() {
  const v = ler(CHAVE_VISTO);
  if (!v) return null;
  if (v[0] === "{") { try { const j = JSON.parse(v); return obj(j) && j.id ? {id: txt(j.id), t: Number(j.t) || 0, sessao: txt(j.sessao)} : null; } catch (e) { return null; } }
  return {id: v, t: 0, sessao: ""};
}
// Quando o Hokage foi visto aberto (para o "Visto por último … às 08:12"); grava no máximo uma vez por minuto
function lembrarHokage(c) {
  if (!c || c.velho) return;
  const a = lerJson(CHAVE_HOKAGE), agora = Date.now();
  if (obj(a) && a.pc === c.pc && agora - (Number(a.t) || 0) < 60000) return;
  guardar(CHAVE_HOKAGE, JSON.stringify({pc: c.pc, t: agora}));
}

function marcar(nome) {
  const d = docDe();
  if (!d) return;
  const alvo = botaoDaAba(nome);
  d.querySelectorAll("nav button[data-tab]").forEach(b => {
    const on = b.dataset.tab === alvo;
    b.classList.toggle("on", on);
    if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
}

// O nome do selo do Chat para o leitor de tela: as falas novas do Hokage e os lotes de decisões que esperam você
// (29/12: os lotes vieram do selo do Início, junto com a saída do bloco da Batelada). "" = nada.
function rotuloChat(falas, lotes) {
  const f = Math.max(0, Math.floor(Number(falas) || 0)), l = Math.max(0, Math.floor(Number(lotes) || 0));
  return [f ? (f === 1 ? "1 fala nova" : `${f} falas novas`) : "", l ? (l === 1 ? "1 lote esperando você" : `${l} lotes esperando você`) : ""]
    .filter(Boolean).join(" e ");
}
// Os selos do rodapé: #nChat (falas novas na conversa do Hokage e, desde 29/12, os lotes que esperam você) e #nContas (o
// ponto, com o motivo para o leitor de tela)
function pintarSelos() {
  const d = docDe();
  if (!d || !C) return;
  const nChat = d.getElementById("nChat");
  if (nChat) {
    let n = 0;
    const c = centralAgora();
    if (c) {
      lembrarHokage(c);
      const s = acharSessao(sessoesAgora(), c.pc, c.id), v = lerVisto();
      n = s && v ? naoLidasDe(s, v.id, v.t) : 0;   // a conversa que o chat mostra (a rodada 2, o item 10)
    }
    // 29/12: os lotes que esperam (o 🍃 no alto da conversa da central). Desde os consertos do cético do pedido, no chip
    // dourado «🍃N» (#nChatLote), à parte do vermelho das falas novas: abrir o chat zera as falas e os lotes ficam até a
    // resposta, sem o vermelho parecer travado. Na página de antes (sem o #nChatLote), somam no número, como era.
    const lotes = Math.max(0, Math.floor(Number(chamar(C.lotes)) || 0)), nLote = d.getElementById("nChatLote");
    const falas = nLote ? n : n + lotes, total = Math.min(TETO_NAO_LIDAS, falas);
    const t = total ? String(total) : "";
    if (nChat.textContent !== t) nChat.textContent = t;
    nChat.classList.toggle("hidden", !total);
    if (total) nChat.setAttribute("aria-label", nLote ? rotuloChat(n, 0) : rotuloChat(n, lotes)); else nChat.removeAttribute("aria-label");
    if (nLote) {
      const tl = lotes ? `🍃${Math.min(TETO_NAO_LIDAS, lotes)}` : "";
      if (nLote.textContent !== tl) nLote.textContent = tl;
      nLote.classList.toggle("hidden", !lotes);
      if (lotes) nLote.setAttribute("aria-label", rotuloChat(0, lotes)); else nLote.removeAttribute("aria-label");
    }
  }
  const nC = d.getElementById("nContas");
  if (nC) {
    const a = chamar(C.alertaContas), on = !!(obj(a) && a.ponto);
    nC.classList.toggle("hidden", !on);
    if (nC.textContent) nC.textContent = "";
    if (on) {
      const m = txt(a.motivo) || "Atenção nas contas";
      nC.setAttribute("role", "img"); nC.setAttribute("aria-label", m); nC.title = m;
    } else { nC.removeAttribute("role"); nC.removeAttribute("aria-label"); nC.removeAttribute("title"); }
  }
  if (C.chatVazio && chamar(C.aba) === "Chat") pintarChatVazio();
}
// A conversa da central foi desenhada: a última fala dela vira a "vista" (só a do Hokage que o Chat abre)
function marcarLido(s) {
  if (!obj(s)) return;
  const d = docDe();
  if (d && d.visibilityState === "hidden") return;   // o app no fundo não lê (como o WhatsApp): marca quando voltar à tela
  const c = centralAgora();
  if (c && !(c.pc === s.pc && txt(c.id).toLowerCase() === txt(s.id).toLowerCase())) return;
  const conv = arr(s.conversa).filter(x => obj(x) && txt(x.id));
  const ult = conv[conv.length - 1];
  if (ult) {
    const v = lerVisto();
    if (!v || v.id !== txt(ult.id)) guardar(CHAVE_VISTO, JSON.stringify({id: txt(ult.id), t: Number(ult.t) || 0, sessao: txt(s.id)}));
  }
  pintarSelos();
}

function pintarChatVazio() {
  const el = C && C.chatVazio;
  if (!el) return;
  const daPagina = chamar(C.ultimo), u = obj(daPagina) ? daPagina : lerJson(CHAVE_MAESTRO);
  const ultimo = obj(u) && u.pc ? u : null;
  let ligado = false;
  if (ultimo) {
    if (typeof C.online === "function") ligado = !!chamar(C.online, ultimo.pc);
    else {   // sem o online da página: o modo publicado no Menu ("Sem sinal" = desligado)
      const dd = chamar(C.dados), p = arr(obj(dd) ? dd.pcs : []).find(x => obj(x) && x.pc === ultimo.pc);
      ligado = !!p && !/sem sinal/i.test(txt(p.modo));
    }
  }
  const visto = lerJson(CHAVE_HOKAGE);
  const quando = ultimo && obj(visto) && visto.pc === ultimo.pc ? quandoTxt(visto.t) : "";
  // personagens 08/12: o Naruto (a central); 09/12: o Kazekage quando a última central foi a do notebook (Suna)
  const suna = !!(ultimo && raiz.Personagens && typeof raiz.Personagens.doNotebook === "function" && raiz.Personagens.doNotebook({pc: ultimo.pc}));
  const rosto = !(raiz.Orq && typeof raiz.Orq.ocio === "function") ? ""
    : suna ? raiz.Orq.ocio({tam: "g", rotulo: "O Kazekage em repouso", central: "kazekage"})
    : raiz.Orq.ocio({tam: "g", rotulo: "O Hokage em repouso", central: true});
  const agoraC = centralAgora();   // o Hokage voltou com a tela aqui (a última conhecida de um PC desligado não conta)
  const html = htmlChatVazio({ultimo, pcLigado: ligado, quando, nome: txt(chamar(C.nome)) || "Hokage", rosto, aberto: !!(agoraC && !agoraC.velho)});
  if (el._noHtml !== html) { el._noHtml = html; el.innerHTML = html; }
}

// ---- a folha do Menu ----
function pintarLista() {
  const d = docDe(), menu = C && C.menu;
  if (!d || !menu || !st.aberto) return;
  const secs = filtrar(st.secs, st.q, sessoesAgora(), C && C.nomeDe);
  st.opcoes = achatar(secs);
  st.ativo = Math.min(st.ativo, Math.max(0, st.opcoes.length - 1));
  const lista = menu.querySelector(".mo-lista");
  if (!lista) return;
  lista.innerHTML = htmlLista(secs, {ativo: st.ativo});
  lista.classList.toggle("realce", st.realce);
  realcar(false);
}
function realcar(rolar) {
  const menu = C && C.menu;
  if (!menu) return;
  const busca = menu.querySelector(".mo-busca"), lista = menu.querySelector(".mo-lista");
  menu.querySelectorAll(".mo-item[data-mo-k]").forEach(b => {
    const on = Number(b.dataset.moK) === st.ativo;
    b.classList.toggle("ativo", on);
    b.setAttribute("aria-selected", String(on));
  });
  if (lista) lista.classList.toggle("realce", st.realce);
  const el = menu.querySelector(`#mo-i-${st.ativo}`);
  if (busca) { if (st.realce && el) busca.setAttribute("aria-activedescendant", el.id); else busca.removeAttribute("aria-activedescendant"); }
  if (rolar && el && el.scrollIntoView) el.scrollIntoView({block: "nearest"});
}
// O teclado do iPhone (a busca com foco): a camada acompanha a parte visível da tela (o visualViewport, como o
// ajustarAltura do chat no index.html), para a lista não ficar atrás do teclado. Sem teclado, nada muda.
function ajustarTeclado() {
  const menu = C && C.menu, vv = raiz.visualViewport;
  if (!menu || !vv || !st.aberto) return;
  const f = menu.querySelector(".mo-folha"), teclado = (raiz.innerHeight || 0) - vv.height - vv.offsetTop;
  if (teclado > 80) {
    menu.style.top = Math.max(0, vv.offsetTop) + "px"; menu.style.height = vv.height + "px"; menu.style.bottom = "auto";
    if (f) f.style.maxHeight = Math.round(vv.height * 0.86) + "px";
  } else soltarTeclado();
}
function soltarTeclado() {
  const menu = C && C.menu;
  if (!menu) return;
  menu.style.top = menu.style.height = menu.style.bottom = "";
  const f = menu.querySelector(".mo-folha");
  if (f) f.style.maxHeight = "";
}
function abrirMenu() {
  const d = docDe(), menu = C && C.menu;
  if (!d || !menu) return false;
  clearTimeout(st.fecharT);
  st.aberto = true; st.q = ""; st.ativo = 0; st.realce = false;
  st.voltar = d.activeElement;
  st.secs = secoes(chamar(C.dados) || {});
  st.opcoes = achatar(st.secs);
  menu.innerHTML = htmlMenu(st.secs, {q: "", ativo: 0});
  menu.classList.remove("hidden");
  d.documentElement.classList.add("mo-trava");
  const b = botaoMenu();
  if (b) b.setAttribute("aria-expanded", "true");
  if (calmo()) menu.classList.add("mo-aberto");
  else {
    const r = raiz.requestAnimationFrame || (f => setTimeout(f, 16));
    menu.classList.remove("mo-aberto");
    void menu.offsetHeight;   // a folha começa embaixo e sobe (só transform e opacidade)
    r(() => { if (st.aberto) menu.classList.add("mo-aberto"); });
  }
  const f = menu.querySelector(".mo-folha");
  if (f && f.focus) f.focus({preventScroll: true});   // o foco na folha (teclado do iPad), sem subir o teclado do iPhone
  return true;
}
function fecharMenu() {
  const d = docDe(), menu = C && C.menu;
  if (!menu || !st.aberto) return;
  st.aberto = false; st.arrasto = null;
  if (d) d.documentElement.classList.remove("mo-trava");
  menu.classList.remove("mo-aberto");
  const b = botaoMenu();
  if (b) b.setAttribute("aria-expanded", "false");
  const dentro = d && menu.contains(d.activeElement);
  const fim = () => { if (!st.aberto) { menu.classList.add("hidden"); menu.innerHTML = ""; soltarTeclado(); } };
  clearTimeout(st.fecharT);
  if (calmo()) fim(); else st.fecharT = setTimeout(fim, 230);
  if (dentro) { const v = st.voltar && st.voltar.isConnected ? st.voltar : b; if (v && v.focus) v.focus({preventScroll: true}); }
}
const menuAberto = () => st.aberto;
function usar(k) {
  const it = st.opcoes[k];
  if (!it) return;
  if (it.fica) {   // 29/12: a escolha de fundo troca com o Menu aberto e o «em uso» anda (o fica do Menu do PC)
    chamar(C.acao, it.id, it.arg);
    st.secs = secoes(chamar(C.dados) || {});
    pintarLista();
    const d = docDe(), f = C.menu && C.menu.querySelector(".mo-folha");   // o botão tocado foi refeito: o foco fica na folha
    if (d && f && f.focus && !C.menu.contains(d.activeElement)) f.focus({preventScroll: true});
    return;
  }
  fecharMenu();
  chamar(C.acao, it.id, it.arg);
}

// O Chat e o Menu do rodapé: true = já tratado (a página não troca de aba); false = a página mostra a aba "Chat" (o
// #tabChat, já pintado aqui).
function interceptar(nome) {
  if (!C) return false;
  if (nome === "Menu") { if (st.aberto) fecharMenu(); else abrirMenu(); return true; }
  if (nome === "Chat") {
    if (st.aberto) fecharMenu();
    const c = centralAgora();
    if (c) { lembrarHokage(c); chamar(C.abrir, c.pc, c.id); return true; }
    pintarChatVazio();
    return false;
  }
  return false;
}

// ctx: {doc, nav, menu (#menuOrq), chatVazio (#tabChat), store, aba(), mostrarAba(nome), central(), abrir(pc,id),
// reabrirHokage(pc), dados(), acao(id, arg), sessoes(), alertaContas()} e, se a página der, {ultimo(), online(pc), nome(),
// lotes() (29/12: os lotes de decisões que esperam você, no selo do Chat)}.
function ligar(ctx) {
  C = obj(ctx) ? ctx : {};
  const d = docDe();
  if (!d) return;
  const menu = C.menu;
  if (menu && !ligados.has(menu)) {
    ligados.add(menu);
    menu.addEventListener("click", e => {
      if (e.target === menu) return fecharMenu();   // o toque fora da folha
      if (e.target.closest("[data-mo-fechar]")) return fecharMenu();
      const it = e.target.closest("[data-mo-k]");
      if (it) usar(Number(it.dataset.moK));
    });
    menu.addEventListener("input", e => {
      if (!e.target.matches(".mo-busca")) return;
      st.q = e.target.value; st.ativo = 0; st.realce = !!st.q.trim();
      pintarLista();
    });
    menu.addEventListener("keydown", e => {
      if (!st.aberto) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (!st.opcoes.length) return;
        if (st.realce) st.ativo = (st.ativo + (e.key === "ArrowDown" ? 1 : -1) + st.opcoes.length) % st.opcoes.length;
        st.realce = true;
        return realcar(true);
      }
      if (e.key === "Enter" && !e.isComposing && (e.target.matches(".mo-busca") || e.target.matches(".mo-folha"))) {
        e.preventDefault();
        return usar(st.ativo);
      }
      if (e.key === "Tab") {   // o foco fica dentro da folha (aria-modal): ✕ e busca
        const fs = [...menu.querySelectorAll(".mo-x, .mo-busca")];
        if (!fs.length) return;
        const i = fs.indexOf(d.activeElement);
        e.preventDefault();
        fs[(i + (e.shiftKey ? -1 : 1) + fs.length) % fs.length].focus();
      }
    });
    // arrastar o puxador para baixo fecha (a sheet do iOS); menos que o limiar, volta
    menu.addEventListener("pointerdown", e => {
      const cab = e.target.closest("[data-mo-puxar]");
      if (!cab || e.target.closest("[data-mo-fechar]") || (e.button != null && e.button > 0)) return;
      const f = menu.querySelector(".mo-folha");
      if (!f) return;
      st.arrasto = {y0: e.clientY, dy: 0, id: e.pointerId, f};
      try { cab.setPointerCapture(e.pointerId); } catch (x) { /* sem captura */ }
      f.classList.add("mo-arrastando");
    });
    menu.addEventListener("pointermove", e => {
      const a = st.arrasto;
      if (!a || e.pointerId !== a.id) return;
      a.dy = Math.max(0, e.clientY - a.y0);
      a.f.style.transform = a.dy ? `translateY(${a.dy}px)` : "";
    });
    const soltar = e => {
      const a = st.arrasto;
      if (!a || e.pointerId !== a.id) return;
      st.arrasto = null;
      a.f.classList.remove("mo-arrastando");
      a.f.style.transform = "";
      if (e.type === "pointerup" && a.dy >= LIMIAR_ARRASTO) fecharMenu();
    };
    menu.addEventListener("pointerup", soltar);
    menu.addEventListener("pointercancel", soltar);
  }
  const vv = raiz.visualViewport;
  if (vv && !ligados.has(vv)) { ligados.add(vv); vv.addEventListener("resize", ajustarTeclado); vv.addEventListener("scroll", ajustarTeclado); }
  if (!ligados.has(d)) {
    ligados.add(d);
    d.addEventListener("keydown", e => {
      if (e.key === "Escape" && st.aberto) { e.preventDefault(); e.stopPropagation(); fecharMenu(); }
    }, true);
  }
  const cv = C.chatVazio;
  if (cv && !ligados.has(cv)) {
    ligados.add(cv);
    cv.addEventListener("click", e => {
      const re = e.target.closest("[data-chat-reabrir]");
      if (re) return chamar(C.reabrirHokage, re.dataset.chatReabrir);
      if (e.target.closest("[data-chat-abrir]")) { const c = centralAgora(); if (c) chamar(C.abrir, c.pc, c.id); return; }
      if (e.target.closest("[data-chat-todas]")) chamar(C.mostrarAba, "Claude");
    });
  }
  marcar(chamar(C.aba) || "Inicio");
  pintarSelos();
}

const NavOrq = {ABAS_DO_MENU, ICONES, CSS, NOTA_V24, CHAVE_VISTO, CHAVE_HOKAGE, LIMIAR_ARRASTO, FUNDOS,
  botaoDaAba, acharSessao, centralParaChat, naoLidas, naoLidasDe, conversaVisivel, rotuloChat, secoes, filtrar, achatar, htmlLista, htmlMenu, htmlChatVazio, quandoTxt,
  rodapeHtml, semAcento, ehPessoal, esc,
  ligar, interceptar, centralAgora, marcar, pintarSelos, marcarLido, abrirMenu, fecharMenu, menuAberto};
if (typeof module !== "undefined" && module.exports) module.exports = NavOrq;
else raiz.NavOrq = NavOrq;
})(typeof window !== "undefined" ? window : globalThis);
