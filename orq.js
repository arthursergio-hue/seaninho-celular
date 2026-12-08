"use strict";
// A Orquestradora no celular (04/12/2026, pedido do Arthur: "Quero que vire a orquestradora. Mude o ocio e para aquele
// japonês que você usou no PC ou o ninja"). Aqui ficam o nome do app e o personagem do repouso: onde a página mostrava o
// "◌ Ociosa" de uma sessão parada, aparece o rosto do Hokage da Orquestradora do PC (o mesmo avatar do konoha-local, anime
// simples, nada de pixel art), discreto e respirando de leve, com um pisca de tempos em tempos. Só monta HTML; o CSS está na
// página (index.html) e respeita "Reduzir movimento". Referência do passo: o idle de personagem de visual novel / app de
// anime (respiração lenta, pisca raro), e não uma animação inventada.
(function (raiz) {
const NOME = "Orquestradora";
const ROSTO = {p: "orq/hokage-rosto-96.png", g: "orq/hokage-rosto-192.png"};
const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// Os estados que são "repouso": a sessão aberta que não trabalha nem espera você (ociosa há pouco, ou parada há mais de 1 h)
const REPOUSO = ["ociosa", "parada"];
const emRepouso = estado => REPOUSO.includes(estado);
// O personagem. opcoes: {tam: "p"|"g" (o arquivo), classe: classe extra, rotulo: o texto de acessibilidade}.
// role="img" + aria-label: o leitor de tela diz "Ociosa" sem o texto estar em destaque na tela.
function ocio({tam = "p", classe = "", rotulo = "Ociosa"} = {}) {
  return `<span class="orq-ocio${classe ? " " + esc(classe) : ""}" role="img" aria-label="${esc(rotulo)}">`
    + `<img src="${ROSTO[tam] || ROSTO.p}" alt="" width="96" height="96" decoding="async" draggable="false">`
    + `<i class="orq-olho e"></i><i class="orq-olho d"></i></span>`;
}
const Orq = {NOME, ROSTO, REPOUSO, emRepouso, ocio};
if (typeof module !== "undefined" && module.exports) module.exports = Orq;
else raiz.Orq = Orq;
})(typeof window !== "undefined" ? window : globalThis);
