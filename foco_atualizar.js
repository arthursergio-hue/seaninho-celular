// Seaninho no celular: o «↻ Atualizar» do Foco (10/12/2026; pedido do Arthur pelo hokage-win às 14h0x: «add um botão de
// atualizar»). Pela regra "Monitor e celular compatíveis", é a MESMA ação do botão do PC (C:\dev\konoha-local,
// web/foco_atualizar.js e foco_atualizar_rotas.py; o contrato no docs/FOCO-ATUALIZAR.md de lá): o vigia do Foco roda uma
// volta na hora (as pastas relidas mesmo com o cache, as regras de sempre: a reprovada e a sumida não voltam, o mais novo
// ganha), sem esperar o ciclo de 10 s.
// O caminho é o das ações do app no PC (o cel_pedir tipo "acao", como o OK do Chrome e as Preferências; nada de rede nova):
//   1. o toque pede ao PC que publica hoje.painel.foco_atualizar ({"v": 1, "pode": true, "aberta", "vigia"}: o agente com o
//      url.txt da Orquestradora; 11/12: primeiro o que tem o vigia do Foco, o WIN, porque Suna também roda a Orquestradora,
//      mas sem o vigia, e ali o toque só diria «nada novo») a ação {"acao": "foco_atualizar", "t"}; o agente
//      (foco_atualizar_celular.py) chama a rota
//      local POST /api/foco/atualizar da Orquestradora (só 127.0.0.1, o token do url.txt) e devolve na resposta do pedido
//      {"v", "novas", "vistas", "nomes"?, "hora", "ms", "sem_vigia"?, "prazo"?, "repetido"?} (11/12: «vistas» são só as
//      que o Foco do PC mostra, as chaves do manifesto, e «nomes» as mesmas como a tela as chama; 21/12: uma por vista, o
//      nome é a base, «V3», como no quadro);
//   2. enquanto anda: o ↻ girando, «atualizando…» no botão e, ao lado, onde está («pedindo ao Konoha…», «o vigia está
//      relendo as pastas…»);
//   3. no fim: «nada novo · 14:32:09» ou «2 imagens novas · 14:32:09», com as vistas que mudaram na linha de baixo e o aro
//      verde nos quadros delas. O fim da ação pede o hoje inteiro (volta.js, fimDeAcao) e o agente publica logo (o
//      _prox_publicar = 0): com imagem nova, o resultado espera o Foco relido chegar (até 25 s), para sair junto com as
//      imagens; depois de 8 s fica só o «atualizado às 14:32:09».
// "Não crie, copie": o botão e as frases são os do PC (que copiam o ↻ de recarregar do Gmail e do Google Drive, girando
// enquanto busca, e o «Nenhuma mensagem nova» / «2 novas» do puxar para atualizar do Gmail, com a hora exata do «Updated
// 14:12:31» do Frame.io); a linha de baixo, com o que mudou, copia a do «Atualizado agora» da barra do Mail do iPhone; o aro
// verde dos quadros novos é o do vestir do foco.js do PC.
// (18/12) A arrumação do Foco (o pedido do Arthur pelo celular às 06h5x: «Deveria ser como se eu pedisse a vc para
// ataualizar o foco. Retirar o que já foi e colocar o que está sendo trabalhado. [...] Nunca tive de clicar para ter
// qualquerr alteração.»; o desenho é o da frente foco-atualizar do konoha-local, seção 5): o toque do PC tira o que já foi,
// põe o que as ninjas estão fazendo e troca a imagem atrasada, e a resposta vem com a frase pronta («tirei 3, pus 2,
// atualizei 4 imagens», «nada novo desde 06:50», «ainda conferindo»), que o agente repassa conferida (frase, curto, tirei,
// pus, atualizei, pedidos, nada_desde, arrumou). A régua é a do PC: a resposta com frase passa pelo comFrase (usaFrase e
// comFrase iguais aos do web/foco_atualizar.js de lá; os casos comuns no foco-arrumar-casos.json, byte a byte igual ao do
// konoha-local), e a resposta sem frase (o PC de antes) segue as frases de antes. E o «arruma sozinho»: com o sinal
// trazendo "sozinho" (a chave foco_sozinho do retrato do PC), uma linha logo embaixo do título do Foco diz «arruma sozinho ·
// última mudança 07:10: tirei 1 imagem» (a arrumação roda sozinha no PC a cada 3 min e quando uma ninja entrega).
// Não mexe no foco.js: a linha entra logo depois do título do bloco que ele desenha (o #p-foco é refeito por innerHTML
// quando muda; um MutationObserver só nos filhos do #p-foco a põe de volta, a mesma, com o estado). Freio: um pedido por
// vez e 5 s entre o fim de um e o próximo toque (o freio do PC); o PC desligado não recebe o pedido. Texto só por
// textContent. A parte pura (sem DOM) é testada no Node (test_foco_atualizar.cjs); a tela, no test_web_foco_atualizar.py.
(function (raiz) {
"use strict";

const ACAO = "foco_atualizar";          // a do ganchos_orq.ACAO_FOCO_ATU (o agente)
const CHAVE = "foco_atualizar";         // hoje.painel[CHAVE] (o foco_atualizar_celular.CHAVE)
const MOSTRAR_MS = 8000;                // o resultado fica à vista; depois, só o «atualizado às HH:MM:SS» (o do PC)
const MOSTRAR_ERRO_MS = 12000;
const FREIO_MS = 5000;                  // entre o fim de um e o próximo toque (o FREIO_S da rota do PC)
const ESPERA_FOCO_MS = 25000;           // com imagem nova, o resultado espera o Foco relido até isso
const SEM_RESPOSTA_MS = 120000;         // o pedido sem fim depois disso: «o PC não respondeu»
const ARO_MS = 12000;                   // o aro verde nos quadros que mudaram
// (21/12, o fecho da 2ª rodada; o cético) as vistas da resposta que acendem o aro: eram 24; agora o MAX_VISTAS do foco.js
// (60) e o N_VISTAS do foco_atualizar_celular.py, para um lote grande não deixar sem aro as do fim (as mais novas)
const N_VISTAS = 60;
const BOTAO = "Atualizar", RODANDO = "atualizando…";
const RX_HORA = /^([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/;
const FIM = ["entregue", "erro", "cancelado"];
// (18/12) a arrumação: o «desde» da última mudança («06:50» ou «17/12 18:43», o nada_desde do agente) e as linhas de baixo
// (a dica do PC em palavras: o celular não tem o «passar o mouse»)
const RX_DESDE = /^(?:\d\d:\d\d|\d\d\/\d\d \d\d:\d\d)$/;
// a frase e a forma curta: as expressões do "rx" do foco-arrumar-casos.json (as do agente; o teste confere letra a letra).
// A que não casa (um agente torto, o JSON do banco mexido) sai inteira, nunca cortada, como no agente: o «:/» de um
// endereço ou de um caminho («https://…», «C:/…») também
const RX_FRASE = /^[0-9A-Za-zÀ-ÖØ-öø-ÿ·.\-(),:/ ]{1,120}$/, RX_CURTO = /^[0-9A-Za-zÀ-ÖØ-öø-ÿ·.\-(),:/ ]{1,40}$/;
const conferido = (v, rx) => typeof v === "string" && rx.test(v) && !/[A-Za-z]:\//.test(v) ? v : "";
const CONFERINDO = "A arrumação ainda está conferindo as ninjas, o diário e as pastas: a tela mostra quando terminar.";
const CONFERI = "Conferi as ninjas, o diário e as pastas";
const SOZINHO = "arruma sozinho";

const obj = v => !!v && typeof v === "object" && !Array.isArray(v);
const arr = v => Array.isArray(v) ? v : [];
const fn = f => typeof f === "function";
const umaLinha = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const curto = (s, n) => { const t = umaLinha(s); return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t; };
const seg = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? (n > 1e11 ? n / 1000 : n) : 0; };
const painelDe = p => (p && p.hoje && obj(p.hoje.painel) && p.hoje.painel) || {};
// a mesma chave da vista do foco.js daqui («V3·02», «v3 · 02» e «V3·02 » são a mesma)
const chaveVista = s => umaLinha(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "");

// ==== a parte pura ======================================================================================================
const imagens = n => n === 1 ? "1 imagem nova" : `${n} imagens novas`;
const carimbo = hora => hora ? `atualizado às ${hora}` : "";
// «V3·02» -> «V3» (o vistaTela do PC 08ed63b). (21/12; Arthur 17/12, 09h11: «Retira essa parada de "telhado"») o nome é a
// base; o «(cenário 02)» de antes só vem nos nomes do PC, com o lado a lado (o interruptor)
const vistaTela = k => String(k || "").split("·")[0];
// (21/12) Os quadros do aro: as «vistas» da resposta são as chaves do manifesto («V3·02»); o quadro se chama pela base no
// padrão (uma por vista: «V3») e pela chave no lado a lado («V3·02»). Vale o quadro da chave; sem ele, o da base. Antes, a
// chave «V3·02» nunca casava com o quadro «V3 · telhado», e o aro não aparecia na vista que mudou. quadros: os nomes dos
// quadros na tela. Devolve o Set das chaves (chaveVista) dos quadros que ganham o aro
function quadrosDoAro(vistas, quadros) {
  const tem = new Set(arr(quadros).map(chaveVista)), out = new Set();
  for (const v of arr(vistas)) {
    const k = chaveVista(v), b = chaveVista(vistaTela(v));
    if (k && tem.has(k)) out.add(k);
    else if (b && tem.has(b)) out.add(b);
  }
  return out;
}

// (18/12) A régua do PC (desenho 5.2, o web/foco_atualizar.js do konoha-local): a resposta com frase passa pelo comFrase;
// a do freio, a do prazo e a sem frase (o PC de antes) seguem as frases de antes. status: o HTTP da rota do PC (o agente
// só devolve a resposta que deu certo: aqui vale como 200 com ok)
function usaFrase(r, status) {
  return obj(r) && status !== 429 && !r.freio && !r.prazo && !!r.ok && typeof r.frase === "string" && !!r.frase;
}
const conta = v => Number.isInteger(v) && v > 0 ? Math.min(v, 999) : 0;
const somaDe = r => conta(r.tirei) + conta(r.pus) + conta(r.atualizei);
// A linha de baixo do «nada novo» (a dica do PC, o frase_toque do foco_arrumar.py): o que foi conferido, às que horas, e
// quando foi a última mudança na tela («às 06:50» hoje, «em 17/12 18:43» outro dia)
function dicaNada(hora, desde) {
  const d = typeof desde === "string" && RX_DESDE.test(desde) ? desde : "";
  const quando = d && !d.includes("/") ? `às ${d}` : d ? `em ${d}` : "";
  return `${CONFERI}${hora ? " às " + hora : ""}${quando ? `: a última mudança na tela foi ${quando}.` : ": nada mudou na tela."}`;
}
// -> {texto, curto, dica, tipo, hora}. tipo: «novo» com tirei + pus + atualizei > 0; «nada» com arrumou e zero; «carimbo»
// com arrumou false (a arrumação não terminou no prazo: nunca «nada novo» sem ter conferido). texto = frase + « · » + hora,
// curto = curto + « · » + hora, dica = a do PC ou o carimbo
function comFrase(r, hora) {
  const soma = somaDe(r), h = hora ? ` · ${hora}` : "";
  const tipo = r.arrumou === false ? "carimbo" : soma > 0 ? "novo" : r.arrumou === true ? "nada" : "carimbo";
  const frase = String(r.frase), c = typeof r.curto === "string" && r.curto ? r.curto : frase;
  return {texto: frase + h, curto: c + h, dica: typeof r.dica === "string" && r.dica ? r.dica : carimbo(hora), tipo, hora};
}
// O «arruma sozinho» do sinal ({frase, hora}, o agente já conferiu; aqui de novo) -> {frase, hora} ou null
function sozinhoDe(s) {
  if (!obj(s)) return null;
  const frase = typeof s.frase === "string" ? curto(s.frase, 120) : "";
  return {frase, hora: frase && typeof s.hora === "string" && RX_DESDE.test(s.hora) ? s.hora : ""};
}
// A linha embaixo do título do Foco: «arruma sozinho · última mudança 07:10: tirei 1 imagem»; sem mudança ainda, só
// «arruma sozinho»; sem o sinal, ""
function linhaSozinho(s) {
  const z = sozinhoDe(s);
  if (!z) return "";
  if (!z.frase) return SOZINHO;
  return `${SOZINHO} · última mudança${z.hora ? " " + z.hora : ""}: ${z.frase}`;
}

// O PC que oferece o ↻ (o melhor primeiro: o que tem o vigia do Foco, depois o ligado, depois o da Orquestradora aberta), ou
// null. ctx: {online(pc)}. (11/12, o cético) Com Konoha e Suna ligadas e as duas Orquestradoras abertas, o empate ficava na
// ordem da lista (alfabética: o SEAZONE192 antes) e o toque ia a Suna, sem vigia: «nada novo» sempre. O vigia vem primeiro
// até sobre o ligado: com o WIN fora do ar, o toque diz «o Konoha está desligado» em vez de um «nada novo» de Suna. O agente
// de antes (sem o "vigia") conta como sem vigia.
function sinal(pcs, ctx = {}) {
  const online = fn(ctx.online) ? ctx.online : () => true;
  const out = [];
  for (const p of (Array.isArray(pcs) ? pcs : Object.values(pcs || {}))) {
    if (!p || !p.pc) continue;
    const s = painelDe(p)[CHAVE];
    if (!obj(s) || s.v !== 1 || s.pode !== true) continue;
    const soz = sozinhoDe(s.sozinho);   // (18/12) o «arruma sozinho» do PC (só com a arrumação rodando lá)
    out.push({pc: String(p.pc), aberta: s.aberta === true, online: !!online(String(p.pc)), vigia: s.vigia === true, ...(soz ? {sozinho: soz} : {})});
  }
  out.sort((a, b) => (b.vigia - a.vigia) || (b.online - a.online) || (b.aberta - a.aberta));
  return out[0] || null;
}
// O «gerado» mais novo do Foco publicado (os segundos do manifesto): mudou depois do toque = o Foco relido chegou
function geradoDe(pcs) {
  let g = 0;
  for (const p of (Array.isArray(pcs) ? pcs : Object.values(pcs || {}))) {
    const f = painelDe(p).foco;
    if (obj(f)) g = Math.max(g, seg(f.gerado));
  }
  return g;
}
// O texto do pedido (o cel_pedir tipo "acao"); agora: ms (o agente confere o prazo de 5 min com ele)
const pedido = agora => ({acao: ACAO, t: Math.round(Number(agora) || Date.now())});

// A linha do pedido (a do banco: {estado, resposta, erro}) -> {tipo, texto, sub, hora, vistas, novas}; null enquanto anda.
// tipo: novo, nada, prazo, erro (a cor). As frases são as do resultado() do PC.
function resultado(row) {
  if (!obj(row) || !FIM.includes(row.estado)) return null;
  const erro = sub => ({tipo: "erro", texto: "não atualizou", sub, hora: "", vistas: [], novas: 0});
  if (row.estado === "cancelado") return erro("O pedido foi cancelado.");
  if (row.estado === "erro") return erro(curto(row.erro, 240) || "O PC não conseguiu atualizar o Foco.");
  let r = null;
  try { r = JSON.parse(String(row.resposta || "")); } catch (e) { r = null; }
  if (!obj(r)) return erro("O PC respondeu torto: tente de novo.");
  const hora = typeof r.hora === "string" && RX_HORA.test(r.hora) ? r.hora : "", em = hora ? ` · ${hora}` : "";
  const n = Number.isInteger(r.novas) && r.novas > 0 ? Math.min(r.novas, 999) : 0;
  const vistas = arr(r.vistas).filter(v => typeof v === "string").map(v => curto(v, 24)).filter(Boolean).slice(0, N_VISTAS);
  // (11/12) os nomes da tela que o PC manda («V3», não «V3·02»; «V3 (cenário 02)» só no lado a lado), um por vista; sem eles
  // (o PC de antes), a base da chave (21/12, o vistaTela do PC 08ed63b)
  const nomes = arr(r.nomes).length === vistas.length && arr(r.nomes).every(x => typeof x === "string" && umaLinha(x))
    ? arr(r.nomes).map(x => curto(x, 40)) : vistas.map(vistaTela);
  const base = {hora, vistas: [], novas: 0};
  if (r.prazo === true) return {...base, tipo: "prazo", texto: `ainda relendo as pastas${em}`,
    sub: "A rodada passou de 20 s e segue sozinha: as imagens chegam quando ela acabar."};
  if (r.sem_vigia === true) return {...base, tipo: "nada", texto: `nada novo (o vigia roda em Konoha)${em}`,
    sub: "Neste PC o vigia do Foco não roda: nada foi relido."};
  // (18/12) a arrumação: a frase pronta do PC (o comFrase); embaixo, o que mudou (os nomes, com «(saiu)» e «(entrou)») ou o
  // que foi conferido. A frase vem com «nada novo» só quando o PC conferiu (arrumou); o «ainda conferindo» é um carimbo.
  // A frase torta (fora do RX_FRASE) não passa: as frases de antes; a forma curta torta vira a própria frase
  const fr = {...r, ok: true, frase: conferido(r.frase, RX_FRASE), curto: conferido(r.curto, RX_CURTO)};
  if (usaFrase(fr, 200)) {
    const c = comFrase(fr, hora), novo = c.tipo === "novo";
    const sub = novo ? nomes.join(", ") : c.tipo === "nada" ? dicaNada(hora, r.nada_desde) : CONFERINDO;
    return {tipo: c.tipo, texto: c.texto, curto: c.curto, sub, hora, vistas: novo ? vistas : [], novas: novo ? (n || somaDe(r) || 1) : 0};
  }
  if (!n) return {...base, tipo: "nada", texto: `nada novo${em}`, sub: "O vigia releu as pastas e nenhuma imagem mudou."};
  return {tipo: "novo", texto: `${imagens(n)}${em}`, sub: nomes.join(", "), hora, vistas, novas: n};
}
// Onde o pedido está, para a linha ao lado do botão enquanto anda. fase: mandando | andando | chegando; nome: o do PC;
// arruma (18/12): o PC tem a arrumação (o sinal com o «arruma sozinho»): o toque confere as ninjas, não só as pastas
function andamento(fase, row, nome, arruma = false) {
  if (fase === "mandando") return `pedindo ao ${nome}…`;
  if (fase === "chegando") return "trazendo as imagens…";
  if (obj(row) && row.estado === "escrevendo") return arruma ? "conferindo as ninjas, o diário e as pastas…" : "o vigia está relendo as pastas…";
  return `esperando o ${nome}…`;
}

const PURO = {ACAO, CHAVE, N_VISTAS, MOSTRAR_MS, FREIO_MS, ESPERA_FOCO_MS, SEM_RESPOSTA_MS, BOTAO, RODANDO, imagens, carimbo, vistaTela,
  quadrosDoAro, sinal, geradoDe, pedido, resultado, andamento, chaveVista, usaFrase, comFrase, dicaNada, sozinhoDe, linhaSozinho, CONFERINDO,
  SOZINHO, RX_FRASE, RX_CURTO};

// ==== a tela (só no navegador) ==========================================================================================
// fase: pronto | mandando | andando | chegando. ultimo: o último resultado; hora: a do último que trouxe hora (o carimbo).
// soz (18/12): a linha do «arruma sozinho», logo embaixo do título (antes da do botão).
const E = {op: null, doc: null, el: null, bt: null, tx: null, res: null, sub: null, soz: null, lista: [], sinal: null, fase: "pronto",
  id: "", pc: "", desde: 0, row: null, gerado0: 0, chegou: null, chegandoAte: 0, ultimo: null, mostrarAte: 0, hora: "",
  proxToque: 0, freioAte: 0, novos: [], aroAte: 0, tid: 0, relogio: 0, mo: null};
const agoraMs = () => (E.op && fn(E.op.agora) ? Number(E.op.agora()) || Date.now() : Date.now());
const nomePc = pc => (E.op && fn(E.op.nomePc) ? E.op.nomePc(pc) : String(pc || "PC")) || "PC";
const online = pc => !(E.op && fn(E.op.online)) || !!E.op.online(pc);

// o ↻ em traço, como o do PC (a seta redonda do «recarregar» do Gmail e do Drive; nada de emoji)
function seta(doc) {
  const NS = "http://www.w3.org/2000/svg", s = doc.createElementNS(NS, "svg"), p = doc.createElementNS(NS, "path");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "fca-ic"); s.setAttribute("aria-hidden", "true");
  p.setAttribute("d", "M20.5 12a8.5 8.5 0 1 1-8.5-8.5c2.4 0 4.66.95 6.37 2.6L20.5 8M20.5 3.5V8H16");
  s.append(p);
  return s;
}
function criarLinha(doc) {
  const el = doc.createElement("div"), bt = doc.createElement("button"), tx = doc.createElement("span");
  const txt = doc.createElement("span"), res = doc.createElement("span"), sub = doc.createElement("span");
  el.className = "fca"; el.setAttribute("role", "group"); el.setAttribute("aria-label", "Atualizar o Foco");
  bt.type = "button"; bt.className = "fca-bt"; bt.dataset.fcaAtualizar = "";
  tx.className = "fca-tx"; tx.textContent = BOTAO;
  bt.append(seta(doc), tx);
  txt.className = "fca-txt";
  res.className = "fca-res"; res.setAttribute("role", "status"); res.setAttribute("aria-live", "polite");
  sub.className = "fca-sub";
  txt.append(res, sub);
  el.append(bt, txt);
  Object.assign(E, {el, bt, tx, res, sub});
}
const texto = (el, s) => { if (el && el.textContent !== s) el.textContent = s; };
const attr = (el, k, v) => { if (el && el.getAttribute(k) !== v) el.setAttribute(k, v); };

// A linha logo depois do título do bloco do Foco (o h3, ou a caixa .esp-cab que o espaco.js põe em volta dele); sem o bloco
// (o Foco não publicado) ou sem o PC que oferece, ela sai. (18/12) Com o «arruma sozinho» do PC (ligado), ele vem antes,
// logo embaixo do título; com o PC fora do ar, sai (lá a arrumação não está rodando).
function colocar() {
  const doc = E.doc;
  if (!doc) return;
  const sec = doc.querySelector("#p-foco > section.fc");
  const fora = () => { for (const x of [E.el, E.soz]) if (x && x.isConnected) x.remove(); };
  if (!sec || !E.sinal) return fora();
  if (!E.el) criarLinha(doc);
  const cab = sec.querySelector(":scope > .esp-cab") || sec.querySelector(":scope > h3");
  if (!cab) return;
  const zs = E.sinal.online ? linhaSozinho(E.sinal.sozinho) : "";
  if (zs) {
    if (!E.soz) {
      E.soz = doc.createElement("p");
      E.soz.className = "fca-soz";
      E.soz.title = "A arrumação do Foco roda sozinha no PC a cada 3 min e quando uma ninja entrega: tira o que já foi, põe o que está sendo feito e troca a imagem atrasada.";
    }
    texto(E.soz, zs);
    if (cab.nextElementSibling !== E.soz) cab.after(E.soz);
    if (E.soz.nextElementSibling !== E.el) E.soz.after(E.el);
    return;
  }
  if (E.soz && E.soz.isConnected) E.soz.remove();
  if (cab.nextElementSibling !== E.el) cab.after(E.el);
}
// O aro verde nos quadros que mudaram (o foco.js refaz os quadros quando a imagem chega: põe de novo)
function aros() {
  const doc = E.doc;
  if (!doc) return;
  const vale = E.novos.length > 0 && Date.now() < E.aroAte, qs = [...doc.querySelectorAll("#p-foco [data-fc-vista]")];
  const alvo = vale ? quadrosDoAro(E.novos, qs.map(q => q.dataset.fcVista)) : new Set();   // (21/12) pela chave ou pela base
  for (const q of qs) {
    const novo = vale && alvo.has(chaveVista(q.dataset.fcVista));
    if (novo !== q.hasAttribute("data-fca-novo")) { if (novo) q.setAttribute("data-fca-novo", ""); else q.removeAttribute("data-fca-novo"); }
  }
}
function pintarLinha() {
  if (!E.el) return;
  const rodando = E.fase !== "pronto", agora = Date.now();
  const freio = !rodando && agora < E.freioAte, mostrando = !rodando && !freio && E.ultimo && agora < E.mostrarAte;
  attr(E.bt, "aria-busy", String(rodando));
  attr(E.bt, "aria-disabled", String(rodando));
  E.bt.classList.toggle("rodando", rodando);
  texto(E.tx, rodando ? RODANDO : BOTAO);
  const nome = nomePc(E.pc || (E.sinal && E.sinal.pc)), arruma = !!(E.sinal && E.sinal.sozinho);
  // (18/12) com a arrumação no PC, o botão diz o que o toque faz agora (a DICA do botão do PC)
  attr(E.bt, "aria-label", rodando ? `Atualizando o Foco: ${andamento(E.fase, E.row, nome, arruma)}`
    : arruma ? `Atualizar o Foco agora: tira o que já foi, põe o que as ninjas estão fazendo e troca a imagem atrasada (o mesmo roda sozinho no ${nome} a cada 3 min)`
      : `Atualizar o Foco agora (o vigia do ${nome} relê as pastas e traz as imagens mais novas)`);
  let res = "", sub = "", tipo = "carimbo";
  if (rodando) { res = andamento(E.fase, E.row, nome, arruma); tipo = "andando"; }
  else if (freio) { res = `aguarde ${Math.max(1, Math.ceil((E.proxToque - agora) / 1000))} s`; tipo = "freio"; }
  else if (mostrando) { res = E.ultimo.texto; sub = E.ultimo.sub || ""; tipo = E.ultimo.tipo; }
  else {
    res = carimbo(E.hora);
    if (E.sinal && !E.sinal.online) { res = `${nomePc(E.sinal.pc)} fora do ar${res ? " · " + res : ""}`; tipo = "parado"; }
  }
  texto(E.res, res);
  texto(E.sub, sub);
  E.res.hidden = !res;
  E.sub.hidden = !sub;
  attr(E.res, "data-tipo", tipo);
  aros();
}

// O pedido andou? (a cada desenho do Início e a cada segundo enquanto anda)
function checar() {
  const agora = Date.now();
  if (E.fase === "andando") {
    const row = E.op && fn(E.op.pedido) ? E.op.pedido(E.id) : null;
    E.row = row;
    const r = resultado(row);
    if (r) {
      // com imagem nova, espera o Foco relido (o «gerado» do manifesto mais novo que o do toque) para sair junto dele
      if (r.tipo === "novo" && geradoDe(E.lista) <= E.gerado0) { E.fase = "chegando"; E.chegou = r; E.chegandoAte = agora + ESPERA_FOCO_MS; }
      else concluir(r);
    } else if (agora - E.desde > SEM_RESPOSTA_MS) {
      concluir({tipo: "erro", texto: "não atualizou", sub: `O ${nomePc(E.pc)} não respondeu: tente de novo daqui a pouco.`, hora: "", vistas: [], novas: 0});
    }
  }
  if (E.fase === "chegando" && (geradoDe(E.lista) > E.gerado0 || agora >= E.chegandoAte)) concluir(E.chegou);
  pintarLinha();
}
function concluir(r) {
  E.fase = "pronto"; E.id = ""; E.row = null; E.chegou = null;
  const agora = Date.now();
  E.ultimo = r;
  if (r.hora) E.hora = r.hora;
  E.mostrarAte = agora + (r.tipo === "erro" ? MOSTRAR_ERRO_MS : MOSTRAR_MS);
  E.proxToque = agora + FREIO_MS;
  if (r.tipo === "novo") { E.novos = [...r.vistas]; E.aroAte = agora + ARO_MS; }   // (21/12) as chaves; o aros() acha o quadro
  if (r.tipo === "erro" && E.op && fn(E.op.avisar)) E.op.avisar(`O Foco não atualizou: ${r.sub}`, {erro: true});
  relogio(false);
  clearTimeout(E.tid);
  // o resultado sai sozinho (fica o carimbo) e o aro apaga
  E.tid = setTimeout(pintarLinha, Math.max(E.mostrarAte, E.aroAte) - agora + 50);
  setTimeout(pintarLinha, E.mostrarAte - agora + 50);
}
function relogio(ligar) {
  if (ligar && !E.relogio) E.relogio = setInterval(checar, 1000);
  if (!ligar && E.relogio) { clearInterval(E.relogio); E.relogio = 0; }
}

async function tocar() {
  if (E.fase !== "pronto") return;
  const agora = Date.now(), s = E.sinal;
  if (agora < E.proxToque) {   // o freio: «aguarde N s» por 2,5 s, sem pedir nada
    E.freioAte = Math.min(E.proxToque, agora + 2500);
    pintarLinha();
    setTimeout(pintarLinha, E.freioAte - agora + 50);
    return;
  }
  if (!s) return;
  if (!online(s.pc)) {
    concluir({tipo: "erro", texto: "não atualizou", sub: `O ${nomePc(s.pc)} está desligado: tente quando ele ligar.`, hora: "", vistas: [], novas: 0});
    return pintarLinha();
  }
  Object.assign(E, {fase: "mandando", pc: s.pc, desde: agora, row: null, ultimo: null, gerado0: geradoDe(E.lista), freioAte: 0});
  pintarLinha();
  try {
    E.id = String(await E.op.pedir(s.pc, pedido(agoraMs())) || "");
    if (!E.id) throw new Error("o banco não devolveu o pedido");
    E.fase = "andando";
    relogio(true);
    if (fn(E.op.volta)) E.op.volta();
  } catch (e) {
    concluir({tipo: "erro", texto: "não saiu do celular", sub: fn(E.op.motivo) ? E.op.motivo(e) : String((e && e.message) || "sem rede"), hora: "", vistas: [], novas: 0});
  }
  pintarLinha();
}

// A cada desenho do Início (a página chama depois do Foco.pintar): o PC que oferece, a linha no lugar, o pedido que andou.
function pintar(lista) {
  if (!E.doc) return;
  E.lista = Array.isArray(lista) ? lista : Object.values(lista || {});
  E.sinal = sinal(E.lista, {online});
  colocar();
  checar();
}
// op: {doc, pedir(pc, obj) -> Promise<id do pedido>, pedido(id) -> a linha do banco | null, volta(), online(pc),
//      nomePc(pc), avisar(msg, opcoes), motivo(erro) -> frase, agora() -> ms}
function ligar(op) {
  E.op = op || {};
  const doc = (op && op.doc) || raiz.document;
  if (!doc || E.doc) return;
  E.doc = doc;
  doc.addEventListener("click", e => {
    const b = e.target && e.target.closest && e.target.closest("#p-foco button.fca-bt[data-fca-atualizar]");
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    tocar();
  });
  const alvo = doc.getElementById("p-foco");
  if (alvo && fn(raiz.MutationObserver)) {   // o Foco refeito (innerHTML): a linha e os aros de volta, antes de pintar a tela
    E.mo = new raiz.MutationObserver(() => { colocar(); aros(); });
    E.mo.observe(alvo, {childList: true});
  }
}

const FocoAtualizar = {...PURO, ligar, pintar, tocar, _E: E};
if (typeof module !== "undefined" && module.exports) module.exports = FocoAtualizar;
else raiz.FocoAtualizar = FocoAtualizar;
})(typeof window !== "undefined" ? window : globalThis);
