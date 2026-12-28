// Seaninho Pro (pro-116): a Conta do Claude 2.0, em vidro. O cartão da conta mostra só o essencial: a conta conectada, o selo
// do modo (Pool ou Proxy, o proxy de IA da Seazone), o botão "Trocar para Proxy/Pool" e, só no Pool, o "Trocar conta" com a linha
// "troca automática: ligada · em 95%". Sem a pixel art de antes: o personagem é o ninja em anime que o Pro já tem (o busto no
// círculo e o corpo na corrida da troca).
//
// Este arquivo é o único dono das frases e das contas do cartão de vidro. Ele vai igual (byte a byte) para a janelinha da conta
// e para o app do celular (celular/web/conta_glass.js no seaninho-pessoal; o teste de lá confere as duas cópias): mudou aqui,
// mude lá. O cartão do Monitor geral (claude_geral.html) é a versão enxuta: segue as mesmas regras (o selo Pool/Proxy, no Proxy
// só "Proxy" e nada de Trocar conta, no Pool a linha da troca automática) no próprio HTML. Sem tela, sem rede e sem
// relógio: as contas (modelo, texto, particulas) rodam no Node (tests/conta_glass.test.cjs); o que mexe no DOM (fx) só roda
// com uma página.
//
// O snapshot vem do ClaudeApi.snapshot (claude_window.py) e do account_view do Monitor geral. Campos usados: email, nome, org,
// plano, erro, sessao, semana ({pct, reinicia, falta}), nivel, linha, hora, limitado, switcher, troca_em, pool_seco, conectar
// (só a janela da conta manda: o "Conectar por e-mail"), e o bloco
// "modo": {modo: "pool"|"proxy"|"desconhecido", pode_trocar, chave, saude: {estado, tempo_s, frase}, sugestao, trocando,
// ultima, automatica}. Campo que falta vale como "não sei": nada aparece, nada quebra.
;(function (root) {
"use strict";

// OS TEXTOS. Frases curtas; o "Proxy" é o proxy de IA da Seazone, o mesmo nome da Orquestradora e do agente do celular
// (Pool/Proxy; pedido do Arthur, 07/12/2026: "Proxy"). "Pro" é só o nome do app (Seaninho Pro), nunca o do modo. As chaves
// (pro, subPro, emailPro) e os valores ("proxy", o código "pro") ficam como eram: o CSS, os testes e o celular leem por elas.
const TXC = {
  pool: "Pool", pro: "Proxy", desconhecido: "?",
  subPool: "conta do pool", subPro: "proxy de IA da Seazone", subDesc: "não deu para ler o modo",
  carregando: "Consultando…", semConta: "Sem conta conectada", semSinal: "Sem sinal",
  limitada: "Consulta de uso limitada",
  naoConsultou: "Não deu para consultar",
  sessao: "Sessão", semana: "Semana",
  trocarPara: {pool: "Trocar para Pool", proxy: "Trocar para Proxy"},
  trocando: "Trocando…",
  trocarConta: "Trocar conta",
  trocandoConta: "Trocando a conta…",
  autoLigada: lim => `troca automática: ligada · em ${lim}%`,
  autoDesligada: "troca automática: desligada",
  autoSem: "troca automática: indisponível neste PC",
  autoSeco: "troca automática: pool sem folga, tenta de novo logo",
  lento: t => `Proxy lento${t ? " · " + t : ""}. Voltar ao Pool?`,
  fora: "Proxy fora do ar. Voltar ao Pool?",
  semChave: "A chave do Proxy não está neste PC",
  saude: {ok: "Proxy respondendo bem", lento: "Proxy lento", fora: "Proxy fora do ar", sem_medida: "sem medida do Proxy"},
  folhaTitulo: x => `Trocar para ${x}?`,
  folhaPro: ["O Claude Code passa a usar o proxy da Seazone.", "A Conta do Claude do Seaninho desliga."],
  folhaPool: ["O Claude Code volta ao trocador de contas.", "A Conta do Claude do Seaninho religa."],
  folhaReabrir: "Sessões abertas seguem no modo antigo até reabrir.",
  conferindo: "Conferindo o que muda…",
  ensaio: n => `O trocador faria ${n} ${n === 1 ? "mudança" : "mudanças"}. Nada muda ainda.`,
  ensaioErro: "Não deu para conferir agora.",
  confirmar: "Trocar agora", mesmoAssim: "Trocar mesmo assim", cancelar: "Cancelar",
  ok: x => `✓ Agora no ${x}`,
  okConta: c => `✓ Agora em ${c}`,
  erroTroca: "✕ Não deu para trocar agora",
  // o "Conectar por e-mail" (só na janela da conta): o e-mail vai ao switcher, que guarda o acesso; nada de senha aqui
  conectarEmail: "Conectar por e-mail",
  emailSub: "Só contas do pool. Nada muda até o Conectar.",
  emailCampo: "e-mail da conta do pool",
  emailDica: "Digite o e-mail de uma conta do pool.",
  lendoPool: "Lendo as contas do pool…",
  emailConferindo: "Conferindo no pool…",
  emailEnsaio: (c, carga) => `Conectaria em ${c}${carga != null ? ` · carga ${carga}%` : ""}`,
  conectar: "Conectar", conectando: "Conectando…",
  foraDoPool: "Essa conta não está no pool",
  emailInvalido: "E-mail inválido",
  emailMesma: "Já é a conta conectada",
  emailIndisponivel: "Essa conta está indisponível no pool",
  emailSemPool: "Não deu para ler o pool agora",
  // a cheia (90% ou mais): o switcher recusa a conta pedida pelo nome, então o ensaio recusa antes (o Conectar nem liga)
  emailCheia: carga => `Cheia${carga != null ? ` (${carga}%)` : ""}: o pool só troca abaixo de 90%`,
  emailSemFolga: "O pool não tem conta com folga agora",
  emailPro: "No Proxy não há conta do pool para conectar",
  emailModo: "Não deu para ler o modo deste PC",
  emailSemSwitcher: "Sem o claude-switcher neste PC",
  atualizar: "Atualizar", fixar: "Fixar", resumir: "Versão resumida", minimizar: "Minimizar", fechar: "Fechar",
  tema: "Tema dia ou noite",
  atualizadoAs: h => `Atualizado às ${h}`,
};

const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const nivel = p => p >= 95 ? "critico" : p >= 80 ? "atencao" : "ok";
// "em 2 h 31 min" -> "2h31", "em 45 min" -> "45min", "em 7 dias" -> "7d"
const curto = f => String(f || "").replace(/^em /, "").replace(/ h (\d+) min$/, "h$1").replace(/ min$/, "min").replace(/ dias?$/, "d");
// "tecnologia.claude359@seazone.com.br" -> "claude359"
const contaCurta = e => String(e || "").split("@")[0].replace(/^tecnologia\./, "");
const segundos = v => typeof v === "number" && isFinite(v) ? v.toFixed(1).replace(".", ",") + " s" : "";
// O tempo do proxy: o da medida que decidiu o estado, o número da frase ("lento · 4,1 s (mediana das últimas medidas)"),
// o mesmo que a linha do Modo da IA mostra no Monitor geral e no celular (eles leem a frase). Sem número na frase, o
// tempo_s (a última medida), menos no lento com frase sem número (o "instável · 2 de 4 medidas falharam"): aí o lento veio
// das falhas, e o tempo_s da última medida (que pode ter sido rápida) daria "lento · 0,9 s"; fica sem tempo. pro-119: o
// aviso usava sempre o tempo_s, e o Computadores do celular mostrava o mesmo proxy com dois tempos, 4,1 s na linha do modo
// (a mediana) e 4,5 s no aviso (a última); e, com a última rápida, "lento · 0,9 s".
const tempoProxy = s => {
  const f = String(s.frase || ""), m = /(\d+(?:[.,]\d+)?) s\b/.exec(f);
  if (m) return m[1].replace(".", ",") + " s";
  return f && s.estado === "lento" ? "" : segundos(s.tempo_s);
};

// O alvo do botão de modo: no Proxy, o Pool; no Pool, o Proxy.
const alvo = modo => modo === "proxy" ? "pool" : "proxy";

// ---- O modelo (as contas) ---------------------------------------------------------------------------------------------
// s: o snapshot (null enquanto carrega). Devolve tudo o que o cartão mostra, já decidido.
function modelo(s) {
  if (!s) {
    return {fase: "carregando", modo: "pool", selo: "…", titulo: TXC.carregando, sub: "", tituloDica: "", metricas: [],
      botaoModo: {mostra: false}, botaoConta: {mostra: false}, botaoEmail: {mostra: false}, auto: {mostra: false}, aviso: {tipo: "", texto: ""}, sinal: true};
  }
  const m = s.modo || {}, modo = m.modo === "proxy" ? "proxy" : m.modo === "desconhecido" ? "desconhecido" : "pool";
  const saude = m.saude || {}, lentoOuFora = modo === "proxy" && (saude.estado === "lento" || saude.estado === "fora");
  const trocando = !!(m.trocando && !m.trocando.ensaio);
  const semSinal = !!s.erro && !s.email && !s.limitado && modo === "pool";
  const out = {modo, selo: modo === "proxy" ? TXC.pro : modo === "pool" ? TXC.pool : TXC.desconhecido, metricas: [],
    aviso: {tipo: "", texto: ""}, sinal: !semSinal, botaoConta: {mostra: false}, botaoEmail: {mostra: false}, auto: {mostra: false}};

  // o título: no Pool, o nome curto da conta do pool; no Proxy, "Proxy"
  if (modo === "proxy") {
    out.titulo = TXC.pro; out.sub = TXC.subPro; out.tituloDica = "O Claude Code deste PC passa pelo proxy de IA da Seazone";
  } else if (modo === "desconhecido") {
    out.titulo = s.email ? contaCurta(s.email) : TXC.semConta; out.sub = TXC.subDesc; out.tituloDica = s.email || "";
  } else {
    out.titulo = s.email ? contaCurta(s.email) : (semSinal ? TXC.semSinal : TXC.semConta);
    out.sub = s.email ? TXC.subPool : "";
    out.tituloDica = [s.email, s.org, s.plano && "plano " + s.plano].filter(Boolean).join(" · ");
  }

  // as barras: só no Pool (no Proxy a conta do pool não é a do Claude Code)
  if (modo !== "proxy") {
    for (const [k, r, rot] of [["sessao", s.sessao, TXC.sessao], ["semana", s.semana, TXC.semana]]) {
      if (r) out.metricas.push({k, rot, pct: Math.max(0, Math.min(100, Math.round(r.pct))), nivel: nivel(r.pct),
        falta: curto(r.falta), dica: r.reinicia ? `reinicia ${r.reinicia}${r.falta ? " · " + r.falta : ""}` : ""});
    }
  }

  // no Proxy, no lugar das barras do pool, a saúde do proxy numa linha (a medida de lá, quando há). Lento ou fora, quem fala é
  // o aviso ("Proxy lento · 4,1 s. Voltar ao Pool?"): a mesma frase não vem duas vezes
  if (modo === "proxy" && !lentoOuFora) {
    const e = TXC.saude[saude.estado] ? saude.estado : "sem_medida", t = tempoProxy(saude);
    out.saude = {estado: e, texto: TXC.saude[e] + (t && e !== "fora" ? " · " + t : "")};
  }

  // o botão de modo: com o gancho (pode_trocar); a ida ao Proxy pede a chave; a volta ao Pool vale sempre (a saída de emergência)
  const para = alvo(modo), dourado = modo === "proxy" && (m.sugestao === "pool" || lentoOuFora);
  const podeIr = !!m.pode_trocar && (para === "pool" || !!m.chave);
  out.botaoModo = {mostra: podeIr || trocando, para, texto: trocando ? TXC.trocando : TXC.trocarPara[para], dourado,
    desligado: trocando, motivo: trocando ? TXC.trocando : ""};

  // o "Trocar conta": só no Pool (no Proxy ele nem aparece), com o switcher e sem a consulta limitada (a conta funciona, com ou sem leitura)
  if (modo === "pool" && s.switcher && !s.limitado) out.botaoConta = {mostra: true, texto: TXC.trocarConta};
  // o "Conectar por e-mail": nas mesmas condições e só onde a página sabe conectar (s.conectar, que só a janela da conta
  // manda; o Monitor geral e o celular não têm o campo, e o link não aparece lá)
  if (modo === "pool" && s.switcher && !s.limitado && s.conectar === true) out.botaoEmail = {mostra: true, texto: TXC.conectarEmail};
  // a linha da troca automática: só no Pool, e só quando se sabe (o switcher que falta neste PC, ou o "automatica" que o
  // bloco do modo traz). Sem saber, nada aparece: o celular com o agente de antes não diz "ligada" de uma troca desligada
  if (modo === "pool" && (s.switcher === false || (s.switcher && typeof m.automatica === "boolean"))) {
    const lim = s.troca_em || 95;
    const texto = !s.switcher ? TXC.autoSem : m.automatica === false ? TXC.autoDesligada : s.pool_seco ? TXC.autoSeco : TXC.autoLigada(lim);
    out.auto = {mostra: true, texto, ligada: !!s.switcher && m.automatica !== false && !s.pool_seco, limite: lim};
  }

  // o aviso (uma linha): o mais grave primeiro
  let fase = "ok";
  if (lentoOuFora) {
    fase = "lento";
    out.aviso = {tipo: "atencao", texto: saude.estado === "fora" ? TXC.fora : TXC.lento(tempoProxy(saude))};
  } else if (s.erro && !s.limitado && !s.email) {
    fase = "erro"; out.aviso = {tipo: "erro", texto: s.erro};
  } else if (s.limitado) {
    fase = "ok"; out.aviso = {tipo: "info", texto: TXC.limitada};
  } else if (s.erro) {
    fase = "erro"; out.aviso = {tipo: "erro", texto: TXC.naoConsultou};
  } else if (modo === "pool") {
    const pior = out.metricas.slice().sort((a, b) => b.pct - a.pct)[0];
    if (pior && pior.nivel !== "ok") {
      fase = pior.nivel;
      out.aviso = {tipo: pior.nivel === "critico" ? "erro" : "atencao", texto: `${pior.rot} em ${pior.pct}%.`};
    }
  } else if (modo === "proxy" && m.chave === false && m.pode_trocar) {
    out.aviso = {tipo: "info", texto: ""};
  }
  out.fase = semSinal ? "semsinal" : fase;
  out.hora = s.linha || (s.hora ? TXC.atualizadoAs(s.hora) : "");
  return out;
}

// ---- O HTML -----------------------------------------------------------------------------------------------------------
// vm: o modelo(); img: o busto do ninja (data URL) ou "" (sem imagem, a inicial da conta).
function html(vm, img, inicial) {
  const av = img ? `<img class="av" src="${esc(img)}" alt="">` : `<span class="av ini">${esc(inicial || "?")}</span>`;
  const quem = `<section class="who"><div class="avatar"><span class="ring"></span>${av}<i class="suor" aria-hidden="true"></i></div>`
    + `<div class="id"><span class="selo selo-${vm.modo}"><i></i>${esc(vm.selo)}</span>`
    + `<b class="nome" title="${esc(vm.tituloDica)}">${esc(vm.titulo)}</b>${vm.sub ? `<small class="sub">${esc(vm.sub)}</small>` : ""}</div></section>`;
  const mets = vm.metricas.length ? `<section class="mets">${vm.metricas.map(m =>
    `<div class="m ${m.nivel}" title="${esc(m.dica)}"><span class="mk">${esc(m.rot)}</span><div class="bar"><i style="--w:${m.pct}%"></i></div>`
    + `<b>${m.pct}<small>%</small></b><span class="mf">${esc(m.falta)}</span></div>`).join("")}</section>` : "";
  const saude = vm.saude ? `<section class="mets"><div class="saude saude-${vm.saude.estado}"><i></i><span>${esc(vm.saude.texto)}</span></div></section>` : "";
  const aviso = vm.aviso.texto ? `<div class="aviso aviso-${vm.aviso.tipo}" role="status">${esc(vm.aviso.texto)}</div>` : "";
  const bm = vm.botaoModo, bc = vm.botaoConta, be = vm.botaoEmail || {};
  const botoes = (bm.mostra ? `<button type="button" class="btn btn-modo${bm.dourado ? " ouro" : ""} para-${bm.para}" data-cg="modo" data-para="${esc(bm.para)}"${bm.desligado ? " disabled" : ""}>`
      + `<span class="bv">⇄</span><span class="bt">${esc(bm.texto)}</span></button>` : "")
    + (bc.mostra ? `<button type="button" class="btn btn-conta" data-cg="conta"><span class="bt">${esc(bc.texto)}</span></button>` : "")
    + (be.mostra ? `<button type="button" class="lnk" data-cg="email">${esc(be.texto)}</button>` : "");
  const auto = vm.auto.mostra ? `<small class="auto${vm.auto.ligada ? " on" : ""}"><i></i>${esc(vm.auto.texto)}</small>` : "";
  return quem + mets + saude + aviso + `<section class="acoes">${botoes}${auto}</section>`;
}

// A folha de confirmação (dentro do cartão): F = {para, ensaio: null (rodando) | {ok, msg, n, codigo}, andando}
function folha(F) {
  const x = TXC[F.para === "proxy" ? "pro" : "pool"], e = F.ensaio;
  let corpo = `<p class="fl-p">${esc(TXC.conferindo)}</p>`, forcar = false, off = !!F.andando;
  if (e && e.ok) corpo = `<p class="fl-p ok">${esc(e.n != null ? TXC.ensaio(e.n) : e.msg || "")}</p>`;
  else if (e && e.codigo === "instavel") { corpo = `<p class="fl-p am">${esc(e.msg)}</p>`; forcar = true; }
  else if (e && e.codigo === "sem_chave") { corpo = `<p class="fl-p er">${esc(TXC.semChave)}</p>`; off = true; }
  else if (e) corpo = `<p class="fl-p er">${esc(TXC.ensaioErro)}</p>`;
  const muda = (F.para === "proxy" ? TXC.folhaPro : TXC.folhaPool);
  // trocando (andando): o Cancelar também desliga (a troca já saiu; fechar a folha não desfaz nada)
  return `<div class="fl-card"><b class="fl-t">${esc(TXC.folhaTitulo(x))}</b>`
    + `<ul class="fl-m">${muda.map(t => `<li>${esc(t)}</li>`).join("")}<li>${esc(TXC.folhaReabrir)}</li></ul>${corpo}`
    + `<div class="fl-b"><button type="button" class="btn btn-modo para-${esc(F.para)}" data-cg="confirmar"${forcar ? ' data-forcar="1"' : ""}${off || !e ? " disabled" : ""}>`
    + `<span class="bt">${esc(forcar ? TXC.mesmoAssim : TXC.confirmar)}</span></button>`
    + `<button type="button" class="btn btn-conta" data-cg="cancelar"${F.andando ? " disabled" : ""}><span class="bt">${esc(TXC.cancelar)}</span></button></div></div>`;
}

// A folha do "Conectar por e-mail" (dentro do cartão, como a da troca de modo). E = {email, contas: null (lendo) |
// [{email, curta, carga}], listaErro, ensaio: null | {ok, codigo, msg, conta, carga}, conferindo, andando}.
// O Conectar só liga com o ensaio ok; a página atualiza só a linha e os botões (emailEstado) para o campo não perder o cursor.
const pareceEmail = v => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(v || "").trim());
// a frase curta de cada recusa do Python (ClaudeApi.contas e conectar): cabe numa linha da folha; "" = código sem frase fixa
function emailErro(codigo, carga) {
  if (codigo === "cheia") return TXC.emailCheia(carga);
  return {fora_do_pool: TXC.foraDoPool, invalido: TXC.emailInvalido, indisponivel: TXC.emailIndisponivel, sem_lista: TXC.emailSemPool,
    sem_folga: TXC.emailSemFolga, pro: TXC.emailPro, modo: TXC.emailModo, sem_switcher: TXC.emailSemSwitcher}[codigo] || "";
}
// O Conectar (e o Enter) só ligam com o "ensaio" ok: a linha verde. Toda outra resposta desliga.
function emailEstado(E) {
  const e = E.ensaio, v = String(E.email || "").trim();
  if (E.andando) return {cls: "mu", texto: TXC.conectando, pode: false};
  if (!v) return {cls: E.listaErro ? "er" : "mu", texto: E.contas == null ? TXC.lendoPool : E.listaErro || TXC.emailDica, pode: false};
  if (!pareceEmail(v)) return {cls: "mu", texto: TXC.emailDica, pode: false};
  if (E.conferindo || !e) return {cls: "mu", texto: TXC.emailConferindo, pode: false};
  if (e.ok && e.codigo === "ensaio") return {cls: "ok", texto: TXC.emailEnsaio(e.conta || contaCurta(v), e.carga), pode: true};
  if (e.ok && e.codigo === "mesma") return {cls: "am", texto: TXC.emailMesma, pode: false};
  return {cls: "er", texto: emailErro(e.codigo, e.carga) || e.msg || TXC.ensaioErro, pode: false};
}
// as opções da lista do campo: o e-mail e, ao lado, o nome curto e a carga
const emailOpcoes = contas => (contas || []).slice(0, 600).map(c =>
  `<option value="${esc(c.email)}" label="${esc(contaCurta(c.email) + (c.carga != null ? ` · ${c.carga}%` : ""))}"></option>`).join("");
function folhaEmail(E) {
  const L = emailEstado(E), off = !!E.andando;
  return `<div class="fl-card fl-email"><b class="fl-t">${esc(TXC.conectarEmail)}</b><small class="fl-s">${esc(TXC.emailSub)}</small>`
    + `<input class="fl-in" id="cg-email" type="email" list="cg-contas" inputmode="email" autocomplete="off" spellcheck="false" maxlength="254"`
    + ` placeholder="${esc(TXC.emailCampo)}" aria-label="${esc(TXC.emailCampo)}" value="${esc(E.email || "")}"${off ? " disabled" : ""}>`
    + `<datalist id="cg-contas">${emailOpcoes(E.contas)}</datalist>`
    + `<p class="fl-p ${L.cls}" id="cg-email-linha" role="status" title="${esc(L.texto)}">${esc(L.texto)}</p>`
    + `<div class="fl-b"><button type="button" class="btn btn-modo para-pool" data-cg="email-ok"${L.pode && !off ? "" : " disabled"}>`
    + `<span class="bt">${esc(off ? TXC.conectando : TXC.conectar)}</span></button>`
    + `<button type="button" class="btn btn-conta" data-cg="email-cancelar"${off ? " disabled" : ""}><span class="bt">${esc(TXC.cancelar)}</span></button></div></div>`;
}

// ---- Os efeitos em anime (as contas, sem tela) ------------------------------------------------------------------------
// Partículas determinísticas (o mesmo "semente" dá as mesmas, para o teste e para a gravação): n peças que saem de (0,0)
// em leque. tipo "kira": estrelas de 4 pontas (o brilho de anime, "kirakira"); "petala": pétalas de sakura que caem e giram
// (o "shunshin" e a troca de conta); "raio": traços de velocidade (as speed lines) em linhas horizontais.
function particulas(tipo, n, semente) {
  let s = (semente >>> 0) || 1;
  const r = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = tipo === "kira" ? (i / n) * Math.PI * 2 + r() * 0.5 : -Math.PI / 2 + (r() - 0.5) * 2.2;
    const d = tipo === "raio" ? 0 : 18 + r() * 44;
    out.push({
      x: tipo === "raio" ? Math.round((r() - 0.5) * 20) : 0, y: tipo === "raio" ? Math.round((i + 0.5) / n * 100) : 0,
      dx: Math.round(Math.cos(a) * d), dy: Math.round(Math.sin(a) * d + (tipo === "petala" ? 18 + r() * 22 : 0)),
      rot: Math.round((r() - 0.5) * (tipo === "petala" ? 540 : 120)),
      delay: Math.round(r() * (tipo === "raio" ? 140 : 220)), dur: Math.round((tipo === "raio" ? 420 : 760) + r() * 260),
      tam: Math.round((tipo === "kira" ? 7 : tipo === "petala" ? 8 : 40) + r() * (tipo === "raio" ? 60 : 6)),
    });
  }
  return out;
}

