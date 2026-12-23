// Seaninho no celular: os bastidores do chat do Hokage (23/12/2026, a v67). O que não é para o Arthur ver sai do chat, e a
// fileira de ferramentas sem fala fica pequena e fechada («bastidores · N»), aberta com um toque. Pedido dele (23/12, 09h23):
// «Organize para eu não ver essas mensagens. Quero que apareça no chat só o que realmente for para eu ver.»; ajuste das
// 09h3x: «Gosto de ver os outros ninjas falando. Parece vivo o chat. Mas tem algumas coisas que vc pode avaliar de não
// aparece.» A regra é uma só, a do celular/bastidores.json, a mesma cópia byte a byte do konoha-local/bastidores.json (o
// central.py a lê no Konoha). As listas de baixo são as dela, conferidas pelo test_bastidores.cjs (a página não lê o JSON:
// a casca precisa de tudo sem rede). Sem tela: o chat.js filtra a conversa (conversaDe) e pula o pedido de teste (montar),
// e o index.html desenha a fileira (linha).
(function (raiz) {
"use strict";

// ---- as listas do bastidores.json (versão 3) ---------------------------------------------------------------------------
const REGRA = {
  versao: 3,
  // o recado some, e o turno da central que responde a ele também, até a próxima entrada na conversa
  turno: ["[Passagem da central", "Você é o Hokage, a central do WIN (Konoha), numa conversa NOVA"],
  // o TESTE de uma ninja só abre o turno com o marcador que ele sempre traz e quando a mensagem é inteira o TESTE (um
  // parágrafo só): a fala dele «Teste da ninja…», ou a que cola o TESTE e pergunta depois de uma linha em branco, fica
  teste: {comeca_com: "TESTE da ninja", contem: "(não é do Arthur", nas_primeiras: 200, uma_linha: true},
  // dentro de um turno escondido, isto nunca some (a revisão da central, 23/12: o C1b)
  nunca_no_turno: {contem: ["> **Arthur", "```vivo", "```acao"],
                   termina_com: ["(responda a este quadro no Monitor ou no celular)"],
                   // o fim que pede o Manda?: a mesma regra do RE_FIM do manda.js («**Manda?**», «manda?»)
                   manda: "(?:^|[\\s>(:—–-])(?:\\*\\*|__|\\*|_)?manda\\?(?:\\*\\*|__|\\*|_)?\\s*$",
                   anexos: ["imagens", "pdfs", "fotos", "docs", "enquete", "arquivos"]},
  // só o recado some; a resposta da central a ele fica (os dois últimos: os textos reais do retomador, a rodada 2)
  esconder: ["[Resumo das rotinas", "continuar (retomador automático", "Orquestra (retomador", "🎼 Orquestra (retomador",
             "[Retomador ·"],
  // o comando de barra do laço da central, exatamente assim: o balão dele some. Todo comando é uma entrada (fecha o turno);
  // o que não é o /orquestra exato (com argumentos, o /mcp, uma skill) fica (a rodada 2)
  comandos: ["/orquestra"],
  fala_da_central_igual: ["No response requested."],
};
const MAX_NOMES = 6;   // os nomes da fileira aberta (o FERRAMENTAS_NOMES do conversa.py)

// ---- a comparação: o começo do texto, sem diferença de maiúscula, sem o <pasted_content> e os espaços do começo -------
const COLADO = /<\/?pasted_content[^>]*>/g, ESPACO = /^[ \t\r\n]+/;
// (o cético da rodada 2) a marca da colagem vira quebra de linha: a pergunta colada logo depois do TESTE quebra a linha dele
const normal = t => String(t ?? "").replace(COLADO, "\n").replace(ESPACO, "").toLowerCase();
const TURNO = REGRA.turno.map(p => p.toLowerCase()), ESCONDER = REGRA.esconder.map(p => p.toLowerCase());
const TESTE_INI = REGRA.teste.comeca_com.toLowerCase(), TESTE_MARCA = REGRA.teste.contem.toLowerCase();
const COMANDOS = REGRA.comandos.map(c => c.toLowerCase().replace(/^\//, ""));
const MANDA = new RegExp(REGRA.nunca_no_turno.manda, "i");
const QUEBRA = /[\r\n]/;
// o que a página desenha numa fala do Claude sem texto (o desenharLinha devolve "" sem eles)
const DESENHA = ["enquete", "fotos", "docs"];

// "turno", "esconder" ou "" (o que fica), para o texto de um recado ou de uma fala
function qual(texto) {
  const n = normal(texto);
  if (!n) return "";
  if (TURNO.some(p => n.startsWith(p))) return "turno";
  if (testeInteiro(n)) return "turno";   // o C2
  return ESCONDER.some(p => n.startsWith(p)) ? "esconder" : "";
}
// o TESTE de uma ninja (n já normal): o marcador nas primeiras letras, e a mensagem é inteira o TESTE, UMA LINHA só (sem
// os espaços do fim, nenhuma quebra). A rodada 2 e o cético dela: ele cola o TESTE e pergunta depois de um Enter; a fala
// dele fica (engolir fala real é alto). Os TESTEs reais têm zero quebras
function testeInteiro(n) {
  const t = REGRA.teste;
  if (!n.startsWith(TESTE_INI) || !n.slice(0, t.nas_primeiras).includes(TESTE_MARCA)) return false;
  return !(t.uma_linha && QUEBRA.test(n.replace(/\s+$/, "")));
}
// o comando de barra do laço: «/orquestra» (ou «orquestra») exatamente, sem argumentos (o C3): o balão dele some
function comandoEscondido(texto) {
  const n = normal(texto).trim().replace(/^\//, "");
  return !!n && COMANDOS.includes(n);
}
const objeto = m => !!m && typeof m === "object";
const ferramentas = m => objeto(m) && Array.isArray(m.ferramentas);
const tem = (m, ks) => ks.some(k => objeto(m[k]) ? Object.keys(m[k]).length > 0 : !!m[k]);
// o que entra na conversa da central: uma fala dele, um recado de outra sessão, um comando de barra ou um aviso de tarefa.
// A entrada nova fecha o turno escondido (a central responde a ela, não ao recado de antes). A rodada 2: todo comando é uma
// entrada; o /orquestra exato some (o deItem), e os outros (o /orquestra com o pedido, o /mcp, uma skill) ficam
const entrada = m => objeto(m) && (m.de === "eu" || m.de === "sessao"
  || (m.de === "aviso" && (m.tipo === "tarefa" || m.tipo === "comando")));
// a central tinha fechado a resposta quando o recado chegou: o item de antes é uma fala dela COM texto. Uma fileira, uma
// entrada, um aviso, o balão da imagem ou do PDF que ela só leu (o conversa.py o cria no resultado do Read, e o recado da
// fila vem logo depois) ou a enquete antes = a central no meio de uma resposta: o recado chegou na fila (o C1a; a
// reconferência de 23/12 achou o caso do Read). Sem item antes, o filtrar nem pergunta: a janela publicada que começa no
// recado não abre o turno (a rodada 2, o item 1)
const fechada = antes => !objeto(antes)
  || (antes.de === "claude" && !ferramentas(antes) && typeof antes.texto === "string" && !!antes.texto.trim());
// o que nunca some dentro de um turno escondido (o C1b): a fala da central que cita a fala dele, traz um bloco vivo ou um
// acao, termina pedindo o Manda? ou a resposta de um quadro, tem imagem, PDF ou pergunta com opções; e todo aviso com texto
// que não é fileira, tarefa nem comando (o erro, o limite, o plano para aprovar, o interrompido, a conversa resumida). A
// fala SEM texto só fica com o que a página desenha (enquete, fotos, documentos): o balão que só tem a imagem, o PDF ou o
// arquivo que ela leu não fica (a rodada 2, o item 11; o mesmo no Konoha)
function protegida(m) {
  if (!objeto(m) || ferramentas(m)) return false;
  if (m.de === "aviso") return m.tipo !== "tarefa" && m.tipo !== "comando" && typeof m.texto === "string" && !!m.texto.trim();
  if (m.de !== "claude") return false;
  const t = typeof m.texto === "string" ? m.texto : "";
  if (!t.trim()) return tem(m, DESENHA);
  if (tem(m, REGRA.nunca_no_turno.anexos)) return true;
  if (REGRA.nunca_no_turno.contem.some(p => t.includes(p))) return true;
  const fim = t.trim();
  return REGRA.nunca_no_turno.termina_com.some(p => fim.endsWith(p)) || MANDA.test(t.replace(/\s+$/, ""));
}
// o porquê de um item da conversa sair ("turno", "esconder") ou "" quando ele fica
function deItem(m) {
  if (!objeto(m)) return "";
  if (m.de === "eu" || m.de === "sessao") return qual(m.texto);
  if (m.de === "aviso" && m.tipo === "tarefa") return "esconder";   // o <task-notification> e os eventos do Monitor
  if (m.de === "aviso" && m.tipo === "comando" && comandoEscondido(m.texto)) return "esconder";
  if (m.de === "claude" && !ferramentas(m)) {
    const t = typeof m.texto === "string" ? m.texto.trim() : "";
    if (REGRA.fala_da_central_igual.includes(t) && !tem(m, ["imagens", "pdfs", "enquete", "fotos", "docs"])) return "esconder";
    // a fala que a página não desenha (sem texto, enquete, fotos nem documentos: o desenharLinha devolve ""), como a imagem
    // que a central só leu, também sai daqui: senão ela separa duas fileiras dos bastidores. Com a foto, ela volta
    if (!t && !tem(m, DESENHA)) return "esconder";
  }
  return "";
}
const num = v => Number(v);   // o n da fileira como número ("3" conta 3), igual ao bastidores.py

// A conversa sem os bastidores (a lista crua, com o «No response requested.»: ele sai aqui e diz que a central fechou a
// resposta). O recado de turno some junto com o que a central faz até a próxima entrada, menos o que nunca some; o que
// chega na fila não abre o turno nem fecha o que estava aberto, e o recado que abre a janela publicada (sem item antes: a
// fala dele pode ter saído dela) também não abre. O recado de esconder e o comando do laço somem sozinhos; as fileiras de
// ferramentas que ficam juntas viram uma só. Não muda a lista nem os itens (devolve cópias só das fileiras).
function filtrar(conversa) {
  if (!Array.isArray(conversa)) return [];
  const out = [];
  let turno = false;
  for (let i = 0; i < conversa.length; i++) {
    const m = conversa[i], k = deItem(m);
    if (entrada(m)) {
      if (k !== "turno") turno = false;
      // na fila (a central no meio de uma resposta) ou no começo da janela: não abre nem fecha; só a linha dele sai
      else if (i > 0 && fechada(conversa[i - 1])) turno = true;
    } else if (turno && !protegida(m)) continue;   // a fala da central, as ferramentas e os avisos do turno escondido
    if (k) continue;
    const ult = out[out.length - 1];
    if (ferramentas(m) && ferramentas(ult)) {
      const nomes = [...ult.ferramentas];
      for (const f of m.ferramentas) if (!nomes.includes(f) && nomes.length < MAX_NOMES) nomes.push(f);
      out[out.length - 1] = {...ult, ferramentas: nomes, n: (num(ult.n) || ult.ferramentas.length) + (num(m.n) || m.ferramentas.length),
                             t: m.t || ult.t};
      continue;
    }
    out.push(m);
  }
  return out;
}

// O pedido do celular que é bastidor (o TESTE de uma ninja mandado pelo banco, com o marcador): não vira balão meu
const pedidoEscondido = p => objeto(p) && (p.tipo || "claude") === "claude" && !!qual(p.prompt || p.texto);

// A fileira de ferramentas: «⚙ bastidores · N», pequena e fechada; aberta, os nomes. O botão é o «data-mais» do chat (o
// mesmo toque do «Ler mais»: guarda o id nos abertos e redesenha). esc: o escape da página.
function linha(l, aberto, esc) {
  const e = typeof esc === "function" ? esc : (s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c])));
  const nomes = (ferramentas(l) ? l.ferramentas : []).map(e).join(" · ");
  const n = Number(l && l.n) || (ferramentas(l) ? l.ferramentas.length : 0);
  const id = e(l && l.id);
  return `<div class="aviso bastidores${aberto ? " aberto" : ""}" data-id="${id}"><button type="button" class="bast" data-mais="${id}"`
    + ` aria-expanded="${aberto ? "true" : "false"}" title="${aberto ? "Fechar os bastidores" : "Ver o que a central fez por trás"}">`
    + `<i class="bast-ic" aria-hidden="true">⚙</i>bastidores · ${n}${aberto ? `<small class="bast-lista">${nomes}</small>` : ""}</button></div>`;
}

const Bastidores = {REGRA, MAX_NOMES, normal, qual, comandoEscondido, deItem, entrada, fechada, protegida, filtrar, pedidoEscondido, linha};
if (typeof module !== "undefined" && module.exports) module.exports = Bastidores;
else raiz.Bastidores = Bastidores;
})(typeof window !== "undefined" ? window : globalThis);
