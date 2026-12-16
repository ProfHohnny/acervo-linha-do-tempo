/* Acervo — arquivos públicos em audio/ quando existirem, fallback sintetizado Web Audio.
   Expõe window.AcervoSom = { tocar(tipo), alternarMudo(), estaMudo(), desbloquear() }
   Tudo protegido: se o AudioContext faltar ou estiver bloqueado, o jogo segue mudo. */
(function () {
  "use strict";
  var ctx = null, master = null, ruidoBuffer = null, ambiente = null;
  var IMPACTO_ATAQUE = 0.46, ultimoAtaque = -9999;
  var CHAVE = "acervo-mudo";
  var mudo = false;
  try { mudo = localStorage.getItem(CHAVE) === "1"; } catch (e) { /* sem storage */ }

  function garantirContexto() {
    if (ctx) return ctx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.42;
      /* cadeia AA: compressor (cola) + reverb de sala de arquivo gerado */
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .18;
      master.connect(comp); comp.connect(ctx.destination);
      try {
        var conv = ctx.createConvolver(), irLen = Math.floor(ctx.sampleRate * 1.6);
        var ir = ctx.createBuffer(2, irLen, ctx.sampleRate);
        for (var ch = 0; ch < 2; ch++) {
          var d = ir.getChannelData(ch);
          for (var j = 0; j < irLen; j++) d[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / irLen, 2.6);
        }
        conv.buffer = ir;
        var molhado = ctx.createGain(); molhado.gain.value = .16;
        master.connect(conv); conv.connect(molhado); molhado.connect(comp);
      } catch (e2) { /* sem reverb, segue seco */ }
      var len = ctx.sampleRate;
      ruidoBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      var dados = ruidoBuffer.getChannelData(0);
      for (var i = 0; i < len; i++) dados[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; }
    return ctx;
  }

  function desbloquear() {
    try {
      var c = garantirContexto();
      if (c && c.state === "suspended") c.resume();
    } catch (e) { /* ignora */ }
  }
  try {
    ["pointerdown", "touchstart", "keydown"].forEach(function (ev) {
      window.addEventListener(ev, desbloquear, { passive: true });
    });
  } catch (e) { /* ambiente sem janela */ }

  function tom(freq, inicio, dur, tipo, volume, deslizaPara) {
    var osc = ctx.createOscillator(), g = ctx.createGain();
    var t0 = ctx.currentTime + inicio;
    osc.type = tipo || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (deslizaPara) osc.frequency.exponentialRampToValueAtTime(deslizaPara, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(volume || 0.5, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    if (ctx.createStereoPanner) { var p = ctx.createStereoPanner(); p.pan.value = (Math.random() - .5) * .35; g.connect(p); p.connect(master); }
    else g.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  function ruido(inicio, dur, volume, filtroFreq, tipoFiltro) {
    if (!ruidoBuffer) return;
    var src = ctx.createBufferSource(); src.buffer = ruidoBuffer;
    src.loop = true;
    var filtro = ctx.createBiquadFilter();
    filtro.type = tipoFiltro || "bandpass";
    filtro.frequency.value = filtroFreq || 1200;
    var g = ctx.createGain();
    var t0 = ctx.currentTime + inicio;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(volume || 0.3, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filtro); filtro.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + dur + 0.05);
  }

  var EFEITOS = {
    clique: function () { tom(660, 0, 0.07, "triangle", 0.25); },
    comprar: function () { /* draw: papel deslizando do deck pra mão */
      ruido(0, 0.26, 0.32, 3400, "bandpass"); ruido(0.06, 0.2, 0.22, 1900, "bandpass");
      tom(520, 0.16, 0.1, "triangle", 0.1, 780); },
    buscar: function () { /* leque de cartas sendo folheado */
      for (var i = 0; i < 6; i++) ruido(i * 0.055, 0.09, 0.2, 2400 + i * 350, "bandpass");
      tom(784, 0.36, 0.16, "triangle", 0.2); tom(1047, 0.44, 0.2, "triangle", 0.18); },
    topo: function () { /* revelar: virada seca + brilho curto */
      ruido(0, 0.12, 0.3, 3000, "bandpass"); tom(880, 0.08, 0.22, "sine", 0.22, 1319);
      tom(1760, 0.14, 0.18, "sine", 0.1); },
    canalizar: function (dados) { /* fichas de Fonte pousando, 1 por Fonte */
      var n = Math.min(4, (dados && dados.quantidade) || 2);
      for (var i = 0; i < n; i++) {
        tom(1568 + i * 220, i * 0.09, 0.18, "sine", 0.2);
        ruido(i * 0.09, 0.06, 0.12, 5200, "highpass");
      } },
    jogar: function () { ruido(0, 0.2, 0.34, 2600, "bandpass"); tom(180, 0.1, 0.2, "sine", 0.6, 90); ruido(0.1, 0.08, 0.28, 700, "lowpass"); },
    atacar: function () { /* sincronizado com .anim-atacar (.95s, batida aos 48% = .46s):
       carta recua, voa com whoosh e só bate no impacto */
      ruido(0.12, 0.34, 0.34, 900, "bandpass"); ruido(0.24, 0.24, 0.42, 2200, "bandpass");
      tom(320, 0.16, 0.3, "sine", 0.08, 720);
      tom(150, IMPACTO_ATAQUE, 0.34, "sine", 0.95, 46);
      ruido(IMPACTO_ATAQUE, 0.18, 0.55, 480, "lowpass");
      ruido(IMPACTO_ATAQUE + 0.02, 0.12, 0.3, 2600, "bandpass");
      tom(82, IMPACTO_ATAQUE + 0.03, 0.42, "triangle", 0.45, 41); },
    dano: function (dados) { /* impacto escala com a quantidade (1..7+) */
      var q = Math.max(1, Math.min(7, (dados && dados.quantidade) || 2));
      var v = 0.4 + q * 0.09;
      tom(150 - q * 9, 0, 0.24 + q * 0.035, "sine", Math.min(0.95, v), 48);
      ruido(0, 0.12 + q * 0.02, Math.min(0.6, 0.22 + q * 0.06), 620 - q * 40, "lowpass");
      if (q >= 4) { ruido(0.05, 0.22, 0.34, 900, "bandpass"); tom(82, 0.04, 0.4, "triangle", 0.5, 41); }
      if (dados && dados.nocaute) tom(65, 0.12, 0.5, "sine", 0.6, 33); },
    nocaute: function () {
      tom(196, 0, 0.5, "triangle", 0.5, 65); ruido(0.02, 0.4, 0.32, 350, "lowpass");
      tom(98, 0.18, 0.55, "sine", 0.5, 49);
    },
    marco: function () { tom(2093, 0, 0.22, "sine", 0.32); tom(2637, 0.03, 0.3, "sine", 0.26); [523, 659, 784, 1047].forEach(function (f, i) { tom(f, 0.06 + i * 0.09, 0.42, "triangle", 0.4); }); },
    evoluir: function () {
      [392, 523, 659, 784, 1047, 1319].forEach(function (f, i) { tom(f, i * 0.07, 0.4, "sine", 0.36); });
      ruido(0, 0.5, 0.1, 4000, "highpass");
    },
    mito: function () { /* evolução pra Mito: baque, coro, sino e brilho épico ~2,2s */
      tom(65, 0, 1.1, "sine", 0.95, 32); ruido(0, 0.7, 0.4, 300, "lowpass");
      [262, 330, 392, 523].forEach(function (f) { /* coro: serras desafinadas em acorde maior */
        tom(f, 0.12, 1.7, "sawtooth", 0.13); tom(f * 1.006, 0.12, 1.7, "sawtooth", 0.1);
      });
      [523, 659, 784, 1047, 1319, 1568].forEach(function (f, i) { tom(f, 0.18 + i * 0.13, 0.8, "triangle", 0.42); });
      tom(2093, 0.95, 1.1, "sine", 0.34); tom(2637, 0.98, 0.9, "sine", 0.22); /* sino do selo */
      ruido(0.15, 1.4, 0.12, 6000, "highpass"); /* poeira dourada */
      tom(131, 1.0, 1.0, "triangle", 0.5, 262);
    },
    virada: function () { [440, 554, 659, 880].forEach(function (f, i) { tom(f, i * 0.11, 0.5, "triangle", 0.42); }); },
    tese: function () { tom(147, 0, 0.7, "sawtooth", 0.2, 294); tom(294, 0.12, 0.6, "triangle", 0.4, 440); },
    turno: function () { tom(440, 0, 0.12, "triangle", 0.22); tom(587, 0.09, 0.14, "triangle", 0.22); },
    vitoria: function () {
      [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { tom(f, i * 0.14, 0.55, "triangle", 0.45); });
    },
    derrota: function () { [392, 330, 262, 196].forEach(function (f, i) { tom(f, i * 0.2, 0.55, "triangle", 0.4); }); },
    erro: function () { tom(185, 0, 0.16, "square", 0.16); tom(147, 0.13, 0.22, "square", 0.16); }
  };

  /* arquivos públicos: audio/<tipo>.mp3|.ogg|.wav, preload preguiçoso, fallback synth */
  var arquivos={}, volume=0.9;
  try{var v=parseFloat(localStorage.getItem("acervo-volume"));if(v>=0&&v<=1)volume=v;}catch(e){}
  function carregar(tipo){
    if(arquivos[tipo]!==undefined)return arquivos[tipo];
    arquivos[tipo]=null;
    if(!ctx||typeof fetch!=="function")return null;
    ["mp3","ogg","wav"].forEach(function(ext){
      if(arquivos[tipo])return;
      fetch("audio/"+tipo+"."+ext).then(function(r){if(!r.ok)throw 0;return r.arrayBuffer();})
        .then(function(b){return ctx.decodeAudioData(b);})
        .then(function(buf){arquivos[tipo]=buf;}).catch(function(){});
    });
    return null;
  }
  function tocarArquivo(tipo, atraso){
    var buf=carregar(tipo); if(!buf)return false;
    try{var src=ctx.createBufferSource(),g=ctx.createGain();src.buffer=buf;g.gain.value=volume;src.connect(g);g.connect(master);src.start(ctx.currentTime+(atraso||0));return true;}catch(e){return false;}
  }
  function preload(){Object.keys(EFEITOS).forEach(carregar);}

  function tocar(tipo, dados) {
    if (mudo) return;
    try {
      desbloquear();
      if (!ctx || ctx.state !== "running") return;
      if (tipo === "atacar") { /* whoosh + batida synth no impacto; arquivo reforça a batida */
        ultimoAtaque = performance.now();
        EFEITOS.atacar(dados || {});
        tocarArquivo("madeira", IMPACTO_ATAQUE);
        return;
      }
      if (tipo === "dano" && performance.now() - ultimoAtaque < 900) return; /* batida já soou no impacto */
      if(tocarArquivo(tipo))return;
      var fn = EFEITOS[tipo] || EFEITOS.clique;
      fn(dados || {});
    } catch (e) { /* som nunca quebra o jogo */ }
  }

  /* ambiente de arquivo: ar da sala + vela crepitando + página distante.
     Liga sozinho no primeiro gesto, volume baixíssimo, respeita o mudo. */
  function ligarAmbiente() {
    if (ambiente || mudo) return;
    try {
      desbloquear(); if (!ctx || ctx.state !== "running") return;
      var g = ctx.createGain(); g.gain.value = 0;
      g.gain.linearRampToValueAtTime(.035, ctx.currentTime + 2.5);
      var src = ctx.createBufferSource(); src.buffer = ruidoBuffer; src.loop = true;
      var f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 320;
      src.connect(f); f.connect(g); g.connect(master); src.start();
      var timer = setInterval(function () {
        if (mudo || !ctx || ctx.state !== "running") return;
        if (Math.random() < .55) ruido(0, .03, .05, 5200, "highpass"); /* crepitar da vela */
        if (Math.random() < .16) ruido(0, .5, .035, 1500, "bandpass"); /* virar página ao longe */
        if (Math.random() < .1) tom(98, 0, 2.4, "sine", .018); /* zumbido grave da sala */
      }, 1400);
      ambiente = { ganho: g, timer: timer };
    } catch (e) { /* ambiente é luxo */ }
  }
  try {
    ["pointerdown", "touchstart", "keydown"].forEach(function (ev) {
      window.addEventListener(ev, function(){ligarAmbiente();try{preload();}catch(e){}}, { passive: true });
    });
  } catch (e) { /* sem janela */ }

  function alternarMudo() {
    mudo = !mudo;
    try { localStorage.setItem(CHAVE, mudo ? "1" : "0"); } catch (e) { /* ignora */ }
    if (ambiente) ambiente.ganho.gain.linearRampToValueAtTime(mudo ? 0 : .035, ctx.currentTime + .4);
    if (!mudo) { tocar("clique"); ligarAmbiente(); }
    return mudo;
  }

  window.AcervoSom = {
    impactoAtaque: IMPACTO_ATAQUE,
    tocar: tocar,
    alternarMudo: alternarMudo,
    estaMudo: function () { return mudo; },
    desbloquear: desbloquear,
    preload: preload,
    volume: function(){return volume;},
    definirVolume: function(v){volume=Math.max(0,Math.min(1,+v||0));try{localStorage.setItem("acervo-volume",String(volume));}catch(e){}return volume;}
  };
})();
