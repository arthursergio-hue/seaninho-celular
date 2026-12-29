"use strict";
// Os personagens do Naruto nas sessões, no celular (08/12/2026; pedido do Arthur às 15h33, pelo celular: «todas as sessões
// você dá o nome de um personagem do Naruto… vai ser o nome traço o que ele está trabalhando entre parênteses o projeto. E
// o Hokage, você colocou o Naruto, use uma skill de Hokage dele.»). O contrato é o docs/PERSONAGENS.md da Orquestradora do
// PC (C:\dev\konoha-local); onde este arquivo discordar de lá, vale o de lá.
//
// "Não crie, copie":
//   - a lista fixa e os casos comuns: celular/personagens-lista.json e celular/personagens-casos.json, cópias byte a byte
//     das do konoha-local (test_personagens.cjs confere o md5 e passa os casos);
//   - o rótulo «<Personagem> - <o que está fazendo> (<Projeto>)»: PERSONAGENS.md §3 (o spinner tirado como o _SPIN do
//     galeria.py, o «Projeto » do começo tirado, 40 letras contadas por code point, o corte no último espaço);
//   - a reserva sem o campo (o konoha ou o agente antigo): §7, o FNV-1a do web/grupo.js (o mesmo daqui, Grupo.fnv) sobre o
//     sid em minúsculas, módulo N (64 desde 17/12: 32 por vila); caindo no reservado (o Gaara, do Kazekage desde 09/12), o
//     próximo da lista;
//   - (18/12, o contrato dos nomes, §8 do PERSONAGENS.md; pedido do Arthur pelo celular às 06h46, «Ajusta para aqui
//     aparecer os ninjas certinho (Kankuro)», e «Não só esse mas todos! Foto e nome certinho. Aqui no celular.»): grande o
//     personagem («Kankuro»), menor o «assunto» («360 altos»: o nome técnico da sessão em palavras, sem o projeto do
//     começo, o personagens.assunto do PC); a ninja que só se conhece pelo nome (o from-name do recado na central, o nome
//     do Claude Code, que difere do Herdr) se acha pelo "nomes" que o konoha de cada PC publica (hoje.painel.personagens.nomes);
//   - a central: a de Konoha (o WIN) é o Naruto Hokage; a de Suna (o notebook) é o Kazekage, «Gaara - Kazekage (Suna)»,
//     com o avatar original da Orquestradora (09/12, o central_de do personagens.py do PC); a da Kumo (a VPS) é o Raikage,
//     «Raikage (Kumo)», com o selo ⚡ enquanto não tem rosto (19/12, a Kumo como conversa);
//   - a «skill de Hokage» (§6): a aura de chakra laranja dos cartões de personagem de jogo de anime (brilho que pulsa e um
//     arco que gira devagar em volta do retrato), leve, fora do rosto; "Reduzir movimento": só o brilho, parado.
// O rótulo é SÓ PARA LER (§4): o que casa, roteia ou envia (o @, o achar do grupo, o «Continuar» das Tarefas, as fixadas)
// continua com o nome e o id de verdade da sessão. Todo texto daqui sai por esc() ou vira textContent na página.
// Contas puras (testadas no Node: test_personagens.cjs); a tela só no ligar(doc) (a reserva da imagem e o CSS).
(function (raiz) {
"use strict";

// personagens-lista.json (a ordem é a do arquivo; nome novo só no fim): test_personagens.cjs confere que é a mesma
const CENTRAL = {slug: "naruto", nome: "Naruto"};
// 09/12 (pedido do Arthur às 13h06: «Lá não chama Hokage, lá vai chamar Kazekage»): a central de Suna (o notebook) é o
// Kazekage, com o nome Gaara no rótulo («Gaara - Kazekage (Suna)») e um avatar ORIGINAL (orq/kazekage-96|192.png): o
// "central_suna" da lista, o personagens.KAZEKAGE e o CENTRAL_NB do web/naruto.js do PC. O Gaara sai do sorteio das
// sessões (o "reservados" da lista): a reserva conta na ordem do arquivo (as 64) e pula o reservado.
const CENTRAL_SUNA = {slug: "kazekage", nome: "Gaara", titulo: "Kazekage"};
// 19/12 (a Kumo como conversa, CONTRATO-kumo-conversa.md §8.2; pedido do Arthur de 18/12: «Quero que a conversa aqui pelo
// celular seja igual aos 3 kages»): a central da Kumo (a VPS) é o Raikage, «Raikage (Kumo)». Ainda sem rosto (a arte no
// padrão do Naruto e do Gaara vem com o konoha-local, §15): o avatar é vazio e o retrato é o selo ⚡, o mesmo do kages.js.
// Fica fora do personagens-lista.json (cópia md5 do konoha-local, que não conhece o Raikage): a lista não muda.
const CENTRAL_KUMO = {slug: "raikage", nome: "Raikage", titulo: "Raikage"};
const RESERVADOS = ["gaara"];
// 17/12 (pedido do Arthur às 09h12: «Lembra de dar nome aos ninjas»): 64 nomes, 32 por vila (os 32 de antes na mesma
// ordem e os 32 novos no fim, com os rostos novos em rostos/naruto); o test_personagens.cjs confere com o JSON
const LISTA = [
  ["sasuke", "Sasuke"], ["sakura", "Sakura"], ["kakashi", "Kakashi"], ["shikamaru", "Shikamaru"], ["hinata", "Hinata"],
  ["rock-lee", "Rock Lee"], ["neji", "Neji"], ["gaara", "Gaara"], ["itachi", "Itachi"], ["jiraiya", "Jiraiya"],
  ["tsunade", "Tsunade"], ["minato", "Minato"], ["choji", "Choji"], ["ino", "Ino"], ["tenten", "Tenten"],
  ["kiba", "Kiba"], ["shino", "Shino"], ["temari", "Temari"], ["kankuro", "Kankuro"], ["sai", "Sai"],
  ["yamato", "Yamato"], ["iruka", "Iruka"], ["konohamaru", "Konohamaru"], ["boruto", "Boruto"], ["sarada", "Sarada"],
  ["mitsuki", "Mitsuki"], ["might-guy", "Might Guy"], ["asuma", "Asuma"], ["kurenai", "Kurenai"], ["kushina", "Kushina"],
  ["shisui", "Shisui"], ["himawari", "Himawari"], ["shizune", "Shizune"], ["konan", "Konan"], ["hashirama", "Hashirama"],
  ["tobirama", "Tobirama"], ["hiruzen", "Hiruzen"], ["anko", "Anko"], ["obito", "Obito"], ["haku", "Haku"],
  ["killer-b", "Killer B"], ["darui", "Darui"], ["mei", "Mei"], ["onoki", "Onoki"], ["kurotsuchi", "Kurotsuchi"],
  ["chiyo", "Chiyo"], ["baki", "Baki"], ["suigetsu", "Suigetsu"], ["karin", "Karin"], ["jugo", "Jugo"],
  ["genma", "Genma"], ["ebisu", "Ebisu"], ["hayate", "Hayate"], ["ibiki", "Ibiki"], ["yugito", "Yugito"],
  ["utakata", "Utakata"], ["roshi", "Roshi"], ["kawaki", "Kawaki"], ["moegi", "Moegi"], ["sumire", "Sumire"],
  ["fu", "Fu"], ["yashamaru", "Yashamaru"], ["madara", "Madara"], ["orochimaru", "Orochimaru"],
].map(([slug, nome]) => ({slug, nome}));
const N = LISTA.length;                                  // 64 (a reserva conta nesta ordem, com o reservado)
// as que uma sessão pode ter (63: sem o Gaara, do Kazekage); o slug reservado que chegar do PC vale como sem o campo
const SORTEAVEIS = LISTA.filter(p => !RESERVADOS.includes(p.slug));
const NOMES = Object.fromEntries(SORTEAVEIS.map(p => [p.slug, p.nome]));
const TAREFA_MAX = 40, CORTE_MIN = 20;                   // §3: 40 letras; o último espaço só vale da posição 20 em diante
const ROTULO_MAX = 120;                                  // o rótulo que vem do PC: uma linha, até isso (o agente corta em 100)
const PROJETO_MAX = 24;
const HOKAGE = {p: "orq/naruto-hokage-96.png", g: "orq/naruto-hokage-192.png"};
const HOKAGE_ANTES = {p: "orq/hokage-rosto-96.png", g: "orq/hokage-rosto-192.png"};   // a reserva (onerror): o rosto de antes
const KAZEKAGE = {p: "orq/kazekage-96.png", g: "orq/kazekage-192.png"};   // 09/12: a central de Suna (a reserva é a mesma)
const PASTA_AVATAR = "rostos/naruto/";
const RX_SLUG = /^[a-z][a-z0-9-]{0,30}$/;
const RX_SID = /^[0-9A-Za-z_.\-]{1,64}$/;                 // o _SID do personagens_celular.py
const NINJAS = 37;                                       // os rostos/ninja-NN.webp de antes (a reserva da imagem)
const MAPA_MAX = 200;                                    // o mapa dos outros PCs (o agente manda até 64 por PC)
// 18/12 (o contrato dos nomes, §8): o assunto até 40 letras; o "nomes" de cada PC até 150 (o do agente), e a página junta
// até NOMES_TOTAL de todos os PCs; a chave (o nome em minúsculas) até 60 letras, sem barra nem controle
const ASSUNTO_MAX = 40, NOMES_MAX = 150, NOMES_TOTAL = 300, NOME_CHAVE_MAX = 60;
const CENTRAIS = [CENTRAL.slug, CENTRAL_SUNA.slug];      // o "p" que só o "nomes" traz (a central, nunca uma sessão)
// o assunto da central (o servidor.personagens_painel do PC: «Hokage»; em Suna, «Kazekage»). 19/12 (os prints: «Raikage
// Raikage» na lista e na galeria, que mostram o nome e o assunto lado a lado): na Kumo, que ainda não tem o nome do
// personagem (o Raikage é o próprio título), o assunto é a vila, «Kumo»; o rótulo segue «Raikage (Kumo)»
const ASSUNTO_CENTRAL = {naruto: "Hokage", kazekage: CENTRAL_SUNA.titulo, raikage: "Kumo"};
// O tarefas.humanizar do PC (o título do card sem tarefa): as siglas em maiúsculas e as palavras sem acento que ganham o
// acento (as mesmas listas: _SIGLAS e _ACENTOS do tarefas.py)
const SIGLAS = new Set(["kpi", "pdf", "und", "ia", "pr", "vps", "win", "ap", "ep", "rvt", "dwg", "dxf", "ifc", "ui", "api", "md5",
  "cnpj", "url", "ok", "sast", "ci", "pc", "pcs", "rtx", "cad"]);
const ACENTOS = {maquina: "máquina", sessao: "sessão", sessoes: "sessões", revisao: "revisão", orcamento: "orçamento",
  conteudo: "conteúdo", aereo: "aéreo", aerea: "aérea", area: "área", areas: "áreas", implantacao: "implantação",
  legislacao: "legislação", apresentacao: "apresentação", organizacao: "organização", conferencia: "conferência",
  orquestracao: "orquestração", proxima: "próxima", proximo: "próximo", audio: "áudio", video: "vídeo", conexao: "conexão",
  permissoes: "permissões", permissao: "permissão", correcao: "correção", correcoes: "correções", publicacao: "publicação",
  humanizacao: "humanização", manutencao: "manutenção", solucao: "solução", relatorio: "relatório", diagnostico: "diagnóstico",
  cetico: "cético", fabrica: "fábrica", pagina: "página", camera: "câmera", cameras: "câmeras", vegetacao: "vegetação",
  forracao: "forração", agua: "água", aguas: "águas"};
// O Hokage pelo nome da sessão: a MESMA regra do PC (o e_maestro do personagens.py, o _MAESTRO do galeria.py e do
// tarefas.py, §1): hokage, hokage-win, maestro, «hokage · notebook». «Orquestra» e «orquestra-ronda» NÃO são a central
// (08/12, 17h: a regra ficou igual nos dois lados; o rosto do Hokage para o REMETENTE «Orquestra:» e ponte-claude no chat
// é do grupo.js, de antes desta frente, e fica).
const RX_MAESTRO = /^(?:hokage|maestro)(?:[-_ ·].*)?$/i;
// §3 (08/12, 17h): a tarefa que COMEÇA com o projeto seguido de espaço, «:», «-», «–», «·» ou «,» («Trancoso v2»,
// «Trancoso: decisões de hoje») perde esse começo, sem olhar maiúscula, antes do corte de 40 (o projeto já vai entre
// parênteses). «Trancosoville» fica (sem o separador logo depois). O «-» e o «–» COLADOS na palavra seguinte não contam:
// só com espaço logo depois ou no fim («trancoso-vistas-0712, …» é nome de sessão e fica inteiro, o caso antigo do
// Itachi). O mesmo do personagens.sem_projeto_no_comeco e do semProjetoNoComeco do web/naruto.js do PC.
const SEP_PROJETO = new Set([" ", ":", "-", "–", "·", ","]);
const SEP_COM_ESPACO = new Set(["-", "–"]);
const RX_SEP_COMECO = /^[\s:\-–·,]+/u;

const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]));
const txt = v => (v == null ? "" : String(v));
const obj = v => !!v && typeof v === "object" && !Array.isArray(v);
const fn = f => typeof f === "function";
// o controle e as marcas invisíveis (bidi, largura zero) saem de qualquer texto que vem de fora
const CONTROLE = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;
const umaLinha = v => txt(v).replace(CONTROLE, " ").replace(/\s+/g, " ").trim();
const cortar = (v, n) => { const c = Array.from(umaLinha(v)); return c.length > n ? c.slice(0, n - 1).join("").trimEnd() + "…" : c.join(""); };
const igual = (a, b) => umaLinha(a).normalize("NFC").toLowerCase() === umaLinha(b).normalize("NFC").toLowerCase();

