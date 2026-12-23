// Seaninho no celular: o «+» único e as ações de texto da caixa do chat (12/12/2026; pedido do Arthur no Konoha às 08h4x:
// «Adiciona aqui na caixa de texto do chat, quando eu apertar o botão direito, ter ações, tanto para correção de texto como
// diversas ações que você imaginar. Aqui tem o mais, prévias, lote e o arroba. Eu quero que tudo isso fique dentro do mais.
// Quando eu apertar no mais, vai aparecer prévia, lote, arroba e anexar arquivo.»). Pela regra "Monitor e celular iguais",
// é o MESMO produto do PC (C:\dev\konoha-local, web/caixa_texto.js, a rota POST /api/texto/acao do texto_ia.py; o contrato
// docs/CAIXA-TEXTO.md de lá), com o jeito do celular. O contrato daqui é o celular/CONTRATO-caixa-texto.md; os casos comuns
// (as ações, as causas, as frases, a data e o antes × depois) são o texto-acoes-casos.json, byte a byte igual ao do PC.
//
// 1. O «+» (o #dClipe de antes, que era o 📎): uma folha de baixo, como o «+» do WhatsApp no iPhone e o do Slack no celular:
//    ícone e nome em cada linha (44 px ou mais de toque), o puxador no alto, fecha no toque fora, no arrastar para baixo e
//    no Esc, e anda pelas setas. Dentro: Prévia (o Foco do Início, onde ficam as Prévias), Lote (o #dLote de antes, com a
//    chave), @ Mencionar (o #dArroba de antes), Anexar arquivo (Foto ou print, Colar imagem, PDF: o que o 📎 já fazia) e
//    ✨ Ações do texto. O que cada um fazia continua igual (os mesmos botões, com os mesmos ouvintes): só mudou o lugar.
//    Prévia, Lote e @ só na conversa do Hokage (como antes, o Lote e o @); nas outras sessões o «+» tem o anexo e o texto.
// 2. As ações de texto: o toque longo na caixa (segurar ~0,5 s SEM mexer o dedo e soltar; quem arrasta para mover o
//    cursor fica com a lupa do iPhone, como sempre), o botão direito (o contextmenu do Android e do mouse) e o «✨ Ações do
//    texto» do «+» abrem a folha das ações, na ordem do contrato (pelo uso): Corrigir texto, Deixar mais curto, Deixar mais
//    claro, Virar lista, Traduzir PT ↔ EN; Responder citando a última mensagem, Inserir data e hora, Limpar a caixa;
//    Recortar, Copiar, Colar, Selecionar tudo; Menu do navegador (o próximo toque longo fica com o do sistema; com mouse,
//    Shift + botão direito vai direto ao do navegador). Com texto selecionado, a ação vale só para a seleção; sem, para a
//    caixa inteira (o alto da folha diz qual).
// 3. As de IA vão ao PC pelo caminho de sempre das ações (o cel_pedir tipo "acao", {"acao": "texto_acao", "tipo", "texto",
//    "t"}, ao PC que publica hoje.painel.texto_acao): o agente de lá chama a rota local do Konoha, que fala com o IA Hub com
//    a chave SÓ na memória do servidor (nunca no celular, no banco, no agente ou na tela). A espera («Corrigindo… 3 s»), o
//    antes × depois (o que sai riscado em vermelho, o que entra em verde, por palavra), Aceitar e Descartar, «Tentar de
//    novo», o erro com a causa. Nada é mandado ao chat: só a caixa muda (nenhum caminho daqui chama o mandar()).
// 4. A troca: seleciona o trecho e digita pelo execCommand("insertText") (o desfazer do próprio campo continua valendo);
//    se o navegador não fizer, o setRangeText. A tira «Desfazer» fica 10 s.
// "Não crie, copie": a folha do «+» é a do WhatsApp (iPhone) e a do Slack; a folha das ações copia o menu de contexto do
// Google Docs e do Notion (as de escrita no alto, a edição embaixo, numa linha de 4 como a barra de edição do iPhone); o
// cartão antes × depois é o de sugestão do Grammarly e do Google Docs; o Desfazer é a tira do Gmail; a parte pura (a data,
// o diff, a resposta) é a do caixa_texto.js do PC, copiada linha por linha. Todo texto entra por textContent; os ícones são
// SVG montados com createElementNS (os traços do contrato). A parte pura é testada no Node (test_caixa_texto.cjs); a tela,
// no test_web_caixa_texto.py.
(function (raiz) {
"use strict";

// ==== a parte pura (sem DOM) ===========================================================================================
// os mesmos do texto-acoes-casos.json (o test_caixa_texto.cjs confere letra por letra)
const ACAO = "texto_acao";              // o ganchos_orq.ACAO_TEXTO do agente
const CHAVE = "texto_acao";             // hoje.painel[CHAVE] (o texto_acao_celular.CHAVE)
const AGENTE = "0.9.0.39";              // o agente que faz a ação (o AGENTE_ATUAL da página)
const MENU = ["corrigir", "curto", "claro", "lista", "traduzir", "-", "citar", "data", "limpar", "-", "recortar", "copiar", "colar",
  "selecionar", "-", "navegador"];
const ACOES = [
  {id: "corrigir", rotulo: "Corrigir texto", espera: "Corrigindo…", icone: "corrigir", ia: true, igual: "Nada a corrigir ✓", dica: "Ortografia, acentos e pontuação, sem mudar o sentido nem o tom"},
  {id: "curto", rotulo: "Deixar mais curto", espera: "Encurtando…", icone: "curto", ia: true, igual: "Já está curto ✓", dica: "O mesmo em bem menos palavras, sem perder nomes, números e pedidos"},
  {id: "claro", rotulo: "Deixar mais claro", espera: "Deixando mais claro…", icone: "claro", ia: true, igual: "Já está claro ✓", dica: "Mais claro e fluido, no mesmo tom, sem acrescentar ideias"},
  {id: "lista", rotulo: "Virar lista", espera: "Montando a lista…", icone: "lista", ia: true, igual: "Já está em lista ✓", dica: "Um item por ideia, sem acrescentar itens"},
  {id: "traduzir", rotulo: "Traduzir PT ↔ EN", espera: "Traduzindo…", icone: "traduzir", ia: true, igual: "Nada a traduzir ✓", dica: "Português vira inglês; outra língua vira português do Brasil"},
  {id: "citar", rotulo: "Responder citando a última mensagem", espera: "", icone: "responder", ia: false, igual: "", dica: "Põe a última fala do Hokage citada acima da caixa. Nada sai até você mandar"},
  {id: "data", rotulo: "Inserir data e hora", espera: "", icone: "data", ia: false, igual: "", dica: "Põe a data e a hora de agora no cursor (12/12, 08h47)"},
  {id: "limpar", rotulo: "Limpar a caixa", espera: "", icone: "limpar", ia: false, igual: "", dica: "Apaga o texto da caixa (Desfazer por 10 s, e o Ctrl+Z)"},
  {id: "recortar", rotulo: "Recortar", espera: "", icone: "recortar", ia: false, igual: "", dica: "Recortar a seleção"},
  {id: "copiar", rotulo: "Copiar", espera: "", icone: "copiar", ia: false, igual: "", dica: "Copiar a seleção (sem seleção, a caixa inteira)"},
  {id: "colar", rotulo: "Colar", espera: "", icone: "colar", ia: false, igual: "", dica: "Colar no cursor; imagem copiada vira anexo"},
  {id: "selecionar", rotulo: "Selecionar tudo", espera: "", icone: "selecionar", ia: false, igual: "", dica: "Selecionar o texto da caixa inteira"},
  {id: "navegador", rotulo: "Menu do navegador", espera: "", icone: "navegador", ia: false, igual: "", dica: "O próximo botão direito abre o menu do navegador (direto: Shift + botão direito)"},
];
const ICONES = {
  corrigir: "M4 6.5h12M4 11h8M4 15.5h5M12.5 16.5l2.8 2.8 5.2-5.6",
  curto: "M4 7h16M4 12h11M4 17h6M20 12h-3M18.5 10.5 17 12l1.5 1.5",
  claro: "M12 3.5l1.8 4.7 4.7 1.8-4.7 1.8L12 16.5l-1.8-4.7L5.5 10l4.7-1.8ZM18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z",
  lista: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01",
  traduzir: "M4 5.5h9M8.5 3.5v2M6 5.5c.6 3 2.7 5.5 5.5 6.5M11 5.5c-.6 3-3 5.8-6.5 7M12.5 20.5l4-9.5 4 9.5M14 17h5",
  responder: "M9.5 7 4.5 12l5 5M4.5 12H14a5.5 5.5 0 0 1 5.5 5.5V19",
  data: "M4 6h16v14H4zM4 10h16M8.5 3.5V7M15.5 3.5V7M12 13v2.5l1.8 1.2",
  limpar: "M8.5 20h11M4.7 14.8l8.6-8.6a2 2 0 0 1 2.8 0l2.7 2.7a2 2 0 0 1 0 2.8L12 18.5 8.5 20l-3.8-3.8a1 1 0 0 1 0-1.4ZM9.5 9.9l5.6 5.6",
  recortar: "M6.5 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM6.5 20a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM8.6 7.8 20 16.5M8.6 16.2 20 7.5",
  copiar: "M9 9h10.5v11H9zM15 9V4.5H4.5V15H9",
  colar: "M9 4.5h6v3H9zM9 6H6v14.5h12V6h-3M9 12h6M9 15.5h4",
  selecionar: "M4 6.5V4h2.5M9.5 4h5M17.5 4H20v2.5M20 9.5v5M20 17.5V20h-2.5M14.5 20h-5M6.5 20H4v-2.5M4 14.5v-5M8 9.5h8M8 14.5h5",
  navegador: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3c2.4 2.6 3.6 5.6 3.6 9s-1.2 6.4-3.6 9c-2.4-2.6-3.6-5.6-3.6-9s1.2-6.4 3.6-9Z",
};
// os ícones do «+» (só do celular; os mesmos traços em linha, sem emoji)
const ICONES_MAIS = {
  mais: "M12 5v14M5 12h14",
  previa: "M4 7.5h12.5v11H4zM7.5 4.5H20v11M4 15l3.6-3.6 3 3 2-2 3.9 3.9M8.6 10.3h.01",
  lote: "M9.5 6h10.5M9.5 12h10.5M9.5 18h10.5M4.6 6h.01M4.6 12h.01M4.6 18h.01",
  foto: "M4 5.5h16v13H4zM4 15l4.5-4.5 3.5 3.5 2.5-2.5L20 17M15.5 9.2h.01",
  colarimg: "M9 4.5h6v3H9zM9 6H6v14.5h12V6h-3M9 12.5l2 2 4-4",
  pdf: "M6 3.5h8.5L19 8v12.5H6zM14.5 3.5V8H19M9 13h6M9 16.5h4",
  acoes: ICONES.claro,
};
const CABECA = {selecao: "Na seleção", caixa: "Na caixa inteira", vazia: "A caixa está vazia"};
const DESLIGADO = {sem_texto: "Escreva algo na caixa primeiro", grande: "Texto grande demais: o limite é 6 mil letras",
  sem_selecao: "Selecione um trecho primeiro", sem_mensagem: "Ainda não há fala do Hokage para citar", ocupado: "Espere a ação de agora terminar"};
const CAUSAS = {
  vazio: {status: 400, tentar: false, frase: "Não há texto para mudar: escreva algo na caixa."},
  grande: {status: 413, tentar: false, frase: "Texto grande demais: o limite é 6 mil letras."},
  limite: {status: 429, tentar: true, frase: "O IA Hub está cheio agora (limite de pedidos). Tente de novo em instantes."},
  fora: {status: 503, tentar: true, frase: "Sem conexão com o IA Hub."},
  chave: {status: 503, tentar: false, frase: "A chave do IA Hub (a do Seaninho Pro) não está valendo."},
  tempo: {status: 504, tentar: true, frase: "A IA demorou demais."},
  filtro: {status: 422, tentar: true, frase: "A IA recusou este texto."},
  servidor: {status: 502, tentar: true, frase: "O IA Hub falhou agora."},
};
const FRASE_SEM_RESPOSTA = "Sem resposta do Konoha (o servidor do PC).";
const FRASE_OCUPADO = "Já há 2 pedidos de texto rodando: espere um terminar.";   // o «frase_ocupado» do contrato
// (12/12, o do PC) o Cancelar não tira a vaga da rota no Konoha (o pedido que o PC já pegou segue até o Hub responder): o
// «ocupado» que chega com um cancelado ainda no ar diz isso, em vez de «2 rodando» sem nada à vista
const FRASE_CANCELADO_NO_AR = "O pedido que você cancelou ainda está terminando no IA Hub (até 1 min): tente de novo em instantes.";
const TEXTO_MAX = 6000;
// as frases só do celular (o caminho até o PC; o CONTRATO-caixa-texto.md)
const FRASES = {
  sem_pc: `Precisa do agente ${AGENTE} no PC que tem o Konoha`,
  desligado: pc => `O ${pc} está desligado: tente quando ele ligar.`,
  sem_resposta: pc => `O ${pc} não respondeu: tente de novo daqui a pouco.`,
  nao_saiu: "O pedido não saiu do celular",
  sem_ia: "Conversa pessoal: o texto não vai ao IA Hub",
  sem_colar: "Este navegador não deixa colar por aqui: use «Menu do navegador» e toque e segure de novo",
  nativo: "Toque e segure de novo na caixa: agora vem o menu do sistema (Copiar, Colar, Substituir…)",
  navegador: "O próximo toque longo na caixa abre o menu do sistema, com o corretor do teclado",
  // (12/12, o cético) o cel_pedir do banco recusa o texto do pedido acima de 8 mil letras, e o JSON do pedido conta as aspas
  // e as quebras de linha em dobro: o texto de até 6 mil letras cheio delas não cabe
  grande_pedido: "Grande demais para ir pelo celular (aspas e quebras de linha contam em dobro): use num trecho menor",
  outra_conversa: "Você trocou de conversa: a ação de texto foi largada e nada mudou.",
  // (12/12, a rodada 2 do cético) a recusa do agente pela origem (este celular não aprovado, fora da nuvem, o banco sem a
  // atualização): um novo toque daria o mesmo, então a folha avisa antes (cinza) e o cartão fica só com «Fechar»
  nao_aprovado: "Este celular ainda não foi aprovado para o IA Hub pelo PC (⚙ Ajustes, em Aparelhos)",
  origem: "O PC recusou este pedido: um novo toque daria o mesmo.",
  // (12/12, a rodada 2 do cético) o cancelado que a página não sabe se o PC já tinha pegado: a nota só aparece se a espera
  // passa do normal (o que o PC pegou com certeza tem a nota de sempre)
  talvez_no_ar: "(se o PC já tinha pegado o que você cancelou, ele termina antes)",
};
const GESTO_MS = 500;                    // o toque longo (o do WhatsApp e o do iPhone)
const GESTO_PX = 8;                      // mexeu mais que isso: é rolar ou mover o cursor, não o toque longo
const SEM_RESPOSTA_MS = 120000;          // o pedido sem fim depois disso: «o PC não respondeu»
const DESFAZER_MS = 10000;
const PEDIDO_MAX = 8000;                 // o teto do texto do cel_pedir (banco-celular-3.sql: «texto vazio ou grande demais»)
const NATIVO_MS = 60000;                 // o «Menu do navegador» vale para o próximo toque longo dentro deste prazo
const CANCELADO_NO_AR_MS = 75000;        // o pedido cancelado que o PC já pegou segura a linha dele até o prazo do agente
const TALVEZ_NO_AR_MS = 6000;            // a espera que passa disto, com um cancelado talvez no ar, ganha a nota do «talvez»
const FIM = ["entregue", "erro", "cancelado"];
// (12/12, a rodada 2 do cético) a causa só do celular (fora do contrato comum, o texto-acoes-casos.json): a recusa do agente
// pela origem do pedido, que um novo toque não muda (o «Tentar de novo» só repetiria a recusa)
const CAUSA_ORIGEM = "origem";

const obj = v => !!v && typeof v === "object" && !Array.isArray(v);
const fn = f => typeof f === "function";
const letras = s => Array.from(String(s == null ? "" : s)).length;
const dois = n => String(n).padStart(2, "0");
const acaoDe = id => ACOES.find(a => a.id === id) || null;
const painelDe = p => (p && p.hoje && obj(p.hoje.painel) && p.hoje.painel) || {};

// a data e a hora no formato do Arthur: «12/12, 08h47» (o formatarData do PC)
function formatarData(d) {
  return `${dois(d.getDate())}/${dois(d.getMonth() + 1)}, ${dois(d.getHours())}h${dois(d.getMinutes())}`;
}
// entra no lugar de [ini, fim]; com letra ou número logo antes, um espaço antes; logo depois, um espaço depois (o do PC)
const LN = /[\p{L}\p{N}]/u;
function inserirData(texto, ini, fim, data) {
  const t = String(texto == null ? "" : texto), a = Math.max(0, Math.min(ini, t.length)), b = Math.max(a, Math.min(fim, t.length));
  const antes = t.slice(0, a), depois = t.slice(b);
  const ent = (antes && LN.test(antes.slice(-1)) ? " " : "") + data + (depois && LN.test(depois[0]) ? " " : "");
  const fimData = antes.length + ent.length - (depois && LN.test(depois[0]) ? 1 : 0);
  return {saida: antes + ent + depois, cursor: fimData, entra: ent};
}
// Onde a data entra (o data() do PC): a seleção da caixa inteira (o Selecionar tudo) não é trocada, a data vai ao fim sem
// apagar o texto (o «espaco» do contrato); um trecho selecionado é trocado (com o Desfazer da tira); o cursor fica
function lugarDaData(valor, ini, fim) {
  const v = String(valor == null ? "" : valor);
  let a = Math.max(0, Math.min(Number(ini) || 0, v.length)), b = Math.max(a, Math.min(Number(fim) || 0, v.length));
  if (b > a && a === 0 && b === v.length) a = b;
  return {ini: a, fim: b};
}
// o trecho da ação: a seleção, ou a caixa inteira (o alcance do PC; a seleção da caixa inteira, o Selecionar tudo e o
// Ctrl+Z que reseleciona, vale como a caixa inteira: o «alcance» do contrato)
function alcance(valor, ini, fim) {
  const v = String(valor == null ? "" : valor);
  const a = Math.max(0, Math.min(Number(ini) || 0, v.length)), b = Math.max(a, Math.min(Number(fim) || 0, v.length));
  const selecao = b > a && !!v.slice(a, b).trim() && !(a === 0 && b === v.length);
  return selecao ? {selecao: true, ini: a, fim: b, trecho: v.slice(a, b), letras: letras(v.slice(a, b))}
    : {selecao: false, ini: 0, fim: v.length, trecho: v, letras: letras(v)};
}
// a seleção como está (o «bruta» do PC: o Recortar com a caixa inteira selecionada vale, como no Google Docs)
const bruta = (valor, ini, fim) => {
  const n = String(valor == null ? "" : valor).length;
  return Math.max(0, Math.min(Number(fim) || 0, n)) > Math.max(0, Math.min(Number(ini) || 0, n));
};

// ---- o antes × depois por palavra (o «diff» do texto-acoes-casos.json; o do PC, linha por linha) ---------------------
const TOKEN = /\s+|[\p{L}\p{M}\p{N}_]+|[^]/gu;
const PARES_MAX = 1500000;
function tokens(s) { return String(s == null ? "" : s).match(TOKEN) || []; }
function juntarIguais(ops) {
  const out = [];
  for (const [k, t] of ops) {
    if (!t) continue;
    if (out.length && out[out.length - 1][0] === k) out[out.length - 1][1] += t;
    else out.push([k, t]);
  }
  return out;
}
// a LCS de duas listas (tokens ou linhas): as operações cruas; no empate, a remoção vem antes
function lcs(ma, mb, ops) {
  const n = ma.length, m = mb.length, L = new Uint32Array((n + 1) * (m + 1)), w = m + 1;
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    L[i * w + j] = ma[i] === mb[j] ? L[(i + 1) * w + j + 1] + 1 : Math.max(L[(i + 1) * w + j], L[i * w + j + 1]);
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (ma[i] === mb[j]) { ops.push(["=", ma[i]]); i++; j++; }
    else if (L[(i + 1) * w + j] >= L[i * w + j + 1]) ops.push(["-", ma[i++]]);
    else ops.push(["+", mb[j++]]);
  }
  while (i < n) ops.push(["-", ma[i++]]);
  while (j < m) ops.push(["+", mb[j++]]);
  return ops;
}
// (12/12, a rodada 2 do PC, copiada) a mesma LCS por token sem a tabela n × m: o caminho mais curto de edições de Myers
// (O((n+m)·D) de tempo, D² de memória), para o que passa do teto e não tem linha nem frase para a queda (o parágrafo ditado
// sem pontuação que o «Corrigir» pontua saía num bloco só riscado e outro inteiro em verde). Só com até MYERS_D edições; com
// mais (o texto mudou quase todo, como na tradução), null e nada entra em `ops`
const MYERS_D = 1500;
function myers(a, b, ops) {
  const n = a.length, m = b.length, max = Math.min(n + m, MYERS_D), off = n + m + 1;
  const v = new Int32Array(2 * (n + m) + 3), trilha = [];
  let fim = -1;
  for (let d = 0; d <= max && fim < 0; d++) {
    trilha.push(v.slice(off - d - 1, off + d + 2));   // v antes da volta d, de k = -d-1 a k = d+1
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[off + k - 1] < v[off + k + 1]) ? v[off + k + 1] : v[off + k - 1] + 1, y = x - k;
      while (x < n && y < m && a[x] === b[y]) { x++; y++; }
      v[off + k] = x;
      if (x >= n && y >= m) { fim = d; break; }
    }
  }
  if (fim < 0) return null;
  // de trás para a frente: em cada volta, a cobra (os iguais) e a edição que a abriu
  const volta = [];
  let x = n, y = m;
  for (let d = fim; d >= 0; d--) {
    const t = trilha[d], em = k => t[k + d + 1], k = x - y;
    const pk = k === -d || (k !== d && em(k - 1) < em(k + 1)) ? k + 1 : k - 1;
    const px = em(pk), py = px - pk;
    while (x > px && y > py) { x--; y--; volta.push(["=", a[x]]); }
    if (d > 0) { if (x === px) volta.push(["+", b[--y]]); else volta.push(["-", a[--x]]); }
  }
  for (let i = volta.length - 1; i >= 0; i--) ops.push(volta[i]);
  return ops;
}
// as operações cruas por token: as pontas iguais saem antes; o miolo, pela LCS. Acima do teto (PARES_MAX), o miolo vai por
// linha e, dentro de cada trecho de linhas que mudou, por token de novo (`porLinha`); sem dar, pela LCS sem a tabela (myers)
// e, só se nem ela der (mudanças demais), o miolo sai inteiro (o do PC)
function opsDe(a, b, porLinha) {
  let p = 0;
  while (p < a.length && p < b.length && a[p] === b[p]) p++;
  let s = 0;
  while (s < a.length - p && s < b.length - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++;
  const ma = a.slice(p, a.length - s), mb = b.slice(p, b.length - s);
  const ops = a.slice(0, p).map(t => ["=", t]);
  if (ma.length * mb.length <= PARES_MAX) lcs(ma, mb, ops);
  else if ((!porLinha || !linhasDe(ma.join(""), mb.join(""), ops)) && !myers(ma, mb, ops)) ops.push(["-", ma.join("")], ["+", mb.join("")]);
  for (const t of a.slice(a.length - s)) ops.push(["=", t]);
  return ops;
}
// o miolo grande por linha ou, num parágrafo só, por frase (o linhasDe do PC, copiado): a LCS das partes acha as iguais;
// entre duas iguais, o trecho que mudou vai por token, parte com parte quando os dois lados têm o mesmo número de partes;
// com número de partes diferente e grande demais para a tabela (o ditado sem ponto vira várias frases), pela LCS sem a
// tabela (myers) e, sem dar, parte com parte como antes
const LINHAS_RX = /[^\n]*\n|[^\n]+$/g;
const FRASES_RX = /[^.!?…]+[.!?…]*\s*|[.!?…]+\s*/g;
function linhasDe(x, y, ops) {
  for (const rx of [LINHAS_RX, FRASES_RX]) {
    const la = x.match(rx) || [], lb = y.match(rx) || [];
    if (la.length < 2 && lb.length < 2) continue;
    if (la.length * lb.length > PARES_MAX) return false;
    let sa = [], sb = [];
    const solta = () => {
      if (!sa.length && !sb.length) return;
      const ta = tokens(sa.join("")), tb = tokens(sb.join(""));
      if (sa.length !== sb.length && ta.length * tb.length <= PARES_MAX) ops.push(...opsDe(ta, tb, false));
      else if (sa.length !== sb.length && myers(ta, tb, ops)) { /* a LCS por token, sem a tabela */ }
      else {
        const n = Math.min(sa.length, sb.length);
        for (let k = 0; k < n; k++) ops.push(...opsDe(tokens(sa[k]), tokens(sb[k]), true));
        if (sa.length > n) ops.push(["-", sa.slice(n).join("")]);
        if (sb.length > n) ops.push(["+", sb.slice(n).join("")]);
      }
      sa = []; sb = [];
    };
    for (const [k, l] of lcs(la, lb, [])) {
      if (k === "=") { solta(); ops.push(["=", l]); }
      else if (k === "-") sa.push(l);
      else sb.push(l);
    }
    solta();
    return true;
  }
  return false;
}
function diff(antes, depois) {
  const ops = opsDe(tokens(antes), tokens(depois), true);
  // a limpeza: um «=» sem letra nem número entre duas mudanças entra nelas; cada trecho de mudanças fica «-» e depois «+»
  const g = juntarIguais(ops);
  for (let k = 1; k < g.length - 1; k++)
    if (g[k][0] === "=" && !/[\p{L}\p{N}]/u.test(g[k][1]) && g[k - 1][0] !== "=" && g[k + 1][0] !== "=") g[k] = ["±", g[k][1]];
  const out = [];
  for (let k = 0; k < g.length;) {
    if (g[k][0] === "=") { out.push(g[k]); k++; continue; }
    let sai = "", entra = "";
    while (k < g.length && g[k][0] !== "=") {
      if (g[k][0] === "-") sai += g[k][1];
      else if (g[k][0] === "+") entra += g[k][1];
      else { sai += g[k][1]; entra += g[k][1]; }
      k++;
    }
    if (sai) out.push(["-", sai]);
    if (entra) out.push(["+", entra]);
  }
  return out;
}

// a resposta da rota -> o que o cartão mostra (o lerResposta do PC)
function lerResposta(r, acao) {
  if (r && r.ok === true) {
    if (r.igual) return {cartao: "igual", frase: (acaoDe(acao) || ACOES[0]).igual, tentar: false};
    return {cartao: "antes_depois", frase: "", tentar: false};
  }
  // (12/12, a rodada 2 do cético) a recusa pela origem (só do celular): a frase do agente e nenhum «Tentar de novo»
  if (r && r.causa === CAUSA_ORIGEM) return {cartao: "erro", frase: String(r.frase || "") || FRASES.origem, tentar: false, causa: CAUSA_ORIGEM};
  const c = r && CAUSAS[r.causa] ? r.causa : "servidor";
  return {cartao: "erro", frase: String((r && r.frase) || "") || CAUSAS[c].frase, tentar: CAUSAS[c].tentar, causa: c};
}
// A linha do pedido do banco ({estado, resposta, erro}) -> a resposta da rota (o que o lerResposta lê), ou null enquanto
// anda. O erro do agente (o Konoha fechado, sem a rota, demorou: a FalhaAcao) volta como {ok: false, frase, tentar}.
function daLinha(row, nomePc) {
  if (!obj(row) || !FIM.includes(row.estado)) return null;
  if (row.estado === "cancelado") return {ok: false, causa: "servidor", frase: "O pedido foi cancelado."};
  if (row.estado === "erro") return {ok: false, causa: "servidor", frase: String(row.erro || "").trim().slice(0, 300) || FRASES.sem_resposta(nomePc || "PC")};
  let r = null;
  try { r = JSON.parse(String(row.resposta || "")); } catch (e) { r = null; }
  if (!obj(r)) return {ok: false, causa: "servidor", frase: "O PC respondeu torto: tente de novo."};
  if (r.ok === true && typeof r.texto !== "string") return {ok: false, causa: "servidor", frase: "O PC respondeu torto: tente de novo."};
  return r;
}
// O PC que faz as ações de IA (o melhor primeiro: o ligado, depois o do Konoha aberto), ou null. ctx: {online(pc)}
function sinal(pcs, ctx = {}) {
  const online = fn(ctx.online) ? ctx.online : () => true;
  const out = [];
  for (const p of (Array.isArray(pcs) ? pcs : Object.values(pcs || {}))) {
    if (!p || !p.pc) continue;
    const s = painelDe(p)[CHAVE];
    if (!obj(s) || s.v !== 1 || s.pode !== true) continue;
    out.push({pc: String(p.pc), aberta: s.aberta === true, online: !!online(String(p.pc))});
  }
  out.sort((a, b) => (b.online - a.online) || (b.aberta - a.aberta));
  return out[0] || null;
}
// (12/12, a rodada 2 do cético) o emoji partido (a metade de um par, o surrogate solto, que o ditado ou um corte deixam na
// caixa) vira U+FFFD antes de sair: o agente não consegue passar a metade solta adiante em UTF-8 (o «Travei:
// UnicodeEncodeError» na tela, e o «Tentar de novo» falhava sempre). O tamanho não muda (uma unidade por outra), então o
// lugar do trecho na caixa continua o mesmo
const SOLTO = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;
const FFFD = String.fromCharCode(0xFFFD);   // montado aqui, como o NBSP: sem o caractere nem a sequência de escape no arquivo
const bemFormado = s => String(s == null ? "" : s).replace(SOLTO, FFFD);
// O texto do pedido (o cel_pedir tipo "acao"); agora: ms (o agente confere o prazo de 5 min com ele)
const pedido = (tipo, texto, agora) => ({acao: ACAO, tipo, texto: bemFormado(texto), t: Math.round(Number(agora) || Date.now())});
// O pedido cabe no cel_pedir? (as letras do JSON, como o length do Postgres conta: o emoji é 1; a hora com 13 dígitos)
const cabePedido = (tipo, texto) => letras(JSON.stringify(pedido(tipo, texto, 9999999999999))) <= PEDIDO_MAX;
// As linhas da folha das ações, na ordem do contrato, cada uma com o porquê de estar cinza ("" = pode).
// ctx: {valor, ini, fim, sinal: {pc, online} | null, nomePc(pc), temUltima, ocupado, podeColar, semIa, aprovado}
// (aprovado: false só quando a lista dos aparelhos da conta já chegou e este celular não está aprovado; null = não sei)
function itens(ctx = {}) {
  const al = alcance(ctx.valor, ctx.ini, ctx.fim), vazio = !String(ctx.valor || "").trim();
  const nome = fn(ctx.nomePc) ? ctx.nomePc : x => x;
  const out = [];
  for (const id of MENU) {
    if (id === "-") { out.push({id: "-"}); continue; }
    const a = acaoDe(id);
    let des = "";
    if (a.ia) {
      if (ctx.semIa) des = FRASES.sem_ia;   // a pasta pessoal e o lado Nemotron do chat reserva: nada vai ao Hub
      else if (ctx.aprovado === false) des = FRASES.nao_aprovado;   // o agente recusaria pela origem (a rodada 2 do cético)
      else if (ctx.ocupado) des = DESLIGADO.ocupado;
      else if (!al.trecho.trim()) des = DESLIGADO.sem_texto;
      else if (al.letras > TEXTO_MAX) des = DESLIGADO.grande;
      else if (!cabePedido(id, al.trecho)) des = FRASES.grande_pedido;
      else if (!ctx.sinal) des = FRASES.sem_pc;
      else if (!ctx.sinal.online) des = FRASES.desligado(nome(ctx.sinal.pc)).replace(/\.$/, "");
    } else if (id === "citar") des = ctx.temUltima ? "" : DESLIGADO.sem_mensagem;
    else if (id === "limpar") des = vazio ? CABECA.vazia : "";
    else if (id === "recortar") des = bruta(ctx.valor, ctx.ini, ctx.fim) ? "" : DESLIGADO.sem_selecao;
    else if (id === "copiar" || id === "selecionar") des = vazio ? DESLIGADO.sem_texto : "";
    else if (id === "colar") des = ctx.podeColar === false ? FRASES.sem_colar : "";
    out.push({...a, desligado: des});
  }
  return out;
}
// O alto da folha: onde a ação vale («Na seleção · 23 letras», «Na caixa inteira · 140 letras», «A caixa está vazia»)
function onde(valor, ini, fim) {
  const al = alcance(valor, ini, fim);
  if (!String(valor || "").trim()) return CABECA.vazia;
  const n = al.letras;
  return `${al.selecao ? CABECA.selecao : CABECA.caixa} · ${n.toLocaleString("pt-BR")} ${n === 1 ? "letra" : "letras"}`;
}
// O gesto: o toque longo vale com o dedo parado (até GESTO_PX) por GESTO_MS ou mais. {x, y} do começo e do fim.
function toqueLongo(ini, fim, ms) {
  if (!ini || !fim) return false;
  return Number(ms) >= GESTO_MS && Math.hypot((fim.x || 0) - (ini.x || 0), (fim.y || 0) - (ini.y || 0)) <= GESTO_PX;
}
const segundosDe = ms => Math.max(0, Math.round(ms / 1000));
// o espaço que não quebra entre o número e o «s» (a 320 px, o «s» caía sozinho na linha de baixo): o caractere montado
// aqui, sem a sequência de escape no arquivo (o cético de 12/12: a barra dela se perdeu e o resto do código saía na tela)
const NBSP = String.fromCharCode(160);
const meta = r => {
  if (!r || r.ok !== true) return "";
  const s = ((Number(r.ms) || 0) / 1000).toLocaleString("pt-BR", {maximumFractionDigits: 1});
  return [r.modelo, `${s}${NBSP}s`].filter(Boolean).join(" · ");
};
// o «Confira» da rota (a IA mexeu em link, @, número ou caminho), limpo para uma linha (o PC mostra o est.r.aviso)
const avisoDe = r => (r && r.ok === true && typeof r.aviso === "string") ? r.aviso.replace(/\s+/g, " ").trim().slice(0, 240) : "";
// O «Menu do navegador» vale até o prazo e só é gasto por um toque longo (o toque curto que sobe o teclado não gasta)
const nativoVale = (ate, agora) => Number(ate) > 0 && Number(agora) < Number(ate);
// (12/12, o do PC) o limite da caixa (o maxlength dela): quantas unidades ela teria depois de trocar [ini, fim] por `novo`
// (o maxlength do navegador conta as unidades do JS, como aqui); cabe = não passa do `max` (sem max, sempre cabe: a caixa do
// celular não tem maxlength, o limite de 4.000 é o do envio, que avisa ao mandar). `cortar` tira do fim o que passa, sem
// partir um emoji ao meio. O \r\n que vem colado vira \n (a caixa guarda só \n)
const semCR = s => String(s == null ? "" : s).replace(/\r\n?/g, "\n");
function cabeNaCaixa(valor, ini, fim, novo, max) {
  const total = String(valor == null ? "" : valor).length - (fim - ini) + semCR(novo).length;
  return {total, cabe: !(max > 0) || total <= max};
}
function cortar(t, n) {
  if (n <= 0) return "";
  if (t.length <= n) return t;
  let s = t.slice(0, n);
  if (/[\uD800-\uDBFF]$/.test(s)) s = s.slice(0, -1);
  return s;
}
// (12/12, o cético, achado 12) a linha do pedido de uma ação de texto (o texto do Arthur e a versão da IA): não vai ao
// «seaninho.ultimo» do aparelho (o último estado guardado para abrir sem rede)
function ehPedidoDeTexto(p) {
  if (!obj(p) || p.tipo !== "acao") return false;
  try { const t = JSON.parse(String(p.texto || "")); return obj(t) && t.acao === ACAO; } catch (e) { return /"acao"\s*:\s*"texto_acao"/.test(String(p.texto || "")); }
}

// ---- (12/12, a passada de melhorias) o chip «✓ Corrigir» de 1 toque -----------------------------------------------------
// A seção «sugerir_corrigir» do texto-acoes-casos.json (o test_caixa_texto.cjs confere letra por letra e passa os 17 casos):
// o chip aparece na fileira das sugestões, acima da caixa, quando o texto parece ditado sem revisão. O toque chama a ação
// «corrigir» de sempre (o cartão antes × depois): a caixa só muda no Aceitar, e o mandar segue como sempre. "Não crie, copie":
// o chip «Corrigir» do Gboard (a sugestão do corretor acima do teclado) e o cartão de sugestão do Grammarly no celular.
const SUGERIR = {
  rotulo: "✓ Corrigir",
  dica: "Corrigir ortografia, acentos e pontuação: você vê o antes × depois e aceita ou não. Nada sai sozinho.",
  min_palavras: 8,
  fim_ok: ".!?…:;)]}\"'»”",
  sem_acento: ["voce", "voces", "nao", "entao", "tambem", "ja", "ate", "porem", "alem", "ninguem", "alguem", "tres", "amanha", "proximo",
    "proxima", "unico", "unica", "numero", "possivel", "facil", "dificil", "rapido", "otimo", "obrigado", "obrigada"],
  sufixos: ["cao", "coes"],
};
const SEM_ACENTO = new Set(SUGERIR.sem_acento);
const PALAVRA = /[\p{L}\p{M}\p{N}]+/gu;
// o que vem depois de um emoji e ainda é ele (o seletor de variação do ❤️, o tom de pele, o 20E3 do 1️⃣, as tags da bandeira):
// sai antes de olhar o último caractere (a regra diz «é um emoji»; sem isto, o «…assim ❤️» pediria o chip)
const RABO_EMOJI = /[︎️⃣\u{1F3FB}-\u{1F3FF}\u{E0020}-\u{E007F}]+$/u;
// «termina bem»: o último caractere está em fim_ok, ou é um emoji, ou o último pedaço entre espaços é link, caminho ou @
function terminaBem(corpo) {
  const ult = Array.from(corpo.replace(RABO_EMOJI, "")).pop() || "";
  if (ult && (SUGERIR.fim_ok.includes(ult) || /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(ult))) return true;
  const pedaco = corpo.split(/\s+/).pop() || "";
  return /[/\\@]|\.[\p{L}\p{N}]/u.test(pedaco);
}
// a regra inteira, sobre o texto da caixa (sem DOM): o «nunca» do comando e do tamanho, as min_palavras e um dos três sinais
function sugereCorrigir(texto) {
  const t = String(texto == null ? "" : texto);
  if (t.trimStart().startsWith("/") || letras(t) > TEXTO_MAX) return false;   // o comando de barra; o limite das ações
  const ps = t.match(PALAVRA) || [];
  if (ps.length < SUGERIR.min_palavras) return false;
  const corpo = t.trim();
  if (/^\p{Ll}/u.test(corpo)) return true;                                    // (a) começa em minúscula
  if (!terminaBem(corpo)) return true;                                        // (b) não termina bem
  return ps.some(p => {                                                       // (c) a palavra sem acento
    const w = p.toLowerCase();
    return SEM_ACENTO.has(w) || (letras(w) >= 4 && SUGERIR.sufixos.some(s => w.endsWith(s)));
  });
}
// o × esconde o chip para AQUELA mensagem (e o toque também, para ele não voltar depois do Aceitar): vale enquanto a caixa
// segue a mesma mensagem, pelo começo dela (até 12 letras e números, sem acento nem caixa: «voce viu» e «Você viu,» são a
// mesma). A caixa vazia (mandou, apagou) ou outro começo (o 🕓, outra sugestão) é outra mensagem: o chip pode voltar
const chaveMsg = s => String(s == null ? "" : s).normalize("NFD").replace(/[^\p{L}\p{N}]+/gu, "").toLowerCase();
function mesmaMensagem(a, b) {
  const x = chaveMsg(a), y = chaveMsg(b), n = Math.min(12, x.length, y.length);
  return n > 0 && x.slice(0, n) === y.slice(0, n);
}

// ---- (12/12, a passada de melhorias) a caixa cheia ⤢ para o ditado longo ---------------------------------------------------
// "Não crie, copie": o ⤢ do composer do WhatsApp (aparece no canto da caixa quando o texto passa de ~5 linhas) e o «expand» do
// ChatGPT no celular. O botão aparece quando o texto passa da altura da caixa (o max-height do #texto, ~5 linhas: 140 px) e,
// com a caixa cheia aberta, vira o ⤡ para voltar. alt: o scrollHeight do #texto; max: o max-height dele (Infinity sem teto);
// cheia: aberta agora. Devolve "abrir" (⤢), "fechar" (⤡) ou "" (sem botão)
const CHEIA = {folga: 2,
  abrir: {rotulo: "Abrir a caixa em tela cheia", dica: "Mais espaço para o texto longo. Nada é mandado: o enviar continua o de sempre."},
  fechar: {rotulo: "Voltar a caixa ao tamanho de sempre", dica: "Voltar a caixa ao tamanho de sempre (o texto fica)."}};
const ICONES_CHEIA = {abrir: "M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7", fechar: "M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"};
function estadoCheia(alt, max, cheia) {
  if (cheia) return "fechar";
  const a = Number(alt), m = Number(max);
  return Number.isFinite(a) && Number.isFinite(m) && m > 0 && a > m + CHEIA.folga ? "abrir" : "";
}

const PURO = {ACAO, CHAVE, AGENTE, MENU, ACOES, ICONES, ICONES_MAIS, CABECA, DESLIGADO, CAUSAS, FRASE_SEM_RESPOSTA, FRASE_OCUPADO,
  FRASE_CANCELADO_NO_AR, TEXTO_MAX, FRASES, GESTO_MS, GESTO_PX, SEM_RESPOSTA_MS, DESFAZER_MS, PEDIDO_MAX, NATIVO_MS, CANCELADO_NO_AR_MS,
  TALVEZ_NO_AR_MS, CAUSA_ORIGEM, letras, formatarData, inserirData, lugarDaData, alcance, bruta, tokens, diff, lerResposta, daLinha,
  sinal, bemFormado, pedido, cabePedido, itens, onde, toqueLongo, meta, avisoDe, nativoVale, acaoDe, semCR, cabeNaCaixa, cortar,
  ehPedidoDeTexto, SUGERIR, sugereCorrigir, terminaBem, mesmaMensagem, CHEIA, ICONES_CHEIA, estadoCheia, _lcs: lcs, _myers: myers};

// ==== a tela (só no navegador) ==========================================================================================
// op: {doc, campo, mais (o «+», #dClipe), folha (#dMenuAnexo), detalhe, central() -> bool, anexoOk() -> bool,
//      podeColarImagem() -> bool, temFoco() -> bool, irPrevias(), loteLigado() -> bool, desligarLote(), citarUltima() -> bool,
//      temUltima() -> bool, colarImagem(blobs) | null, imagensDosItens(itens) -> Promise<blobs>, pedir(pc, obj) -> Promise<id>,
//      pedido(id) -> linha | null, cancelar(id) (o cel_cancelar), conversa() -> "pc/id" da conversa aberta, volta(),
//      pcs() -> lista, online(pc), nomePc(pc), motivo(erro) -> frase, avisar(msg, {erro}), ajustar(), agora() -> ms}
// nativo: até quando o «Menu do navegador» vale (ms, 0 = não); selToque: a seleção do começo do toque (o Android seleciona a
// palavra sob o dedo antes do contextmenu; o iPhone mexe o cursor com a lupa); canceladoAte: o pedido cancelado que o PC já
// tinha pegado ainda segura a linha das ações de texto do agente até esta hora (o seguinte espera mais); canceladoCertoAte: o
// mesmo, só dos que a página VIU com o PC («escrevendo»); modo: "" (a folha inteira) ou "imagens" (o «+» da faixa do anexo:
// só Foto ou print e Colar imagem)
// chip: o «✓ Corrigir» (na fileira #dSugestoes); chipFora: a mensagem em que ele foi dispensado (o × ou o próprio toque)
const E = {op: null, doc: null, campo: null, fundo: null, folhaMais: null, tx: null, tira: null, aberta: "", sel: null,
  toque: null, nativo: 0, selToque: null, canceladoAte: 0, canceladoCertoAte: 0, modo: "", est: null, tick: 0, tiraT: 0, arrasto: null,
  foco: null, chip: null, chipFora: null, cheia: false, cheiaB: null, caixa: null, cheiaFim: null};
const ch = (f, ...a) => { try { return fn(f) ? f(...a) : undefined; } catch (e) { return undefined; } };
const opf = (nome, ...a) => ch(E.op && E.op[nome], ...a);
const nomePc = pc => opf("nomePc", pc) || String(pc || "PC");
const avisar = (m, o) => opf("avisar", m, o || {});
const agoraMs = () => Number(opf("agora")) || Date.now();
// este celular está aprovado (o poder de hibernar e desligar, o mesmo que o agente confere pela linha do pedido)? true,
// false, ou null enquanto a lista dos aparelhos da conta não chegou (aí não deixa cinza: o agente diz, se for o caso)
const aprovadoAgora = () => { const a = opf("aprovado"); return a === true || a === false ? a : null; };
const calmo = () => { try { return !!(raiz.matchMedia && raiz.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; } };
const NS = "http://www.w3.org/2000/svg";

function el(tag, classe, texto) {
  const e = E.doc.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== undefined) e.textContent = texto;
  return e;
}
function icone(d, classe = "cx-ic") {
  const s = E.doc.createElementNS(NS, "svg"), p = E.doc.createElementNS(NS, "path");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", classe); s.setAttribute("aria-hidden", "true");
  s.setAttribute("focusable", "false");
  p.setAttribute("d", d || "M12 12h.01"); s.append(p);
  return s;
}
const vivo = el => !!el && !el.hidden && !el.classList.contains("hidden") && !el.classList.contains("ar-some");

// ---- a seleção guardada (o iPhone perde ao tocar na folha) -------------------------------------------------------------
function fotoSelecao() {
  const c = E.campo;
  return {valor: c.value, ini: c.selectionStart == null ? c.value.length : c.selectionStart,
    fim: c.selectionEnd == null ? c.value.length : c.selectionEnd};
}
function guardarSelecao(base) {
  // a do começo do toque, se a caixa ainda tem o mesmo texto (o sistema pode ter mexido na seleção durante o toque longo)
  E.sel = base && base.valor === E.campo.value ? {...base} : fotoSelecao();
  return E.sel;
}

// ---- o fundo escuro e o arrastar para baixo (as duas folhas) ------------------------------------------------------------
function fundo(ver) {
  if (!E.fundo) return;
  E.fundo.classList.toggle("hidden", !ver);
}
function ligarArrasto(folha, fechar) {
  // o dedo (touch*: o touchmove não passivo segura a rolagem só enquanto puxa para baixo, também no iPhone) e o mouse
  // (pointer*); o puxador vale sempre, o resto da folha só com ela no alto (senão, é rolar a lista)
  let a = null;
  const ini = (x, y, alvo) => {
    if (folha.scrollTop > 0 && !(alvo && alvo.closest && alvo.closest(".cx-pega"))) { a = null; return; }
    a = {x, y, dy: 0, vale: false, t: Date.now()};
  };
  const mover = (x, y, e) => {
    if (!a) return;
    const dy = y - a.y, dx = x - a.x;
    if (!a.vale) {
      if (dy > 10 && Math.abs(dy) > Math.abs(dx)) { a.vale = true; folha.classList.add("cx-puxando"); }
      else if (dy < -10 || Math.abs(dx) > 14) { a = null; return; }
    }
    if (a.vale) {
      if (e && e.cancelable) e.preventDefault();
      a.dy = Math.max(0, dy);
      folha.style.transform = `translateY(${a.dy}px)`;
    }
  };
  const fim = () => {
    if (!a) return;
    const q = a;
    a = null;
    folha.classList.remove("cx-puxando");
    if (!q.vale) return;
    folha.style.transform = "";
    if (q.dy > 70 || (q.dy > 30 && Date.now() - q.t < 250)) fechar();
    // o clique que vem depois de arrastar não aperta a linha onde o dedo soltou
    const parar = ev => { ev.stopPropagation(); ev.preventDefault(); };
    folha.addEventListener("click", parar, {capture: true, once: true});
    setTimeout(() => folha.removeEventListener("click", parar, {capture: true}), 350);
  };
  folha.addEventListener("touchstart", e => { if (e.touches.length === 1) ini(e.touches[0].clientX, e.touches[0].clientY, e.target); else a = null; }, {passive: true});
  folha.addEventListener("touchmove", e => { if (e.touches.length === 1) mover(e.touches[0].clientX, e.touches[0].clientY, e); }, {passive: false});
  folha.addEventListener("touchend", fim);
  folha.addEventListener("touchcancel", fim);
  folha.addEventListener("pointerdown", e => { if (e.pointerType === "mouse" && e.button === 0) ini(e.clientX, e.clientY, e.target); });
  E.doc.addEventListener("pointermove", e => { if (e.pointerType === "mouse" && a) mover(e.clientX, e.clientY, e); });
  E.doc.addEventListener("pointerup", e => { if (e.pointerType === "mouse") fim(); });
}
// (12/12, o do PC: o Esc cede às telas de cima, e o menu da caixa não abre por baixo delas) há uma tela por cima de `alvo`
// (o visor, a tela cheia de uma imagem, a folha de outra parte do app)? Nos pontos do meio dele (no alto, no meio e embaixo),
// o que está por cima não é ele, nem o fundo escuro, nem uma das duas folhas daqui. Um aviso pequeno que passa por cima de
// um ponto só não conta: a tela de cima cobre os três
function coberta(alvo) {
  if (!alvo || !fn(E.doc.elementFromPoint) || !fn(alvo.getBoundingClientRect)) return false;
  const r = alvo.getBoundingClientRect(), alto = (raiz.innerHeight || 0) - 1;
  if (!r.width || !r.height) return false;
  const nosso = t => !t || t === alvo || alvo.contains(t) || t === E.fundo || !!(E.tx && E.tx.contains(t)) || !!(E.folhaMais && E.folhaMais.contains(t));
  const x = r.left + r.width / 2;
  return [r.top + Math.min(12, r.height / 2), r.top + r.height / 2, r.bottom - Math.min(12, r.height / 2)]
    .map(y => E.doc.elementFromPoint(x, Math.max(0, alto > 0 ? Math.min(y, alto) : y))).every(t => !nosso(t));
}
// as setas andam pelas linhas, Home e End vão às pontas, Esc fecha (o teclado WAI-ARIA de um menu)
function teclasFolha(folha, fechar) {
  folha.addEventListener("keydown", e => {
    const linhas = [...folha.querySelectorAll("button")].filter(b => vivo(b) && !b.disabled && b.offsetParent !== null);
    const i = linhas.indexOf(E.doc.activeElement);
    if (e.key === "Escape") { if (coberta(folha)) return; e.preventDefault(); e.stopPropagation(); fechar(true); return; }
    // (12/12, o do PC: o «+» engolia a letra) a letra que não é atalho fecha o «+» e vai à caixa: o foco volta a ela no
    // próprio keydown, sem o preventDefault, e o navegador põe a letra lá (o teclado de verdade do iPad ou do Android)
    if (folha === E.folhaMais && e.key && e.key.length === 1 && e.key !== " " && !e.ctrlKey && !e.metaKey && !e.altKey && !e.isComposing) {
      fechar(false);
      try { E.campo.focus({preventScroll: true}); } catch (x) { E.campo.focus(); }
      return;
    }
    let j = -1;
    if (e.key === "ArrowDown" || e.key === "ArrowRight" && folha === E.tx) j = i < 0 ? 0 : (i + 1) % linhas.length;
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft" && folha === E.tx) j = i < 0 ? linhas.length - 1 : (i - 1 + linhas.length) % linhas.length;
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = linhas.length - 1;
    else if (e.key === "Tab") { e.preventDefault(); j = i < 0 ? 0 : (i + (e.shiftKey ? linhas.length - 1 : 1)) % linhas.length; }
    if (j >= 0 && linhas[j]) { e.preventDefault(); linhas[j].focus(); }
  });
}

// ==== 1. o «+» ==========================================================================================================
function pintarMais() {
  const f = E.folhaMais, d = E.doc;
  if (!f) return;
  const cen = !!opf("central"), anexo = opf("anexoOk") !== false;
  const previa = d.getElementById("dMaisPrevia");
  if (previa) {
    previa.classList.toggle("hidden", !cen);
    const temFoco = !!opf("temFoco");
    previa.setAttribute("aria-disabled", String(!temFoco));
    previa.classList.toggle("cx-cinza", !temFoco);
    const sub = previa.querySelector("small");
    if (sub) sub.textContent = temFoco ? "As imagens do Foco e das Prévias, no Início" : "O Foco ainda não chegou ao celular";
  }
  const lote = d.getElementById("dLote");
  if (lote) {
    // (12/12, o cético, achado 13) o menuitemcheckbox só com o aria-checked (o aria-pressed é de botão): o desenharLote grava
    const liga = lote.getAttribute("aria-checked") === "true";
    const sub = lote.querySelector("small");
    if (sub) sub.textContent = liga ? "Ligado: cada linha vira um ninja novo" : "Cada linha vira um ninja novo";   // 18/12: «ninja», como no PC (mais.js)
  }
  const ar = d.getElementById("dArroba");
  if (ar) {
    const n = raiz.Arroba && fn(raiz.Arroba.quantas) ? raiz.Arroba.quantas() : 0;
    const sub = ar.querySelector("small");
    if (sub) sub.textContent = n ? `${n} ${n === 1 ? "ninja marcado" : "ninjas marcados"}: toque para marcar mais` : "Chamar um ninja para a conversa";
  }
  for (const id of ["dMaisAnexoSec", "dEscolher", "dPdfEscolher"]) { const x = d.getElementById(id); if (x) x.classList.toggle("hidden", !anexo); }
  const colar = d.getElementById("dColar");
  if (colar) colar.classList.toggle("hidden", !anexo || opf("podeColarImagem") === false);
  const nota = d.getElementById("dMaisAnexoNota");
  if (nota) { nota.classList.toggle("hidden", anexo); nota.textContent = anexo ? "" : String(opf("semAnexo") || "Para anexar, o PC precisa do Seaninho no celular mais novo."); }
  // a seção «Conversa» só aparece quando tem linha viva (o Hokage); nas outras sessões, o anexo e o texto. (12/12, a rodada
  // 2 do cético) cada seção é um group do menu, com o nome pelo título (aria-labelledby): o group some junto, senão o leitor
  // de tela anunciaria um grupo «Conversa» vazio
  const secConv = d.getElementById("dMaisConvSec");
  if (secConv) secConv.classList.toggle("hidden", !cen);
  const grConv = d.getElementById("dMaisConv");
  if (grConv) grConv.classList.toggle("hidden", !cen);
  // (12/12, o cético) o «+» da faixa do anexo («Mais imagens») abre só as linhas de imagem (Foto ou print e Colar imagem),
  // como o menu do 📎 de antes; o CSS (.cx-so-imagens) esconde o resto sem mexer no hidden de cada linha
  const imagens = E.modo === "imagens";
  f.classList.toggle("cx-so-imagens", imagens);
  f.setAttribute("aria-label", imagens ? "Mais imagens" : "Mais");
}
function mais(abrir, modo) {
  const f = E.folhaMais;
  if (!f) return;
  abrir = !!abrir;
  if (abrir) {
    if (E.aberta === "tx") fecharTx(false);
    E.modo = modo === "imagens" ? "imagens" : "";
    guardarSelecao();
    pintarMais();
  }
  E.aberta = abrir ? "mais" : E.aberta === "mais" ? "" : E.aberta;
  f.classList.toggle("hidden", !abrir);
  f.style.transform = "";
  if (E.op.mais) E.op.mais.setAttribute("aria-expanded", String(abrir));
  fundo(abrir || E.aberta === "tx");
  if (abrir) {
    f.scrollTop = 0;
    E.foco = E.doc.activeElement;
    // com teclado de verdade (ou leitor de tela), o foco vai à 1ª linha; no toque, o teclado do iPhone fica como está
    if (E.porTeclado) { const b = [...f.querySelectorAll("button")].find(x => vivo(x) && x.offsetParent !== null); if (b) b.focus(); }
  }
  pintarChip();   // (melhorias 12/12) o chip «✓ Corrigir» some com a folha aberta e volta ao fechar
}
function fecharMais(devolver) {
  if (E.aberta !== "mais") return mais(false);
  mais(false);
  if (devolver && E.porTeclado && E.op.mais) E.op.mais.focus();
}

// ==== 2. a folha das ações de texto =====================================================================================
function montarTx() {
  const d = E.doc, f = el("div", "cx-folha cx-tx hidden");
  f.id = "dTxFolha";
  f.setAttribute("role", "dialog");
  f.setAttribute("aria-modal", "true");
  f.setAttribute("aria-label", "Ações do texto");
  const pega = el("div", "cx-pega"); pega.setAttribute("aria-hidden", "true"); pega.append(el("span"));
  const corpo = el("div", "cx-tx-corpo");
  f.append(pega, corpo);
  ligarArrasto(f, () => fecharTx(false));
  teclasFolha(f, devolver => (E.est && E.est.fase === "espera") ? cancelar() : fecharTx(devolver));
  f.addEventListener("keydown", e => {   // no cartão: Enter aceita com o foco no Aceitar ou no cartão; num outro botão (o
    // «Copiar o resultado» de quando não cabe), vale o botão (o do PC: a classe cx-aceitar)
    if (!E.est || e.isComposing) return;
    if (e.key === "Enter" && !e.shiftKey && E.est.fase === "antes_depois" && !(e.target.closest && e.target.closest(".cx-b:not(.cx-aceitar)"))) {
      e.preventDefault(); e.stopPropagation(); aceitar();
    }
  });
  E.detalhe.append(f);
  E.tx = f;
  // a tira do Desfazer (a do Gmail), logo acima da caixa
  const tira = el("div", "cx-tira hidden");
  tira.id = "dTxTira";
  tira.setAttribute("role", "status");
  tira.setAttribute("aria-live", "polite");
  const cb = E.campo.closest("#dCompor") || E.campo.parentNode;
  cb.parentNode.insertBefore(tira, cb);
  E.tira = tira;
}
function botao(texto, classe, aoTocar, dica) {
  const b = el("button", "cx-b" + (classe ? " " + classe : ""), texto);
  b.type = "button";
  if (dica) b.setAttribute("aria-label", dica);
  b.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); aoTocar(); });
  return b;
}
function cabecaTx(titulo, sub, comX = true) {
  const h = el("div", "cx-cab");
  const t = el("div", "cx-cab-t");
  t.append(el("b", "cx-tit", titulo));
  if (sub) t.append(el("span", "cx-onde", sub));
  h.append(t);
  if (comX) {
    const x = botao("", "cx-x", () => (E.est && E.est.fase === "espera") ? cancelar() : fecharTx(true), "Fechar");
    x.append(icone("M6 6l12 12M18 6 6 18", "cx-ic-x"));
    h.append(x);
  }
  return h;
}
function linhaTx(it, compacta) {
  const b = el("button", "cx-item" + (compacta ? " cx-quad" : "") + (it.desligado ? " cx-cinza" : ""));
  b.type = "button";
  b.setAttribute("role", "menuitem");
  b.dataset.txAcao = it.id;
  if (it.desligado) b.setAttribute("aria-disabled", "true");
  b.append(icone(ICONES[it.icone]));
  const txt = el("span", "cx-txt");
  txt.append(el("b", "", it.rotulo));
  if (!compacta) txt.append(el("small", "", it.desligado || (it.id === "navegador" ? FRASES.navegador : it.dica)));
  b.append(txt);
  b.setAttribute("aria-label", it.desligado ? `${it.rotulo} (${it.desligado})` : it.rotulo);
  return b;
}
function pintarMenuTx() {
  const s = E.sel || guardarSelecao();
  const ctx = {valor: s.valor, ini: s.ini, fim: s.fim, sinal: sinal(opf("pcs") || [], {online: pc => !!opf("online", pc)}),
    nomePc, temUltima: !!opf("temUltima"), ocupado: false, semIa: !!opf("semIa"), aprovado: aprovadoAgora(), podeColar: !!(raiz.navigator && raiz.navigator.clipboard
      && (fn(raiz.navigator.clipboard.readText) || fn(raiz.navigator.clipboard.read)))};
  const lista = itens(ctx);
  const corpo = E.tx.querySelector(".cx-tx-corpo");
  const grupos = [[]];
  for (const it of lista) { if (it.id === "-") grupos.push([]); else grupos[grupos.length - 1].push(it); }
  // (12/12, o cético, achados 13 e da rodada 2) as linhas são menuitem dentro de group; o menu é um invólucro SÓ com os
  // grupos (o padrão de menu com grupos da WAI-ARIA): o cabeçalho (o título, o «Na caixa inteira · N letras» e o ×) fica
  // fora dele, dentro do diálogo (a folha). Antes o corpo inteiro era o menu e o × virava filho inválido dele. O cartão (a
  // espera, o antes × depois) troca o corpo inteiro: o menu sai junto
  const menu = el("div", "cx-tx-menu");
  menu.setAttribute("role", "menu");
  menu.setAttribute("aria-label", "Ações do texto");
  grupos.forEach((g, i) => {
    const box = el("div", "cx-grupo" + (i === 2 ? " cx-quatro" : "") + (i === 3 ? " cx-rodape" : ""));
    box.setAttribute("role", "group");
    for (const it of g) box.append(linhaTx(it, i === 2));
    menu.append(box);
  });
  corpo.replaceChildren(cabecaTx("Ações do texto", onde(s.valor, s.ini, s.fim)), menu);
  E.tx.setAttribute("aria-label", "Ações do texto");
}
function abrirTx(origem, base) {
  if (!E.tx) return;
  if (E.aberta === "mais") mais(false);
  if (origem !== "mais") guardarSelecao(base);
  largar(E.est);   // (12/12, o cético) a espera de antes não fica pendurada: o pedido dela é cancelado no banco
  E.est = null;
  clearInterval(E.tick);
  pintarMenuTx();
  E.aberta = "tx";
  E.tx.className = "cx-folha cx-tx";
  E.tx.style.transform = "";
  E.tx.scrollTop = 0;
  fundo(true);
  // o teclado do iPhone desce (a folha ganha a tela) e a lupa e o menu do sistema somem; a seleção ficou guardada
  if (origem !== "teclado" && E.doc.activeElement === E.campo && fn(E.campo.blur)) E.campo.blur();
  if (E.porTeclado || origem === "teclado") { const b = E.tx.querySelector(".cx-item:not(.cx-cinza)"); if (b) b.focus(); }
  if (raiz.navigator && fn(raiz.navigator.vibrate) && origem === "toque") { try { raiz.navigator.vibrate(8); } catch (e) { /* sem vibrar */ } }
  pintarChip();
}
function fecharTx(devolver) {
  if (E.est) { clearInterval(E.tick); largar(E.est); E.est = null; }
  if (E.tx) { E.tx.classList.add("hidden"); E.tx.style.transform = ""; }
  if (E.aberta === "tx") E.aberta = "";
  fundo(E.aberta === "mais");
  if (devolver && E.porTeclado) devolverFoco();
  pintarChip();
}
// (12/12, o cético) a espera largada (Cancelar, Esc, o toque fora, outra conversa, a folha aberta de novo) cancela o pedido
// no banco (o cel_cancelar): o que ainda está na fila do PC («novo») não chega ao IA Hub. O que o PC já pegou («escrevendo»)
// segue até o fim lá e segura a linha das ações de texto do agente; o pedido seguinte ganha esse tempo a mais de espera
function largar(est) {
  if (!est || est.fase !== "espera" || est.largado) return;
  est.largado = true;
  if (!est.id) return;
  const linha = opf("pedido", est.id);
  noAr(!!linha && linha.estado !== "novo");
  Promise.resolve().then(() => opf("cancelar", est.id)).catch(() => {});
}
// (12/12, a rodada 2 do cético: a corrida do Cancelar) a página não tem como saber se o PC já pegou o pedido: a linha que ela
// tem é da última volta (até ~3 s atrás; o agente pode ter passado de «novo» para «escrevendo» nesse meio) e o cel_cancelar
// não diz de que estado saiu. Então todo cancelamento com o pedido já no banco conta como «no ar», como no PC: o seguinte
// espera o prazo a mais e o «ocupado» diz a causa certa. `certo`: a página VIU o PC com ele (a nota de sempre na espera);
// sem certeza, a nota só aparece se a espera passa do normal (o «talvez»)
function noAr(certo) {
  const ate = Date.now() + CANCELADO_NO_AR_MS;
  E.canceladoAte = Math.max(E.canceladoAte, ate);
  if (certo) E.canceladoCertoAte = Math.max(E.canceladoCertoAte, ate);
}
// trocou de conversa (o abrir() de outra, o toque numa notificação de outra, o fechar()): nada da ação de texto vai à caixa
// da outra. (12/12, a rodada 2 do cético) quando largou mesmo uma ação (a espera, o antes × depois), a tira diz isso: antes,
// a correção sumia sem nenhuma palavra
function sair() {
  const largou = !!(E.est && ["espera", "antes_depois", "mudou"].includes(E.est.fase));
  if (E.aberta === "mais") mais(false);
  fecharTx(false);
  if (E.tira) { clearTimeout(E.tiraT); E.tira.classList.add("hidden"); E.tira.replaceChildren(); }
  E.sel = null; E.selToque = null; E.toque = null;
  E.chipFora = null;   // (melhorias 12/12) o × do chip valia para a mensagem da outra conversa
  cheia(false);        // (melhorias 12/12) a outra conversa abre com a caixa de sempre
  if (largou) tira(FRASES.outra_conversa);
  pintarChip();
}
function devolverFoco() {
  const c = E.campo, s = E.sel;
  try { c.focus({preventScroll: true}); } catch (e) { c.focus(); }
  if (s && c.value === s.valor && fn(c.setSelectionRange)) c.setSelectionRange(s.ini, s.fim);
}

