/* Acervo — mesa 3D (Agente 1/5): objetos físicos em Three.js sobre o board.
   Vela com chama viva, carimbo de selo, pilha de livros, globo + lupa.
   Canvas em primeiro plano só nas bordas/cantos (pointer-events:none),
   nunca sobre cartas, retratos, trilha ou botões. Sem WebGL/reduzido: some. */
(function () {
  "use strict";
  var reduzido = false;
  try { reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  if (reduzido || !window.THREE) return;
  var fraco = false;
  try { fraco = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) ||
    (navigator.deviceMemory && navigator.deviceMemory <= 2); } catch (e) {}
  if (fraco) return;

  var canvas = document.createElement("canvas");
  canvas.id = "mesa3d"; canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:30;pointer-events:none";
  document.body.appendChild(canvas);

  var renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: false, powerPreference: "low-power" }); }
  catch (e) { canvas.remove(); return; }
  renderer.setPixelRatio(window.AcervoPerf ? AcervoPerf.dpr() : Math.min(devicePixelRatio || 1, 1.35));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  /* objetos quase estáticos: shadowmap não precisa re-renderizar
     todo quadro (era um passe fullscreen extra por frame) */
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  renderer.outputEncoding = THREE.sRGBEncoding;

  var cena = new THREE.Scene();
  var cam = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, .1, 60);
  cam.position.set(0, 3.4, 15); cam.lookAt(0, 0, 0);

  /* luz de arquivo: ambiente quente + vela pontual tremulante + recorte frio */
  cena.add(new THREE.AmbientLight(0xffe2b8, .38));
  var luzVela = new THREE.PointLight(0xffa845, 1.5, 18, 1.6);
  var luzChave = new THREE.DirectionalLight(0xfff0d0, .85);
  luzChave.position.set(4, 8, 7); luzChave.castShadow = true;
  luzChave.shadow.mapSize.set(1024, 1024);
  luzChave.shadow.camera.left = -13; luzChave.shadow.camera.right = 13;
  luzChave.shadow.camera.top = 8; luzChave.shadow.camera.bottom = -10;
  cena.add(luzChave);
  var luzFria = new THREE.DirectionalLight(0x8fb4ff, .22);
  luzFria.position.set(-7, 3, 5); cena.add(luzFria);

  /* tampo invisível só pra receber sombra. BASE_Y é onde TODOS os
     objetos pousam (antes carimbo afundava e lupa flutuava); fica
     baixo pra os clusters morarem nos cantos inferiores da mesa,
     abaixo dos painéis laterais e fora da mão em leque. */
  var BASE_Y = -3.3;
  var chao = new THREE.Mesh(new THREE.PlaneGeometry(36, 22),
    new THREE.ShadowMaterial({ opacity: .42 }));
  chao.rotation.x = -Math.PI / 2; chao.position.y = BASE_Y; chao.receiveShadow = true;
  cena.add(chao);

  function texCanvas(w, h, desenha) {
    var c = document.createElement("canvas"); c.width = w; c.height = h;
    desenha(c.getContext("2d"), w, h);
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  var texMadeira = texCanvas(256, 256, function (g, w, h) {
    g.fillStyle = "#5a3a20"; g.fillRect(0, 0, w, h);
    for (var i = 0; i < 90; i++) { g.strokeStyle = "rgba(" + (30 + Math.random() * 70) + "," +
      (18 + Math.random() * 42) + ",10," + (.25 + Math.random() * .4) + ")";
      g.lineWidth = 1 + Math.random() * 2.4; g.beginPath();
      var y = Math.random() * h; g.moveTo(0, y);
      g.bezierCurveTo(w * .3, y + 6 - Math.random() * 12, w * .7, y + 6 - Math.random() * 12, w, y); g.stroke(); }
  });
  var texPaginas = texCanvas(256, 256, function (g, w, h) {
    g.fillStyle = "#e8d9b0"; g.fillRect(0, 0, w, h);
    for (var y = 4; y < h; y += 5) { g.fillStyle = "rgba(150,120,70," + (.25 + Math.random() * .3) + ")";
      g.fillRect(0, y, w, 1.4); }
  });
  var texGlobo = texCanvas(512, 256, function (g, w, h) {
    var gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#c9a86a"); gr.addColorStop(.5, "#e3c98f"); gr.addColorStop(1, "#b28d52");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(110,80,40,.45)"; g.lineWidth = 1;
    for (var i = 0; i <= 12; i++) { g.beginPath(); g.moveTo(i * w / 12, 0); g.lineTo(i * w / 12, h); g.stroke(); }
    for (var j = 0; j <= 6; j++) { g.beginPath(); g.moveTo(0, j * h / 6); g.lineTo(w, j * h / 6); g.stroke(); }
    g.fillStyle = "#8a5a30";
    [[70,60,90,55],[105,125,55,70],[245,55,120,60],[270,125,70,75],[395,70,85,50],[430,140,45,40]]
      .forEach(function (r) { g.beginPath();
        g.ellipse(r[0], r[1], r[2] / 2, r[3] / 2, .4, 0, 6.29); g.fill();
        g.beginPath(); g.ellipse(r[0] + 22, r[1] + 14, r[2] / 3, r[3] / 3, -.3, 0, 6.29); g.fill(); });
  });
  var texSelo = texCanvas(256, 256, function (g, w, h) {
    var gr = g.createRadialGradient(110, 100, 10, 128, 128, 126);
    gr.addColorStop(0, "#c22e2e"); gr.addColorStop(.75, "#8f1616"); gr.addColorStop(1, "#5e0c0c");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(255,210,160,.85)"; g.lineWidth = 6;
    g.beginPath(); g.arc(128, 128, 96, 0, 6.29); g.stroke();
    g.fillStyle = "#ffd9a0"; g.font = "bold 128px Georgia,serif";
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("§", 128, 136);
  });
  function mat(o) { return new THREE.MeshStandardMaterial(o); }
  var latao = mat({ color: 0xc9a24d, metalness: .92, roughness: .3 });
  var lataoVelho = mat({ color: 0x9a7a34, metalness: .85, roughness: .48 });
  var madeira = mat({ map: texMadeira, roughness: .72, metalness: .05 });
  function sombra(m) { m.castShadow = true; m.receiveShadow = true; return m; }

  /* ---------- VELA: corpo de cera, escorridos, pavio, chama em camadas ---------- */
  var vela = new THREE.Group();
  var prato = sombra(new THREE.Mesh(new THREE.CylinderGeometry(.78, .92, .14, 40), lataoVelho));
  prato.position.y = .07; vela.add(prato);
  var copo = sombra(new THREE.Mesh(new THREE.CylinderGeometry(.52, .34, .5, 40, 1, true), latao));
  copo.position.y = .38; vela.add(copo);
  var cera = mat({ color: 0xf3e3bd, roughness: .42, metalness: 0 });
  var corpo = sombra(new THREE.Mesh(new THREE.CylinderGeometry(.4, .44, 1.7, 40), cera));
  corpo.position.y = 1.42; vela.add(corpo);
  var topo = new THREE.Mesh(new THREE.SphereGeometry(.4, 32, 16), cera);
  topo.scale.y = .32; topo.position.y = 2.27; vela.add(topo);
  for (var d = 0; d < 7; d++) { /* escorridos de cera */
    var a = d / 7 * 6.28 + .4, esc = new THREE.Mesh(
      THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(.055, .3 + (d % 3) * .16, 4, 10)
        : new THREE.CylinderGeometry(.055, .07, .5, 10), cera);
    esc.position.set(Math.cos(a) * .41, 2.02 - (d % 3) * .1, Math.sin(a) * .41); vela.add(esc);
  }
  var pavio = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .22, 8),
    mat({ color: 0x1a1008, roughness: 1 }));
  pavio.position.y = 2.42; vela.add(pavio);
  function camadaChama(cor, op, sx, sy) {
    var m = new THREE.Mesh(new THREE.SphereGeometry(.5, 24, 18),
      new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: op,
        blending: THREE.AdditiveBlending, depthWrite: false }));
    m.scale.set(sx, sy, sx); m.position.y = 2.78; return m;
  }
  var chamaFora = camadaChama(0xff7a1e, .5, .34, .95);
  var chamaMeio = camadaChama(0xffb43c, .75, .22, .68);
  var chamaNucleo = camadaChama(0xfff3c4, .95, .11, .4);
  vela.add(chamaFora, chamaMeio, chamaNucleo);
  luzVela.position.set(0, 2.85, .5); vela.add(luzVela);
  cena.add(vela);

  /* ---------- CARIMBO: cabo torneado (lathe), base de latão, cera § ---------- */
  var carimbo = new THREE.Group();
  var perfil = [[.02,0],[.34,0],[.36,.14],[.2,.3],[.17,.62],[.3,.86],[.34,1.12],[.26,1.38],[.1,1.5],[.02,1.52]]
    .map(function (p) { return new THREE.Vector2(p[0], p[1]); });
  var cabo = sombra(new THREE.Mesh(new THREE.LatheGeometry(perfil, 36), madeira));
  cabo.position.y = .34; carimbo.add(cabo);
  var base = sombra(new THREE.Mesh(new THREE.CylinderGeometry(.52, .58, .34, 40), latao));
  base.position.y = .17; carimbo.add(base);
  var ceraSelo = sombra(new THREE.Mesh(new THREE.CylinderGeometry(.62, .68, .12, 40),
    mat({ map: texSelo, roughness: .38 })));
  ceraSelo.position.set(.95, .06, .35); carimbo.add(ceraSelo);
  cena.add(carimbo);

  /* ---------- LIVROS: pilha com capa, páginas, lombada e fecho ---------- */
  var livros = new THREE.Group();
  function livro(w, h, dpt, cor, giro, y) {
    var g = new THREE.Group();
    var capa = sombra(new THREE.Mesh(new THREE.BoxGeometry(w, h, dpt),
      mat({ color: cor, roughness: .58 })));
    g.add(capa);
    var pag = sombra(new THREE.Mesh(new THREE.BoxGeometry(w * .94, h * .78, dpt * .96),
      mat({ map: texPaginas, roughness: .9 })));
    pag.position.x = w * .045; g.add(pag);
    [-.32, 0, .32].forEach(function (f) {
      var faixa = new THREE.Mesh(new THREE.BoxGeometry(.07, h * 1.02, dpt * .2), lataoVelho);
      faixa.position.set(-w / 2 + .02, 0, f * dpt); g.add(faixa);
    });
    var fecho = new THREE.Mesh(new THREE.BoxGeometry(.16, h * .5, .3), latao);
    fecho.position.set(w / 2, 0, 0); g.add(fecho);
    g.rotation.y = giro; g.position.y = y; return g;
  }
  livros.add(livro(2.1, .42, 1.5, 0x38100f, .18, .21));
  livros.add(livro(1.85, .36, 1.32, 0x0f2418, -.12, .6));
  livros.add(livro(1.55, .3, 1.12, 0x121e38, .34, .93));
  cena.add(livros);

  /* ---------- GLOBO + LUPA ---------- */
  var globo = new THREE.Group();
  var esfera = sombra(new THREE.Mesh(new THREE.SphereGeometry(.82, 48, 32),
    mat({ map: texGlobo, color: 0xc4b294, roughness: .55 })));
  esfera.position.y = 1.25; esfera.rotation.z = .41; globo.add(esfera);
  var meridiano = new THREE.Mesh(new THREE.TorusGeometry(.88, .035, 12, 64), latao);
  meridiano.position.y = 1.25; meridiano.rotation.z = .41; globo.add(meridiano);
  var eixo = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 2.1, 10), latao);
  eixo.position.y = 1.25; eixo.rotation.z = .41; globo.add(eixo);
  var pe = sombra(new THREE.Mesh(new THREE.CylinderGeometry(.55, .72, .18, 36), madeira));
  pe.position.y = .09; globo.add(pe);
  var coluna = sombra(new THREE.Mesh(new THREE.CylinderGeometry(.09, .13, .55, 16), madeira));
  coluna.position.y = .42; globo.add(coluna);
  cena.add(globo);

  var lupa = new THREE.Group();
  var aro = sombra(new THREE.Mesh(new THREE.TorusGeometry(.52, .07, 16, 56), latao));
  lupa.add(aro);
  var vidro = new THREE.Mesh(new THREE.CircleGeometry(.5, 48),
    new THREE.MeshPhysicalMaterial({ color: 0xcfe6ff, transparent: true, opacity: .18,
      roughness: .05, metalness: 0 }));
  lupa.add(vidro);
  var caboLupa = sombra(new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, .95, 16), madeira));
  caboLupa.position.set(.42, -.78, 0); caboLupa.rotation.z = .5; lupa.add(caboLupa);
  lupa.rotation.set(-1.15, 0, -.35); /* deitada sobre a mesa, pegando luz */
  cena.add(lupa);

  /* poeira dourada na luz da vela */
  var N = innerWidth < 760 ? 140 : 340, ppos = new Float32Array(N * 3);
  for (var i = 0; i < N; i++) { ppos[i * 3] = (Math.random() - .5) * 20;
    ppos[i * 3 + 1] = -3 + Math.random() * 7; ppos[i * 3 + 2] = -2 + Math.random() * 4; }
  var pgeo = new THREE.BufferGeometry();
  pgeo.setAttribute("position", new THREE.BufferAttribute(ppos, 3));
  var poeira = new THREE.Points(pgeo, new THREE.PointsMaterial({ color: 0xffd98a,
    size: .045, transparent: true, opacity: .55, depthWrite: false,
    blending: THREE.AdditiveBlending }));
  cena.add(poeira);

  /* disco de sombra de contato (AO fake) sob cada objeto: garante o
     pouso mesmo onde o shadowmap não alcança */
  var texSombra = texCanvas(128, 128, function (g) {
    var gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, "rgba(26,13,3,.7)");
    gr.addColorStop(.55, "rgba(26,13,3,.36)");
    gr.addColorStop(1, "rgba(26,13,3,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  });
  function discoSombra(pai, larg) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(larg, larg * .46),
      new THREE.MeshBasicMaterial({ map: texSombra, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2.6; m.position.y = .02; m.renderOrder = -1;
    pai.add(m); return m;
  }
  discoSombra(vela, 2.1); discoSombra(livros, 2.9);
  discoSombra(globo, 2.0); discoSombra(carimbo, 2.5);
  var sombraLupa = discoSombra(cena, 1.7); /* lupa é deitada: disco na cena */

  /* Clusters nos cantos inferiores da mesa em perspectiva:
     livros+vela à esquerda, lupa+carimbo+globo à direita — abaixo
     dos painéis laterais (que terminam ~82% da altura) e fora da
     mão em leque (que mora no centro, ~28-72% da largura). Como os
     objetos estão à frente (z~3.5, câmera em z=15), a fração da
     meia-largura é ampliada por 15/(15-z) na tela; os valores abaixo
     já contam isso. Centros aprox. em 1920x1080: livros 11%/92%,
     vela 20%/90%, lupa 72%/94%, carimbo 80%/92%, globo 89%/90% —
     globo e livros recuados pra dentro pra não serem cortados pela
     borda da tela (antes globo em ~94% vazava do quadro). */
  function arrumar() {
    renderer.setSize(innerWidth, innerHeight);
    cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
    var larg = 2 * Math.tan(cam.fov * Math.PI / 360) * 15 * cam.aspect; /* largura visível */
    var borda = larg / 2, pequeno = innerWidth < 900;
    var s = pequeno ? .19 : .30;
    [vela, carimbo, livros, globo, lupa].forEach(function (o) { o.scale.setScalar(s); });
    var baseY = pequeno ? -2.95 : BASE_Y;
    livros.position.set(-borda * .60, baseY, 3.4);
    vela.position.set(-borda * .46, baseY, 3.6);
    lupa.position.set(borda * .34, baseY + .12, 3.8);
    carimbo.position.set(borda * .46, baseY, 3.6);
    globo.position.set(borda * .60, baseY, 3.3);
    sombraLupa.scale.setScalar(s);
    sombraLupa.position.set(lupa.position.x, baseY + .02, lupa.position.z);
    /* celular: só vela e globo, menores e mais nas bordas */
    livros.visible = carimbo.visible = lupa.visible = sombraLupa.visible = !pequeno;
    if (pequeno) {
      vela.position.set(-borda * .62, baseY, 2.2);
      globo.position.set(borda * .62, baseY, 2.2);
    }
  }
  var tArrumar = null;
  arrumar();
  window.addEventListener("resize", function () {
    clearTimeout(tArrumar);
    tArrumar = setTimeout(function () { arrumar(); renderer.shadowMap.needsUpdate = true; }, 160);
  }, { passive: true });

  var mouse = { x: 0, y: 0 };
  window.addEventListener("pointermove", function (e) {
    mouse.x = e.clientX / innerWidth - .5; mouse.y = e.clientY / innerHeight - .5;
  }, { passive: true });

  var relogio = new THREE.Clock(), rodando = true, carimbando = 0;
  document.addEventListener("visibilitychange", function () {
    rodando = !document.hidden; relogio.getDelta();
  });
  /* Marco registrado: o carimbo bate na mesa de verdade */
  document.addEventListener("animationstart", function (e) {
    if (/marco|carimbo/.test(e.animationName || "")) carimbando = 1;
  }, true);

  (function loop() {
    requestAnimationFrame(loop);
    if (!rodando) return;
    if (window.AcervoPerf && !AcervoPerf.podeDecorar("mesa3d")) { relogio.getDelta(); return; }
    var dt = Math.min(relogio.getDelta(), .09), t = relogio.elapsedTime;
    var tremor = Math.sin(t * 11) * .05 + Math.sin(t * 23.7) * .035 + Math.sin(t * 5.3) * .04;
    chamaFora.scale.set(.34 + tremor * .5, .95 + tremor, .34);
    chamaMeio.scale.set(.22 + tremor * .3, .68 + tremor * .7, .22);
    chamaNucleo.position.x = chamaMeio.position.x = chamaFora.position.x = Math.sin(t * 7.1) * .03;
    luzVela.intensity = 1.5 + tremor * 3.2;
    esfera.rotation.y += dt * .22; /* globo girando devagar */
    if (carimbando > 0) {
      renderer.shadowMap.needsUpdate = true; /* só o carimbo move sombra */
      carimbando = Math.max(0, carimbando - dt * 1.4);
      var k = Math.sin((1 - carimbando) * Math.PI);
      carimbo.position.y = BASE_Y + k * .55;
      carimbo.rotation.x = -k * .22;
    }
    poeira.rotation.y = Math.sin(t * .05) * .04;
    poeira.position.y = Math.sin(t * .3) * .12;
    /* parallax contido: não arrasta os clusters pra cima das cartas */
    cam.position.x += (mouse.x * .28 - cam.position.x) * .04;
    cam.position.y += (3.4 - mouse.y * .28 - cam.position.y) * .04;
    cam.lookAt(0, -.4, 0);
    renderer.render(cena, cam);
  })();

  window.AcervoMesa3D = { cena: cena, carimbar: function () { carimbando = 1; } };
})();
