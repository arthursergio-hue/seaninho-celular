// A chave «Seazone | Pessoal» no topo da página do celular (lado.js, 29/12/2026; a fase 0 do lado Pessoal; o contrato é o
// docs/LADO-PESSOAL.md do konoha-local, que vale sobre este arquivo).
//
// O pedido do Arthur (29/12, 14h3x, no painel do Konoha): «uma forma de eu ver a sessao aqui no painel, para trabahar
// indeppendente nela aqui [...] par a nao misturar as coisas». O Konoha do PC ganhou a chave «Seazone | Pessoal» na pílula
// (o web/lado.js de lá); pela regra «Monitor e celular compatíveis», a mesma chave fica aqui, logo abaixo do cabeçalho.
// «Não crie, copie»: o controle segmentado da pílula do Konoha (dois botões lado a lado, o escolhido cheio; o Pessoal em
// violeta com 🔒 e o rótulo «Pessoal», nunca só a cor, porque roxo já quer dizer proxy no vidro da conta) e o selo de não
// lidas do rodapé daqui (o número no círculo, «99+» acima de 99).
//
// Fase 0: o lado Pessoal só em número (o estado, as ninjas e as não lidas) com «abra no PC». A conversa pessoal NÃO vem ao
// celular nesta fase: o bloco do PC (hoje.painel.pessoal, pelo pessoal_celular.py do agente) só traz
//     {v: 1, estado: "sem_login" | "desligado" | "sem_central" | "pronto" | "fora", ninjas: N, nao_lidas: N, ok: bool}
// Sem nenhum PC com o bloco (o agente ou o Konoha de antes), a chave não aparece e nada muda na página.
//
// Travas: todo texto por textContent (o bloco só tem números e um código, mas o código desconhecido vira «desligado» antes
// de virar frase); nada sai daqui (a chave só troca a vista); a escolha não fica guardada (a página abre sempre na Seazone).
// A vista esconde só a página da Seazone (o #app, o #nav e o #parear: lado.css); o que abre por cima continua por cima, e
// o aviso tocado (abrirPeloAviso), o popup do que vence (o aoAbrir do popup_prazo) e o ⚙ e os PCs do cabeçalho voltam à
// Seazone antes de abrir (Lado.voltar; 29/12, o bloqueante da revisão).
// Rodar os testes (da pasta celular): node --test test_lado.cjs ; a página: test_web_lado.py.
(function (raiz) {
  "use strict";

  const ESTADOS = ["sem_login", "desligado", "sem_central", "pronto", "fora"];   // o lado.ESTADOS_CELULAR do PC
  // as frases do estado: as do lado.FRASES do PC (o «fora» é só do celular: o lado Pessoal do Konoha não respondeu)
  const FRASES = {
    sem_login: "falta o login",
    desligado: "Pessoal desligado",
    sem_central: "ainda não abriu a central pessoal",
    pronto: "pronto",
    fora: "o lado Pessoal não está aberto no Konoha",
  };
  // o que fazer, em palavras, sempre no PC (o Konoha de lá mostra a linha de colar do login; aqui nunca vai comando)
  const FAZER = {
    sem_login: "No PC, abra o lado Pessoal do Konoha: ele mostra a linha do login para colar.",
    desligado: "No PC, abra o atalho «Claude pessoal»: ele sobe o Herdr pessoal.",
    sem_central: "No PC, abra a central pessoal pelo atalho «Claude pessoal».",
    pronto: "A conversa pessoal fica só no PC.",
    fora: "No PC, toque em «Pessoal» na chave do Konoha.",
  };
  const ABRA = "Abra no PC";
  const SEM_LEITURA = "sem leitura nova do Konoha do PC: o estado de agora não dá para saber daqui";
  const TETO = 999;

  function inteiro(v) {
    if (typeof v !== "number" || !isFinite(v) || v <= 0) return 0;
    return v >= TETO ? TETO : Math.floor(v);
  }

  // o bloco de um PC, conferido (o mesmo do pessoal_celular.limpar), ou null
  function bloco(b) {
    if (!b || typeof b !== "object" || Array.isArray(b) || b.v !== 1) return null;
    if (typeof b.estado !== "string" || ESTADOS.indexOf(b.estado) < 0) return null;
    const sem = b.estado === "desligado" || b.estado === "fora";
    return {estado: b.estado, ninjas: sem ? 0 : inteiro(b.ninjas), nao_lidas: inteiro(b.nao_lidas), ok: b.ok !== false};
  }

  // o bloco que vale entre os PCs: o do PC ligado; entre os ligados, o de estado útil (nem «fora» nem «desligado») antes do
  // fresco; depois o 1º com bloco. null: nenhum. (29/12, a reconferência da central) À noite, com os dois PCs ligados, o
  // «fora» do Suna (sem o lado Pessoal) escondia o WIN «pronto» ou «sem_login» e o selo ficava vazio.
  // ctx: {painel: p => hoje.painel do PC, online: p => bool}
  function juntar(lista, ctx) {
    const c = ctx || {};
    const com = [];
    for (const p of Array.isArray(lista) ? lista : []) {
      let pain = null;
      try { pain = c.painel ? c.painel(p) : (p && p.hoje && p.hoje.painel); } catch (e) { pain = null; }
      const b = bloco(pain && pain.pessoal);
      if (!b) continue;
      let on = false;
      try { on = c.online ? !!c.online(p) : true; } catch (e) { on = false; }
      com.push({b, on, pc: p && typeof p.pc === "string" ? p.pc : ""});
    }
    if (!com.length) return null;
    const util = x => x.b.estado !== "fora" && x.b.estado !== "desligado";
    const nota = x => (x.on ? 4 : 0) + (util(x) ? 2 : 0) + (x.b.ok ? 1 : 0);
    com.sort((a, z) => nota(z) - nota(a));
    const e = com[0];
    return Object.assign({}, e.b, {pc: e.pc, ok: e.b.ok && e.on});
  }

  function selo(n) {
    const k = inteiro(n);
    return k <= 0 ? "" : k > 99 ? "99+" : String(k);
  }

  // o que a vista do Pessoal mostra (puro: os testes leem)
  function modelo(j) {
    if (!j) return null;
    const estado = ESTADOS.indexOf(j.estado) >= 0 ? j.estado : "desligado";
    const frase = FRASES[estado];
    return {
      estado,
      titulo: frase.charAt(0).toUpperCase() + frase.slice(1),
      fazer: FAZER[estado],
      ninjas: inteiro(j.ninjas),
      nao_lidas: inteiro(j.nao_lidas),
      rotNinjas: inteiro(j.ninjas) === 1 ? "ninja" : "ninjas",
      rotNaoLidas: inteiro(j.nao_lidas) === 1 ? "não lida" : "não lidas",
      selo: selo(j.nao_lidas),
      velho: j.ok === false,
      nota: j.ok === false ? SEM_LEITURA : "",
      abra: ABRA,
      privado: "A conversa pessoal não vem ao celular: só estes números.",
    };
  }

  // ---- o DOM (só no navegador) ----------------------------------------------------------------------------------------
  let lado = "seazone";
  let ultimo = null;

  function el(doc, tag, cls, texto) {
    const e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (texto != null) e.textContent = texto;
    return e;
  }

  function montar(doc) {
    const d = doc || raiz.document;
    if (!d || d.getElementById("ladoBar")) return d && d.getElementById("ladoBar");
    const cab = d.querySelector("body > header");
    if (!cab) return null;
    const bar = el(d, "div", "lado-bar");
    bar.id = "ladoBar";
    bar.hidden = true;
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "Lado do painel");
    const bS = el(d, "button", "lado-op lado-sz");
    bS.type = "button"; bS.dataset.lado = "seazone"; bS.textContent = "Seazone";
    const bP = el(d, "button", "lado-op lado-pes");
    bP.type = "button"; bP.dataset.lado = "pessoal";
    bP.appendChild(el(d, "span", "lado-cad", "🔒"));
    bP.appendChild(el(d, "span", "lado-rot", "Pessoal"));
    const s = el(d, "span", "lado-selo");
    s.hidden = true;
    bP.appendChild(s);
    bar.appendChild(bS); bar.appendChild(bP);
    cab.insertAdjacentElement("afterend", bar);

    const v = el(d, "section", "lado-vista");
    v.id = "ladoPessoal";
    v.hidden = true;
    v.setAttribute("aria-live", "polite");
    v.appendChild(el(d, "div", "lado-marca", "🔒 Pessoal"));
    v.appendChild(el(d, "h2", "lado-titulo"));
    const nums = el(d, "div", "lado-nums");
    for (const k of ["ninjas", "nao_lidas"]) {
      const t = el(d, "div", "lado-num");
      t.dataset.k = k;
      t.appendChild(el(d, "b", "lado-n"));
      t.appendChild(el(d, "span", "lado-nr"));
      nums.appendChild(t);
    }
    v.appendChild(nums);
    v.appendChild(el(d, "p", "lado-fazer"));
    const nota = el(d, "p", "lado-nota");
    nota.hidden = true;
    v.appendChild(nota);
    v.appendChild(el(d, "p", "lado-abra", ABRA));
    v.appendChild(el(d, "p", "lado-priv"));
    const volta = el(d, "button", "lado-volta", "Voltar à Seazone");
    volta.type = "button"; volta.dataset.lado = "seazone";
    v.appendChild(volta);
    bar.insertAdjacentElement("afterend", v);

    d.addEventListener("click", ev => {
      const t = ev.target && ev.target.closest ? ev.target : null;
      const b = t && t.closest("#ladoBar [data-lado], #ladoPessoal [data-lado]");
      if (b) return trocar(b.dataset.lado, d);
      // o ⚙ e as pílulas dos PCs do cabeçalho abrem coisas da Seazone (o Ajustes fica dentro do #app): a vista volta à
      // Seazone (este ouvinte é do documento, então o do botão já rodou)
      if (lado === "pessoal" && t && t.closest("body > header button")) voltar(d);
    });
    return bar;
  }

  // o que é da Seazone vai abrir (o aviso tocado, o popup do que vence, o ⚙): a vista do Pessoal sai. true: estava nela
  function voltar(doc) {
    if (lado !== "pessoal") return false;
    trocar("seazone", doc);
    return true;
  }

  function trocar(novo, doc) {
    const d = doc || raiz.document;
    lado = novo === "pessoal" && ultimo ? "pessoal" : "seazone";
    aplicar(d);
    if (lado === "pessoal" && raiz.scrollTo) { try { raiz.scrollTo(0, 0); } catch (e) { /* nada */ } }
  }

  function aplicar(doc) {
    const d = doc || raiz.document;
    if (!d) return;
    const bar = d.getElementById("ladoBar"), v = d.getElementById("ladoPessoal");
    if (!bar || !v) return;
    if (!ultimo) lado = "seazone";
    bar.hidden = !ultimo;
    if (lado === "pessoal") d.documentElement.dataset.lado = "pessoal";
    else delete d.documentElement.dataset.lado;
    for (const b of bar.querySelectorAll(".lado-op")) {
      const sim = b.dataset.lado === lado;
      b.setAttribute("aria-pressed", sim ? "true" : "false");
      b.classList.toggle("on", sim);
    }
    v.hidden = lado !== "pessoal";
  }

  // pinta a chave e a vista com o juntar() de agora (null: a chave some e a página fica na Seazone)
  function pintar(j, doc) {
    const d = doc || raiz.document;
    if (!d) return;
    montar(d);
    const m = modelo(j);
    ultimo = m;
    const bar = d.getElementById("ladoBar"), v = d.getElementById("ladoPessoal");
    if (bar && v && m) {
      const s = bar.querySelector(".lado-selo");
      s.textContent = m.selo;
      s.hidden = !m.selo;
      const bP = bar.querySelector(".lado-pes");
      bP.setAttribute("aria-label", "Pessoal" + (m.selo ? `, ${m.nao_lidas} ${m.rotNaoLidas}` : ""));
      v.dataset.estado = m.estado;
      v.dataset.velho = m.velho ? "1" : "0";
      v.querySelector(".lado-titulo").textContent = m.titulo;
      const nN = v.querySelector('[data-k="ninjas"]'), nL = v.querySelector('[data-k="nao_lidas"]');
      nN.querySelector(".lado-n").textContent = String(m.ninjas);
      nN.querySelector(".lado-nr").textContent = m.rotNinjas;
      nL.querySelector(".lado-n").textContent = String(m.nao_lidas);
      nL.querySelector(".lado-nr").textContent = m.rotNaoLidas;
      v.querySelector(".lado-fazer").textContent = m.fazer;
      const nota = v.querySelector(".lado-nota");
      nota.textContent = m.nota;
      nota.hidden = !m.nota;
      v.querySelector(".lado-priv").textContent = m.privado;
    }
    aplicar(d);
  }

  const api = {ESTADOS, FRASES, FAZER, ABRA, bloco, juntar, selo, modelo, montar, pintar, trocar, voltar,
               lado: () => lado};
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (raiz && typeof raiz === "object") raiz.Lado = api;
})(typeof window !== "undefined" ? window : globalThis);