// ---- trocar o texto da caixa guardando o desfazer do campo (o trocar do PC) ------------------------------------------
// (o do PC, com o conserto do cético de lá: se o insertText andou e a caixa não ficou como devia, o passo dele é desfeito e
// nada é posto à mão por cima, senão o desfazer dobraria o texto; devolve null). O \r\n que vem colado vira \n. Quem chama
// confere antes o limite da caixa (cabeNaCaixa, o maxlength dela): o insertText nunca é cortado pelo maxlength
function trocar(ini, fim, novo) {
  const c = E.campo, antes = c.value;
  novo = semCR(novo);
  const esperado = antes.slice(0, ini) + novo + antes.slice(fim);
  if (!cabeNaCaixa(antes, ini, fim, novo, c.maxLength).cabe) { avisar(`Não cabe: a caixa vai até ${c.maxLength} letras.`, {erro: true}); return null; }
  try { c.focus({preventScroll: true}); } catch (e) { c.focus(); }
  c.setSelectionRange(ini, fim);
  let foi = false;
  try { foi = novo ? E.doc.execCommand("insertText", false, novo) : (ini === fim || E.doc.execCommand("delete")); } catch (e) { foi = false; }
  if (foi && c.value !== esperado) {
    let voltou = false;
    try { voltou = c.value === antes || (E.doc.execCommand("undo") && c.value === antes); } catch (e) { voltou = false; }
    avisar(voltou ? "Não consegui trocar o texto na caixa: ela ficou como estava." : "A troca saiu diferente: confira a caixa.", {erro: true});
    opf("ajustar");
    return null;
  }
  if (!foi) {
    if (fn(c.setRangeText)) { c.value = antes; c.setRangeText(novo, ini, fim, "end"); } else c.value = esperado;
    if (c.value !== esperado) c.value = esperado;
    c.dispatchEvent(new Event("input", {bubbles: true}));
  }
  const cur = ini + novo.length;
  c.setSelectionRange(cur, cur);
  opf("ajustar");
  return {antes, depois: esperado, cur};
}
function tira(texto, comDesfazer) {
  const t = E.tira;
  if (!t) return;
  clearTimeout(E.tiraT);
  t.replaceChildren(el("span", "cx-tira-t", texto));
  if (comDesfazer) t.append(botao("Desfazer", "cx-tira-b", () => desfazer(comDesfazer), "Desfazer: a caixa volta como estava"));
  t.classList.remove("hidden");
  E.tiraT = setTimeout(() => t.classList.add("hidden"), comDesfazer ? DESFAZER_MS : 3500);
}
function desfazer(t) {
  const c = E.campo;
  clearTimeout(E.tiraT);
  E.tira.classList.add("hidden");
  if (c.value !== t.depois) { avisar("A caixa mudou depois da troca: desfaça pelo teclado (ou apague à mão).", {erro: true}); return; }
  try { c.focus({preventScroll: true}); } catch (e) { c.focus(); }
  let foi = false;
  try { foi = E.doc.execCommand("undo"); } catch (e) { foi = false; }
  if (!foi || c.value !== t.antes) {
    c.setSelectionRange(0, c.value.length);
    let ok = false;
    try { ok = t.antes ? E.doc.execCommand("insertText", false, t.antes) : E.doc.execCommand("delete"); } catch (e) { ok = false; }
    if (!ok || c.value !== t.antes) { c.value = t.antes; c.dispatchEvent(new Event("input", {bubbles: true})); }
  }
  opf("ajustar");
  tira("Desfeito: a caixa voltou como estava.");
}

