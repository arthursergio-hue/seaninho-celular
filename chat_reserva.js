// Seaninho no celular: o «🛟 Chat reserva» (11/12/2026; pedido do Arthur no Monitor geral às 22h09: «quero um chat para o
// modo reserva. que eu possa escolher qual servidor nemotron ou as versoes do ia hub ... para fazer tudo por ele quando
// aqui estiver fora», depois da central cair no «OAuth token revoked · Please run /login» às 21h02 e ficar 1 h fora).
// O contrato é o docs/CHAT-RESERVA.md do konoha-local (§1, §7 e §8 valem sobre o resto). Pela regra «Monitor e celular
// iguais», o celular mostra o mesmo que a camada do Konoha (web/chat_reserva.js de lá):
//   - duas conversas do Claude Code no Herdr do WIN (Konoha), cada uma com o porteiro da reserva: o lado «hub» (a sessão
//     chat-reserva, Seazone, os modelos do IA Hub) e o lado «nemotron» (a chat-nemotron, pasta pessoal, com o 🔒). Aqui
//     elas são conversas normais (o abrir(pc, id) de sempre); este módulo põe a faixa no topo delas, o seletor de modelo e
//     a entrada «🛟 Chat reserva» nas Telas do Menu;
//   - trocar de modelo dentro do lado não troca de conversa: o toque pede ao agente do PC (cel_pedir tipo "acao",
//     {"acao": "chat_reserva_modelo", "lado", "modelo", "t"}), que chama a rota local do Konoha (POST
//     /api/chat-reserva/modelo); nada é digitado na sessão. Trocar de lado troca de conversa, de propósito (o que é da
//     Seazone nunca vai à NVIDIA), e a faixa diz isso numa linha;
//   - a conversa fechada abre pelo «abrir» do Konoha ({"acao": "chat_reserva_abrir", "lado", "modo": "abrir"|"religar"});
//   - o modelo que respondeu fica no pé de cada balão do Claude (o campo "modelo" de cada fala, do conversa.py do agente
//     0.9.0.38; '<synthetic>' não conta; o apelido 'reserva' só no Nemotron, onde é o Nemotron 3 Ultra; no IA Hub, o id
//     fora da lista: «substituto do Hub: X», menos o id de trás de uma rota da lista, que vira a rota com o provedor,
//     «GLM 5.3 (Azure)»; o rótulo corta em 60, como no Konoha);
//   - o erro do porteiro aparece com a causa em palavras (causaCurta), nunca como o cartão «Login vencido/Continuar» da
//     conta (o limite.js pula as sessões daqui); sem o «✨ Melhorar» (o texto nunca passa pela IA do Seaninho: no lado
//     pessoal ele iria ao IA Hub da Seazone); o 📎 some quando o modelo escolhido não aceita imagem (e sempre no Nemotron);
//     o 🎤 some na conversa pessoal (a transcrição também vai ao IA Hub; o info(s).pessoal);
//   - o toque («Abrir», «Religar», o modelo) só vai a um PC que diz "pode" (alvo(): o url.txt do Konoha e não Suna);
//   - o botão «Usar o chat reserva» do cartão de limite/login da central e da tira «central fora» (o central_fora que o
//     Konoha põe no retrato do celular) chama abrirTela() daqui: abre a conversa, nunca manda nada.
// De onde vêm os dados: hoje.painel.chat_reserva ({v, ok, lido, pode, lados: {hub, nemotron: {sid, modelo, estado}},
// modelos: [{id, nome, lado, imagem, recomendado, no_hub}], hub: {pct, estado}}) e hoje.painel.central_fora, que o agente
// (chat_reserva_celular.py) lê do retrato do Konoha; e o s.chat_reserva = {lado, modelo, estado} que o agente carimba nas
// duas sessões. Sem o agente novo (fase 0), as sessões se acham pela pasta fixa (o cwd: C:\dev\_maquina\chat-reserva e
// C:\dev\pessoal\chat-nemotron) e o resto (seletor, número do Hub) não aparece. 12/12: o NOME nunca basta (a ninja
// principal da frente se chamava «chat-reserva» em outra pasta); sem o retrato e sem a pasta, «chat reserva não visto».
// "Não crie, copie": a faixa com o seletor de modelo copia a do ChatGPT e a do Claude no iPhone (o nome do modelo com ▾
// no topo da conversa, a lista agrupada com o ✓ no escolhido e o selo «recomendado»); as abas de lado, o segmented control
// do iOS; o pé do balão com «hora · modelo», o do Poe. Os casos comuns com o Konoha (centralFora, rótulo do modelo, causa
// curta) estão no chat-reserva-casos.json (o MESMO arquivo nos dois lados). Todo texto de fora entra por esc().
(function (raiz) {
"use strict";

const ACAO_MODELO = "chat_reserva_modelo";   // a do chat_reserva_celular.ACAO_MODELO (o agente)
const ACAO_ABRIR = "chat_reserva_abrir";     // a do chat_reserva_celular.ACAO_ABRIR
const CHAVE = "chat_reserva", CHAVE_FORA = "central_fora";   // hoje.painel[...]
const LADOS = ["hub", "nemotron"];
const NOME_LADO = {hub: "IA Hub", nemotron: "Nemotron"};
const ICONE_LADO = {hub: "🛟", nemotron: "🔒"};
const TITULO_LADO = {hub: "🛟 Chat reserva", nemotron: "🔒 Chat Nemotron"};
// 12/12 (a regra nova da frente): a conversa só é o chat reserva pelo sid do retrato ou pela pasta FIXA dela (o cwd que o
// agente manda; o PASTAS_CHAT do chat_reserva_celular.py e do troca_reserva.py). O NOME nunca basta: a ninja principal
// da frente se chamava «chat-reserva» em C:\dev\konoha-local. Sem o retrato e sem a pasta: «chat reserva não visto».
const PASTAS = {hub: "c:/dev/_maquina/chat-reserva", nemotron: "c:/dev/pessoal/chat-nemotron"};
// O id de modelo que vale: o mesmo limite do Konoha (o _MODELO_OK de lá, 12/12): até 64, o 1º letra ou número
const RX_MODELO = /^[A-Za-z0-9][A-Za-z0-9._:@/+-]{0,63}$/;
const ROTULO_MAX = 60;                       // o rótulo do modelo corta aqui, com «…» (o ROTULO_MAX do Konoha)
// O id que o IA Hub devolve quando serve uma rota da lista por trás dela (12/12, a prova real das 06h3x: pediu
// zhipu-glm5.3, veio FW-GLM-5.3, o modelo do zhipu-glm5.3-azure no catálogo do Hub; a tela dizia «substituto do Hub:
// FW-GLM-5.3», e era o próprio GLM 5.3 servido pelo Azure): o nome da rota com o provedor, sem o «substituto» quando a
// rota está na lista do lado. O TRAS do chat_reserva.py do Konoha e o «tras» do chat-reserva-casos.json (os testes
// conferem os três). Chave sem caixa. Um Map, nunca um objeto: «constructor» e «toString» são ids que valem.
const TRAS = new Map([
  ["fw-kimi-k3", {rota: "kimi-k3-azure", nome: "Kimi K3 (Azure)"}],
  ["azure/fw-kimi-k3", {rota: "kimi-k3-azure", nome: "Kimi K3 (Azure)"}],
  ["fw-glm-5.3", {rota: "zhipu-glm5.3", nome: "GLM 5.3 (Azure)"}],
  ["azure/fw-glm-5.3", {rota: "zhipu-glm5.3", nome: "GLM 5.3 (Azure)"}],
  ["zhipu-glm5.3-azure", {rota: "zhipu-glm5.3", nome: "GLM 5.3 (Azure)"}],
  ["glm-5.3", {rota: "zhipu-glm5.3", nome: "GLM 5.3 (Z.ai)"}],
  ["openai/glm-5.3", {rota: "zhipu-glm5.3", nome: "GLM 5.3 (Z.ai)"}],
  ["gemini/gemini-3.8-flash", {rota: "gemini-3.8-flash", nome: "Gemini 3.8 Flash (Google)"}],
  ["deepseek-v4-pro", {rota: "deepseek-v4", nome: "DeepSeek V4 (Azure)"}],
  ["azure/deepseek-v4-pro", {rota: "deepseek-v4", nome: "DeepSeek V4 (Azure)"}],
  ["deepseek/deepseek-v4-pro", {rota: "deepseek-v4", nome: "DeepSeek V4 (OpenRouter)"}],
  ["openrouter/deepseek/deepseek-v4-pro", {rota: "deepseek-v4", nome: "DeepSeek V4 (OpenRouter)"}],
]);
const RX_SID = /^[0-9A-Za-z][0-9A-Za-z_-]{5,63}$/;
const RX_ID = /^[\w.:-]{1,80}$/;
const SEM_MODELO = new Set(["<synthetic>", "reserva"]);
const ESTADOS_LADO = ["aberta", "abrindo", "fechada", "erro"];
// o status da conversa do retrato do Konoha (trabalhando, esperando, parado, fechada, abrindo, erro) -> o estado daqui (o
// estadoAba do Konoha: a conversa viva é «aberta»); o agente já traduz, e aqui vale de novo (o "aberta" de antes também)
const estadoDoKonoha = e => (["trabalhando", "esperando", "parado", "aberta"].includes(e) ? "aberta" : ESTADOS_LADO.includes(e) ? e : "");
const ESTADOS_HUB = ["verde", "amarelo", "vermelho"];
const MOTIVOS = ["login", "limite", "sem_resposta"];
const LIMITES = ["limite5h", "limite_semana", "limite_modelo", "limite"];
const BOTAO = "Usar o chat reserva";
const DICA_LADO = "Trocar de lado troca de conversa: o que é da Seazone nunca vai ao Nemotron.";
const DICA_NEMOTRON = "Conversa pessoal, separada: assunto da Seazone fica no chat do IA Hub.";
const DICA_MODELO = "Trocar o modelo não reabre a conversa: vale na próxima resposta.";
// o 🎤 do chat transcreve no PC pelo IA Hub da Seazone (o assistente.transcrever): na conversa pessoal (o Nemotron) ele
// some, e o toque que ainda chegar diz isto (o cético de 11/12: «o texto do Nemotron nunca vai ao IA Hub»)
const MIC_PESSOAL = "O 🎤 não vale na conversa pessoal: o áudio iria ao IA Hub da Seazone. Use o microfone do teclado.";
const FIM = ["entregue", "erro", "cancelado"];
const SEM_RESPOSTA_MS = 90000;               // o pedido sem fim depois disso: «o PC não respondeu»
const MOSTRAR_MS = 9000;                     // o resultado do toque fica à vista na faixa
const OTIMISTA_MS = 90000;                   // o modelo trocado vale na faixa até o retrato do PC chegar com ele
const ESPERA_ABRIR_MS = 150000;              // depois do «abrir», a conversa nova se abre sozinha se aparecer até isso
const CHAVE_LADO = "seaninho.chatReserva.lado";

// O erro do chat reserva -> a causa em palavras: a tabela CAUSAS do chat_reserva.py do konoha-local (o §7.1 do contrato),
// copiada regra a regra, com os mesmos códigos e as mesmas frases (o cético de 11/12 achou a tabela de antes do celular
// com outras frases, outros códigos e sem os erros genéricos: o 529 repetido, o timeout, o prompt too long, o 401/OAuth).
// Casa no texto «dobrado» como o _dobrar de lá (minúsculas, sem acento, os \uXXXX do JSON desfeitos), nos 600 primeiros
// caracteres; o primeiro que casa vence (os MSG_* do porteiro.py primeiro; depois o que o Claude Code escreve quando o
// porteiro não responde ou o destino recusa). Nada casou: null (o «erro» do Konoha; aqui vale o aviso de sempre).
// 12/12: as frases do conserto do cético de 11/12, 23h4x, no Konoha (o aviso nasce depois de o Claude Code esgotar as
// tentativas: ninguém tenta de novo sozinho; ele manda de novo, ou «continue», ou o /compact).
const DE_NOVO = "mande de novo (ou «continue»)";
const CAUSAS = [
  [/reserva: o modelo reserva esta ocupado/, "ocupado", `O modelo reserva está ocupado agora: ${DE_NOVO}`],
  [/reserva: o destino do modelo reserva nao respondeu/, "fora", `O destino do modelo não respondeu: ${DE_NOVO}`],
  [/reserva: o destino caiu no meio/, "meio", "A resposta caiu no meio do caminho; mande «continue»"],
  [/reserva: o destino recusou a credencial/, "credencial", "O destino recusou a credencial do porteiro (a chave do IA Hub ou da NVIDIA)"],
  [/reserva: o porteiro esta sem a credencial/, "sem_credencial", "O porteiro está sem a chave do destino"],
  [/reserva: ficha desconhecida/, "ficha", "A ficha desta conversa caiu: use «Religar»"],
  [/reserva: (?:endereco de origem|pedido de navegador) recusado/, "origem", "O porteiro recusou a origem do pedido"],
  [/reserva: pedido ao nemotron com dado/, "guarda", "O Nemotron não recebe assunto de trabalho: leve isso ao chat do IA Hub"],
  [/reserva: o destino desta pasta esta desligado/, "desligado", `O destino desta conversa está desligado no porteiro agora: ${DE_NOVO} quando ele voltar`],
  [/reserva: falha interna do porteiro/, "interno", `Falha interna do porteiro: ${DE_NOVO}`],
  [/reserva: caminho nao servido/, "nao_servido", "O porteiro não serve esse pedido (porteiro de versão antiga?)"],
  [/reserva: o pedido trouxe a credencial da conta/, "conta", "O pedido levou a credencial da conta Claude e foi recusado"],
  [/reserva: o modelo so pensou/, "so_pensou", "O modelo só pensou e não respondeu; mande «continue»"],
  [/reserva: tamanho do pedido invalido/, "corpo", "O pedido saiu com tamanho inválido"],
  [/econnrefused|unable to connect|connection (?:error|refused)|fetch failed|socket hang up|connect etimedout/,
    "porteiro_fora", "O porteiro da reserva não está no ar: esta tela avisa quando ele voltar (aí mande de novo)"],
  [/request timed out|timed out|\b408\b/, "tempo", `O pedido demorou demais e foi cancelado: ${DE_NOVO}`],
  [/prompt is too long|context (?:window|length)/, "grande", "A conversa ficou grande demais para o modelo: mande /compact (resume a conversa e segue nela)"],
  [/overloaded|\b529\b/, "ocupado", `O modelo reserva está ocupado agora: ${DE_NOVO}`],
  [/\b429\b|rate[_ ]limit|too many requests|limit reached|hit your/, "hub_limite", "O destino limitou os pedidos agora; espere um pouco e tente de novo"],
  [/please run \/login|oauth|failed to authenticate|authentication|invalid api key|\b401\b|\b403\b|forbidden/,
    "credencial", "O destino recusou a credencial do porteiro (a chave do IA Hub ou da NVIDIA)"],
  [/\b50[0-4]\b|\b52\d\b|internal server error|bad gateway|service unavailable/, "fora", `O destino do modelo deu erro: ${DE_NOVO}`],
];
// Os códigos em que o «Religar» da faixa ajuda (a frase do Konoha manda usar o Religar: a ficha da conversa caiu)
const COM_RELIGAR = ["ficha"];

const obj = v => !!v && typeof v === "object" && !Array.isArray(v);
const arr = v => Array.isArray(v) ? v : [];
const fn = f => typeof f === "function";
const umaLinha = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const curto = (s, n) => { const t = umaLinha(s); return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t; };
const pos = v => (typeof v === "number" && Number.isFinite(v) && v > 0 ? (v > 1e11 ? v / 1000 : v) : 0);
const pad = n => String(n).padStart(2, "0");
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]));
const segundos = agora => { const n = Number(agora); return Number.isFinite(n) && n > 0 ? (n > 1e11 ? n / 1000 : n) : Date.now() / 1000; };
const painelDe = p => (p && p.hoje && obj(p.hoje.painel) && p.hoje.painel) || {};
const lista = pcs => (Array.isArray(pcs) ? pcs : Object.values(pcs || {})).filter(obj);
const pessoalCwd = s => /\\dev\\pessoal(\\|$)/.test(String((obj(s) && s.cwd) || "").replace(/\//g, "\\").toLowerCase());
// O lado pela pasta fixa da sessão (a própria ou dentro dela; sem caixa, as barras normalizadas); '' fora delas ou sem a pasta
function ladoDaPasta(cwd) {
  const k = typeof cwd === "string" ? cwd.trim().replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase() : "";
  if (!k) return "";
  for (const l of LADOS) if (k === PASTAS[l] || k.startsWith(PASTAS[l] + "/")) return l;
  return "";
}

// ==== a parte pura (os casos comuns com o Konoha: rotulo, causaCurta, centralFora) ======================================
// O id do modelo que vale ('' para '<synthetic>', vazio ou torto; o apelido 'reserva' só vale no lado nemotron, onde é o
// Nemotron: o modelo_da_fala do Konoha)
function modeloValido(id, lado) {
  const t = typeof id === "string" ? id.trim() : "";
  if (!t || !RX_MODELO.test(t)) return "";
  const k = t.toLowerCase();
  if (SEM_MODELO.has(k) && !(k === "reserva" && lado === "nemotron")) return "";
  return t;
}
// O nome do modelo em palavras na conversa do lado (o _rotulo_fala + rotuloModelo do Konoha; os casos comuns): o nome da
// lista do lado (sem caixa); no IA Hub, fora da lista, «substituto do Hub: X» (o Hub troca o modelo escondido: pediu
// zhipu-glm5.3, respondeu gpt-6-luna); no Nemotron nunca há substituto: o 'reserva' e o id com «nemotron» são o modelo
// recomendado do lado (Nemotron 3 Ultra) e o resto vai como veio. Fora da lista do lado, o nome em palavras sai da lista
// inteira com o id na mesma grafia (o ROTULOS.get do Konoha). No IA Hub, o id de trás de uma rota (o TRAS: o FW-GLM-5.3
// é o GLM 5.3 servido pelo Azure) é o nome da rota com o provedor, sem o «substituto» quando a rota está na lista do lado
// e com ele quando não está. O rótulo inteiro corta em ROTULO_MAX; '' quando não há modelo que valha. Sem o lado (a
// chamada de antes), a lista inteira e o IA Hub.
function rotulo(id, modelos, lado) {
  const t = modeloValido(id, lado);
  if (!t) return "";
  const k = t.toLowerCase(), todos = arr(modelos).filter(x => obj(x) && typeof x.id === "string");
  const doLado = LADOS.includes(lado) ? todos.filter(x => x.lado === lado) : todos;
  const m = doLado.find(x => x.id.trim().toLowerCase() === k);
  if (m) return curto(umaLinha(m.nome) || m.id, ROTULO_MAX);
  const igual = todos.find(x => x.id.trim() === t);
  const nome = (igual && umaLinha(igual.nome)) || t;
  if (lado === "nemotron") {
    if (!k.includes("nemotron") && k !== "reserva") return curto(nome, ROTULO_MAX);
    const base = doLado.find(x => x.recomendado === true) || doLado[0];
    return curto((base && umaLinha(base.nome)) || "Nemotron 3 Ultra", ROTULO_MAX);
  }
  const tras = TRAS.get(k);
  if (tras) {
    const naLista = doLado.some(x => x.id.trim().toLowerCase() === tras.rota);
    return curto(naLista ? tras.nome : "substituto do Hub: " + tras.nome, ROTULO_MAX);
  }
  return curto("substituto do Hub: " + nome, ROTULO_MAX);
}
// O texto «dobrado» do _dobrar do chat_reserva.py: os \uXXXX do JSON desfeitos, sem acento, minúsculas
function dobrar(t) {
  return String(t == null ? "" : t).replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .normalize("NFKD").replace(/\p{Mn}/gu, "").toLowerCase();
}
// O aviso de erro (o texto do .jsonl, em inglês, com o "reserva: …" do porteiro dentro) -> {codigo, texto} ou null (o
// chat_reserva.causa do Konoha nos 600 primeiros caracteres; o «erro» de lá, quando nada casa, é o null daqui)
function causaCurta(texto) {
  if (typeof texto !== "string" || !texto.trim()) return null;
  const b = dobrar(texto.slice(0, 600));
  for (const [rx, codigo, frase] of CAUSAS) if (rx.test(b)) return {codigo, texto: frase};
  return null;
}
// «42 s», «12 min», «1 h 05 min» (o duracao do web/chat_reserva.js do Konoha)
function duracao(s) {
  s = Math.max(0, Math.floor(Number(s) || 0));
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h} h ${pad(r)} min` : `${h} h`;
}
// «há 12 min», «há 1 h 05 min», «agora há pouco»
function haTexto(desde, agora) {
  const min = Math.floor((agora - desde) / 60);
  if (!(min >= 1)) return "agora há pouco";
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `há ${h} h ${pad(m)} min` : `há ${h} h`;
}
// «volta em 40 min», «volta em 1 h 10 min», «a hora de volta já passou»
function voltaTexto(volta, agora, passou) {
  if (passou || !volta || volta <= agora) return "a hora de volta já passou";
  const min = Math.ceil((volta - agora) / 60), h = Math.floor(min / 60), m = min % 60;
  return h ? (m ? `volta em ${h} h ${pad(m)} min` : `volta em ${h} h`) : `volta em ${min} min`;
}
// A central fora: o central_fora do Konoha (cf: {motivo, desde_ts, volta_ts, volta_passou, esperando, texto, id}) vale
// primeiro; sem ele, o cartão de limite/login da conversa da central (lim: {tipo, t, volta_ts, id}); sem os dois, null.
// agora: em segundos (ou ms). Devolve {motivo, texto, quando, botao, id}: o texto é o do Konoha (pronto, «às HHhMM»), e o
// «quando» é a conta da tela («há N min», «volta em N min»), que o servidor não manda (o ETag do /api/conversa).
// O id é o do episódio (o «Agora não» esconde só ele): o do Konoha; sem ele (o retrato do celular não leva o id: o
// central_fora.para_celular), o motivo com a hora em que a central caiu («sem_resposta:1797036600») ou, sem ela, com a
// hora de volta («limite:v1797051400»); sem nenhuma das duas, "" (o cético de 11/12: o id só do motivo escondia por
// 12 h toda queda nova do mesmo motivo).
function centralFora(cf, lim, agora) {
  agora = segundos(agora);
  const idOk = v => (typeof v === "string" && RX_ID.test(v) ? v : "");
  if (obj(cf) && MOTIVOS.includes(cf.motivo) && typeof cf.texto === "string" && umaLinha(cf.texto)) {
    const desde = pos(cf.desde_ts), volta = pos(cf.volta_ts), passou = cf.volta_passou === true;
    const quando = cf.motivo === "limite" && (volta || passou) ? voltaTexto(volta, agora, passou) : desde ? haTexto(desde, agora) : "";
    const id = idOk(cf.id) || (desde ? `${cf.motivo}:${Math.floor(desde)}` : volta ? `${cf.motivo}:v${Math.floor(volta)}` : "");
    return {motivo: cf.motivo, texto: curto(cf.texto, 200), quando, botao: BOTAO, id};
  }
  if (obj(lim) && (lim.tipo === "login" || LIMITES.includes(lim.tipo))) {
    const login = lim.tipo === "login", t = pos(lim.t), volta = pos(lim.volta_ts);
    return {motivo: login ? "login" : "limite",
      texto: login ? "O Hokage está sem login: a conta precisa entrar de novo." : "O Hokage parou no limite da conta.",
      quando: !login && volta ? voltaTexto(volta, agora, false) : t ? haTexto(t, agora) : "", botao: BOTAO, id: idOk(lim.id)};
  }
  return null;
}

// ---- o bloco do retrato (hoje.painel.chat_reserva), conferido de novo aqui (o agente já confere) ---------------------
function limparLado(x) {
  if (!obj(x)) return null;
  const sid = typeof x.sid === "string" && RX_SID.test(x.sid.trim()) ? x.sid.trim() : "";
  return {sid, modelo: modeloValido(x.modelo), estado: estadoDoKonoha(x.estado)};
}
function limparBloco(b) {
  if (!obj(b) || b.v !== 1) return null;
  const lados = {};
  for (const l of LADOS) lados[l] = limparLado(obj(b.lados) ? b.lados[l] : null);
  const vistos = new Set();
  const modelos = arr(b.modelos).filter(m => obj(m) && LADOS.includes(m.lado) && modeloValido(m.id)).map(m => ({
    id: modeloValido(m.id), nome: curto(umaLinha(m.nome) || m.id, 40), lado: m.lado, imagem: m.imagem !== false,
    recomendado: m.recomendado === true, no_hub: m.no_hub === false ? false : m.no_hub === true ? true : null}))
    .filter(m => !vistos.has(m.lado + "|" + m.id.toLowerCase()) && vistos.add(m.lado + "|" + m.id.toLowerCase())).slice(0, 24);
  const h = obj(b.hub) ? b.hub : null, pct = h && typeof h.pct === "number" && Number.isFinite(h.pct) ? Math.max(0, Math.min(999, h.pct)) : null;
  return {v: 1, ok: b.ok !== false, lido: typeof b.lido === "string" ? curto(b.lido, 16) : "", pode: b.pode === true, lados, modelos,
    hub: pct === null ? null : {pct: Math.floor(pct * 10) / 10, estado: ESTADOS_HUB.includes(h.estado) ? h.estado : "verde"}};
}
const temSid = b => !!b && LADOS.some(l => b.lados[l] && b.lados[l].sid);
// O PC que tem o chat reserva (o bloco mais útil: com a conversa aberta, ligado, com o retrato fresco), ou null.
// Devolve o bloco limpo com o "pc".
function bloco(pcs, ctx = {}) {
  const online = fn(ctx.online) ? ctx.online : () => true;
  let melhor = null;
  for (const p of lista(pcs)) {
    const b = limparBloco(painelDe(p)[CHAVE]);
    if (!b || !p.pc) continue;
    const nota = (temSid(b) ? 8 : 0) + (b.pode ? 4 : 0) + (online(String(p.pc)) ? 2 : 0) + (b.ok ? 1 : 0);
    if (!melhor || nota > melhor.nota) melhor = {nota, b: {...b, pc: String(p.pc)}};
  }
  return melhor ? melhor.b : null;
}
// O PC que recebe o toque («Abrir», «Religar», o modelo): SÓ um que diz "pode" (o agente dele tem o url.txt do Konoha e
// não é Suna, onde o Konoha só lê); entre eles, o com a conversa aberta, o ligado e o fresco. "" quando nenhum pode (o
// cético de 11/12: com os dois chats fechados, o SEAZONE192 vinha antes na lista e recebia o «Abrir», que lá é recusado).
function alvo(pcs, ctx = {}) {
  const online = fn(ctx.online) ? ctx.online : () => true;
  let melhor = null;
  for (const p of lista(pcs)) {
    const b = limparBloco(painelDe(p)[CHAVE]);
    if (!b || !b.pode || !p.pc) continue;
    const nota = (temSid(b) ? 4 : 0) + (online(String(p.pc)) ? 2 : 0) + (b.ok ? 1 : 0);
    if (!melhor || nota > melhor.nota) melhor = {nota, pc: String(p.pc)};
  }
  return melhor ? melhor.pc : "";
}
// O central_fora do retrato (o do PC ligado primeiro), ou null
function foraDe(pcs, ctx = {}) {
  const online = fn(ctx.online) ? ctx.online : () => true;
  let achado = null;
  for (const p of lista(pcs)) {
    const cf = painelDe(p)[CHAVE_FORA];
    if (!obj(cf) || !MOTIVOS.includes(cf.motivo)) continue;
    if (!achado || (online(String(p.pc)) && !achado.on)) achado = {cf, on: !!online(String(p.pc))};
  }
  return achado ? achado.cf : null;
}

// ---- as sessões ---------------------------------------------------------------------------------------------------
// O lado da sessão: o carimbo do agente (s.chat_reserva.lado, que ele põe pelo sid do retrato ou pela pasta fixa), o sid
// do retrato, ou a pasta fixa da sessão (o cwd). 12/12: o nome nunca basta (uma «chat-reserva» em outra pasta não é).
function lado(s, b) {
  if (!obj(s)) return "";
  const c = s.chat_reserva;
  if (obj(c) && LADOS.includes(c.lado)) return c.lado;
  const id = String(s.id || "").toLowerCase();
  if (b && id) for (const l of LADOS) if (b.lados[l] && b.lados[l].sid && b.lados[l].sid.toLowerCase() === id) return l;
  return ladoDaPasta(s.cwd);
}
// As duas conversas na lista da página: {hub: s|null, nemotron: s|null}. Com duas do mesmo lado, a do sid do retrato, a do
// PC ligado e a mais nova.
function sessoes(todas, b, ctx = {}) {
  const online = fn(ctx.online) ? ctx.online : () => true;
  const out = {hub: null, nemotron: null};
  const nota = (s, l) => (b && b.lados[l] && b.lados[l].sid && String(s.id).toLowerCase() === b.lados[l].sid.toLowerCase() ? 4 : 0)
    + (s.desligado || !online(s.pc) ? 0 : 2);
  for (const s of arr(todas)) {
    if (!obj(s) || !s.id || !s.pc) continue;
    const l = lado(s, b);
    if (!l) continue;
    const a = out[l];
    if (!a || nota(s, l) > nota(a, l) || (nota(s, l) === nota(a, l) && (Number(s.desde) || 0) > (Number(a.desde) || 0))) out[l] = s;
  }
  return out;
}
// O modelo da conversa agora: o do retrato (a ficha), senão o da última fala do Claude
function modeloDe(s, b, l) {
  const doLado = b && b.lados[l] && b.lados[l].modelo;
  if (doLado) return doLado;
  const c = obj(s) ? arr(s.conversa) : [];
  for (let i = c.length - 1; i >= 0; i--) if (obj(c[i]) && c[i].de === "claude" && modeloValido(c[i].modelo, l)) return modeloValido(c[i].modelo, l);
  return "";
}
// O modelo aceita imagem? (o Nemotron nunca; o "imagem": false da lista; sem a lista, o Hub aceita: o porteiro troca a
// imagem por texto para os cegos)
function aceitaImagem(b, l, modelo) {
  if (l === "nemotron") return false;
  const m = b && b.modelos.find(x => x.lado === l && x.id.toLowerCase() === String(modelo || "").toLowerCase());
  return !(m && m.imagem === false);
}
// Os grupos do seletor: [{lado, nome, icone, modelos}] (o lado da conversa aberta primeiro)
function grupos(b, atual) {
  if (!b) return [];
  const ordem = atual === "nemotron" ? ["nemotron", "hub"] : ["hub", "nemotron"];
  return ordem.map(l => ({lado: l, nome: NOME_LADO[l], icone: ICONE_LADO[l], modelos: b.modelos.filter(m => m.lado === l)}))
    .filter(g => g.modelos.length);
}
// A última fala da conversa é um erro do porteiro? {codigo, texto, id, t} ou null (só a ÚLTIMA fala conta, como no cartão
// de limite: o erro já respondido não fica; os chips de ferramenta e as respostas do @ não contam)
function causaDaConversa(conversa) {
  const c = arr(conversa);
  for (let i = c.length - 1; i >= 0; i--) {
    const m = c[i];
    if (!obj(m) || m.de === "direcionada" || (m.de === "aviso" && Array.isArray(m.ferramentas) && !umaLinha(m.texto))) continue;
    if (m.de !== "aviso") return null;
    const k = causaCurta(m.texto);
    return k ? {...k, id: String(m.id == null ? "" : m.id), t: pos(m.t)} : null;
  }
  return null;
}
// O estado da conversa em palavras: {tipo, texto}, com as palavras da pílula do Konoha (o cético de 11/12: o celular dizia
// «pronta» onde o Konoha diz «parado»): «trabalhando há N», «esperando você», «parado», «abrindo», «fechada»
function estadoDe(s, b, l, agora) {
  agora = segundos(agora);
  const e = b && b.lados[l] ? b.lados[l].estado : "";
  if (!obj(s)) return e === "abrindo" ? {tipo: "abrindo", texto: "abrindo…"} : e === "erro" ? {tipo: "erro", texto: "não abriu"}
    : e === "aberta" ? {tipo: "parado", texto: "aberta no Konoha"} : {tipo: "fechada", texto: "fechada"};
  if (s.desligado) return {tipo: "desligado", texto: "PC desligado"};
  if (e === "abrindo") return {tipo: "abrindo", texto: "abrindo…"};
  if (s.estado === "perguntando" || s.permissao || s.enquete) return {tipo: "esperando", texto: "esperando você"};
  if (s.estado === "trabalhando") {
    const d = pos(s.desde);
    return {tipo: "trabalhando", texto: d ? `trabalhando há ${duracao(agora - d)}` : "trabalhando"};
  }
  return {tipo: "parado", texto: "parado"};
}
// O texto do pedido (o cel_pedir tipo "acao"); agora em ms (o agente confere o prazo do toque com ele)
function pedido(acao, args, agora) {
  const t = Math.round(Number(agora) || Date.now());
  if (acao === "modelo") return {acao: ACAO_MODELO, lado: args.lado, modelo: args.modelo, t};
  return {acao: ACAO_ABRIR, lado: args.lado, modo: args.modo === "religar" ? "religar" : "abrir", t};
}
// A linha do pedido (a do banco: {estado, resposta, erro}) -> {tipo: ok|erro, texto, modelo?, abrindo?}; null enquanto anda
function resultado(row, modelos) {
  if (!obj(row) || !FIM.includes(row.estado)) return null;
  if (row.estado === "cancelado") return {tipo: "erro", texto: "O pedido foi cancelado."};
  if (row.estado === "erro") return {tipo: "erro", texto: curto(row.erro, 240) || "O PC não conseguiu falar com o Konoha."};
  let r = null;
  try { r = JSON.parse(String(row.resposta || "")); } catch (e) { r = null; }
  if (!obj(r) || r.ok !== true) return {tipo: "erro", texto: obj(r) && umaLinha(r.msg) ? curto(r.msg, 240) : "O PC respondeu torto: tente de novo."};
  const m = obj(r.modelo) ? modeloValido(r.modelo.id) : "";
  if (r.abrindo === true) return {tipo: "ok", abrindo: true, texto: curto(r.msg, 160) || "Abrindo a conversa no Konoha…"};
  const nome = m ? (obj(r.modelo) && umaLinha(r.modelo.nome) ? curto(r.modelo.nome, 40) : rotulo(m, modelos, LADOS.includes(r.lado) ? r.lado : undefined)) : "";
  return {tipo: "ok", modelo: m, texto: nome ? `Agora: ${nome}. Vale na próxima resposta.` : curto(r.msg, 160) || "Feito."};
}
// A nota da entrada «🛟 Chat reserva» do Menu: o modelo da conversa do Hub, «fechado» ou «não visto» (sem o retrato do
// Konoha e sem conversa numa pasta fixa: o nome sozinho não acha o chat reserva, 12/12)
const NAO_VISTO = "não visto";
function notaMenu(b, ss) {
  const s = ss && (ss.hub || ss.nemotron);
  if (s) { const l = lado(s, b); const r = rotulo(modeloDe(s, b, l), b ? b.modelos : [], l); return r || "aberto"; }
  return b ? "fechado" : NAO_VISTO;
}

// ---- o HTML (texto de fora sempre por esc) -------------------------------------------------------------------------
// A faixa no topo da conversa. o: {lado, temOutro, modelo, rotulo, hub, estado, causa, msg, msgTipo, pedindo, seletor,
// religar}
function htmlFaixa(o) {
  const l = o.lado;
  const abas = LADOS.map(x => `<button type="button" class="cr-aba${x === l ? " on" : ""}" role="tab" aria-selected="${x === l}" data-cr-lado="${x}">`
    + `<span aria-hidden="true">${ICONE_LADO[x]}</span> ${esc(NOME_LADO[x])}</button>`).join("");
  // o número do Hub com a hora da leitura (o «lido» do retrato; o cético de 11/12: «Dado com hora»); com o retrato velho
  // (o Konoha sem regravar há 45 min, o "ok": false), «visto HH:MM» em cinza, e sem a hora, nada (o número sem data não vai)
  const h = o.hub, velho = !!(h && h.velho), lido = h ? String(h.lido || "") : "";
  const hub = h && (lido || !velho) ? `<span class="cr-hub${velho ? " velho" : ""}" data-estado="${esc(h.estado)}" title="${esc(velho
    ? `O gasto da chave do IA Hub visto às ${lido}: o Konoha não atualiza há mais de 45 min` : `O gasto da chave do IA Hub${lido ? `, lido às ${lido}` : ""}`)}">`
    + `Hub ${esc(String(h.pct).replace(".", ","))}%${lido ? `<small> · ${velho ? "visto " : ""}${esc(lido)}</small>` : ""}</span>` : "";
  const mod = o.seletor
    ? `<button type="button" class="cr-modelo${o.pedindo ? " pedindo" : ""}" data-cr-seletor aria-haspopup="dialog" aria-label="Trocar o modelo (agora: ${esc(o.rotulo || "o padrão")})">`
      + `<span class="cr-m-n">${esc(o.pedindo ? "trocando…" : o.rotulo || "modelo padrão")}</span><i aria-hidden="true">▾</i></button>`
    : `<span class="cr-modelo so">${esc(o.rotulo || "modelo da reserva")}</span>`;
  const est = o.estado ? `<span class="cr-estado" data-tipo="${esc(o.estado.tipo)}">${esc(o.estado.texto)}</span>` : "";
  const religar = o.religar ? `<button type="button" class="cr-religar" data-cr-abrir="${esc(l)}" data-cr-modo="religar">Religar</button>` : "";
  const causa = o.causa ? `<p class="cr-causa" role="alert"><span class="cr-causa-t"><span aria-hidden="true">⚠</span> ${esc(o.causa.texto)}</span>${religar}</p>` : "";
  const dica = l === "nemotron" ? `<p class="cr-dica">${esc(DICA_NEMOTRON)}</p>` : "";
  const msg = o.msg ? `<p class="cr-msg" role="status" data-tipo="${esc(o.msgTipo || "ok")}">${esc(o.msg)}</p>` : "";
  return `<div class="cr-topo"><div class="cr-abas" role="tablist" aria-label="Lado do chat reserva">${abas}</div>${hub}</div>`
    + `<div class="cr-linha">${mod}${est}</div>${causa}${msg}${dica}`;
}
// A folha do seletor. o: {grupos, lado, modelo, pedindo}
function htmlSeletor(o) {
  const cur = String(o.modelo || "").toLowerCase();
  const grupo = g => `<div class="cr-grupo"><h4 class="cr-g-tit"><span aria-hidden="true">${g.icone}</span> ${esc(g.nome)}`
    + ` <small>${g.lado === o.lado ? "esta conversa" : g.lado === "nemotron" ? "outra conversa, pessoal" : "outra conversa"}</small></h4>`
    + g.modelos.map(m => {
      const on = g.lado === o.lado && m.id.toLowerCase() === cur;
      const selos = [m.recomendado ? `<b class="cr-selo rec">recomendado</b>` : "", !m.imagem ? `<b class="cr-selo">sem imagem</b>` : "",
        m.no_hub === false ? `<b class="cr-selo fora">fora do Hub agora</b>` : ""].join("");
      return `<button type="button" class="op cr-op${on ? " on" : ""}" data-cr-modelo="${esc(m.id)}" data-cr-lado="${esc(g.lado)}" aria-pressed="${on}"${o.pedindo ? " disabled" : ""}>`
        + `<span class="cr-op-n">${esc(m.nome)}${selos}</span><i aria-hidden="true">${on ? "✓" : ""}</i></button>`;
    }).join("") + `</div>`;
  return `<div class="pega"></div><div class="cr-folha" role="group" aria-label="Modelo do chat reserva">`
    + `<h4 class="cr-f-tit">Modelo do chat reserva</h4><p class="cr-f-nota">${esc(DICA_MODELO)}</p>`
    + arr(o.grupos).map(grupo).join("") + `<p class="cr-f-nota">${esc(DICA_LADO)}</p></div>`;
}
// A folha de abrir (a conversa do lado ainda não existe). o: {lado, pode, pc, nomePc, ligado, abrindo, msg, visto}. Com
// "visto": false (nenhum PC mandou o retrato do chat reserva e nenhuma conversa está numa pasta fixa), «não visto» no
// lugar de «fechado»: sem o retrato não se sabe se ele está fechado (o nome sozinho não acha a conversa, 12/12).
const FRASE_NAO_VISTO = "Chat reserva não visto: o Konoha ainda não disse qual é a conversa dele (o nome sozinho não basta).";
function htmlAbrir(o) {
  const nome = o.nomePc || "Konoha";
  let corpo;
  if (!o.pode) corpo = `<p class="cr-f-nota">O chat reserva roda em Konoha (o WIN), com o Konoha aberto. Agora nenhum PC oferece: abra o Konoha.cmd no WIN.</p>`;
  else if (!o.ligado) corpo = `<p class="cr-f-nota">O ${esc(nome)} está desligado: o chat reserva abre quando ele ligar.</p>`;
  else corpo = LADOS.map(l => `<button type="button" class="btn${l === o.lado ? "" : " sec"} cr-abrir" data-cr-abrir="${l}" data-cr-modo="abrir"${o.abrindo ? " disabled" : ""}>`
    + `${ICONE_LADO[l]} ${l === "hub" ? "Abrir o chat do IA Hub" : "Abrir o Nemotron (pessoal)"}</button>`).join("")
    + `<p class="cr-f-nota">${esc(DICA_LADO)}</p>`;
  const msg = o.msg ? `<p class="cr-msg" role="status" data-tipo="${esc(o.msgTipo || "ok")}">${esc(o.msg)}</p>` : "";
  return `<div class="pega"></div><div class="cr-folha" role="group" aria-label="Abrir o chat reserva"><h4 class="cr-f-tit">🛟 Chat reserva</h4>`
    + `<p class="cr-f-nota">${esc(o.visto === false ? FRASE_NAO_VISTO : o.lado === "nemotron" ? "A conversa do Nemotron está fechada." : "O chat do IA Hub está fechado.")}</p>${corpo}${msg}</div>`;
}
// O pé do balão do Claude numa conversa daqui: « · Kimi K3» (sem o b, o retrato de agora, na página)
// O retrato só é lido quando a conversa é do chat reserva (o carimbo do agente ou o nome): nas outras, cada balão sai
// sem conta nenhuma (a página chama isto em todo balão de toda conversa aberta)
function pe(l, s, b) {
  if (!obj(l) || l.de !== "claude" || !modeloValido(l.modelo, "nemotron")) return "";   // o filtro barato (o lado decide)
  if (b === undefined) { if (!lado(s)) return ""; b = blocoAgora(); }
  const ld = lado(s, b);
  if (!ld) return "";
  const r = rotulo(l.modelo, b ? b.modelos : [], ld);
  return r ? `<span class="cr-pe"> · ${esc(r)}</span>` : "";
}
// O nome do modelo deste balão do Claude no chat reserva (o mesmo rotulo do «pé» acima), ou '' (16/12: a linha «● modelo»
// do balão da central usa o mesmo nome quando a fala é do reserva)
function rotuloDoBalao(l, s, b) {
  if (!obj(l) || l.de !== "claude" || !modeloValido(l.modelo, "nemotron")) return "";
  if (b === undefined) { if (!lado(s)) return ""; b = blocoAgora(); }
  const ld = lado(s, b);
  return ld ? rotulo(l.modelo, b ? b.modelos : [], ld) : "";
}
// O aviso da conversa com a causa em palavras (o erro do porteiro), ou null (o texto de sempre)
function textoAviso(l, s, b) {
  if (!obj(l) || l.de !== "aviso" || Array.isArray(l.ferramentas)) return null;
  if (b === undefined) { if (!lado(s)) return null; b = blocoAgora(); }
  if (!lado(s, b)) return null;
  const k = causaCurta(l.texto);
  return k ? `⚠ ${k.texto}` : null;
}