const SVG_KIRA = '<svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="M0-10 2.4-2.4 10 0 2.4 2.4 0 10-2.4 2.4-10 0-2.4-2.4Z"/></svg>';
const SVG_PETALA = '<svg viewBox="-8 -8 16 16" aria-hidden="true"><path d="M0-8C6-6 8 0 3 7 1 8-1 8-3 7-8 0-6-6 0-8Z"/><path class="vn" d="M0-6V6" /></svg>';

// O "movimento reduzido": o do sistema ou o forçado na página (data-movimento="reduzido", usado nas provas)
function reduzido(doc, win) {
  try {
    if (doc && doc.documentElement && doc.documentElement.getAttribute("data-movimento") === "reduzido") return true;
    return !!(win && win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches);
  } catch (e) { return false; }
}

// fx: os efeitos sobre o cartão (no DOM). Todos terminam sozinhos (~0,6 a 1,2 s) e se limpam; com o movimento reduzido, nada
// se move (a página só troca de estado). Cada um devolve true se tocou.
const FX_MS = {modo: 1100, conta: 900, lento: 1200, ok: 900};
function fx(doc, win, card, tipo, o) {
  o = o || {};
  if (!card || !doc || reduzido(doc, win)) return false;
  if (!FX_MS[tipo]) return false;
  const cam = card.querySelector(".fx") || (() => { const c = doc.createElement("div"); c.className = "fx"; c.setAttribute("aria-hidden", "true"); card.appendChild(c); return c; })();
  // a vez: um efeito que começa antes do outro acabar fica com a camada; o fim do antigo não apaga o novo
  const vez = card.__cgVez = (card.__cgVez || 0) + 1;
  const fim = () => { if (card.__cgVez !== vez) return; cam.innerHTML = ""; card.removeAttribute("data-fx"); };
  card.setAttribute("data-fx", tipo);
  card.setAttribute("data-para", o.para || "");
  let h = "";
  const peca = (p, cls, svg) => `<i class="${cls}" style="--x:${p.x}px;--y:${p.y}px;--dx:${p.dx}px;--dy:${p.dy}px;--r:${p.rot}deg;--d:${p.delay}ms;--t:${p.dur}ms;--s:${p.tam}px">${svg}</i>`;
  if (tipo === "modo") {
    // o shunshin: o ninja cruza o cartão em corrida, com as linhas de velocidade e o corte de luz; ao chegar, o brilho no avatar
    h += `<div class="cg-raios">${particulas("raio", 7, 11).map(p => `<i style="--y:${p.y}%;--w:${p.tam}%;--d:${p.delay}ms;--t:${p.dur}ms"></i>`).join("")}</div>`;
    h += `<div class="cg-corte"><i></i></div>`;
    if (o.corpo) h += `<img class="cg-corpo" src="${esc(o.corpo)}" alt="">`;
    h += particulas("kira", 8, 7).map(p => peca(p, "kira", SVG_KIRA)).join("");
  } else if (tipo === "conta") {
    h += particulas("petala", 9, 23).map(p => peca(p, "petala", SVG_PETALA)).join("");
    h += particulas("kira", 5, 31).map(p => peca(p, "kira", SVG_KIRA)).join("");
  } else if (tipo === "ok") {
    h += `<div class="cg-anel"></div>` + particulas("kira", 10, 5).map(p => peca(p, "kira", SVG_KIRA)).join("");
  } else if (tipo === "lento") {
    h += `<div class="cg-anel am"></div>`;
  }
  cam.innerHTML = h;
  (win && win.setTimeout ? win.setTimeout : setTimeout)(fim, FX_MS[tipo] + 120);
  return true;
}

root.ContaGlass = {TXC, modelo, html, folha, folhaEmail, emailEstado, emailErro, emailOpcoes, pareceEmail, fx, reduzido, particulas, FX_MS,
  _puro: {esc, nivel, curto, contaCurta, segundos, alvo, TXC}};
if (typeof module !== "undefined" && module.exports) module.exports = root.ContaGlass;
})(typeof window !== "undefined" ? window : globalThis);
