/* § ACERVO v2 — áudio: SFX sintetizados em camadas + música de fundo baixa.
   Sem arquivos, sem canvas, sem animação: zero flicker e zero download.
   - Desbloqueio só no primeiro gesto (autoplay-safe).
   - Master -> compressor -> destino; SFX e música em ganhos separados;
     reverb de arquivo (impulso gerado) como send dos SFX melódicos.
   - Música: pad + dedilhado em Ré dórico, loop por agendador lookahead,
     ganho baixo e ducking automático nos impactos/Tese/Mito.
   - Controle flutuante próprio (mute, volume, música), persistido. */
(function () {
"use strict";
const LS = "acervo-audio-v2";
let prefs = { mudo: false, volume: 0.7, musica: true };
try { Object.assign(prefs, JSON.parse(localStorage.getItem(LS) || "{}")); } catch (e) {}
const salvar = () => { try { localStorage.setItem(LS, JSON.stringify(prefs)); } catch (e) {} };

let ctx = null, master, sfxGain, musGain, reverb, noiseBuf;
const buffers = {}; /* amostras reais CC0 (audio/*.ogg, ver CREDITOS.md) */
const AMOSTRAS = ["carta","draw","embaralhar","virar","desvirar","turno","erro","vitoria","ataque","dano","papel","clique","marco","mito","cura","madeira"];
function carregarAmostras(){ if(!/^https?:$/.test(location.protocol)) return; for(const n of AMOSTRAS){ if(buffers[n]) continue; fetch("audio/"+n+".ogg").then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>ctx.decodeAudioData(b)).then(buf=>buffers[n]=buf).catch(()=>{}); } }
function amostra(nome,ganho,rate,atraso){ const buf=buffers[nome]; if(!buf||!ctx) return false; const src=ctx.createBufferSource(); src.buffer=buf; src.playbackRate.value=(rate||1)*(0.96+Math.random()*0.08); const g=ctx.createGain(); g.gain.value=ganho||0.8; src.connect(g); g.connect(sfxGain); src.start(ctx.currentTime+(atraso||0)); return true; }
let musicaTimer = null, proxNota = 0, passo = 0;
const ultimo = {}; /* throttle por tipo de evento */

function garantirCtx() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume().catch(() => {}); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18; comp.knee.value = 24; comp.ratio.value = 8;
  comp.attack.value = 0.003; comp.release.value = 0.24;
  comp.connect(ctx.destination);
  master = ctx.createGain(); master.connect(comp);
  sfxGain = ctx.createGain(); sfxGain.gain.value = 0.9; sfxGain.connect(master);
  musGain = ctx.createGain(); musGain.gain.value = 0; musGain.connect(master);
  /* reverb de sala de arquivo: ruído decrescente estéreo, 1.6s */
  reverb = ctx.createConvolver();
  const len = Math.floor(ctx.sampleRate * 1.6);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < len; i++)
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
  }
  reverb.buffer = ir;
  const revGain = ctx.createGain(); revGain.gain.value = 0.32;
  reverb.connect(revGain); revGain.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  aplicarVolume(); carregarAmostras();
  if (prefs.musica && !prefs.mudo) iniciarMusica();
  return ctx;
}
function aplicarVolume() {
  if (!master) return;
  master.gain.setTargetAtTime(prefs.mudo ? 0 : prefs.volume, ctx.currentTime, 0.03);
  if (!prefs.musica || prefs.mudo) pararMusica();
  else if (ctx && !musicaTimer) iniciarMusica();
}

