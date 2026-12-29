// Seaninho no celular: o Início organizável (entrega 5 do Monitor no celular, 13/11/2026). Cada bloco do Início ganha
// o ▾ (recolher: fica só o cabeçalho, com um resumo) e o ✕ (esconder); o "👁 Mostrar", no alto, abre a folha "Mostrar
// na tela", com uma caixa por bloco. O "espaço" (o que está escondido e o que está recolhido) fica no aparelho e na
// conta (cel_preferencia "espaco", banco-espaco.sql), para voltar igual em qualquer aparelho: entre os dois, vale o mais
// novo pelo "t" (a hora do banco, a mesma em todos os aparelhos).
//
// O que nunca some: o "Esperando você" (recolhe, mas não esconde: a folha mostra a caixa travada) e os erros de conexão.
// Um bloco com erro dentro (o "Sem internet" do Início, que mora no #p-sessoes, e o "Não deu: sem internet" do AI Rats)
// aparece aberto mesmo escondido ou recolhido. O aviso "⚠ Sem conexão" do alto não é bloco: fica.
// Quem leva a um bloco escondido ou recolhido (o Slack do Esperando você e a nota da lista de Sessões levam ao Para
// você; a notificação do Para você também) o mostra até você sair do Início, sem mudar o que está salvo.
//
// A página só liga (Espaco.ligar no index.html): o módulo vigia o #tabInicio (MutationObserver) e põe os controles
// depois de cada desenho, sem mudar as funções dos blocos; os controles entram numa linha própria em volta do cabeçalho
// (em quatro blocos o título fica dentro de um <button class="bloco-cab">, e botão dentro de botão não vale). O que é
// puro (o estado, a escolha entre o aparelho e a conta, a folha) é testado no Node (test_espaco.cjs); a tela, no
// Chromium (test_web_espaco.py).
//
// 29/12 (o Arthur, no painel da direita do Konoha: «põe o copiloto em primeiro aqui. pode ate dexar como arratar para eu
// ajustar a ordem como eu queira.»; a regra Monitor e celular compatíveis): a ORDEM dos blocos entra no mesmo estado
// ("ordem", a lista das chaves na ordem escolhida; vazia = a ordem padrão do inicio_orq.js), com a mesma regra do mais
// novo pelo "t" entre o aparelho e a conta e sem banco novo (o cel_preferencia aceita qualquer objeto na lista de um item,
// até 20 KB: o campo novo cabe sem SQL; o aparelho com a página de antes lê e ignora o campo). Os FIXOS ficam no alto e
// não se movem. Como se move, copiado do arrastar das seções da lista de ninjas desta página (16/11, já no iPhone dele) e
// dos cards do Trello no celular, com a alça «⠿» à vista como a da lateral do Konoha: segurar ~350 ms no cabeçalho pega o
// bloco (vibração curta), o Início fica só com os cabeçalhos, a cópia do cabeçalho segue o dedo, os outros abrem espaço
// deslizando e o buraco tracejado marca onde ele vai cair, a tela rola sozinha perto da borda e soltar grava; o toque
// rápido no cabeçalho faz o de sempre e a rolagem da tela nunca vira arrasto. Pelo teclado e pelo leitor de tela: a folha
// "Mostrar na tela" lista os blocos na ordem da tela, cada um com «subir» e «descer», e no fim o «Voltar à ordem padrão»
// (com o Desfazer de 5 s do aviso de sempre). Sem animação com prefers-reduced-motion.
//
// 29/12, os consertos dos céticos:
// - a ORDEM tem a hora dela ("ordem_t"): o aparelho com a casca de antes (v69) lê o estado e o regrava SEM a ordem (com um
//   "t" igual ou mais novo); sem a hora própria, essa gravação apagava a ordem escolhida para todos. Agora a ordem que vale é
//   a de "ordem_t" mais novo, à parte do resto (o que se mostra e o que se recolhe seguem o "t"): o estado sem a chave
//   "ordem" (a casca de antes) nunca apaga a ordem que o aparelho tem, e o aparelho a devolve à conta. A volta à ordem
//   padrão (a lista vazia) leva a hora dela e vale.
// - a folha e o arrastar contam só os blocos que aparecem agora (os que têm o que mostrar): o ↑/↓ troca com o vizinho À VISTA
//   (cada toque muda o Início), o leitor diz «2º de 12» entre eles, e os que estão sem nada ficam à parte, embaixo, sem setas
//   («Sem nada agora»; o AI Rats, descontinuado, e as Decisões, que saíram do Início com a Batelada, nem isso).
// - segurar e soltar sem mexer não grava nada; solto no fim, o bloco fica logo depois do último à vista (não depois dos que
//   estão sem nada).
// - o touchmove que segura a rolagem fica no Início (o #tabInicio), não no documento inteiro: a rolagem do chat e das outras
//   telas não espera o JavaScript.
// - a alça «⠿» fica no respiro esquerdo do cartão, fora da linha do título (a 320 px ela cortava os títulos); o link da
//   direita encolhe com reticências (só depois do título: o flex-shrink quase zero) e nunca passa por cima do ✕.
// - o «Desfazer» do «Voltar à ordem padrão» fica no lugar do próprio botão (8 s), embaixo do polegar, e não no alto da tela.
(function (raiz) {
"use strict";

const VERSAO = 1;
const FIXOS = ["esperando", "okchrome"];     // recolhe, mas nunca esconde (o OK do Chrome é urgente: pro-106)
const JUNTOS = {dcfim: "decisoes"};          // a última decisão respondida (embaixo, sem lote esperando) é das Decisões
const ROTULOS = {
  decisoes: "🗳 Decisões", batelada: "🍃 Batelada", airats: "📣 AI Rats", esperando: "🔔 Esperando você", frentes: "🧭 Frentes de trabalho",
  sessoes: "💬 Ninjas", paravoce: "🎼 Para você", revisoes: "✓ Revisões", entregas: "📦 Entregas",
  pedidos: "📝 Meus pedidos", contasia: "🔀 Contas e IA", computadores: "💻 Computadores", metricas: "📈 Hoje no Claude",
  resumos: "📋 As outras abas",
  chrome: "🌐 Seaninho no Chrome",   // o trem 0.9.0.18: o grupo da entrega 6 (chrome.js) também na folha "Mostrar na tela"
  cartoes: "🗂 Cartões do dia",      // 16/11 (PR #34): o bloco do cartoes-dia.js, com nome no ▾, no ✕ e na folha
  okchrome: "🔐 OK do Chrome",       // pro-106: o bloco do ok_chrome.js (o OK do Seaninho no Chrome pelo celular)
  tarefas: "⏱ Tarefas rodando",      // 07/12: o card do tarefas.js (o mesmo da Orquestradora do PC), no lugar do Andamento
  foco: "🎯 Foco",                   // 08/12: o painel do foco.js (o mesmo da Orquestradora do PC), no alto das sessões;
                                     // 11/12: sem o «· 4 imagens» (só o telhado são 8; o título do painel vem do manifesto)
  memoria: "🧠 Memória",             // 16/12: o painel do memoria.js (a memória do PC e o ✕ de fechar), como o Memória da Orquestradora do PC
  copiloto: "📅 Copiloto",           // 08/12: o card do copiloto_agenda.js (as próximas reuniões, como o Copiloto do PC)
  custos: "💰 Custos",               // 29/12: o cartão do custos.js (a chave do IA Hub, o escrivão, a central na reserva e a VPS, como o Custos do PC)
};
const NOME = /^[a-z0-9_-]{1,30}$/;
const MAX = 40;                              // nomes por lista (o banco aceita até 20 KB e a lista da conta tem 1 item)
const CHAVE_LOCAL = "seaninho.espaco";
const ESPERA_SALVAR_MS = 700;                // vários toques seguidos viram uma gravação só
const ESPERA_REDE_MS = [30e3, 60e3, 120e3, 300e3];   // sem internet: tenta de novo sozinho
// O que conta como erro dentro de um bloco (o bloco aparece aberto): o "Sem internet" e o "Nenhum PC" do Início (.empty)
// e os erros com .err (o "Não deu: sem internet…" do AI Rats, o .status.err). O .alerta não entra: no Para você ele também
// marca o aviso comum ("a sessão não está aberta: a resposta vai ao maestro"), e o bloco escondido voltaria toda hora.
const ERRO = ".empty, .err";
// Os controles e o resumo ficam fora do que se esconde ao recolher
const CAB = "esp-cab";
// 29/12: o arrastar (os números do arrastar das seções da lista de ninjas, index.html: o TOQUE_LONGO_MS, os 8 px e a borda)
const SEGURAR_MS = 350;                      // segurar o cabeçalho este tempo pega o bloco
const TOLERA_PX = 8;                         // o dedo que anda mais que isto antes do tempo está rolando a tela
const BORDA_PX = 72;                         // perto da borda de cima ou de baixo, a tela rola sozinha
const ENGOLIR_MS = 500;                      // o clique que vem depois de soltar não abre nem recolhe o bloco
const DESFAZER_MS = 8000;                    // o «Desfazer» do «Voltar à ordem padrão», no lugar do botão (o cético: 5 s longe era pouco)
// Os blocos que a folha não lista quando estão sem nada: o AI Rats (descontinuado em 26/11) e as Decisões (os lotes saíram do
// Início com a Batelada; o bloco só aparece com a última decisão respondida, e aí entra na lista como os outros)
const SEM_FOLHA_VAZIOS = ["airats", "decisoes", "batelada"];
let arrastandoAgora = false;                 // um bloco na mão: a página não redesenha o Início (Espaco.arrastando)

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));

