// Seaninho no celular: o chat da central parado na última vista (30/12; CONTRATO-CHAT-NOVO.md da central, «O celular»).
// O pedido do Arthur (10h31): «deixar ele travado na ultima parte que eu vi. para nao perder mensagens [...] uma linha de
// "-- novo --" o whatsapp faz algo assim [...] nao apaga as mensagens que eu nao vi aina». Copia o WhatsApp: a conversa
// abre na faixa «— N novas —» (perto do alto), a faixa fica até ele sair da conversa (ou voltar ao app), o botão redondo
// «↓ N» desce até a 1ª não vista, e o visto (~1 s na tela com o app em primeiro plano) volta ao Konoha do PC pelo pedido
// «chat_visto» (o agente chama o POST /api/chat/visto de lá). As regras puras estão no chat.js (Chat.comNovo, juntarCache…).
// Só na conversa da central (a que leva o s.chat_visto do agente novo); nas outras, nada muda. Texto da faixa por textContent.
(function (raiz) {
"use strict";
const C = () => raiz.Chat;
const CHAVE_CACHE = "seaninho.chat-cache.", CHAVE_VISTO = "seaninho.chat-visto.";
const ler = k => { try { return JSON.parse(raiz.localStorage.getItem(k) || "null"); } catch (e) { return null; } };
const gravar = (k, v) => { try { raiz.localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const remover = k => { try { raiz.localStorage.removeItem(k); } catch (e) { /* sem como apagar: fica */ } };
const tamanho = k => { try { return (raiz.localStorage.getItem(k) || "").length; } catch (e) { return 0; } };
function chavesDoCache() {   // todas as chaves do cache do chat no aparelho
  const out = [];
  try {
    const ls = raiz.localStorage;
    for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k && k.startsWith(CHAVE_CACHE)) out.push(k); }
  } catch (e) { /* sem como listar: fica só a de agora */ }
  return out;
}
const pcDaChave = k => k.slice(CHAVE_CACHE.length).split("|")[0];
const porT = (a, b) => (Number(a.t) || 0) - (Number(b.t) || 0);
function unicas(lista) {   // pelo id, a primeira que veio
  const vistos = new Set(), out = [];
  for (const m of lista) if (m && typeof m === "object" && m.id != null && !vistos.has(String(m.id))) { vistos.add(String(m.id)); out.push(m); }
  return out;
}
const marcaGuardada = (g, pc) => g && typeof g.marca === "number" ? g.marca : (Number(ler(CHAVE_VISTO + pc)) || null);
// 2ª revisão (30/12): cada mensagem guardada leva a sessão da central que a escreveu (CAMPO_SESSAO). A do cache que é de
// outra sessão (a central de antes) entra no chat da de agora marcada «outra_sessao»: sem o «Manda / Não manda» (o toque
// iria à sessão nova, que não escreveu aquele rascunho)
const CAMPO_SESSAO = "de_sessao";
const sessaoDaChave = k => k.slice(CHAVE_CACHE.length).split("|").slice(1).join("|");
const comSessao = (msgs, sessao) => msgs.map(m => m && typeof m === "object" && m[CAMPO_SESSAO] == null && sessao ? Object.assign({}, m, {[CAMPO_SESSAO]: sessao}) : m);
// Grava `msgs` em `k` cabendo no teto (podadas: só as vistas mais velhas saem); com a cota cheia, aperta as outras e tenta de
// novo. Devolve se gravou (a 2ª revisão: quem chama só apaga a chave de origem com true)
function gravarCabendo(k, msgs, marca, teto, cobre) {
  const g = {v: 1, msgs: C().podarCache(msgs, marca, C().CACHE_MAX, teto), marca, cobre: C().cobrir(cobre, null)};   // (30/12) a cobertura segue
  if (gravar(k, g)) return true;
  apertarOutras(k, 0);   // a cota cheia: as outras ficam só com as não vistas
  return gravar(k, g);
}
// achado 4 da revisão (30/12): as chaves de antes (uma por sessão da central, «<pc>|<id>») são órfãs. As mensagens delas
// passam para a chave da central do PC (a não vista nunca sai) e a órfã é apagada. Devolve as deste PC (entram no juntar) e
// as chaves delas, que o comCache só apaga depois de gravar. 2ª revisão: a do outro PC entra podada no teto e a órfã só sai
// com a gravação certa (sem espaço, fica: a não vista não se perde)
function migrarOrfas(kAtual, pc) {
  const daqui = [], chaves = [];
  for (const k of chavesDoCache()) {
    if (k === kAtual || C().cacheValido(k.slice(CHAVE_CACHE.length))) continue;
    const g = ler(k), msgs = comSessao(g && Array.isArray(g.msgs) ? g.msgs : [], sessaoDaChave(k)), outro = pcDaChave(k);
    if (outro === (pc || "")) { daqui.push(...msgs); chaves.push(k); continue; }
    if (msgs.length) {
      const kd = CHAVE_CACHE + C().chaveDoCache(outro), gd = ler(kd) || {};
      const juntas = unicas([...(Array.isArray(gd.msgs) ? gd.msgs : []), ...msgs]).sort(porT);
      const validas = new Set(chavesDoCache().filter(x => C().cacheValido(x.slice(CHAVE_CACHE.length))));
      validas.add(kd); validas.add(kAtual);
      delete assinaturas[kd];
      if (!gravarCabendo(kd, juntas, marcaGuardada(gd, outro), C().tetoDoCache(validas.size), gd.cobre)) continue;   // sem espaço: a órfã fica
    }
    remover(k);
  }
  return {msgs: daqui, chaves};
}
// As outras chaves do cache acima do `teto`: só as vistas mais velhas saem (o podarCache, com a marca guardada nelas)
function apertarOutras(kAtual, teto) {
  for (const k of chavesDoCache()) {
    if (k === kAtual || tamanho(k) <= teto) continue;
    const g = ler(k);
    if (!g || !Array.isArray(g.msgs)) { remover(k); continue; }
    const marca = marcaGuardada(g, pcDaChave(k));
    gravar(k, {v: 1, msgs: C().podarCache(g.msgs, marca, C().CACHE_MAX, teto), marca, cobre: C().cobrir(g.cobre, null)});   // (30/12) a cobertura segue: só sai a vista
    delete assinaturas[k];
  }
}

let ctx = null;              // {sessao, central, rpc, caixa}: a página liga (ligar)
let congelada = {};          // pc|id -> a marca da faixa (só muda ao abrir a conversa e ao voltar ao app)
let ir = false;              // a conversa acabou de abrir (ou o app voltou): rola até a faixa no próximo desenho
let tPorId = new Map();      // id da linha -> {t, de}: o desenho de agora
let primeira = "", contagem = 0, chaveAtual = "";
let lacuna = null;           // achado 7: a lacuna do desenho de agora (o agente cortou não vistas que o aparelho não tem)
let vistosAntes = new Set(), fimAntes = false, enviado = {}, enviadoEm = {}, assinaturas = {};
// 3ª revisão (30/12, alto): voltar ao app congelava a faixa com o retrato velho (com a tela apagada nada chega à memória), e
// as falas que chegaram em 2º plano ficavam sem «— novo —» e viravam vistas pela regra do «fim». Agora o voltou só apaga a
// congelada e marca `esperando` (a hora da volta, em ms); quem congela é o 1º desenho depois do `chegou` (a página: a 1ª
// volta que saiu depois disso acabou com a conversa aberta já em dia). Até lá, a faixa é a da marca de agora (sem congelar)
// e o passo não usa a regra do «fim». (4ª revisão) A espera nasce também no `ligar` (a abertura a frio).
let esperando = 0;
let rolouPara = "";          // a faixa (o id da 1ª não vista) à qual a conversa já foi nesta abertura: não vai de novo
let lendo = false;           // 4ª revisão: o visto daqui andou desde a abertura (ou a volta ao app): ele está lendo (o segurar)
// 3ª revisão (30/12, baixo): o teto de exibição (Chat.exibir), separado do CACHE_MAX: as últimas `limite` linhas mais as da
// janela do agente e as não vistas; ao chegar ao alto (maisAntigas), entram mais EXIBIR_MAX do cache
let limite = 0, escondidas = 0, desdeT = null, desdeChave = "";   // desdeT: o começo do desenhado nesta abertura (nada some)
const congelado = () => !!chaveAtual && (chaveAtual in congelada);

const chaveDe = s => s ? `${s.pc || ""}|${s.id || ""}` : "";
function marcaDe(s) {        // a do agente ou a deste aparelho (o visto daqui antes de o retrato voltar): a maior
  const srv = C().marcaDoPc(s);   // 3ª revisão: com a 1ª não vista do PC no segundo da marca, logo antes dele
  if (srv == null) return null;   // só com o agente e o Konoha novos (o s.chat_visto): sem eles, o chat de sempre
  const loc = Number(ler(CHAVE_VISTO + (s.pc || ""))) || 0;
  return Math.max(srv, loc);
}

// A conversa da central com o cache do aparelho (as antigas e a não vista que saíram da janela do agente não somem).
// achado 4 (30/12): a chave é a central do PC («<pc>|central»), não a sessão: quando a central troca de sessão, a não vista da
// de antes segue no chat da nova; e todas as chaves juntas cabem no CACHE_TOTAL_B (a cota do localStorage não estoura).
let doCache = {chave: "", ids: null, desde: null, fora: []};   // 2ª revisão: os ids que o comCache trouxe do aparelho (a lacunaDe só conta esses)
// (30/12, a lacuna do celular) e o «desde»: desde quando o aparelho tem a conversa da central sem buraco (Chat.cobreDesde)
// (4ª revisão) e o «fora»: as do aparelho que o teto de exibição deixou fora do desenho (a lacunaDe conta com elas)
function comCache(s, central) {
  if (!s || !central || C().marcaDoVisto(s) == null || !Array.isArray(s.conversa)) return s;
  const k = CHAVE_CACHE + C().chaveDoCache(s.pc), guardado = ler(k);
  let msgs = guardado && Array.isArray(guardado.msgs) ? guardado.msgs : [];
  const orfas = migrarOrfas(k, s.pc);
  if (orfas.msgs.length) msgs = unicas([...msgs, ...orfas.msgs]);
  const validas = new Set(chavesDoCache().filter(x => C().cacheValido(x.slice(CHAVE_CACHE.length))));
  validas.add(k);
  const teto = C().tetoDoCache(validas.size), marca = marcaDe(s);
  const r = C().juntarCache(msgs, comSessao(s.conversa, s.id), marca, C().CACHE_MAX, teto);
  // (30/12, a lacuna do celular) a conversa de agora cobre [a 1ª hora dela, a última]: junta às coberturas guardadas
  const trecho = C().trechoDe(s.conversa), cobre = C().cobrir(guardado && guardado.cobre, trecho);
  const ultimo = cobre.length ? cobre[cobre.length - 1].join("-") : "";
  const g = r.guardar, assinatura = `${teto}|${g.length}|${g.length ? g[0].id : ""}|${g.length ? g[g.length - 1].id : ""}|${g.length ? String(g[g.length - 1].texto || "").length : 0}|${cobre.length}|${ultimo}`;
  if (assinaturas[k] !== assinatura || orfas.chaves.length) {   // grava só quando muda
    apertarOutras(k, teto);
    let ok = gravar(k, {v: 1, msgs: g, marca, cobre});
    if (!ok) { apertarOutras(k, 0); ok = gravar(k, {v: 1, msgs: g, marca, cobre}); }   // a cota cheia: as outras ficam só com as não vistas
    if (ok) { assinaturas[k] = assinatura; for (const x of orfas.chaves) remover(x); }   // 2ª revisão: a órfã só sai depois de gravar
  }
  // 2ª revisão: as que vieram do aparelho (não estão na janela do agente); as de outra sessão da central (ou sem a sessão
  // guardada: o cache de antes desta versão) ficam marcadas, sem o «Manda / Não manda»
  const naJanela = new Set(s.conversa.map(m => String(m && m.id))), ids = new Set();
  const conversa_ = r.conversa.map(m => {
    if (naJanela.has(String(m.id))) return m;
    ids.add(String(m.id));
    return m[CAMPO_SESSAO] === s.id ? m : Object.assign({}, m, {outra_sessao: true});
  });
  // 3ª revisão (30/12, baixo): o desenho só com as últimas `limite` (mais a janela do agente e as não vistas)
  const ex = C().exibir(conversa_, naJanela, marca, limite || C().EXIBIR_MAX, desdeChave === chaveDe(s) ? desdeT : null);
  escondidas = ex.escondidas; desdeT = ex.desde; desdeChave = chaveDe(s);
  // 4ª revisão (30/12, médio): as que o teto tirou do desenho (vistas aqui, talvez não no PC) continuam no aparelho. A
  // lacunaDe conta com elas (`fora`): só com as desenhadas, saía uma lacuna falsa e o visto ao PC ficava preso nela
  const desenhadas = new Set(ex.conversa);
  doCache = {chave: chaveDe(s), ids, desde: C().cobreDesde(cobre, trecho), fora: conversa_.filter(m => !desenhadas.has(m))};
  return Object.assign({}, s, {conversa: ex.conversa});
}

// A faixa «— N novas —» nas linhas (no lugar, antes da 1ª não vista pela marca congelada) e o «↓ N» pela marca de agora
function marcarNovo(linhas, s, central) {
  tPorId = new Map();
  for (const l of linhas) if (l && l.tipo === "msg" && l.id != null) tPorId.set(String(l.id), {t: Number(l.t) || 0, de: l.de});
  const marca = central ? marcaDe(s) : null;
  chaveAtual = central && marca != null ? chaveDe(s) : "";
  if (!chaveAtual) { primeira = ""; contagem = 0; lacuna = null; return; }
  if (!(chaveAtual in congelada) && !esperando) {   // a faixa congela ao abrir (e depois da volta ao app, com o que chegou): a marca e a hora da mais nova de agora
    let ate = 0;
    for (const v of tPorId.values()) ate = Math.max(ate, v.t);
    congelada[chaveAtual] = {marca, ate};
  }
  const cg = congelada[chaveAtual] || {marca, ate: null};   // 3ª revisão: esperando a volta, a faixa pela marca de agora
  // achado 7: as não vistas que o agente cortou e o aparelho não tem (2ª revisão: só as linhas que vieram do cache contam)
  // (30/12, a lacuna do celular) a «talvez» some quando o aparelho cobre desde a 1ª não vista do PC (o doCache.desde)
  // (4ª revisão, médio) com as do aparelho que o teto deixou fora do desenho: a lacuna e o visto contam pelo cache inteiro
  const doc = doCache.chave === chaveAtual ? doCache : {ids: new Set(), desde: null, fora: []};
  lacuna = C().lacunaDe(s, doc.fora && doc.fora.length ? [...linhas, ...doc.fora] : linhas, doc.ids, doc.desde);
  const r = C().comNovo(linhas, cg.marca, cg.ate);
  linhas.splice(0, linhas.length, ...C().comLacuna(r.linhas, lacuna));
  primeira = r.id || (lacuna ? "lacuna" : "");
  contagem = C().contarNaoVistas(linhas, marca);
}

// A linha da faixa (o desenho do .dia, centrada; o texto é nosso, sem nada de fora). A da lacuna (achado 7) vem antes dela,
// mais apagada: as não vistas que só estão no PC.
function html(l) {
  const n = String(l.rotulo || "— novo —").replace(/[<>&"]/g, "");
  if (l.lacuna) return `<div class="novo-linha lacuna" data-novo="lacuna" role="note" aria-label="Mensagens não vistas que só estão no PC"><span>${n}</span></div>`;
  return `<div class="novo-linha" data-novo="1" role="separator" aria-label="Mensagens novas"><span>${n}</span></div>`;
}

// Ir à faixa: só no 1º desenho depois de abrir (ou de voltar ao app) e com a faixa na conversa. 3ª revisão: até a faixa
// congelar o «ir» fica (a faixa de quando ela congelar pode estar noutro lugar), e a conversa não volta à faixa a que já foi.
// 4ª revisão (30/12, baixo): na espera a faixa anda com a leitura dele, e ir a ela tirava da tela a fala que ele lia. A
// conversa não vai à faixa nova (`segurar`) quando ele está lendo (`lendo`: o visto daqui andou desde a abertura ou a volta
// ao app), longe do fim, e a linha da faixa já está desenhada na tela ou abaixo dela: ele chega a ela rolando. No fim (a
// página seguiria o fim e o que chegou ficaria acima, fora da tela), com a linha acima da tela ou ainda não desenhada (o
// que acabou de chegar) e na lacuna, vai como antes: nada não visto fica escondido acima dele
function segurar() {
  if (!lendo || primeira === "lacuna") return false;
  const caixa = ctx && ctx.caixa && ctx.caixa();
  if (!caixa) return false;
  if (ctx.noFim ? ctx.noFim() : caixa.scrollHeight - caixa.scrollTop - caixa.clientHeight < 90) return false;
  let el = null;
  for (const x of caixa.querySelectorAll("[data-id]")) if (x.dataset && x.dataset.id === primeira) { el = x; break; }
  return !!el && el.getBoundingClientRect().top >= caixa.getBoundingClientRect().top;
}
const vaiAoNovo = () => ir && !!primeira && primeira !== rolouPara && !segurar();
function rolarAoNovo(caixa) {
  if (congelado()) ir = false;
  const el = caixa.querySelector(".novo-linha");
  if (!el) return false;
  rolouPara = primeira;
  caixa.scrollTop = caixa.scrollTop + el.getBoundingClientRect().top - caixa.getBoundingClientRect().top - 36;
  return true;
}
const desenhou = () => { if (congelado() && !vaiAoNovo()) ir = false; };

// O ↓: desce até a 1ª não vista abaixo da vista (a faixa, se estiver abaixo); sem ela, false (a página vai ao fim)
function descer(caixa) {
  if (!chaveAtual || !contagem) return false;
  const c = caixa.getBoundingClientRect(), marca = marcaDe((ctx && ctx.sessao()) || null);
  for (const el of caixa.querySelectorAll("[data-id]")) {
    const info = tPorId.get(el.dataset.id);
    if (!info || C().NAO_CONTA.has(info.de) || marca == null || info.t <= marca) continue;   // achado 6: nem o aviso
    const top = el.getBoundingClientRect().top;
    if (top <= c.bottom - 8) continue;   // essa já está à vista
    caixa.scrollTo({top: caixa.scrollTop + top - c.top - 36, behavior: "smooth"});
    return true;
  }
  return false;
}

// O visto: as linhas à vista em duas leituras seguidas (1 s) com o app em primeiro plano; e a conversa no fim
function passo() {
  const s = ctx && ctx.sessao();
  const caixa = ctx && ctx.caixa();
  if (!s || !caixa || !chaveAtual || chaveAtual !== chaveDe(s) || raiz.document.visibilityState !== "visible"
      || !ctx.central(s)) { vistosAntes = new Set(); fimAntes = false; return; }
  const c = caixa.getBoundingClientRect(), agora = new Set();
  for (const el of caixa.querySelectorAll("[data-id]")) {
    const r = el.getBoundingClientRect();
    if (!r.height || r.bottom <= c.top || r.top >= c.bottom) continue;
    const visivel = Math.min(r.bottom, c.bottom) - Math.max(r.top, c.top);
    if (visivel >= Math.min(r.height * 0.6, c.height * 0.5)) agora.add(el.dataset.id);
  }
  const fim = caixa.scrollHeight - caixa.scrollTop - caixa.clientHeight < 90;
  // achado 6 (a prova de 30/12): só a fala que conta dá a hora do visto. A linha local («A conversa continua aqui», com a
  // hora da troca) e o balão meu ainda saindo têm a hora do aparelho: a marca passaria de uma fala do PC ainda não publicada
  const tConta = v => v && !C().NAO_CONTA.has(v.de) ? v.t : 0;
  let t = C().tVisto(vistosAntes, agora, id => tConta(tPorId.get(id)));
  // 3ª revisão: o «fim» só com a faixa congelada (depois da volta ao app, só com a conversa que chegou depois dela)
  if (fim && fimAntes && congelado()) for (const v of tPorId.values()) t = Math.max(t, tConta(v));
  vistosAntes = agora; fimAntes = fim;
  // 2ª revisão (achado 5): a marca do aparelho (a faixa e o «↓ N») e o visto que vai ao PC andam separados. O que vai ao PC
  // compara com a marca do PC (a do retrato) e com o que já foi, nunca com a marca daqui: quando a lacuna some, ou o envio
  // falha, a marca daqui (já à frente) volta a ir ao PC
  // 3ª revisão: a marca do PC logo antes do segundo dela quando a 1ª não vista do PC cai nele (o Chat.marcaDoPc)
  const pc = s.pc || "", srv = C().marcaDoPc(s) || 0, loc = Math.max(Number(ler(CHAVE_VISTO + pc)) || 0, srv);
  const tTela = Math.max(t, loc);
  // achado 7: com a lacuna (não vistas que o agente cortou e o aparelho não tem), o visto que vai ao PC para antes da 1ª
  // delas: elas continuam não vistas lá. A marca do aparelho anda (a faixa e o «↓ N» daqui), a linha da lacuna fica.
  const tPc = C().tParaOPc(tTela, lacuna);
  // 3ª revisão (30/12, baixo): o visto que foi e o PC não marcou (o retrato não chegou ao segundo dele) em VISTO_REENVIO_MS
  // volta a sair (o agente recusa com o Konoha fechado, TARDE ou DEMOROU, e a página não lê o resultado do pedido)
  const srvBruto = C().marcaDoVisto(s) || 0;
  if (Number(enviado[pc]) > 0 && Math.floor(enviado[pc]) > srvBruto && Date.now() - (enviadoEm[pc] || 0) >= C().VISTO_REENVIO_MS) enviado[pc] = 0;
  const andaTela = t > loc, andaPc = tPc > Math.max(Number(enviado[pc]) || 0, srv);
  if (andaTela) lendo = true;   // 4ª revisão (baixo): ele está lendo (a faixa que andou com a leitura não puxa: o segurar)
  if (!(andaTela || andaPc) || Date.now() - (enviadoEm[pc] || 0) < C().VISTO_FREIO_MS) return;   // no máximo 1 vez a cada 2 s
  enviadoEm[pc] = Date.now();
  if (andaTela) {
    gravar(CHAVE_VISTO + pc, tTela);   // a faixa e o «↓ N» andam já daqui (o retrato do Konoha volta depois)
    // a prova de 30/12 (390 x 844): o «↓ N» ficava no número de antes até o próximo desenho (a volta só redesenha quando os
    // dados mudam); agora ele conta pela marca nova na hora, com as linhas do desenho de agora
    contagem = C().contarNaoVistas([...tPorId.values()].map(v => ({tipo: "msg", de: v.de, t: v.t})), marcaDe(s));
  }
  if (andaPc) {
    enviado[pc] = tPc;
    const falhou = () => { enviado[pc] = 0; };   // sem rede: a marca daqui volta a ir na próxima (o freio de 2 s segura)
    try {
      const p = ctx.rpc("cel_pedir", {pc, tipo: "acao", texto: JSON.stringify({acao: "chat_visto", t: tPc, ms: Date.now()})});
      if (p && typeof p.catch === "function") p.catch(falhou);
    } catch (e) { falhou(); }
  }
  if (ctx.mudou) ctx.mudou();
}

function abrindo(pc, id) { delete congelada[`${pc || ""}|${id || ""}`]; ir = true; rolouPara = ""; lendo = false; vistosAntes = new Set(); fimAntes = false; limite = 0; desdeT = null; desdeChave = ""; }
// 3ª revisão (30/12, baixo): ele chegou ao alto da conversa: entram mais EXIBIR_MAX do cache (a página guarda a âncora).
// Devolve se havia escondidas
function maisAntigas() {
  if (!chaveAtual || !(escondidas > 0)) return false;
  limite = (limite || C().EXIBIR_MAX) + C().EXIBIR_MAX;
  escondidas = 0;   // até o próximo desenho dizer quantas ainda faltam
  if (ctx && ctx.mudou) ctx.mudou(true);
  return true;
}
// O app voltou ao primeiro plano. 3ª revisão (30/12): a memória ainda é a de antes de a tela apagar (o ciclo da página não
// lê nada escondido), então aqui só se apaga a congelada e se marca a espera, sem desenhar: quem congela a faixa (e vai a
// ela, com não vista) é o 1º desenho depois do `chegou`. Vale mesmo sem conversa aberta: tocar a central antes de a volta
// chegar também espera
function voltou() {
  const s = ctx && ctx.sessao();
  if (s) delete congelada[chaveDe(s)];
  esperando = Date.now();
  ir = true; lendo = false; vistosAntes = new Set(); fimAntes = false;
  enviado = {};   // 3ª revisão (baixo): o visto que o PC recusou em 2º plano volta a sair
}
// A página: a volta que saiu em `inicio` (ms) acabou com a leitura aplicada; `emDia` diz se a conversa aberta já é a de
// agora (o emDia abaixo). Com a volta saída depois do voltou, a espera acaba: o desenho de agora congela a faixa com a
// conversa nova e vai a ela. Devolve se acabou a espera
function chegou(inicio, emDia = true) {
  if (!esperando || !(Number(inicio) >= esperando) || emDia === false) return false;
  esperando = 0;
  if (ctx && ctx.mudou) ctx.mudou(true);   // o desenho é síncrono
  if (congelado() && !vaiAoNovo()) ir = false;   // o «ir» que ele não usou não fica para depois
  return true;
}
// A conversa aberta já é a de agora? `conversa` e `banco` são os do corte da página (volta.js: o `em` de quando ela desceu,
// a `marca` = o mudou_em do PC naquela hora, o `banco` = o mudou_em mais novo que o banco mostrou): desceu nesta volta, ou o
// PC não mudou desde que ela desceu. Sem conversa aberta, sim; a conversa do corte ainda de outra sessão, não
function emDia(conversa, banco, aberta, inicio) {
  if (!aberta || !aberta.pc) return true;
  const c = conversa;
  if (!c || c.pc !== aberta.pc || String(c.id ?? "").toLowerCase() !== String(aberta.id ?? "").toLowerCase()) return false;
  if ((Number(c.em) || 0) >= (Number(inicio) || 0)) return true;
  const b = banco && banco[c.pc];
  return b !== undefined && b === c.marca;
}

let relogio = 0;
function ligar(c) {
  ctx = c;
  if (relogio) return;
  // 4ª revisão (30/12, médio): a abertura a frio (o iOS matou o PWA no fundo, o reload da versão nova) também espera. A
  // página liga antes do lerUltimo: até a 1ª volta chegar, a memória é o retrato guardado, e tocar a central antes dela
  // congelava a faixa com ele (as falas de depois viravam vistas pela regra do «fim» sem passar pela tela). O mesmo
  // «esperando o inteiro» do voltou: quem congela é o 1º desenho depois do `chegou`
  esperando = Date.now();
  relogio = raiz.setInterval(() => { try { passo(); } catch (e) { /* o visto nunca derruba o chat */ } }, 1000);
  raiz.document.addEventListener("visibilitychange", () => { if (raiz.document.visibilityState === "visible") voltou(); });
}

raiz.ChatVisto = {ligar, abrindo, voltou, chegou, emDia, comCache, marcarNovo, html, vaiAoNovo, rolarAoNovo, desenhou, descer,
  contagem: n => chaveAtual ? contagem : n, passo, maisAntigas,
  _estado: () => ({primeira, contagem, chaveAtual, congelada, enviado, lacuna, esperando, ir, limite, escondidas, lendo, rolouPara})};
})(typeof window !== "undefined" ? window : globalThis);