/* ---------- primitivas ---------- */
function tom(o) {
  if (!ctx) return;
  const t = ctx.currentTime + (o.atraso || 0);
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = o.tipo || "sine";
  osc.frequency.setValueAtTime(o.f0, t);
  if (o.f1) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), t + o.dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(o.ganho, t + (o.ataque || 0.005));
  g.gain.exponentialRampToValueAtTime(0.0008, t + o.dur);
  let no = osc;
  if (o.filtro) {
    const f = ctx.createBiquadFilter();
    f.type = o.filtroTipo || "lowpass"; f.frequency.value = o.filtro; f.Q.value = o.q || 0.7;
    osc.connect(f); no = f;
  }
  no.connect(g); g.connect(o.destino || sfxGain);
  if (o.reverb) g.connect(reverb);
  osc.start(t); osc.stop(t + o.dur + 0.05);
}
function ruido(o) {
  if (!ctx) return;
  const t = ctx.currentTime + (o.atraso || 0);
  const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  src.playbackRate.value = o.rate || 1;
  const f = ctx.createBiquadFilter();
  f.type = o.filtroTipo || "bandpass";
  f.frequency.setValueAtTime(o.f0 || 1200, t);
  if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + o.dur);
  f.Q.value = o.q || 0.9;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(o.ganho, t + (o.ataque || 0.01));
  g.gain.exponentialRampToValueAtTime(0.0008, t + o.dur);
  src.connect(f); f.connect(g); g.connect(o.destino || sfxGain);
  if (o.reverb) g.connect(reverb);
  src.start(t, Math.random() * 0.5); src.stop(t + o.dur + 0.05);
}
const sino = (freq, ganho, atraso, dur) => {
  tom({ f0: freq, dur: dur || 1.1, ganho, atraso, reverb: true });
  tom({ f0: freq * 2.76, dur: (dur || 1.1) * 0.45, ganho: ganho * 0.32, atraso, reverb: true });
  tom({ f0: freq * 5.4, dur: 0.22, ganho: ganho * 0.1, atraso });
};
const papel = (ganho, atraso) =>
  ruido({ dur: 0.16, f0: 2600, f1: 900, q: 0.6, ganho, atraso });
function duck(segundos) {
  if (!ctx || !musicaTimer) return;
  const t = ctx.currentTime, alvo = MUSICA_GANHO;
  musGain.gain.cancelScheduledValues(t);
  musGain.gain.setTargetAtTime(alvo * 0.35, t, 0.03);
  musGain.gain.setTargetAtTime(alvo, t + (segundos || 0.7), 0.45);
}

