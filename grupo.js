"use strict";
// O chat como grupo de WhatsApp no celular (04/12/2026, pedido do Arthur às 07h33: "o chat único, como grupo de WhatsApp,
// podendo marcar @"). A fala de OUTRA sessão ou de uma rotina vem à esquerda, com o rostinho de ninja, o nome na cor dela e
// o PC miúdo; falas seguidas da mesma origem se agrupam (rostinho e nome só na primeira). O Arthur continua à direita e a
// fala do próprio Hokage (o Claude da central) continua no balão de sempre: o topo da conversa já diz quem é.
//
// "Não crie, copie" (a referência é a Orquestradora do PC, C:\dev\konoha-local):
//   - classificar: port fiel de origem.py:20-75 (os mesmos regex, NOME_MAX = 28, o assunto vira "**assunto**\n"), com
//     as marcas do Arthur do celular a mais: o Lote ("[lote HH:MM · …]", que o Konoha chama de desconhecida), a cópia do @
//     ("[Celular · HH:MM · Arthur → @x]") e a marca do @ sozinha no começo ("[para @…"). Sem promptSource no balão do
//     celular (o conversa.py não publica), a regra 4 do Konoha ("sdk sem marca") só vale se um dia ele vier;
//   - par / fnv: cópia de web/grupo.js:19-40 (FNV-1a do nome em minúsculas, 37 rostos, o próximo livre, sem livre solta
//     o mais antigo; o matiz é i * 137,508 + 20): o mesmo par rostinho/cor do PC quando não há colisão;
//   - o desenho: web/grupo.js:60-84 (cabeça com o nome na cor e o PC; rostinho clicável que abre a sessão; rotina =
//     engrenagem, desconhecida = "?", os mesmos caminhos SVG de :10-11) e web/grupo.css:3-30 nas cores "noite";
//   - o agrupar: web/app.js:391-406 (montarConversa: a mesma origem que a linha anterior = "junto") e
//     design/DIRECAO.md:161-170 (falas seguidas se agrupam; 2 px entre elas aqui, como o .seguida da página).
// O que é do celular (D2 da especificação A): remetente hokage, maestro*, orquestra ou ponte-claude ganha o rosto do
// Hokage e o nome dourado, fora do mapa dos ninjas. Personagens 08/12 (docs/PERSONAGENS.md do konoha-local, §4 e §6): o
// rosto do Hokage passa a ser o Naruto Hokage (orq/naruto-hokage-96.png; o de antes, orq/hokage-rosto-96.png, é a
// reserva quando o novo não abre) e o nome «Naruto - Hokage»; a fala de outra sessão aberta mostra o rosto do
// personagem dela (rostos/naruto/<slug>.webp, o ninja de antes como reserva) e o rótulo «Personagem - … (Projeto)». Só
// para ler: o data-gr-abrir, o registrar (o responder e a citação) e o achar continuam com o nome de verdade.
//
// Contas puras (testadas no Node: test_grupo.cjs) e o HTML de cada linha, no mesmo molde do desenharLinha do index.html
// (linha-msg > resp-icone + bolha … <span class="hora">): o gesto de responder, o menu do toque longo e as reações
// (reacoes.js) funcionam igual. Todo texto de fora entra por esc() ou pelo markdown seguro do chat.js (Chat.marcacao).
// O único HTML pronto que entra é o grExtra das linhas "dir-…" que o arroba.js monta (o selo e a falha do @).
(function (raiz) {
"use strict";

const N = 37, CHAVE = "orq.grupo.v1", NOME_MAX = 28;
const ROSTO_HOKAGE = "orq/naruto-hokage-96.png", ROSTO_HOKAGE_RESERVA = "orq/hokage-rosto-96.png";   // personagens 08/12
const ROTULO_HOKAGE = "Naruto - Hokage";
// 09/12 (pedido do Arthur às 13h06: «Lá não chama Hokage, lá vai chamar Kazekage»): a central de Suna (o notebook) é o
// Kazekage, com o rosto dele (o rosto de antes do Hokage segue como a reserva) e o rótulo do PC (personagens.rotulo_central)
const ROSTO_KAZEKAGE = "orq/kazekage-96.png";
const ROTULO_KAZEKAGE = "Gaara - Kazekage (Suna)";
// 18/12 (o contrato dos nomes, «grande Kankuro, menor 360 altos»): a cabeça da fala da central, grande o personagem e menor
// o assunto (o personagens.js: ASSUNTO_CENTRAL)
const NOME_HOKAGE = {nome: "Naruto", assunto: "Hokage"}, NOME_KAZEKAGE = {nome: "Gaara", assunto: "Kazekage"};
// personagens 08/12 (o cético): o rótulo do Hokage vai pelo PC de quem fala, como no PC (PERSONAGENS.md §3; a regra do
// galeria.py:408): o do notebook ("notebook" no nome ou no PC, "192" ou SEAZONE no PC) é o Kazekage de Suna (09/12)
const doNotebook = o => {
  const pc = txt(o && o.pc), nome = txt(o && o.nome).toLowerCase();
  return /^SEAZONE/i.test(pc) || pc.includes("192") || /notebook/i.test(pc) || nome.includes("notebook");
};
const rotuloHokage = o => doNotebook(o) ? ROTULO_KAZEKAGE : ROTULO_HOKAGE;
const rostoHokage = o => doNotebook(o) ? ROSTO_KAZEKAGE : ROSTO_HOKAGE;
const H_HOKAGE = 43, H_ROTINA = 215, H_DESCONHECIDA = 30;   // o Konoha: rotina 215, desconhecida 30; o Hokage no ouro do app
const LONGO_LETRAS = 700, LONGO_LINHAS = 14;                // a régua do "Ler mais" do desenharLinha
const SALVAR_MS = 60 * 1000;                                // o mapa vai ao aparelho no máximo uma vez por minuto (ou quando muda)
const ICONE = {   // konoha-local/web/grupo.js:10-11
  rotina: "M12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7ZM19.400 13.500a7.600 7.600 0 0 0 0-3l2-1.500-2-3.500-2.300 1a7.600 7.600 0 0 0-2.600-1.500L14 2.500h-4l-.5 2.500a7.600 7.600 0 0 0-2.600 1.500l-2.300-1-2 3.500 2 1.500a7.600 7.600 0 0 0 0 3l-2 1.500 2 3.500 2.300-1a7.600 7.600 0 0 0 2.600 1.500l.5 2.500h4l.5-2.500a7.600 7.600 0 0 0 2.600-1.500l2.300 1 2-3.500Z",
  desconhecida: "M9.200 9a2.900 2.900 0 1 1 4.200 2.600c-1 .5-1.400 1.100-1.400 2.200M12 17.400h.01",
};

const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]));
const txt = v => (v == null ? "" : String(v));
const objeto = v => !!v && typeof v === "object" && !Array.isArray(v);
const semAcento = t => txt(t).normalize("NFD").replace(/\p{M}+/gu, "");
const mesmoPc = (a, b) => txt(a).trim().toLowerCase() === txt(b).trim().toLowerCase();

// ---- 1. De quem é a fala (origem.py:20-75) ---------------------------------------------------------------------
// O \w do Python (str) vale para letra de qualquer língua: aqui [\p{L}\p{N}_]; o \b depois de uma palavra é o
// (?![\p{L}\p{N}_]). Os marcadores do celular entram na lista do Arthur (vale antes dos prefixos, como no Konoha).
// 21/12: e o rótulo do envio do painel do PC («Do Arthur, digitado no Konoha (💬 Falar com o Kazekage) · 08:31:») e a
// correção da mensagem, como o _ARTHUR do origem.py (o texto dele, mesmo quando cita um cabeçalho de Kage).
// (21/12, o cético 5: a paridade) o «i» das regras com o re.I do Python vale como lá: casa também o «İ» e o «ı» (o /iu daqui
// não casa; o sinal de Kelvin e o s longo, sim, nos dois): o I_PY no ARTHUR, no DA_SESSAO, nas ROTINAS e no
// ANTES_DA_ASSINATURA («[Monıtor geral] …» é do Arthur e «contınuar (do maestro…) — Kazekage, 10h30» nunca é o Kage)
const I_PY = "[iI\\u0130\\u0131]", AZ_PY = "A-Za-z\\u0130\\u0131", FIM_PY = "(?![\\p{L}\\p{N}_])";
const ARTHUR = new RegExp(`^\\s*(?:\\[Mon${I_PY}tor geral${FIM_PY}|\\[Dec${I_PY}são \\p{Nd}{1,2}:\\p{Nd}{2} · ${I_PY}d${FIM_PY}`
  + `|\\[Voz${FIM_PY}|↩\\uFE0F?\\s*Respondendo a${FIM_PY}|>\\s*↩|Do Arthur, pelo celular${FIM_PY}`
  + `|Do Arthur, d${I_PY}g${I_PY}tado no${FIM_PY}|\\[correção da mensagem das \\p{Nd}{1,2}[:hH]\\p{Nd}{2}${FIM_PY}`
  + `|\\[lote\\s|\\[Celular\\s*·|\\[para @)`, "iu");
// ---- 1b. O recado de um Kage digitado na conversa de outro (21/12) ---------------------------------------------
// Pedido do Arthur às 08h3x («ajustar para essa mensagem chegar com a Cara do Kazekage»; «aqui com a cara do Hokage»; «e nao
// tem cara do Raikage»): o orq.py do outro PC DIGITA o recado na conversa da central, e o .jsonl o grava igual à fala do
// Arthur; a única marca é o cabeçalho que as centrais escrevem no começo do texto. Port fiel do origem.py do konoha-local
// (21/12: _K_*, _KAGE_PARA, _KAGE_HORA, _KAGE_SETA, _VILA_CENTRAL, _VILA_SETA, _HOKAGE_ANTIGO, _ORQ_DO_KAGE, _ORQ_PAREN,
// _NOME_VILA_SETA, _NOME_VILA e _HOKAGE_PC, na mesma ordem do classificar de lá); os casos comuns estão no
// celular/recado-kage-casos.json (cópia byte a byte da do konoha-local; test_recado_kage.cjs). O recado vira o nome do KAGE
// DA VILA e o PC dela: Hokage (Konoha), Kazekage (Suna), Raikage (Kumo). Sem a hora, o «(central, HH:MM)» ou a seta, é do
// Arthur («Kazekage, e o Slack?»): na dúvida, o balão «Você» (Kage errado é pior).
// (21/12, a revisão da v59: achados 4 e 5 e a hora no meio) o port do origem.py da frente kumo-fala-kages-2112 (6b37d8e): a
// seta da vila e do Gaara e do Naruto, o destino de recado sem caixa e composto, a trava da SETA genérica sem caixa e o
// K_HORA_MEIO; o test_recado_kage.cjs compara com o origem.py em todos os casos e em 6 mil cabeçalhos sorteados.
// (21/12, o cético 5 da v59: o conserto final, nos dois lados) a hora como item do complemento e no parêntese do destino
// (K_HORA_ITEM, K_HORA_PAREN), a seta sem a hora sem folga (o hífen no NINJA_TEC, nada antes dos dois-pontos), o personagem
// com o nome técnico (PERSONAGEM_TEC), o kageRes sem a vila (null), o re.I do Python letra a letra (o I_PY e o ciPy) e o
// «URGENTE ·», o «Do Suna (ninja …)» e o «Kazekage (ninja …, Suna)» (URGENTE, DO_VILA_NINJA, KAGE_NINJA, ninjaDoKage).
// (23/12, a frente recados-formatos: o cético da 2ª rodada da v59; o origem.py da aaca0de) a central pela vila e a ninja com
// a vila, sempre com a hora ou o nome técnico: «🎼 Konoha (central, 08:5x) → orq-slack:», «Da central do Konoha (…), 08h2x,
// <assunto>:», «Central do Konoha (…) → x, 21/12 14:0x.», «Central do Konoha (…) ao Kazekage, 21/12 14:1x.», «Central do
// Konoha → orq-slack, <assunto com a hora>⏎⏎», «🎼 Orquestra · Konoha (WIN), 20/12 21h08:», «Konoha, <assunto> (18h52):» e
// «Hokage do Suna, 12h5x:» (o Kage da vila); «viagem-2212 do Konoha, 07h37:», «supabase-celular (Konoha), 09:25:» e «passo 7
// — supabase-celular (Konoha):» (a ninja, com o PC da vila). O assunto do cabeçalho vira a 1ª linha em negrito (o comTitulo).
// (23/12, o cético 7: as falas reais da conversa do Suna; o origem.py da frente) a hora mascarada no parêntese da central
// («Central do Konoha (18h1x), para a orq-slack:»), a ninja que escreve pela central («Konoha (recado-cara-kage), 21/12 19h4x:»,
// «Da suna-viagem (Konoha), 18/12 07h13, …», «Da ninja whatsapp-hokage (Konoha, 12:4x):», «Orquestra (da central-nova-1155, pela
// ninja usoia-medidor do Konoha, 18/12 21h1x):», «Pedido da central da Konoha (…), pela ninja release-celular, 18/12 18h12:») e
// «🎼 Orquestra (Kazekage, 14h3x), para o papel do Raikage:»; o «.» entre letras e o «://» nunca são o separador; a hora exata
// da central só com o nome técnico no parêntese («Central do Konoha, 14h30: caiu?» é do Arthur); e o \s das regras é o do
// Python (o rxR). (23/12, o caso real das 09:28) o Kage com UM complemento curto entre a hora e o separador («Kazekage, 09h3x,
// URGENTE (o Arthur está esperando): …»: o KAGE_HORA_TITULO e o kageHoraTitulo; o complemento vira o título)
// O JS não tem quantificador possessivo: o "\s*+" e o "[^:.\n]{0,30}+" do Python viram o grupo atômico de sempre, a
// lookahead com a captura e a volta dela, (?=(?<x>…))\k<x> (o mesmo resultado; 50 mil espaços não travam: o teste mede).
const PC_KONOHA = "WIN-EAD6OD66GE7", PC_SUNA = "SEAZONE192", PC_KUMO = "vps-arthursergio";   // o KUMO_PC do kages.py
const KAGE_DA_VILA = {konoha: {nome: "Hokage", pc: PC_KONOHA}, suna: {nome: "Kazekage", pc: PC_SUNA}, kumo: {nome: "Raikage", pc: PC_KUMO}};
// o nome -> a vila do Kage (o kage_de_nome do origem.py): «Hokage do notebook» foi o nome do Kazekage até 09/12; Naruto e
// Gaara são os personagens das duas centrais; (23/12) «Hokage do Suna», como o Kazekage se citou
const VILA_DO_KAGE = {"hokage": "konoha", "hokage-win": "konoha", "naruto": "konoha", "kazekage": "suna",
  "hokage do notebook": "suna", "hokage do suna": "suna", "gaara": "suna", "raikage": "kumo"};
