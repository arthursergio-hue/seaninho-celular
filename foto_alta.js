// Seaninho no celular: a imagem do chat abre nítida no visor (21/12/2026, agente 0.9.0.49, CONTRATO-foto-alta.md).
// Pedido do Arthur (21/12, 12h05, pelo celular): «Veja como está trazendo as imagens aqui no celular. Tem umas que
// aparecem borradas, outras como as do foco aparecem nítidas.» A causa (provada no contrato): a imagem de trabalho de
// uma ninja (o nome com «_») vinha só com a prévia de 120 px e sem id, e o visor esticava a prévia; e as do chat com id
// tinham no banco só a «media» (1080 px), que o cel_foto devolve a quem pede a «alta». O Foco sobe as duas.
//
// Aqui fica só a lógica, sem DOM (a página dá o banco, o aparelho e a medida da imagem):
//   - ehCheia: a imagem que chegou já é a inteira (o lado maior bate com o da original, até 2560 px);
//   - ehAlta: a que chegou é a alta do PC, também a reduzida (o agente cai para 2048 px quando nem a qualidade 62 cabe
//     nos 3 MB; a «media» nunca passa de 1080);
//   - chave: a chave da alta no IndexedDB (foto:<id>:alta2; a :alta de antes guardava a «media» que o banco devolvia no
//     lugar da alta e ficaria para sempre);
//   - os números da espera (pedir uma vez, olhar o pedido a cada 1,5 s, até 75 s desde o agente 0.9.0.56) e as frases
//     do visor;
//   - criar(d).alta(f, progresso): o caminho inteiro de uma foto do Claude no chat (a com id e a de trabalho, com
//     sob_demanda), com um pedido «foto_alta» por id (mesmo com vários toques) e a promessa por id.
// A foto com «ref» (a que mandei daqui) não passa por aqui: o aparelho tem a original.
// Os casos estão em celular/test_foto_alta.cjs (node) e a tela em celular/test_web_foto_alta.py (Playwright).
//
// 21/12, os achados do cético da página (o tráfego e o «tocar para tentar de novo»):
//   - o PC desligado não recebe pedido (o pedido ficaria na fila e o PC subiria a alta quando ligasse, sem ninguém
//     esperar): o visor fica na «media», com a frase do PC desligado;
//   - enquanto o PC não pega o pedido, só o pedido é relido (a leitura leve); o cel_foto, que devolve a «media» inteira
//     (~200 KB) a quem pede a alta que ainda não existe, só depois de o PC responder («Preparando…» ou «já está em
//     alta»), e a leitura que trouxe a «media» espera o dobro antes da próxima;
//   - o prazo que passa com o pedido já respondido no PC (a subida falhou lá: o teto, o banco, o rodízio) solta o id: o
//     «tocar para tentar de novo» pede de novo (o agente não sobe em dobro). Só o pedido que o PC nem pegou segura o id
//     (10 min), para não encher a fila dele;
//   - a «media» que já chegou fica guardada por id (as últimas): o visor que reabre a mesma foto, durante a busca ou
//     depois dela, a recebe na hora, no lugar da prévia de 120 px.
//
// 22/12, os achados do 2º cético da página (o tráfego da foto que já saiu da tela):
//   - com quem diz se a foto ainda está na tela (d.querendo: o visor nela, ou o ✏ Marcar que a espera), a busca para
//     quando ninguém mais olha (o visor fechou, deslizou para outra), sem baixar a alta (~1 MB) da que já saiu; e o
//     pedido espera ~0,6 s antes de sair e só sai se ela continuar lá (deslizar pela faixa abria um pedido por foto, o
//     PC subia a alta de cada uma, e as mais velhas voltavam com erro). O pedido que já saiu fica (o PC sobe uma vez
//     só): quem voltar à foto em 10 min lê o banco, sem pedir de novo;
//   - a «media» que o balão já baixou (d.mediaConhecida) não desce de novo pelo cel_foto do passo b quando o pedido vai
//     sair (~24% do tráfego de cada foto aberta): a alta que já estiver no banco chega na leitura depois de o PC
//     responder.
(function (raiz) {
"use strict";

const AGENTE = "0.9.0.49";            // o agente que sobe a alta sob demanda (a ação foto_alta)
const LADO_ALTA = 2560;               // o FOTO_ALTA do agente
const FOLGA_PX = 2;                   // o arredondamento do redimensionamento
const SEM_ORIGINAL_PX = 1500;         // a partir daqui já é a alta (a «media» tem 1080): sem a original, e a alta reduzida
const ESPERA_MS = 1500, PRAZO_MS = 75000;   // agente 0.9.0.56: era 45 s; o PC parado pega o pedido em até ~37 s
// 21/12 (o cético): o pedido que o PC ainda não pegou (na fila) segura o id por 10 min, para não encher a fila dele;
// o que o PC já respondeu solta o id no fim do prazo (o agente não sobe em dobro: a fila e as feitas dele)
const REPEDIR_MS = 10 * 60 * 1000;
const TENTATIVAS_ANTIGO = 8, ESPERA_ANTIGO_MS = 2000;   // o agente antigo: a «media» como antes (8 leituras)
const MEDIAS_MAX = 12;                // as «medias» guardadas por id (para o visor que reabre), as mais novas
const ASSENTAR_MS = 600;              // 22/12: o pedido espera a foto ficar na tela (deslizar não pede a de cada uma)
const ERRO_PRAZO = "Não veio em alta · tocar para tentar de novo";
const ROTULO = "Carregando a imagem nítida…";
const ROTULO_TRABALHO = "Preparando a imagem nítida no PC…";
const ROTULO_LINHA = "🔧 Imagem de trabalho";
const avisoAgente = pc => `Esta imagem fica nítida com o agente ${AGENTE} no ${pc || "PC"}.`;
const avisoDesligado = pc => `O ${pc || "PC"} está desligado: a imagem nítida vem quando ele ligar.`;

const RX_ID = /^[0-9a-f]{16,40}$/;
const num = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0; };

// A imagem que chegou (natW × natH) já é a inteira: o lado maior chega ao da original, até 2560 px (com 2 px de folga).
// Sem o tamanho da original, vale a partir de 1500 px.
function ehCheia(natW, natH, origW, origH) {
  const lado = Math.max(num(natW), num(natH));
  if (!lado) return false;
  const orig = Math.max(num(origW), num(origH));
  if (!orig) return lado >= SEM_ORIGINAL_PX;
  return lado >= Math.min(orig, LADO_ALTA) - FOLGA_PX;
}
// 21/12 (o cético): a que chegou é a alta do PC. A inteira (ehCheia) ou a reduzida: o jpeg_b64_alta do agente cai para
// 2048 px (e menos) quando nem a qualidade 62 cabe nos 3 MB, e essa nunca passava no ehCheia (o visor esperava os 45 s,
// mostrava o erro e jogava fora a de 2048, bem melhor que a «media»). A «media» nunca passa de 1080 px: a partir de
// 1500 px é a alta.
function ehAlta(natW, natH, origW, origH) {
  return ehCheia(natW, natH, origW, origH) || Math.max(num(natW), num(natH)) >= SEM_ORIGINAL_PX;
}
const chave = id => `foto:${id}:alta2`;
// O id da alta: o da foto (a nítida no banco) ou o sob_demanda (a de trabalho, sem id). "" para o que não é id de foto.
function idDe(f) {
  const id = f && (f.id || f.sob_demanda);
  return typeof id === "string" && RX_ID.test(id) ? id : "";
}
// A foto de trabalho (o agente 0.9.0.49: trabalho + sob_demanda, sem id): a linha 🔧 no chat, fora do álbum
const ehTrabalho = f => !!(f && f.trabalho === true && !f.id && idDe(f));
// v >= minimo (números separados por ponto; o que falta vale 0; vazio nunca passa)
function versaoMin(v, minimo) {
  if (!v) return false;
  const a = String(v).split(".").map(Number), b = String(minimo || "0").split(".").map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] || 0) - (b[i] || 0);
    if (d) return d > 0;
  }
  return true;
}
// O erro que o visor mostra: a frase (aviso) e a «media» que já chegou (src), para ficar na tela
function erro(texto, media) {
  const e = new Error(texto);
  e.aviso = texto;
  if (media) e.src = media;
  return e;
}
// 22/12: a busca que parou porque ninguém mais olha a foto (o visor que volta a ela começa outra)
function parou(media) {
  const e = erro(ERRO_PRAZO, media);
  e.parou = true;
  return e;
}

