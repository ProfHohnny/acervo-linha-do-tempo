/* § ACERVO v2 — arrastar e soltar (mouse + touch via Pointer Events).
   1) Segurar carta da mão e arrastar pra mesa (#zone-mine) joga a carta
      na posição solta; soltar fora / Esc cancela e a carta volta voando.
   2) Arrastar criatura própria reorganiza o board (ordem persiste no
      estado do motor, então render() não desfaz). Alt+←/→ também move.
   Clique simples continua valendo (inspetor / atacar / bloquear):
   o arrasto só começa depois de um limiar de movimento. */
(function () {
"use strict";
const $ = s => document.querySelector(s);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

const style = document.createElement("style");
style.textContent = `
.hcard,.unit[data-side="voce"]{touch-action:none;-webkit-user-drag:none;user-select:none}
.hcard img,.unit img{-webkit-user-drag:none;pointer-events:none}
body.arrastando{cursor:grabbing}
body.arrastando .inspector{display:none!important}
.drag-ghost{position:fixed;z-index:130;pointer-events:none;border-radius:10px;object-fit:cover;
 box-shadow:0 26px 50px rgba(0,0,0,.85),0 0 0 2px var(--gold2);will-change:transform}
.drag-ghost.invalido{box-shadow:0 26px 50px rgba(0,0,0,.85),0 0 0 3px var(--atk)}
.drag-source{opacity:.28!important}
#zone-mine{transition:box-shadow .2s,background .2s;border-radius:14px}
#zone-mine.drop-ok{box-shadow:inset 0 0 0 3px var(--gold2),inset 0 0 44px rgba(255,217,104,.22);
 background:rgba(255,217,104,.06)}
#zone-mine.drop-no{box-shadow:inset 0 0 0 3px var(--atk),inset 0 0 44px rgba(229,72,77,.18)}
#zone-mine.reordenando{box-shadow:inset 0 0 0 2px rgba(216,178,92,.55)}
.unit.drag-placeholder{opacity:.3;outline:2px dashed var(--gold2);outline-offset:3px;border-radius:10px}
@media(max-width:820px){.drag-ghost{border-radius:8px}}`;
document.head.appendChild(style);

let drag = null; /* {tipo,el,idx,uid,nome,jogavel,startX,startY,rect,ativo,ghost,ordemOriginal,pointerId} */

const ui = () => window.AcervoUIV2;
const prompt = html => { const p = $("#prompt"); if (p) p.innerHTML = html; };

function dentroDaMesa(x, y) {
  const r = $("#zone-mine").getBoundingClientRect();
  /* margem generosa: soltar "na mesa" não exige precisão de pixel */
  return x >= r.left - 24 && x <= r.right + 24 && y >= r.top - 34 && y <= r.bottom + 10;
}
function indiceDeInsercao(x) {
  const units = [...document.querySelectorAll("#zone-mine .unit")];
  let i = 0;
  for (const u of units) {
    const r = u.getBoundingClientRect();
    if (x > r.left + r.width / 2) i++;
  }
  return i;
}
function criarGhost(d) {
  const img = d.el.querySelector("img.card, img");
  const g = document.createElement("img");
  g.className = "drag-ghost"; g.src = img ? img.src : ""; g.alt = "";
  const w = Math.min(d.rect.width, 168), h = w * 1.4;
  Object.assign(g.style, { left: "0", top: "0", width: w + "px", height: h + "px" });
  document.body.appendChild(g);
  d.ghostW = w; d.ghostH = h;
  return g;
}
function moverGhost(d, x, y) {
  const tilt = reduced ? 0 : Math.max(-7, Math.min(7, (x - (d.ultimoX ?? x)) * .55));
  d.ultimoX = x;
  d.ghost.style.transform =
    `translate(${x - d.ghostW / 2}px,${y - d.ghostH / 2}px) rotate(${tilt}deg) scale(1.04)`;
}
function ativar(d, x, y) {
  d.ativo = true;
  $("#inspector")?.classList.remove("open", "preview");
  d.ghost = criarGhost(d);
  document.body.classList.add("arrastando");
  if (d.tipo === "mao") {
    d.el.classList.add("drag-source");
    prompt(d.jogavel
      ? "🖐 Solta na <b>mesa</b> pra jogar · Esc cancela"
      : "🖐 Essa carta <b>não dá pra jogar agora</b> (custo/fase) · solta pra voltar");
  } else {
    d.el.classList.add("drag-placeholder");
    $("#zone-mine").classList.add("reordenando");
    prompt("↔ Arrasta pra <b>reorganizar</b> teu campo · Esc cancela");
  }
  moverGhost(d, x, y);
  if (navigator.vibrate) navigator.vibrate(8);
}
function limpar(d) {
  d.ghost?.remove();
  d.el.classList.remove("drag-source", "drag-placeholder");
  document.body.classList.remove("arrastando");
  const z = $("#zone-mine");
  z.classList.remove("drop-ok", "drop-no", "reordenando");
}
function voltar(d) {
  /* cancelado: fantasma voa de volta pra origem */
  if (!d.ghost || reduced) { limpar(d); return; }
  const g = d.ghost, r = d.el.getBoundingClientRect();
  const anim = g.animate([
    { transform: g.style.transform, opacity: 1 },
    { transform: `translate(${r.left + r.width / 2 - d.ghostW / 2}px,${r.top + r.height / 2 - d.ghostH / 2}px) rotate(0deg) scale(.92)`, opacity: .85 }
  ], { duration: 260, easing: "cubic-bezier(.3,.8,.3,1)" });
  anim.finished.catch(() => {}).then(() => limpar(d));
}
function suprimirClique() {
  const h = e => { e.stopPropagation(); e.preventDefault(); };
  document.addEventListener("click", h, { capture: true, once: true });
  setTimeout(() => document.removeEventListener("click", h, { capture: true }), 350);
}
function cancelar(d) {
  if (d.tipo === "campo" && d.ordemOriginal) {
    /* restaura ordem visual e do estado */
    const z = $("#zone-mine");
    for (const uid of d.ordemOriginal) {
      const el = z.querySelector(`.unit[data-uid="${uid}"]`);
      if (el) z.appendChild(el);
    }
    aplicarOrdem(d.ordemOriginal);
  }
  voltar(d);
  prompt("Arrasto cancelado.");
}
function aplicarOrdem(uids) {
  const campo = ui().jogo.estado.jogadores.voce.campo;
  campo.sort((a, b) => uids.indexOf(a.uid) - uids.indexOf(b.uid));
}
async function soltarNaMesa(d, x, y) {
  const jogo = ui().jogo;
  const pos = indiceDeInsercao(x);
  if (!d.jogavel) {
    prompt("🖐 <b>Não dá pra jogar essa carta agora</b> — confere custo de Fontes e fase.");
    voltar(d); return;
  }
  /* pouso: fantasma encolhe no ponto solto e a carta entra de verdade */
  if (d.ghost && !reduced) {
    const anim = d.ghost.animate([
      { transform: d.ghost.style.transform, opacity: 1 },
      { transform: `translate(${x - d.ghostW / 2}px,${y - d.ghostH / 2}px) rotate(0deg) scale(.78)`, opacity: .25 }
    ], { duration: 200, easing: "ease-in" });
    await anim.finished.catch(() => {});
  }
  const origemEl = d.el, idxDrag = d.idx;
  limpar(d);
  const jogar = alvoUid => {
  const antes = jogo.estado.jogadores.voce.campo.length;
  if (jogo.jogarCarta(idxDrag, "voce", alvoUid)) {
    const campo = jogo.estado.jogadores.voce.campo;
    if (campo.length > antes) { /* permanente: entra onde foi solto */
      const [novo] = campo.splice(campo.length - 1, 1);
      campo.splice(Math.min(pos, campo.length), 0, novo);
    }
    ui().render();
  } else {
    prompt("🖐 O motor recusou a jogada — confere custo e fase.");
    ui().render();
  }
  };
  /* carta com alvo (dano etc.): mira com seta em vez de alvo automático */
  if (!(window.AcervoMiraCarta && window.AcervoMiraCarta(idxDrag, origemEl, jogar))) jogar();
}

document.addEventListener("pointerdown", e => {
  if (e.button !== 0 && e.pointerType === "mouse") return;
  if (!ui() || ui().modo === "inicio") return;
  /* prévia de hover não pode matar o pointerdown: ela é pointer-events:none
     e fecha aqui sem reflow, então o alvo continua sendo a carta/unidade */
  const insp = $("#inspector");
  if (insp?.classList.contains("preview")) insp.classList.remove("open", "preview");
  if (e.target.closest(".transform-btn,button button")) return;
  const hcard = e.target.closest("#hand .hcard");
  const unit = e.target.closest('#zone-mine .unit[data-side="voce"]');
  if (!hcard && !unit) return;
  const el = hcard || unit;
  drag = {
    tipo: hcard ? "mao" : "campo", el, pointerId: e.pointerId,
    startX: e.clientX, startY: e.clientY, rect: el.getBoundingClientRect(),
    ativo: false, ghost: null,
    idx: hcard ? [...document.querySelectorAll("#hand .hcard")].indexOf(hcard) : null,
    uid: unit ? +unit.dataset.uid : null,
    jogavel: hcard ? hcard.classList.contains("playable") : true,
    ordemOriginal: unit
      ? [...document.querySelectorAll("#zone-mine .unit")].map(u => +u.dataset.uid) : null,
  };
}, { passive: true });

document.addEventListener("pointermove", e => {
  if (!drag || e.pointerId !== drag.pointerId) return;
  const dx = e.clientX - drag.startX, dy = e.clientY - drag.startY;
  if (!drag.ativo) {
    const limiar = e.pointerType === "touch" ? 11 : 8;
    if (Math.hypot(dx, dy) < limiar) return;
    ativar(drag, e.clientX, e.clientY);
  }
  e.preventDefault();
  moverGhost(drag, e.clientX, e.clientY);
  const z = $("#zone-mine");
  if (drag.tipo === "mao") {
    const dentro = dentroDaMesa(e.clientX, e.clientY);
    z.classList.toggle("drop-ok", dentro && drag.jogavel);
    z.classList.toggle("drop-no", dentro && !drag.jogavel);
    drag.ghost.classList.toggle("invalido", dentro && !drag.jogavel);
  } else {
    /* reorganiza ao vivo: placeholder anda entre as criaturas */
    const irmaos = [...z.querySelectorAll(".unit")].filter(u => u !== drag.el);
    const alvo = irmaos.find(u => {
      const r = u.getBoundingClientRect();
      return e.clientX < r.left + r.width / 2;
    });
    if (alvo) z.insertBefore(drag.el, alvo); else z.appendChild(drag.el);
  }
}, { passive: false });

function terminar(e, cancelado) {
  if (!drag || e.pointerId !== drag.pointerId) return;
  const d = drag; drag = null;
  if (!d.ativo) return; /* foi clique simples: fluxo normal da UI */
  suprimirClique();
  if (cancelado) { cancelar(d); return; }
  if (d.tipo === "mao") {
    if (dentroDaMesa(e.clientX, e.clientY)) soltarNaMesa(d, e.clientX, e.clientY);
    else { voltar(d); prompt("Carta de volta pra mão."); }
  } else {
    const ordem = [...document.querySelectorAll("#zone-mine .unit")]
      .map(u => +u.dataset.uid);
    aplicarOrdem(ordem);
    limpar(d);
    ui().render(); /* redesenha setas/tags já na ordem nova */
    prompt("↔ Campo reorganizado.");
  }
}
document.addEventListener("pointerup", e => terminar(e, false));
document.addEventListener("pointercancel", e => terminar(e, true));
document.addEventListener("dragstart", e => {
  if (e.target.closest("#hand,.unit")) e.preventDefault();
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && drag?.ativo) {
    const d = drag; drag = null; suprimirClique(); cancelar(d); return;
  }
  /* acessibilidade: Alt+←/→ reorganiza a criatura focada */
  if (e.altKey && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
    const unit = document.activeElement?.closest?.('#zone-mine .unit[data-side="voce"]');
    if (!unit) return;
    e.preventDefault();
    const campo = ui().jogo.estado.jogadores.voce.campo;
    const i = campo.findIndex(p => p.uid === +unit.dataset.uid);
    const j = i + (e.key === "ArrowLeft" ? -1 : 1);
    if (i < 0 || j < 0 || j >= campo.length) return;
    [campo[i], campo[j]] = [campo[j], campo[i]];
    ui().render();
    document.querySelector(`#zone-mine .unit[data-uid="${unit.dataset.uid}"]`)?.focus();
    prompt("↔ Campo reorganizado.");
  }
});
window.AcervoDrag = { get arrastando() { return !!drag?.ativo; } };
})();