// ---- 1. a lista e a reserva (§1 e §7) --------------------------------------------------------------------------------
// FNV-1a de 32 bits por code point: o mesmo do web/grupo.js (Grupo.fnv)
const fnv = t => { let h = 2166136261; for (const c of txt(t)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
const valido = slug => typeof slug === "string" && RX_SLUG.test(slug) && Object.prototype.hasOwnProperty.call(NOMES, slug);
const nomeDe = slug => slug === CENTRAL.slug ? CENTRAL.nome : slug === CENTRAL_SUNA.slug ? CENTRAL_SUNA.nome : (valido(slug) ? NOMES[slug] : "");
// A reserva sem o campo: lista[fnv1a32(sid.trim().toLowerCase()) % N], N = 64 (pode repetir entre sessões até o agente novo
// chegar; o reserva_sem_mapa do personagens-casos.json conta % 64 desde 17/12);
// 09/12: caindo num reservado (o Gaara é do Kazekage), o próximo da lista que não é (o reserva do web/naruto.js e o
// personagens.reserva do PC: o mesmo algoritmo, na ordem do arquivo)
function reserva(sid) {
  const k = txt(sid).trim().toLowerCase();
  if (!k) return "";
  let i = fnv(k) % N;
  for (let n = 0; n < N; n += 1, i = (i + 1) % N) if (!RESERVADOS.includes(LISTA[i].slug)) return LISTA[i].slug;
  return "";
}
const indiceDe = sid => { const k = txt(sid).trim().toLowerCase(); return k ? fnv(k) % N : -1; };

// ---- 2. o rótulo (§3) ------------------------------------------------------------------------------------------------
// O começo «<Projeto><separador>» sai (contando por code point; o separador e os que vêm colados a ele também)
function semProjetoNoComeco(t, pj) {
  if (!t || !pj) return t;
  const cps = Array.from(t), n = Array.from(pj).length;
  if (cps.length <= n || !SEP_PROJETO.has(cps[n]) || !igual(cps.slice(0, n).join(""), pj)) return t;
  if (SEP_COM_ESPACO.has(cps[n]) && n + 1 < cps.length && cps[n + 1] !== " ") return t;   // «trancoso-vistas»: fica
  return umaLinha(cps.slice(n).join("").replace(RX_SEP_COMECO, ""));
}
// O que está fazendo: sem o spinner do começo, os espaços juntados, sem o «(Projeto)» do fim, sem o «Projeto » do
// começo, vazio quando é o nome do personagem ou o projeto, e cortado em 40 letras (no último espaço até a posição 40,
// se ele estiver da 20 em diante).
function curta(tarefa, nome, projeto) {
  let t = umaLinha(txt(tarefa).replace(/^[^\p{L}\p{N}_(\[]+/u, ""));
  const pj = umaLinha(projeto);
  if (pj) {
    const fim = `(${pj})`;
    if (t.length >= fim.length && igual(t.slice(t.length - fim.length), fim)) t = umaLinha(t.slice(0, t.length - fim.length));
    t = semProjetoNoComeco(t, pj);
  }
  if (!t || igual(t, nome) || (pj && igual(t, pj))) return "";
  const cps = Array.from(t);
  if (cps.length <= TAREFA_MAX) return t;
  const espaco = cps.lastIndexOf(" ", TAREFA_MAX);
  const corte = espaco >= CORTE_MIN ? espaco : TAREFA_MAX;
  return cps.slice(0, corte).join("").replace(/[\s,;:\-·]+$/u, "") + "…";
}
function rotulo(nome, tarefa, projeto) {
  const n = umaLinha(nome), t = curta(tarefa, n, projeto), pj = umaLinha(projeto);
  return `${n}${t ? ` - ${t}` : ""}${pj ? ` (${pj})` : ""}`;
}

// ---- 2b. o assunto (18/12, o contrato dos nomes, §8) ------------------------------------------------------------------
// O tarefas.humanizar do PC: «trancoso-360-altos» -> «Trancoso 360 altos»; «kpi-do-dia» -> «KPI do dia»; «maquina» ->
// «Máquina» (as palavras pelo - _ e espaço; a 1ª letra maiúscula; até 60 letras)
function humanizar(nome) {
  const palavras = txt(nome).split(/[-_\s]+/u).filter(Boolean);
  if (!palavras.length) return "";
  const s = palavras.map(p => { const k = p.toLowerCase(); return SIGLAS.has(k) ? p.toUpperCase() : (ACENTOS[k] || p); }).join(" ");
  return Array.from(s.charAt(0).toUpperCase() + s.slice(1)).slice(0, 60).join("");
}
// O cortar do PC (personagens.cortar): até n letras por code point; acima, no último espaço até a posição n (se ele estiver
// da 20 em diante; senão, seco em n), sem «,;:-·» e espaço no fim, e o «…»
function cortarNoEspaco(t, n) {
  const cps = Array.from(txt(t));
  if (cps.length <= n) return cps.join("");
  const k = cps.slice(0, n + 1).lastIndexOf(" ");
  const pedaco = cps.slice(0, k >= CORTE_MIN ? k : n).join("");
  return (pedaco.replace(/[\s,;:\-·]+$/u, "") || cps.slice(0, n).join("")) + "…";
}
// O «assunto» de uma ninja (o personagens.assunto do PC): o nome técnico da sessão em palavras (sem o spinner do começo,
// humanizado), sem o projeto do começo (o mesmo projeto curto da cor), até 40 letras com o «…»; vazio depois disso: o
// projeto. «trancoso-360-altos» + «Trancoso» -> «360 altos». Só para ler.
function assunto(nomeSessao, projeto) {
  const pj = umaLinha(projeto);
  let t = humanizar(umaLinha(txt(nomeSessao).replace(/^[^\p{L}\p{N}_(\[]+/u, "")));
  if (pj) t = semProjetoNoComeco(t, pj);
  const s = umaLinha(t) || pj;
  return Array.from(s).length <= ASSUNTO_MAX ? s : cortarNoEspaco(s, ASSUNTO_MAX - 1);
}
// O assunto que veio de fora (o agente, o "nomes"): uma linha, sem controle, até 40 letras (o agente já cortou)
const assuntoDeFora = v => typeof v === "string" ? cortar(v, ASSUNTO_MAX) : "";

// ---- 3. o personagem de uma sessão -------------------------------------------------------------------------------------
const avatar = slug => slug === CENTRAL.slug ? HOKAGE.p : slug === CENTRAL_SUNA.slug ? KAZEKAGE.p
  : (valido(slug) ? `${PASTA_AVATAR}${slug}.webp` : "");
// As fotos da central (a de Konoha, o Naruto Hokage; a de Suna, o Kazekage) e a aura (a «skill de Hokage»), que é SÓ da de
// Konoha, como no PC (o naruto.js põe o pr-hokage só com p === "naruto")
const fotoCentral = q => obj(q) && q.slug === CENTRAL_SUNA.slug ? KAZEKAGE : HOKAGE;
const ehHokage = q => obj(q) && q.central === true && q.slug === CENTRAL.slug;
const ehKazekage = q => obj(q) && q.central === true && q.slug === CENTRAL_SUNA.slug;
const ehRaikage = q => obj(q) && q.central === true && q.slug === CENTRAL_KUMO.slug;   // 19/12: a central da Kumo
// O mapa das sessões dos outros PCs (o cético de 08/12): o konoha do WIN dá personagem também às sessões do notebook, e o
// agente do notebook (sem konoha) publica sem os campos; o agente do WIN publica o mapa em hoje.painel.personagens
// ({v: 1, sessoes: {sid: {p, r}}}, o personagens_celular.no_painel). {sid em minúsculas: {p, r}} de todos os PCs (o
// primeiro que tem o sid vale), só com slug da lista e sid limpo, até MAPA_MAX.
function mapaDosPcs(pcs) {
  const saida = Object.create(null);
  let n = 0;
  for (const p of Array.isArray(pcs) ? pcs : obj(pcs) ? Object.values(pcs) : []) {
    const b = obj(p) && obj(p.hoje) && obj(p.hoje.painel) ? p.hoje.painel.personagens : null;
    if (!obj(b) || b.v !== 1 || !obj(b.sessoes)) continue;
    for (const [k, v] of Object.entries(b.sessoes)) {
      const sid = txt(k).trim().toLowerCase();
      if (n >= MAPA_MAX) return saida;
      if (!RX_SID.test(sid) || saida[sid] || !obj(v) || !valido(v.p)) continue;
      saida[sid] = {p: v.p, r: typeof v.r === "string" ? cortar(v.r, ROTULO_MAX) : "", a: assuntoDeFora(v.a)};   // 18/12: e o assunto
      n += 1;
    }
  }
  return saida;
}
// 18/12 (o contrato dos nomes, §8): o "nomes" que o konoha de cada PC publica (hoje.painel.personagens.nomes: {nome em
// minúsculas: {p, nome, assunto}}, todos os nomes de cada ninja viva daquele PC: o do Herdr, o do Claude Code, que é o
// from-name do recado na central, e o da sessão de fundo; a central com o p "naruto" ou "kazekage"). Devolve {porPc: {PC em
// minúsculas: {nome: {p, assunto}}}, todos: {nome: {p, assunto}}}: só o slug da lista ou o de uma central, a chave limpa;
// o nome que dois PCs dão a ninjas diferentes sai de "todos" (fica no do PC). O nome que se vê é o da lista (nunca o texto
// que veio).
const chaveNome = t => umaLinha(t).toLowerCase();
const pDoNome = p => (valido(p) || CENTRAIS.includes(p)) ? p : "";
function nomesDosPcs(pcs) {
  const porPc = Object.create(null), todos = Object.create(null), brigou = new Set();
  let total = 0;
  for (const p of Array.isArray(pcs) ? pcs : obj(pcs) ? Object.values(pcs) : []) {
    const b = obj(p) && obj(p.hoje) && obj(p.hoje.painel) ? p.hoje.painel.personagens : null;
    if (!obj(b) || b.v !== 1 || !obj(b.nomes)) continue;
    const pc = txt(p.pc).trim().toLowerCase(), deste = porPc[pc] || (porPc[pc] = Object.create(null));
    let n = 0;
    for (const [k0, v] of Object.entries(b.nomes)) {
      if (n >= NOMES_MAX || total >= NOMES_TOTAL) break;
      const k = chaveNome(k0);
      if (!k || Array.from(k).length > NOME_CHAVE_MAX || /[\\/]/.test(k) || k !== umaLinha(k0).toLowerCase() || !obj(v)) continue;
      const slug = pDoNome(v.p);
      if (!slug || deste[k]) continue;
      const e = {p: slug, assunto: assuntoDeFora(v.assunto)};
      deste[k] = e;
      n += 1; total += 1;
      if (brigou.has(k)) continue;
      if (todos[k] && todos[k].p !== slug) { delete todos[k]; brigou.add(k); }
      else if (!todos[k]) todos[k] = e;
    }
  }
  return {porPc, todos};
}
// O personagem de uma ninja pelo nome (o from-name do recado, o nome do prefixo «Da sessão X do PC»): no "nomes" do PC de
// quem fala primeiro, senão no de todos. null sem achar. A central ("naruto"/"kazekage") vem com central: true.
function daNome(nomes, nome, pc) {
  if (!obj(nomes)) return null;
  const k = chaveNome(nome);
  if (!k) return null;
  const doPc = obj(nomes.porPc) ? nomes.porPc[txt(pc).trim().toLowerCase()] : null;
  const e = (doPc && doPc[k]) || (obj(nomes.todos) ? nomes.todos[k] : null);
  if (!obj(e) || !pDoNome(e.p)) return null;
  const central = CENTRAIS.includes(e.p), nm = nomeDe(e.p);
  const a = e.assunto || (central ? ASSUNTO_CENTRAL[e.p] : "");
  const rot = central ? rotulo(nm, ASSUNTO_CENTRAL[e.p], e.p === CENTRAL_SUNA.slug ? "Suna" : "") : a ? `${nm} - ${a}` : nm;
  return {slug: e.p, nome: nm, rotulo: rot, assunto: a, avatar: avatar(e.p), central, doPc: true, reserva: false, porNome: true};
}
// 29/12 (pedido do Arthur às 13h36, pelo Konoha: «aqui é a Karin, use a imagem da ninja karin»; a conversa do Claude Desktop
// «AGENTE DE VENDAS (KARIN)» saía com o ninja de antes, a senhora de cabelo cinza do hash do nome): o nome com um personagem
// da lista entre parênteses NO FIM vale como o rosto e o nome dele. A mesma regra do entreParenteses do web/naruto.js do PC,
// conferida pelos casos comuns (o «entre_parenteses» do personagens-casos.json): o nome (uma linha) termina em «(X)», sem
// outro parêntese dentro; X, sem acento e sem diferença de maiúscula, é o nome («Rock Lee») ou o slug («rock-lee») de uma das
// sorteáveis (a central e o Gaara do Kazekage não entram); o assunto é o que vem antes («AGENTE DE VENDAS»). Sem regex que
// volte atrás (o lastIndexOf). null sem achar (o de antes).
const PAREN_MAX = 40;
const chaveParen = t => umaLinha(txt(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "")).toLowerCase();
function entreParenteses(nome) {
  const t = umaLinha(nome);
  if (!t.endsWith(")")) return null;
  const a = t.lastIndexOf("(");
  if (a < 0) return null;
  const dentro = t.slice(a + 1, -1);
  if (dentro.includes(")")) return null;
  const k = chaveParen(dentro);
  if (!k || Array.from(k).length > PAREN_MAX) return null;
  const e = SORTEAVEIS.find(x => chaveParen(x.nome) === k || x.slug === k.replace(/ /g, "-"));
  if (!e) return null;
  const ass = umaLinha(t.slice(0, a));
  return {slug: e.slug, nome: e.nome, rotulo: ass ? `${e.nome} - ${ass}` : e.nome, assunto: ass, avatar: avatar(e.slug),
    central: false, doPc: false, reserva: false, porNome: true, porParentese: true};
}
// A sessão do Hokage pelo nome (o konoha tira do mapa e dá o Naruto: personagens.e_maestro)
const ehMaestro = s => obj(s) && RX_MAESTRO.test(umaLinha(s.nome || s.titulo));
// O PC da central: o notebook (a regra do galeria.py:408: "notebook" no nome ou no PC, ou "192" no PC; e o SEAZONE…)
function doNotebook(s) {
  if (!obj(s)) return false;
  const pc = txt(s.pc), nome = txt(s.nome).toLowerCase();
  return /^SEAZONE/i.test(pc) || pc.includes("192") || /notebook/i.test(pc) || nome.includes("notebook");
}
// null (pessoal: sem personagem nem rótulo, §2) ou {slug, nome, rotulo, avatar, central, doPc}. o = {central: bool,
// pcRotulo ("Suna" na central do notebook, §3; "notebook", o de antes, vale igual), notebook: bool (o mesmo, sem o
// texto), projeto: o nome curto do projeto (Trancoso…) ou "", pessoal: bool, tarefa: o que mostrar como "o que está
// fazendo" (sem ele, s.titulo || s.nome), mapa: o mapaDosPcs (sem o campo na sessão, o sid procurado nele antes da
// reserva)}. doPc: o rótulo veio do PC. A central de Konoha (o WIN) é o Naruto, «Naruto - Hokage»; a de Suna (o
// notebook) é o Kazekage, «Gaara - Kazekage (Suna)» (09/12; o personagens.rotulo_central e o central_de do PC).
// 18/12 (o contrato dos nomes, §8): mais {assunto, reserva}. assunto: o que o PC mandou (s.assunto, ou o "a" do mapa), senão
// o feito aqui do nome técnico da sessão (o s.nome; sem ele, o título) com o projeto; a central: «Hokage» (Suna:
// «Kazekage»). reserva: o personagem saiu da reserva pelo sid (o PC não disse qual é: pode ser outro que o do PC).
// 19/12 (§8.2): a central da Kumo (pcRotulo «Kumo», o KonohaVilas.curto da VPS; «Kumogakure» vale igual) é o Raikage, sem
// avatar: {slug "raikage", nome "Raikage", rotulo "Raikage (Kumo)", assunto "Kumo", avatar ""}. Antes, ela saía Naruto.
const RX_SUNA = /^(?:suna|notebook)$/i, RX_KUMO = /^kumo(?:gakure)?$/i;
function daSessao(s, o = {}) {
  o = o || {};
  if (!obj(s) || o.pessoal || s.pessoal === true) return null;
  const projeto = cortar(o.projeto, PROJETO_MAX);
  if (o.central) {
    if (o.notebook === true || RX_SUNA.test(umaLinha(o.pcRotulo))) {
      return {slug: CENTRAL_SUNA.slug, nome: CENTRAL_SUNA.nome, rotulo: rotulo(CENTRAL_SUNA.nome, CENTRAL_SUNA.titulo, "Suna"),
        assunto: ASSUNTO_CENTRAL.kazekage, avatar: KAZEKAGE.p, central: true, doPc: false, reserva: false};
    }
    if (RX_KUMO.test(umaLinha(o.pcRotulo))) {
      return {slug: CENTRAL_KUMO.slug, nome: CENTRAL_KUMO.nome, rotulo: rotulo(CENTRAL_KUMO.nome, CENTRAL_KUMO.titulo, "Kumo"),
        assunto: ASSUNTO_CENTRAL.raikage, avatar: "", central: true, doPc: false, reserva: false};
    }
    return {slug: CENTRAL.slug, nome: CENTRAL.nome, rotulo: rotulo(CENTRAL.nome, "Hokage", cortar(o.pcRotulo, PROJETO_MAX)),
      assunto: ASSUNTO_CENTRAL.naruto, avatar: HOKAGE.p, central: true, doPc: false, reserva: false};
  }
  const m = !valido(s.personagem) && obj(o.mapa) ? o.mapa[txt(s.id).trim().toLowerCase()] : null;
  if (obj(m) && valido(m.p)) s = Object.assign({}, s, {personagem: m.p, rotulo: m.r || "", assunto: m.a || ""});
  const doPc = valido(s.personagem);
  const slug = doPc ? s.personagem : reserva(s.id);
  if (!slug) return null;
  const nome = NOMES[slug];
  const vindo = doPc && typeof s.rotulo === "string" ? cortar(s.rotulo, ROTULO_MAX) : "";
  const tarefa = o.tarefa != null ? o.tarefa : (s.titulo || s.nome);
  // 19/12 (os prints da Kumo: «Konohamaru 1219 003000 kit»): o assunto que a sessão publica vale também sem o personagem
  // do PC (a ninja da Kumo publica o título da tarefa e não tem konoha); antes só valia com o doPc, e a da Kumo mostrava o
  // ID da tarefa em palavras. Nos PCs nada muda: o agente só publica o assunto junto do personagem
  const ass = assuntoDeFora(s.assunto) || assunto(s.nome || s.titulo, projeto);
  return {slug, nome, rotulo: vindo || rotulo(nome, tarefa, projeto), assunto: ass, avatar: avatar(slug), central: false, doPc: !!vindo,
    reserva: !doPc};
}
// 19/12 (os prints da Kumo: duas ninjas «Shikamaru»; o pedido «nenhuma ninja da Kumo repete nome com outra da Kumo e, se
// der, nem com as de Konoha e Suna»): o agente da Kumo dá a cada ninja dela um personagem só dela (o kumo_agente.NomesNinjas,
// cópia do konoha §2), mas a Kumo não tem metade da lista (o konoha dá a Konoha as posições pares e a Suna as ímpares,
// DUAS-VILAS.md), então o dela pode ser o de uma ninja dos PCs na tela. SÓ PARA LER: a ninja da Kumo cujo personagem já
// está numa ninja dos PCs (ou em outra da Kumo, o caso da reserva pelo id do agente antigo) anda para o próximo da lista
// que ninguém na tela usa; a que não repete fica com o dela (passo 1 antes do 2: a que anda nunca toma o de outra).
// kumo: [{id, p}] na ordem da linha; usados: os slugs das ninjas dos PCs na tela (array ou Set). Devolve {id: slug} só
// das que mudam.
function semRepetir(kumo, usados) {
  const fora = new Set(usados instanceof Set ? usados : Array.isArray(usados) ? usados : []);
  const tomados = new Set(fora), andar = [], out = {};
  for (const x of Array.isArray(kumo) ? kumo : []) {
    if (!obj(x) || !txt(x.id) || !valido(x.p)) continue;
    if (tomados.has(x.p)) andar.push(x); else tomados.add(x.p);
  }
  for (const x of andar) {
    const i0 = SORTEAVEIS.findIndex(p => p.slug === x.p);
    for (let n = 1; n < SORTEAVEIS.length; n += 1) {
      const c = SORTEAVEIS[(i0 + n) % SORTEAVEIS.length].slug;
      if (!tomados.has(c)) { out[txt(x.id)] = c; tomados.add(c); break; }
    }
  }
  return out;
}

// ---- 4. o HTML do retrato (a página põe; o texto de fora por esc) ----------------------------------------------------
// A reserva de um personagem sem o arquivo novo (o cético de 08/12: a galeria, o topo, as Tarefas e o Foco pediam o
// rostos/naruto/<slug>.webp sem reserva e, sem a arte publicada, mostravam a imagem quebrada): um dos ninjas de antes
// (rostos/ninja-NN.webp, os 37 que já estão no app), sempre o mesmo para o mesmo personagem (o FNV do slug).
const ninjaDe = slug => valido(slug) ? `rostos/ninja-${String(fnv(slug) % NINJAS + 1).padStart(2, "0")}.webp` : "";
// Os arquivos que não abriram nesta página: o retrato seguinte já nasce com a reserva (sem pedir de novo o que deu 404 a
// cada redesenho; o sw.js não guarda o 404). Some ao recarregar a página (a arte publicada depois aparece).
const falhou = new Set();
const FALHOU_MAX = 200;
// A <img> do personagem com a reserva: o data-reserva é o rosto de antes (o ninja do grupo, o ninja do personagem ou o
// rosto do Hokage), que o ligar() põe no lugar quando o arquivo novo não abre (os avatares chegam depois da página).
// o = {lado, classe, reserva, alt}
function imgHtml(q, o = {}) {
  if (!obj(q) || !q.avatar) return "";
  const lado = Math.max(8, Math.min(192, Math.floor(Number(o.lado) || 36)));
  let src = q.central && lado > 96 ? fotoCentral(q).g : q.avatar;   // 09/12: o Kazekage na de Suna
  let res = txt(o.reserva) || (q.central ? (lado > 96 ? HOKAGE_ANTES.g : HOKAGE_ANTES.p) : ninjaDe(q.slug));
  if (res && falhou.has(src)) { src = res; res = ""; }
  return `<img${o.classe ? ` class="${esc(o.classe)}"` : ""} src="${esc(src)}"${res ? ` data-reserva="${esc(res)}"` : ""}`
    + ` alt="${esc(o.alt || "")}" width="${lado}" height="${lado}" decoding="async" draggable="false">`;
}
// O retrato da central com a «skill de Hokage» (§6): a aura só quando ela trabalha (a mesma fonte do estado que a página
// já usa: o s.estado da central). Parada: o retrato sem efeito. 09/12: a aura é só do Hokage de Konoha (o Naruto), como
// no PC; o Kazekage de Suna fica com o retrato limpo (pn-kazekage, sem pn-hokage nem pn-trabalha).
// 19/12 (§8.2): a central sem avatar (o Raikage, até a arte dele chegar) mostra o selo ⚡ no lugar da imagem, o mesmo do
// kages.js (o .kg-raio); sem a aura, que é só do Hokage.
function retratoHtml(q, o = {}) {
  if (!obj(q)) return "";
  const hokage = !!q.central && q.slug === CENTRAL.slug, kaze = !!q.central && q.slug === CENTRAL_SUNA.slug;
  const raio = !!q.central && !q.avatar;
  const trabalha = !!(hokage && o.trabalhando);
  const lado = Math.max(8, Math.min(192, Math.floor(Number(o.lado) || 36)));
  return `<span class="pn-retrato${hokage ? " pn-hokage" : kaze ? " pn-kazekage" : raio ? " pn-raio" : ""}${trabalha ? " pn-trabalha" : ""}${o.classe ? " " + esc(o.classe) : ""}"`
    + ` style="--pn-lado:${lado}px" aria-hidden="true">${raio ? `<span class="pn-selo">⚡</span>` : imgHtml(q, {lado, reserva: o.reserva})}</span>`;
}

// ---- 5. a tela -------------------------------------------------------------------------------------------------------
// A aura: um brilho laranja que pulsa (::before) e um arco que gira devagar (::after), fora do retrato (inset negativo),
// sem cobrir o rosto nem o texto (pointer-events:none, atrás pelo z-index). Reduzir movimento: só o brilho, parado.
const CSS = `
.pn-retrato{position:relative;display:inline-grid;place-items:center;flex:none;width:var(--pn-lado,36px);height:var(--pn-lado,36px);border-radius:50%;isolation:isolate;vertical-align:middle}
.pn-retrato img{display:block;width:100%;height:100%;border-radius:50%;object-fit:cover;background:#1E2C4D;-webkit-user-drag:none;user-select:none}
.pn-retrato.pn-trabalha::before,.pn-retrato.pn-trabalha::after{content:"";position:absolute;border-radius:50%;pointer-events:none;z-index:-1}
.pn-retrato.pn-trabalha::before{inset:-3px;box-shadow:0 0 0 2px rgba(255,146,43,.75),0 0 10px 3px rgba(255,122,24,.6),0 0 18px 6px rgba(255,170,64,.28);animation:pn-pulsa 1.9s ease-in-out infinite}
.pn-retrato.pn-trabalha::after{inset:-6px;background:conic-gradient(from 0deg,rgba(255,170,64,0) 0 55%,rgba(255,170,64,.95) 78%,rgba(255,236,190,.95) 84%,rgba(255,170,64,0) 92%);-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 2.5px),#000 calc(100% - 2px));mask:radial-gradient(farthest-side,transparent calc(100% - 2.5px),#000 calc(100% - 2px));animation:pn-gira 7s linear infinite}
@keyframes pn-pulsa{0%,100%{opacity:.55;transform:scale(.97)}50%{opacity:1;transform:scale(1.03)}}
@keyframes pn-gira{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.pn-retrato.pn-trabalha::before{animation:none;opacity:.9;transform:none}.pn-retrato.pn-trabalha::after{animation:none;display:none}}
.pn-retrato.pn-raio{background:rgba(170,150,255,.22);box-shadow:0 0 0 1.5px rgba(211,198,255,.45)}
.pn-selo{font-size:calc(var(--pn-lado,36px) * .55);line-height:1;user-select:none}
.pn-topo{flex:none;display:grid;place-items:center;padding:6px;margin:-6px -2px -6px -6px}
.gs-leg .pn-retrato{margin-right:6px;vertical-align:-4px}
.trf-nome .pn-retrato{margin-right:6px;vertical-align:-4px}
.fc-quem{display:inline-grid;margin-right:5px;vertical-align:-3px}
`;
function instalarCss(d) {
  d = d || (typeof document !== "undefined" ? document : null);
  if (!d || !d.head || !fn(d.createElement) || d.getElementById("estiloPersonagens")) return;
  const s = d.createElement("style");
  s.id = "estiloPersonagens";
  s.textContent = CSS;
  d.head.appendChild(s);
}
// A <img data-reserva> que não abriu troca para a reserva, uma vez (o "error" não sobe: escuta na captura do documento)
function trocarPelaReserva(el) {
  if (!el || el.tagName !== "IMG" || !el.dataset || !el.dataset.reserva) return false;
  const r = el.dataset.reserva, src = el.getAttribute("src");
  delete el.dataset.reserva;
  if (src === r) return false;
  if (src) { if (falhou.size >= FALHOU_MAX) falhou.clear(); falhou.add(src); }
  el.setAttribute("src", r);
  return true;
}
const ligados = new WeakSet();
function ligar(d) {
  d = d || (typeof document !== "undefined" ? document : null);
  if (!d) return;
  instalarCss(d);
  if (ligados.has(d) || !fn(d.addEventListener)) return;
  ligados.add(d);
  d.addEventListener("error", e => { trocarPelaReserva(e && e.target); }, true);
}

const Personagens = {CENTRAL, CENTRAL_SUNA, CENTRAL_KUMO, RESERVADOS, LISTA, SORTEAVEIS, N, NOMES, HOKAGE, HOKAGE_ANTES, KAZEKAGE, TAREFA_MAX, ROTULO_MAX, NINJAS,
  MAPA_MAX, ASSUNTO_MAX, NOMES_MAX, NOMES_TOTAL, CENTRAIS, ASSUNTO_CENTRAL, CSS, fnv, valido, nomeDe, reserva, indiceDe, semProjetoNoComeco, curta,
  rotulo, humanizar, cortarNoEspaco, assunto, avatar, fotoCentral, ehHokage, ehKazekage, ehRaikage, mapaDosPcs, nomesDosPcs, daNome,
  entreParenteses, ehMaestro, doNotebook, daSessao, semRepetir, ninjaDe, imgHtml, retratoHtml, instalarCss,
  trocarPelaReserva, ligar, esc, umaLinha, cortar, _esquecerFalhas() { falhou.clear(); }};
if (typeof module !== "undefined" && module.exports) module.exports = Personagens;
else raiz.Personagens = Personagens;
})(typeof window !== "undefined" ? window : globalThis);
