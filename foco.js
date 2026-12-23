// Seaninho no celular: o painel «🎯 Foco · Trancoso, 4 imagens» no alto do Início (08/12/2026; pedido do Arthur às 06h16,
// cobrado às 06h52: «e os cards com as imagens fixadas na tela?»). Pela regra "Monitor e celular compatíveis", é o MESMO
// painel da Orquestradora do PC (C:\dev\konoha-local, web/foco.js e web/foco.css; o manifesto no docs/FOCO-IMAGENS.md de
// lá): as 4 imagens em que estamos trabalhando, cada uma na versão mais nova do processo, com o selo da etapa em cor, a
// linha de estado («modelo v2l2 montando», «render na fila», «no revisor», «nas Prévias»), o PC, o «há N» e o nome do
// arquivo. Tocar abre a tela «antes × agora» (v47, 11/12: o slider por padrão, «Lado a lado» e «Só a final», o toque
// longo como o botão direito; ver «a comparação», abaixo); de lá, a imagem grande abre no visor de foto do app (marcar.js).
// "Não crie, copie":
//   - os quadros copiam os do foco.css do PC (que copiam a grade de revisão do Frame.io): a imagem inteira num fundo
//     neutro, o rótulo da vista no canto de cima à esquerda, o selo de status colorido no da direita («cru», «no revisor»,
//     «aprovada»), o nome do arquivo e o «PC · há N min» embaixo; as cores de cada etapa são as de lá (--fc-c), no tom do
//     vidro escuro do app;
//   - a linha de estado copia a .fc-linha do PC (a linha fina no pé da imagem), aqui logo abaixo dela (a 390 px o quadro
//     tem ~170 px: em cima da imagem ela cobriria metade); a da reprovada é a fita vermelha do Frame.io;
//   - o antes × depois copia o «Compare versions» do Frame.io no visor do app (marcar.js: a faixa de miniaturas embaixo,
//     deslizar para o lado), aberto na versão de agora;
//   - a fila das miniaturas (2 por vez, a que falhou espera 1 min) é a do Andamento (andamento.js, vigiar);
//   - o «há N» é o ha() do tarefas.js daqui (o do Konoha).
// Fonte: hoje.painel.foco de cada PC (o foco_celular.py do agente, que lê o foco-imagens.json do Konoha). Sem o campo
// (agente antigo, ou o PC sem o manifesto), o bloco não aparece. Com os dois PCs publicando, cada vista mostra a versão
// mais nova dos dois. Só lê: nada aqui grava, manda ou apaga. Todo texto de fora entra por esc(). As contas e o HTML são
// puros (testados no Node: test_foco.cjs); a tela (pintar, ligar) só no navegador (test_web_foco.py).
// (10/12) Embaixo de cada imagem, o andamento daquela vista e daquele cenário (o estado, as marcas com ✓, quem faz e a
// previsão), até 5 linhas, e o «ver tudo» (a seção «o andamento de cada vista», mais abaixo).
// (21/12; Arthur 17/12, 09h11: «Retira essa parada de "telhado"») Uma imagem por vista, como o Foco do Konoha 08ed63b: o
// quadro leva o nome que o agente manda (a base, «V3»), sem a etiqueta «telhado», sem o lugar vazio «sem versão com telhado
// ainda» e sem cenário; os dois cenários lado a lado («V3» e «V3·02») só com o interruptor gravado à mão no manifesto.
(function (raiz) {
"use strict";

const ETAPAS = ["modelo", "cru", "revisor", "reprovada", "aprovada", "previas"];
const ROTULOS = {modelo: "modelo", cru: "cru", revisor: "no revisor", reprovada: "reprovada", aprovada: "aprovada", previas: "nas Prévias"};
const DICAS = {modelo: "Modelo: o 3D antes do render", cru: "Cru: o render saiu, ainda sem revisão", revisor: "No revisor: esperando a conferência",
  reprovada: "Reprovada pelo revisor", aprovada: "Aprovada pelo revisor", previas: "Nas Prévias: já foi para o painel de prévias"};
const TITULO = "Foco · Trancoso, 4 imagens";
const RX_FOTO = /^[0-9a-f]{16,40}$/;
// (10/12) eram 12; o manifesto de hoje tem 16 (o VISTAS_MAX do foco_celular.py). (21/12, a central às 20h4x: «suba já, nos
// dois lados, de 24 para 60 [...] as vistas novas (P1 e P2 V3 a V6, BASE) estão ficando fora») 60, o mesmo do agente: o
// Konoha mostrava 34 às 20h40 e as 10 mais novas não chegavam. O juntar() conta as vistas dos dois PCs juntas.
const MAX_VISTAS = 60;
// (21/12) As miniaturas guardadas na memória da tela (o F.cache): eram 40, menos que os 60 quadros, e cada redesenho do
// bloco (o innerHTML novo) pedia de novo as que tinham saído. Cabem a de agora e a de antes de cada quadro
const MAX_MINIS = 2 * MAX_VISTAS;

const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]));
const umaLinha = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const curto = (s, n) => { const t = umaLinha(s); return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t; };
const obj = v => !!v && typeof v === "object" && !Array.isArray(v);
const arr = v => Array.isArray(v) ? v : [];
const fn = f => typeof f === "function";
const seg = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? (n > 1e11 ? n / 1000 : n) : 0; };
const painelDe = p => (p && p.hoje && obj(p.hoje.painel) && p.hoje.painel) || {};
// "aérea", "AEREA" e "Aérea " são a mesma vista (o chave_vista do foco.py)
const chaveVista = s => umaLinha(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const dois = n => String(n).padStart(2, "0");

// "06h40" (a hora local do aparelho; o PC e o celular estão no mesmo fuso); "07/12 · 22h40" quando não é de hoje
function quando(t, agora) {
  t = seg(t);
  if (!t) return "";
  const d = new Date(t * 1000), h = new Date(Number(agora) || Date.now()), hm = `${dois(d.getHours())}h${dois(d.getMinutes())}`;
  const hoje = d.getFullYear() === h.getFullYear() && d.getMonth() === h.getMonth() && d.getDate() === h.getDate();
  return hoje ? hm : `${dois(d.getDate())}/${dois(d.getMonth() + 1)} · ${hm}`;
}
// "agora", "há 40 s", "há 3 min", "há 2 h 05", "há 2 d" (o ha() do tarefas.js daqui). agora: ms.
function ha(t, agora) {
  t = seg(t);
  if (!t) return "";
  const s = Math.max(0, Math.round((Number(agora) || Date.now()) / 1000 - t));
  if (s < 5) return "agora";
  if (s < 60) return `há ${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  if (h < 24) return r ? `há ${h} h ${dois(r)}` : `há ${h} h`;
  return `há ${Math.floor(h / 24)} d`;
}

// ---- personagens 08/12 (docs/PERSONAGENS.md do konoha-local, §4) ---------------------------------------------------------
// O personagem da sessão que gravou a vista, SÓ quando a vista o traz (v.personagem, o slug da lista fixa, e v.quem, o
// rótulo «Personagem - … (Projeto)»): o retrato miúdo no pé do quadro e o rótulo na dica e na voz. Hoje o foco_celular.py
// não repassa a sessão da vista (o #71 a deixou fora): sem os campos, o quadro é o de sempre. O pers() é o de baixo (o
// do andamento, da linha viva; a junção de 17/12 tirou a cópia daqui).
function quemDe(v) {
  const P = pers();
  if (!P || !obj(v) || !P.valido(v.personagem)) return null;
  return {slug: v.personagem, nome: P.nomeDe(v.personagem), rotulo: curto(v.quem, 120) || P.nomeDe(v.personagem),
    avatar: P.avatar(v.personagem), central: false};
}

// (21/12) O motivo que a arrumação do PC de antes (o «só o telhado») gravou nas cópias da 01 para a ·02 («(só estava no
// cenário 01)», «só no cenário 01 desde …») vai à tela com a frase de agora: o motivo_tela do foco.py do Konoha 08ed63b
// (as mesmas duas trocas; o dado fica no manifesto). A prova com os dados reais de 21/12 achou o «(só estava no cenário 01)»
// na MILAGRES BASE V1 e na V2, que o Konoha já mostra como «(só estava na outra versão da vista)»
const MOTIVO_ANTIGO = [[/\(só estava no cenário 01\)/g, "(só estava na outra versão da vista)"],
  [/\bsó no cenário 01 desde\b/g, "só na outra versão da vista desde"]];
const motivoTela = s => MOTIVO_ANTIGO.reduce((t, [rx, novo]) => t.replace(rx, novo), String(s == null ? "" : s));

// ---- juntar os PCs ------------------------------------------------------------------------------------------------------
// Uma versão como veio do agente, conferida campo a campo (o que não é do formato sai); null quando não vale.
function versao(x) {
  if (!obj(x)) return null;
  const etapa = ETAPAS.includes(x.etapa) ? x.etapa : "";
  if (!etapa) return null;
  const foto = typeof x.foto === "string" && RX_FOTO.test(x.foto) ? x.foto : null;
  // ruim: o PC tentou e a imagem não abre (corrompida, cortada, grande demais): o quadro diz isso em vez do brilho de
  // «carregando» (o foco_celular.py manda "ruim": true com a foto null; vale até o arquivo mudar)
  const P = pers(), pn = P && P.valido(x.personagem) ? {personagem: x.personagem, quem: curto(x.quem, 120)} : {};   // personagens 08/12
  return {etapa, rotulo: ROTULOS[etapa], pc: curto(x.pc, 20), quando: seg(x.quando), motivo: curto(motivoTela(x.motivo), 200),
    nome: curto(x.nome, 120), foto, ruim: !foto && x.ruim === true, ...pn};
}

// ---- o andamento de cada vista (10/12) ------------------------------------------------------------------------------------
// Pedido do Arthur às 09h4x (no print da tela cheia do Foco do PC): «Quando abrir aqui, coloca embaixo o que está
// trabalhando nessa imagem para eu saber o que falta.» Embaixo de cada imagem, no lugar da linha velha do motivo, até 5
// linhas: o estado em palavras («em refação pelo 3D», «na fila do Blender em 2º», «na conferência», «para sua revisão»,
// «nas Prévias», «aprovada por você»), as marcas dele daquela vista e daquele cenário (○ falta, ✓ feita), quem faz (a ninja
// viva) com a previsão de chegada e o rodapé com «ver tudo (+N)» e «N de M feitas»; o «ver tudo» abre o resto ali mesmo (as
// outras marcas, a nota da imagem, o placar das Prévias e de onde vêm as marcas). O PC calcula (o foco_andamento.py do
// konoha-local, da MATRIZ e do PLACAR mais novos da coordenação e do painel Ajustes); o agente leva em v.andamento
// (foco_celular.py, limpar_andamento); aqui só se confere e desenha, com o texto que veio do PC e as mesmas frases da
// faixa dele (web/foco_andamento.js de lá: «N de M feitas», «chega ~10:40», «previsto ~10:40 (passou)», «ver tudo (+N)»,
// «fechar»).
// "Não crie, copie": a faixa do PC (que copia o checklist do Linear e a lista do comentário do Figma: ○ aberto, ✓ feito, o
// feito apagado e no fim, o «como» apagado depois do «·», o rosto de quem faz na última linha) e o «ver mais» das listas
// recolhidas do iOS (Lembretes): as primeiras linhas à mostra, o resto abre no lugar, sem trocar de tela.
// A 390 px a coluna tem ~150 px. As marcas ficam numa linha só, com «…». O que não pode sumir não corta (o cético de 10/12:
// a 390 px saíam «em refação com as sua…» e «Shikamaru · chega ~…»): o selo do estado (a .fa-chip do PC) quebra em até 2
// linhas; quem faz encolhe o nome com «…» e a hora nunca corta (a linha do Mail do iPhone: o remetente encolhe, a hora
// fica), e a previsão que não cabe nem assim desce para a linha de baixo; o detalhe da máquina («no Blender agora») vai ao
// lado do estado, como no PC, só quando cabe inteiro. Quem garante as 5 linhas é o ajustar(), depois de desenhar: mede as
// linhas de verdade e passa as últimas marcas à mostra para o «ver tudo (+N)». Aberto, tudo quebra e aparece inteiro.
const ESTADOS = {refacao: "em refação pelo 3D", refacao_3d: "em refação pelo 3D", fila: "na fila do Blender", conferencia: "na conferência",
  revisao: "para sua revisão", previas: "nas Prévias", aprovada: "aprovada por você", correcao: "em correção",
  reprovada: "reprovada na conferência", sem: "ainda sem imagem"};   // o ESTADOS do foco_andamento.py do PC
const AND_LINHAS = 5;
const AND_MARCAS_MAX = 12;
const AND_EXTRA_MAX = 3;
const RX_ESTADO = /^[a-z][a-z0-9_]{0,23}$/;
const texto = (s, n) => typeof s === "string" ? curto(s, n) : "";

// O andamento como veio do agente, conferido campo a campo; null quando não sobra nada para mostrar.
function andamentoDe(a) {
  if (!obj(a)) return null;
  const estado = typeof a.estado === "string" && RX_ESTADO.test(a.estado) ? a.estado : "";
  const estado_txt = texto(a.estado_txt, 60) || ESTADOS[estado] || "";
  const marcas = arr(a.marcas).filter(obj).map(m => {
    // o «como» da que falta; na feita, só a palavra da coordenação («corrigida»: a imagem nova já traz, falta conferir). A
    // marca até 120, o corte do PC (eram 90: o «ver tudo» mostrava «…casa do lixo…» onde o PC diz «…da entrada»)
    const x = {texto: texto(m.texto, 120), feita: m.feita === true}, como = texto(m.como, 90);
    return como ? {...x, como} : x;
  }).filter(m => m.texto).slice(0, AND_MARCAS_MAX);
  // a previsão: o texto do agente («~10:40») e os segundos (para o «(passou)»); por tolerância, o {txt, t} do PC
  const pv = obj(a.previsao) ? a.previsao : {txt: a.previsao, t: a.previsao_t};
  const previsao = texto(pv.txt, 24), previsao_t = previsao ? seg(pv.t) : 0;
  const quem = texto(a.quem, 90), detalhe = texto(a.detalhe, 80);
  if (!estado_txt && !detalhe && !marcas.length && !quem && !previsao) return null;
  const mais = Number.isInteger(a.mais) && a.mais > 0 ? Math.min(a.mais, 999) : 0;
  const extra = arr(a.extra).map(x => texto(x, 200)).filter(Boolean).slice(0, AND_EXTRA_MAX);
  // a conta do PC («N de M feitas» sobre todas as marcas, mesmo as que o teto do agente deixou lá); sem ela (o formato
  // curto), feitas = -1 e a página conta sobre as que vieram
  const total = Number.isInteger(a.total) && a.total >= marcas.length ? Math.min(a.total, 999) : 0;
  const feitas = total && Number.isInteger(a.feitas) && a.feitas >= 0 && a.feitas <= total ? a.feitas : -1;
  return {estado, estado_txt, detalhe, nota: texto(a.nota, 160), marcas, quem, personagem: personagemDe(a, quem), previsao, previsao_t, mais,
    fonte: texto(a.fonte, 80), extra, total, feitas};
}
// Os personagens (o personagens.js, que chega com a frente dos personagens do Naruto, a celular-noite-1012): sem ele na
// página, pers() é null e o andamento diz quem faz só em texto, sem o rosto (v48, 11/12: a main ainda não tem o arquivo).
function pers() {
  if (raiz.Personagens && fn(raiz.Personagens.valido)) return raiz.Personagens;
  if (typeof module !== "undefined" && module.exports && typeof require === "function") {
    try { return require("./personagens.js"); } catch (e) { /* sem o personagens.js: sem o rosto */ }
  }
  return null;
}
// (12/12) O aéreo 360 (o foco_360.js, com o Pannellum local): sem ele na página, a vista 360 vira um quadro comum com a
// equirretangular parada (a página de antes com o agente novo faz o mesmo)
function x360() {
  if (raiz.Foco360 && fn(raiz.Foco360.htmlQuadro)) return raiz.Foco360;
  if (typeof module !== "undefined" && module.exports && typeof require === "function") {
    try { return require("./foco_360.js"); } catch (e) { /* sem o foco_360.js */ }
  }
  return null;
}
// O rosto de quem faz: o slug que veio (a lista fixa do personagens.js) ou o nome do personagem no começo do «quem»
// («Sakura (Vistas 0712)» é a sakura); sem casar, sem rosto (nunca inventa)
function personagemDe(a, quem) {
  const P = pers();
  if (!quem || !P) return "";
  if (P.valido(a.personagem)) return a.personagem;
  for (const [slug, nome] of Object.entries(obj(P.NOMES) ? P.NOMES : {})) {
    if (nome && (quem === nome || quem.startsWith(nome + " ") || quem.startsWith(nome + "(")) && P.valido(slug)) return slug;
  }
  return "";
}
// A previsão como o PC escreve: «chega ~10:40»; depois de 2 min da hora, «previsto ~10:40 (passou)»; o texto que já vem
// com palavra vai como veio. semRelogio: sem o «(passou)» (a tela compara o HTML sem ele; o contar() escreve)
function previsaoTexto(a, agora, semRelogio) {
  if (!a || !a.previsao) return "";
  if (!/^[~\d]/.test(a.previsao)) return a.previsao;
  const passou = !semRelogio && a.previsao_t && (Number(agora) || Date.now()) / 1000 > a.previsao_t + 120;
  return passou ? `previsto ${a.previsao} (passou)` : `chega ${a.previsao}`;
}
// o que só o «ver tudo» mostra (o detalhe da máquina não: ele vai ao lado do estado, e o ajustar() mostra o «ver tudo»
// quando ele não coube)
const extrasDe = a => !!(a.nota || a.extra.length || a.fonte);
// As linhas (no máximo AND_LINHAS, o rodapé incluído), contando uma linha para cada parte: o estado, as primeiras marcas
// (as que faltam vêm antes), quem faz e o rodapé («ver tudo» e a contagem, quando há marcas ou o que abrir); o resto fica
// para o «ver tudo». Quando o selo ou quem faz quebra em 2 linhas na tela, o ajustar() tira as marcas a mais (aparar).
function linhasAnd(a) {
  const temQuem = !!(a.quem || a.previsao), temEst = !!(a.estado_txt || a.detalhe);
  const rodape = a.marcas.length > 0 || a.mais > 0 || extrasDe(a);
  const cabe = Math.max(0, AND_LINHAS - (temEst ? 1 : 0) - (temQuem ? 1 : 0) - (rodape ? 1 : 0));
  return {mostra: a.marcas.slice(0, cabe), resto: a.marcas.slice(cabe), temQuem, temEst, rodape};
}
// Quantas das marcas à mostra passam para o «ver tudo» para o andamento caber em AND_LINHAS, com as linhas de verdade de
// cada parte (n: {est, marcas, quem, pe}; o selo pode ter 2 e quem faz 2, ou 3 na coluna estreita sem rosto). Puro (o
// ajustar() mede; o Node testa).
const aparar = n => Math.max(0, Math.min(n.marcas | 0, (n.est | 0) + (n.marcas | 0) + (n.quem | 0) + (n.pe | 0) - AND_LINHAS));
const feitasDe = a => a.marcas.filter(m => m.feita).length;
// «N de M feitas»: a conta do PC quando veio (todas as marcas, mesmo as que ficaram no PC), senão as que vieram e o «mais»
function contaDe(a) {
  if (!a.marcas.length) return "";
  const m = a.total || a.marcas.length + a.mais;
  return `${Math.min(a.feitas >= 0 ? a.feitas : feitasDe(a), m)} de ${m} feitas`;
}
// O resumo de uma linha (a legenda do visor, a tela cheia do celular): «na fila do Blender em 2º · 1 de 7 feitas · falta:
// vasos na entrada; biriba · Sakura (Vistas 0712) · chega ~10:40»
function resumoAnd(a, agora) {
  if (!a) return "";
  const faltam = a.marcas.filter(m => !m.feita).slice(0, 3).map(m => m.texto);
  return [a.estado_txt, a.detalhe, contaDe(a), faltam.length ? `falta: ${faltam.join("; ")}` : "", a.quem, previsaoTexto(a, agora)]
    .filter(Boolean).join(" · ");
}
// (11/12, o 2º cético de 10/12) As linhas do andamento na legenda do visor, uma por parte, cada uma cortada com «…» por
// conta própria (o marcar.js, o subLinhas): o resumo numa linha só, colado no FIM da legenda, ficava inteiro fora da parte
// visível a 390 px (só «prévia pela IA · modelo v2l2 montand»). Na ordem da faixa do PC, com o que não pode cortar na
// frente de cada linha: o estado (e o detalhe da máquina); a previsão e quem faz («chega ~12:20 · Shikamaru»: a hora
// primeiro, a que cortava); a conta e o que falta; no fim, a linha da foto (o motivo, o PC, a hora e o arquivo).
function linhasVisor(a, agora) {
  if (!a) return [];
  const faltam = a.marcas.filter(m => !m.feita).slice(0, 3).map(m => m.texto);
  return [[a.estado_txt, a.detalhe], [previsaoTexto(a, agora), a.quem], [contaDe(a), faltam.length ? `falta: ${faltam.join("; ")}` : ""]]
    .map(l => l.filter(Boolean).join(" · ")).filter(Boolean);
}
const htmlMarca = m => `<span class="fc-and-l fc-and-m"${m.feita ? ' data-feita="1"' : ""}><i aria-hidden="true">${m.feita ? "✓" : "○"}</i>`
  + `<span class="fc-sr">${m.feita ? "feita: " : "falta: "}</span><span class="fc-and-t">${esc(m.texto)}</span>`
  + `${m.como ? `<span class="fc-and-como">${esc(m.como)}</span>` : ""}</span>`;
// O «quem» curto da linha fechada: sem o parêntese da frente («Sakura (Vistas 0712)» -> «Sakura»; o rosto já diz quem é); o
// inteiro fica na dica e no «ver tudo»
const quemCurto = q => String(q).replace(/\s*\([^()]*\)/g, "").trim() || String(q);
// «V3·02» -> «V3, cenário 02» (a voz do grupo, como a do PC). (21/12) Só no lado a lado (o interruptor), o único em que o
// quadro se chama pela chave: no padrão, uma por vista, o nome já é a base («V3») e a voz não fala de cenário
const nomeVoz = vista => { const m = /^(.+?)\s*·\s*0?2$/.exec(vista); return m ? `${m[1]}, cenário 02` : vista; };
// O bloco embaixo do quadro, fora do botão do quadro (o «ver tudo» é outro botão). aberto: o «ver tudo» já aberto.
// O «ver tudo» vai à mostra quando há o que abrir (marcas no resto, a nota, o placar, a fonte); sem isso, escondido no
// rodapé, e a tela o mostra se uma linha não coube inteira na coluna (o ajustar()). ctx: {agora, semRelogio}.
function htmlAndamento(v, aberto, ctx = {}) {
  const a = v.andamento;
  if (!a) return "";
  const {mostra, resto, temQuem, temEst, rodape} = linhasAnd(a), fora = resto.length + a.mais, abre = fora > 0 || extrasDe(a);
  const P = a.personagem ? pers() : null;
  // 1. o estado (o selo, até 2 linhas) e, ao lado, o detalhe da máquina («no Blender agora», «prévia · 08h25»), como no PC
  const est = !temEst ? "" : `<span class="fc-and-l fc-and-est">${a.estado_txt ? `<span class="fc-and-chip" title="${esc(a.estado_txt)}">${esc(a.estado_txt)}</span>` : ""}`
    + `${a.detalhe ? `<span class="fc-and-det" title="${esc(a.detalhe)}">${esc(a.detalhe)}</span>` : ""}</span>`;
  const prev = previsaoTexto(a, ctx.agora, ctx.semRelogio);
  const quem = !temQuem ? "" : `<span class="fc-and-l fc-and-quem">${P ? `<span class="fc-quem">${P.retratoHtml({slug: a.personagem,
    nome: P.nomeDe(a.personagem), avatar: P.avatar(a.personagem), central: false}, {lado: 16})}</span>` : ""}`
    + `${a.quem ? `<span class="fc-and-quem-t" title="${esc(a.quem)}">${esc(aberto ? a.quem : quemCurto(a.quem))}</span>` : ""}`
    + `${prev ? `<span class="fc-and-prev" data-fc-prev="${esc(a.previsao)}" data-fc-prev-t="${a.previsao_t || ""}">${esc(prev)}</span>` : ""}</span>`;
  const meio = !abre ? "" : `<span class="fc-and-resto"${aberto ? "" : " hidden"}>${resto.map(htmlMarca).join("")}`
    + `${a.mais ? `<span class="fc-and-l fc-and-pc">e mais ${a.mais} no PC</span>` : ""}`
    + `${a.nota ? `<span class="fc-and-l fc-and-x">${esc(a.nota)}</span>` : ""}`
    + a.extra.map(x => `<span class="fc-and-l fc-and-x">${esc(x)}</span>`).join("")
    + `${a.fonte ? `<span class="fc-and-l fc-and-x fc-and-fonte">${esc(a.fonte)}</span>` : ""}</span>`;
  // data-fc-fora: as marcas fora da vista pelo HTML (o ajustar() soma as que ele esconder); data-fc-oculto: o «ver tudo» que
  // o HTML escondeu (o ajustar() o mostra quando uma linha não coube inteira)
  const oculto = !abre && !aberto;
  // (v48) ctx.semBotao: a tela cheia (htmlComparar) mostra tudo aberto, sem o «ver tudo»/«fechar» (fica só a conta)
  const botao = ctx.semBotao ? "" : `<button type="button" class="fc-and-mais" data-fc-mais="${esc(v.vista)}" data-fc-fora="${fora}"${oculto ? ' data-fc-oculto="1"' : ""}`
    + ` aria-expanded="${aberto ? "true" : "false"}"${oculto ? " hidden" : ""}>${aberto ? "fechar" : fora ? `ver tudo (+${fora})` : "ver tudo"}</button>`;
  const conta = contaDe(a);
  const pe = `<span class="fc-and-pe">${botao}${conta ? `<span class="fc-and-conta">${esc(conta)}</span>` : ""}</span>`;
  return `<div class="fc-and" role="group" data-fa="${esc(a.estado || "outro")}"${aberto ? ' data-aberto="1"' : ""}`
    + ` aria-label="${esc(`O que está sendo feito na ${nomeVoz(v.vista)}`)}">`
    + est + mostra.map(htmlMarca).join("") + meio + quem + (rodape ? pe : botao) + `</div>`;
}
// (12/12, o cético) As vistas arquivadas (o «essas 8 que ja foram pode retirar» do Arthur) somem do Foco de TODOS os PCs:
// o agente de cada PC só filtra as do próprio manifesto, e o notebook com um manifesto seu (sem as arquivadas) as traria
// de volta pela união daqui. Cada PC manda os nomes (a base, só o nome: "arquivadas" no hoje.painel.foco), e a união deles
// vale para as vistas de todos. A chave é a da BASE dos dois lados (o foco.arquivada do PC): sem o «·02» (a chave do lado a
// lado) e sem o rótulo velho do «só o telhado» (semRotuloVelho, abaixo).
// (21/12; Arthur 17/12, 09h11: «Retira essa parada de "telhado", isso foi um cenário diferente que a gente fez outra vez e
// ficou fixo em todas as sessões, não sei por quê.») O agente novo (0.9.0.47, foco_celular.py sem o «só o telhado») manda o
// quadro com o NOME DA BASE («V3», «360 DRONE P1 LESTE»): uma imagem por vista, a ·02 no lugar da base, sem cenário. O
// agente de antes (até o 0.9.0.46) ainda manda «V3 · telhado» (o ROTULO_SO_CENARIO de 11/12), às vezes cortado em 24 letras
// («360 DRONE P1 LESTE · te…», «FAROL II CENÁRIO C100 ·…»). Enquanto um PC estiver com ele, a página tira esse rótulo e
// mostra só a base: o «telhado» não chega à tela, e a vista dele e a do agente novo são a mesma (a mesma chave).
const RX_CEN02 = /^(.+?)\s*·\s*0?2$/;
// (21/12, o fecho; o cético) também o « · cenário 01» do agente de antes (o ROTULO_SO_CENARIO["01"], com
// "cenarios_visiveis": ["01"] gravado), inteiro ou cortado («MILAGRES BASE V1 · cená…»), que a v58 tirava (ROTULOS_DO_QUADRO)
const RX_TELHADO_VELHO = /\s+·\s*(?:telhado|cenário 01|(?:t|te|tel|telh|telha|telhad|c|ce|cen|cená|cenár|cenári|cenário|cenário 0)?…)$/;
const semRotuloVelho = nome => umaLinha(nome).replace(RX_TELHADO_VELHO, "").trim();
function baseDe(nome) {
  const t = semRotuloVelho(nome), m = RX_CEN02.exec(t);
  return chaveVista(m ? m[1] : t);
}
// (21/12, o fecho da 2ª rodada; o cético) eram 64, as mais velhas do manifesto; o agente 0.9.0.47 manda as MAIS NOVAS
// primeiro, até 200 (o N_ARQUIVADAS do foco_celular.py, no teto de bytes dele): a vista arquivada hoje no Konoha não
// volta pelo Foco do outro PC. O agente de antes manda no máximo 64
const MAX_ARQUIVADAS = 200;   // por PC (o N_ARQUIVADAS do foco_celular.py)
function arquivadasDe(pubs) {
  const out = new Set();
  for (const x of pubs) {
    for (const n of arr(x.f.arquivadas).slice(0, MAX_ARQUIVADAS)) {
      const k = typeof n === "string" && n.length <= 120 ? baseDe(n) : "";
      if (k) out.add(k);
    }
  }
  return out;
}

// (21/12, o fecho; o cético) Dois PCs com o mesmo quadro: a ·02 da vista (o "c02" do agente novo) vence a 01 do outro PC,
// mesmo mais nova, como no manifesto de cada PC (a regra de 17/12: a vista com a ·02 mostra a ·02, e a 01 dela não volta;
// o Suna com só a 01 de uma vista não toma o quadro da ·02 do Konoha). Entre duas do mesmo tipo, como antes: a que tem
// imagem e, das duas com imagem, a mais nova.
function venceQuadro(item, ja) {
  if (!!item.c02 !== !!ja.c02) return !!item.c02;
  return !!((item.etapa && !ja.etapa) || (item.etapa && item.quando > ja.quando));
}

// pcs: os PCs da página (cada um com hoje.painel.foco); ctx: {online(pc)}. Devolve null (nenhum PC publica o foco) ou
// {titulo, gerado, vistas: [{vista, etapa, rotulo, pc, quando, motivo, nome, foto, ruim, anterior, _pub}], pcs, vivo}.
// Com dois PCs publicando, cada vista fica com a versão mais nova (o "quando"); a ordem e o título são os do PC que
// gravou o manifesto por último; vivo: algum PC que publica está ligado. (12/12) As arquivadas de qualquer PC saem das
// vistas de todos (arquivadasDe, acima).
function juntar(pcs, ctx = {}) {
  const online = fn(ctx.online) ? ctx.online : () => true;
  const lista = (Array.isArray(pcs) ? pcs : Object.values(pcs || {})).filter(p => p && p.pc);
  const pubs = [];
  for (const p of lista) {
    const f = painelDe(p).foco;
    if (!obj(f) || f.v !== 1 || !Array.isArray(f.vistas)) continue;
    pubs.push({pc: String(p.pc), f, gerado: seg(f.gerado)});
  }
  if (!pubs.length) return null;
  pubs.sort((a, b) => b.gerado - a.gerado);
  const arquivadas = arquivadasDe(pubs);
  const ordem = [], porChave = new Map();
  let doTitulo = null;   // (12/12) com arquivadas, o título é o do PC mais novo que ainda tem vista à mostra
  for (const x of pubs) {
    for (const v of x.f.vistas) {
      if (!obj(v)) continue;
      // (21/12) o nome é o que o agente manda (a base), sem o rótulo velho do «só o telhado» (semRotuloVelho)
      const nome = curto(semRotuloVelho(v.vista), 24), k = chaveVista(nome);
      if (!k || (arquivadas.size && arquivadas.has(baseDe(nome)))) continue;
      if (!doTitulo) doTitulo = x;
      const atual = versao(v), ant = atual ? versao(v.anterior) : null;
      // (21/12) saiu o «falta» do «só o telhado» de 11/12 (a vista sem o 02 vazia, «sem versão com telhado ainda»): a vista
      // sem ·02 vem com a imagem dela; o "falta" do agente de antes não entra (a vista vazia diz «ainda sem imagem»)
      const item = {vista: nome, ...(atual || {etapa: "", rotulo: "", pc: "", quando: 0, motivo: "", nome: "", foto: null, ruim: false}),
        anterior: ant, _pub: x.pc,
        andamento: andamentoDe(v.andamento),   // (10/12) o andamento: só o PC que tem a Orquestradora o publica
        ...(andamentoDe(v.andamento) ? {_andPub: x.pc} : {}),   // (22/12) de que PC veio o andamento (o «quem» do lápis)
        // (22/12) a ninja dona do quadro (o lápis do visor manda a ela): só a do próprio quadro; o que vence não herda a do que
        // perdeu (outra imagem, outro cenário, outro PC: o cético de 22/12), e sem ela vale o «quem» do andamento
        ...(sessaoOk(v.sessao) ? {sessao: v.sessao} : v.sem_dona === true ? {sem_dona: true} : {}),
        ...(v.c02 === true ? {c02: true} : {}),   // (21/12) o quadro é a ·02 da vista (o agente 0.9.0.47, no padrão)
        ...(x360() ? x360().campos(v) : {})};   // (12/12) o aéreo 360: tipo, nome em palavras, renderizando, hora, pano
      const ja = porChave.get(k);
      if (!ja) {
        if (ordem.length >= MAX_VISTAS) continue;
        ordem.push(k);
        porChave.set(k, item);
      } else if (venceQuadro(item, ja)) porChave.set(k, {...item, vista: ja.vista, andamento: item.andamento || ja.andamento,   // o nome é o da ordem
        ...(item.andamento ? {} : ja._andPub ? {_andPub: ja._andPub} : {})});   // (22/12) o andamento herdado leva o PC de onde veio
      else if (!ja.andamento && item.andamento) { ja.andamento = item.andamento; ja._andPub = item._andPub; }
    }
  }
  if (!ordem.length) return null;
  // (12/12) o PC mais novo com tudo arquivado (Suna só com as 8) não dá o título («4 imagens» sobre os aéreos): o do que ficou
  const tit = arquivadas.size && doTitulo ? doTitulo : pubs[0];
  return {titulo: curto(tit.f.titulo, 80) || TITULO, gerado: pubs[0].gerado, vistas: ordem.map(k => porChave.get(k)),
    pcs: pubs.map(x => x.pc), vivo: pubs.some(x => online(x.pc))};
}

// ---- o HTML -------------------------------------------------------------------------------------------------------------
// A linha de baixo do quadro: «WIN · há 14 min» (o «há N» anda sozinho pelo data-fc-t)
// semRelogio: o «há N» fica vazio (a tela compara o HTML sem ele, e o contar() escreve)
const metaDe = (v, agora, semRelogio) => `${v.pc ? `<b class="fc-pc">${esc(typeof window !== "undefined" && window.KonohaVilas ? window.KonohaVilas.curto(v.pc) : v.pc)}</b>` : ""}${v.quando ? `<time class="fc-ha" data-fc-t="${v.quando}" title="${esc(quando(v.quando, agora))}">${semRelogio ? "" : esc(ha(v.quando, agora))}</time>` : ""}`;
// Cada quadro é um item da lista com o botão dentro (<div role="listitem"><button>): o leitor de tela anuncia «botão» e a
// posição na lista. Copia a grade das skills do Estoque daqui (estoque.js, o .es-sk-item com o botão dentro); o
// role="listitem" no próprio <button> trocava o papel de botão pelo de item (o papel explícito vence o do elemento).
const ITEM = conteudo => `<div role="listitem">${conteudo}</div>`;
// (21/12; Arthur 17/12, 09h11: «Retira essa parada de "telhado"») saiu o rotuloVista de 11/12 (o nome da vista e, logo
// abaixo, a etiqueta «telhado», a .fc-cen-tag): o canto mostra o nome que o agente manda, numa linha só, como antes do
// 11/12 e como o Foco do Konoha 08ed63b (sem etiqueta de cenário). Com o interruptor do lado a lado, a chave («V3·02»).
function htmlQuadro(v, ctx = {}) {
  if (v && v.tipo === "360" && x360()) return x360().htmlQuadro(v, ctx);   // (12/12) o aéreo que gira (foco_360.js)
  const ag = ctx.agora;
  // (10/12) o andamento embaixo do quadro, no lugar da linha do motivo; aberto: o «ver tudo» dele já aberto
  const and = v.andamento ? htmlAndamento(v, !!(ctx.abertos && fn(ctx.abertos.has) && ctx.abertos.has(v.vista)), ctx) : "";
  if (!v.etapa) {
    // a vista do manifesto ainda sem imagem; (10/12) com andamento, ele vai embaixo no lugar da linha vazia. (21/12) saiu o
    // lugar tracejado «sem versão com telhado ainda» do «só o telhado» de 11/12: a vista sem ·02 vem com a imagem dela
    return ITEM(`<div class="fc-q sem" data-fc-vista="${esc(v.vista)}"><span class="fc-foto"><span class="fc-vista">${esc(v.vista)}</span>`
      + `<span class="fc-vazio">ainda sem imagem</span></span>${and ? "" : `<span class="fc-linha vazia">os ninjas ainda não marcaram esta vista</span>`}</div>${and}`);
  }
  const q = quemDe(v), P = q ? pers() : null;   // personagens 08/12
  const rot = `${v.vista}, ${v.rotulo}${v.motivo ? `: ${v.motivo}` : ""}${q ? `, ${q.rotulo}` : ""}${v.pc ? (typeof window !== "undefined" && window.KonohaVilas && window.KonohaVilas.vila(v.pc) ? `, em ${window.KonohaVilas.curto(v.pc)}` : `, no ${v.pc}`) : ""}${v.quando && !ctx.semRelogio ? `, ${ha(v.quando, ag)}` : ""}`;
  // sem foto: a imagem que não abriu no PC (ruim), a que ainda não chegou a ele (tem nome) ou nenhuma; o .fc-vazio desliga
  // o brilho de «carregando»
  const foto = v.foto
    ? `<img alt="" draggable="false" decoding="async" data-fc-foto="${esc(v.foto)}">`
    : `<span class="fc-vazio">${v.ruim ? "a imagem não abriu" : v.nome ? "a imagem ainda não chegou a Konoha" : "sem imagem"}</span>`;
  // personagens 08/12 (a junção de 17/12): o retrato de quem gravou a vista no «PC · há N»; o mesmo de quem faz no
  // andamento não se repete
  const pe = `<span class="fc-nome" title="${esc(v.nome)}">${esc(v.nome)}</span>`
    + `<span class="fc-meta">${q && P && !(v.andamento && v.andamento.personagem === q.slug) ? `<span class="fc-quem" title="${esc(q.rotulo)}">${P.retratoHtml(q, {lado: 16})}</span>` : ""}${metaDe(v, ag, ctx.semRelogio)}</span>`;
  // (10/12) com o andamento, ele vem logo embaixo da imagem (como a faixa do PC), e o nome e o «PC · há N» descem para
  // depois dele, fora do botão (o andamento tem o botão «ver tudo», que não pode ficar dentro do botão do quadro)
  return ITEM(`<button type="button" class="fc-q" data-fc-vista="${esc(v.vista)}" data-e="${esc(v.etapa)}" aria-label="${esc(rot + " · tocar para ver antes × agora; segurar para escolher como")}">`
    + `<span class="fc-foto">${foto}<span class="fc-vista">${esc(v.vista)}</span>`
    + `<span class="fc-selo" title="${esc(DICAS[v.etapa] || "")}">${esc(v.rotulo)}</span></span>`
    + (and ? `</button>${and}<div class="fc-pe">${pe}</div>`
      : (v.motivo ? `<span class="fc-linha">${esc(v.motivo)}</span>` : "") + `${pe}</button>`));
}
// O bloco inteiro (sem o campo: "" e o bloco não aparece). ctx: {agora (ms), semRelogio}.
function htmlBloco(d, ctx = {}) {
  if (!d || !arr(d.vistas).length) return "";
  const vivo = d.vivo !== false;
  return `<section class="bloco fc" aria-label="${esc(d.titulo)}"><h3><span class="fc-h-t">🎯 ${esc(d.titulo)}</span>`
    + `<span class="fc-vivo" data-e="${vivo ? "vivo" : "parado"}" title="${vivo ? "ao vivo: o PC está ligado" : "o PC que publica o foco está fora do ar"}">${vivo ? "ao vivo" : "PC fora do ar"}</span></h3>`
    + `<div class="fc-grade" role="list">${d.vistas.map(v => htmlQuadro(v, ctx)).join("")}</div>`
    + `<p class="fc-dica">${d.vistas.every(v => v.tipo === "360") && x360() ? `${x360().contagem(d.vistas)} · arraste de lado para girar · toque para abrir em tela cheia`
      : "toque numa imagem para ver antes × agora · segure para escolher como"}</p></section>`;
}

// As fotos do visor para uma vista: [a anterior (se tem foto), a de agora], cada uma {id, rotulo, nome, sub}; o índice da
// de agora. Sem nenhuma foto: lista vazia.
// O sub começa pelo motivo (a da reprovada com «Reprovada: »): é o único lugar do celular em que a reprovação da versão
// anterior aparece (o quadro só mostra a de agora). Copia o visor de comparação do Foco do PC (a legenda de cada lado com
// o estado e o motivo) e a nota de revisão do «Compare versions» do Frame.io. O marcar.js escreve o sub por textContent.
const motivoDe = x => x.motivo ? (x.etapa === "reprovada" ? `Reprovada: ${x.motivo}` : x.motivo) : "";
function fotosDe(v, agora) {
  if (!v || !v.etapa) return {lista: [], indice: 0};
  // (10/12) a de agora leva também o andamento (o visor é a tela cheia do celular). (11/12, o 2º cético) Ele vem PRIMEIRO,
  // em linhas (subLinhas: uma por parte, cada uma com «…»), e a linha da foto por último; o sub de uma linha só segue igual
  // para quem não sabe das linhas, agora com o resumo na frente
  const um = (x, lado) => {
    if (!x || !x.foto) return null;
    const foto = [motivoDe(x), x.pc, quando(x.quando, agora), x.nome].filter(Boolean).join(" · ");
    const and = lado === "agora" ? linhasVisor(v.andamento, agora) : [];
    const f = {id: x.foto, rotulo: lado === "antes" ? "Antes" : "Agora", nome: `${v.vista} · ${lado} · ${x.rotulo}`,
      sub: [lado === "agora" ? resumoAnd(v.andamento, agora) : "", foto].filter(Boolean).join(" · "), motivo: x.motivo,
      lado, arquivo: x.nome || ""};   // (22/12) o lado e o arquivo vão no texto da marca do lápis (textoDaMarca)
    if (and.length) f.subLinhas = [...and, foto].filter(Boolean);
    return f;
  };
  const lista = [um(v.anterior, "antes"), um(v, "agora")].filter(Boolean);
  return {lista, indice: Math.max(0, lista.length - 1)};
}

// ---- a dona do quadro e o lápis do visor (22/12) --------------------------------------------------------------------------
// Pedido do Arthur às 21h48 de 22/12, com o print do visor aberto de um quadro do Foco («FAROL II UND A B · agora · no rev…»:
// o X, o copiar e o compartilhar em cima, as miniaturas 1 e 2 embaixo): «Add o lápis aqui». O lápis é o do visor de sempre
// (marcar.js, o #vMarcar do chat e das frentes), aqui só com o ícone, do tamanho do copiar e do compartilhar ao lado: abre o
// editor de marcas sobre a imagem que está na tela e manda a marcada. Ela vai à ninja dona do quadro: a sessão de nome igual
// ao "sessao" da vista (o agente 0.9.0.50 manda o nome dela no Herdr, o foco_celular.dona_de) ou, com o agente de antes, ao
// nome que o «quem» do andamento traz entre parênteses («Hiruzen (Farol d101 2112)» é a farol-d101-2112: a «tela» que o
// foco_andamento.quem do Konoha escreve). Sem a dona recebendo, vai à central, com a vista e a dona no texto para repassar
// (o caminho das frentes de fundo: o textoDaMarcacao do workflows.js). A tela (index.html, marcarNoFoco) acha as sessões e
// manda; aqui, as contas puras (test_foco.cjs).
const RX_SESSAO = /^[a-z0-9][a-z0-9_-]{0,63}$/;   // o RX_SESSAO do foco_celular.py
const sessaoOk = s => typeof s === "string" && RX_SESSAO.test(s);
// «farol-d101-2112», «Farol d101 2112» e «farol_d101_2112» são o mesmo nome: a «tela» do Konoha (o humanizar do foco_rotas)
// troca «-» e «_» por espaço. As fronteiras ficam («farol-d101» não é «farol-d1-01»: o cético de 22/12)
const chaveNome = s => umaLinha(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[-_\s]+/g, " ").trim();
// A dona do quadro: {vista, sessao, quem, pc} (pc: o PC que publicou o quadro, o _pub do juntar). null sem a vista. O «quem»
// do andamento só vale quando é do próprio quadro (o andamento herdado de outro PC fala de outra imagem: o cético de 22/12) e
// quando o agente não disse que a vista está sem dona («ninguém nela», duas executoras: o "sem_dona" do agente 0.9.0.50).
function donaDe(v) {
  if (!obj(v) || !v.vista) return null;
  const quem = v.sem_dona === true || !v.andamento || v._andPub !== v._pub ? "" : v.andamento.quem || "";
  return {vista: umaLinha(v.vista), sessao: sessaoOk(v.sessao) ? v.sessao : "", quem, pc: typeof v._pub === "string" ? v._pub : ""};
}
// O nome da ninja que o «quem» traz: o que está entre parênteses («Hiruzen (Farol d101 2112) assumiu» -> «farol d101 2112»)
// ou, sem parênteses, o «quem» inteiro sem o «assumiu»/«fez». Com duas ninjas («X e Y») ou a coordenação («na coordenação:
// …», «ninguém nela agora»), nenhuma: não escolhe por ele.
function chaveDoQuem(quem) {
  const q = umaLinha(quem);
  if (!q || /^ningu[eé]m\b|\bna coordena[cç][aã]o\b/i.test(q) || / e /.test(q.replace(/\([^()]*\)/g, ""))) return "";
  const m = /\(([^()]{2,60})\)/.exec(q);
  return chaveNome(m ? m[1] : q.replace(/\s+(assumiu|fez)$/i, ""));
}
// As sessões que podem receber a marca, na ordem de tentar (a tela usa a 1ª que recebe agora, o mzEnvio; nenhuma: a
// central). Primeiro as de nome igual ao "sessao" da dona (ou o título igual a ele, por inteiro); depois as do «quem» (o
// agente de antes não manda o "sessao"; e a dona que não recebe pode ter outra que «assumiu»): pelo nome técnico com as
// fronteiras, inteiro, nunca pelo título livre nem pelo fim do nome (a «Vistas 0712» sem o projeto casaria com a ninja de
// outro projeto: o cético de 22/12; sem casar, vai à central). Dois nomes diferentes que casam: nenhum (não escolhe). Em
// cada grupo, a do PC que publicou o quadro, depois a ligada, depois a mais nova.
function sessoesDaDona(dona, sessoes) {
  if (!dona) return [];
  const ss = arr(sessoes).filter(s => obj(s) && s.pc && s.id);
  const ordem = l => l.slice().sort((a, b) => ((b.pc === dona.pc) - (a.pc === dona.pc)) || (!!a.desligado - !!b.desligado)
    || ((Number(b.desde) || 0) - (Number(a.desde) || 0)));
  const porNome = dona.sessao ? ss.filter(s => s.nome === dona.sessao || s.titulo === dona.sessao) : [];
  const k = chaveDoQuem(dona.quem);
  const igual = k ? ss.filter(s => typeof s.nome === "string" && s.nome && chaveNome(s.nome) === k) : [];
  const porQuem = new Set(igual.map(s => s.nome)).size === 1 ? igual : [];
  const out = [], vistos = new Set();
  for (const s of [...ordem(porNome), ...ordem(porQuem)]) {
    const c = s.pc + "\n" + s.id;
    if (!vistos.has(c)) { vistos.add(c); out.push(s); }
  }
  return out;
}
// A 1ª candidata (sem olhar se recebe agora), ou null
const sessaoDaDona = (dona, sessoes) => sessoesDaDona(dona, sessoes)[0] || null;
// O texto que vai com a imagem marcada: «Marcação de Arthur sobre a imagem <arquivo> do Foco (<vista>, a de agora): <legenda>».
// Pela central, com a dona para ela repassar. foto: a do visor ({fcArquivo, fcLado, nome}).
function textoDaMarca(dona, foto, legenda, pelaCentral = false) {
  const d = dona || {}, f = foto || {};
  const arq = curto(f.fcArquivo || f.nome || "", 90) || "do Foco";
  const onde = [d.vista ? curto(d.vista, 40) : "", f.fcLado === "antes" ? "a de antes" : f.fcLado === "agora" ? "a de agora" : ""].filter(Boolean).join(", ");
  const dono = curto(d.sessao || (chaveDoQuem(d.quem) ? d.quem : ""), 90);   // «ninguém nela agora» não é dona
  const cab = `Marcação de Arthur sobre a imagem ${arq} do Foco${onde ? ` (${onde})` : ""}`
    + (pelaCentral ? (dono ? `, para a ninja dona do quadro: ${dono} (ela não está recebendo agora; repasse a ela)` : ", sem a dona do quadro à vista (repasse a quem faz)") : "");
  return `${cab}: ${String(legenda == null ? "" : legenda).trim() || "marquei na imagem o que precisa ajustar."}`;
}

// ==== a comparação: slider, lado a lado ou só a final (11/12, v47) ======================================================
// Pedido do Arthur às 12h1x de 11/12, com o print da tela «antes × agora» da Orquestradora do PC: «essa apresentação deve
// ser em slider»; «por padrão. Posso apertar em um local e ir para lado a lado (botão direito tem essa opção também)»; e às
// 12h2x: «add também visualizar apenas o final». É a MESMA tela do Foco do Konoha (web/foco.js de lá), no celular:
//   - o slider (o padrão): as duas imagens uma sobre a outra e o divisor que desliza, o palco do antes × depois do bloco
//     vivo do Konoha (Vivo.palcoComparar): a alça, a pinça que amplia as duas juntas, o toque duplo (100% ⇄ 2,5×) e, com
//     zoom, o dedo que move a imagem (a alça continua comparando);
//   - lado a lado: no retrato do celular, uma em cima da outra (o lado a lado do Konoha abaixo de 900 px); o toque numa
//     abre a imagem grande no visor do app (marcar.js), com o zoom e o ✏ de sempre;
//   - só a final: a de agora sozinha, inteira (o toque abre no visor).
// «Não crie, copie»: as abas «Slider | Lado a lado | Só a final» copiam o «2-up | Swipe | Onion skin» do diff de imagem do
// GitHub (as do Konoha); o toque longo é o «botão direito» do celular (o menu de ações do toque longo daqui, o das sessões e
// das fixadas), com «Ver lado a lado», «Ver em slider» e «Ver só a final». A escolha fica no aparelho (orq.foco.modo).
// Sem a de antes, só a final; com a de antes ainda sem foto, o slider não dá (fica o lado a lado, que diz o que falta).
const MODOS = ["slider", "lado", "final"];
const MODO_ROT = {slider: "Slider", lado: "Lado a lado", final: "Só a final"};
const MODO_DICA = {slider: "As duas uma sobre a outra, com o divisor que desliza (o padrão)", lado: "As duas inteiras, a de antes em cima e a de agora embaixo",
  final: "Só a de agora, inteira"};
const CHAVE_MODO = "orq.foco.modo";
const modoValido = m => MODOS.includes(m) ? m : "slider";
// o que dá para ver numa vista
function podeModos(v) {
  const tem = !!(v && v.etapa), ant = !!(tem && v.anterior && v.anterior.etapa);
  return {slider: !!(ant && v.foto && v.anterior.foto), lado: ant, final: tem};
}
// o modo que a tela mostra: o escolhido, se der; senão o lado a lado (com a de antes) ou só a final
function modoVisto(v, pref) {
  const p = podeModos(v), m = modoValido(pref);
  if (!p.final) return "";
  return p[m] ? m : p.lado ? "lado" : "final";
}
// os itens do menu do toque longo (a tela aberta, ou o quadro do painel com aberta=false): os outros modos primeiro, depois
// abrir no visor. [{id, rotulo}] (a tela liga cada id à ação)
function itensMenu(v, modo, {aberta = true} = {}) {
  const p = podeModos(v), saida = [];
  if (!p.final) return saida;
  for (const m of MODOS) {
    if (!p[m]) continue;
    if (aberta && m === modo) continue;
    saida.push({id: "modo:" + m, rotulo: (aberta ? "Ver " : "Abrir ") + (m === "slider" ? "em slider" : m === "lado" ? "lado a lado" : "só a final")});
  }
  if (aberta && v.foto) saida.push({id: "visor:agora", rotulo: "🔍 Abrir a de agora no visor (zoom e marcar)"});
  if (aberta && v.anterior && v.anterior.foto) saida.push({id: "visor:antes", rotulo: "🔍 Abrir a de antes no visor"});
  return saida;
}
// A linha de cada lado: «Antes · reprovada · WIN · 06h10 · há 40 min» e o nome do arquivo (o cabeçalho de cada lado no PC)
function htmlLado(x, qual, agora, rot) {
  if (!x) return "";
  return `<p class="fc-cmp-l ${qual}" data-e="${esc(x.etapa)}"><b>${esc(rot || (qual === "antes" ? "Antes" : "Agora"))}</b>`
    + `<span class="fc-cmp-selo" title="${esc(DICAS[x.etapa] || "")}">${esc(x.rotulo)}</span>`
    + `${x.pc ? `<span class="fc-cmp-pc">${esc(x.pc)}</span>` : ""}`
    + `${x.quando ? `<time title="${esc(quando(x.quando, agora))}">${esc(quando(x.quando, agora))} · <span data-fc-t="${x.quando}">${esc(ha(x.quando, agora))}</span></time>` : ""}`
    + `${x.nome ? `<span class="fc-cmp-nome" title="${esc(x.nome)}">${esc(x.nome)}</span>` : ""}</p>`;
}
// O motivo de cada lado, embaixo (a legenda de cada lado no PC); o da reprovada com «Reprovada: »
const htmlLegenda = (x, qual) => x && x.motivo ? `<p class="fc-cmp-leg ${qual}" data-e="${esc(x.etapa)}">${esc(motivoDe(x))}</p>` : "";
const imgDe = (x, qual) => x && x.foto ? `<img alt="${qual === "antes" ? "Antes" : "Agora"}" draggable="false" decoding="async" data-fc-cmp="${esc(x.foto)}">`
  : `<span class="fc-cmp-vazio">${x && x.ruim ? "a imagem não abriu no PC" : x && x.nome ? "a imagem ainda não chegou a Konoha" : "sem imagem"}</span>`;   // 18/12: Konoha, como no quadro (as vilas de 09/12)
// A tela inteira (o HTML; a tela liga os gestos e põe as fotos). ctx: {agora (ms), pos (0..100), indice, total}
function htmlComparar(v, modo, ctx = {}) {
  if (!v || !v.etapa) return "";
  const m = modoVisto(v, modo), p = podeModos(v), ant = v.anterior && v.anterior.etapa ? v.anterior : null, ag = ctx.agora;
  const pos = Math.max(0, Math.min(100, Number.isFinite(Number(ctx.pos)) ? Number(ctx.pos) : 50));
  const sub = !ant ? "sem versão anterior ainda" : m === "final" ? "só a final" : "antes × agora";
  const abas = ant ? `<div class="fc-cmp-modos" role="group" aria-label="Como ver">${MODOS.map(x =>
    `<button type="button" data-fc-modo="${x}" aria-pressed="${x === m}" title="${esc(MODO_DICA[x])}"${p[x] ? "" : " disabled"}>${esc(MODO_ROT[x])}</button>`).join("")}</div>` : "";
  const n = Number(ctx.total) || 0, k = Number(ctx.indice) || 0;
  const navs = n > 1 ? `<span class="fc-cmp-navs"><button type="button" data-fc-ir="-1" aria-label="Vista anterior">‹</button>`
    + `<span class="fc-cmp-pos">${k + 1} de ${n}</span><button type="button" data-fc-ir="1" aria-label="Próxima vista">›</button></span>` : "";
  let palco;
  if (m === "slider") {
    palco = `<div class="fc-cmp-quadro" style="--pos:${pos}%"><div class="fc-cmp-cam a">${imgDe(ant, "antes")}</div><div class="fc-cmp-cam d">${imgDe(v, "agora")}</div>`
      + `<div class="fc-cmp-linha"><span class="fc-cmp-alca" role="slider" tabindex="0" aria-label="Divisor entre antes e agora" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pos)}"></span></div>`
      + `<span class="fc-cmp-et a">Antes</span><span class="fc-cmp-et d">Agora</span></div>`;
  } else if (m === "lado") {
    palco = `<button type="button" class="fc-cmp-foto antes" data-fc-visor="antes" aria-label="Antes: abrir no visor">${imgDe(ant, "antes")}<span class="fc-cmp-et a">Antes</span></button>`
      + `<button type="button" class="fc-cmp-foto agora" data-fc-visor="agora" aria-label="Agora: abrir no visor">${imgDe(v, "agora")}<span class="fc-cmp-et d">Agora</span></button>`;
  } else {
    palco = `<button type="button" class="fc-cmp-foto agora so" data-fc-visor="agora" aria-label="Agora: abrir no visor">${imgDe(v, "agora")}<span class="fc-cmp-et d">Agora</span></button>`;
  }
  const dica = m === "slider" ? "arraste o divisor · pinça amplia · toque duplo: zoom · segure: mais opções"
    : "toque na imagem para ampliar · segure: mais opções";
  // (v48, 11/12) o «o que falta» também na tela cheia, embaixo da de agora, nos três modos: a tela cheia do Foco do PC põe
  // a faixa do andamento embaixo da de agora no lado a lado e embaixo do slider (web/foco.js do konoha-local, lado() e
  // preencherSlider()). Aqui, o mesmo bloco do quadro (htmlAndamento), aberto (o texto inteiro) e sem o «ver tudo»
  const and = v.andamento ? htmlAndamento(v, true, {agora: ag, semBotao: true}) : "";
  return `<div id="fc-cmp" class="fc-cmp" role="dialog" aria-modal="true" aria-label="${esc(`Foco · ${v.vista}: ${sub}`)}" data-modo="${m}" data-fc-vista="${esc(v.vista)}">`
    + `<div class="fc-cmp-topo"><button type="button" class="fc-cmp-voltar" data-fc-fechar aria-label="Voltar">‹</button>`
    + `<div class="fc-cmp-tit"><b>${esc(v.vista)}</b><small>${esc(sub)}</small></div>${navs}</div>`
    + abas
    + `<div class="fc-cmp-info">${m === "final" || !ant ? htmlLado(v, "agora", ag) : htmlLado(ant, "antes", ag) + htmlLado(v, "agora", ag)}</div>`
    + `<div class="fc-cmp-palco" data-modo="${m}">${palco}</div>`
    + `<div class="fc-cmp-pe">${m === "final" || !ant ? htmlLegenda(v, "agora") : htmlLegenda(ant, "antes") + htmlLegenda(v, "agora")}`
    + `${and ? `<div class="fc-cmp-and">${and}</div>` : ""}`
    + `<p class="fc-cmp-dica">${esc(dica)}</p></div></div>`;
}
// O zoom das duas juntas no slider (o do palcoComparar do Konoha): o ponto (px, py) do quadro fica parado; 1 a 6×; com
// 1×, sem deslocamento. e = {s, tx, ty, qw, qh}; devolve o estado novo
const ZMAX = 6;
const limita = (v, mn, mx) => Math.min(mx, Math.max(mn, v));
function zoomEm(e, s2, px, py) {
  s2 = limita(Number(s2) || 1, 1, ZMAX);
  const qw = e.qw || 0, qh = e.qh || 0;
  if (px == null) { px = qw / 2; py = qh / 2; }
  px = limita(px, 0, qw); py = limita(py, 0, qh);
  const u = (px - e.tx) / e.s, w = (py - e.ty) / e.s;
  let s = s2, tx = px - u * s, ty = py - w * s;
  if (s2 <= 1.001) { s = 1; tx = 0; ty = 0; }
  return prender({...e, s, tx, ty});
}
const prender = e => ({...e, tx: limita(e.tx, e.qw - e.qw * e.s, 0), ty: limita(e.ty, e.qh - e.qh * e.s, 0)});

