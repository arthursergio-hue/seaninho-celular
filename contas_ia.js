"use strict";
// Contas e IA no celular (04/12/2026, pedido do Arthur: "Retirar a parte de faixas"; no lugar dela entra o cartão da
// Orquestradora do PC, o `Contas e IA` do konoha-local: web/modo.js, commits 2bc6f72 e bec58c1). Um cartão por computador:
// o modo do Claude Code (Pool, Proxy, Proxy pessoal ou Sem sinal), a saúde do proxy, a conta do pool em palavras com a
// sessão de 5 h e a semana, "visto há N min", o botão de trocar o modo e, SÓ no Pool, o "Trocar conta" com a nota de que a
// conta já troca sozinha. Nada novo no agente nem no contrato: os dados são os que a página já lia (hoje.modo_ia, que o
// modo_ia.js lê, e hoje.conta) e os dois toques são os de sempre (o Modo da IA: folha com o ensaio antes, "Trocar agora"; o
// "Trocar conta": cel_pedir da ação trocar_conta, com a confirmação). Aqui ficam as contas e o HTML (testados no Node:
// test_contas_ia.cjs); a página desenha e pede. Todo texto de fora entra por esc().
(function (raiz) {
const ROTULO = {pool: "Pool", proxy: "Proxy", pessoal: "Proxy pessoal", desconhecido: "?", sem_sinal: "Sem sinal"};
const CLS_MODO = {pool: "pool", proxy: "proxy", pessoal: "pessoal", desconhecido: "sem", sem_sinal: "sem"};
const TX = {
  titulo: "Contas e IA",
  botaoModo: {pool: "Trocar para Pool", proxy: "Trocar para Proxy"},
  botaoConta: "Trocar conta",
  trocando: "trocando…",
  semSinal: pc => `o ${pc} está sem sinal (desligado?)`,
  semLeitura: "sem leitura do modo",
  agenteAntigo: "o Seaninho de lá ainda não publica o modo (precisa do agente 0.9.0.22)",
  pessoal: "Proxy pessoal: quem liga e desliga é o ninja dela",
  semContaNoProxy: "sem conta do pool em uso: o limite é o do proxy",
  semContaLida: "conta ainda não lida",
  // a nota do Pool: a conta já troca sozinha (o trocador do PC), o botão só adianta
  notaPool: "No Pool a conta troca sozinha quando a sessão de 5 h enche; “Trocar conta” só adianta.",
  notaProxy: "No Proxy o limite é o do proxy, não o de cada conta.",
  sugestao: e => `Proxy ${e === "fora" ? "fora" : "lento"}: voltar ao Pool?`,
  contaPcDesligado: "Trocar conta (PC desligado)",
  contaOcupada: "trocando a conta…",
};
const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const ls = v => Array.isArray(v) ? v : [];
const num = v => typeof v === "number" && Number.isFinite(v) ? v : null;
// 07/12: a régua do cartão do PC (konoha-local web/modo.js:62, o medidor: >= 60 n2 vermelho, >= 45 n1 ocre), para o mesmo
// % ter a mesma cor no Monitor e no celular. Não é a do Lista.nivel (95/80), que é a da linha "Contas ›" das Sessões.
const nivelPct = pct => pct >= 60 ? "critico" : pct >= 45 ? "alto" : "";

// A conta do pool em palavras: o nome é o que vem antes do "@" do e-mail (tecnologia.claude07)
function contaDe(p) {
  const c = p && p.hoje && p.hoje.conta;
  if (!c || !c.email) return null;
  const pct = x => x && num(x.pct) != null ? Math.max(0, Math.min(100, Math.round(x.pct))) : null;
  return {nome: String(c.email).split("@")[0], plano: c.plano || "", cinco: pct(c.sessao), semana: pct(c.semana), lido: c.lido || null};
}
// O modo de um computador agora. ctx: {online(p), bloco(p) (o ModoIa.bloco: só pool, proxy ou desconhecido), antigo(p)}
function modoDe(p, ctx = {}) {
  const on = typeof ctx.online === "function" ? !!ctx.online(p) : true;
  const raw = p && p.hoje && p.hoje.modo_ia;
  if (!on) return {chave: "sem_sinal", rotulo: ROTULO.sem_sinal, vivo: false, motivo: TX.semSinal(p ? p.pc : "PC")};
  if (raw && typeof raw === "object" && raw.modo === "pessoal") return {chave: "pessoal", rotulo: ROTULO.pessoal, vivo: true, motivo: TX.pessoal, saude: null};
  const b = typeof ctx.bloco === "function" ? ctx.bloco(p) : null;
  if (!b) return {chave: "desconhecido", rotulo: ROTULO.desconhecido, vivo: true,
    motivo: typeof ctx.antigo === "function" && ctx.antigo(p) ? TX.agenteAntigo : TX.semLeitura};
  const chave = ROTULO[b.modo] && b.modo !== "sem_sinal" ? b.modo : "desconhecido";
  return {chave, rotulo: ROTULO[chave], vivo: true, motivo: "", bloco: b, saude: b.saude || null};
}
// A saúde curta: "proxy ok · 0,4 s" (sem o parêntese nem a hora); sem medida, "sem medida do proxy"
function saudeCurta(s) {
  s = s || {};
  const TXS = {ok: "proxy ok", lento: "proxy lento", fora: "proxy fora", sem_medida: "sem medida do proxy"};
  const e = TXS[s.estado] ? s.estado : "sem_medida";
  const f = String(s.frase || "").replace(/\s*\(.*\)\s*$/, "").replace(/ às \d{1,2}:\d{2}$/, "").trim();
  if (!f) return TXS[e];
  return /proxy/.test(f) ? f : "proxy " + f;
}
const corSaude = s => ({ok: "ok", lento: "lento", fora: "fora"})[(s || {}).estado] || "sem";
const vistoTxt = (p, agora) => {
  const t = p && p.visto_em ? Date.parse(p.visto_em) : NaN;
  if (!Number.isFinite(t)) return "sem leitura";
  const min = Math.max(0, Math.floor((agora - t) / 60000));
  return min < 1 ? "visto agora" : min < 60 ? `visto há ${min} min` : `visto há ${Math.floor(min / 60)} h`;
};
// O botão "Trocar conta" só existe no Pool (com o PC ligado); no Proxy e no Proxy pessoal ele nem aparece
const mostraTrocarConta = m => !!(m && m.vivo && m.chave === "pool");
// A conta mudou de um desenho para outro? Só com os dois nomes lidos (a 1ª leitura não anima)
const mudouConta = (antes, depois) => !!(antes && depois && antes !== depois);
// 09/12 (o pedido do Arthur às 11h26, lido de novo pelo Hokage-win): a vila do PC, para o fundo ilustrado do bloco. O mapa é
// o vilas.js da página (o WIN é Konoha, o notebook é Suna); fora do navegador, sem ele, nenhuma vila (o cartão de antes).
// 18/12 (a junção dos Kages): o vilas.js agora também dá a Kumo à VPS (15/12), mas o cartão de contas é só dos dois PCs
// (a VPS tem o bloco dos Kages): aqui, só Konoha e Suna, como antes.
function vilaDe(pc) {
  const V = raiz.KonohaVilas, v = V && typeof V.vila === "function" ? V.vila(pc) || "" : "";
  return v === "konoha" || v === "suna" ? v : "";
}

function medidor(rotulo, pct) {
  if (pct == null) return "";
  return `<span class="ci-med ${nivelPct(pct)}"><small>${esc(rotulo)}</small><span class="ci-barra"><i style="width:${Math.max(3, pct)}%"></i></span><b>${pct}%</b></span>`;
}

// O cartão de UM computador. ctx: {online, bloco, antigo, nome(p), agora, pend (o modo está trocando), motivo (o porquê de o
// botão do modo não valer, "" vale), res (a linha do último resultado do modo, {ok, linha, falta}), statusConta
// ({tipo: "andando"|"ok"|"erro", texto} ou null), ocupadoConta (a troca de conta anda), animando (a conta acabou de mudar),
// sessoes (quantas abertas)}
function cartao(p, ctx = {}) {
  const m = modoDe(p, ctx), b = m.bloco || null, agora = ctx.agora || Date.now();
  const nome = typeof ctx.nome === "function" ? ctx.nome(p) : p.pc;
  const indo = !!(ctx.pend || (b && b.trocando && !b.trocando.ensaio));
  const sug = !!(m.vivo && b && b.modo === "proxy" && b.sugestao === "pool");
  const estado = !m.vivo ? "off" : m.chave === "proxy" || m.chave === "pool" ? corSaude(m.saude) : "sem";
  let l2;
  if (!m.vivo || m.motivo) l2 = `<span class="ci-l2t">${esc(m.motivo)}</span>`;
  else l2 = `<i class="ci-ponto"></i><span class="ci-l2t ci-s-${corSaude(m.saude)}" title="${esc((m.saude || {}).frase || "")}">${esc(saudeCurta(m.saude))}</span>`;
  let conta = "";
  if (m.vivo && m.chave === "pool") {
    const c = contaDe(p);
    conta = c ? `<div class="ci-conta${ctx.animando ? " ci-troca-nome" : ""}"><span class="ci-cnome" title="${esc(c.plano ? c.nome + " · " + c.plano : c.nome)}">${esc(c.nome)}</span>${medidor("5h", c.cinco)}${medidor("sem.", c.semana)}</div>`
      : `<div class="ci-conta"><span class="ci-cnome ci-fraco">${esc(TX.semContaLida)}</span></div>`;
  } else if (m.vivo && m.chave === "proxy") conta = `<div class="ci-conta ci-fraco">${esc(TX.semContaNoProxy)}</div>`;
  const sugH = sug ? `<div class="ci-sugere">${esc(TX.sugestao((m.saude || {}).estado))}</div>` : "";
  const res = ctx.res ? `<div class="ci-res ${ctx.res.ok ? "ok" : "erro"}" role="status"><b>${esc(ctx.res.linha)}</b>${ctx.res.falta ? `<span>${esc(ctx.res.falta)}</span>` : ""}<button class="ci-x" data-mia-x="${esc(p.pc)}" aria-label="Fechar o resultado">×</button></div>` : "";
  const sc = ctx.statusConta;
  const stC = sc ? `<div class="ci-st ${esc(sc.tipo)}" role="status">${sc.tipo === "andando" ? `<span class="spin"></span>` : ""}${esc(sc.texto)}</div>` : "";
  // os botões: o do modo (a folha com o ensaio, como no Computadores) e, só no Pool, o Trocar conta. 07/12: uma troca de cada
  // vez, como no cartão do PC (konoha-local web/modo.js:79-81 e :124, o S.pend desliga os dois): com o modo trocando, o
  // Trocar conta fica desligado; com a conta trocando, o ⇄ do modo também.
  const bts = [];
  if (b && m.vivo) {
    const para = b.modo === "proxy" ? "pool" : "proxy", why = indo ? TX.trocando : ctx.ocupadoConta ? TX.contaOcupada : (ctx.motivo || "");
    bts.push(`<button class="ci-bt${sug && !why ? " cheio" : ""}" data-mia-abrir="${esc(p.pc)}" data-para="${para}"${why ? ` disabled title="${esc(why)}"` : ""}>⇄ ${esc(indo ? TX.trocando : TX.botaoModo[para])}</button>`);
  }
  if (mostraTrocarConta(m)) {
    const preso = !!ctx.ocupadoConta || indo;
    bts.push(`<button class="ci-bt" data-trocar="${esc(p.pc)}"${preso ? ` disabled title="${esc(indo ? TX.trocando : TX.contaOcupada)}"` : ""}>↻ ${esc(TX.botaoConta)}</button>`);
  }
  const pe = `<div class="ci-pe"><span class="ci-visto">${esc(vistoTxt(p, agora))}${typeof ctx.sessoes === "number" ? ` · ${ctx.sessoes === 1 ? "1 ninja" : ctx.sessoes + " ninjas"}` : ""}</span></div>`;
  const vila = vilaDe(p.pc);
  return `<div class="ci ci-${estado}${sug ? " ci-sug" : ""}${ctx.animando ? " ci-troca" : ""}" data-pc="${esc(p.pc)}" data-modo="${esc(m.chave)}"${vila ? ` data-vila="${esc(vila)}"` : ""}>
    <div class="ci-cab"><b class="ci-nome" title="${esc(p.pc)}">${esc(nome)}</b><span class="ci-modo m-${CLS_MODO[m.chave]}">${esc(indo ? TX.trocando : m.rotulo)}</span></div>
    <div class="ci-l2">${l2}</div>${conta}${sugH}${stC}${res}${pe}
    ${bts.length ? `<div class="ci-bts">${bts.join("")}</div>` : ""}<i class="ci-fx" aria-hidden="true"></i></div>`;
}
// O bloco do Início: um cartão por computador (os dois lado a lado) e a nota do Pool/Proxy embaixo. lista: os PCs de
// verdade; ctx.por(p) devolve o ctx do cartão daquele PC (a página junta o que é dela: o pendente, o resultado, a animação)
function bloco(lista, ctx = {}) {
  lista = ls(lista);
  if (!lista.length) return "";
  const cartoes = lista.map(p => cartao(p, typeof ctx.por === "function" ? {...ctx, ...ctx.por(p)} : ctx));
  const modos = lista.map(p => modoDe(p, typeof ctx.por === "function" ? {...ctx, ...ctx.por(p)} : ctx));
  const noPool = modos.some(m => m.vivo && m.chave === "pool"), noProxy = modos.some(m => m.vivo && m.chave === "proxy");
  const nota = [noPool ? TX.notaPool : "", noProxy ? TX.notaProxy : ""].filter(Boolean).join(" ");
  // 07/12: "Abrir ›", como os outros blocos (a 360 px o "Computadores ›" quebrava o título em duas linhas); o nome do destino
  // fica no aria-label, no jeito das Frentes de trabalho
  return `<section class="bloco ci-bloco"><button class="bloco-cab" data-pcs-abrir="" aria-label="${esc(TX.titulo)}. Abrir os Computadores"><h3>🔀 ${esc(TX.titulo)} <span class="ir">Abrir ›</span></h3></button>
    <div class="ci-grade">${cartoes.join("")}</div>${nota ? `<p class="ci-nota">${esc(nota)}</p>` : ""}</section>`;
}

// ---- 09/12: o fundo ilustrado de cada bloco (só no navegador) --------------------------------------------------------------
// Como o fundos() do cartão do PC (konoha-local web/modo.js): para cada .ci[data-vila] (e o .cg-card do cartão de vidro), o
// retrato da vila no tamanho do bloco (o Aldeia.retrato do aldeia.js, a mesma pintura do cena.js) vai em --ci-fundo; o véu
// escuro do index.html fica por cima. O tema é o do fundo da página (o html[data-fundo] do fundo.js: "dia" ou "noite"); no pergaminho e sem o
// fundo.js, o da hora (a regra do Automático: dia das 6h às 17h59). Guardado por tamanho, vila e tema: a volta de 4 s não
// repinta, e o bloco refeito pelo innerHTML só recebe de volta o endereço já pronto. O PNG vira um blob: (um endereço curto
// no style, e não o data: inteiro a cada volta). Sem o aldeia.js, o bloco fica o de vidro de antes.
const DIA_DE = 6, NOITE_DE = 18;
const fundosProntos = new Map();   // "WxH:vila:n|d" -> o endereço da imagem
function noiteDoFundo(doc, data) {
  const t = doc && doc.documentElement && doc.documentElement.dataset ? doc.documentElement.dataset.fundo : "";
  if (t === "noite") return true;
  if (t === "dia") return false;
  const h = (data || new Date()).getHours();
  return !(h >= DIA_DE && h < NOITE_DE);
}
function paraBlob(url) {
  try {
    const U = raiz.URL;
    if (!/^data:image\/png;base64,/.test(url) || typeof raiz.atob !== "function" || typeof raiz.Blob !== "function" || !U || typeof U.createObjectURL !== "function") return url;
    const b = raiz.atob(url.slice(url.indexOf(",") + 1)), u8 = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) u8[i] = b.charCodeAt(i);
    return U.createObjectURL(new raiz.Blob([u8], {type: "image/png"}));
  } catch (e) { return url; }
}
function guardarFundo(marca, url) {
  fundosProntos.set(marca, url);
  while (fundosProntos.size > 12) {   // o mais antigo sai (os blocos na tela usam os mais novos)
    const [k, u] = fundosProntos.entries().next().value;
    fundosProntos.delete(k);
    try { if (String(u).startsWith("blob:")) raiz.URL.revokeObjectURL(u); } catch (e) { /* sem URL: nada a soltar */ }
  }
}
// Os blocos que ganham a vila: o .ci (este arquivo) e, na aba Contas, o cartão de vidro (o cartaoVidro do index.html põe o
// data-vila no .cg-celular; a pintura vai no .cg-card de dentro, o vidro em si). Nas linhas do resumo do Início, nada.
const SEL_FUNDO = ".ci[data-vila], .cg.cg-celular[data-vila] .cg-card";
// a vila do bloco: a dele (o .ci) ou a do .cg-celular em volta (o .cg-card)
function vilaDoBloco(el) {
  if (el.dataset && el.dataset.vila) return el.dataset.vila;
  const de = typeof el.closest === "function" ? el.closest("[data-vila]") : null;
  return de && de.dataset ? de.dataset.vila || "" : "";
}
// caixa: onde o cartão foi desenhado (a aba Contas ou o Início). op: {aldeia, noite, doc, agora} (os testes passam os seus).
// Devolve quantos blocos ganharam o fundo agora.
function fundos(caixa, op = {}) {
  const A = op.aldeia || raiz.Aldeia;
  if (!caixa || typeof caixa.querySelectorAll !== "function" || !A || typeof A.retrato !== "function") return 0;
  const doc = op.doc || (typeof document !== "undefined" ? document : null);
  const noite = typeof op.noite === "boolean" ? op.noite : noiteDoFundo(doc, op.agora);
  let n = 0;
  for (const el of caixa.querySelectorAll(SEL_FUNDO)) {
    const w = Math.round(el.clientWidth), h = Math.round(el.clientHeight), vila = vilaDoBloco(el);
    if (!w || !h || !vila) continue;
    const marca = `${w}x${h}:${vila}:${noite ? "n" : "d"}`;
    if (el.dataset.ciFundo === marca) continue;
    let url = fundosProntos.get(marca);
    if (url === undefined) {
      let cru = "";
      try { cru = A.retrato(w, h, vila, noite) || ""; } catch (e) { cru = ""; }
      if (!cru) continue;   // sem pintura (o canvas falhou): o bloco fica o de vidro, e tenta na próxima volta
      url = paraBlob(cru);
      guardarFundo(marca, url);
    }
    el.style.setProperty("--ci-fundo", `url("${url}")`);
    el.dataset.ciTema = noite ? "n" : "d";
    el.dataset.ciFundo = marca;
    n++;
  }
  return n;
}

const ContasIa = {TX, ROTULO, contaDe, modoDe, saudeCurta, corSaude, vistoTxt, mostraTrocarConta, mudouConta, nivelPct, cartao, bloco, esc,
  vilaDe, noiteDoFundo, fundos, SEL_FUNDO};
if (typeof module !== "undefined" && module.exports) module.exports = ContasIa;
else raiz.ContasIa = ContasIa;
})(typeof window !== "undefined" ? window : globalThis);