// ---- o estado: {v, t, esconder: [...], recolher: [...], ordem: [...]} ---------------------------------------------------
// 29/12: a "ordem" é opcional e a versão do formato continua 1: o objeto de antes (sem ela) vale como a ordem padrão, e a
// página de antes lê o de agora sem estranhar (ignora o campo). Subir a versão não protegeria nada (ninguém a confere).
// 29/12 (o cético de regressão): e a "ordem_t", a hora da ordem (0 = nenhuma ordem conhecida: o estado da casca de antes, que
// regrava sem a ordem). Entre o aparelho e a conta, a ordem que vale é a de ordem_t mais novo (veja o escolher).
const vazio = () => ({v: VERSAO, t: 0, esconder: [], recolher: [], ordem: [], ordem_t: 0});
function limparLista(v) {
  const fora = [];
  for (const x of Array.isArray(v) ? v : []) {
    const n = typeof x === "string" ? x : "";
    if (NOME.test(n) && !fora.includes(n)) fora.push(n);
    if (fora.length >= MAX) break;
  }
  return fora;
}
const chaveDe = b => JUNTOS[b] || b;
const fixo = b => FIXOS.includes(chaveDe(b));
// A forma da conta é uma lista com um objeto só ([{v, t, esconder, recolher}], a regra do cel_preferencia: lista); a do
// aparelho, o objeto. Qualquer outra coisa (o banco sem a SQL, um valor estragado) vira null: aí vale o que já se tem.
function normalizar(valor) {
  const o = Array.isArray(valor) ? valor[0] : valor;
  if (!o || typeof o !== "object" || Array.isArray(o)) return null;
  const n = Number(o.t), t = Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  const ordem = limparLista(limparLista(o.ordem).map(chaveDe)).filter(b => !fixo(b));
  // a hora da ordem: a gravada; a ordem gravada sem ela (a 1ª versão desta página, nunca publicada) vale pela hora do estado;
  // sem a chave "ordem" (a casca de antes), 0. Nunca depois do próprio "t".
  const ot = Number(o.ordem_t);
  let ordem_t = Number.isFinite(ot) && ot > 0 ? Math.floor(ot) : ordem.length ? t : 0;
  if (ordem_t > t) ordem_t = t;
  return {v: VERSAO, t, esconder: limparLista(o.esconder).filter(b => !fixo(b)), recolher: limparLista(o.recolher), ordem, ordem_t};
}
// A casca nova sempre grava a chave "ordem" (vazia = a ordem padrão) e a hora dela
const paraConta = e => [{v: VERSAO, t: e.t, esconder: e.esconder.slice(), recolher: e.recolher.slice(), ordem: (e.ordem || []).slice(),
                         ordem_t: Math.floor(Number(e.ordem_t) || 0)}];
const horaDaOrdem = e => Math.floor(Number(e && e.ordem_t) || 0);
// O mais novo pelo "t" vale para o que se mostra e o que se recolhe (no empate, o do aparelho: é o mesmo que foi para a
// conta); a ORDEM vale pela hora dela (ordem_t), à parte (no empate, a do mais novo). Assim a casca de antes, que regrava
// sem a ordem (ordem_t 0), nunca apaga a ordem escolhida, e a volta à ordem padrão (a lista vazia, com a hora) vale.
function escolher(local, conta) {
  if (!conta) return local || vazio();
  if (!local) return conta;
  const base = conta.t > local.t ? conta : local, outro = base === conta ? local : conta;
  if (horaDaOrdem(outro) <= horaDaOrdem(base)) return base;
  return {...base, ordem: (outro.ordem || []).slice(), ordem_t: horaDaOrdem(outro)};
}
// O aparelho tem o que a conta não tem: mais novo pelo "t" ou pela hora da ordem (a conta que a casca de antes regravou)
const maisNovo = (local, conta) => !!local && local.t > 0 && (!conta || local.t > conta.t || horaDaOrdem(local) > horaDaOrdem(conta));
const escondido = (e, b) => !fixo(b) && e.esconder.includes(chaveDe(b));
const recolhido = (e, b) => e.recolher.includes(chaveDe(b));
// O estado novo com o bloco posto ou tirado de "esconder" ou de "recolher", e a hora da mudança
function comBloco(e, campo, b, sim, t) {
  const k = chaveDe(b), lista = e[campo].filter(x => x !== k);
  if (sim && !(campo === "esconder" && fixo(k))) lista.push(k);
  return {...e, v: VERSAO, t: Math.max(Math.floor(Number(t) || 0), e.t + 1), [campo]: limparLista(lista)};
}
const mesmo = (a, b) => !!a && !!b && a.t === b.t && a.esconder.join() === b.esconder.join() && a.recolher.join() === b.recolher.join()
  && (a.ordem || []).join() === (b.ordem || []).join() && horaDaOrdem(a) === horaDaOrdem(b);

// ---- a ordem (29/12) ---------------------------------------------------------------------------------------------------
// As chaves do Início na ordem padrão (o dcfim vale pelas Decisões) e as que se movem (sem os FIXOS, que ficam no alto)
function chaves(blocos) {
  const fora = [];
  for (const b of Array.isArray(blocos) ? blocos : []) {
    const k = typeof b === "string" ? chaveDe(b) : "";
    if (NOME.test(k) && !fora.includes(k)) fora.push(k);
  }
  return fora;
}
const moveis = blocos => chaves(blocos).filter(k => !fixo(k));
// A ordem inteira: a guardada (com as chaves que esta página não conhece, que um aparelho com a página mais nova pode ter
// guardado: ficam onde estão, para não se perderem na próxima gravação) e cada bloco que falta nela no lugar padrão, logo
// depois do vizinho de cima na ordem padrão (sem ele, no começo). Assim um bloco novo de uma versão futura nasce ao lado de
// quem ele fica no padrão, onde quer que esse vizinho esteja.
function completa(blocos, ordem) {
  const padrao = moveis(blocos), fora = limparLista(limparLista(ordem).map(chaveDe)).filter(k => !fixo(k));
  padrao.forEach((k, i) => {
    if (fora.includes(k)) return;
    let j = i - 1;
    while (j >= 0 && !fora.includes(padrao[j])) j--;
    fora.splice(j < 0 ? 0 : fora.indexOf(padrao[j]) + 1, 0, k);
  });
  return fora;
}
// Só as chaves que esta página conhece, na ordem escolhida (a chave desconhecida é ignorada)
function ordenadas(blocos, ordem) {
  const padrao = moveis(blocos);
  return completa(blocos, ordem).filter(k => padrao.includes(k));
}
// Os blocos da tela (os ids do PAINEL_BLOCOS) na ordem: sem ordem guardada, a de sempre; com ela, os FIXOS no alto (na
// ordem padrão) e depois os outros na ordem escolhida (o dcfim e as Decisões juntos, na ordem padrão entre os dois)
function ordenar(blocos, ordem) {
  const lista = (Array.isArray(blocos) ? blocos : []).filter(b => typeof b === "string");
  if (!limparLista(ordem).length) return lista.slice();
  const fx = lista.filter(b => fixo(b));
  return fx.concat(...ordenadas(lista, ordem).map(k => lista.filter(b => chaveDe(b) === k && !fixo(b))));
}
// O estado novo com a ordem trocada (a lista inteira; vazia quando volta a ser a padrão) e a hora da mudança
function comOrdem(e, blocos, nova, t) {
  const padrao = moveis(blocos), conhecidas = nova.filter(k => padrao.includes(k));
  const ordem = conhecidas.join() === padrao.join() && conhecidas.length === nova.length ? [] : limparLista(nova);
  const t1 = Math.max(Math.floor(Number(t) || 0), e.t + 1);
  return {...e, v: VERSAO, t: t1, ordem, ordem_t: t1};
}
// Os blocos que aparecem agora (vivos: os que têm o que mostrar, uma lista ou um Set das chaves; sem ela, todos). O ↑/↓ e o
// lugar contam só eles: trocar com um bloco sem nada não mudaria nada à vista
const filtroVivos = vivos => {
  if (vivos === undefined || vivos === null) return () => true;
  const s = new Set([...(vivos instanceof Set ? vivos : Array.isArray(vivos) ? vivos : [])].map(chaveDe));
  return k => s.has(chaveDe(k));
};
// Subir (delta < 0) ou descer um bloco: troca de lugar com o vizinho À VISTA que esta página conhece (os sem nada e os
// desconhecidos do meio ficam onde estão). Sem mudança, o mesmo estado.
function moverUm(e, blocos, b, delta, t, vivos) {
  const k = chaveDe(b), padrao = moveis(blocos), passo = delta < 0 ? -1 : 1, vivo = filtroVivos(vivos);
  const vale = x => padrao.includes(x) && vivo(x);
  if (!vale(k)) return e;
  const lista = completa(blocos, e.ordem), i = lista.indexOf(k);
  let j = i + passo;
  while (j >= 0 && j < lista.length && !vale(lista[j])) j += passo;
  if (j < 0 || j >= lista.length) return e;
  [lista[i], lista[j]] = [lista[j], lista[i]];
  return comOrdem(e, blocos, lista, t);
}
// Pôr um bloco logo antes de outro (o arrastar); sem o de baixo, logo depois de "depois" (o último à vista acima de onde ele
// caiu); sem os dois, desconhecidos ou fixos: no fim. Sem mudança, o mesmo estado.
function moverPara(e, blocos, b, antes, t, depois) {
  const k = chaveDe(b), a = antes ? chaveDe(antes) : "", d = depois ? chaveDe(depois) : "", padrao = moveis(blocos);
  if (!padrao.includes(k) || k === a || k === d) return e;
  const velha = completa(blocos, e.ordem), lista = velha.filter(x => x !== k);
  const j = a && padrao.includes(a) ? lista.indexOf(a) : d && padrao.includes(d) ? lista.indexOf(d) + 1 : lista.length;
  lista.splice(j, 0, k);
  return lista.join() === velha.join() ? e : comOrdem(e, blocos, lista, t);
}
// A ordem padrão de novo (o resto do estado fica); a hora dela anda junto (a volta ao padrão vale entre os aparelhos)
const ordemPadrao = (e, t) => {
  const t1 = Math.max(Math.floor(Number(t) || 0), e.t + 1);
  return {...e, v: VERSAO, t: t1, ordem: [], ordem_t: t1};
};
// O lugar de um bloco entre os que se movem e aparecem agora: {n, de} (n começa em 1; 0 quando ele não se move ou está sem nada)
function lugarDe(blocos, ordem, b, vivos) {
  const l = ordenadas(blocos, ordem).filter(filtroVivos(vivos));
  return {n: l.indexOf(chaveDe(b)) + 1, de: l.length};
}

