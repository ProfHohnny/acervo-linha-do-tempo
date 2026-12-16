/* AcervoAlvo — seta curva de mira estilo Arena.
   Uso: AcervoAlvo.ligar(origemEl, [alvoEl,...], {onAlvo: fn(el|null)})
        AcervoAlvo.desligar()
   A seta sai da origem, segue o mouse, alvos válidos brilham e,
   ao passar sobre um alvo, a ponta gruda no centro dele. */
(function () {
  "use strict";
  var svg, caminho, ponta, origem = null, alvos = [], atual = null, opts = {};
  var raf = null, mouse = { x: innerWidth / 2, y: innerHeight / 2 };

  function estilo() {
    if (document.getElementById("acervo-alvo-css")) return;
    var s = document.createElement("style"); s.id = "acervo-alvo-css";
    s.textContent =
      ".alvo-valido{outline:3px solid #e8b64c!important;outline-offset:3px;" +
      "filter:brightness(1.18) drop-shadow(0 0 14px rgba(232,182,76,.85))!important;" +
      "animation:alvoPulso .7s ease-in-out infinite alternate;cursor:crosshair!important}" +
      ".alvo-mirado{outline-color:#ff5347!important;filter:brightness(1.3) drop-shadow(0 0 22px rgba(255,83,71,.95))!important}" +
      "@keyframes alvoPulso{from{outline-offset:2px}to{outline-offset:6px}}" +
      "@media (prefers-reduced-motion:reduce){.alvo-valido{animation:none}}";
    document.head.appendChild(s);
  }
  function montar() {
    estilo();
    if (svg) return;
    svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("id", "acervo-alvo-svg");
    svg.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9999;overflow:visible";
    svg.innerHTML =
      '<defs><filter id="alvoGlow" x="-40%" y="-40%" width="180%" height="180%">' +
      '<feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
      '<marker id="alvoPonta" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
      '<path d="M0,0 L10,5 L0,10 z" fill="#ff5347" stroke="#fff3d6" stroke-width="1"/></marker></defs>' +
      '<path id="alvoSombra" fill="none" stroke="rgba(0,0,0,.55)" stroke-width="11" stroke-linecap="round"/>' +
      '<path id="alvoCaminho" fill="none" stroke="#e8b64c" stroke-width="6" stroke-linecap="round" ' +
      'stroke-dasharray="16 10" filter="url(#alvoGlow)" marker-end="url(#alvoPonta)">' +
      '<animate attributeName="stroke-dashoffset" from="52" to="0" dur="0.45s" repeatCount="indefinite"/></path>' +
      '<circle id="alvoOrigem" r="10" fill="#ff5347" stroke="#fff3d6" stroke-width="3" filter="url(#alvoGlow)"/>';
    document.body.appendChild(svg);
    caminho = svg.querySelector("#alvoCaminho");
    ponta = svg.querySelector("#alvoOrigem");
    svg.querySelector("#alvoSombra").id = "alvoSombra";
  }
  function centro(el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  function desenhar() {
    raf = null;
    if (!origem || !document.contains(origem)) return;
    var o = centro(origem), d = atual ? centro(atual) : mouse;
    var dx = d.x - o.x, dy = d.y - o.y, dist = Math.hypot(dx, dy) || 1;
    var curva = Math.min(190, dist * 0.42);
    var cx = o.x + dx * 0.5, cy = Math.min(o.y, d.y) - curva;
    var dPath = "M" + o.x + "," + o.y + " Q" + cx + "," + cy + " " + d.x + "," + d.y;
    caminho.setAttribute("d", dPath);
    svg.querySelector("#alvoSombra").setAttribute("d", dPath);
    ponta.setAttribute("cx", o.x); ponta.setAttribute("cy", o.y);
    caminho.setAttribute("stroke", atual ? "#ff5347" : "#e8b64c");
  }
  function pedir() { if (!raf) raf = requestAnimationFrame(desenhar); }
  function mover(ev) {
    var t = ev.touches ? ev.touches[0] : ev;
    mouse = { x: t.clientX, y: t.clientY };
    var novo = null;
    alvos.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (mouse.x >= r.left && mouse.x <= r.right && mouse.y >= r.top && mouse.y <= r.bottom) novo = el;
    });
    if (novo !== atual) {
      alvos.forEach(function (el) { el.classList.toggle("alvo-mirado", el === novo); });
      atual = novo;
      if (opts.onAlvo) opts.onAlvo(atual);
    }
    pedir();
  }
  function ligar(origemEl, alvosEls, opcoes) {
    desligar(); montar();
    origem = origemEl; opts = opcoes || {};
    alvos = (alvosEls || []).filter(function (el) { return el && el !== origemEl; });
    alvos.forEach(function (el) { el.classList.add("alvo-valido"); });
    svg.style.display = "block";
    addEventListener("mousemove", mover, { passive: true });
    addEventListener("touchmove", mover, { passive: true });
    addEventListener("resize", pedir); addEventListener("scroll", pedir, true);
    pedir();
    return alvos.length;
  }
  function desligar() {
    alvos.forEach(function (el) { el.classList.remove("alvo-valido", "alvo-mirado"); });
    alvos = []; origem = null; atual = null;
    if (svg) svg.style.display = "none";
    removeEventListener("mousemove", mover); removeEventListener("touchmove", mover);
    removeEventListener("resize", pedir); removeEventListener("scroll", pedir, true);
  }
  /* Atalho: liga por nomes de carta (data-carta) — útil no escolherUI. */
  function ligarPorNomes(origemNome, alvoNomes, opcoes) {
    var o = document.querySelector('[data-carta="' + origemNome + '"]');
    var els = (alvoNomes || []).map(function (n) {
      return document.querySelector('[data-zona^="ativo-ia"][data-carta="' + n + '"],[data-zona^="banco-ia"] [data-carta="' + n + '"],[data-carta="' + n + '"]');
    }).filter(Boolean);
    return o ? ligar(o, els, opcoes) : 0;
  }
  window.AcervoAlvo = { ligar: ligar, desligar: desligar, ligarPorNomes: ligarPorNomes,
    alvoAtual: function () { return atual; }, ativo: function () { return !!origem; } };
})();
