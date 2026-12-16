/* Acervo — performance/responsivo do 3D (Agente 4/5).
   Objetivo: modelo/efeito 3D bonito sem travar celular nem sobrepor a mesa.
   - Detecta aparelho fraco ANTES do fundo pesado decidir sozinho.
   - Expõe window.AcervoPerf + <html data-qualidade> + classes no body
     para qualquer camada 3D (Three.js/CSS) ler e se adaptar.
   - Watchdog de FPS: se o aparelho não aguenta, rebaixa 1 nível sozinho
     (alta -> media -> baixa -> minima), nunca sobe de volta na partida.
   - Pausa animação CSS/canvas quando a aba some; respeita reduced-motion.
   Fallback total: sem JS de qualidade, o jogo segue como estava. */
(function () {
  "use strict";
  var NIVEIS = ["minima", "baixa", "media", "alta"];
  var reduzido = false, movel = false, toque = false, software = false;
  try {
    reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
    toque = matchMedia("(pointer: coarse)").matches;
    movel = toque || innerWidth < 820;
  } catch (e) {}

  function detectar() {
    if (reduzido) return "minima";
    var pontos = 0, nav = navigator || {};
    var nucleos = nav.hardwareConcurrency || 0;
    var memoria = nav.deviceMemory || 0; /* GB, só Chromium */
    var conexao = nav.connection || {};
    if (conexao.saveData) pontos += 3;
    if (/^(slow-)?2g$/.test(conexao.effectiveType || "")) pontos += 3;
    else if (conexao.effectiveType === "3g") pontos += 1;
    if (nucleos && nucleos <= 2) pontos += 3;
    else if (nucleos && nucleos <= 4) pontos += 1;
    if (memoria && memoria <= 2) pontos += 3;
    else if (memoria && memoria <= 4) pontos += 1;
    if (movel) pontos += 1;
    if ((window.devicePixelRatio || 1) >= 2.5 && movel) pontos += 1;
    /* WebGL ausente/fraco: 3D de verdade nem tenta */
    try {
      var c = document.createElement("canvas");
      var gl = c.getContext("webgl2") || c.getContext("webgl");
      if (!gl) pontos += 4;
      else {
        var dbg = gl.getExtension("WEBGL_debug_renderer_info");
        var gpu = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "") : "";
        if (/swiftshader|llvmpipe|software/i.test(gpu)) { software = true; pontos += 2; }
        else if (/mali-4|adreno \(tm\) 3/i.test(gpu)) pontos += 3;
        var lose = gl.getExtension("WEBGL_lose_context");
        if (lose) lose.loseContext();
      }
    } catch (e) { pontos += 4; }
    /* Renderer de software (headless/VM/sem GPU) sozinho não é aparelho
       fraco: com CPU/memória decentes e sem ser móvel, teto em "media"
       (antes: +3 do SwiftShader +1 de núcleos = "baixa" de cara, e o
       watchdog empurrava pra "minima"). Quem decide se aguenta é o
       watchdog de FPS medido, com piso em "baixa" (ver rebaixar).
       Móvel, saveData ou CPU/memória fracos seguem rebaixando normal. */
    if (software && !movel && !conexao.saveData &&
        nucleos > 2 && (!memoria || memoria > 2))
      pontos = Math.min(pontos, 2);
    if (pontos >= 5) return "minima";
    if (pontos >= 3) return "baixa";
    if (pontos >= 1) return "media";
    return "alta";
  }

  /* orçamento por nível: quem cria 3D lê daqui em vez de chutar */
  /* fpsDecorativo: poeira/vela/props são ambiente, não gameplay.
     30fps neles é indistinguível e corta metade dos quadros de
     3 canvases fullscreen disputando com a mesa (flicker/jank).
     Animação de carta/evento continua no rAF cheio. */
  var ORCAMENTO = {
    alta:   { dprMax: 1.35, particulas: 620, sombras: true,  antialias: false, fpsAlvo: 60, fpsDecorativo: 30 },
    media:  { dprMax: 1.15, particulas: 300, sombras: true,  antialias: false, fpsAlvo: 60, fpsDecorativo: 24 },
    baixa:  { dprMax: 1,   particulas: 120, sombras: false, antialias: false, fpsAlvo: 30, fpsDecorativo: 15 },
    minima: { dprMax: 1,   particulas: 0,   sombras: false, antialias: false, fpsAlvo: 0, fpsDecorativo: 0 }
  };

  var nivel = detectar();
  /* override manual p/ teste: ?qualidade=baixa ou localStorage acervo-qualidade */
  try {
    var q = new URLSearchParams(location.search).get("qualidade") ||
      localStorage.getItem("acervo-qualidade");
    if (NIVEIS.indexOf(q) >= 0) nivel = q;
  } catch (e) {}

  function aplicar(novo, motivo) {
    nivel = novo;
    var html = document.documentElement;
    html.dataset.qualidade = nivel;
    html.dataset.movel = movel ? "1" : "0";
    if (document.body) {
      NIVEIS.forEach(function (n) { document.body.classList.toggle("qualidade-" + n, n === nivel); });
      document.body.classList.toggle("perf-movel", movel);
    }
    var orc = ORCAMENTO[nivel];
    html.style.setProperty("--perf-dpr-max", String(orc.dprMax));
    html.style.setProperty("--perf-particulas", String(orc.particulas));
    /* fundo animado: some no mínimo, atenua no baixo (canvas segue no DOM,
       só não pinta — o loop do efeitos.js já pula aba oculta) */
    var fundo = document.getElementById("efeitos-fundo");
    if (fundo) {
      fundo.style.display = nivel === "minima" ? "none" : "";
      fundo.style.opacity = nivel === "baixa" ? ".45" : "";
    }
    /* mesa 3D (objetos Three.js): some no mínimo/baixo — é enfeite,
       nunca pode custar frame nem cobrir zona no aparelho fraco */
    var mesa3d = document.getElementById("mesa3d");
    if (mesa3d) mesa3d.style.display =
      (nivel === "minima" || nivel === "baixa") ? "none" : "";
    /* props GLB são leves (3 modelos estáticos, low-power): só somem
       no mínimo, pra "baixa" ainda ter o 3D bonito da mesa */
    var props = document.getElementById("modelos3d-props");
    if (props) props.style.display = nivel === "minima" ? "none" : "";
    if (window.AcervoEfeitos) window.AcervoEfeitos.qualidade = nivel;
    try {
      document.dispatchEvent(new CustomEvent("acervo:qualidade", {
        detail: { nivel: nivel, motivo: motivo || "inicial", orcamento: orc, movel: movel }
      }));
    } catch (e) {}
    return nivel;
  }

  /* porteiro de quadro decorativo: cada loop ambiente pergunta
     antes de pintar; minima/aba oculta = não pinta (antes os loops
     seguiam renderizando mesmo com display:none). */
  var ultimoQuadro = {};
  function podeDecorar(nome, agora) {
    if (document.hidden) return false;
    var fps = ORCAMENTO[nivel].fpsDecorativo;
    if (!fps) return false;
    var t = agora || performance.now();
    if (t - (ultimoQuadro[nome] || 0) < 1000 / fps - 1) return false;
    ultimoQuadro[nome] = t;
    return true;
  }
  function dpr(teto) {
    return Math.min(window.devicePixelRatio || 1, teto || ORCAMENTO[nivel].dprMax);
  }

  function rebaixar(motivo) {
    var i = NIVEIS.indexOf(nivel);
    if (i <= 0) return nivel;
    /* piso p/ desktop em renderer de software: "baixa" já corta mesa3d
       e fundo; "minima" mataria também as animações das cartas, que
       num board estático rodam bem mesmo sem GPU. Móvel sem piso. */
    if (software && !movel && nivel === "baixa") return nivel;
    return aplicar(NIVEIS[i - 1], motivo || "fps");
  }

  /* watchdog: amostras curtas de rAF; frame médio >33ms (~<30fps)
     em 2 amostras seguidas rebaixa. Custo: só durante a amostra. */
  var amostrasRuins = 0, medindo = false;
  function medir() {
    if (medindo || nivel === "minima" || document.hidden) return;
    medindo = true;
    var frames = 0, inicio = performance.now(), ultimo = inicio, pior = 0;
    function passo(t) {
      var dt = t - ultimo; ultimo = t;
      if (frames > 5 && dt > pior) pior = dt; /* ignora warm-up */
      frames++;
      if (t - inicio < 1600) { requestAnimationFrame(passo); return; }
      medindo = false;
      var medio = (t - inicio) / Math.max(1, frames);
      /* <20fps rebaixa na hora; 24-33ms (flicker perceptível em
         canvas fullscreen) precisa de 2 amostras pra não punir
         um soluço de GC/entrada de carta. */
      if (medio > 50 || pior > 250) { amostrasRuins = 0; rebaixar("fps-" + medio.toFixed(1) + "ms"); }
      else if (medio > 24 || pior > 120) {
        amostrasRuins++;
        if (amostrasRuins >= 2) { amostrasRuins = 0; rebaixar("fps-" + medio.toFixed(1) + "ms"); }
        else setTimeout(medir, 2500);
      } else amostrasRuins = 0;
    }
    requestAnimationFrame(passo);
  }

  function iniciar() {
    aplicar(nivel, "inicial");
    /* mede depois da entrada (GSAP/título) e de novo ao entrar na mesa */
    setTimeout(medir, 2600);
    /* qualidade adaptativa de verdade: reavalia ao longo da partida
       (aparelho esquenta, outra aba pesa), não só na entrada.
       rAF de amostra é barato e para sozinho no nível mínimo. */
    setInterval(medir, 14000);
    var tela = document.getElementById("tela-jogo");
    if (tela && window.MutationObserver) {
      new MutationObserver(function () {
        if (!tela.hidden) setTimeout(medir, 1800);
      }).observe(tela, { attributes: true, attributeFilter: ["hidden"] });
    }
    document.addEventListener("visibilitychange", function () {
      document.documentElement.classList.toggle("perf-oculto", document.hidden);
      if (!document.hidden) setTimeout(medir, 1200);
    });
    /* girar o celular não pode deixar zona fora da tela nem 3D esticado:
       só reclassifica móvel; layout continua do responsivo.css */
    var t = null;
    window.addEventListener("resize", function () {
      clearTimeout(t);
      t = setTimeout(function () {
        var antes = movel;
        try { movel = toque || innerWidth < 820; } catch (e) {}
        /* resize sem mudança de classe não reaplica estilo/display:
           era churn de repaint (barra de URL do celular = flicker) */
        if (movel !== antes) aplicar(nivel, "resize");
      }, 180);
    }, { passive: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
  aplicar(nivel, "pre"); /* html já nasce classificado, sem flash pesado */

  window.AcervoPerf = {
    get nivel() { return nivel; },
    get movel() { return movel; },
    get reduzido() { return reduzido; },
    get software() { return software; },
    get orcamento() { return ORCAMENTO[nivel]; },
    aplicar: aplicar,
    rebaixar: rebaixar,
    medir: medir,
    podeDecorar: podeDecorar,
    dpr: dpr
  };
})();