/* ---------- SFX (significado, não beep) ---------- */
const SFX = {
  clique() { tom({ f0: 740, f1: 520, tipo: "triangle", dur: 0.07, ganho: 0.10 }); },
  selecionar() { tom({ f0: 880, dur: 0.09, ganho: 0.07, reverb: true }); },
  erro() {
    tom({ f0: 196, tipo: "square", dur: 0.16, ganho: 0.05, filtro: 700 });
    tom({ f0: 147, tipo: "square", dur: 0.2, ganho: 0.05, filtro: 600, atraso: 0.09 });
  },
  comprar() { papel(0.16); ruido({ dur: 0.22, f0: 900, f1: 2400, q: 0.5, ganho: 0.06, atraso: 0.03 }); },
  embaralhar() { for (let i = 0; i < 5; i++) papel(0.13, i * 0.07); },
  jogar() { /* carta pousa na mesa: papel + baque de madeira */
    papel(0.14);
    tom({ f0: 210, f1: 95, tipo: "triangle", dur: 0.14, ganho: 0.20, atraso: 0.05 });
    ruido({ dur: 0.07, f0: 700, filtroTipo: "lowpass", ganho: 0.10, atraso: 0.05 });
  },
  entrar() { SFX.jogar(); sino(659, 0.05, 0.07, 0.7); },
  canalizar() { sino(523, 0.07, 0, 0.8); sino(784, 0.05, 0.09, 0.9); },
  virar() { ruido({ dur: 0.06, f0: 1500, ganho: 0.08 }); tom({ f0: 330, f1: 262, tipo: "triangle", dur: 0.09, ganho: 0.08 }); },
  desvirar() { tom({ f0: 392, f1: 523, tipo: "triangle", dur: 0.11, ganho: 0.07 }); },
  reciclar() { /* Fonte vira Evidência: brilho ascendente */
    [880, 1175, 1568].forEach((f, i) => sino(f, 0.045, i * 0.06, 0.7));
  },
  atacar() { /* voo da carta: whoosh */
    ruido({ dur: 0.34, f0: 500, f1: 2600, q: 1.4, ganho: 0.13 });
  },
  bloquear() { /* escudo: clang metálico contido */
    tom({ f0: 1244, dur: 0.28, ganho: 0.07, reverb: true });
    tom({ f0: 1866, dur: 0.18, ganho: 0.04, reverb: true });
    ruido({ dur: 0.05, f0: 3400, q: 2, ganho: 0.08 });
  },
  impacto(qtd, direto) {
    duck(direto ? 1.1 : 0.7);
    const forca = Math.min(1, 0.55 + (qtd || 1) * 0.09);
    tom({ f0: 160, f1: 42, dur: 0.3, ganho: 0.42 * forca });
    tom({ f0: 82, f1: 38, dur: 0.42, ganho: 0.30 * forca });
    ruido({ dur: 0.16, f0: 900, f1: 220, filtroTipo: "lowpass", ganho: 0.22 * forca });
    ruido({ dur: 0.05, f0: 3200, q: 1, ganho: 0.10 * forca }); /* estalo */
    if (direto) sino(196, 0.10, 0.02, 1.4); /* sino grave na Memória */
  },
  destruida() {
    ruido({ dur: 0.4, f0: 1600, f1: 240, q: 0.6, ganho: 0.16 });
    tom({ f0: 220, f1: 65, tipo: "triangle", dur: 0.4, ganho: 0.16, atraso: 0.03 });
    papel(0.10, 0.12);
  },
  cura() { [523, 659, 784].forEach((f, i) =>
    tom({ f0: f, tipo: "triangle", dur: 0.5, ganho: 0.07, atraso: i * 0.09, reverb: true })); },
  buff() { tom({ f0: 440, f1: 880, tipo: "triangle", dur: 0.28, ganho: 0.09, reverb: true }); },
  habilidade() { /* pena e tinta: risco + sparkle */
    ruido({ dur: 0.2, f0: 3800, f1: 5200, q: 2.5, ganho: 0.045 });
    sino(1047, 0.06, 0.08, 0.9);
  },
  tese() {
    duck(1.6);
    sino(262, 0.14, 0, 2.2); sino(392, 0.08, 0.12, 2.0); sino(523, 0.07, 0.24, 1.8);
    tom({ f0: 65, dur: 1.6, ganho: 0.16, ataque: 0.08 });
  },
  transformar() {
    duck(1.4);
    [392, 523, 659, 784, 1047].forEach((f, i) => sino(f, 0.07, i * 0.09, 1.3));
    ruido({ dur: 0.7, f0: 700, f1: 4200, q: 1.2, ganho: 0.06, reverb: true });
  },
  sacrificio() { tom({ f0: 330, f1: 110, tipo: "sawtooth", dur: 0.5, ganho: 0.06, filtro: 900, reverb: true }); },
  exilar() { ruido({ dur: 0.45, f0: 3000, f1: 500, q: 1.6, ganho: 0.09, reverb: true }); },
  buscar() { papel(0.12); papel(0.10, 0.13); sino(784, 0.04, 0.2, 0.6); },
  turnoSeu() { sino(523, 0.08, 0, 0.9); sino(784, 0.08, 0.14, 1.1); },
  turnoDela() { sino(392, 0.06, 0, 0.9); sino(330, 0.06, 0.14, 1.0); },
  vitoria() {
    duck(3);
    [523, 659, 784, 1047].forEach((f, i) => sino(f, 0.11, i * 0.16, 1.8));
    tom({ f0: 131, dur: 2.2, ganho: 0.14, ataque: 0.05, atraso: 0.5 });
  },
  derrota() {
    duck(3);
    [392, 330, 262, 196].forEach((f, i) =>
      tom({ f0: f, tipo: "triangle", dur: 0.8, ganho: 0.10, atraso: i * 0.22, reverb: true }));
  },
};
const SAMPLE_MAP = { clique:["clique",.5], selecionar:["clique",.35,1.3], erro:["erro",.7],
 comprar:["draw",.9], embaralhar:["embaralhar",.9], jogar:["carta",.95], entrar:["carta",.9],
 canalizar:["marco",.45,1.25], virar:["virar",.8], desvirar:["desvirar",.8], reciclar:["marco",.5,1.5],
 atacar:["ataque",.75,1.15], bloquear:["marco",.65,.8], destruida:["dano",.9,.72],
 cura:["cura",.8], buff:["marco",.5,1.35], habilidade:["papel",.7,1.1], tese:["mito",.95,.9],
 transformar:["mito",1,1.05], sacrificio:["dano",.7,.6], exilar:["papel",.7,.7], buscar:["papel",.8],
 turnoSeu:["turno",.8], turnoDela:["turno",.6,.82], vitoria:["vitoria",.95], derrota:["erro",.8,.75] };