const PURO = {ACAO_MODELO, ACAO_ABRIR, CHAVE, CHAVE_FORA, LADOS, BOTAO, DICA_LADO, DICA_NEMOTRON, TITULO_LADO, CAUSAS, COM_RELIGAR,
  MIC_PESSOAL, PASTAS, ROTULO_MAX, TRAS, NAO_VISTO, FRASE_NAO_VISTO, ladoDaPasta, modeloValido, rotulo, dobrar, causaCurta, duracao, centralFora, haTexto, voltaTexto, estadoDoKonoha, limparBloco, bloco,
  alvo, foraDe, lado, sessoes, modeloDe, aceitaImagem, grupos, causaDaConversa, estadoDe, pedido, resultado, notaMenu, htmlFaixa,
  htmlSeletor, htmlAbrir, pe, textoAviso, esc};

// ==== a tela (só no navegador) ==========================================================================================
// pend: o toque que anda {id, tipo ("modelo"|"abrir"), lado, modelo, pc, desde}; ult: o último resultado {lado, tipo,
// texto, ate}; otim: lado -> {modelo, ate} (o modelo trocado até o retrato chegar); espera: {lado, ate} (o «abrir» que abre
// a conversa sozinha quando ela aparece); folha: "seletor" | "abrir:<lado>" | "" (a folha daqui aberta).
const E = {op: null, doc: null, pend: null, ult: null, otim: {}, espera: null, folha: "", relogio: 0, html: "", abrindo: false};
const agoraMs = () => (E.op && fn(E.op.agora) ? Number(E.op.agora()) || Date.now() : Date.now());
const chamar = (nome, ...a) => (E.op && fn(E.op[nome]) ? E.op[nome](...a) : undefined);
const blocoAgora = () => bloco(chamar("pcs") || [], {online: pc => chamar("online", pc) !== false});
const sessoesAgora = b => sessoes(chamar("sessoes") || [], b, {online: pc => chamar("online", pc) !== false});
const alvoAgora = () => alvo(chamar("pcs") || [], {online: pc => chamar("online", pc) !== false});
const nomePc = pc => String(chamar("nomePc", pc) || pc || "PC");