// ==== a tela (só no navegador) =========================================================================================
// abertos: as vistas com o «ver tudo» do andamento aberto (fica aberto quando o bloco se redesenha); el e ctx: o último
// pintar (o toque no «ver tudo» redesenha com eles)
const F = {op: null, d: null, cache: new Map(), voando: new Set(), falhou: new Map(), fila: [], relogio: 0, abertos: new Set(), el: null, ctx: {}};
const agoraTela = () => (F.op && fn(F.op.agora) ? Number(F.op.agora()) || Date.now() : Date.now());
// (21/12) A miniatura que chegou vai para o F.cache (a de novo vai para o fim); passou de MAX_MINIS, sai a mais antiga
function guardarMini(id, url) {
  F.cache.delete(id);
  F.cache.set(id, url);
  while (F.cache.size > MAX_MINIS) F.cache.delete(F.cache.keys().next().value);
}

function porFoto(id, url) {
  if (!raiz.document) return;
  for (const im of raiz.document.querySelectorAll(`#p-foco img[data-fc-foto="${id}"]`)) {
    if (url && im.getAttribute("src") !== url) { im.src = url; im.closest(".fc-foto") && im.closest(".fc-foto").classList.add("ok"); }
  }
}
// (21/12, o fecho da 2ª rodada; o cético) A fila pedia as miniaturas na ordem dos quadros, 2 por vez, e o aparelho não as
// guarda de uma abertura para a outra (o SF_MINI de 40 KB do index.html, de outra frente): com os 60 quadros, as vistas
// novas do Milagres, no FIM da lista, chegavam por último mesmo com o Arthur olhando para elas. Agora, a cada vaga, vai
// primeiro a que está na tela (ou a meia tela dela); sem nenhuma, a ordem dos quadros, como antes
function proximaDaFila(fila, naTela) {
  for (let i = 0; i < fila.length; i++) if (naTela(fila[i])) return i;
  return 0;
}
function naTela(id) {
  const doc = raiz.document, h = Number(raiz.innerHeight) || 0;
  if (!doc || !h || !RX_FOTO.test(id)) return false;
  const im = doc.querySelector(`#p-foco img[data-fc-foto="${id}"]`);
  if (!im || !fn(im.getBoundingClientRect)) return false;
  const r = im.getBoundingClientRect();
  return r.width > 0 && r.bottom > -h / 2 && r.top < h * 1.5;
}
function bombear() {
  while (F.voando.size < 2 && F.fila.length) {
    const id = F.fila.splice(proximaDaFila(F.fila, naTela), 1)[0];
    if (F.cache.has(id) || F.voando.has(id)) continue;
    F.voando.add(id);
    Promise.resolve().then(() => F.op.foto(id, "media")).then(url => {
      if (typeof url === "string" && /^(data:image\/|blob:)/.test(url)) {
        guardarMini(id, url);
        porFoto(id, url);
      } else F.falhou.set(id, Date.now() + 60000);   // o banco ainda não tem: 1 min
    }, () => F.falhou.set(id, Date.now() + 20000))   // sem rede: 20 s
      .finally(() => { F.voando.delete(id); bombear(); });
  }
}
function pedir(id, ja = true) {
  if (!F.op || !fn(F.op.foto) || !RX_FOTO.test(id) || F.cache.has(id) || F.voando.has(id) || F.fila.includes(id) || (F.falhou.get(id) || 0) > Date.now()) return;
  F.fila.push(id);
  if (ja) bombear();
}
// As miniaturas do bloco: a que está na memória entra na hora; as outras pela fila (2 por vez). (21/12, o fecho da 2ª
// rodada) a fila inteira antes da 1ª vaga: assim as 2 primeiras também são as da tela (o proximaDaFila)
function vigiar(el) {
  if (!el || !el.querySelectorAll) return;
  for (const im of el.querySelectorAll("img[data-fc-foto]")) {
    const id = im.dataset.fcFoto;
    if (F.cache.has(id)) porFoto(id, F.cache.get(id)); else pedir(id, false);
  }
  bombear();
}
function contar() {   // o «há N» anda sozinho (só o texto)
  const doc = raiz.document;
  if (!doc) return;
  const ag = agoraTela();
  for (const t of doc.querySelectorAll("#p-foco [data-fc-t], #fc-cmp [data-fc-t]")) {
    const s = ha(Number(t.dataset.fcT), ag);
    if (t.textContent !== s) t.textContent = s;
  }
  // (10/12) a previsão do andamento que passou: «chega ~10:40» vira «previsto ~10:40 (passou)» (o relógio anda; o HTML
  // comparado no pintar() fica sem o «(passou)»). O texto mais comprido pode não caber: a linha é medida de novo
  let mudou = false;
  for (const p of doc.querySelectorAll("#p-foco [data-fc-prev]")) {
    const s = previsaoTexto({previsao: p.dataset.fcPrev, previsao_t: Number(p.dataset.fcPrevT) || 0}, ag);
    if (s && p.textContent !== s) { p.textContent = s; mudou = true; }
  }
  if (mudou && F.el) ajustar(F.el);
}
// Pinta o bloco (só quando o HTML muda: a imagem já carregada não pisca) e pede as miniaturas que faltam
function pintar(el, d, ctx = {}) {
  if (!el) return;
  F.d = d; F.el = el; F.ctx = ctx;
  // o «há N» fica fora da comparação (o contar() escreve); o «ver tudo» aberto entra (o toque redesenha)
  const html = htmlBloco(d, {...ctx, semRelogio: true, abertos: F.abertos});
  if (el._html !== html) {   // a mesma marca do por() da página: o Início vazio (por(el, "")) e o foco de volta redesenham
    el._html = html;
    el.innerHTML = html;
    for (const [id, url] of F.cache) porFoto(id, url);
    seloLivre(el);   // (21/12) na hora, sem esperar o próximo quadro: o selo nunca cobre o nome
    ajustar(el);
  }
  vigiarLargura(el);
  contar();
  vigiar(el);
  if (x360()) x360().montar(el);   // (12/12) o 360: leva o visualizador ao quadro novo, sem recriar (foco_360.js)
}
// (10/12, o cético) As 5 linhas de verdade de cada andamento fechado, medidas depois de desenhar (no próximo quadro, com a
// largura certa): o selo do estado que quebrou em 2 linhas e a previsão que desceu para a linha de baixo tiram as últimas
// marcas à mostra (data-fc-sobra: o CSS as esconde enquanto está fechado), que somam no «ver tudo (+N)»; o detalhe da
// máquina ao lado do estado sai quando não cabe inteiro; na coluna de 320 px, a previsão que nem sozinha cabe quebra ao
// lado do rosto (data-fc-estreito); a conta que não cabe no rodapé encurta ou sai; e o «ver tudo» escondido aparece quando
// uma linha não coube inteira (ele abre as linhas inteiras). Roda depois de pintar, quando a previsão troca de texto (o
// contar) e quando a largura do bloco muda (girar o celular, o Início que volta). Refaz do zero a cada vez (o HTML de antes
// é a base).
const visivel = e => !!e && e.getClientRects().length > 0;
const cortado = e => visivel(e) && e.scrollWidth > e.clientWidth + 1;
function linhasDoSelo(c) {   // o selo quebra em até 2 linhas (o -webkit-line-clamp do foco.css)
  if (!visivel(c) || !fn(raiz.getComputedStyle)) return visivel(c) ? 1 : 0;
  const cs = raiz.getComputedStyle(c), lh = parseFloat(cs.lineHeight) || (parseFloat(cs.fontSize) || 11) * 1.35;
  const h = c.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
  return Math.max(1, Math.min(2, Math.round(h / lh)));
}
function linhasDe(el) {   // as linhas de uma linha flex (quem faz): a altura sobre a altura da linha do texto
  const lh = fn(raiz.getComputedStyle) ? parseFloat(raiz.getComputedStyle(el).lineHeight) : 0;
  return Math.max(1, Math.round(el.getBoundingClientRect().height / (lh || 17)));
}
function ajustarUm(and) {
  if (and.hasAttribute("data-aberto") || !visivel(and)) return;
  for (const x of and.querySelectorAll("[data-fc-sobra]")) x.removeAttribute("data-fc-sobra");
  for (const x of and.querySelectorAll("[data-fc-estreito]")) x.removeAttribute("data-fc-estreito");
  for (const x of and.querySelectorAll("[data-fc-inteira]")) {   // a conta encurtada na medida de antes volta inteira
    x.textContent = x.dataset.fcInteira;
    x.removeAttribute("data-fc-inteira");
    x.removeAttribute("title");
  }
  const b = and.querySelector(".fc-and-mais"), fora = b ? Number(b.dataset.fcFora) || 0 : 0;
  let abre = false;
  // o detalhe da máquina: ao lado do selo só inteiro (o resto, no «ver tudo»); sozinho na linha (sem o texto do estado),
  // fica com «…» e o «ver tudo» abre inteiro
  const estL = and.querySelector(":scope > .fc-and-est"), chip = and.querySelector(".fc-and-est > .fc-and-chip");
  const det = and.querySelector(".fc-and-est > .fc-and-det");
  if (cortado(det)) {
    abre = true;
    if (chip) det.setAttribute("data-fc-sobra", "1");
  }
  const est = chip ? linhasDoSelo(chip) : visivel(estL) ? 1 : 0;
  const marcas = [...and.querySelectorAll(":scope > .fc-and-m")].filter(visivel);
  // quem faz: 2 linhas quando a previsão desceu. Na coluna estreita (320 px), nem sozinha na linha a previsão cabe
  // («previsto ~11:41 (passou)»): a hora não corta, ela quebra ao lado do rosto e o nome sai (o rosto diz quem é; o nome
  // inteiro no «ver tudo»); sem rosto, o nome fica e a previsão quebra embaixo dele
  const q = and.querySelector(":scope > .fc-and-quem"), prev = q && q.querySelector(".fc-and-prev");
  if (cortado(prev)) {
    q.setAttribute("data-fc-estreito", q.querySelector(".fc-quem") ? "rosto" : "1");
    abre = true;
  }
  const quem = visivel(q) ? linhasDe(q) : 0;
  const pe = and.querySelector(":scope > .fc-and-pe") ? 1 : 0;
  const k = aparar({est, marcas: marcas.length, quem, pe});
  for (const m of marcas.slice(marcas.length - k)) m.setAttribute("data-fc-sobra", "1");
  if (!abre) abre = [...and.querySelectorAll(".fc-and-l, .fc-and-chip, .fc-and-quem-t, .fc-and-prev")].some(l => !l.closest("[data-fc-sobra]") && cortado(l))
    || (!!chip && visivel(chip) && chip.scrollHeight > chip.clientHeight + 1);   // o selo de 3 linhas, com «…»
  if (b) {
    const n = fora + k;
    b.textContent = n ? `ver tudo (+${n})` : "ver tudo";
    b.hidden = b.dataset.fcOculto === "1" && !k && !abre;
  }
  // «N de M feitas» que não cabe ao lado do «ver tudo» (a coluna de 320 px, os números de 2 algarismos): primeiro sem o
  // «feitas» («5 de 15», o inteiro na dica); se nem assim couber, sai da linha fechada, para não invadir a coluna do lado.
  // Aberta, ao lado do «fechar», ela volta inteira
  const conta = and.querySelector(":scope > .fc-and-pe > .fc-and-conta");
  const naoCabe = () => conta.getBoundingClientRect().right > conta.parentElement.getBoundingClientRect().right + 1;
  if (visivel(conta) && naoCabe()) {
    const inteira = conta.textContent;
    conta.dataset.fcInteira = inteira;
    conta.title = inteira;
    conta.textContent = inteira.replace(/\s+feitas$/, "");
    if (naoCabe()) conta.setAttribute("data-fc-sobra", "1");
  }
}
const ajustes = new Set();   // os blocos que esperam a medida (uma por quadro, mesmo pedida várias vezes)
function ajustar(el) {
  if (!el || !el.querySelectorAll || ajustes.has(el)) return;
  ajustes.add(el);
  const raf = raiz.requestAnimationFrame || (f => setTimeout(f, 0));
  raf(() => {
    ajustes.delete(el);
    seloLivre(el);
    for (const and of el.querySelectorAll(".fc-and")) ajustarUm(and);
  });
}
// (21/12) O selo da etapa nunca cobre o nome da vista (o card M11 do Foco do Konoha, 20/12: «o selo comprido ficava por
// cima do fim do nome»). Sem a etiqueta «telhado» de 11/12, que deixava o nome em duas linhas estreitas, o nome volta a
// uma linha só, e os de hoje são compridos («MILAGRES P1 MOODBOARD», «IMBASSAÍ FRONTAL»): a 360 e a 390 px o selo, no alto
// à direita, passava por cima do fim dele. Medido depois de desenhar (e quando a largura muda): o selo que encosta no nome
// desce para logo abaixo dele, ainda à direita (o «desce para a 2ª linha» do Konoha). A 320 px o selo já fica no pé da
// imagem (o foco.css) e não muda. O 360 tem o rótulo dele (foco_360.css). Refaz do zero a cada vez.
function seloLivre(el) {
  if (!el || !el.querySelectorAll) return;
  for (const q of el.querySelectorAll(".fc-q[data-e]:not(.f360)")) {
    const f = q.querySelector(":scope > .fc-foto"), s = f && f.querySelector(":scope > .fc-selo"), v = f && f.querySelector(":scope > .fc-vista");
    if (!s || !v) continue;
    if (s.style.top) { s.style.removeProperty("top"); q.removeAttribute("data-fc-desce"); }
    if (!visivel(s) || !visivel(v)) continue;
    const a = s.getBoundingClientRect(), b = v.getBoundingClientRect(), r = f.getBoundingClientRect();
    if (a.top > r.top + r.height / 2) continue;   // o selo no pé da imagem (abaixo de 360 px)
    if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) {
      s.style.top = `${Math.round(b.bottom - r.top + 4)}px`;
      q.setAttribute("data-fc-desce", "");
    }
  }
}
// A largura do bloco mudou (girar o celular, o Início que estava escondido e volta): mede de novo. Só a largura (a altura
// muda com o próprio ajustar e não pede outro).
function vigiarLargura(el) {
  if (F.ro_el === el || !fn(raiz.ResizeObserver)) return;
  if (F.ro) F.ro.disconnect();
  let largura = -1;
  F.ro = new raiz.ResizeObserver(es => {
    const w = Math.round(es[es.length - 1].contentRect.width);
    if (w !== largura) { largura = w; ajustar(el); }
  });
  F.ro.observe(el);
  F.ro_el = el;
}
// O toque no «ver tudo» / «fechar»: abre ou fecha o resto daquela vista e devolve o foco ao botão (o bloco é redesenhado)
function alternar(vista) {
  if (F.abertos.has(vista)) F.abertos.delete(vista); else F.abertos.add(vista);
  if (!F.el) return;
  pintar(F.el, F.d, F.ctx);
  const b = [...F.el.querySelectorAll("button.fc-and-mais")].find(x => x.dataset.fcMais === vista);
  if (b && fn(b.focus)) b.focus({preventScroll: true});
}
async function abrir(vista) {
  const v = F.d && arr(F.d.vistas).find(x => x.vista === vista);
  if (!v || !v.etapa) return;
  const {lista, indice} = fotosDe(v, agoraTela());
  if (!lista.length) {
    if (F.op && fn(F.op.avisar)) F.op.avisar(v.ruim ? `A imagem de ${v.vista} não abriu no PC (o arquivo pode estar estragado); a próxima versão dela entra sozinha.`
      : v.nome ? `A imagem de ${v.vista} ainda não chegou a Konoha (a de Suna vem pelo Drive).` : `${v.vista} ainda não tem imagem.`);
    return;
  }
  // as miniaturas das duas (a anterior quase nunca está na memória): espera no máximo 1,2 s e abre assim mesmo
  const minis = lista.map(f => F.cache.has(f.id) ? Promise.resolve(F.cache.get(f.id))
    : Promise.resolve().then(() => F.op.foto(f.id, "media")).then(u => { if (typeof u === "string" && u) guardarMini(f.id, u); return u || ""; }, () => ""));
  await Promise.race([Promise.all(minis), new Promise(r => setTimeout(r, 1200))]);
  const fotos = lista.map(f => ({...f, mini: F.cache.get(f.id) || ""}));
  if (F.op && fn(F.op.ver)) F.op.ver(fotos, indice, donaDe(v));   // (22/12) a dona do quadro: o lápis do visor manda a ela
}
// ---- a comparação na tela (11/12, v47): slider, lado a lado ou só a final ----------------------------------------------
// A tela fica por cima do Início (z-index 6, abaixo do visor do app, 7, que ela mesma abre) e põe body.fc-cmp-aberto (o
// menu do toque longo e o aviso sobem por cima dela, no index.html). O toque longo (450 ms parado) ou o botão direito abrem
// o menu do app (op.menu, o abrirMenu das sessões e das fixadas) com os outros modos e o «abrir no visor».
const C = {el: null, vista: "", modo: "", pos: 50, z: null, ptrs: new Map(), gesto: null, segura: null, engole: 0, soltando: false, ultimoToque: null, ro: null, antesFoco: null, ponteiro: "mouse",
  ponto: null, soltouEm: 0};   // (v48) onde o dedo segurou e quando soltou: o clique ao soltar não escolhe item do menu (ver ligarTela)
