/* § ACERVO — pilha estilo MTG Arena (lado direito).
   Não duplica regra: lê G.pendentes (triggers aguardando alvo),
   G.escolhaPendente (topo/busca) e a janela de resposta do combate.
   Hover/foco num objeto acende a fonte e os alvos legais e desenha
   seta até eles. Passar/resolver delega ao botão principal da UI,
   que já sabe passar prioridade, resolver dano e seguir o fluxo IA. */
(function () {
"use strict";
const slug = n => String(n || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c =>
  ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const imgCarta = nome => nome ? `img/cartas/${slug(nome)}.jpg` : "img/verso.jpg";

const raiz = document.createElement("section");
raiz.id = "pilha-arena";
raiz.setAttribute("aria-label", "Pilha de triggers e respostas");
raiz.setAttribute("aria-live", "polite");
const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
svg.id = "pilha-setas"; svg.setAttribute("aria-hidden", "true");
svg.innerHTML = `<defs><marker id="pilha-ah" viewBox="0 0 10 10" refX="8" refY="5"
  markerWidth="7" markerHeight="7" orient="auto-start-reverse">
  <path d="M0 0L10 5L0 10z" fill="#38b6d3"/></marker></defs>`;
document.body.append(svg, raiz);

let assinatura = "", hoverId = null;

function nomeAlvo(jogo, opcao) {
  if (opcao === "memoria-ia") return "Memória da oponente";
  if (opcao === "memoria-voce") return "Tua Memória";
  for (const j of Object.values(jogo.estado.jogadores)) {
    const p = j.campo.find(x => x.uid === opcao);
    if (p) return p.nome;
  }
  return "alvo";
}
function objetos(jogo) {
  const G = jogo.estado, lista = [];
  /* topo da pilha visual = próximo a resolver: pendentes em ordem */
  for (const p of G.pendentes || []) lista.push({
    id: "pend-" + p.id, jogador: p.jogador, nome: p.nome,
    tipo: p.quando === "entrada" ? "Trigger de entrada"
      : p.quando ? "Trigger" : "Efeito aguardando alvo",
    texto: p.texto || p.rotulo || "", fonteUid: p.fonteUid,
    alvos: p.opcoes || [], pendente: p,
  });
  if (G.escolhaPendente) lista.push({
    id: "esc-" + G.escolhaPendente.id, jogador: G.escolhaPendente.jogador,
    nome: G.escolhaPendente.fonteNome || G.escolhaPendente.titulo,
    tipo: "Escolha pendente", texto: G.escolhaPendente.titulo || "",
    fonteUid: null, alvos: [],
  });
  if (G.fase === "resposta") {
    const dano = (G.atacantes || []).length;
    lista.push({
      id: "combate", jogador: G.atual, nome: "Dano de combate",
      tipo: G.prioridade === "voce" ? "Tua prioridade" : "Prioridade da oponente",
      texto: dano ? `${dano} atacante(s) aguardando resolução. Responde ou passa.`
        : "Janela de resposta aberta. Responde ou passa.",
      fonteUid: (G.atacantes || [])[0] ?? null,
      alvos: G.atacantes || [], combate: true,
    });
  }
  return lista;
}
function limparHover() {
  hoverId = null;
  document.querySelectorAll(".pilha-fonte,.pilha-alvo-hover")
    .forEach(el => el.classList.remove("pilha-fonte", "pilha-alvo-hover"));
  svg.querySelectorAll("path").forEach(p => p.remove());
}
function seta(de, para) {
  const a = de.getBoundingClientRect(), b = para.getBoundingClientRect();
  const x1 = a.left, y1 = a.top + a.height / 2;
  const x2 = b.left + b.width / 2, y2 = b.top + b.height / 2;
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", `M${x1} ${y1} Q${(x1 + x2) / 2} ${Math.min(y1, y2) - 46} ${x2} ${y2}`);
  path.setAttribute("fill", "none"); path.setAttribute("stroke", "#38b6d3");
  path.setAttribute("stroke-width", "4"); path.setAttribute("stroke-dasharray", "9 6");
  path.setAttribute("marker-end", "url(#pilha-ah)");
  path.setAttribute("style", "filter:drop-shadow(0 2px 5px #000)");
  svg.appendChild(path);
}
function destacar(item, el) {
  limparHover(); hoverId = item.id;
  if (item.fonteUid != null) {
    const fonte = document.querySelector(`.unit[data-uid="${item.fonteUid}"]`);
    if (fonte) { fonte.classList.add("pilha-fonte"); seta(el, fonte); }
  }
  for (const opcao of item.alvos || []) {
    const alvo = opcao === "memoria-ia" ? document.querySelector("#life-foe")
      : opcao === "memoria-voce" ? document.querySelector("#life-me")
      : document.querySelector(`.unit[data-uid="${opcao}"]`);
    if (alvo) { alvo.classList.add("pilha-alvo-hover"); seta(el, alvo); }
  }
}
function pintar() {
  const ui = window.AcervoUIV2, jogo = ui && ui.jogo;
  const select = document.querySelector("#select-screen.open");
  if (!jogo || select) {
    if (assinatura !== "fechada") { assinatura = "fechada"; raiz.className = ""; raiz.innerHTML = ""; limparHover(); }
    return;
  }
  const G = jogo.estado, lista = objetos(jogo);
  const podePassar = G.fase === "resposta" && G.prioridade === "voce" && !ui.ocupado;
  const sig = JSON.stringify([lista.map(o => [o.id, o.jogador, o.alvos]),
    G.fase, G.prioridade, ui.ocupado, ui.modo]);
  if (sig === assinatura) return;
  assinatura = sig;
  if (!lista.length) { raiz.className = ""; raiz.innerHTML = ""; limparHover(); return; }
  raiz.className = "aberta";
  raiz.innerHTML = `<div class="pilha-titulo">PILHA · ${lista.length}</div>` +
    lista.map((o, i) => `
    <button type="button" class="pilha-item ${o.jogador}${i === 0 ? " topo" : ""}"
      data-pilha="${esc(o.id)}" aria-label="${esc(o.tipo)}: ${esc(o.nome)}. Passa o mouse pra ver fonte e alvos.">
      <img src="${o.combate ? "img/verso.jpg" : imgCarta(o.nome)}" alt="">
      <span><span class="pilha-tipo">${o.jogador === "voce" ? "Você" : "Oponente"} · ${esc(o.tipo)}</span>
      <b>${esc(o.nome)}</b><small>${esc(o.texto)}</small>
      ${o.alvos.length ? `<small class="pilha-alvo">◎ ${o.alvos.map(a => esc(nomeAlvo(jogo, a))).join(" · ")}</small>` : ""}
      </span></button>`).join("") +
    `<div class="pilha-acoes">
      ${podePassar ? `<button type="button" id="pilha-passar">Passar / Resolver ▸</button>` : ""}
      ${G.pendente && G.pendente.jogador === "voce"
        ? `<button type="button" id="pilha-cancelar">Cancelar efeito</button>` : ""}
    </div>`;
  raiz.querySelectorAll("[data-pilha]").forEach(el => {
    const item = lista.find(o => o.id === el.dataset.pilha);
    el.addEventListener("mouseenter", () => destacar(item, el));
    el.addEventListener("focus", () => destacar(item, el));
    el.addEventListener("mouseleave", limparHover);
    el.addEventListener("blur", limparHover);
    el.addEventListener("click", () => destacar(item, el));
  });
  const passar = raiz.querySelector("#pilha-passar");
  if (passar) passar.onclick = () => {
    limparHover();
    const principal = document.querySelector("#btn-main");
    if (principal && !principal.disabled) principal.click();
  };
  const cancelar = raiz.querySelector("#pilha-cancelar");
  if (cancelar) cancelar.onclick = () => {
    limparHover();
    if (jogo.resolverPendente(null)) { assinatura = ""; ui.render(); pintar(); }
  };
}
setInterval(() => { pintar();
  /* board pode recriar as unidades: reaplica o hover sem piscar a pilha */
  if (hoverId && !document.querySelector(".pilha-fonte,.pilha-alvo-hover")) {
    const el = raiz.querySelector(`[data-pilha="${hoverId}"]`);
    const ui = window.AcervoUIV2;
    if (el && ui && ui.jogo) {
      const item = objetos(ui.jogo).find(o => o.id === hoverId);
      if (item) destacar(item, el);
    }
  }
}, 180);
addEventListener("resize", limparHover);
document.addEventListener("keydown", e => {
  /* Espaço = passar prioridade, como no Arena, só na janela de resposta
     e fora de campo de texto/botão focado */
  if (e.code !== "Space" || e.repeat) return;
  const tag = document.activeElement && document.activeElement.tagName;
  if (["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(tag)) return;
  const passar = raiz.querySelector("#pilha-passar");
  if (passar) { e.preventDefault(); passar.click(); }
});
window.AcervoPilhaArena = { pintar, get aberta() { return raiz.classList.contains("aberta"); },
  get hoverId() { return hoverId; } };
pintar();
})();
