"use strict";
// O bloco vivo no chat do celular (18/12/2026, CONTRATO-vivo-no-chat-celular.md). O Arthur mandou «erro» com o print do
// bloco kpi-repost-0607: no app, o ```vivo da fala do Claude aparecia como caixa de código com o JSON cru, e a Orquestradora
// do PC desenha os widgets e o «Enviar decisão». Monitor e celular iguais. "Não crie, copie": é o noDoChat / enfeitar /
// postar do web/vivo.js do Konoha (C:\dev\konoha-local\web\vivo.js l.1077-1099) e o _vivos do servidor.py (l.413-456), com o
// motor do bloco do celular (o vivo.js e o vivo_mais.js, os mesmos da Batelada):
//  - só na fala do Claude (nunca na minha nem no resultado de ferramenta), cada cerca ```vivo do nível de cima vira o bloco
//    no lugar da caixa de código (o markdown.js deixa o lugar: Markdown.partirVivo). Até 4 por fala, como o servidor.py;
//  - o bloco ruim (JSON, "vivo": 1, id…) fica com a caixa de código e ganha o aviso «bloco vivo com problema: <motivo>», com
//    o motivo do vivo.py (Vivo.lerBlocoChat). A fala com bloco vivo não recolhe no «Ler mais»;
//  - ao vivo: de cada id vale a versão mais alta (na mesma versão, a fala mais nova); a de antes fica recolhida («versão
//    anterior», travada). A versão maior troca o desenho e guarda o que o Arthur mexeu (Vivo.atualizarBloco, com o
//    "ajustado: …" do ajustar); igual ou menor não muda nada. O que ele mexeu fica no aparelho (localStorage, com
//    try/catch), por id, com a versão dentro;
//  - «Enviar decisão»: a MESMA mensagem do Konoha («[Decisão HH:MM · id <id> · v<n>]» e o JSON numa linha, o
//    Vivo.mensagemDecisao) vai à sessão da conversa pelo caminho do chat (o enviarLocal da página: a fila e o «sem rede»),
//    direto, sem o ✨ Melhorar. Depois: o selo «enviado vN · HH:MM» e o bloco travado. A decisão que já está na conversa
//    (mandada daqui, de outro aparelho ou do PC) também trava; a que não chegou à sessão (⚠) volta a valer;
//  - a minha mensagem [Decisão …] aparece no balão como o selo curto do Konoha («Decisão enviada · <id> · v1 / 1 respostas»).
// Sem o vivo.js ou o markdown.js novos (a casca velha), o ligar devolve null e a cerca fica a caixa de código de sempre.
// O que é puro (vistaDe) roda no Node (test_vivo_chat.cjs); o desenho e o envio, no test_web_vivo_chat.py.
(function (raiz) {
"use strict";

const objeto = v => !!v && typeof v === "object" && !Array.isArray(v);
const TEM_CERCA = /`{3,}vivo/;
const MAX_REGISTRO = 40, MAX_ANTIGOS = 60;

// o vivo.js novo (o formato do Konoha e o desenho do bloco) e o markdown.js novo (o lugar do bloco)
function pronto(Vv, Md) {
  return !!(Vv && typeof Vv.lerBlocoChat === "function" && typeof Vv.novoBloco === "function" && typeof Vv.mensagemDecisao === "function"
    && typeof Vv.fabricaImagens === "function" && Md && typeof Md.partirVivo === "function");
}

// a fala do Claude (a do Hokage na central), sem o cartão de permissão, a enquete e a linha da orquestra (o ehHokage do manda.js)
const ehFala = l => objeto(l) && (!l.tipo || l.tipo === "msg") && l.de === "claude" && !l.permissao && !l.enquete && !l.orqPedido
  && !/^perm:/.test(String(l.id || "")) && typeof l.texto === "string";

// o bloco lido de cada JSON (o chat se refaz a cada volta; os ~150 últimos ficam guardados, o mesmo objeto a cada desenho)
const lidos = new Map();
function ler(bruto, Vv) {
  if (lidos.has(bruto)) return lidos.get(bruto);
  const r = Vv.lerBlocoChat(bruto);
  lidos.set(bruto, r);
  if (lidos.size > 150) lidos.delete(lidos.keys().next().value);
  return r;
}

// A vista da conversa: os blocos de cada fala do Claude ({bloco} ou {erro, bruto}; o 5º em diante fica caixa de código), o
// vivo de cada id (a versão mais alta; na mesma versão, a fala mais nova), as decisões que já estão na conversa (as minhas
// [Decisão …], menos as que não chegaram à sessão) e as que não chegaram (⚠). partir = Markdown.partirVivo; Vv = o vivo.js.
function vistaDe(linhas, partir, Vv) {
  const porMsg = new Map(), topo = new Map(), enviados = new Map(), falhou = new Set(), pendentes = new Set();
  for (const l of Array.isArray(linhas) ? linhas : []) {
    if (!objeto(l) || (l.tipo && l.tipo !== "msg") || l.id === undefined || l.id === null) continue;
    const id = String(l.id);
    if (l.de === "eu") {
      const d = Vv.decisaoDe(l.texto);
      // o balão daqui ainda «mandando» (sem fila) não é decisão enviada: quem diz se saiu é o enviar() (o cético de
      // 18/12: o banco recusava, o balão saía, e o bloco ficava travado com o selo sem nada ter ido)
      if (d && l.sinal === "mandando") pendentes.add(`${d.id}|${d.versao}`);   // ainda aqui: na fila ou indo
      if (d && l.sinal === "mandando" && !l.fila && !l.pedidoId) continue;
      if (d) { if (l.sinal === "erro") falhou.add(`${d.id}|${d.versao}`); else enviados.set(`${d.id}|${d.versao}`, d); }
      continue;
    }
    if (!ehFala(l) || !TEM_CERCA.test(l.texto)) continue;
    const p = partir(l.texto);
    if (!p || !Array.isArray(p.vivos) || !p.vivos.length) continue;
    const itens = p.vivos.map((b, k) => (k < Vv.MAX_BLOCOS_FALA ? ler(b, Vv) : null));
    porMsg.set(id, itens);
    itens.forEach((it, k) => {
      if (!it || !it.bloco) return;
      const t = topo.get(it.bloco.id);
      if (!t || it.bloco.versao >= t.versao) topo.set(it.bloco.id, {versao: it.bloco.versao, onde: `${id}#${k}`});
    });
  }
  return {porMsg, topo, enviados, falhou, pendentes};
}

