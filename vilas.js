"use strict";
// Os nomes de tela dos dois PCs do Arthur (09/12, pedido dele às 11h26: «Quando a gente estiver se referindo a esse
// computador, a gente vai se referir a Konoha, e ao outro como a Sunagakure»). O WIN-EAD6OD66GE7 é Konoha
// (Konohagakure, a Vila Oculta da Folha); o SEAZONE192, o notebook, é Suna (Sunagakure, a Vila Oculta da Areia).
// Só o texto que ele VÊ: o hostname, as chaves e as rotas continuam com o nome de verdade. O mapa é único: o vilas.py e o
// celular/web/vilas.js seguem os mesmos casos (vilas-casos.json). Parte pura: roda no node (test_vilas.py).
// 15/12 (pedido do Arthur às 09h36: «aqui aparecesse a VPS também… colocar o nome de uma vila pra ela»): a VPS
// (vps-arthursergio) é Kumo (Kumogakure, a Vila Oculta da Nuvem), a vila do Raikage (web/kages.js, docs/KAGES.md).
(() => {
const VILAS = {konoha: {curto: "Konoha", longo: "Konohagakure", apelido: "Vila Oculta da Folha"},
  suna: {curto: "Suna", longo: "Sunagakure", apelido: "Vila Oculta da Areia"},
  kumo: {curto: "Kumo", longo: "Kumogakure", apelido: "Vila Oculta da Nuvem"}};
const ROTULO_DO_CARTAO = "vila";
const KONOHA = /^win(?:$|[-_ ])/i, SUNA = /seazone\s*192|notebook/i, KUMO = /^vps(?:$|[-_ ])/i;
const limpo = pc => String(pc ?? "").trim();
function vila(pc) {
  const t = limpo(pc);
  if (!t) return "";
  if (KONOHA.test(t)) return "konoha";
  if (SUNA.test(t)) return "suna";
  if (KUMO.test(t)) return "kumo";
  return "";
}
const curto = pc => { const v = vila(pc); return v ? VILAS[v].curto : limpo(pc); };
const longo = pc => { const v = vila(pc); return v ? `${VILAS[v].longo} (${VILAS[v].apelido})` : limpo(pc); };
const API = {VILAS, ROTULO_DO_CARTAO, vila, curto, longo};
if (typeof module !== "undefined" && module.exports) module.exports = API;
if (typeof window !== "undefined") window.KonohaVilas = API;
})();