function tocar(nome, a, b) {
  if (prefs.mudo || !SFX[nome]) return;
  if (!garantirCtx()) return;
  try {
    if (nome === "impacto") { /* amostra real de pancada + sub sintetizado */
      const forca = Math.min(1, .55 + (a || 1) * .09);
      amostra(b ? "ataque" : "dano", .95 * forca, b ? .8 : .92 + Math.random() * .16);
      amostra("madeira", .55 * forca, .9, .015);
    } else if (SAMPLE_MAP[nome]) {
      const [arq, g, r] = SAMPLE_MAP[nome]; amostra(arq, g, r);
      if (nome === "jogar" || nome === "entrar") amostra("madeira", .5, 1, .045);
    }
    SFX[nome](a, b); /* camada sintetizada por baixo, nunca sozinha */
  } catch (e) { /* som nunca quebra o jogo */ }
}
/* eventos do motor -> SFX. Dano fica fora: o impacto toca sincronizado
   com a animação de voo (ui.js chama AcervoSom.impacto no contato). */
const MAPA = {
  comprar: "comprar", jogar: "jogar", entrar: "entrar",
  canalizar: "canalizar", "virar-fonte": "virar", "virar-criatura": "virar",
  "reciclar-fonte": "reciclar", desvirar: "desvirar", "desvirar-fontes": "desvirar",
  atacar: "atacar", bloquear: "bloquear", destruida: "destruida",
  cura: "cura", "cura-jogador": "cura", buff: "buff",
  habilidade: "habilidade", "habilidade-carta": "habilidade", tese: "tese",
  transformar: "transformar", sacrificio: "sacrificio", exilar: "exilar",
  "devolver-mao": "comprar", descartar: "comprar", buscar: "buscar",
  "olhar-topo": "buscar", pressagio: "buscar", "revelar-mao": "buscar",
  "lenda-duplicada": "erro",
};
function evento(tipo, dados) {
  if (prefs.mudo) return;
  if (tipo === "turno") {
    if (dados && dados.turno > 1) tocar(dados.jogador === "voce" ? "turnoSeu" : "turnoDela");
    return;
  }
  if (tipo === "vitoria") { tocar(dados && dados.vencedor === "voce" ? "vitoria" : "derrota"); return; }
  const nome = MAPA[tipo];
  if (!nome) return;
  const agora = performance.now();
  if (agora - (ultimo[nome] || 0) < 90) return; /* rajada vira um som só */
  ultimo[nome] = agora;
  tocar(nome);
}

/* ---------- música de fundo: Ré dórico, pad + dedilhado, bem baixa ---------- */
const MUSICA_GANHO = 0.16; /* sobre o master; pad/dedilhado já são suaves */
const ACORDES = [ /* Dm9, Bb maj7, F, C(add9) — arquivo, não batalha */
  { pad: [146.83, 220.0, 349.23, 440.0], notas: [587.33, 698.46, 880.0, 1046.5] },
  { pad: [116.54, 174.61, 293.66, 440.0], notas: [466.16, 587.33, 698.46, 880.0] },
  { pad: [174.61, 261.63, 349.23, 523.25], notas: [698.46, 880.0, 1046.5, 1318.5] },
  { pad: [130.81, 196.0, 329.63, 493.88], notas: [523.25, 659.25, 783.99, 987.77] },
];
const PADRAO = [0, null, 2, null, 1, null, 3, 2, 0, null, 2, 1, null, 3, null, null];
const PASSO_S = 0.62; /* colcheia lenta; acorde a cada 16 passos (~10s) */
function agendarPasso(p, quando) {
  const acorde = ACORDES[Math.floor(p / 16) % ACORDES.length];
  const atraso = Math.max(0, quando - ctx.currentTime);
  if (p % 16 === 0) /* pad do acorde, ataque lento */
    for (const f of acorde.pad)
      tom({ f0: f, tipo: "triangle", dur: PASSO_S * 17, ganho: 0.028,
        ataque: 2.4, atraso, destino: musGain, filtro: 900 });
  const idx = PADRAO[p % 16];
  if (idx != null) /* dedilhado tipo alaúde/caixa de música */
    tom({ f0: acorde.notas[idx], dur: 1.5, ganho: 0.05, atraso,
      destino: musGain, reverb: true });
  if (p % 32 === 24) /* sino distante, raro */
    tom({ f0: 1174.66, dur: 2.4, ganho: 0.016, atraso, destino: musGain, reverb: true });
}
function iniciarMusica() {
  if (!ctx || musicaTimer || prefs.mudo || !prefs.musica) return;
  musGain.gain.setTargetAtTime(MUSICA_GANHO, ctx.currentTime, 1.2);
  proxNota = ctx.currentTime + 0.1; passo = 0;
  musicaTimer = setInterval(() => {
    if (!ctx || document.hidden) { /* aba oculta: não acumula notas */
      if (ctx) proxNota = Math.max(proxNota, ctx.currentTime + 0.1);
      return;
    }
    while (proxNota < ctx.currentTime + 0.35) {
      agendarPasso(passo, proxNota);
      proxNota += PASSO_S; passo++;
    }
  }, 120);
}
function pararMusica() {
  if (musicaTimer) { clearInterval(musicaTimer); musicaTimer = null; }
  if (ctx && musGain) musGain.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
}