const kageDeNome = nome => {
  const k = txt(nome).replace(/\s+/g, " ").trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(VILA_DO_KAGE, k) ? VILA_DO_KAGE[k] : "";
};
let nAtomico = 0;
const AT = p => { const n = `at${++nAtomico}`; return `(?=(?<${n}>${p}))\\k<${n}>`; };   // o "X+" possessivo do Python
const FIM_PALAVRA = "(?![\\p{L}\\p{N}_])";
const K_INI = () => `^${AT("\\s*")}(?:🎼${AT("\\s*")})?`;
const K_KAGE = "(?:Hokage|Kazekage|Raikage)";
const K_NOME = "(?:Hokage do notebook|Hokage-win|Hokage|Kazekage|Raikage)";   // os nomes antigos primeiro (o mais longo vence)
const K_VILA = "(?:Konoha|Suna|Kumo)";
// (21/12, a v59, o fuzz) o \d do Python (str) é todo dígito decimal («١٤:٢٠», «１４:２０»): aqui o \p{Nd}, não o \d do JS
const K_DATA = "(?:\\p{Nd}{1,2}/\\p{Nd}{1,2}\\s+)?";
const K_HORA = "~?\\p{Nd}{1,2}[h:]\\p{Nd}{1,2}x?";               // 08h4x, 16h06, 08:12, 08:3x, ~05h55
const K_HORA_LIVRE = "~?\\p{Nd}{1,2}(?:[h:]\\p{Nd}{1,2}x?|h)";   // também «~16h» (só com o «h»: «item 1:» não é hora)
// (21/12, o cético 5 da v59: a paridade) o [A-Za-z] do Python com o re.I também casa o «İ» e o «ı» (o /iu daqui casa o sinal
// de Kelvin e o s longo, como lá, mas não os dois do «i»): aqui à mão
const DEST = "[A-Za-z\\u0130\\u0131][\\p{L}\\p{N}_.\\-]{0,40}(?:\\s+e\\s+[A-Za-z\\u0130\\u0131][\\p{L}\\p{N}_.\\-]{0,40})?";
// (21/12, a v59: a hora sem «:» nem «.» depois; o _K_HORA_MEIO do origem.py) um pedaço do texto livre do cabeçalho: o
// «14:20» e o «4.1» passam inteiros (o «:» e o «.» entre dois dígitos nunca são o separador). Antes «Kazekage → Hokage,
// 14:20 — x» saía o Kazekage com o texto «20 — x». Vale no HORA, no K_COMPL, no K_DEST2, no para do ASSUNTO_NINJA e no
// CENTRAL_KONOHA. O \d do Python (str) é todo dígito decimal: aqui o \p{Nd}
const K_HORA_MEIO = "\\p{Nd}[:.](?=\\p{Nd})";
// (21/12, docs/KAGES.md §16 do konoha-local; a frente kumo-fala-kages) a hora com os dois-pontos colada no separador
// («Kazekage (Suna) → Raikage, 21/12 19:12: …», o falar_raikage.py): o [^:.\n] parava no «19» e o texto saía «12: …». A
// hora inteira só vale colada no separador; o resto, o texto livre (com o K_HORA_MEIO). A alternância volta atrás como a do
// Python (só os pedaços com o «+» de lá são atômicos)
const HORA = () => `(?:,${AT("\\s*")}(?:(?:\\p{Nd}{1,2}/\\p{Nd}{1,2}${AT("\\s+")})?~?\\p{Nd}{1,2}:\\p{Nd}{1,2}x?(?=\\s*[:.])`
  + `|${AT(`(?:${K_HORA_MEIO}|[^:.\\n]){0,30}`)}))?`;
const VILA_PAREN = "(?:Suna|Konoha|Kumo|notebook|hokage do notebook)";
const rx = (p, f = "u") => new RegExp(p, f);
// O \s do Python (o str.isspace): com o \x1c-\x1f e o \x85, sem o BOM (o \s do JS é o contrário nesses)
const S_PY = "[\\t\\n\\v\\f\\r \\x1c-\\x1f\\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000]";
const SP_CLASSE = S_PY.slice(1, -1);
// (23/12, o cético 7: a paridade dos invisíveis) as regras do recado (as 1b, 1c e 1d) se montam pelo rxR: o \s e o \S de fora
// dos colchetes viram o espaço do Python (o S_PY). Antes, «Konoha\uFEFF (central, 08:12): x» era o Hokage aqui e «Você» lá,
// e «Hokage do Suna\x85, 12h5x: x» o contrário (o fuzz do cético: 109 de 40 mil, todos com o BOM, o \x85 ou o \x1c-\x1f).
// Dentro dos colchetes só há o [\s\S] («qualquer letra» nos dois) e o espaço que já é o do Python
function espacoDoPython(p) {
  let out = "", classe = false;
  for (let i = 0; i < p.length; i++) {
    const c = p[i];
    if (c === "\\") {
      const d = p[i + 1];
      out += classe || (d !== "s" && d !== "S") ? c + d : d === "s" ? S_PY : `[^${SP_CLASSE}]`;
      i++;
    } else {
      if (c === "[") classe = true;
      else if (c === "]") classe = false;
      out += c;
    }
  }
  return out;
}
const rxR = (p, f = "u") => new RegExp(espacoDoPython(p), f);
// (23/12, o cético 7) o «.» entre duas letras de palavra (o «hokage_respostas.py», o «x.com») e o «://» de um link nunca são o
// separador do cabeçalho, como o «:» e o «.» entre dois dígitos (o _K_PALAVRA_MEIO do origem.py; o \w do Python)
const K_PALAVRA_MEIO = "[\\p{L}\\p{N}_]\\.(?=[\\p{L}\\p{N}_])|://";
// "Kazekage para a central-nova-0736, 21/12 08h4x. …" (e com o complemento curto: "…, 21/12 09h0x, com cópia à X. …").
// (21/12, o cético) também o parêntese depois do nome («Kazekage (central do Suna) para a …»), o parêntese com vírgula no
// destino («… para a central-nova-1627 (pedido d02199b3, a W50 do Suna), 20/12 20h2x.») e a cópia antes da data («…, com
// cópia à supabase-celular, 21/12 09h2x.»), sem ponto nem dois-pontos; o destino é atômico (o "{1,80}+" do Python)
const K_PAREN = `(?:${AT("\\s*")}\\([^()\\n]{0,40}\\))?`;
const K_DESTINO = AT("(?:\\([^()\\n]{0,60}\\)|[^,(\\n]){1,80}");
const K_COPIA = `(?:[^,.:\\n]{1,60}?,${AT("\\s*")})?`;
// (21/12 16h, a 2ª rodada: o _K_COMPL do origem.py) o complemento depois da hora, até o separador: «, com cópia à x» e também
// o parêntese inteiro, com vírgula e dois-pontos dentro («…, 21/12 11h0x, em nome da orq-slack (o recado dela foi para a
// pasta …, que o H: daí não baixa hoje). Os links …»). Atômico e limitado (80 pedaços, o parêntese até 160)
// (23/12, o cético 7) e o «.» entre duas letras de palavra e o «://» (o K_PALAVRA_MEIO)
const K_COMPL = () => `(?:${AT("\\s*")},${AT(`(?:\\([^()\\n]{0,160}\\)|${K_HORA_MEIO}|${K_PALAVRA_MEIO}|[^:.\\n]){0,80}`)})?`;
const KAGE_PARA = rxR(`${K_INI()}(?<nome>${K_KAGE})${K_PAREN}${AT("\\s+")}para${AT("\\s+")}(?:a|o)${AT("\\s+")}${K_DESTINO},`
  + `${AT("\\s*")}${K_COPIA}${K_DATA}${K_HORA}${K_COMPL()}${AT("\\s*")}[.:]\\s*`);
// "Kazekage, 08h4x: …" e "Raikage (Kumo), 21/12 08h4x. …"
const KAGE_HORA = rxR(`${K_INI()}(?<nome>${K_KAGE})(?:\\s*\\(\\s*${K_VILA}\\s*\\))?\\s*,\\s*${K_DATA}${K_HORA}\\s*[.:]\\s*`);
// (21/12 16h) o destino até a vírgula da hora ou o separador (o parêntese vai inteiro), a hora opcional e o complemento
// (o _K_DEST2 e o _K_HORA_OPC do origem.py)
const K_DEST2 = () => AT(`(?:\\([^()\\n]{0,60}\\)|${K_HORA_MEIO}|[^,:.(\\n]){1,80}`);
const K_HORA_OPC = () => `(?<hora>,${AT("\\s*")}${K_DATA}${K_HORA})?`;
// "Kazekage → Hokage: …", "Raikage -> Hokage, 08h4x. …", "Kazekage → central-nova-1245, 14h58: …" e "Kazekage →
// usoia-medidor (pela central-nova-1245), 21/12 14h5x. …" (o _KAGE_SETA de 21/12 16h: uma regra só, linear).
// (21/12, a v59: o achado 4; o _K_SETA_DE do origem.py) quem manda na seta também pode ser o personagem da central (Gaara,
// o Kazekage; Naruto, o Hokage) ou a VILA («Konoha → orq-slack e Kazekage: …», «Konoha → Kazekage, 18h1x: …», «Suna →
// Hokage: …»): o Kage DAQUELA vila, com a mesma regra do destino. Com maiúscula, como os outros cabeçalhos; o minúsculo é o
// nome técnico de uma sessão (o «hokage» é o maestro, de qualquer PC) e fica na SETA genérica, com a trava de lá
const K_SETA_DE = "(?:Hokage|Kazekage|Raikage|Gaara|Naruto|Konoha|Suna|Kumo)";
const KAGE_SETA = rxR(`${K_INI()}(?<nome>${K_SETA_DE})${AT("\\s*")}(?:→|->)${AT("\\s*")}(?<dest>${K_DEST2()})${K_HORA_OPC()}`
  + `(?<compl>${K_COMPL()})${AT("\\s*")}(?<sep>[:.])\\s*`);
// (21/12 17h, o cético da 2ª rodada; o _seta_de_kage do origem.py) sem a hora, a seta só vale com os dois-pontos e um
// destino de recado: outro Kage, uma vila, uma central ou o nome técnico de uma ninja (com hífen ou número). «Kazekage →
// Hokage: o deck saiu.» é do Kage; «Raikage → Hokage. ok», «Kazekage → Rachel: pergunta» e «Raikage → pergunta à fila:
// andou?» são do Arthur. Os parênteses do destino saem antes.
// (21/12, a v59; o _DEST_DE_KAGE e o _destino_de_recado do origem.py) sem caixa (o re.I), com o Gaara e o Naruto, e o
// composto «X e Y» com CADA parte de recado («orq-slack e Kazekage»; «orq-slack e a Rachel» é do Arthur). Da vila, a outra
// vila sem a hora não vale: «Konoha → Suna: o RVT» é do Arthur. A central só sozinha, «central do/da <vila ou Kage>» ou o
// nome técnico (central-nova-1245): «Suna → central caiu: veja» e «Kazekage → central caiu, veja: x» são do Arthur.
// O re.I do Python letra a letra, sem o /i do JS: lá o «i» casa o «İ» e o «ı», o «k» o sinal de Kelvin e o «s» o s longo
// (o [A-Za-z] também); o /iu daqui não casa os dois do «i». O \s do Python é o S_PY (o str.isspace, o ESPACO_PY)
const CI_PY = {i: "\\u0130\\u0131", k: "\\u212A", s: "\\u017F"};
const ciPy = w => Array.from(w).map(c => /[A-Za-z]/.test(c) ? `[${c.toLowerCase()}${c.toUpperCase()}${CI_PY[c.toLowerCase()] || ""}]` : c).join("");
const ciAlt = lista => lista.map(ciPy).join("|");
// (21/12, o cético 5; o _NINJA_TEC do origem.py) o nome técnico de ninja no destino sem a hora leva HÍFEN (orq-slack,
// central-nova-1245, usoia-medidor: todas as reais): o dígito sozinho era versão, revisão ou UND («Konoha → v0.9.0.46:
// instalado?», «Hokage → R01.5: …», «Konoha → UND101: …» saíam do Kage)
const NINJA_TEC = "[A-Za-z\\u0130\\u0131\\u017F\\u212A][\\p{L}\\p{N}_.\\-]*-[\\p{L}\\p{N}_.\\-]*";
const DEST_DE_KAGE = rxR(`^(?:${ciPy("Hokage")}(?:${ciPy("-win")}|${ciPy(" do notebook")})?`
  + `|${ciAlt(["Kazekage", "Raikage", "Gaara", "Naruto", "Konoha", "Suna", "Kumo"])}`
  + `|${ciPy("central")}(?:${S_PY}+${ciPy("d")}[oaOA]${S_PY}+(?:${ciAlt(["Konoha", "Suna", "Kumo", "notebook", "Hokage", "Kazekage", "Raikage"])}))?`
  + `|${NINJA_TEC})$`);
const DEST_E = rxR(`${S_PY}+e${S_PY}+`);
// (21/12, o cético 5; o _PERSONAGEM_TEC do origem.py) o personagem com o nome técnico entre parênteses («Yamato
// (usoia-medidor)», como o Kazekage escreve) vale pelo nome técnico. O [^\s()] e o \s são os do Python (o S_PY); a palavra
// antes nunca passa de um «(» nem de um espaço: linear
const PERSONAGEM_TEC = rxR(`[^${S_PY.slice(1, -1)}()]+${S_PY}*\\(${S_PY}*(${NINJA_TEC})${S_PY}*\\)`, "gu");
// (21/12, o cético 5 da v59: a regressão; o _K_HORA_ITEM e o _K_HORA_PAREN do origem.py) a hora também como um ITEM do
// complemento da KAGE_SETA (o fim, ou entre duas vírgulas; até 30 letras antes dela, com um espaço) e no parêntese do fim do
// destino: «Kazekage → central do Konoha (central-nova-1245), para a ninja usoia-medidor, 21/12 20:4x. Três coisas. …» (real,
// 21/12 20h4x: saía «Você»), «Kazekage → central do Konoha, para a ninja usoia-medidor, 17h2x: …» e «Konoha → Kazekage
// (21/12, 21h1x). x». A versão («…, 0.9.0.46: …») não é hora. O compl e o destino já vêm limitados (80 pedaços); o espaço
// novo é o do Python (o S_PY)
const K_HORA_ITEM = rxR(`,(?:[^,\\n]{0,30}?${S_PY})?${AT(`${S_PY}*`)}${K_DATA}${K_HORA}${AT(`${S_PY}*`)}(?=,|$)`);
const K_HORA_PAREN = rxR(`\\((?:[^()\\n]{0,60}?,${AT(`${S_PY}*`)})?${K_DATA}${K_HORA}${AT(`${S_PY}*`)}\\)${AT(`${S_PY}*`)}$`);
const ESPACOS_PY = rxR(`${S_PY}+`, "gu");
const juntaPy = t => txt(t).replace(ESPACOS_PY, " ");   // o re.sub(r"\s+", " ", t) do Python
const VILAS = ["konoha", "suna", "kumo"];
// o casefold do Python no que importa aqui (os nomes dos Kages e das vilas): o toLowerCase já leva o sinal de Kelvin ao «k»;
// o s longo (U+017F) vira «s» (no toLowerCase ele fica)
const dobra = t => txt(t).toLowerCase().replace(/\u017F/g, "s");
// a vila de quem manda na seta (o _vila_da_seta): o Kage pelo nome (o kageDeNome, sem caixa) ou a própria vila
function vilaDaSeta(nome) {
  const n = dobra(stripPy(juntaPy(nome)));
  return kageDeNome(n) || (VILAS.includes(n) ? n : "");
}
// o destino da seta sem a hora: cada parte do «X e Y» (os parênteses fora) é um Kage, uma vila, uma central ou o nome
// técnico de uma ninja; da vila, a outra vila não conta. O destino já vem limitado (80 pedaços; o «para» da SETA, 41 letras)
// (o cético 5) ou o mesmo com o personagem trocado pelo nome técnico do parêntese («Yamato (usoia-medidor)»)
function destinoDeRecado(dest, daVila = false) {
  const todas = d => stripPy(txt(d).replace(/\([^()\n]*\)/g, " ")).split(DEST_E)
    .every(p => DEST_DE_KAGE.test(p) && !(daVila && VILAS.includes(dobra(p))));
  return todas(dest) || todas(txt(dest).replace(PERSONAGEM_TEC, "$1"));
}
// (o cético 5) com a hora (logo depois do destino, como item do complemento ou no parêntese do fim do destino), sim; sem
// ela, só com os dois-pontos, nada entre o destino e eles («Kazekage → Hokage, me explica: o que houve» é do Arthur) e um
// destino de recado
// (23/12) daVila: quem manda é a vila (o CENTRAL_SETA passa true; sem ele, o nome diz, como antes)
const setaDeKage = (g, daVila) => !!g.hora || K_HORA_ITEM.test(g.compl || "") || K_HORA_PAREN.test(g.dest)
  || (g.sep === ":" && !g.compl && destinoDeRecado(g.dest, daVila === undefined ? VILAS.includes(dobra(g.nome)) : daVila));