// O lado da sessão com o retrato de agora (o pintar e o limite.js usam)
function ladoDe(s) { return lado(s, blocoAgora()); }
// Há como usar o chat reserva? (uma das conversas aberta, ou um PC que abre): o botão do cartão de limite só com isso
function oferta() {
  const b = blocoAgora(), ss = sessoesAgora(b);
  return !!(ss.hub || ss.nemotron || alvoAgora());
}
function foraDoRetrato() { return foraDe(chamar("pcs") || [], {online: pc => chamar("online", pc) !== false}); }

// A conversa do lado (abre), ou a folha de abrir
function irPara(l, o = {}) {
  const b = blocoAgora(), ss = sessoesAgora(b), s = ss[l];
  try { if (E.op && E.op.store) E.op.store.set(CHAVE_LADO, l); } catch (e) { /* o aparelho sem espaço */ }
  if (s) {
    chamar("abrir", s.pc, String(s.id));
    if (o.avisoLado) chamar("avisar", DICA_LADO, {});
    return true;
  }
  abrirFolhaAbrir(l);
  return false;
}
// A entrada do Menu e o botão «Usar o chat reserva»: o lado de antes (o Hub no botão da central fora: a conversa da Seazone)
function abrirTela(o = {}) {
  let l = "hub";
  if (o.de !== "limite" && o.de !== "fora") {
    try { const g = E.op && E.op.store ? E.op.store.get(CHAVE_LADO) : ""; if (LADOS.includes(g)) l = g; } catch (e) { /* sem store */ }
  }
  const b = blocoAgora(), ss = sessoesAgora(b);
  if (!ss[l] && ss[l === "hub" ? "nemotron" : "hub"] && o.de !== "limite" && o.de !== "fora") l = l === "hub" ? "nemotron" : "hub";
  return irPara(LADOS.includes(o.lado) ? o.lado : l);
}

