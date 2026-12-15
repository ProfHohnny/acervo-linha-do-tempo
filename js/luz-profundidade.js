/* Acervo — luz de vela + parallax sutil (agente 3/5 · perspectiva HS).
   Cria as camadas #luz-vela/#luz-vinheta e alimenta as variáveis
   de css/luz-profundidade.css:
   - --vela: tremulação orgânica da chama (senos desencontrados
     + mergulho raro), nunca pisca como neon;
   - --luz-par-x/y: parallax de poucos px, suavizado (lerp),
     oposto ao mouse — mudar o ângulo de olhar pra mesa;
   - --sombra-x/y: a projeção da sombra acompanha o parallax,
     porque quem muda é a posição aparente da luz.
   Respeita prefers-reduced-motion, ponteiro grosso (toque),
   aba oculta e os níveis de js/perf-3d.js (baixa = metade dos
   quadros, mínima = luz estática, sem loop). */
(function () {
  "use strict";
  var raiz = document.documentElement;

  function camada(id) {
    var el = document.getElementById(id);
    if (!el) {
      el = document.createElement("div");
      el.id = id;
      el.setAttribute("aria-hidden", "true");
      document.body.appendChild(el);
    }
    return el;
  }
  camada("luz-vela");
  camada("luz-vinheta");

  var reduzido = false, ponteiroFino = true;
  try {
    reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
    ponteiroFino = matchMedia("(pointer: fine)").matches;
  } catch (e) { /* sem matchMedia, segue com luz estática */ }

  /* estado suavizado: alvo vem do mouse, atual persegue devagar */
  var alvo = { x: 0, y: 0 }, atual = { x: 0, y: 0 };
  var MAX_X = 6, MAX_Y = 4; /* px: sutil de propósito */

  if (ponteiroFino && !reduzido) {
    window.addEventListener("pointermove", function (e) {
      alvo.x = (e.clientX / innerWidth - .5) * -2 * MAX_X;
      alvo.y = (e.clientY / innerHeight - .5) * -2 * MAX_Y;
    }, { passive: true });
    /* mouse sai da janela: a luz volta pro centro sozinha */
    document.addEventListener("mouseleave", function () {
      alvo.x = 0; alvo.y = 0;
    });
  }

  function qualidade() {
    return raiz.getAttribute("data-qualidade") || "alta";
  }

  var quadro = 0, rodando = !document.hidden, mergulho = 0;
  document.addEventListener("visibilitychange", function () {
    rodando = !document.hidden;
  });

  function aplicar(t) {
    /* chama: três senos desencontrados + mergulho ocasional
       (corrente de ar), limitado pra nunca apagar a mesa */
    var tremor = Math.sin(t * 9.7) * .045 + Math.sin(t * 23.3) * .03 +
                 Math.sin(t * 4.1) * .035;
    if (Math.random() < .004) mergulho = 1;
    mergulho = Math.max(0, mergulho - .016);
    var vela = .88 + tremor - Math.sin(mergulho * Math.PI) * .16;
    vela = Math.max(.7, Math.min(1, vela));

    atual.x += (alvo.x - atual.x) * .08;
    atual.y += (alvo.y - atual.y) * .08;

    raiz.style.setProperty("--vela", vela.toFixed(3));
    raiz.style.setProperty("--luz-par-x", atual.x.toFixed(2) + "px");
    raiz.style.setProperty("--luz-par-y", atual.y.toFixed(2) + "px");
    /* sombra projeta pra longe da vela e desliza com o parallax */
    raiz.style.setProperty("--sombra-x", (18 - atual.x * 1.4).toFixed(2) + "px");
    raiz.style.setProperty("--sombra-y", (22 - atual.y * 1.2).toFixed(2) + "px");
  }

  if (reduzido) {
    aplicar(0); /* luz parada, valores do CSS */
  } else {
    (function loop(agora) {
      requestAnimationFrame(loop);
      if (!rodando) return;
      var q = qualidade();
      if (q === "minima") return;            /* estático, sem custo */
      quadro++;
      if (q === "baixa" && quadro % 2) return; /* metade dos quadros */
      aplicar(agora / 1000);
    })(performance.now());
  }

  /* API mínima pra integração/QA: força parallax sem mouse */
  window.AcervoLuz = {
    definirParallax: function (x, y) {
      alvo.x = Math.max(-MAX_X, Math.min(MAX_X, x || 0));
      alvo.y = Math.max(-MAX_Y, Math.min(MAX_Y, y || 0));
    }
  };
})();
