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
// personagens 08/12 (docs/PERSONAGENS.md do konoha-local, §6): o Hokage passa a ser o Naruto Hokage; o rosto de antes (ROSTO)
// fica como a reserva (o data-reserva que o Personagens.ligar põe no lugar quando o arquivo novo ainda não chegou)
const NARUTO = {p: "orq/naruto-hokage-96.png", g: "orq/naruto-hokage-192.png"};
// 09/12: a central de Suna (o notebook) é o Kazekage (o Personagens.KAZEKAGE), com a mesma reserva
const KAZEKAGE = {p: "orq/kazekage-96.png", g: "orq/kazekage-192.png"};
const esc =v => String(v == null ? "" : v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// Os estados que são "repouso": a sessão aberta que não trabalha nem espera você (ociosa há pouco, ou parada há mais de 1 h)
const REPOUSO = ["ociosa", "parada"];
const emRepouso = estado => REPOUSO.includes(estado);
// O personagem. opcoes: {tam: "p"|"g" (o arquivo), classe: classe extra, rotulo: o texto de acessibilidade, central: o
// repouso é o da central (o Hokage)}. role="img" + aria-label: o leitor de tela diz "Ociosa" sem o texto estar em destaque.
// O cético de 08/12: o ocio é o sinal de repouso de QUALQUER sessão (a legenda da galeria, o chip do topo, o ladrilho do
// Mosaico), e o Naruto é só da central (PERSONAGENS.md §1). Por isso o Naruto Hokage (com o rosto de antes como reserva)
// só com central: true (a central em repouso, o "Hokage em repouso" do Chat e do Andamento); nas outras, o mascote de
// antes da Orquestradora, como era. 09/12: central: "kazekage" é a central de Suna (o notebook), com o Kazekage.
function ocio({tam = "p", classe = "", rotulo = "Ocioso", central = false} = {}) {
  const f = central === "kazekage" ? KAZEKAGE : central ? NARUTO : null;
  const img = f ? `src="${f[tam] || f.p}" data-reserva="${ROSTO[tam] || ROSTO.p}"` : `src="${ROSTO[tam] || ROSTO.p}"`;
  return `<span class="orq-ocio${classe ? " " + esc(classe) : ""}" role="img" aria-label="${esc(rotulo)}">`
    + `<img ${img} alt="" width="96" height="96" decoding="async" draggable="false">`
    + `<i class="orq-olho e"></i><i class="orq-olho d"></i></span>`;
}
const Orq = {NOME, ROSTO, NARUTO, KAZEKAGE, REPOUSO, emRepouso, ocio};
if (typeof module !== "undefined" && module.exports) module.exports = Orq;
else raiz.Orq = Orq;
})(typeof window !== "undefined" ? window : globalThis);