const TOQUE_LONGO = 450;
const docDe = () => (F.op && F.op.doc) || raiz.document;
const lerModo = () => { try { return modoValido(raiz.localStorage && raiz.localStorage.getItem(CHAVE_MODO)); } catch (e) { return "slider"; } };
const guardarModo = m => { try { raiz.localStorage.setItem(CHAVE_MODO, modoValido(m)); } catch (e) { /* sem armazenamento */ } };
const comImagem = () => arr(F.d && F.d.vistas).filter(x => x.etapa && x.tipo !== "360");
const vistaDe = vista => comImagem().find(x => x.vista === vista) || null;
// a foto do lado: a miniatura da memória na hora, a "media" do banco se faltar e a "alta" por cima quando chega
function fotoCmp(im) {
  const id = im.dataset.fcCmp;
  if (!id || !F.op || !fn(F.op.foto)) return;
  const por = u => { if (typeof u === "string" && u && im.isConnected && im.dataset.fcCmpAlta !== "1") im.src = u; };
  if (F.cache.has(id)) por(F.cache.get(id));
  else Promise.resolve().then(() => F.op.foto(id, "media")).then(u => { if (typeof u === "string" && u) guardarMini(id, u); por(u); }, () => {});
  Promise.resolve().then(() => F.op.foto(id, "alta")).then(u => {
    if (typeof u === "string" && u && im.isConnected) { im.src = u; im.dataset.fcCmpAlta = "1"; }
  }, () => {});
}
function abrirComparar(vista, {modo = "", pos = null, manterFoco = false} = {}) {
  const doc = docDe(), lista = comImagem(), v = vistaDe(vista);
  if (!doc || !v) return false;
  if (!fotosDe(v, agoraTela()).lista.length) {   // nenhuma das duas chegou: diz por quê (como antes)
    if (F.op && fn(F.op.avisar)) F.op.avisar(v.ruim ? `A imagem de ${v.vista} não abriu no PC (o arquivo pode estar estragado); a próxima versão dela entra sozinha.`
      : v.nome ? `A imagem de ${v.vista} ainda não chegou a Konoha (a de Suna vem pelo Drive).` : `${v.vista} ainda não tem imagem.`);
    return false;
  }
  if (modo) guardarModo(modo);
  const antesFoco = C.el ? C.antesFoco : doc.activeElement;
  fecharComparar(false);
  const p = pos == null ? 50 : limita(Number(pos) || 0, 0, 100);
  const caixa = doc.createElement("div");
  caixa.innerHTML = htmlComparar(v, lerModo(), {agora: agoraTela(), pos: p, indice: lista.indexOf(v), total: lista.length});
  const el = caixa.firstElementChild;
  doc.body.append(el);
  doc.body.classList.add("fc-cmp-aberto");
  Object.assign(C, {el, vista, modo: el.dataset.modo, pos: p, z: {s: 1, tx: 0, ty: 0, qw: 0, qh: 0}, gesto: null, ultimoToque: null, antesFoco});
  C.ptrs.clear();
  for (const im of el.querySelectorAll("img[data-fc-cmp]")) { im.addEventListener("load", () => arrumar()); fotoCmp(im); }
  const palco = el.querySelector(".fc-cmp-palco");
  if (raiz.ResizeObserver && palco) { C.ro = new raiz.ResizeObserver(() => arrumar()); C.ro.observe(palco); }
  arrumar();
  const foco = (manterFoco && el.querySelector(`[data-fc-modo="${C.modo}"]`)) || el.querySelector(".fc-cmp-voltar");
  if (foco) foco.focus({preventScroll: true});
  return true;
}
function fecharComparar(devolver = true) {
  const doc = docDe();
  if (C.segura) { clearTimeout(C.segura.t); C.segura = null; }
  if (C.ro) { C.ro.disconnect(); C.ro = null; }
  if (!C.el) return;
  const el = C.el, antes = C.antesFoco;
  C.el = null; C.vista = ""; C.antesFoco = null;
  el.remove();
  if (doc && doc.body) doc.body.classList.remove("fc-cmp-aberto");
  if (devolver && antes && antes.isConnected && antes.focus) antes.focus({preventScroll: true});
}
// troca o modo da tela aberta (o divisor fica onde estava)
function trocarModo(m) { if (C.el) abrirComparar(C.vista, {modo: m, pos: C.pos, manterFoco: true}); }
function irVista(d) {
  const lista = comImagem(), k = lista.findIndex(x => x.vista === C.vista);
  if (lista.length > 1 && k >= 0) abrirComparar(lista[(k + d + lista.length) % lista.length].vista);
}
// o visor do app (marcar.js) com as duas, aberto na pedida (a de agora ou a de antes). A miniatura que não está na memória
// vem antes, por no máximo 1,2 s, como no abrir() da v46 (revisão de 11/12: no «Só a final» a de antes nunca é pedida, e o
// visor abria com o quadrinho 1 da faixa vazio e a de antes preta até a grande chegar)
async function abrirVisor(vista, qual) {
  const v = vistaDe(vista);
  if (!v || !F.op || !fn(F.op.ver)) return;
  const {lista} = fotosDe(v, agoraTela());
  if (!lista.length) return;
  const i = qual === "antes" && v.anterior && v.anterior.foto ? 0 : lista.length - 1;
  const faltam = lista.filter(f => !F.cache.has(f.id)).map(f => Promise.resolve().then(() => F.op.foto(f.id, "media"))
    .then(u => { if (typeof u === "string" && u) guardarMini(f.id, u); }, () => {}));
  if (faltam.length) {
    await Promise.race([Promise.all(faltam), new Promise(r => setTimeout(r, 1200))]);
    if (!C.el || C.vista !== vista) return;   // voltou ao Início (ou passou a vista) enquanto esperava
  }
  F.op.ver(lista.map(f => ({...f, mini: F.cache.get(f.id) || ""})), i, donaDe(v));   // (22/12) a dona: o lápis do visor manda a ela
}
// o tamanho do quadro do slider: a imagem inteira (contain) no palco, com a proporção da de agora
function arrumar() {
  if (!C.el || C.modo !== "slider") return;
  const palco = C.el.querySelector(".fc-cmp-palco"), q = C.el.querySelector(".fc-cmp-quadro");
  if (!palco || !q) return;
  const W = palco.clientWidth, H = palco.clientHeight;
  if (!W || !H) return;
  const ims = [...q.querySelectorAll("img")].reverse(), dim = ims.find(i => i.naturalWidth && i.naturalHeight);
  const r = dim ? dim.naturalWidth / dim.naturalHeight : 16 / 9, m = 4;
  const w = Math.max(1, Math.min(W - 2 * m, (H - 2 * m) * r)), h = w / r, z = C.z;
  if (z.qw && z.qh) { z.tx *= w / z.qw; z.ty *= h / z.qh; }
  C.z = prender({...z, qw: w, qh: h});
  Object.assign(q.style, {width: w + "px", height: h + "px", left: (W - w) / 2 + "px", top: (H - h) / 2 + "px"});
  pintarSlider();
}
function pintarSlider(anima) {
  const q = C.el && C.el.querySelector(".fc-cmp-quadro");
  if (!q) return;
  const z = C.z, t = `translate(${z.tx}px,${z.ty}px) scale(${z.s})`;
  q.style.setProperty("--pos", C.pos + "%");
  q.classList.toggle("ampliado", z.s > 1.001);
  q.classList.toggle("anima", !!anima);
  for (const i of q.querySelectorAll("img")) i.style.transform = t;
  const a = q.querySelector(".fc-cmp-alca");
  if (a) a.setAttribute("aria-valuenow", String(Math.round(C.pos)));
}
const mudarPos = p => { C.pos = limita(p, 0, 100); pintarSlider(); };
// o menu do toque longo (e do botão direito) num ponto da tela
const pontoAncora = (x, y) => ({getBoundingClientRect: () => ({left: x, right: x, top: y, bottom: y, width: 0, height: 0})});
function menuNa(vista, x, y, {aberta = true, toque = false} = {}) {
  const v = vistaDe(vista);
  if (!v || !F.op || !fn(F.op.menu)) return false;
  const modo = aberta ? C.modo : lerModo();
  const itens = itensMenu(v, modo, {aberta}).map(it => [it.rotulo, () => {
    const [tipo, qual] = it.id.split(":");
    if (tipo === "modo") { if (aberta) trocarModo(qual); else abrirComparar(vista, {modo: qual}); }
    else if (tipo === "visor") abrirVisor(vista, qual);
  }]);
  if (!itens.length) return false;
  if (aberta) itens.push(["‹ Voltar ao Início", () => fecharComparar()]);
  F.op.menu(itens, pontoAncora(x, y));
  if (toque) { C.engole = Date.now() + 700; C.soltando = true; C.ponto = {x, y}; }   // o clique que sobra do toque longo não abre nada (o do mouse não sobra; ver soltouDedo)
  return true;
}
// segurar parado 450 ms (sem andar 10 px) abre o menu; quem anda cancela
function comecarSegura(e, vista, aberta) {
  if (C.segura) clearTimeout(C.segura.t);
  const x = e.clientX, y = e.clientY;
  C.segura = {x, y, id: e.pointerId, t: setTimeout(() => {
    C.segura = null;
    if (menuNa(vista, x, y, {aberta, toque: true})) {
      C.gesto = null; C.ptrs.clear();
      if (raiz.navigator && raiz.navigator.vibrate) raiz.navigator.vibrate(8);
    }
  }, TOQUE_LONGO)};
}
function andouSegura(e) { if (C.segura && e.pointerId === C.segura.id && Math.hypot(e.clientX - C.segura.x, e.clientY - C.segura.y) > 10) { clearTimeout(C.segura.t); C.segura = null; } }
function soltouSegura() { if (C.segura) { clearTimeout(C.segura.t); C.segura = null; } }
// o dedo que abriu o menu saiu: o iPhone manda o clique AO SOLTAR, por mais que o dedo tenha segurado (o «highlight long
// press» do WebKit); com só os 700 ms depois de o menu abrir, segurar 1,5 s abria a tela por baixo do menu (no quadro) ou o
// visor por baixo dele (na imagem). O clique que sobra é engolido até 500 ms depois de soltar (o gestoFim das fixadas)
function soltouDedo() {
  soltouSegura();
  if (C.soltando) { C.soltando = false; C.engole = Math.max(C.engole, Date.now() + 500); C.soltouEm = Date.now(); }
}