// (21/12, a v59: o achado 5; o _seta_generica do origem.py) a SETA genérica («orq-slack → central-nova-1245: …»): a ninja de
// sempre. O que a KAGE_SETA lê (o título com maiúscula e a vila) e a vila em qualquer caixa nunca passam aqui; o resto do
// nome de Kage (sem caixa: kazekage, gaara, hokage-win…) só com o destino de recado, e fica com o nome como veio e sem o PC
const K_SETA_DE_RX = rxR(`^${K_SETA_DE}$`);
function setaGenerica(nome, para) {
  if (!vilaDaSeta(nome)) return true;
  if (K_SETA_DE_RX.test(nome) || VILAS.includes(dobra(nome))) return false;
  return destinoDeRecado(para);
}
// (21/12, a v59) o cartão do Kage só para o título com maiúscula (o nome que o classificar dá ao recado de um Kage): o
// «hokage -> maestro-win: ok» e o «gaara → maestro-win: ok» (a SETA genérica, o nome minúsculo e sem PC) não são o Kage
const TITULOS_KAGE = ["Hokage", "Kazekage", "Raikage"];
const kageDoTitulo = r => r && r.tipo === "sessao" && TITULOS_KAGE.includes(r.nome) ? kageDe(r.nome, r.pc) : "";
// "Konoha (central, 08:12): …" e "Kumo (central, 21/12 08h4x). …" (a hora dentro do parêntese é obrigatória)
// (23/12) e com a seta depois do parêntese: «🎼 Konoha (central, 08:5x) → orq-slack: ENVIO …» e «🎼 Konoha (central, 10:2x) →
// orq-slack, com cópia ao Kazekage: ENVIO …» (a hora já está no parêntese: qualquer destino; o destino e o complemento saem).
// Os espaços depois do «)» são atômicos e os do Python (o S_PY), também depois do separador: a seta opcional não volta atrás,
// e o BOM depois do separador fica no texto como lá («Konoha (central, 08:12): U+FEFFx» dava «x» e agora dá «U+FEFFx», o
// mesmo do origem.py; nenhuma fala real tem o BOM ali)
const VILA_CENTRAL = rxR(`${K_INI()}(?<vila>${K_VILA})\\s*\\(\\s*central\\s*,\\s*${K_DATA}${K_HORA}\\s*\\)${AT(`${S_PY}*`)}`
  + `(?:(?:→|->)${AT(`${S_PY}*`)}${K_DEST2()}${K_HORA_OPC()}${K_COMPL()}${AT(`${S_PY}*`)})?[.:]${S_PY}*`);
// "Suna → Konoha · skill …" e "Konoha → Suna, 08h4x: …" (o «·» ou a hora; o cético de 21/12: "Suna → Konoha. passa o
// RVT" e "Konoha → Suna: o RVT" são do Arthur)
const VILA_SETA = rxR(`${K_INI()}(?<vila>${K_VILA})\\s*(?:→|->)\\s*${K_VILA}(?:\\s*,\\s*${K_DATA}${K_HORA}\\s*[·:.]|\\s*·)\\s*`);
// "Hokage do notebook, ~16h: …" e "Hokage-win, 15h2x: …" (com a vírgula, só com a hora LOGO antes do separador) e o
// "Hokage do notebook: …" com um recado de 20 letras ou mais depois («Hokage do notebook: voltou?» é do Arthur); o
// «Hokage-win:» sem a hora é do Arthur
// (23/12) e o «Hokage do Suna, 12h5x: …» (o Kazekage se citou assim), só com a hora, como o «Hokage do notebook, …hora:»;
// (o cético 7: o achado 4) com os minutos ou o «~» («12h5x», «~16h»): «Hokage do Suna, 10h: voltou?» é do Arthur
const HOKAGE_ANTIGO = rxR(`${K_INI()}(?:(?<nome>Hokage do notebook|Hokage-win)\\s*,${AT("\\s*")}[^:.\\n]{0,30}?${K_HORA_LIVRE}`
  + `\\s*[.:]|(?<suna>Hokage do Suna)\\s*,${AT("\\s*")}[^:.\\n]{0,30}?(?:${K_HORA}|~\\p{Nd}{1,2}h)\\s*[.:]`
  + `|(?<nb>Hokage do notebook)\\s*:(?=${AT("\\s*")}\\S[\\s\\S]{19}))\\s*`);
// "🎼 Orquestra: do Kazekage (central do Suna), 21/12 08h2x. …" e "🎼 Orquestra: do Hokage-win (deadbeef). …"
const ORQ_DO_KAGE = rxR(`${K_INI()}Orquestra\\s*:\\s*do\\s+(?<nome>${K_NOME})${FIM_PALAVRA}(?:\\s*\\([^()\\n]{0,40}\\))?`
  + `(?:\\s*,\\s*${K_DATA}${K_HORA})?\\s*[.:,]\\s*`);
// "🎼 Orquestra (Hokage-win): …" e "🎼 Orquestra (Hokage-win, pela coordenação da Task Force), 08/12: …"
const ORQ_PAREN = rxR(`${K_INI()}Orquestra\\s*\\(\\s*(?<nome>${K_NOME})${FIM_PALAVRA}[^()\\n]{0,60}\\)(?:\\s*,[^:\\n]{0,20})?\\s*:\\s*`);
// (21/12, o cético) "Orquestra: Kazekage para a ninja viagem-2212 do Konoha, 20/12 17h15. …" (sem o «do»): depois do
// «Orquestra:», o cabeçalho do Kage vale (o recadoKage tenta de novo no resto)
const ORQ_PREFIXO = rxR(`${K_INI()}Orquestra${AT("\\s*")}:${AT("\\s*")}`);
// (21/12, o cético) a ninja de outra vila que a orquestra digitou: "Orquestra (tailscale-sem-login, Konoha, …): …" e
// "Orquestra (Konoha, ninja whatsapp-hokage, 10:2x, …): …" -> a ninja (não o Kage), com o PC da vila
const ORQ_NINJA = rxR(`${K_INI()}Orquestra${AT("\\s*")}\\(${AT("\\s*")}(?:(?<vila>${K_VILA})\\s*,\\s*ninja${AT("\\s+")}`
  + `(?<nome>[\\p{L}\\p{N}_.\\-]{2,40})|(?!${K_VILA}${FIM_PALAVRA})(?<nome2>[\\p{L}\\p{N}_.\\-]{2,40})\\s*,\\s*(?<vila2>${K_VILA})`
  + `${FIM_PALAVRA})[^()\\n]{0,100}\\)\\s*:\\s*`);
// "Hokage do notebook → Hokage-win, 08h0x." e "Hokage-win → …" (o _HOKAGE_PC; o Hokage do notebook é o Kazekage)
// (21/12, o cético 5: a paridade) os nomes com o re.I do Python letra a letra (o ciPy: o «i» casa o «İ» e o «ı», como lá); o
// «Hokage-wın» (o i sem ponto) casa nos dois lados e o kageDeNome não o conhece: o kageRes dá null (lá, o _kage dá None)
const HOKAGE_PC = rxR(`^${AT("\\s*")}(?<nome>${ciPy("Hokage do notebook")}|${ciPy("Hokage-win")})\\s*(?:→|->)\\s*${DEST}${HORA()}\\s*[:.]\\s*`, "iu");
// ---- 1c. A ninja (ou o Kage) com a vila no cabeçalho (21/12 16h) ------------------------------------------------------
// Pedido do Arthur às 15h0x («mensagens chegandop sem imagem e nome do ninja»): os recados que ninjas e Kages digitam na
// central saíam como «Você». Port fiel das regras do origem.py de 21/12 16h (_V_NINJA, _N_NINJA, _SETA_VILA_HORA, _KAGE_A,
// _SETA_VILA, _ASSUNTO_NINJA, _CENTRAL_KONOHA e _ASSINATURA_KAGE, com o _ninja_com_vila e o _assinatura_kage), sempre com
// a hora ou o nome técnico de ninja (hífen ou número): «Zeca (Suna) → manda o RVT. agora», «Kazekage (Suna) a central caiu:
// veja» e «manda o código para ele — Kazekage» continuam do Arthur. A ninja leva o nome dela e o PC da vila (o rosto e o
// nome saem do «nomes» que aquele PC publica: hoje.painel.personagens, pelo porNome do quemFala); o nome de Kage vira o
// Kage da vila.
// O (?i:…) do Python é letra a letra: o JS só tem o modificador nos motores novos (o Safari de antes não compila). As
// mesmas letras do re.I do Python (e do /iu): o «k» casa o sinal de Kelvin (U+212A) e o «s», o s longo (U+017F)
const CI_EXTRA = {k: "\\u212A", s: "\\u017F"};
const ci = w => Array.from(w).map(c => `[${c.toLowerCase()}${c.toUpperCase()}${CI_EXTRA[c.toLowerCase()] || ""}]`).join("");
const V_NINJA = `(?:${["Suna", "Konoha", "Kumo", "notebook"].map(ci).join("|")})`;
const N_NINJA = () => `[A-Za-z]${AT("[\\p{L}\\p{N}_.\\-]{1,40}")}`;
// o [^\W\d_] do Python (letra, sem o dígito decimal nem o «_»): \p{L}, \p{Nl} e \p{No}
const LETRA_PY = "[\\p{L}\\p{Nl}\\p{No}]";
// "orq-slack (Suna, 14:57) → central do Konoha: …", "orq-slack (Suna, 21/12 12:22) → central do Konoha. …" e "(Suna, 14:4x)"
const SETA_VILA_HORA = rxR(`^(?<nome>${N_NINJA()})${AT("\\s*")}\\(${AT("\\s*")}(?<vila>${V_NINJA})${AT("\\s*")},${AT("\\s*")}`
  + `${K_DATA}${K_HORA}${AT("\\s*")}\\)${AT("\\s*")}(?:→|->)${AT("\\s*")}${K_DEST2()}${K_HORA_OPC()}${K_COMPL()}${AT("\\s*")}[:.]\\s*`);
// "Kazekage (Suna) à central do Konoha (central-nova-1245), 21/12 14h2x. Recebido. …", "Kazekage (Suna) à central-nova-1245,
// 14h4x: …" e "orq-slack (Suna) para a central-nova-1245, 21/12 14h1x: …": sempre com a hora
const KAGE_A = rxR(`^(?<nome>${N_NINJA()})${AT("\\s*")}\\(${AT("\\s*")}(?<vila>${V_NINJA})${AT("\\s*")}\\)${AT("\\s*")}`
  + `(?:à|ao?|para${AT("\\s+")}(?:a|o))${AT("\\s+")}${K_DESTINO},${AT("\\s*")}${K_COPIA}${K_DATA}${K_HORA}${K_COMPL()}${AT("\\s*")}[.:]\\s*`);
// "orq-slack-1712 (Suna) → central do Konoha, 21/12 15:41. …" (com a hora) e "orq-slack (Suna) → central do Konoha: …" (sem
// ela, só o nome de ninja, com hífen ou número: o ninjaComVila confere). (23/12, o cético da v68, achado 2) um complemento
// curto no parêntese: «orq-konoha-suna-fala-2312 (Suna, para o Kazekage) → central do Konoha, 23/12 11h2x: …» (real); com
// ele, só o nome técnico ou a hora
const SETA_VILA = rxR(`^(?<nome>${N_NINJA()})${AT("\\s*")}\\(${AT("\\s*")}(?<vila>${V_NINJA})(?<paren>${AT("\\s*")},${AT("[^()\\n]{0,60}")})?`
  + `${AT("\\s*")}\\)${AT("\\s*")}(?:→|->)`
  + `${AT("\\s*")}${K_DEST2()}${K_HORA_OPC()}${K_COMPL()}${AT("\\s*")}[:.]\\s*`);
// "Slack→Kumo (orq-slack-kumo-2112, Suna, 21/12 11h1x): …" e "Slack→Kumo (orq-slack-kumo-2112, Suna, 11h3x) para a
// whatsapp-hokage: …": o assunto com a seta, a ninja, a vila e a hora no parêntese (o assunto vai em negrito no balão)
const PAL_PY = "[\\p{L}\\p{N}_\\-]";
const ASSUNTO_NINJA = rxR(`^(?<assunto>${LETRA_PY}${AT(`${PAL_PY}{0,30}`)}${AT("\\s*")}(?:→|->)${AT("\\s*")}${LETRA_PY}`
  + `${AT(`${PAL_PY}{0,30}`)})${AT("\\s*")}\\(${AT("\\s*")}(?<nome>${N_NINJA()})${AT("\\s*")},${AT("\\s*")}(?<vila>${V_NINJA})`
  + `${AT("\\s*")},${AT("\\s*")}${K_DATA}${K_HORA}${AT("\\s*")}\\)(?:${AT("\\s+")}(?<para>para${AT("\\s+")}(?:a|o)${AT("\\s+")}`
  + `${AT(`(?:${K_HORA_MEIO}|[^:.\\n]){1,60}`)})|${AT("\\s*")})[:.]\\s*`);   // (a v59) o para atômico, com a hora no meio
const CENTRAL_KONOHA = rxR(`^Central do Konoha${AT("\\s*")}(?:→|->)${AT("\\s*")}${AT(`(?:${K_HORA_MEIO}|[^:\\n]){1,60}`)}:\\s*`, "iu");
// "… — Kazekage, 21/12 10h30" no FIM (o código do WhatsApp do Hokage que o Kazekage digitou às 10h20 e às 10h30): o
// travessão, o nome do Kage com maiúscula e SEMPRE a hora; procurado só nas últimas 80 letras
const ASSINATURA_KAGE = rxR(`\\s—${AT("\\s*")}(?<nome>${K_KAGE})${AT("\\s*")},${AT("\\s*")}${K_DATA}${K_HORA}${AT("\\s*")}\\.?`
  + `${AT("\\s*")}$`);
// o que o origem.py para antes da assinatura e o celular não portou (o «[Suna · informação]» e o Retomador): a assinatura
// não vale ali (o Kage errado é pior; fica como antes)
const ANTES_DA_ASSINATURA = rxR(`^\\s*(?:\\[(?:Suna|Konoha|Kumo)\\s*·\\s*${I_PY}nforma[çc][ãa]o\\]|cont${I_PY}nuar \\(do maestro${FIM_PY})`, "iu");
const NOME_DE_NINJA = /[-\p{Nd}]/u;   // «orq-slack», «slack2»: o nome técnico de uma ninja (o «Zeca» não é)
// (21/12, o cético 5: recados reais de 21/12 que saíam «Você» ou «Orquestra», de antes da v59; o _URGENTE, o _DO_VILA_NINJA
// e o _KAGE_NINJA do origem.py)
//   «URGENTE · orq-slack (Suna) -> central do Konoha, 21/12 17:35. Trabalho do 360…»: o «URGENTE ·» (só maiúsculo) antes de
//   um cabeçalho de ninja ou de Kage; o resto se classifica sem ele e o texto leva o «**URGENTE**» no começo (o classificar);
//   «Do Suna (ninja orq-chave-pro-suna, pedido do Kazekage de 15h4x, preparo da viagem de 22/12): a key …»: a ninja da vila;
//   «Orquestra: Kazekage (ninja regra-andressa-2112, Suna) para a central do Konoha: pacote…»: a ninja que trabalha para o
//   Kage, com o PC da vila (não o Kage). O nome sempre técnico (hífen ou número). O espaço do URGENTE é o do Python (S_PY)
const URGENTE = rxR(`^URGENTE${AT(`${S_PY}*`)}·${AT(`${S_PY}*`)}`);
// (23/12, o cético da v68, achado 2) e com a seta e o destino depois do «)»: «Do Suna (ninja orq-konoha-suna-fala-2312, para o
// Kazekage) → central do Konoha, 23/12: aviso de TESTE» (real)
const DO_VILA_NINJA = rxR(`^D[oa]${AT("\\s+")}(?<vila>${K_VILA})${AT("\\s*")}\\(${AT("\\s*")}ninja${AT("\\s+")}(?<nome>${N_NINJA()})`
  + `${AT("\\s*")}(?:,${AT("[^()\\n]{0,160}")})?\\)(?:${AT("\\s*")}(?:→|->)${AT("\\s*")}${K_DEST2()}${K_HORA_OPC()}${K_COMPL()}`
  + `${AT("\\s*")}[:.]|${AT("\\s*")}:)\\s*`);
const KAGE_NINJA = rxR(`${K_INI()}(?:Orquestra${AT("\\s*")}:${AT("\\s*")})?${K_KAGE}${AT("\\s*")}\\(${AT("\\s*")}ninja${AT("\\s+")}`
  + `(?<nome>${N_NINJA()})${AT("\\s*")},${AT("\\s*")}(?<vila>${K_VILA})${FIM_PALAVRA}${AT("[^()\\n]{0,100}")}\\)${AT("\\s*")}`
  + `(?:(?:à|ao?|para${AT("\\s+")}(?:a|o))${AT("\\s+")}|(?:→|->)${AT("\\s*")})${K_DEST2()}${K_HORA_OPC()}${K_COMPL()}${AT("\\s*")}[:.]\\s*`);