// ---- as ações ---------------------------------------------------------------------------------------------------------
function agir(id) {
  const a = acaoDe(id);
  if (!a) return;
  const s = E.sel || guardarSelecao();
  const b = E.tx && E.tx.querySelector(`[data-tx-acao="${id}"]`);
  if (b && b.getAttribute("aria-disabled") === "true") {
    const sub = b.querySelector("small");
    avisar(sub ? sub.textContent : a.rotulo, {erro: true});
    return;
  }
  if (a.ia) return pedir(id);
  const c = E.campo;
  // a caixa mudou desde que a folha abriu (outra aba, o ditado): vale a de agora
  const atual = c.value === s.valor ? s : {valor: c.value, ini: c.selectionStart || 0, fim: c.selectionEnd || 0};
  const al = alcance(atual.valor, atual.ini, atual.fim);
  if (id === "citar") {
    fecharTx(false);
    if (opf("citarUltima")) tira("Última fala citada acima da caixa: escreva e mande.");
    else avisar(DESLIGADO.sem_mensagem, {erro: true});
    return;
  }
  if (id === "data") {
    // (12/12, o PC) a caixa inteira selecionada não é trocada: a data vai ao fim; um trecho selecionado é trocado, com Desfazer
    fecharTx(false);
    const l = lugarDaData(atual.valor, atual.ini, atual.fim);
    const r = inserirData(atual.valor, l.ini, l.fim, formatarData(new Date(agoraMs())));
    const t = trocar(l.ini, l.fim, r.entra);
    if (!t) return;
    E.campo.setSelectionRange(r.cursor, r.cursor);
    if (l.fim > l.ini) tira("Data e hora no lugar da seleção.", t);
    return;
  }
  if (id === "limpar") {
    // «Limpar a caixa» apaga a caixa inteira, como no PC (o rótulo e a dica do contrato), com o Desfazer
    fecharTx(false);
    const t = trocar(0, atual.valor.length, "");
    if (t) tira("Caixa limpa.", t);
    return;
  }
  if (id === "copiar" || id === "recortar") {
    // o Recortar segue a seleção como está (com a caixa inteira selecionada, ele vale: o «alcance_regra» do contrato)
    const ap = id === "recortar" ? {ini: Math.min(atual.ini, atual.fim), fim: Math.max(atual.ini, atual.fim)} : al;
    const texto = id === "recortar" ? atual.valor.slice(ap.ini, ap.fim) : al.trecho;
    fecharTx(false);
    if (id === "recortar" && !texto) return avisar(DESLIGADO.sem_selecao, {erro: true});
    copiarTexto(texto).then(ok => {
      if (!ok) return avisar("Não consegui copiar: use «Menu do navegador» e o Copiar do sistema.", {erro: true});
      if (id === "recortar") {
        if (E.campo.value !== atual.valor) return avisar("Copiado, mas a caixa mudou: não recortei.", {erro: true});
        const t = trocar(ap.ini, ap.fim, ""); if (t) tira("Recortado.", t);
      } else tira(al.selecao ? "Seleção copiada." : "Texto da caixa copiado.");
    });
    return;
  }
  if (id === "colar") { fecharTx(false); return colar(atual); }
  if (id === "selecionar") {
    fecharTx(false);
    try { c.focus({preventScroll: true}); } catch (e) { c.focus(); }
    c.setSelectionRange(0, c.value.length);
    if (fn(c.select)) c.select();
    return;
  }
  if (id === "navegador") {
    // vale para o próximo toque LONGO (o curto, que sobe o teclado, não gasta) dentro de NATIVO_MS
    fecharTx(false);
    E.nativo = Date.now() + NATIVO_MS;
    tira(FRASES.nativo + ".");
    return;
  }
}
function copiarTexto(texto) {
  const nav = raiz.navigator;
  if (nav && nav.clipboard && fn(nav.clipboard.writeText)) return nav.clipboard.writeText(texto).then(() => true, () => copiarVelho(texto));
  return Promise.resolve(copiarVelho(texto));
}
function copiarVelho(texto) {   // o jeito de antes (o Safari antigo): um campo escondido e o execCommand("copy")
  try {
    const t = el("textarea", "cx-escondido");
    t.value = texto; t.setAttribute("readonly", "");
    E.doc.body.append(t); t.select();
    const ok = E.doc.execCommand("copy"); t.remove();
    return !!ok;
  } catch (e) { return false; }
}
function colar(s) {
  const nav = raiz.navigator, cb = nav && nav.clipboard;
  const pTexto = texto => {
    if (!texto) return avisar("Não há texto copiado para colar.", {erro: true});
    colarTexto(s.ini, s.fim, texto);
  };
  const negado = e => avisar(e && e.name === "NotAllowedError" ? "Não colei: toque em “Colar” no balão que aparece." : "Não consegui ler o que foi copiado.", {erro: true});
  if (!cb) return avisar(FRASES.sem_colar + ".", {erro: true});
  // a leitura começa ainda no toque (sem await antes: o Safari exige o gesto); imagem copiada vira anexo
  if (fn(cb.read)) {
    let leitura;
    try { leitura = cb.read(); } catch (e) { leitura = Promise.reject(e); }
    return leitura.then(async lista => {
      const temImagem = (lista || []).some(it => (it.types || []).some(t => /^image\//.test(t)));
      if (temImagem && fn(E.op.imagensDosItens) && fn(E.op.colarImagem)) {
        const imgs = await E.op.imagensDosItens(lista);
        if (imgs && imgs.length) return E.op.colarImagem(imgs);
      }
      for (const it of lista || []) {
        if ((it.types || []).includes("text/plain")) return pTexto(await (await it.getType("text/plain")).text());
      }
      return pTexto("");
    }).catch(e => (fn(cb.readText) && (!e || e.name !== "NotAllowedError")) ? cb.readText().then(pTexto, negado) : negado(e));
  }
  if (fn(cb.readText)) { let l; try { l = cb.readText(); } catch (e) { l = Promise.reject(e); } return l.then(pTexto, negado); }
  return avisar(FRASES.sem_colar + ".", {erro: true});
}
// (12/12, o colarTexto do PC) como o colar do sistema: o que passa do limite da caixa (o maxlength) fica de fora, com o aviso
function colarTexto(ini, fim, t) {
  const c = E.campo, max = c.maxLength;
  t = semCR(t);
  if (cabeNaCaixa(c.value, ini, fim, t, max).cabe) return trocar(ini, fim, t);
  const parte = cortar(t, max - (c.value.length - (fim - ini)));
  if (!parte) return avisar(`A caixa está cheia (${max} letras): nada foi colado.`, {erro: true});
  if (trocar(ini, fim, parte)) avisar(`Colei só o que cabe: a caixa vai até ${max} letras.`, {erro: true});
}

// ---- 3. a IA: o pedido ao PC e o cartão antes × depois -------------------------------------------------------------------
function pedir(id, base) {
  const a = acaoDe(id);
  if (!a) return;
  const s = base ? base : (() => { const x = E.sel || guardarSelecao(); return {...alcance(x.valor, x.ini, x.fim), original: x.valor}; })();
  if (opf("semIa")) return avisar(FRASES.sem_ia + ".", {erro: true});
  if (aprovadoAgora() === false) return avisar(FRASES.nao_aprovado + ".", {erro: true});
  if (!String(s.trecho || "").trim()) return avisar(DESLIGADO.sem_texto, {erro: true});
  if (letras(s.trecho) > TEXTO_MAX) return avisar(CAUSAS.grande.frase, {erro: true});
  if (!cabePedido(id, s.trecho)) return avisar(FRASES.grande_pedido + ".", {erro: true});
  const sn = sinal(opf("pcs") || [], {online: pc => !!opf("online", pc)});
  largar(E.est);
  // o pedido cancelado que o PC ainda termina segura a linha dele: esta espera ganha esse tempo a mais antes do «não respondeu»
  const prazo = SEM_RESPOSTA_MS + Math.max(0, E.canceladoAte - Date.now());
  const est = {fase: "espera", acao: id, ini: s.ini, fim: s.fim, original: s.original, trecho: s.trecho, selecao: !!s.selecao,
    pc: sn ? sn.pc : "", t0: Date.now(), id: "", passo: "mandando", r: null, novo: "", prazo,
    conversa: String(opf("conversa") || ""), atras: E.canceladoAte > Date.now(), atrasCerto: E.canceladoCertoAte > Date.now()};
  E.est = est;
  E.aberta = "tx";
  E.tx.classList.remove("hidden");
  fundo(true);
  pintarChip();   // (melhorias 12/12) o chip some com o cartão (a espera, o antes × depois, o erro)
  if (!sn) return chegou(est, {ok: false, causa: "servidor", frase: FRASES.sem_pc + "."}, false);
  if (!sn.online) return chegou(est, {ok: false, causa: "servidor", frase: FRASES.desligado(nomePc(sn.pc))});
  pintarCartao();
  clearInterval(E.tick);
  E.tick = setInterval(() => checar(est), 1000);
  Promise.resolve().then(() => E.op.pedir(sn.pc, pedido(id, s.trecho, agoraMs()))).then(pid => {
    // largado antes de o banco devolver o id (o Cancelar logo depois do toque): cancela agora, senão o PC faria assim mesmo
    // (e conta como «no ar», sem certeza: o PC pode tê-lo pegado entre o cel_pedir e o cel_cancelar)
    if (E.est !== est) { if (est.largado && pid) { noAr(false); Promise.resolve().then(() => opf("cancelar", String(pid))).catch(() => {}); } return; }
    est.id = String(pid || "");
    if (!est.id) throw new Error("o banco não devolveu o pedido");
    est.passo = "andando";
    opf("volta");
    pintarCartao();
  }).catch(e => { if (E.est === est) chegou(est, {ok: false, causa: "servidor", frase: `${FRASES.nao_saiu}: ${opf("motivo", e) || (e && e.message) || "sem rede"}.`}); });
}
function checar(est) {
  if (E.est !== est || est.fase !== "espera") return;
  if (outraConversa(est)) return largarPorConversa(est);
  if (est.id) {
    const r = daLinha(opf("pedido", est.id), nomePc(est.pc));
    if (r) return chegou(est, r);
    // enquanto espera, a volta leve a cada 3 s (a de sempre é a cada ~4 s): a resposta aparece logo que o PC a grava
    if (Date.now() - (est.ultVolta || 0) > 3000) { est.ultVolta = Date.now(); opf("volta"); }
    if (Date.now() - est.t0 > (est.prazo || SEM_RESPOSTA_MS)) return chegou(est, {ok: false, causa: "servidor", frase: FRASES.sem_resposta(nomePc(est.pc))});
  }
  const t = E.tx && E.tx.querySelector(".cx-esp-t");
  if (t) t.textContent = esperaTexto(est);
}
function esperaTexto(est) {
  const a = acaoDe(est.acao), agora = Date.now();
  const s = `${a.espera} ${segundosDe(agora - est.t0)} s`;
  if (!est.atras || E.canceladoAte <= agora) return s;
  // o que a página viu com o PC: a nota já; o cancelado sem certeza: só quando a espera passa do normal (o «talvez»)
  if (est.atrasCerto && E.canceladoCertoAte > agora) return `${s} (o PC termina antes o que você cancelou)`;
  return agora - est.t0 >= TALVEZ_NO_AR_MS ? `${s} ${FRASES.talvez_no_ar}` : s;
}
// (12/12, o cético) a resposta é da conversa em que a ação foi pedida: em outra, nada vai à caixa
const outraConversa = est => !!est && fn(E.op && E.op.conversa) && String(opf("conversa") || "") !== est.conversa;
function largarPorConversa(est) {
  if (E.est !== est) return;
  fecharTx(false);
  tira(FRASES.outra_conversa);
}
function chegou(est, r, tentar = true) {
  if (E.est !== est) return;
  if (outraConversa(est)) return largarPorConversa(est);
  clearInterval(E.tick);
  est.r = r;
  const lr = lerResposta(r, est.acao);
  if (lr.cartao === "erro") {
    est.fase = "erro"; est.semTentar = !tentar;
    // (12/12, o do PC) o «ocupado» da rota com um pedido cancelado ainda no ar (o PC já o tinha pegado): a causa certa
    if (r && r.causa === "limite" && r.frase === FRASE_OCUPADO && E.canceladoAte > Date.now()) est.frase = FRASE_CANCELADO_NO_AR;
    pintarCartao();
    return;
  }
  if (lr.cartao === "igual") {
    est.fase = "igual"; pintarCartao();
    setTimeout(() => { if (E.est === est) fecharTx(false); }, 4000);
    return;
  }
  est.novo = String(r.texto == null ? "" : r.texto);
  est.fase = E.campo.value === est.original ? "antes_depois" : "mudou";
  pintarCartao();
  const sim = E.tx.querySelector(".cx-sim");
  if (sim && est.fase === "antes_depois" && E.porTeclado) sim.focus();
}
// o antes × depois sai uma vez por resposta (o diff de um texto longo custa): o «mudou» repinta o cartão a cada letra que
// ele digita e reaproveita o mesmo parágrafo (o do PC)
function pintarDiff(antes, depois) {
  const est = E.est;
  if (est && est.diffEl && est.diffDe === depois) return est.diffEl;
  const p = el("p", "cx-diff");
  for (const [k, t] of diff(antes, depois)) {
    if (k === "=") p.append(E.doc.createTextNode(t));
    else p.append(el(k === "-" ? "del" : "ins", k === "-" ? "cx-sai" : "cx-entra", t));
  }
  p.setAttribute("aria-label", "Antes e depois: o riscado sai, o destacado entra");
  if (est) { est.diffEl = p; est.diffDe = depois; }
  return p;
}
// onde o resultado entraria agora: o lugar de antes com a caixa igual; com a caixa mudada, o trecho de antes onde ele estiver
function lugarAgora(est) {
  if (!est) return null;
  return E.campo.value === est.original ? {ini: est.ini, fim: est.fim} : acharTrecho(est);
}
// o resultado cabe na caixa (o maxlength dela)? {total, cabe, max}
function cabeAgora(est, lugar) {
  const max = E.campo.maxLength;
  return {...cabeNaCaixa(E.campo.value, lugar.ini, lugar.fim, est.novo, max), max};
}
function pintarCartao() {
  const est = E.est, f = E.tx;
  if (!est || !f) return;
  const a = acaoDe(est.acao), corpo = f.querySelector(".cx-tx-corpo");
  f.className = "cx-folha cx-tx cx-f-" + est.fase;   // cx-f-*: o nome da fase não pisa no .cx-erro e no .cx-espera de dentro
  f.setAttribute("aria-label", a.rotulo);   // o cartão não é menu (o achado 13): o corpo troca inteiro e o .cx-tx-menu sai
  const sub = (est.selecao ? "na seleção" : "na caixa inteira") + (est.pc ? ` · pelo ${nomePc(est.pc)}` : "");
  const filhos = [];
  if (est.fase === "espera") {
    filhos.push(cabecaTx(a.rotulo, sub));
    const linha = el("div", "cx-espera");
    linha.setAttribute("role", "status");
    linha.append(el("span", "cx-roda"), el("span", "cx-esp-t", esperaTexto(est)));
    filhos.push(linha);
    const orig = el("p", "cx-orig", est.trecho.length > 600 ? est.trecho.slice(0, 600) + "…" : est.trecho);
    filhos.push(orig, rodape([botao("Cancelar", "", cancelar, "Cancelar: a caixa fica como está")]));
  } else if (est.fase === "igual") {
    filhos.push(cabecaTx(a.rotulo, [sub, meta(est.r)].filter(Boolean).join(" · ")), el("p", "cx-igual", lerResposta(est.r, est.acao).frase));
  } else if (est.fase === "erro") {
    const lr = lerResposta(est.r, est.acao), bts = [];
    filhos.push(cabecaTx(a.rotulo, sub));
    const p = el("p", "cx-erro", est.frase || lr.frase);
    p.setAttribute("role", "alert");
    filhos.push(p);
    if (lr.tentar && !est.semTentar) bts.push(botao("Tentar de novo", "cx-sim", () => pedir(est.acao, est), "Pedir de novo ao IA Hub"));
    bts.push(botao("Fechar", "", () => fecharTx(true), "Fechar"));
    filhos.push(rodape(bts));
  } else {
    filhos.push(cabecaTx(a.rotulo, [sub, meta(est.r)].filter(Boolean).join(" · ")));
    // (12/12, o do PC) o lugar e o limite são lidos agora (o «mudou» repinta a cada letra): «Aplicar mesmo assim» só
    // aparece quando o trecho de antes ainda está na caixa, e nenhum botão troca o texto se a caixa passaria do limite dela
    const lugar = lugarAgora(est), cab = lugar ? cabeAgora(est, lugar) : null;
    if (est.fase === "mudou") filhos.push(el("p", "cx-nota", lugar ? "A caixa mudou enquanto a IA trabalhava: confira antes de aplicar."
      : "A caixa mudou enquanto a IA trabalhava e o trecho de antes não está mais nela: copie o resultado, se quiser."));
    if (cab && !cab.cabe) filhos.push(el("p", "cx-nota cx-excede",
      `Com o resultado, a caixa ficaria com ${cab.total} letras e o limite é ${cab.max}: copie o resultado ou use a ação num trecho menor.`));
    // (12/12, o cético) o «Confira» da rota (a IA mexeu em link, @, número ou caminho), como o cartão do PC
    const aviso = avisoDe(est.r);
    if (aviso) { const p = el("p", "cx-nota cx-confira", aviso); p.setAttribute("role", "note"); filhos.push(p); }
    filhos.push(pintarDiff(est.trecho, est.novo));
    const bts = [];
    const copiarRes = principal => botao("Copiar o resultado", principal ? "cx-sim" : "", () => copiarTexto(est.novo).then(ok => ok ? tira("Resultado copiado.")
      : avisar("Não consegui copiar.", {erro: true})), "Copiar o texto novo");
    if (cab && !cab.cabe) bts.push(copiarRes(true));
    else if (est.fase === "mudou") {
      if (lugar) bts.push(botao("Aplicar mesmo assim", "cx-sim", aplicarMesmoAssim, "Trocar o trecho de antes pelo novo"));
      bts.push(copiarRes(!lugar));
    } else {
      bts.push(botao("Aceitar", "cx-sim cx-aceitar", () => aceitar(), "Aceitar: troca o texto na caixa, com Desfazer"));
    }
    bts.push(botao("Descartar", "", () => fecharTx(true), "Descartar: a caixa fica como está"));
    bts.push(botao("Tentar de novo", "cx-mais", () => pedir(est.acao, est), "Pedir outra versão"));
    filhos.push(rodape(bts));
  }
  corpo.replaceChildren(...filhos);
  // (12/12, o do PC) o erro não rouba o foco de quem escreve: o foco vai ao botão só com o teclado de verdade, com a caixa
  // igual à do pedido e sem o foco nela (senão as letras somem e o Espaço pede de novo ao Hub)
  if (est.fase === "erro" && E.porTeclado && E.campo.value === est.original && E.doc.activeElement !== E.campo) {
    const b = corpo.querySelector(".cx-pe .cx-b");
    if (b) b.focus({preventScroll: true});
  }
}
// o lugar é procurado NA HORA do toque (entre o cartão e o toque ele pode ter escrito mais): o aplicarMesmoAssim do PC
function aplicarMesmoAssim() {
  const est = E.est;
  if (!est) return;
  const onde = acharTrecho(est);
  if (!onde) { pintarCartao(); avisar("O trecho de antes não está mais na caixa: copie o resultado.", {erro: true}); return; }
  aceitar(onde);
}
function rodape(bts) { const p = el("div", "cx-pe"); p.append(...bts); return p; }
function cancelar() {
  fecharTx(true);   // o fecharTx larga a espera: o pedido é cancelado no banco (cel_cancelar)
  tira("Cancelado: a caixa ficou como estava.");
}
// a caixa mudou durante a espera: o trecho de antes ainda está lá? (no mesmo lugar, ou uma vez só em outro) — o do PC
function acharTrecho(est) {
  const v = E.campo.value;
  if (v.slice(est.ini, est.fim) === est.trecho && (!est.selecao ? v === est.trecho : true)) return {ini: est.ini, fim: est.fim};
  const k = est.trecho ? v.indexOf(est.trecho) : -1;
  if (k >= 0 && v.indexOf(est.trecho, k + 1) < 0) return {ini: k, fim: k + est.trecho.length};
  return null;
}
function aceitar(onde) {
  const est = E.est;
  if (!est || !est.novo && est.novo !== "") return;
  if (outraConversa(est)) return largarPorConversa(est);
  // o lugar é procurado na hora do toque, como o aplicarMesmoAssim do PC (entre o cartão e o toque a caixa pode ter mudado)
  const lugar = onde || lugarAgora(est);
  if (!lugar) { est.fase = "mudou"; pintarCartao(); avisar("O trecho de antes não está mais na caixa: copie o resultado.", {erro: true}); return; }
  // passa do limite da caixa: o cartão fica (com «Copiar o resultado»), nada é trocado (o do PC)
  const cab = cabeAgora(est, lugar);
  if (!cab.cabe) { pintarCartao(); avisar(`Não cabe: a caixa ficaria com ${cab.total} letras e o limite é ${cab.max}.`, {erro: true}); return; }
  const a = acaoDe(est.acao), novo = est.novo;
  fecharTx(false);
  const t = trocar(lugar.ini, lugar.fim, novo);
  if (t) tira(`${a.rotulo}: feito.`, t);
}

// ==== 4. o chip «✓ Corrigir» de 1 toque (12/12, a passada de melhorias) ===================================================
// Mora na fileira das sugestões (#dSugestoes, logo depois do ✨ Melhorar); o index.html refaz a fileira quando as sugestões
// da sessão mudam, e o pintarChip põe o chip de volta. Aparece pela regra do contrato (sugereCorrigir) e só quando a ação
// «corrigir» vale agora (o PC com o agente ligado, este celular aprovado, a conversa não pessoal): um chip que só daria erro
// não aparece. Some com a folha ou o cartão abertos e ao mandar (a caixa esvazia); o × o esconde para aquela mensagem
function montarChip() {
  const g = el("span", "cx-sugc hidden");
  g.id = "dSugCorrigir";
  g.setAttribute("role", "group");
  g.setAttribute("aria-label", "Sugestão: corrigir o texto");
  const b = el("button", "cx-sugc-b", SUGERIR.rotulo);
  b.type = "button";
  b.title = SUGERIR.dica;
  b.setAttribute("aria-label", SUGERIR.dica);
  const x = el("button", "cx-sugc-x");
  x.type = "button";
  x.title = "Não sugerir para este texto";
  x.setAttribute("aria-label", "Não sugerir corrigir para este texto");
  x.append(icone("M7 7l10 10M17 7 7 17", "cx-ic-x"));
  // o × não tira o foco da caixa (o teclado fica); o toque no chip, sim (a folha do cartão ganha a tela, como o toque longo)
  // (o mousedown, não o pointerdown: cancelar o pointerdown não segura o foco no Chromium)
  x.addEventListener("mousedown", e => e.preventDefault());
  x.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); E.chipFora = E.campo.value; pintarChip(); });
  b.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); tocarChip(); });
  g.append(b, x);
  E.chip = g;
}
// a ação «corrigir» vale agora para a caixa inteira? ("" = vale; senão, o porquê da linha cinza da folha)
function porqueSemCorrigir(valor) {
  const n = String(valor || "").length;
  const it = itens({valor, ini: n, fim: n, sinal: sinal(opf("pcs") || [], {online: pc => !!opf("online", pc)}), nomePc,
    semIa: !!opf("semIa"), aprovado: aprovadoAgora()}).find(i => i.id === "corrigir");
  return it ? it.desligado : "";
}
function pintarChip() {
  const g = E.chip, fila = E.doc && E.doc.getElementById("dSugestoes");
  if (!g || !fila) return;
  if (g.parentNode !== fila) {
    const m = fila.querySelector("#melhorar");
    if (m) m.after(g); else fila.prepend(g);
  }
  const v = E.campo.value;
  if (E.chipFora != null && !mesmaMensagem(E.chipFora, v)) E.chipFora = null;   // outra mensagem: o × de antes não vale
  const ver = !E.aberta && !E.est && E.chipFora == null && sugereCorrigir(v) && !porqueSemCorrigir(v);
  g.classList.toggle("hidden", !ver);
}
// o toque: a ação «corrigir» de sempre, na caixa inteira (o chip olhou a caixa inteira), com o cartão antes × depois
function tocarChip() {
  const v = E.campo.value;
  if (!sugereCorrigir(v)) return pintarChip();
  E.chipFora = v;   // a mesma mensagem não ganha o chip de novo (nem depois do Aceitar, nem do Descartar)
  E.sel = {valor: v, ini: v.length, fim: v.length};
  if (E.tx) pintarMenuTx();   // o agir lê o cinza da linha da folha: pintada agora, com a caixa de agora
  if (E.doc.activeElement === E.campo && fn(E.campo.blur)) E.campo.blur();
  agir("corrigir");
  pintarChip();
}