// O caminho da alta com o que a página dá (todas podem ser async):
//   d.lerGuardada(chave) -> url | ""     a alta já guardada no aparelho (IndexedDB)
//   d.guardar(chave, url)
//   d.celFoto(id) -> url | ""            o cel_foto(id, "alta"): a alta, ou a «media» quando a alta não existe
//   d.medir(url) -> {w, h}               o tamanho de verdade da imagem
//   d.podePedir(pc) -> bool              o agente do PC da conversa >= AGENTE
//   d.ligado(pc) -> bool                 (opcional) o PC da conversa deu sinal agora (21/12: desligado, não pede)
//   d.pedir(pc, id) -> pid               o cel_pedir "acao" {"acao": "foto_alta", "id": id}
//   d.erroDoPedido(pid) -> "" | texto    o pedido que o PC recusou (fotos desligadas, a cota, a imagem que sumiu)
//   d.fimDoPedido(pid) -> bool           (opcional) o PC já respondeu o pedido (entregue: «Preparando…» ou «já está em
//                                        alta»); sem ele, a leitura do cel_foto começa logo, como antes
//   d.olharPedido(pid)                   (opcional) relê o pedido no banco (a leitura leve)
//   d.querendo(id) -> bool               (opcional, 22/12) alguém ainda olha a foto (o visor nela, o ✏ Marcar que a
//                                        espera); sem ele, a busca vai até o fim, como antes
//   d.mediaConhecida(id) -> url | ""     (opcional, 22/12) a «media» que a página já tem (a nítida do balão)
//   d.nomePc(pc), d.dormir(ms), d.agora()
//   d.esperaMs, d.prazoMs, d.esperaAntigoMs, d.assentarMs (opcionais: os testes encurtam)
function criar(d) {
  const espera = num(d.esperaMs) || ESPERA_MS, prazo = num(d.prazoMs) || PRAZO_MS;
  const esperaAntigo = num(d.esperaAntigoMs) || ESPERA_ANTIGO_MS, assentar = num(d.assentarMs) || ASSENTAR_MS;
  const agora = () => (typeof d.agora === "function" ? d.agora() : Date.now());
  const dormir = ms => (typeof d.dormir === "function" ? d.dormir(ms) : new Promise(ok => setTimeout(ok, ms)));
  const nomePc = pc => (typeof d.nomePc === "function" ? d.nomePc(pc) : pc);
  const ligado = pc => (typeof d.ligado === "function" ? !!d.ligado(pc) : true);
  const noFim = pid => (typeof d.fimDoPedido === "function" ? !!d.fimDoPedido(pid) : true);
  const temQuerendo = typeof d.querendo === "function";
  const querendo = id => { if (!temQuerendo) return true; try { return !!d.querendo(id); } catch (e) { return true; } };
  const conhecida = id => {
    if (typeof d.mediaConhecida !== "function") return "";
    try { const u = d.mediaConhecida(id); return typeof u === "string" ? u : ""; } catch (e) { return ""; }
  };
  // id -> a busca / os visores / {pid, em, fim} / a última «media» que chegou (21/12: para o visor que reabre)
  const promessas = new Map(), ouvintes = new Map(), pedidos = new Map(), medias = new Map();

  const avisar = (id, url) => { for (const fn of ouvintes.get(id) || []) { try { fn(url); } catch (e) { /* o visor fechou */ } } };
  function lembrar(id, url) {
    medias.delete(id);
    medias.set(id, url);
    while (medias.size > MEDIAS_MAX) medias.delete(medias.keys().next().value);   // a mais velha sai
  }
  async function ler(id) {
    try { return (await d.celFoto(id)) || ""; } catch (e) { return ""; }   // a rede que cai no meio: tenta na próxima
  }
  async function eAlta(url, f) {
    try { const t = await d.medir(url); return ehAlta(t && t.w, t && t.h, f.w, f.h); } catch (e) { return false; }
  }
  async function guardar(id, url) { try { await d.guardar(chave(id), url); } catch (e) { /* sem IndexedDB: só não fica */ } }

  async function buscar(f, id) {
    // a. a alta guardada no aparelho
    let guardada = "";
    try { guardada = (await d.lerGuardada(chave(id))) || ""; } catch (e) { guardada = ""; }
    if (guardada) return guardada;
    // b. com id: o que o banco tem; se já é a alta, guarda e devolve.
    // 22/12 (o cético): a «media» que o balão já baixou (ou que esta busca já trouxe) não desce de novo pelo cel_foto
    // quando o pedido vai sair (o agente novo, o PC ligado, o pedido ainda não respondido): a alta que já estiver no
    // banco chega na leitura depois de o PC responder. Sem pedido (o agente antigo, o PC desligado) ou com o PC que já
    // respondeu, o banco é lido aqui, como antes.
    let media = medias.get(id) || "";
    if (f.id) {
      const sabida = media || conhecida(id);
      if (sabida && sabida !== media && await eAlta(sabida, f)) { await guardar(id, sabida); return sabida; }
      const p0 = pedidos.get(id);
      if (sabida && d.podePedir(f.pc) && ligado(f.pc) && !(p0 && p0.fim)) {
        if (sabida !== media) { media = sabida; lembrar(id, sabida); avisar(id, sabida); }
      } else {
        const r = await ler(id);
        if (r) {
          if (await eAlta(r, f)) { await guardar(id, r); return r; }
          if (r !== media) { media = r; lembrar(id, r); avisar(id, r); }
        }
      }
    }
    // d. o agente antigo não sobe a alta: a com id fica com a «media» como hoje; a de trabalho, o aviso do agente
    if (!d.podePedir(f.pc)) {
      if (!f.id) throw erro(avisoAgente(nomePc(f.pc)), media);
      for (let i = 0; !media && i < TENTATIVAS_ANTIGO; i++) {
        await dormir(esperaAntigo);
        media = await ler(id);
      }
      if (media) return media;
      throw erro(ERRO_PRAZO, "");
    }
    // e. 21/12 (o cético): o PC desligado não recebe pedido (ficaria na fila, e o PC subiria a alta quando ligasse, sem
    // ninguém esperar; e a página leria a «media» inteira a cada volta à toa): a «media» fica na tela, com a frase
    if (!ligado(f.pc)) throw erro(avisoDesligado(nomePc(f.pc)), media);
    // c. um pedido foto_alta por id; enquanto o PC não o pega, só o pedido é relido (a leitura leve); depois que ele
    // responde, o cel_foto até a alta (a leitura que trouxe a «media» inteira espera o dobro antes da próxima)
    let p = pedidos.get(id);
    if (!p || agora() - p.em > REPEDIR_MS) {
      // 22/12 (o cético): deslizar pela faixa pedia a alta de cada foto que passava (e o PC subia todas): com quem diz se
      // a foto ainda está na tela, o pedido espera ~0,6 s e só sai se ela continuar lá
      if (temQuerendo) {
        await dormir(assentar);
        if (!querendo(id)) throw parou(media);
      }
      let pid = "";
      try { pid = await d.pedir(f.pc, id); } catch (e) { throw erro(ERRO_PRAZO, media); }
      p = {pid: String(pid || ""), em: agora(), fim: false};
      pedidos.set(id, p);
    }
    const fim = agora() + prazo;
    let ultimo = media, passo = espera;
    while (agora() < fim) {
      await dormir(passo);
      // 22/12 (o cético): ninguém mais olha a foto (o visor fechou ou passou para outra; o editor ganhou marcas): a busca
      // para, sem baixar a alta da que saiu da tela. O pedido fica (o PC sobe uma vez só): quem voltar a ela em 10 min
      // não pede de novo, lê o banco
      if (!querendo(id)) throw parou(media);
      passo = espera;
      if (p.pid && !p.fim) {
        if (typeof d.olharPedido === "function") { try { await d.olharPedido(p.pid); } catch (e) { /* tenta depois */ } }
        const recusa = d.erroDoPedido(p.pid);
        if (recusa) { pedidos.delete(id); throw erro(String(recusa), media); }   // o próximo toque pede de novo
        if (!noFim(p.pid)) continue;   // o PC ainda não pegou: nada de cel_foto (ele devolveria a «media» à toa)
        p.fim = true;
      }
      const r = await ler(id);
      if (!r) continue;
      passo = espera * 2;
      if (r === ultimo) continue;
      ultimo = r;
      if (await eAlta(r, f)) { await guardar(id, r); return r; }
      if (r !== media) { media = r; lembrar(id, r); avisar(id, r); }   // a «media» chega antes; fica na tela enquanto espera
    }
    // 21/12 (o cético): o PC já respondeu e a alta não veio (a subida falhou lá: o teto, o banco, o rodízio): o próximo
    // toque pede de novo (o agente não sobe em dobro). O pedido que o PC nem pegou continua segurando o id.
    if (!p.pid || p.fim) pedidos.delete(id);
    throw erro(ERRO_PRAZO, media);
  }

  // A alta de uma foto do Claude no chat: a promessa é por id (vários toques, um pedido); progresso(url) recebe a
  // «media» que chegar antes da alta (o visor mostra enquanto espera) e, na hora, a que já tinha chegado (21/12: o
  // visor que reabre a foto, ou desliza para ela de novo, durante a busca ou depois dela).
  function alta(f, progresso) {
    const id = idDe(f);
    if (!id) return Promise.reject(erro(ERRO_PRAZO, ""));
    if (typeof progresso === "function") {
      if (!ouvintes.has(id)) ouvintes.set(id, new Set());
      ouvintes.get(id).add(progresso);
      if (medias.has(id)) { try { progresso(medias.get(id)); } catch (e) { /* o visor fechou */ } }
    }
    if (!promessas.has(id)) {
      promessas.set(id, buscar(f, id).finally(() => { promessas.delete(id); ouvintes.delete(id); }));
    }
    return promessas.get(id);
  }
  return {alta, pedidoDe: id => (pedidos.get(id) || null), mediaDe: id => (medias.get(id) || "")};
}

const FotoAlta = {AGENTE, LADO_ALTA, SEM_ORIGINAL_PX, ESPERA_MS, PRAZO_MS, REPEDIR_MS, ASSENTAR_MS, ERRO_PRAZO, ROTULO,
                  ROTULO_TRABALHO, ROTULO_LINHA, avisoAgente, avisoDesligado, ehCheia, ehAlta, chave, idDe, ehTrabalho,
                  versaoMin, criar};
if (typeof module !== "undefined" && module.exports) module.exports = FotoAlta;
else raiz.FotoAlta = FotoAlta;
})(typeof window !== "undefined" ? window : globalThis);
