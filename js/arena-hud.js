/* § ACERVO — HUD estilo MTG Arena: fases + prioridade + full control.
   - Botão de decisão continua sendo o #btn-main, grande, no trilho
     direito; o HUD entra logo acima dele dentro da .cta.
   - Stops: clicar numa fase marca ✋ — o auto-pass nunca pula aquela
     fase e o HUD pisca quando ela chega no turno da oponente.
   - Full Control (botão ou tecla Ctrl): desliga o auto-pass; o jogo
     espera tua decisão em toda janela, igual ao Arena.
   - Auto-pass: na janela de resposta, sem nenhuma jogada legal
     (Intervenção, habilidade, Tese ou outlet), passa sozinho depois
     de uma contagem visível — cancelar é ligar o Full Control ou
     marcar stop em RESPOSTA.
   - Rope: corda visual queimando enquanto a decisão é tua. Acabou,
     ela reacende: aqui não pune, não passa o turno, não perde nada.
   Enter/Espaço confirma o botão de decisão (fora de campos de texto). */
(function () {
"use strict";
const $ = s => document.querySelector(s);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const FASES = [
  ["principal", "PRINC.", "principal"],
  ["atacantes", "⚔ ATQ", "atacantes"],
  ["bloqueadores", "🛡 BLQ", "bloqueadores"],
  ["resposta", "RESP.", "resposta"],
  ["principal2", "PRINC.2", "principal 2"],
];
const ROPE_MS = 30000, AUTO_MS = 1100;
let fullControl = false;
const stops = new Set(JSON.parse(localStorage.getItem("acervo-stops") || "[]"));
let autoTimer = null, autoChave = "", ropeInicio = 0, ropeChave = "", faseVista = "";

const cta = $(".cta"), btnMain = $("#btn-main");
if (!cta || !btnMain) return;
const hud = document.createElement("div");
hud.className = "arena-hud"; hud.id = "arena-hud";
hud.setAttribute("aria-label", "Fases, prioridade e controle");
hud.innerHTML = `
  <div class="ah-prio"><span class="ah-orb"></span><span id="ah-prio-txt">Prioridade</span></div>
  <div class="ah-fases" role="group" aria-label="Fases — clica pra marcar stop">
    ${FASES.map(([id, rot]) =>
      `<button class="ah-fase" data-fase="${id}" title="Stop em ${rot}: o auto-pass não pula esta fase">${rot}<small>stop</small></button>`).join("")}
  </div>
  <div class="ah-linha">
    <button class="ah-full" id="ah-full" aria-pressed="false"
      title="Full Control: o jogo espera tua decisão em toda janela (tecla Ctrl)">FULL CONTROL</button>
    <span class="ah-auto" id="ah-auto"></span>
  </div>
  <div class="ah-rope" id="ah-rope"><i></i></div>
  <div class="ah-rope-txt">corda só visual — sem punição, pensa no teu ritmo</div>`;
cta.insertBefore(hud, btnMain);

const elPrio = $("#ah-prio-txt"), elAuto = $("#ah-auto"),
  elFull = $("#ah-full"), elRope = $("#ah-rope"), elRopeBar = elRope.firstElementChild;
const botoesFase = [...hud.querySelectorAll(".ah-fase")];
botoesFase.forEach(b => b.onclick = () => {
  const f = b.dataset.fase;
  stops.has(f) ? stops.delete(f) : stops.add(f);
  localStorage.setItem("acervo-stops", JSON.stringify([...stops]));
  sincronizar(true);
});
function definirFull(v) {
  fullControl = !!v;
  elFull.setAttribute("aria-pressed", String(fullControl));
  cancelarAuto();
  sincronizar(true);
}
elFull.onclick = () => definirFull(!fullControl);
document.addEventListener("keydown", e => {
  if (e.key === "Control" && !e.repeat) definirFull(!fullControl);
  if ((e.key === "Enter" || e.key === " ") &&
      !/INPUT|TEXTAREA|SELECT|BUTTON/.test(document.activeElement?.tagName || "") &&
      !btnMain.disabled && !$("#select-screen").classList.contains("open")) {
    e.preventDefault(); btnMain.click();
  }
});

function estado() {
  const ui = window.AcervoUIV2, jogo = ui && ui.jogo;
  if (!jogo || !jogo.estado) return null;
  return { jogo, G: jogo.estado, modo: ui.modo, ocupado: ui.ocupado };
}
function faseAtual(e) {
  if (e.modo === "atacar") return "atacantes";
  if (e.modo === "bloquear" || e.G.fase === "bloqueadores") return "bloqueadores";
  if (e.G.fase === "resposta" || e.modo === "dano") return "resposta";
  if (e.G.fase === "principal2") return "principal2";
  return "principal";
}
function temJogadaResposta(e) {
  const a = e.jogo.acoesLegais("voce");
  return a.cartasJogaveis.length > 0 || a.habilidade || a.tese ||
    (a.outlets || []).length > 0;
}
function cancelarAuto() {
  if (autoTimer) clearTimeout(autoTimer);
  autoTimer = null; autoChave = "";
}
function sincronizar(forcar) {
  const e = estado();
  const selectAberta = $("#select-screen")?.classList.contains("open");
  hud.style.display = (!e || selectAberta || e.modo === "inicio") ? "none" : "";
  if (!e) return;
  const G = e.G, fase = faseAtual(e);
  const minhaPrioridade = !G.fim && !e.ocupado &&
    ((G.fase === "resposta" && G.prioridade === "voce") ||
     (G.atual === "voce" && ["principal", "principal2"].includes(G.fase)) ||
     e.modo === "atacar" || e.modo === "bloquear" || !!G.pendente || !!G.escolhaPendente);
  hud.classList.toggle("meu", minhaPrioridade);
  hud.classList.toggle("dela", !minhaPrioridade && !G.fim);
  elPrio.textContent = G.fim ? "Fim de jogo"
    : minhaPrioridade ? "Prioridade: você"
    : "Prioridade: oponente";
  const ordem = FASES.map(f => f[0]);
  botoesFase.forEach(b => {
    b.classList.toggle("on", b.dataset.fase === fase);
    b.classList.toggle("done", ordem.indexOf(b.dataset.fase) < ordem.indexOf(fase));
    b.classList.toggle("stop", stops.has(b.dataset.fase));
    b.setAttribute("aria-pressed", String(stops.has(b.dataset.fase)));
  });
  if (fase !== faseVista) {
    faseVista = fase;
    if (G.atual === "ia" && stops.has(fase) && !reduced)
      hud.animate([{ filter: "brightness(1.9)" }, { filter: "brightness(1)" }],
        { duration: 700, iterations: 2 });
  }
  /* auto-pass da janela de resposta sem jogada legal */
  const podeAuto = !fullControl && !stops.has("resposta") && !e.ocupado &&
    G.fase === "resposta" && G.prioridade === "voce" && !G.fim &&
    !G.pendente && !G.escolhaPendente && !temJogadaResposta(e);
  if (podeAuto) {
    const chave = `${G.turno}|${G.atual}|${G.atacantes.join(",")}`;
    if (chave !== autoChave) {
      cancelarAuto(); autoChave = chave;
      elAuto.textContent = "Sem resposta legal — auto-pass…";
      autoTimer = setTimeout(() => {
        autoTimer = null;
        const e2 = estado();
        if (e2 && !fullControl && e2.G.fase === "resposta" &&
            e2.G.prioridade === "voce" && !temJogadaResposta(e2)) btnMain.click();
      }, AUTO_MS);
    }
  } else {
    if (autoTimer) cancelarAuto();
    elAuto.textContent = fullControl ? "Full Control: nada passa sozinho"
      : stops.has("resposta") ? "Stop em RESPOSTA ativo"
      : G.fase === "resposta" && G.prioridade === "voce" ? "Tu tens resposta — decide aí"
      : "Auto-pass ligado";
  }
  /* rope visual: só enquanto a decisão é tua; reacende sem punir */
  const decisaoMinha = minhaPrioridade && !btnMain.disabled;
  const chaveRope = decisaoMinha ? `${G.turno}|${fase}|${btnMain.textContent}` : "";
  if (chaveRope !== ropeChave) { ropeChave = chaveRope; ropeInicio = performance.now(); }
  if (!decisaoMinha || reduced) {
    elRopeBar.style.width = decisaoMinha ? "100%" : "0%";
    elRope.classList.remove("queimando");
  } else {
    const frac = 1 - ((performance.now() - ropeInicio) % ROPE_MS) / ROPE_MS;
    elRopeBar.style.width = (frac * 100).toFixed(1) + "%";
    elRope.classList.toggle("queimando", frac < 0.25);
  }
}
setInterval(() => sincronizar(false), 200);
sincronizar(true);
window.AcervoArenaHUD = {
  get fullControl() { return fullControl; },
  definirFull, stops,
  alternarStop(f) { stops.has(f) ? stops.delete(f) : stops.add(f); sincronizar(true); },
  sincronizar,
};
})();
