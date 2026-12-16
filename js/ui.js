/* § ACERVO v2 — integração combate real: motor + IA + board.
   Atacante vermelho avança, bloqueador ciano intercepta, número do par
   igual nos dois, seta tracejada bloqueador→atacante, seta sólida
   atacante→Memória no direto. Dano: clone voa e bate (WAAPI, só
   transform/opacity), anel + número, som grave no impacto.
   Fluxo: principal → declarar atacantes (clique) → IA bloqueia →
   resposta (IA, depois você) → dano animado → principal 2.
   IA ataca: você atribui bloqueadores (clique bloqueador, clique
   atacante) → resposta sua → IA responde → dano animado. */
(function () {
"use strict";
const $ = s => document.querySelector(s);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const sleep = ms => new Promise(r => setTimeout(r, reduced ? 0 : ms));
const HIST = AcervoMotorV2.HISTORIADORES, TEMPOS = AcervoMotorV2.TEMPOS, MITOS = AcervoMotorV2.MITOS;
const params = new URLSearchParams(location.search);
let escolhaHist = HIST[params.get("hist")] ? params.get("hist") : "mira";
let escolhaMito = MITOS[params.get("mito")] ? params.get("mito") : null;
const slug = n => n.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
/* Cartas rebrandadas v2 (frame Magic×Riftbound) onde já renderizadas;
   Mitos full art incluídos. Restante cai no PNG v1 até renderizar o pool. */
const REBRAND = {
  "Caçador de Mamutes": "img/cartas-v2/cacador-de-mamutes.jpg",
  "Cleópatra": "img/cartas-v2/cleopatra.jpg",
  "Greve Geral": "img/cartas-v2/greve-geral.jpg",
  "Imprensa": "img/cartas-v2/imprensa.jpg",
  "Santa Joana, Voz das Chamas": "img/cartas-v2/santa-joana-voz-das-chamas.jpg",
  "Voz das Ruas, Mito Urbano": "img/cartas-v2/voz-das-ruas-mito-urbano.jpg",
};
const imgCarta = nome => REBRAND[nome] || `img/cartas/${slug(nome)}.jpg`;
const ehMito = nome => { const c = jogo && jogo.cartaDe(nome);
  return !!c && c.raridade === "mítica" && !c.transforma_em; };
function prHTML(p) {
  const pod = jogo.poderDe(p), res = jogo.resistenciaDe(p) - p.dano;
  return `<span class="pr${p.dano ? " hurt" : ""}" title="Poder ${pod} / Resistência ${res}" aria-label="poder ${pod}, resistência ${res}">
    <span class="pip pip-p"><small>⚔</small>${pod}</span><span class="pip pip-r"><small>🛡</small><b>${res}</b></span></span>`;
}
const imgFonte = tempo => `img/fontes/${slug(tempo)}.jpg`;

let jogo, eventos = [], modo = "inicio"; /* inicio|jogo|atacar|bloquear|dano */
let selAtk = new Set(), selBlk = null, mapaBlk = {}, ocupado = false;

const mitosDoHist = chave => Object.entries(MITOS).filter(([,m]) => HIST[chave].tempos.includes(m.tempo));
const chipsTempos = tempos => tempos.map(t => AcervoSimbolos.chip(t)).join("");
function pintarEscolha() {
  const leg = $("#tempo-legenda"); if (leg && !leg.innerHTML) leg.innerHTML = AcervoSimbolos.legendaHTML();
  if (!mitosDoHist(escolhaHist).some(([id]) => id === escolhaMito))
    escolhaMito = mitosDoHist(escolhaHist)[0][0];
  $("#hist-grid").innerHTML = Object.entries(HIST).map(([chave,h]) => `
   <button class="hist-card${chave===escolhaHist?" sel":""}" data-hist="${chave}" aria-pressed="${chave===escolhaHist}">
    <img src="img/historiadores/${slug(h.nome)}.jpg" alt="${h.nome}">
    <span class="hc-body"><b>${h.nome}</b><small>${h.epiteto}</small>
    <span class="tempo-chips" style="justify-content:flex-start">${chipsTempos(h.tempos)}</span></span>
   </button>`).join("");
  document.querySelectorAll("[data-hist]").forEach(b => b.onclick = () => {
    escolhaHist = b.dataset.hist; escolhaMito = null; pintarEscolha();
  });
  const h = HIST[escolhaHist];
  $("#hist-detail").innerHTML = `<h2>${h.nome}, ${h.epiteto}</h2>
   <div class="tempo-chips" style="justify-content:flex-start">${chipsTempos(h.tempos)}</div>
   <p>${h.resumo}</p><p><b>♥ Memória inicial · ${h.vidaInicial}</b> (todos os historiadores começam com 20)</p>
   <p><b>✦ Habilidade · ${h.custoHabEnergia} Energia · 1×/turno</b><br>${h.habilidade}</p>
   <p><b>🔴 Tese · ${h.custoTeseEnergia} Energia + 1 Evidência de cada Tempo · 1×/turno</b><br>${h.tese}</p>`;
  $("#myth-options").innerHTML = mitosDoHist(escolhaHist).map(([id,m]) => `
   <button class="myth-card${id===escolhaMito?" sel":""}" data-mito="${id}" aria-pressed="${id===escolhaMito}">
    ${AcervoSimbolos.chip(m.tempo)}
    <br><b>§ ${m.nome}</b><small>Começa como ${m.figura}. ${m.requisito}</small>
   </button>`).join("");
  document.querySelectorAll("[data-mito]").forEach(b => b.onclick = () => {
    escolhaMito = b.dataset.mito; pintarEscolha();
  });
  $("#btn-start-match").textContent = `▶ Jogar de ${h.nome} · Mito ${MITOS[escolhaMito].nome}`;
}
function novoJogo() {
  eventos = []; modo = "inicio"; selAtk.clear(); selBlk = null; mapaBlk = {}; ocupado = false;
  $("#overlay").classList.remove("open");
  if (params.get("autostart") === "1" && !novoJogo._auto) { novoJogo._auto = true; iniciarPartida(); return; }
  pintarEscolha(); $("#select-screen").classList.add("open");
}
function iniciarPartida() {
  $("#select-screen").classList.remove("open");
  const seed = params.get("seed");
  const opp = HIST[params.get("oponente")] && params.get("oponente") !== escolhaHist
    ? params.get("oponente") : undefined;
  jogo = AcervoMotorV2.criarJogo(escolhaHist, { oponente: opp, mito: escolhaMito,
    /* humano escolhe alvo de trigger e topo/busca de verdade; a IA
       continua resolvendo sozinha no motor */
    alvoPendente: true, escolhaManual: true,
    seed: seed != null ? +seed : undefined,
    aoEvento: (t, d) => { eventos.push({ t, d });
      if (window.AcervoSom) AcervoSom.evento(t, d);
      if (window.AcervoEfeitos) AcervoEfeitos.evento(t, d); }, aoMudar: () => {} });
  render(); overlayInicio();
}
/* ---------- mulligan de Londres: mão grande e nítida ---------- */
function estiloMulligan() {
  if (document.getElementById("mulligan-style")) return;
  const s = document.createElement("style"); s.id = "mulligan-style";
  s.textContent = `
  .overlay .box.mull-box{max-width:min(1500px,97vw);width:97vw;max-height:97dvh;
    overflow-y:auto;padding:18px 20px 0;text-align:center}
  .mull-head h1{font-size:clamp(22px,3vw,34px);margin:0}
  .mull-head h2{font-size:clamp(15px,2vw,19px);margin:4px 0}
  .mull-head p{margin:5px auto;max-width:980px}
  .mull-curve{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin:9px 0 3px}
  .mull-curve span{background:#0d181acc;border:1px solid var(--line);border-radius:999px;
    padding:4px 11px;font-size:13px;font-weight:bold;color:var(--gold2)}
  .mull-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;
    margin:14px auto 6px;max-width:1180px}
  .mull-card{position:relative;background:#0d181a;border:3px solid rgba(216,178,92,.45);
    border-radius:13px;padding:0;overflow:hidden;cursor:pointer;color:#f2e7c9;
    transition:transform .18s,border-color .18s,box-shadow .18s;text-align:left}
  .mull-card:hover,.mull-card:focus-visible{transform:translateY(-6px) scale(1.045);
    border-color:var(--gold2);box-shadow:0 18px 38px #000;z-index:2;outline:none}
  .mull-card img{width:100%;aspect-ratio:5/7;object-fit:cover;display:block}
  .mull-cap{display:block;padding:8px 9px 9px;line-height:1.3}
  .mull-cap b{display:block;font-size:15.5px;line-height:1.2}
  .mull-cap small{display:block;font-size:12.5px;color:#cdbd93;margin-top:2px}
  .mull-cap .kw2{display:block;font-size:12.5px;color:#aee9f7;font-weight:bold;margin-top:2px}
  .mull-card .mull-badge{position:absolute;top:8px;left:8px;right:8px;z-index:3;
    background:#8f1d22;border:2px solid #ffb3ab;color:#fff;font-weight:bold;
    font-size:13px;letter-spacing:.04em;text-align:center;border-radius:8px;
    padding:6px 4px;display:none;box-shadow:0 6px 16px #000a}
  .mull-card.sel{border-color:#e5484d;box-shadow:0 0 0 3px #e5484d66,0 14px 30px #000}
  .mull-card.sel img{filter:grayscale(.75) brightness(.62)}
  .mull-card.sel .mull-badge{display:block}
  .mull-foot{position:sticky;bottom:0;background:#101d20;
    border-top:2px solid rgba(216,178,92,.45);border-radius:12px 12px 0 0;
    padding:12px 6px 16px;margin-top:8px;box-shadow:0 -14px 28px #000a}
  .mull-foot .row{margin-top:8px}
  .mull-status{font-size:16px;font-weight:bold;color:var(--gold2)}
  .overlay .box.mull-box button:disabled{opacity:.45;cursor:not-allowed}
  @media(max-width:1100px){.mull-grid{grid-template-columns:repeat(4,1fr)}}
  @media(max-width:640px){
    .overlay{padding:6px}.overlay .box.mull-box{width:99vw;max-height:99dvh;padding:12px 10px 0}
    .mull-grid{grid-template-columns:repeat(2,1fr);gap:9px}
    .mull-cap b{font-size:14.5px}.mull-cap small,.mull-cap .kw2{font-size:12px}
    .mull-foot{padding-bottom:84px}
    .mull-foot .row button{flex:1 1 100%;min-height:52px;font-size:16px}
    .mull-status{font-size:15px}
  }`;
  document.head.appendChild(s);
}
function overlayInicio() {
  estiloMulligan();
  const ov = $("#overlay"), box = $("#overlay-box");
  const me = jogo.estado.jogadores.voce;
  const eu = HIST[me.historiador], ela = HIST[jogo.estado.jogadores.ia.historiador];
  const need = me.mulligans; /* Londres: descartar p/ fundo ao manter */
  const sel = new Set();
  const custoNum = n => { const m = String(jogo.cartaDe(n).custo_v2 || "0").match(/\d+/);
    return m ? +m[0] : 0; };
  const curva = {}; let criaturas = 0;
  for (const c of me.mao) { const k = custoNum(c.nome); curva[k] = (curva[k] || 0) + 1;
    if (jogo.cartaDe(c.nome).tipo_v2 === "Personagem") criaturas++; }
  const curvaHTML = Object.keys(curva).sort((a, b) => a - b)
    .map(k => `<span>custo ${k}: ${curva[k]}</span>`).join("") +
    `<span>Personagens: ${criaturas}/${me.mao.length}</span>`;
  box.classList.add("mull-box");
  box.innerHTML = `<div class="mull-head"><h1>§ ACERVO v2 — Mão inicial</h1>
   <h2>${eu.nome} × ${ela.nome} · ${jogo.estado.primeiro === "voce" ? "Você começa" : ela.nome + " começa"} · Teu Mito: ${me.mito}</h2>
   <p><b>Mulligan de Londres:</b> mulligar embaralha e compra <b>4 cartas de novo</b>.
   Ao manter, tu escolhes <b>${need} carta(s)</b> para o <b>fundo do grimório</b> e joga com ${4 - need}.
   ${need ? "Toca nas cartas marcadas para escolher." : "Olha a mão com calma — dá pra ler tudo."}</p>
   <div class="mull-curve">${curvaHTML}</div></div>
   <div class="mull-grid">${me.mao.map((inst, i) => { const c = jogo.cartaDe(inst.nome); return `
    <button class="mull-card" data-mull="${i}" aria-pressed="false"
      aria-label="${inst.nome}${need ? ". Tocar para mandar ao fundo do grimório" : ""}">
     <span class="mull-badge">⬇ FUNDO DO GRIMÓRIO</span>
     <img src="${imgCarta(inst.nome)}" alt="${inst.nome}">
     <span class="mull-cap"><b>${inst.nome}</b>
      <small>${c.tempo} · ${c.tipo_v2} · custo ${c.custo_v2 || "0"}</small>
      <small>${c.subtipos || ""}${c.tipo_v2 === "Personagem" ? `${c.subtipos ? " · " : ""}⚔ ${c.poder} / 🛡 ${c.resistencia}` : ""}</small>
      ${c.keywords ? `<span class="kw2">${c.keywords}</span>` : ""}</span>
    </button>`; }).join("")}</div>
   <div class="mull-foot"><div class="mull-status" id="mull-status"></div>
   <div class="row"><button class="main" id="ov-start"></button>
   <button class="ghost" id="ov-mull" ${need >= 3 ? "disabled" : ""}>↺ Mulligan de Londres — comprar 4 de novo (manter ${3 - need})</button></div></div>`;
  ov.classList.add("open");
  const pintar = () => {
    document.querySelectorAll("[data-mull]").forEach(b => {
      const on = sel.has(+b.dataset.mull);
      b.classList.toggle("sel", on); b.setAttribute("aria-pressed", on);
    });
    $("#mull-status").textContent = need === 0
      ? "Mão de 4 — manter joga com as 4. Tu compras 1 carta em todo turno, inclusive o primeiro."
      : `Escolhe ${need} carta(s) pro fundo: ${sel.size}/${need} selecionada(s) · mão final de ${4 - need}.`;
    const start = $("#ov-start");
    start.disabled = sel.size !== need;
    start.textContent = sel.size === need
      ? `▶ Manter ${4 - need} carta(s) e jogar`
      : `Escolhe ${need - sel.size} carta(s) pro fundo`;
  };
  document.querySelectorAll("[data-mull]").forEach(b => b.onclick = () => {
    if (!need) return;
    const i = +b.dataset.mull;
    if (sel.has(i)) sel.delete(i);
    else if (sel.size < need) sel.add(i);
    pintar();
  });
  pintar();
  $("#ov-start").onclick = async () => {
    if (!jogo.manterMao([...sel])) return;
    box.classList.remove("mull-box");
    ov.classList.remove("open"); modo = "jogo"; render();
    if (jogo.estado.atual === "ia") await turnoIA();
  };
  $("#ov-mull").onclick = () => { if (jogo.mulligan()) {
    if (window.AcervoSom) AcervoSom.tocar("embaralhar");
    render(); overlayInicio(); } };
}
function overlayFim() {
  const G = jogo.estado, ov = $("#overlay");
  $("#overlay-box").classList.remove("mull-box");
  $("#inspector").classList.remove("open");
  $("#overlay-box").innerHTML = `<h1>${G.fim.vencedor === "voce" ? "🏆 VITÓRIA!" : "💀 DERROTA"}</h1>
   <p>${G.fim.vencedor === "voce" ? `A Memória de ${HIST[G.jogadores.ia.historiador].nome} zerou. A história ficou de pé do teu lado.`
     : `Tua Memória zerou. ${HIST[G.jogadores.ia.historiador].nome} reescreveu o recorte.`}</p>
   <div class="row"><button class="main" id="ov-again">↺ Jogar de novo</button></div>`;
  ov.classList.add("open");
  $("#ov-again").onclick = () => { ov.classList.remove("open"); novoJogo(); };
}

const permEl = uid => document.querySelector(`.unit[data-uid="${uid}"]`);
function unitEl(p, side) {
  const c = jogo.cartaDe(p.nome), b = document.createElement("button");
  const criatura = c.tipo_v2 === "Personagem";
  b.className = "unit" + (criatura ? "" : " perm") + (ehMito(p.nome) ? " mito" : "") + (p.virada ? " tapped" : "") +
    (criatura && p.entrouTurno >= jogo.estado.turno && side === "voce" &&
     !jogo.keywordsDe(p).some(k => k.startsWith("Ímpeto")) ? " sick" : "");
  b.dataset.uid = p.uid; b.dataset.side = side;
  b.setAttribute("aria-label", p.nome);
  b.innerHTML = `<span class="tag"></span><span class="pair"></span>
    <img class="card" src="${imgCarta(p.nome)}" alt="${p.nome}">
    ${criatura ? prHTML(p) : ""}
    ${ehMito(p.nome) ? `<span class="mito-seal">§ MITO${REBRAND[p.nome] ? " · FULL ART" : ""}</span>` : ""}
    ${p.feito ? `<span class="feito">✦ Feito</span>` : ""}`;
  if (side === "voce" && !ocupado && jogo.estado.atual === "voce" &&
      ["principal", "principal2"].includes(jogo.estado.fase) &&
      jogo.acoesLegais("voce").transformar.includes(p.uid)) {
    const t = document.createElement("span");
    t.className = "transform-btn"; t.textContent = "⟳ TRANSFORMAR";
    t.onclick = e => { e.stopPropagation(); abrirTransformacao(p); };
    b.appendChild(t);
  }
  if (side === "voce" && !ocupado && jogo.estado.atual === "voce" &&
      ["principal", "principal2"].includes(jogo.estado.fase) &&
      (jogo.acoesLegais("voce").outlets || []).includes(p.uid)) {
    const t = document.createElement("span");
    t.className = "transform-btn"; t.textContent = "☠ SACRIFICAR";
    t.title = "Outlet de sacrifício: escolhe quem morre";
    t.onclick = e => { e.stopPropagation(); eventos = [];
      if (jogo.ativarCarta(p.uid, "voce")) render(); };
    b.appendChild(t);
  }
  b.onclick = () => cliquePerm(p, side);
  b.onmouseenter = () => inspecionar(p.nome, null, true);
  b.onmouseleave = fecharPreview;
  return b;
}
/* ---------- transformação Mito: custo em pips + requisito ---------- */
const REQ_TEXTO = {
  "feito": "Remova um marcador de Feito desta criatura (atacou, bloqueou ou sofreu dano e sobreviveu).",
  "sacrificio": "Sacrifique outra criatura que tu controlas.",
  "instituicao": "Controle uma Instituição (ela é sacrificada).",
  "arquivo-criaturas": "Tenha 3 ou mais Personagens no teu Arquivo.",
};
let transformUid = null;
function custoPipsHTML(custo) {
  let h = "<span>Custo:</span>";
  if (custo.energia) h += `<span class="cost-pip energy" title="${custo.energia} Energia (vira Fontes)">${custo.energia}</span>`;
  const evs = Object.entries(custo.evid || {});
  for (const [tempo, n] of evs)
    for (let i = 0; i < n; i++)
      h += `<span class="cost-pip evid" title="1 Evidência de ${tempo} (recicla Fonte)">${AcervoSimbolos.pip(tempo)}</span>`;
  for (let i = 0; i < (custo.evidQualquer || 0); i++)
    h += `<span class="cost-pip evid" title="1 Evidência de qualquer Tempo">${AcervoSimbolos.pip("Neutra")}</span>`;
  const evTxt = evs.map(([t, n]) => `${n}◆ ${t}`).join(" + ");
  return h + `<span>${custo.energia} Energia${evTxt ? " + " + evTxt : ""}</span>`;
}
function abrirTransformacao(p) {
  const info = jogo.infoTransformacao(p); if (!info) return;
  const para = jogo.cartaDe(info.para), de = jogo.cartaDe(p.nome);
  const me = jogo.estado.jogadores.voce;
  transformUid = p.uid;
  const fullArt = ehMito(info.para);
  $("#transform-stage").textContent =
    `${de.tempo.toUpperCase()} · FIGURA → MITO · FULL ART · TRANSFORMAÇÃO ÚNICA · 1 MITO POR DECK`;
  $("#transform-from-img").src = imgCarta(p.nome);
  $("#transform-from-name").innerHTML =
    `<b>${p.nome}</b><br>⚔ ${jogo.poderDe(p)} / 🛡 ${jogo.resistenciaDe(p) - p.dano}`;
  $("#transform-to-img").src = imgCarta(info.para);
  $("#transform-to-name").innerHTML =
    `<b>${info.para}</b><br>⚔ ${para.poder} / 🛡 ${para.resistencia}${fullArt ? " · Mito full art" : ""}`;
  $("#transform-cost").innerHTML = custoPipsHTML(info.custo);
  const req = info.requisito || { tipo: "feito" };
  const pode = jogo.podeTransformar(me, p);
  const fontesLivres = me.fontes.filter(f => !f.virada).length;
  const total = info.custo.energia + (info.custo.evidQualquer || 0) +
    Object.values(info.custo.evid || {}).reduce((a, b) => a + b, 0);
  $("#transform-reqs").innerHTML =
    `<li><span class="${pode ? "ok" : "no"}">${pode ? "✓" : "✕"}</span> <b>Requisito:</b> ${req.texto || REQ_TEXTO[req.tipo] || req.tipo}</li>
     <li><span class="${fontesLivres >= total ? "ok" : "no"}">${fontesLivres >= total ? "✓" : "✕"}</span>
     <b>Fontes:</b> ${fontesLivres} livres de ${total} necessárias (virar = Energia, reciclar = Evidência ◆).</li>
     <li><span class="ok">✓</span> Transformação única (1× na partida), na tua fase principal. Dano e virado se mantêm.</li>`;
  const btn = $("#btn-transform");
  btn.disabled = !pode;
  btn.textContent = pode ? `Transformar em ${info.para}` : "Requisito/custo não atendido";
  $("#transform-wrap").classList.add("open"); btn.focus();
}
function fecharTransformacao() {
  $("#transform-wrap").classList.remove("open"); transformUid = null;
}
document.addEventListener("DOMContentLoaded", () => {
  $("#btn-transform-cancel").onclick = fecharTransformacao;
  $("#transform-wrap").addEventListener("click", e => {
    if (e.target.id === "transform-wrap") fecharTransformacao(); });
  $("#btn-transform").onclick = () => {
    if (transformUid == null) return;
    const uid = transformUid; fecharTransformacao(); eventos = [];
    if (jogo.transformar(uid, "voce")) {
      render();
      const el = permEl(uid);
      if (el && !reduced) el.animate(
        [{ transform: "rotateY(-90deg) scale(1.14)" }, { transform: "rotateY(0) scale(1)" }],
        { duration: 460, easing: "cubic-bezier(.2,.9,.3,1.25)" });
    }
  };
});
/* Hover = prévia flutuante (sem reflow, sem capturar o ponteiro: não mata
   o pointerdown do drag nem encolhe a mão). Clique = inspetor fixado,
   com coluna reservada e botões clicáveis. */
function fecharPreview() {
  const el = $("#inspector");
  if (el.classList.contains("preview")) el.classList.remove("open", "preview");
}
function inspecionar(nome, idxMao, preview) {
  const c = jogo.cartaDe(nome), el = $("#inspector");
  if (preview && (document.body.classList.contains("arrastando") ||
      (el.classList.contains("open") && !el.classList.contains("preview")))) return;
  const legal = idxMao != null && jogo.acoesLegais("voce").cartasJogaveis.includes(idxMao);
  const info = idxMao != null ? jogo.custoDe(jogo.estado.jogadores.voce, nome) : null;
  el.innerHTML = `<img src="${imgCarta(nome)}" alt="${nome}"><h4>${nome}</h4>
   <div class="meta">${c.tempo} · ${c.tipo_v2}${c.subtipos ? " — " + c.subtipos : ""} · custo ${c.custo_v2 || "0"}
   ${c.tipo_v2 === "Personagem" ? `· <b>⚔ ${c.poder} / 🛡 ${c.resistencia}</b>` : ""}${ehMito(nome) ? " · <b>§ MITO full art</b>" : ""}
   ${info && info.anacronismo ? "· <b>ANACRONISMO +2 Energia +1◆</b>" : ""}</div>
   ${c.keywords ? `<div class="kw">${c.keywords}</div>` : ""}
   <p>${c.texto_v2 || ""}</p>
   <div class="row">${idxMao != null ? `<button class="play" id="insp-play" ${legal && !ocupado ? "" : "disabled"}>Jogar carta</button>` : ""}
   <button class="close" id="insp-close">Fechar</button></div>`;
  el.classList.add("open");
  el.classList.toggle("preview", !!preview);
  $("#insp-close").onclick = () => el.classList.remove("open", "preview");
  const play = $("#insp-play");
  if (play) play.onclick = () => {
    el.classList.remove("open"); eventos = [];
    if (jogo.jogarCarta(idxMao, "voce")) render();
  };
}
function pares() {
  if (modo === "bloquear")
    return Object.entries(mapaBlk).flatMap(([a, bs]) => bs.map(b => [+a, b]));
  return Object.entries(jogo.estado.bloqueios || {})
    .flatMap(([a, bs]) => bs.map(b => [+a, b]));
}
function render() {
  const G = jogo.estado, me = G.jogadores.voce, foe = G.jogadores.ia;
  const eu = HIST[me.historiador], ela = HIST[foe.historiador];
  $("#foe-avatar").src = `img/retratos/${slug(ela.nome)}.jpg`; $("#foe-avatar").alt = ela.nome;
  $("#foe-name").textContent = ela.nome;
  $("#foe-sub").textContent = `${ela.epiteto} · ${ela.tempos.join(" + ")} · fora de campo`;
  $("#zone-foe").dataset.empty = `campo de ${ela.nome} vazio`;
  $("#legend-art").src = `img/historiadores/${slug(eu.nome)}.jpg`; $("#legend-art").alt = eu.nome;
  $("#legend-name").textContent = eu.nome;
  $("#legend-sub").textContent = `${eu.epiteto} · Mito: ${me.mito}`;
  $("#legend-tempos").innerHTML = chipsTempos(eu.tempos);
  $("#life-foe span").textContent = foe.vida;
  $("#life-me span").textContent = me.vida;
  $("#opp-hand-n").textContent = foe.mao.length + " na mão";
  $("#opp-backs").innerHTML = foe.mao.map(() =>
    `<img src="img/verso.jpg" alt="">`).join("");
  $("#foe-fontes").innerHTML = foe.fontes.map(f =>
    `<span class="fonte-wrap"><img class="${f.virada ? "used" : ""}" src="${imgFonte(f.tempo)}" alt="Fonte ${f.tempo}" title="${f.tempo}"></span>`).join("");
  const zf = $("#zone-foe"), zm = $("#zone-mine");
  zf.replaceChildren(...foe.campo.map(p => unitEl(p, "ia")));
  zm.replaceChildren(...me.campo.map(p => unitEl(p, "voce")));
  const legais = new Set(jogo.acoesLegais("voce").cartasJogaveis);
  $("#hand").replaceChildren(...me.mao.map((inst, i) => {
    const b = document.createElement("button");
    const info = jogo.custoDe(me, inst.nome);
    b.className = "hcard" + (legais.has(i) && !ocupado ? " playable" : "");
    b.innerHTML = `<img src="${imgCarta(inst.nome)}" alt="${inst.nome}">
      <span class="cost${info.anacronismo ? " anac" : ""}">${jogo.cartaDe(inst.nome).custo_v2 || "0"}${info.anacronismo ? " +3◆" : ""}</span>`;
    b.onclick = () => inspecionar(inst.nome, i);
    b.onmouseenter = () => inspecionar(inst.nome, i, true);
    b.onmouseleave = fecharPreview;
    return b;
  }));
  const fonteCurta = { "Pré-História": "Pré-Hist.", "Antiguidade": "Antig.",
    "Idade Média": "Média", "Idade Moderna": "Moderna", "Idade Contemporânea": "Contemp." };
  $("#fontes").innerHTML = me.fontes.map(f =>
    `<figure><img class="${f.virada ? "used" : ""}" src="${imgFonte(f.tempo)}" alt="Fonte ${f.tempo}" title="${f.tempo}"><span>${fonteCurta[f.tempo] || f.tempo}</span></figure>`).join("");
  $("#fontes-label").textContent =
    `Fontes ${me.fontes.filter(f => !f.virada).length}/${me.fontes.length} prontas · virar = Energia · reciclar = Evidência ◆ · deck ${me.fontesDeck.length}`;
  const hab = $("#btn-hab"), tese = $("#btn-tese");
  const nomePoder = t => t.split(" — ")[0];
  hab.innerHTML = `<img src="img/icones/${slug(eu.nome)}-habilidade.jpg" alt="">✦ ${nomePoder(eu.habilidade)}<span class="once">HABILIDADE · 1×/TURNO</span><span class="cost">${jogo.custoHabilidade(me).energia} Energia</span>`;
  tese.innerHTML = `<img src="img/icones/${slug(eu.nome)}-tese.jpg" alt="">🔴 ${nomePoder(eu.tese)}<span class="once">TESE · 1×/TURNO</span><span class="cost">${jogo.custoTese(me).energia} ${eu.tempos.map(t => AcervoSimbolos.pip(t)).join("")}</span>`;
  hab.title = eu.habilidade; tese.title = eu.tese;
  hab.disabled = ocupado || modo === "inicio" || !jogo.podeAtivar(me, "habilidade");
  tese.disabled = ocupado || modo === "inicio" || !jogo.podeAtivar(me, "tese");
  $("#piles").innerHTML =
    `<div><img src="img/verso.jpg" alt=""><br>grimório ${me.deck.length}</div>
     <div><img src="img/verso.jpg" alt="" style="filter:grayscale(.7)"><br>Arquivo ${me.arquivo.length}</div>
     <div><img src="img/verso.jpg" alt=""><br>IA ${foe.deck.length}</div>`;
  $("#log").innerHTML = G.log.slice(-24).map(l => `<div>${l}</div>`).join("");
  $("#log").scrollTop = 1e6;
  if (modo === "atacar" || modo === "bloquear" ||
      G.fase === "bloqueadores" || G.fase === "resposta") fecharPreview();
  pintarCombate(); botaoPrincipal();
  if (window.AcervoEscolhasTopo) AcervoEscolhasTopo.sincronizar();
  requestAnimationFrame(desenharSetas);
  if (G.fim && modo !== "dano") overlayFim();
}
function pintarCombate() {
  const G = jogo.estado;
  const passo = modo === "atacar" ? "atacantes" :
    modo === "bloquear" || G.fase === "bloqueadores" ? "bloqueadores" :
    G.fase === "resposta" || modo === "dano" ? "resposta" :
    G.fase === "principal2" ? "principal2" : "principal";
  const ordem = ["principal", "atacantes", "bloqueadores", "resposta", "principal2"];
  document.querySelectorAll("#steps span").forEach(s => {
    s.className = s.dataset.s === passo ? "on" :
      ordem.indexOf(s.dataset.s) < ordem.indexOf(passo) ? "done" : "";
  });
  const prompt = $("#prompt");
  if (G.escolhaPendente) prompt.innerHTML =
    `👁 <b>${G.escolhaPendente.titulo}</b>: escolhe no painel pra continuar.`;
  else if (G.pendente) prompt.innerHTML =
    `◎ <b>${G.pendente.nome}</b>: clica num alvo aceso em ciano — ou cancela o efeito. <small>${G.pendente.texto || ""}</small>`;
  else if (G.fim) prompt.innerHTML = G.fim.vencedor === "voce" ? "🏆 <b>VITÓRIA!</b>" : "💀 <b>DERROTA</b>";
  else if (modo === "inicio") prompt.textContent = "Mulligan de Londres: mão de 4, escolhe o que vai pro fundo ao manter. Draw de 1 em todo turno.";
  else if (modo === "atacar") prompt.innerHTML = selAtk.size
    ? `⚔ <b>${selAtk.size} atacante(s)</b> mirando a Memória da oponente. Clique de novo pra tirar, ou confirme.`
    : atacantesLegais().length
      ? "Clique nas tuas criaturas prontas (contorno dourado) pra declarar <b>atacantes</b>."
      : "Sem criaturas prontas pra atacar — <b>pula o combate</b> no botão abaixo.";
  else if (modo === "bloquear") prompt.innerHTML = selBlk
    ? "🛡 Agora clique no <b>atacante</b> que ela vai bloquear."
    : `🛡 ${HIST[jogo.estado.jogadores.ia.historiador].nome} atacou! Clique numa criatura tua, depois no atacante. Sem bloqueio, o dano vai <b>direto na tua Memória</b>.`;
  else if (G.fase === "bloqueadores") prompt.innerHTML = "⚔ Atacantes declarados. Oponente escolhe os <b>bloqueadores</b>…";
  else if (G.fase === "resposta") prompt.innerHTML = G.prioridade === "voce"
    ? "Janela de <b>resposta</b>: Intervenção, habilidade ou Tese — ou passe pra resolver o dano."
    : `${HIST[G.jogadores.ia.historiador].nome} responde…`;
  else if (G.atual === "ia") prompt.textContent = `Turno de ${HIST[G.jogadores.ia.historiador].nome}…`;
  else prompt.innerHTML = `Teu turno ${G.turno} · fase <b>${G.fase === "principal" ? "principal" : "principal 2"}</b>. Cartas com contorno dourado dá pra jogar.`;
  const ps = pares(), num = new Map();
  ps.forEach(([a, b], i) => { num.set(a, i + 1); num.set(b, i + 1); });
  const atkMotor = new Set(G.atacantes || []);
  document.querySelectorAll(".unit[data-uid]").forEach(el => {
    const uid = +el.dataset.uid;
    const ehAtk = selAtk.has(uid) || atkMotor.has(uid);
    const par = ps.find(([, b]) => b === uid);
    if (ehAtk) {
      el.classList.add("atk");
      el.querySelector(".tag").textContent =
        ps.some(([a]) => a === uid) ? "⚔ ATACANTE" : "⚔ DIRETO";
      if (num.has(uid)) el.querySelector(".pair").textContent = num.get(uid);
    }
    if (par) {
      el.classList.add("blk");
      el.querySelector(".tag").textContent = "🛡 BLOQUEIA " + num.get(uid);
      el.querySelector(".pair").textContent = num.get(uid);
    }
    if (selBlk === uid) el.classList.add("sel");
    if (modo === "atacar" && el.dataset.side === "voce" &&
        atacantesLegais().includes(uid)) el.classList.add("pickable");
    if (modo === "bloquear" && el.dataset.side === "voce" && !par) el.classList.add("pickable");
    if ((G.fase === "bloqueadores" || G.fase === "resposta" || modo === "bloquear") &&
        !ehAtk && !par) el.classList.add("dim");
  });
  $("#life-foe").classList.toggle("target",
    (modo === "atacar" && selAtk.size > 0) ||
    (G.atual === "voce" && (G.atacantes || []).some(uid => !ps.some(([a]) => a === uid))));
  $("#life-me").classList.toggle("target",
    G.atual === "ia" && (G.atacantes || []).some(uid => !ps.some(([a]) => a === uid)));
}
function desenharSetas() {
  if (!jogo) return;
  const layer = $("#arrow-layer"), fr = $("#field").getBoundingClientRect();
  layer.replaceChildren();
  const NS = "http://www.w3.org/2000/svg";
  const centro = el => { const r = el.getBoundingClientRect();
    return { x: r.left - fr.left + r.width / 2, y: r.top - fr.top + r.height / 2 }; };
  let nSeta = 0;
  const seta = (a, b, cor, rotulo) => {
    if (!a || !b) return;
    const p1 = centro(a), p2 = centro(b), idx = nSeta++;
    /* alvo fora do campo (Memória no trilho): para na borda do campo,
       nunca atravessa inspetor/trilho; rótulo escalonado e contido */
    p2.x = Math.max(56, Math.min(fr.width - 56, p2.x));
    p2.y = Math.max(28, Math.min(fr.height - 28, p2.y));
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", `M${p1.x} ${p1.y} Q${(p1.x + p2.x) / 2} ${(p1.y + p2.y) / 2 - 42} ${p2.x} ${p2.y}`);
    path.setAttribute("fill", "none"); path.setAttribute("stroke", cor);
    path.setAttribute("stroke-width", "4");
    if (cor === "#38b6d3") path.setAttribute("stroke-dasharray", "9 6");
    path.setAttribute("marker-end", `url(#ah-${cor === "#38b6d3" ? "blk" : "atk"})`);
    layer.appendChild(path);
    const t = document.createElementNS(NS, "text");
    t.setAttribute("x", Math.max(62, Math.min(fr.width - 62, p1.x + (p2.x - p1.x) * .68)));
    t.setAttribute("y", Math.max(20, Math.min(fr.height - 14,
      p1.y + (p2.y - p1.y) * .68 - 16 - (idx % 3) * 24)));
    t.setAttribute("fill", cor); t.setAttribute("font-size", "13");
    t.setAttribute("font-weight", "bold"); t.setAttribute("text-anchor", "middle");
    t.setAttribute("style", "paint-order:stroke;stroke:#0d1517;stroke-width:4");
    t.textContent = rotulo; layer.appendChild(t);
  };
  for (const [a, b] of pares()) seta(permEl(b), permEl(a), "#38b6d3", "bloqueia");
  const G = jogo.estado, ps = pares();
  const atks = modo === "atacar" ? [...selAtk] : (G.atacantes || []);
  for (const uid of atks) {
    if (ps.some(([a]) => a === uid)) continue;
    const p = [...G.jogadores.voce.campo, ...G.jogadores.ia.campo].find(x => x.uid === uid);
    if (p) seta(permEl(uid), G.atual === "voce" ? $("#life-foe") : $("#life-me"),
      "#e5484d", `−${jogo.poderDe(p)} Memória`);
  }
}
function botaoPrincipal() {
  const b = $("#btn-main"), G = jogo.estado;
  if (G.fim) { b.textContent = "↺ JOGAR DE NOVO"; b.disabled = false; b.onclick = novoJogo; return; }
  if (modo === "inicio") { b.textContent = "ESCOLHE A MÃO INICIAL"; b.disabled = true; return; }
  if (G.pendente) { b.textContent = "◎ ESCOLHE O ALVO"; b.disabled = true; return; }
  if (G.escolhaPendente) { b.textContent = "👁 ESCOLHE PRA CONTINUAR"; b.disabled = true; return; }
  if (ocupado) { b.textContent = "RESOLVENDO…"; b.disabled = true; return; }
  b.disabled = false;
  if (modo === "atacar") {
    b.textContent = selAtk.size ? `⚔ ATACAR COM ${selAtk.size}` : "PULAR COMBATE →";
    b.onclick = confirmarAtacantes; return;
  }
  if (modo === "bloquear") { b.textContent = "🛡 CONFIRMAR BLOQUEIOS"; b.onclick = confirmarBloqueios; return; }
  if (G.fase === "resposta" && G.prioridade === "voce") {
    b.textContent = "💥 PASSAR E RESOLVER DANO"; b.onclick = passarResposta; return;
  }
  if (G.atual === "voce" && G.fase === "principal") {
    b.textContent = "⚔ DECLARAR ATAQUE";
    b.onclick = () => { modo = "atacar"; selAtk.clear(); render(); }; return;
  }
  if (G.atual === "voce" && G.fase === "principal2") {
    b.textContent = G.combateExtra ? "⚔ COMBATE EXTRA" : "ENCERRAR TURNO →";
    b.onclick = async () => {
      if (G.combateExtra) { modo = "atacar"; selAtk.clear(); render(); }
      else { eventos = []; jogo.encerrarTurno(); await turnoIA(); }
    }; return;
  }
  b.textContent = `TURNO DE ${HIST[G.jogadores.ia.historiador].nome.toUpperCase()}…`; b.disabled = true;
}
function atacantesLegais() {
  return jogo.estado.jogadores.voce.campo.filter(p => jogo.podeAtacar(p)).map(p => p.uid);
}
function cliquePerm(p, side) {
  inspecionar(p.nome);
  if (ocupado || modo === "inicio") return;
  const G = jogo.estado;
  if (modo === "atacar" && side === "voce") {
    if (!atacantesLegais().includes(p.uid)) {
      $("#prompt").innerHTML = "Essa criatura não pode atacar agora (virada ou recém-chegada sem Ímpeto).";
      return;
    }
    selAtk.has(p.uid) ? selAtk.delete(p.uid) : selAtk.add(p.uid);
    render(); return;
  }
  if (modo === "bloquear") {
    if (side === "voce") {
      for (const a of Object.keys(mapaBlk))
        if (mapaBlk[a].includes(p.uid)) {
          mapaBlk[a] = mapaBlk[a].filter(x => x !== p.uid);
          if (!mapaBlk[a].length) delete mapaBlk[a];
          selBlk = null; render(); return;
        }
      if (p.virada || jogo.cartaDe(p.nome).tipo_v2 !== "Personagem") {
        $("#prompt").innerHTML = "🛡 Criatura virada (ou não-criatura) não bloqueia.";
        return;
      }
      selBlk = selBlk === p.uid ? null : p.uid; render(); return;
    }
    if (side === "ia" && selBlk != null && (G.atacantes || []).includes(p.uid)) {
      if (!jogo.bloqueadoresLegais(p.uid).some(x => x.uid === selBlk)) {
        $("#prompt").innerHTML = "🛡 Bloqueio ilegal: <b>Elevado</b> só é bloqueado por Elevado ou Alcance.";
        return;
      }
      (mapaBlk[p.uid] = mapaBlk[p.uid] || []).push(selBlk);
      selBlk = null; render();
    }
  }
}
async function confirmarAtacantes() {
  const uids = [...selAtk]; selAtk.clear(); modo = "jogo"; eventos = []; $("#inspector").classList.remove("open");
  jogo.declararAtacantes(uids); render();
  /* trigger de ataque com alvo (Mosqueteiro) pausa antes dos bloqueios */
  while (jogo.estado.pendente || jogo.estado.escolhaPendente ||
         jogo.estado.continuacoes.length) await sleep(200);
  render();
  if (jogo.estado.fase !== "bloqueadores") return;
  ocupado = true; render(); await pausaIA(); /* lê os atacantes declarados */
  AcervoIAV2.declararBloqueios(jogo, "ia"); render(); await pausaIA(); /* lê os bloqueios */
  await AcervoIAV2.responderPausado(jogo, "ia", pausaIA); /* defensor passa: prioridade tua */
  ocupado = false; render();
}
function confirmarBloqueios() {
  modo = "jogo"; selBlk = null; eventos = [];
  jogo.declararBloqueadores(mapaBlk); mapaBlk = {}; render();
  /* prioridade tua (defensor): truque ou botão principal */
}
async function passarResposta() {
  if (jogo.estado.atual === "voce") {
    await resolverComAnimacao(() => jogo.passarPrioridade());
  } else {
    jogo.passarPrioridade(); render(); await pausaIA();
    await resolverComAnimacao(() => AcervoIAV2.responderPausado(jogo, "ia", pausaIA));
  }
  await esperarEscolhas();
  if (!jogo.estado.fim && jogo.estado.atual === "ia") await continuarIA();
  else render();
}
function snapshot() {
  const G = jogo.estado, snap = new Map();
  for (const side of ["voce", "ia"])
    for (const p of G.jogadores[side].campo) {
      const el = permEl(p.uid);
      if (el) snap.set(p.uid, { rect: el.getBoundingClientRect(), nome: p.nome });
    }
  snap.set("vida-voce", { rect: $("#life-me").getBoundingClientRect(), nome: null });
  snap.set("vida-ia", { rect: $("#life-foe").getBoundingClientRect(), nome: null });
  return snap;
}
async function resolverComAnimacao(acao) {
  const snap = snapshot();
  eventos = []; modo = "dano"; ocupado = true; render();
  if (window.AcervoEfeitos) AcervoEfeitos.suprimirDanoCombate(true);
  try { await acao(); } finally {
    if (window.AcervoEfeitos) AcervoEfeitos.suprimirDanoCombate(false);
  }
  const danos = eventos.filter(e => e.t === "dano" || e.t === "dano-jogador");
  for (const e of danos) {
    const alvo = e.t === "dano" ? e.d.alvo : "vida-" + e.d.jogador;
    await voar(snap.get(e.d.fonte), snap.get(alvo), e.d.quantidade,
      e.t === "dano-jogador");
    /* respiro pra ler o número do dano antes do próximo impacto */
    await esperaReal(reduced ? 120 : danos.length > 3 ? 220 : 420);
  }
  modo = "jogo"; ocupado = false; render();
}
async function voar(de, para, qtd, direto) {
  if (!de || !para) return;
  if (reduced) return;
  const img = document.createElement("img");
  img.className = "clone"; img.src = imgCarta(de.nome);
  Object.assign(img.style, { left: de.rect.left + "px", top: de.rect.top + "px",
    width: de.rect.width + "px", height: de.rect.height + "px" });
  document.body.appendChild(img);
  const dx = para.rect.left + para.rect.width / 2 - (de.rect.left + de.rect.width / 2);
  const dy = para.rect.top + para.rect.height / 2 - (de.rect.top + de.rect.height / 2);
  const anim = img.animate([
    { transform: "translate(0,0) scale(1)" },
    { transform: `translate(${-dx * .13}px,${-dy * .13 + 9}px) scale(.95)`, offset: .18 },
    { transform: `translate(${dx * .84}px,${dy * .84 - 16}px) scale(1.07)`, offset: .6 },
    { transform: `translate(${dx * .84}px,${dy * .84}px) scale(1.14,.86)`, offset: .71 },
    { transform: "translate(0,0) scale(1)" }
  ], { duration: 800, easing: "ease-in-out" });
  await sleep(520);
  const cx = para.rect.left + para.rect.width / 2;
  const cy = para.rect.top + para.rect.height / 2;
  const ring = document.createElement("span"); ring.className = "ring";
  Object.assign(ring.style, { position: "fixed", left: cx - 34 + "px", top: cy - 34 + "px",
    width: "68px", height: "68px", zIndex: 79 });
  document.body.appendChild(ring);
  ring.animate([{ transform: "scale(.35)", opacity: 1 },
    { transform: "scale(2.3)", opacity: 0 }], { duration: 460 });
  const num = document.createElement("span"); num.className = "dmg";
  num.textContent = "−" + qtd + (direto ? " Memória" : "");
  Object.assign(num.style, { position: "fixed", left: cx - 30 + "px", top: cy - 26 + "px" });
  document.body.appendChild(num);
  num.animate([{ transform: "translateY(0)", opacity: 1 },
    { transform: "translateY(-58px)", opacity: 0 }], { duration: 880 });
  if (window.AcervoSom) AcervoSom.impacto(qtd, direto); else thump();
  await anim.finished.catch(() => {});
  img.remove(); setTimeout(() => { ring.remove(); num.remove(); }, 520);
}
let audioCtx = null;
function thump() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.frequency.setValueAtTime(155, audioCtx.currentTime);
    o.frequency.exponentialRampToValueAtTime(45, audioCtx.currentTime + .18);
    g.gain.setValueAtTime(.28, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(.001, audioCtx.currentTime + .23);
    o.connect(g).connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + .25);
  } catch (e) { /* sem som, sem drama */ }
}
/* Ritmo da IA (Hohnny 16/12: notificações rápidas demais pra ler):
   entre cada ação da IA, renderiza o board já com a ação feita e
   espera a fila de efeitos quase drenar — mínimo ~0,9s por ação,
   teto absoluto de 3,2s pra nunca travar a partida. Se o jogador
   pausou a notificação (segurar pra ler) ou tem escolha dele
   pendente, não segura a IA atrás da fila: só o mínimo. */