/* ---------- controle flutuante (mute / volume / música) ---------- */
function montarControle() {
  if (document.getElementById("acervo-som")) return;
  const st = document.createElement("style");
  st.textContent = `
  #acervo-som{position:fixed;right:10px;bottom:10px;z-index:200;display:flex;
    align-items:center;gap:8px;padding:7px 10px;border-radius:999px;
    background:rgba(24,17,10,.88);border:1px solid #a9822f;color:#f0dfba;
    font:600 13px/1 system-ui,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.45);
    backdrop-filter:blur(4px)}
  #acervo-som button{background:none;border:0;color:inherit;font:inherit;
    cursor:pointer;padding:4px 2px;min-width:34px;min-height:34px}
  #acervo-som button:focus-visible{outline:2px solid #ffd970;border-radius:8px}
  #acervo-som input[type=range]{width:82px;accent-color:#d8ab3e;cursor:pointer}
  #acervo-som .rotulo{opacity:.75;font-weight:500}
  @media(max-width:640px){#acervo-som{right:6px;bottom:6px;padding:5px 8px}
    #acervo-som input[type=range]{width:58px}}`;
  document.head.appendChild(st);
  const el = document.createElement("div");
  el.id = "acervo-som"; el.setAttribute("role", "group");
  el.setAttribute("aria-label", "Som do jogo");
  el.innerHTML = `
    <button id="som-mudo" aria-pressed="${prefs.mudo}"
      title="Silenciar / ativar som">${prefs.mudo ? "🔇" : "🔊"}</button>
    <input id="som-volume" type="range" min="0" max="100" step="1"
      value="${Math.round(prefs.volume * 100)}" aria-label="Volume">
    <button id="som-musica" aria-pressed="${prefs.musica}"
      title="Música de fundo ligada/desligada">🎵<span class="rotulo">${prefs.musica ? " on" : " off"}</span></button>`;
  document.body.appendChild(el);
  el.querySelector("#som-mudo").onclick = e => {
    prefs.mudo = !prefs.mudo; salvar();
    e.currentTarget.textContent = prefs.mudo ? "🔇" : "🔊";
    e.currentTarget.setAttribute("aria-pressed", prefs.mudo);
    if (!prefs.mudo) { garantirCtx(); tocar("clique"); }
    aplicarVolume();
  };
  el.querySelector("#som-volume").oninput = e => {
    prefs.volume = +e.target.value / 100;
    if (prefs.volume > 0 && prefs.mudo) {
      prefs.mudo = false;
      const b = el.querySelector("#som-mudo");
      b.textContent = "🔊"; b.setAttribute("aria-pressed", "false");
    }
    salvar(); garantirCtx(); aplicarVolume();
  };
  el.querySelector("#som-musica").onclick = e => {
    prefs.musica = !prefs.musica; salvar();
    e.currentTarget.setAttribute("aria-pressed", prefs.musica);
    e.currentTarget.querySelector(".rotulo").textContent = prefs.musica ? " on" : " off";
    if (prefs.musica && !prefs.mudo) garantirCtx();
    aplicarVolume();
  };
}
/* desbloqueio no primeiro gesto + clique suave nos botões do jogo */
addEventListener("pointerdown", () => { if (!prefs.mudo) garantirCtx(); }, { passive: true });
addEventListener("keydown", () => { if (!prefs.mudo) garantirCtx(); });
document.addEventListener("click", e => {
  if (e.target.closest("#acervo-som")) return;
  if (e.target.closest("button")) tocar("clique");
}, true);
if (document.readyState === "loading")
  document.addEventListener("DOMContentLoaded", montarControle);
else montarControle();

window.AcervoSom = {
  tocar, evento,
  impacto: (qtd, direto) => tocar("impacto", qtd, direto),
  get prefs() { return { ...prefs }; },
  get tocandoMusica() { return !!musicaTimer; },
};
})();