// Os itens da folha, na ordem dos blocos da tela (o dcfim vale pelas Decisões)
function itens(blocos, rotulos = {}) {
  const fora = [];
  for (const b of Array.isArray(blocos) ? blocos : []) {
    const k = chaveDe(b);
    if (!NOME.test(k) || fora.some(x => x.bloco === k)) continue;
    fora.push({bloco: k, rotulo: rotulos[k] || ROTULOS[k] || k.charAt(0).toUpperCase() + k.slice(1), fixo: fixo(k)});
  }
  return fora;
}

// O que a folha diz sobre onde o espaço ficou salvo
const NOTAS = {
  "": ["", "Vale em todos os seus aparelhos."],
  salvando: ["", "Salvando na sua conta…"],
  conta: ["ok", "✓ Salvo na sua conta: vale em todos os seus aparelhos."],
  // revisão do PR #36: em palavras, sem o nome do arquivo interno (o banco-espaco.sql)
  aparelho: ["aviso", "Falta uma atualização do banco; até lá, a ordem fica só neste aparelho."],
  rede: ["aviso", "Sem internet: salvo neste aparelho. Vai para a sua conta quando a rede voltar."],
  erro: ["aviso", "Não salvei na sua conta ({msg}). Ficou neste aparelho."],
};
function nota(situacao, msg = "") {
  const [tipo, texto] = NOTAS[situacao] || NOTAS[""];
  return {tipo, texto: texto.replace("{msg}", String(msg || "erro").slice(0, 120))};
}
// O tipo do erro da gravação: "aparelho" (o banco sem a SQL nova: "preferência desconhecida"; ou sem a v6: a função ou a
// coluna que não existe), "rede" (tenta de novo sozinho) ou "erro" (o resto, com a mensagem). Revisão do PR #36: antes,
// qualquer erro que citasse o cel_preferencia virava "falta o SQL" (e um erro de verdade da função ficava calado)
const SEM_FUNCAO = /PGRST202|PGRST204|42883|42703|Could not find the (function|column)|(function|column) \S+( \S+)? does not exist/i;
function tipoDoErro(e) {
  const m = String((e && e.message) || e || "");
  if (/preferência desconhecida|preferencia desconhecida/i.test(m)) return "aparelho";
  if ((e && (e.codigo === "PGRST202" || e.codigo === "PGRST204" || e.codigo === "42883" || e.codigo === "42703"))
      || SEM_FUNCAO.test(m)) return "aparelho";
  if ((e && e.rede) || /failed to fetch|network|load failed|demorou demais/i.test(m)) return "rede";
  return "erro";
}

// A folha "Mostrar na tela": uma linha por bloco, na ordem da tela (29/12), com a caixa de mostrar (o Esperando você
// travado) e o «subir» e o «descer» (o caminho do teclado e do leitor de tela para a ordem; os FIXOS não se movem); Abrir
// os recolhidos, Mostrar e abrir todos (o que se mostra e o que se recolhe; a ordem fica), Voltar à ordem padrão e a nota.
// op.vivos (29/12, o cético do pedido): as chaves dos blocos que aparecem agora; os outros ficam à parte, embaixo, sem setas
// («Sem nada agora»), e as setas e o lugar contam só os que aparecem. op.desfazer: o «Voltar à ordem padrão» acabou de
// valer, e o botão dele vira o «Desfazer» (no mesmo lugar, embaixo do polegar).
function htmlFolha(blocos, e, op = {}) {
  const ordem = e.ordem || [], lista = itens(ordenar(blocos, ordem), op.rotulos || {}), n = nota(op.situacao || "", op.msg);
  const vivo = filtroVivos(op.vivos);
  const mov = ordenadas(blocos, ordem).filter(vivo);
  const linha = (it, setas) => `<div class="esp-lin${it.fixo ? " fixo" : ""}${setas === null ? " vazio" : ""}" data-esp-linha="${esc(it.bloco)}"><label class="esp-op${it.fixo ? " fixo" : ""}">`
    + `<input type="checkbox" data-esp-mostrar="${esc(it.bloco)}"${escondido(e, it.bloco) ? "" : " checked"}${it.fixo ? " disabled" : ""}>`
    + `<span>${esc(it.rotulo)}${setas === null ? "<small>sem nada agora</small>" : it.fixo ? "<small>sempre aparece</small>" : recolhido(e, it.bloco) ? "<small>recolhido</small>" : ""}</span></label>`
    + (setas || "") + `</div>`;
  const caixas = lista.filter(it => vivo(it.bloco)).map(it => {
    const nome = esc(it.rotulo.replace(/^\S+\s/, "")), i = mov.indexOf(it.bloco);
    return linha(it, it.fixo || i < 0 ? `<span class="esp-alto">no alto</span>`
      : `<button type="button" class="esp-seta" data-esp-subir="${esc(it.bloco)}" aria-label="Subir ${nome}"${i === 0 ? " disabled" : ""}>↑</button>`
        + `<button type="button" class="esp-seta" data-esp-descer="${esc(it.bloco)}" aria-label="Descer ${nome}"${i === mov.length - 1 ? " disabled" : ""}>↓</button>`);
  }).join("");
  const vazios = lista.filter(it => !vivo(it.bloco) && !SEM_FOLHA_VAZIOS.includes(it.bloco)).map(it => linha(it, null)).join("");
  const algum = e.esconder.length || e.recolher.length;
  const botaoOrdem = op.desfazer
    ? `<button class="btn esp-ordem-padrao esp-desfazer" data-esp-ordem-desfazer>↶ Desfazer · ordem padrão de volta</button>`
    : `<button class="btn sec esp-ordem-padrao" data-esp-ordem-padrao${ordem.length ? "" : " disabled"}>↺ Voltar à ordem padrão</button>`;
  return `<div class="pega"></div><h4 class="esp-titulo" id="espTitulo">👁 Mostrar na tela</h4>`
    + `<p class="esp-sub">O que aparece no Início e em que ordem. Toque no ▾ de um bloco para recolher e no ✕ para esconder; segure o título dele para arrastar a outro lugar.</p>`
    + `<div class="esp-grade" role="group" aria-labelledby="espTitulo" data-esp-folha>${caixas}`
    + (vazios ? `<p class="esp-grupo" id="espVazios">Sem nada agora</p><div class="esp-vazios" role="group" aria-labelledby="espVazios">${vazios}</div>` : "")
    + `</div>`
    + `<div class="esp-acoes"><button class="btn sec" data-esp-abrir-todos${e.recolher.length ? "" : " disabled"}>▾ Abrir os recolhidos</button>`
    + `<button class="btn sec" data-esp-padrao${algum ? "" : " disabled"}>Mostrar e abrir todos</button>`
    + botaoOrdem + `</div>`
    + `<p class="esp-nota${n.tipo ? " " + n.tipo : ""}" data-esp-nota role="status">${esc(n.texto)}</p>`
    + `<p class="esp-anuncio" data-esp-anuncio role="status" aria-live="polite"></p>`
    + `<button class="op en-nao" data-nf-fechar>Fechar</button>`;
}

