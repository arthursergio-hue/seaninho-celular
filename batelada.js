// Seaninho no celular: a Batelada da Orquestradora (Konoha, C:\dev\konoha-local) e o "Lote" da caixa do Hokage (02/12/2026,
// pedido do Arthur: "quero ver também o Seaninho celular atualizado com o monitor Konoha. Pelo menos chat e batelada").
// Sem tela e sem rede aqui: só monta HTML e texto, para o index.html desenhar e o Node testar (test_batelada.cjs).
//
// 1. A BATELADA: o mesmo vocabulário e as mesmas contas da Batelada do Konoha (web/telas.js): um cartão por lote que
//    espera decisão ("N decisões · sessão", botão "Responder", o contador no topo, "Nada esperando você" quando zera) e
//    as respondidas embaixo. Os DADOS são os de sempre do app (Decisoes.juntar: o hoje.painel.decisoes que o agente já
//    publica a partir de decisoes\pendentes e respostas): nenhum canal novo. Tocar num cartão abre o lote nas Decisões
//    (um card por pergunta, arrastar para os lados), que continua sendo quem responde ao PC.
// 2. O LOTE da caixa (lote.py do Konoha, portado): com a chave "Lote" ligada, cada linha (ou item numerado, ou bloco
//    separado por linha em branco) é um pedido = uma sessão nova que o Hokage organiza; vai UMA mensagem ao Hokage, no
//    mesmo formato do Konoha ("[lote HH:MM · N pedidos · cada linha = uma sessão nova; Hokage organiza: …]" e "1. …").
(function (raiz) {
"use strict";

const LOTE_MAX = 20;           // o mesmo limite do lote.py
const MAX_TEXTO = 4000;        // o que o PC entrega a uma sessão (o mesmo teto do chat)

const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]));
const txt = v => (v == null ? "" : String(v));
const objeto = v => !!v && typeof v === "object" && !Array.isArray(v);
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

// ---- 2. o Lote: dividir e montar (a mesma lógica do lote.py) ---------------------------------------------------
const MARCA = /^\s*(?:\d{1,3}\s*[.)\-:]|[-*•])\s+/, NUM = /^\s*\d{1,3}\s*[.)\-:]\s+/;

