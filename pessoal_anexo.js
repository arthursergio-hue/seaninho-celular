// A imagem cifrada na conversa Pessoal do celular (pessoal_anexo.js, 31/12/2026; a v78 da conversa Pessoal). Valem sobre
// este arquivo o CONTRATO-IMAGEM-CIFRADA.md da central (as travas da cota e o protocolo), o CONTRATO-PESSOAL-CELULAR.md
// (as travas de antes) e os casos comuns pessoal-anexo-casos.json, ao lado da pasta web (iguais no agente do PC).
//
// A decisão da central (15h2x, «é ferramenta»): o «+» da conversa Pessoal liga «Foto ou print» e «Colar imagem» (o PDF
// segue desligado). Este arquivo é o caminho da imagem, à parte do pessoal_chat.js (a trava do quadro da câmera: lá não
// existe toBlob nem leitura de arquivo); a conversa, a fala e a tela continuam lá, e chamam daqui:
//   - preparar(arquivo): a imagem REDUZIDA no aparelho antes de cifrar: JPEG, o lado maior até 1600 px, qualidade 0,8
//     (menor até ~400 KB), redesenhada num canvas fora do documento (o canvas não leva o EXIF: a localização da foto, a
//     câmera, a hora); os segmentos de metadados que sobrarem (APP1 = EXIF e XMP, APP13 = IPTC, os outros APPn e o
//     comentário) saem de novo no limparJpeg (a segunda trava). O arquivo original nunca vai como está. A miniatura da
//     caixa e do balão é um <img> só na memória: o URL.createObjectURL é revogado assim que ela carrega (o elemento segue
//     mostrando; mover o mesmo elemento não baixa de novo);
//   - montar(chave, canal, cid, bytes): as partes cifradas e o descritor da fala:
//       · cada parte: AES-256-GCM com a mesma chave do canal, IV aleatório de 12 bytes, AAD
//         "pes-v1|<canal>|anexo|<cid>|<i>/<n>" (i de 1 a n); o pedaço útil é de 256 KB do arquivo, a última completada
//         com zeros DENTRO do texto cifrado: todas as partes com o MESMO tamanho (o banco não vê o tamanho da imagem);
//       · o envelope: base64url(iv || cifra com a etiqueta), como o da fala;
//       · o descritor vai DENTRO da fala cifrada: {"partes": n, "mime": "image/jpeg", "bytes": <tamanho real>,
//         "sha256": "<hex do arquivo>"} (o banco leva só a parte e o blob);
//   - subir(rpc, canal, cid, partes, feitas): o pes_anexar de cada parte que falta, em ordem; o pessoal_chat.js só manda a
//     fala (o pes_falar) DEPOIS de todas confirmadas. Cada recusa do pes_anexar que a tela trata vira um erro com frase
//     fixa própria (o B5 do cético; nada do que o banco respondeu vai à tela): o teto global («sem espaço agora…») e o do
//     canal («fila de imagens cheia…») viram o semEspaco; o PC sem batida há 15 min («nenhum PC desta conta deu
//     sinal…») vira o semSinal; a fala que o PC já fechou («essa fala já foi fechada…») vira o fechada;
//   - escolher, colar e daColagem: a foto da galeria ou da câmera (um campo de arquivo criado no toque e tirado logo
//     depois), a imagem copiada (o navigator.clipboard.read, ainda no toque: o Safari exige o gesto) e a colada na caixa.
// Travas: nada da imagem em armazenamento (nem em claro nem cifrada: nada no localStorage, no sessionStorage, no
// IndexedDB nem no cache; só na memória da página), o banco só pelo pes_anexar, nenhum console, fetch nem innerHTML; uma
// imagem por fala nesta versão.
// Rodar os testes (da pasta celular): node --test test_pessoal_anexo.cjs ; a página: test_web_lado_chat.py.
(function (raiz) {
  "use strict";

  const PEDACO = 256 * 1024;      // o pedaço útil de cada parte (a última completada com zeros dentro da cifra)
  const MAX_PARTES = 8;           // por fala (o teto do banco)
  const LADO = 1600, QUALIDADE = 0.8, ALVO = 400 * 1024;
  const MIME = "image/jpeg";      // o que a página manda (sempre o JPEG redesenhado)
  const MIMES = ["image/jpeg", "image/png", "image/webp"];   // os do protocolo (o que o agente aceita)
  const MAX_ANEXOS = 1;           // imagens por fala nesta versão
  // a 1ª passada é a do contrato (1600 px, 0,8); acima do alvo, a qualidade e depois o lado descem (o mesmo jeito do
  // imagemDe do chat do Hokage e do anexos.js do Konoha)
  const PASSOS = [[LADO, QUALIDADE], [LADO, 0.7], [LADO, 0.6], [1280, 0.7], [1024, 0.7], [800, 0.65]];

  const TEXTOS = {
    preparando: "Preparando a imagem…",
    naoAbriu: "Não consegui abrir essa imagem.",
    grande: "A imagem ficou grande demais, mesmo reduzida.",
    nadaCopiado: "Não achei imagem copiada. Copie a foto ou o print e toque de novo em “Colar imagem”.",
    colarNegado: "Não colei: toque em “Colar” no balão que aparece.",
    naoLeu: "Não consegui ler a imagem copiada.",
    semColar: "Este aparelho não deixa colar imagem por aqui: toque e segure na caixa e escolha Colar.",
    semEspaco: "sem espaço agora, tente de novo daqui a pouco",
    semSinal: "O PC está sem sinal agora: a imagem vai quando ele voltar.",
    fechada: "o PC já fechou essa mensagem: mande de novo",
    semCifra: "Este navegador não tem a cifra que a conversa pessoal usa.",
    tirar: "Tirar a imagem",
    previa: "A imagem que vai junto",
    balao: "Imagem que você mandou",
  };

  const enc = new TextEncoder();
  function erro(chave) {
    const e = new Error(chave);
    e.chave = chave;
    e.frase = TEXTOS[chave] || TEXTOS.naoAbriu;
    if (chave === "semEspaco") e.semEspaco = true;
    if (chave === "semSinal") e.semSinal = true;
    if (chave === "fechada") e.fechada = true;
    return e;
  }
  function cifra(cr) {
    const c = cr || raiz.crypto;
    if (!c || !c.subtle || typeof c.getRandomValues !== "function") throw erro("semCifra");
    return c;
  }
  const hex = b => Array.from(b, x => x.toString(16).padStart(2, "0")).join("");

  // ---- o envelope (o mesmo do pessoal_chat.js) -------------------------------------------------------------------------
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

  // ---- as partes ---------------------------------------------------------------------------------------------------------
  const textoAad = (canal, cid, i, n) => `pes-v1|${canal}|anexo|${cid}|${i}/${n}`;
  const aadParte = (canal, cid, i, n) => enc.encode(textoAad(canal, cid, i, n));
  const nPartes = tamanho => Math.max(1, Math.ceil((tamanho || 0) / PEDACO));

  // os pedaços úteis: cada um com PEDACO bytes do arquivo; a última completada com zeros (dentro da cifra)
  function partir(bytes) {
    const n = nPartes(bytes.length), out = [];
    for (let i = 0; i < n; i++) {
      const p = new Uint8Array(PEDACO);
      p.set(bytes.subarray(i * PEDACO, Math.min(bytes.length, (i + 1) * PEDACO)));
      out.push(p);
    }
    return out;
  }

  async function sha256Hex(bytes, cr) {
    return hex(new Uint8Array(await cifra(cr).subtle.digest("SHA-256", bytes)));
  }

  // o descritor que vai DENTRO da fala cifrada
  async function descritor(bytes, cr) {
    return {partes: nPartes(bytes.length), mime: MIME, bytes: bytes.length, sha256: await sha256Hex(bytes, cr)};
  }
  // o descritor conferido campo a campo (o mesmo que o agente confere, os mimes do protocolo; a página só manda JPEG), ou null
  function conferirDescritor(d) {
    if (!d || typeof d !== "object" || Array.isArray(d)) return null;
    const n = d.partes, b = d.bytes;
    if (!Number.isInteger(n) || n < 1 || n > MAX_PARTES || MIMES.indexOf(d.mime) < 0) return null;
    if (!Number.isInteger(b) || b < 1 || b > n * PEDACO || b <= (n - 1) * PEDACO) return null;
    if (typeof d.sha256 !== "string" || !/^[0-9a-f]{64}$/.test(d.sha256)) return null;
    return {partes: n, mime: d.mime, bytes: b, sha256: d.sha256};
  }
  // a lista «anexos» da fala: até MAX_ANEXOS (1 nesta versão), cada um conferido; null se qualquer um não passa
  function conferirAnexos(lista) {
    if (!Array.isArray(lista) || !lista.length || lista.length > MAX_ANEXOS) return null;
    const out = lista.map(conferirDescritor);
    return out.every(Boolean) ? out : null;
  }
  // o começo do arquivo confere com o mime (os bytes mágicos)
  function magicoConfere(mime, b) {
    const u = b || [], ini = (...xs) => u.length >= xs.length && xs.every((x, i) => u[i] === x);
    const asc = (de, s) => u.length >= de + s.length && Array.from(s).every((c, i) => u[de + i] === c.charCodeAt(0));
    if (mime === "image/jpeg") return ini(0xFF, 0xD8, 0xFF);
    if (mime === "image/png") return ini(0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A);
    if (mime === "image/webp") return asc(0, "RIFF") && asc(8, "WEBP");
    return false;
  }

  // as partes cifradas, em ordem: [{parte, blob}] (opcoes.ivs: os IV fixos dos casos comuns; fora deles, aleatórios)
  async function cifrarPartes(chave, canal, cid, bytes, opcoes) {
    const o = opcoes || {}, c = cifra(o.cr), pedacos = partir(bytes), n = pedacos.length;
    if (n > MAX_PARTES) { for (const p of pedacos) p.fill(0); throw erro("grande"); }
    const out = [];
    try {
      for (let i = 0; i < n; i++) {
        const iv = o.ivs && o.ivs[i] ? Uint8Array.from(o.ivs[i]) : c.getRandomValues(new Uint8Array(12));
        const ct = new Uint8Array(await c.subtle.encrypt({name: "AES-GCM", iv, additionalData: aadParte(canal, cid, i + 1, n)},
                                                         chave, pedacos[i]));
        const env = new Uint8Array(12 + ct.length);
        env.set(iv); env.set(ct, 12);
        out.push({parte: i + 1, blob: b64u(env)});
      }
    } finally {
      for (const p of pedacos) p.fill(0);
    }
    return out;
  }

  // a volta (a mesma conta do agente): todas as n partes, cada uma com a AAD dela, juntas, cortadas no «bytes» e conferidas
  // pelo sha256 e pelo começo do JPEG; parte que falta, trocada de ordem, de outro cid ou de outro canal não abre
  async function abrirPartes(chave, canal, cid, partes, desc, opcoes) {
    const o = opcoes || {}, c = cifra(o.cr), d = conferirDescritor(desc);
    if (!d) throw new Error("descritor torto");
    const lista = Array.isArray(partes) ? partes.slice() : [];
    if (lista.length !== d.partes) throw new Error("a imagem não chegou inteira");
    lista.sort((a, z) => a.parte - z.parte);
    const junto = new Uint8Array(d.partes * PEDACO);
    for (let i = 0; i < d.partes; i++) {
      const p = lista[i];
      if (!p || p.parte !== i + 1) throw new Error("a imagem não chegou inteira");
      const b = deb64u(p.blob);
      if (b.length !== 12 + PEDACO + 16) throw new Error("parte com tamanho torto");
      const pt = new Uint8Array(await c.subtle.decrypt({name: "AES-GCM", iv: b.subarray(0, 12),
                                                        additionalData: aadParte(canal, cid, i + 1, d.partes)}, chave, b.subarray(12)));
      junto.set(pt, i * PEDACO);
    }
    const arquivo = junto.slice(0, d.bytes);
    junto.fill(0);
    if (await sha256Hex(arquivo, o.cr) !== d.sha256) throw new Error("a imagem não confere");
    if (!magicoConfere(d.mime, arquivo)) throw new Error("a imagem não confere");
    return arquivo;
  }

  // a imagem pronta para a fala: as partes cifradas e o descritor (o cid entra na AAD de cada parte)
  async function montar(chave, canal, cid, bytes, opcoes) {
    const o = opcoes || {};
    if (!bytes || !bytes.length || bytes.length > MAX_PARTES * PEDACO) throw erro("grande");
    const desc = await descritor(bytes, o.cr);
    const partes = await cifrarPartes(chave, canal, cid, bytes, o);
    return {desc, partes};
  }

  // ---- o JPEG sem metadados ----------------------------------------------------------------------------------------------
  // fica o APP0 (JFIF), o APP2 (a cor) e o APP14 (a transformação de cor); saem o APP1 (EXIF, com a localização, e XMP),
  // os APP3 a APP13 (o APP13 é o IPTC), o APP15 e o comentário (COM). Depois do SOS (o começo da imagem) vai como está.
  const META = m => m === 0xE1 || (m >= 0xE3 && m <= 0xED) || m === 0xEF || m === 0xFE;
  function segmentos(u) {
    if (!(u && u[0] === 0xFF && u[1] === 0xD8)) throw erro("naoAbriu");
    const out = [{ini: 0, fim: 2, marca: 0xD8}];
    let p = 2;
    while (p + 1 < u.length) {
      if (u[p] !== 0xFF) throw erro("naoAbriu");
      const m = u[p + 1];
      if (m === 0xFF) { p++; continue; }                                   // enchimento entre os segmentos
      if (m === 0xDA || m === 0xD9) { out.push({ini: p, fim: u.length, marca: m}); return out; }
      if ((m >= 0xD0 && m <= 0xD7) || m === 0x01) { out.push({ini: p, fim: p + 2, marca: m}); p += 2; continue; }
      if (p + 3 >= u.length) throw erro("naoAbriu");
      const tam = (u[p + 2] << 8) | u[p + 3];
      if (tam < 2 || p + 2 + tam > u.length) throw erro("naoAbriu");
      out.push({ini: p, fim: p + 2 + tam, marca: m});
      p += 2 + tam;
    }
    throw erro("naoAbriu");
  }
  function temMetadados(bytes) {
    try { return segmentos(bytes).some(s => META(s.marca)); } catch (e) { return true; }
  }
  function limparJpeg(bytes) {
    const fica = segmentos(bytes).filter(s => !META(s.marca));
    const total = fica.reduce((n, s) => n + (s.fim - s.ini), 0);
    if (total === bytes.length) return bytes;
    const out = new Uint8Array(total);
    let p = 0;
    for (const s of fica) { out.set(bytes.subarray(s.ini, s.fim), p); p += s.fim - s.ini; }
    return out;
  }

  // ---- a redução no aparelho (o canvas fora do documento, zerado depois) -------------------------------------------------
  function ladoReduzido(w, h, lado) {
    const k = Math.min(1, lado / Math.max(w || 1, h || 1));
    return {w: Math.max(1, Math.round((w || 1) * k)), h: Math.max(1, Math.round((h || 1) * k))};
  }
  function urls(o) { return (o && o.URL) || raiz.URL; }

  // a imagem do arquivo escolhido (o navegador já a põe de pé pela orientação do EXIF); o URL some assim que ela carrega
  function carregar(arquivo, o) {
    const d = (o && o.doc) || raiz.document, U = urls(o);
    return new Promise((ok, falha) => {
      let url = "";
      try { url = U.createObjectURL(arquivo); } catch (e) { falha(erro("naoAbriu")); return; }
      const img = o && o.Image ? new o.Image() : d.createElement("img");
      const soltar = () => { if (url) { try { U.revokeObjectURL(url); } catch (e) { /* já saiu */ } url = ""; } };
      img.onload = () => { soltar(); ok(img); };
      img.onerror = () => { soltar(); falha(erro("naoAbriu")); };
      img.src = url;
    });
  }
  function desenhar(img, w0, h0, lado, q, o) {
    const d = (o && o.doc) || raiz.document, {w, h} = ladoReduzido(w0, h0, lado);
    return new Promise(ok => {
      const tela = d.createElement("canvas");
      const fim = b => { tela.width = 0; tela.height = 0; ok(b && b.size ? {blob: b, w, h} : null); };
      try {
        tela.width = w; tela.height = h;
        const g = tela.getContext("2d");
        g.fillStyle = "#fff"; g.fillRect(0, 0, w, h);                       // o fundo transparente do print vira branco
        g.drawImage(img, 0, 0, w, h);
        tela.toBlob(fim, MIME, q);
      } catch (e) { fim(null); }
    });
  }
  function bytesDe(blob) {
    if (blob && typeof blob.arrayBuffer === "function") return blob.arrayBuffer().then(b => new Uint8Array(b));
    return new Promise((ok, falha) => {
      const r = new raiz.FileReader();
      r.onload = () => ok(new Uint8Array(r.result));
      r.onerror = () => falha(erro("naoAbriu"));
      r.readAsArrayBuffer(blob);
    });
  }

  // o JPEG reduzido e limpo: {bytes, w, h}
  async function reduzir(arquivo, op) {
    const o = op || {};
    const img = await carregar(arquivo, o);
    const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
    if (!w0 || !h0) throw erro("naoAbriu");
    let melhor = null;
    for (const [lado, q] of PASSOS) {
      const r = await desenhar(img, w0, h0, lado, q, o);
      if (r && (!melhor || r.blob.size < melhor.blob.size)) melhor = r;
      if (melhor && melhor.blob.size <= ALVO) break;
    }
    try { img.src = ""; } catch (e) { /* já saiu */ }
    if (!melhor) throw erro("naoAbriu");
    const cru = await bytesDe(melhor.blob);
    if (!(cru[0] === 0xFF && cru[1] === 0xD8 && cru[2] === 0xFF)) throw erro("naoAbriu");
    const bytes = limparJpeg(cru);
    if (bytes.length > MAX_PARTES * PEDACO) throw erro("grande");
    return {bytes, w: melhor.w, h: melhor.h};
  }

  // a miniatura (a caixa e o balão): um <img> só na memória; o URL é revogado assim que ele carrega (ou falha), e o soltar()
  // revoga o que ainda não carregou (tirou da caixa, desconectou, a página saiu)
  function miniatura(bytes, op) {
    const o = op || {}, d = o.doc || raiz.document, U = urls(o);
    const B = o.Blob || raiz.Blob;
    let url = U.createObjectURL(new B([bytes], {type: MIME}));
    const soltar = () => { if (url) { try { U.revokeObjectURL(url); } catch (e) { /* já saiu */ } url = ""; } };
    const img = d.createElement("img");
    img.alt = TEXTOS.balao;
    img.decoding = "async";
    img.draggable = false;
    img.onload = soltar;
    img.onerror = soltar;
    img.src = url;
    return {el: img, soltar};
  }

  // a foto escolhida, colada ou da câmera, pronta para a caixa: {bytes, w, h, mini, soltar}
  async function preparar(arquivo, op) {
    const tipo = String((arquivo && arquivo.type) || "");
    if (!arquivo || (tipo && !/^image\//.test(tipo))) throw erro("naoAbriu");
    const r = await reduzir(arquivo, op);
    const m = miniatura(r.bytes, op);
    return {bytes: r.bytes, w: r.w, h: r.h, mini: m.el, soltar: m.soltar};
  }

  // ---- o banco: o pes_anexar de cada parte que falta, em ordem ------------------------------------------------------------
  // as recusas do pes_anexar (o banco-celular-3-pessoal-anexos.sql) em erros com frase fixa própria (o B5 do cético): o teto
  // global e o do canal viram o semEspaco (a mesma frase e o «Tentar de novo» com o mesmo cid), o PC sem batida vira o
  // semSinal (o «Tentar de novo» com o mesmo cid; a imagem sobe sozinha quando o PC dá sinal), a fala já fechada pelo PC
  // vira o fechada («Mandar de novo», com cid novo: esse cid não aceita mais parte). A rede caída segue com o .rede; o resto
  // vai como veio (a tela mostra «o banco recusou a mensagem», nunca a frase do banco)
  const RECUSAS = [
    [/sem espa[çc]o/i, "semEspaco"],
    [/fila de imagens cheia/i, "semEspaco"],
    [/nenhum PC .*deu sinal/i, "semSinal"],
    [/fala j[áa] foi fechada/i, "fechada"],
  ];
  function classificar(e) {
    if (e && e.rede) return e;
    const msg = String((e && e.message) || "");
    for (const [re, chave] of RECUSAS) if (re.test(msg)) return erro(chave);
    return e || new Error("o banco recusou");
  }
  async function subir(rpc, canal, cid, partes, feitas, aoAndar) {
    const n = partes.length;
    for (const p of partes) {
      if (feitas && feitas.has(p.parte)) continue;
      if (typeof aoAndar === "function") { try { aoAndar(p.parte, n); } catch (e) { /* a tela não derruba */ } }
      try { await rpc("pes_anexar", {canal, cid, parte: p.parte, blob: p.blob}); } catch (e) { throw classificar(e); }
      if (feitas) feitas.add(p.parte);
    }
  }

  // ---- de onde vem a imagem ----------------------------------------------------------------------------------------------
  const ehImagem = t => /^image\//.test(String(t || ""));
  // a galeria ou a câmera: o campo de arquivo nasce no toque e sai logo depois da escolha (uma imagem por fala)
  let campo = null;
  function tirarCampo(c) {
    if (c && c.parentNode) c.parentNode.removeChild(c);
    if (campo === c) campo = null;
  }
  function escolher(doc, aoEscolher) {
    const d = doc || raiz.document;
    tirarCampo(campo);
    const c = d.createElement("input");
    c.type = "file";
    c.accept = "image/*";
    c.hidden = true;
    c.tabIndex = -1;
    c.setAttribute("aria-hidden", "true");
    campo = c;
    c.addEventListener("change", () => {
      const f = c.files && c.files.length ? c.files[0] : null;
      try { c.value = ""; } catch (e) { /* já saiu */ }
      tirarCampo(c);
      if (f && typeof aoEscolher === "function") aoEscolher(f);
    });
    c.addEventListener("cancel", () => tirarCampo(c));
    (d.body || d.documentElement).appendChild(c);
    c.click();
    return c;
  }
  function podeColar() {
    const n = raiz.navigator;
    return !!(n && n.clipboard && typeof n.clipboard.read === "function");
  }
  // a imagem copiada (o «Colar imagem» da folha): o read ainda no toque, sem await antes (o Safari exige o gesto); null sem
  // imagem copiada
  function colar() {
    let leitura;
    try { leitura = raiz.navigator.clipboard.read(); } catch (e) { leitura = Promise.reject(e); }
    return Promise.resolve(leitura).then(async itens => {
      for (const it of Array.from(itens || [])) {
        const t = Array.from((it && it.types) || []).find(ehImagem);
        if (t) return it.getType(t);
      }
      return null;
    }, e => { throw erro(e && e.name === "NotAllowedError" ? "colarNegado" : "naoLeu"); });
  }
  // a imagem colada na caixa (o evento paste): a 1ª image/*, ou null (o texto cola normal)
  function daColagem(ev) {
    const dados = ev && ev.clipboardData;
    if (!dados) return null;
    const arquivos = Array.from(dados.files || []).filter(f => f && ehImagem(f.type));
    if (arquivos.length) return arquivos[0];
    const it = Array.from(dados.items || []).find(x => x && x.kind === "file" && ehImagem(x.type));
    return it ? it.getAsFile() : null;
  }

  const api = {PEDACO, MAX_PARTES, MAX_ANEXOS, LADO, QUALIDADE, ALVO, MIME, MIMES, PASSOS, TEXTOS, erro, b64u, deb64u, textoAad,
               aadParte, nPartes, partir, sha256Hex, descritor, conferirDescritor, conferirAnexos, magicoConfere,
               cifrarPartes, abrirPartes, montar, segmentos,
               temMetadados, limparJpeg, ladoReduzido, carregar, reduzir, miniatura, preparar, classificar, subir, escolher,
               podeColar, colar, daColagem};
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (raiz && typeof raiz === "object") raiz.PessoalAnexo = api;
})(typeof window !== "undefined" ? window : globalThis);