// O resumo do bloco recolhido (no cabeçalho): o número do Esperando você, o total e os contadores das Sessões e das
// Frentes. Os outros blocos já trazem o número no próprio cabeçalho (o 3 das Decisões, o "5 itens" do Para você…).
// 29/12 (o cético do pedido): o bloco que diz o próprio resumo (o data-esp-resumo, como o Custos: «Hub 8% · VPS US$ 0,63»;
// o data-esp-resumo-alerta="1" pinta de vermelho, para o teto estourado não sumir com o bloco recolhido)
function resumoDe(caixa) {
  const dono = caixa.matches && caixa.matches("[data-esp-resumo]") ? caixa : caixa.querySelector("[data-esp-resumo]");
  if (dono && dono.dataset.espResumo) return {num: false, texto: dono.dataset.espResumo, alerta: dono.dataset.espResumoAlerta === "1"};
  const esp = caixa.querySelectorAll(".esp-item").length;
  if (esp) {
    const ver = caixa.querySelector("h3 .ir"), m = ver && /\((\d+)\)/.exec(ver.textContent || "");
    return {num: true, texto: String(m ? Number(m[1]) : esp)};
  }
  const partes = [], grande = caixa.querySelector(".ses-topo .grande");
  if (grande) {
    const meta = caixa.querySelector(".ses-topo .meta");
    partes.push(`${grande.textContent.trim()} ${((meta && meta.textContent) || "").split("·")[0].trim()}`.trim());
  }
  for (const c of caixa.querySelectorAll("button.contador")) {
    const n = c.querySelector("b"), r = c.querySelector("span");
    if (n && r && Number(n.textContent) > 0) partes.push(`${n.textContent.trim()} ${r.textContent.trim().toLowerCase()}`);
  }
  return {num: false, texto: partes.slice(0, 3).join(" · ")};
}

const CSS = `
#tabInicio .esp-linha{display:flex;align-items:center;gap:6px;margin:-6px 2px 10px;min-height:28px}
#tabInicio .esp-linha>.painel-topo{flex:1;min-width:0;margin:0}
#tabInicio .esp-mostrar{flex:none;min-height:44px;padding:0 13px;border-radius:20px;background:var(--glass);color:var(--muted);font-size:13.5px;font-weight:600;white-space:nowrap}
#tabInicio .esp-mostrar.tem{color:var(--gold-2)}
#tabInicio .esp-oculto{display:none}
#tabInicio .esp-cab{position:relative;display:flex;align-items:center;gap:2px;margin:0 0 10px;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:pan-y}
#tabInicio .esp-cab>:not(.esp-rec):not(.esp-x):not(.esp-alca){flex:1;min-width:0}
#tabInicio .esp-alca{position:absolute;left:-13px;top:50%;width:10px;height:16px;margin-top:-8px;pointer-events:none;color:var(--faint);font-size:13px;line-height:16px;text-align:center;opacity:.8}
#tabInicio .esp-alca::before{content:"⠿"}
#tabInicio .esp-cab h3 :is(.ir,.n3,.ent-ir,.mp-ir,.dc-ver){min-width:0;flex-shrink:.001;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#tabInicio .esp-so-cab>:not(:first-child):not(.esp-fantasma){display:none}
#tabInicio .esp-so-cab>:first-child:not(.esp-cab)>:not(.esp-cab){display:none}
#tabInicio .esp-so-cab .esp-cab{margin-bottom:0}
#tabInicio .esp-so-cab>.bloco{padding-top:10px;padding-bottom:10px}
#tabInicio .esp-so-cab>.dc-bloco{padding-top:8px;padding-bottom:8px}
#tabInicio .esp-so-cab .esp-cab h3{flex-wrap:nowrap;white-space:nowrap;min-height:0;margin:0}
#tabInicio .esp-so-cab .esp-cab h3 :is(.ir,.n3,.ent-ir,.mp-ir,.dc-ver){display:none}
#tabInicio .esp-so-cab .esp-cab>:is(button,a).bloco-cab,#tabInicio .esp-so-cab .esp-cab>.bloco{min-height:0;margin:0;padding-top:0;padding-bottom:0}
#tabInicio .esp-pegou{border-radius:18px;outline:2px dashed rgba(226,184,74,.6);outline-offset:-2px}
#tabInicio .esp-pegou>:not(.esp-fantasma){visibility:hidden}
#tabInicio .esp-fantasma{position:fixed;z-index:9;margin:0;pointer-events:none;background-color:#152B55;box-shadow:0 14px 30px rgba(0,0,0,.6),0 0 0 2px var(--gold);transform:scale(1);transition:transform .12s ease-out}
#tabInicio .esp-fantasma.no-ar{transform:scale(1.03)}
#tabInicio .esp-fantasma .esp-cab{margin:0}
#tabInicio .esp-fantasma.quieto{transition:none}
#tabInicio .esp-cab h3,#tabInicio .esp-cab .dc-bloco-h{margin-bottom:0}
#tabInicio .dc-bloco>.esp-cab{margin:0}
#tabInicio .esp-rec,#tabInicio .esp-x{flex:none;display:flex;align-items:center;justify-content:center;width:44px;min-width:44px;height:44px;margin:-12px 0;border-radius:12px;color:var(--faint);font-size:15px;line-height:1}
#tabInicio .esp-rec{margin-left:-12px}
#tabInicio .esp-x{margin-right:-10px}
#tabInicio .esp-rec::before{content:"▾";font-size:17px}
#tabInicio .esp-recolhido .esp-rec::before{content:"▸"}
#tabInicio .esp-x::before{content:"✕"}
#tabInicio .esp-rec:active,#tabInicio .esp-x:active{background:var(--glass-2)}
#tabInicio .esp-resumo{display:none;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;font-weight:500;text-transform:none;letter-spacing:0;color:var(--faint)}
#tabInicio .esp-recolhido .esp-resumo{display:inline-block}
#tabInicio .esp-recolhido .esp-cab h3{white-space:nowrap}
#tabInicio .esp-resumo.num{flex:none;min-width:22px;padding:1px 7px;border-radius:11px;background:var(--gold);color:#1B1300;font-weight:700;text-align:center}
#tabInicio .esp-resumo.alerta{color:#FFB1AA;font-weight:650}
#tabInicio .esp-recolhido>:not(:first-child):not(.esp-fantasma){display:none}
#tabInicio .esp-recolhido>:first-child:not(.esp-cab)>:not(.esp-cab){display:none}
#tabInicio .esp-recolhido .esp-cab{margin-bottom:0}
#tabInicio .esp-recolhido>.bloco{padding-top:10px;padding-bottom:10px}
#tabInicio .esp-recolhido>.dc-bloco{padding-top:8px;padding-bottom:8px}
.folha .esp-titulo{margin:6px 0 2px}
.folha .esp-sub{margin:0 0 10px;font-size:13.5px;color:var(--muted)}
.folha .esp-grade{display:flex;flex-direction:column;gap:6px}
.folha .esp-lin{display:flex;align-items:center;gap:2px;min-height:48px;padding-right:2px;border-radius:12px;background:var(--glass);border:1px solid var(--stroke)}
.folha .esp-op{flex:1;display:flex;align-items:center;gap:10px;min-width:0;min-height:46px;padding:6px 10px;font-size:14.5px}
.folha .esp-op input{flex:none;width:22px;height:22px;accent-color:var(--gold)}
.folha .esp-op span{min-width:0}
.folha .esp-op small{display:block;font-size:12px;color:var(--faint)}
.folha .esp-lin.fixo{opacity:.75}
.folha .esp-seta{flex:none;width:44px;height:44px;border-radius:10px;color:var(--gold-2);font-size:18px;line-height:1}
.folha .esp-seta:active{background:var(--glass-2)}
.folha .esp-seta:disabled{color:var(--faint);opacity:.35;cursor:default}
.folha .esp-alto{flex:none;padding:0 10px;font-size:12px;color:var(--faint)}
.folha .esp-acoes{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 4px}
.folha .esp-acoes .btn{flex:1;min-height:44px;margin:0;padding:10px 8px;font-size:14.5px}
.folha .esp-acoes .esp-ordem-padrao{flex-basis:100%}
.folha .esp-acoes .esp-desfazer{background:var(--gold);color:#1B1300;font-weight:700}
.folha .esp-grupo{margin:10px 4px 0;font-size:12px;font-weight:650;letter-spacing:.4px;text-transform:uppercase;color:var(--muted)}
.folha .esp-vazios{display:flex;flex-direction:column;gap:6px}
.folha .esp-lin.vazio{background:none;border-style:dashed}
.folha .esp-lin.vazio .esp-op>span{color:var(--muted)}
.folha .esp-anuncio{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.folha .esp-nota{margin:8px 2px 4px;font-size:13px;color:var(--faint)}
.folha .esp-nota.ok{color:var(--green)}
.folha .esp-nota.aviso{color:var(--gold-2)}
`;

