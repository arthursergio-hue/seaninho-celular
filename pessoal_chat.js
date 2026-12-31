// A conversa Pessoal no celular, cifrada de ponta a ponta (pessoal_chat.js, 31/12/2026; a fase 2 do docs/LADO-PESSOAL.md do
// konoha-local; o contrato é o CONTRATO-PESSOAL-CELULAR.md da central, e os casos comuns pessoal-canal-casos.json, ao lado
// da pasta web, valem sobre este arquivo).
//
// O pedido do Arthur (31/12, 11h38, do celular, com o print da aba Pessoal «A conversa pessoal fica só no PC · Abra no
// PC»): «Faça funcionar aqui tbm.» A vista Pessoal (lado.js) passa a mostrar, no lugar do «Abra no PC»:
//   - sem a chave neste aparelho: «Conectar a conversa pessoal», o campo do código (24 letras; aceita hífen e espaço), o
//     botão e a frase de que o código fica só aqui; o código errado: «Esse código não abre a conversa»;
//   - com a chave: a conversa (as mesmas mensagens da aba Pessoal do Konoha, pelo Chat.montar e o markdown do chat de
//     hoje), a caixa de mandar, o estado de cada envio (enviando, entregue, na central, erro com o motivo) e o
//     «Desconectar este aparelho».
//
// O protocolo (igual no agente do PC, no Konoha e aqui):
//   - o código: 24 letras do base32 de Crockford (120 bits); na leitura, maiúsculas, sem hífen nem espaço, O→0, I→1, L→1;
//   - a chave: HKDF-SHA256(ikm = os 15 bytes do código, salt "seaninho-pessoal-v1", info "aes-gcm-256", 32 bytes);
//   - o canal (o que o banco vê): os 32 primeiros hex do SHA-256 de "canal|" + chave;
//   - o envelope: base64url(iv de 12 bytes || cifra com a etiqueta), AES-256-GCM, AAD "pes-v1|<canal>|<tipo>", o tipo
//     "conversa" (do PC) ou "fala" (daqui);
//   - a fala: {"v": 1, "cid": "<uuid>", "texto": "<até 8000>", "t": <epoch>}; o mesmo cid ao tentar de novo, cifrado de
//     novo com o t de agora (o banco e a sala do PC são idempotentes pelo cid: a 1ª que chegou vale).
//
// Travas (valem sobre tudo):
//   - o código digitado não fica guardado em lugar nenhum (o campo se limpa ao conectar); a chave vira CryptoKey AES-GCM
//     NÃO exportável, no IndexedDB «seaninho-pessoal» (store «canal»), com o canal ao lado; os 32 bytes brutos só vivem
//     o tempo de calcular o canal e importar a chave (zerados logo depois);
//   - a conversa e as falas só na memória da página: nada no seaninho.ultimo, no localStorage, no sessionStorage nem no
//     cache do service worker (o rpc é POST a outra origem: o sw.js nunca o guarda);
//   - o banco só por dois rpc, o pes_ler e o pes_falar, pelo MESMO cliente da página (o rpc do index.html, com a chave do
//     aparelho); o pes_ler só a cada 5 s e só com a vista Pessoal à frente e a página visível; fora dela, nenhuma chamada;
//   - texto só por textContent; a fala da central pelo markdown do chat de hoje (o Chat.marcacao, que passa tudo pelo
//     esc); nenhum erro mostra texto da conversa nem o que o banco respondeu (só frases fixas);
//   - sem «Melhorar» e sem sugestões. (31/12, 14h40, a central: «a barra de baixo do Pessoal ainda não tem o que a do
//     Hokage tem: o +, o microfone e o histórico») A barra tem os três, nos lugares da do Hokage, com a privacidade por cima:
//       · o 🕓 (as últimas que ele mandou) SÓ na memória da página: as falas dele na conversa decifrada, as daqui que ainda
//         não chegaram nela e as mandadas desde que a página abriu; nada no IndexedDB, no localStorage nem no cache;
//       · o 🎤 é SÓ o ditado do aparelho (SpeechRecognition): a voz vai ao reconhecimento do sistema (no iPhone, a Apple;
//         no Android, o Google), nunca à Seazone nem ao PC, e a tela diz isso na 1ª vez da página. Nada de gravar áudio
//         (getUserMedia de áudio, MediaRecorder) nem do «transcrever» do Hokage (o PC e o IA Hub da Seazone);
//       · o «+» é a folha do Hokage (Foto ou print, Colar imagem, PDF) com os itens desligados e a frase do porquê: a
//         imagem só vai cifrada de ponta a ponta, e o caminho dela no banco e no PC ainda não existe; o PDF a sala do
//         Konoha não aceita (só imagem). Nenhum campo de arquivo: nada é lido do aparelho.
// (31/12, o QR: o Arthur usa iPhone; digitar 24 letras é ruim) O caminho principal é o «Ler o QR do PC»: a câmera
// traseira dentro do app (getUserMedia) e o jsQR 1.4.0 local (lib/jsqr-1.4.0, o do npm, Apache 2.0; carregado só ao
// tocar). O outro caminho é digitar.
// (31/12, 12h5x, depois da revisão de privacidade da central; o «Depois da revisão» do contrato vale sobre o resto)
//   - o QR do Konoha é «seaninho-pessoal:<código>», não um link: a câmera do sistema não o abre no navegador, e o código
//     nunca vai ao histórico GLOBAL dele (que sincroniza com a conta do navegador e que nenhum JS apaga). O leitor aceita
//     o prefixo (sem diferença de maiúsculas, com espaços e hífens) e as 24 letras soltas; link http(s) e «#pessoal=»
//     ele recusa;
//   - a página não pareia por endereço nenhum: com «#pessoal=» na carga ou num hashchange, o fragmento sai da barra pelo
//     replaceState (sem fetch no meio) e o cartão do código diz para ler o QR dentro do app ou digitar;
//   - a câmera desliga em TODO caminho: o leitor de QR carrega ANTES de pedir a câmera (sem ele, «O leitor do QR não
//     carregou: digite o código», e a câmera nem é pedida), o stream fica guardado assim que o getUserMedia resolve e é
//     parado se já cancelou ou se qualquer passo falhou. Lido o código, a câmera desliga NA HORA (todas as tracks stop());
//     o quadro nunca é guardado (a tela de desenho fica fora do documento e é zerada);
//   - nada some calado: a fala que já apareceu no pes_ler e some de lá por 3 leituras seguidas (sem ter sido entregue)
//     vira ⚠ «não chegou ao PC» com «Mandar de novo» (cid novo); o erro do PC mostra o motivo («expirou sem o PC»,
//     «velha demais»).
// (31/12, 13h3x, a reconferência do delta da central: rev-adv\RECONFERENCIA-DELTA.md)
//   - (achado 1) todo reenvio (a repetição sozinha depois da falta de rede e o «Tentar de novo» da recusada pelo banco)
//     cifra DE NOVO com o MESMO cid e o t de agora: o agente recusa a fala com t abaixo do maior já entregue, e o envelope
//     velho levava o t de quando foi escrita; o banco é idempotente pelo cid (a 1ª tentativa que chegou vale). O motivo
//     «relógio do celular adiantado» (a fala com t mais de 10 min no futuro) aparece como «o relógio do celular está
//     adiantado: acerte a hora e mande de novo»;
//   - (achados 2 e 4) o pes_ler devolve só as 20 falas mais novas do canal: a fala só conta como sumida quando a lista
//     veio com MENOS de 20 (a janela não encheu); com 20, a leitura não conta (como a que falhou), e a «nova» que saiu da
//     janela porque chegaram outras (o PC fora) não vira ⚠ falso nem é mandada em dobro;
//   - (achado 5) o «#pessoal=» no endereço (na carga ou no hashchange) avisa SEMPRE, também com o aparelho pareado: aí
//     num aviso na conversa, «Esse link deixou o código no histórico do navegador: troque o código no Konoha.»; o
//     código nunca é lido do endereço nem guardado.
// (31/12, 15h2x, a v78: a imagem cifrada; o CONTRATO-IMAGEM-CIFRADA.md da central vale sobre o resto) O «+» liga «Foto
// ou print» e «Colar imagem» (o PDF segue desligado, com a frase curta). O caminho da imagem mora no pessoal_anexo.js (a
// redução no aparelho, sem EXIF, as partes cifradas com a AAD de cada parte, o pes_anexar e o campo de arquivo); aqui
// ficam a prévia na caixa (o desenho do #dAnexo do Hokage: .anexo, .anexo-foto e o ✕), a fala com os «anexos» (o
// descritor dentro da fala cifrada), a ORDEM (todas as partes confirmadas pelo pes_anexar e só DEPOIS o pes_falar) e o
// balão com a miniatura (o mesmo <img> da prévia, só na memória; o URL já revogado). Sem o pessoal_anexo.js, o «+» segue
// todo desligado. Erros com frase fixa: «sem espaço agora, tente de novo daqui a pouco» (o teto do banco; «Tentar de
// novo» sobe só as partes que faltam, com o mesmo cid) e, do PC, «a imagem não chegou inteira» («Mandar de novo», cid novo).
// (31/12, os achados do cético da v78) Cada recusa do pes_anexar tem a frase fixa própria (B5; nada do banco na tela): a
// fila do canal cheia é o mesmo «sem espaço agora…»; o PC sem batida é «O PC está sem sinal agora: a imagem vai quando
// ele voltar.» com «Tentar de novo» no mesmo cid, e a imagem sobe sozinha no 1º sinal do PC (a conversa com versão nova:
// só o PC publica); a fala que o PC já fechou é «o PC já fechou essa mensagem: mande de novo» com «Mandar de novo» (cid
// novo: aquele cid não aceita mais parte). O REFAZER_MS (B3) conta da parte MAIS VELHA confirmada: o banco renova o
// criado no «repetida» e a retenção de 2 h volta a contar. A fala só de imagem chega na conversa do PC como «[imagem]»:
// com a miniatura daqui (pelo cid), o balão é só ela; sem ela (outro aparelho, recarregou), «📷 imagem» discreto; o
// «[imagem]» não entra no 🕓 nem volta pelo «Mandar de novo» (sem a imagem não há o que mandar).
// (31/12, a reconferência do cético da v78) O FREIO do «sem sinal» (a sonda P1: com o banco dizendo «sem sinal», cada
// versão nova da conversa subia 1 parte de 350 KB, 121 vezes em 10 min): a imagem sobe de novo sozinha no máximo 1 vez
// por minuto (mais de AUTO_MS desde a última recusa, a do envio e a do «Tentar de novo» também) e no máximo AUTO_MAX vezes
// por fala; depois, só o «Tentar de novo», com a frase «O PC segue sem sinal: …» (a de antes prometia «vai quando ele
// voltar»). Não espera mais a conversa mudar: o PC pode voltar com a conversa parada, e a frase promete a ida. O
// «[imagem]» de QUALQUER «de» (a central, outra sessão) é o marcador: «📷 imagem» discreto, sem a miniatura e sem o
// markdown. O «[imagem]» que ele DIGITOU daqui (o cid guardado só na memória, no mandar) segue texto. A conversa do PC não
// marca a diferença (o agente publica o mesmo texto «[imagem]», sem campo à parte): o digitado no Konoha, num outro
// aparelho ou antes de recarregar vira o marcador (risco anotado; um campo à parte na conversa seria do contrato e do
// agente, sem mudar a página além de ler o campo).
// Rodar os testes (da pasta celular): node --test test_pessoal_chat.cjs ; a página: test_web_lado_chat.py.
(function (raiz) {
  "use strict";

  const ALFA = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  const TAM = 24;
  const SAL = "seaninho-pessoal-v1", INFO = "aes-gcm-256";
  const IDB = "seaninho-pessoal", LOJA = "canal", REG = "atual";
  const LER_MS = 5000;            // o pes_ler com a vista à frente (o contrato, depois da revisão: a cota de log)
  const SUMIU_LEITURAS = 3;       // leituras seguidas sem a fala que já apareceu no banco: «não chegou ao PC»
  const JANELA = 20;              // o pes_ler devolve as 20 falas mais novas do canal: com 20, a ausência não prova nada
  const FALA_MAX = 8000;          // letras de uma fala
  const TEXTO_MAX = 16000;        // letras de uma mensagem da conversa (o PC corta antes)
  const CONVERSA_MAX = 60;        // mensagens desenhadas (o PC manda até 24)
  const FALAS_MAX = 30;           // falas daqui guardadas na memória
  const MINIS = 12;               // (a v78) miniaturas das imagens mandadas daqui, só na memória
  // (a v78; o B3 do cético) a parte confirmada há mais disso sobe de novo antes da fala: a retenção do banco apaga a parte
  // 2 h depois do «criado» dela, e o pes_anexar da mesma parte («repetida») renova o criado (a frente do banco, 31/12); a
  // que a retenção já apagou entra de novo. Conta da parte MAIS VELHA (a 1ª confirmada desde a última vez que zerou)
  const REFAZER_MS = 60 * 60000;
  // (a reconferência do cético, a sonda P1) o freio do reenvio sozinho do «sem sinal»: mais de 1 min desde a última recusa
  // e no máximo 10 por fala (depois, só o «Tentar de novo»)
  const AUTO_MS = 60000;
  const AUTO_MAX = 10;
  const SO_IMAGEM = "[imagem]";   // (a v78) o texto da fala só de imagem na conversa do PC (o agente publica assim)
  const DIGITADAS_MAX = 30;       // cids das falas em que ele digitou «[imagem]» de verdade (só na memória)
  const MOTIVO_MAX = 120;
  const CID = /^[0-9A-Za-z-]{8,64}$/;

  const TEXTOS = {
    titulo: "Conectar a conversa pessoal",
    dica: "O código aparece no Konoha, na aba Pessoal. Ele fica só neste aparelho: nem o banco lê a conversa.",
    campo: "Código de 24 letras",
    botao: "Conectar",
    conectando: "Conectando…",
    vazio: "Digite o código de 24 letras que aparece no Konoha.",
    curto: n => `O código tem 24 letras: ${n === 1 ? "falta 1" : `faltam ${n}`}.`,
    longo: "O código tem 24 letras: sobrou letra.",
    letra: "Esse código tem uma letra que não existe nele (só 0 a 9 e A a Z, sem U).",
    errado: "Esse código não abre a conversa",
    erradoDica: "Confira as letras no Konoha. Se o código acabou de aparecer lá, espere alguns segundos e tente de novo.",
    semRede: "Sem rede agora: tente de novo.",
    semBanco: "O banco ainda não tem a conversa pessoal: falta atualizar o banco.",
    banco: "O banco não respondeu agora: tente de novo.",
    semCifra: "Este navegador não tem a cifra que a conversa pessoal usa.",
    semAparelho: "Este aparelho ainda não está pareado com o PC.",
    naoGuardou: "Este aparelho não guardou a chave: na próxima vez, digite o código de novo.",
    privado: "Cifrada de ponta a ponta: só este aparelho e o PC leem.",
    desconectar: "Desconectar este aparelho",
    confirmar: "Toque de novo para desconectar",
    caixa: "Mensagem à central pessoal",
    enviar: "Enviar",
    vazia: "Ainda sem mensagens na conversa pessoal.",
    abrindo: "Abrindo a conversa…",
    naoAbriu: "A última conversa que chegou não abriu com a chave deste aparelho. Se o código foi trocado no Konoha, " +
              "desconecte e conecte de novo.",
    lerRede: "Sem rede agora: tento de novo em 5 s.",
    lerBanco: "O banco não respondeu: tento de novo em 5 s.",
    longa: n => `Até 8000 letras (${n} agora).`,
    foraDoAr: "A central pessoal não está no ar agora: a mensagem espera o PC.",
    mandarDeNovo: "Mandar de novo",
    tentarDeNovo: "Tentar de novo",
    lerQr: "Ler o QR do PC",
    ouDigite: "ou digite o código",
    apontar: "Aponte para o QR do cartão «Conversa no celular», no Konoha do PC.",
    abrindoCamera: "Abrindo a câmera…",
    cancelar: "Cancelar",
    semCamera: "Sem a câmera: digite o código",
    semLeitor: "O leitor do QR não carregou: digite o código",
    qrOutro: "Esse QR não é o do Konoha: aponte para o do cartão «Conversa no celular».",
    peloLink: "O link não conecta: o código ficaria no histórico do navegador. Use «Ler o QR do PC» aqui no app ou digite " +
              "o código; se esse link já foi aberto, troque o código no Konoha.",
    linkNoHistorico: "Esse link deixou o código no histórico do navegador: troque o código no Konoha.",
    naoChegou: "não chegou ao PC",
    // (31/12, 13h46) a tela com o desenho do chat do Hokage: o cabeçalho, o menu ⋯, o «Ler mais» e o «↓»
    nome: "Central pessoal",
    voltar: "Voltar à Seazone",
    naoConectado: "conecte este aparelho",
    maisRotulo: "Mais: a cifra, voltar à Seazone e desconectar",
    menu: "Conversa pessoal",
    placeholder: "Mensagem",
    lerMais: "Ler mais",
    lerMenos: "Mostrar menos",
    descer: "Ir para as mensagens mais novas",
    // (31/12, 14h40) a barra com o que a do Hokage tem: o «+», o 🎤 (o ditado do aparelho) e o 🕓 (as últimas)
    maisCaixa: "Mais: anexar imagem ou arquivo",
    anexar: "Anexar arquivo",
    foto: "Foto ou print", fotoDica: "Da galeria ou da câmera",
    colar: "Colar imagem", colarDica: "A foto ou o print que você copiou",
    pdf: "PDF", pdfDica: "Do app Arquivos",
    semAnexo: "A imagem, cifrada de ponta a ponta, está chegando a esta conversa.",   // a central, 15h2x: curta e sem data
    falar: "Ditar (o ditado do aparelho)",
    ditadoTit: "O ditado do aparelho",
    ditadoAviso: "A voz vai ao reconhecimento de fala do aparelho ou do navegador (no iPhone, o da Apple) para virar texto. " +
                 "Nada vai à Seazone nem ao PC: só o texto, cifrado, quando você mandar.",
    ditar: "Ditar",
    agoraNao: "Agora não",
    ouvindo: "● Ouvindo (ditado do aparelho) · toque no microfone para parar",
    semDitado: "Este aparelho não dita aqui: use o microfone do teclado.",
    ditadoNegado: "Sem permissão para o ditado: libere o microfone e o reconhecimento de fala nos Ajustes, ou use o " +
                  "microfone do teclado.",
    naoOuvi: "Não ouvi nada: toque no microfone e fale.",
    ditadoRede: "O ditado do aparelho precisa de internet agora: use o microfone do teclado.",
    ditadoFalhou: "O ditado parou: toque no microfone de novo ou use o do teclado.",
    historico: "Últimas mensagens",
    histVazio: "Nada mandado ainda",
    histDica: "toque para pôr na caixa",
    rascunho: "Seu rascunho",
    // (31/12, a v78) a imagem cifrada
    semPdf: "O PDF ainda não vai na conversa pessoal: só imagem.",
    semEspaco: "sem espaço agora, tente de novo daqui a pouco",
    semSinal: "O PC está sem sinal agora: a imagem vai quando ele voltar.",
    semSinalParou: "O PC segue sem sinal: toque em «Tentar de novo» quando ele voltar.",   // depois das AUTO_MAX
    fechada: "o PC já fechou essa mensagem: mande de novo",
    subindo: (i, n) => `enviando a imagem: ${i} de ${n}`,
    soImagem: "📷 imagem",
  };
  // o motivo que o PC (ou o banco) grava na fala que não entregou, em palavras; o resto vai como veio (até 120 letras)
  const MOTIVO_DO_PC = {
    "expirou sem o PC": "expirou sem o PC (ele ficou fora do ar mais de 1 dia)",
    "velha demais": "velha demais (o PC só entrega a mensagem de até 12 h)",
    "relógio do celular adiantado": "o relógio do celular está adiantado: acerte a hora e mande de novo",
    "a imagem não chegou inteira": "a imagem não chegou inteira ao PC: mande de novo",
  };
  // o sinal de cada fala minha (os do chat de hoje: 🕓 ✓ ✓✓ ✓✓ azul ⚠) e o nome dele em palavras
  const NOME_SINAL = {mandando: "enviando", enviado: "enviando ao PC", entregue: "entregue", lido: "na central", erro: "não foi"};
  const SINAL = {mandando: "🕓", enviado: "✓", entregue: "✓✓", lido: "✓✓", erro: "⚠"};
  // a sala do Konoha (o sala.py): ainda não digitada na central, ou não saiu
  const SALA_ESPERA = new Set(["esperando", "digitando", "na_fila", "pela_caixa", "talvez", "enviando"]);
  const SALA_ERRO = new Set(["falhou", "expirou"]);
  const DE_EU = new Set(["eu", "arthur"]);
  const DE_AVISO = new Set(["aviso", "comando", "konoha", "direcionada"]);

  // ---- o código e a chave ------------------------------------------------------------------------------------------
  function normalizar(t) {
    return String(t == null ? "" : t).toUpperCase().replace(/[\s\-‐-―]/g, "")
      .replace(/O/g, "0").replace(/[IL]/g, "1");
  }

  // o código lido do que ele digitou: {ok, codigo} ou {ok: false, erro: "vazio" | "letra" | "curto" | "longo", falta?}
  function conferir(entrada) {
    const c = normalizar(entrada);
    if (!c) return {ok: false, erro: "vazio"};
    for (const ch of c) if (ALFA.indexOf(ch) < 0) return {ok: false, erro: "letra"};
    if (c.length < TAM) return {ok: false, erro: "curto", falta: TAM - c.length};
    if (c.length > TAM) return {ok: false, erro: "longo"};
    return {ok: true, codigo: c};
  }

  function fraseDoErro(r) {
    if (!r || r.ok) return "";
    if (r.erro === "curto") return TEXTOS.curto(r.falta || 0);
    return TEXTOS[r.erro] || TEXTOS.errado;
  }

  const grupos = c => (String(c).match(/.{1,4}/g) || []).join("-");

  // ---- o QR do PC (o «Depois da revisão» do contrato; a seção «qr» dos casos comuns) --------------------------------
  // O QR do Konoha é «seaninho-pessoal:<código>» (não um link: a câmera do sistema não o abre no navegador). O código sai
  // do prefixo (sem diferença de maiúsculas, com espaços e hífens) ou das 24 letras soltas (o mesmo que digitar). Link
  // http(s) e «#pessoal=» não pareiam (null), nem o endereço com o prefixo no meio, nem outro prefixo.
  const PREFIXO_QR = "seaninho-pessoal:";
  const LINK = /^[a-z][a-z0-9+.-]*:\/\/|pessoal=/i;
  function codigoDoQr(texto) {
    const t = String(texto == null ? "" : texto).trim();
    if (!t || t.length > 600 || LINK.test(t)) return null;
    const bruto = t.slice(0, PREFIXO_QR.length).toLowerCase() === PREFIXO_QR ? t.slice(PREFIXO_QR.length) : t;
    const k = conferir(bruto);
    return k.ok ? k.codigo : null;
  }

  // ---- o «#pessoal=» no endereço: sai da barra e NÃO pareia (o achado 15 da revisão) ----------------------------------
  // Um link com «#pessoal=<código>» (um QR antigo, um link colado) já foi gravado pelo navegador no histórico GLOBAL antes
  // de qualquer script rodar, e nenhum JS o apaga de lá: por isso a página não pareia por endereço nenhum. Ela só tira o
  // fragmento da barra pelo replaceState (sem fetch no meio), na carga deste arquivo (antes do script principal) e a cada
  // hashchange (a página já aberta: a navegação só de fragmento), e o cartão do código diz o caminho certo.
  const TEM_LINK = /(?:^#|[#&])pessoal=/i;
  let linkVisto = false;
  function tirarLink() {
    try {
      const loc = raiz.location, hist = raiz.history;
      if (!loc || !hist || typeof hist.replaceState !== "function" || !TEM_LINK.test(String(loc.hash || ""))) return false;
      hist.replaceState(hist.state, "", String(loc.pathname || "") + String(loc.search || ""));
      return true;
    } catch (e) { return false; }
  }
  if (tirarLink()) linkVisto = true;
  if (raiz && typeof raiz.addEventListener === "function")
    raiz.addEventListener("hashchange", () => { if (tirarLink()) { linkVisto = true; avisarLink(); } });

  // as 24 letras como um número em base 32 (a 1ª é a mais significativa), em 15 bytes big-endian
  function bytesDoCodigo(c) {
    let n = 0n;
    for (const ch of c) n = n * 32n + BigInt(ALFA.indexOf(ch));
    const b = new Uint8Array(15);
    for (let i = 14; i >= 0; i--) { b[i] = Number(n & 0xffn); n >>= 8n; }
    return b;
  }

  const hex = b => Array.from(b, x => x.toString(16).padStart(2, "0")).join("");
  const enc = new TextEncoder();
  const dec = new TextDecoder("utf-8", {fatal: true});

  function cifra(cr) {
    const c = cr || raiz.crypto;
    if (!c || !c.subtle || typeof c.getRandomValues !== "function") throw new Error("sem WebCrypto");
    return c;
  }

  // os 32 bytes da chave: só para o canal e o import (quem chama zera); o ikm zerado aqui
  async function derivarBruta(codigo, cr) {
    const c = cifra(cr), ikm = bytesDoCodigo(codigo);
    try {
      const base = await c.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
      const bits = await c.subtle.deriveBits({name: "HKDF", hash: "SHA-256", salt: enc.encode(SAL), info: enc.encode(INFO)},
                                             base, 256);
      return new Uint8Array(bits);
    } finally { ikm.fill(0); }
  }

  async function canalDe(bruta, cr) {
    const c = cifra(cr), pre = enc.encode("canal|"), junto = new Uint8Array(pre.length + bruta.length);
    junto.set(pre); junto.set(bruta, pre.length);
    try { return hex(new Uint8Array(await c.subtle.digest("SHA-256", junto))).slice(0, 32); }
    finally { junto.fill(0); }
  }

  // {chave: CryptoKey AES-GCM não exportável, canal}
  async function chaveDoCodigo(codigo, cr) {
    const c = cifra(cr), bruta = await derivarBruta(codigo, c);
    try {
      const canal = await canalDe(bruta, c);
      const chave = await c.subtle.importKey("raw", bruta, {name: "AES-GCM"}, false, ["encrypt", "decrypt"]);
      return {chave, canal};
    } finally { bruta.fill(0); }
  }

  // ---- o envelope --------------------------------------------------------------------------------------------------
  function b64u(b) {
    let s = "";
    for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
    return raiz.btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function deb64u(t) {
    const s = String(t == null ? "" : t);
    if (!/^[A-Za-z0-9_-]*$/.test(s) || s.length % 4 === 1) throw new Error("envelope torto");
    const bin = raiz.atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
    const b = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    return b;
  }
  const aad = (canal, tipo) => enc.encode(`pes-v1|${canal}|${tipo}`);

  async function cifrar(chave, canal, tipo, texto, opcoes) {
    const o = opcoes || {}, c = cifra(o.cr);
    const iv = o.iv ? Uint8Array.from(o.iv) : c.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await c.subtle.encrypt({name: "AES-GCM", iv, additionalData: aad(canal, tipo)}, chave,
                                                     enc.encode(String(texto))));
    const out = new Uint8Array(12 + ct.length);
    out.set(iv); out.set(ct, 12);
    return b64u(out);
  }

  // o texto, ou o erro (o envelope torto, a etiqueta que não confere, o canal ou o tipo trocado)
  async function decifrar(chave, canal, tipo, envelope, cr) {
    const c = cifra(cr), b = deb64u(envelope);
    if (b.length < 12 + 16) throw new Error("envelope curto");
    const pt = await c.subtle.decrypt({name: "AES-GCM", iv: b.subarray(0, 12), additionalData: aad(canal, tipo)}, chave,
                                      b.subarray(12));
    return dec.decode(pt);
  }

  // ---- a conversa e a fala -----------------------------------------------------------------------------------------
  const num = v => (typeof v === "number" && isFinite(v) && v > 0 ? v : 0);
  const str = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");

  // a conversa decifrada, conferida campo a campo (o que não é do protocolo cai), ou null
  function lerConversa(texto) {
    let j;
    try { j = JSON.parse(texto); } catch (e) { return null; }
    if (!j || typeof j !== "object" || Array.isArray(j) || j.v !== 1 || !Array.isArray(j.mensagens)) return null;
    const mensagens = [];
    for (const m of j.mensagens.slice(-CONVERSA_MAX)) {
      if (!m || typeof m !== "object" || typeof m.texto !== "string") continue;
      const id = typeof m.id === "string" || typeof m.id === "number" ? String(m.id).slice(0, 120) : "";
      if (!id) continue;
      const de = typeof m.de === "string" ? m.de : "";
      const x = {id, de: DE_EU.has(de) ? "eu" : DE_AVISO.has(de) ? "aviso" : "claude", texto: m.texto.slice(0, TEXTO_MAX),
                 t: num(m.t)};
      if (typeof m.cid === "string" && CID.test(m.cid)) x.cid = m.cid;
      if (m.sala && typeof m.sala === "object" && !Array.isArray(m.sala)) {
        const estado = str(m.sala.estado, 40), frase = str(m.sala.frase, 200);
        if (estado || frase) x.sala = {estado, frase};
      }
      mensagens.push(x);
    }
    return {v: 1, t: num(j.t), estado: str(j.estado, 40), nome: str(j.nome, 80), mensagens, visto_t: num(j.visto_t) || null};
  }

  function novoCid(cr) {
    const c = cr || raiz.crypto;
    if (c && typeof c.randomUUID === "function") return c.randomUUID();
    const b = cifra(c).getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
    const h = hex(b);
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }

  // o JSON da fala (antes de cifrar); com imagem, os «anexos» (o descritor de cada uma: partes, mime, bytes e sha256)
  // vão DENTRO da fala cifrada (o banco só vê a parte e o blob de cada pedaço)
  function corpoDaFala(cid, texto, t, anexos) {
    const j = {v: 1, cid, texto: String(texto).slice(0, FALA_MAX), t: Math.floor(t)};
    if (Array.isArray(anexos) && anexos.length) j.anexos = anexos;
    return JSON.stringify(j);
  }

  // o estado das falas no banco (o pes_ler): cid → {estado, motivo}
  function falasDoBanco(lista) {
    const out = {};
    for (const f of Array.isArray(lista) ? lista : []) {
      if (!f || typeof f !== "object" || typeof f.cid !== "string" || !CID.test(f.cid)) continue;
      const estado = ["nova", "entregue", "erro"].indexOf(f.estado) >= 0 ? f.estado : "nova";
      out[f.cid] = {estado, motivo: str(f.motivo, MOTIVO_MAX)};
    }
    return out;
  }

  // o motivo do erro que o PC (ou a retenção do banco) gravou, em palavras
  function motivoDoPc(m) {
    const t = str(m, MOTIVO_MAX).trim();
    if (!t) return "o PC não entregou";
    return Object.prototype.hasOwnProperty.call(MOTIVO_DO_PC, t) ? MOTIVO_DO_PC[t] : `o PC não entregou: ${t}`;
  }

  // o sinal da minha fala que ainda não está na conversa: o que o banco diz dela (ou o que disse da última vez que ela
  // apareceu lá: a entregue que saiu da lista das 20 não volta a ✓), senão o envio daqui. A que apareceu no banco ainda
  // sem entregar e sumiu de lá por 3 leituras seguidas (a retenção, quem apagou) vira ⚠ «não chegou ao PC».
  function sinalDaFala(f, banco) {
    const b = banco && Object.prototype.hasOwnProperty.call(banco, f.cid) ? banco[f.cid] : f.visto || null;
    if (b && b.estado === "erro") return {sinal: "erro", motivo: motivoDoPc(b.motivo), acao: "novo"};
    if (b && b.estado === "entregue") return {sinal: "entregue", motivo: ""};
    if ((f.sumiu || 0) >= SUMIU_LEITURAS) return {sinal: "erro", motivo: TEXTOS.naoChegou, acao: "novo"};
    if (f.estado === "semEspaco") return {sinal: "erro", motivo: TEXTOS.semEspaco, acao: "mesmo"};   // o teto do banco
    if (f.estado === "semSinal")                                                                     // o PC sem batida
      return {sinal: "erro", motivo: (f.autos || 0) >= AUTO_MAX ? TEXTOS.semSinalParou : TEXTOS.semSinal, acao: "mesmo"};
    if (f.estado === "fechada") return {sinal: "erro", motivo: TEXTOS.fechada, acao: "novo"};       // o cid já fechado
    if (f.estado === "recusada") return {sinal: "erro", motivo: "o banco recusou a mensagem", acao: "mesmo"};
    if (b || f.estado === "enviado") return {sinal: "enviado", motivo: ""};
    return {sinal: "mandando", motivo: f.estado === "rede" ? "sem rede: tento de novo"
      : f.subindo ? TEXTOS.subindo(f.subindo.i, f.subindo.n) : ""};
  }

  // a fala só de imagem na conversa do PC: o «[imagem]» do agente (a imagem não vem na conversa)
  const soImagem = t => String(t == null ? "" : t).trim() === SO_IMAGEM;

  // o «[imagem]» da conversa é o marcador (de qualquer «de»), menos o que ele digitou daqui: digitadas, os cids das falas
  // em que o texto era «[imagem]» de verdade (só na memória; a conversa do PC não marca a diferença)
  const marcador = (m, digitadas) => !!m && soImagem(m.texto)
    && !(m.cid && digitadas && typeof digitadas.has === "function" && digitadas.has(m.cid));

  // o sinal da minha fala que já está na conversa do PC, pela sala do Konoha (a só de imagem sem «Mandar de novo»: a
  // imagem não está mais aqui, e mandar o «[imagem]» como texto não a manda). marca: o «[imagem]» é o marcador (o
  // linhasDe diz; sem ele, o texto decide)
  function sinalDaSala(m, marca) {
    const e = (m.sala && m.sala.estado) || "", frase = (m.sala && m.sala.frase) || "";
    const so = marca === undefined ? soImagem(m.texto) : !!marca;
    if (SALA_ERRO.has(e)) return {sinal: "erro", erro: frase || "a central não recebeu", acao: so ? "" : "novo", frase: ""};
    if (SALA_ESPERA.has(e)) return {sinal: "entregue", frase};
    return {sinal: "lido", frase};
  }

  // as linhas do chat (as da conversa, as minhas falas que ainda não chegaram nela e os dias), pelo Chat.montar de hoje.
  // minis (a v78): cid → a miniatura da imagem mandada daqui (o <img> só na memória), no balão da fala local e, depois, no
  // da conversa do PC com o mesmo cid (a conversa do PC não leva imagem). digitadas (a reconferência do cético): os cids
  // do «[imagem]» que ele digitou daqui; o resto do «[imagem]», de qualquer «de», sai com soImagem (o «📷 imagem»)
  function linhasDe(conversa, falas, banco, agora, ChatMod, minis, digitadas) {
    const msgs = conversa ? conversa.mensagens : [];
    const cids = new Set(msgs.filter(m => m.cid).map(m => m.cid));
    const mini = cid => (cid && minis && typeof minis.get === "function" && minis.has(cid) ? minis.get(cid).el || null : null);
    const conv = msgs.map(m => {
      const so = marcador(m, digitadas);
      const x = m.de === "eu" ? Object.assign({}, m, sinalDaSala(m, so)) : Object.assign({}, m);
      if (so) x.soImagem = true;
      if (m.de === "eu" && mini(m.cid)) x.mini = mini(m.cid);
      return x;
    });
    const locais = (falas || []).filter(f => !cids.has(f.cid)).map(f => {
      const s = sinalDaFala(f, banco);
      const l = {id: "f:" + f.cid, de: "eu", texto: f.texto, t: f.t, sinal: s.sinal, erro: s.motivo, cid: f.cid,
                 acao: s.acao || "", local: true};
      const el = (f.img && f.img.mini) || mini(f.cid);
      if (el) l.mini = el;
      return l;
    });
    const C = ChatMod || (typeof module !== "undefined" && module.exports ? require("./chat.js") : raiz.Chat);
    if (C && typeof C.montar === "function") return C.montar({id: "pessoal", conversa: conv}, [], locais, agora);
    return conv.concat(locais).sort((a, z) => (a.t || 0) - (z.t || 0)).map(m => Object.assign({tipo: "msg"}, m));
  }

  // ---- o 🕓 (as últimas que ele mandou, como o do Hokage) -------------------------------------------------------------
  // SÓ na memória da página: as falas dele na conversa decifrada (a do PC, até 24), as daqui que ainda não chegaram nela e as
  // mandadas desde que a página abriu. A mais nova primeiro; cada texto uma vez (os espaços juntos); vazio e acima de 8000
  // fora; até 50. Nada disso vai a armazenamento nenhum: recarregou, a lista volta só pela conversa.
  const HIST_MAX = 50;
  function historicoDe(conversa, falas, enviadas, max) {
    const todos = [];
    const pos = (t, texto) => {
      const x = String(texto == null ? "" : texto).trim();
      if (x && x.length <= FALA_MAX) todos.push({t: num(t), texto: x, i: todos.length});
    };
    for (const m of conversa && Array.isArray(conversa.mensagens) ? conversa.mensagens : [])
      if (m && m.de === "eu" && !soImagem(m.texto)) pos(m.t, m.texto);   // o «[imagem]» do PC não é o que ele digitou
    for (const f of Array.isArray(falas) ? falas : []) if (f) pos(f.t, f.texto);
    for (const e of Array.isArray(enviadas) ? enviadas : []) if (e) pos(e.t, e.texto);
    todos.sort((a, z) => z.t - a.t || z.i - a.i);
    const vistos = new Set(), out = [];
    for (const it of todos) {
      const k = it.texto.replace(/\s+/g, " ");
      if (vistos.has(k)) continue;
      vistos.add(k);
      out.push({t: it.t, texto: it.texto});
      if (out.length >= (max || HIST_MAX)) break;
    }
    return out;
  }

  // ---- a guarda da chave (o IndexedDB; nos testes, a de mentira) -----------------------------------------------------
  function guardaIdb(idb) {
    const abrir = () => new Promise((ok, falha) => {
      if (!idb || typeof idb.open !== "function") return falha(new Error("sem IndexedDB"));
      const r = idb.open(IDB, 1);
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(LOJA)) r.result.createObjectStore(LOJA); };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => falha(r.error || new Error("IndexedDB"));
      r.onblocked = () => falha(new Error("IndexedDB bloqueado"));
    });
    const op = (modo, fn) => abrir().then(db => new Promise((ok, falha) => {
      let r;
      try {
        const tx = db.transaction(LOJA, modo);
        r = fn(tx.objectStore(LOJA));
        tx.oncomplete = () => { db.close(); ok(r && "result" in r ? r.result : undefined); };
        tx.onerror = tx.onabort = () => { db.close(); falha(tx.error || new Error("IndexedDB")); };
      } catch (e) { db.close(); falha(e); }
    }));
    return {
      ler: () => op("readonly", s => s.get(REG)),
      gravar: reg => op("readwrite", s => s.put(reg, REG)),
      apagar: () => op("readwrite", s => s.clear()),
    };
  }

  // ---- o controle (sem tela: os testes o dirigem com um banco, uma guarda e um relógio de mentira) ------------------
  // op: {rpc(nome, args), guarda, doc, relogio: {setTimeout, clearTimeout}, cr, agora(): ms, temChave(): bool,
  //      desenhar()}
  function criar(op) {
    const o = op || {};
    const rel = o.relogio || raiz;
    const agora = typeof o.agora === "function" ? o.agora : () => Date.now();
    const st = {pronta: false, chave: null, canal: "", versao: 0, conversa: null, banco: {}, falas: [], enviadas: [], vista: false,
                conectando: false, erro: "", erroDica: "", rede: "", naoAbriu: false, guardou: true, lendo: false,
                timer: null, lidoEm: 0, avisoLink: false, minis: new Map(), digitadas: new Set()};
    // (a v78) o caminho da imagem (o pessoal_anexo.js; nos testes, o de lá carregado pelo require)
    const anexoMod = () => o.anexo || raiz.PessoalAnexo || null;
    // as miniaturas das imagens mandadas daqui (cid → {el, soltar}), só na memória e no máximo MINIS (as mais velhas saem)
    function guardarMini(cid, img) {
      if (!img || !img.mini) return;
      st.minis.delete(cid);
      st.minis.set(cid, {el: img.mini, soltar: img.soltar});
      while (st.minis.size > MINIS) {
        const [k, v] = st.minis.entries().next().value;
        st.minis.delete(k);
        if (v && typeof v.soltar === "function") { try { v.soltar(); } catch (e) { /* já saiu */ } }
      }
    }
    function esquecerImagens() {
      for (const v of st.minis.values()) if (v && typeof v.soltar === "function") { try { v.soltar(); } catch (e) { /* já saiu */ } }
      st.minis.clear();
      for (const f of st.falas) if (f.img && f.img.bytes && typeof f.img.bytes.fill === "function") f.img.bytes.fill(0);
    }
    const desenhar = () => { if (typeof o.desenhar === "function") { try { o.desenhar(); } catch (e) { /* a tela não derruba */ } } };
    const visivel = () => !o.doc || o.doc.visibilityState === undefined || o.doc.visibilityState === "visible";
    const aparelho = () => (typeof o.temChave === "function" ? !!o.temChave() : true);
    const deveLer = () => st.pronta && st.vista && !!st.chave && !!st.canal && visivel() && aparelho();

    function parar() { if (st.timer != null) { rel.clearTimeout(st.timer); st.timer = null; } }
    function agendar() {
      parar();
      if (deveLer()) st.timer = rel.setTimeout(() => { st.timer = null; ler(); }, LER_MS);
    }

    function zerar() {
      parar();
      esquecerImagens();
      st.digitadas.clear();
      Object.assign(st, {chave: null, canal: "", versao: 0, conversa: null, banco: {}, falas: [], enviadas: [], rede: "", naoAbriu: false,
                         erro: "", erroDica: "", conectando: false, avisoLink: false});
    }

    async function iniciar() {
      try {
        const reg = o.guarda ? await o.guarda.ler() : null;
        if (reg && typeof reg === "object" && reg.chave && typeof reg.canal === "string" && /^[0-9a-f]{32}$/.test(reg.canal)) {
          st.chave = reg.chave; st.canal = reg.canal;
        }
      } catch (e) { /* sem IndexedDB: pede o código */ }
      st.pronta = true;
      desenhar();
      if (deveLer()) ler(); else agendar();
    }

    // a vista Pessoal à frente (true) ou não (false): só com ela (e a página visível) o pes_ler anda
    function vista(aberta) {
      const era = st.vista;
      st.vista = !!aberta;
      if (!st.vista) { parar(); return; }
      if (!era || st.timer == null) {
        if (deveLer() && !st.lendo && agora() - st.lidoEm > 1500) ler(); else agendar();
      }
    }
    function visibilidade() {
      if (!visivel()) { parar(); return; }
      if (deveLer() && !st.lendo && agora() - st.lidoEm > 1500) ler(); else agendar();
    }
    if (o.doc && typeof o.doc.addEventListener === "function") o.doc.addEventListener("visibilitychange", visibilidade);

    async function abrirConversa(chave, canal, r) {
      if (!r || typeof r !== "object" || typeof r.blob !== "string" || !r.blob) return null;
      try { return lerConversa(await decifrar(chave, canal, "conversa", r.blob, o.cr)); } catch (e) { return null; }
    }

    async function ler() {
      if (!deveLer() || st.lendo) return;
      st.lendo = true;
      st.lidoEm = agora();
      const canal = st.canal, chave = st.chave;
      try {
        const r = await o.rpc("pes_ler", {canal, versao: st.versao});
        if (canal !== st.canal) return;                        // desconectou no meio
        st.rede = "";
        if (r && typeof r === "object") {
          if (typeof r.blob === "string" && r.blob) {
            const c = await abrirConversa(chave, canal, r);
            if (canal !== st.canal) return;
            if (c) { st.conversa = c; st.naoAbriu = false; } else st.naoAbriu = true;
            st.versao = num(r.versao) || st.versao;            // a que não abriu também: não a baixa de novo a cada 5 s
          }
          if (Array.isArray(r.falas)) { st.banco = falasDoBanco(r.falas); contarSumidas(r.falas.length >= JANELA); }
        }
      } catch (e) {
        if (canal === st.canal) st.rede = e && e.rede ? TEXTOS.lerRede : TEXTOS.lerBanco;
      } finally {
        st.lendo = false;
      }
      if (canal !== st.canal) return;
      limparFalas();
      for (const f of st.falas) {
        if (!deveLer()) break;
        if (f.estado === "rede") repetir(f);                 // o mesmo cid, cifrado com o t de agora
        // (B5; o FREIO da reconferência do cético, a sonda P1) o PC sem sinal: a imagem sobe de novo sozinha, com o mesmo
        // cid, no máximo 1 vez por minuto (mais de AUTO_MS desde a última recusa, a do «Tentar de novo» também) e no
        // máximo AUTO_MAX vezes por fala; depois, só o «Tentar de novo». Não espera a conversa mudar (o PC pode voltar com
        // ela parada, e a frase promete «vai quando ele voltar»); a versão nova da conversa não fura o freio
        else if (f.estado === "semSinal" && (f.autos || 0) < AUTO_MAX && agora() - (f.semSinalEm || 0) > AUTO_MS) {
          f.autos = (f.autos || 0) + 1;
          f.estado = "mandando";
          repetir(f);
        }
      }
      desenhar();
      agendar();
    }

    // a cada pes_ler que respondeu com a lista: a fala que está lá guarda o que o banco disse (e zera a conta); a que já
    // apareceu lá ainda «nova» e não está mais conta uma leitura sem ela (3 seguidas: «não chegou ao PC», no sinalDaFala).
    // Com a janela cheia (as 20 mais novas: o pes_ler não mostra o resto), a ausência não prova nada: essa leitura não
    // conta (nem zera), como a que falhou. A «nova» que saiu da lista porque chegaram outras continua «nova» no banco.
    function contarSumidas(cheia) {
      for (const f of st.falas) {
        const b = Object.prototype.hasOwnProperty.call(st.banco, f.cid) ? st.banco[f.cid] : null;
        if (b) { f.visto = {estado: b.estado, motivo: b.motivo}; f.sumiu = 0; }
        else if (!cheia && f.visto && f.visto.estado === "nova") f.sumiu = (f.sumiu || 0) + 1;
      }
    }

    // as falas que já estão na conversa saem da memória (a conversa as mostra)
    function limparFalas() {
      const cids = new Set(st.conversa ? st.conversa.mensagens.filter(m => m.cid).map(m => m.cid) : []);
      st.falas = st.falas.filter(f => !cids.has(f.cid)).slice(-FALAS_MAX);
    }

    async function conectar(entrada) {
      const k = conferir(entrada);
      st.erro = ""; st.erroDica = "";
      if (!k.ok) { st.erro = fraseDoErro(k); desenhar(); return {ok: false, erro: k.erro}; }
      if (!aparelho()) { st.erro = TEXTOS.semAparelho; desenhar(); return {ok: false, erro: "aparelho"}; }
      if (st.conectando) return {ok: false, erro: "ocupado"};
      st.conectando = true;
      desenhar();
      try {
        let par;
        try { par = await chaveDoCodigo(k.codigo, o.cr); } catch (e) { st.erro = TEXTOS.semCifra; return {ok: false, erro: "cifra"}; }
        let r;
        try { r = await o.rpc("pes_ler", {canal: par.canal, versao: 0}); } catch (e) {
          st.erro = e && e.rede ? TEXTOS.semRede : e && (e.codigo === "PGRST202" || e.status === 404) ? TEXTOS.semBanco : TEXTOS.banco;
          return {ok: false, erro: "banco"};
        }
        const c = await abrirConversa(par.chave, par.canal, r);
        if (!c) { st.erro = TEXTOS.errado; st.erroDica = TEXTOS.erradoDica; return {ok: false, erro: "errado"}; }
        st.guardou = true;
        try { if (o.guarda) await o.guarda.gravar({v: 1, chave: par.chave, canal: par.canal, em: Math.floor(agora() / 1000)}); }
        catch (e) { st.guardou = false; }
        Object.assign(st, {chave: par.chave, canal: par.canal, conversa: c, versao: num(r.versao), naoAbriu: false, rede: "",
                           banco: falasDoBanco(r.falas), falas: [], lidoEm: agora(), avisoLink: false});
        return {ok: true};
      } finally {
        st.conectando = false;
        desenhar();
        agendar();
      }
    }

    // (a v78) com imagem, a ORDEM do contrato: o pes_anexar de cada parte que falta (pelo pessoal_anexo.js, em ordem) e
    // só DEPOIS, com todas confirmadas, o pes_falar; a falha de qualquer parte segura a fala (o agente só entrega com as
    // n partes no banco). (o B3 do cético) Com a parte MAIS VELHA confirmada há mais de REFAZER_MS (1 h), todas sobem de
    // novo: o pes_anexar da que ainda está lá volta «repetida» e renova o criado (a retenção de 2 h volta a contar), e a
    // que a retenção já apagou entra de novo. O feitasEm é a hora da 1ª parte confirmada desde que zerou: a subida que
    // parou no meio (o teto, o PC sem sinal) também conta, e a fala que só repete (a rede, o «Tentar de novo») não o renova
    async function subirPartes(f, canal) {
      const A = anexoMod();
      if (!A) throw new Error("sem o caminho da imagem");
      if (f.feitas.size && agora() - f.feitasEm > REFAZER_MS) f.feitas.clear();
      const feitas = {has: p => f.feitas.has(p), add: p => { if (!f.feitas.size) f.feitasEm = agora(); f.feitas.add(p); }};
      await A.subir(o.rpc, canal, f.cid, f.anexo.partes, feitas, (i, n) => { f.subindo = {i, n}; desenhar(); });
      f.subindo = null;
    }

    async function enviar(f) {
      if (f.indo || !st.chave || !st.canal) return;
      f.indo = true;
      const canal = st.canal;
      try {
        if (f.anexo) await subirPartes(f, canal);
        if (canal !== st.canal) return;                       // desconectou no meio: a fala não sai
        const r = await o.rpc("pes_falar", {canal, cid: f.cid, blob: f.env});
        f.estado = "enviado";
        if (r && typeof r === "object" && ["nova", "entregue", "erro"].indexOf(r.estado) >= 0 && canal === st.canal)
          st.banco[f.cid] = Object.assign({}, st.banco[f.cid] || {motivo: ""}, {estado: r.estado});
      } catch (e) {
        f.subindo = null;
        f.estado = e && e.rede ? "rede" : e && e.semEspaco ? "semEspaco" : e && e.semSinal ? "semSinal"
          : e && e.fechada ? "fechada" : "recusada";
        if (f.estado === "semSinal") f.semSinalEm = agora();   // o freio do reenvio sozinho conta desta recusa
      } finally {
        f.indo = false;
        desenhar();
      }
    }

    // todo reenvio (a rede que voltou, o «Tentar de novo» da recusada): o MESMO cid, cifrado DE NOVO com o t de agora. O
    // agente recusa a fala com t abaixo do maior já entregue, e o envelope de antes levava o t de quando ela foi escrita
    // (a fala B, mandada depois e já entregue, barraria a A para sempre). O banco é idempotente pelo cid: se a 1ª
    // tentativa chegou lá (a resposta é que se perdeu), ela vale, e esta volta com o estado dela. A hora na tela segue a
    // de quando ele escreveu.
    async function repetir(f) {
      if (f.indo || !st.chave || !st.canal) return;
      f.indo = true;
      const canal = st.canal;
      let env = "";
      try {
        env = await cifrar(st.chave, canal, "fala", corpoDaFala(f.cid, f.texto, agora() / 1000, f.anexo ? [f.anexo.desc] : null),
                           {cr: o.cr});
      } catch (e) { env = ""; }
      f.indo = false;
      if (canal !== st.canal) return;                         // desconectou no meio
      if (!env) {                                             // sem a cifra agora: a do «Tentar de novo» volta ao ⚠
        if (f.estado === "mandando") { f.estado = "recusada"; desenhar(); }
        return;
      }
      f.env = env;
      await enviar(f);
    }

    // a fala nova: cifrada com o AAD «fala» e um cid novo; true quando entrou na fila daqui. (a v78) imagem: a preparada
    // pelo pessoal_anexo.js ({bytes, mini, soltar}); com ela, o texto pode ser vazio, as partes saem cifradas com o cid
    // desta fala na AAD e o descritor vai dentro da fala
    async function mandar(texto, imagem) {
      const t = String(texto == null ? "" : texto).replace(/^\s+|\s+$/g, "");
      const img = imagem && imagem.bytes && imagem.bytes.length ? imagem : null;
      if ((!t && !img) || t.length > FALA_MAX || !st.chave || !st.canal || !aparelho()) return false;
      const A = img ? anexoMod() : null;
      if (img && !A) return false;
      const cid = novoCid(o.cr), quando = agora() / 1000, canal = st.canal;
      let anexo = null;
      if (img) {
        try { anexo = await A.montar(st.chave, canal, cid, img.bytes, {cr: o.cr}); } catch (e) { return false; }
        if (canal !== st.canal) return false;                 // desconectou enquanto cifrava
      }
      const env = await cifrar(st.chave, st.canal, "fala", corpoDaFala(cid, t, quando, anexo ? [anexo.desc] : null), {cr: o.cr});
      const f = {cid, texto: t, t: Math.floor(quando), env, estado: "mandando", indo: false};
      if (img) { Object.assign(f, {img, anexo, feitas: new Set(), feitasEm: 0, subindo: null}); guardarMini(cid, img); }
      if (soImagem(t)) {                                      // ele digitou «[imagem]» de verdade: na conversa, segue texto
        st.digitadas.add(cid);
        while (st.digitadas.size > DIGITADAS_MAX) st.digitadas.delete(st.digitadas.values().next().value);
      }
      st.falas.push(f);
      if (t) st.enviadas = st.enviadas.concat({t: quando, texto: t}).slice(-HIST_MAX);   // o 🕓: só na memória
      desenhar();
      await enviar(f);
      return true;
    }

    // ⚠ de novo: a recusada do banco com o mesmo cid (e o t de agora); a que o PC não entregou (ou a sala não recebeu)
    // como fala nova
    async function reenviar(id) {
      const f = st.falas.find(x => x.cid === id || "f:" + x.cid === id);
      if (f) {
        const s = sinalDaFala(f, st.banco);
        if (s.acao === "mesmo") { f.estado = "mandando"; desenhar(); await repetir(f); return true; }
        if (s.acao === "novo") { st.falas = st.falas.filter(x => x !== f); return mandar(f.texto, f.img); }   // a imagem junto, cid novo
        return false;
      }
      const m = st.conversa && st.conversa.mensagens.find(x => x.id === id && x.de === "eu");
      return m && !marcador(m, st.digitadas) ? mandar(m.texto) : false;   // o «[imagem]» sem a imagem não se manda como texto
    }

    async function desconectar() {
      zerar();
      try { if (o.guarda) await o.guarda.apagar(); } catch (e) { /* nada a apagar */ }
      desenhar();
    }

    // uma frase fixa no cartão do código (a câmera que não abriu, o link torto)
    function avisar(frase) { st.erro = String(frase || ""); st.erroDica = ""; desenhar(); }

    // o link com «#pessoal=» aberto com o aparelho já pareado (o achado 5): o aviso na conversa, até desconectar (ou
    // conectar de novo, com o código trocado) ou recarregar; nada do endereço é lido
    function avisarLink() { if (!st.chave) return; st.avisoLink = true; desenhar(); }

    return {
      iniciar, vista, conectar, mandar, reenviar, desconectar, ler, avisar, avisarLink,
      pareado: () => !!st.chave,
      lendo: () => st.lendo,
      estado: () => ({pronta: st.pronta, pareado: !!st.chave, conectando: st.conectando, erro: st.erro, erroDica: st.erroDica,
                      rede: st.rede, naoAbriu: st.naoAbriu, guardou: st.guardou, vista: st.vista, versao: st.versao,
                      temConversa: !!st.conversa, agendado: st.timer != null, avisoLink: st.avisoLink}),
      linhas: () => linhasDe(st.conversa, st.falas, st.banco, agora(), null, st.minis, st.digitadas),
      // o estado da conversa decifrada («trabalhando», «parado», «esperando você»: a linha do cabeçalho); à parte do
      // estado(), que nunca leva nada da conversa
      estadoConversa: () => (st.conversa ? st.conversa.estado : ""),
      // o 🕓: as últimas que ele mandou (só da memória; à parte do estado(), que nunca leva texto)
      historico: () => historicoDe(st.conversa, st.falas, st.enviadas),
      _st: st,
    };
  }

  // ---- a tela (só no navegador) -------------------------------------------------------------------------------------
  // (31/12, 13h46, o Arthur do celular, com o print da conversa dentro do cartão violeta: «Melhor fazer o chat como se
  // fosse o do Hokage.») A vista Pessoal é a conversa em TELA CHEIA, com o desenho do chat do Hokage (o #detalhe do
  // index.html): o cabeçalho .chat-topo (o «‹» que volta à Seazone, o rosto da central, «Central pessoal», a linha do
  // estado e o selo 🔒 Pessoal no lugar do selo de estado, o ⋯); a lista .msgs-caixa/.msgs com os mesmos balões, dias,
  // hora, sinais, «Ler mais» e o «↓»; a barra .chat-baixo/.compor/.caixa/.enviar só com o texto e o enviar. As MESMAS
  // classes: o CSS do #detalhe e do #detalhe.aldeia vale também para o #ladoPessoal (o index.html e o fundo.js levam o
  // seletor junto; nada copiado), e o lado.css só tem o que é do Pessoal (o selo violeta, o menu, o cartão do código).
  // A cifra, o «Desconectar este aparelho» e o «Voltar à Seazone» ficam no menu ⋯; os avisos (o link, a conversa que não
  // abriu, o PC fora do ar, a chave não guardada) são as linhas .aviso da conversa; a rede caída vai à linha do cabeçalho,
  // como no chat do Hokage. Sem a chave, o mesmo cabeçalho com o cartão do código no meio (sem os números do lado).
  let atual = null, opPagina = {}, caixaEl = null, fase = "", modeloAtual = null, marcaDesenhada = "", marcaAvisosPar = "";
  let novas = 0, ultimaMsg = "", irAoFim = false, armado = null;
  const abertos = new Set();                // os balões longos abertos no «Ler mais» (só na memória, como o do Hokage)
  const LONGO = 700, LONGO_LINHAS = 14;     // o «Ler mais» do chat do Hokage (o desenharLinha do index.html)
  const pertoDoFim = c => c.scrollHeight - c.scrollTop - c.clientHeight < 90;   // o pertoDoFim do index.html

  function el(d, tag, cls, texto) {
    const e = d.createElement(tag);
    if (cls) e.className = cls;
    if (texto != null) e.textContent = texto;
    return e;
  }

  // a seta do Enviar do chat de hoje (desenhada sem innerHTML)
  function seta(d) {
    const NS = "http://www.w3.org/2000/svg", s = d.createElementNS(NS, "svg"), p = d.createElementNS(NS, "path");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("fill", "currentColor"); s.setAttribute("aria-hidden", "true");
    p.setAttribute("d", "M3.4 20.4l17.5-7.5a1 1 0 0 0 0-1.8L3.4 3.6a.9.9 0 0 0-1.3 1L4 11l9 1-9 1-1.9 6.4a.9.9 0 0 0 1.3 1z");
    s.appendChild(p);
    return s;
  }

  function horaDe(t) {
    if (!t) return "";
    try { return new Date(t * 1000).toLocaleTimeString("pt-BR", {hour: "2-digit", minute: "2-digit"}); } catch (e) { return ""; }
  }

  function marcacao(texto) {
    const C = raiz.Chat;
    if (C && typeof C.marcacao === "function") return C.marcacao(texto);
    const M = raiz.Markdown;
    return M && typeof M.html === "function" ? M.html(texto) : null;
  }

  // o balão: o desenharLinha do chat do Hokage (index.html), por DOM e textContent (a fala da central pelo markdown)
  function linhaEl(d, l, ant) {
    if (l.tipo === "dia") { const x = el(d, "div", "dia"); x.appendChild(el(d, "span", "", l.rotulo)); return x; }
    if (l.de === "aviso") {
      const x = el(d, "div", "aviso");
      x.dataset.id = l.id;
      x.appendChild(el(d, "span", "", String(l.texto || "").slice(0, 400)));
      return x;
    }
    const eu = l.de === "eu";
    const seguida = ant && ant.tipo === "msg" && ant.de === l.de;
    const linha = el(d, "div", `linha-msg ${eu ? "eu" : "ele"}${seguida ? " seguida" : ""}`);
    linha.dataset.id = l.id;
    const b = el(d, "div", "bolha");
    const texto = String(l.texto || "");
    // (a v78) a imagem mandada daqui: a miniatura (o mesmo <img> da prévia, só na memória; o URL já foi revogado, e mover o
    // elemento não baixa de novo) no .fotos do chat do Hokage; sem texto, o balão é só a imagem
    const foto = eu && l.mini && l.mini.nodeType === 1 ? l.mini : null;
    if (foto) {
      const fotos = el(d, "div", "fotos lado-fotos"), cel = el(d, "div", "foto-celula");
      cel.appendChild(foto);
      fotos.appendChild(cel);
      b.appendChild(fotos);
    }
    // a fala só de imagem: sem texto (a local) ou o «[imagem]» que o PC publica, de qualquer «de» (o linhasDe marca o
    // soImagem; o que ele digitou daqui segue texto). Com a miniatura, o balão é só ela (sem a palavra); sem ela (outro
    // aparelho, recarregou: a imagem nunca fica guardada; a imagem da central não vem), «📷 imagem» discreto, sem markdown
    const soImg = l.soImagem === true || (eu && !texto.trim());
    const longo = !soImg && (texto.length > LONGO || texto.split("\n").length > LONGO_LINHAS), aberto = abertos.has(l.id);
    const tx = el(d, "div", `${eu ? "txt" : "txt md"}${longo && !aberto ? " longo" : ""}${soImg ? " lado-so-imagem" : ""}`);
    const html = eu || soImg ? null : marcacao(l.texto);
    if (html == null) tx.textContent = soImg ? TEXTOS.soImagem : l.texto;
    else tx.innerHTML = html;   // o markdown do chat de hoje (markdown.js): tudo o que vem do texto passa pelo esc dele
    if (!(foto && soImg)) b.appendChild(tx);
    if (longo) {
      const m = el(d, "button", "mais", aberto ? TEXTOS.lerMenos : TEXTOS.lerMais);
      m.type = "button";
      m.dataset.pesMais = l.id;
      b.appendChild(m);
    }
    if (eu && l.frase) b.appendChild(el(d, "div", "nota obs lado-sala", l.frase));
    if (eu && l.sinal === "mandando" && l.erro) b.appendChild(el(d, "div", "nota obs", l.erro));
    const hora = el(d, "span", "hora", horaDe(l.t));
    if (eu && SINAL[l.sinal]) {
      const i = el(d, "i", `sinal ${l.sinal}`, SINAL[l.sinal]);
      i.title = NOME_SINAL[l.sinal];
      i.setAttribute("aria-label", NOME_SINAL[l.sinal]);
      hora.appendChild(i);
    }
    b.appendChild(hora);
    linha.appendChild(b);
    if (eu && l.sinal === "erro") {
      // o «⚠ Não entregue: …» e a fileira de ações embaixo do balão (o .erro-linha e o .acoes-msg do chat do Hokage)
      const motivo = "⚠ Não entregue: " + (l.erro || "sem motivo");
      const er = el(d, "div", "erro-linha erro");
      er.title = motivo;
      er.appendChild(el(d, "span", "erro-txt", motivo));
      linha.appendChild(er);
      if (l.acao) {
        const ac = el(d, "div", "acoes-msg");
        const bt = el(d, "button", "forte lado-reenviar", l.acao === "mesmo" ? TEXTOS.tentarDeNovo : TEXTOS.mandarDeNovo);
        bt.type = "button";
        bt.dataset.pesReenviar = l.local ? l.cid : l.id;
        ac.appendChild(bt);
        linha.appendChild(ac);
      }
    }
    return linha;
  }

  // o rosto da central no cabeçalho, como o chat do Hokage (o retratoDe(s, 34) do index.html): o retrato do Hokage do
  // personagens.js, com a reserva de sempre (o data-reserva: o personagens.js troca quando o arquivo não abre) e a aura só
  // com a central trabalhando. Por DOM: nenhum HTML montado aqui
  function rosto(d) {
    const P = raiz.Personagens;
    const lugar = el(d, "span", "pn-topo lado-rosto");
    lugar.setAttribute("aria-hidden", "true");
    const r = el(d, "span", "pn-retrato pn-hokage");
    r.style.setProperty("--pn-lado", "34px");
    const img = el(d, "img");
    img.src = P && P.HOKAGE && P.HOKAGE.p ? P.HOKAGE.p : "orq/hokage-rosto-96.png";
    if (P && P.HOKAGE_ANTES && P.HOKAGE_ANTES.p) img.dataset.reserva = P.HOKAGE_ANTES.p;
    img.alt = "";
    img.width = 34; img.height = 34;
    img.decoding = "async";
    img.draggable = false;
    r.appendChild(img);
    lugar.appendChild(r);
    return lugar;
  }

  // a linha do cabeçalho (o #dSub do chat do Hokage): a rede caída («sub off», como o «Sem internet» de lá); o lado fora do
  // ar (o título do PC, em âmbar; o «Não deu para ligar» em coral, como no cartão de antes); sem a chave, o convite; com ela, o estado da conversa decifrada («trabalhando…» em verde,
  // «parado», «esperando você»)
  function linhaDoTopo(s, estadoConv, m) {
    if (s.pareado && s.rede) return {texto: s.rede, cls: "sub off"};
    if (m && m.fase && m.fase !== "pronto") return {texto: m.titulo || "", cls: m.fase === "nao_deu" ? "sub lado-nao-deu" : "sub lim"};
    if (!s.pareado) return {texto: s.pronta ? TEXTOS.naoConectado : "", cls: "sub"};
    const e = String(estadoConv || "").trim();
    if (/^trabalhando/i.test(e)) return {texto: "trabalhando…", cls: "sub ativo", trabalhando: true};
    return {texto: e, cls: "sub"};
  }

  // os avisos da conversa (as linhas .aviso do chat do Hokage), no fim dela: [chave, texto]
  function avisosDe(s, m) {
    const a = [];
    if (s.avisoLink) a.push(["link", TEXTOS.linkNoHistorico]);
    if (s.naoAbriu) a.push(["nao-abriu", TEXTOS.naoAbriu]);
    if (m && m.fase && m.fase !== "pronto") a.push(["fora", `${TEXTOS.foraDoAr} ${m.fazer || ""}`.trim()]);
    else if (fase && fase !== "pronto") a.push(["fora", TEXTOS.foraDoAr]);
    if (m && m.nota) a.push(["velho", m.nota]);
    if (!s.guardou) a.push(["guardou", TEXTOS.naoGuardou]);
    return a;
  }
  // sem a chave: o que o PC diz do lado (fora do ar, a leitura velha), acima do cartão do código
  function avisosDoPar(m) {
    const a = [];
    if (m && m.fase && m.fase !== "pronto") a.push(["fora", `${m.titulo || ""}: ${m.fazer || ""}`.replace(/^: /, "")]);
    if (m && m.nota) a.push(["velho", m.nota]);
    return a;
  }
  function avisoEl(d, chave, texto) {
    const x = el(d, "div", "aviso lado-aviso");
    x.dataset.aviso = chave;
    if (chave === "link") x.setAttribute("role", "alert");
    x.appendChild(el(d, "span", "", texto));
    return x;
  }

  // ---- a câmera (o «Ler o QR do PC») ---------------------------------------------------------------------------------
  // O quadro nunca é guardado: a tela de desenho fica fora do documento, é zerada ao parar, e nada vira imagem
  // (nenhum toDataURL nem toBlob). A câmera desliga NA HORA ao ler, ao cancelar, ao sair da vista e com a página escondida.
  // (o achado 14 da revisão) E em TODO caminho de falha: o leitor carrega ANTES de pedir a câmera (sem ele, a câmera nem é
  // pedida); o stream fica no c.stream assim que o getUserMedia resolve (o pararCamera() o alcança), e o que chega depois
  // de cancelar, ou com um passo seguinte que falhou, tem as tracks paradas ali mesmo.
  const JSQR = "lib/jsqr-1.4.0/jsQR.js";
  let camera = null;

  function carregarJsQr(d) {
    if (typeof raiz.jsQR === "function") return Promise.resolve(raiz.jsQR);
    return new Promise((ok, falha) => {
      const s = d.createElement("script");
      const sai = () => { try { s.remove(); } catch (e) { /* nada */ } falha(new Error("sem o leitor de QR")); };
      s.src = JSQR;
      // sem rede, o sw.js devolve o index.html no lugar do arquivo: carrega, mas o jsQR não aparece
      s.onload = () => (typeof raiz.jsQR === "function" ? ok(raiz.jsQR) : sai());
      s.onerror = sai;
      d.head.appendChild(s);
    });
  }

  function pararTrilhas(stream) {
    if (!stream || typeof stream.getTracks !== "function") return;
    for (const t of stream.getTracks()) { try { t.stop(); } catch (e) { /* já parada */ } }
  }

  function pararCamera() {
    const c = camera;
    camera = null;
    if (!c) return;
    c.parado = true;
    if (c.laco != null) { raiz.clearTimeout(c.laco); c.laco = null; }
    pararTrilhas(c.stream);
    try { c.video.pause(); } catch (e) { /* nada */ }
    c.video.srcObject = null;
    if (c.tela) { c.tela.width = 0; c.tela.height = 0; c.tela = null; }
    c.leitor.hidden = true;
    c.bt.hidden = false;
  }

  async function lerQr(d, ui) {
    if (camera) return;
    const c = {stream: null, laco: null, tela: null, parado: false, video: ui.video, leitor: ui.leitor, bt: ui.bt};
    camera = c;
    ui.leitor.hidden = false;
    ui.bt.hidden = true;
    ui.st.textContent = TEXTOS.abrindoCamera;
    // a falha de qualquer passo: a câmera desliga (o stream guardado também) e, se ele não cancelou, a frase do passo
    const falhou = frase => {
      const cancelou = c.parado;
      if (camera === c) pararCamera();
      pararTrilhas(c.stream);
      if (cancelou) return;
      if (atual) atual.avisar(frase);
      try { ui.campo.focus(); } catch (e) { /* nada */ }
    };
    const md = raiz.navigator && raiz.navigator.mediaDevices;
    if (!md || typeof md.getUserMedia !== "function") return falhou(TEXTOS.semCamera);
    let ler;
    try { ler = await carregarJsQr(d); } catch (e) { return falhou(TEXTOS.semLeitor); }   // antes da câmera
    if (c.parado) return;                                        // cancelou enquanto o leitor carregava: nem pede a câmera
    try {
      const stream = await md.getUserMedia({video: {facingMode: "environment"}, audio: false});
      c.stream = stream;                                         // guardado na hora: o pararCamera() o alcança
      if (c.parado || camera !== c) { pararTrilhas(stream); return; }   // cancelou enquanto a permissão abria
    } catch (e) {
      return falhou(TEXTOS.semCamera);
    }
    try {
      ui.video.srcObject = c.stream;
      await ui.video.play().catch(() => {});
    } catch (e) {
      return falhou(TEXTOS.semCamera);
    }
    if (c.parado) { pararTrilhas(c.stream); return; }
    ui.st.textContent = TEXTOS.apontar;
    c.tela = d.createElement("canvas");                          // fora do documento: nunca na tela, nunca guardada
    const ctx = c.tela.getContext("2d", {willReadFrequently: true});
    const passo = () => {
      c.laco = null;
      if (c.parado || camera !== c) return;
      const v = ui.video, w0 = v.videoWidth, h0 = v.videoHeight;
      if (v.readyState >= 2 && w0 && h0 && ctx) {
        const k = Math.min(1, 720 / Math.max(w0, h0)), w = Math.max(1, Math.round(w0 * k)), h = Math.max(1, Math.round(h0 * k));
        if (c.tela.width !== w) c.tela.width = w;
        if (c.tela.height !== h) c.tela.height = h;
        ctx.drawImage(v, 0, 0, w, h);
        let achado = null;
        try { achado = ler(ctx.getImageData(0, 0, w, h).data, w, h, {inversionAttempts: "attemptBoth"}); } catch (e) { achado = null; }
        if (achado && typeof achado.data === "string") {
          const codigo = codigoDoQr(achado.data);
          if (codigo) {
            pararCamera();                                       // desliga ANTES de qualquer outra coisa
            if (atual) atual.conectar(codigo);
            return;
          }
          ui.st.textContent = TEXTOS.qrOutro;
        }
      }
      c.laco = raiz.setTimeout(passo, 160);
    };
    passo();
  }

  // ---- a barra (31/12, 14h40): os ícones, o 🕓, o 🎤 e a folha do «+» -------------------------------------------------
  let ui = null;
  // os ícones em traço (os do «+» do Hokage, no caixa_texto.js; o «history» do Lucide do historico.js), sem innerHTML
  const ICONE_FOTO = "M4 5.5h16v13H4zM4 15l4.5-4.5 3.5 3.5 2.5-2.5L20 17M15.5 9.2h.01";
  const ICONE_COLAR = "M9 4.5h6v3H9zM9 6H6v14.5h12V6h-3M9 12.5l2 2 4-4";
  const ICONE_PDF = "M6 3.5h8.5L19 8v12.5H6zM14.5 3.5V8H19M9 13h6M9 16.5h4";
  function traco(d, caminhos, cls, largura) {
    const NS = "http://www.w3.org/2000/svg", s = d.createElementNS(NS, "svg");
    for (const [k, x] of [["viewBox", "0 0 24 24"], ["fill", "none"], ["stroke", "currentColor"], ["stroke-width", largura || "2.2"],
      ["stroke-linecap", "round"], ["stroke-linejoin", "round"], ["aria-hidden", "true"], ["focusable", "false"]]) s.setAttribute(k, x);
    if (cls) s.setAttribute("class", cls);
    for (const c of caminhos) { const p = d.createElementNS(NS, "path"); p.setAttribute("d", c); s.appendChild(p); }
    return s;
  }
  function iconeMic(d) {   // o MIC do index.html (o retângulo e o arco), por DOM
    const s = traco(d, ["M5 11a7 7 0 0 0 14 0M12 18v3"], "", "2");
    const r = d.createElementNS("http://www.w3.org/2000/svg", "rect");
    for (const [k, x] of [["x", "9"], ["y", "3"], ["width", "6"], ["height", "11"], ["rx", "3"]]) r.setAttribute(k, x);
    s.insertBefore(r, s.firstChild);
    return s;
  }

  // o 🕓: a lista das últimas (o historico.js do Hokage, só com a memória do controle). Pôr na caixa nunca manda.
  const hist_ = {aberta: false, sel: 0, itens: [], rascunho: null, nav: null, indice: -1, carregado: "", proprio: false};
  const doisD = n => String(n).padStart(2, "0");
  function rotuloHist(t, agora) {
    const H = raiz.Historico;
    if (H && typeof H.rotuloHora === "function") return H.rotuloHora(t, agora);
    if (!t) return "";
    const x = new Date(t * 1000);
    return `${doisD(x.getHours())}:${doisD(x.getMinutes())}`;
  }
  const previaHist = t => String(t || "").replace(/\s+/g, " ").trim().slice(0, 400);
  function histItens() { return atual && typeof atual.historico === "function" ? atual.historico() : []; }
  function histLinhas() {
    const out = [];
    if (hist_.rascunho && hist_.rascunho.trim()) out.push({texto: hist_.rascunho, hora: TEXTOS.rascunho, rasc: true});
    for (const it of hist_.itens) out.push({texto: it.texto, hora: rotuloHist(it.t), rasc: false});
    return out;
  }
  function pintarHist() {
    if (!ui) return;
    const d = ui.v.ownerDocument, lista = ui.hLista, ls = histLinhas();
    if (hist_.sel >= ls.length) hist_.sel = Math.max(0, ls.length - 1);
    const cab = el(d, "div", "hi-cab");
    cab.appendChild(el(d, "b", "", TEXTOS.historico));
    cab.appendChild(el(d, "span", "", ls.length ? TEXTOS.histDica : ""));
    while (lista.firstChild) lista.removeChild(lista.firstChild);
    lista.appendChild(cab);
    if (!ls.length) lista.appendChild(el(d, "div", "hi-vazio", TEXTOS.histVazio));
    ls.forEach((l, i) => {
      const b = el(d, "button", "hi-item" + (l.rasc ? " hi-rasc" : "") + (i === hist_.sel ? " sel" : ""));
      b.type = "button";
      b.setAttribute("role", "option");
      b.setAttribute("aria-selected", i === hist_.sel ? "true" : "false");
      b.dataset.hiI = String(i);
      b.appendChild(el(d, "span", "hi-texto", previaHist(l.texto)));
      b.appendChild(el(d, "span", "hi-hora", l.hora));
      lista.appendChild(b);
    });
    lista.classList.remove("hidden");
  }
  function abrirHist() {
    if (!ui || !atual || !atual.pareado()) return;
    abrirFolha(false);
    hist_.itens = histItens(); hist_.sel = 0; hist_.aberta = true;
    pintarHist();
    ui.hist.setAttribute("aria-expanded", "true");
  }
  function fecharHist() {
    hist_.aberta = false;
    if (!ui) return;
    ui.hLista.classList.add("hidden");
    while (ui.hLista.firstChild) ui.hLista.removeChild(ui.hLista.firstChild);
    ui.hist.setAttribute("aria-expanded", "false");
  }
  function carregarHist(texto) {
    if (!ui) return;
    const c = ui.texto;
    hist_.proprio = true;
    try { c.value = texto; hist_.carregado = texto; if (ui.conferir) ui.conferir(); } finally { hist_.proprio = false; }
    try { c.focus({preventScroll: true}); } catch (e) { /* sem foco */ }
    try { const n = c.value.length; c.setSelectionRange(n, n); } catch (e) { /* nada */ }
  }
  function escolherHist(i) {
    const l = histLinhas()[i];
    if (!l || !ui) return;
    const v = ui.texto.value, mesmo = a => String(a).replace(/\s+/g, " ").trim();
    if (l.rasc) hist_.rascunho = null;
    else if (v.trim() && mesmo(v) !== mesmo(l.texto) && !(hist_.indice >= 0 && v === hist_.carregado)) hist_.rascunho = v;
    hist_.nav = null; hist_.indice = -1;
    fecharHist();
    carregarHist(l.texto);
  }
  // escreveu na caixa (não fomos nós): a lista fecha e o ↑ volta a contar do começo
  function histDigitou() {
    if (hist_.proprio) return;
    if (hist_.aberta) fecharHist();
    if (hist_.indice >= 0 && ui && ui.texto.value !== hist_.carregado) { hist_.nav = null; hist_.indice = -1; }
  }
  // as teclas na caixa (o teclado físico, como o do Hokage): com a lista aberta, ↑ ↓ Enter Esc são dela; fechada, ↑ com a
  // caixa vazia (ou o cursor no começo) traz a anterior e ↓ volta até o rascunho. true quando a tecla foi do 🕓
  function teclaHist(e) {
    if (!ui || e.isComposing || e.altKey || e.ctrlKey || e.metaKey) return false;
    const campo = ui.texto;
    if (hist_.aberta) {
      const n = histLinhas().length;
      if (e.key === "Escape") { e.preventDefault(); fecharHist(); return true; }
      if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !e.shiftKey) {
        e.preventDefault();
        if (n) { hist_.sel = (hist_.sel + (e.key === "ArrowDown" ? 1 : n - 1)) % n; pintarHist(); }
        return true;
      }
      if (e.key === "Enter" && !e.shiftKey && n) { e.preventDefault(); escolherHist(hist_.sel); return true; }
      return false;
    }
    if (e.shiftKey) return false;
    const v = campo.value, navegando = hist_.indice >= 0 && hist_.nav && v === hist_.carregado;
    if (e.key === "ArrowUp") {
      const noComeco = campo.selectionStart === 0 && campo.selectionEnd === 0;
      if (!navegando && !(v === "" || noComeco)) return false;
      if (!navegando) { hist_.nav = histItens(); hist_.indice = -1; hist_.rascunho = v; }
      if (!hist_.nav.length) return false;
      e.preventDefault();
      if (hist_.indice + 1 < hist_.nav.length) { hist_.indice += 1; carregarHist(hist_.nav[hist_.indice].texto); }
      return true;
    }
    if (e.key === "ArrowDown" && navegando) {
      e.preventDefault();
      hist_.indice -= 1;
      if (hist_.indice >= 0) { carregarHist(hist_.nav[hist_.indice].texto); return true; }
      const r = hist_.rascunho || "";
      hist_.nav = null; hist_.rascunho = null;
      carregarHist(r);
      hist_.carregado = "";
      return true;
    }
    return false;
  }

  // o 🎤: SÓ o ditado do aparelho (o SpeechRecognition do navegador; no iPhone, o da Apple). O áudio nunca passa por este
  // código: nada de getUserMedia de áudio, de gravação nem de envio ao PC (o «transcrever» do Hokage usa o PC e o IA Hub
  // da Seazone: proibido aqui). O texto ditado só vai à caixa, como o que ele digita.
  let ditado = null, ditadoAceito = false;
  const reconhecedor = () => raiz.SpeechRecognition || raiz.webkitSpeechRecognition || null;
  function infoDitado(frase, erro) {
    if (!ui) return;
    ui.info.textContent = frase || "";
    ui.info.classList.toggle("lado-micinfo-erro", !!(frase && erro));
  }
  function marcarMic(ligado) {
    if (!ui) return;
    ui.mic.classList.toggle("rec", !!ligado);
    ui.mic.setAttribute("aria-pressed", ligado ? "true" : "false");
    if (ui.conferir) ui.conferir();
  }
  function tocarMic() {
    if (ditado) { pararDitado(true); return; }
    fecharHist(); abrirFolha(false);
    if (!reconhecedor()) { infoDitado(TEXTOS.semDitado, true); return; }
    if (!ditadoAceito) {                                         // a 1ª vez da página: o aviso de para onde a voz vai
      infoDitado("");
      ui.dita.hidden = false;
      try { ui.dita.querySelector(".lado-dita-sim").focus({preventScroll: true}); } catch (e) { /* sem foco */ }
      return;
    }
    comecarDitado();
  }
  const juntarDitado = (base, t) => { const x = String(t || "").trim(); return x ? (base ? `${base} ${x}` : x) : base; };
  function comecarDitado() {
    const R = reconhecedor();
    if (!ui || !R || ditado) return;
    let rec;
    try { rec = new R(); } catch (e) { infoDitado(TEXTOS.semDitado, true); return; }
    const dd = {rec, base: ui.texto.value.replace(/\s+$/, ""), erro: ""};
    try { rec.lang = "pt-BR"; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1; } catch (e) { /* o padrão */ }
    rec.onresult = ev => {
      if (ditado !== dd || !ev || !ev.results) return;
      let t = "";
      for (let i = 0; i < ev.results.length; i++) { const r = ev.results[i]; if (r && r[0] && typeof r[0].transcript === "string") t += r[0].transcript; }
      ui.texto.value = juntarDitado(dd.base, t);
      if (ui.conferir) ui.conferir();
    };
    rec.onerror = ev => { if (ditado === dd) dd.erro = ev && typeof ev.error === "string" ? ev.error : "x"; };
    rec.onend = () => {
      if (ditado !== dd) return;
      ditado = null;
      marcarMic(false);
      const e = dd.erro;
      infoDitado(!e || e === "aborted" ? "" : e === "not-allowed" || e === "service-not-allowed" ? TEXTOS.ditadoNegado
        : e === "no-speech" ? TEXTOS.naoOuvi : e === "network" ? TEXTOS.ditadoRede : TEXTOS.ditadoFalhou, !!e && e !== "aborted");
    };
    ditado = dd;
    try { rec.start(); } catch (e) { ditado = null; infoDitado(TEXTOS.ditadoFalhou, true); return; }
    marcarMic(true);
    infoDitado(TEXTOS.ouvindo);
  }
  // guardar = true: o «parar» dele (o que já veio fica na caixa); false: sair da vista, esconder a página, desconectar
  // (o «parar» espera o onend: o último pedaço ditado ainda chega à caixa; o 2º toque nesse meio corta na hora)
  function pararDitado(guardar) {
    const dd = ditado;
    if (ui && ui.dita) ui.dita.hidden = true;
    if (!dd) return;
    if (guardar && !dd.parando) {
      dd.parando = true;
      try { dd.rec.stop(); return; } catch (e) { /* já parou: limpa abaixo */ }
    }
    ditado = null;
    try { dd.rec.abort(); } catch (e) { /* já parou */ }
    marcarMic(false);
    infoDitado("");
  }

  // ---- (a v78) a imagem na caixa: a escolhida, colada ou da câmera, já reduzida e sem EXIF (o pessoal_anexo.js), só na
  // memória; uma por fala (a nova troca a de antes). Ela só vai ao banco, cifrada em partes, quando ele manda
  let pendente = null;
  const preparo = {vez: 0, ativo: false};
  function soltarImagem(img) {
    if (!img) return;
    if (typeof img.soltar === "function") { try { img.soltar(); } catch (e) { /* já saiu */ } }
    if (img.bytes && typeof img.bytes.fill === "function") img.bytes.fill(0);
  }
  function pintarPendente() {
    if (!ui || !ui.anexo) return;
    const caixa = ui.anexo, d = caixa.ownerDocument, A = raiz.PessoalAnexo;
    while (caixa.firstChild) caixa.removeChild(caixa.firstChild);
    caixa.classList.toggle("hidden", !pendente);
    if (!pendente) return;
    const f = el(d, "div", "anexo-foto");
    if (pendente.mini) f.appendChild(pendente.mini);
    const x = el(d, "button", "anexo-tirar", "✕");
    x.type = "button";
    x.setAttribute("aria-label", A ? A.TEXTOS.tirar : "✕");
    f.appendChild(x);
    caixa.appendChild(f);
  }
  function tirarPendente() {
    preparo.vez++;                                               // a que ainda estava sendo preparada não entra mais
    preparo.ativo = false;
    const img = pendente;
    pendente = null;
    soltarImagem(img);
    pintarPendente();
    if (ui && ui.conferir) ui.conferir();
  }
  async function receberImagem(arquivo) {
    const A = raiz.PessoalAnexo;
    if (!A || !ui || !atual || !atual.pareado() || !arquivo) return;
    const vez = ++preparo.vez;
    preparo.ativo = true;
    infoDitado(A.TEXTOS.preparando);
    if (ui.conferir) ui.conferir();
    let r = null, frase = "";
    try { r = await A.preparar(arquivo, {doc: ui.v.ownerDocument}); } catch (e) { frase = (e && e.frase) || A.TEXTOS.naoAbriu; }
    if (vez !== preparo.vez || !atual || !atual.pareado()) { soltarImagem(r); return; }   // tirou, trocou ou desconectou
    preparo.ativo = false;
    if (r) {
      soltarImagem(pendente);
      pendente = r;
      pintarPendente();
      infoDitado("");
    } else infoDitado(frase, true);
    if (ui.conferir) ui.conferir();
  }

  // a folha do «+» (desligada: as linhas só mostram a frase do porquê)
  function abrirFolha(abrir) {
    if (!ui) return;
    const sim = !!abrir && atual && atual.pareado();
    ui.folha.classList.toggle("hidden", !sim);
    ui.folhaFundo.classList.toggle("hidden", !sim);
    ui.clipe.setAttribute("aria-expanded", String(!!sim));
    ui.nota.classList.remove("lado-folha-nota-ve");
    if (sim) {
      fecharHist();
      try { ui.folha.querySelector(".cx-item").focus({preventScroll: true}); } catch (e) { /* sem foco */ }
    }
  }

  function montarTela(d, v) {
    const Anx = raiz.PessoalAnexo || null;                       // (a v78) o caminho da imagem (sem ele, o «+» desligado)
    // o fundo de aldeia do chat do Hokage (o fundo.js pinta; o CSS do #detalhe.aldeia vale para o #ladoPessoal.aldeia)
    const fundo = el(d, "div", "aldeia-fundo");
    fundo.setAttribute("aria-hidden", "true");
    v.appendChild(fundo);
    // o cabeçalho (o .chat-topo do #detalhe)
    const topo = el(d, "div", "chat-topo");
    const volta = el(d, "button", "voltar lado-voltar", "‹");
    volta.type = "button";
    volta.dataset.lado = "seazone";                              // o lado.js troca o lado (todo [data-lado] da vista)
    volta.setAttribute("aria-label", TEXTOS.voltar);
    topo.appendChild(volta);
    topo.appendChild(rosto(d));
    const quem = el(d, "div", "chat-quem");
    quem.appendChild(el(d, "div", "title lado-tela-tit", TEXTOS.nome));
    quem.appendChild(el(d, "div", "sub lado-tela-sub"));
    topo.appendChild(quem);
    const chip = el(d, "span", "chip lado-chip");                // o selo 🔒 Pessoal no lugar do selo de estado
    chip.appendChild(el(d, "span", "lado-cad", "🔒"));
    chip.appendChild(el(d, "span", "lado-rot", "Pessoal"));
    topo.appendChild(chip);
    const mais = el(d, "button", "mais lado-mais", "⋯");
    mais.type = "button";
    mais.setAttribute("aria-label", TEXTOS.maisRotulo);
    mais.setAttribute("aria-haspopup", "menu");
    mais.setAttribute("aria-expanded", "false");
    topo.appendChild(mais);
    v.appendChild(topo);
    // o menu ⋯ (o .menu-balao do chat do Hokage): a cifra, o «Voltar à Seazone» e o «Desconectar» (dois toques)
    const menu = el(d, "div", "menu-balao lado-menu");
    menu.setAttribute("role", "menu");
    menu.setAttribute("aria-label", TEXTOS.menu);
    menu.hidden = true;
    const priv = el(d, "div", "lado-chat-priv");
    priv.setAttribute("role", "none");
    priv.appendChild(el(d, "span", "lado-cad", "🔒"));
    priv.appendChild(el(d, "span", "lado-priv-tx", TEXTOS.privado));
    menu.appendChild(priv);
    const ir = el(d, "button", "lado-volta", TEXTOS.voltar);
    ir.type = "button";
    ir.setAttribute("role", "menuitem");
    ir.dataset.lado = "seazone";
    menu.appendChild(ir);
    const desc = el(d, "button", "lado-desc", TEXTOS.desconectar);
    desc.type = "button";
    desc.setAttribute("role", "menuitem");
    menu.appendChild(desc);
    v.appendChild(menu);

    // sem a chave: o cartão do código no meio (a mesma caixa de rolar do chat)
    const parCx = el(d, "div", "msgs-caixa lado-par-caixa");
    parCx.hidden = true;
    const meio = el(d, "div", "msgs lado-par-meio");
    meio.appendChild(el(d, "div", "lado-par-avisos"));
    const par = el(d, "div", "lado-par");
    par.appendChild(el(d, "h3", "lado-par-tit", TEXTOS.titulo));
    // o caminho principal (o iPhone: digitar 24 letras é ruim): a câmera dentro do app
    const btQr = el(d, "button", "lado-qr-bt");
    btQr.type = "button";
    btQr.appendChild(el(d, "span", "lado-qr-ic", "📷"));
    btQr.appendChild(el(d, "span", "", TEXTOS.lerQr));
    par.appendChild(btQr);
    const leitor = el(d, "div", "lado-qr");
    leitor.hidden = true;
    const video = el(d, "video", "lado-qr-video");
    video.muted = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("muted", "");
    video.setAttribute("aria-label", TEXTOS.apontar);
    leitor.appendChild(video);
    leitor.appendChild(el(d, "div", "lado-qr-mira"));
    const qrSt = el(d, "p", "lado-qr-st", TEXTOS.abrindoCamera);
    qrSt.setAttribute("aria-live", "polite");
    leitor.appendChild(qrSt);
    const qrCancela = el(d, "button", "lado-qr-cancela", TEXTOS.cancelar);
    qrCancela.type = "button";
    leitor.appendChild(qrCancela);
    par.appendChild(leitor);
    par.appendChild(el(d, "p", "lado-par-ou", TEXTOS.ouDigite));
    const form = el(d, "form", "lado-par-form");
    form.setAttribute("autocomplete", "off");
    form.noValidate = true;
    const campo = el(d, "input", "lado-par-campo");
    campo.type = "text";
    campo.setAttribute("autocomplete", "off");
    campo.setAttribute("autocapitalize", "characters");
    campo.setAttribute("autocorrect", "off");
    campo.setAttribute("spellcheck", "false");
    campo.setAttribute("inputmode", "text");
    campo.setAttribute("enterkeyhint", "go");
    campo.setAttribute("aria-label", TEXTOS.campo);
    campo.placeholder = "XXXX-XXXX-XXXX-XXXX-XXXX-XXXX";
    campo.maxLength = 48;
    const bt = el(d, "button", "lado-par-bt", TEXTOS.botao);
    bt.type = "submit";
    form.appendChild(campo); form.appendChild(bt);
    par.appendChild(form);
    const erro = el(d, "p", "lado-par-erro");
    erro.setAttribute("role", "alert");
    erro.hidden = true;
    par.appendChild(erro);
    const erroDica = el(d, "p", "lado-par-erro-dica");
    erroDica.hidden = true;
    par.appendChild(erroDica);
    par.appendChild(el(d, "p", "lado-par-dica", TEXTOS.dica));
    meio.appendChild(par);
    parCx.appendChild(meio);
    v.appendChild(parCx);

    // com a chave: a conversa (o .msgs-caixa/.msgs e o «↓» do #detalhe)
    const box = el(d, "div", "msgs-caixa lado-conv-box");
    box.hidden = true;
    const conv = el(d, "div", "msgs lado-conv");
    conv.setAttribute("role", "log");
    conv.setAttribute("aria-live", "polite");
    conv.setAttribute("aria-label", "Conversa pessoal");
    box.appendChild(conv);
    const descer = el(d, "button", "descer hidden lado-descer", "↓");
    descer.type = "button";
    descer.setAttribute("aria-label", TEXTOS.descer);
    descer.appendChild(el(d, "b", "hidden"));
    box.appendChild(descer);
    v.appendChild(box);

    // a barra fixa embaixo (o .chat-baixo/.compor/.caixa/.mic/.enviar do chat do Hokage, nos mesmos lugares; 31/12, 14h40):
    // o «+» à esquerda dentro da caixa, o texto, o 🕓 à direita dentro da caixa (sai com texto, pelo CSS do historico.js),
    // e fora dela o 🎤 com a caixa vazia ou o enviar com texto
    const baixo = el(d, "div", "chat-baixo lado-baixo");
    baixo.hidden = true;
    const dita = el(d, "div", "lado-dita");                      // o aviso do ditado na 1ª vez da página
    dita.hidden = true;
    dita.setAttribute("role", "dialog");
    dita.setAttribute("aria-label", TEXTOS.ditadoTit);
    dita.appendChild(el(d, "b", "lado-dita-tit", TEXTOS.ditadoTit));
    dita.appendChild(el(d, "p", "lado-dita-tx", TEXTOS.ditadoAviso));
    const ditaBts = el(d, "div", "lado-dita-bts");
    const ditaSim = el(d, "button", "lado-dita-sim", TEXTOS.ditar);
    ditaSim.type = "button";
    const ditaNao = el(d, "button", "lado-dita-nao", TEXTOS.agoraNao);
    ditaNao.type = "button";
    ditaBts.appendChild(ditaNao); ditaBts.appendChild(ditaSim);
    dita.appendChild(ditaBts);
    baixo.appendChild(dita);
    const hLista = el(d, "div", "hi-lista hidden lado-hist-lista");   // a lista do 🕓 em cima da caixa (a do Hokage)
    hLista.setAttribute("role", "listbox");
    hLista.setAttribute("aria-label", TEXTOS.historico);
    baixo.appendChild(hLista);
    // (a v78) a prévia da imagem que vai junto (o #dAnexo do Hokage: .anexo, .anexo-foto e o ✕; sem o ✏ Marcar)
    const anexo = el(d, "div", "anexo hidden lado-anexo");
    anexo.setAttribute("aria-label", Anx ? Anx.TEXTOS.previa : "");
    baixo.appendChild(anexo);
    const cx = el(d, "form", "compor lado-caixa");
    cx.setAttribute("autocomplete", "off");
    const moldura = el(d, "div", "caixa lado-cx");
    const clipe = el(d, "button", "clipe lado-clipe");
    clipe.type = "button";
    clipe.setAttribute("aria-label", TEXTOS.maisCaixa);
    clipe.setAttribute("aria-haspopup", "menu");
    clipe.setAttribute("aria-expanded", "false");
    clipe.appendChild(traco(d, ["M12 5v14M5 12h14"], "cx-mais-ic"));
    moldura.appendChild(clipe);
    const texto = el(d, "textarea", "lado-cx-texto");
    texto.rows = 1;
    texto.placeholder = TEXTOS.placeholder;
    texto.setAttribute("aria-label", TEXTOS.caixa);
    texto.setAttribute("autocomplete", "off");
    moldura.appendChild(texto);
    const hist = el(d, "button", "bt-hist lado-hist");
    hist.type = "button";
    hist.title = TEXTOS.historico;
    hist.setAttribute("aria-label", TEXTOS.historico);
    hist.setAttribute("aria-haspopup", "listbox");
    hist.setAttribute("aria-expanded", "false");
    hist.appendChild(traco(d, ["M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8", "M3 3v5h5", "M12 7v5l4 2"], "", "1.9"));
    moldura.appendChild(hist);
    cx.appendChild(moldura);
    const mic = el(d, "button", "mic lado-mic");               // o 🎤 do Hokage; aqui, só o ditado do aparelho
    mic.type = "button";
    mic.setAttribute("aria-label", TEXTOS.falar);
    mic.appendChild(iconeMic(d));
    cx.appendChild(mic);
    const env = el(d, "button", "enviar hidden lado-cx-enviar");
    env.type = "submit";
    env.setAttribute("aria-label", TEXTOS.enviar);
    env.appendChild(seta(d));
    cx.appendChild(env);
    baixo.appendChild(cx);
    const conta = el(d, "p", "lado-cx-conta");
    conta.hidden = true;
    baixo.appendChild(conta);
    const info = el(d, "div", "micinfo lado-micinfo");
    info.setAttribute("aria-live", "polite");
    baixo.appendChild(info);
    v.appendChild(baixo);
    // a folha do «+» (a #dMenuAnexo do Hokage: o fundo escuro, o puxador, «Anexar arquivo» e as três linhas), desligada
    const folhaFundo = el(d, "div", "cx-fundo hidden lado-folha-fundo");
    folhaFundo.setAttribute("aria-hidden", "true");
    v.appendChild(folhaFundo);
    const folha = el(d, "div", "cx-folha hidden lado-folha");
    folha.setAttribute("role", "menu");
    folha.setAttribute("aria-label", TEXTOS.maisCaixa);
    const pega = el(d, "div", "cx-pega");
    pega.setAttribute("aria-hidden", "true");
    pega.appendChild(el(d, "span"));
    folha.appendChild(pega);
    const grupo = el(d, "div", "cx-gr");
    grupo.setAttribute("role", "group");
    grupo.setAttribute("aria-label", TEXTOS.anexar);
    const sec = el(d, "div", "cx-sec", TEXTOS.anexar);
    sec.setAttribute("aria-hidden", "true");
    grupo.appendChild(sec);
    // (a v78) com o pessoal_anexo.js, «Foto ou print» e «Colar imagem» ligados (o «Colar» só onde o aparelho deixa ler a
    // imagem copiada); o PDF segue desligado, com a frase curta. Sem ele, as três desligadas, com a frase de antes
    const ligado = {foto: !!Anx, colar: !!Anx && Anx.podeColar(), pdf: false};
    for (const [tipo, ic, nome, dica] of [["foto", ICONE_FOTO, TEXTOS.foto, TEXTOS.fotoDica],
                                          ["colar", ICONE_COLAR, TEXTOS.colar, TEXTOS.colarDica],
                                          ["pdf", ICONE_PDF, TEXTOS.pdf, TEXTOS.pdfDica]]) {
      const b = el(d, "button", ligado[tipo] ? "cx-item lado-folha-item" : "cx-item cx-cinza lado-folha-item");
      b.type = "button";
      b.dataset.pesAnexo = tipo;
      b.setAttribute("role", "menuitem");
      if (!ligado[tipo]) b.setAttribute("aria-disabled", "true");
      b.appendChild(traco(d, [ic], "cx-ic"));
      const tx = el(d, "span", "cx-txt");
      tx.appendChild(el(d, "b", "", nome));
      tx.appendChild(el(d, "small", "", dica));
      b.appendChild(tx);
      grupo.appendChild(b);
    }
    const nota = el(d, "div", "cx-nota lado-folha-nota", Anx ? TEXTOS.semPdf : TEXTOS.semAnexo);
    nota.setAttribute("role", "none");
    grupo.appendChild(nota);
    folha.appendChild(grupo);
    v.appendChild(folha);
    ui = {v, texto, hLista, hist, mic, env, info, dita, clipe, folha, folhaFundo, nota, anexo, conferir: null};

    // os toques
    form.addEventListener("submit", async ev => {
      ev.preventDefault();
      if (!atual) return;
      const r = await atual.conectar(campo.value);
      if (r && r.ok) campo.value = "";                          // o código digitado não fica nem no campo
    });
    campo.addEventListener("blur", () => { const k = conferir(campo.value); if (k.ok) campo.value = grupos(k.codigo); });
    // vazia: o 🎤 (o ajustarCaixa do Hokage); com texto, o enviar (desligado acima de 8000 letras)
    const conferirCaixa = () => {
      const n = texto.value.length, tem = !!texto.value.trim() || !!pendente;   // a imagem sozinha também manda
      conta.hidden = n <= FALA_MAX - 1000;
      conta.textContent = n > FALA_MAX ? TEXTOS.longa(n) : `${n}/${FALA_MAX}`;
      conta.classList.toggle("lado-cx-demais", n > FALA_MAX);
      env.disabled = !tem || n > FALA_MAX || !!preparo.ativo;
      env.classList.toggle("hidden", !tem);
      mic.classList.toggle("hidden", tem && !ditado);
      texto.style.height = "auto";
      texto.style.height = Math.min(140, texto.scrollHeight) + "px";
    };
    ui.conferir = conferirCaixa;
    texto.addEventListener("input", () => { conferirCaixa(); histDigitou(); });
    const mandarDaCaixa = async () => {
      if (!atual || env.disabled) return;
      if (ditado) pararDitado(false);                            // mandou no meio do ditado: vale o que já está na caixa
      fecharHist();
      const t = texto.value, img = pendente;
      texto.value = "";                                          // a caixa limpa na hora (a fala segue como balão 🕓)
      pendente = null;                                           // a imagem sai da prévia (o mesmo <img> vai ao balão)
      pintarPendente();
      Object.assign(hist_, {rascunho: null, nav: null, indice: -1, carregado: ""});
      conferirCaixa();
      irAoFim = true;                                            // a minha fala: a conversa desce até ela (o Hokage também)
      const ok = await atual.mandar(t, img);
      if (!ok) {                                                 // não entrou: o texto e a imagem voltam à caixa
        if (!texto.value) texto.value = t;
        if (img && !pendente && atual.pareado()) { pendente = img; pintarPendente(); }
        else if (img && img !== pendente) soltarImagem(img);
        conferirCaixa();
      }
    };
    cx.addEventListener("submit", ev => { ev.preventDefault(); mandarDaCaixa(); });
    texto.addEventListener("keydown", ev => {
      if (teclaHist(ev)) return;
      if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); mandarDaCaixa(); }
    });
    const segurar = ev => ev.preventDefault();                   // o toque no 🕓 e na lista não tira o teclado do iPhone
    hist.addEventListener("mousedown", segurar);
    hist.addEventListener("click", ev => { ev.preventDefault(); if (hist_.aberta) fecharHist(); else abrirHist(); });
    hLista.addEventListener("mousedown", segurar);
    hLista.addEventListener("click", ev => {
      const b = ev.target && ev.target.closest ? ev.target.closest("[data-hi-i]") : null;
      if (!b) return;
      ev.preventDefault();
      escolherHist(Number(b.dataset.hiI));
    });
    mic.addEventListener("click", ev => { ev.preventDefault(); tocarMic(); });
    ditaSim.addEventListener("click", () => { ditadoAceito = true; dita.hidden = true; comecarDitado(); });
    ditaNao.addEventListener("click", () => { dita.hidden = true; try { texto.focus(); } catch (e) { /* nada */ } });
    clipe.addEventListener("click", ev => { ev.preventDefault(); abrirFolha(folha.classList.contains("hidden")); });
    folhaFundo.addEventListener("click", () => abrirFolha(false));
    folha.addEventListener("click", ev => {
      const b = ev.target && ev.target.closest ? ev.target.closest(".lado-folha-item") : null;
      if (!b) return;
      ev.preventDefault();
      const A = raiz.PessoalAnexo, tipo = b.dataset.pesAnexo;
      if (A && b.getAttribute("aria-disabled") !== "true") {
        // (a v78) ainda no toque (o Safari exige o gesto para o seletor e para ler a imagem copiada)
        if (tipo === "foto") { abrirFolha(false); A.escolher(d, receberImagem); return; }
        if (tipo === "colar") {
          abrirFolha(false);
          infoDitado("");
          A.colar().then(f => (f ? receberImagem(f) : infoDitado(A.TEXTOS.nadaCopiado, true)),
                         e => infoDitado((e && e.frase) || A.TEXTOS.naoLeu, true));
          return;
        }
      }
      nota.classList.add("lado-folha-nota-ve");                  // desligado: nada abre, nada é lido; a frase do porquê pisca
      raiz.setTimeout(() => nota.classList.remove("lado-folha-nota-ve"), 700);
    });
    // (a v78) a imagem colada na caixa (o texto cola normal) e o ✕ da prévia
    texto.addEventListener("paste", ev => {
      const A = raiz.PessoalAnexo, f = A && atual && atual.pareado() ? A.daColagem(ev) : null;
      if (!f) return;
      ev.preventDefault();
      receberImagem(f);
    });
    anexo.addEventListener("click", ev => {
      const x = ev.target && ev.target.closest ? ev.target.closest(".anexo-tirar") : null;
      if (!x) return;
      ev.preventDefault();
      tirarPendente();
      try { texto.focus({preventScroll: true}); } catch (e) { /* sem foco */ }
    });
    folha.addEventListener("keydown", ev => { if (ev.key === "Escape") { ev.preventDefault(); abrirFolha(false); clipe.focus(); } });
    mais.addEventListener("click", () => abrirMenu(menu.hidden));
    menu.addEventListener("keydown", ev => { if (ev.key === "Escape") { ev.preventDefault(); abrirMenu(false); mais.focus(); } });
    ir.addEventListener("click", () => abrirMenu(false));         // o lado.js troca o lado pelo data-lado
    desc.addEventListener("click", async () => {
      if (!armado) {
        desc.textContent = TEXTOS.confirmar;
        desc.classList.add("lado-desc-armado");
        armado = setTimeout(desarmar, 4000);
        return;
      }
      desarmar();
      abrirMenu(false);
      pararDitado(false); fecharHist(); abrirFolha(false); tirarPendente();
      Object.assign(hist_, {rascunho: null, nav: null, indice: -1, carregado: ""});
      texto.value = ""; conferirCaixa();
      if (atual) await atual.desconectar();
    });
    btQr.addEventListener("click", () => { lerQr(d, {leitor, video, st: qrSt, bt: btQr, campo}); });
    qrCancela.addEventListener("click", () => pararCamera());
    conv.addEventListener("click", ev => {
      const r = ev.target && ev.target.closest ? ev.target.closest("[data-pes-reenviar]") : null;
      if (r) { irAoFim = true; if (atual) atual.reenviar(r.dataset.pesReenviar); return; }
      const lm = ev.target && ev.target.closest ? ev.target.closest("[data-pes-mais]") : null;
      if (lm) {
        const id = lm.dataset.pesMais;
        if (abertos.has(id)) abertos.delete(id); else abertos.add(id);
        desenharDom();
        return;
      }
      if (typeof opPagina.tocar === "function") { try { opPagina.tocar(ev); } catch (e) { /* o markdown não derruba */ } }
    });
    let quadro = 0;
    conv.addEventListener("scroll", () => {
      if (quadro) return;
      quadro = (raiz.requestAnimationFrame || (f => raiz.setTimeout(f, 16)))(() => { quadro = 0; mostrarDescer(); });
    }, {passive: true});
    descer.addEventListener("click", () => {
      novas = 0;
      try { conv.scrollTo({top: conv.scrollHeight, behavior: "smooth"}); } catch (e) { conv.scrollTop = conv.scrollHeight; }
    });
    conferirCaixa();
    return v;
  }

  // o «Desconectar» volta ao primeiro toque (o tempo dos 4 s, o menu fechado)
  function desarmar() {
    if (armado) { clearTimeout(armado); armado = null; }
    const desc = caixaEl && caixaEl.querySelector(".lado-desc");
    if (!desc) return;
    desc.textContent = TEXTOS.desconectar;
    desc.classList.remove("lado-desc-armado");
  }

  // o menu ⋯ (aberto embaixo do botão, à direita, como o abrirMenu do chat do Hokage)
  function abrirMenu(abrir) {
    const v = caixaEl, menu = v && v.querySelector(".lado-menu"), bt = v && v.querySelector(".lado-mais");
    if (!menu || !bt) return;
    const sim = !!abrir && !v.hidden;
    if (!sim) desarmar();
    menu.hidden = !sim;
    bt.setAttribute("aria-expanded", String(sim));
    if (!sim) return;
    v.querySelector(".lado-desc").hidden = !(atual && atual.pareado());
    const r = bt.getBoundingClientRect();
    menu.style.top = Math.round(r.bottom + 6) + "px";
    menu.style.right = "8px";
    menu.style.left = "auto";
    try { menu.querySelector("button:not([hidden])").focus({preventScroll: true}); } catch (e) { /* sem foco */ }
  }

  // o «↓» (o mostrarDescer do chat do Hokage): longe do fim, o botão e a faixa só dele; o número das falas novas da central
  function mostrarDescer() {
    const v = caixaEl;
    if (!v) return;
    const box = v.querySelector(".lado-conv-box"), conv = v.querySelector(".lado-conv"), bt = v.querySelector(".lado-descer");
    if (!box || !conv || !bt) return;
    const longe = !box.hidden && !v.hidden && !pertoDoFim(conv);
    if (!longe) novas = 0;
    bt.classList.toggle("hidden", !longe);
    box.classList.toggle("com-descer", longe);
    const n = bt.querySelector("b");
    n.textContent = novas ? String(novas) : "";
    n.classList.toggle("hidden", !novas);
  }

  // a altura da tela com o teclado do iPhone aberto (o ajustarAltura do chat do Hokage: a caixa fica em cima dele)
  function ajustarAltura() {
    const v = caixaEl;
    if (!v || v.hidden || !v.style) return;
    const vv = raiz.visualViewport;
    v.style.setProperty("--altura", Math.round(vv ? vv.height : raiz.innerHeight) + "px");
    v.style.top = (vv ? Math.max(0, vv.offsetTop) : 0) + "px";
  }

  // o fundo de aldeia do chat do Hokage (o desenharAldeiaDoChat do index.html: o fundo escolhido no ⚙ › Aparência, a vila
  // de Konoha, onde a central pessoal mora). Sem o fundo.js e o aldeia.js, o céu do #detalhe (a tela continua igual)
  function pintarFundo() {
    const v = caixaEl;
    if (!v || v.hidden) return;
    const F = raiz.Fundo, A = raiz.Aldeia, f = v.querySelector(".aldeia-fundo");
    const montar = F && typeof F.montar === "function" ? F.montar : A && typeof A.montar === "function" ? A.montar : null;
    v.classList.toggle("aldeia", !!montar && !!f);
    if (!montar || !f) return;
    v.dataset.fundoVila = "konoha";
    try {
      montar(f, {largura: raiz.innerWidth, altura: Math.min(360, Math.round(raiz.innerHeight * 0.45)), enfeites: false,
                 vila: "konoha"});
    } catch (e) { /* sem o fundo: o céu */ }
  }

  function desenharDom() {
    const v = caixaEl;
    if (!v || !atual) return;
    const d = v.ownerDocument;
    if (!v.querySelector(".chat-topo")) montarTela(d, v);
    const s = atual.estado(), m = modeloAtual;
    v.dataset.pareado = s.pareado ? "1" : "0";
    if (s.pareado && camera) pararCamera();
    // o cabeçalho
    const ls = linhaDoTopo(s, atual.estadoConversa(), m), sub = v.querySelector(".lado-tela-sub");
    sub.textContent = ls.texto;
    sub.className = ls.cls + " lado-tela-sub";
    const ret = v.querySelector(".lado-rosto .pn-retrato");
    if (ret) ret.classList.toggle("pn-trabalha", !!ls.trabalhando);
    // o cartão do código (sem a chave) ou a conversa e a barra (com ela)
    const parCx = v.querySelector(".lado-par-caixa"), box = v.querySelector(".lado-conv-box"), baixo = v.querySelector(".lado-baixo");
    parCx.hidden = !s.pronta || s.pareado;
    box.hidden = !s.pareado;
    baixo.hidden = !s.pareado;
    const erro = v.querySelector(".lado-par-erro"), dica = v.querySelector(".lado-par-erro-dica");
    erro.textContent = s.erro; erro.hidden = !s.erro;
    dica.textContent = s.erroDica; dica.hidden = !s.erroDica;
    const bt = v.querySelector(".lado-par-bt");
    bt.textContent = s.conectando ? TEXTOS.conectando : TEXTOS.botao;
    bt.disabled = s.conectando;
    const ap = avisosDoPar(m), marcaPar = JSON.stringify(ap);
    if (marcaPar !== marcaAvisosPar) {
      marcaAvisosPar = marcaPar;
      const lugar = v.querySelector(".lado-par-avisos");
      while (lugar.firstChild) lugar.removeChild(lugar.firstChild);
      for (const [k, t] of ap) lugar.appendChild(avisoEl(d, k, t));
    }
    const conv = v.querySelector(".lado-conv");
    if (!s.pareado) {                                            // desconectado: a conversa sai da tela também
      marcaDesenhada = ""; novas = 0; ultimaMsg = ""; abertos.clear();
      pararDitado(false); fecharHist(); abrirFolha(false);
      if (pendente || preparo.ativo) tirarPendente();            // (a v78) a imagem da caixa sai com a chave
      Object.assign(hist_, {rascunho: null, nav: null, indice: -1, carregado: ""});
      while (conv.firstChild) conv.removeChild(conv.firstChild);
      if (!v.querySelector(".lado-menu").hidden) v.querySelector(".lado-desc").hidden = true;
      mostrarDescer();
      return;
    }
    const linhas = atual.linhas(), avisos = avisosDe(s, m);
    const marca = JSON.stringify([s.versao, linhas.map(l => [l.id, l.sinal || "", l.erro || "", l.frase || "", l.mini ? 1 : 0]),
                                  s.temConversa, avisos, [...abertos]]);
    if (marca === marcaDesenhada && !irAoFim) { mostrarDescer(); return; }
    const primeira = !marcaDesenhada;
    marcaDesenhada = marca;
    const fim = primeira || irAoFim || pertoDoFim(conv), topo = conv.scrollTop;
    irAoFim = false;
    while (conv.firstChild) conv.removeChild(conv.firstChild);
    const msgs = linhas.filter(l => l.tipo === "msg");
    if (!msgs.length) conv.appendChild(el(d, "div", "empty lado-conv-vazia", s.temConversa ? TEXTOS.vazia : TEXTOS.abrindo));
    let ant = null;
    for (const l of linhas) { conv.appendChild(linhaEl(d, l, ant)); ant = l; }
    for (const [k, t] of avisos) conv.appendChild(avisoEl(d, k, t));
    const ultima = msgs.length ? msgs[msgs.length - 1].id : "";
    if (fim) { conv.scrollTop = conv.scrollHeight; novas = 0; }
    else {
      conv.scrollTop = topo;
      if (ultima !== ultimaMsg && ultimaMsg) {                   // as falas novas da central, longe do fim: o «↓ N»
        const i = msgs.findIndex(l => l.id === ultimaMsg);
        novas += (i < 0 ? msgs.slice(-1) : msgs.slice(i + 1)).filter(l => l.de !== "eu" && l.de !== "aviso").length;
      }
    }
    ultimaMsg = ultima;
    mostrarDescer();
  }

  // a página liga uma vez (o index.html): {doc, rpc, temChave, tocar}
  function ligar(op) {
    if (atual) return atual;
    opPagina = op || {};
    const d = opPagina.doc || raiz.document;
    atual = criar({rpc: opPagina.rpc, temChave: opPagina.temChave, doc: d, relogio: raiz, cr: raiz.crypto,
                   guarda: opPagina.guarda || guardaIdb(raiz.indexedDB), desenhar: desenharDom});
    const ctl = atual;
    // um link com «#pessoal=» (já fora da barra, na carga deste arquivo): NÃO pareia; o aviso sai pareado ou não
    ctl.iniciar().then(() => { if (linkVisto) avisarLink(); });
    if (raiz.Lado && typeof raiz.Lado.lado === "function" && raiz.Lado.lado() === "pessoal") ctl.vista(true);
    if (d && typeof d.addEventListener === "function") {
      d.addEventListener("visibilitychange", () => {
        if (d.visibilityState && d.visibilityState !== "visible") { pararCamera(); pararDitado(false); }
      });
      // o menu ⋯ fecha com o toque fora dele (o pointerdown na captura, como o menu do chat do Hokage)
      d.addEventListener("pointerdown", ev => {
        const v = caixaEl, menu = v && v.querySelector(".lado-menu");
        if (!menu || menu.hidden) return;
        const t = ev.target && ev.target.closest ? ev.target : null;
        if (!t || !t.closest(".lado-menu, .lado-mais")) abrirMenu(false);
      }, true);
      // a lista do 🕓 fecha com o toque fora dela e do botão (o tocarFora do historico.js)
      d.addEventListener("pointerdown", ev => {
        if (!hist_.aberta || !ui) return;
        const t = ev.target && ev.target.closest ? ev.target : null;
        if (!t || !t.closest(".lado-hist-lista, .lado-hist")) fecharHist();
      }, true);
      d.addEventListener("keydown", ev => {
        if (ev.key !== "Escape" || !ui) return;
        if (hist_.aberta) { ev.preventDefault(); fecharHist(); }
        else if (!ui.folha.classList.contains("hidden")) { ev.preventDefault(); abrirFolha(false); }
        else if (!ui.dita.hidden) { ev.preventDefault(); ui.dita.hidden = true; }
      });
      d.addEventListener("orq:fundo", pintarFundo);            // trocou o fundo no ⚙ › Aparência (o fundo.js avisa)
    }
    const vv = raiz.visualViewport;
    if (vv && typeof vv.addEventListener === "function") {
      vv.addEventListener("resize", ajustarAltura);
      vv.addEventListener("scroll", ajustarAltura);
    }
    if (typeof raiz.addEventListener === "function") raiz.addEventListener("resize", () => { ajustarAltura(); pintarFundo(); });
    return ctl;
  }

  // o link com «#pessoal=» (na carga ou no hashchange): SEMPRE avisa (o achado 5) e abre a vista Pessoal (quando a chave
  // do lado já existe). Sem parear, a frase no cartão do código (o caminho certo); já pareado, o aviso na conversa de que
  // o código ficou no histórico do navegador (o histórico GLOBAL, que sincroniza e que nenhum JS apaga): trocar o código
  function avisarLink() {
    if (!atual || !atual.estado().pronta) return;               // a guarda ainda não foi lida: o ligar() avisa depois
    linkVisto = false;
    if (atual.pareado()) atual.avisarLink();
    else atual.avisar(TEXTOS.peloLink);
    abrirVista = true;
    abrirSePuder();
  }

  // a vista Pessoal abre quando a chave do lado já existe (o bloco do PC chegou)
  let abrirVista = false;
  function abrirSePuder() {
    if (!abrirVista || !raiz.Lado || typeof raiz.Lado.trocar !== "function" || !caixaEl) return;
    abrirVista = false;
    raiz.setTimeout(() => { if (raiz.Lado.lado() !== "pessoal") raiz.Lado.trocar("pessoal"); }, 0);
  }

  // o lado.js pinta a vista: a própria tela (o #ladoPessoal) e o modelo do lado (a fase, o título e o «o que fazer»: o
  // cabeçalho e os avisos fora do «pronto»)
  function pintar(caixa, modelo) {
    if (caixa) caixaEl = caixa;
    modeloAtual = modelo || null;
    fase = modelo && modelo.fase ? modelo.fase : "";
    if (atual) desenharDom();
    if (modelo) abrirSePuder();
  }

  // a vista Pessoal à frente ou não (o lado.js chama a cada troca, depois de mostrar ou esconder a tela); fora dela, a
  // câmera desliga e o menu fecha; à frente, a altura do teclado, o fundo e a conversa no fim (como ao abrir o chat)
  function vista(aberta) {
    if (!aberta) { pararCamera(); abrirMenu(false); pararDitado(false); fecharHist(); abrirFolha(false); }
    else {
      ajustarAltura();
      pintarFundo();
      const conv = caixaEl && caixaEl.querySelector(".lado-conv");
      if (conv) conv.scrollTop = conv.scrollHeight;
      mostrarDescer();
    }
    if (atual) atual.vista(aberta);
  }

  const api = {ALFA, TAM, SAL, INFO, IDB, LOJA, LER_MS, SUMIU_LEITURAS, JANELA, FALA_MAX, AUTO_MS, AUTO_MAX, TEXTOS, NOME_SINAL, SINAL, PREFIXO_QR,
               MOTIVO_DO_PC, normalizar, conferir, fraseDoErro, grupos, codigoDoQr, bytesDoCodigo, derivarBruta, canalDe,
               chaveDoCodigo, b64u, deb64u, cifrar, decifrar, lerConversa, novoCid, corpoDaFala, falasDoBanco, motivoDoPc,
               sinalDaFala, sinalDaSala, linhasDe, historicoDe, HIST_MAX, guardaIdb, criar, ligar, pintar, vista, ativo: () => atual};
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (raiz && typeof raiz === "object") raiz.PessoalChat = api;
})(typeof window !== "undefined" ? window : globalThis);
