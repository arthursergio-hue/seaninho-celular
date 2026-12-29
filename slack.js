"use strict";
// O Slack no chat da central, no celular (28/12/2026, a frente «Slack no chat», passo P3; contrato docs/SLACK-NO-CHAT.md do
// konoha-local, §7 e §10, e a nota CONTRATO-slack-chat.md daqui). Pedido do Arthur às 13h4x: «As mensagens que recebermos no
// slack. Dm todas e de grupos as que me citarem entram aqui no chat com a foto e nome de quem mandou. Com link para eu ir até
// a mensgan no slack. Como se fosse um ninja que mandou a mensagem aqui no grupo (chat) posso marcar ela como resposta e vc
// executa ação de acordo.» Pela regra «Monitor e celular compatíveis», o mesmo balão do Konoha (web/slack_chat.js de lá).
//
// «Não crie, copie»: o balão de ninja do grupo.js (o rosto fora do balão, o nome em cima, o .junto que esconde o rosto
// repetido) com a linha de mensagem do próprio Slack (o rosto redondo, o nome em negrito, o selo «APP», a hora miúda, os
// anexos em chip) e a faixa e o selo na berinjela do Slack, nas cores do tema noite do Konoha (o chat do celular é escuro).
//
// O que vem: s.slack da sessão central deste PC (o agente, slack_chat_celular.py, a partir da chave «slack_chat» do retrato
// do Konoha): {v: 1, parado: null | {estado, frase, desde_ts}, itens: [{id, t, hora, chegou, onde, rotulo, nome, bot,
// iniciais, avatar, texto, cortado, arquivos: [{nome, tipo}], vazio, juntas, primeira, pergunta, link, canal_id, ts,
// thread_ts, de_id}], fora, responde?}. O «fora» diz quantas mensagens das últimas 24 h ficaram só no Slack (o teto e os
// 12 KB do PC, o teto do agente): sem corte calado (§10.10), o «+N» as conta e, aberto, diz «+K mensagens mais antigas
// ficaram só no Slack», como o «resto» do PC. Sem o campo (o agente de antes), nada muda na página.
// (29/12, P2b: a reconferência do PC, §4 do contrato) o item pode trazer o «editada» («HH:MM»: o texto já é o novo) e o
// «apagada» (true: o texto é o de antes), e o arquivo, o «tamanho» («2,1 MB»). A editada ganha «editada às HH:MM» ao lado
// da hora; a apagada, «apagada no Slack», o texto em cinza, sem «Abrir no Slack», sem «Copiar link» e sem ↩; o tamanho
// entra no chip. Sem eles (o agente ou o Konoha de antes), o balão fica byte a byte como antes.
//
// Regras:
//   - injetar: só na conversa da central, DEPOIS do filtro dos bastidores (o Chat.montar já filtrou), pela chegada («t»), sem
//     repetir id; as que chegaram antes da fala mais velha mostrada viram «+N mensagens do Slack que chegaram antes · Helena e
//     mais 2», que abre ali mesmo os balões inteiros; o «parado» vira a linha fina «⚠ <frase da tira>» no fim;
//   - (o cético do P3) texto só por textContent: o balão, o «+N» e a tira são nós DOM (a árvore pura do Slack.arvore, posta
//     pelo Slack.enfeitarDom logo depois do innerHTML; no HTML do desenho vai só a casca, com o carimbo do conteúdo). O texto
//     vira nós pelas regras do mrkdwn (o *negrito*, o _itálico_, os emojis; o código e os links como vieram), sem passar por
//     HTML; o ```acao é só código (ninguém no Slack monta uma caixa «🔧 Ação sua» com cara de vir da central);
//   - a foto só https de avatars.slack-edge.com ou secure.gravatar.com, com referrerpolicy="no-referrer"; sem ela, ou se não
//     abrir, as iniciais no círculo (a cor estável de cada pessoa);
//   - «Abrir no Slack» só com o permalink da Seazone (o linkSeguro e a regex do PC); «Copiar link» copia o mesmo;
//   - o ↩ (Responder) só com o "responde": true do bloco (o PC o manda quando o P2 entrar nele: a central entende a marca e
//     o balão do PC também tem o ↩; §22 e §23 do contrato). Sem ele, nem o menu nem o arrasto respondem a um balão do Slack. Com
//     ele, manda à central o texto da seção «resposta» do slack-chat-casos.json, SEMPRE direto (o ✨ some: reescreveria a
//     marca); sem reação, sem «Manda», sem fixar (reacoes.js, manda.js e fixadas_msg.js só olham os seus «de»); daqui nada
//     vai ao Slack.
(function (raiz) {
// ==== a parte pura (sem DOM; o test_slack.cjs roda no node) ===========================================================
const HOSTS_AVATAR = ["avatars.slack-edge.com", "secure.gravatar.com"];   // os «hosts_avatar» do slack-chat-casos.json
// o permalink da Seazone, com o thread_ts (o mesmo RX_LINK do slack_chat.js do PC e o _LINK do slack_chat_celular.py)
const RX_LINK = /^https:\/\/seazone-fund\.slack\.com\/archives\/[A-Z0-9]{6,20}\/p\d{10,20}(?:\?thread_ts=\d{10}\.\d{1,6}(?:&cid=[A-Z0-9]{6,20})?)?$/;
const RX_ID = /^slack:([A-Z0-9]{6,20}):(\d{10}\.\d{1,6})$/;
const RX_CANAL_MARCA = /^[CDG][A-Z0-9]{6,15}$/, RX_TS_MARCA = /^\d{10}\.\d{6}$/, RX_DE_MARCA = /^[UBW][A-Z0-9]{6,15}$/;
const RX_HORA = /^(?:ontem |\d{2}\/\d{2} )?\d{1,2}:\d{2}$/;
const RX_HHMM = /^\d{1,2}:\d{2}$/;
const ESTADOS = ["parada", "pausa", "sem_noticia"];
const ICONE_TIRA = {parada: "⚠", pausa: "⏸", sem_noticia: "🕓"};
const ARQS_MAX = 6;            // chips à vista; o resto vira «+N» (o do PC)
const LONGO_LETRAS = 700, LONGO_LINHAS = 14;   // o «Ler mais» do desenharLinha
const TRECHO_MAX = 80;         // §10.6: o trecho da citação do Slack até 80 (79 + «…»)
const CABECA_MAX = 60;         // «Slack · nome · rótulo» até 60 (o _QUOTE do Konoha aceita 80)
const CHEGOU_S = 600;          // o «chegou HH:MM» só quando passa de 10 min da hora do Slack (os casos «chegou»)
const MAIS_ID = "slack:mais", TIRA_ID = "slack:parado";

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
// (29/12, a junção do P3 com o P2a do Konoha; §23 do contrato) os espaços que se juntam: o \s do JS (com o U+FEFF) mais os
// do Python (\x1c-\x1f e \x85), o mesmo conjunto do umaLinha do slack_chat.js do PC e do slack_chat.uma_linha do servidor
// (a regra única do ↩): o trecho que o celular manda é o mesmo que o PC manda para a mesma mensagem
const umaLinha = s => String(s ?? "").replace(/[\s\x1c-\x1f\x85]+/g, " ").trim();
const curto = (s, n) => { const t = Array.from(umaLinha(s)); return t.length > n ? t.slice(0, n - 1).join("").trimEnd() + "…" : t.join(""); };
const obj = v => !!v && typeof v === "object" && !Array.isArray(v);
const pos = v => (typeof v === "number" && Number.isFinite(v) && v > 0 ? (v > 1e11 ? v / 1000 : v) : 0);
const fnv = t => { let h = 2166136261; for (const c of String(t)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
const dois = n => String(n).padStart(2, "0");

// a foto: só https dos dois hosts (sem usuário, senha nem porta); o resto: "" (as iniciais)
function avatarOk(u) {
  if (typeof u !== "string" || !u || u.length > 300 || /\s/.test(u)) return "";
  try {
    const x = new URL(u);
    return x.protocol === "https:" && !x.username && !x.password && !x.port && HOSTS_AVATAR.includes(x.hostname) ? u : "";
  } catch (e) { return ""; }
}
const linkOk = l => (typeof l === "string" && l.length <= 300 && RX_LINK.test(l) ? l : "");
// o rótulo de onde (os casos «rotulos»): «DM», «DM em grupo», «#canal», «thread em #canal»
function rotuloDe(onde, canal) {
  const c = umaLinha(canal).replace(/^#+/, "");
  if (onde === "grupo") return "DM em grupo";
  if (onde === "canal") return c ? "#" + c : "#canal";
  if (onde === "thread") return "thread em " + (c ? "#" + c : "#canal");
  return "DM";
}
const rotulo = it => curto(obj(it) ? it.rotulo : "", 40) || rotuloDe(obj(it) ? it.onde : "", "");
const selo = it => "Slack · " + rotulo(it);
// as iniciais do nome: a 1ª letra da 1ª e da última palavra, sem o que vem entre parênteses (os casos «iniciais»)
function iniciaisDoNome(nome) {
  const palavras = String(nome ?? "").replace(/\([^)]*\)/g, " ").split(/[\s._-]+/).filter(Boolean);
  const letras = palavras.map(p => Array.from(p).find(c => /\p{L}/u.test(c)) || "").filter(Boolean);
  return letras.length ? (letras[0] + (letras.length > 1 ? letras[letras.length - 1] : "")).toUpperCase() : "?";
}
function iniciais(it) {
  const dele = Array.from(umaLinha(obj(it) ? it.iniciais : "")).filter(c => /\p{L}/u.test(c)).slice(0, 2).join("").toUpperCase();
  return dele || iniciaisDoNome(obj(it) ? it.nome : "");
}
const matiz = it => fnv(umaLinha(obj(it) ? it.de_id : "") || umaLinha(obj(it) ? it.nome : "") || "slack") % 360;
const nomeDe = it => curto(obj(it) ? it.nome : "", 80) || "Slack";
// o ts do Slack em segundos (10 dígitos antes do ponto); 0 sem ele
const tsNum = ts => (typeof ts === "string" && /^\d{10}\.\d{1,6}$/.test(ts) ? Number(ts) : 0);
// a hora local: «HH:MM» hoje, «ontem HH:MM», «DD/MM HH:MM» (os casos «horas»); t em segundos, agora em ms
function horaRel(t, agora) {
  if (!(t > 0)) return "";
  const d = new Date(t * 1000), a = new Date(agora ?? Date.now()), hm = `${dois(d.getHours())}:${dois(d.getMinutes())}`;
  const ontem = new Date(a); ontem.setDate(a.getDate() - 1);
  if (d.toDateString() === a.toDateString()) return hm;
  if (d.toDateString() === ontem.toDateString()) return "ontem " + hm;
  return `${dois(d.getDate())}/${dois(d.getMonth() + 1)} ${hm}`;
}
const hhmm = t => { const d = new Date(t * 1000); return `${dois(d.getHours())}:${dois(d.getMinutes())}`; };
// a hora do Slack: pelo ts (fica certa no dia seguinte: «ontem 11:48»); sem ele, a que o PC mandou
function horaSlack(it, agora) {
  const ts = tsNum(obj(it) ? it.ts : "");
  if (ts) return horaRel(ts, agora);
  const h = umaLinha(obj(it) ? it.hora : "");
  return RX_HORA.test(h) ? h : "";
}
// o «chegou HH:MM»: só quando a chegada (t) passa de 10 min da hora do Slack (os casos «chegou»); sem o ts, o do PC
function chegou(it) {
  if (!obj(it)) return "";
  const ts = tsNum(it.ts), t = pos(it.t);
  if (ts && t) return t - ts > CHEGOU_S ? hhmm(t) : "";
  const c = umaLinha(it.chegou);
  return RX_HHMM.test(c) ? c : "";
}
const juntas = it => { const n = Math.floor(Number(obj(it) ? it.juntas : 0) || 0); return n > 1 ? Math.min(n, 9999) : 1; };
// ---- (29/12, P2b) a editada, a apagada e o tamanho do arquivo (a reconferência do PC, §4 do contrato) --------------------
// O agente só passa o que vale (a hora, o true, o tamanho curto); aqui, a mesma conferência de novo. Sem os campos (o agente
// ou o Konoha de antes, ou a mensagem igual à do Slack), o balão fica como antes, byte a byte (o mesmo carimbo).
const RX_EDITADA = /^(?:[01]?\d|2[0-3]):[0-5]\d$/;
const RX_TAMANHO = /^\d{1,4}(?:[.,]\d{1,2})? ?(?:B|bytes?|[kKMGT]B)$/;
const TAMANHO_MAX = 12;
const APAGADA = "apagada no Slack";
const DICA_APAGADA = "A mensagem foi apagada no Slack. O texto aqui é o que chegou antes.";   // as dicas do PC (o notas do slack_chat.js)
// a apagada: só o true de verdade (vale sobre a editada)
const apagadaDe = it => obj(it) && it.apagada === true;
// a hora da edição («HH:MM», com o zero na frente) ou "" (sem ela, ou na apagada)
function editadaDe(it) {
  if (!obj(it) || apagadaDe(it) || typeof it.editada !== "string") return "";
  const e = it.editada.trim();
  return RX_EDITADA.test(e) ? e.padStart(5, "0") : "";
}
const editadaTexto = h => (h ? `editada às ${h}` : "");
const editadaDica = h => (h ? "A mensagem foi editada no Slack: o texto aqui já é o novo." : "");
// o tamanho do arquivo («2,1 MB») ou "": o número curto com a unidade (o espaço que não quebra vira espaço)
function tamanhoDe(a) {
  if (!obj(a) || typeof a.tamanho !== "string") return "";
  const t = a.tamanho.trim().replace(/[\u00a0\u202f]/g, " ");
  return t.length <= TAMANHO_MAX && RX_TAMANHO.test(t) ? t : "";
}
// os chips dos arquivos: «📎 nome» (o tipo e o tamanho no title; o tamanho também no chip, à parte, para não sumir no corte do
// nome), até ARQS_MAX; o resto em «+N». Na apagada, o title não manda abrir no Slack
function chips(it) {
  const lista = (obj(it) && Array.isArray(it.arquivos) ? it.arquivos : []).filter(a => obj(a) && umaLinha(a.nome));
  const fim = apagadaDe(it) ? " · a mensagem foi apagada no Slack" : " · abra no Slack para ver";
  const vis = lista.slice(0, ARQS_MAX).map(a => {
    const tamanho = tamanhoDe(a);
    return {texto: "📎 " + curto(a.nome, 60),
      dica: umaLinha(a.nome) + (umaLinha(a.tipo) ? ` · ${umaLinha(a.tipo)}` : "") + (tamanho ? ` · ${tamanho}` : "") + fim,
      ...(tamanho ? {tamanho} : {})};
  });
  return {chips: vis, mais: Math.max(0, lista.length - vis.length)};
}
// a mensagem sem texto (§2): «📎 arquivo» (só sem chip com nome), a de app (que só se lê no Slack) e a rajada do mesmo app.
// (29/12, P2b) na apagada, sem o «abra no Slack» (ela não abre mais lá)
function vazioTexto(it) {
  const v = umaLinha(obj(it) ? it.vazio : "").toLowerCase();
  if (!v) return "";
  if (v.startsWith("sem texto")) {
    const n = juntas(it), ap = apagadaDe(it);
    if (n > 1) {
      const p = RX_HORA.test(umaLinha(it.primeira)) ? umaLinha(it.primeira) : "", h = RX_HORA.test(umaLinha(it.hora)) ? umaLinha(it.hora) : "";
      return `${n} mensagens sem texto${p && h && p !== h ? ` (${p} a ${h})` : ""}${ap ? "" : " — abra no Slack"}`;
    }
    return ap ? "sem texto — mensagem de app" : "sem texto — mensagem de app, abra no Slack";
  }
  if (v.startsWith("arquivo")) return chips(it).chips.length ? "" : "📎 arquivo";
  return "";
}
// o título do «+N» (os casos «mais_titulo»; o maisPartes do slack_chat.js do PC): o 1º nome de quem é gente (os `gente`
// primeiros) e o nome inteiro do app; dois de gente com o mesmo 1º nome ficam inteiros; até 3 nomes inteiros, com 4 ou
// mais os 2 primeiros e «e mais K»
function nomesCurtos(nomes, gente) {
  const todos = (Array.isArray(nomes) ? nomes : []).map(x => curto(x, 40)), n = Math.max(0, Math.floor(Number(gente) || 0));
  const lista = [];
  let g = 0;
  todos.forEach((x, k) => { if (x && !lista.includes(x)) { lista.push(x); if (k < n) g++; } });
  const primeiro = lista.map((x, k) => (k < g ? x.replace(/\([^)]*\)/g, " ").trim().split(/\s+/)[0] || x : x));
  const conta = {};
  primeiro.forEach((p, k) => { if (k < g) conta[p] = (conta[p] || 0) + 1; });
  return [...new Set(primeiro.map((p, k) => (k < g && conta[p] > 1 ? lista[k] : p)))];
}
function maisPartes(n, nomes, gente) {
  const k = Math.max(0, Math.floor(Number(n) || 0));
  if (!k) return {base: "", quem: ""};
  const base = k === 1 ? "+1 mensagem do Slack que chegou antes" : `+${k} mensagens do Slack que chegaram antes`;
  const ns = nomesCurtos(nomes, gente);
  const quem = !ns.length ? "" : ns.length === 1 ? ns[0] : ns.length <= 3 ? `${ns.slice(0, -1).join(", ")} e ${ns[ns.length - 1]}`
    : `${ns.slice(0, 2).join(", ")} e mais ${ns.length - 2}`;
  return {base, quem};
}
function maisTexto(n, nomes, gente) {
  const {base, quem} = maisPartes(n, nomes, gente);
  return base && quem ? `${base} · ${quem}` : base;
}
// o texto do balão: o ```acao desarmado (vira bloco de código comum) e a marcação do Slack na do chat (*negrito*, _itálico_,
// os códigos de emoji comuns; o código e os links ficam como vieram): o textoDoSlack do PC (os casos «mrkdwn»)
const textoSeguro = t => String(t ?? "").replace(/^```acao(?![A-Za-z0-9_+#.-])/gim, "```texto");
const EMOJI = {
  "+1": "👍", thumbsup: "👍", "-1": "👎", thumbsdown: "👎", wave: "👋", robot_face: "🤖", warning: "⚠️", moneybag: "💰", link: "🔗",
  left_right_arrow: "↔️", heart: "❤️", hearts: "♥️", blue_heart: "💙", purple_heart: "💜", light_blue_heart: "🩵", green_heart: "💚",
  yellow_heart: "💛", no_entry_sign: "🚫", no_entry: "⛔", blush: "😊", relaxed: "☺️", smile: "😄", smiley: "😃", grinning: "😀",
  slightly_smiling_face: "🙂", wink: "😉", joy: "😂", sweat_smile: "😅", heart_eyes: "😍", smiling_face_with_3_hearts: "🥰",
  thinking_face: "🤔", grimacing: "😬", sob: "😭", cry: "😢", disappointed: "😞", confused: "😕", neutral_face: "😐",
  upside_down_face: "🙃", sunglasses: "😎", partying_face: "🥳", white_check_mark: "✅", heavy_check_mark: "✔️",
  ballot_box_with_check: "☑️", x: "❌", exclamation: "❗", heavy_exclamation_mark: "❗", question: "❓", grey_question: "❔",
  bar_chart: "📊", chart_with_upwards_trend: "📈", chart_with_downwards_trend: "📉", airplane: "✈️", information_source: "ℹ️",
  broom: "🧹", pray: "🙏", tada: "🎉", raised_hands: "🙌", clap: "👏", ok_hand: "👌", muscle: "💪", handshake: "🤝",
  point_right: "👉", point_left: "👈", point_up: "👆", point_down: "👇", eyes: "👀", fire: "🔥", star: "⭐", star2: "🌟",
  sparkles: "✨", zap: "⚡", boom: "💥", rocket: "🚀", house: "🏠", house_with_garden: "🏡", office: "🏢", construction: "🚧",
  hammer_and_wrench: "🛠️", wrench: "🔧", gear: "⚙️", lock: "🔒", unlock: "🔓", key: "🔑", mag: "🔍", bell: "🔔",
  speech_balloon: "💬", email: "📧", envelope: "✉️", phone: "📞", iphone: "📱", computer: "💻", camera: "📷", books: "📚",
  memo: "📝", pencil2: "✏️", pushpin: "📌", paperclip: "📎", page_facing_up: "📄", file_folder: "📁", open_file_folder: "📂",
  calendar: "📅", date: "📅", hourglass: "⌛", hourglass_flowing_sand: "⏳", rotating_light: "🚨", red_circle: "🔴",
  large_green_circle: "🟢", large_yellow_circle: "🟡", large_blue_circle: "🔵", arrow_right: "➡️", arrow_left: "⬅️",
  arrow_up: "⬆️", arrow_down: "⬇️", money_with_wings: "💸", dollar: "💵", stethoscope: "🩺", busts_in_silhouette: "👥",
  bust_in_silhouette: "👤", dog: "🐶", dog2: "🐕", sunny: "☀️", coffee: "☕", "100": "💯", trophy: "🏆", bulb: "💡",
  heavy_plus_sign: "➕", heavy_minus_sign: "➖", new: "🆕", sos: "🆘"};
const RX_PROTEGE = /(```[\s\S]*?(?:```|$)|`[^`\n]+`|https?:\/\/[^\s<>]+)/;
const emojis = t => t.replace(/:([a-z0-9_+'-]{1,40}):(?::skin-tone-[2-6]:)?/g, (x, n) => (Object.prototype.hasOwnProperty.call(EMOJI, n) ? EMOJI[n] : x));
const RX_NEGRITO = /(?<![\p{L}\p{N}*\\])\*([^*\s](?:[^*\n]*[^*\s])?)\*(?![\p{L}\p{N}*])/gu;
const RX_ITALICO = /(?<![\p{L}\p{N}_\\])_([^_*\s](?:[^_*\n]*[^_*\s])?)_(?![\p{L}\p{N}_])/gu;
const negrito = t => t.replace(RX_NEGRITO, "**$1**");
const italico = t => t.replace(RX_ITALICO, "*$1*");
const mrkdwn = t => String(t ?? "").split(RX_PROTEGE).map((p, k) => (k % 2 ? p : italico(negrito(emojis(p))))).join("");
const textoDoSlack = t => mrkdwn(textoSeguro(t));
// o texto plano de uma linha (o chip «Slack · Fulano» do ↩ e a citação no balão dele): os códigos de emoji viram emoji e o
// *negrito* e o _itálico_ do Slack perdem as marcas (o código e os links ficam). Só para mostrar: o que vai à central é o
// texto como veio (a seção «resposta» dos casos)
const plano = t => String(t ?? "").split(RX_PROTEGE).map((p, k) => (k % 2 ? p : emojis(p).replace(RX_NEGRITO, "$1").replace(RX_ITALICO, "$1"))).join("");
// as mensagens que ficaram só no Slack (o «fora» do bloco; o restoTexto do slack_chat.js do PC, a mesma frase)
const foraDe = b => { const n = obj(b) ? b.fora : 0; return Number.isInteger(n) && n > 0 ? Math.min(n, 99999) : 0; };
const restoTexto = k => (k > 0 ? (k === 1 ? "+1 mensagem mais antiga ficou só no Slack" : `+${k} mensagens mais antigas ficaram só no Slack`) : "");
const CORTADO = "o resto do texto está no Slack";

// ---- o ↩ (a seção «resposta» do slack-chat-casos.json; §10.6 e §10.7) ------------------------------------------------
// ↩ Respondendo a (Slack · <nome> · <rótulo>, <HH:MM do Slack>): "<trecho>" — [slack · canal <canal> · ts <ts> · thread
// <thread_ts ou -> · de <de_id ou ->] <texto dele>
// O nome e o rótulo sem vírgula nem parênteses (a cabeça da citação não os aceita), a cabeça até 60; o trecho numa linha, as
// aspas duplas viram simples, até 80 (79 + «…»), vazio = «(sem texto)»; sem o permalink (a central refaz pelo canal e o ts)
// (29/12, a junção; §23) como o reagir.linha_citacao do PC: os parênteses viram colchetes (o CITA do chat.js e o _CITA do
// agente aceitam colchetes) e o rótulo vai até 60 (o nome_de do PC), não até os 40 do selo; a vírgula vira espaço (o CITA
// daqui e o _CITA do agente não aceitam vírgula na cabeça). (29/12, o cético da junção; §24) o PC passou a fazer o mesmo: o ↩
// do PC num nome com vírgula aparecia cru, com a marca, no balão dele aqui
// (29/12, a revisão do PR #114; §5.5) o «:» também sai da cabeça (o slack_chat.TROCA_CABECA do PC): os parênteses viram
// colchetes, e sem os dois-pontos nenhum «[pdf: …]» ou «[imagem: …]» se forma nela (a marca do Slack não cabe: 60 < 64).
// No trecho, os colchetes viram parênteses (o slack_chat.TROCA_TRECHO do PC), depois de juntar os espaços e antes do corte
// (um caractere por outro: o corte conta igual): um «[pdf: C:/…]» escrito no Slack não vira anexo da fala dele no
// conversa._fala do agente, e uma marca «[slack · canal …]» forjada no texto não passa por marca
// (29/12, o cético do item 1; §5.5) e o «<» e o «>» viram «‹» e «›» na cabeça e no trecho (o TROCA_CABECA e o TROCA_TRECHO do
// PC): uma tag aberta no nome e fechada no texto do Slack («<pasted_content», «<ide_opened_file>», «<cross-session-message …>»)
// não se forma na linha, e o conversa.py do agente não a lê como colagem, contexto do editor ou recado de outra sessão
const semTag = s => s.replace(/</g, "‹").replace(/>/g, "›");
const semPar = s => umaLinha(semTag(String(s ?? "").replace(/[,:]/g, " ").replace(/\(/g, "[").replace(/\)/g, "]")));
function trechoResposta(texto) {
  const t = Array.from(semTag(umaLinha(texto).replace(/"/g, "'").replace(/\[/g, "(").replace(/\]/g, ")")));
  if (!t.length) return "(sem texto)";
  return t.length > TRECHO_MAX ? t.slice(0, TRECHO_MAX - 1).join("").trimEnd() + "…" : t.join("");
}
const rotuloResposta = it => curto(obj(it) ? it.rotulo : "", 60) || rotuloDe(obj(it) ? it.onde : "", "");
const cabecaResposta = it => curto(`Slack · ${semPar(nomeDe(it)) || "Slack"} · ${semPar(rotuloResposta(it)) || "DM"}`, CABECA_MAX);
// a hora da citação: o HH:MM da hora do Slack que o PC mandou (a do balão do Konoha; a cabeça da citação só aceita HH:MM:
// o dia do «ontem 11:48» fica de fora); sem ela, a do ts
function horaResposta(it) {
  const h = umaLinha(obj(it) ? it.hora : ""), m = RX_HORA.test(h) ? /(\d{1,2}:\d{2})$/.exec(h) : null;
  if (m) return m[1].padStart(5, "0");
  const ts = tsNum(obj(it) ? it.ts : "");
  return ts ? hhmm(ts) : "";
}
// a marca da mensagem (a mesma regex do «marca_regex» dos casos): null se o canal ou o ts não servem
function marcaResposta(it) {
  if (!obj(it)) return null;
  const canal = umaLinha(it.canal_id), ts = umaLinha(it.ts), th = umaLinha(it.thread_ts), de = umaLinha(it.de_id);
  if (!RX_CANAL_MARCA.test(canal) || !RX_TS_MARCA.test(ts)) return null;
  // (29/12, a junção; §23) o thread igual ao ts (a raiz de uma thread) vai como veio, como o central.marca_slack do PC
  return `[slack · canal ${canal} · ts ${ts} · thread ${RX_TS_MARCA.test(th) ? th : "-"} · de ${RX_DE_MARCA.test(de) ? de : "-"}]`;
}
// {cita, marca}: a citação (o «↩ Respondendo a (…): "…"», como a do Chat.citacao) e a marca que vai antes do texto dele;
// null quando a mensagem não tem como ser citada (sem a hora, o canal ou o ts)
function citacao(it) {
  const marca = marcaResposta(it), hora = horaResposta(it);
  if (!marca || !hora) return null;
  return {cita: `↩ Respondendo a (${cabecaResposta(it)}, ${hora}): "${trechoResposta(obj(it) ? it.texto : "")}"`, marca};
}
// o texto inteiro que vai à central (o «esperado» dos casos): «cita — marca texto»
function resposta(it, dele) {
  const c = citacao(it);
  return c ? `${c.cita} — ${c.marca} ${String(dele ?? "").trim()}` : String(dele ?? "").trim();
}

// ---- os itens e a conversa ---------------------------------------------------------------------------------------------
// os itens do s.slack que servem: o id do Slack, a chegada (t) e o canal e o ts do próprio id; sem repetir; pela chegada
function itensDe(b) {
  if (!obj(b) || !Array.isArray(b.itens)) return [];
  const vistos = new Set(), out = [];
  for (const x of b.itens) {
    if (!obj(x)) continue;
    const id = String(x.id ?? ""), m = RX_ID.exec(id), t = pos(x.t);
    if (!m || !t || vistos.has(id)) continue;
    vistos.add(id);
    out.push({...x, id, t, canal_id: m[1], ts: m[2]});
  }
  return out.sort((a, b) => a.t - b.t);
}
function paradoDe(p) {
  if (!obj(p) || !ESTADOS.includes(p.estado)) return null;
  const frase = curto(p.frase, 300);
  return frase ? {estado: p.estado, frase} : null;
}
// a linha de um item (o "responde" do bloco vai em cada uma: o menu, o arrasto e o citando olham nela)
const linhaDoItem = (it, responde) => ({tipo: "msg", id: it.id, de: "slack", t: it.t, nome: nomeDe(it), texto: String(it.texto ?? ""), slack: it,
  ...(responde === true ? {responde: true} : {})});
// o marcador «+N»: as mensagens (a rajada conta todas as dela, e as `resto` que ficaram só no Slack, o «fora» do bloco) e os
// nomes das mais novas às mais velhas, gente antes dos apps
function marcador(antes, resto = 0, responde = false) {
  const gente = [], apps = [];
  for (const it of [...antes].reverse()) {
    const n = nomeDe(it), lista = it.bot ? apps : gente;
    if (!gente.includes(n) && !apps.includes(n)) lista.push(n);
  }
  const r = Number.isInteger(resto) && resto > 0 ? resto : 0;
  return {tipo: "slack-mais", id: MAIS_ID, t: 0, itens: antes.map(it => linhaDoItem(it, responde)), mais: antes.reduce((a, it) => a + juntas(it), 0) + r,
          nomes: [...gente, ...apps].slice(0, 20), gente: Math.min(gente.length, 20), resto: r};
}
const rotuloDia = () => { const C = typeof module !== "undefined" && module.exports ? require("./chat.js") : raiz.Chat; return C && typeof C.rotuloDia === "function" ? C.rotuloDia : null; };
// As linhas do chat (Chat.montar + Arroba.injetar) com o Slack: só na central (o.central), os balões que chegaram depois da
// fala mais velha mostrada entram pela chegada (depois das falas da mesma hora, como os pedidos do Chat.montar) e os dias são
// refeitos como lá; os de antes vão no «+N», no alto; o «parado», no fim. Sem nada do Slack: a mesma lista (a mesma referência)
function injetar(linhas, s, o = {}) {
  if (!Array.isArray(linhas) || !obj(s) || !obj(s.slack) || !(o && o.central)) return linhas;
  const ja = new Set(linhas.filter(obj).map(l => String(l.id ?? "")));
  const itens = itensDe(s.slack).filter(it => !ja.has(it.id)), parado = paradoDe(s.slack.parado), fora = foraDe(s.slack);
  const responde = s.slack.responde === true;   // o ↩ só com o P2 no PC (o bloco diz)
  if (!itens.length && !parado && !fora) return linhas;
  const tempos = linhas.filter(l => obj(l) && l.tipo === "msg" && pos(l.t)).map(l => pos(l.t));
  const t0 = tempos.length ? Math.min(...tempos) : 0;
  const antes = t0 ? itens.filter(it => it.t < t0) : [], dentro = t0 ? itens.filter(it => it.t >= t0) : itens;
  let out = linhas;
  if (dentro.length) {
    let base = linhas.filter(l => !(obj(l) && l.tipo === "dia"));
    for (const it of dentro) {
      let i = base.length;
      while (i > 0 && (pos(base[i - 1].t) || 0) > it.t) i--;
      base = [...base.slice(0, i), linhaDoItem(it, responde), ...base.slice(i)];
    }
    const rd = rotuloDia();
    if (rd) {
      out = [];
      let dia = "";
      for (const l of base) {
        const d = obj(l) && pos(l.t) ? rd(pos(l.t), o.agora) : "";
        if (d && d !== dia) { out.push({tipo: "dia", id: "dia:" + d, rotulo: d}); dia = d; }
        out.push(l);
      }
    } else out = base;
  }
  if (antes.length || fora) out = [marcador(antes, fora, responde), ...out];   // o «fora»: as que ficaram só no Slack (sem corte calado)
  if (parado) out = [...out, {tipo: "slack-tira", id: TIRA_ID, t: 0, parado}];
  return out;
}

const PURO = {HOSTS_AVATAR, RX_LINK, RX_ID, avatarOk, linkOk, rotuloDe, rotulo, selo, iniciaisDoNome, iniciais, matiz, nomeDe, horaRel,
  horaSlack, chegou, juntas, chips, vazioTexto, nomesCurtos, maisPartes, maisTexto, textoSeguro, mrkdwn, textoDoSlack, EMOJI,
  trechoResposta, cabecaResposta, horaResposta, marcaResposta, citacao, resposta, itensDe, paradoDe, foraDe, restoTexto, CORTADO, plano,
  injetar, marcador, MAIS_ID, TIRA_ID, esc,
  apagadaDe, editadaDe, editadaTexto, editadaDica, tamanhoDe, APAGADA, DICA_APAGADA};

// ==== a tela ===========================================================================================================
// (28/12, o cético do P3) A trava «texto só por textContent» ao pé da letra: o balão, o «+N» e a tira são montados por nós
// DOM. O Slack.linha devolve ao laço do desenharMensagens só a casca da linha (a tag, a classe, o data-id conferido, o
// data-estado da lista fechada e o data-slk-h, o carimbo do conteúdo); o Slack.enfeitarDom(caixa), logo depois do
// innerHTML, põe dentro de cada casca a árvore dela (createElement, setAttribute e createTextNode: nenhum texto do Slack
// passa por HTML). A árvore é pura ([tag, {atributos}, ...filhos]; o filho texto é string): o test_slack.cjs confere nela,
// sem navegador. Qualquer coisa que mude a árvore muda o carimbo, a casca e o HTML do desenho: o desenharMensagens redesenha.
const TAGS = new Set(["div", "span", "i", "b", "img", "a", "button", "strong", "em", "code", "pre"]);
const RX_ATRIB = /^(?:class|id|role|title|href|target|rel|src|alt|width|height|referrerpolicy|loading|decoding|draggable|type|data-[a-z-]+|aria-[a-z]+|--slk-h)$/;
const no = (tag, at, ...filhos) => [tag, at || {}, ...filhos.filter(f => f !== null && f !== undefined && f !== false && f !== "")];
let maisAberto = false;               // o «+N» aberto continua aberto nos redesenhos
const falhas = new Set();             // as fotos que não abriram: ficam nas iniciais (sem pedir de novo a cada desenho)
const pendentes = new Map();          // data-id da casca → os filhos dela (o linha guarda, o enfeitarDom põe e esvazia)
let ctxTela = null;
const ligados = new WeakSet();

// o texto do balão em nós, sem passar por HTML: a marcação do Slack vira a do chat pelo mrkdwn (os casos «mrkdwn», como no
// PC) e a ênfase do chat vira nós como o enfase do markdown.js a desenharia (***x*** <strong><em>, **x** <strong>, *x* <em>,
// com as mesmas bordas). O bloco de código (```…```), o código (`…`) e os links ficam como vieram (o link vira botão pelo
// Links.enfeitarDom, como nos outros balões; o ```acao é só código: nenhuma caixa «🔧 Ação sua»); as quebras de linha ficam
// (o .txt é pre-wrap). O Slack não tem título, lista nem tabela: os «•» e os «1.» ficam como vieram
const RX_FORTE = /\*\*\*(?=\S)([\s\S]*?\S)\*\*\*|\*\*(?=\S)([\s\S]*?\S)\*\*/g;
const RX_EM = /(?<![*\p{L}\p{N}])\*(?=[^\s*])([^*\n]*?[^\s*])\*(?![*\p{L}\p{N}])/gu;
function partesPor(t, rx, emNo) {
  const out = [];
  let i = 0;
  for (const m of t.matchAll(rx)) {
    if (m.index > i) out.push(t.slice(i, m.index));
    out.push(emNo(m));
    i = m.index + m[0].length;
  }
  if (i < t.length) out.push(t.slice(i));
  return out;
}
const ems = t => partesPor(t, RX_EM, m => no("em", {}, m[1]));
const enfaseArvore = t => partesPor(t, RX_FORTE, m => (m[1] !== undefined ? no("strong", {}, no("em", {}, m[1])) : no("strong", {}, ...ems(m[2]))))
  .flatMap(q => (typeof q === "string" ? ems(q) : [q]));
function textoArvore(texto) {
  const out = [];
  mrkdwn(texto).split(RX_PROTEGE).forEach((p, k) => {
    if (!p) return;
    if (!(k % 2)) { out.push(...enfaseArvore(p)); return; }
    if (p.startsWith("```")) out.push(no("pre", {class: "slk-pre"}, no("code", {}, p.slice(3).replace(/```$/, "").replace(/^[A-Za-z0-9_+#.-]*\n/, ""))));
    else if (p.startsWith("`")) out.push(no("code", {class: "slk-code"}, p.slice(1, -1)));
    else out.push(p);
  });
  return out.filter(x => x !== "");
}
const autor = l => (obj(l) && l.de === "slack" && obj(l.slack) ? `${umaLinha(l.slack.canal_id)}|${umaLinha(l.slack.de_id) || umaLinha(l.nome)}` : "");

// a árvore de uma mensagem do Slack (a linha inteira: a casca e o que vai dentro dela)
function balaoArvore(l, ant, ctx = {}) {
  const it = l.slack, id = String(l.id), nome = nomeDe(it), agora = ctx.agora ?? Date.now();
  const junto = !!autor(ant) && autor(ant) === autor(l);
  const av = avatarOk(it.avatar), foto = av && !falhas.has(av)
    ? no("img", {src: av, alt: "", width: "36", height: "36", referrerpolicy: "no-referrer", loading: "lazy", decoding: "async", draggable: "false", "data-slk-foto": ""}) : null;
  const rosto = no("span", {class: "slk-rosto", "aria-hidden": "true"},
    no("span", {class: "slk-circ", "--slk-h": matiz(it)}, no("i", {class: "slk-ini"}, iniciais(it)), foto));
  const hora = horaSlack(it, agora), ch = chegou(it);
  const quando = [
    hora ? no("span", {class: "slk-hora", title: `Hora da mensagem no Slack${ch ? ` · chegou aqui às ${ch}` : ""}`}, hora) : null,
    ch ? no("span", {class: "slk-chegou", title: `Chegou aqui às ${ch}: a leitura do Slack atrasou${hora ? ` (no Slack, ${hora})` : ""}`}, `chegou ${ch}`) : null,
    it.pergunta === true ? no("span", {class: "slk-perg", title: "Parece uma pergunta para você"}, "pergunta") : null].filter(Boolean);
  // (29/12, P2b) a editada e a apagada: o selo miúdo logo depois da hora (o «Editada» do WhatsApp e o «edited» do Telegram
  // ficam ao lado da hora); fora do .slk-quando, para quebrar sozinho a 320 px, e à vista também no .junto (é desta mensagem)
  const apagada = apagadaDe(it), ed = editadaDe(it);
  const estado = apagada ? no("span", {class: "slk-ap", title: DICA_APAGADA}, APAGADA)
    : ed ? no("span", {class: "slk-ed", title: editadaDica(ed)}, editadaTexto(ed)) : null;
  const cab = no("div", {class: "slk-cab"}, no("span", {class: "slk-selo"}, selo(it)), quando.length ? no("span", {class: "slk-quando"}, ...quando) : null, estado);
  const quem = no("div", {class: "gr-nome slk-quem"}, no("span", {class: "gr-n slk-nome", title: umaLinha(it.nome) || nome}, nome),
    it.bot === true ? no("span", {class: "slk-app", title: "Mensagem de um app do Slack"}, "app") : null);
  const texto = String(it.texto ?? ""), corpo = [];
  if (texto.trim()) {
    const longo = texto.length > LONGO_LETRAS || texto.split("\n").length > LONGO_LINHAS;
    const aberto = !!(ctx && typeof ctx.aberto === "function" && ctx.aberto(id));
    corpo.push(no("div", {class: `txt slk-txt${longo && !aberto ? " longo" : ""}`}, ...textoArvore(texto)));
    if (longo) corpo.push(no("button", {class: "mais", "data-mais": id}, aberto ? "Mostrar menos" : "Ler mais"));
    if (it.cortado === true) corpo.push(no("div", {class: "slk-cortado"}, CORTADO));
  }
  const cs = chips(it);
  // o chip com o tamanho (29/12, P2b): o nome (que se corta) e o « · 2,1 MB» (que fica) em dois pedaços; sem o tamanho, o de antes
  const chip = c => (c.tamanho
    ? no("span", {class: "slk-arq slk-arq-tam", title: c.dica}, no("span", {class: "slk-arq-n"}, c.texto), no("span", {class: "slk-arq-t"}, ` · ${c.tamanho}`))
    : no("span", {class: "slk-arq", title: c.dica}, c.texto));
  if (cs.chips.length) corpo.push(no("div", {class: "slk-arqs"}, ...cs.chips.map(chip),
    cs.mais ? no("span", {class: "slk-arq slk-arq-mais"}, `+${cs.mais}`) : null));
  const vz = vazioTexto(it);
  if (vz && !texto.trim()) corpo.push(no("div", {class: "slk-vazio"}, vz));
  const link = linkOk(it.link);
  // (29/12, P2b) a apagada não abre mais no Slack: sem «Abrir no Slack» e sem «Copiar link» (o link daria em nada)
  const acoes = apagada ? null : link
    ? no("div", {class: "slk-acoes"},
      no("a", {class: "slk-bt slk-abrir", href: link, target: "_blank", rel: "noopener noreferrer", title: "Abrir a mensagem no Slack"}, "Abrir no Slack"),
      no("button", {type: "button", class: "slk-bt slk-copiar", "data-slk-copiar": link, "aria-label": "Copiar link da mensagem do Slack", title: "Copiar link"}, "🔗"))
    : no("div", {class: "slk-acoes"}, no("span", {class: "slk-sem-link"}, "sem o link desta mensagem"));
  if (ctx && typeof ctx.registrar === "function") ctx.registrar({...l, texto, nome});
  return no("div", {class: `linha-msg ele grupo gr-slack${junto ? " junto" : ""}${it.bot === true ? " slk-bot" : ""}${apagada ? " slk-apagada" : ""}`, "data-id": id},
    no("span", {class: "resp-icone", "aria-hidden": "true"}),
    no("div", {class: "bolha gr-bolha slk-bolha"}, rosto, cab, quem, ...corpo, acoes));
}
function maisArvore(l, ctx) {
  const t = maisPartes(l.mais, l.nomes, l.gente), titulo = t.quem ? `${t.base} · ${t.quem}` : t.base;
  let dentro = null;
  if (maisAberto) {
    const resto = Number.isInteger(l.resto) && l.resto > 0 ? l.resto : 0, filhos = [];
    if (resto) filhos.push(no("div", {class: "slk-dentro-resto"}, restoTexto(resto)));
    let ant = null;
    for (const x of Array.isArray(l.itens) ? l.itens : []) {
      if (!obj(x) || x.de !== "slack" || !obj(x.slack)) continue;
      filhos.push(balaoArvore(x, ant, ctx)); ant = x;
    }
    filhos.push(no("button", {type: "button", class: "slk-recolher", "data-slk-mais": "", "aria-controls": "slkDentro", "aria-expanded": "true"}, "recolher ▴"));
    dentro = no("div", {class: "slk-dentro", id: "slkDentro", role: "group", "aria-label": "Mensagens do Slack que chegaram antes"}, ...filhos);
  }
  return no("div", {class: `slk-mais${maisAberto ? " aberto" : ""}`, "data-id": MAIS_ID},
    no("button", {type: "button", class: "slk-mais-bt", "data-slk-mais": "", "aria-controls": maisAberto ? "slkDentro" : null, "aria-expanded": String(maisAberto),
      title: maisAberto ? "Recolher as mensagens" : "Ver as mensagens inteiras, com foto e texto"},
      no("span", {class: "slk-mais-t"}, titulo), no("span", {class: "slk-mais-seta", "aria-hidden": "true"}, maisAberto ? "▴" : "▾")),
    dentro);
}
function tiraArvore(l) {
  const p = l.parado;
  return no("div", {class: "aviso slk-tira", "data-id": TIRA_ID, "data-estado": p.estado, role: "status"},
    no("span", {}, no("i", {class: "slk-tira-ico", "aria-hidden": "true"}, ICONE_TIRA[p.estado] || "⚠"), no("b", {class: "slk-tira-selo"}, "Slack"), ` ${p.frase}`));
}
// a árvore da linha, ou null (não é do Slack: a página desenha como sempre). ctx = {aberto(id), registrar(l), agora}
function arvore(l, ant, ctx = {}) {
  if (!obj(l)) return null;
  if (l.tipo === "slack-mais") return maisArvore(l, ctx || {});
  if (l.tipo === "slack-tira") return obj(l.parado) && ESTADOS.includes(l.parado.estado) ? tiraArvore(l) : null;
  if (l.de !== "slack" || !obj(l.slack)) return null;
  return balaoArvore(l, ant, ctx || {});
}
// a casca da linha (o HTML que o laço do desenharMensagens junta): só a raiz da árvore, pelo esc, e o carimbo dos filhos,
// que ficam esperando o enfeitarDom
function casca(a) {
  const [tag, at, ...filhos] = a;
  pendentes.set(String(at["data-id"]), filhos);
  const attrs = Object.entries(at).filter(([k, v]) => RX_ATRIB.test(k) && !k.startsWith("--") && v !== null && v !== undefined && v !== false)
    .map(([k, v]) => ` ${k}="${esc(v)}"`).join("");
  return `<${tag}${attrs} data-slk-h="${fnv(JSON.stringify(filhos))}"></${tag}>`;
}
// "" (não é do Slack) ou a casca da linha
function linha(l, ant, ctx = {}) {
  const a = arvore(l, ant, ctx);
  return a && TAGS.has(a[0]) ? casca(a) : "";
}
// um nó da árvore em DOM: o texto por createTextNode, os atributos da lista fechada por setAttribute (o href só o permalink
// da Seazone, o src só a foto dos dois hosts), a cor do rosto pela propriedade --slk-h
function criar(doc, n) {
  if (typeof n === "string") return doc.createTextNode(n);
  if (!Array.isArray(n) || !TAGS.has(n[0])) return null;
  const [tag, at, ...filhos] = n, e = doc.createElement(tag);
  for (const [k, v] of Object.entries(obj(at) ? at : {})) {
    if (v === null || v === undefined || v === false || !RX_ATRIB.test(k)) continue;
    if ((k === "href" && !linkOk(v)) || (k === "src" && !avatarOk(v))) continue;
    if (k === "--slk-h") { if (e.style && typeof e.style.setProperty === "function") e.style.setProperty(k, String(Math.floor(Number(v)) || 0)); continue; }
    e.setAttribute(k, String(v));
  }
  for (const f of filhos) { const c = criar(doc, f); if (c) e.appendChild(c); }
  return e;
}
// Depois do innerHTML do desenharMensagens (antes do Links.enfeitarDom): cada casca do Slack ganha os seus nós. Devolve
// quantas montou; as que ficaram sem árvore guardada (não deveria) ficam vazias
function enfeitarDom(raiz) {
  if (!raiz || typeof raiz.querySelectorAll !== "function") return 0;
  const doc = raiz.ownerDocument || (typeof document !== "undefined" ? document : null);
  let n = 0;
  if (doc) {
    for (const el of raiz.querySelectorAll("[data-slk-h]")) {
      const filhos = pendentes.get(el.getAttribute("data-id") || "");
      if (!filhos) continue;
      try { el.replaceChildren(...filhos.map(f => criar(doc, f)).filter(Boolean)); n++; } catch (e) { /* um balão estranho não derruba o chat */ }
    }
  }
  pendentes.clear();
  return n;
}

// o ↩ só com o "responde" do bloco (o P2 no PC; §22 e §23 do contrato): sem ele, nem o menu nem o arrasto respondem ao Slack.
// (29/12, P2b) a apagada também não responde (a mensagem não existe mais lá: a central não teria o que fazer com ela)
const respondivel = l => obj(l) && l.de === "slack" && obj(l.slack) && l.responde === true && !apagadaDe(l.slack);
// o chip da resposta e o que vai (o responderA da página chama): null se a linha não é do Slack, sem o "responde" ou sem
// como citar
function citando(l) {
  if (!respondivel(l)) return null;
  const c = citacao(l.slack);
  if (!c) return null;
  const it = l.slack, tx = umaLinha(plano(it.texto));   // o chip mostra o texto plano; a citação (c.cita) leva o de como veio
  return {id: String(l.id), nome: `Slack · ${nomeDe(it)}`, texto: tx || vazioTexto(it) || "sem texto", mini: "", cita: c.cita, marca: c.marca, slack: true};
}
// (29/12, o cético do 2º PR) a citação que já estava na caixa quando a mensagem foi conferida como apagada não sai: o mandar()
// da página pergunta antes de limpar a caixa (o servidor do PC recusa com a mesma frase, a do servidor.py do konoha-local).
// Olha o bloco da sessão (s.slack), não só a tela: a mensagem dentro do «+N» fechado não está desenhada
const CITA_APAGADA = "A mensagem foi apagada no Slack: tire a citação";
function citacaoApagada(c, s) {
  if (!obj(c) || c.slack !== true || !obj(s) || !obj(s.slack)) return false;
  const id = String(c.id ?? "");
  return itensDe(s.slack).some(it => it.id === id && apagadaDe(it));
}
// o texto que vai à central com o chip do Slack: a marca antes do texto dele (o «—» da citação já vem antes dela)
const comMarca = (c, texto) => (obj(c) && c.slack && c.marca ? `${c.marca} ${String(texto ?? "")}` : String(texto ?? ""));

function avisar(msg, o) { if (ctxTela && typeof ctxTela.avisar === "function") ctxTela.avisar(msg, o || {}); }
function copiar(link) {
  const L = raiz.Links;
  if (L && typeof L.copiarLink === "function") return L.copiarLink(null, link);
  return Promise.resolve().then(() => navigator.clipboard.writeText(link)).then(() => avisar("✓ Link copiado", {ok: true}), () => avisar("Não consegui copiar o link.", {erro: true}));
}
function tocar(e) {
  const el = e.target && e.target.closest ? e.target.closest("[data-slk-mais], [data-slk-copiar]") : null;
  if (!el || !ctxTela) return;
  e.preventDefault(); e.stopPropagation();   // o toque no botão não é toque no balão (nem nas reações)
  if (typeof ctxTela.arrastouHa === "function" && ctxTela.arrastouHa() < 350) return;   // o fim de um arrasto não toca
  if (el.hasAttribute("data-slk-mais")) {
    maisAberto = !maisAberto;
    if (typeof ctxTela.redesenhar === "function") ctxTela.redesenhar();
    const doc = ctxTela.doc || (typeof document !== "undefined" ? document : null);
    const bt = doc && doc.querySelector(".slk-mais .slk-mais-bt");
    if (bt) { try { bt.focus({preventScroll: true}); } catch (x) { /* sem foco */ } }
    return;
  }
  const link = linkOk(el.getAttribute("data-slk-copiar"));
  if (link) copiar(link);
}
// a foto que não abriu: sai, e as iniciais de baixo ficam (o erro não sobe: a escuta é na captura)
function falhou(e) {
  const img = e.target;
  if (!img || img.tagName !== "IMG" || !img.hasAttribute || !img.hasAttribute("data-slk-foto")) return;
  falhas.add(img.getAttribute("src") || "");
  img.remove();
}
// Liga a tela. ctx = {doc, msgs (o #dMsgs), avisar(msg, o), redesenhar(), arrastouHa()}
function ligar(c = {}) {
  ctxTela = c || {};
  const m = ctxTela.msgs;
  if (m && typeof m.addEventListener === "function" && !ligados.has(m)) {
    ligados.add(m);
    m.addEventListener("click", tocar, true);
    m.addEventListener("error", falhou, true);
  }
}

const Slack = {...PURO, linha, arvore, textoArvore, criar, enfeitarDom, citando, respondivel, comMarca, citacaoApagada, CITA_APAGADA, ligar,
  _estado: () => ({maisAberto, falhas: falhas.size, pendentes: pendentes.size}),
  _zerar() { maisAberto = false; falhas.clear(); pendentes.clear(); ctxTela = null; }};
if (typeof module !== "undefined" && module.exports) module.exports = Slack;
else raiz.Slack = Slack;
})(typeof window !== "undefined" ? window : globalThis);