// ==== na página ======================================================================================================
// op = {store, foto(id, tam) -> Promise<url>, ampliar(id, mini, nome), enviar(texto, s) -> Promise<{ok, fila?, msg?}>,
//       semEnvio(s) -> "" | o porquê, pc ("celular")}. Devolve {preparar(s, linhas), html(l), enfeitarDom(caixa), ocupado(),
//       decisao(texto)} ou null (sem DOM ou sem o vivo.js / markdown.js novos).
function ligar(op) {
  const Vv = raiz.Vivo, Md = raiz.Markdown;
  if (typeof document === "undefined" || !objeto(op) || !pronto(Vv, Md)) return null;
  Vv.instalarCss(document);
  if (raiz.VivoMais && typeof raiz.VivoMais.instalarCss === "function") raiz.VivoMais.instalarCss(document);
  instalarCss(document);
  const partir = Md.partirVivo, arm = Vv.armazem(op.store), imgs = Vv.fabricaImagens(op, () => document);
  const ui = {imagem: imgs.imagem, lupa: imgs.lupa, ampliar: imgs.ampliar, ler: k => arm.lerJ(k, null), gravar: arm.guardarEstado};
  const soLer = {imagem: imgs.imagem, lupa: imgs.lupa, ampliar: imgs.ampliar, ler: () => null, gravar: () => {}};
  const registro = new Map(), antigos = new Map();
  let vista = null, sessao = null;
  const hora = () => new Date().toLocaleTimeString("pt-BR", {hour: "2-digit", minute: "2-digit"});
  const el = (tag, cls, texto) => { const e = document.createElement(tag); if (cls) e.className = cls; if (texto) e.textContent = texto; return e; };

  // A cada desenho do chat (antes do HTML): os blocos de cada fala, o vivo de cada id e as decisões da conversa
  function preparar(s, linhas) {
    sessao = objeto(s) && s.id ? s : null;
    try { vista = sessao ? vistaDe(linhas, partir, Vv) : null; } catch (e) { vista = null; }
  }
  // O HTML do texto da fala do Claude com os lugares dos blocos ("" quando a fala não tem bloco vivo: o markdown de sempre)
  function html(l) {
    return vista && objeto(l) && vista.porMsg.has(String(l.id)) ? partir(l.texto).html : "";
  }
  function aviso(inst, texto, tom) {
    const m = inst.q && inst.q.msg;
    if (!m) return;
    m.textContent = texto || ""; m.className = "vv-msg" + (tom ? " " + tom : ""); m.hidden = !texto;
  }
  // o bloco vivo de cada id nesta conversa: o mesmo nó entre os desenhos (o que ele mexeu e o foco não se perdem)
  function noVivo(b) {
    const s = sessao, chave = `${s.pc || ""}|${s.id}|${b.id}`;
    let inst = registro.get(chave);
    if (!inst) {
      inst = Vv.novoBloco(b, "vv:chat|" + chave, ui, null, {enviar: i => enviar(i)});
      registro.set(chave, inst);
      for (const k of [...registro.keys()].slice(0, Math.max(0, registro.size - MAX_REGISTRO))) if (k !== chave) registro.delete(k);
    } else if (b.versao > inst.spec.versao) Vv.atualizarBloco(inst, b);   // a versão nova: o desenho troca e o que ele mexeu fica
    inst.sessao = s;
    const k = `${inst.spec.id}|${inst.spec.versao}`, d = vista.enviados.get(k);
    if (d && !Vv.jaEnviado(inst)) {   // a decisão já está na conversa (daqui, de outro aparelho ou do PC): travado, com o selo
      inst.enviado = {versao: inst.spec.versao, hora: d.hora};
      Vv.travar(inst, true); Vv.selo(inst); inst.salvar();
    } else if (!d && vista.falhou.has(k) && Vv.jaEnviado(inst) && !inst.enviando) {
      // a decisão desta versão não chegou à sessão (o ⚠ no balão) e nenhuma outra chegou: o bloco volta a valer, com o
      // que ele tinha escolhido. Sem exigir o enviadoAqui (só da memória): com o app fechado e aberto de novo, o ⚠
      // também destrava (o cético de 18/12)
      destravar(inst, "A decisão não chegou à sessão: confira e envie de novo.");
    } else if (!d && inst.enviado && inst.enviado.fila && !vista.pendentes.has(k) && !vista.falhou.has(k) && !inst.enviando) {
      // a que foi para a fila sumiu da conversa sem sair (o 🗑 do balão): o bloco volta a valer (o cético de 18/12)
      destravar(inst, "A decisão saiu da fila sem ser enviada: envie de novo.");
    }
    return inst.el;
  }
  function destravar(inst, msg) {
    inst.enviado = null; inst.enviadoAqui = false;
    Vv.travar(inst, false);
    inst.q.sel.className = "vv-aviso"; inst.q.sel.textContent = "";
    aviso(inst, msg, "erro");
    inst.salvar();
  }
  // a versão de antes do mesmo id: recolhida, e o bloco (travado, só de ver) só quando abre
  function noAntigo(b, onde) {
    const k = `${sessao.pc || ""}|${sessao.id}|${onde}|${b.id}|${b.versao}`;
    if (antigos.has(k)) return antigos.get(k);
    const d = el("details", "vv-antigo"), s = el("summary", "", `${b.titulo} · v${b.versao} (versão anterior)`);
    d.append(s);
    d.addEventListener("toggle", () => {
      if (!d.open || d.querySelector(".vv")) return;
      const inst = Vv.novoBloco(b, "", soLer, null, null);
      Vv.travar(inst, true);
      d.append(inst.el);
    });
    antigos.set(k, d);
    if (antigos.size > MAX_ANTIGOS) antigos.delete(antigos.keys().next().value);
    return d;
  }
  function avisoRuim(motivo) {
    const p = el("p", "vv-ruim-aviso");
    p.setAttribute("role", "note");
    p.append(el("b", "", "bloco vivo com problema:"), document.createTextNode(" " + motivo));
    return p;
  }
  // Depois do HTML do chat: cada lugar de bloco vira o bloco (o vivo, o recolhido ou a caixa com o aviso). Devolve quantos.
  function enfeitarDom(caixa) {
    if (!vista || !sessao || !caixa || typeof caixa.querySelectorAll !== "function") return 0;
    let n = 0;
    for (const lugar of caixa.querySelectorAll(".vv-lugar[data-vv-k]")) {
      const linha = lugar.closest(".linha-msg[data-id]");
      const itens = linha ? vista.porMsg.get(linha.dataset.id) : null, k = Number(lugar.dataset.vvK), it = itens && itens[k];
      if (!it) continue;
      try {
        if (it.erro) {
          if (!lugar.querySelector(".vv-ruim-aviso")) lugar.prepend(avisoRuim(it.erro));
          lugar.classList.add("ruim");
          continue;
        }
        const onde = `${linha.dataset.id}#${k}`, t = vista.topo.get(it.bloco.id);
        lugar.replaceChildren(t && t.onde === onde ? noVivo(it.bloco) : noAntigo(it.bloco, onde));
        lugar.classList.add("montado");
        n++;
      } catch (e) { /* o bloco que quebrar fica com a caixa de código: o resto do chat segue */ }
    }
    return n;
  }
  // o «Enviar decisão»: a mensagem do Konoha à sessão da conversa, pelo caminho do chat
  async function enviar(inst) {
    const s = inst.sessao;
    if (!s || inst.enviando || Vv.jaEnviado(inst)) return;
    let nao = "";
    try { nao = typeof op.semEnvio === "function" ? String(op.semEnvio(s) || "") : ""; } catch (e) { nao = ""; }
    if (nao) { aviso(inst, `Não dá para mandar daqui agora: ${nao}`, "erro"); return; }
    let m;
    try {
      const agora = Date.now();
      const v = Vv.validarEnvio(inst.spec, Vv.coletar(Vv.estadoDe(inst)));
      m = Vv.mensagemDecisao(Vv.corpoEnvio(inst.spec, v, op.pc || Vv.PC_CHAT, agora), inst.spec.id, inst.spec.versao, agora);
    } catch (e) { aviso(inst, e && e.vivo ? `Não deu para enviar: ${e.message}.` : "A resposta não pôde ser montada.", "erro"); return; }
    inst.enviando = true; Vv.atualizarPe(inst); aviso(inst, "Enviando…", "");
    let r;
    try { r = await op.enviar(m.texto, s); } catch (e) { r = {ok: false, msg: String((e && e.message) || e || "")}; }
    inst.enviando = false;
    if (!r || !r.ok) {
      // nada saiu: desfaz o que um desenho do meio do envio possa ter travado, e o Enviar volta (o cético de 18/12)
      if (Vv.jaEnviado(inst)) destravar(inst, "");
      aviso(inst, `Não saiu: nada foi mandado${r && r.msg ? ` (${r.msg})` : ""}. Tente de novo.`, "erro");
      Vv.atualizarPe(inst);
      return;
    }
    inst.enviado = {versao: inst.spec.versao, hora: hora(), ...(r.fila ? {fila: true} : {})}; inst.enviadoAqui = true;
    Vv.travar(inst, true); Vv.selo(inst); inst.salvar();
    aviso(inst, (r.fila ? "Na fila: sai sozinha quando a rede voltar." : "Enviada à sessão.")
      + (m.resumo ? ` Foi o resumo: a resposta inteira passou de ${Vv.MAX_MSG_JSON} letras.` : ""), "ok");
    const reduz = raiz.matchMedia && raiz.matchMedia("(prefers-reduced-motion:reduce)").matches;
    if (!reduz) { inst.el.classList.add("vv-carimba"); setTimeout(() => inst.el.classList.remove("vv-carimba"), 900); }
  }
  // um arrasto de widget em curso: o chat não refaz o HTML por baixo (o foco num campo já segura, pelo escrevendoEm da página)
  const ocupado = () => !!(Vv._ui && typeof Vv._ui.ocupadoArrasto === "function" && Vv._ui.ocupadoArrasto());
  return {preparar, html, enfeitarDom, ocupado, decisao: t => Vv.textoDecisao(t), _registro: registro};
}

