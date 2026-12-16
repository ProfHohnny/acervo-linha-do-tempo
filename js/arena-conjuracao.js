/* § ACERVO — animações de conjuração e combate estilo MTG Arena.
   Intercepta AcervoEfeitos.evento (carregar DEPOIS de efeitos-triggers.js):
   - jogar/entrar/ficha: a carta sai da mão, cresce no centro com glow
     da cor do Tempo + partículas, segura pra ler e voa até o campo.
   - atacar/bloquear: a criatura avança/recua em direção ao centro com
     rastro; o dano ganha flash de impacto + faíscas no alvo.
   O resto segue pra fila de notificações (legível, lenta) sem duplicar.
   Fila própria sequencial: uma conjuração por vez, sem acelerar na
   rajada; acompanha o controle Lento/Normal/Rápido dos avisos. */
(function () {
"use strict";
const fx = window.AcervoEfeitos;
if (!fx || fx._arena) return;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const slug = n => String(n || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const imgCarta = nome => `img/cartas/${slug(nome)}.jpg`;
const CORES = { "Pré-História":"#e09a3c", "Antiguidade":"#e8c877",
  "Idade Média":"#a678e8", "Idade Moderna":"#4aa3d8",
  "Idade Contemporânea":"#e5484d", "Neutra":"#cbb98a" };
const pool = new Map((window.ACERVO_CARTAS_V2 || []).map(c => [c.nome, c]));
const corDe = (nome, tempo) => CORES[tempo || (pool.get(nome) || {}).tempo] || "#e8c877";
const sleep = ms => new Promise(r => setTimeout(r, reduced ? Math.min(ms, 60) : ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* lento = leitura de verdade; normal/rápido encurtam na mesma régua dos avisos */
const fator = () => fx.velocidadeNotificacoes === "rapido" ? .45
  : fx.velocidadeNotificacoes === "normal" ? .68 : 1;
const dur = ms => Math.round(ms * fator());

const layer = document.createElement("div");
layer.id = "arena-layer"; layer.setAttribute("aria-hidden", "true");
document.body.appendChild(layer);
const por = (cor, el) => { el.style.setProperty("--arena-cor", cor); layer.appendChild(el); return el; };
const centro = r => r ? { x:r.left + r.width / 2, y:r.top + r.height / 2 }
  : { x:innerWidth / 2, y:innerHeight / 2 };
function rectDe(el) {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return r.width && r.height ? { left:r.left, top:r.top, width:r.width, height:r.height } : null;
}
const rectUid = uid => uid == null ? null
  : rectDe(document.querySelector(`.unit[data-uid="${uid}"]`));
async function esperarRectUid(uid, tentativas) {
  for (let i = 0; i < (tentativas || 24); i++) {
    const r = rectUid(uid);
    if (r) return r;
    await new Promise(r => requestAnimationFrame(r));
  }
  return null;
}
function particulas(c, cor, n, raio) {
  if (reduced) return;
  for (let i = 0; i < n; i++) {
    const p = document.createElement("span"); p.className = "arena-particle";
    p.style.left = c.x + "px"; p.style.top = c.y + "px";
    por(cor, p);
    const a = (i / n) * Math.PI * 2 + Math.random() * .4;
    const dist = (raio || 120) * (.55 + Math.random() * .7);
    p.animate([{ transform:"translate(-50%,-50%) scale(1)", opacity:1 },
      { transform:`translate(${Math.cos(a) * dist - 4}px,${Math.sin(a) * dist - 34}px) scale(.2)`, opacity:0 }],
      { duration:dur(750 + Math.random() * 450), easing:"cubic-bezier(.15,.8,.3,1)" })
      .finished.catch(() => {}).then(() => p.remove());
  }
}
function anel(c, cor, size, ms) {
  const el = document.createElement("span"); el.className = "arena-ring";
  Object.assign(el.style, { left:(c.x - size / 2) + "px", top:(c.y - size / 2) + "px",
    width:size + "px", height:size + "px" });
  por(cor, el);
  if (!reduced) el.animate([{ transform:"scale(.4)", opacity:1 },
    { transform:"scale(1.35)", opacity:0 }], { duration:dur(ms || 650), easing:"ease-out" })
    .finished.catch(() => {}).then(() => el.remove());
  else setTimeout(() => el.remove(), 60);
  return el;
}
function banner(texto, cor, y, ms) {
  const el = document.createElement("div"); el.className = "arena-banner";
  el.textContent = texto; el.style.top = y + "px";
  por(cor, el);
  if (!reduced) el.animate([
    { transform:"translateX(-50%) translateY(14px) scale(.92)", opacity:0 },
    { transform:"translateX(-50%) translateY(0) scale(1)", opacity:1, offset:.16 },
    { transform:"translateX(-50%) translateY(0) scale(1)", opacity:1, offset:.84 },
    { transform:"translateX(-50%) translateY(-10px) scale(.97)", opacity:0 }],
    { duration:dur(ms), easing:"ease-out" })
    .finished.catch(() => {}).then(() => el.remove());
  else setTimeout(() => el.remove(), 60);
  return el;
}

/* ---------- conjuração: mão -> centro (zoom/glow) -> campo ---------- */
async function conjurar(e) {
  const d = e.d, cor = corDe(d.nome, d.tempo);
  const carta = pool.get(d.nome) || {};
  const permanente = ["Personagem","Relíquia","Instituição"].includes(d.tipo || carta.tipo_v2)
    || e.uid != null;
  const origem = rectDe(document.querySelector(d.jogador === "ia" ? "#opp-backs" : "#hand"))
    || { left:innerWidth / 2 - 45, top:innerHeight - 130, width:90, height:126 };
  const o = centro(origem);
  const W = clamp(Math.min(innerWidth * .34, innerHeight * .34), 150, 248);
  const H = W * 1.4;
  const cx = innerWidth / 2, cy = innerHeight * .44;
  const dim = document.createElement("div"); dim.className = "arena-dim";
  layer.appendChild(dim);
  const halo = document.createElement("span"); halo.className = "arena-halo";
  const hs = W * 2.5;
  Object.assign(halo.style, { left:(cx - hs / 2) + "px", top:(cy - hs / 2) + "px",
    width:hs + "px", height:hs + "px" });
  por(cor, halo);
  const wrap = document.createElement("div"); wrap.className = "arena-cast";
  wrap.style.width = W + "px"; wrap.style.height = H + "px";
  wrap.style.setProperty("--arena-cor", cor);
  wrap.innerHTML = `<img src="${imgCarta(d.nome)}" alt="">`;
  layer.appendChild(wrap);
  const de = `translate(${o.x - W / 2}px,${o.y - H / 2}px) rotate(${d.jogador === "ia" ? 5 : -5}deg) scale(${clamp(origem.width / W, .28, .6)})`;
  const meio = `translate(${cx - W / 2}px,${cy - H / 2}px) rotate(0deg) scale(1)`;
  const rotulo = d.jogador === "ia" ? `Oponente conjura ${d.nome}` : d.nome;
  if (reduced) {
    wrap.style.transform = meio;
    await sleep(500);
    wrap.remove(); halo.remove(); dim.remove();
    return;
  }
  dim.animate([{ opacity:0 }, { opacity:1 }], { duration:dur(380), fill:"forwards" });
  halo.animate([{ transform:"scale(.55)", opacity:0 },
    { transform:"scale(1)", opacity:1, offset:.35 },
    { transform:"scale(1.12)", opacity:.85 }], { duration:dur(1500), easing:"ease-out", fill:"forwards" });
  /* 1) voo da mão pro centro crescendo, com leve overshoot de Arena */
  await wrap.animate([
    { transform:de, opacity:.35 },
    { transform:`translate(${cx - W / 2}px,${cy - H / 2 - 16}px) rotate(-1.2deg) scale(1.06)`, opacity:1, offset:.78 },
    { transform:meio, opacity:1 }],
    { duration:dur(500), easing:"cubic-bezier(.22,.9,.28,1)", fill:"forwards" }).finished.catch(() => {});
  particulas({ x:cx, y:cy }, cor, 22, W * .78);
  anel({ x:cx, y:cy }, cor, W * 1.5, 720);
  banner(rotulo, cor, Math.min(innerHeight - 64, cy + H / 2 + 16), 1300);
  /* 2) segura grande no centro pra ler nome/custo/texto */
  await wrap.animate([
    { transform:meio },
    { transform:`translate(${cx - W / 2}px,${cy - H / 2 - 7}px) scale(1.025)` },
    { transform:meio }],
    { duration:dur(780), easing:"ease-in-out", fill:"forwards" }).finished.catch(() => {});
  /* 3) voo até o campo (permanente) ou resolução no centro (documento) */
  const destino = permanente && e.uid != null ? await esperarRectUid(e.uid) : null;
  dim.animate([{ opacity:1 }, { opacity:0 }], { duration:dur(520), fill:"forwards" });
  halo.animate([{ opacity:.85 }, { opacity:0 }], { duration:dur(520), fill:"forwards" });
  if (destino) {
    const t = centro(destino);
    const escala = clamp(destino.width / W, .3, .85);
    await wrap.animate([
      { transform:meio, opacity:1 },
      { transform:`translate(${(cx + t.x) / 2 - W / 2}px,${Math.min(cy, t.y) - H / 2 - 42}px) rotate(2.5deg) scale(${Math.max(escala, .62)})`, opacity:1, offset:.55 },
      { transform:`translate(${t.x - W / 2}px,${t.y - H / 2}px) rotate(0deg) scale(${escala})`, opacity:1 }],
      { duration:dur(520), easing:"cubic-bezier(.3,.75,.3,1)", fill:"forwards" }).finished.catch(() => {});
    /* pouso: anel + partículas no slot, carta real aparece por baixo */
    anel(t, cor, Math.max(destino.width, destino.height) * 1.35, 620);
    particulas(t, cor, 16, destino.width * .95);
    const el = document.querySelector(`.unit[data-uid="${e.uid}"]`);
    if (el) el.animate([{ transform:"scale(1.14)" }, { transform:"scale(1)" }],
      { duration:dur(380), easing:"ease-out" });
    await wrap.animate([{ opacity:1 }, { opacity:0 }],
      { duration:dur(240), fill:"forwards" }).finished.catch(() => {});
  } else {
    /* documento: estoura em partículas no centro, efeito resolve em seguida */
    particulas({ x:cx, y:cy }, cor, 30, W);
    anel({ x:cx, y:cy }, cor, W * 1.7, 700);
    await wrap.animate([
      { transform:meio, opacity:1 },
      { transform:`translate(${cx - W / 2}px,${cy - H / 2 - 26}px) scale(1.1)`, opacity:0 }],
      { duration:dur(560), easing:"ease-in", fill:"forwards" }).finished.catch(() => {});
  }
  wrap.remove(); halo.remove(); dim.remove();
}

/* ---------- combate: avanço do atacante / interceptação / impacto ---------- */
async function avancar(e, bloquear) {
  const d = e.d;
  const uid = bloquear ? d.bloqueador : d.atacante;
  const r = rectUid(uid);
  if (!r || reduced) return;
  const cor = bloquear ? "#38b6d3" : "#e5484d";
  const el = document.querySelector(`.unit[data-uid="${uid}"]`);
  const c = centro(r);
  /* direção: atacante avança pro centro; bloqueador sobe/desce pra interceptar */
  const dy = (innerHeight * .46 - c.y) * (bloquear ? .34 : .42);
  if (el) el.animate([
    { transform:"translateY(0) scale(1)" },
    { transform:`translateY(${dy * .35}px) scale(1.05)`, offset:.3 },
    { transform:`translateY(${dy}px) scale(1.1)`, offset:.62 },
    { transform:`translateY(${dy * .82}px) scale(1.06)` }],
    { duration:dur(780), easing:"cubic-bezier(.25,.9,.3,1)", fill:"forwards" });
  anel({ x:c.x, y:c.y + dy }, cor, Math.max(r.width, r.height) * 1.3, 700);
  particulas({ x:c.x, y:c.y + dy * .7 }, cor, 10, r.width * .8);
  banner(bloquear ? `🛡 ${d.nome} bloqueia ${d.atacanteNome || ""}`.trim()
    : `⚔ ${d.nome} ataca`, cor,
    clamp(c.y + dy - r.height * .72, 56, innerHeight - 70), 1250);
  await sleep(dur(780));
}
function impacto(e) {
  const d = e.d;
  const r = rectUid(d.alvo) || rectDe(document.querySelector(
    d.jogador === "ia" ? "#life-foe" : "#life-me"));
  if (!r || reduced) return;
  const cor = "#ff6b5e", c = centro(r);
  const flash = document.createElement("div"); flash.className = "arena-impact-flash";
  por(cor, flash);
  flash.animate([{ opacity:0 }, { opacity:1, offset:.22 }, { opacity:0 }],
    { duration:dur(520), easing:"ease-out" })
    .finished.catch(() => {}).then(() => flash.remove());
  for (let i = 0; i < 16; i++) {
    const s = document.createElement("span"); s.className = "arena-spark";
    s.style.left = c.x + "px"; s.style.top = c.y + "px";
    por(cor, s);
    const a = (i / 16) * Math.PI * 2 + Math.random() * .3;
    const dist = 52 + Math.random() * 84;
    s.animate([{ transform:`translate(-50%,-50%) rotate(${a + Math.PI / 2}rad) scaleY(.4)`, opacity:1 },
      { transform:`translate(${Math.cos(a) * dist - 2}px,${Math.sin(a) * dist - 11}px) rotate(${a + Math.PI / 2}rad) scaleY(1.15)`, opacity:0 }],
      { duration:dur(480 + Math.random() * 220), easing:"cubic-bezier(.15,.8,.3,1)" })
      .finished.catch(() => {}).then(() => s.remove());
  }
  anel(c, cor, Math.max(r.width, r.height) * 1.45, 560);
}

/* ---------- fila sequencial + interceptação ---------- */
let fila = [], rodando = false, pendenteJogar = null, pendenteTimer = null;
async function processar() {
  if (rodando) return;
  rodando = true;
  while (fila.length) {
    const item = fila.shift();
    try { await item.fn(); } catch (err) { /* animação nunca quebra a partida */ }
    if (fila.length) await sleep(dur(160));
  }
  rodando = false;
}
const enfileirar = fn => { fila.push({ fn }); processar(); };
const eventoOriginal = fx.evento.bind(fx);
fx.evento = function (t, d) {
  d = d || {};
  if (t === "jogar") {
    /* espera o "entrar" do mesmo tick pra saber o uid/slot de destino;
       documento não entra: conjura e resolve no centro */
    pendenteJogar = { d, uid:null };
    clearTimeout(pendenteTimer);
    pendenteTimer = setTimeout(() => {
      const p = pendenteJogar; pendenteJogar = null;
      if (p) enfileirar(() => conjurar(p));
    }, reduced ? 0 : 90);
    return; /* sem chip trivial duplicado: a conjuração É o aviso */
  }
  if (t === "entrar" || t === "ficha") {
    if (pendenteJogar && pendenteJogar.d.nome === d.nome) {
      pendenteJogar.uid = d.alvo;
      clearTimeout(pendenteTimer);
      const p = pendenteJogar; pendenteJogar = null;
      enfileirar(() => conjurar(p));
    } else {
      enfileirar(() => conjurar({ d:{ ...d, tipo:"Personagem" }, uid:d.alvo }));
    }
    return;
  }
  if (t === "atacar" || t === "bloquear") {
    enfileirar(() => avancar({ d }, t === "bloquear"));
    return; /* banner + avanço substituem o chip trivial */
  }
  if (t === "dano" || t === "dano-jogador") impacto({ d });
  eventoOriginal(t, d);
};
fx._arena = true;
window.AcervoArena = {
  get fila() { return fila.length + (rodando ? 1 : 0) + (pendenteJogar ? 1 : 0); },
  get rodando() { return rodando; },
  limpar() { fila = []; pendenteJogar = null; clearTimeout(pendenteTimer);
    layer.replaceChildren(); },
  /* QA/demonstração: conjura uma carta pelo nome sem mexer no motor */
  conjurarDemo: nome => enfileirar(() => conjurar({
    d:{ nome, jogador:"voce", tipo:(pool.get(nome) || {}).tipo_v2 }, uid:null })),
};
})();