// os gestos do slider (os do palcoComparar do Konoha): um dedo move o divisor (com zoom, longe da alça, move a imagem);
// dois dedos, a pinça; o toque duplo alterna 100% e 2,5×
function noQuadro(q, x, y) { const r = q.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }
function meio(q) {
  const [a, b] = [...C.ptrs.values()], r = q.getBoundingClientRect();
  return {d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2 - r.left, my: (a.y + b.y) / 2 - r.top};
}
function gestoInicio(e) {
  const q = C.el && C.el.querySelector(".fc-cmp-quadro");
  if (!q || (e.pointerType === "mouse" && e.button !== 0)) return;
  if (e.isPrimary) C.ptrs.clear();
  C.ptrs.set(e.pointerId, {x: e.clientX, y: e.clientY});
  const palco = C.el.querySelector(".fc-cmp-palco");
  try { palco.setPointerCapture(e.pointerId); } catch (err) { /* o ponteiro já saiu */ }
  e.preventDefault();
  if (C.ptrs.size === 2) { soltouSegura(); const m = meio(q); C.gesto = {modo: "pinca", ...m, s: C.z.s, tx: C.z.tx, ty: C.z.ty}; return; }
  if (C.ptrs.size > 2) return;
  const r = q.getBoundingClientRect(), lx = r.left + r.width * C.pos / 100;
  const naLinha = e.target.classList.contains("fc-cmp-alca") || Math.abs(e.clientX - lx) <= (e.pointerType === "mouse" ? 14 : 26);
  const dentro = noQuadro(q, e.clientX, e.clientY);
  C.gesto = {modo: !dentro ? "fundo" : naLinha || C.z.s <= 1.001 ? "divisor" : "mover", x: e.clientX, y: e.clientY, tx: C.z.tx, ty: C.z.ty, mexeu: false};
  if (e.pointerType !== "mouse") comecarSegura(e, C.vista, true);
}
function gestoMove(e) {
  andouSegura(e);
  const q = C.el && C.el.querySelector(".fc-cmp-quadro"), g = C.gesto;
  if (!q || !g || !C.ptrs.has(e.pointerId)) return;
  C.ptrs.set(e.pointerId, {x: e.clientX, y: e.clientY});
  if (g.modo === "pinca") {
    if (C.ptrs.size < 2) return;
    const m = meio(q), u = (g.mx - g.tx) / g.s, w = (g.my - g.ty) / g.s, s = limita(g.s * m.d / g.d, 1, ZMAX);
    C.z = prender({...C.z, s, tx: m.mx - u * s, ty: m.my - w * s});
    pintarSlider(); return;
  }
  const dx = e.clientX - g.x, dy = e.clientY - g.y;
  if (!g.mexeu) { if (Math.hypot(dx, dy) < (e.pointerType === "mouse" ? 4 : 8)) return; g.mexeu = true; }
  if (g.modo === "divisor") { const r = q.getBoundingClientRect(); if (r.width) mudarPos((e.clientX - r.left) / r.width * 100); }
  else if (g.modo === "mover") { C.z = prender({...C.z, tx: g.tx + dx, ty: g.ty + dy}); pintarSlider(); }
}
function gestoFim(e) {
  soltouSegura();
  const q = C.el && C.el.querySelector(".fc-cmp-quadro"), g = C.gesto;
  if (!C.ptrs.has(e.pointerId)) return;
  C.ptrs.delete(e.pointerId);
  if (!q || !g) return;
  if (g.modo === "pinca") {   // tirou um dedo: o outro segue movendo a imagem (com zoom)
    if (C.ptrs.size === 1) { const [p] = [...C.ptrs.values()]; C.gesto = {modo: C.z.s > 1.001 ? "mover" : "nada", x: p.x, y: p.y, tx: C.z.tx, ty: C.z.ty, mexeu: true}; }
    else if (!C.ptrs.size) C.gesto = null;
    C.ultimoToque = null; return;
  }
  if (C.ptrs.size) return;
  C.gesto = null;
  if (g.mexeu || e.type !== "pointerup" || g.modo === "fundo" || Date.now() < C.engole) { C.ultimoToque = null; return; }
  const agora = Date.now(), u = C.ultimoToque;   // toque duplo: 100% ⇄ 2,5× no ponto tocado
  if (u && agora - u.t < 380 && Math.hypot(e.clientX - u.x, e.clientY - u.y) < 30) {
    C.ultimoToque = null;
    const r = q.getBoundingClientRect();
    C.z = zoomEm(C.z, C.z.s > 1.001 ? 1 : 2.5, e.clientX - r.left, e.clientY - r.top);
    pintarSlider(true);
  } else C.ultimoToque = {t: agora, x: e.clientX, y: e.clientY};
}
function ligarTela(doc) {
  // o toque nos botões da tela e nos quadros do painel
  doc.addEventListener("click", e => {
    const t = e.target && e.target.closest ? e.target : null;
    if (!t) return;
    if (C.el && C.el.contains(t)) {
      if (Date.now() < C.engole) { e.preventDefault(); return; }
      const b = t.closest("[data-fc-fechar], [data-fc-modo], [data-fc-ir], [data-fc-visor]");
      if (!b) return;
      e.preventDefault();
      if (b.hasAttribute("data-fc-fechar")) fecharComparar();
      else if (b.dataset.fcModo) { if (!b.disabled && b.dataset.fcModo !== C.modo) trocarModo(b.dataset.fcModo); }
      else if (b.dataset.fcIr) irVista(Number(b.dataset.fcIr));
      else if (b.dataset.fcVisor) abrirVisor(C.vista, b.dataset.fcVisor);
      return;
    }
    // (10/12) o «ver tudo» do andamento (fora do botão do quadro): abre e fecha as linhas, não abre a tela
    const m = t.closest("#p-foco button.fc-and-mais[data-fc-mais]");
    if (m) { e.preventDefault(); alternar(m.dataset.fcMais); return; }
    const q = t.closest("#p-foco button.fc-q[data-fc-vista]");
    if (!q) return;
    e.preventDefault();
    if (Date.now() < C.engole) return;
    abrirComparar(q.dataset.fcVista);
  });
  // o toque longo (o «botão direito» do celular): na tela aberta (fora do slider, que cuida do dele) e nos quadros do painel
  doc.addEventListener("pointerdown", e => {
    C.ponteiro = e.pointerType || "mouse";   // o último ponteiro (o contextmenu nem sempre diz se veio do dedo)
    if (!e.target || !e.target.closest || e.pointerType === "mouse") return;
    if (C.el && C.el.contains(e.target)) {
      if (e.target.closest(".fc-cmp-quadro") || e.target.closest("button:not([data-fc-visor])")) return;
      comecarSegura(e, C.vista, true);
      return;
    }
    const q = e.target.closest("#p-foco button.fc-q[data-fc-vista]");
    if (q) comecarSegura(e, q.dataset.fcVista, false);
  }, true);
  doc.addEventListener("pointermove", andouSegura, true);
  doc.addEventListener("pointerup", soltouDedo, true);
  doc.addEventListener("pointercancel", soltouDedo, true);
  doc.addEventListener("scroll", soltouSegura, true);
  // o botão direito do mouse (e o contextmenu do toque longo no Android): o mesmo menu; o do iOS (Salvar imagem) fica fora
  doc.addEventListener("contextmenu", e => {
    if (!e.target || !e.target.closest) return;
    const naTela = !!(C.el && C.el.contains(e.target)), q = !naTela && e.target.closest("#p-foco button.fc-q[data-fc-vista]");
    if (!naTela && !q) return;
    e.preventDefault();
    // o toque longo já abre (ou acabou de abrir) o menu: o contextmenu que o Android manda junto não abre outro
    const toque = C.ponteiro !== "mouse";
    if (C.segura || (toque && Date.now() < C.engole)) return;
    menuNa(naTela ? C.vista : q.dataset.fcVista, e.clientX, e.clientY, {aberta: naTela, toque});
  });
  // o slider: os gestos no palco (o quadro e a volta dele)
  doc.addEventListener("pointerdown", e => { if (C.el && C.modo === "slider" && e.target.closest && e.target.closest("#fc-cmp .fc-cmp-palco")) gestoInicio(e); });
  doc.addEventListener("pointermove", e => { if (C.el && C.modo === "slider" && C.ptrs.size) gestoMove(e); });
  doc.addEventListener("pointerup", e => { if (C.el && C.modo === "slider") gestoFim(e); });
  doc.addEventListener("pointercancel", e => { if (C.el && C.modo === "slider") gestoFim(e); });
  doc.addEventListener("dragstart", e => { if (C.el && C.el.contains(e.target)) e.preventDefault(); });
  // a pinça do Safari (gesture*) amplia a PÁGINA por cima da tela, mesmo com o touch-action do palco (a mesma barreira do
  // visor, no marcar.js, e da tabela cheia, no index.html): com a tela aberta, os dois dedos são dela
  for (const tipo of ["gesturestart", "gesturechange"]) doc.addEventListener(tipo, e => { if (C.el) e.preventDefault(); }, {passive: false});
  // (v48, o cético de 11/12) o clique do iPhone ao soltar também não escolhe um item do MENU. Na tela baixa (320 x 568) o
  // menu de 5 itens não cabe abaixo nem acima do dedo e o abrirMenu o prende por cima dele: o clique que o iPhone manda ao
  // soltar caía no item embaixo do dedo («‹ Voltar ao Início», «Ver em slider»…) e fechava ou trocava a tela (na v47 só no
  // «Só a final»; com o andamento embaixo, o palco encolhe e nos três modos). Engole só o clique no menu perto de onde o dedo
  // segurou, com o dedo ainda no vidro ou até 600 ms depois de soltar; o toque de propósito em outro item (ou no mesmo,
  // depois) vale. Na captura: antes do clique do próprio menu (index.html)
  doc.addEventListener("click", e => {
    const p = C.ponto, m = p && e.target && e.target.closest && e.target.closest("#menuSessao");
    if (!m || !(C.soltando || Date.now() - C.soltouEm < 600) || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 30) return;
    e.preventDefault();
    e.stopPropagation();
  }, true);
  // o teclado (no computador): Esc volta; ← → movem o divisor (Shift: de 10 em 10); , e . passam a vista
  doc.addEventListener("keydown", e => {
    if (!C.el || e.ctrlKey || e.metaKey || e.altKey) return;
    if (doc.querySelector("#visor:not(.hidden), #editor:not(.hidden)")) return;   // o visor (ou o editor) aberto por cima: o teclado é dele
    const k = e.key;
    if (k === "Escape") { e.preventDefault(); e.stopPropagation(); fecharComparar(); }
    else if ((k === "ArrowLeft" || k === "ArrowRight") && C.modo === "slider") { e.preventDefault(); mudarPos(C.pos + (k === "ArrowRight" ? 1 : -1) * (e.shiftKey ? 10 : 2)); }
    else if (k === "," || k === ".") { e.preventDefault(); irVista(k === "," ? -1 : 1); }
  }, true);
}
// op: {doc, foto(id, tamanho) -> Promise<url>, ver(fotos, indice, dona) (22/12: a dona do quadro, o donaDe, para o lápis do visor), avisar(msg), agora() -> ms, menu(itens, ancora)}
function ligar(op) {
  F.op = op || {};
  const doc = (op && op.doc) || raiz.document;
  if (!doc || F.ligado) return;
  F.ligado = true;
  ligarTela(doc);
  if (x360()) x360().ligar(op);   // (12/12) a tela cheia do 360 (foco_360.js)
  F.relogio = setInterval(contar, 20000);
}