function abrirFolhaAbrir(l) {
  E.folha = "abrir:" + l;
  desenharFolha();
}
function desenharFolha() {
  if (!E.folha || !E.op) return;
  const b = blocoAgora();
  if (E.folha === "seletor") {
    const s = chamar("aberta") ? sessaoAberta() : null, l = lado(s, b) || "hub";
    const html = htmlSeletor({grupos: grupos(b, l), lado: l, modelo: modeloMostrado(s, b, l), pedindo: !!E.pend});
    return chamar("folha", html);
  }
  const l = E.folha.slice(6);
  const msg = E.ult && E.ult.lado === l && Date.now() < E.ult.ate ? E.ult : null;
  const pc = alvoAgora();   // só o PC que pode (nunca Suna)
  chamar("folha", htmlAbrir({lado: l, pode: !!pc, pc, nomePc: pc ? nomePc(pc) : "", ligado: !!(pc && chamar("online", pc) !== false), visto: !!b,
    abrindo: !!(E.pend && E.pend.tipo === "abrir") || !!(E.espera && E.espera.lado === l && Date.now() < E.espera.ate),
    msg: E.pend && E.pend.tipo === "abrir" ? `pedindo ao ${nomePc(pc)}…` : msg ? msg.texto : E.espera && E.espera.lado === l ? "Abrindo a conversa no Konoha: ela aparece aqui sozinha." : "",
    msgTipo: msg ? msg.tipo : "ok"}));
}
function sessaoAberta() {
  const a = chamar("aberta");
  if (!obj(a)) return null;
  return arr(chamar("sessoes")).find(x => obj(x) && x.pc === a.pc && String(x.id) === String(a.id)) || null;
}
function modeloMostrado(s, b, l) {
  const ot = E.otim[l];
  if (ot && Date.now() < ot.ate) {
    if (b && b.lados[l] && b.lados[l].modelo && b.lados[l].modelo.toLowerCase() === ot.modelo.toLowerCase()) delete E.otim[l];
    else return ot.modelo;
  }
  return modeloDe(s, b, l);
}