// ---- a tela (só no navegador) ------------------------------------------------------------------------------------
// op: {raiz, blocos, conta, contaLida, agora, rpc, store, avisar, abrirFolha, fecharFolha}
//   raiz(): o #tabInicio; blocos(): o PAINEL_BLOCOS; conta(): o prefs.espaco (vem no inteiro); contaLida(): já chegou um
//   inteiro (o prefs vale); agora(): a hora do banco (ms); rpc, store: os da página; avisar(msg, opções): o appAviso;
//   abrirFolha(html) / fecharFolha(): a #folha da página.
function ligar(op) {
  const doc = raiz.document;
  if (!doc || !op || typeof op.raiz !== "function" || !op.raiz()) return null;
  const st = {local: lerLocal(), revelados: new Set(), situacao: "", msg: "", salvando: false, deNovo: false,
              timer: 0, tentativa: 0, subiu: null, aplicando: false, folha: false, desfazer: null};
  const agora = () => Math.floor(Number(op.agora && op.agora()) || Date.now());
  const caixaDe = b => doc.getElementById("p-" + b);

  function lerLocal() {
    try { return normalizar(JSON.parse(op.store.get(CHAVE_LOCAL) || "null")); } catch { return null; }
  }
  const gravarLocal = e => op.store.set(CHAVE_LOCAL, JSON.stringify(e));
  const atual = () => st.local || vazio();

  // A conta mais nova (outro aparelho mudou) passa a valer aqui, juntada com o aparelho (a ordem pela hora dela: o escolher);
  // o que o aparelho tem de mais novo (mudou sem internet, o banco ainda sem a SQL, ou a ordem que a casca de antes deixou
  // de fora da conta) sobe uma vez para cada estado da conta, depois do primeiro inteiro (antes dele o prefs ainda não é o da
  // conta). A marca do estado da conta (st.subiu) impede subir de novo a cada desenho enquanto a gravação não volta.
  function sincronizar() {
    const conta = normalizar(op.conta && op.conta());
    if (conta) {
      const junto = escolher(st.local, conta);
      if (!mesmo(junto, st.local)) { st.local = junto; gravarLocal(junto); }
    }
    if (op.contaLida && !op.contaLida()) return;
    const marca = conta ? `${conta.t}:${horaDaOrdem(conta)}` : "-";
    if (st.subiu !== marca && maisNovo(st.local, conta)) agendar(0);
    st.subiu = marca;
  }

  function linha(el) {
    const topo = doc.getElementById("pTopo");
    if (!topo) return;
    let l = topo.parentElement;
    if (!l || !l.classList.contains("esp-linha")) {
      l = doc.createElement("div");
      l.className = "esp-linha";
      topo.before(l);
      l.append(topo);
      const b = doc.createElement("button");
      b.className = "esp-mostrar";
      b.dataset.espAbrir = "";
      b.setAttribute("aria-haspopup", "dialog");
      l.append(b);
    }
    const b = l.querySelector("[data-esp-abrir]"), e = atual(), n = e.esconder.length;
    const txt = n ? `👁 Mostrar (${n})` : "👁 Mostrar", rot = n ? `Mostrar na tela: ${n} ${n === 1 ? "bloco escondido" : "blocos escondidos"}` : "Mostrar na tela: escolher os blocos do Início";
    if (b.textContent !== txt) b.textContent = txt;
    if (b.getAttribute("aria-label") !== rot) b.setAttribute("aria-label", rot);
    b.classList.toggle("tem", n > 0);
    if (!el.contains(l)) el.prepend(l);
  }

  function controles(caixa, b, rec) {
    const sec = caixa.firstElementChild;
    if (!sec || sec.matches(ERRO) || !sec.firstElementChild) return;
    // o trem 0.9.0.18 (revisão da junção): o bloco que é um botão inteiro (o resumo das ✓ Revisões, entrega 2) não leva
    // os controles dentro dele (botão dentro de botão: o ▾ e o ✕ abriam a tela das Revisões); ficam em volta dele
    let cab = sec.classList.contains(CAB) || sec.matches("button, a") ? sec : sec.firstElementChild;
    if (!cab.classList.contains(CAB)) {
      const novo = doc.createElement("div");
      novo.className = CAB;
      cab.before(novo);
      novo.append(cab);
      const r = doc.createElement("button");
      r.className = "esp-rec"; r.type = "button"; r.dataset.espRecolher = b;
      novo.prepend(r);
      if (!fixo(b)) {
        const x = doc.createElement("button");
        x.className = "esp-x"; x.type = "button"; x.dataset.espEsconder = b;
        novo.append(x);
      }
      cab = novo;
    }
    // 29/12: a alça «⠿» à vista (como a da lateral do Konoha e a do Notion), logo depois do ▾, nos blocos que se movem; o
    // que pega é segurar o cabeçalho inteiro (a alça só mostra que dá)
    if (movel(b) && !cab.querySelector(":scope > .esp-alca")) {
      const a = doc.createElement("span");
      a.className = "esp-alca"; a.setAttribute("aria-hidden", "true");
      a.title = "Segure para arrastar";
      const r0 = cab.querySelector(":scope > .esp-rec");
      if (r0) r0.after(a); else cab.prepend(a);
    }
    const nome = (ROTULOS[chaveDe(b)] || b).replace(/^\S+\s/, "");
    const r = cab.querySelector(".esp-rec"), x = cab.querySelector(".esp-x");
    atributo(r, "aria-expanded", rec ? "false" : "true");
    atributo(r, "aria-label", (rec ? "Abrir o bloco " : "Recolher o bloco ") + nome);
    if (x) atributo(x, "aria-label", `Esconder ${nome} do Início`);
    // o resumo entra no título (antes do "Abrir ›" / "ver tudo ›" da direita), só aparece recolhido
    const titulo = cab.querySelector("h3, .dc-bloco-h");
    if (!titulo) return;
    let rs = titulo.querySelector(".esp-resumo");
    const res = rec ? resumoDe(sec) : {num: false, texto: ""};
    if (!res.texto) { if (rs) rs.remove(); return; }
    if (!rs) {
      rs = doc.createElement("span");
      rs.className = "esp-resumo";
      const dir = titulo.querySelector(".ir, .n3, .ent-ir, .mp-ir, .dc-ver");
      if (dir && dir.parentElement === titulo) dir.before(rs); else titulo.append(rs);
    }
    if (rs.textContent !== res.texto) rs.textContent = res.texto;
    rs.classList.toggle("num", res.num);
    rs.classList.toggle("alerta", !!res.alerta);
  }
  function atributo(el, k, v) { if (el && el.getAttribute(k) !== v) el.setAttribute(k, v); }
  function movel(b) { return moveis(op.blocos() || []).includes(chaveDe(b)); }

  // 29/12: as caixas dos blocos (#p-…) na ordem do estado. Só mexe quando a ordem da tela é outra (no começo e a cada
  // mudança): mover um nó à toa refaria o que está dentro dele.
  function ordenarTela(el) {
    const quer = ordenar(op.blocos() || [], atual().ordem).map(caixaDe).filter(c => c && c.parentElement === el);
    const tem = [...el.children].filter(c => quer.includes(c));
    if (tem.length === quer.length && tem.every((c, i) => c === quer[i])) return false;
    let ref = tem.length ? tem[0].previousSibling : null;
    for (const c of quer) {
      const prox = ref ? ref.nextSibling : el.firstChild;
      if (c !== prox) el.insertBefore(c, prox);
      ref = c;
    }
    return true;
  }

  // Depois de cada desenho do Início (e de cada mudança): as classes, os controles e a ordem. Não refaz nada que já está
  // certo (o observador não entra em laço).
  function aplicar() {
    const el = op.raiz();
    if (!el || st.aplicando) return;
    st.aplicando = true;
    try {
      sincronizar();
      linha(el);
      if (!arrastandoAgora) ordenarTela(el);   // com um bloco na mão, quem arruma a tela é o arrastar
      const e = atual(), blocos = op.blocos() || [];
      for (const b of blocos) {
        const caixa = caixaDe(b);
        if (!caixa) continue;
        const k = chaveDe(b), solto = st.revelados.has(k) || !!caixa.querySelector(ERRO);
        const esc_ = escondido(e, b) && !solto, rec = !esc_ && recolhido(e, b) && !solto;
        caixa.classList.toggle("esp-oculto", esc_);
        caixa.classList.toggle("esp-recolhido", rec);
        controles(caixa, b, rec);
      }
    } finally {
      mo.takeRecords();
      st.aplicando = false;
    }
  }

  function mudar(novo, aviso) {
    if (mesmo(novo, st.local)) return;
    st.local = novo;
    gravarLocal(novo);
    aplicar();
    desenharFolha();
    agendar(ESPERA_SALVAR_MS);
    if (aviso) op.avisar(aviso.msg, aviso.opcoes);
  }
  function agendar(ms) {
    clearTimeout(st.timer);
    st.timer = setTimeout(salvar, ms);
  }
  async function salvar() {
    clearTimeout(st.timer);
    if (st.salvando) { st.deNovo = true; return; }
    const enviado = atual();
    const conta = normalizar(op.conta && op.conta());
    if (!enviado.t || (conta && conta.t > enviado.t)) return;   // nada de novo, ou a conta já tem um mais novo
    st.salvando = true; st.situacao = "salvando"; desenharFolha();
    try {
      await op.rpc("cel_preferencia", {nome: "espaco", valor: paraConta(enviado)});
      st.situacao = "conta"; st.msg = ""; st.tentativa = 0;
    } catch (e) {
      st.situacao = tipoDoErro(e); st.msg = String((e && e.message) || "");
      if (st.situacao === "rede") agendar(ESPERA_REDE_MS[Math.min(st.tentativa++, ESPERA_REDE_MS.length - 1)]);
    } finally {
      st.salvando = false;
      if (st.deNovo) { st.deNovo = false; agendar(0); }
      desenharFolha();
    }
  }

  // ---- os toques ----
  function nomeDe(b) { return (ROTULOS[chaveDe(b)] || b).replace(/^\S+\s/, ""); }
  function esconder(b) {
    if (fixo(b)) return;
    st.revelados.delete(chaveDe(b));
    const antes = atual();
    mudar(comBloco(antes, "esconder", b, true, agora()),
          {msg: `${nomeDe(b)} saiu do Início. Volta pelo 👁 Mostrar.`,
           opcoes: {ok: true, rotulo: "Desfazer", passa: true, acao: () => mudar(comBloco(atual(), "esconder", b, false, agora()))}});
  }
  function alternarRecolher(b) {
    const e = atual(), k = chaveDe(b);
    // revelado por um link e recolhido no salvo: o ▾ só volta a recolher (o que se vê), sem mudar o salvo
    if (st.revelados.delete(k) && recolhido(e, k)) return aplicar();
    mudar(comBloco(e, "recolher", b, !recolhido(e, b), agora()));
  }
  function revelar(b) {
    const k = chaveDe(b), e = atual();
    if (!escondido(e, k) && !recolhido(e, k)) return;
    st.revelados.add(k);
    aplicar();
  }

  function rotulosDaTela() {
    const r = {};
    for (const b of op.blocos() || []) {
      const k = chaveDe(b), t = caixaDe(b) && caixaDe(b).querySelector("h3, .dc-bloco-h");
      if (!ROTULOS[k] && t && !r[k]) r[k] = t.textContent.replace(/(Abrir|ver tudo|Ver na lista)\s*›.*$/i, "").trim().slice(0, 40);
    }
    return r;
  }
  // 29/12: os blocos que aparecem agora (com o que mostrar: um filho que não está escondido; o escondido pelo ✕ conta, ele
  // volta pela caixa). Não depende do Início estar à vista (a folha abre também pelo Menu, de outra aba).
  function vivosAgora() {
    const s = new Set();
    for (const b of op.blocos() || []) {
      const c = caixaDe(b);
      if (c && [...c.children].some(x => !x.hidden && !x.classList.contains("esp-fantasma") && raiz.getComputedStyle(x).display !== "none")) s.add(chaveDe(b));
    }
    return s;
  }
  const opFolha = () => ({rotulos: rotulosDaTela(), situacao: st.situacao, msg: st.msg, vivos: vivosAgora(), desfazer: !!st.desfazer});
  function abrirFolha() {
    st.folha = true;
    tirarDesfazer();
    op.abrirFolha(htmlFolha(op.blocos(), atual(), opFolha()));
  }
  function desenharFolha() {
    const f = doc.querySelector("#folha [data-esp-folha]");
    if (!st.folha || !f) { st.folha = false; return; }
    const fundo = doc.getElementById("folhaFundo");
    if (fundo && fundo.classList.contains("hidden")) { st.folha = false; return; }
    const html = htmlFolha(op.blocos(), atual(), opFolha());
    const caixa = doc.createElement("div");
    caixa.innerHTML = html;
    // troca só a grade, os botões e a nota (a folha não pula para o alto nem perde o foco do toque)
    for (const sel of ["[data-esp-folha]", ".esp-acoes", "[data-esp-nota]"]) {
      const velho = doc.querySelector("#folha " + sel), novo = caixa.querySelector(sel);
      if (velho && novo && velho.outerHTML !== novo.outerHTML) velho.replaceWith(novo);
    }
  }

  const mo = new MutationObserver(() => aplicar());
  mo.observe(op.raiz(), {childList: true, subtree: true});
  // sair do Início desfaz o "mostrar até sair" (o que foi revelado por um link volta a ficar escondido ou recolhido)
  new MutationObserver(() => {
    if (op.raiz().classList.contains("hidden") && st.revelados.size) { st.revelados.clear(); aplicar(); }
  }).observe(op.raiz(), {attributes: true, attributeFilter: ["class"]});

  op.raiz().addEventListener("click", ev => {
    const t = ev.target;
    if (!t || !t.closest) return;
    const abrir = t.closest("[data-esp-abrir]"), rec = t.closest("[data-esp-recolher]"), x = t.closest("[data-esp-esconder]");
    if (abrir) { ev.stopPropagation(); return abrirFolha(); }
    if (rec) { ev.stopPropagation(); return alternarRecolher(rec.dataset.espRecolher); }
    if (x) { ev.stopPropagation(); return esconder(x.dataset.espEsconder); }
  });
  // Os caminhos que levam ao Para você mostram o bloco antes de rolar até ele (na captura: antes do clique da página)
  doc.addEventListener("click", ev => {
    const t = ev.target;
    if (t && t.closest && t.closest("[data-pv-ir], [data-ir-pv]")) revelar("paravoce");
  }, true);
  if (raiz.navigator && raiz.navigator.serviceWorker && raiz.navigator.serviceWorker.addEventListener) {
    raiz.navigator.serviceWorker.addEventListener("message", ev => { if (ev.data && ev.data.tipo === "abrir" && ev.data.pv) revelar("paravoce"); });
  }
  if (/[#&]pv=1\b/.test(String(raiz.location && raiz.location.hash))) revelar("paravoce");

  const folha = doc.getElementById("folha");
  if (folha) {
    folha.addEventListener("change", ev => {
      const c = ev.target && ev.target.closest && ev.target.closest("[data-esp-mostrar]");
      if (!c || fixo(c.dataset.espMostrar)) return;
      st.revelados.delete(chaveDe(c.dataset.espMostrar));
      mudar(comBloco(atual(), "esconder", c.dataset.espMostrar, !c.checked, agora()));
    });
    folha.addEventListener("click", ev => {
      const t = ev.target;
      if (!t || !t.closest) return;
      if (t.closest("[data-esp-abrir-todos]")) return mudar({...atual(), t: Math.max(agora(), atual().t + 1), recolher: []});
      // 29/12: o «Mostrar e abrir todos» (era «Voltar ao padrão») é o do que se mostra e do que se recolhe (como antes); a
      // ordem tem o botão dela e fica, com a hora dela
      if (t.closest("[data-esp-padrao]")) return mudar({...vazio(), t: Math.max(agora(), atual().t + 1), ordem: atual().ordem.slice(), ordem_t: horaDaOrdem(atual())});
      const sobe = t.closest("[data-esp-subir]"), desce = t.closest("[data-esp-descer]");
      if (sobe || desce) return moverNaFolha(sobe ? sobe.dataset.espSubir : desce.dataset.espDescer, sobe ? -1 : 1);
      if (t.closest("[data-esp-ordem-padrao]")) return voltarOrdemPadrao();
      if (t.closest("[data-esp-ordem-desfazer]")) return desfazerOrdemPadrao();
    });
  }

  // ---- a ordem pela folha (o teclado e o leitor de tela) ----
  function anunciar(texto) {
    const a = doc.querySelector("#folha [data-esp-anuncio]");
    if (a) { a.textContent = ""; setTimeout(() => { a.textContent = texto; }, 30); }
  }
  function moverNaFolha(b, delta) {
    const vivos = vivosAgora(), antes = atual(), novo = moverUm(antes, op.blocos() || [], b, delta, agora(), vivos);
    if (novo === antes) return;
    tirarDesfazer();
    mudar(novo);
    // o foco fica no mesmo botão do bloco que andou (ou no outro, quando chegou à ponta), e o leitor diz onde ele está
    const k = chaveDe(b), sel = delta < 0 ? "subir" : "descer", outro = delta < 0 ? "descer" : "subir";
    const f = doc.querySelector(`#folha [data-esp-${sel}="${k}"]:not(:disabled)`) || doc.querySelector(`#folha [data-esp-${outro}="${k}"]`);
    if (f) f.focus({preventScroll: true});
    const linhaF = doc.querySelector(`#folha [data-esp-linha="${k}"]`);
    if (linhaF && linhaF.scrollIntoView) linhaF.scrollIntoView({block: "nearest"});
    const l = lugarDe(op.blocos() || [], atual().ordem, k, vivos);
    anunciar(`${nomeDe(k)}: agora em ${l.n}º de ${l.de}.`);
  }
  // 29/12 (o cético do pedido): o «Desfazer» do «Voltar à ordem padrão» fica no lugar do próprio botão por 8 s (embaixo do
  // polegar, não no alto da tela), com o foco nele; outro toque na ordem, fechar e abrir a folha ou o tempo tiram o Desfazer
  function tirarDesfazer() {
    if (!st.desfazer) return;
    clearTimeout(st.desfazer.timer);
    st.desfazer = null;
  }
  function voltarOrdemPadrao() {
    const antes = atual();
    if (!antes.ordem.length) return;
    tirarDesfazer();
    st.desfazer = {ordem: antes.ordem.slice(), timer: setTimeout(() => { st.desfazer = null; desenharFolha(); }, DESFAZER_MS)};
    mudar(ordemPadrao(antes, agora()));
    const f = doc.querySelector("#folha [data-esp-ordem-desfazer]");
    if (f) f.focus({preventScroll: true});
    anunciar("A ordem do Início voltou à padrão. O Desfazer fica no lugar do botão por alguns segundos.");
  }
  function desfazerOrdemPadrao() {
    const d = st.desfazer;
    if (!d) return;
    tirarDesfazer();
    const t = Math.max(agora(), atual().t + 1);
    mudar({...atual(), v: VERSAO, t, ordem: d.ordem, ordem_t: t});
    const f = doc.querySelector("#folha [data-esp-ordem-padrao]");
    if (f) f.focus({preventScroll: true});
    anunciar("A ordem que você tinha escolhido voltou.");
  }

  // ---- o arrastar na tela (29/12) ----
  // Copiado do arrastar das seções da lista de ninjas desta mesma página (16/11, index.html: pegarSecao, comecarSecao,
  // marcarVaga, rolarNaBorda), que o Arthur já usa no iPhone, com a linha do Trello e do Notion no celular: segurar o
  // cabeçalho (SEGURAR_MS) pega o bloco; o Início fica só com os cabeçalhos (a ordem inteira cabe na tela) e o que pegou
  // fica embaixo do dedo; uma cópia do cabeçalho segue o dedo; os outros abrem espaço, deslizando (o buraco tracejado é
  // onde ele cai); perto do alto e do pé a tela rola sozinha; soltar grava. Antes do tempo, o dedo que anda rola a tela (o
  // cabeçalho tem touch-action: pan-y); depois, o touchmove não passivo segura a rolagem (no iPhone, é o que impede o
  // Safari de rolar por baixo). O mouse (o PC que abre a página) arrasta direto, depois de andar TOLERA_PX.
  const arr = {pid: null, pegou: false, timer: 0, x0: 0, y0: 0, y: 0, tipo: "", bloco: "", caixa: null, cab: null, fantasma: null,
               grupos: [], vagas: [], vaga: -1, agarre: 0, yPegou: 0, andou: false, raf: 0, engolir: 0};
  const quieto = () => !!(raiz.matchMedia && raiz.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const caixasDoInicio = () => [...op.raiz().children].filter(c => c.id && c.id.startsWith("p-") && (op.blocos() || []).includes(c.id.slice(2)));
  // Rola a página para o cabeçalho ficar com o topo em y (onde o dedo o pegou), depois que o Início recolhe ou volta
  function noDedo(cab, y) {
    if (!cab || !cab.isConnected) return;
    const d = cab.getBoundingClientRect().top - y;
    if (Math.abs(d) > 1) raiz.scrollBy(0, d);
  }
  function pegar() {
    clearTimeout(arr.timer);
    const caixa = arr.caixa, cab = arr.cab;
    if (arr.pid === null || !caixa || !caixa.isConnected || !cab || !cab.isConnected || !movel(arr.bloco)) return soltarTudo();
    const sec = caixa.firstElementChild, antes = cab.getBoundingClientRect().top;
    arrastandoAgora = true;
    for (const c of caixasDoInicio()) c.classList.add("esp-so-cab");   // só os cabeçalhos: a ordem inteira cabe na tela
    const grupos = caixasDoInicio().filter(c => movel(c.id.slice(2)) && c.offsetHeight > 0);
    if (grupos.length < 2) return soltarTudo(true);   // nada com que trocar de lugar
    noDedo(cab, antes);
    // as vagas: o topo de cada bloco recolhido, na página (fixas no arrasto: trocar de lugar não as mexe, nem a rolagem)
    const r = sec.getBoundingClientRect(), q = quieto();
    // a cópia fica embaixo do dedo, no ponto do cabeçalho em que ele pegou (o Trello): com o Início curto demais para o
    // cabeçalho ficar embaixo do dedo (no fim da página), ela pula para o dedo em vez de ficar longe dele; o buraco vai até
    // ela no primeiro movimento, e soltar sem mexer não muda nada
    Object.assign(arr, {pegou: true, engolir: Infinity, grupos, vagas: grupos.map(g => g.getBoundingClientRect().top + raiz.scrollY),
                        vaga: grupos.indexOf(caixa), yPegou: arr.y, andou: false,
                        // o ponto do cabeçalho em que o dedo pegou, mais o quanto o cabeçalho fica abaixo do alto do cartão recolhido
                        agarre: Math.max(0, Math.min(r.height, arr.y - antes + cab.getBoundingClientRect().top - r.top))});
    // a cópia: o cartão do bloco só com o cabeçalho (as mesmas classes, a mesma cara), por cima, com a sombra de quem subiu
    const f = sec === cab ? cab.cloneNode(true) : sec.cloneNode(false);
    if (sec !== cab) f.append(cab.cloneNode(true));
    for (const n of [f, ...f.querySelectorAll("[id]")]) n.removeAttribute("id");
    f.classList.add("esp-fantasma");
    if (q) f.classList.add("quieto", "no-ar");
    f.setAttribute("aria-hidden", "true");
    f.style.left = r.left + "px"; f.style.top = topoDaCopia() + "px"; f.style.width = r.width + "px";
    // dentro da própria caixa do bloco (as regras de cada um vêm pelo #p-…: o ícone, o selo), fixa na tela; o bloco pego
    // nunca anda no documento nem ganha transform, então ela fica no lugar dela
    caixa.append(f);
    arr.fantasma = f;
    if (!q) requestAnimationFrame(() => { if (arr.fantasma === f) f.classList.add("no-ar"); });
    caixa.classList.add("esp-pegou");
    const sel = raiz.getSelection && raiz.getSelection();
    if (sel && sel.rangeCount) sel.removeAllRanges();
    try { if (raiz.navigator && raiz.navigator.vibrate) raiz.navigator.vibrate(12); } catch { /* sem vibração */ }
  }
  // O topo da cópia na tela: o dedo, menos o ponto do cabeçalho em que ele pegou
  const topoDaCopia = () => arr.y - arr.agarre;
  // A vaga da cópia: quantos dos outros blocos ficam acima dela (o topo dela, na página, passou do meio entre duas vagas)
  function vagaDe() {
    const topo = topoDaCopia() + raiz.scrollY;
    let v = 0;
    for (let k = 1; k < arr.vagas.length; k++) if (topo >= (arr.vagas[k - 1] + arr.vagas[k]) / 2) v = k;
    return v;
  }
  // Os outros abrem espaço: o bloco pego fica na vaga da cópia. Quem anda no DOM são os outros (o pego, com o dedo nele,
  // nunca sai do lugar no documento), e cada um desliza do lugar de antes (a animação curta; nenhuma com reduced-motion)
  function marcarVaga() {
    const v = vagaDe();
    if (v === arr.vaga) return;
    arr.vaga = v;
    const pego = arr.caixa, outras = arr.grupos.filter(g => g !== pego), pos = g => pego.compareDocumentPosition(g);
    const velhas = quieto() ? null : new Map(outras.map(g => [g, g.getBoundingClientRect().top]));
    for (const g of outras.slice(0, v)) if (pos(g) & 4) pego.before(g);            // 4: DOCUMENT_POSITION_FOLLOWING
    for (const g of outras.slice(v).reverse()) if (pos(g) & 2) pego.after(g);      // 2: DOCUMENT_POSITION_PRECEDING
    if (velhas) deslizar(velhas);
    try { if (raiz.navigator && raiz.navigator.vibrate) raiz.navigator.vibrate(6); } catch { /* sem vibração */ }
  }
  function deslizar(velhas) {
    for (const [c, top] of velhas) {
      const d = top - c.getBoundingClientRect().top;
      if (Math.abs(d) < 1) continue;
      c.style.transition = "none";
      c.style.transform = `translateY(${Math.round(d)}px)`;
      c.getBoundingClientRect();
      c.style.transition = "transform .16s ease-out";
      c.style.transform = "";
      setTimeout(() => { if (!c.style.transform) c.style.transition = ""; }, 240);
    }
  }
  // Perto do alto ou do pé (acima da barra das abas), a tela rola sozinha, mais rápido quanto mais perto da borda
  function rolarNaBorda() {
    if (arr.raf) return;
    const passo = () => {
      arr.raf = 0;
      if (!arr.pegou) return;
      const nav = doc.getElementById("nav"), alto = raiz.innerHeight || 800;
      const pe = nav && nav.offsetHeight ? Math.min(alto, nav.getBoundingClientRect().top) : alto;
      const v = arr.y < BORDA_PX ? -Math.ceil((BORDA_PX - arr.y) / 5) : arr.y > pe - BORDA_PX ? Math.ceil((arr.y - (pe - BORDA_PX)) / 5) : 0;
      if (!v) return;
      const antes = raiz.scrollY;
      raiz.scrollBy(0, Math.max(-24, Math.min(24, v)));
      if (raiz.scrollY === antes) return;   // chegou na ponta
      marcarVaga();
      arr.raf = requestAnimationFrame(passo);
    };
    arr.raf = requestAnimationFrame(passo);
  }
  function mexer() {
    if (!arr.pegou || !arr.fantasma) return;
    arr.fantasma.style.top = topoDaCopia() + "px";
    if (!arr.andou && Math.abs(arr.y - arr.yPegou) <= TOLERA_PX) return;   // o dedo ainda parado: o buraco fica
    arr.andou = true;
    marcarVaga();
    rolarNaBorda();
  }
  // Limpa o arrasto; voltar: a tela volta à ordem do estado (os outros que abriram espaço voltam ao lugar)
  function soltarTudo(voltar) {
    clearTimeout(arr.timer);
    if (arr.raf) cancelAnimationFrame(arr.raf);
    if (arr.fantasma) arr.fantasma.remove();
    const tinha = arrastandoAgora;
    arrastandoAgora = false;
    if (tinha) for (const c of caixasDoInicio()) { c.classList.remove("esp-so-cab", "esp-pegou"); c.style.transition = ""; c.style.transform = ""; }
    Object.assign(arr, {pid: null, pegou: false, timer: 0, tipo: "", bloco: "", caixa: null, cab: null, fantasma: null, grupos: [],
                        vagas: [], vaga: -1, raf: 0, andou: false});
    if (tinha && voltar !== false) aplicar();
  }
  function soltar(gravar) {
    if (!arr.pegou) return soltarTudo();   // o toque rápido: o clique segue para o bloco, como sempre
    arr.engolir = Date.now() + ENGOLIR_MS;
    const b = arr.bloco, caixa = arr.caixa, topo = topoDaCopia();
    // 29/12 (o cético de regressão): segurar e soltar sem mexer não grava nada (antes, o último à vista ia para o fim da
    // lista inteira, depois dos blocos sem nada, e a ordem saía da padrão sem ele ter arrastado)
    const vale = gravar && arr.andou;
    if (vale) marcarVaga();
    // onde ele caiu: logo antes do bloco que se move e está à vista logo depois dele; sem nenhum (caiu no fim), logo depois do
    // que está à vista logo antes dele (os sem nada que vêm depois no padrão ficam onde estão)
    let antes = null, depois = null;
    for (let c = caixa.nextElementSibling; c && vale; c = c.nextElementSibling) if (arr.grupos.includes(c)) { antes = c.id.slice(2); break; }
    for (let c = caixa.previousElementSibling; c && vale && !antes; c = c.previousElementSibling) if (arr.grupos.includes(c)) { depois = c.id.slice(2); break; }
    soltarTudo(false);
    const e0 = atual(), novo = vale ? moverPara(e0, op.blocos() || [], b, antes, agora(), depois) : e0;
    if (novo !== e0) mudar(novo);
    else aplicar();   // nada mudou (ou desistiu): a tela volta à ordem de antes
    // o Início volta inteiro: o bloco solto fica onde a cópia estava
    noDedo(caixa, topo);
  }
  op.raiz().addEventListener("pointerdown", ev => {
    if (arr.pid !== null || !ev.isPrimary || (ev.button || 0) > 0) return;
    const t = ev.target, cab = t && t.closest && t.closest("." + CAB);
    const caixa = cab && cab.closest("[id^='p-']");
    if (!caixa || caixa.parentElement !== op.raiz() || !movel(caixa.id.slice(2))) return;
    Object.assign(arr, {pid: ev.pointerId, x0: ev.clientX, y0: ev.clientY, y: ev.clientY, tipo: ev.pointerType, bloco: caixa.id.slice(2), caixa, cab});
    if (ev.pointerType !== "mouse") arr.timer = setTimeout(pegar, SEGURAR_MS);
  });
  doc.addEventListener("pointermove", ev => {
    if (arr.pid === null || ev.pointerId !== arr.pid) return;
    arr.y = ev.clientY;
    if (!arr.pegou) {
      if (Math.hypot(ev.clientX - arr.x0, ev.clientY - arr.y0) <= TOLERA_PX) return;
      if (arr.tipo !== "mouse") return soltarTudo();   // o dedo andou antes do tempo: é a rolagem da tela, não o arrasto
      pegar();
      if (!arr.pegou) return;
    }
    ev.preventDefault();
    mexer();
  }, {passive: false});
  // com o bloco na mão, o dedo que anda não rola a tela (quem rola é a borda). 29/12 (o cético de regressão): no Início (o
  // touchmove vai sempre ao alvo do touchstart, que é o cabeçalho dentro dele), não no documento: a rolagem do chat e das
  // outras telas não espera o JavaScript, como os outros arrastos da página (#sessoesLista, #fixadas)
  op.raiz().addEventListener("touchmove", ev => { if (arr.pegou && ev.cancelable) ev.preventDefault(); }, {passive: false});
  doc.addEventListener("pointerup", ev => { if (arr.pid !== null && ev.pointerId === arr.pid) { arr.y = ev.clientY; soltar(true); } });
  doc.addEventListener("pointercancel", ev => { if (arr.pid !== null && ev.pointerId === arr.pid) soltar(false); });
  raiz.addEventListener("scroll", () => { if (arr.pid !== null && !arr.pegou) soltarTudo(); }, {passive: true});
  doc.addEventListener("keydown", ev => { if (ev.key === "Escape" && arr.pegou) { ev.preventDefault(); soltar(false); } });
  // o toque longo não abre o menu do sistema; o clique que vem depois de soltar não abre nem recolhe o bloco
  op.raiz().addEventListener("contextmenu", ev => { if (arr.pid !== null) ev.preventDefault(); });
  doc.addEventListener("click", ev => {
    if (Date.now() < arr.engolir) { ev.preventDefault(); ev.stopPropagation(); arr.engolir = 0; }
  }, true);
  if (!doc.getElementById("estiloEspaco")) {
    const s = doc.createElement("style");
    s.id = "estiloEspaco";
    s.textContent = CSS;
    doc.head.append(s);
  }
  aplicar();
  return {aplicar, revelar, abrirFolha, estado: () => atual(), situacao: () => st.situacao, salvar};
}

const Espaco = {VERSAO, FIXOS, JUNTOS, ROTULOS, CHAVE_LOCAL, vazio, normalizar, paraConta, escolher, maisNovo, escondido, recolhido,
                comBloco, mesmo, itens, nota, tipoDoErro, htmlFolha, chaveDe, fixo, CSS, ligar,
                chaves, moveis, completa, ordenadas, ordenar, comOrdem, moverUm, moverPara, ordemPadrao, lugarDe, SEGURAR_MS, TOLERA_PX,
                DESFAZER_MS, SEM_FOLHA_VAZIOS, arrastando: () => arrastandoAgora};
if (typeof module !== "undefined" && module.exports) module.exports = Espaco;
else raiz.Espaco = Espaco;
})(typeof window !== "undefined" ? window : globalThis);