// ==== 5. a caixa cheia ⤢ para o ditado longo (12/12, a passada de melhorias) ================================================
// O ⤢ mora no canto de cima, à direita, da própria caixa (.caixa, o #dCaixaCheia); o toque abre a MESMA caixa (o mesmo
// #texto: só a classe cx-cheia no #detalhe) em quase tela cheia, entre o topo da conversa e o enviar. O #detalhe já segue a
// tela visível do iPhone (o visualViewport do ajustarAltura): com o teclado aberto, a caixa cheia fica logo acima dele. O ⤡
// volta. O botão não tira o foco da caixa (o mousedown cancelado: o teclado fica) e nunca manda nada; mandar (o de sempre)
// e trocar de conversa voltam a caixa ao tamanho de sempre
const maxCaixa = () => {
  const m = parseFloat(fn(raiz.getComputedStyle) ? raiz.getComputedStyle(E.campo).maxHeight : "");
  return Number.isFinite(m) && m > 0 ? m : Infinity;
};
function medirCaixa() {   // a altura de sempre (a do ajustarCaixa do index.html): cresce com o texto até o teto
  const t = E.campo, m = maxCaixa();
  // (o cético) escondida (a enquete, a permissão: o #dCompor some), ela mediria 0; o ajustarCaixa mede quando ela volta
  if (fn(t.getClientRects) && !t.getClientRects().length) return;
  t.style.height = "auto";
  t.style.height = (Number.isFinite(m) ? Math.min(m, t.scrollHeight) : t.scrollHeight) + "px";
}
function montarCheia() {
  const caixa = E.campo.closest ? E.campo.closest(".caixa") : null;
  if (!caixa) return;
  const b = el("button", "cx-cheia-b hidden");
  b.type = "button";
  b.id = "dCaixaCheia";
  b.setAttribute("aria-controls", E.campo.id || "texto");
  b.setAttribute("aria-expanded", "false");
  b.addEventListener("mousedown", e => e.preventDefault());
  b.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); cheia(!E.cheia); });
  caixa.append(b);
  E.cheiaB = b;
  E.caixa = caixa;
}
function pintarCheia() {
  const b = E.cheiaB, t = E.campo;
  if (!b || !t) return;
  const modo = estadoCheia(t.scrollHeight, maxCaixa(), E.cheia);
  if (b.dataset.modo !== modo) {
    b.dataset.modo = modo;
    if (modo) {
      const f = CHEIA[modo];
      b.replaceChildren(icone(ICONES_CHEIA[modo], "cx-cheia-ic"));
      b.setAttribute("aria-label", f.rotulo);
      b.title = f.dica;
      b.setAttribute("aria-expanded", String(modo === "fechar"));
    }
  }
  const via = !b.classList.contains("hidden");
  b.classList.toggle("hidden", !modo);
  E.caixa.classList.toggle("cx-com-cheia", !!modo);
  // o ⤢ some (o texto voltou a caber): sem a folga dele à direita, a quebra muda e a altura se mede de novo
  if (via && !modo && !E.cheia) medirCaixa();
}
// o cursor no fim (o ditado): a caixa mostra o fim, aberta, de volta ou com o teclado subindo (o navegador não rola sozinho
// até o cursor quando só a altura da caixa muda)
function seguirCursor() {
  const t = E.campo;
  if (t && (t.selectionEnd == null || t.selectionEnd >= t.value.length)) t.scrollTop = t.scrollHeight;
}
// (o cético) uma lista aberta em cima da caixa, no #dCompor (a do @, a #dArrobaLista; a das últimas do 🕓, a #dHistLista):
// as duas são listbox e ficam com o Esc delas (o historico.js ouve no campo, depois do ouvinte de captura da caixa cheia)
function listaNaCaixa() {
  const c = E.campo && E.campo.closest ? (E.campo.closest("#dCompor") || E.campo.parentNode) : null;
  if (!c || !fn(c.querySelectorAll)) return false;
  for (const l of c.querySelectorAll('[role="listbox"]')) if (!l.classList.contains("hidden")) return true;
  return false;
}
function cheia(abrir) {
  abrir = !!abrir;
  if (!E.campo || !E.detalhe || abrir === E.cheia) return pintarCheia();
  const t = E.campo, msgs = E.doc.getElementById("dMsgs"), focada = E.doc.activeElement === t;
  if (abrir && msgs) E.cheiaFim = msgs.scrollHeight - msgs.scrollTop - msgs.clientHeight;   // a conversa: onde estava (do fim)
  E.cheia = abrir;
  E.detalhe.classList.toggle("cx-cheia", abrir);
  if (!abrir) {
    medirCaixa();
    if (msgs && E.cheiaFim != null) msgs.scrollTop = Math.max(0, msgs.scrollHeight - msgs.clientHeight - E.cheiaFim);
    E.cheiaFim = null;
  }
  seguirCursor();
  pintarCheia();
  if (focada && E.doc.activeElement !== t) { try { t.focus({preventScroll: true}); } catch (e) { /* sem foco */ } }
}