const Foco = {ETAPAS, ROTULOS, DICAS, TITULO, ESTADOS, AND_LINHAS, MAX_VISTAS, MAX_MINIS, MAX_ARQUIVADAS, guardarMini, proximaDaFila, juntar, baseDe, versao, andamentoDe, linhasAnd, aparar, contaDe, resumoAnd, linhasVisor, previsaoTexto,
  htmlAndamento, semRotuloVelho, motivoTela, htmlQuadro, htmlBloco, fotosDe, ha, quando, chaveVista, pintar, vigiar, ligar, abrir, alternar, ajustar,
  // (22/12) o lápis do visor: a dona do quadro, a sessão que recebe e o texto da marca
  RX_SESSAO, donaDe, chaveDoQuem, sessoesDaDona, sessaoDaDona, textoDaMarca,
  // (11/12, v47) a comparação: slider (o padrão), lado a lado ou só a final
  MODOS, MODO_ROT, CHAVE_MODO, podeModos, modoVisto, itensMenu, htmlComparar, zoomEm, abrirComparar, fecharComparar, trocarModo,
  comparando: () => C.el ? {vista: C.vista, modo: C.modo, pos: C.pos, zoom: C.z.s} : null, _F: F, _C: C};
if (typeof module !== "undefined" && module.exports) module.exports = Foco;
else raiz.Foco = Foco;
})(typeof window !== "undefined" ? window : globalThis);