// ---- 1d. A central pela vila e a ninja com a vila (23/12, a frente recados-formatos) ------------------------------------
// O cético da 2ª rodada da v59 (cortado no desligamento de 21/12): 34 dos 76 recados da central do Konoha ao Suna de 4 dias
// saíam «Você». Port fiel do origem.py da aaca0de (_K_CENTRAL, _K_ASSUNTO_HORA, _CENTRAL_HORA, _CENTRAL_SETA, _CENTRAL_A,
// _K_HORA_SOLTA, _ORQ_PONTO_VILA, _VILA_ASSUNTO, _NINJA_DO_VILA, _NINJA_VILA_HORA e _ASSUNTO_TRAVESSAO, com o _central_da_vila,
// o _ninja_da_vila e o _com_titulo). A vila sempre com maiúscula e SEMPRE com a hora ou o nome técnico: «Da central do Konoha
// não chegou nada», «Central do Konoha caiu?», «Konoha, me manda o print», «viagem do Konoha amanhã», «o supabase-celular
// (Konoha) terminou?» e «rodou — beleza» continuam do Arthur. O espaço é o do Python (o S_PY), também no fim; os possessivos
// de lá, o AT de sempre (50 mil espaços não travam: o teste mede)
const SP0 = () => AT(`${S_PY}*`), SP1 = () => AT(`${S_PY}+`);
// «Da central do Konoha (central-nova-0812)» e «Central do Suna»: o «Da» e o «Central» como estão escritos, a vila com
// maiúscula e o parêntese com o nome técnico da central (o _K_PAREN, aqui com o espaço do Python)
const K_CENTRAL_NOME = () => `${K_INI()}(?:Da${SP1()}central|Central)${SP1()}d[oa]${SP1()}(?<vila>${K_VILA})${FIM_PALAVRA}`;
const K_CENTRAL = () => `${K_CENTRAL_NOME()}(?:${SP0()}\\([^()\\n]{0,40}\\))?`;
// o assunto depois da hora: o K_COMPL com 200 pedaços (o real de 23/12, 09h1x, tem 107 letras), atômico
const K_ASSUNTO_HORA = () => `(?:${SP0()},${AT(`(?:\\([^()\\n]{0,160}\\)|${K_HORA_MEIO}|${K_PALAVRA_MEIO}|[^:.\\n]){0,200}`)})?`;
// (23/12, o caso real da conversa da central do Konoha, 09:28; o _KAGE_HORA_TITULO e o _kage_hora_titulo do origem.py)
// «Kazekage, 09h3x, URGENTE (o Arthur está esperando): leia agora …» saía «Você»: o KAGE_HORA quer o separador logo depois da
// hora. Agora UM complemento curto entre a hora e o separador vira o título em negrito, nos três Kages (só o título com
// maiúscula, como o KAGE_HORA). Até 60 letras (por letra, como o len do Python, depois de juntar os espaços), o parêntese
// inteiro (sem outro dentro), nenhum «:» nem «.» solto (o K_HORA_MEIO e o K_PALAVRA_MEIO passam); a hora mascarada ou com a
// data («Kazekage, 14h30, reunião: lembra» é do Arthur; o kageHoraTitulo confere). Atômico e limitado (80 pedaços)
const K_TITULO_CURTO = () => AT(`(?:\\([^()\\n]{0,60}\\)|${K_HORA_MEIO}|${K_PALAVRA_MEIO}|[^:.()\\n]){1,80}`);
const K_TITULO_MAX = 60;
const KAGE_HORA_TITULO = rxR(`${K_INI()}(?<nome>${K_KAGE})(?:${SP0()}\\(${SP0()}${K_VILA}${SP0()}\\))?${SP0()},${SP0()}`
  + `(?<data>${K_DATA})(?<hm>${K_HORA})${SP0()},(?<compl>${K_TITULO_CURTO()})[:.]${S_PY}*`);
// "Da central do Konoha (central-nova-0812), 08h2x, para DEPOIS do painel: …", "Da central do Konoha, 08h5x, troca no item 4b
// da sua lista: …" e "Central do Konoha (central-nova-1245), 21/12 13:0x. Pedido: …" (a hora logo depois da vírgula; o assunto
// vira o título). (23/12, o cético 7: o achado 4) a hora MASCARADA (a central sempre escreve assim) ou o nome técnico da central
// no parêntese («(central-nova-1245), 21/12 13:00.»): «Central do Konoha, 14h30: caiu?» é do Arthur (o centralDaVila confere)
const K_HORA_MASC = "~?\\p{Nd}{1,2}[h:]\\p{Nd}x";
const CENTRAL_HORA = rxR(`${K_CENTRAL_NOME()}(?:${SP0()}\\((?<paren>${AT("[^()\\n]{0,40}")})\\))?${SP0()},${SP0()}${K_DATA}`
  + `(?<hm>${K_HORA})(?<compl>${K_ASSUNTO_HORA()})${SP0()}[:.]${S_PY}*`);
// (23/12, o cético 7: a família 1, 13 recados reais de 21/12 na conversa do Suna) a hora MASCARADA no parêntese logo depois da
// vila, o destino opcional («ao Kazekage», «→ orq-slack») e o assunto depois da vírgula (vira o título): «Central do Konoha
// (18h1x), para a orq-slack: …», «Central do Konoha (20h2x) ao Kazekage, KPI: …». «Central do Konoha (18h30): caiu?» é do Arthur
const CENTRAL_PAREN_HORA = rxR(`${K_CENTRAL_NOME()}${SP0()}\\(${SP0()}${K_DATA}${K_HORA_MASC}${SP0()}\\)(?:(?:${SP1()}(?:à|ao?|para`
  + `${SP1()}(?:a|o))${SP1()}|${SP0()}(?:→|->)${SP0()})${K_DEST2()})?(?<compl>${K_ASSUNTO_HORA()})${SP0()}[:.]${S_PY}*`);
const NINJA_TEC_RX = rxR("^[A-Za-z][\\p{L}\\p{N}_.\\-]{0,40}-[\\p{L}\\p{N}_.\\-]{0,40}$");   // o fullmatch do _NINJA_TEC_RX
// "Central do Konoha (central-nova-1245) → orq-slack, 21/12 14:0x. …" (a trava da seta da vila) e "Central do Konoha →
// orq-slack, menções do Slack desde 13:53 lidas às 14:29 (o 429 do Suna)⏎⏎…" (a linha do cabeçalho fecha com a linha em
// branco: só com o destino de recado e uma hora; o complemento vira o título)
const CENTRAL_SETA = rxR(`${K_CENTRAL()}${SP0()}(?:→|->)${SP0()}(?<dest>${K_DEST2()})${K_HORA_OPC()}(?<compl>${K_COMPL()})`
  + `(?:${SP0()}(?<sep>[:.])|${AT("[ \\t\\r]*")}\\n${AT("[ \\t\\r]*")}\\n)${S_PY}*`);
// "Central do Konoha (central-nova-1245) ao Kazekage, 21/12 14:1x. …" (o «à/ao/para a», como o KAGE_A)
const CENTRAL_A = rxR(`${K_CENTRAL()}${SP1()}(?:à|ao?|para${SP1()}(?:a|o))${SP1()}${K_DESTINO},${SP0()}${K_COPIA}${K_DATA}${K_HORA}`
  + `${K_COMPL()}${SP0()}[.:]${S_PY}*`);
// uma hora solta no complemento (o «lidas às 14:29»): nunca no meio de um número ou de uma versão (o \w do Python)
const K_HORA_SOLTA = rxR(`(?<![\\p{L}\\p{N}_:/.~])${K_HORA}(?![\\p{L}\\p{N}_:])`);
// "🎼 Orquestra · Konoha (WIN-EAD6OD66GE7), 20/12 21h08: …" e "🎼 Orquestra · Konoha (WIN), 20/12 21h08: …"
const ORQ_PONTO_VILA = rxR(`${K_INI()}Orquestra${SP0()}·${SP0()}(?<vila>${K_VILA})${FIM_PALAVRA}(?:${SP0()}\\([^()\\n]{0,40}\\))?`
  + `${SP0()},${SP0()}${K_DATA}${K_HORA}${SP0()}[:.]${S_PY}*`);
// "Konoha, consertos conferidos (18h5x): relatório em …": a vila, o assunto (vira o título) e SÓ a hora entre parênteses,
// com os dois-pontos logo depois («Konoha, me manda o print» e «Konoha, o render (de ontem): x» são do Arthur). (23/12, o
// cético da v68, achado 1) a hora mascarada («…x») ou com a data, a trava do kageHoraTitulo: com a hora exata sem a data é o
// lembrete do Arthur («Suna, reunião com o Roberto (10h30): me lembra 5 min antes»; o centralDaVila confere). Limite
// conhecido: o real «Konoha, consertos conferidos (18h52): …» (20/12) passa a «Você»
const VILA_ASSUNTO = rxR(`${K_INI()}(?<vila>${K_VILA})${SP0()},${SP0()}(?<assunto>[^${SP_CLASSE}():]${AT("[^():\\n]{0,59}")})`
  + `\\(${SP0()}(?<data>${K_DATA})(?<hm>${K_HORA})${SP0()}\\)${SP0()}:${S_PY}*`);
// (23/12, o cético 7: o achado 2) a orquestra com o Kage (ou a central da vila) e a hora no parêntese ou no assunto, quando o
// ORQ_PAREN não lê (o assunto passa de 20 letras, ou vem a seta, ou o «para»): «🎼 Orquestra (Kazekage, 14h3x), para o papel
// do Raikage: …» (real, 21/12), «Orquestra (central de Konoha, maquina-79, 05h5x): …» e «Orquestra (central do Konoha,
// maquina-f2 · 15/12 09h5x) → Kazekage: …» (reais de 11/12 e 15/12). O destino da seta sai; o assunto vira o título
const ORQ_KAGE_HORA = rxR(`${K_INI()}Orquestra${SP0()}\\(${SP0()}(?:(?<nome>${K_NOME})|central${SP1()}d[eoa]${SP1()}(?<cvila>Konoha`
  + `|Suna|Kumo|WIN|notebook))${FIM_PALAVRA}(?<paren>${AT("[^()\\n]{0,60}")})\\)(?:${SP0()}(?:→|->)${SP0()}${K_DEST2()})?`
  + `(?<compl>(?:${SP0()},|${SP1()}(?=para\\s))${AT(`(?:\\([^()\\n]{0,160}\\)|${K_HORA_MEIO}|${K_PALAVRA_MEIO}|[^:.\\n]){0,200}`)})?`
  + `${SP0()}:${S_PY}*`);
const VILA_DA_CENTRAL = {konoha: "konoha", win: "konoha", suna: "suna", notebook: "suna", kumo: "kumo"};
// a ninja de outra vila pelo nome técnico (hífen ou número; nunca um nome de Kage) e a vila, sempre com a hora ou com o
// assunto e o «—»: "viagem-2212 do Konoha, 07h37: …", "supabase-celular (Konoha), 09:25: …" e "achado depois do parear —
// supabase-celular (Konoha), leitura no -3 às 08:55: …" (o assunto antes do «—» vira o título; o complemento só com uma
// hora, e vai ao título depois de um « · »). «gera — a supabase-celular (Konoha) está com …» é do Arthur (depois do «—», o
// nome, nunca um artigo)
const NINJA_DO_VILA = rxR(`^(?<nome>${N_NINJA()})${SP1()}d[oa]${SP1()}(?<vila>${K_VILA})${SP0()},${SP0()}${K_DATA}${K_HORA}${SP0()}`
  + `[:.]${S_PY}*`);
const NINJA_VILA_HORA = rxR(`^(?<nome>${N_NINJA()})${SP0()}\\(${SP0()}(?<vila>${V_NINJA})${SP0()}\\)${SP0()},${SP0()}${K_DATA}`
  + `${K_HORA}${SP0()}[:.]${S_PY}*`);
const ASSUNTO_TRAVESSAO = rxR(`^(?<assunto>${LETRA_PY}${AT("[^—:\\n()]{0,39}")})—${SP0()}(?<nome>${N_NINJA()})${SP0()}\\(${SP0()}`
  + `(?<vila>${V_NINJA})${SP0()}\\)(?<compl>${SP0()},${AT(`(?:${K_HORA_MEIO}|${K_PALAVRA_MEIO}|[^:.\\n]){1,60}`)})?${SP0()}:${S_PY}*`);
// (23/12, o cético 7: as famílias 2 a 5, reais de 18/12 a 21/12 na conversa do Suna) a ninja de outra vila que escreve pela
// central, sempre com a hora e o nome técnico (hífen ou número; nunca um nome de Kage): «Konoha (recado-cara-kage), 21/12
// 19h4x: …», «Konoha (ninja instalar-0943-kpi, a pedido da central-nova-1627), 20/12 16h5x: …» (com o Kage no lugar da ninja,
// «Konoha (Hokage do WIN, maquina-79), 13h5x: …», o Kage, só quando ele é o da vila); «Da suna-viagem (Konoha), 18/12 07h13, a
// mando da central do Konoha. …» e «Da ninja whatsapp-hokage (Konoha, 12:4x): …» (o assunto depois da hora vira o título);
// «Orquestra (da central-nova-1155, pela ninja usoia-medidor do Konoha, 18/12 21h1x): …» e «Pedido da central da Konoha (…),
// pela ninja release-celular, 18/12 18h12: …» (o ninjaPelaCentral confere)
const VILA_NINJA_HORA = rxR(`${K_INI()}(?<vila>${K_VILA})${SP0()}\\(${SP0()}(?:(?<kage>Hokage|Kazekage|Raikage)(?:${SP1()}d[oa]${SP1()}`
  + `${AT("[\\p{L}\\p{N}_\\-]{1,30}")})?|(?:ninja${SP1()})?(?<nome>${N_NINJA()}))${SP0()}(?:,${AT("[^()\\n]{0,100}")})?\\)${SP0()},`
  + `${SP0()}${K_DATA}${K_HORA}(?<compl>${K_ASSUNTO_HORA()})${SP0()}[:.]${S_PY}*`);
const DA_NINJA_VILA = rxR(`^D[oa]${SP1()}(?:ninja${SP1()})?(?<nome>${N_NINJA()})${SP0()}\\(${SP0()}(?<vila>${V_NINJA})${SP0()}(?:,${SP0()}`
  + `${K_DATA}${K_HORA}${SP0()}\\)|\\)${SP0()},${SP0()}${K_DATA}${K_HORA})(?<compl>${K_ASSUNTO_HORA()})${SP0()}[:.]${S_PY}*`);
const PELA_NINJA = () => `pela${SP1()}ninja${SP1()}(?<nome>${N_NINJA()})`;
const ORQ_PELA_NINJA = rxR(`${K_INI()}Orquestra${SP0()}\\(${SP0()}da${SP1()}central${AT("[^,()\\n]{0,40}")},${SP0()}${PELA_NINJA()}`
  + `${SP1()}d[oa]${SP1()}(?<vila>${K_VILA})${SP0()},${SP0()}${K_DATA}${K_HORA}${SP0()}\\)${SP0()}:${S_PY}*`);
const PEDIDO_PELA_NINJA = rxR(`^Pedido${SP1()}da${SP1()}central${SP1()}d[oa]${SP1()}(?<vila>${K_VILA})${FIM_PALAVRA}(?:${SP0()}\\(`
  + `${AT("[^()\\n]{0,40}")}\\))?${SP0()},${SP0()}${PELA_NINJA()}${SP0()},${SP0()}${K_DATA}${K_HORA}${SP0()}[:.]${S_PY}*`);
