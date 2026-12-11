// Seaninho no celular: o painel «🎯 Foco · Trancoso, 4 imagens» no alto do Início (08/12/2026; pedido do Arthur às 06h16,
// cobrado às 06h52: «e os cards com as imagens fixadas na tela?»). Pela regra "Monitor e celular compatíveis", é o MESMO
// painel da Orquestradora do PC (C:\dev\konoha-local, web/foco.js e web/foco.css; o manifesto no docs/FOCO-IMAGENS.md de
// lá): as 4 imagens em que estamos trabalhando, cada uma na versão mais nova do processo, com o selo da etapa em cor, a
// linha de estado («modelo v2l2 montando», «render na fila», «no revisor», «nas Prévias»), o PC, o «há N» e o nome do
// arquivo. Tocar abre a tela «antes × agora» (v47, 11/12: o slider por padrão, «Lado a lado» e «Só a final», o toque
// longo como o botão direito; ver «a comparação», abaixo); de lá, a imagem grande abre no visor de foto do app (marcar.js).
// "Não crie, copie":
//   - os quadros copiam os do foco.css do PC (que copiam a grade de revisão do Frame.io): a imagem inteira num fundo
//     neutro, o rótulo da vista no canto de cima à esquerda, o selo de status colorido no da direita («cru», «no revisor»,
//     «aprovada»), o nome do arquivo e o «PC · há N min» embaixo; as cores de cada etapa são as de lá (--fc-c), no tom do
//     vidro escuro do app;
//   - a linha de estado copia a .fc-linha do PC (a linha fina no pé da imagem), aqui logo abaixo dela (a 390 px o quadro
//     tem ~170 px: em cima da imagem ela cobriria metade); a da reprovada é a fita vermelha do Frame.io;
//   - o antes × depois copia o «Compare versions» do Frame.io no visor do app (marcar.js: a faixa de miniaturas embaixo,
//     deslizar para o lado), aberto na versão de agora;
//   - a fila das miniaturas (2 por vez, a que falhou espera 1 min) é a do Andamento (andamento.js, vigiar);
//   - o «há N» é o ha() do tarefas.js daqui (o do Konoha).
// Fonte: hoje.painel.foco de cada PC (o foco_celular.py do agente, que lê o foco-imagens.json do Konoha). Sem o campo
// (agente antigo, ou o PC sem o manifesto), o bloco não aparece. Com os dois PCs publicando, cada vista mostra a versão
// mais nova dos dois. Só lê: nada aqui grava, manda ou apaga. Todo texto de fora entra por esc(). As contas e o HTML são
// puros (testados no Node: test_foco.cjs); a tela (pintar, ligar) só no navegador (test_web_foco.py).
(function (raiz) {
"use strict";

const ETAPAS = ["modelo", "cru", "revisor", "reprovada", "aprovada", "previas"];
const ROTULOS = {modelo: "modelo", cru: "cru", revisor: "no revisor", reprovada: "reprovada", aprovada: "aprovada", previas: "nas Prévias"};
const DICAS = {modelo: "Modelo: o 3D antes do render", cru: "Cru: o render saiu, ainda sem revisão", revisor: "No revisor: esperando a conferência",
  reprovada: "Reprovada pelo revisor", aprovada: "Aprovada pelo revisor", previas: "Nas Prévias: já foi para o painel de prévias"};
const TITULO = "Foco · Trancoso, 4 imagens";
const RX_FOTO = /^[0-9a-f]{16,40}$/;
const MAX_VISTAS = 12;

const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]));
const umaLinha = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const curto = (s, n) => { const t = umaLinha(s); return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t; };
const obj = v => !!v && typeof v === "object" && !Array.isArray(v);
const arr = v => Array.isArray(v) ? v : [];
const fn = f => typeof f === "function";
const seg = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? (n > 1e11 ? n / 1000 : n) : 0; };
const painelDe = p => (p && p.hoje && obj(p.hoje.painel) && p.hoje.painel) || {};
// "aérea", "AEREA" e "Aérea " são a mesma vista (o chave_vista do foco.py)
const chaveVista = s => umaLinha(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const dois = n => String(n).padStart(2, "0");

// "06h40" (a hora local do aparelho; o PC e o celular estão no mesmo fuso); "07/12 · 22h40" quando não é de hoje
function quando(t, agora) {
  t = seg(t);
  if (!t) return "";
  const d = new Date(t * 1000), h = new Date(Number(agora) || Date.now()), hm = `${dois(d.getHours())}h${dois(d.getMinutes())}`;
  const hoje = d.getFullYear() === h.getFullYear() && d.getMonth() === h.getMonth() && d.getDate() === h.getDate();
  return hoje ? hm : `${dois(d.getDate())}/${dois(d.getMonth() + 1)} · ${hm}`;
}
// "agora", "há 40 s", "há 3 min", "há 2 h 05", "há 2 d" (o ha() do tarefas.js daqui). agora: ms.
function ha(t, agora) {
  t = seg(t);
  if (!t) return "";
  const s = Math.max(0, Math.round((Number(agora) || Date.now()) / 1000 - t));
  if (s < 5) return "agora";
  if (s < 60) return `há ${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  if (h < 24) return r ? `há ${h} h ${dois(r)}` : `há ${h} h`;
  return `há ${Math.floor(h / 24)} d`;
}

// ---- juntar os PCs ------------------------------------------------------------------------------------------------------
// Uma versão como veio do agente, conferida campo a campo (o que não é do formato sai); null quando não vale.
function versao(x) {
  if (!obj(x)) return null;
  const etapa = ETAPAS.includes(x.etapa) ? x.etapa : "";
  if (!etapa) return null;
  const foto = typeof x.foto === "string" && RX_FOTO.test(x.foto) ? x.foto : null;
  // ruim: o PC tentou e a imagem não abre (corrompida, cortada, grande demais): o quadro diz isso em vez do brilho de
  // «carregando» (o foco_celular.py manda "ruim": true com a foto null; vale até o arquivo mudar)
  return {etapa, rotulo: ROTULOS[etapa], pc: curto(x.pc, 20), quando: seg(x.quando), motivo: curto(x.motivo, 200),
    nome: curto(x.nome, 120), foto, ruim: !foto && x.ruim === true};
}
// pcs: os PCs da página (cada um com hoje.painel.foco); ctx: {online(pc)}. Devolve null (nenhum PC publica o foco) ou
// {titulo, gerado, vistas: [{vista, etapa, rotulo, pc, quando, motivo, nome, foto, ruim, anterior, _pub}], pcs, vivo}.
// Com dois PCs publicando, cada vista fica com a versão mais nova (o "quando"); a ordem e o título são os do PC que
// gravou o manifesto por último; vivo: algum PC que publica está ligado.
function juntar(pcs, ctx = {}) {
  const online = fn(ctx.online) ? ctx.online : () => true;
  const lista = (Array.isArray(pcs) ? pcs : Object.values(pcs || {})).filter(p => p && p.pc);
  const pubs = [];
  for (const p of lista) {
    const f = painelDe(p).foco;
    if (!obj(f) || f.v !== 1 || !Array.isArray(f.vistas)) continue;
    pubs.push({pc: String(p.pc), f, gerado: seg(f.gerado)});
  }
  if (!pubs.length) return null;
  pubs.sort((a, b) => b.gerado - a.gerado);
  const ordem = [], porChave = new Map();
  for (const x of pubs) {
    for (const v of x.f.vistas) {
      if (!obj(v)) continue;
      const nome = curto(v.vista, 24), k = chaveVista(nome);
      if (!k) continue;
      const atual = versao(v), ant = atual ? versao(v.anterior) : null;
      // (11/12) só o telhado: a vista sem o cenário à vista vem vazia com o aviso «sem versão com telhado ainda» (falta)
      const falta = !atual && typeof v.falta === "string" ? curto(v.falta, 60) : "";
      const item = {vista: nome, ...(atual || {etapa: "", rotulo: "", pc: "", quando: 0, motivo: "", nome: "", foto: null, ruim: false}),
        ...(falta ? {falta} : {}), anterior: ant, _pub: x.pc};
      const ja = porChave.get(k);
      if (!ja) {
        if (ordem.length >= MAX_VISTAS) continue;
        ordem.push(k);
        porChave.set(k, item);
      } else if ((item.etapa && !ja.etapa) || (item.etapa && item.quando > ja.quando)) porChave.set(k, {...item, vista: ja.vista});   // o nome é o da ordem
    }
  }
  if (!ordem.length) return null;
  return {titulo: curto(pubs[0].f.titulo, 80) || TITULO, gerado: pubs[0].gerado, vistas: ordem.map(k => porChave.get(k)),
    pcs: pubs.map(x => x.pc), vivo: pubs.some(x => online(x.pc))};
}

// ---- o HTML -------------------------------------------------------------------------------------------------------------
// A linha de baixo do quadro: «WIN · há 14 min» (o «há N» anda sozinho pelo data-fc-t)
// semRelogio: o «há N» fica vazio (a tela compara o HTML sem ele, e o contar() escreve)
const metaDe = (v, agora, semRelogio) => `${v.pc ? `<b class="fc-pc">${esc(v.pc)}</b>` : ""}${v.quando ? `<time class="fc-ha" data-fc-t="${v.quando}" title="${esc(quando(v.quando, agora))}">${semRelogio ? "" : esc(ha(v.quando, agora))}</time>` : ""}`;
// Cada quadro é um item da lista com o botão dentro (<div role="listitem"><button>): o leitor de tela anuncia «botão» e a
// posição na lista. Copia a grade das skills do Estoque daqui (estoque.js, o .es-sk-item com o botão dentro); o
// role="listitem" no próprio <button> trocava o papel de botão pelo de item (o papel explícito vence o do elemento).
const ITEM = conteudo => `<div role="listitem">${conteudo}</div>`;
// (11/12) só o telhado: o agente manda «V3 · telhado»; o canto mostra o nome da vista e, logo abaixo, a etiqueta «telhado»
// (a .fc-cen-tag do Foco do Konoha, que põe a vista e o «telhado» separados). Numa linha só, a 390 px o nome comprido
// («AÉREA · telhado») passava por baixo do selo da etapa. Sem o « · », como antes.
function rotuloVista(nome) {
  const i = nome.lastIndexOf(" · ");
  return i > 0 ? `${esc(nome.slice(0, i))}<span class="fc-cen-tag">${esc(nome.slice(i + 3))}</span>` : esc(nome);
}
function htmlQuadro(v, ctx = {}) {
  const ag = ctx.agora;
  if (!v.etapa) {
    // (11/12) só o telhado: a vista que só tem o 01 diz «sem versão com telhado ainda» (o 01 nunca aparece)
    const falta = umaLinha(v.falta);
    return ITEM(`<div class="fc-q sem${falta ? " fc-falta" : ""}" data-fc-vista="${esc(v.vista)}"><span class="fc-foto"><span class="fc-vista">${rotuloVista(v.vista)}</span>`
      + `<span class="fc-vazio">${esc(falta || "ainda sem imagem")}</span></span><span class="fc-linha vazia">${falta ? "aparece aqui assim que um ninja gravar" : "as sessões ainda não marcaram esta vista"}</span></div>`);
  }
  const rot = `${v.vista}, ${v.rotulo}${v.motivo ? `: ${v.motivo}` : ""}${v.pc ? `, no ${v.pc}` : ""}${v.quando && !ctx.semRelogio ? `, ${ha(v.quando, ag)}` : ""}`;
  // sem foto: a imagem que não abriu no PC (ruim), a que ainda não chegou a ele (tem nome) ou nenhuma; o .fc-vazio desliga
  // o brilho de «carregando»
  const foto = v.foto
    ? `<img alt="" draggable="false" decoding="async" data-fc-foto="${esc(v.foto)}">`
    : `<span class="fc-vazio">${v.ruim ? "a imagem não abriu" : v.nome ? "a imagem ainda não chegou a este PC" : "sem imagem"}</span>`;
  return ITEM(`<button type="button" class="fc-q" data-fc-vista="${esc(v.vista)}" data-e="${esc(v.etapa)}" aria-label="${esc(rot + " · tocar para ver antes × agora; segurar para escolher como")}">`
    + `<span class="fc-foto">${foto}<span class="fc-vista">${rotuloVista(v.vista)}</span>`
    + `<span class="fc-selo" title="${esc(DICAS[v.etapa] || "")}">${esc(v.rotulo)}</span></span>`
    + (v.motivo ? `<span class="fc-linha">${esc(v.motivo)}</span>` : "")
    + `<span class="fc-nome" title="${esc(v.nome)}">${esc(v.nome)}</span>`
    + `<span class="fc-meta">${metaDe(v, ag, ctx.semRelogio)}</span></button>`);
}
// O bloco inteiro (sem o campo: "" e o bloco não aparece). ctx: {agora (ms), semRelogio}.
function htmlBloco(d, ctx = {}) {
  if (!d || !arr(d.vistas).length) return "";
  const vivo = d.vivo !== false;
  return `<section class="bloco fc" aria-label="${esc(d.titulo)}"><h3><span class="fc-h-t">🎯 ${esc(d.titulo)}</span>`
    + `<span class="fc-vivo" data-e="${vivo ? "vivo" : "parado"}" title="${vivo ? "ao vivo: o PC está ligado" : "o PC que publica o foco está fora do ar"}">${vivo ? "ao vivo" : "PC fora do ar"}</span></h3>`
    + `<div class="fc-grade" role="list">${d.vistas.map(v => htmlQuadro(v, ctx)).join("")}</div>`
    + `<p class="fc-dica">toque numa imagem para ver antes × agora · segure para escolher como</p></section>`;
}

// As fotos do visor para uma vista: [a anterior (se tem foto), a de agora], cada uma {id, rotulo, nome, sub}; o índice da
// de agora. Sem nenhuma foto: lista vazia.
// O sub começa pelo motivo (a da reprovada com «Reprovada: »): é o único lugar do celular em que a reprovação da versão
// anterior aparece (o quadro só mostra a de agora). Copia o visor de comparação do Foco do PC (a legenda de cada lado com
// o estado e o motivo) e a nota de revisão do «Compare versions» do Frame.io. O marcar.js escreve o sub por textContent.
const motivoDe = x => x.motivo ? (x.etapa === "reprovada" ? `Reprovada: ${x.motivo}` : x.motivo) : "";
function fotosDe(v, agora) {
  if (!v || !v.etapa) return {lista: [], indice: 0};
  const um = (x, lado) => x && x.foto ? {id: x.foto, rotulo: lado === "antes" ? "Antes" : "Agora",
    nome: `${v.vista} · ${lado} · ${x.rotulo}`, sub: [motivoDe(x), x.pc, quando(x.quando, agora), x.nome].filter(Boolean).join(" · "), motivo: x.motivo} : null;
  const lista = [um(v.anterior, "antes"), um(v, "agora")].filter(Boolean);
  return {lista, indice: Math.max(0, lista.length - 1)};
}

// ==== a comparação: slider, lado a lado ou só a final (11/12, v47) ======================================================
// Pedido do Arthur às 12h1x de 11/12, com o print da tela «antes × agora» da Orquestradora do PC: «essa apresentação deve
// ser em slider»; «por padrão. Posso apertar em um local e ir para lado a lado (botão direito tem essa opção também)»; e às
// 12h2x: «add também visualizar apenas o final». É a MESMA tela do Foco do Konoha (web/foco.js de lá), no celular:
//   - o slider (o padrão): as duas imagens uma sobre a outra e o divisor que desliza, o palco do antes × depois do bloco
//     vivo do Konoha (Vivo.palcoComparar): a alça, a pinça que amplia as duas juntas, o toque duplo (100% ⇄ 2,5×) e, com
//     zoom, o dedo que move a imagem (a alça continua comparando);
//   - lado a lado: no retrato do celular, uma em cima da outra (o lado a lado do Konoha abaixo de 900 px); o toque numa
//     abre a imagem grande no visor do app (marcar.js), com o zoom e o ✏ de sempre;
//   - só a final: a de agora sozinha, inteira (o toque abre no visor).
// «Não crie, copie»: as abas «Slider | Lado a lado | Só a final» copiam o «2-up | Swipe | Onion skin» do diff de imagem do
// GitHub (as do Konoha); o toque longo é o «botão direito» do celular (o menu de ações do toque longo daqui, o das sessões e
// das fixadas), com «Ver lado a lado», «Ver em slider» e «Ver só a final». A escolha fica no aparelho (orq.foco.modo).
// Sem a de antes, só a final; com a de antes ainda sem foto, o slider não dá (fica o lado a lado, que diz o que falta).
const MODOS = ["slider", "lado", "final"];
const MODO_ROT = {slider: "Slider", lado: "Lado a lado", final: "Só a final"};
const MODO_DICA = {slider: "As duas uma sobre a outra, com o divisor que desliza (o padrão)", lado: "As duas inteiras, a de antes em cima e a de agora embaixo",
  final: "Só a de agora, inteira"};
const CHAVE_MODO = "orq.foco.modo";
const modoValido = m => MODOS.includes(m) ? m : "slider";
// o que dá para ver numa vista
function podeModos(v) {
  const tem = !!(v && v.etapa), ant = !!(tem && v.anterior && v.anterior.etapa);
  return {slider: !!(ant && v.foto && v.anterior.foto), lado: ant, final: tem};
}
// o modo que a tela mostra: o escolhido, se der; senão o lado a lado (com a de antes) ou só a final
function modoVisto(v, pref) {
  const p = podeModos(v), m = modoValido(pref);
  if (!p.final) return "";
  return p[m] ? m : p.lado ? "lado" : "final";
}
// os itens do menu do toque longo (a tela aberta, ou o quadro do painel com aberta=false): os outros modos primeiro, depois
// abrir no visor. [{id, rotulo}] (a tela liga cada id à ação)
function itensMenu(v, modo, {aberta = true} = {}) {
  const p = podeModos(v), saida = [];
  if (!p.final) return saida;
  for (const m of MODOS) {
    if (!p[m]) continue;
    if (aberta && m === modo) continue;
    saida.push({id: "modo:" + m, rotulo: (aberta ? "Ver " : "Abrir ") + (m === "slider" ? "em slider" : m === "lado" ? "lado a lado" : "só a final")});
  }
  if (aberta && v.foto) saida.push({id: "visor:agora", rotulo: "🔍 Abrir a de agora no visor (zoom e marcar)"});
  if (aberta && v.anterior && v.anterior.foto) saida.push({id: "visor:antes", rotulo: "🔍 Abrir a de antes no visor"});
  return saida;
}
// A linha de cada lado: «Antes · reprovada · WIN · 06h10 · há 40 min» e o nome do arquivo (o cabeçalho de cada lado no PC)
function htmlLado(x, qual, agora, rot) {
  if (!x) return "";
  return `<p class="fc-cmp-l ${qual}" data-e="${esc(x.etapa)}"><b>${esc(rot || (qual === "antes" ? "Antes" : "Agora"))}</b>`
    + `<span class="fc-cmp-selo" title="${esc(DICAS[x.etapa] || "")}">${esc(x.rotulo)}</span>`
    + `${x.pc ? `<span class="fc-cmp-pc">${esc(x.pc)}</span>` : ""}`
    + `${x.quando ? `<time title="${esc(quando(x.quando, agora))}">${esc(quando(x.quando, agora))} · <span data-fc-t="${x.quando}">${esc(ha(x.quando, agora))}</span></time>` : ""}`
    + `${x.nome ? `<span class="fc-cmp-nome" title="${esc(x.nome)}">${esc(x.nome)}</span>` : ""}</p>`;
}
// O motivo de cada lado, embaixo (a legenda de cada lado no PC); o da reprovada com «Reprovada: »
const htmlLegenda = (x, qual) => x && x.motivo ? `<p class="fc-cmp-leg ${qual}" data-e="${esc(x.etapa)}">${esc(motivoDe(x))}</p>` : "";
const imgDe = (x, qual) => x && x.foto ? `<img alt="${qual === "antes" ? "Antes" : "Agora"}" draggable="false" decoding="async" data-fc-cmp="${esc(x.foto)}">`
  : `<span class="fc-cmp-vazio">${x && x.ruim ? "a imagem não abriu no PC" : x && x.nome ? "a imagem ainda não chegou a este PC" : "sem imagem"}</span>`;
// A tela inteira (o HTML; a tela liga os gestos e põe as fotos). ctx: {agora (ms), pos (0..100), indice, total}
function htmlComparar(v, modo, ctx = {}) {
  if (!v || !v.etapa) return "";
  const m = modoVisto(v, modo), p = podeModos(v), ant = v.anterior && v.anterior.etapa ? v.anterior : null, ag = ctx.agora;
  const pos = Math.max(0, Math.min(100, Number.isFinite(Number(ctx.pos)) ? Number(ctx.pos) : 50));
  const sub = !ant ? "sem versão anterior ainda" : m === "final" ? "só a final" : "antes × agora";
  const abas = ant ? `<div class="fc-cmp-modos" role="group" aria-label="Como ver">${MODOS.map(x =>
    `<button type="button" data-fc-modo="${x}" aria-pressed="${x === m}" title="${esc(MODO_DICA[x])}"${p[x] ? "" : " disabled"}>${esc(MODO_ROT[x])}</button>`).join("")}</div>` : "";
  const n = Number(ctx.total) || 0, k = Number(ctx.indice) || 0;
  const navs = n > 1 ? `<span class="fc-cmp-navs"><button type="button" data-fc-ir="-1" aria-label="Vista anterior">‹</button>`
    + `<span class="fc-cmp-pos">${k + 1} de ${n}</span><button type="button" data-fc-ir="1" aria-label="Próxima vista">›</button></span>` : "";
  let palco;
  if (m === "slider") {
    palco = `<div class="fc-cmp-quadro" style="--pos:${pos}%"><div class="fc-cmp-cam a">${imgDe(ant, "antes")}</div><div class="fc-cmp-cam d">${imgDe(v, "agora")}</div>`
      + `<div class="fc-cmp-linha"><span class="fc-cmp-alca" role="slider" tabindex="0" aria-label="Divisor entre antes e agora" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pos)}"></span></div>`
      + `<span class="fc-cmp-et a">Antes</span><span class="fc-cmp-et d">Agora</span></div>`;
  } else if (m === "lado") {
    palco = `<button type="button" class="fc-cmp-foto antes" data-fc-visor="antes" aria-label="Antes: abrir no visor">${imgDe(ant, "antes")}<span class="fc-cmp-et a">Antes</span></button>`
      + `<button type="button" class="fc-cmp-foto agora" data-fc-visor="agora" aria-label="Agora: abrir no visor">${imgDe(v, "agora")}<span class="fc-cmp-et d">Agora</span></button>`;
  } else {
    palco = `<button type="button" class="fc-cmp-foto agora so" data-fc-visor="agora" aria-label="Agora: abrir no visor">${imgDe(v, "agora")}<span class="fc-cmp-et d">Agora</span></button>`;
  }
  const dica = m === "slider" ? "arraste o divisor · pinça amplia · toque duplo: zoom · segure: mais opções"
    : "toque na imagem para ampliar · segure: mais opções";
  return `<div id="fc-cmp" class="fc-cmp" role="dialog" aria-modal="true" aria-label="${esc(`Foco · ${v.vista}: ${sub}`)}" data-modo="${m}" data-fc-vista="${esc(v.vista)}">`
    + `<div class="fc-cmp-topo"><button type="button" class="fc-cmp-voltar" data-fc-fechar aria-label="Voltar">‹</button>`
    + `<div class="fc-cmp-tit"><b>${esc(v.vista)}</b><small>${esc(sub)}</small></div>${navs}</div>`
    + abas
    + `<div class="fc-cmp-info">${m === "final" || !ant ? htmlLado(v, "agora", ag) : htmlLado(ant, "antes", ag) + htmlLado(v, "agora", ag)}</div>`
    + `<div class="fc-cmp-palco" data-modo="${m}">${palco}</div>`
    + `<div class="fc-cmp-pe">${m === "final" || !ant ? htmlLegenda(v, "agora") : htmlLegenda(ant, "antes") + htmlLegenda(v, "agora")}`
    + `<p class="fc-cmp-dica">${esc(dica)}</p></div></div>`;
}
// O zoom das duas juntas no slider (o do palcoComparar do Konoha): o ponto (px, py) do quadro fica parado; 1 a 6×; com
// 1×, sem deslocamento. e = {s, tx, ty, qw, qh}; devolve o estado novo
const ZMAX = 6;
const limita = (v, mn, mx) => Math.min(mx, Math.max(mn, v));
function zoomEm(e, s2, px, py) {
  s2 = limita(Number(s2) || 1, 1, ZMAX);
  const qw = e.qw || 0, qh = e.qh || 0;
  if (px == null) { px = qw / 2; py = qh / 2; }
  px = limita(px, 0, qw); py = limita(py, 0, qh);
  const u = (px - e.tx) / e.s, w = (py - e.ty) / e.s;
  let s = s2, tx = px - u * s, ty = py - w * s;
  if (s2 <= 1.001) { s = 1; tx = 0; ty = 0; }
  return prender({...e, s, tx, ty});
}
const prender = e => ({...e, tx: limita(e.tx, e.qw - e.qw * e.s, 0), ty: limita(e.ty, e.qh - e.qh * e.s, 0)});