async function pedir(tipo, args) {
  if (E.pend) return;
  const pc = alvoAgora();   // o PC que pode (o url.txt do Konoha e não Suna): nunca o primeiro da lista só por ter o bloco
  if (!pc) { E.ult = {lado: args.lado, tipo: "erro", texto: "Nenhum PC oferece o chat reserva agora (o Konoha do WIN fechado).", ate: Date.now() + MOSTRAR_MS}; return redesenhar(); }
  if (chamar("online", pc) === false) { E.ult = {lado: args.lado, tipo: "erro", texto: `O ${nomePc(pc)} está desligado: tente quando ele ligar.`, ate: Date.now() + MOSTRAR_MS}; return redesenhar(); }
  E.pend = {id: "", tipo, lado: args.lado, modelo: args.modelo || "", pc, desde: Date.now()};
  E.ult = null;
  redesenhar();
  try {
    E.pend.id = String(await chamar("pedir", pc, pedido(tipo, args, agoraMs())) || "");
    if (!E.pend.id) throw new Error("o banco não devolveu o pedido");
    relogio(true);
    chamar("volta");
  } catch (e) {
    const motivo = fn(E.op.motivo) ? E.op.motivo(e) : String((e && e.message) || "sem rede");
    concluir({tipo: "erro", texto: `Não saiu do celular: ${motivo}`});
  }
  redesenhar();
}
function concluir(r) {
  const p = E.pend || {};
  E.pend = null;
  E.ult = {lado: p.lado || "", tipo: r.tipo, texto: r.texto, ate: Date.now() + MOSTRAR_MS};
  if (r.tipo === "ok" && p.tipo === "modelo" && r.modelo) E.otim[p.lado] = {modelo: r.modelo, ate: Date.now() + OTIMISTA_MS};
  if (r.tipo === "ok" && p.tipo === "abrir") E.espera = {lado: p.lado, ate: Date.now() + ESPERA_ABRIR_MS};
  if (r.tipo === "erro") chamar("avisar", `Chat reserva: ${r.texto}`, {erro: true});
  if (!E.espera) relogio(false);
  setTimeout(redesenhar, MOSTRAR_MS + 60);
}
function checar() {
  if (E.pend && E.pend.id) {
    const r = resultado(chamar("pedido", E.pend.id), (blocoAgora() || {}).modelos);
    if (r) concluir(r);
    else if (Date.now() - E.pend.desde > SEM_RESPOSTA_MS) concluir({tipo: "erro", texto: `O ${nomePc(E.pend.pc)} não respondeu: tente de novo daqui a pouco.`});
  }
  if (E.espera) {
    const ss = sessoesAgora(blocoAgora()), s = ss[E.espera.lado];
    if (s) {
      const l = E.espera.lado;
      E.espera = null;
      if (E.folha === "abrir:" + l) { E.folha = ""; chamar("fecharFolha"); chamar("abrir", s.pc, String(s.id)); }
    } else if (Date.now() > E.espera.ate) {
      E.ult = {lado: E.espera.lado, tipo: "erro", texto: "A conversa não apareceu: confira o Konoha no WIN.", ate: Date.now() + MOSTRAR_MS};
      E.espera = null;
    }
    if (!E.espera && !E.pend) relogio(false);
  }
  redesenhar();
}
function relogio(ligar) {
  if (ligar && !E.relogio) E.relogio = setInterval(checar, 1000);
  if (!ligar && E.relogio) { clearInterval(E.relogio); E.relogio = 0; }
}
function redesenhar() {
  if (E.folha && E.op && fn(E.op.folhaAberta) && !E.op.folhaAberta()) E.folha = "";
  if (E.folha) desenharFolha();
  const s = sessaoAberta();
  if (s) pintar(s);
}