// o espaço do Python (o str.isspace: com o \x1c-\x1f e o \x85, sem o BOM), para o lstrip e o strip de lá. O strip é à mão,
// letra a letra: o «\s+$» de uma regex volta atrás em cada espaço (50 mil espaços antes de uma letra = quadrático)
const ESPACO_PY = new Set([..."\t\n\v\f\r \x1c\x1d\x1e\x1f\x85\xa0\u{1680}\u{2028}\u{2029}\u{202F}\u{205F}\u{3000}"].map(c => c.charCodeAt(0)));
for (let c = 0x2000; c <= 0x200a; c++) ESPACO_PY.add(c);
const espacoPy = t => ESPACO_PY.has(t);
function stripPy(t, fim = true) {
  let a = 0, b = t.length;
  while (a < b && espacoPy(t.charCodeAt(a))) a++;
  while (fim && b > a && espacoPy(t.charCodeAt(b - 1))) b--;
  return t.slice(a, b);
}
const lstripPy = t => stripPy(t, false);
// (09/12 no Konoha) o recado de outro ninja com o nome da vila: "Kazekage (Suna) → Hokage, 14h37:", "Gaara (Suna):",
// "Itachi (hokage do notebook) → …". Só os nomes de personagem conhecidos (os do personagens.js, a cópia do
// personagens-lista.json, mais os dos Kages) e as vilas: "Obs (importante): …" e "Zeca (Suna): oi" continuam do Arthur
const escRx = t => txt(t).replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&");
let nomesVila = null;   // {seta, so}: montados na 1ª vez com o personagens.js à mão
function regrasNomeVila() {
  if (nomesVila) return nomesVila;
  const P = personagens(), nomes = new Set(["Kazekage", "Hokage", "Naruto", "Raikage"]);
  if (P) for (const c of [P.CENTRAL, P.CENTRAL_SUNA, ...(Array.isArray(P.LISTA) ? P.LISTA : [])])
    for (const k of ["nome", "slug", "titulo"]) if (objeto(c) && c[k]) nomes.add(txt(c[k]));
  // (o cético 5: a paridade) o re.I do Python letra a letra (o ciPy): «ıtachi (Suna): oi» é o mesmo nos dois lados
  const alt = [...nomes].sort((a, b) => b.length - a.length).map(n => ciPy(escRx(n))).join("|");
  const r = {seta: rxR(`^${AT("\\s*")}(?<nome>${alt})\\s*\\((?<vila>${VILA_PAREN})\\)\\s*(?:→|->)\\s*${DEST}${HORA()}\\s*[:.]\\s*`, "iu"),
             so: rxR(`^${AT("\\s*")}(?<nome>${alt})\\s*\\((?<vila>${VILA_PAREN})\\)\\s*:\\s*`, "iu")};
  if (P) nomesVila = r;   // sem o personagens.js (ainda), só os Kages; a próxima vez tenta de novo
  return r;
}
// a vila do texto entre parênteses: Konoha e Kumo pelo nome; Suna, «notebook» e «hokage do notebook» são a Suna
const vilaDe = v => { const t = txt(v).trim().toLowerCase(); return t === "konoha" || t === "kumo" ? t : t ? "suna" : ""; };
const vilaPc = v => { const x = vilaDe(v); return x ? KAGE_DA_VILA[x].pc : ""; };
// (21/12, o cético 5) sem a vila (o «Hokage-wın», que o kageDeNome não conhece), null: a fala é do Arthur (o _kage do origem.py)
const kageRes = (vila, texto) => Object.prototype.hasOwnProperty.call(KAGE_DA_VILA, vila)
  ? res("sessao", KAGE_DA_VILA[vila].nome, KAGE_DA_VILA[vila].pc, texto) : null;
// naOrquestra: o resto depois do «Orquestra:», onde o «Kazekage (Suna) →» e o «Hokage do notebook →» também valem
function recadoKage(texto, naOrquestra = false) {
  for (const r of [KAGE_PARA, KAGE_HORA, KAGE_SETA, HOKAGE_ANTIGO, ORQ_DO_KAGE, ORQ_PAREN]) {
    const m = r.exec(texto);
    // (a v59) a vila de quem manda pelo vilaDaSeta: na KAGE_SETA, também a própria vila («Konoha → …» é o Hokage)
    if (m && (r !== KAGE_SETA || setaDeKage(m.groups))) {
      return kageRes(vilaDaSeta(m.groups.nome || m.groups.nb || m.groups.suna), texto.slice(m[0].length));
    }
  }
  // (23/12, o caso real das 09:28) «Kazekage, 09h3x, URGENTE (o Arthur está esperando): …»: o complemento no título
  const kh = kageHoraTitulo(texto);
  if (kh) return kh;
  let m = VILA_CENTRAL.exec(texto) || VILA_SETA.exec(texto) || ORQ_PONTO_VILA.exec(texto);
  if (m) return kageRes(vilaDe(m.groups.vila), texto.slice(m[0].length));
  // (23/12, o cético 7) a orquestra com o Kage e a hora no parêntese ou no assunto («🎼 Orquestra (Kazekage, 14h3x), para …:»)
  m = ORQ_KAGE_HORA.exec(texto);
  if (m && (K_HORA_SOLTA.test(m.groups.paren) || K_HORA_SOLTA.test(m.groups.compl || ""))) {
    const vila = m.groups.nome ? kageDeNome(m.groups.nome) : VILA_DA_CENTRAL[m.groups.cvila.toLowerCase()] || "";
    return kageRes(vila, comTitulo(m.groups.compl || "", texto.slice(m[0].length)));
  }
  // (23/12) a central pela vila antes do «Orquestra:» (assim também vale depois dele)
  const kv = centralDaVila(texto);
  if (kv) return kv;
  if (naOrquestra) {
    const nv = regrasNomeVila();
    m = nv.seta.exec(texto) || nv.so.exec(texto);
    if (m && kageDeNome(m.groups.nome)) return kageRes(vilaDe(m.groups.vila), texto.slice(m[0].length));
    m = HOKAGE_PC.exec(texto);
    return m ? kageRes(kageDeNome(m.groups.nome), texto.slice(m[0].length)) : null;
  }
  m = ORQ_PREFIXO.exec(texto);
  return m ? recadoKage(texto.slice(m[0].length), true) : null;
}
// (21/12, o cético 5; o _ninja_do_kage do origem.py) «Kazekage (ninja regra-andressa-2112, Suna) para a central do Konoha: …»
// (com ou sem o «Orquestra:» antes) e «Do Suna (ninja orq-chave-pro-suna, …): …»: a ninja com o nome dela e o PC da vila, ou null
function ninjaDoKage(texto) {
  const m = KAGE_NINJA.exec(texto) || DO_VILA_NINJA.exec(texto);
  if (!m || !NOME_DE_NINJA.test(m.groups.nome)) return null;
  return res("sessao", m.groups.nome, vilaPc(m.groups.vila), texto.slice(m[0].length));
}
// a ninja de outra vila pelo «Orquestra (<ninja>, <vila>, …):» (o _ninja_da_orquestra do origem.py) ou null
function ninjaDaOrquestra(texto) {
  const m = ORQ_NINJA.exec(texto);
  return m ? res("sessao", m.groups.nome || m.groups.nome2, vilaPc(m.groups.vila || m.groups.vila2), texto.slice(m[0].length)) : null;
}
// (21/12 16h) a ninja (ou o Kage) com a vila no cabeçalho (o _ninja_com_vila do origem.py) ou null: o nome de Kage vira o
// Kage da vila; a ninja leva o nome dela e o PC da vila; sem a hora, só o nome técnico de ninja
function ninjaComVila(texto) {
  for (const r of [SETA_VILA_HORA, KAGE_A, SETA_VILA]) {
    const m = r.exec(texto);
    if (!m) continue;
    const g = m.groups, resto = texto.slice(m[0].length);
    if (r === SETA_VILA && !(g.hora || NOME_DE_NINJA.test(g.nome) || (kageDeNome(g.nome) && !g.paren))) return null;
    if (kageDeNome(g.nome)) return kageRes(vilaDe(g.vila), resto);
    return res("sessao", g.nome, vilaPc(g.vila), resto);
  }
  const m = ASSUNTO_NINJA.exec(texto);
  if (!m) return null;
  const g = m.groups;
  // (a v59, o fuzz) o re.sub(r"\s+", " ") do Python: o espaço de lá (o \x1c-\x1f e o \x85 entram; o BOM não)
  const titulo = juntaPy(g.assunto) + (g.para ? " · " + stripPy(juntaPy(g.para)) : "");
  return res("sessao", g.nome, vilaPc(g.vila), `**${titulo}**\n${lstripPy(texto.slice(m[0].length))}`);
}
// (23/12) o _com_titulo do origem.py: o assunto do cabeçalho em negrito na 1ª linha (os espaços do Python juntos, sem as
// vírgulas do começo); sem assunto, o resto como veio
const semVirgulas = t => t.replace(/^,+/, "");
const limpaTitulo = t => stripPy(semVirgulas(stripPy(juntaPy(t))));
function comTitulo(titulo, resto) {
  const t = limpaTitulo(titulo);
  return t ? `**${t}**\n${lstripPy(resto)}` : resto;
}
// (23/12; o _kage_hora_titulo do origem.py) «Kazekage, 09h3x, URGENTE (o Arthur está esperando): …»: o Kage, com o complemento
// no título; ou null (a hora exata sem a data, o complemento vazio ou com mais de 60 letras: a fala segue para as outras regras)
function kageHoraTitulo(texto) {
  const m = KAGE_HORA_TITULO.exec(texto);
  if (!m || !(m.groups.hm.endsWith("x") || m.groups.data)) return null;
  const titulo = stripPy(juntaPy(m.groups.compl));
  if (!titulo || Array.from(titulo).length > K_TITULO_MAX) return null;
  return kageRes(kageDeNome(m.groups.nome), comTitulo(titulo, texto.slice(m[0].length)));
}
// (23/12) a central pela vila (o _central_da_vila do origem.py): o Kage da vila, com o assunto (quando há) no título; ou null.
// Na seta com o separador, a trava da seta da vila (a hora, ou os dois-pontos com o destino de recado); fechada pela linha em
// branco, só com o destino de recado e uma hora (no grupo da hora ou solta no complemento)
// (23/12, o cético 7) primeiro a hora mascarada no parêntese («Central do Konoha (18h1x), para a orq-slack: …»); na hora logo
// depois da vírgula, a mascarada ou o nome técnico da central no parêntese
function centralDaVila(texto) {
  let m = CENTRAL_PAREN_HORA.exec(texto);
  if (m) return kageRes(vilaDe(m.groups.vila), comTitulo(m.groups.compl || "", texto.slice(m[0].length)));
  m = CENTRAL_HORA.exec(texto);
  if (m && (m.groups.hm.endsWith("x") || (m.groups.paren && NINJA_TEC_RX.test(stripPy(m.groups.paren))))) {
    return kageRes(vilaDe(m.groups.vila), comTitulo(m.groups.compl, texto.slice(m[0].length)));
  }
  m = CENTRAL_SETA.exec(texto);
  if (m) {
    const g = m.groups;
    if (g.sep) {
      if (setaDeKage(g, true)) return kageRes(vilaDe(g.vila), texto.slice(m[0].length));
    } else if (destinoDeRecado(g.dest, true) && (g.hora || K_HORA_SOLTA.test(g.compl))) {
      return kageRes(vilaDe(g.vila), comTitulo(g.compl, texto.slice(m[0].length)));
    }
  }
  m = CENTRAL_A.exec(texto);
  if (m) return kageRes(vilaDe(m.groups.vila), texto.slice(m[0].length));
  m = VILA_ASSUNTO.exec(texto);   // (23/12, o cético da v68) a hora exata sem a data é do Arthur
  return m && (m.groups.hm.endsWith("x") || m.groups.data)
    ? kageRes(vilaDe(m.groups.vila), comTitulo(m.groups.assunto, texto.slice(m[0].length))) : null;
}
// (23/12) a ninja com a vila (o _ninja_da_vila do origem.py): o nome dela e o PC da vila (o assunto do «—» no título), ou
// null. Só o nome técnico (hífen ou número) e nunca um nome de Kage («Hokage-win (Konoha), 08h4x:» segue as regras do Kage)
function ninjaDaVila(texto) {
  let m = NINJA_DO_VILA.exec(texto) || NINJA_VILA_HORA.exec(texto), titulo = "";
  if (!m) {
    m = ASSUNTO_TRAVESSAO.exec(texto);
    if (!m) return ninjaPelaCentral(texto);
    if (m.groups.compl && !K_HORA_SOLTA.test(m.groups.compl)) return null;
    titulo = [stripPy(juntaPy(m.groups.assunto)), limpaTitulo(m.groups.compl || "")].filter(Boolean).join(" · ");
  }
  const nome = m.groups.nome;
  if (!NOME_DE_NINJA.test(nome) || kageDeNome(nome)) return null;
  return res("sessao", nome, vilaPc(m.groups.vila), comTitulo(titulo, texto.slice(m[0].length)));
}
// (23/12, o cético 7; o _ninja_pela_central do origem.py) «Konoha (recado-cara-kage), 21/12 19h4x: …», «Da suna-viagem
// (Konoha), 18/12 07h13, a mando da central do Konoha. …», «Orquestra (da central-nova-1155, pela ninja usoia-medidor do Konoha,
// 18/12 21h1x): …» e «Pedido da central da Konoha (…), pela ninja release-celular, 18/12 18h12: …»: a ninja com o nome dela e o
// PC da vila (o assunto depois da hora no título); «Konoha (Hokage do WIN), 13h5x: …», o Kage da vila. Ou null
function ninjaPelaCentral(texto) {
  let m = VILA_NINJA_HORA.exec(texto), nome, vila, resto;
  if (m) {
    const g = m.groups, kage = g.kage || (kageDeNome(g.nome) ? g.nome : "");
    vila = vilaDe(g.vila);
    resto = comTitulo(g.compl || "", texto.slice(m[0].length));
    if (kage) return kageDeNome(kage) === vila ? kageRes(vila, resto) : null;   // «Konoha (Kazekage), 10h: x» é do Arthur
    nome = g.nome;
  } else {
    m = DA_NINJA_VILA.exec(texto) || ORQ_PELA_NINJA.exec(texto) || PEDIDO_PELA_NINJA.exec(texto);
    if (!m) return null;
    nome = m.groups.nome;
    vila = m.groups.vila;
    resto = comTitulo(m.groups.compl || "", texto.slice(m[0].length));
  }
  if (!NOME_DE_NINJA.test(nome) || kageDeNome(nome)) return null;
  return res("sessao", nome, vilaPc(vila), resto);
}
// (21/12 16h) «… — Kazekage, 21/12 10h30» no fim (o _assinatura_kage do origem.py): o recado do Kage sem a assinatura, ou
// null. Só nas últimas 80 letras (como o texto[-80:] do Python, por letra e não por metade de emoji); sem a hora, ou só a
// assinatura sem recado antes, fica do Arthur
function assinaturaKage(texto) {
  const cauda = Array.from(texto.length > 160 ? texto.slice(-160) : texto).slice(-80).join("");
  const m = ASSINATURA_KAGE.exec(cauda);
  if (!m) return null;
  const corpo = texto.slice(0, texto.length - cauda.length + m.index);
  return stripPy(corpo) ? kageRes(kageDeNome(m.groups.nome), corpo) : null;
}
// (21/12 17h, o cético da 2ª rodada) o «Ninja de Suna» do origem.py (o _suna, de 11/12): o recado de um ninja da Suna sem
// o prefixo de ninja, só pelas marcas seguras com «Suna» maiúsculo: «Suna · pedra c02 (09h31): …» no começo; «Recepção 1A
// pronta (Suna, 0654): …», «(Suna, versão 0656):» e «(Suna, 08h23, pedido da Carol):» no fim do título; «… versão 0725
// (Suna): …». O título vai em negrito. Sem ele, o mesmo recado era ninja no PC e «Você» no celular (49 de 6 mil no fuzz).
// O possessivo do Python é o grupo atômico de sempre (o AT); o \b antes do «versão», o lookbehind
const SUNA_NINJA = "Ninja de Suna";
const SUNA_HORA = "(?:\\p{Nd}{1,2}[h:]\\p{Nd}{1,2}x?|\\p{Nd}{4}[a-z]?)";        // 0654, 0805b, 08h23, 9:31, 07h1x
const SUNA_INICIO = /^\s*Suna\s*·\s*/u;
// (21/12, o cético da v59) o «^(?<assunto>[^:\n.]{1,80}?)\s*+:\s+» e o começo do _SUNA_TITULO («^\s*+(?<titulo>[^\n():·\[\]]
// {2,140}?\s*+\(…») por varredura: com o título preguiçoso e o espaço possessivo (o AT) logo depois, cada letra do título
// varria de novo todos os espaços até o fim (140 x 50 mil espaços: 70 a 350 ms no Suna, e o teste de ReDoS falhava às
// vezes). O mesmo resultado (o test_recado_kage.cjs compara com as regex de antes): o título vai até o 1º caractere de
// fora (a quebra de linha, o «(», o «:»…); entre ele e a marca, só espaços (o possessivo pega todos, inclusive a quebra);
// o título vai de min a max letras até o último não-espaço (ou só as min primeiras, se o resto for espaço). Devolve
// {titulo, fim} (o fim, logo depois do último espaço antes da marca) ou null. Uma passada só: O(n)
// o \s do JS (com o /u), letra a letra pelo código (o RegExp.test por letra custava 5 ms em 50 mil espaços); o teste confere
// com o /\s/u em todo o plano básico (os espaços são todos dele)
const ESPACO_JS = new Set([0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x20, 0xa0, 0x1680, 0x2028, 0x2029, 0x202f, 0x205f, 0x3000, 0xfeff]);
for (let c = 0x2000; c <= 0x200a; c++) ESPACO_JS.add(c);
const espacoJs = c => ESPACO_JS.has(c);
function tituloAntesDe(texto, ini, fora, marca, min, max) {
  let i = ini, n = 0, kMin = -1, ultimo = ini;   // n: as letras lidas; kMin: o fim das min primeiras; ultimo: logo depois do último não-espaço
  while (i < texto.length) {
    const c = texto.codePointAt(i);
    if (fora.has(c)) break;
    i += c > 0xffff ? 2 : 1;
    if (++n === min) kMin = i;
    if (!espacoJs(c)) { if (n > max) return null; ultimo = i; }
  }
  if (kMin < 0) return null;   // menos de min letras antes do 1º caractere de fora
  let f = i;
  while (f < texto.length && espacoJs(texto.charCodeAt(f))) f++;
  return texto[f] === marca ? {titulo: texto.slice(ini, Math.max(ultimo, kMin)), fim: f} : null;
}
const codigos = t => new Set([...t].map(c => c.codePointAt(0)));
const FORA_ASSUNTO = codigos(":\n."), FORA_TITULO = codigos("\n():·[]");
const SUNA_RESTO_ASSUNTO = /:\s+/uy;
function sunaAssunto(resto) {   // o _SUNA_ASSUNTO: {assunto, fim} ou null
  const t = tituloAntesDe(resto, 0, FORA_ASSUNTO, ":", 1, 80);
  if (!t) return null;
  SUNA_RESTO_ASSUNTO.lastIndex = t.fim;
  const m = SUNA_RESTO_ASSUNTO.exec(resto);
  return m ? {assunto: t.titulo, fim: t.fim + m[0].length} : null;
}
// o resto do _SUNA_TITULO, preso no «(» (o y): o «(Suna, 0654)» até o «)» (o único: nada ali dentro passa de um «)») e o «:»
const SUNA_PAREN = rx(`\\(${AT("\\s*")}Suna${AT("\\s*")}(?:,${AT("\\s*")}|(?<=\\s))(?:vers[ãa]o\\s+)?${SUNA_HORA}`
  + `(?:\\s*,[^()\\n]{0,60})?\\s*\\)`, "uy");
