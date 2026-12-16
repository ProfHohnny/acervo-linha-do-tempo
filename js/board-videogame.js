/* § ACERVO v2 — board videogame: escolher alvo com seta + banner de turno.
   Alvo: carta/habilidade/Tese com alvo entra em modo mira — seta curva
   segue o ponteiro, alvos válidos acendem em ciano, resto escurece,
   clique no alvo executa com alvoUid no motor, Esc/clique fora cancela.
   Banner: varredura "SEU TURNO / TURNO DE X" a cada troca e no início
   mostrando quem começa. Não mexe no motor nem no fluxo de combate. */
(function () {
"use strict";
const $ = s => document.querySelector(s);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const slug = n => n.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/* ---------- DOM da camada ---------- */
const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
svg.id = "vg-arrow"; svg.setAttribute("aria-hidden", "true");
svg.innerHTML = `<defs><marker id="vg-ah" viewBox="0 0 10 10" refX="8" refY="5"
 markerWidth="6" markerHeight="6" orient="auto-start-reverse">
 <path d="M0 0L10 5L0 10z" fill="#46e0ff"/></marker></defs>
 <path id="vg-arrow-path" fill="none" stroke="#46e0ff" stroke-width="5"
  stroke-linecap="round" marker-end="url(#vg-ah)"
  style="filter:drop-shadow(0 0 8px rgba(70,224,255,.9))"/>
 <circle id="vg-arrow-dot" r="9" fill="#bffbff" stroke="#46e0ff" stroke-width="3"/>`;
const bannerAlvo = document.createElement("div");
bannerAlvo.id = "vg-alvo-banner"; bannerAlvo.setAttribute("role", "status");
const bannerTurno = document.createElement("div");
bannerTurno.id = "vg-turno"; bannerTurno.setAttribute("aria-hidden", "true");
bannerTurno.innerHTML = `<div class="faixa"><img alt=""><span class="quem">
 <small></small><b></b><span></span></span></div>`;
document.body.append(svg, bannerAlvo, bannerTurno);
const path = svg.querySelector("#vg-arrow-path");
const dot = svg.querySelector("#vg-arrow-dot");
svg.style.display = "none";

/* ---------- quem precisa de alvo ---------- */
const ALVO_CARTA = { /* acao do efeito -> lado do alvo */
  "virar-congelar-oponente": "ia", "dano-oponente": "ia",
  "dano-oponente-e-si": "ia", "dano-qualquer": "ia",
  "devolver-permanente-mao": "ia",
  "curar": "voce", "devolver-proprio-mao": "voce",
};
const ALVO_HAB = { bento: "voce", cora: "voce", zara: "voce", caio: "voce" };
const ALVO_TESE = { caio: "voce" };
const jogo = () => window.AcervoUIV2 && window.AcervoUIV2.jogo;
function alvosValidos(lado) {
  const j = jogo(); if (!j) return [];
  return j.estado.jogadores[lado].campo.filter(p =>
    j.cartaDe(p.nome).tipo_v2 === "Personagem" &&
    !(j.keywordsDe(p) || []).some(k => k.startsWith("Intocável")));
}

/* ---------- modo mira ---------- */
let mira = null; /* {origemEl, executar(uid), rotulo} */
let ultimoIdxMao = null;
document.addEventListener("click", e => {
  const hc = e.target.closest("#hand .hcard");
  if (hc) ultimoIdxMao = [...document.querySelectorAll("#hand .hcard")].indexOf(hc);
}, true);

function desenharMira(x, y) {
  if (!mira) return;
  const r = mira.origemEl.getBoundingClientRect();
  const x1 = r.left + r.width / 2, y1 = r.top + r.height / 2;
  const mx = (x1 + x) / 2, my = Math.min(y1, y) - 90;
  path.setAttribute("d", `M${x1} ${y1} Q${mx} ${my} ${x} ${y}`);
  dot.setAttribute("cx", x1); dot.setAttribute("cy", y1);
}
function iniciarMira(origemEl, lado, rotulo, executar) {
  const validos = alvosValidos(lado);
  if (!validos.length || !origemEl) return false;
  mira = { origemEl, executar };
  document.body.classList.add("vg-alvo");
  bannerAlvo.textContent = innerWidth < 560
    ? `◎ ${rotulo}` : `◎ ${rotulo} — clique no alvo · Esc cancela`;
  const uids = new Set(validos.map(p => p.uid));
  document.querySelectorAll(".unit[data-uid]").forEach(el =>
    el.classList.toggle("alvo-valido", uids.has(+el.dataset.uid)));
  $("#inspector").classList.remove("open", "preview");
  svg.style.display = "";
  const r = origemEl.getBoundingClientRect();
  desenharMira(r.left + r.width / 2, r.top - 60);
  return true;
}
function encerrarMira() {
  mira = null;
  document.body.classList.remove("vg-alvo");
  document.querySelectorAll(".unit.alvo-valido")
    .forEach(el => el.classList.remove("alvo-valido"));
  svg.style.display = "none";
}
addEventListener("pointermove", e => { if (mira) desenharMira(e.clientX, e.clientY); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && mira) encerrarMira(); });
document.addEventListener("contextmenu", e => { if (mira) { e.preventDefault(); encerrarMira(); } });
document.addEventListener("click", e => {
  if (!mira) return;
  const unit = e.target.closest(".unit.alvo-valido");
  e.preventDefault(); e.stopPropagation();
  const executar = mira.executar;
  encerrarMira();
  if (unit) executar(+unit.dataset.uid);
}, true);

/* intercepta Jogar (inspetor), Habilidade e Tese quando têm alvo */
document.addEventListener("click", e => {
  if (mira) return;
  const j = jogo(); if (!j) return;
  const G = j.estado, me = G.jogadores.voce;
  if (e.target.closest("#insp-play") && ultimoIdxMao != null) {
    const inst = me.mao[ultimoIdxMao]; if (!inst) return;
    const c = j.cartaDe(inst.nome), lado = c.efeito && ALVO_CARTA[c.efeito.acao];
    if (!lado) return;
    const idx = ultimoIdxMao;
    if (iniciarMira(e.target.closest("#inspector"), lado,
        `Escolhe o alvo de ${inst.nome}`,
        uid => { if (j.jogarCarta(idx, "voce", uid)) window.AcervoUIV2.render(); })) {
      e.preventDefault(); e.stopPropagation();
    }
    return;
  }
  const hab = e.target.closest("#btn-hab"), tese = e.target.closest("#btn-tese");
  const btn = hab || tese; if (!btn || btn.disabled) return;
  const lado = (hab ? ALVO_HAB : ALVO_TESE)[me.historiador];
  if (!lado) return;
  const hist = window.AcervoMotorV2.HISTORIADORES[me.historiador];
  const nome = (hab ? hist.habilidade : hist.tese).split(" — ")[0];
  if (iniciarMira(btn, lado, `Escolhe o alvo de ${nome}`,
      uid => {
        const ok = hab ? j.ativarHabilidade("voce", uid) : j.ativarTese("voce", uid);
        if (ok) window.AcervoUIV2.render();
      })) {
    e.preventDefault(); e.stopPropagation();
  }
}, true);

/* ---------- banner de turno ---------- */
let ultimoTurno = null; /* "atual:turno" já anunciado */
function mostrarBannerTurno(quem, turno, abertura) {
  const j = jogo(); if (!j) return;
  const hist = window.AcervoMotorV2.HISTORIADORES[j.estado.jogadores[quem].historiador];
  bannerTurno.className = quem === "ia" ? "ia" : "";
  bannerTurno.querySelector("img").src = `img/retratos/${slug(hist.nome)}.jpg`;
  bannerTurno.querySelector("small").textContent =
    abertura ? "A PARTIDA COMEÇA" : `TURNO ${turno}`;
  bannerTurno.querySelector("b").textContent =
    quem === "voce" ? "SEU TURNO" : `TURNO DE ${hist.nome.toUpperCase()}`;
  bannerTurno.querySelector(".quem span").textContent =
    `${hist.nome}, ${hist.epiteto} · ${hist.tempos.join(" + ")}`;
  bannerTurno.classList.remove("mostra");
  void bannerTurno.offsetWidth; /* reinicia a varredura */
  bannerTurno.classList.add("mostra");
  clearTimeout(mostrarBannerTurno._t);
  mostrarBannerTurno._t = setTimeout(() =>
    bannerTurno.classList.remove("mostra"), reduced ? 60 : 1950);
}
setInterval(() => {
  const j = jogo(); if (!j || !j.estado) return;
  const G = j.estado;
  if (G.fim) { ultimoTurno = null; return; }
  const chave = G.atual + ":" + G.turno;
  if (chave === ultimoTurno) return;
  const abertura = ultimoTurno === null;
  ultimoTurno = chave;
  /* não anuncia por cima da escolha/mulligan: espera a partida rodar */
  if (document.querySelector("#select-screen.open") ||
      document.querySelector("#overlay.open")) { ultimoTurno = null; return; }
  mostrarBannerTurno(G.atual, G.turno, abertura);
}, 350);

/* gancho de QA/print */
window.AcervoBoardVG = { iniciarMira, encerrarMira, mostrarBannerTurno,
  get mirando() { return !!mira; } };
})();