const esperaReal = ms => new Promise(r => setTimeout(r, ms));
async function pausaIA() {
  render();
  const inicio = performance.now();
  const humano = !!(jogo.estado.pendente || jogo.estado.escolhaPendente);
  /* acompanha a velocidade de avisos escolhida (lento/normal/rápido) */
  const vel = window.AcervoEfeitos && window.AcervoEfeitos.velocidadeNotificacoes;
  const minimo = reduced ? 450 : humano ? 900
    : vel === "rapido" ? 260 : vel === "normal" ? 470 : 680;
  /* teto absoluto: fila de avisos atrasada nunca segura a partida */
  const tipoAtual = window.AcervoEfeitos && window.AcervoEfeitos.atual &&
    window.AcervoEfeitos.atual.tipo;
  const trivial = ["jogar","entrar","virar-fonte","reciclar-fonte",
    "canalizar","comprar","desvirar-fontes","atacar","bloquear"].includes(tipoAtual);
  const teto = reduced ? 1000 : trivial ? 950
    : vel === "rapido" ? 850 : vel === "normal" ? 1650 : 2600;
  while (performance.now() - inicio < teto) {
    const fx = window.AcervoEfeitos;
    const pendentes = (fx ? fx.fila + (fx.rodando ? 1 : 0) : 0) +
      (window.AcervoArena ? AcervoArena.fila : 0);
    if (performance.now() - inicio >= minimo &&
        (humano || !fx || fx.pausado || pendentes <= 1)) break;
    await esperaReal(90);
  }
  render();
}
async function esperarEscolhas() {
  /* trigger teu (alvo/topo) pausado no turno da IA: libera o clique,
     espera resolver e só então a IA continua */
  if (!jogo.estado.pendente && !jogo.estado.escolhaPendente) return;
  ocupado = false; render();
  while (jogo.estado.pendente || jogo.estado.escolhaPendente ||
         jogo.estado.continuacoes.length) await sleep(200);
  render();
}
async function turnoIA() {
  if (jogo.estado.fim || jogo.estado.atual !== "ia") { render(); return; }
  ocupado = true; render(); await pausaIA(); /* banner + compra/canalizar do turno */
  eventos = [];
  await AcervoIAV2.jogarTurnoPausado(jogo, "ia", pausaIA);
  render(); await pausaIA();
  ocupado = false;
  if (jogo.estado.pendente || jogo.estado.escolhaPendente) {
    await esperarEscolhas();
    if (!jogo.estado.fim && jogo.estado.atual === "ia" &&
        jogo.estado.fase === "principal") return turnoIA();
  }
  if (jogo.estado.fase === "bloqueadores") {
    modo = "bloquear"; mapaBlk = {}; selBlk = null; $("#inspector").classList.remove("open"); render(); return;
  }
  await continuarIA();
}
async function continuarIA() {
  if (jogo.estado.fim || jogo.estado.atual !== "ia") { render(); return; }
  await esperarEscolhas();
  if (jogo.estado.fim || jogo.estado.atual !== "ia") { render(); return; }
  ocupado = true; render(); await pausaIA();
  await AcervoIAV2.continuarPosCombatePausado(jogo, "ia", pausaIA);
  render(); await pausaIA();
  ocupado = false; render();
  if (!jogo.estado.fim && jogo.estado.atual === "ia") await turnoIA();
}
$("#btn-hab").onclick = () => { if (jogo && !ocupado) { eventos = []; jogo.ativarHabilidade("voce"); render(); } };
$("#btn-tese").onclick = () => { if (jogo && !ocupado) { eventos = []; jogo.ativarTese("voce"); render(); } };
$("#btn-start-match").onclick = iniciarPartida;
$("#btn-restart").onclick = () => { $("#overlay").classList.remove("open"); novoJogo(); };
addEventListener("resize", () => requestAnimationFrame(desenharSetas));
document.addEventListener("keydown", e => {
  if (e.key === "Escape") { $("#inspector").classList.remove("open"); fecharTransformacao(); }
});
/* gancho de QA: estado e ações sem depender de clique em pixel */
window.AcervoUIV2 = { get jogo() { return jogo; }, get modo() { return modo; },
  get ocupado() { return ocupado; }, pausaIA, novoJogo, render };
novoJogo();
})();