const SUNA_DOIS_PONTOS = /\s*:\s*/uy;
function sunaTitulo(texto) {   // o _SUNA_TITULO: {titulo, fim} ou null
  let s = 0;
  while (s < texto.length && espacoJs(texto.charCodeAt(s))) s++;   // o «^\s*+»
  const t = tituloAntesDe(texto, s, FORA_TITULO, "(", 2, 140);
  if (!t) return null;
  SUNA_PAREN.lastIndex = t.fim;
  const p = SUNA_PAREN.exec(texto);
  if (!p) return null;
  const fim = t.fim + p[0].length;
  SUNA_DOIS_PONTOS.lastIndex = fim;
  const d = SUNA_DOIS_PONTOS.exec(texto);
  return d ? {titulo: texto.slice(s, fim), fim: fim + d[0].length} : null;
}
const SUNA_VERSAO = rx(`^${AT("\\s*")}(?<titulo>[^\\n():·\\[\\]]{0,120}?(?<![\\p{L}\\p{N}_])vers[ãa]o\\s+${SUNA_HORA}`
  + `\\s*\\(\\s*Suna\\s*\\))\\s*:\\s*`);
function suna(texto) {
  const m = SUNA_INICIO.exec(texto);
  if (m) {
    const resto = texto.slice(m[0].length), a = sunaAssunto(resto);
    return a ? `**${stripPy(a.assunto)}**\n${lstripPy(resto.slice(a.fim))}` : resto;
  }
  let t = sunaTitulo(texto);
  if (!t) {
    const v = SUNA_VERSAO.exec(texto);
    t = v && {titulo: v.groups.titulo, fim: v[0].length};
  }
  return t ? `**${stripPy(t.titulo)}**\n${lstripPy(texto.slice(t.fim))}` : null;
}
// (21/12, o cético) o começo igual ao do origem.py: o \s do JS casa o BOM e não casa o \x1c-\x1f nem o \x85; o do Python,
// o contrário. Os dois lados tiram do começo a união antes de classificar
const INICIO = /^[\s\x1c-\x1f\x85]+/u;

// (23/12, o cético 7: a paridade dos invisíveis) estas também pelo rxR: o \s é o do Python, como no _DA_SESSAO, no _SETA, no
// _ORQUESTRA, nas _ROTINAS e no _COLCHETE_DESCONHECIDO do origem.py («Orquestra\x85: x» era a Orquestra lá e «Você» aqui). Só
// o «Ninja de Suna» (o sunaTitulo) segue com o espaço do JS das regex de antes, que ele reproduz
const DA_SESSAO = rxR("^\\s*Da sess[ãa]o\\s+[`\"“]?([^:\\n`\"”·]{1,60}?)[`\"”]?\\s+d[oa]\\s+([" + AZ_PY + "0-9][" + AZ_PY
  + "0-9\\-]{2,24})(?:\\s*[·•]\\s*([^:\\n]{1,120}))?\\s*:\\s*", "iu");   // (o cético 5) o PC com o I_PY
const DA_SESSAO_SEM_PC = rxR(/^\s*Da sess[ãa]o\s+[`"“]?([\p{L}\p{N}_.\-]{1,60})[`"”]?\s*:\s*/iu.source, "iu");
const SETA = rxR(/^\s*([A-Za-z][\p{L}\p{N}_.\-]{1,40})\s*(?:→|->)\s*([A-Za-z][\p{L}\p{N}_.\-]{1,40})\s*:\s*/u.source);
const ORQUESTRA = rxR(/^\s*(?:🎼\s*)?Orquestra\s*:\s*/iu.source, "iu");
const ROTINAS = [
  [rxR(/^\s*\[Recado retido(?![\p{L}\p{N}_])[^\]]*\]\s*/u.source), "Recados retidos"],
  [rxR(/^\s*\[Recado(?: atualizado)?(?![\p{L}\p{N}_])[^\]]*\]\s*/u.source), "Recados ao maestro"],
  [rxR(/^\s*\[Pedido parado(?![\p{L}\p{N}_])[^\]]*\]\s*/u.source), "Pedidos parados"],
  [rxR(`^\\s*V${I_PY}g${I_PY}a de pastas do Arthur\\s*:\\s*`, "iu"), "Vigia de pastas"],   // (o cético 5) o I_PY
  [rxR(/^\s*\[Contador(?![\p{L}\p{N}_])[^\]]*\]\s*/u.source), "Contador de mensagens"],
  [rxR(`^\\s*\\[Saúde do pa${I_PY}nel${FIM_PY}[^\\]\\n]{0,40}\\]\\s*`, "iu"), "Saúde do painel"],   // 21/12: o _SAUDE_PAINEL do origem.py
];
const COLCHETE_DESCONHECIDO = rxR(/^\s*\[[^\]\n]{1,60}·[^\]\n]{0,120}\]\s*/u.source);   // de máquina, mas de qual? (nunca o Arthur)

function curto(nome) {
  const n = txt(nome).replace(/\s+/g, " ").trim(), cps = Array.from(n);
  return cps.length <= NOME_MAX ? n : cps.slice(0, NOME_MAX - 1).join("") + "…";
}
// 21/12: o nome da VPS fica em minúsculas, como o KUMO_PC do kages.py (o _res do origem.py)
const pcDe = pc => { const t = txt(pc).trim(); return t.toLowerCase() === PC_KUMO ? PC_KUMO : t.toUpperCase(); };
// 21/12 16h: o texto sem os espaços das pontas como o strip() do Python (o \x1c-\x1f e o \x85 saem; o BOM fica)
const res = (tipo, nome, pc, texto) => ({tipo, nome: curto(nome), pc: pc ? pcDe(pc) : "", texto: stripPy(txt(texto))});

// null = é do Arthur. Senão {tipo: "sessao"|"rotina"|"desconhecida", nome, pc, texto} (o texto sem o prefixo).
function classificar(texto, promptSource) {
  texto = txt(texto).replace(INICIO, "");
  // (21/12, o cético 5) o «URGENTE ·» uma vez só (o resto não volta aqui): «URGENTE · URGENTE · …» não recursa
  const u = URGENTE.exec(texto);
  if (u) {
    const k = classificarSemUrgente(texto.slice(u[0].length), promptSource);
    if (k && k.tipo === "sessao") return {...k, texto: stripPy(`**URGENTE**\n${k.texto}`)};
  }
  return classificarSemUrgente(texto, promptSource);
}
function classificarSemUrgente(texto, promptSource) {
  texto = texto.replace(INICIO, "");
  if (ARTHUR.test(texto)) return null;
  // 21/12: o «Nome (Vila) →» / «Nome (Vila):», o «Hokage do notebook →» e os cabeçalhos de Kage vêm antes dos prefixos
  // de sessão, como no origem.py
  const nv = regrasNomeVila();
  let m = nv.seta.exec(texto) || nv.so.exec(texto);
  if (m) {
    const resto = texto.slice(m[0].length);
    if (kageDeNome(m.groups.nome)) return kageRes(vilaDe(m.groups.vila), resto);   // «Gaara (Suna)»: o Kage da vila
    return res("sessao", m.groups.nome, vilaPc(m.groups.vila), resto);
  }
  // 21/12 16h: a ninja (ou o Kage) com a vila no cabeçalho e a «Central do Konoha →», na ordem do origem.py. (23/12) a ninja
  // com a vila e a central pela vila antes da CENTRAL_KONOHA de antes: com a hora, o cabeçalho acaba no separador DEPOIS
  // dela («Central do Konoha → Kazekage, 14h2x. y: z» é «y: z», antes «z»); sem a hora, como antes
  let k = ninjaComVila(texto) || ninjaDaVila(texto) || centralDaVila(texto);
  if (k) return k;
  m = CENTRAL_KONOHA.exec(texto);
  if (m) return kageRes("konoha", texto.slice(m[0].length));
  m = HOKAGE_PC.exec(texto);
  if (m) return kageRes(kageDeNome(m.groups.nome), texto.slice(m[0].length));   // o Hokage do notebook é o Kazekage
  k = ninjaDoKage(texto) || recadoKage(texto) || ninjaDaOrquestra(texto);
  if (k) return k;
  m = DA_SESSAO.exec(texto);
  if (m) {
    const resto = texto.slice(m[0].length), assunto = stripPy(txt(m[3]));   // 21/12 16h: o strip e o lstrip do Python
    return res("sessao", m[1], m[2] || "", assunto ? `**${assunto}**\n${lstripPy(resto)}` : resto);
  }
  m = DA_SESSAO_SEM_PC.exec(texto);
  if (m) return res("sessao", m[1], "", texto.slice(m[0].length));
  m = SETA.exec(texto);
  // (21/12 17h, o cético) o título de Kage só pela KAGE_SETA: o que ela recusou («Kazekage → Rachel: pergunta») é do Arthur.
  // (21/12, a v59: o achado 5) a trava compara SEM caixa e vale para todo nome de Kage (Gaara, Naruto, hokage-win) e para a
  // vila: «kazekage -> Rachel: …» e «Gaara -> Rachel: …» são do Arthur; «hokage -> maestro-win: ok» fica como veio, sem o PC
  if (m && setaGenerica(m[1], m[2])) return res("sessao", m[1], "", texto.slice(m[0].length));
  m = ORQUESTRA.exec(texto);
  if (m) return res("sessao", "Orquestra", "", texto.slice(m[0].length));
  for (const [rx, nome] of ROTINAS) {
    m = rx.exec(texto);
    if (m) return res("rotina", nome, "", texto.slice(m[0].length));
  }
  // 21/12 16h: a assinatura do Kage no fim, depois das rotinas (como no origem.py)
  if (!ANTES_DA_ASSINATURA.test(texto)) {
    k = assinaturaKage(texto);
    if (k) return k;
    const sn = suna(texto);   // (21/12 17h) o «Ninja de Suna», depois da assinatura (como no origem.py)
    if (sn !== null) return res("sessao", SUNA_NINJA, PC_SUNA, sn);
  }
  m = COLCHETE_DESCONHECIDO.exec(texto);
  if (m) return res("desconhecida", "origem desconhecida", "", texto.slice(m[0].length));
  if (promptSource === "sdk") return res("desconhecida", "origem desconhecida", "", texto);
  return null;
}