// O que a página precisa saber da conversa (sem desenhar): {lado, imagem, titulo, pessoal, modelo} ou null
function info(s) {
  const b = blocoAgora(), l = lado(s, b);
  if (!l) return null;
  const mod = modeloMostrado(s, b, l);
  return {lado: l, imagem: aceitaImagem(b, l, mod), titulo: TITULO_LADO[l], pessoal: l === "nemotron" || pessoalCwd(s), modelo: mod};
}
// A faixa da conversa aberta (o desenharDetalhe chama a cada volta). Devolve o info() quando a conversa é do chat reserva
// (a página esconde o 📎, o ✨ Melhorar e o cartão de limite), senão null (e a faixa some).
function pintar(s) {
  const doc = E.doc, el = doc && doc.getElementById("dReserva");
  const b = blocoAgora(), l = lado(s, b);
  if (!l) {
    if (el && !el.classList.contains("hidden")) { el.classList.add("hidden"); el.innerHTML = ""; E.html = ""; }
    return null;
  }
  const ss = sessoesAgora(b), mod = modeloMostrado(s, b, l);
  const causa = causaDaConversa(s.conversa);
  const msg = E.pend && E.pend.lado === l ? (E.pend.tipo === "modelo" ? `pedindo ao ${nomePc(E.pend.pc)}…` : "abrindo…")
    : E.ult && E.ult.lado === l && Date.now() < E.ult.ate ? E.ult.texto : "";
  const html = htmlFaixa({lado: l, temOutro: !!ss[l === "hub" ? "nemotron" : "hub"], modelo: mod, rotulo: rotulo(mod, b ? b.modelos : [], l),
    hub: b && b.hub && l === "hub" ? {...b.hub, lido: b.lido, velho: !b.ok} : null, estado: estadoDe(s, b, l, agoraMs()), causa,
    msg, msgTipo: E.pend ? "andando" : E.ult ? E.ult.tipo : "ok", pedindo: !!(E.pend && E.pend.tipo === "modelo" && E.pend.lado === l),
    seletor: !!(b && grupos(b, l).length), religar: !!(causa && COM_RELIGAR.includes(causa.codigo) && alvoAgora())});
  if (el) {
    if (html !== E.html) { el.innerHTML = html; E.html = html; }
    el.classList.remove("hidden");
  }
  return info(s);
}