// ==== o gesto na caixa: o toque longo (iPhone) e o botão direito (Android, mouse) ==========================================
function ligarGesto(c) {
  // o toque do «Menu do navegador» (E.nativo valendo): só o LONGO gasta (o curto, que sobe o teclado depois da folha, não)
  let toqueNativo = 0;
  const gastarNativo = () => { E.nativo = 0; toqueNativo = 0; };
  c.addEventListener("touchstart", e => {
    const t = e.touches && e.touches[0];
    if (!t || e.touches.length !== 1) { E.toque = null; c.classList.remove("cx-segurando"); return; }
    E.porTeclado = false;
    if (E.nativo && !nativoVale(E.nativo, Date.now())) E.nativo = 0;
    if (E.nativo) { E.toque = null; toqueNativo = Date.now(); return; }   // o «Menu do navegador»: este toque fica com o sistema
    // (12/12, o cético) a seleção do COMEÇO do toque: o Android seleciona a palavra sob o dedo antes de soltar o contextmenu,
    // e o iPhone mexe o cursor com a lupa; vale a que ele tinha antes de tocar
    E.selToque = fotoSelecao();
    E.toque = {x: t.clientX, y: t.clientY, t: Date.now(), longe: false, abriu: false,
      tm: setTimeout(() => { if (E.toque && !E.toque.longe) c.classList.add("cx-segurando"); }, GESTO_MS)};
  }, {passive: true});
  c.addEventListener("touchmove", e => {
    const q = E.toque, t = e.touches && e.touches[0];
    if (!q || !t) return;
    if (Math.hypot(t.clientX - q.x, t.clientY - q.y) > GESTO_PX) { q.longe = true; clearTimeout(q.tm); c.classList.remove("cx-segurando"); }
  }, {passive: true});
  c.addEventListener("touchend", e => {
    const q = E.toque;
    E.toque = null;
    c.classList.remove("cx-segurando");
    if (!q) {
      // o toque do sistema: o longo gastou o «Menu do navegador» (o contextmenu do Android já gasta antes, sem esperar)
      if (E.nativo && toqueNativo && Date.now() - toqueNativo >= GESTO_MS) setTimeout(gastarNativo, 600);
      toqueNativo = 0;
      return;
    }
    clearTimeout(q.tm);
    const t = e.changedTouches && e.changedTouches[0];
    if (q.abriu) { if (e.cancelable) e.preventDefault(); return; }
    if (!q.longe && t && toqueLongo(q, {x: t.clientX, y: t.clientY}, Date.now() - q.t)) {
      if (e.cancelable) e.preventDefault();   // sem o foco e o clique de soltar: o teclado não sobe por cima da folha
      abrirTx("toque", E.selToque);
    }
  }, {passive: false});
  // (12/12, o cético) o iPhone pode trocar o touchend pelo touchcancel quando a lupa ou a seleção do sistema assume o toque
  // longo: com o dedo parado por GESTO_MS ou mais (e sem o contextmenu ter aberto), abre do mesmo jeito. Antes disso, nada
  c.addEventListener("touchcancel", () => {
    const q = E.toque;
    E.toque = null;
    c.classList.remove("cx-segurando");
    if (!q) { if (E.nativo && toqueNativo && Date.now() - toqueNativo >= GESTO_MS) setTimeout(gastarNativo, 600); toqueNativo = 0; return; }
    clearTimeout(q.tm);
    if (!q.abriu && !q.longe && Date.now() - q.t >= GESTO_MS) abrirTx("toque", E.selToque);
  });
  // o botão direito (e o toque longo do Android, que solta o contextmenu): a nossa folha; Shift ou o «Menu do navegador»: o
  // menu do sistema, uma vez
  c.addEventListener("contextmenu", e => {
    if (e.shiftKey) return;
    // (12/12, o do PC: caixaCoberta) com uma tela por cima da caixa (o Shift+F10 e a tecla Menu com o foco preso nela, por
    // baixo do visor), fica o menu do navegador: a folha não abre por baixo da tela
    if (coberta(c)) return;
    if (E.nativo && nativoVale(E.nativo, Date.now())) { gastarNativo(); return; }
    E.nativo = 0;
    e.preventDefault();
    const q = E.toque;
    if (q) { q.abriu = true; clearTimeout(q.tm); c.classList.remove("cx-segurando"); }
    abrirTx(q ? "toque" : "contexto", q ? E.selToque : null);
  });
}