// ---- 2. O par rostinho/cor (konoha-local/web/grupo.js:19-40) ----------------------------------------------------
const fnv = t => { let h = 2166136261; for (const c of txt(t)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
const valido = r => objeto(r) && Number.isInteger(r.i) && r.i >= 0 && r.i < N && Number.isFinite(r.t);
const matiz = i => Math.round((i * 137.508 + 20) % 360);

let mapaAparelho = null;
const salvos = new WeakMap();   // mapa -> quando foi gravado no aparelho
function mapaDoAparelho() {
  if (mapaAparelho) return mapaAparelho;
  mapaAparelho = {};
  try {
    const ls = raiz.localStorage, v = ls ? JSON.parse(ls.getItem(CHAVE) || "{}") : null;
    if (objeto(v)) for (const [k, r] of Object.entries(v)) if (valido(r)) mapaAparelho[k] = {i: r.i, t: r.t};
  } catch (e) { mapaAparelho = {}; }   // sem armazenamento (aba privada, prévia): fica só na memória
  return mapaAparelho;
}
function salvarNoAparelho(mapa) {
  try { if (raiz.localStorage) raiz.localStorage.setItem(CHAVE, JSON.stringify(mapa)); } catch (e) { /* sem armazenamento */ }
}

// O rostinho da sessão: o do hash do nome; ocupado por outra sessão vista, o próximo livre; sem livre, solta o mais
// antigo. {rosto: 1..37, h: 0..359}. o = {mapa, salvar(mapa), agora} só para os testes (sem eles, o do aparelho).
function par(nome, o = {}) {
  const mapa = objeto(o.mapa) ? o.mapa : mapaDoAparelho();
  const salvar = typeof o.salvar === "function" ? o.salvar : objeto(o.mapa) ? null : salvarNoAparelho;
  const agora = typeof o.agora === "function" ? o.agora() : Number.isFinite(o.agora) ? o.agora : Date.now();
  const k = txt(nome).trim().toLowerCase();
  let r = mapa[k], mudou = false;
  if (!valido(r)) {
    const vistos = Object.keys(mapa).filter(x => x !== k && valido(mapa[x]));
    const usados = new Set(vistos.map(x => mapa[x].i));
    let i = fnv(k) % N, n = 0;
    while (usados.has(i) && n++ < N) i = (i + 1) % N;
    if (usados.has(i)) {
      const velho = vistos.sort((a, b) => mapa[a].t - mapa[b].t)[0];
      i = mapa[velho].i; delete mapa[velho];
    }
    r = mapa[k] = {i, t: 0}; mudou = true;
  }
  r.t = agora;
  if (salvar && (mudou || agora - (salvos.get(mapa) || 0) > SALVAR_MS)) { salvos.set(mapa, agora); salvar(mapa); }
  return {rosto: r.i + 1, h: matiz(r.i)};
}
const rostoUrl = n => `rostos/ninja-${String(Math.max(1, Math.min(N, Math.floor(Number(n)) || 1))).padStart(2, "0")}.webp`;

// D2: o Hokage, os maestros e a orquestra falam com o rosto do Hokage (fora do mapa dos ninjas)
const HOKAGE = /^(?:hokage|maestro|orquestra|ponte-claude)(?!\p{L})/u;
const ehHokage = nome => HOKAGE.test(semAcento(nome).toLowerCase().replace(/^[^\p{L}\p{N}]+/u, "").trim());

// ---- 3. Qual linha vira balão de grupo -----------------------------------------------------------------------------
// D1: a fala de outra sessão (SendMessage, de:"sessao") em qualquer conversa; o que uma rotina ou sessão DIGITOU (de:"eu"
// com prefixo) só na central. O balão "eu" com anexo, pedido do celular ou marca do @ é do Arthur com certeza.
const ID_LOCAL = /^(?:p:|local)/;
const temAlgo = v => Array.isArray(v) ? v.length > 0 : !!v;
function doArthurComCerteza(l) {
  return ID_LOCAL.test(txt(l.id)) || ["fotos", "minis", "mini", "grandes", "grande", "n_imagens", "docs", "pdfNome", "pedido",
    "resposta_a", "permissao_a", "enquete", "permissao", "para"].some(k => temAlgo(l[k]));
}
// 21/12: o Kage pelo nome (o kageDe do web/naruto.js do konoha-local, a mesma regra): "konoha", "suna", "kumo" ou "". Só o
// nome inteiro (o «hokage-win» e o «maestro» seguem a regra da central, o ehHokage); o «Hokage» do notebook (pelo nome ou
// pelo PC) é o Kazekage; o «Gaara» é o personagem reservado do Kazekage
const KAGES = {hokage: "konoha", kazekage: "suna", gaara: "suna", raikage: "kumo"};
const eNotebook = (nome, pc) => /notebook/i.test(txt(nome)) || /192|notebook/i.test(txt(pc));
function kageDe(nome, pc) {
  const k = txt(nome).split(/\s+/).filter(Boolean).join(" ").toLowerCase();
  const v = Object.prototype.hasOwnProperty.call(KAGES, k) ? KAGES[k] : "";
  return v === "konoha" && eNotebook(nome, pc) ? "suna" : v;
}
// O recado de um Kage pelo cabeçalho do texto: a origem do Kage (com o "kage") ou null
function kageDoTexto(texto) {
  const r = classificar(texto);
  const kg = kageDoTitulo(r);   // (a v59) só o título com maiúscula
  return kg ? {...r, kage: kg} : null;
}
// (21/12, o cético da v59) o recado de uma ninja ou de um Kage pelo cabeçalho do texto: a origem da sessão (o Kage com o
// "kage") ou null. O «🎼 Orquestra: …» genérico (o ORQUESTRA, sem nome nem PC) não é recado de ninja: fica a linha fina
function sessaoDoTexto(texto) {
  const r = classificar(texto);
  if (!r || r.tipo !== "sessao" || (r.nome === "Orquestra" && !r.pc)) return null;
  const kg = kageDoTitulo(r);
  return kg ? {...r, kage: kg} : r;
}

// null | {chave, tipo, nome, pc, texto, kage?}. o = {central}
// 21/12 (o recado de um Kage): o "kage" ("konoha", "suna" ou "kumo") vem só quando a origem saiu do CABEÇALHO do texto:
//   - a fala "eu" da central com o cabeçalho (o orq.py do outro PC digita; o classificar);
//   - o pedido da orquestra ("orq/…", o chat.js linhaDaOrquestra) que já está na conversa da central (naConversa), pelo
//     texto como veio (cru): o recado do Kazekage pelo orq.py casa com um pedido «orq/fila» e virava a linha fina.
//     (o cético da v59) Também o recado de uma NINJA («orq-slack (Suna, 14:57) → central do Konoha: …»): o orq.py marca
//     todo enviar com o «orq/fila» ou o «orq/so-livre», e o mesmo texto sem o pedido já saía com o rosto e o nome dela; a
//     linha fina fica para o que não diz quem mandou (o «🎼 Orquestra: …» genérico, a rotina, o texto do Arthur).
// A fala de sessão (o SendMessage: o do «hokage», o «Orquestra», o de uma ninja) vale pelo nome de quem mandou, como
// antes: o cabeçalho no texto não troca o nome. A mesma regra do Konoha (o cético de 21/12): lá o grupo.js só desenha o
// Kage na fala digitada que o origem.py reconheceu («inferida»), e a aba Kazekage não lê o cabeçalho da fala de sessão.
function origemDe(l, o = {}) {
  if (!objeto(l) || (l.tipo && l.tipo !== "msg")) return null;
  const central = !!(o && o.central);
  let r = null;
  if (l.de === "sessao" && l.orqPedido) {   // o pedido do celular à orquestra (chat.js linhaDaOrquestra) fica a linha fina
    if (central && l.naConversa) r = sessaoDoTexto(l.cru);
  } else if (l.de === "sessao")
    r = {tipo: "sessao", nome: curto(l.nome || "outra sessão"), pc: txt(l.pcSessao).trim().toUpperCase(), texto: txt(l.texto).trim()};
  else if (l.de === "eu" && central && !doArthurComCerteza(l)) {
    r = classificar(l.texto);
    const kg = kageDoTitulo(r);   // (a v59) o cartão do Kage só para o título com maiúscula
    if (kg) r = {...r, kage: kg};
  }
  if (!r) return null;
  return {chave: r.kage ? `kage|${r.kage}` : `${r.tipo}|${r.nome.toLowerCase()}`, ...r};   // 21/12: o Kage não junta com o «hokage»
}
// A linha como o resto da página a vê (o "seguida" do desenharLinha e o lado das reações): a do Arthur que era de
// outra sessão ou rotina vira "sessao"; o resto, igual (o mesmo objeto).
function vista(l, o = {}) {
  return objeto(l) && l.de === "eu" && origemDe(l, o) ? {...l, de: "sessao"} : l;
}

// ---- 3b. O personagem de quem fala (personagens 08/12) ---------------------------------------------------------------
// null (sem o personagens.js, ou a sessão não está aberta/é pessoal) ou {slug, nome, rotulo, assunto, avatar, central}.
// ctx.quem(o, l) (os testes e a página, se quiser) manda; senão, na ordem (18/12, o contrato dos nomes, §8; pedido do
// Arthur pelo celular às 06h46: «Ajusta para aqui aparecer os ninjas certinho (Kankuro)», e «Não só esse mas todos! Foto
// e nome certinho»):
//   0. (29/12) o personagem da lista entre parênteses no fim do nome («AGENTE DE VENDAS (KARIN)»: Personagens.entreParenteses);
//   1. a sessão aberta pelo achar (o sid da linha do @, ou o nome e o PC), com o personagem que o PC deu a ela (o
//      personagemDe(s) da página, ctx ou ligar; sem ele, o Personagens.daSessao puro);
//   2. o "nomes" do konoha (ctx.porNome(nome, pc), a página com o Personagens.daNome): o recado na central traz só o
//      from-name, que é o nome do Claude Code da ninja e difere do Herdr («trancoso-360-altos»);
//   3. a sessão achada com o personagem da reserva pelo sid (sem o PC dizer qual é: pode ser outro que o do PC).
// A central (achada pela sessão ou pelo "nomes") volta com central: true: a linha a desenha como a do Hokage.
// 18/12 (o cético dos nomes: «WIN-EAD6OD66GE7» no balão, contra a regra das duas vilas): o PC miúdo do balão sai pela
// vila (vilas.js: «Konoha» no WIN, «Suna» no notebook); outro PC, ou sem o vilas.js, fica o nome como veio. Só a tela:
// o data-gr-pc (que acha a ninja) segue com o hostname de verdade
let VilasMod = null;
function vilas() {
  if (VilasMod) return VilasMod;
  if (raiz.KonohaVilas && typeof raiz.KonohaVilas.curto === "function") return (VilasMod = raiz.KonohaVilas);
  if (typeof module !== "undefined" && module.exports && typeof require === "function") {
    try { return (VilasMod = require("./vilas.js")); } catch (e) { /* sem o vilas.js: o nome do PC como veio */ }
  }
  return null;
}
const pcCurto = pc => { const V = vilas(), t = txt(pc); return V && t ? txt(V.curto(t)) || t : t; };
let PersMod = null;
function personagens() {
  if (PersMod) return PersMod;
  if (raiz.Personagens && typeof raiz.Personagens.daSessao === "function") return (PersMod = raiz.Personagens);
  if (typeof module !== "undefined" && module.exports && typeof require === "function") {
    try { return (PersMod = require("./personagens.js")); } catch (e) { /* sem o personagens.js: o de antes */ }
  }
  return null;
}
function quemFala(o, l, ctx) {
  try {
    if (typeof ctx.quem === "function") return ctx.quem(o, l) || null;
    const P = personagens();
    if (!P) return null;
    // 0. (29/12, «aqui é a Karin, use a imagem da ninja karin») o personagem da lista entre parênteses no fim do nome
    //    («AGENTE DE VENDAS (KARIN)»): o nome que a própria conversa se deu vale sobre o resto (a conversa do Claude Desktop
    //    não está aberta em PC nenhum nem no "nomes"); a mesma ordem do naruto.js do PC (depois da central e dos Kages)
    const ep = typeof P.entreParenteses === "function" ? P.entreParenteses(o.nome) : null;
    if (objeto(ep) && ep.avatar && ep.nome) return ep;
    const c = ctxTela || {};
    const fonte = ctx.sessoes !== undefined ? ctx.sessoes : c.sessoes;
    const lista = typeof fonte === "function" ? fonte() : fonte;
    const s = achar(lista, {nome: o.nome, pc: o.pc, sessao: l && l.sid ? `${txt(l.pcSessao)}|${txt(l.sid)}` : ""});
    const f = typeof ctx.personagemDe === "function" ? ctx.personagemDe : typeof c.personagemDe === "function" ? c.personagemDe : null;
    const q = s ? (f ? f(s) : P.daSessao(s, {})) : null;
    const serve = x => objeto(x) && !!x.avatar && !!x.nome;
    if (serve(q) && !q.reserva) return q;                                   // 1. a sessão, com o personagem do PC
    const pn = typeof ctx.porNome === "function" ? ctx.porNome : typeof c.porNome === "function" ? c.porNome : null;
    const n = pn ? pn(o.nome, o.pc) : null;
    if (serve(n)) return n;                                                 // 2. o "nomes" do konoha
    return serve(q) ? q : null;                                             // 3. a reserva pelo sid
  } catch (e) { return null; }
}

// ---- 4. O HTML de uma linha ----------------------------------------------------------------------------------------
const svg = nome => `<svg class="gr-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONE[nome]}"/></svg>`;
let ChatMod = null;
function chat() {
  if (ChatMod) return ChatMod;
  if (raiz.Chat && typeof raiz.Chat.marcacao === "function") return (ChatMod = raiz.Chat);
  if (typeof module !== "undefined" && module.exports && typeof require === "function") {
    try { return (ChatMod = require("./chat.js")); } catch (e) { /* sem o chat.js: texto puro */ }
  }
  return null;
}
const horaPadrao = t => t ? new Date(t * 1000).toLocaleTimeString("pt-BR", {hour: "2-digit", minute: "2-digit"}) : "";

// ---- 4a. O recado de um Kage (21/12) ---------------------------------------------------------------------------------
// O cartão das ninjas, como o kage() do web/grupo.js do konoha-local: o rosto do Kage, o título grande (nunca «Gaara» nem
// «Naruto»), a vila miúda e o «Ler mais» do texto longo. A cor de cada Kage é a do PC (o laranja do Naruto, o verde-água do
// chapéu do Kazekage, o céu de Kumo). O toque no rosto ou no nome abre a conversa daquele Kage pelo seletor dos Kages
// (kages_chat.js, KagesChat.tocar: guarda a escolha e abre a central dele); sem o seletor, o achar de sempre.
// O rosto do Raikage é o orq/raikage-96.png (a arte do konoha-local, 21/12); sem ele no app, o ⚡ desenhado (a reserva).
const KAGE_COR = {konoha: 25, suna: 170, kumo: 215};
const KAGE_TITULO = {konoha: "Hokage", suna: "Kazekage", kumo: "Raikage"};
const KAGE_VILA = {konoha: "Konoha", suna: "Suna", kumo: "Kumo"};
const ROSTO_RAIKAGE = "orq/raikage-96.png";
const RAIO = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36">'
  + '<circle cx="18" cy="18" r="18" fill="#3A3566"/><path d="M20.5 6 10.5 20h6.500l-2 10L26 15.500h-6.700z" fill="#F6D77E"/></svg>');
const KAGE_ROSTO = {konoha: [ROSTO_HOKAGE, ROSTO_HOKAGE_RESERVA], suna: [ROSTO_KAZEKAGE, ROSTO_HOKAGE_RESERVA], kumo: [ROSTO_RAIKAGE, RAIO]};
function linhaKage(l, o, junto, ctx) {
  const id = txt(l.id), kg = o.kage, titulo = KAGE_TITULO[kg], vila = KAGE_VILA[kg];
  const tE = esc(titulo), vE = esc(vila), [src, reserva] = KAGE_ROSTO[kg];
  const abre = `data-gr-kage="${kg}" data-gr-abrir="${tE}"${o.pc ? ` data-gr-pc="${esc(o.pc)}"` : ""}`;
  const dica = `${tE} (${vE}): abrir a conversa dele`;
  const face = `<button type="button" class="gr-rosto" ${abre} aria-label="Abrir a conversa do ${tE} (${vE})" title="${dica}">`
    + `<img src="${esc(src)}" data-reserva="${esc(reserva)}" alt="" width="36" height="36" decoding="async" draggable="false"></button>`;
  const cab = `<div class="gr-nome"><span class="gr-n" role="button" tabindex="0" ${abre} title="${dica}">${tE}</span>`
    + `<span class="gr-pc"${o.pc ? ` title="${esc(o.pc)}"` : ""}>${vE}</span></div>`;
  const c = objeto(l.cita) ? l.cita : null;
  const cita = c ? `<button class="cita-balao" data-cita-hora="${esc(c.hora)}" data-cita-trecho="${esc(c.trecho)}"><b>${esc(c.nome || "Você")}</b><span>${esc(c.trecho)}</span></button>` : "";
  const corpo = textoDoBalao(id, o.texto, ctx);
  const hora = esc((typeof ctx.horaDe === "function" ? ctx.horaDe : horaPadrao)(l.t));
  if (typeof ctx.registrar === "function")   // o responder e a citação: o nome do Kage, o texto sem o cabeçalho
    ctx.registrar({...l, texto: o.texto, textoCru: txt(l.cru || l.texto), grupo: {tipo: o.tipo, nome: o.nome, pc: o.pc, texto: o.texto, kage: kg}});
  return `<div class="linha-msg ele grupo gr-sessao gr-kage gr-kage-${kg}${junto ? " junto" : ""}" data-id="${esc(id)}" style="--h:${KAGE_COR[kg]}">`
    + `<span class="resp-icone" aria-hidden="true"></span><div class="bolha gr-bolha">${face}${cab}${cita}${corpo}<span class="hora">${hora}</span></div></div>`;
}
// O texto do balão com o «Ler mais» (a régua do desenharLinha), o mesmo do balão de grupo
function textoDoBalao(id, texto, ctx) {
  if (!texto) return "";
  const longo = texto.length > LONGO_LETRAS || texto.split("\n").length > LONGO_LINHAS;
  const aberto = !!(typeof ctx.aberto === "function" && ctx.aberto(id));
  const ch = chat(), md = !!(ch && typeof ch.marcacao === "function");
  return `<div class="txt${md ? " md" : ""}${longo && !aberto ? " longo" : ""}">${md ? ch.marcacao(texto) : esc(texto)}</div>`
    + (longo ? `<button class="mais" data-mais="${esc(id)}">${aberto ? "Mostrar menos" : "Ler mais"}</button>` : "");
}

// "" (não é balão de grupo: a página desenha como sempre) ou o HTML da linha.
// ctx = {central, horaDe(t), aberto(id) (o "Ler mais" aberto), registrar(copia) (o linhasNaTela), mapa? (testes)}
function linha(l, ant, ctx = {}) {
  ctx = ctx || {};
  const o = origemDe(l, ctx);
  if (!o) return "";
  const id = txt(l.id), oa = objeto(ant) ? origemDe(ant, ctx) : null;
  const junto = !!(oa && oa.chave === o.chave && !(ant.enquete || l.enquete));
  if (o.kage) return linhaKage(l, o, junto, ctx);   // 21/12: o recado de um Kage
  const peloNome = o.tipo === "sessao" && ehHokage(o.nome);
  // personagens 08/12 e 18/12 (o contrato dos nomes): quem fala; a central achada pela sessão ou pelo "nomes" (o
  // «central-nova-1451» do Claude Code, que o ehHokage não reconhece) também é desenhada como o Hokage
  const q = o.tipo === "sessao" && !peloNome ? quemFala(o, l, ctx) : null;
  const hokage = peloNome || !!(q && q.central);
  const p = o.tipo === "sessao" && !hokage ? par(o.nome, ctx.mapa ? {mapa: ctx.mapa, agora: ctx.agora} : {}) : null;
  const h = p ? p.h : hokage ? H_HOKAGE : o.tipo === "rotina" ? H_ROTINA : H_DESCONHECIDA;
  const nomeE = esc(o.nome);
  // o que se vê (18/12, «grande Kankuro, menor 360 altos»): grande o personagem, menor o assunto; a central, «Naruto» e
  // «Hokage» (no notebook, «Gaara» e «Kazekage»); sem personagem, o nome de verdade como antes. O nomeE fica para achar a
  // sessão (o data-gr-abrir) e vai ao title
  const kaze = hokage && (q && q.central ? q.slug === "kazekage" : doNotebook(o));
  const ver = hokage ? (kaze ? NOME_KAZEKAGE : NOME_HOKAGE) : q ? {nome: txt(q.nome), assunto: txt(q.assunto)} : {nome: o.nome, assunto: ""};
  const verE = esc(ver.nome), assE = esc(ver.assunto);
  const rotE = esc(hokage ? (kaze ? ROTULO_KAZEKAGE : ROTULO_HOKAGE) : q ? q.rotulo || ver.nome : o.nome);
  const img = hokage ? `src="${kaze ? ROSTO_KAZEKAGE : ROSTO_HOKAGE}" data-reserva="${ROSTO_HOKAGE_RESERVA}"`
    : q ? `src="${esc(q.avatar)}" data-reserva="${esc(rostoUrl(p.rosto))}"` : p ? `src="${rostoUrl(p.rosto)}"` : "";
  const sid = l.sid ? `${txt(l.pcSessao)}|${txt(l.sid)}` : "";
  const abre = `data-gr-abrir="${nomeE}"${o.pc ? ` data-gr-pc="${esc(o.pc)}"` : ""}${sid ? ` data-gr-sessao="${esc(sid)}"` : ""}`;
  // o rostinho (ao lado do balão; nas falas seguidas, o CSS o esconde) e a cabeça com o nome na cor e o PC miúdo
  const face = o.tipo === "sessao"
    ? `<button type="button" class="gr-rosto" ${abre} aria-label="Abrir o ninja ${rotE}" title="${rotE}: abrir a conversa">`
      + `<img ${img} alt="" width="36" height="36" decoding="async" draggable="false"></button>`
    : `<span class="gr-rosto" title="${o.tipo === "rotina" ? `${nomeE}: rotina do PC` : "Não dá para saber quem digitou isto"}">`
      + `<i class="gr-cara">${svg(o.tipo)}</i></span>`;
  const nome = o.tipo === "sessao" ? `<span class="gr-n" role="button" tabindex="0" ${abre}${verE !== nomeE ? ` title="${nomeE}"` : ""}>${verE}</span>`
    + (assE ? `<span class="gr-ass">${assE}</span>` : "") : `<span class="gr-n">${nomeE}</span>`;
  const cab = `<div class="gr-nome">${nome}${o.pc ? `<span class="gr-pc" title="${esc(o.pc)}">${esc(pcCurto(o.pc))}</span>` : ""}${o.tipo === "rotina" ? `<span class="gr-pc">rotina</span>` : ""}</div>`;
  // o selo e a falha do @ (arroba.js): HTML pronto, só nas linhas que ele mesmo injeta ("dir-…"), nunca do que vem do PC
  const extra = id.startsWith("dir-") && objeto(l.grExtra) ? l.grExtra : {};
  const topo = typeof extra.topo === "string" ? extra.topo : "", fim = typeof extra.fim === "string" ? extra.fim : "";
  const c = objeto(l.cita) ? l.cita : null;
  const cita = c ? `<button class="cita-balao" data-cita-hora="${esc(c.hora)}" data-cita-trecho="${esc(c.trecho)}"><b>${esc(c.nome || "Você")}</b><span>${esc(c.trecho)}</span></button>` : "";
  const texto = o.texto;
  const corpo = textoDoBalao(id, texto, ctx);
  const hora = esc((typeof ctx.horaDe === "function" ? ctx.horaDe : horaPadrao)(l.t));
  // a cópia vai para o linhasNaTela: o menu do balão, o responder (nomeDe/responderA) e o achar da citação leem o texto
  // limpo (sem o prefixo; o assunto do prefixo, que no balão vai em negrito, vira "assunto: " sem os asteriscos) e o
  // grupo; o objeto que veio não muda (as linhas locais entram por referência no Chat.montar)
  if (typeof ctx.registrar === "function") {
    const limpo = texto.replace(/^\*\*([^\n*]+)\*\*\n/, "$1: ");
    // 18/12: o ver (o nome do personagem) é só para a tela (o chip do responder); a citação que vai leva o nome de verdade
    // (o cético da v59) o recado da ninja pelo orq.py: o cru é o texto como veio (a linha fina tirava o «🎼 Orquestra:»)
    ctx.registrar({...l, texto: limpo, textoCru: txt(l.cru || l.texto), grupo: {tipo: o.tipo, nome: o.nome, pc: o.pc, texto: limpo,
      ...(o.tipo === "sessao" && ver.nome !== o.nome ? {ver: ver.nome} : {})}});
  }
  const classes = `linha-msg ele grupo gr-${o.tipo}${hokage ? " gr-hokage" : ""}${junto ? " junto" : ""}`;
  return `<div class="${classes}" data-id="${esc(id)}" style="--h:${h}"><span class="resp-icone" aria-hidden="true"></span>`
    + `<div class="bolha gr-bolha">${face}${cab}${topo}${cita}${corpo}${fim}<span class="hora">${hora}</span></div></div>`;
}

// ---- 5. A tela: o toque no rostinho ou no nome abre a conversa da sessão ------------------------------------------
// A sessão pelo nome (o from-name ou o nome do prefixo) entre as abertas: igual sem acento no nome ou no título; senão
// "contém" (o nome cortado em 28 com "…": "começa com"); o mesmo PC primeiro. Com "PC|id" (a linha do @), direto pelo id.
const chaveNome = t => semAcento(t).toLowerCase().replace(/\s+/g, " ").trim();
function achar(lista, q = {}) {
  const vivas = (Array.isArray(lista) ? lista : []).filter(s => objeto(s) && s.id && !s.desligado && !s.pessoal);
  const ps = txt(q.sessao), barra = ps.indexOf("|");
  if (barra >= 0 && ps.slice(barra + 1)) {
    const pc = ps.slice(0, barra), sid = ps.slice(barra + 1).toLowerCase();
    const s = vivas.find(x => txt(x.id).toLowerCase() === sid && (!pc || mesmoPc(x.pc, pc)));
    if (s) return s;
  }
  let quer = chaveNome(q.nome);
  const cortado = quer.endsWith("…");
  if (cortado) quer = quer.slice(0, -1).trim();
  if (!quer) return null;
  const pc = txt(q.pc).trim();
  const ordem = pc ? [...vivas.filter(s => mesmoPc(s.pc, pc)), ...vivas.filter(s => !mesmoPc(s.pc, pc))] : vivas;
  const nomes = s => [s.nome, s.titulo].map(chaveNome).filter(Boolean);
  return (!cortado && ordem.find(s => nomes(s).includes(quer)))
    || (quer.length >= 3 && ordem.find(s => nomes(s).some(n => (cortado ? n.startsWith(quer) : n.includes(quer)))))
    || null;
}

let ctxTela = null;
const ligados = new WeakSet();
function abrirDe(el) {
  const c = ctxTela || {}, d = (el && el.dataset) || {};
  // 21/12: o rosto ou o nome de um Kage abre a conversa dele pelo seletor dos Kages (guarda a escolha e abre a central)
  const KC = raiz.KagesChat;
  if (d.grKage && KAGE_TITULO[d.grKage] && KC && typeof KC.tocar === "function") { KC.tocar(d.grKage); return true; }
  const lista = typeof c.sessoes === "function" ? c.sessoes() : c.sessoes;
  const s = achar(lista, {nome: d.grAbrir, pc: d.grPc, sessao: d.grSessao});
  if (s && typeof c.abrir === "function") { c.abrir(s.pc, s.id); return true; }
  if (typeof c.avisar === "function") c.avisar(`O ninja "${d.grAbrir || "?"}" não está aberto agora.`, {erro: true});
  return false;
}
function tocar(e) {
  const el = e.target && e.target.closest ? e.target.closest("[data-gr-abrir]") : null;
  if (!el || !ctxTela) return;
  e.preventDefault(); e.stopPropagation();   // o toque no rostinho não é toque no balão (nem nas reações)
  if (typeof ctxTela.arrastouHa === "function" && ctxTela.arrastouHa() < 350) return;   // o fim de um arrasto não abre
  abrirDe(el);
}
function tecla(e) {
  if (e.key !== "Enter" && e.key !== " ") return;
  const el = e.target && e.target.closest ? e.target.closest(".gr-n[data-gr-abrir]") : null;   // o rostinho é <button>
  if (!el || !ctxTela) return;
  e.preventDefault();
  abrirDe(el);
}

const CSS = `
/* O chat como grupo de WhatsApp (grupo.js): a fala de outra sessão ou rotina à esquerda, com o rostinho e o nome na cor
   dela. Port de konoha-local/web/grupo.css:3-30 nas cores "noite" (o chat do celular é sempre escuro). --h (0 a 359) é o
   matiz do par rostinho/cor de cada sessão. Os seletores começam em #detalhe e levam o .ele para vencer o
   "#detalhe.aldeia .ele .bolha" da página. O rostinho é um alvo de 44 px com a cara de 36 px no meio. */
#detalhe .linha-msg.grupo{margin-top:10px}
#detalhe .linha-msg.grupo.ele .bolha{--bolha:hsl(var(--h) 24% 20% / .96);--nome:hsl(var(--h) 62% 74%);--aro:hsl(var(--h) 45% 58%);
  background:var(--bolha);border:1px solid hsl(var(--h) 40% 45% / .35);margin-left:46px;max-width:calc(100% - 56px);border-top-left-radius:4px}
#detalhe .linha-msg.grupo.junto{margin-top:2px}
#detalhe .linha-msg.grupo.junto .bolha{border-top-left-radius:12px}
#detalhe .linha-msg.grupo.junto .gr-rosto,#detalhe .linha-msg.grupo.junto .gr-nome{display:none}
#detalhe .linha-msg.gr-rotina.ele .bolha{--bolha:rgba(255,255,255,.06);--nome:var(--muted);--aro:var(--stroke-2);border:1px solid var(--stroke)}
#detalhe .linha-msg.gr-desconhecida.ele .bolha{--bolha:rgba(255,255,255,.05);--nome:var(--gold-2);--aro:var(--gold);border:1px dashed rgba(226,184,74,.45)}
#detalhe .linha-msg.gr-hokage.ele .bolha{--nome:var(--gold-2);--aro:var(--gold)}
#detalhe.aldeia .linha-msg.grupo.ele .bolha{box-shadow:0 2px 10px rgba(0,0,0,.35)}
.gr-rosto{position:absolute;left:-46px;top:-4px;width:44px;height:44px;padding:0;margin:0;border:0;background:none;display:grid;place-items:center;-webkit-tap-highlight-color:transparent}
button.gr-rosto{cursor:pointer}
.gr-rosto img,.gr-cara{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;overflow:hidden;background:#1E2C4D;box-shadow:0 0 0 2px var(--aro);font-style:normal}
.gr-rosto img{object-fit:cover}
button.gr-rosto:focus-visible{outline:none}
button.gr-rosto:focus-visible img{box-shadow:0 0 0 2px var(--aro),0 0 0 4px var(--gold)}
button.gr-rosto:active img{transform:scale(.94)}
.gr-ico{width:62%;height:62%;fill:none;stroke:var(--nome);stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.gr-rotina .gr-ico{fill:var(--nome);fill-opacity:.15}
.gr-nome{display:flex;align-items:baseline;gap:6px;min-width:0;margin-bottom:1px}
.gr-n{color:var(--nome);font-weight:700;font-size:13.5px;line-height:1.3;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gr-n[role="button"]{cursor:pointer}
.gr-n[role="button"]:focus-visible{outline:2px solid var(--gold);outline-offset:2px;border-radius:4px}
.gr-pc{flex:none;font-size:11px;color:#B7C2D9;letter-spacing:.02em;text-transform:uppercase}
/* 18/12 (o contrato dos nomes): o assunto, menor, ao lado do nome do personagem («Kankuro» · «360 altos»); some primeiro */
.gr-ass{flex:0 3 auto;min-width:0;font-size:12px;line-height:1.3;color:#C9D3E6;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gr-n{flex:0 1 auto}
/* 21/12: o recado de um Kage (o cartão das ninjas com o rosto do Kage): o título um pouco maior, como o .gr-kage do Konoha */
#detalhe .linha-msg.gr-kage .gr-n{font-size:14.5px;letter-spacing:.01em}
.linha-msg.grupo .bolha code{background:rgba(255,255,255,.08)}
#detalhe .linha-msg.grupo > .rx-chips,#detalhe .linha-msg.grupo > .rx-notas{margin-left:54px}
@media (prefers-reduced-motion:reduce){.gr-rosto,.gr-rosto img{transition:none!important;animation:none!important;transform:none!important}}
`;

// O <style id="estiloGrupo"> no <head>, uma vez (no Node, sem document, não faz nada).
function instalarCss(d) {
  d = d || (typeof document !== "undefined" ? document : null);
  if (!d || !d.head || !d.createElement || d.getElementById("estiloGrupo")) return;
  const s = d.createElement("style");
  s.id = "estiloGrupo";
  s.textContent = CSS;
  d.head.appendChild(s);
}

// Liga a tela. ctx = {doc, msgs (o #dMsgs), sessoes() (o todasSessoes), abrir(pc, id), avisar(msg, {erro}),
// arrastouHa()? (ms desde o fim do último arrasto de balão)}. O toque fica na fase de captura: chega antes do da página.
function ligar(c = {}) {
  ctxTela = c || {};
  instalarCss(ctxTela.doc);
  const m = ctxTela.msgs;
  if (m && typeof m.addEventListener === "function" && !ligados.has(m)) {
    ligados.add(m);
    m.addEventListener("click", tocar, true);
    m.addEventListener("keydown", tecla);
  }
}

const Grupo = {N, CHAVE, NOME_MAX, ROSTO_HOKAGE, ROSTO_HOKAGE_RESERVA, ROTULO_HOKAGE, ROSTO_KAZEKAGE, ROTULO_KAZEKAGE, NOME_HOKAGE, NOME_KAZEKAGE, rotuloHokage, rostoHokage, quemFala, curto, classificar, fnv, par, matiz, ehHokage, rostoUrl, pcCurto, origemDe, vista, linha,
  achar, abrirDe, CSS, instalarCss, ligar, esc, _eventos: {tocar, tecla},
  // 21/12: o recado de um Kage
  PC_KONOHA, PC_SUNA, PC_KUMO, KAGE_DA_VILA, KAGE_TITULO, KAGE_VILA, KAGE_COR, ROSTO_RAIKAGE, RAIO, kageDeNome, kageDe, kageDoTexto,
  _sunaTitulo: sunaTitulo, _sunaAssunto: sunaAssunto, _espacoJs: espacoJs,   // (o cético da v59) só para o teste comparar com as regex de antes
  _zerar() { mapaAparelho = null; ctxTela = null; ChatMod = null; PersMod = null; nomesVila = null; }};
if (typeof module !== "undefined" && module.exports) module.exports = Grupo;
else raiz.Grupo = Grupo;
})(typeof window !== "undefined" ? window : globalThis);