function escolher(l, modelo) {
  const b = blocoAgora(), s = sessaoAberta(), atual = lado(s, b) || "hub";
  if (l !== atual) {   // trocar de lado = trocar de conversa (e, se for outro modelo, pedir lá)
    E.folha = ""; chamar("fecharFolha");
    const ss = sessoesAgora(b), outro = ss[l];
    if (!outro) return abrirFolhaAbrir(l);
    chamar("abrir", outro.pc, String(outro.id));
    chamar("avisar", DICA_LADO, {});
    if (modelo && modelo.toLowerCase() !== String(modeloDe(outro, b, l)).toLowerCase()) pedir("modelo", {lado: l, modelo});
    return;
  }
  E.folha = ""; chamar("fecharFolha");
  if (modelo.toLowerCase() === String(modeloMostrado(s, b, l)).toLowerCase()) return;
  pedir("modelo", {lado: l, modelo});
}

// op: {doc, store, pcs() -> lista dos PCs, sessoes() -> todas, aberta() -> {pc, id}|null, abrir(pc, id), pedir(pc, obj) ->
//      Promise<id>, pedido(id) -> a linha do banco, volta(), online(pc), nomePc(pc), avisar(msg, o), folha(html),
//      fecharFolha(), folhaAberta() -> bool, motivo(erro) -> frase, agora() -> ms}
function ligar(op) {
  E.op = op || {};
  const doc = (op && op.doc) || raiz.document;
  if (!doc || E.doc) return;
  E.doc = doc;
  doc.addEventListener("click", e => {
    const alvo = e.target && e.target.closest ? e.target : null;
    if (!alvo) return;
    const aba = alvo.closest("#dReserva [data-cr-lado]");
    if (aba) {
      e.preventDefault();
      const l = aba.dataset.crLado, s = sessaoAberta();
      if (LADOS.includes(l) && l !== lado(s, blocoAgora())) irPara(l, {avisoLado: true});
      return;
    }
    if (alvo.closest("#dReserva [data-cr-seletor]")) {
      e.preventDefault();
      if (!E.pend) { E.folha = "seletor"; desenharFolha(); }
      return;
    }
    const op2 = alvo.closest("#folha [data-cr-modelo]");
    if (op2) { e.preventDefault(); if (!op2.disabled) escolher(op2.dataset.crLado, op2.dataset.crModelo); return; }
    const ab = alvo.closest("[data-cr-abrir]");
    if (ab && (ab.closest("#folha") || ab.closest("#dReserva"))) {
      e.preventDefault();
      if (!ab.disabled) pedir("abrir", {lado: ab.dataset.crAbrir, modo: ab.dataset.crModo});
    }
  });
}

const ChatReserva = {...PURO, ligar, pintar, info, abrirTela, irPara, ladoDe, oferta, foraDoRetrato, rotuloDoBalao, _E: E};
if (typeof module !== "undefined" && module.exports) module.exports = ChatReserva;
else raiz.ChatReserva = ChatReserva;
})(typeof window !== "undefined" ? window : globalThis);