// ==== a tela (só no navegador) =========================================================================================
const F = {op: null, d: null, cache: new Map(), voando: new Set(), falhou: new Map(), fila: [], relogio: 0};
const agoraTela = () => (F.op && fn(F.op.agora) ? Number(F.op.agora()) || Date.now() : Date.now());

function porFoto(id, url) {
  if (!raiz.document) return;
  for (const im of raiz.document.querySelectorAll(`#p-foco img[data-fc-foto="${id}"]`)) {
    if (url && im.getAttribute("src") !== url) { im.src = url; im.closest(".fc-foto") && im.closest(".fc-foto").classList.add("ok"); }
  }
}
function bombear() {
  while (F.voando.size < 2 && F.fila.length) {
    const id = F.fila.shift();
    if (F.cache.has(id) || F.voando.has(id)) continue;
    F.voando.add(id);
    Promise.resolve().then(() => F.op.foto(id, "media")).then(url => {
      if (typeof url === "string" && /^(data:image\/|blob:)/.test(url)) {
        F.cache.set(id, url);
        if (F.cache.size > 40) F.cache.delete(F.cache.keys().next().value);
        porFoto(id, url);
      } else F.falhou.set(id, Date.now() + 60000);   // o banco ainda não tem: 1 min
    }, () => F.falhou.set(id, Date.now() + 20000))   // sem rede: 20 s
      .finally(() => { F.voando.delete(id); bombear(); });
  }
}
function pedir(id) {
  if (!F.op || !fn(F.op.foto) || !RX_FOTO.test(id) || F.cache.has(id) || F.voando.has(id) || F.fila.includes(id) || (F.falhou.get(id) || 0) > Date.now()) return;
  F.fila.push(id);
  bombear();
}
// As miniaturas do bloco: a que está na memória entra na hora; as outras pela fila (2 por vez)
function vigiar(el) {
  if (!el || !el.querySelectorAll) return;
  for (const im of el.querySelectorAll("img[data-fc-foto]")) {
    const id = im.dataset.fcFoto;
    if (F.cache.has(id)) porFoto(id, F.cache.get(id)); else pedir(id);
  }
}
function contar() {   // o «há N» anda sozinho (só o texto)
  const doc = raiz.document;
  if (!doc) return;
  const ag = agoraTela();
  for (const t of doc.querySelectorAll("#p-foco [data-fc-t], #fc-cmp [data-fc-t]")) {
    const s = ha(Number(t.dataset.fcT), ag);
    if (t.textContent !== s) t.textContent = s;
  }
}
// Pinta o bloco (só quando o HTML muda: a imagem já carregada não pisca) e pede as miniaturas que faltam
function pintar(el, d, ctx = {}) {
  if (!el) return;
  F.d = d;
  const html = htmlBloco(d, {...ctx, semRelogio: true});   // o «há N» fica fora da comparação (o contar() escreve)
  if (el._html !== html) {   // a mesma marca do por() da página: o Início vazio (por(el, "")) e o foco de volta redesenham
    el._html = html;
    el.innerHTML = html;
    for (const [id, url] of F.cache) porFoto(id, url);
  }
  contar();
  vigiar(el);
}
async function abrir(vista) {
  const v = F.d && arr(F.d.vistas).find(x => x.vista === vista);
  if (!v || !v.etapa) return;
  const {lista, indice} = fotosDe(v, agoraTela());
  if (!lista.length) {
    if (F.op && fn(F.op.avisar)) F.op.avisar(v.ruim ? `A imagem de ${v.vista} não abriu no PC (o arquivo pode estar estragado); a próxima versão dela entra sozinha.`
      : v.nome ? `A imagem de ${v.vista} ainda não chegou a este PC (a do notebook vem pelo Drive).` : `${v.vista} ainda não tem imagem.`);
    return;
  }
  // as miniaturas das duas (a anterior quase nunca está na memória): espera no máximo 1,2 s e abre assim mesmo
  const minis = lista.map(f => F.cache.has(f.id) ? Promise.resolve(F.cache.get(f.id))
    : Promise.resolve().then(() => F.op.foto(f.id, "media")).then(u => { if (typeof u === "string" && u) F.cache.set(f.id, u); return u || ""; }, () => ""));
  await Promise.race([Promise.all(minis), new Promise(r => setTimeout(r, 1200))]);
  const fotos = lista.map(f => ({...f, mini: F.cache.get(f.id) || ""}));
  if (F.op && fn(F.op.ver)) F.op.ver(fotos, indice);
}
// ---- a comparação na tela (11/12, v47): slider, lado a lado ou só a final ----------------------------------------------
// A tela fica por cima do Início (z-index 6, abaixo do visor do app, 7, que ela mesma abre) e põe body.fc-cmp-aberto (o
// menu do toque longo e o aviso sobem por cima dela, no index.html). O toque longo (450 ms parado) ou o botão direito abrem
// o menu do app (op.menu, o abrirMenu das sessões e das fixadas) com os outros modos e o «abrir no visor».
const C = {el: null, vista: "", modo: "", pos: 50, z: null, ptrs: new Map(), gesto: null, segura: null, engole: 0, soltando: false, ultimoToque: null, ro: null, antesFoco: null, ponteiro: "mouse"};
const TOQUE_LONGO = 450;
const docDe = () => (F.op && F.op.doc) || raiz.document;
const lerModo = () => { try { return modoValido(raiz.localStorage && raiz.localStorage.getItem(CHAVE_MODO)); } catch (e) { return "slider"; } };
const guardarModo = m => { try { raiz.localStorage.setItem(CHAVE_MODO, modoValido(m)); } catch (e) { /* sem armazenamento */ } };
const comImagem = () => arr(F.d && F.d.vistas).filter(x => x.etapa);
const vistaDe = vista => comImagem().find(x => x.vista === vista) || null;
// a foto do lado: a miniatura da memória na hora, a "media" do banco se faltar e a "alta" por cima quando chega
function fotoCmp(im) {
  const id = im.dataset.fcCmp;
  if (!id || !F.op || !fn(F.op.foto)) return;
  const por = u => { if (typeof u === "string" && u && im.isConnected && im.dataset.fcCmpAlta !== "1") im.src = u; };
  if (F.cache.has(id)) por(F.cache.get(id));
  else Promise.resolve().then(() => F.op.foto(id, "media")).then(u => { if (typeof u === "string" && u) F.cache.set(id, u); por(u); }, () => {});
  Promise.resolve().then(() => F.op.foto(id, "alta")).then(u => {
    if (typeof u === "string" && u && im.isConnected) { im.src = u; im.dataset.fcCmpAlta = "1"; }
  }, () => {});
}
function abrirComparar(vista, {modo = "", pos = null, manterFoco = false} = {}) {
  const doc = docDe(), lista = comImagem(), v = vistaDe(vista);
  if (!doc || !v) return false;
  if (!fotosDe(v, agoraTela()).lista.length) {   // nenhuma das duas chegou: diz por quê (como antes)
    if (F.op && fn(F.op.avisar)) F.op.avisar(v.ruim ? `A imagem de ${v.vista} não abriu no PC (o arquivo pode estar estragado); a próxima versão dela entra sozinha.`
      : v.nome ? `A imagem de ${v.vista} ainda não chegou a este PC (a do notebook vem pelo Drive).` : `${v.vista} ainda não tem imagem.`);
    return false;
  }
  if (modo) guardarModo(modo);
  const antesFoco = C.el ? C.antesFoco : doc.activeElement;
  fecharComparar(false);
  const p = pos == null ? 50 : limita(Number(pos) || 0, 0, 100);
  const caixa = doc.createElement("div");
  caixa.innerHTML = htmlComparar(v, lerModo(), {agora: agoraTela(), pos: p, indice: lista.indexOf(v), total: lista.length});
  const el = caixa.firstElementChild;
  doc.body.append(el);
  doc.body.classList.add("fc-cmp-aberto");
  Object.assign(C, {el, vista, modo: el.dataset.modo, pos: p, z: {s: 1, tx: 0, ty: 0, qw: 0, qh: 0}, gesto: null, ultimoToque: null, antesFoco});
  C.ptrs.clear();
  for (const im of el.querySelectorAll("img[data-fc-cmp]")) { im.addEventListener("load", () => arrumar()); fotoCmp(im); }
  const palco = el.querySelector(".fc-cmp-palco");
  if (raiz.ResizeObserver && palco) { C.ro = new raiz.ResizeObserver(() => arrumar()); C.ro.observe(palco); }
  arrumar();
  const foco = (manterFoco && el.querySelector(`[data-fc-modo="${C.modo}"]`)) || el.querySelector(".fc-cmp-voltar");
  if (foco) foco.focus({preventScroll: true});
  return true;
}
function fecharComparar(devolver = true) {
  const doc = docDe();
  if (C.segura) { clearTimeout(C.segura.t); C.segura = null; }
  if (C.ro) { C.ro.disconnect(); C.ro = null; }
  if (!C.el) return;
  const el = C.el, antes = C.antesFoco;
  C.el = null; C.vista = ""; C.antesFoco = null;
  el.remove();
  if (doc && doc.body) doc.body.classList.remove("fc-cmp-aberto");
  if (devolver && antes && antes.isConnected && antes.focus) antes.focus({preventScroll: true});
}
// troca o modo da tela aberta (o divisor fica onde estava)
function trocarModo(m) { if (C.el) abrirComparar(C.vista, {modo: m, pos: C.pos, manterFoco: true}); }
function irVista(d) {
  const lista = comImagem(), k = lista.findIndex(x => x.vista === C.vista);
  if (lista.length > 1 && k >= 0) abrirComparar(lista[(k + d + lista.length) % lista.length].vista);
}
// o visor do app (marcar.js) com as duas, aberto na pedida (a de agora ou a de antes). A miniatura que não está na memória
// vem antes, por no máximo 1,2 s, como no abrir() da v46 (revisão de 11/12: no «Só a final» a de antes nunca é pedida, e o
// visor abria com o quadrinho 1 da faixa vazio e a de antes preta até a grande chegar)
async function abrirVisor(vista, qual) {
  const v = vistaDe(vista);
  if (!v || !F.op || !fn(F.op.ver)) return;
  const {lista} = fotosDe(v, agoraTela());
  if (!lista.length) return;
  const i = qual === "antes" && v.anterior && v.anterior.foto ? 0 : lista.length - 1;
  const faltam = lista.filter(f => !F.cache.has(f.id)).map(f => Promise.resolve().then(() => F.op.foto(f.id, "media"))
    .then(u => { if (typeof u === "string" && u) F.cache.set(f.id, u); }, () => {}));
  if (faltam.length) {
    await Promise.race([Promise.all(faltam), new Promise(r => setTimeout(r, 1200))]);
    if (!C.el || C.vista !== vista) return;   // voltou ao Início (ou passou a vista) enquanto esperava
  }
  F.op.ver(lista.map(f => ({...f, mini: F.cache.get(f.id) || ""})), i);
}
// o tamanho do quadro do slider: a imagem inteira (contain) no palco, com a proporção da de agora
function arrumar() {
  if (!C.el || C.modo !== "slider") return;
  const palco = C.el.querySelector(".fc-cmp-palco"), q = C.el.querySelector(".fc-cmp-quadro");
  if (!palco || !q) return;
  const W = palco.clientWidth, H = palco.clientHeight;
  if (!W || !H) return;
  const ims = [...q.querySelectorAll("img")].reverse(), dim = ims.find(i => i.naturalWidth && i.naturalHeight);
  const r = dim ? dim.naturalWidth / dim.naturalHeight : 16 / 9, m = 4;
  const w = Math.max(1, Math.min(W - 2 * m, (H - 2 * m) * r)), h = w / r, z = C.z;
  if (z.qw && z.qh) { z.tx *= w / z.qw; z.ty *= h / z.qh; }
  C.z = prender({...z, qw: w, qh: h});
  Object.assign(q.style, {width: w + "px", height: h + "px", left: (W - w) / 2 + "px", top: (H - h) / 2 + "px"});
  pintarSlider();
}
function pintarSlider(anima) {
  const q = C.el && C.el.querySelector(".fc-cmp-quadro");
  if (!q) return;
  const z = C.z, t = `translate(${z.tx}px,${z.ty}px) scale(${z.s})`;
  q.style.setProperty("--pos", C.pos + "%");
  q.classList.toggle("ampliado", z.s > 1.001);
  q.classList.toggle("anima", !!anima);
  for (const i of q.querySelectorAll("img")) i.style.transform = t;
  const a = q.querySelector(".fc-cmp-alca");
  if (a) a.setAttribute("aria-valuenow", String(Math.round(C.pos)));
}
const mudarPos = p => { C.pos = limita(p, 0, 100); pintarSlider(); };
// o menu do toque longo (e do botão direito) num ponto da tela
const pontoAncora = (x, y) => ({getBoundingClientRect: () => ({left: x, right: x, top: y, bottom: y, width: 0, height: 0})});
function menuNa(vista, x, y, {aberta = true, toque = false} = {}) {
  const v = vistaDe(vista);
  if (!v || !F.op || !fn(F.op.menu)) return false;
  const modo = aberta ? C.modo : lerModo();
  const itens = itensMenu(v, modo, {aberta}).map(it => [it.rotulo, () => {
    const [tipo, qual] = it.id.split(":");
    if (tipo === "modo") { if (aberta) trocarModo(qual); else abrirComparar(vista, {modo: qual}); }
    else if (tipo === "visor") abrirVisor(vista, qual);
  }]);
  if (!itens.length) return false;
  if (aberta) itens.push(["‹ Voltar ao Início", () => fecharComparar()]);
  F.op.menu(itens, pontoAncora(x, y));
  if (toque) { C.engole = Date.now() + 700; C.soltando = true; }   // o clique que sobra do toque longo não abre nada (o do mouse não sobra; ver soltouDedo)
  return true;
}
// segurar parado 450 ms (sem andar 10 px) abre o menu; quem anda cancela
function comecarSegura(e, vista, aberta) {
  if (C.segura) clearTimeout(C.segura.t);
  const x = e.clientX, y = e.clientY;
  C.segura = {x, y, id: e.pointerId, t: setTimeout(() => {
    C.segura = null;
    if (menuNa(vista, x, y, {aberta, toque: true})) {
      C.gesto = null; C.ptrs.clear();
      if (raiz.navigator && raiz.navigator.vibrate) raiz.navigator.vibrate(8);
    }
  }, TOQUE_LONGO)};
}
function andouSegura(e) { if (C.segura && e.pointerId === C.segura.id && Math.hypot(e.clientX - C.segura.x, e.clientY - C.segura.y) > 10) { clearTimeout(C.segura.t); C.segura = null; } }
function soltouSegura() { if (C.segura) { clearTimeout(C.segura.t); C.segura = null; } }
// o dedo que abriu o menu saiu: o iPhone manda o clique AO SOLTAR, por mais que o dedo tenha segurado (o «highlight long
// press» do WebKit); com só os 700 ms depois de o menu abrir, segurar 1,5 s abria a tela por baixo do menu (no quadro) ou o
// visor por baixo dele (na imagem). O clique que sobra é engolido até 500 ms depois de soltar (o gestoFim das fixadas)
function soltouDedo() {
  soltouSegura();
  if (C.soltando) { C.soltando = false; C.engole = Math.max(C.engole, Date.now() + 500); }
}

