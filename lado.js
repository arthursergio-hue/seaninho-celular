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
//     {v: 1, estado: "sem_login" | "desligado" | "sem_central" | "pronto" | "fora", ninjas: N, nao_lidas: N, ok: bool,
//      ligar?: "ligando" | "erro" | "parado", porque?: "perfil" | "servidor" | "central" | "outro"}
// Sem nenhum PC com o bloco (o agente ou o Konoha de antes), a chave não aparece e nada muda na página.
//
// (30/12, «Pode ligar sozinho») O Konoha do PC (a instância Pessoal, a 8797) liga sozinho o Herdr pessoal e a central
// pessoal (o lado_liga.py de lá; o §9 do docs/LADO-PESSOAL.md). A vista mostra os mesmos títulos do cartão do PC:
// «Ligando o Pessoal…» (só com o «ligar» ligando: o PC está ligando de verdade), «Falta o login da conta pessoal» e «Não
// deu para ligar: <porquê>» (só com o «ligar» erro ou parado; o porquê é um CÓDIGO do PC que vira frase fixa aqui: nenhum
// texto do Pessoal chega ao celular). O celular não liga nada: o «Tentar de novo» fica só no Konoha do PC. Os campos
// «ligar» e «porque» são opcionais no v1: o agente e a página de antes os descartam.
// (30/12, a revisão da central) Sem o «ligar», o «desligado» e o «sem_central» NÃO prometem que o PC está ligando (o
// Konoha de antes, o agente de antes, o Ligador quieto ou pronto com o Herdr pessoal caído depois): a vista diz o que não
// está no ar e pede para abrir o lado Pessoal do Konoha no PC. Hoje o Ligador do PC só anda na subida e com a página do
// lado Pessoal aberta: o «tenta de novo» do erro diz isso, sem prometer o que só vale com a página aberta.
//
// (31/12, «Faça funcionar aqui tbm.», o Arthur do celular às 11h38) A conversa Pessoal vem ao celular, cifrada de ponta a
// ponta (o pessoal_chat.js; o CONTRATO-PESSOAL-CELULAR.md da central): no lugar do «Abra no PC», o #ladoChat com o
// código (sem a chave neste aparelho) ou a conversa e a caixa (com ela). Este arquivo só dá o lugar, a fase do lado (o
// aviso «não está no ar») e a vista à frente (o pes_ler só anda com ela); sem o pessoal_chat.js (a casca velha), o «Abra
// no PC» de antes com a frase de atualizar.
// (31/12, 13h46, «Melhor fazer o chat como se fosse o do Hokage.») Com o pessoal_chat.js, o #ladoPessoal deixa de ser o
// cartão violeta e vira a tela cheia da conversa (a classe lado-tela; o #ladoChat saiu): o pessoal_chat.js a monta com as
// classes do chat do Hokage, e este arquivo só dá a seção, a fase e a vista à frente.
// Travas: todo texto por textContent (o bloco só tem números e códigos, mas o código desconhecido vira «desligado», e o
// porquê desconhecido «outro», antes de virar frase); nada sai daqui (a chave só troca a vista); a escolha não fica guardada (a página abre sempre na Seazone).
// A vista esconde só a página da Seazone (o #app, o #nav e o #parear: lado.css); o que abre por cima continua por cima, e
// o aviso tocado (abrirPeloAviso), o popup do que vence (o aoAbrir do popup_prazo) e o ⚙ e os PCs do cabeçalho voltam à
// Seazone antes de abrir (Lado.voltar; 29/12, o bloqueante da revisão).
// Rodar os testes (da pasta celular): node --test test_lado.cjs ; a página: test_web_lado.py.
(function (raiz) {
  "use strict";

  const ESTADOS = ["sem_login", "desligado", "sem_central", "pronto", "fora"];   // o lado.ESTADOS_CELULAR do PC
  // (30/12) o Ligador do PC (as fases do lado_liga.py que importam aqui) e o porquê em código (nunca o texto do PC)
  const LIGAR = ["ligando", "erro", "parado"];
  const PORQUES = {
    perfil: "o perfil pessoal tem um problema",
    servidor: "o servidor do Herdr pessoal não subiu",
    central: "a central pessoal não abriu",
    outro: "veja o motivo no Konoha do PC",
  };
  // os títulos do cartão: os do lado.py do PC (TITULO_LIGANDO, TITULO_LOGIN, TITULO_NAO_DEU); o «fora», o «pronto» e os
  // dois da «falta» (o que não está no ar, sem o PC ligando: 30/12, a revisão) são só do celular (o lado Pessoal do Konoha
  // não respondeu; ligado, o PC mostra o chat)
  const TITULOS = {
    ligando: "Ligando o Pessoal…",
    login: "Falta o login da conta pessoal",
    nao_deu: "Não deu para ligar",
    pronto: "Pronto",
    fora: "O lado Pessoal não está aberto no Konoha",
    falta: "O Herdr pessoal não está no ar",
    falta_central: "A central pessoal não está aberta",
  };
  // o que fazer, em palavras, sempre no PC (o Konoha de lá mostra a linha de colar do login e o «Tentar de novo»; aqui
  // nunca vai comando nem botão que liga). (30/12, a revisão) Só o «ligando» diz «não precisa fazer nada» (o PC está
  // ligando agora); o erro diz que o PC tenta de novo com o lado Pessoal aberto (o Ligador de hoje não anda sozinho com
  // a página fechada); a «falta» pede para abrir o lado Pessoal, que liga o que falta
  const FAZER = {
    ligando: "O PC liga sozinho o Herdr pessoal e a central pessoal. Não precisa fazer nada.",
    login: "No PC, abra o lado Pessoal do Konoha: ele mostra a linha do login para colar. Com o login feito, o PC liga o " +
           "Pessoal sozinho.",
    erro: "O PC tenta de novo enquanto o lado Pessoal do Konoha estiver aberto. Para tentar agora, toque em «Tentar de " +
          "novo» no lado Pessoal do Konoha.",
    parado: "O PC parou depois de 3 tentativas seguidas. No PC, toque em «Tentar de novo» no lado Pessoal do Konoha.",
    pronto: "A central pessoal está no ar.",
    fora: "No PC, toque em «Pessoal» na chave do Konoha: ele liga o resto sozinho.",
    falta: "No PC, abra o lado Pessoal do Konoha: com ele aberto, o PC liga o que falta.",
  };
  const ABRA = "Abra no PC";
  const SEM_LEITURA = "sem leitura nova do Konoha do PC: o estado de agora não dá para saber daqui";
  const TETO = 999;

  function inteiro(v) {
    if (typeof v !== "number" || !isFinite(v) || v <= 0) return 0;
    return v >= TETO ? TETO : Math.floor(v);
  }

  // o bloco de um PC, conferido (o mesmo do pessoal_celular.limpar), ou null. (30/12) O «ligar» só vale fora do login e
  // do «fora»; o «porque» só com o erro ou o parado (código desconhecido: «outro»)
  function bloco(b) {
    if (!b || typeof b !== "object" || Array.isArray(b) || b.v !== 1) return null;
    if (typeof b.estado !== "string" || ESTADOS.indexOf(b.estado) < 0) return null;
    const sem = b.estado === "desligado" || b.estado === "fora";
    const out = {estado: b.estado, ninjas: sem ? 0 : inteiro(b.ninjas), nao_lidas: inteiro(b.nao_lidas), ok: b.ok !== false};
    if (typeof b.ligar === "string" && LIGAR.indexOf(b.ligar) >= 0 && b.estado !== "sem_login" && b.estado !== "fora") {
      out.ligar = b.ligar;
      if (b.ligar !== "ligando")
        out.porque = typeof b.porque === "string" && Object.prototype.hasOwnProperty.call(PORQUES, b.porque) ? b.porque : "outro";
    }
    return out;
  }

  // (30/12) a fase do cartão, a mesma ordem do lado.py do PC: o login antes de tudo; o erro do Ligador; o PC ligando (só
  // com o «ligar» ligando, também com o «pronto»: o servidor no ar e o central.json de antes dão «pronto» enquanto a
  // central ainda abre, e o PC mostra «Ligando o Pessoal…» nesses minutos; 30/12, a revisão); o pronto; o «fora»; sem o
  // «ligar», o «desligado» e o «sem_central» são a «falta» (nada diz que o PC está ligando)
  function fase(j) {
    const e = j && ESTADOS.indexOf(j.estado) >= 0 ? j.estado : "desligado";
    if (e === "sem_login") return "login";
    if (e === "fora") return "fora";
    if (j.ligar === "erro" || j.ligar === "parado") return "nao_deu";
    if (j.ligar === "ligando") return "ligando";
    if (e === "pronto") return "pronto";
    return "falta";
  }

  // o bloco que vale entre os PCs: o do PC ligado; entre os ligados, o «fora» sempre por último (o lado Pessoal nem
  // respondeu), e o de estado útil (nem «fora» nem «desligado», ou com o «ligar» do PC) antes do fresco; depois o 1º com
  // bloco. null: nenhum. (29/12, a reconferência da central) À noite, com os dois PCs ligados, o «fora» do Suna (sem o lado
  // Pessoal) escondia o WIN «pronto» ou «sem_login» e o selo ficava vazio. (30/12, a revisão) O «desligado» com o «Não deu
  // para ligar» do WIN empatava com o «fora» do Suna, e a ordem dos PCs decidia.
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
    const util = x => (x.b.estado !== "fora" && x.b.estado !== "desligado") || !!x.b.ligar;
    const nota = x => (x.on ? 8 : 0) + (x.b.estado !== "fora" ? 4 : 0) + (util(x) ? 2 : 0) + (x.b.ok ? 1 : 0);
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
    const f = fase(j);
    const porque = f === "nao_deu" ? (PORQUES[j.porque] || PORQUES.outro) : "";
    return {
      estado,
      fase: f,
      titulo: f === "nao_deu" ? `${TITULOS.nao_deu}: ${porque}` :
              f === "falta" && estado === "sem_central" ? TITULOS.falta_central : TITULOS[f],
      fazer: f === "nao_deu" ? FAZER[j.ligar === "parado" ? "parado" : "erro"] : FAZER[f],
      ninjas: inteiro(j.ninjas),
      nao_lidas: inteiro(j.nao_lidas),
      rotNinjas: inteiro(j.ninjas) === 1 ? "ninja" : "ninjas",
      rotNaoLidas: inteiro(j.nao_lidas) === 1 ? "não lida" : "não lidas",
      selo: selo(j.nao_lidas),
      velho: j.ok === false,
      nota: j.ok === false ? SEM_LEITURA : "",
      abra: ABRA,
      privado: "Esta página ainda não tem a conversa pessoal: feche e abra o app para atualizar.",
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

    // (31/12, 13h46, o Arthur do celular: «Melhor fazer o chat como se fosse o do Hokage.») Com o pessoal_chat.js, a vista
    // É a conversa em tela cheia, com o desenho do chat do Hokage (o #detalhe: o cabeçalho com o rosto, os balões e a barra
    // de escrever embaixo); quem monta é o pessoal_chat.js, e os números e o «o que fazer» vão para a linha do cabeçalho e
    // para os avisos da conversa. Sem ele (a casca troca um arquivo por vez), o cartão de antes com o «Abra no PC»
    const v = el(d, "section", raiz.PessoalChat ? "lado-tela" : "lado-vista");
    v.id = "ladoPessoal";
    v.hidden = true;
    if (raiz.PessoalChat) {
      v.setAttribute("aria-label", "Conversa pessoal");
      bar.insertAdjacentElement("afterend", v);
      return ligarCliques(d, bar);
    }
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
    return ligarCliques(d, bar);
  }

  // a chave, o «‹» e o «Voltar à Seazone» da vista (todo [data-lado]) trocam o lado; o ⚙ e os PCs do cabeçalho voltam
  function ligarCliques(d, bar) {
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
    // (31/12) o pes_ler só com a vista Pessoal à frente (o pessoal_chat.js confere também a página visível)
    if (raiz.PessoalChat && typeof raiz.PessoalChat.vista === "function") raiz.PessoalChat.vista(lado === "pessoal");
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
      v.dataset.fase = m.fase;
      v.dataset.velho = m.velho ? "1" : "0";
      // (31/12, 13h46) a tela cheia da conversa: o pessoal_chat.js pinta tudo (o título, o estado e o «o que fazer»)
      if (v.classList.contains("lado-tela")) {
        if (raiz.PessoalChat && typeof raiz.PessoalChat.pintar === "function") raiz.PessoalChat.pintar(v, m);
      } else {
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
        const priv = v.querySelector(".lado-priv");
        if (priv) priv.textContent = m.privado;
      }
    }
    aplicar(d);
  }

  const api = {ESTADOS, LIGAR, PORQUES, TITULOS, FAZER, ABRA, bloco, fase, juntar, selo, modelo, montar, pintar, trocar,
               voltar, lado: () => lado};
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (raiz && typeof raiz === "object") raiz.Lado = api;
})(typeof window !== "undefined" ? window : globalThis);
