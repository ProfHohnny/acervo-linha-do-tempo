/* § ACERVO — símbolos das temporalidades (pips circulares estilo mana).
   Glifos próprios, silhueta única por Tempo, legíveis a 16px:
   Pré-História pedra lascada · Antiguidade coluna · Idade Média arco
   ogival · Idade Moderna rosa dos ventos · Contemporânea engrenagem.
   Uso: AcervoSimbolos.pip(tempo) / .chip(tempo) / .legendaHTML() */
(function (g) {
"use strict";
const GLIFOS = {
  "Pré-História": { id: "pre-historia", nome: "pedra lascada",
    svg: '<path d="M32 5 49 33 40 59H24L15 33Z"/><path class="faceta" d="M32 5 49 33 32 40Z"/>' },
  "Antiguidade": { id: "antiguidade", nome: "coluna",
    svg: '<path d="M32 6 57 21H7Z"/><rect x="11" y="25" width="42" height="5"/><rect x="15" y="34" width="6" height="17"/><rect x="29" y="34" width="6" height="17"/><rect x="43" y="34" width="6" height="17"/><rect x="10" y="54" width="44" height="5"/>' },
  "Idade Média": { id: "idade-media", nome: "arco ogival",
    svg: '<path d="M17 59V31Q17 16 32 5Q47 16 47 31V59h-9V32q0-9-6-14-6 5-6 14v27Z"/>' },
  "Idade Moderna": { id: "idade-moderna", nome: "rosa dos ventos",
    svg: '<path d="M32 4l6 22 22 6-22 6-6 22-6-22-22-6 22-6Z"/><circle class="centro" cx="32" cy="32" r="5"/>' },
  "Idade Contemporânea": { id: "idade-contemporanea", nome: "engrenagem",
    svg: '<path d="M27 5h10l2 9 8-4 7 7-4 8 9 2v10l-9 2 4 8-7 7-8-4-2 9H27l-2-9-8 4-7-7 4-8-9-2V27l9-2-4-8 7-7 8 4Z"/><circle class="centro" cx="32" cy="32" r="9"/>' },
  "Neutra": { id: "neutra", nome: "selo §",
    svg: '<text x="32" y="45" text-anchor="middle" font-size="38" font-weight="bold" font-family="Georgia,serif">§</text>' }
};
function pip(tempo, cls) {
  const gl = GLIFOS[tempo] || GLIFOS.Neutra;
  return `<span class="tempo-pip tempo-${gl.id}${cls ? " " + cls : ""}" role="img" ` +
    `aria-label="Evidência de ${tempo}" title="${tempo} — ${gl.nome}">` +
    `<svg viewBox="0 0 64 64" aria-hidden="true">${gl.svg}</svg></span>`;
}
function chip(tempo) {
  return `<span class="tempo-chip tempo-chip-${(GLIFOS[tempo] || GLIFOS.Neutra).id}">` +
    `${pip(tempo, "pip-chip")}<span>${tempo}</span></span>`;
}
function legendaHTML() {
  const itens = Object.keys(GLIFOS).filter(t => t !== "Neutra").map(t =>
    `<span class="tempo-legenda-item">${pip(t, "pip-legenda")}` +
    `<span><b>${t}</b><small>${GLIFOS[t].nome} · reciclar Fonte = 1 Evidência deste Tempo</small></span></span>`).join("");
  return `<div class="tempo-legenda" aria-label="Legenda dos símbolos das temporalidades">${itens}` +
    `<span class="tempo-legenda-item"><span class="tempo-pip tempo-energia pip-legenda" role="img" aria-label="Energia genérica">3</span>` +
    `<span><b>Energia</b><small>número cinza · virar Fonte</small></span></span></div>`;
}
g.AcervoSimbolos = { GLIFOS, pip, chip, legendaHTML };
})(window);