// os gestos do slider (os do palcoComparar do Konoha): um dedo move o divisor (com zoom, longe da alça, move a imagem);
// dois dedos, a pinça; o toque duplo alterna 100% e 2,5×
function noQuadro(q, x, y) { const r = q.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }
function meio(q) {
  const [a, b] = [...C.ptrs.values()], r = q.getBoundingClientRect();
  return {d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2 - r.left, my: (a.y + b.y) / 2 - r.top};
}
function gestoInicio(e) {
  const q = C.el && C.el.querySelector(".fc-cmp-quadro");
  if (!q || (e.pointerType === "mouse" && e.button !== 0)) return;
  if (e.isPrimary) C.ptrs.clear();
  C.ptrs.set(e.pointerId, {x: e.clientX, y: e.clientY});
  const palco = C.el.querySelector(".fc-cmp-palco");
  try { palco.setPointerCapture(e.pointerId); } catch (err) { /* o ponteiro já saiu */ }
  e.preventDefault();
  if (C.ptrs.size === 2) { soltouSegura(); const m = meio(q); C.gesto = {modo: "pinca", ...m, s: C.z.s, tx: C.z.tx, ty: C.z.ty}; return; }
  if (C.ptrs.size > 2) return;
  const r = q.getBoundingClientRect(), lx = r.left + r.width * C.pos / 100;
  const naLinha = e.target.classList.contains("fc-cmp-alca") || Math.abs(e.clientX - lx) <= (e.pointerType === "mouse" ? 14 : 26);
  const dentro = noQuadro(q, e.clientX, e.clientY);
  C.gesto = {modo: !dentro ? "fundo" : naLinha || C.z.s <= 1.001 ? "divisor" : "mover", x: e.clientX, y: e.clientY, tx: C.z.tx, ty: C.z.ty, mexeu: false};
  if (e.pointerType !== "mouse") comecarSegura(e, C.vista, true);
}
function gestoMove(e) {
  andouSegura(e);
  const q = C.el && C.el.querySelector(".fc-cmp-quadro"), g = C.gesto;
  if (!q || !g || !C.ptrs.has(e.pointerId)) return;
  C.ptrs.set(e.pointerId, {x: e.clientX, y: e.clientY});
  if (g.modo === "pinca") {
    if (C.ptrs.size < 2) return;
    const m = meio(q), u = (g.mx - g.tx) / g.s, w = (g.my - g.ty) / g.s, s = limita(g.s * m.d / g.d, 1, ZMAX);
    C.z = prender({...C.z, s, tx: m.mx - u * s, ty: m.my - w * s});
    pintarSlider(); return;
  }
  const dx = e.clientX - g.x, dy = e.clientY - g.y;
  if (!g.mexeu) { if (Math.hypot(dx, dy) < (e.pointerType === "mouse" ? 4 : 8)) return; g.mexeu = true; }
  if (g.modo === "divisor") { const r = q.getBoundingClientRect(); if (r.width) mudarPos((e.clientX - r.left) / r.width * 100); }
  else if (g.modo === "mover") { C.z = prender({...C.z, tx: g.tx + dx, ty: g.ty + dy}); pintarSlider(); }
}
function gestoFim(e) {
  soltouSegura();
  const q = C.el && C.el.querySelector(".fc-cmp-quadro"), g = C.gesto;
  if (!C.ptrs.has(e.pointerId)) return;
  C.ptrs.delete(e.pointerId);
  if (!q || !g) return;
  if (g.modo === "pinca") {   // tirou um dedo: o outro segue movendo a imagem (com zoom)
    if (C.ptrs.size === 1) { const [p] = [...C.ptrs.values()]; C.gesto = {modo: C.z.s > 1.001 ? "mover" : "nada", x: p.x, y: p.y, tx: C.z.tx, ty: C.z.ty, mexeu: true}; }
    else if (!C.ptrs.size) C.gesto = null;
    C.ultimoToque = null; return;
  }
  if (C.ptrs.size) return;
  C.gesto = null;
  if (g.mexeu || e.type !== "pointerup" || g.modo === "fundo" || Date.now() < C.engole) { C.ultimoToque = null; return; }
  const agora = Date.now(), u = C.ultimoToque;   // toque duplo: 100% ⇄ 2,5× no ponto tocado
  if (u && agora - u.t < 380 && Math.hypot(e.clientX - u.x, e.clientY - u.y) < 30) {
    C.ultimoToque = null;
    const r = q.getBoundingClientRect();
    C.z = zoomEm(C.z, C.z.s > 1.001 ? 1 : 2.5, e.clientX - r.left, e.clientY - r.top);
    pintarSlider(true);
  } else C.ultimoToque = {t: agora, x: e.clientX, y: e.clientY};
}
function ligarTela(doc) {
  // o toque nos botões da tela e nos quadros do painel
  doc.addEventListener("click", e => {
    const t = e.target && e.target.closest ? e.target : null;
    if (!t) return;
    if (C.el && C.el.contains(t)) {
      if (Date.now() < C.engole) { e.preventDefault(); return; }
      const b = t.closest("[data-fc-fechar], [data-fc-modo], [data-fc-ir], [data-fc-visor]");
      if (!b) return;
      e.preventDefault();
      if (b.hasAttribute("data-fc-fechar")) fecharComparar();
      else if (b.dataset.fcModo) { if (!b.disabled && b.dataset.fcModo !== C.modo) trocarModo(b.dataset.fcModo); }
      else if (b.dataset.fcIr) irVista(Number(b.dataset.fcIr));
      else if (b.dataset.fcVisor) abrirVisor(C.vista, b.dataset.fcVisor);
      return;
    }
    const q = t.closest("#p-foco button.fc-q[data-fc-vista]");
    if (!q) return;
    e.preventDefault();
    if (Date.now() < C.engole) return;
    abrirComparar(q.dataset.fcVista);
  });
  // o toque longo (o «botão direito» do celular): na tela aberta (fora do slider, que cuida do dele) e nos quadros do painel
  doc.addEventListener("pointerdown", e => {
    C.ponteiro = e.pointerType || "mouse";   // o último ponteiro (o contextmenu nem sempre diz se veio do dedo)
    if (!e.target || !e.target.closest || e.pointerType === "mouse") return;
    if (C.el && C.el.contains(e.target)) {
      if (e.target.closest(".fc-cmp-quadro") || e.target.closest("button:not([data-fc-visor])")) return;
      comecarSegura(e, C.vista, true);
      return;
    }
    const q = e.target.closest("#p-foco button.fc-q[data-fc-vista]");
    if (q) comecarSegura(e, q.dataset.fcVista, false);
  }, true);
  doc.addEventListener("pointermove", andouSegura, true);
  doc.addEventListener("pointerup", soltouDedo, true);
  doc.addEventListener("pointercancel", soltouDedo, true);
  doc.addEventListener("scroll", soltouSegura, true);
  // o botão direito do mouse (e o contextmenu do toque longo no Android): o mesmo menu; o do iOS (Salvar imagem) fica fora
  doc.addEventListener("contextmenu", e => {
    if (!e.target || !e.target.closest) return;
    const naTela = !!(C.el && C.el.contains(e.target)), q = !naTela && e.target.closest("#p-foco button.fc-q[data-fc-vista]");
    if (!naTela && !q) return;
    e.preventDefault();
    // o toque longo já abre (ou acabou de abrir) o menu: o contextmenu que o Android manda junto não abre outro
    const toque = C.ponteiro !== "mouse";
    if (C.segura || (toque && Date.now() < C.engole)) return;
    menuNa(naTela ? C.vista : q.dataset.fcVista, e.clientX, e.clientY, {aberta: naTela, toque});
  });
  // o slider: os gestos no palco (o quadro e a volta dele)
  doc.addEventListener("pointerdown", e => { if (C.el && C.modo === "slider" && e.target.closest && e.target.closest("#fc-cmp .fc-cmp-palco")) gestoInicio(e); });
  doc.addEventListener("pointermove", e => { if (C.el && C.modo === "slider" && C.ptrs.size) gestoMove(e); });
  doc.addEventListener("pointerup", e => { if (C.el && C.modo === "slider") gestoFim(e); });
  doc.addEventListener("pointercancel", e => { if (C.el && C.modo === "slider") gestoFim(e); });
  doc.addEventListener("dragstart", e => { if (C.el && C.el.contains(e.target)) e.preventDefault(); });
  // a pinça do Safari (gesture*) amplia a PÁGINA por cima da tela, mesmo com o touch-action do palco (a mesma barreira do
  // visor, no marcar.js, e da tabela cheia, no index.html): com a tela aberta, os dois dedos são dela
  for (const tipo of ["gesturestart", "gesturechange"]) doc.addEventListener(tipo, e => { if (C.el) e.preventDefault(); }, {passive: false});
  // o teclado (no computador): Esc volta; ← → movem o divisor (Shift: de 10 em 10); , e . passam a vista
  doc.addEventListener("keydown", e => {
    if (!C.el || e.ctrlKey || e.metaKey || e.altKey) return;
    if (doc.querySelector("#visor:not(.hidden), #editor:not(.hidden)")) return;   // o visor (ou o editor) aberto por cima: o teclado é dele
    const k = e.key;
    if (k === "Escape") { e.preventDefault(); e.stopPropagation(); fecharComparar(); }
    else if ((k === "ArrowLeft" || k === "ArrowRight") && C.modo === "slider") { e.preventDefault(); mudarPos(C.pos + (k === "ArrowRight" ? 1 : -1) * (e.shiftKey ? 10 : 2)); }
    else if (k === "," || k === ".") { e.preventDefault(); irVista(k === "," ? -1 : 1); }
  }, true);
}
// op: {doc, foto(id, tamanho) -> Promise<url>, ver(fotos, indice), avisar(msg), agora() -> ms, menu(itens, ancora)}
function ligar(op) {
  F.op = op || {};
  const doc = (op && op.doc) || raiz.document;
  if (!doc || F.ligado) return;
  F.ligado = true;
  ligarTela(doc);
  F.relogio = setInterval(contar, 20000);
}

const Foco = {ETAPAS, ROTULOS, DICAS, TITULO, juntar, versao, rotuloVista, htmlQuadro, htmlBloco, fotosDe, ha, quando, chaveVista, pintar, vigiar, ligar, abrir,
  // (11/12, v47) a comparação: slider (o padrão), lado a lado ou só a final
  MODOS, MODO_ROT, CHAVE_MODO, podeModos, modoVisto, itensMenu, htmlComparar, zoomEm, abrirComparar, fecharComparar, trocarModo,
  comparando: () => C.el ? {vista: C.vista, modo: C.modo, pos: C.pos, zoom: C.z.s} : null, _F: F, _C: C};
if (typeof module !== "undefined" && module.exports) module.exports = Foco;
else raiz.Foco = Foco;
})(typeof window !== "undefined" ? window : globalThis);