// ==== ligar ===============================================================================================================
function ligar(op) {
  E.op = op || {};
  const doc = (op && op.doc) || raiz.document;
  if (!doc || E.doc) return;
  E.doc = doc;
  E.campo = op.campo || doc.getElementById("texto");
  E.folhaMais = op.folha || doc.getElementById("dMenuAnexo");
  E.detalhe = op.detalhe || doc.getElementById("detalhe");
  if (!E.campo || !E.folhaMais || !E.detalhe) return;
  // o fundo escuro (o toque fora fecha) e os ícones das linhas do «+»
  E.fundo = doc.getElementById("dMaisFundo");
  if (!E.fundo) { E.fundo = el("div", "cx-fundo hidden"); E.fundo.id = "dMaisFundo"; E.detalhe.append(E.fundo); }
  E.fundo.setAttribute("aria-hidden", "true");
  E.fundo.addEventListener("click", e => {
    e.preventDefault(); e.stopPropagation();
    if (E.aberta === "tx") return (E.est && E.est.fase === "espera") ? cancelar() : fecharTx(true);
    fecharMais(true);
  });
  for (const s of E.folhaMais.querySelectorAll("[data-cx-ic]")) s.replaceWith(icone(ICONES_MAIS[s.dataset.cxIc], "cx-ic"));
  if (E.op.mais) { E.op.mais.replaceChildren(icone(ICONES_MAIS.mais, "cx-mais-ic")); }
  ligarArrasto(E.folhaMais, () => fecharMais(false));
  teclasFolha(E.folhaMais, devolver => fecharMais(devolver));
  // as linhas do «+»: o que cada uma fazia continua (os ouvintes de sempre); aqui só fecha a folha depois
  E.folhaMais.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("button");
    if (!b || !E.folhaMais.contains(b)) return;
    if (b.id === "dMaisPrevia") {
      e.preventDefault();
      if (b.getAttribute("aria-disabled") === "true") return avisar("O Foco ainda não chegou ao celular: as Prévias aparecem no Início quando o PC publicar.", {erro: true});
      mais(false);
      return opf("irPrevias");
    }
    if (b.id === "dMaisAcoes") { e.preventDefault(); return abrirTx("mais"); }
    // o Lote, o @ e o anexo: o ouvinte de cada um roda primeiro (está no próprio botão); a folha fecha logo depois
    setTimeout(() => { if (E.aberta === "mais") mais(false); }, 0);
  });
  montarTx();
  montarChip();   // (melhorias 12/12) o chip «✓ Corrigir» (entra na fileira #dSugestoes no pintarChip)
  montarCheia();  // (melhorias 12/12) o ⤢ da caixa cheia, no canto da caixa
  // (o ajustarAltura do index.html, que segue o teclado, roda antes: este ouvinte entra depois do dele)
  if (raiz.visualViewport && fn(raiz.visualViewport.addEventListener)) raiz.visualViewport.addEventListener("resize", () => { if (E.cheia) seguirCursor(); });
  E.tx.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("[data-tx-acao]");
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    agir(b.dataset.txAcao);
  });
  ligarGesto(E.campo);
  // teclado de verdade (o iPad com teclado, o Android com mouse): o foco vai às linhas; no toque, não
  doc.addEventListener("keydown", e => {
    if (e.key === "Tab" || e.key.startsWith("Arrow") || e.key === "Enter" || e.key === " ") E.porTeclado = true;
    if (e.key === "Escape" && E.aberta) {
      // (12/12, o do PC) a tela aberta por cima da folha (o visor, a tela cheia, a folha de outra parte) fica com o Esc dela
      if (coberta(E.aberta === "tx" ? E.tx : E.folhaMais)) return;
      e.preventDefault(); e.stopPropagation();
      if (E.aberta === "tx") return (E.est && E.est.fase === "espera") ? cancelar() : fecharTx(true);
      return fecharMais(true);
    }
    // (melhorias 12/12) o Esc na caixa cheia (o teclado de verdade) a volta ao tamanho de sempre; com uma tela por cima, é dela,
    // e (o cético) com a lista do @ ou a das últimas (o 🕓) aberta em cima da caixa também: um Esc fecha a de cima, o outro a
    // caixa. O arroba.js ouve na captura do documento ANTES deste (já fechou a lista e cancelou o Esc: o defaultPrevented); o
    // historico.js ouve no campo, DEPOIS (a lista ainda está aberta: o listaNaCaixa)
    if (e.key === "Escape" && E.cheia && !e.defaultPrevented && !coberta(E.campo) && !listaNaCaixa()) {
      e.preventDefault(); e.stopPropagation(); return cheia(false);
    }
    // Shift+F10 e a tecla Menu na caixa (o botão direito do teclado); com uma tela por cima da caixa, fica o do navegador
    if (e.target === E.campo && (e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey)) && !coberta(E.campo)) {
      e.preventDefault(); E.porTeclado = true; abrirTx("teclado");
    }
  }, true);
  doc.addEventListener("pointerdown", () => { E.porTeclado = false; }, true);
  // ele escreveu na caixa com o antes × depois aberto (o teclado de verdade, o ditado): o cartão avisa que a caixa mudou (não
  // atropela); no «mudou», cada letra repinta o cartão (o «Aplicar mesmo assim» e o limite seguem a caixa de agora; o do PC)
  E.campo.addEventListener("input", () => {
    pintarChip();   // (melhorias 12/12) cada letra (e o ditado) reavalia o chip «✓ Corrigir»
    const est = E.est;
    if (!est || E.aberta !== "tx") return;
    if (est.fase === "antes_depois" && E.campo.value !== est.original) { est.fase = "mudou"; pintarCartao(); }
    else if (est.fase === "mudou") pintarCartao();
  });
  pintarChip();
}
// (12/12, o do PC: mandar fecha o cartão) a caixa saiu (o mandar() do index.html, o PDF, o editor de marcas): o antes × depois
// de antes não vale mais, e a espera também cai (cancelada no banco) quando foi o texto da caixa que saiu; sem texto (uma
// imagem sozinha), a espera fica. (melhorias 12/12) O chip «✓ Corrigir» some ao mandar (a caixa esvaziou)
function mandou(texto) {
  const est = E.est;
  if (est && !(est.fase === "espera" && !String(texto == null ? "" : texto).trim())) fecharTx(false);
  cheia(false);   // (melhorias 12/12) mandou: a caixa cheia volta ao tamanho de sempre (a do WhatsApp, depois do enviar)
  pintarChip();
}
// (melhorias 12/12) o que a caixa mostra em volta dela, pelo texto e pela altura de agora: o index.html chama no ajustarCaixa
// (cada letra, o ditado, o abrir de uma conversa, o mandar): o chip «✓ Corrigir» e o ⤢ da caixa cheia
function pintarCaixa() {
  pintarChip();
  pintarCheia();
}

// (12/12, o cético) o «+» da faixa do anexo («Mais imagens»): as linhas de imagem (Foto ou print, Colar imagem), como o menu
// do 📎 de antes; sem como colar, direto à galeria (o + do WhatsApp na prévia das fotos)
function maisImagens() {
  if (opf("podeColarImagem") === false) return opf("escolherImagem");
  mais(true, "imagens");
}

// 23/12 (o cético da v67): ocupada = uma ação de texto em andamento (a espera do PC, o antes × depois) ou a folha aberta;
// o chat do Hokage não pula para a central nova no meio dela (o seguirCentral do index.html)
const ocupada = () => !!(E.est || E.aberta === "tx");
const CaixaTexto = {...PURO, ligar, mais, maisImagens, abrirTx, fecharTx, sair, mandou, agir, pintarMais, coberta, pintarChip, pintarCaixa, ocupada,
  cheia, _E: E};
if (typeof module !== "undefined" && module.exports) module.exports = CaixaTexto;
else raiz.CaixaTexto = CaixaTexto;
})(typeof window !== "undefined" ? window : globalThis);