// ---- o CSS (o vivo.css do Konoha no balão escuro do celular: .msg.tem-vivo, .vv-bloco-ruim, details.vv-antigo, o carimbo) --
const CSS = `
/* o bloco vivo no balão do Claude (vivo_chat.js, 18/12) */
.linha-msg .bolha.tem-vivo{max-width:calc(100% - 6px);min-width:min(100%,18rem)}
.bolha .vv-lugar{margin:8px 0;white-space:normal}
.bolha .vv-lugar.montado>.vv,.bolha .vv-lugar.montado>details{margin:0}
.bolha .vv{font-size:15px;line-height:1.38}
.bolha .vv .vv-campo{-webkit-user-select:text;user-select:text}
.bolha .vv-travado .vv-pe .vv-pe-env{display:flex}
.bolha .vv-pe-env .vv-msg{flex:1 1 12rem;min-width:0}
/* o aviso da imagem que não vem (o caminho do PC) cabe na miniatura da lista (7rem) sem cortar a última linha */
.bolha .vv-imgbox.erro .vv-img-erro{padding:4px 6px;font-size:11.5px;line-height:1.25}
.vv-ruim-aviso{margin:0 0 6px;padding:6px 10px;border-radius:10px;border:1px dashed rgba(255,90,79,.6);background:rgba(255,90,79,.08);color:#FFB4AC;font-size:13.5px;line-height:1.35}
.vv-ruim-aviso b{font-weight:700;margin-right:2px}
details.vv-antigo{margin:4px 0;font-size:13.5px;color:var(--muted)}
details.vv-antigo>summary{display:flex;align-items:center;min-height:44px;cursor:pointer;overflow-wrap:anywhere}
details.vv-antigo>.vv{margin-top:6px}
.bolha.vv-decisao{border-left:3px solid var(--green)}
.vv-carimba::after{content:"ENVIADO";position:absolute;right:14px;top:40%;font-weight:800;font-size:20px;letter-spacing:.14em;color:var(--gold-2);
  border:3px solid var(--gold-2);border-radius:8px;padding:2px 12px;transform:rotate(-8deg);pointer-events:none;animation:vv-carimbo .9s cubic-bezier(.3,1.4,.5,1) forwards}
@keyframes vv-carimbo{0%{opacity:0;transform:rotate(-8deg) scale(1.6)}35%{opacity:1;transform:rotate(-8deg) scale(1)}100%{opacity:0;transform:rotate(-8deg) scale(1)}}
@media (prefers-reduced-motion:reduce){.vv-carimba::after{animation:none;opacity:0}}
`;
function instalarCss(doc) {
  doc = doc || (typeof document !== "undefined" ? document : null);
  if (!doc || doc.getElementById("estiloVivoChat")) return;
  const s = doc.createElement("style");
  s.id = "estiloVivoChat";
  s.textContent = CSS;
  doc.head.append(s);
}

const VivoChat = {pronto, ehFala, vistaDe, ligar, CSS, instalarCss};
if (typeof module !== "undefined" && module.exports) module.exports = VivoChat;
else raiz.VivoChat = VivoChat;
})(typeof window !== "undefined" ? window : globalThis);
