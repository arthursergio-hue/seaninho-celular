// Seaninho no celular: a lógica do chat de uma sessão (sem tela), para o index.html desenhar e o Node testar
// (pessoal/celular/test_chat_web.cjs). Junta a conversa que o PC publica (agente 0.8) com os pedidos do celular e
// decide os sinais de cada mensagem minha, no combinado com o Monitor geral do Seaninho Pro (29/10):
//   🕓 mandando (o celular ainda não falou com o banco) · ✓ enviado (o pedido existe) · ✓✓ entregue (o agente pôs na
//   aba) · ✓✓ azul (a sessão começou a responder) · ⚠ erro, com o motivo numa linha embaixo do balão.
// 0.9.0.15: e o selo de por onde foi (⌨ digitada, 🎼 pelo maestro, 🌙 de fundo), com o 🕓 enquanto está com o maestro.
(function (raiz) {
"use strict";

// 0.9.0.15: "fila" = o relógio da mensagem que vai pelo maestro e ainda não chegou à sessão (na caixa dele, ou ele entregando)
const SINAL = {mandando: "🕓", enviado: "✓", entregue: "✓✓", lido: "✓✓", erro: "⚠", esperando: "⏳", fila: "🕓"};
const ESPERANDO = "Esperando: ";   // o "erro" do pedido que o PC ainda vai tentar de novo (0.8.7): não é erro
const NAO_SABE = "Isso ainda não dá";   // o agente antigo responde assim a uma ação que não conhece
const JANELA_CASAR = 300;               // s: a mensagem da conversa pode ter hora um pouco antes do pedido (relógios)

// ---- 0.9.0.15 (12/11): o celular entrega em qualquer sessão (CONTRATO-0915.md) ----------------------------------
// Pedido do Arthur pelo celular: "A Seaninho celular poder mandar mensagem em qualquer lugar. Vc code, terminal, app…".
// O agente 0.9.0.15 escolhe o caminho: digitada na aba (VS Code), pelo maestro (terminal e app do Claude) ou de fundo
// (a de segundo plano parada é retomada com a mensagem). Na sessão vem "entregavel" e, sem caminho, "motivo_entrega".
// O balão meu leva um selo pequeno de por onde foi, tirado do começo da resposta do pedido.
const AGENTE_QUALQUER = "0.9.0.15";
const SELO = {digitada: "⌨ digitada", maestro: "🎼 pelo maestro", fundo: "🌙 de fundo"};
const PELO_MAESTRO = /^Pelo maestro\b/i, DE_FUNDO = /^De fundo\b/i;
// "Pelo maestro: …" e "De fundo: …" são os caminhos novos. O plano B ("Pelo plano B: …") e a caixa da orquestra também
// não foram digitados: foram pela caixa de quem repassa, como o maestro (o contrato os punha em "digitada"; aqui o selo
// diz por onde a mensagem foi de verdade). O resto ("Entregue.", "Na fila: …", vazio) foi digitado na aba.
function viaDaResposta(resposta) {
  const r = String(resposta || "").trim();
  if (PELO_MAESTRO.test(r) || /^(Entregue pelo|Pelo) plano B|caixa da orquestra/i.test(r)) return "maestro";
  return DE_FUNDO.test(r) ? "fundo" : "digitada";
}
// O caminho de um pedido que deu erro ou espera, quando o texto diz ("O maestro não conseguiu entregar: …", "Esperando:
// a sessão de fundo está trabalhando…"); "" quando não diz (o selo não aparece: não se sabe por onde ia).
function viaDoErro(erro) {
  const e = String(erro || "");
  return /^O maestro não conseguiu entregar/i.test(e) ? "maestro" : /sessão de fundo|^De fundo/i.test(e) ? "fundo" : "";
}
// Por que não dá para mandar daqui (a caixa some e o aviso diz isso), ou "" quando dá. `versaoPc`: o agente do PC da
// sessão. O 0.9.0.15+ diz na sessão (motivo_entrega); o de antes só entregava no VS Code: fora dele, o aviso é atualizar.
function motivoSemEntrega(s, versaoPc, {nomePc = "", agentePermissao = "0.8.1"} = {}) {
  if (!s || s.entregavel) return "";
  const pc = nomePc || s.pc || "PC";
  if (versaoMin(versaoPc, AGENTE_QUALQUER)) {
    if (s.motivo_entrega) return String(s.motivo_entrega);
  } else if (s.onde && s.onde !== "VS Code")
    return `Para entregar no terminal, no app do Claude e no segundo plano, o ${pc} precisa do Seaninho no celular ${AGENTE_QUALQUER} (esta está no ${s.onde}).`;
  // sem o porquê do agente: os de sempre da aba do VS Code
  return s.enquete ? "A pergunta com opções deste ninja ainda só se responde no PC."
    : s.permissao ? `Para responder a permissão daqui, o ${pc} precisa do Seaninho no celular ${agentePermissao}.`
    : s.onde && s.onde !== "VS Code" ? "Agora não há caminho para entregar neste ninja: mande pelo PC."
    : "O ninja está esperando uma permissão: isso ainda só se responde no PC.";
}

// Como a entrega compara (entrega.linha_unica + _cmp): sem emoji fora do plano básico, sem invisíveis, espaços juntos.
function normalizar(t) {
  return String(t ?? "").replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, "").replace(/[​-‍⁠﻿️]/g, "")
    .replace(/\s+/g, " ").trim();
}

// 0.9.0.15: até 4 partes (antes 3: "0.9.0.14" passava por "0.9.0.15", e a página achava que o agente velho entregava)
function versao(v) {
  const n = (String(v ?? "").match(/\d+/g) || []).slice(0, 4).map(Number);
  while (n.length < 4) n.push(0);
  return n;
}
function versaoMin(v, minimo) {
  const a = versao(v), b = versao(minimo);
  for (let i = 0; i < 4; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return true;
}

const epoca = iso => { const t = Date.parse(iso); return isNaN(t) ? 0 : Math.floor(t / 1000); };
const CASAR_TRECHO = 24;   // trecho mínimo para casar pelo começo (curto como "ok" só casa com mensagem igual)

// A mensagem da conversa é o pedido que o agente digitou? Igual (normalizada), ou com o começo do pedido dentro, se
// ele for comprido o bastante para não confundir com outra mensagem ("ok" não pode virar "ok, atualiza o token").
function mesmaMensagem(texto, procura) {
  const t = normalizar(texto).toLowerCase(), p = procura.toLowerCase();
  return t === p || (p.length >= CASAR_TRECHO && t.includes(p.slice(0, 60)));
}
const lerJson = t => { try { return JSON.parse(t || "{}"); } catch { return {}; } };

// O pedido de resposta de enquete (tipo acao) desta sessão, ou null.
function respostaDeEnquete(p, sessao) {
  if (p.tipo !== "acao") return null;
  const a = lerJson(p.texto);
  return ["responder_enquete", "recusar_enquete"].includes(a.acao) && (!sessao || a.sessao === sessao) ? a : null;   // o X (0.8.7) também
}

// O pedido de resposta a um pedido de permissão (tipo acao) desta sessão, ou null.
function respostaDePermissao(p, sessao) {
  if (p.tipo !== "acao") return null;
  const a = lerJson(p.texto);
  return a.acao === "responder_permissao" && (!sessao || a.sessao === sessao) ? a : null;
}

// Os botões que o PC mostra, em português. "Yes, allow Bash(git push:*) for this project (just you)" vira
// "Permitir sempre Bash(git push:*) neste projeto (só você)"; o que não se conhece vai como veio, depois de "Permitir".
const DESTINOS = {"this project (just you)": "neste projeto (só você)", "all projects": "em todos os projetos",
  "this project (shared)": "neste projeto (para o time)", "this session": "nesta sessão", "startup options": "nas opções de início"};
const BOTOES = {"yes": "Permitir", "no": "Não", "yes, allow all edits this session": "Permitir todas as edições nesta sessão",
  "yes, and don't ask again": "Permitir e não perguntar de novo", "yes, return to normal mode": "Permitir e voltar ao modo normal",
  "yes, and use auto mode": "Aprovar e seguir no modo auto", "yes, and auto-accept": "Aprovar e aceitar as edições",
  "yes, and manually approve edits": "Aprovar e revisar cada edição", "no, keep planning": "Não, continuar planejando",
  "send feedback and keep planning": "Mandar os comentários e continuar planejando",
  // 19/11: os do terminal (o Herdr), lidos da tela do Claude Code 2.1.328
  "yes, manually approve edits": "Aprovar e revisar cada edição", "tell claude what to change": "Não, dizer o que mudar",
  // 20/11: a pergunta de confiança da pasta (o quadro que só está na tela do Herdr)
  "yes, i trust this folder": "Sim, confio nesta pasta", "no, exit": "Não, sair",
  // 20/11: o diálogo de trocar de modelo ("Switch model?"), que agora entra como pergunta comum
  "no, go back": "Não, voltar"};
// 20/11 (revisão adversarial, 3ª volta): o título do cartão também sai em português. São frases FIXAS do Claude Code;
// o <pre> com a tela do PC continua em inglês de propósito (é a cópia do que está lá)
const TITULOS_DA_TELA = {"switch model?": "Trocar de modelo?", "select model": "Escolher o modelo",
  "do you want to proceed?": "Pode seguir com esse pedido?"};
function tituloDaTela(titulo) {
  const t = String(titulo || "").trim();
  return TITULOS_DA_TELA[t.toLowerCase()] || t;
}
// 20/11 (revisão adversarial, 3ª volta): o rótulo que não se traduz ("Yes, and switch to accept edits … for this
// session; Yes, and always allow access to C:\…") tem ~250 letras e vira um bloco de dez linhas no meio dos botões.
// No botão vai o começo; o texto inteiro fica na dica "No PC: …" (o atributo title)
const MAX_ROTULO = 90;
// 20/11 (cético ao vivo): cortando só o fim, o "Permitir sempre" escondia justo a PASTA que ele libera para sempre
// (o caminho é longo e o corte caía no meio dele). O corte passou para o meio do rótulo: o começo diz o que é, o fim
// diz até onde vale. No iPhone não há dica de passar o mouse (o title), então o botão tem de bastar sozinho
const FIM_ROTULO = 30;
function cortarRotulo(rotulo) {
  const r = String(rotulo || "");
  if (r.length <= MAX_ROTULO) return r;
  return r.slice(0, MAX_ROTULO - FIM_ROTULO - 1).trimEnd() + "…" + r.slice(r.length - FIM_ROTULO).trimStart();
}
// 20/11: o rótulo de uma opção da tela traduzido só quando é um conhecido (senão, como está no PC: “Permitir I trust…” não)
function rotuloDaTela(rotulo) {
  const r = String(rotulo || "").trim();
  return BOTOES[r.toLowerCase()] || /^Yes, (allow .+ for |and always allow .+ (from this project$|for this session)|and don't ask again for |switch to |and switch to accept edits)/i.test(r)
    ? traduzirBotao(r) : r;
}
function _conhecido(r) {
  // a tradução das frases que o Claude Code escreve; "" quando nenhuma regra conhece o rótulo (e aí ele não se
  // traduz de verdade — é disso que o rótulo composto precisa para não sair pela metade)
  if (BOTOES[r.toLowerCase()]) return BOTOES[r.toLowerCase()];
  // 20/11: "Yes, switch to Opus 5.5" (o diálogo de trocar de modelo). O "Yes, and switch to …" da permissão não cai
  // aqui: lá o "and" vem antes
  const sw = /^Yes, switch to (.+)$/i.exec(r);
  if (sw) return `Sim, trocar para ${sw[1]}`;
  const m = /^Yes, allow (access to )?(.+?) for (.+)$/i.exec(r);
  if (m) return `Permitir sempre ${m[1] ? "acesso a " : ""}${m[2]} ${DESTINOS[m[3].toLowerCase()] || "(" + m[3] + ")"}`;
  // 20/11 (revisão adversarial da 3ª volta): o "Yes, and switch to accept edits … for this session" sozinho caía na
  // troca genérica e virava "Permitir and switch to accept edits…"
  if (/^Yes, and switch to accept edits\b/i.test(r)) return "Aceitar edições (nesta sessão)";
  // 19/11, o terminal (Herdr): "Yes, and always allow access to <pasta> from this project"; 20/11: o mesmo rótulo
  // com "for this session" no lugar de "from this project" (ele também chega assim)
  const t = /^Yes, and always allow (access to )?(.+?) (from this project|for this session)$/i.exec(r);
  if (t) return `Permitir sempre ${t[1] ? "o acesso a " : ""}${t[2]} ${/session/i.test(t[3]) ? "nesta sessão" : "neste projeto"}`;
  const d = /^Yes, and don't ask again for (.+)$/i.exec(r);
  if (d) return `Permitir e não perguntar de novo: ${d[1]}`;
  return "";
}
function traduzirBotao(rotulo) {
  const r = String(rotulo || "").trim();
  // 20/11 (3ª conferência do PR #62): o rótulo COMPOSTO ("Yes, and switch to accept edits (…) for this session;
  // Yes, and always allow access to <pasta> for this session") tem ~250 letras e, cortado, escondia a segunda
  // permissão — justamente a que fica valendo. Cada metade é traduzida à parte e as duas vão juntas; se alguma não
  // se traduzir, o rótulo volta INTEIRO em inglês (o corte mostra o começo e o fim), em vez de sair pela metade
  if (r.includes(";")) {
    const partes = r.split(";").map(x => x.trim()).filter(Boolean);
    const pt = partes.map(_conhecido);
    if (partes.length > 1 && pt.every(Boolean))
      return pt.map((x, i) => {
        const limpo = i ? x.replace(/^Permitir e /, "") : x;
        return i ? limpo.charAt(0).toLowerCase() + limpo.slice(1) : limpo;
      }).join(" e ");
    return r;
  }
  return _conhecido(r) || r.replace(/^Yes,?\s*/i, "Permitir ").replace(/^No,?\s*/i, "Não ").trim() || r;
}

// Os botões do cartão de permissão: os que o PC mostra (lidos da tela; mesma regra do agente: o 1º Yes, o 2º Yes e
// o No) ou, sem eles, os de sempre. [{escolha: "sim"|"sempre"|"nao", rotulo, original?}]
function botoesPermissao(perm) {
  const opcoes = Array.isArray(perm.opcoes) ? perm.opcoes : null;
  if (perm.so_tela) {
    // 20/11: o quadro que só está na tela do Herdr: um botão por opção da tela, pelo número dela ("n:2"), menos as que
    // mudam o modo da sessão e as vazias (o "Yes, and …" que a trava de segredos não tem); o Esc é o "Cancelar".
    // O "original" é o que está escrito na TELA DO PC (perm.opcoes_pc quando o botão vai em português), para a dica
    // "No PC: …" casar com a linha que o Arthur acha lá
    const naTela = Array.isArray(perm.opcoes_pc) && perm.opcoes_pc.length === (opcoes || []).length ? perm.opcoes_pc : opcoes;
    const out = (opcoes || []).map((r, i) => [r, (naTela || [])[i] || r, "n:" + (i + 1)])
      .filter(([r, pc, n]) => r && !/switch to auto mode/i.test(pc) && i9(n))
      .map(([r, pc, n]) => ({escolha: n, rotulo: cortarRotulo(rotuloDaTela(r)), original: pc}));
    // 20/11: no recado de outra sessão, o Esc NEGA o recado (não é "cancelar sem efeito") e a opção 1 já faz isso:
    // nada de um botão "Cancelar". O PC também recusa o "nao" nesse quadro (entrega.HERDR_RECADO_SEM_ESC)
    if (perm.tipo_tela !== "recado") out.push({escolha: "nao", rotulo: "Cancelar (Esc)"});
    return out;
  }
  if (opcoes) {
    // 19/11: no terminal (Herdr), o "Yes, and switch to auto mode" não é o "Permitir sempre", e o "não" do plano é o
    // "Tell Claude what to change"; a trava de segredos (perm.trava) só tem Permitir e Não
    const sim = opcoes.filter(r => /^yes\b/i.test(r) && !/switch to auto mode/i.test(r)),
      nao = opcoes.find(r => /^(no\b|send feedback|tell claude)/i.test(r));
    const out = [];
    if (sim[0]) out.push({escolha: "sim", rotulo: traduzirBotao(sim[0]), original: sim[0]});
    if (sim[1] && !perm.trava) out.push({escolha: "sempre", rotulo: traduzirBotao(sim[1]), original: sim[1]});
    if (nao) out.push({escolha: "nao", rotulo: traduzirBotao(nao), original: nao});
    if (out.length >= 2) return out;
  }
  return perm.plano
    ? [{escolha: "sim", rotulo: "Aprovar o plano"}, {escolha: "sempre", rotulo: "Aprovar e revisar cada edição"},
       {escolha: "nao", rotulo: "Não, continuar planejando"}]
    : [{escolha: "sim", rotulo: "Permitir"}, {escolha: "sempre", rotulo: "Permitir sempre (a regra que o PC sugerir)"},
       {escolha: "nao", rotulo: "Não"}];
}

const i9 = escolha => /^n:[1-9]$/.test(escolha);   // o teclado do Herdr só alcança da 1 à 9

// O balão meu da resposta: o que escolhi e o pedido.
function textoPermissao(acao) {
  if (i9(acao.escolha || "")) return `✅ Escolhi “${acao.opcao || acao.escolha.slice(2)}”` + (acao.titulo ? `: ${acao.titulo}` : "");
  const o = {sim: "✅ Permiti", sempre: "✅ Permiti sempre", nao: "🚫 Não permiti"}[acao.escolha] || "Respondi";
  return o + (acao.titulo ? `: ${acao.titulo}` : "") + (acao.escolha === "nao" && acao.texto ? `\n“${acao.texto}”` : "");
}

function textoResposta(acao, enquete) {
  if (acao.acao === "recusar_enquete") return "✕ Não quis responder a enquete";
  const perguntas = (enquete && enquete.perguntas) || [];
  const partes = (acao.respostas || []).map((r, i) => {
    const valor = [...(r.opcoes || []), ...(r.outra ? [r.outra] : [])].join(", ");
    const titulo = perguntas.length > 1 && perguntas[i] ? (perguntas[i].titulo || perguntas[i].pergunta) + ": " : "";
    return titulo + valor;
  });
  return partes.join("\n") || "Resposta da enquete";
}

// A mensagem que o PC mandou pela caixa da orquestra (o maestro lê pelo caixa.py): "entregue pela caixa", com o porquê
// que o PC deu ("a janela do VS Code do maestro demorou a responder", 10/11) quando vier.
function pelaCaixa(resposta) {
  const porque = (String(resposta || "").match(/caixa da orquestra:\s*(.+?)\.?\s*$/) || [])[1];
  return `Entregue pela caixa da orquestra${porque ? ` (${porque})` : ""}: chega ao maestro como aviso, não como mensagem sua.`;
}

// O estado de um pedido meu, do jeito do chat: {sinal, texto, erro, nota, obs, via}. sinal null = não vira balão.
// via (0.9.0.15): por onde a mensagem foi ("digitada", "maestro", "fundo"; "" sem saber), só nas mensagens (não nas
// respostas de enquete e de permissão, que são botões apertados no PC).
function estadoDoPedido(p, enquete) {
  const resp = respostaDeEnquete(p), perm = respostaDePermissao(p);
  const texto = resp ? textoResposta(resp, enquete) : perm ? textoPermissao(perm) : (p.prompt || p.texto || "");
  const msg = !resp && !perm;
  switch (p.estado) {
    case "novo": case "escrevendo":
      return {sinal: "enviado", texto: resp || perm ? texto : p.texto, nota: resp || perm ? "" : "O Seaninho está escrevendo o texto…"};
    case "pronto": return {sinal: null, texto};   // a prévia para conferir aparece em cima da caixa
    case "enviar": case "enviando":
      if (String(p.erro || "").startsWith(ESPERANDO))   // o PC espera a causa sumir (rascunho na caixa, alguém no PC)
        return {sinal: "esperando", texto, erro: p.erro.slice(ESPERANDO.length), rascunho: /rascunho/i.test(p.erro),
                via: msg ? viaDoErro(p.erro.slice(ESPERANDO.length)) : ""};   // 0.9.0.15: a de fundo que trabalha
      return {sinal: "enviado", texto};
    case "entregue":
      if (String(p.resposta || "").startsWith(NAO_SABE)) return {sinal: "erro", texto, erro: p.resposta};
      // 0.9.0.15: pelo maestro e de fundo, o andamento vem na resposta (CONTRATO-0915, seção 4). O ✓✓ só quando a
      // sessão recebeu ("… ✓ a sessão recebeu."); na caixa do maestro, ou com ele entregando, o relógio (ainda não
      // chegou); entregue à sessão ou retomada, o ✓ (saiu, falta a sessão mostrar). A obs é a resposta, como no plano B.
      if (msg && (PELO_MAESTRO.test(p.resposta || "") || DE_FUNDO.test(p.resposta || ""))) {
        const r = String(p.resposta).trim();
        return {sinal: /✓/.test(r) ? "entregue" : /na fila|entregando/i.test(r) ? "fila" : "enviado", texto, obs: r,
                via: viaDaResposta(r)};
      }
      return {sinal: "entregue", texto, via: msg ? viaDaResposta(p.resposta) : "",   // "Apertei “Yes” no PC." / "Respondida pelo plano B: …"
              obs: perm || (resp && p.resposta && p.resposta !== "Respondida.") ? String(p.resposta || "")
                // 0.8.9: digitada com a sessão trabalhando (entra quando ela terminar o passo), ou pela caixa da orquestra
                : /^Na fila/.test(p.resposta || "") ? "Na fila do ninja: entra quando ele terminar o passo atual."
                : /caixa da orquestra/.test(p.resposta || "") ? pelaCaixa(p.resposta)
                // 11/11: a entrega digitada não deu (nada escrito) e foi pela caixa de quem repassa (o plano B do PC;
                // "Pelo plano B: …" desde a revisão, "Entregue pelo plano B: …" no agente de antes)
                : /^(Entregue pelo|Pelo) plano B/.test(p.resposta || "") ? String(p.resposta)
                : ""};
    case "erro": return {sinal: "erro", texto, erro: p.erro || "Não foi.", via: msg ? viaDoErro(p.erro) : ""};
    default: return {sinal: null, texto};         // cancelado
  }
}

// Erro do PC em que nada foi escrito nem enviado ("Nada foi escrito", "não escrevi nada", "Nada foi enviado"), num
// texto sem imagem nem áudio: o toque no erro manda o mesmo texto de novo.
const NADA_SAIU = /nada foi (escrito|enviado)|não escrevi nada/i;
function reenviavel(p) {   // 0.9.0.15: o mime "orq/…" da orquestra não é anexo
  return p.estado === "erro" && (p.tipo || "claude") === "claude" && !temAnexo(p.mime) && !p.audio && NADA_SAIU.test(String(p.erro || ""));
}

// Os pedidos meus desta sessão (claude e respostas de enquete), mais velhos primeiro.
function pedidosDaSessao(pedidos, sessao) {
  return (pedidos || []).filter(p => ((p.tipo || "claude") === "claude" && p.sessao === sessao)
    || respostaDeEnquete(p, sessao) || respostaDePermissao(p, sessao)).sort((a, b) => String(a.criado_em).localeCompare(String(b.criado_em)));
}

// 18/12 (celular-sem-resposta-1812, pedido da central): a resposta interna da central ao recado de rotina que não pede
// nada do Arthur. O balão do Claude que é só ela, sem imagens, PDFs nem enquete, sai do chat: o mesmo critério do
// conversa.sem_resposta do agente e do externo.py (SEM_RESPOSTA). A página filtra também porque o retrato no banco
// segue com esses balões até o agente 0.9.0.43. A fala que só contém a frase junto de outro texto fica.
const SEM_RESPOSTA = "No response requested.";
const ANEXOS_DO_CLAUDE = ["imagens", "pdfs", "enquete", "fotos", "docs"];
const cheio = v => (v && typeof v === "object" ? Object.keys(v).length > 0 : !!v);   // como o "if v" do Python
function semResposta(m) {
  return !!m && typeof m === "object" && m.de === "claude" && typeof m.texto === "string"
    && m.texto.trim() === SEM_RESPOSTA && !ANEXOS_DO_CLAUDE.some(k => cheio(m[k]));
}

// 23/12 (a v67, os bastidores): o que não é para o Arthur ver sai do chat pela regra do bastidores.js (a mesma do Konoha,
// o bastidores.json): a passagem da central e o TESTE de ninja com o turno da central que responde a eles, o resumo das
// rotinas e o retomador, o «/orquestra» do laço e os avisos de tarefa; as fileiras de ferramentas que ficam juntas viram
// uma só. Sem o bastidores.js (a casca velha, ou um teste sem ele), a conversa como antes.
const bastidores = () => (typeof module !== "undefined" && module.exports ? require("./bastidores.js") : raiz.Bastidores) || null;
// 23/12 (a revisão da central): a lista crua vai ao filtrar, que tira o «No response requested.» ele mesmo e precisa da fala
// de antes para saber se a central já tinha fechado a resposta quando um recado chegou (o recado na fila não abre o turno)
const semBastidores = lista => { const B = bastidores(); return B ? B.filtrar(lista) : lista.filter(m => !semResposta(m)); };

// Sessão de agente antigo (sem "conversa"): o último pedido e a última fala, como antes. 18/12: sem o semResposta.
function conversaDe(s) {
  if (Array.isArray(s.conversa)) return semBastidores(s.conversa);
  const out = [];
  if (s.pedido) out.push({id: "antigo-eu", de: "eu", texto: s.pedido, t: 0});
  if (s.resposta) out.push({id: "antigo-claude", de: "claude", texto: s.resposta, t: s.desde || 0});
  return out.filter(m => !semResposta(m));
}

// As linhas do chat: as mensagens da conversa, os pedidos (casados com a mensagem que entrou na conversa, ou como
// balão próprio na hora em que foram feitos) e os separadores de dia. `locais`: os balões que ainda não chegaram ao
// banco (🕓) ou não conseguiram (⚠).
function montar(s, pedidos, locais, agora) {
  const conversa = conversaDe(s).map(m => ({...m}));
  const enquetes = {};
  for (const m of conversa) if (m.enquete) enquetes[m.enquete.id] = m.enquete;
  if (s.enquete) enquetes[s.enquete.id] = s.enquete;
  const casados = new Set(), soltos = [];
  // 0.9.0.15 (CONTRATO-0915, 8.3): o recado da orquestra que o maestro repassou ("🎼 Orquestra [orq:<id8>]: …") fica
  // "sessao" na conversa, com o "orq": é o próprio pedido, sem balão meu em dobro; e o id interno não aparece
  for (const m of conversa)
    if (m.de === "sessao" && m.orq) m.texto = String(m.texto || "").replace(MARCA_ORQ, "🎼 Orquestra: ");
  const B = bastidores();
  for (const p of pedidosDaSessao(pedidos, s.id)) {
    if (B && B.pedidoEscondido(p)) continue;   // 23/12: o TESTE de uma ninja mandado pelo banco não vira balão meu
    const resp = respostaDeEnquete(p), perm = respostaDePermissao(p);
    const id8 = String(p.id || "").slice(0, 8).toLowerCase();
    const recado = !resp && !perm && id8.length === 8
      && conversa.find(m => m.de === "sessao" && String(m.orq || "").toLowerCase() === id8 && !casados.has(m.id));
    if (recado) { casados.add(recado.id); recado.pedido = p.id; continue; }
    const est = estadoDoPedido(p, resp && enquetes[resp.id]);
    if (!est.sinal) continue;
    const criado = epoca(p.criado_em);
    const orq = !resp && !perm && daOrquestra(p.mime);   // corretor de 12/11: a orquestra nunca é balão meu
    let alvo = null;
    if (resp) alvo = conversa.find(m => m.de === "eu" && m.resposta_a === resp.id && !casados.has(m.id));
    else if (!perm && (est.sinal !== "enviado" || p.estado !== "novo")) {
      const procura = normalizar(p.prompt || p.texto);
      alvo = procura && conversa.find(m => m.de === "eu" && !casados.has(m.id) && (!m.t || m.t >= criado - JANELA_CASAR)
        && mesmaMensagem(m.texto, procura));
    }
    if (alvo && orq) {   // digitado no VS Code (entrou como fala na conversa): a linha da orquestra, com o texto de lá
      casados.add(alvo.id);
      // 21/12: naConversa = o recado já está na conversa; o grupo.js desenha o de um Kage (o cabeçalho do cru) com o rosto dele
      Object.assign(alvo, linhaDaOrquestra({}, {sinal: "", texto: alvo.texto}), {pedido: p.id, mime: p.mime || "", naConversa: true});
      continue;
    }
    if (orq) {
      soltos.push(linhaDaOrquestra({id: "p:" + p.id, t: criado, pedido: p.id, mime: p.mime || "", estado: p.estado}, est));
      continue;
    }
    if (alvo) {
      casados.add(alvo.id);
      alvo.pedido = p.id;
      alvo.mime = p.mime || "";
      // 0.9.0.15: o selo de por onde foi. Vale o da conversa (o recado do maestro vem com "via"), senão o do pedido
      // (a de fundo entra como fala comum; a digitada também). Sem resposta ainda (o pedido em "enviar"), sem selo: o
      // caminho só se sabe quando o PC responde. A resposta de enquete e de permissão não tem selo.
      alvo.via = SELO[alvo.via] ? alvo.via : est.via || "";
      continue;   // está na conversa: entregue com certeza (o sinal sai do "visto" dela)
    }
    soltos.push({id: "p:" + p.id, de: "eu", texto: est.texto, t: criado, pedido: p.id, mime: p.mime || "",
                 sinal: est.sinal, erro: est.erro || "", nota: est.nota || "", obs: est.obs || "",
                 resposta_a: resp ? resp.id : "", permissao_a: perm ? perm.id : "", reenviar: reenviavel(p),
                 estado: p.estado, rascunho: !!est.rascunho, tipoPedido: p.tipo || "claude", via: est.via || ""});
  }
  for (const m of conversa) {
    if (m.de !== "eu") continue;
    if (!m.sinal) m.sinal = m.visto === "lido" ? "lido" : "entregue";
    if (m.via && !SELO[m.via]) m.via = "";   // só os três selos conhecidos
  }
  // os soltos entram na ordem do tempo, depois das mensagens da conversa da mesma hora
  let linhas = conversa;
  for (const x of [...soltos, ...(locais || [])]) {
    let i = linhas.length;
    while (i > 0 && (linhas[i - 1].t || 0) > x.t) i--;
    linhas = [...linhas.slice(0, i), x, ...linhas.slice(i)];
  }
  const out = [];
  let dia = "";
  for (const m of linhas) {
    const d = m.t ? rotuloDia(m.t, agora) : "";
    if (d && d !== dia) { out.push({tipo: "dia", id: "dia:" + d, rotulo: d}); dia = d; }
    out.push({tipo: "msg", ...m});
  }
  return out;
}

function rotuloDia(t, agora) {
  const d = new Date(t * 1000), hoje = new Date(agora ?? Date.now());
  const ontem = new Date(hoje); ontem.setDate(hoje.getDate() - 1);
  if (d.toDateString() === hoje.toDateString()) return "Hoje";
  if (d.toDateString() === ontem.toDateString()) return "Ontem";
  return d.toLocaleDateString("pt-BR", {weekday: "short", day: "numeric", month: "short"}).replace(/\./g, "");
}

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));

// O texto do Claude (markdown) em HTML seguro: markdown.js (0.8.8: títulos, listas, citação, código com Copiar e
// tabelas de verdade). O balão põe a classe "md" (as quebras de linha vêm de lá, não do pre-wrap).
const Md = typeof module !== "undefined" && module.exports ? require("./markdown.js") : raiz.Markdown;
const memoMd = new Map();   // 0.8.9: o texto -> o HTML (os ~150 últimos); o chat se refaz a cada atualização
function marcacao(texto) {
  const k = String(texto ?? "");
  if (memoMd.has(k)) return memoMd.get(k);
  const h = Md.html(k);
  memoMd.set(k, h);
  if (memoMd.size > 150) memoMd.delete(memoMd.keys().next().value);
  return h;
}
// 18/12 (CONTRATO-raio-no-chat, seção D): a fala do Claude com os encaixes do ⚡ nos blocos de comando do nível de cima
// (o ```acao e o de PowerShell ou sem etiqueta): {html, blocos} do Markdown.comAcoes, guardado como o marcacao. A página
// troca os encaixes (<!--rd:n:bt-->, <!--rd:n:pe-->) pelo botão e pelo resultado a cada desenho; sem o markdown.js novo
// (a casca troca um arquivo por vez), o de sempre, sem encaixe.
const memoAcoes = new Map();
function marcacaoComAcoes(texto) {
  const k = String(texto ?? "");
  if (memoAcoes.has(k)) return memoAcoes.get(k);
  const r = typeof Md.comAcoes === "function" ? Md.comAcoes(k) : {html: marcacao(k), blocos: []};
  memoAcoes.set(k, r);
  if (memoAcoes.size > 150) memoAcoes.delete(memoAcoes.keys().next().value);
  return r;
}

// A enquete respondida: quais opções foram escolhidas e o que foi escrito à mão ("Outra").
function escolhidas(pergunta, resposta) {
  const rotulos = (pergunta.opcoes || []).map(o => o.rotulo);
  let resto = String(resposta ?? "");
  const marcadas = [];
  if (!pergunta.multipla) return rotulos.includes(resto) ? {marcadas: [resto], outra: ""} : {marcadas: [], outra: resto};
  for (;;) {   // "Folha 1, Folha 2, texto livre": o rótulo mais comprido que casa primeiro
    const r = rotulos.filter(x => resto === x || resto.startsWith(x + ", ")).sort((a, b) => b.length - a.length)[0];
    if (r === undefined) break;
    marcadas.push(r);
    resto = resto.slice(r.length).replace(/^, /, "");
  }
  return {marcadas, outra: resto};
}

// As escolhas na tela respondem todas as perguntas? (escolha única: uma opção ou a "outra" escrita)
function completas(enquete, escolhas) {
  return (enquete.perguntas || []).every((_, i) => {
    const e = (escolhas || [])[i] || {};
    return (e.opcoes || []).length > 0 || (e.outraMarcada && String(e.outra || "").trim());
  });
}

// O que vai para o agente (pedido tipo acao): as escolhas por pergunta, na ordem.
function acaoResponder(s, enquete, escolhas) {
  return {acao: "responder_enquete", sessao: s.id, id: enquete.id,
          respostas: enquete.perguntas.map((_, i) => {
            const e = escolhas[i] || {};
            return {opcoes: [...(e.opcoes || [])], outra: e.outraMarcada ? String(e.outra || "").trim() : ""};
          })};
}

// ---- Colar imagem ------------------------------------------------------------------------------------------------
const ehImagem = tipo => /^image\//.test(String(tipo || ""));

const MAX_IMAGENS = 10;   // por mensagem (0.8.2), como no WhatsApp

// As imagens de uma colagem na caixa (evento paste): os arquivos image/* que vieram (files e items repetem as mesmas;
// o iOS às vezes só manda em items). Lista vazia: o texto cola normal.
function imagensDaColagem(dados) {
  if (!dados) return [];
  const arquivos = Array.from(dados.files || []).filter(f => f && ehImagem(f.type));
  if (arquivos.length) return arquivos;
  return Array.from(dados.items || []).filter(it => it && it.kind === "file" && ehImagem(it.type))
    .map(it => it.getAsFile()).filter(Boolean);
}
const imagemDaColagem = dados => imagensDaColagem(dados)[0] || null;

// As imagens do que o navigator.clipboard.read() devolveu ("Colar imagem" do 📎): um image/* de cada item.
async function imagensDosItens(itens) {
  const out = [];
  for (const it of Array.from(itens || [])) {
    const tipo = Array.from(it.types || []).find(ehImagem);
    if (tipo) out.push(await it.getType(tipo));
  }
  return out;
}
const imagemDosItens = async itens => (await imagensDosItens(itens))[0] || null;

// 0.9.0.15 (CONTRATO-0915, 8.1): o pedido da orquestra (o vigia, os crons, o maestro pelo orq.py) vem marcado no mime
// ("orq/so-livre" ou "orq/fila"). Não é anexo: nunca vira clipe, miniatura, chip de imagem nem "Mandar de novo" com
// imagem (o agente 0.9.0.15 também o trata como "sem anexo").
const daOrquestra = mime => /^orq\//i.test(String(mime || ""));
const MARCA_ORQ = /^🎼 Orquestra \[orq:[0-9A-Za-z_-]{1,40}\]:\s*/;   // o começo do recado repassado pelo maestro (8.3)
const temAnexo = mime => !!String(mime || "") && !daOrquestra(mime);
// Corretor de 12/11 (o crítico): o pedido da orquestra no chat não é mensagem MINHA. Enquanto espera a sessão ficar
// livre (até 30 min), no erro e quando foi digitado no VS Code, ele aparecia como balão meu, com "Tentar de novo" e
// "Editar", que o mandavam de novo como pedido do Arthur (sem a marca e sem a trava "só livre"). Agora é uma linha de
// outra sessão ("↪ 🎼 orquestra: …"), com o andamento na frente e sem nenhum botão.
const NOME_ORQ = "🎼 orquestra";
const CABECA_ORQ = /^\s*(?:🎼\s*)?Orquestra(?:\s*\(([^()]{1,60})\))?\s*:\s*/;   // o mesmo começo do entregar.py
const ICONE_ORQ = {esperando: "⏳ ", fila: "🕓 ", enviado: "🕓 ", entregue: "✓ ", erro: "⚠ "};
function corpoDaOrquestra(texto) {   // o texto sem o "🎼 Orquestra (<quem>):" do começo; o quem fica entre parênteses
  const t = String(texto || ""), m = CABECA_ORQ.exec(t);
  if (!m) return t.trim();
  const resto = t.slice(m[0].length).trim(), quem = String(m[1] || "").trim();
  return quem && resto ? `(${quem}) ${resto}` : resto;
}
// 21/12 (o recado de um Kage): o "cru" guarda o texto como veio (o corpoDaOrquestra tira o «🎼 Orquestra:» do começo, e o
// cabeçalho «🎼 Orquestra: do Kazekage (central do Suna), 21/12 08h2x.» só se lê inteiro); o grupo.js o lê, a linha não muda
function linhaDaOrquestra(base, est) {   // a linha do pedido da orquestra, no lugar do balão meu
  const detalhe = (est.sinal === "erro" || est.sinal === "esperando") && est.erro ? ` — ${est.erro}` : "";
  return {...base, de: "sessao", nome: NOME_ORQ, orqPedido: true, sinal: est.sinal,
          texto: (ICONE_ORQ[est.sinal] || "") + corpoDaOrquestra(est.texto) + detalhe, cru: String(est.texto || "")};
}

// Quantas imagens o pedido leva: "image/jpeg" é uma (no próprio pedido); "imagens/<grupo>/<n>" são n, cada uma num
// pedido acao "anexo" à parte (0.8.2). O da orquestra ("orq/…"), nenhuma.
function nImagens(mime) {
  if (!temAnexo(mime)) return 0;
  const m = /^imagens\/[^/]+\/(\d+)$/.exec(String(mime || ""));
  return m ? Number(m[1]) : ehImagem(mime) || /^salva\//.test(String(mime || "")) ? 1 : 0;
}

// ---- 0.9.0.15 (CONTRATO-0915, 8.5 C): a foto reduzida antes do cel_pedir -------------------------------------------
// O que fez a "atenção" do SEAZONE192 em 12/11: 9 fotos de 172–417 KB, ~3,8 MB em base64 no cel_pedir. A página manda
// o lado maior até 1600 px, em JPEG de qualidade 0,8 (o print de tela em PNG vira JPEG); a foto já pequena (até 1600 px
// e 200 KB), ou a que ficaria maior reduzida, vai como está. Como está só vai o que o PC guarda (jpeg, png e webp: o
// IMAGENS do agente.py); o GIF, o HEIC e o resto viram JPEG (o PC recusaria o GIF: "chegou quebrado"). A foto com a
// orientação no EXIF (virada) vai desenhada já de pé, nunca como está: o PC e o Claude podem não ler o EXIF.
const FOTO_LADO = 1600, FOTO_QUALIDADE = 0.8;
const FOTO_PEQUENA = 200 * 1024;      // bytes: até isso (e 1600 px) a foto já é pequena; recomprimir perde nitidez à toa
const FOTO_MAX = 1050000;             // bytes: ~1,4 MB em base64, o teto de sempre da imagem do celular
const PC_GUARDA = ["image/jpeg", "image/png", "image/webp"];

// O tipo de verdade pelo começo do arquivo (o "type" do arquivo pode mentir: o iPhone às vezes chama HEIC de jpeg).
function tipoDosBytes(b) {
  const u = b || [], ini = (...xs) => xs.every((x, i) => u[i] === x);
  const asc = (de, n) => String.fromCharCode(...Array.from({length: n}, (_, i) => u[de + i] || 0));
  if (ini(0xFF, 0xD8, 0xFF)) return "image/jpeg";
  if (ini(0x89, 0x50, 0x4E, 0x47)) return "image/png";
  if (asc(0, 4) === "RIFF" && asc(8, 4) === "WEBP") return "image/webp";
  if (asc(0, 4) === "GIF8") return "image/gif";
  return "";
}

// A orientação do EXIF (1 a 8; 1 = de pé, também sem EXIF) de um JPEG (segmento APP1) ou de um WEBP (pedaço EXIF).
function orientacaoTiff(u, ini, fim) {
  if (fim - ini < 8) return 1;
  const le = u[ini] === 0x49 && u[ini + 1] === 0x49;
  if (!le && !(u[ini] === 0x4D && u[ini + 1] === 0x4D)) return 1;
  const n16 = p => p + 1 < fim ? (le ? u[p] | u[p + 1] << 8 : u[p] << 8 | u[p + 1]) : 0;
  const n32 = p => p + 3 < fim ? (le ? (u[p] | u[p + 1] << 8 | u[p + 2] << 16) + u[p + 3] * 0x1000000
                                     : u[p] * 0x1000000 + (u[p + 1] << 16 | u[p + 2] << 8 | u[p + 3])) : 0;
  const ifd = ini + n32(ini + 4), total = n16(ifd);
  for (let i = 0; i < total; i++) {
    const e = ifd + 2 + i * 12;
    if (e + 12 > fim) break;
    if (n16(e) === 0x0112) { const v = n16(e + 8); return v >= 1 && v <= 8 ? v : 1; }
  }
  return 1;
}
function orientacaoExif(b) {
  const u = b || [], tipo = tipoDosBytes(u);
  const exif = p => u[p] === 0x45 && u[p + 1] === 0x78 && u[p + 2] === 0x69 && u[p + 3] === 0x66 && !u[p + 4] && !u[p + 5];
  if (tipo === "image/jpeg") {
    for (let p = 2; p + 4 < u.length;) {
      if (u[p] !== 0xFF) return 1;
      if (u[p + 1] === 0xFF) { p++; continue; }   // byte de enchimento entre os segmentos
      const marca = u[p + 1], tam = u[p + 2] << 8 | u[p + 3];
      if (marca === 0xD8 || marca >= 0xD0 && marca <= 0xD7 || marca === 0x01) { p += 2; continue; }
      if (marca === 0xDA || marca === 0xD9 || tam < 2) return 1;   // começou a imagem: sem EXIF antes
      if (marca === 0xE1 && exif(p + 4)) return orientacaoTiff(u, p + 10, Math.min(u.length, p + 2 + tam));
      p += 2 + tam;
    }
    return 1;
  }
  if (tipo === "image/webp") {
    for (let p = 12; p + 8 <= u.length;) {
      const nome = String.fromCharCode(u[p], u[p + 1], u[p + 2], u[p + 3]);
      const tam = (u[p + 4] | u[p + 5] << 8 | u[p + 6] << 16) + u[p + 7] * 0x1000000;
      if (nome === "EXIF") { const d = p + 8 + (exif(p + 8) ? 6 : 0); return orientacaoTiff(u, d, Math.min(u.length, p + 8 + tam)); }
      p += 8 + tam + (tam & 1);
    }
  }
  return 1;
}

// O tamanho reduzido (o lado maior até `lado`; a menor nunca é ampliada).
function ladoReduzido(w, h, lado = FOTO_LADO) {
  const k = Math.min(1, lado / Math.max(w || 1, h || 1));
  return {w: Math.max(1, Math.round((w || 1) * k)), h: Math.max(1, Math.round((h || 1) * k))};
}
// Os bytes de um base64 (sem o cabeçalho data:).
const bytesDoBase64 = b64 => { const s = String(b64 || "").replace(/\s/g, ""); return Math.max(0, Math.floor(s.length * 3 / 4) - (s.endsWith("==") ? 2 : s.endsWith("=") ? 1 : 0)); };

// Como a foto escolhida vai: o = {tipo (tipoDosBytes), bytes, w, h (já de pé), orientacao}; reduzida = os bytes do JPEG
// reduzido, quando já se sabe (0: não deu para reduzir). "original" (como está), "reduzida" ou, sem a reduzida, "comparar"
// (a página reduz e pergunta de novo).
function comoVaiAFoto(o, reduzida) {
  if (!PC_GUARDA.includes(o.tipo) || (o.orientacao || 1) > 1 || Math.max(o.w || 0, o.h || 0) > FOTO_LADO
      || !(o.bytes > 0) || o.bytes > FOTO_MAX) return "reduzida";
  if (o.tipo !== "image/png" && o.bytes <= FOTO_PEQUENA) return "original";       // a foto já pequena
  if (reduzida === undefined || reduzida === null) return "comparar";
  return reduzida > 0 && reduzida < o.bytes ? "reduzida" : "original";             // reduzida ficaria maior: como está
}

// ---- Responder a uma mensagem (0.8.3, arrastar o balão para o lado como no WhatsApp) -------------------------
// A citação vai na frente do texto, numa linha, do jeito que o Claude lê sem ambiguidade:
//   ↩ Respondendo a (Claude, 08:14): "começo da mensagem" — o texto
// (a entrega no VS Code é de uma linha só). O trecho não leva aspas duplas (viram simples), e o celular separa de novo
// a citação para desenhar o balão.
const CITA = /^↩\uFE0F? Respondendo a \(([^,()]+), (\d{1,2}:\d{2})\): "([^"]*)"\s*(?:—\s*)?/;   // o ↩ pode vir com o seletor de emoji (U+FE0F)
const MAX_TRECHO = 200;
function citacao(m) {   // m: {nome, hora, texto, foto?}
  let trecho = String(m.texto || "").replace(/\s+/g, " ").trim();
  if (m.foto) trecho = `foto ${m.foto}` + (trecho ? `: ${trecho}` : "");
  trecho = trecho.replace(/"/g, "'") || "mensagem";
  if (trecho.length > MAX_TRECHO) trecho = trecho.slice(0, MAX_TRECHO - 1).trimEnd() + "…";
  return `↩ Respondendo a (${String(m.nome).replace(/[,()]/g, " ").trim()}, ${m.hora}): "${trecho}"`;
}
const comCitacao = (cita, texto) => cita ? `${cita} — ${texto}` : texto;
// slack_chat 28/12 (Slack no chat, P3; a seção «resposta» do slack-chat-casos.json): a resposta a um balão do Slack leva,
// logo depois do «—», a marca da mensagem antes do texto dele. A marca é da citação: o balão dele mostra o texto sem ela, e
// a citação ganha o `slack` (o id do balão do Slack: «slack:<canal>:<ts>»)
const MARCA_SLACK = /^\[slack · canal ([CDG][A-Z0-9]{6,15}) · ts (\d{10}\.\d{6}) · thread (\d{10}\.\d{6}|-) · de ([UBW][A-Z0-9]{6,15}|-)\][ \t]*/;
function separarCitacao(texto) {
  const t = String(texto || ""), m = CITA.exec(t);
  if (!m) return {cita: null, texto: t};
  const cita = {nome: m[1], hora: m[2], trecho: m[3]}, resto = t.slice(m[0].length), mk = MARCA_SLACK.exec(resto);
  if (!mk) return {cita, texto: resto};
  cita.slack = {canal: mk[1], ts: mk[2], thread: mk[3] === "-" ? "" : mk[3], de: mk[4] === "-" ? "" : mk[4], id: `slack:${mk[1]}:${mk[2]}`};
  return {cita, texto: resto.slice(mk[0].length)};
}
// A mensagem original de uma citação, entre as linhas do chat: a mesma hora e o mesmo começo (ou a mesma foto).
function acharCitada(linhas, cita, horaDe) {
  const trecho = cita.trecho.replace(/…$/, "");
  const foto = /^foto (\S+)/.exec(trecho);
  const alvo = normalizar(foto ? trecho.slice(foto[0].length).replace(/^: /, "") : trecho).toLowerCase().slice(0, 60);
  return (linhas || []).find(l => l.tipo === "msg" && horaDe(l.t) === cita.hora && (
    foto ? (l.fotos || []).some(f => f.nome === foto[1]) || (l.docs || []).some(d => d.nome === foto[1]) || (!alvo && (l.minis || l.mini || l.n_imagens))
         : normalizar(separarCitacao(l.texto).texto).toLowerCase().replace(/"/g, "'").startsWith(alvo))) || null;
}

// 19/11 (cético): a marca do texto do pedido que o celular desenhou (perm.tela, a trava de segredos no Herdr), igual à
// herdr.marca do agente: FNV-1a de 32 bits nas unidades UTF-16 do texto, em hexadecimal (8 letras). O toque em
// Permitir leva a marca ("tela_vista"), e o agente só aperta com ela batendo com o texto que ele publicou e com o da tela.
function marcaTela(texto) {
  const s = String(texto == null ? "" : texto);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

// A lista com o item i levado para a posição j (reordenar as prévias arrastando).
function mover(lista, i, j) {
  const out = [...lista], [x] = out.splice(i, 1);
  out.splice(Math.max(0, Math.min(out.length, j)), 0, x);
  return out;
}

// ---- 30/12: o chat parado na última vista (CONTRATO-CHAT-NOVO.md da central, «O celular») -------------------------
// O pedido do Arthur (10h31): «deixar ele travado na ultima parte que eu vi [...] uma linha de "-- novo --" [...] nao apaga
// as mensagens que eu nao vi aina». A marca do visto é a HORA (t) da última mensagem da central que ele viu, a do Konoha
// (o agente publica em s.chat_visto); a página junta a dela (o visto daqui, antes de o retrato voltar). Copia o divisor
// «N mensagens não lidas» do WhatsApp (a faixa no meio da conversa e o botão redondo «↓» com o número).
const CACHE_MAX = 300;            // mensagens guardadas no aparelho por conversa (a não vista nunca sai)
const CACHE_MAX_B = 1500000;      // letras do JSON guardado (o localStorage tem ~5 MB para o app todo)
// achado 4 da revisão (30/12): o cache é um por PC (a central do PC, que troca de sessão sozinha), e TODAS as chaves juntas
// cabem neste tanto (antes, cada sessão da central tinha a sua chave de até 1,5 milhão e a cota estourava na 4ª troca)
const CACHE_TOTAL_B = 1500000;
const CAMPO_GRANDE = 20000;       // campo de texto maior que isso (uma miniatura em base64) não vai ao cache; o "texto" vai
function marcaDoVisto(s) {        // o t da marca que o agente publicou na central, ou null
  const v = s && s.chat_visto, t = v && typeof v === "object" ? v.t : null;
  return typeof t === "number" && isFinite(t) && t > 0 ? t : null;
}
// O que nunca conta como nova (achado 6): a minha, o aviso (as linhas das ferramentas, «Conversa resumida»,
// «Interrompido», a troca de central) e o comando. Igual ao NAO_CONTA do PC (o chat_novo.js do Konoha) e ao do agente.
const NAO_CONTA = new Set(["eu", "aviso", "comando", "konoha"]);
const contaComoNova = l => !!l && (l.tipo === undefined || l.tipo === "msg") && !NAO_CONTA.has(l.de);
// A linha é mensagem não vista? (a minha nunca: eu vi o que mandei; nem o aviso nem o comando)
const naoVista = (l, marca) => contaComoNova(l) && marca != null && (Number(l.t) || 0) > marca;
const rotuloNovo = n => n === 1 ? "— 1 nova —" : n > 1 ? `— ${n} novas —` : "— novo —";
// As linhas com o divisor antes da 1ª não vista (com a marca `marca`): {linhas, n (as não vistas), id (a 1ª)}. Sem marca ou
// sem não vista, as mesmas linhas (cópia rasa da lista) e n = 0. `ate` (opcional): a hora da mais nova quando a faixa foi
// congelada (ao abrir a conversa): a não vista que chegou depois, com ele dentro da conversa, não ganha a faixa (o
// WhatsApp também não: ela conta no «↓ N»).
function comNovo(linhas, marca, ate) {
  const lista = [...(linhas || [])];
  if (marca == null) return {linhas: lista, n: 0, id: ""};
  const i = lista.findIndex(l => naoVista(l, marca));
  if (i < 0 || (ate != null && (Number(lista[i].t) || 0) > ate)) return {linhas: lista, n: 0, id: ""};
  const n = lista.slice(i).filter(l => naoVista(l, marca)).length;
  lista.splice(i, 0, {tipo: "novo", id: "novo", rotulo: rotuloNovo(n), n});   // o separador do dia de antes fica acima
  return {linhas: lista, n, id: String(lista[i + 1].id || "")};
}
// Quantas não vistas há (com a marca de agora: o «↓ N»)
const contarNaoVistas = (linhas, marca) => (linhas || []).filter(l => naoVista(l, marca)).length;
// A mensagem como vai ao cache: sem os campos grandes (a miniatura em base64); o texto vai sempre
function paraCache(m) {
  const out = {};
  for (const [k, v] of Object.entries(m || {})) if (k === "texto" || typeof v !== "string" || v.length <= CAMPO_GRANDE) out[k] = v;
  return out;
}
// O cache podado: tira as vistas mais velhas (t <= marca) até caber em `max` mensagens e `maxB` letras; a não vista nunca sai.
function podarCache(lista, marca, max = CACHE_MAX, maxB = CACHE_MAX_B) {
  const out = [...(lista || [])];
  const vista = m => marca != null ? !naoVista(m, marca) : m.de === "eu";   // achado 6: o aviso e o comando também saem
  let tam = JSON.stringify(out).length;
  for (let i = 0; i < out.length && (out.length > max || tam > maxB);) {
    if (!vista(out[i])) { i++; continue; }
    tam -= JSON.stringify(out[i]).length + 1;
    out.splice(i, 1);
  }
  return out;
}
// A conversa do agente com as que o aparelho já tinha (`guardadas`): as que saíram da janela do agente não somem do chat
// (as antigas que ele já tinha e, sempre, a não vista). Vale a versão do agente da mesma mensagem (pelo id). Devolve
// {conversa (pela hora, estável), guardar (o que vai ao cache, podado)}.
function juntarCache(guardadas, conversa, marca, max = CACHE_MAX, maxB = CACHE_MAX_B) {
  const conv = (Array.isArray(conversa) ? conversa : []).filter(m => m && typeof m === "object");
  const ids = new Set(conv.map(m => String(m.id)));
  // achado 4: o cache passa de uma sessão da central à outra; a mesma fala com outro id (a central retomada copia a conversa)
  // não entra em dobro: vale a do agente
  const iguais = new Set(conv.map(mesmaFala));
  const velhas = (Array.isArray(guardadas) ? guardadas : []).filter(m => m && typeof m === "object" && m.id != null
    && !ids.has(String(m.id)) && !iguais.has(mesmaFala(m)));
  const juntas = [...velhas, ...conv].sort((a, b) => (Number(a.t) || 0) - (Number(b.t) || 0));
  return {conversa: juntas, guardar: podarCache(juntas.map(paraCache), marca, max, maxB)};
}
const mesmaFala = m => `${m.de}|${Math.floor(Number(m.t) || 0)}|${String(m.texto || "")}`;
// achado 4: a chave do cache do aparelho é a central do PC (não a sessão): a não vista da central de antes segue na de agora
const chaveDoCache = pc => `${pc || ""}|central`;
const cacheValido = sufixo => /^[^|]*\|central$/.test(String(sufixo || ""));
// O teto de letras de cada chave com `n` chaves do cache no aparelho: todas juntas cabem em `total`
const tetoDoCache = (n, total = CACHE_TOTAL_B, max = CACHE_MAX_B) => Math.min(max, Math.floor(total / Math.max(1, n || 0)));

// ---- achado 7 da revisão (30/12): o agente cortou não vistas pelos tetos dele -----------------------------------------
// O agente publica s.chat_visto.omitidas = {n, de, ate}: quantas não vistas (as que contam) ficaram de fora e as horas da mais
// velha e da mais nova delas. O aparelho pode ter algumas no cache (de uma volta de antes): falta o resto. Com falta, a
// lacuna: a linha «há N mensagens antes · veja no PC» e o visto que vai ao PC nunca passa da 1ª omitida (o `teto`).
// 2ª revisão (30/12): só conta como «já no aparelho» a linha que veio do CACHE (`doCache`, os ids que o ChatVisto.comCache
// trouxe; sem ele, as que não estão na s.conversa do agente): a DM do Slack (de «slack», injetada pela chegada) e a fala que
// o corte manteve no mesmo segundo da última cortada (ela está na s.conversa) não são as cortadas. Com «talvez» (a memória
// do agente começa depois da marca: só o PC sabe quantas há), o aparelho não tem como conferir: a lacuna fica até o PC ver.
// (30/12, a lacuna do celular) Com o dado do PC (s.chat_visto.primeira_t e .nao_vistas, `lacunaDoPc`), a «talvez» se
// resolve: sem não vista no PC, ou com o aparelho cobrindo sem buraco desde a 1ª não vista do PC (`desde`, a cobertura do
// ChatVisto.comCache: a conversa do agente de agora e as guardadas que se tocam com ela), ela some e o visto anda. Faltando,
// a linha leva o número do PC.
function lacunaDe(s, linhas, doCache, desde) {
  const o = s && s.chat_visto && typeof s.chat_visto === "object" ? s.chat_visto.omitidas : null;
  if (!o || typeof o !== "object") return null;
  const talvez = o.talvez === true;
  const n = Number(o.n) || 0, de = Number(o.de), ate = Number(o.ate);
  if ((!(n > 0) && !talvez) || !isFinite(de) || !isFinite(ate) || ate < de) return null;
  const srv = marcaDoVisto(s);
  if (srv != null && srv >= ate) return null;   // o PC já viu (o retrato andou antes da volta do agente)
  if (talvez) {
    // 3ª revisão (30/12): o 0 e o primeira_t do PC só valem com a leitura do PC (o lido_t) depois do começo da memória do
    // agente (o `ate` da «talvez»); sem o lido_t (o Konoha de antes) ou com a leitura velha, a «talvez» fica
    const pc = lacunaDoPc(s), lido = pc && pc.lido_t != null && pc.lido_t >= ate;
    if (lido && (pc.nao_vistas === 0 || (desde != null && desde <= Math.floor(pc.primeira_t)))) return null;
    return Object.assign({n, de, ate, teto: Math.floor(de) - 0.001, talvez: true}, pc ? {pc: pc.nao_vistas} : {});
  }
  const naConversa = new Set((Array.isArray(s.conversa) ? s.conversa : []).map(m => String(m && m.id)));
  const veioDoCache = l => l.de !== "slack" && !naConversa.has(String(l.id)) && (!doCache || doCache.has(String(l.id)));
  let tem = 0;
  for (const l of linhas || []) {
    const t = Number(l && l.t) || 0;
    if (contaComoNova(l) && veioDoCache(l) && t >= Math.floor(de) && t <= ate && (srv == null || t > srv)) tem++;
  }
  return tem >= n ? null : {n: n - tem, de, ate, teto: Math.floor(de) - 0.001};
}
// (30/12) `pc`: as não vistas do PC (o número dele conta também as que o aparelho mostra e as que o PC parte em mais balões:
// vai como o que o PC tem, não como «antes»)
const rotuloLacuna = (n, talvez, pc) => talvez && pc > 0 ? `há mensagens antes · veja no PC (${pc === 1 ? "1 não vista" : `${pc} não vistas`} lá)`
  : talvez ? (n > 0 ? `há ${n} ou mais mensagens antes · veja no PC` : "há mensagens antes · veja no PC")
  : n === 1 ? "há 1 mensagem antes · veja no PC" : `há ${n} mensagens antes · veja no PC`;
// As linhas com a da lacuna antes da 1ª que conta a partir da 1ª omitida (e antes da faixa «— N novas —», se ela vier logo antes)
function comLacuna(linhas, lac) {
  const lista = [...(linhas || [])];
  if (!lac) return lista;
  // na «talvez» o de é a marca do PC (a fala dela já foi vista): a linha vai depois dela, antes da 1ª que veio depois
  let i = lista.findIndex(l => contaComoNova(l) && (lac.talvez ? (Number(l.t) || 0) > lac.de : (Number(l.t) || 0) >= Math.floor(lac.de)));
  if (i < 0) i = lista.length;
  if (i > 0 && lista[i - 1] && lista[i - 1].tipo === "novo") i--;
  lista.splice(i, 0, {tipo: "novo", id: "lacuna", lacuna: true, rotulo: rotuloLacuna(lac.n, lac.talvez, lac.pc), n: lac.n});
  return lista;
}
// O t que vai ao PC: nunca além da lacuna
const tParaOPc = (t, lac) => lac ? Math.min(t, lac.teto) : t;

// ---- (30/12) a lacuna «talvez» fechada pela 1ª não vista do PC ------------------------------------------------------
// O Konoha põe na marca (o retrato, que o agente repassa em s.chat_visto) "primeira_t" (a hora da 1ª não vista que conta,
// pelo arquivo do chat, que atravessa as trocas de central) e "nao_vistas" (quantas, até 999). Sem os dois (o Konoha ou o
// agente de antes), null: fica a «talvez» de sempre (o conservador).
// 3ª revisão (30/12): e o "lido_t" (a hora, em segundos de época, da leitura da janela da conversa que deu a conta; null
// sem leitura): vai junto (null quando falta ou torto), e só com ele a «talvez» fecha (a lacunaDe)
function lacunaDoPc(s) {
  const v = s && s.chat_visto && typeof s.chat_visto === "object" ? s.chat_visto : null;
  if (!v || !("primeira_t" in v) || !("nao_vistas" in v)) return null;
  const n = v.nao_vistas, p = v.primeira_t, l = v.lido_t;
  const lido_t = typeof l === "number" && isFinite(l) && l > 0 ? l : null;
  if (typeof n !== "number" || !Number.isInteger(n) || n < 0 || n > 999) return null;
  if (p === null) return n === 0 ? {primeira_t: null, nao_vistas: 0, lido_t} : null;
  return typeof p === "number" && isFinite(p) && p > 0 && n > 0 ? {primeira_t: p, nao_vistas: n, lido_t} : null;
}
// 3ª revisão (30/12, baixo): o agente publica a marca cortada para o segundo inteiro (o PC marcou 100,2; chega 100). Com a
// 1ª não vista do PC no mesmo segundo (100,7), a fala do segundo 100 ainda não foi vista: a marca daqui fica logo antes dele
function marcaDoPc(s) {
  const srv = marcaDoVisto(s);
  if (srv == null) return null;
  const pc = lacunaDoPc(s);
  return pc && pc.primeira_t != null && Math.floor(pc.primeira_t) === Math.floor(srv) ? Math.floor(srv) - 0.001 : srv;
}
// 3ª revisão (30/12, baixo): o chat da central não redesenha o cache inteiro (até CACHE_MAX) a cada volta. Desenha as
// últimas `limite` (EXIBIR_MAX, e mais EXIBIR_MAX a cada vez que ele chega ao alto), as da janela do agente (`naJanela`,
// os ids) e todas as não vistas (a faixa vai antes da 1ª). `desdeT`: a hora do começo do que já foi desenhado nesta abertura
// (o que entrou fica: a linha que ele lê não some por baixo dele quando chegam mais). Devolve {conversa, escondidas (as do
// cache que ficaram de fora), desde (o novo começo)}
const EXIBIR_MAX = 60;
function exibir(conversa, naJanela, marca, limite = EXIBIR_MAX, desdeT = null) {
  const lista = Array.isArray(conversa) ? conversa : [];
  const corte = Math.max(0, lista.length - Math.max(0, limite || 0));
  const tCorte = lista.length ? Number(lista[Math.min(corte, lista.length - 1)].t) || 0 : null;
  const desde = desdeT != null && tCorte != null ? Math.min(desdeT, tCorte) : (desdeT != null ? desdeT : tCorte);
  const fica = (m, i) => i >= corte || (desde != null && (Number(m && m.t) || 0) >= desde)
    || (naJanela && naJanela.has(String(m && m.id))) || naoVista(m, marca);
  const out = lista.filter(fica);
  return {conversa: out, escondidas: lista.length - out.length, desde};
}
// A cobertura do aparelho: os trechos de hora (segundos inteiros, [de, ate]) em que ele recebeu a conversa da central SEM
// buraco. A conversa que o agente publica é sempre um pedaço contínuo do fim da memória dele (o conversa_curta corta só o
// começo; o corte dos tetos vai no aviso), então cada volta cobre [a 1ª hora dela, a última]. Os trechos que se tocam viram
// um; a troca de central (a sessão nova começa depois da última que o aparelho viu da velha) deixa um buraco: conservador.
const COBRE_MAX = 40;
function trechoDe(conversa) {
  let a = Infinity, b = -Infinity;
  for (const m of Array.isArray(conversa) ? conversa : []) {
    const t = m && typeof m === "object" ? Number(m.t) : NaN;
    if (!(isFinite(t) && t > 0)) continue;
    a = Math.min(a, Math.floor(t)); b = Math.max(b, Math.floor(t));
  }
  return isFinite(a) ? [a, b] : null;
}
// Os trechos guardados com o de agora: em ordem, os que se tocam juntos, no máximo COBRE_MAX (os mais novos). Torto sai.
function cobrir(cobre, trecho) {
  const lista = (Array.isArray(cobre) ? cobre : []).filter(x => Array.isArray(x) && x.length === 2
    && Number.isFinite(x[0]) && Number.isFinite(x[1]) && x[0] <= x[1]).map(x => [x[0], x[1]]);
  if (trecho) lista.push([trecho[0], trecho[1]]);
  lista.sort((x, y) => x[0] - y[0]);
  const out = [];
  for (const x of lista) {
    const u = out[out.length - 1];
    if (u && x[0] <= u[1]) u[1] = Math.max(u[1], x[1]);
    else out.push(x);
  }
  return out.slice(-COBRE_MAX);
}
// Desde quando o aparelho tem tudo, sem buraco, até a conversa de agora (`trecho`): o começo do trecho coberto que a
// contém, ou null (sem a conversa de agora não se sabe)
function cobreDesde(cobre, trecho) {
  if (!trecho) return null;
  for (const x of Array.isArray(cobre) ? cobre : []) if (x[0] <= trecho[0] && trecho[1] <= x[1]) return x[0];
  return null;
}
// Os ids que estiveram à vista em duas leituras seguidas (~1 s na tela): a mais nova delas é a vista (o t), ou 0.
function tVisto(antes, agora, tDe) {
  let t = 0;
  for (const id of agora || []) if ((antes || new Set()).has(id)) t = Math.max(t, Number(tDe(id)) || 0);
  return t;
}
// O visto sai? O t é maior que o que já foi e a última saída foi há 2 s ou mais
const VISTO_FREIO_MS = 2000;
// 3ª revisão (30/12, baixo): o visto que o PC não marcou em 60 s (o Konoha fechado, o pedido TARDE ou DEMOROU) volta a sair
const VISTO_REENVIO_MS = 60000;
const mandarVisto = (t, jaFoi, agoraMs, ultimoMs) => t > (jaFoi || 0) && agoraMs - (ultimoMs || 0) >= VISTO_FREIO_MS;

const Chat = {SINAL, normalizar, versaoMin, montar, estadoDoPedido, pelaCaixa, pedidosDaSessao, respostaDeEnquete, textoResposta,
  AGENTE_QUALQUER, SELO, viaDaResposta, viaDoErro, motivoSemEntrega,
  ESPERANDO, respostaDePermissao, traduzirBotao, tituloDaTela, botoesPermissao, textoPermissao, reenviavel, MAX_IMAGENS, imagensDaColagem, imagensDosItens,
  nImagens, mover, marcaTela, citacao, comCitacao, separarCitacao, acharCitada, MARCA_SLACK,
  daOrquestra, temAnexo, corpoDaOrquestra, NOME_ORQ, FOTO_LADO, FOTO_QUALIDADE, FOTO_PEQUENA, FOTO_MAX, PC_GUARDA, tipoDosBytes, orientacaoExif,
  ladoReduzido, bytesDoBase64, comoVaiAFoto,
  rotuloDia, marcacao, escolhidas, completas, acaoResponder, conversaDe, imagemDaColagem, imagemDosItens, esc,
  marcacaoComAcoes,   // 18/12
  SEM_RESPOSTA, semResposta,   // 18/12, à noite (celular-sem-resposta-1812)
  CACHE_MAX, CACHE_MAX_B, marcaDoVisto, naoVista, rotuloNovo, comNovo, contarNaoVistas, paraCache, podarCache, juntarCache,
  tVisto, VISTO_FREIO_MS, mandarVisto,   // 30/12: o chat parado na última vista
  CACHE_TOTAL_B, NAO_CONTA, contaComoNova, chaveDoCache, cacheValido, tetoDoCache, lacunaDe, rotuloLacuna, comLacuna, tParaOPc,   // 30/12: os achados 4, 6 e 7 da revisão
  lacunaDoPc, COBRE_MAX, trechoDe, cobrir, cobreDesde,   // 30/12: a lacuna «talvez» fechada pela 1ª não vista do PC
  marcaDoPc, EXIBIR_MAX, exibir, VISTO_REENVIO_MS};   // 30/12, a 3ª revisão: o segundo da marca, o teto de exibição e o reenvio   // 30/12: a lacuna «talvez» fechada pela 1ª não vista do PC
if (typeof module !== "undefined" && module.exports) module.exports = Chat;
else raiz.Chat = Chat;
})(typeof window !== "undefined" ? window : globalThis);
