// Seaninho no celular: o "⚡ Rodar no PC" do Para você (v24, CONTRATO-v24 seção 5). O item do Para você com um bloco de
// código entre três crases (o "🔧 Ação sua" do maestro: "Cole no PowerShell: ```…```") ganha a caixa do comando com
// Copiar, o "⚡ Rodar no <PC>" e o "✓ Rodei", como o card da aba Revisões do Monitor geral (geral_revisoes.js). O
// Rodar abre uma folha com o comando inteiro e o PC; só o toque em "Rodar agora" monta o pedido, que leva a chave do
// item e o sha256 do comando: o agente só roda o que está, igual, num item do Para você que ele vê naquela hora. Sem
// tela (testado no Node: test_rodar.cjs); a página desenha, copia e manda o pedido (cel_pedir tipo "acao").
(function (raiz) {
"use strict";

// O comandoDoTexto do Monitor (geral_revisoes.js) e o do caixa.py da orquestra: o primeiro bloco de três crases, com
// as quebras de linha, sem espaços nas pontas, até 2.000 letras. A etiqueta da linguagem (```bash, ```json) fica à parte:
// o PC roda tudo no PowerShell, então só o bloco sem etiqueta ou de PowerShell ganha o "⚡ Rodar" (o crítico viu o
// "⚡ Rodar" num ```bash com "MSYS_NO_PATHCONV=1 schtasks", que no PowerShell não roda); os outros ficam só com o Copiar.
const RX_BLOCO = /```([\w+#.-]*)[ \t]*\n?([\s\S]*?)```/;
const RODAVEIS = ["", "powershell", "ps1", "ps", "pwsh", "posh"];   // a mesma regra do agente (rodar_comando)
const NOME_LINGUAGEM = {bash: "Git Bash", sh: "Git Bash", shell: "Git Bash", zsh: "Git Bash", console: "Git Bash", cmd: "Prompt de comando",
  bat: "Prompt de comando", batch: "Prompt de comando", python: "Python", py: "Python", json: "JSON", yaml: "YAML", yml: "YAML",
  sql: "SQL", js: "JavaScript", javascript: "JavaScript", node: "Node", text: "Texto", txt: "Texto", md: "Markdown"};
const COMANDO_MAX = 2000;
const NOTA_MAX = 300;                 // a frase do "✓ Rodei" (o rodeiFrase do Monitor)
const ONLINE_MS = 150000;             // o mesmo online() da página
const EM_CURSO = ["novo", "escrevendo", "pronto", "enviar", "enviando"];   // os estados do pedido antes do fim
const LINHAS_CURTAS = 6, LETRAS_CURTAS = 420;   // o fim da saída no cartão; o resto no "ver tudo"

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const nomeCurto = pc => String(pc || "").length > 11 && String(pc).includes("-") ? String(pc).split("-")[0] : String(pc || "");
function ms(v) {
  if (typeof v === "number" && Number.isFinite(v)) return v < 1e12 ? v * 1000 : v;
  const t = Date.parse(String(v || ""));
  return Number.isFinite(t) ? t : 0;
}

// ==== O comando =======================================================================================================
function blocoDe(texto) {
  const m = RX_BLOCO.exec(String(texto ?? ""));
  return m ? m[2].trim() : "";
}
// A etiqueta do bloco, em minúsculas ("" sem etiqueta ou sem bloco).
function linguagemDe(texto) {
  const m = RX_BLOCO.exec(String(texto ?? ""));
  return m ? m[1].trim().toLowerCase() : "";
}
// O comando do texto do item ("" sem bloco de código).
function comandoDe(texto) { return blocoDe(texto).slice(0, COMANDO_MAX).trim(); }
// O comando passou do teto e foi cortado? Aí só o Copiar: rodar um pedaço de comando é perigoso.
const cortado = texto => blocoDe(texto).length > COMANDO_MAX;
// O comando do item: o campo "comando" se o agente publicar (o mesmo que ele confere), senão o do texto.
function comandoDoItem(it) {
  if (!it || typeof it !== "object") return "";
  if (typeof it.comando === "string" && it.comando.trim()) return it.comando.trim().slice(0, COMANDO_MAX).trim();
  return comandoDe(it.texto);
}
const cortadoDoItem = it => !!it && !(typeof it.comando === "string" && it.comando.trim()) && cortado(it.texto);
// A linguagem do comando do item: o campo "linguagem" se o agente publicar, senão a etiqueta do bloco do texto.
function linguagemDoItem(it) {
  if (!it || typeof it !== "object") return "";
  if (typeof it.linguagem === "string") return it.linguagem.trim().toLowerCase();
  return linguagemDe(it.texto);
}
// Dá para mandar o PC rodar (no PowerShell)? Só o bloco sem etiqueta ou de PowerShell, e nunca o item com senha ou
// chave ("segredo": o agente manda sem o comando, com o texto mascarado, e também não roda; corretor de 12/11).
// revisão do PR #37: as letras invisíveis que trocam a ordem do texto na tela (os controles bidi) fazem a folha mostrar
// outra coisa do que o PowerShell roda: o comando com uma delas não roda pelo celular (o _BIDI do agente, a mesma classe),
// e a caixa as mostra à vista (⟨U+2067⟩); o Copiar leva o comando como está
const BIDI = /[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/;
// os céticos de 16/11: o PowerShell lê o U+2003 (e os outros espaços Unicode, o \v, o \f e o U+0085) como separador, e a
// lista de administrador só conhece o espaço, o \t e o U+00A0: o comando com um desses também não roda pelo celular (a
// mesma classe do rodar_pc._ESPACO_RARO; a caixa os mostra à vista, como o bidi)
const ESPACOS_RAROS = /[\u000b\u000c\u0085\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]/;
const verBidi = s => String(s).replace(new RegExp(`${BIDI.source}|${ESPACOS_RAROS.source}`, "g"), c => `⟨U+${c.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")}⟩`);
// 18/12 (o cético 2 do raio-no-chat, lente segurança): o item que a Konoha publica de um ```acao do chat da central
// (origem "chat-acao") vale 24 h desde a fala ("criado", em segundos). A Konoha tira o vencido só com o laço dela de pé e a
// central do PC configurada: o item de dias atrás podia ficar no Para você, rodável. Aqui, como no agente
// (rodar_pc.vencido), o "chat-acao" de mais de 24 h (ou sem um "criado" que dê para ler) não roda pelo celular.
const ORIGEM_CHAT = "chat-acao", VALIDADE_CHAT_MS = 24 * 3600e3;
const VENCIDO = "Comando de uma conversa de mais de 24 h: copie e rode no PC, se ainda servir";
function vencido(it, agoraMs) {
  if (!it || typeof it !== "object" || it.origem !== ORIGEM_CHAT) return false;
  const c = typeof it.criado === "number" && Number.isFinite(it.criado) && it.criado > 0 ? ms(it.criado) : 0;
  return !c || (agoraMs ?? Date.now()) - c > VALIDADE_CHAT_MS;
}
// rodável sem olhar a idade (o vencido mostra o porquê no lugar do ⚡)
const rodavelSemIdade = it => !(it && it.segredo === true) && RODAVEIS.includes(linguagemDoItem(it)) && !BIDI.test(it ? comandoDoItem(it) : "")
  && !ESPACOS_RAROS.test(it ? comandoDoItem(it) : "");
const rodavel = it => rodavelSemIdade(it) && !vencido(it);
// A frase do item com senha ou chave (a mesma do agente, rodar_pc.COM_SEGREDO).
const COM_SEGREDO = "Esse comando tem uma senha ou chave: ele não vai ao celular. Copie e rode no PC";
// 18/12 (o cético 2, lente igualdade): a régua de senha ou chave do ```acao, a mesma do acoes_chat.tem_segredo da Konoha
// (o central.mascarar: sk-, ghp_, github_pat_, xox?-, AIza, sbp_, JWT, Bearer; e o tarefas.mascarar_tela: chave=,
// *_API_KEY=, token=, senha=, "password": e o ?t= da URL), mais o "[oculto]" que o chat do PC põe no lugar do segredo e
// o "••••" das máscaras do agente. O item com segredo que a Konoha publica leva um id da fala (o comando não entra nem no
// id), que o balão não tem como achar: com a régua, o balão mostra o cadeado direto, sem depender do item.
const SEGREDO_CHAT = /sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|xox[abprs]-[A-Za-z0-9-]{10,}|AIza[A-Za-z0-9_-]{30,}|sbp_[A-Za-z0-9]{20,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}|Bearer [A-Za-z0-9._-]{20,}/;
const SEGREDO_PARAM = /(?:^|[^A-Za-z0-9])[\p{L}\p{N}_-]*(?:api[_-]?key|apikey|key|token|secret|password|passwd|pwd|senha|chave)[\p{L}\p{N}_-]*["']?\s*[=:]\s*["']?[^\s"',;&]{4,}/iu;
const SEGREDO_URL = /[?&](?:t|token|key|apikey|api_key|access_token)=[^\s&#"']{12,}/i;
// 18/12 (passo A da conferência do passo 2): somada à régua do agente do celular (segredoDoAgente, abaixo), como o
// acoes_chat.tem_segredo da Konoha soma a regua_segredo: o "-Password valor", o "--token valor", o "Authorization: Basic",
// a senha na URL e o "curl -u" que a régua antiga não via davam no balão «⚡ aparece quando…» para um comando que a Konoha
// publica com o 🔒. Falha fechada (um erro aqui é segredo), como lá.
function temSegredo(texto) {
  const t = String(texto ?? "");
  if (t.includes("[oculto]") || t.includes("••••") || SEGREDO_CHAT.test(t) || SEGREDO_PARAM.test(t) || SEGREDO_URL.test(t)) return true;
  try { return !!segredoDoAgente(t); } catch (e) { return true; }
}

// ==== 18/12: a régua de segredo do agente do celular, em JS ===========================================================
// Porte do agente.py (seaninho-pessoal, celular/agente.py, de "def _mascara(" até antes de "def _miniatura("), a mesma que
// a Konoha copiou byte a byte (regua_segredo.py): os mesmos passos na mesma ordem, porque a máscara de um trecho muda o
// que os seguintes veem (o valor que já tem "•" não conta de novo). O segredoDoAgente dá o tipo que o
// agente.segredo_da_copia daria sem o scripto ("chave privada", "chave", "token", "senha" ou ""); o test_segredo.cjs
// confere cada caso do segredo-casos.json (o mesmo md5 da Konoha). O Python lê com Unicode o que o JS lê em ASCII: aqui o
// \w é \p{L}\p{N}_, o \s é o isspace do Python (PY_SP), o \b é a volta sem letra, o ^ e o $ de linha são só o \n, e o i do
// ignorecase acha também o ı e o İ (o ſ e o K o "iu" do JS já acha). Mudou lá, mude aqui e rode o teste.
const TIPOS_SEGREDO = ["chave privada", "chave", "token", "senha"];   // do mais grave (o _TIPOS_SEGREDO do agente)
const PONTOS = "••••", MASCARA_CURTA = "••••••";
const PY_W = String.raw`\p{L}\p{N}_`;
const PY_SP = String.raw`\t\n\v\f\r\x1c-\x20\x85\xa0  -     　`;
const PY_I = String.raw`[iİı]`, PY_AZ = String.raw`a-zİı`, CRASE = String.raw`\x60`;
const reg = (fonte, flags = "") => new RegExp(fonte, "gdu" + flags);
// a palavra em qualquer caixa, letra por letra, para o (?i:…) do Python dentro de uma expressão sem o i
const ci = w => [...w].map(c => !/[a-z]/.test(c) ? c
  : `[${c}${c.toUpperCase()}${c === "i" ? String.raw`İı` : c === "s" ? String.raw`ſ` : c === "k" ? String.raw`K` : ""}]`).join("");
const letras = s => Array.from(s);   // o len e o [i:] do Python contam letras, não unidades UTF-16
const PONTAS_SP = new RegExp(`^[${PY_SP}]+|[${PY_SP}]+$`, "gu");
const pyStrip = s => s.replace(PONTAS_SP, "");
// o str.isdigit do Python: o Nd e as 128 letras de Numeric_Type=Digit fora dele (Unicode 15, a lista do cético 3 de 18/12:
// ¹²³, ⁰⁴-⁹, ₀-₉, ①-⑨, ⑴-⑼, ⒈-⒐, ⓪, ⓵-⓽, ⓿, ❶-❾, ➀-➈, ➊-➒, ፩-፱, ᧚, 🄀-🄊 e os de escritas antigas)
const DIGITO_PY = /[\p{Nd}\u{B2}-\u{B3}\u{B9}\u{1369}-\u{1371}\u{19DA}\u{2070}\u{2074}-\u{2079}\u{2080}-\u{2089}\u{2460}-\u{2468}\u{2474}-\u{247C}\u{2488}-\u{2490}\u{24EA}\u{24F5}-\u{24FD}\u{24FF}\u{2776}-\u{277E}\u{2780}-\u{2788}\u{278A}-\u{2792}\u{10A40}-\u{10A43}\u{10E60}-\u{10E68}\u{11052}-\u{1105A}\u{1F100}-\u{1F10A}]/u;
const ehDigito = ch => DIGITO_PY.test(ch);
const ehAlnum = ch => /[\p{L}\p{N}]/u.test(ch), ehMaiuscula = ch => /\p{Uppercase}/u.test(ch);
function mascaraAg(segredo, prefixo = "") {
  return letras(prefixo).length + letras(segredo).length >= 16 ? prefixo + PONTOS + letras(segredo).slice(-3).join("") : MASCARA_CURTA;
}
const B_SEG = String.raw`(?<![A-Za-z0-9_\-])`;
const RG = (() => {
  const W = PY_W, SP = PY_SP, I = PY_I, AZ = PY_AZ, Q = CRASE;
  const pre = (fonte, tipo) => [reg(fonte), tipo];
  return {
    PEM: reg(String.raw`(?<head>-----BEGIN (?:[A-Z0-9]{1,20} ){0,3}PRIVATE KEY(?: BLOCK)?-----)[\s\S]*?(?<tail>-----END (?:[A-Z0-9]{1,20} ){0,3}PRIVATE KEY(?: BLOCK)?-----|$)`),
    URL_SENHA: reg(String.raw`(?<p>(?<![${W}])[${AZ}][${AZ}0-9+.\-]{0,30}://[^${SP}:/@]{0,100}:)(?<b>[^${SP}@/]{3,300})(?=@)`, "i"),
    FRASE: reg(String.raw`(?<![^\n])[ \t*•\-]{0,8}(?<nome>senha|password|passwd|passphrase|pass|pwd|p${I}n|token|secret|ap${I}[ _\-]?key)s?(?![${W}])[^:=?\r\n]{0,30}[:=][ \t]*(?:\r?\n[ \t]*)?(?<v>[^${SP}])`, "i"),
    PREFIXOS: [
      pre(String.raw`${B_SEG}(?<p>sk-(?:ant-|proj-|svcacct-|admin-)?|(?:sk|rk)_(?:live|test)_)(?<b>[A-Za-z0-9_\-]{16,})`, "chave"),
      pre(String.raw`${B_SEG}(?<p>gsk_)(?<b>[A-Za-z0-9]{20,})`, "chave"),
      pre(String.raw`${B_SEG}(?<p>github_pat_|gh[pousr]_)(?<b>[A-Za-z0-9_]{20,})`, "token"),
      pre(String.raw`${B_SEG}(?<p>xox[abprs]-)(?<b>[A-Za-z0-9\-]{10,})`, "token"),
      pre(String.raw`(?<![A-Za-z0-9])(?<p>AKIA|ASIA)(?<b>[0-9A-Z]{16})(?![A-Za-z0-9])`, "chave"),
      pre(String.raw`${B_SEG}(?<p>AIza)(?<b>[0-9A-Za-z_\-]{30,})`, "chave"),
      pre(String.raw`${B_SEG}(?<p>eyJ)(?<b>[A-Za-z0-9_\-]{8,}\.[A-Za-z0-9_\-]{8,}\.[A-Za-z0-9_\-]{8,})`, "token"),
      pre(String.raw`(?<![A-Za-z0-9])(?<p>${ci("bearer")}[ \t]+)(?<b>[A-Za-z0-9._~+/\-]{16,}=*)`, "token"),
      pre(String.raw`${B_SEG}(?<p>xapp-)(?<b>[A-Za-z0-9\-]{10,})`, "token"),
      pre(String.raw`${B_SEG}(?<p>glpat-)(?<b>[A-Za-z0-9_\-]{20,})`, "token"),
      pre(String.raw`${B_SEG}(?<p>npm_)(?<b>[A-Za-z0-9]{30,})`, "token"),
      pre(String.raw`${B_SEG}(?<p>hf_)(?<b>[A-Za-z0-9]{30,})`, "token"),
      pre(String.raw`${B_SEG}(?<p>SG\.)(?<b>[A-Za-z0-9_\-]{16,}\.[A-Za-z0-9_\-]{16,})`, "chave"),
      pre(String.raw`${B_SEG}(?<p>ya29\.)(?<b>[A-Za-z0-9_\-]{20,})`, "token"),
      pre(String.raw`${B_SEG}(?<p>sbp_)(?<b>[A-Za-z0-9]{30,})`, "token"),
      pre(String.raw`${B_SEG}(?<p>sb_secret_)(?<b>[A-Za-z0-9_\-]{16,})`, "chave"),
      pre(String.raw`${B_SEG}(?<p>GOCSPX-)(?<b>[A-Za-z0-9_\-]{16,})`, "chave"),
      pre(String.raw`(?<![${W}/])(?<p>https://hooks\.slack\.com/(?:services|workflows|triggers)/)(?<b>[A-Za-z0-9_/\-]{20,})`, "token"),
      pre(String.raw`${ci("authorization")}[ \t]{0,3}[:=][ \t]{0,3}["']?(?<p>${ci("basic")}[ \t]{1,3})(?<b>[A-Za-z0-9._~+/\-]{8,}=*)`, "senha"),
      pre(String.raw`${ci("authorization")}[ \t]{0,3}[:=][ \t]{0,3}["']?(?<p>${ci("token")}[ \t]{1,3})(?<b>[A-Za-z0-9._~+/\-]{8,}=*)`, "token"),
    ],
    FLAG: reg(String.raw`(?<![${W}\-])--?(?<nome>(?:[${AZ}0-9]+-){0,3}(?:password|passwd|pwd|token|ap${I}-?key|secret|cl${I}ent-secret))(?:[ \t]{1,4}|=)(?:(?<q>["'])(?<qv>[^"'\r\n]{1,300})\k<q>|(?<v>[^${SP}"'${Q}]{1,300}))`, "i"),
    USER_PW: reg(String.raw`(?<![${W}\-])(?:-u|--user)[ \t]{1,4}["']?[^${SP}:"']{1,256}:(?<v>[^${SP}"']{1,256})`),
    FRASE_EH: reg(String.raw`(?<![${W}\-])(?<nome>senha|password|passwd|token)s?(?:[ \t]+(?:d[oa]s?|de|of|for|para|the)[ \t]+[${W}\-]{1,30}){0,2}[ \t]+(?:(?:é|eh|${I}s|was|era)[ \t]+)?(?<v>[^${SP}"'${Q}]{6,200})`, "i"),
    ROTULO_SO: reg(String.raw`(?<![^\n])[ \t*•\-]{0,8}(?<nome>senha|password|passwd|token|secret|ap${I}[ _\-]?key|chave)s?(?![${W}])[^\r\n:=?]{0,30}\r?\n[ \t]*(?<v>[^${SP}"'${Q}]{8,200})[ \t]*(?![^\n])`, "i"),
    ATRIB: reg(String.raw`(?<![${W}.\-])["']?(?<nome>[A-Za-z_][${W}.\-]{0,60})["']?[ \t]{0,3}(?::=|=>|[:=])[ \t]{0,3}(?:(?<q>["'${Q}])(?<qv>[^"'${Q}\r\n]{1,300})\k<q>|["'${Q}]?(?<v>[^${SP}"'${Q},;]{1,300}))`),
    NOME: new RegExp(String.raw`(?<nucleo>${ci("senha")}|${ci("passw")}(?:${ci("or")})?${ci("d")}|${ci("passwort")}|${ci("passphrase")}|${ci("pwd")}|${ci("secret")}|${ci("segredo")}|${ci("token")}|${ci("chave")}|${ci("key")}|${ci("credencia")}(?:${ci("l")}|${ci("is")})|${ci("credential")}${ci("s")}?)(?![a-z])(?<resto>[${W}.\-]*)`, "u"),
    MARCADOR: new RegExp(String.raw`^(?:true|false|null|none|n${I}l|undef${I}ned|requ${I}red|opt${I}onal|str${I}ng|str|${I}nt|bool|boolean|number|x{3,}|\*{3,}|<[^\n]*|\{\{[^\n]*|\$\{[^\n]*|\$[A-Z_İı][A-Z0-9_İı]*|%[${W}]+%|[${W}]*_(?:aqu${I}|here)|(?:[A-Zİı]:[\\/]|\\\\|/|~/|\./|\.\./)[^${SP}]*)$`, "iu"),
    EMAIL: new RegExp(String.raw`^[${W}.+\-]+@[${W}\-]+(?:\.[${W}\-]+)+$`, "u"),
    DOMINIO: new RegExp(String.raw`^(?:www\.)?[${W}\-]+(?:\.[${W}\-]+)+(?:[/:?#]|$)`, "u"),
    EXT: /\.[A-Za-z][A-Za-z0-9]{0,4}$/,
    TEM_SP: new RegExp(`[${SP},;]`, "u"),
  };
})();
const PREFIXO_COM_PALAVRAS = ["sk-", "xox", "xapp-", "bearer", "glpat-", "npm_", "hf_", "sg.", "ya29.", "sb_secret_", "gocspx-", "basic", "token"];
const NAO_SEGREDO = new Set(["type", "tipo", "url", "uri", "endpoint", "name", "nome", "path", "file", "arquivo", "length", "len", "size",
  "min", "max", "minima", "minimo", "ttl", "expires", "expiry", "expiration", "id", "count", "limit", "header",
  "prefix", "format", "mode", "version", "hint", "dica", "label", "field", "campo"]);
const ehMarcador = v => RG.MARCADOR.test(v);
// o re.sub do Python (nenhuma das expressões acha o vazio)
function subPy(rx, s, troca) {
  rx.lastIndex = 0;
  let out = "", pos = 0, m;
  while ((m = rx.exec(s))) {
    out += s.slice(pos, m.index) + troca(m);
    pos = m.index + m[0].length;
    if (!m[0].length) rx.lastIndex++;
  }
  return out + s.slice(pos);
}
const inicio = (m, g) => m.indices.groups[g][0];
function valorForte(v0) {
  const v = v0.replace(/[.,;:!?)]+$/u, ""), l = letras(v);
  return l.length >= 6 && !ehMarcador(v) && !v.includes("•")
    && (l.some(ch => ehDigito(ch) || !ehAlnum(ch)) || l.slice(1).some(ehMaiuscula));
}
function tokenSolto(t) {
  if (!(t.length >= 24 && t.length <= 1024 && /^[\x21-\x7e]+$/.test(t) && /[A-Z]/.test(t) && /[a-z]/.test(t) && /[0-9]/.test(t)
        && !t.includes("://") && !t.includes("\\") && !t.startsWith("/") && !t.startsWith("~/") && !t.startsWith("www.")
        && !RG.EMAIL.test(t) && !RG.DOMINIO.test(t) && !RG.EXT.test(t))) return false;
  const classe = [...t].map(ch => /[A-Z]/.test(ch) ? 0 : /[a-z]/.test(ch) ? 1 : /[0-9]/.test(ch) ? 2 : 3);
  let trocas = 0;
  for (let i = 1; i < classe.length; i++) if (classe[i] !== classe[i - 1]) trocas++;
  return trocas / (t.length - 1) >= 0.4;
}
function fimDoValor(s, a) {
  let fim = s.indexOf("\n", a);
  if (fim < 0) fim = s.length;
  const c = /[ \t]+#/.exec(s.slice(a, fim));
  if (c) fim = a + c.index;
  while (fim > a && " \t\r".includes(s[fim - 1])) fim--;
  return fim;
}
// O _segredos_local do agente: {texto (com cada trecho que parece segredo trocado pela máscara), tipos (Set)}.
function segredosLocal(texto) {
  const tipos = new Set();
  let out = texto.includes("PRIVATE KEY") ? subPy(RG.PEM, texto, m => {
    tipos.add("chave privada");
    return m.groups.head + "\n" + MASCARA_CURTA + (m.groups.tail ? "\n" + m.groups.tail : "");
  }) : texto;
  for (const [rx, tipo] of RG.PREFIXOS) {
    out = subPy(rx, out, m => {
      const b = m.groups.b, p = m.groups.p;
      if (PREFIXO_COM_PALAVRAS.some(x => p.toLowerCase().startsWith(x)) && !(/[0-9]/.test(b) || (/[A-Z]/.test(b) && /[a-z]/.test(b)))) return m[0];
      tipos.add(tipo);
      return m[0].slice(0, inicio(m, "p") - m.index) + mascaraAg(b, p);
    });
  }
  if (out.includes("://")) out = subPy(RG.URL_SENHA, out, m => {
    if (m.groups.b.includes("•")) return m[0];
    tipos.add("senha");
    return m.groups.p + mascaraAg(m.groups.b);
  });
  // o valor de cada achado até o fim da linha (entre aspas, o que está nelas), como o ate_o_fim de lá
  const ateOFim = (rx, s, tipoDe, temQv) => {
    const partes = [];
    let pos = 0, i = 0;
    for (;;) {
      rx.lastIndex = i;
      const m = rx.exec(s);
      if (!m) break;
      const aspas = temQv && m.groups.qv !== undefined, a = inicio(m, aspas ? "qv" : "v"), tipo = tipoDe(m);
      if (!tipo) { i = Math.max(a, m.index + 1); continue; }
      const lim = aspas ? m.indices.groups.qv[1] : s.length;
      if (letras(s.slice(a, Math.min(lim, a + 16))).slice(0, 8).join("").includes("•")) { i = m.index + m[0].length; continue; }
      const b = aspas ? m.indices.groups.qv[1] : fimDoValor(s, a), valor = s.slice(a, b), limpo = pyStrip(valor);
      if (letras(limpo).length < 4 || ehMarcador(limpo) || limpo.endsWith("...") || limpo.endsWith("…")) { i = m.index + m[0].length; continue; }
      tipos.add(tipo);
      partes.push(s.slice(pos, a), RG.TEM_SP.test(valor) ? MASCARA_CURTA : mascaraAg(valor));
      pos = i = b;
    }
    return partes.length ? partes.join("") + s.slice(pos) : s;
  };
  // só o valor (uma palavra ou o que está entre aspas); com forte, só o que tem cara de senha
  const soOValor = (rx, s, tipoDe, forte) => subPy(rx, s, m => {
    const g = m.groups.qv !== undefined ? "qv" : "v", v = m.groups[g], tipo = tipoDe(m), vs = pyStrip(v);
    if (!tipo || v.includes("•") || letras(vs).length < 4 || ehMarcador(vs) || (forte && !valorForte(v))) return m[0];
    tipos.add(tipo);
    const k = inicio(m, g) - m.index;
    return m[0].slice(0, k) + mascaraAg(v) + m[0].slice(k + v.length);
  });
  const daFrase = m => {
    const nome = m.groups.nome.toLowerCase();
    return nome.startsWith("token") ? "token" : nome.startsWith("secret") || nome.startsWith("api") ? "chave" : "senha";
  };
  const doNome = m => {
    const n = RG.NOME.exec(m.groups.nome);
    const sufixo = n ? (n.groups.resto.split(/[_.\-]|(?=[A-Z])/).find(p => p) || "") : "";
    if (!n || NAO_SEGREDO.has(sufixo.toLowerCase())) return "";
    const nucleo = n.groups.nucleo.toLowerCase();
    if ((nucleo === "chave" || nucleo === "segredo") && m.groups.qv === undefined) {
      // palavras comuns em português ("Chave: Portaria"): só valor com cara de segredo ou no jeito do .env (CHAVE=valor)
      const v = m.groups.v, l = letras(v), entre = m.input.slice(m.indices.groups.nome[1], inicio(m, "v"));
      const forte = l.some(ch => ehDigito(ch) || !ehAlnum(ch)) || l.slice(1).some(ehMaiuscula) || l.length >= 12 || entre === "=" || entre === ":=";
      if (!forte) return "";
    }
    return nucleo.startsWith("senha") || nucleo.startsWith("pass") || nucleo.startsWith("pwd") ? "senha" : nucleo === "token" ? "token" : "chave";
  };
  if (out.includes(":") || out.includes("=")) {
    out = ateOFim(RG.FRASE, out, daFrase, false);
    out = ateOFim(RG.ATRIB, out, doNome, true);
  }
  const daFlag = m => {
    const nome = m.groups.nome.toLowerCase();
    return nome.includes("pass") || nome.endsWith("pwd") ? "senha" : nome.endsWith("token") ? "token" : "chave";
  };
  out = soOValor(RG.FLAG, out, daFlag, false);
  out = soOValor(RG.USER_PW, out, () => "senha", false);
  out = soOValor(RG.FRASE_EH, out, daFrase, true);
  out = soOValor(RG.ROTULO_SO, out, daFrase, true);
  const solto = pyStrip(out);
  if (!tipos.size && tokenSolto(solto)) {
    tipos.add("token");
    const i = out.indexOf(solto);
    out = out.slice(0, i) + mascaraAg(solto) + out.slice(i + solto.length);
  }
  return {texto: out, tipos};
}
// O tipo do segredo que o agente acharia no texto ("" se nenhum): o primeiro do segredo_da_copia, sem o scripto.
function segredoDoAgente(texto) {
  if (typeof texto !== "string" || !pyStrip(texto)) return "";
  const {tipos} = segredosLocal(texto);
  return TIPOS_SEGREDO.find(t => tipos.has(t)) || "";
}
// 18/12 (o cético 2, lente igualdade): o comando do ```acao que nunca vira item (o acoes_chat.sem_item da Konoha e o
// porqueSemRaio do chat do PC): "grande" (mais de 2.000 unidades UTF-16), "invisivel" (letra bidi ou de controle),
// "espaco" (espaço raro), "cerca" (``` dentro) ou "". O balão diz o porquê, como o chat do PC, em vez de prometer o ⚡.
const CONTROLE = /[\u0000-\u0008\u000e-\u001f\u007f]/;
function porqueSemRaio(comando) {
  const c = String(comando ?? "");
  if (c.length > COMANDO_MAX) return "grande";
  if (BIDI.test(c) || CONTROLE.test(c)) return "invisivel";
  if (ESPACOS_RAROS.test(c)) return "espaco";
  if (c.includes("```")) return "cerca";
  return "";
}
const FRASE_SEM_RAIO = {   // as do ACAO_FRASES do chat do PC (web/app.js da Konoha)
  grande: "Comando grande demais para o ⚡: copie e cole no PowerShell do PC",
  invisivel: "O comando tem letras invisíveis: sem ⚡ (confira e rode no PC)",
  espaco: "O comando tem espaços fora do comum: sem ⚡ (confira e rode no PC)",
  cerca: "O comando tem ``` dentro: sem ⚡ (copie e rode no PC)",
};
// O nome do terminal para o título e o aviso do Copiar ("PowerShell", "Git Bash", "JSON" …).
function ondeColar(it) {
  const l = linguagemDoItem(it);
  return RODAVEIS.includes(l) ? "PowerShell" : NOME_LINGUAGEM[l] || l;
}

// ==== O comando que só roda como administrador (14/11) ================================================================
// O primeiro uso do ⚡: o "Add-MpPreference -ExclusionPath …" rodou e deu HRESULT 0xc0000142, saída 1. O agente roda sem
// elevação: o comando da lista curta fica com o Copiar e esta frase no lugar do ⚡, e o agente recusa com a mesma frase
// (rodar_pc.PRECISA_ADMIN) se o pedido chegar assim mesmo. As mesmas expressões do agente (rodar_pc.COMANDOS_ADMIN),
// conferidas nos dois com o rodar-admin-casos.json: sem maiúsculas, o ".exe" opcional onde é o mesmo programa, o
// Set-ExecutionPolicy sem -Scope (o padrão é LocalMachine), o Registry::HKEY_LOCAL_MACHINE, o Add-WindowsFeature (o
// apelido do Install-WindowsFeature) e o -Verb RunAs (o aviso do UAC abriria na tela do PC e ficaria esperando). Sem \s
// nem \b (o do JavaScript e o do Python não pegam as mesmas letras) e sem lookbehind (o Safari antigo não tem).
// 16/11 (ajustes do hokage na revisão do PR #37): o Get-MpPreference sem a palavra Exclusion roda (só lê); com "Exclusion"
// em qualquer parte do comando continua de administrador (o Defender só mostra as exclusões a ele); o Add-, Set- e
// Remove-MpPreference sempre. O winget fica de fora (roda, e o Windows responde o que for). E entram o msiexec com um
// verbo de instalar, desinstalar, reparar, atualizar ou instalação administrativa (/i, /x, /f…, /a, /p, /j…, /update,
// /uninstall, /package, com barra ou hífen; não o "msiexec /?" nem o "msiexec" sozinho), o arquivo .msi invocado (o
// primeiro item do comando, o & ou o Start-Process / Invoke-Item) e o .exe de instalador chamado para rodar (setup ou
// install no nome do arquivo, não na pasta): pedem o UAC. O "setup" num echo e o "install" do pip, npm, winget e choco
// não são um .exe de instalador.
// Os céticos de 16/11 (a revisão dos ajustes), igual no agente (rodar_pc.py, o comentário acima do COMANDOS_ADMIN): a regra
// do msiexec / instalador pega a indireção por variável, splatting e cano (o verbo, o .msi, o .exe de instalador e o
// abridor em qualquer parte do texto, em qualquer ordem, por lookaheads a partir do começo), inclusive o cmd /c, o explorer
// e o Invoke-Expression como abridores; e não pega o msiexec que é só o nome de um processo (Stop-Process -Name msiexec
// -Force, taskkill /IM msiexec.exe /F), nem o -Force / -File do PowerShell como o verbo /f… do msiexec.
const PRECISA_ADMIN = "Precisa de administrador: só no PC";
const ADMIN = [
  ["*-MpPreference (Get só com Exclusion)", /(?:(?:^|[^A-Za-z0-9_-])(?!get-)[a-z]+-mppreference(?![A-Za-z0-9_-])|(?:^|[^A-Za-z0-9_-])get-mppreference(?![A-Za-z0-9_-])[\s\S]*exclusion|exclusion[\s\S]*(?:^|[^A-Za-z0-9_-])get-mppreference(?![A-Za-z0-9_-]))/i],
  ["Set-ExecutionPolicy -Scope LocalMachine", /(?:^|[^A-Za-z0-9_-])set-executionpolicy(?![A-Za-z0-9_-])(?:(?:[^;|\r\n}`]|`(?:\r\n|[\s\S]))*?[ \t\u00a0:'"]localmachine(?![A-Za-z0-9_-])|(?!(?:[^;|\r\n}`]|`(?:\r\n|[\s\S]))*[ \t\u00a0:'"](?:currentuser|process)(?![A-Za-z0-9_-])))/i],
  ["HKLM:", /(?:^|[^A-Za-z0-9_-])(?:hklm:|registry::hkey_local_machine(?![A-Za-z0-9_-]))/i],
  ["sc.exe config/create", /(?:^|[^A-Za-z0-9_-])sc\.exe['"]?[ \t\u00a0]+(?:\\\\[^ \t\u00a0\\]+[ \t\u00a0]+)?(?:config|create)(?![A-Za-z0-9_-])/i],
  ["netsh advfirewall", /(?:^|[^A-Za-z0-9_-])netsh(?:\.exe)?[ \t\u00a0]+advfirewall(?![A-Za-z0-9_-])/i],
  ["bcdedit", /(?:^|[^A-Za-z0-9_-])bcdedit(?:\.exe)?(?![A-Za-z0-9_-])/i],
  ["Enable-WindowsOptionalFeature", /(?:^|[^A-Za-z0-9_-])enable-windowsoptionalfeature(?![A-Za-z0-9_-])/i],
  ["Install-WindowsFeature", /(?:^|[^A-Za-z0-9_-])(?:install|add)-windowsfeature(?![A-Za-z0-9_-])/i],
  ["-Verb RunAs", /(?:^|[^A-Za-z0-9_-])runas(?:user)?(?![A-Za-z0-9_-])/i],
  ["msiexec / instalador", /(?:^(?=[\s\S]*?(?:(?:^|[;|\r\n{(&])[ \t\u00a0]*|(?:^|[^A-Za-z0-9_-])(?:start-process|invoke-item|saps|start|ii)(?![A-Za-z0-9_-])(?:[^;|\r\n}`]|`(?:\r\n|[\s\S]))*?[ \t\u00a0(,=]|(?:^|[^A-Za-z0-9_-])cmd(?:\.exe)?(?![A-Za-z0-9_-])(?:[^;|\r\n}`]|`(?:\r\n|[\s\S]))*?[ \t\u00a0][/-][ck][ \t\u00a0]+)['"]?(?:[^ \t\u00a0;|'"\r\n]*[\\/])?msiexec(?:\.exe)?['"]?(?![A-Za-z0-9_-]))(?=[\s\S]*?[ \t\u00a0'"(,=][/-](?:i|x|f[poedcaumsv]*|a|p|j[um]?|update|uninstall|package)(?![A-Za-z0-9_-]))|^(?=[\s\S]*?(?:^|[^A-Za-z0-9_-])msiexec(?:\.exe)?(?![A-Za-z0-9_-]))(?=[\s\S]*?(?:(?:^|[^A-Za-z0-9_$.-])(?:start-process|invoke-item|invoke-expression|saps|start|ii|iex|explorer(?:\.exe)?)(?![A-Za-z0-9_-])|&|(?:^|[^A-Za-z0-9_-])cmd(?:\.exe)?(?![A-Za-z0-9_-])(?:[^;|\r\n}`]|`(?:\r\n|[\s\S]))*?[ \t\u00a0][/-][ck][ \t\u00a0]+))(?=[\s\S]*?[ \t\u00a0'"(,=][/-](?:i|x|f[poedcaumsv]*|a|p|j[um]?|update|uninstall|package)(?![A-Za-z0-9_-]))|(?:^|[;|\r\n{(&])[ \t\u00a0]*(?:(?:[^ \t\u00a0;|'"\r\n]*\.msi(?![A-Za-z0-9_.-])|'[^'\r\n]*\.msi'|"[^"\r\n]*\.msi")|(?:(?:[^ \t\u00a0;|'"\r\n]*[\\/])?[^ \t\u00a0;|'"\r\n\\/]*(?:setup|install)[^ \t\u00a0;|'"\r\n\\/]*\.exe(?![A-Za-z0-9_.-])|'(?:[^'\r\n]*[\\/])?[^'\r\n\\/]*(?:setup|install)[^'\r\n\\/]*\.exe'|"(?:[^"\r\n]*[\\/])?[^"\r\n\\/]*(?:setup|install)[^"\r\n\\/]*\.exe"))|^(?=[\s\S]*?(?:(?:^|[^A-Za-z0-9_$.-])(?:start-process|invoke-item|invoke-expression|saps|start|ii|iex|explorer(?:\.exe)?)(?![A-Za-z0-9_-])|&|(?:^|[^A-Za-z0-9_-])cmd(?:\.exe)?(?![A-Za-z0-9_-])(?:[^;|\r\n}`]|`(?:\r\n|[\s\S]))*?[ \t\u00a0][/-][ck][ \t\u00a0]+))(?=[\s\S]*?(?:(?:[^ \t\u00a0;|'"\r\n]*\.msi(?![A-Za-z0-9_.-])|'[^'\r\n]*\.msi'|"[^"\r\n]*\.msi")|(?:(?:[^ \t\u00a0;|'"\r\n]*[\\/])?[^ \t\u00a0;|'"\r\n\\/]*(?:setup|install)[^ \t\u00a0;|'"\r\n\\/]*\.exe(?![A-Za-z0-9_.-])|'(?:[^'\r\n]*[\\/])?[^'\r\n\\/]*(?:setup|install)[^'\r\n\\/]*\.exe'|"(?:[^"\r\n]*[\\/])?[^"\r\n\\/]*(?:setup|install)[^"\r\n\\/]*\.exe"))))/i],
];
// O nome da regra que o comando casa ("" se nenhuma) e se ele só roda como administrador.
function regraDeAdmin(comando) {
  const t = String(comando ?? ""), r = ADMIN.find(([, rx]) => rx.test(t));
  return r ? r[0] : "";
}
const precisaAdmin = comando => !!regraDeAdmin(comando);
// 16/11 (ajuste do hokage): o Windows recusou por falta de administrador? O agente põe a frase na PRIMEIRA linha da saída
// do resultado e, embaixo, o fim do que o Windows escreveu (antes, só a frase: o item antigo, com a saída igual à frase,
// continua valendo). O que fica embaixo da frase: a saída sem ela.
const primeiraLinha = s => { const t = String(s ?? ""), q = t.indexOf("\n"); return (q < 0 ? t : t.slice(0, q)).trim(); };
const recusaDeAdmin = saida => primeiraLinha(saida) === PRECISA_ADMIN;
function semAFrase(saida) {
  const t = String(saida ?? ""), q = t.indexOf("\n");
  return recusaDeAdmin(t) ? (q < 0 ? "" : t.slice(q + 1)) : t;
}

// ==== O sha256 (hex, UTF-8, sem espaços nas pontas) ===================================================================
const hex = b => Array.from(b, x => x.toString(16).padStart(2, "0")).join("");
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01,
  0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc,
  0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
  0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08,
  0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
const rot = (x, n) => (x >>> n) | (x << (32 - n));
// O SHA-256 em JS puro, para o navegador sem crypto.subtle (fora de https): o mesmo resultado, conferido no teste.
function sha256Puro(bytes) {
  const n = bytes.length, total = ((n + 9 + 63) >> 6) << 6;
  const m = new Uint8Array(total);
  m.set(bytes);
  m[n] = 0x80;
  const dv = new DataView(m.buffer), bits = n * 8;
  dv.setUint32(total - 8, Math.floor(bits / 0x100000000));
  dv.setUint32(total - 4, bits >>> 0);
  const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const W = new Uint32Array(64);
  for (let o = 0; o < total; o += 64) {
    for (let i = 0; i < 16; i++) W[i] = dv.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rot(W[i - 15], 7) ^ rot(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 = rot(W[i - 2], 17) ^ rot(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
      const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
  }
  const out = new Uint8Array(32), dvo = new DataView(out.buffer);
  for (let i = 0; i < 8; i++) dvo.setUint32(i * 4, H[i]);
  return out;
}
function cripto() {
  const g = typeof globalThis !== "undefined" ? globalThis : raiz;
  if (g.crypto && g.crypto.subtle) return g.crypto;
  if (typeof require === "function") { try { return require("crypto").webcrypto; } catch (e) { /* sem o módulo: o JS puro */ } }
  return null;
}
async function sha256(comando) {
  const dados = new TextEncoder().encode(String(comando ?? "").trim());
  const c = cripto();
  if (c && c.subtle) return hex(new Uint8Array(await c.subtle.digest("SHA-256", dados)));
  return hex(sha256Puro(dados));
}
// 18/12 (o ⚡ no balão): o mesmo sha256 (hex, UTF-8, sem espaços nas pontas), na hora, pelo JS puro: o balão se desenha
// sem esperar. Os ~200 últimos ficam guardados (o chat se refaz a cada volta).
const memoSha = new Map();
function shaHex(comando) {
  const k = String(comando ?? "").trim();
  if (memoSha.has(k)) return memoSha.get(k);
  const h = hex(sha256Puro(new TextEncoder().encode(k)));
  memoSha.set(k, h);
  if (memoSha.size > 200) memoSha.delete(memoSha.keys().next().value);
  return h;
}

// ==== Os PCs ==========================================================================================================
// Os PCs ligados agora: a lista de nomes, a lista {pc, ligado|online|visto_em} ou o objeto de PCs da página.
function pcsLigados(pcs, agoraMs) {
  const agora = agoraMs ?? Date.now(), out = [];
  for (const p of Array.isArray(pcs) ? pcs : Object.values(pcs || {})) {
    if (typeof p === "string") { if (p && !out.includes(p)) out.push(p); continue; }
    if (!p || !p.pc) continue;
    const lig = typeof p.ligado === "boolean" ? p.ligado : typeof p.online === "boolean" ? p.online : agora - ms(p.visto_em) < ONLINE_MS;
    if (lig && !out.includes(String(p.pc))) out.push(String(p.pc));
  }
  return out;
}
// O PC padrão: o da central, se ligado; senão, o primeiro ligado; sem nenhum, o da central (desligado).
function pcPadrao(pcCentral, ligados) {
  const l = ligados || [];
  return pcCentral && l.includes(pcCentral) ? pcCentral : l[0] || String(pcCentral || "");
}
// O nome curto do PC ("WIN"), ou o inteiro quando outro PC da lista encurta igual (revisão do PR #37: o PC do item
// "WIN-EAD6OD66GE8" ao lado do WIN-EAD6OD66GE7 ligado não podem aparecer os dois como "WIN" na folha).
function nomeSemIgual(x, nomes) {
  const s = String(x || ""), k = nomeCurto(s);
  return (nomes || []).some(y => String(y) !== s && nomeCurto(y) === k) ? s : k;
}
// Os nomes de todos os PCs (ligados ou não) da lista de nomes, da lista {pc} ou do objeto de PCs da página.
function nomesDe(pcs) {
  const out = [];
  for (const p of Array.isArray(pcs) ? pcs : Object.values(pcs || {})) {
    const n = typeof p === "string" ? p : p && p.pc ? String(p.pc) : "";
    if (n && !out.includes(n)) out.push(n);
  }
  return out;
}
// 14/11: o PC do item ("" sem): o "pc" que o maestro pôs no item ou, sem ele, o da sessão que perguntou
// (responder_para.pc; o "pc" do item no ciclo do maestro vira esse campo no quadro). O ⚡ abriu a folha no PC da central
// (o SEAZONE192) com um item do WIN, e o comando rodou no PC errado. O nome volta como está na lista de PCs conhecidos
// (sem diferença de maiúsculas, ou pelo nome curto, "WIN", quando só um PC tem esse nome curto); fora da lista, como veio.
function pcDoItem(it, conhecidos) {
  if (!it || typeof it !== "object") return "";
  const rp = it.responder_para && typeof it.responder_para === "object" ? it.responder_para : null;
  const bruto = [it.pc, rp && rp.pc].map(v => (typeof v === "string" ? v.trim().slice(0, 60) : "")).find(Boolean) || "";
  if (!bruto) return "";
  const nomes = nomesDe(conhecidos), b = bruto.toLowerCase();
  const igual = nomes.find(n => n.toLowerCase() === b);
  if (igual) return igual;
  const curtos = nomes.filter(n => nomeCurto(n).toLowerCase() === b);
  return curtos.length === 1 ? curtos[0] : bruto;
}

// ==== O pedido, a nota e o resultado ==================================================================================
// O pedido do "Rodar agora" (uma Promise: o sha256 é assíncrono no navegador).
async function pedidoRodar(chave, comando) {
  const c = String(comando ?? "").trim(), k = String(chave ?? "").trim();
  if (!k) throw new Error("Sem a chave do item do Para você");
  if (!c) throw new Error("Sem comando para rodar");
  return {acao: "rodar_comando", chave: k, sha: await sha256(c)};
}
// A frase do "✓ Rodei" ao maestro, a do Monitor: "Rodei o comando: …" numa linha, até 300 letras. "" quando uma das
// respostas prontas do item já diz que rodou ("Rodei o …", "Já rodei").
function notaRodei(comando, frases) {
  if ((frases || []).some(f => /^\s*(?:j[áa]\s+)?rodei\b/i.test(String(f)))) return "";
  const t = String(comando ?? "").replace(/\s+/g, " ").trim().replace(/[?.!…]+$/, "");
  return (t ? `Rodei o comando: ${t}` : "Rodei o comando").slice(0, NOTA_MAX);
}
// A resposta do pedido: o código de saída e o fim da saída. Aceita o JSON {"codigo", "saida"} ou o texto com o código
// na primeira linha ("Saída 0", "código de saída: 1", "exit code 2"); sem código, {codigo: null, saida: o texto}.
function lerResultado(resposta) {
  const t = String(resposta ?? "");
  if (/^\s*\{/.test(t)) {
    try {
      const j = JSON.parse(t);
      if (j && typeof j === "object") {
        const c = [j.codigo, j.code, j.exit].find(v => v !== undefined && v !== null && v !== "");
        return {codigo: Number.isFinite(Number(c)) ? Number(c) : null, saida: String(j.saida ?? j.output ?? j.texto ?? "")};
      }
    } catch (e) { /* não era JSON: lê como texto */ }
  }
  const quebra = t.indexOf("\n"), primeira = quebra < 0 ? t : t.slice(0, quebra);
  const m = /(?:c[óo]digo(?: de sa[íi]da)?|sa[íi]da|exit(?: code)?)\s*[:=]?\s*(-?\d+)\b/i.exec(primeira);
  if (m) return {codigo: Number(m[1]), saida: quebra < 0 ? "" : t.slice(quebra + 1)};
  return {codigo: null, saida: t};
}
// O "ver tudo" da saída de cada pedido: lembrado entre um desenho e outro.
const abertos = new Set();
function alternar(id) { const k = String(id); if (abertos.has(k)) abertos.delete(k); else abertos.add(k); return abertos.has(k); }
function fimDa(saida) {
  const linhas = saida.split("\n").slice(-LINHAS_CURTAS).join("\n");
  return linhas.length > LETRAS_CURTAS ? linhas.slice(-LETRAS_CURTAS) : linhas;
}
// O resultado no cartão: pedindo / rodando, o código de saída e o fim da saída ("ver tudo"), ou o erro.
// pedido = a linha do cel_pedir ({id, pc, estado, resposta, erro}); op.pc: o PC, se a linha não disser.
function htmlResultado(p, op) {
  if (!p || typeof p !== "object") return "";
  const onde = nomeCurto((op && op.pc) || p.pc) || "PC";
  if (EM_CURSO.includes(p.estado)) {
    return `<div class="rd-res anda" role="status"><i class="rd-roda" aria-hidden="true"></i>${p.estado === "novo" ? `Pedi ao ${esc(onde)}…` : `Rodando no ${esc(onde)}… (até 5 min)`}</div>`;
  }
  if (p.estado === "erro" || p.estado === "cancelado") {
    return `<div class="rd-res erro" role="status">⚠ Não rodou: ${esc(String(p.erro || "").trim() || "o PC não conseguiu")}</div>`;
  }
  if (p.estado !== "entregue") return "";
  const r = lerResultado(p.resposta), id = String(p.id || "");
  // 16/11: a recusa do Windows por falta de administrador: a frase (a 1ª linha) em destaque e, embaixo, o fim do que o
  // Windows escreveu, com o "ver tudo" de sempre; o item antigo (só a frase) fica sem o "(sem saída)"
  // (os céticos de 16/11: só com o código diferente de zero, como o agente escreve a recusa)
  const admin = r.codigo !== 0 && recusaDeAdmin(r.saida), saida = (admin ? semAFrase(r.saida) : r.saida).replace(/\s+$/, "");
  const ok = r.codigo === null || r.codigo === 0;
  const cab = r.codigo === null ? `✓ Rodou no ${esc(onde)}` : r.codigo === 0 ? `✓ Rodou no ${esc(onde)} · saída 0` : `⚠ Terminou com erro no ${esc(onde)} · saída ${r.codigo}`;
  const longa = saida.split("\n").length > LINHAS_CURTAS || saida.length > LETRAS_CURTAS;
  const tudo = abertos.has(id), mostra = !longa || tudo ? saida : fimDa(saida);
  return `<div class="rd-res ${ok ? "ok" : "erro"}" role="status"><div class="rd-res-t">${cab}</div>
    ${admin ? `<div class="rd-res-adm">${esc(PRECISA_ADMIN)}</div>` : ""}
    ${saida ? `<pre class="rd-saida">${longa && !tudo ? "…\n" : ""}${esc(mostra)}</pre>` : admin ? "" : `<div class="rd-sem">(sem saída)</div>`}
    ${longa && id ? `<button type="button" class="rd-tudo" data-rd-tudo="${esc(id)}" aria-expanded="${tudo}">${tudo ? "ver menos ▴" : "ver tudo ▾"}</button>` : ""}</div>`;
}

// ==== O HTML ==========================================================================================================
const jaRodou = it => ((it && it.respostas) || []).some(f => /^\s*(?:j[áa]\s+)?rodei\b/i.test(String(f)));
// O estado do ⚡ de um item com comando (o mesmo na caixa do Para você e no balão da central, 18/12): o PC alvo e o nome
// curto, o último pedido, o comando de administrador, o Rodar desligado, o motivo do botão apagado e o rótulo.
function estadoRodar(it, o, cmd) {
  const chave = String(it.chave || "");
  // o PC do item: o que a página já resolveu (op.pcItem, "" = sem PC), ou daqui, pelos nomes que ela mandou
  const ligados = pcsLigados(o.pcs, o.agora), nomes = [...nomesDe(o.pcs), ...nomesDe(o.conhecidos)];
  const pcItem = typeof o.pcItem === "string" ? o.pcItem.trim() : pcDoItem(it, nomes);
  const alvo = pcItem || pcPadrao(o.pcCentral, ligados), curto = nomeSemIgual(alvo, [...nomes, ...ligados]);
  const p0 = o.pedido && typeof o.pedido === "object" ? o.pedido : null;
  // revisão do PR #37: o Windows já recusou por falta de administrador (a frase na 1ª linha da saída; 16/11: com o fim da
  // saída embaixo): fica como o comando da lista, só no PC (o "Rodar de novo" daria o mesmo erro), e o ✓ Rodei volta para
  // quem rodou lá como administrador
  // (os céticos de 16/11: só com o código diferente de zero, como o agente: um comando que escreveu a frase e saiu com 0 não é
  // a recusa)
  const pediuAdmin = !!p0 && p0.estado === "entregue" && lerResultado(p0.resposta).codigo !== 0 && recusaDeAdmin(lerResultado(p0.resposta).saida);
  const admin = rodavel(it) && (precisaAdmin(cmd) || pediuAdmin);
  const desligado = rodavel(it) && !admin && o.desligado ? String(o.desligado) : "";
  const andando = !!(p0 && EM_CURSO.includes(p0.estado));
  // o PC do item fora do Rodar, com outro PC que roda: o botão abre a folha, que diz por quê e deixa escolher outro
  const itemFora = !!pcItem && !ligados.includes(pcItem) && ligados.length > 0;
  const motivo = o.bloqueio ? String(o.bloqueio)
    : !chave ? "Sem a chave do item"
    : cortadoDoItem(it) ? "Comando grande demais: copie e cole"
    : !alvo ? "Nenhum PC ligado"
    : !ligados.includes(alvo) && !itemFora ? `${curto} desligado` : "";
  const feito = !!p0 && p0.estado === "entregue";
  const ligadoAgora = Array.isArray(o.online) && o.online.map(String).includes(pcItem);
  // o PC do item desligado: "(desligado)" no lugar do "de novo", e o botão numa linha só dele (o ✓ Rodei desce: os dois
  // não cabem lado a lado a 390 px)
  // (revisão do PR #37: sem o online, o index.html de antes não disse se ele está ligado: sem o "(desligado)")
  const desl = itemFora && Array.isArray(o.online) && !ligadoAgora;
  const rotulo = `⚡ Rodar ${feito && !desl ? "de novo " : ""}no ${esc(curto)}${desl ? " (desligado)" : ""}`;
  return {alvo, curto, p0, pediuAdmin, admin, desligado, andando, motivo, feito, desl, rotulo};
}

// ==== 18/12 (CONTRATO-raio-no-chat, seção D): o ⚡ no balão da central ===============================================
// O Arthur, 18/12 06h35: «Nas próximas coloca na própria mensagem do chat.». A caixa de código do balão do Claude da
// central (o ```acao, ou o de PowerShell sem etiqueta: o Markdown.comAcoes) ganha o ⚡ só quando um item rodável do Para
// você DAQUELA central tem o MESMO sha256 do comando. O toque abre a folha de sempre (htmlConfirmar) com a chave do item, e
// o pedido é o rodar_comando {chave, sha} do item: nada do texto do balão vai ao PC.
// O item do bloco: bloco = {comando, acao: {id, comando} | null}; itens = os do Para você da central (com a chave). O
// ```acao acha primeiro pelo id que o acoes_chat.py publica (o "id" do bloco, ou "chat-" + sha256(comando)[:10]): o item
// sem o comando (a senha ou a chave ficam no PC) volta como {segredo: true}, para o cadeado. Senão, o item rodável (o
// PowerShell, sem as letras invisíveis, sem segredo) com o mesmo sha256. {it, segredo} ou null.
// 18/12 (passo A da conferência do passo 2): o item com senha que a Konoha publica de um ```acao (o acoes_chat.montar_item:
// origem "chat-acao", sem o "comando", o texto «🔧 Ação sua, no <PC>: <título>» e «🔒 Comando com senha ou chave…») leva o
// id da fala e da posição ("chat-" + sha256("<uuid da linha>:<n>")[:10], o acoes_chat.id_do_bloco), e o balão não tem esse
// uuid (a linha do celular é a do message.id, e o painel não publica o "fala" nem o "pc" do item sem comando). O balão acha
// o item pelo que os dois têm: o PC e o título do bloco no texto do item (o título padrão quando o bloco não tem um ou tem
// segredo nele, como lá) e a hora da fala (o "criado", em segundos, de 1 s antes a 60 s depois da hora do balão: as linhas
// do mesmo message.id). Disso só sai o cadeado, nunca o ⚡; e nada do texto do balão vai ao PC.
const TITULO_ACAO_PADRAO = "Comando pedido pela central";   // o acoes_chat.TITULO_PADRAO (o ACAO_TITULO_PADRAO do markdown.js)
const SEGREDO_ACAO = "🔒 Comando com senha ou chave: copie e rode no PC";   // o acoes_chat.SEGREDO_TEXTO
// 18/12 (cético 3): a janela vai de 1 s antes da hora do balão (o "t", a do 1º bloco do message.id) a 60 s depois da do
// último bloco que o conversa.py juntou nele (o "tf", no agente com o conversa.py de 18/12; sem ele, o "t"): o bloco do ```acao
// que chega minutos depois do 1º texto da mesma mensagem (pensamento no meio) também casa. E o caminho é só para o bloco
// sem par: dois ```acao da mesma fala ao mesmo PC com o mesmo texto de item (o mesmo título, ou os dois no título padrão)
// não sabem qual item é de qual, e o «Get-Date» ganhava o 🔒 do «-Password» ao lado; aí fica o «⚡ aparece quando…».
const FALA_ANTES_S = 1, FALA_DEPOIS_S = 60;
const umaLinha = s => String(s ?? "").split(/\s+/).filter(Boolean).join(" ");   // o painel.curto (sem o corte)
const segFala = x => typeof x === "number" && Number.isFinite(x) && x > 0 ? x : 0;
function textoDoItemComSegredo(acao) {
  if (!acao || typeof acao !== "object" || !acao.pc) return "";
  const tit = umaLinha(acao.titulo);
  return umaLinha(`🔧 Ação sua, no ${acao.pc}: ${tit && !temSegredo(tit) ? tit : TITULO_ACAO_PADRAO}\n${SEGREDO_ACAO}`);
}
function itemComSegredoDaFala(acao, lista, fala) {
  const t = segFala(fala && fala.t), fim = Math.max(t, segFala(fala && fala.tf));
  const esperado = textoDoItemComSegredo(acao);
  if (!t || !esperado) return null;
  const blocos = fala && Array.isArray(fala.blocos) ? fala.blocos : [];
  if (blocos.filter(b => b && typeof b === "object" && textoDoItemComSegredo(b.acao) === esperado).length > 1) return null;
  return lista.find(it => it.origem === ORIGEM_CHAT && !comandoDoItem(it) && typeof it.criado === "number"
    && it.criado >= t - FALA_ANTES_S && it.criado <= fim + FALA_DEPOIS_S
    && [it.inteiro, it.texto].some(x => umaLinha(x) === esperado)) || null;
}
// fala: {t, tf, blocos} (a hora da linha do balão e a do último bloco dela, em segundos, e os blocos da fala), para achar
// o item com senha da Konoha (itemComSegredoDaFala).
function itemDoBloco(bloco, itens, fala) {
  const b = bloco && typeof bloco === "object" ? bloco : {}, cmd = String(b.comando ?? "").trim();
  if (!cmd || cmd.length > COMANDO_MAX) return null;
  const sha = shaHex(cmd), lista = (Array.isArray(itens) ? itens : []).filter(it => it && typeof it === "object" && !it.slack && !it.pessoal);
  if (b.acao && typeof b.acao === "object") {
    const id = String(b.acao.id || "") || "chat-" + sha.slice(0, 10);
    const porId = lista.find(it => String(it.id ?? "") === id);
    if (porId && (porId.segredo === true || !comandoDoItem(porId))) return {it: porId, segredo: true};
  }
  const it = lista.find(x => x.segredo !== true && rodavel(x) && !cortadoDoItem(x) && shaHex(comandoDoItem(x)) === sha);
  if (it) return {it, segredo: false};
  // 18/12: o item do mesmo comando que passou das 24 h da fala (vencido): o balão diz por que não tem ⚡
  const velho = lista.find(x => x.segredo !== true && vencido(x) && rodavelSemIdade(x) && !cortadoDoItem(x) && shaHex(comandoDoItem(x)) === sha);
  if (velho) return {it: velho, segredo: false, vencido: true};
  // 18/12: o item com senha da Konoha, pela fala (o cadeado, nunca «⚡ aparece quando…»)
  const daFala = b.acao && typeof b.acao === "object" ? itemComSegredoDaFala(b.acao, lista, fala) : null;
  return daFala ? {it: daFala, segredo: true} : null;
}
// O que o balão mostra com o item achado: {bt: o botão ao lado do Copiar, pe: a linha e o resultado embaixo do código}.
// op: o mesmo da htmlCaixa (pcCentral = o PC do quadro do item, pcs, online, conhecidos, pcItem, pedido, bloqueio,
// desligado). O comando de administrador: a frase, sem ⚡; o Rodar desligado nos PCs: o porquê; o item com senha: o
// cadeado. O resultado (✓ Rodou · saída N) e o "Rodar de novo" como no Para você.
const SEM_ITEM = "⚡ aparece quando a Ação sua chegar ao Para você";
function htmlBalao(it, op) {
  const o = op || {};
  if (!it || it.slack || it.pessoal) return {bt: "", pe: ""};
  const cmd = comandoDoItem(it);
  if (it.segredo === true || !cmd) return {bt: "", pe: `<p class="rd-bal-pq rd-bal-seg">🔒 Comando com senha ou chave: copie e rode no PC</p>`};
  if (vencido(it, o.agora)) return {bt: "", pe: `<p class="rd-bal-pq">⏱ ${esc(VENCIDO)}</p>`};   // 18/12
  if (!rodavel(it)) return {bt: "", pe: ""};
  const chave = String(it.chave || ""), e = estadoRodar(it, o, cmd), p = e.p0;
  const res = p ? htmlResultado(p, {pc: p.pc || e.alvo}) : "";
  if (e.admin) return {bt: "", pe: `<p class="rd-bal-pq rd-bal-adm">📋 ${esc(PRECISA_ADMIN)}</p>${res}`};
  if (e.desligado) return {bt: "", pe: `<p class="rd-bal-pq" data-rd-porque><span aria-hidden="true">⚡</span> ${esc(e.desligado.replace(/[.\s]+$/, ""))}.</p>${res}`};
  const bt = `<button type="button" class="rd-bal" data-rd-rodar="${esc(chave)}" data-rd-alvo="${esc(e.alvo)}"${e.motivo || e.andando ? " disabled" : ""}`
    + ` aria-label="${e.motivo ? esc(e.motivo) : `${e.rotulo}: abre a confirmação`}">${e.motivo ? esc(e.motivo) : e.rotulo}</button>`;
  return {bt, pe: res};
}
// A caixa do comando no item do Para você ("" sem comando, no item do Slack e no de sessão pessoal).
// op: {pcCentral, pcs (os PCs que podem rodar: os da página ou a lista), agora, pedido (a linha do cel_pedir do último
// Rodar deste item), bloqueio (o motivo de o botão ficar apagado agora, ex.: sem internet), desligado (o "motivo" do
// sinal do agente, hoje.painel.rodar: sem nenhum PC com o Rodar ligado, a caixa fica só com o Copiar e o ✓ Rodei, e
// esta linha diz por quê; corretor de 12/11: o botão que só daria erro não aparece), rodei: false (sem o ✓ Rodei),
// conhecidos (14/11: os nomes de todos os PCs, ligados ou não, para achar o PC do item), pcItem (o PC do item que a
// página já resolveu: vale mais que o daqui; "" = o item fica sem PC) e online (os PCs ligados agora, rodando ou não
// pelo celular)}.
// 14/11: o item com PC (pcDoItem) leva o ⚡, e o "Rodar de novo", para o PC dele, nunca para outro sozinho. Com o PC do
// item fora (e outro PC que roda), o botão continua, com "(desligado)" quando ele está desligado: a folha diz por quê e
// deixa escolher outro PC, com o aviso. O comando que só roda como administrador (precisaAdmin) fica com o Copiar e a
// frase PRECISA_ADMIN no lugar do ⚡.
function htmlCaixa(it, op) {
  const o = op || {};
  if (!it || it.slack || it.pessoal) return "";
  const chave = String(it.chave || "");
  const rodeiB = () => (o.rodei === false || jaRodou(it) ? "" : `<button type="button" class="rd-b" data-rd-rodei="${esc(chave)}">✓ Rodei</button>`);
  if (it.segredo === true) {   // o comando tem senha ou chave: ele não vem; só a frase e o ✓ Rodei de quem rodou no PC
    if (!comandoDoItem(it)) return "";   // sem o bloco no texto, não era um comando (o texto do agente já diz o resto)
    const r = rodeiB();
    return `<div class="rd-caixa segredo" data-rd-item="${esc(chave)}">
  <div class="rd-tit">🔒 Comando com senha ou chave</div><p class="rd-pq">${esc(COM_SEGREDO)}.</p>
  ${r ? `<div class="rd-acoes">${r}</div>` : ""}
</div>`;
  }
  const cmd = comandoDoItem(it);
  if (!cmd) return "";
  const {alvo, p0, pediuAdmin, admin, desligado, andando, motivo, feito, desl, rotulo} = estadoRodar(it, o, cmd);
  const onde = ondeColar(it);
  if (admin) {   // 14/11: só como administrador: o Copiar, a frase no lugar do ⚡ e o ✓ Rodei de quem rodou no PC
    const rodei1 = p0 && p0.estado === "entregue" && !pediuAdmin ? "" : rodeiB();
    return `<div class="rd-caixa admin" data-rd-item="${esc(chave)}">
  <div class="rd-tit">📋 PowerShell como administrador: copie e cole</div>
  <div class="rd-cod"><div class="rd-cod-bar"><span>PowerShell (administrador)</span><button type="button" class="rd-copiar" data-rd-copiar="${esc(chave)}" aria-label="Copiar o comando">Copiar</button></div><pre class="rd-pre"><code>${verBidi(esc(cmd))}</code></pre></div>
  <div class="rd-acoes rd-acoes-admin"><button type="button" class="rd-b ouro rd-admin" data-rd-admin="${esc(chave)}" disabled>${esc(PRECISA_ADMIN)}</button>${rodei1}</div>${p0 ? htmlResultado(p0, {pc: p0.pc || alvo}) : ""}
</div>`;
  }
  if (!rodavel(it) || desligado) {   // ```bash, ```json… ou o Rodar desligado: o Copiar e o ✓ Rodei de quem rodou à mão
    const rodei1 = p0 && p0.estado === "entregue" ? "" : rodeiB();
    return `<div class="rd-caixa" data-rd-item="${esc(chave)}">
  <div class="rd-tit">📋 ${esc(onde)}: copie e cole</div>
  <div class="rd-cod"><div class="rd-cod-bar"><span>${esc(onde)}</span><button type="button" class="rd-copiar" data-rd-copiar="${esc(chave)}" aria-label="Copiar o comando">Copiar</button></div><pre class="rd-pre"><code>${verBidi(esc(cmd))}</code></pre></div>
  ${rodei1 ? `<div class="rd-acoes">${rodei1}</div>` : ""}${desligado ? `<p class="rd-pq" data-rd-porque><span aria-hidden="true">⚡</span> ${esc(desligado.replace(/[.\s]+$/, ""))}.</p>` : ""}${vencido(it, o.agora) ? `<p class="rd-pq" data-rd-porque>⏱ ${esc(VENCIDO)}.</p>` : ""}${(desligado || vencido(it, o.agora)) && p0 ? htmlResultado(p0, {pc: p0.pc || alvo}) : ""}
</div>`;
  }
  const p = p0;
  const rodar = `<button type="button" class="rd-b ouro${desl ? " rd-cheio" : ""}" data-rd-rodar="${esc(chave)}" data-rd-alvo="${esc(alvo)}"${motivo || andando ? " disabled" : ""}>${motivo ? esc(motivo) : rotulo}</button>`;
  const rodei = o.rodei === false || jaRodou(it) || feito ? "" : `<button type="button" class="rd-b" data-rd-rodei="${esc(chave)}">✓ Rodei</button>`;
  return `<div class="rd-caixa" data-rd-item="${esc(chave)}">
  <div class="rd-tit">⚡ Rodar no PC: copie e cole no PowerShell</div>
  <div class="rd-cod"><div class="rd-cod-bar"><span>PowerShell</span><button type="button" class="rd-copiar" data-rd-copiar="${esc(chave)}" aria-label="Copiar o comando">Copiar</button></div><pre class="rd-pre"><code>${verBidi(esc(cmd))}</code></pre></div>
  <div class="rd-acoes${desl ? " rd-acoes-quebra" : ""}">${rodar}${rodei}</div>${p ? htmlResultado(p, {pc: p.pc || alvo}) : ""}
</div>`;
}

// A folha de confirmação: o comando inteiro, o PC (com a troca para outro PC ligado), "Rodar agora" e "Cancelar". O
// toque fora da folha também cancela. Só o "Rodar agora" com um PC ligado escolhido manda.
// op: {mudou: true} quando o comando do item mudou com a folha aberta (a folha mostra o novo, avisa e trava o "Rodar
// agora" por um instante: o toque que já vinha não roda o que a pessoa não viu); pcItem (14/11: o PC do item, pcDoItem):
// fica sempre entre os PCs da folha e, fora do Rodar, a folha diz por quê ("desligado", ou semRodar: o motivo de ele não
// rodar pelo celular estando ligado); com outro PC escolhido, o aviso de que o item é de lá. O comando que só roda como
// administrador não roda: o "Rodar agora" fica apagado, com a frase.
function htmlConfirmar(comando, pc, pcsLigadosLista, op) {
  const o = op || {};
  const cmd = String(comando ?? "").trim(), lig = (pcsLigadosLista || []).map(String).filter(Boolean);
  const escolhido = String(pc || ""), mudou = !!o.mudou, pcItem = String(o.pcItem || "").trim();
  const admin = !!cmd && precisaAdmin(cmd), semRodar = String(o.semRodar || "").trim().replace(/[.\s]+$/, "");
  const ok = !!cmd && !!escolhido && lig.includes(escolhido) && !o.travado && !admin;
  const opcoes = [...lig];
  if (escolhido && !opcoes.includes(escolhido)) opcoes.unshift(escolhido);
  if (pcItem && !opcoes.includes(pcItem)) opcoes.unshift(pcItem);   // o PC do item sempre à vista, mesmo fora
  const nome = x => nomeSemIgual(x, opcoes);   // revisão do PR #37: o nome inteiro quando dois encurtam igual
  const chips = opcoes.map(x => {
    const on = x === escolhido, liga = lig.includes(x), fora = x === pcItem && semRodar ? " (não roda agora)" : " (desligado)";
    return `<button type="button" role="radio" aria-checked="${on}" class="rd-pc${on ? " on" : ""}" data-rd-pc="${esc(x)}"${liga ? "" : " disabled"} title="${esc(x)}">${on ? "● " : ""}${esc(nome(x))}${liga ? "" : fora}</button>`;
  }).join("");
  const c = x => esc(nome(x) || "PC");
  const avisos = [];
  if (!cmd) avisos.push("Sem comando para rodar.");
  else if (admin) avisos.push(`${esc(PRECISA_ADMIN)}: copie o comando e cole no PowerShell aberto como administrador.`);
  else if (pcItem && escolhido === pcItem && !lig.includes(pcItem)) {
    avisos.push(semRodar ? `O ${c(pcItem)}, o PC deste item, não roda pelo celular agora: ${esc(semRodar)}.`
      : `O ${c(pcItem)}, o PC deste item, está desligado agora: rode quando ele ligar${lig.length ? " (ou escolha outro PC, se o comando servir nele)" : ", ou copie o comando e cole no PowerShell dele"}.`);
  } else if (!lig.length) avisos.push("Nenhum PC ligado agora: copie o comando e cole no PowerShell.");
  else if (!lig.includes(escolhido)) avisos.push(`O ${c(escolhido)} está desligado: escolha um PC ligado.`);
  else if (pcItem && escolhido !== pcItem) avisos.push(`⚠ Este item é do ${c(pcItem)}: no ${c(escolhido)}, o comando pode dar erro.`);
  if (cmd && mudou) avisos.push("⚠ O comando mudou no PC: confira de novo o que está acima antes de rodar.");
  const aviso = avisos.join("<br>");
  return `<div class="rd-fundo" data-rd-fundo>
  <div class="rd-folha" role="dialog" aria-modal="true" aria-labelledby="rd-f-t" data-rd-folha>
    <div class="rd-pega" aria-hidden="true"></div>
    <h4 class="rd-f-t" id="rd-f-t">⚡ Rodar no ${esc(nome(escolhido) || "PC")}</h4>
    <p class="rd-frase">O PC roda isto agora, escondido, e devolve a saída.</p>
    <pre class="rd-f-cmd"><code>${verBidi(esc(cmd))}</code></pre>
    ${opcoes.length ? `<div class="rd-f-rot" id="rd-f-pcs">Em qual PC</div><div class="rd-pcs" role="radiogroup" aria-labelledby="rd-f-pcs">${chips}</div>` : ""}
    ${aviso ? `<div class="rd-aviso" role="alert">${aviso}</div>` : ""}
    <div class="rd-f-acoes"><button type="button" class="rd-b" data-rd-cancelar>Cancelar</button><button type="button" class="rd-b ouro" data-rd-confirmar="${esc(escolhido)}"${ok ? "" : " disabled"}>Rodar agora</button></div>
  </div>
</div>`;
}

// O que um toque pede: {acao: "copiar"|"rodar"|"rodei", chave, pc?}, {acao: "pc"|"confirmar", pc}, {acao: "cancelar"}
// ou {acao: "tudo", id} (a página chama alternar(id) e redesenha). O toque dentro da folha, fora dos botões: null.
function acaoDe(el) {
  const n = el && el.closest ? el.closest("[data-rd-copiar],[data-rd-rodar],[data-rd-rodei],[data-rd-pc],[data-rd-confirmar],[data-rd-cancelar],[data-rd-tudo],[data-rd-folha],[data-rd-fundo]") : null;
  const d = n && n.dataset;
  if (!d || n.disabled) return null;
  if (d.rdCopiar !== undefined) return {acao: "copiar", chave: d.rdCopiar};
  if (d.rdRodar !== undefined) return {acao: "rodar", chave: d.rdRodar, pc: d.rdAlvo || ""};
  if (d.rdRodei !== undefined) return {acao: "rodei", chave: d.rdRodei};
  if (d.rdPc !== undefined) return {acao: "pc", pc: d.rdPc};
  if (d.rdConfirmar !== undefined) return {acao: "confirmar", pc: d.rdConfirmar};
  if (d.rdCancelar !== undefined || d.rdFundo !== undefined) return {acao: "cancelar"};
  if (d.rdTudo !== undefined) return {acao: "tudo", id: d.rdTudo};
  return null;   // dentro da folha, fora dos botões
}

const CSS = `
.rd-caixa{margin-top:10px;padding:10px;border-radius:14px;background:rgba(0,0,0,.22);border:1px solid rgba(226,184,74,.38);min-width:0}
.rd-tit{font-size:13.5px;font-weight:650;color:var(--gold-2,#F6D77E)}
.rd-cod{margin-top:8px;border-radius:10px;overflow:hidden;border:1px solid var(--stroke);background:rgba(0,0,0,.35)}
.rd-cod-bar{display:flex;align-items:center;justify-content:space-between;padding-left:12px;border-bottom:1px solid var(--stroke);font-size:12px;color:var(--muted)}
.rd-copiar{min-height:44px;min-width:76px;padding:0 14px;color:var(--gold-2,#F6D77E);font-size:14px;font-weight:650}
.rd-pre{margin:0;max-height:180px;overflow:auto;padding:10px 12px;font:13px/1.45 ui-monospace,Menlo,Consolas,monospace;color:var(--ink);white-space:pre-wrap;overflow-wrap:anywhere}
.rd-acoes{display:flex;gap:8px;margin-top:8px}
.rd-pq{margin:8px 0 0;font-size:12.5px;line-height:1.4;color:var(--muted)}
.rd-caixa.segredo .rd-pq{margin-top:4px}
.rd-b{flex:1 1 auto;min-height:44px;padding:0 14px;border-radius:12px;background:var(--glass-2);border:1px solid var(--stroke);color:var(--ink);font-size:15px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rd-b.ouro{background:var(--gold);border-color:var(--gold);color:var(--navy)}
.rd-b[disabled]{opacity:.5}
.rd-b.ouro[disabled]{background:var(--glass-2);border-color:var(--stroke);color:var(--muted);opacity:1}
.rd-acoes-admin,.rd-acoes-quebra{flex-wrap:wrap}
.rd-b.rd-cheio{flex:1 1 100%}
.rd-b.rd-admin{flex:1 1 100%;white-space:normal;line-height:1.25;padding:6px 12px;text-overflow:clip}
.rd-res{margin-top:8px;padding:9px 11px;border-radius:12px;font-size:13.5px;background:var(--glass);border:1px solid var(--stroke);color:var(--muted)}
.rd-res.anda{display:flex;align-items:center;gap:8px}
.rd-res.ok{background:rgba(72,214,128,.07);border-color:rgba(72,214,128,.25)}
.rd-res.ok .rd-res-t{color:#86E8AE;font-weight:650}
.rd-res.erro{background:rgba(255,90,79,.09);border-color:rgba(255,90,79,.32);color:#FFA49C}
.rd-res.erro .rd-res-t{font-weight:650}
.rd-res-adm{margin-top:4px;font-weight:650;color:var(--gold-2,#F6D77E)}
.rd-saida{margin:6px 0 0;max-height:46vh;overflow:auto;padding:8px 10px;border-radius:8px;background:rgba(0,0,0,.3);font:12.5px/1.4 ui-monospace,Menlo,Consolas,monospace;color:var(--ink);white-space:pre-wrap;overflow-wrap:anywhere}
.rd-sem{margin-top:4px;font-size:12.5px;color:var(--muted)}
.rd-tudo{display:block;min-height:44px;padding:0 2px;color:var(--gold-2,#F6D77E);font-size:14px;font-weight:650}
.rd-roda{display:inline-block;flex:none;width:14px;height:14px;border-radius:50%;border:2px solid rgba(255,255,255,.18);border-top-color:var(--gold);animation:rd-gira .9s linear infinite}
@keyframes rd-gira{to{transform:rotate(360deg)}}
.rd-fundo{position:fixed;inset:0;z-index:9;background:rgba(0,0,0,.55);display:flex;align-items:flex-end}
.rd-folha{width:100%;max-height:88vh;overflow:auto;background:#10264F;border-radius:18px 18px 0 0;border-top:1px solid var(--stroke);padding:8px 16px calc(var(--bottom,0px) + 14px);color:var(--ink)}
.rd-pega{width:38px;height:5px;border-radius:999px;background:var(--stroke-2,rgba(255,255,255,.18));margin:2px auto 10px}
.rd-f-t{margin:0;font-size:18px;font-weight:700}
.rd-frase{margin:4px 0 10px;font-size:14px;color:var(--muted)}
.rd-f-cmd{margin:0;padding:10px 12px;border-radius:10px;background:rgba(0,0,0,.35);border:1px solid var(--stroke);font:13.5px/1.45 ui-monospace,Menlo,Consolas,monospace;color:var(--ink);white-space:pre-wrap;overflow-wrap:anywhere}
.rd-f-rot{margin:12px 0 6px;font-size:12.5px;font-weight:650;color:var(--muted)}
.rd-pcs{display:flex;gap:8px;flex-wrap:wrap}
.rd-pc{min-height:44px;padding:0 16px;border-radius:999px;background:var(--glass);border:1px solid var(--stroke);color:var(--muted);font-size:15px;font-weight:650}
.rd-pc.on{background:rgba(226,184,74,.16);border-color:rgba(226,184,74,.55);color:var(--gold-2,#F6D77E)}
.rd-pc[disabled]{opacity:.5}
.rd-aviso{margin-top:10px;padding:8px 11px;border-radius:10px;background:rgba(255,90,79,.1);border:1px solid rgba(255,90,79,.3);color:#FFA49C;font-size:13.5px}
.rd-f-acoes{display:flex;gap:8px;margin-top:14px}
@media (prefers-reduced-motion:reduce){.rd-roda{animation:none}}
.rd-bal{flex:0 1 auto;min-width:0;min-height:32px;padding:0 11px;border-radius:999px;background:var(--gold);border:1px solid var(--gold);color:var(--navy);font-size:12.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rd-bal[disabled]{background:var(--glass-2);border-color:var(--stroke);color:var(--muted)}
.rd-bal-pq{margin:0;padding:7px 10px 8px;border-top:1px solid var(--md-linha,var(--stroke));font-size:12px;line-height:1.35;color:var(--md-suave,var(--muted))}
.rd-bal-pq.rd-bal-adm{color:var(--gold-2,#F6D77E);font-weight:650}
.md-codigo .rd-res{margin:0 8px 8px}
`;

const Rodar = {COMANDO_MAX, RODAVEIS, COM_SEGREDO, comandoDe, comandoDoItem, linguagemDe, linguagemDoItem, rodavel, ondeColar, cortado, sha256, sha256Puro, pcsLigados, pcPadrao, pedidoRodar,
  notaRodei, lerResultado, htmlCaixa, htmlConfirmar, htmlResultado, alternar, acaoDe, CSS,
  PRECISA_ADMIN, ADMIN, regraDeAdmin, precisaAdmin, nomesDe, pcDoItem, BIDI, nomeSemIgual,   // 14/11
  recusaDeAdmin, semAFrase, ESPACOS_RAROS,   // 16/11
  shaHex, itemDoBloco, htmlBalao, SEM_ITEM,   // 18/12: o ⚡ no balão da central
  vencido, VENCIDO, ORIGEM_CHAT, VALIDADE_CHAT_MS, temSegredo, porqueSemRaio, FRASE_SEM_RAIO,   // 18/12: o cético 2
  segredoDoAgente, segredosLocal, TIPOS_SEGREDO,   // 18/12: a régua do agente (o 🔒 no balão)
  itemComSegredoDaFala, TITULO_ACAO_PADRAO, SEGREDO_ACAO};   // 18/12: o item com senha da Konoha, pela fala
if (typeof module !== "undefined" && module.exports) module.exports = Rodar;
else raiz.Rodar = Rodar;
})(typeof window !== "undefined" ? window : globalThis);
