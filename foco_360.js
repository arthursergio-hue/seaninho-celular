// Seaninho no celular: o aéreo 360 no Foco (12/12/2026). Pedido do Arthur às 14h5x: «coloque no foco as 4 imagens de 360, e
// de uma forma que eu possa ver certinho rodando. essas 8 que ja foram pode retirar, se formos fazer revisão pesso para
// colocar de volta.» Pela regra «Monitor e celular iguais», é o MESMO 360 do Foco da Orquestradora do PC (konoha-local,
// docs/FOCO-360.md; os casos comuns no foco-360-casos.json, byte a byte igual nos dois lados).
// "Não crie, copie": o tour 360 da Kel no 3D viewer (szi-3d-viewer, public/trancoso-spot-ii/360/recepcao/tour.js): o
// Pannellum 2.5.6 local (lib/pannellum-2.5.6, sem CDN), o giro sozinho de 2 a 3 graus/s, o hfov 100 com o limite de
// 30 a 120, o hfov que acompanha a tela em pé (hfovNaTela), o + e o − que somam, o «pausar o giro» que volta depois de uns
// segundos parado, o giroscópio («🧭 Mover com o celular»), o botão de tela cheia só onde o navegador deixa e os textos do
// Pannellum em português.
// O que faz:
//   - no quadro do Foco, o aéreo gira devagar sozinho (só o quadro à vista monta o visualizador, pelo IntersectionObserver;
//     o que sai da tela é destruído, com o contexto WebGL junto). (12/12, o cético) O dedo arrastado de lado gira o aéreo
//     ali mesmo; o dedo que desce ou sobe pelo quadro rola a página (o touch-action: pan-y); o toque curto no quadro (ou o
//     ⛶) abre a tela cheia; a pinça só na tela cheia. O dedo vai a um botão por cima do visualizador (o Pannellum não o
//     prende) e o giro de lado é feito aqui (o «dedo no quadro», mais abaixo); com o mouse, arrastar mexe no quadro mesmo
//     (o Pannellum) e a roda rola a página;
//   - a tela cheia: a imagem grande (o "pano"), arrastar com o dedo, a pinça e o + e − para o zoom, o giro lento ao abrir que
//     pausa ao arrastar e volta sozinho depois de 5 s parado, o botão do giro, o 🧭 (o giroscópio, opcional: no iPhone a
//     permissão é pedida no próprio toque, e só funciona no endereço https), a tela cheia do navegador e o ✕ / Esc, que
//     destroem o visualizador;
//   - o «renderizando»: sem imagem, o cartão neutro com a rodinha e a linha dos casos; (12/12, o cético da 3ª rodada) com a
//     última imagem boa (o pendente da fonte v1.3, o estado comum dos aéreos, por horas), ela GIRA inteira como a pronta
//     (o mesmo visualizador reaproveitado), sem esmaecer, e o estado é só o pontinho ocre pulsando no canto de baixo à
//     esquerda, com a linha de baixo inteira em ocre; em conferência (o mesmo nome regravado: o pano null), a prévia fica
//     parada, quase sem esmaecer, sem o ⛶ (o PC faz o mesmo). Quando a imagem fica pronta, o agente manda outra id e o
//     quadro troca sozinho (a id muda com a data e o tamanho do arquivo: nada de imagem velha guardada).
// A ARMADILHA: a página relê o Foco a cada volta e o foco.js troca o HTML do bloco quando algo muda. O visualizador não é
// recriado a cada troca: ele mora fora do HTML (numa caixa nossa) e é levado de volta ao quadro novo enquanto a vista e a
// imagem forem as mesmas (o contexto WebGL vai junto com o canvas); só se recria quando a imagem muda, e se destrói quando
// o quadro sai. Os testes contam os contextos vivos (vivos()).
// Fonte: hoje.painel.foco de cada PC (o foco_celular.py do agente): a vista com "tipo": "360". Sem o campo (agente de antes),
// o foco.js desenha a imagem como sempre. Só lê: nada aqui grava, manda ou apaga. Todo texto de fora entra por esc() (no
// HTML) ou por textContent. As contas e o HTML são puros (testados no Node: test_foco_360.cjs e test_foco_360_celular.py);
// a tela só no navegador (test_web_foco_360.py).
(function (raiz) {
"use strict";

const RX_FOTO = /^[0-9a-f]{16,40}$/;
// o tour da Kel e o Foco do PC (docs/FOCO-360.md do konoha-local, §5): 2 graus por segundo, para a esquerda, e a volta
// do giro 6 s depois do último toque
const GIRO = -2;
const PARADO_MS = 6000;          // a tela cheia volta a girar depois disso parada (o autoRotateInactivityDelay)
const TEXTURA_MINIMA = 4096;     // o celular que não aguenta a textura de 4096 fica com a de 2048 (o tour da Kel)
const HFOV = 100, MIN_HFOV = 30, MAX_HFOV = 120, PASSO_ZOOM = 14;
const PITCH = -10;               // o aéreo olha um pouco para baixo (o terreno), não para o horizonte
const LARGURA_MEDIA = 1024;      // a "media" do 360 (foco_celular.F360_MINI_DEGRAUS): a "alta" que vem assim ainda não chegou
const REPEDIR_MS = 60000;        // a "alta" que ainda não chegou: pede de novo depois disso
const TEXTOS = {   // os do tour da Kel
  loadButtonLabel: "Toque para\ncarregar o 360°",
  loadingLabel: "Carregando…",
  bylineLabel: "",
  noPanoramaError: "Nenhuma imagem 360 foi indicada.",
  fileAccessError: "Não foi possível abrir a imagem 360. Confira a internet e tente de novo.",
  malformedURLError: "O endereço da imagem 360 está errado.",
  iOS8WebGLError: "Este aparelho só abre imagem 360 em formato progressivo.",
  genericWebGLError: "Este navegador não abre o 360. Tente pelo Chrome ou Safari atualizados.",
  textureSizeError: "A imagem 360 é grande demais para este aparelho (%spx de largura; o aparelho aceita até %spx).",
  unknownError: "Não foi possível abrir o 360. Atualize a página ou tente por outro navegador."
};
const GIROSCOPIO = {
  ligar: "🧭 Mover com o celular", desligar: "🧭 Parar de mover",
  semSensor: "Este aparelho não tem o sensor de movimento.",
  semHttps: "O movimento do celular só funciona no endereço seguro (https).",
  negado: "O celular não deu a permissão do movimento (Ajustes › Safari › Movimento e orientação).",
  semEvento: "O celular não mandou o movimento: fica o arrastar com o dedo.",
  navegador: "Este navegador não mexe o 360 com o celular."
};

const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]));
const umaLinha = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const curto = (s, n) => { const t = typeof s === "string" ? umaLinha(s) : ""; return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t; };
const obj = v => !!v && typeof v === "object" && !Array.isArray(v);
const fn = f => typeof f === "function";
// "aérea", "AEREA" e "Aérea " são a mesma vista (o chave_vista do foco.py)
const chaveVista = s => umaLinha(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const RX_CEN02 = /^(.+?)\s*·\s*0?2$/;
// (a vista base, o cenário): «AÉREA·02» -> ["AÉREA", "02"]; «AÉREA» -> ["AÉREA", "01"] (o separar do foco.py)
function separar(vista) {
  const t = umaLinha(vista), m = RX_CEN02.exec(t);
  return m ? [m[1].trim(), "02"] : [t, "01"];
}

// ---- a parte pura: os casos do foco-360-casos.json --------------------------------------------------------------------
// A vista some do Foco quando a BASE dela está nas arquivadas (a lista de nomes ou o {vista: {...}} do manifesto). (12/12,
// o cético) A base dos dois lados, como o foco.arquivada do PC: a «V3·02» escrita à mão nas arquivadas tira a V3 e a V3·02
function arquivada(arquivadas, vista) {
  const nomes = Array.isArray(arquivadas) ? arquivadas : obj(arquivadas) ? Object.keys(arquivadas) : [];
  const chaves = new Set(nomes.filter(n => typeof n === "string").map(n => chaveVista(separar(n)[0])).filter(Boolean));
  return chaves.size > 0 && chaves.has(chaveVista(separar(vista)[0]));
}
// Um item do manifesto vale como 360 só com "tipo": "360"; sem arquivo, só com "pendente": true (o «renderizando»)
function item360(item) {
  const x = obj(item) ? item : {};
  const e = x.tipo === "360" || x.tipo === 360, tem = typeof x.arquivo === "string" && umaLinha(x.arquivo) !== "";
  const rend = e && x.pendente === true;
  return {valido: tem || rend, e_360: e, renderizando: rend, tem_imagem: tem};
}
// A linha do quadro 360 (previsao, hora e aviso já em palavras: «16h00», «11/12 · 22h40», «o arquivo não confere com o da
// fonte»). (12/12, o cético) O aviso do PC (o "aviso360": por que o pronto da fonte ainda não entrou) toma o lugar do
// «sai ~» enquanto renderiza; parado, é ignorado
function texto360({renderizando = false, tem_imagem = false, previsao = "", hora = "", aviso = ""} = {}) {
  previsao = umaLinha(previsao); hora = umaLinha(hora); aviso = umaLinha(aviso);
  if (renderizando) {
    const t = tem_imagem ? "renderizando de novo" : "renderizando";
    return aviso ? `${t} · ${aviso}` : previsao ? `${t} · sai ~${previsao}` : t;
  }
  if (!tem_imagem) return "";
  return hora ? `360 · ${hora}` : "360";
}
// O nome em palavras: «Aéreo 360 · norte» da chave da fonte (norte, leste...) ou da vista («AÉREO 360 NORTE·02»)
function rotulo360(chave, vista) {
  const base = umaLinha(separar(vista || "")[0]), m = /^(.*?)\s*360\s*°?\s*(.*)$/.exec(base);
  let pre = m ? m[1].trim() : "", pos = m ? m[2].trim() : base;
  const lado = umaLinha(chave).toLowerCase() || pos.toLowerCase();
  pre = pre ? pre.slice(0, 1).toUpperCase() + pre.slice(1).toLowerCase() : "";
  const cabeca = pre ? `${pre} 360` : "360";
  return lado ? `${cabeca} · ${lado}` : cabeca;
}
// O hfov do Pannellum é horizontal: 100° numa tela em pé de 390 × 844 dá ~130° na vertical (olho de peixe). Em pé, limita
// a ~100° na vertical (o hfovNaTela do tour da Kel, sem mudança)
function hfovNaTela(base, largura, altura) {
  if (!largura || !altura) return base;
  const a = largura / altura;
  if (a >= 1.2) return base;
  const h = 2 * Math.atan(Math.tan(50 * Math.PI / 180) * a) * 180 / Math.PI;
  return Math.max(48, Math.min(base, h));
}
// A largura de um JPEG pelos bytes do começo (o marcador SOF), sem abrir a imagem; 0 quando não acha. bytes: Uint8Array ou
// a string binária (o atob)
function larguraJpeg(bytes) {
  const b = typeof bytes === "string" ? i => bytes.charCodeAt(i) & 255 : i => bytes[i];
  const n = bytes ? bytes.length : 0;
  if (n < 4 || b(0) !== 0xFF || b(1) !== 0xD8) return 0;
  let i = 2;
  while (i + 9 < n) {
    if (b(i) !== 0xFF) { i++; continue; }
    const m = b(i + 1);
    if (m === 0xFF) { i++; continue; }
    if (m === 0xD8 || m === 0x01 || (m >= 0xD0 && m <= 0xD7)) { i += 2; continue; }
    const tam = (b(i + 2) << 8) | b(i + 3);
    if ((m >= 0xC0 && m <= 0xCF) && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return (b(i + 7) << 8) | b(i + 8);
    if (m === 0xDA || tam < 2) return 0;   // o começo da imagem sem o tamanho: desiste
    i += 2 + tam;
  }
  return 0;
}
// A largura de um data: URL de JPEG (lê só o começo)
function larguraDoUrl(url) {
  const m = /^data:image\/[a-z]+;base64,/.exec(String(url || ""));
  if (!m || typeof raiz.atob !== "function") return 0;
  try { return larguraJpeg(raiz.atob(url.slice(m[0].length, m[0].length + 87380))); } catch (e) { return 0; }
}

// ---- os campos da vista 360 (o que o agente mandou, conferido) ----------------------------------------------------------
// v: a vista como veio do hoje.painel.foco. {} quando não é 360 (o foco.js desenha a imagem como sempre)
function campos(v) {
  if (!obj(v) || v.tipo !== "360") return {};
  const pano = typeof v.pano === "string" && RX_FOTO.test(v.pano) ? v.pano : null, rend = v.renderizando === true;
  // (12/12, o cético) o aviso do PC vale só renderizando (parado, a linha é a hora)
  return {tipo: "360", nome360: curto(v.rotulo, 40) || rotulo360("", v.vista), renderizando: rend,
    previsao: curto(v.previsao, 24), hora: curto(v.hora, 24), aviso360: rend ? curto(v.aviso360, 80) : "", pano};
}
const temImagem = v => !!(v && (v.foto || v.nome));
// A contagem do cabeçalho do Foco do PC com só os 360: «aéreos 360 · 2 de 4 prontos · 2 renderizando»
function contagem(vistas) {
  const l = (Array.isArray(vistas) ? vistas : []).filter(v => obj(v) && v.tipo === "360");
  if (!l.length) return "";
  const r = l.filter(v => v.renderizando).length, p = l.filter(v => temImagem(v) && !v.renderizando).length;   // o contagem360 do PC
  return `aéreos 360 · ${p} de ${l.length} pronto${l.length === 1 ? "" : "s"}${r ? ` · ${r} renderizando` : ""}`;
}
const textoDe = v => texto360({renderizando: !!v.renderizando, tem_imagem: temImagem(v), previsao: v.previsao, hora: v.hora, aviso: v.aviso360});
// o estado do quadro: girar (a imagem chegou), renderizando (com ou sem a de antes), chegando (o PC tem, o celular ainda
// não), vazio (a imagem não chegou ao PC ou não abriu)
function estadoDe(v) {
  if (v.renderizando) return "renderizando";
  if (v.foto) return "girar";
  return "vazio";
}
// (12/12, o cético da 3ª rodada) o «conferindo»: renderizando com a foto e sem o pano (o mesmo nome regravado, a regra do
// «conferido» do PC: o quadro é só a prévia parada, e a 4096 viva não vale). O soPrevia do Foco do PC: não gira nem abre
const conferindo = v => !!(obj(v) && v.renderizando && v.foto && !v.pano);
// o quadro que gira e abre a tela cheia: o pronto e o pendente com a última imagem boa (a fonte v1.3: o «renderizando de
// novo · sai ~18h30» gira como o pronto, no mesmo visualizador); o conferindo e o sem imagem, não
const gira = v => !!(obj(v) && v.foto) && !conferindo(v);

// ---- o HTML ---------------------------------------------------------------------------------------------------------------
// O quadro 360: o mesmo .fc-q do Foco (o rótulo no canto, o selo à direita, a linha embaixo), na largura toda do bloco (a
// 390 px, 358 × 201 px: dá para ver girar). O palco [data-f360-palco] fica vazio no HTML: o visualizador entra nele depois
// (montar), e o HTML do bloco não muda a cada volta só por causa dele.
// (12/12, o cético da 3ª rodada) O pendente com a última imagem boa monta o palco e gira como o pronto, sem esmaecer; o
// estado dele no quadro é só o sinal (o pontinho ocre pulsando num círculo escuro, no canto de baixo à esquerda, sem texto
// por cima da imagem), e a linha de baixo diz o texto inteiro. O conferindo: a prévia parada, o sinal e a linha, sem o
// palco, sem o toque e sem o ⛶. O cartão com a rodinha e o texto fica só para o renderizando sem imagem.
function htmlQuadro(v) {
  if (!obj(v)) return "";
  const k = chaveVista(v.vista), est = estadoDe(v), nome = v.nome360 || rotulo360("", v.vista), linha = textoDe(v);
  const rotulo = `${nome}${linha ? ` · ${linha}` : ""}`, roda = gira(v), conf = conferindo(v);
  const img = v.foto ? `<img alt="" draggable="false" decoding="async" data-fc-foto="${esc(v.foto)}">` : "";
  const palco = roda ? `<span class="f360-palco" data-f360-palco="${esc(k)}" data-f360-id="${esc(v.foto)}" aria-hidden="true"></span>` : "";
  const toque = roda ? `<button type="button" class="f360-toque" data-f360-abrir="${esc(v.vista)}" aria-label="${esc(`${rotulo}: arraste de lado para girar; toque para abrir em tela cheia`)}"></button>` : "";
  const rend = v.renderizando && !v.foto ? `<span class="f360-rend" aria-hidden="true"><i class="f360-roda"></i><b>${esc(linha)}</b></span>` : "";
  const sinal = v.renderizando && v.foto ? `<span class="f360-sinal" aria-hidden="true"><i class="f360-pulso"></i></span>` : "";
  const vazio = !v.foto && !v.renderizando
    ? `<span class="fc-vazio">${v.ruim ? "a imagem não abriu" : v.nome ? "a imagem ainda não chegou a este PC" : "sem imagem"}</span>` : "";
  const cheia = roda ? `<button type="button" class="f360-cheia" data-f360-abrir="${esc(v.vista)}" aria-label="${esc(`Abrir ${nome} em tela cheia`)}" title="Tela cheia">⛶</button>` : "";
  const classe = v.renderizando && v.foto ? ` f360-de-novo${conf ? " f360-conferindo" : ""}` : "";
  return `<div role="listitem" class="f360-li"><div class="fc-q f360" data-fc-vista="${esc(v.vista)}" data-e="${esc(v.etapa || "cru")}" data-f360="${esc(k)}" data-f360-estado="${est}">`
    + `<span class="fc-foto f360-foto${classe}">${img}${palco}${toque}${rend}${sinal}${vazio}`
    + `<span class="fc-vista">${esc(nome)}</span><span class="fc-selo f360-selo" title="Imagem 360°: gira sozinha; toque para abrir">360°</span>${cheia}</span>`
    + `<span class="f360-linha" role="status">${esc(linha || nome)}</span></div></div>`;
}
// A tela cheia (o HTML; a tela liga o visualizador e os botões)
function htmlTela(v, ctx = {}) {
  if (!obj(v)) return "";
  const nome = v.nome360 || rotulo360("", v.vista), linha = textoDe(v);
  return `<div id="f360-tela" class="f360-tela" role="dialog" aria-modal="true" aria-label="${esc(`${nome}, imagem 360°`)}" data-fc-vista="${esc(v.vista)}">`
    + `<div class="f360-cheio"><img class="f360-cheio-previa" alt="" draggable="false" hidden><div class="f360-cheio-pano" role="img" aria-label="${esc(`Panorama 360° de ${nome}. Arraste para olhar em volta.`)}"></div></div>`
    + `<div class="f360-topo"><button type="button" class="f360-fechar" data-f360-fechar aria-label="Fechar" title="Fechar (Esc)">✕</button>`
    + `<div class="f360-tit"><b>${esc(nome)}</b><small>${esc(linha)}</small></div>`
    + (ctx.total > 1 ? `<span class="f360-navs"><button type="button" class="f360-ctrl" data-f360-ir="-1" aria-label="Aéreo anterior" title="Aéreo anterior (,)">‹</button>`
      + `<span class="f360-pos">${(ctx.indice | 0) + 1} de ${ctx.total | 0}</span><button type="button" class="f360-ctrl" data-f360-ir="1" aria-label="Próximo aéreo" title="Próximo aéreo (.)">›</button></span>` : "")
    + `</div>`
    + `<p class="f360-aviso" role="status" hidden></p>`
    + `<p class="f360-dica">arraste com o dedo para olhar em volta · pinça aproxima</p>`
    + `<div class="f360-controles" role="toolbar" aria-label="Controles do 360">`
    + `<button type="button" class="f360-ctrl" data-f360-zoom="-1" aria-label="Aproximar" title="Aproximar">+</button>`
    + `<button type="button" class="f360-ctrl" data-f360-zoom="1" aria-label="Afastar" title="Afastar">−</button>`
    + `<button type="button" class="f360-ctrl" data-f360-giro aria-pressed="true" aria-label="Pausar o giro automático" title="Pausar o giro automático">⟳</button>`
    + `<button type="button" class="f360-ctrl f360-giroscopio" data-f360-giroscopio aria-pressed="false" hidden>${esc(GIROSCOPIO.ligar)}</button>`
    + `<button type="button" class="f360-ctrl" data-f360-telacheia aria-label="Tela cheia" title="Tela cheia" hidden>⛶</button>`
    + `</div></div>`;
}

// ==== a tela (só no navegador) =========================================================================================
// Q: os quadros com visualizador (a chave da vista -> {k, id, palco, caixa, viewer, visivel}); T: a tela cheia aberta;
// U: as imagens já baixadas (a id e o tamanho -> {url (blob:), largura, fraca}).
const Q = new Map(), U = new Map();
const T = {el: null, v: null, viewer: null, url: "", largura: 0, giro: true, mao: false, espera: null, girosc: false, antesFoco: null, pano: null};
let OP = {}, io = null, ligado = false;
const docDe = () => (OP && OP.doc) || raiz.document;
const pannellumOk = () => !!(raiz.pannellum && fn(raiz.pannellum.viewer));
function preferePouco() { try { return !!(raiz.matchMedia && raiz.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; } }

// A imagem como blob: (o Pannellum baixa a imagem por XHR; o data: de 3 MB vira um blob, e a memória volta no revoke).
// A "alta" que o banco ainda não tem vem como a "media" (o cel_foto devolve a leve): marca "fraca", esquece no cache da
// página (op.esquecer) e pede de novo depois de REPEDIR_MS.
async function urlDe(id, tamanho) {
  const k = `${id}:${tamanho}`, ja = U.get(k);
  if (ja && !(ja.fraca && Date.now() - ja.em > REPEDIR_MS)) return ja;
  if (!fn(OP.foto)) return null;
  let dado = "";
  try { dado = await OP.foto(id, tamanho); } catch (e) { return ja || null; }
  if (typeof dado !== "string" || !/^(data:image\/|blob:)/.test(dado)) return ja || null;
  const largura = larguraDoUrl(dado);
  const fraca = tamanho === "alta" && largura > 0 && largura <= LARGURA_MEDIA;
  if (fraca && fn(OP.esquecer)) { try { OP.esquecer(id, tamanho); } catch (e) { /* sem o cache */ } }
  let url = dado;
  if (/^data:/.test(dado) && fn(raiz.fetch) && raiz.URL && fn(raiz.URL.createObjectURL)) {
    try { url = raiz.URL.createObjectURL(await (await raiz.fetch(dado)).blob()); } catch (e) { url = dado; }
  }
  const r = {url, largura, fraca, em: Date.now()};
  if (ja && ja.url !== url && /^blob:/.test(ja.url) && !emUso(ja.url)) raiz.URL.revokeObjectURL(ja.url);
  U.set(k, r);
  while (U.size > 16) {   // as mais velhas saem (o blob volta à memória quando nenhum visualizador o usa)
    const [kk, x] = U.entries().next().value;
    U.delete(kk);
    if (/^blob:/.test(x.url) && !emUso(x.url)) raiz.URL.revokeObjectURL(x.url);
  }
  return r;
}
const emUso = url => T.url === url || [...Q.values()].some(q => q.url === url);

// ---- os quadros --------------------------------------------------------------------------------------------------------
function configQuadro(url, w, h) {
  return {type: "equirectangular", panorama: url, autoLoad: true, showControls: false, showZoomCtrl: false, showFullscreenCtrl: false,
    compass: false, hfov: hfovNaTela(HFOV, w, h), minHfov: MIN_HFOV, maxHfov: MAX_HFOV, pitch: PITCH, yaw: 0,
    autoRotate: preferePouco() ? false : GIRO, autoRotateInactivityDelay: PARADO_MS, friction: 0.2,
    mouseZoom: false, keyboardZoom: false, doubleClickZoom: false, strings: TEXTOS};   // a roda no quadro rola a página
}
function ligarIo() {
  if (io || !fn(raiz.IntersectionObserver)) return;
  io = new raiz.IntersectionObserver(es => {
    for (const e of es) {
      const q = [...Q.values()].find(x => x.palco === e.target);
      if (!q) continue;   // o palco velho (o HTML foi trocado): o quadro já mora no novo
      q.visivel = e.isIntersecting;
      if (q.visivel) criar(q); else destruir(q);
    }
  }, {threshold: 0.01});
}
async function criar(q) {
  if (q.viewer || q.criando || !pannellumOk() || (q.falhou && Date.now() - q.falhou < REPEDIR_MS)) return;
  q.criando = true;
  let r = null;
  try { r = await urlDe(q.id, "alta"); } finally { q.criando = false; }
  if (!r || !q.visivel || q.viewer || Q.get(q.k) !== q || !q.palco || !q.palco.isConnected) return;
  const doc = docDe(), caixa = doc.createElement("div");
  caixa.className = "f360-pano";
  q.palco.append(caixa);
  q.caixa = caixa; q.url = r.url;
  try {
    q.viewer = raiz.pannellum.viewer(caixa, configQuadro(r.url, q.palco.clientWidth, q.palco.clientHeight));
  } catch (e) {
    destruir(q); q.falhou = Date.now(); return;
  }
  const foto = q.palco.closest(".fc-foto");
  q.viewer.on("load", () => { if (foto) foto.classList.add("f360-ok"); });
  // a "alta" que ainda não estava no banco veio como a leve: em 1 min pede de novo e, se a boa chegou, troca no quadro
  if (r.fraca) q.repede = setTimeout(async () => {
    const n = await urlDe(q.id, "alta");
    if (n && !n.fraca && q.viewer && Q.get(q.k) === q && q.visivel) { destruir(q); criar(q); }
  }, REPEDIR_MS + 500);
  q.viewer.on("error", () => { destruir(q); q.falhou = Date.now(); });
}
function destruir(q) {
  clearTimeout(q.repede); clearTimeout(q.volta);
  if (q.viewer) { try { q.viewer.destroy(); } catch (e) { /* já destruído */ } }
  q.viewer = null;
  if (q.caixa) q.caixa.remove();
  q.caixa = null; q.url = "";
  const foto = q.palco && q.palco.closest && q.palco.closest(".fc-foto");
  if (foto) foto.classList.remove("f360-ok");
}
// Depois de cada pintar do foco.js: leva cada visualizador ao quadro novo (a mesma vista e a mesma imagem), recria o que
// mudou de imagem e destrói o que saiu. Barato quando nada mudou (só confere as chaves).
function montar(el) {
  if (!el || !el.querySelectorAll) return;
  ligarIo();
  const vistos = new Set();
  for (const palco of el.querySelectorAll("[data-f360-palco]")) {
    const k = palco.dataset.f360Palco, id = palco.dataset.f360Id;
    if (!k || !RX_FOTO.test(id || "")) continue;
    vistos.add(k);
    let q = Q.get(k);
    if (q && q.id !== id) { destruir(q); if (io && q.palco) io.unobserve(q.palco); Q.delete(k); q = null; }   // a imagem mudou
    if (!q) { q = {k, id, palco: null, caixa: null, viewer: null, visivel: false, url: ""}; Q.set(k, q); }
    if (q.palco !== palco) {
      if (io && q.palco) io.unobserve(q.palco);
      q.palco = palco;
      if (q.caixa) {   // o mesmo visualizador no quadro novo: o canvas e o contexto WebGL vão junto
        palco.append(q.caixa);
        const foto = palco.closest(".fc-foto");
        if (foto && q.viewer) foto.classList.add("f360-ok");
        if (q.viewer) { try { q.viewer.resize(); } catch (e) { /* ainda carregando */ } }
      }
      if (io) io.observe(palco); else { q.visivel = true; criar(q); }
    }
  }
  for (const [k, q] of [...Q]) if (!vistos.has(k)) { destruir(q); if (io && q.palco) io.unobserve(q.palco); Q.delete(k); }
}

// ---- (12/12, o cético) o dedo no quadro ------------------------------------------------------------------------------------
// O arrasto de lado gira o 360 ali mesmo; o dedo que sobe ou desce rola a página (o touch-action: pan-y do quadro: o
// navegador fica com o vertical e manda o de lado para cá); o toque curto, sem arrasto, abre a tela cheia (o clique do
// botão, como antes; o ⛶ também). A pinça fica só na tela cheia (o segundo dedo no quadro nem gira nem abre). "Não crie,
// copie": o carrossel do App Store e as fotos do Google Fotos (o arrasto de lado mexe no que está na tela, o de pé rola a
// lista) e a conta do arrasto do próprio Pannellum (o yaw anda o hfov da tela a cada largura arrastada; o dedo para a
// esquerda olha para a direita). Parado PARADO_MS, o giro sozinho volta. Com o mouse nada muda (o .f360-toque sai do
// caminho e o Pannellum arrasta). O visualizador continua o mesmo (o Q): nada aqui cria nem destrói.
const LIMIAR_ARRASTO = 8;   // px até decidir entre o arrasto de lado, a rolagem e o toque
const D = {id: null, k: "", x0: 0, y0: 0, yaw0: 0, graus: 0, arrastando: false, desistiu: false, alvo: null, fim: 0};
const normYaw = y => ((((y + 180) % 360) + 360) % 360) - 180;
function voltarGiro(q) {
  clearTimeout(q.volta);
  q.volta = setTimeout(() => {
    if (!q.viewer || Q.get(q.k) !== q || T.el || preferePouco() || (D.id !== null && D.k === q.k)) return;
    try { q.viewer.startAutoRotate(GIRO); } catch (e) { /* carregando */ }
  }, PARADO_MS);
}
function dedoDesce(e) {
  const b = e.target && e.target.closest ? e.target.closest("#p-foco .f360-toque") : null;
  if (!b) return;
  if (D.id !== null && D.id !== e.pointerId) { D.desistiu = true; return; }   // o segundo dedo (a pinça): nem gira nem abre
  const caixa = b.closest(".f360"), q = caixa ? Q.get(caixa.dataset.f360) : null;
  Object.assign(D, {id: e.pointerId, k: q ? q.k : "", x0: e.clientX, y0: e.clientY, arrastando: false, desistiu: false, alvo: b});
}
function dedoMexe(e) {
  if (D.id === null || e.pointerId !== D.id || D.desistiu) return;
  const dx = e.clientX - D.x0, dy = e.clientY - D.y0;
  if (!D.arrastando) {
    if (Math.abs(dx) < LIMIAR_ARRASTO && Math.abs(dy) < LIMIAR_ARRASTO) return;
    const q = Q.get(D.k);
    // de pé é a rolagem (o navegador cuida e manda o pointercancel); de lado sem o visualizador (ainda carregando): nada
    if (Math.abs(dy) >= Math.abs(dx) || !q || !q.viewer) { D.desistiu = true; return; }
    try {
      clearTimeout(q.volta);
      q.viewer.stopAutoRotate();
      q.viewer.stopMovement();   // sem o embalo do giro por baixo do dedo
      D.yaw0 = q.viewer.getYaw();
      D.graus = q.viewer.getHfov() / Math.max(1, q.palco ? q.palco.clientWidth : 1);
    } catch (err) { D.desistiu = true; return; }
    D.arrastando = true;
    D.x0 = e.clientX;   // a conta começa daqui (sem o salto do limiar)
    try { if (D.alvo && D.alvo.isConnected) D.alvo.setPointerCapture(e.pointerId); } catch (err) { /* o botão saiu */ }
    return;
  }
  const q = Q.get(D.k);
  if (!q || !q.viewer) return;   // o quadro saiu no meio (a releitura ou a rolagem): o arrasto acaba sem erro
  try { q.viewer.setYaw(normYaw(D.yaw0 - (e.clientX - D.x0) * D.graus), 0); } catch (err) { /* carregando */ }
}
function dedoSobe(e) {
  if (D.id === null || e.pointerId !== D.id) return;
  if (D.arrastando) { const q = Q.get(D.k); D.id = null; if (q) voltarGiro(q); }
  if (D.arrastando || D.desistiu) D.fim = Date.now();   // o clique que vem depois de um arrasto ou da pinça não abre
  Object.assign(D, {id: null, k: "", arrastando: false, desistiu: false, alvo: null});
}
const acabouDeArrastar = () => Date.now() - D.fim < 600;

// ---- a tela cheia ------------------------------------------------------------------------------------------------------
const aereos = () => {   // os aéreos 360 do Foco desenhado (o F.d do foco.js), na ordem do bloco
  const F = raiz.Foco && raiz.Foco._F, d = F && F.d;
  return d && Array.isArray(d.vistas) ? d.vistas.filter(x => x && x.tipo === "360") : [];
};
const vistaDe = vista => aereos().find(x => x.vista === vista) || null;
// A maior textura que a GPU aceita (o lerWebgl do tour da Kel): lida uma vez, com o contexto de teste perdido em seguida
let maxTex = null;
function maxTextura() {
  if (maxTex !== null) return maxTex;
  maxTex = 0;
  try {
    const c = docDe().createElement("canvas"), gl = c.getContext("webgl") || c.getContext("experimental-webgl");
    if (gl) {
      maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 0;
      const perde = gl.getExtension("WEBGL_lose_context");
      if (perde) perde.loseContext();
    }
  } catch (e) { maxTex = 0; }
  return maxTex;
}
// com a tela cheia aberta, os quadros por baixo param de girar (o Foco do PC faz o mesmo); ao fechar, voltam
function girarQuadros(sim) {
  for (const q of Q.values()) {
    if (!q.viewer) continue;
    try { if (sim && !preferePouco()) q.viewer.startAutoRotate(GIRO); else q.viewer.stopAutoRotate(); } catch (e) { /* carregando */ }
  }
}
function aviso(t) {
  const p = T.el && T.el.querySelector(".f360-aviso");
  if (!p) return;
  p.textContent = t || "";
  p.hidden = !t;
}
function aplicarGiro() {
  if (!T.viewer) return;
  const ativo = T.giro && !T.girosc;
  try { if (ativo) T.viewer.startAutoRotate(GIRO); else T.viewer.stopAutoRotate(); } catch (e) { /* carregando */ }
  const b = T.el && T.el.querySelector("[data-f360-giro]");
  if (b) {
    const r = ativo ? "Pausar o giro automático" : "Retomar o giro automático";
    b.setAttribute("aria-pressed", ativo ? "true" : "false"); b.title = r; b.setAttribute("aria-label", r);
  }
}
// Depois de pausar e retomar, o Pannellum não volta a girar sozinho depois de um toque (o stopAutoRotate desliga a espera
// dele): a espera é refeita aqui, como no tour da Kel
function aoMexer() {
  if (!T.mao) return;
  clearTimeout(T.espera);
  T.espera = setTimeout(() => { if (T.viewer && T.giro && !T.girosc) { try { T.viewer.startAutoRotate(GIRO); } catch (e) { /* fechou */ } } }, PARADO_MS);
}
function criarTela(url, largura, vista = null) {
  const caixa = T.el && T.el.querySelector(".f360-cheio-pano");
  if (!caixa) return;
  if (T.viewer) { try { T.viewer.destroy(); } catch (e) { /* já foi */ } T.viewer = null; }
  caixa.textContent = "";
  const cfg = configQuadro(url, caixa.clientWidth, caixa.clientHeight);
  cfg.keyboardZoom = true;
  cfg.mouseZoom = true;   // na tela cheia, a roda aproxima
  cfg.autoRotate = T.giro ? GIRO : false;
  if (vista) Object.assign(cfg, vista);   // a troca pela imagem grande mantém o ângulo e o zoom
  try { T.viewer = raiz.pannellum.viewer(caixa, cfg); } catch (e) { aviso(TEXTOS.unknownError); return; }
  T.url = url; T.largura = largura || 0;
  T.viewer.on("load", () => {
    const p = T.el && T.el.querySelector(".f360-cheio-previa");
    if (p) p.hidden = true;
    aplicarGiro();
  });
  T.viewer.on("error", m => aviso(typeof m === "string" ? m.replace(/<[^>]*>/g, "") : TEXTOS.unknownError));
}
// A imagem grande da tela cheia (o pano): chega depois da do quadro; se for maior, troca no mesmo ângulo
async function trocarPeloPano(v) {
  if (!v.pano) return;
  const r = await urlDe(v.pano, "alta");
  if (!r || !T.el || T.v !== v || !T.viewer) return;
  if (r.largura && r.largura <= T.largura) {   // veio a leve (a grande ainda não chegou ao banco): tenta mais tarde
    T.pano = setTimeout(() => trocarPeloPano(v), REPEDIR_MS);
    return;
  }
  const mx = maxTextura();
  if (mx && mx < TEXTURA_MINIMA && r.largura > mx) return;   // a GPU não aguenta a de 4096: fica a de 2048 (o tour da Kel)
  let vista = null;
  try { vista = {yaw: T.viewer.getYaw(), pitch: T.viewer.getPitch(), hfov: T.viewer.getHfov()}; } catch (e) { vista = null; }
  criarTela(r.url, r.largura, vista);
}
async function abrir(vista) {
  const v = vistaDe(vista), doc = docDe();
  if (!v || !doc) return false;
  if (!gira(v)) {   // sem imagem ou em conferência (a prévia parada): avisa, não abre (o PC também não abre)
    if (fn(OP.avisar)) OP.avisar(v.renderizando ? `${v.nome360} ainda está renderizando${v.aviso360 ? ` (${v.aviso360})` : v.previsao ? `, sai ~${v.previsao}` : ""}: entra sozinho quando ficar pronto.`
      : `${v.nome360}: a imagem ainda não chegou a este celular.`);
    return false;
  }
  if (!pannellumOk()) { if (fn(OP.avisar)) OP.avisar(TEXTOS.genericWebGLError); return false; }
  const antesFoco = T.el ? T.antesFoco : doc.activeElement;
  fechar(false);
  const caixa = doc.createElement("div"), lista = aereos().filter(gira);
  caixa.innerHTML = htmlTela(v, {indice: lista.indexOf(v), total: lista.length});
  T.el = caixa.firstElementChild;
  doc.body.append(T.el);
  doc.body.classList.add("f360-aberto");
  Object.assign(T, {v, giro: !preferePouco(), mao: false, girosc: false, antesFoco, largura: 0});
  // a prévia na hora (a do quadro, já na memória), enquanto a do visualizador carrega
  const mini = U.get(`${v.foto}:alta`) || U.get(`${v.foto}:media`);
  const p = T.el.querySelector(".f360-cheio-previa");
  if (mini && p) { p.src = mini.url; p.hidden = false; }
  ligarBotoes();
  girarQuadros(false);
  const f = T.el.querySelector("[data-f360-fechar]");
  if (f) f.focus({preventScroll: true});
  const r = await urlDe(v.foto, "alta");
  if (!T.el || T.v !== v) return true;
  if (r) criarTela(r.url, r.largura);
  trocarPeloPano(v);
  return true;
}
function fechar(devolver = true) {
  clearTimeout(T.espera); clearTimeout(T.pano);
  if (T.viewer) { try { T.viewer.destroy(); } catch (e) { /* já foi */ } }
  T.viewer = null; T.url = ""; T.v = null;
  if (!T.el) return;
  const doc = docDe(), el = T.el, antes = T.antesFoco;
  T.el = null; T.antesFoco = null;
  try { if (doc.fullscreenElement === el && fn(doc.exitFullscreen)) doc.exitFullscreen(); } catch (e) { /* fora da tela cheia */ }
  el.remove();
  if (doc.body) doc.body.classList.remove("f360-aberto");
  girarQuadros(true);
  if (devolver && antes && antes.isConnected && fn(antes.focus)) antes.focus({preventScroll: true});
}
// o + e o − somam enquanto a animação roda (o dar() do tour da Kel)
let alvoZoom = null, horaZoom = 0;
function zoom(passo) {
  if (!T.viewer) return;
  const agora = Date.now(), base = alvoZoom !== null && agora - horaZoom < 400 ? alvoZoom : T.viewer.getHfov();
  alvoZoom = Math.max(MIN_HFOV, Math.min(MAX_HFOV, base + passo)); horaZoom = agora;
  T.viewer.setHfov(alvoZoom, 300);
}
// O giroscópio: no iPhone a permissão sai no próprio toque (DeviceOrientationEvent.requestPermission, só no https); depois,
// o startOrientation do Pannellum. Sem sensor, sem permissão ou sem o movimento chegar, o botão diz numa linha e some.
function semGiroscopio(t) {
  aviso(t);
  const b = T.el && T.el.querySelector("[data-f360-giroscopio]");
  if (b) b.hidden = true;
  T.girosc = false;
  aplicarGiro();
}
function marcarGiroscopio() {
  const b = T.el && T.el.querySelector("[data-f360-giroscopio]");
  if (!b) return;
  b.textContent = T.girosc ? GIROSCOPIO.desligar : GIROSCOPIO.ligar;
  b.setAttribute("aria-pressed", T.girosc ? "true" : "false");
}
function esperarMovimento(ms) {
  return new Promise(ok => {
    let feito = false;
    const fim = x => { if (feito) return; feito = true; raiz.removeEventListener("deviceorientation", ouvir); ok(x); };
    const ouvir = e => { if (e && (e.alpha != null || e.beta != null)) fim(true); };
    raiz.addEventListener("deviceorientation", ouvir);
    setTimeout(() => fim(false), ms);
  });
}
function alternarGiroscopio() {
  if (!T.viewer) return;
  if (T.girosc) {
    try { T.viewer.stopOrientation(); } catch (e) { /* já parou */ }
    T.girosc = false; marcarGiroscopio(); aplicarGiro(); aviso("");
    return;
  }
  const DOE = raiz.DeviceOrientationEvent;
  if (!DOE) return semGiroscopio(GIROSCOPIO.semSensor);
  if (raiz.location && raiz.location.protocol !== "https:") return semGiroscopio(GIROSCOPIO.semHttps);
  // a permissão no próprio toque, sem nada assíncrono antes dela (o iPhone recusa o pedido fora do gesto)
  let pedido;
  try { pedido = fn(DOE.requestPermission) ? DOE.requestPermission() : "granted"; } catch (e) { pedido = "erro"; }
  const v = T.v;
  Promise.resolve(pedido).catch(() => "erro").then(async r => {
    if (!T.el || T.v !== v) return;
    if (r !== "granted") return semGiroscopio(GIROSCOPIO.negado);
    const veio = await esperarMovimento(2000);
    if (!T.el || T.v !== v || !T.viewer) return;
    if (!veio) return semGiroscopio(GIROSCOPIO.semEvento);
    if (!T.viewer.isOrientationSupported()) return semGiroscopio(GIROSCOPIO.navegador);
    T.viewer.startOrientation();
    T.girosc = true; marcarGiroscopio(); aplicarGiro(); aviso("");
  });
}
const podeTelaCheia = doc => !!(doc.fullscreenEnabled || doc.webkitFullscreenEnabled);
function ligarBotoes() {
  const doc = docDe(), el = T.el;
  const g = el.querySelector("[data-f360-giroscopio]");
  if (g) g.hidden = !raiz.DeviceOrientationEvent;   // o botão aparece onde o navegador tem o sensor; o toque confere o resto
  const t = el.querySelector("[data-f360-telacheia]");
  if (t) t.hidden = !podeTelaCheia(doc);
  const pano = el.querySelector(".f360-cheio-pano");
  for (const e of ["pointerup", "touchend", "wheel", "keyup"]) pano.addEventListener(e, aoMexer, {passive: true});
  // a dica some no primeiro toque (o mostrarDica do tour da Kel)
  const dica = el.querySelector(".f360-dica"), some = () => { if (dica) dica.classList.add("some"); };
  for (const e of ["pointerdown", "touchstart", "wheel"]) pano.addEventListener(e, some, {passive: true, once: true});
  setTimeout(some, 6000);
}
// , e . (e o ‹ ›) passam o aéreo, como no Foco do PC
function irAereo(d) {
  const lista = aereos().filter(gira), k = lista.findIndex(x => T.v && x.vista === T.v.vista);
  if (lista.length > 1 && k >= 0) abrir(lista[(k + d + lista.length) % lista.length].vista);
}
function telaCheiaDoNavegador() {
  const doc = docDe(), el = T.el;
  try {
    if (doc.fullscreenElement || doc.webkitFullscreenElement) (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc);
    else { const r = (el.requestFullscreen || el.webkitRequestFullscreen).call(el); if (r && r.catch) r.catch(() => {}); }
  } catch (e) { /* o navegador recusou: fica como está */ }
}
function cliqueNaTela(b) {
  if (b.hasAttribute("data-f360-fechar")) fechar();
  else if (b.dataset.f360Ir) irAereo(Number(b.dataset.f360Ir));
  else if (b.dataset.f360Zoom) zoom(Number(b.dataset.f360Zoom) * PASSO_ZOOM);
  else if (b.hasAttribute("data-f360-giro")) { T.giro = !T.giro; T.mao = true; aplicarGiro(); }
  else if (b.hasAttribute("data-f360-giroscopio")) alternarGiroscopio();
  else if (b.hasAttribute("data-f360-telacheia")) telaCheiaDoNavegador();
}
// op: {doc, foto(id, tamanho) -> Promise<url>, avisar(msg), esquecer(id, tamanho)} (o mesmo op do Foco.ligar)
function ligar(op) {
  OP = op || {};
  const doc = docDe();
  if (!doc || ligado) return;
  ligado = true;
  doc.addEventListener("click", e => {
    const t = e.target && e.target.closest ? e.target : null;
    if (!t) return;
    if (T.el && T.el.contains(t)) {
      const b = t.closest("[data-f360-fechar], [data-f360-ir], [data-f360-zoom], [data-f360-giro], [data-f360-giroscopio], [data-f360-telacheia]");
      if (b) { e.preventDefault(); cliqueNaTela(b); }
      return;
    }
    const a = t.closest("#p-foco [data-f360-abrir]");
    if (a && a.classList.contains("f360-toque") && acabouDeArrastar()) { e.preventDefault(); return; }   // (12/12) o arrasto girou: não abre
    if (a) { e.preventDefault(); abrir(a.dataset.f360Abrir); }
  });
  // (12/12, o cético) o dedo no quadro: o arrasto de lado gira ali mesmo; de pé, a página rola; o toque curto abre
  doc.addEventListener("pointerdown", dedoDesce, {passive: true});
  doc.addEventListener("pointermove", dedoMexe, {passive: true});
  doc.addEventListener("pointerup", dedoSobe, {passive: true});
  doc.addEventListener("pointercancel", dedoSobe, {passive: true});
  // com o mouse, o toque duplo no quadro também abre (o duplo clique do Foco do PC)
  doc.addEventListener("dblclick", e => {
    const p = e.target && e.target.closest && e.target.closest("#p-foco .f360[data-fc-vista]");
    if (p && !(e.target.closest("button"))) { e.preventDefault(); abrir(p.dataset.fcVista); }
  });
  // o teclado (no computador), como no Foco do PC: Esc fecha, G pausa o giro, F a tela cheia, , e . passam o aéreo, + e −
  doc.addEventListener("keydown", e => {
    if (!T.el || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key, b = s => T.el.querySelector(s);
    const feito = () => { e.preventDefault(); e.stopPropagation(); };
    if (k === "Escape") { feito(); fechar(); }
    else if (k === "g" || k === "G") { feito(); cliqueNaTela(b("[data-f360-giro]")); }
    else if ((k === "f" || k === "F") && !b("[data-f360-telacheia]").hidden) { feito(); telaCheiaDoNavegador(); }
    else if (k === "," || k === ".") { feito(); irAereo(k === "," ? -1 : 1); }
    else if (k === "+" || k === "=" || k === "-") { feito(); zoom((k === "-" ? 1 : -1) * PASSO_ZOOM); }
  }, true);
  // a pinça do Safari amplia a PÁGINA por cima da tela (a mesma barreira do visor e da tela do Foco)
  for (const tipo of ["gesturestart", "gesturechange"]) doc.addEventListener(tipo, e => { if (T.el) e.preventDefault(); }, {passive: false});
  // o hfov acompanha a tela (em pé × deitada), sem desfazer o zoom à toa (o ajustarHfov do tour da Kel)
  raiz.addEventListener("resize", () => {
    for (const q of Q.values()) if (q.viewer) { try { q.viewer.resize(); } catch (e) { /* carregando */ } }
  });
}
// quantos visualizadores (e contextos WebGL) estão vivos: os quadros e a tela cheia (as provas contam)
const vivos = () => [...Q.values()].filter(q => q.viewer).length + (T.viewer ? 1 : 0);

const Foco360 = {GIRO, HFOV, MIN_HFOV, MAX_HFOV, PITCH, TEXTOS, GIROSCOPIO, chaveVista, separar, arquivada, item360, texto360, rotulo360,
  hfovNaTela, larguraJpeg, campos, textoDe, estadoDe, conferindo, gira, contagem, htmlQuadro, htmlTela, montar, ligar, abrir, fechar, vivos,
  aberto: () => T.el ? {vista: T.v && T.v.vista, viewer: !!T.viewer, largura: T.largura, giroscopio: T.girosc} : null,
  _Q: Q, _T: T, _U: U};
if (typeof module !== "undefined" && module.exports) module.exports = Foco360;
else raiz.Foco360 = Foco360;
})(typeof window !== "undefined" ? window : globalThis);