function itensDoBloco(linhas) {
  const marcadas = linhas.filter(x => MARCA.test(x)).length;
  if (marcadas < 2 || !MARCA.test(linhas[0])) return [linhas.map(x => x.replace(/\s+$/, "")).join("\n").trim()];
  const saida = [];
  for (const x of linhas) {
    if (MARCA.test(x)) saida.push(x.replace(MARCA, "").trim());
    else saida[saida.length - 1] += "\n" + x.trim();
  }
  return saida;
}
// Texto colado -> pedidos. Linha em branco separa blocos; sem ela, uma linha (ou um numerado) por pedido.
function dividir(texto) {
  const t = txt(texto).replace(/\r\n?/g, "\n").replace(/^\n+|\n+$/g, "");
  if (!t.trim()) return [];
  const blocos = t.split(/\n[ \t]*\n+/).filter(b => b.trim());
  let saida;
  if (blocos.length >= 2) {
    saida = blocos.flatMap(b => itensDoBloco(b.split("\n").filter(x => x.trim())));
  } else {
    const linhas = t.split("\n").filter(x => x.trim());
    const numeradas = linhas.filter(x => NUM.test(x)).length;
    saida = numeradas >= 2 && NUM.test(linhas[0]) ? itensDoBloco(linhas)
      : linhas.map(x => (MARCA.test(x) ? x.replace(MARCA, "") : x).trim());
  }
  return saida.map(x => x.trim()).filter(Boolean);
}
const cabecalho = (n, hora) => `[lote ${hora} · ${n} pedido${n !== 1 ? "s" : ""} · cada linha = uma sessão nova; Hokage organiza: projeto, sessão, ordem, limites]`;
// 07/12 (revisão da etapa 1): o texto JÁ montado pelo Lote (começa pelo cabeçalho acima). O mandar() usa para mandar direto,
// sem o ✨ Melhorar, a mensagem de lote que voltou à caixa pelo "✎ Editar" (a chave Lote já desligou depois do envio).
const LOTE_CAB = /^\[lote \d\d:\d\d · /;
const ehLote = texto => LOTE_CAB.test(txt(texto));
const horaAgora = d => { d = d || new Date(); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };

// {ok, texto, n} (a mensagem única) ou {ok: false, msg}
function montar(texto, hora) {
  const itens = dividir(texto);
  if (!itens.length) return {ok: false, msg: "O lote está vazio: escreva um pedido por linha"};
  if (itens.length > LOTE_MAX) return {ok: false, msg: `O lote tem ${itens.length} pedidos e o limite é ${LOTE_MAX}: tire ${itens.length - LOTE_MAX}`};
  const n = itens.length;
  const linhas = [cabecalho(n, hora || horaAgora()), "", "Responda com uma tabela (pedido · projeto · sessão · estado) e atualize o estado de cada linha.", ""];
  itens.forEach((t, i) => linhas.push(`${i + 1}. ` + t.replace(/\n/g, "\n   ")));
  const out = linhas.join("\n");
  if (out.length > MAX_TEXTO) return {ok: false, msg: `O lote tem ${out.length} letras e o PC entrega até ${MAX_TEXTO}: encurte`};
  return {ok: true, texto: out, n};
}
// A prévia só leitura sob a caixa: [{n, texto}] até o limite, e quantos passaram dele.
function previa(texto) {
  const itens = dividir(texto);
  return {itens: itens.slice(0, LOTE_MAX).map((t, i) => ({n: i + 1, texto: t})), total: itens.length, acima: Math.max(0, itens.length - LOTE_MAX)};
}
function htmlPrevia(p) {
  if (!p || !p.itens.length) return `<div class="bt-pv-vazio">Um pedido por linha: cada linha vira um ninja novo.</div>`;
  return `<ol class="bt-pv" aria-label="Pedidos do lote">${p.itens.map(i => `<li><b>${i.n}</b><span>${esc(i.texto.split("\n")[0].slice(0, 110))}</span></li>`).join("")}</ol>`
    + (p.acima ? `<div class="bt-pv-aviso" role="alert">São ${p.total} pedidos e o limite é ${LOTE_MAX}: tire ${p.acima}.</div>` : "");
}

// ---- 1. a Batelada: os cartões dos lotes ----------------------------------------------------------------------
const pcCurto = pc => (typeof window !== "undefined" && window.KonohaVilas) ? window.KonohaVilas.curto(txt(pc)) : (txt(pc).length > 11 && txt(pc).includes("-") ? txt(pc).split("-")[0] : txt(pc));   // 09/12: Konoha / Suna
const FOLHA = `<svg class="bt-folha" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21C3 11 10 4 21 3c0 11-7 18-17 17L3 21Zm2.500-2.500C9 13 12 10.500 16 8c-5 2-8.500 5-10.500 10.500Z"/></svg>`;
const ANDAMENTO = {enviando: "Enviando…", enviado: "Enviado", entregue: "Entregue ao ninja", visto: "O ninja leu", erro: "Não entregue"};

// A quantas perguntas o lote tem: n do índice ou os cartões do conteúdo.
const nPerguntas = l => Math.max(Number(l.n) || 0, objeto(l.lote) && Array.isArray(l.lote.cartoes) ? l.lote.cartoes.length : 0);

// o cartão de um lote que espera: título, "N decisões · sessão · PC", o botão Responder (o primeiro vai cheio)
function htmlItem(l, k, o) {
  const n = nPerguntas(l), sem = l.pessoal ? "pessoal" : l.grande ? "grande" : "";
  const meta = [n ? plural(n, "decisão", "decisões") : "", txt(l.sessao), pcCurto(l.pc)].filter(Boolean).join(" · ");
  const botao = sem === "pessoal" ? "No PC ›" : sem ? "No Monitor ›" : "Responder";
  const novo = o && o.vistos instanceof Set && !o.vistos.has(l.chave) ? `<i class="bt-ponto" aria-label="novo"></i>` : "";
  return `<li class="bt-item${sem ? " fora" : ""}${l.online === false ? " off" : ""}">${novo}${FOLHA}`
    + `<div class="bt-meio"><b>${l.pessoal ? "🔒 " : ""}${esc(l.titulo || l.id)}</b><small>${esc(meta)}</small></div>`
    + `<button type="button" class="bt-btn${k === 0 && !sem ? " cheio" : ""}" data-bt="abrir" data-chave="${esc(l.chave)}">${botao}</button></li>`;
}

// A tela: o contador, os cartões dos lotes esperando e as respondidas. `j` é o {lotes, respondidos, erros} do Decisoes.juntar.
function htmlTela(j, o) {
  o = o || {};
  const lotes = (j && Array.isArray(j.lotes) ? j.lotes : []).filter(objeto), resp = (j && Array.isArray(j.respondidos) ? j.respondidos : []).filter(objeto);
  const erros = (j && Array.isArray(j.erros) ? j.erros : []).filter(objeto);
  const topo = `<div class="bt-resumo"><span>${lotes.length ? plural(lotes.length, "lote esperando você", "lotes esperando você") : "Nada esperando você"}</span>${lotes.length ? `<b class="bt-n">${lotes.length}</b>` : ""}</div>`;
  const espera = lotes.length
    ? `<ul class="bt-lista" aria-label="Lotes esperando">${lotes.map((l, k) => htmlItem(l, k, o)).join("")}</ul>`
    : `<div class="bt-vazia">${FOLHA}<span>Nada esperando você. Quando o Hokage mandar um lote de perguntas, ele aparece aqui.</span></div>`;
  const feitas = resp.length
    ? `<h3 class="bt-h3">Respondidas</h3><ul class="bt-lista feitas">${resp.slice(0, 10).map(r => `<li class="bt-item feita"><div class="bt-meio"><b>${esc(r.titulo || r.id)}</b>`
        + `<small>${esc([pcCurto(r.pc), r.enviado && o.rotuloData ? "enviado " + o.rotuloData(r.enviado) : ""].filter(Boolean).join(" · "))}</small></div>`
        + `<span class="bt-and and-${esc(ANDAMENTO[txt(objeto(r.andamento) ? r.andamento.estado : r.andamento)] ? txt(objeto(r.andamento) ? r.andamento.estado : r.andamento) : "outro")}">`
        + `${esc(ANDAMENTO[txt(objeto(r.andamento) ? r.andamento.estado : r.andamento)] || "Respondida")}</span></li>`).join("")}</ul>`
    : "";
  const falhas = erros.length ? `<details class="bt-erros"><summary>⚠ ${plural(erros.length, "lote com erro", "lotes com erro")}</summary>${erros.map(e => `<div><b>${esc(e.id)}</b> · ${esc(pcCurto(e.pc))}: ${esc(e.erro)}</div>`).join("")}</details>` : "";
  return topo + espera + feitas + falhas;
}
// O bloco do Início: uma linha só (o contador e "abrir"), para não repetir o bloco das Decisões, que já lista os lotes;
// a tela cheia (htmlTela) é quem lista. "" quando nada espera.
function htmlBloco(j) {
  const lotes = (j && Array.isArray(j.lotes) ? j.lotes : []).filter(objeto);
  if (!lotes.length) return "";
  const perguntas = lotes.reduce((t, l) => t + nPerguntas(l), 0);
  return `<section class="dc-bloco bt-bloco"><div class="dc-bloco-h"><span>🍃 Batelada</span><b class="dc-n">${lotes.length}</b>`
    + `<button type="button" class="dc-ver" data-bt="abrir">abrir</button></div>`
    + `<button type="button" class="bt-lin" data-bt="abrir" aria-label="Abrir a Batelada">${FOLHA}<span>${plural(lotes.length, "lote esperando", "lotes esperando")}${perguntas ? " · " + plural(perguntas, "decisão", "decisões") : ""}</span><i aria-hidden="true">›</i></button></section>`;
}

const CSS = `
/* a Batelada (Konoha no celular): a noite da aldeia atrás do topo, cartões no vocabulário da Orquestradora */
#batelada{position:fixed;inset:0;z-index:6;display:flex;flex-direction:column;background:#050C24}
#batelada .bt-cena{position:absolute;left:0;right:0;top:0;height:230px;overflow:hidden;pointer-events:none;-webkit-mask-image:linear-gradient(#000 62%,transparent);mask-image:linear-gradient(#000 62%,transparent)}
#batelada .bt-cena canvas{position:absolute;left:0;top:0;display:block}
#batelada .ar-topo{position:relative;z-index:1;background:linear-gradient(rgba(5,12,36,.78),rgba(5,12,36,.15))}
#batelada .ar-corpo{position:relative;z-index:1;flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:14px 14px calc(var(--bottom) + 24px)}
.bt-resumo{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:84px 2px 12px;font-size:19px;font-weight:700;text-shadow:0 1px 8px rgba(0,0,0,.7)}
.bt-n{display:grid;place-items:center;min-width:26px;height:26px;padding:0 7px;border-radius:9px;background:var(--gold);color:#241A02;font-size:14px;font-weight:800}
.bt-lista{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:9px}
.bt-item{position:relative;display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:11px;align-items:center;padding:12px 12px;border-radius:14px;
  background:rgba(14,28,62,.9);border:1px solid var(--stroke-2);box-shadow:0 4px 18px rgba(0,0,0,.35)}
.bt-item.off{opacity:.66}
.bt-item.fora{border-style:dashed}
.bt-folha{width:21px;height:21px;fill:#7BD6A0;flex:none}
.bt-meio{min-width:0}
.bt-meio b{display:block;font-weight:650;line-height:1.25;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
/* 07/12 (a conferência final, tela 17: "trancoso-refino-ap-r…", "SEA…"): a linha de baixo inteira, quebrando como no bloco
   do Início (a pasta e o PC são o que diz de onde vem o lote) */
.bt-meio small{display:block;margin-top:2px;font-size:12.5px;line-height:1.35;color:var(--muted);overflow-wrap:anywhere}
.bt-btn{min-height:44px;padding:0 15px;border-radius:999px;border:1px solid var(--stroke-2);font-weight:650;font-size:14px;white-space:nowrap;background:rgba(255,255,255,.06)}
.bt-btn.cheio{background:var(--gold);border-color:var(--gold);color:#241A02}
.bt-ponto{position:absolute;top:-3px;right:-3px;width:11px;height:11px;border-radius:50%;background:var(--coral);box-shadow:0 0 0 2px #050C24}
.bt-vazia{display:flex;gap:10px;align-items:flex-start;padding:16px 14px;border-radius:14px;background:rgba(14,28,62,.88);border:1px solid var(--stroke);color:var(--muted);font-size:14.5px}
.bt-h3{margin:22px 2px 9px;font-size:13px;letter-spacing:.4px;text-transform:uppercase;color:var(--muted)}
.bt-item.feita{grid-template-columns:minmax(0,1fr) auto;background:rgba(14,28,62,.72);box-shadow:none}
.bt-and{font-size:12.5px;font-weight:650;padding:4px 10px;border-radius:999px;background:var(--glass-2);color:var(--muted)}
.bt-and.and-entregue,.bt-and.and-visto{background:rgba(72,214,128,.16);color:#86E8AE}
.bt-and.and-erro{background:rgba(255,90,79,.17);color:#FFA49C}
.bt-and.and-enviando,.bt-and.and-enviado{background:rgba(127,211,255,.15);color:#A5DBFF}
.bt-erros{margin-top:16px;padding:10px 12px;border-radius:12px;background:rgba(255,90,79,.1);font-size:13.5px}
.bt-bloco{border-color:rgba(123,214,160,.45)}
.bt-lin{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;padding:6px 4px;text-align:left;font-weight:600}
.bt-lin span{flex:1;min-width:0}
.bt-lin i{color:var(--gold);font-style:normal;font-size:22px}
/* o Lote na caixa do Hokage */
/* 07/12: o desenho fica com 36 px (o mesmo do ✨ Melhorar ao lado); a área de toque vai a 44 px pelo ::after.
   07/12 (a conferência final, tela 11: o Lote e o @ tomavam ~45% da caixa a 390 e a frase curta quebrava em 2 linhas): o
   Lote vira o ícone da pilha (o rótulo fica no aria-label e no title), redondo como o @ */
.bt-lote-chip{position:relative;flex:none;display:grid;place-items:center;width:36px;min-height:36px;height:36px;padding:0;border-radius:50%;border:1px solid var(--stroke-2);background:var(--glass);color:var(--muted);font-size:13.5px;font-weight:650}
.bt-lote-chip svg{width:19px;height:19px;display:block}
.bt-lote-chip::after{content:"";position:absolute;inset:-4px}
.bt-lote-chip[aria-pressed="true"]{background:var(--gold);border-color:var(--gold);color:#241A02}
.bt-pv{list-style:none;margin:6px 4px 2px;padding:0;display:flex;flex-direction:column;gap:3px;max-height:122px;overflow-y:auto}
.bt-pv li{display:flex;gap:8px;font-size:13px;color:var(--muted);line-height:1.3}
.bt-pv b{color:var(--gold);min-width:18px}
.bt-pv span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bt-pv-vazio,.bt-pv-aviso{margin:6px 6px 2px;font-size:12.5px;color:var(--muted)}   /* 07/12: --muted (≥ 4,5:1), não --faint */
.bt-pv-aviso{color:#FFA49C}
`;

const Batelada = {LOTE_MAX, MAX_TEXTO, dividir, montar, previa, htmlPrevia, htmlTela, htmlBloco, htmlItem, cabecalho, ehLote, nPerguntas, CSS};
if (typeof module !== "undefined" && module.exports) module.exports = Batelada;
else raiz.Batelada = Batelada;
})(typeof window !== "undefined" ? window : globalThis);
