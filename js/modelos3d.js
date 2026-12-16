/* Acervo — props 3D reais do arquivo histórico (Agente 2/5).
   Modelos CC0 do Poly Haven (ver modelos3d/CREDITOS.md):
   lanterna de latão antiga, busto de mármore e relógio de lareira.
   Crivo: Kenney/Quaternius low-poly cartoon brigaria com a pintura
   MTG do board; Poly Haven fotorealista pesado foi otimizado
   (texturas 1K -> 512px, total ~2 MB, lazy-load só no desktop).
   Os props moram no pergaminho vazio das laterais, sem cobrir
   zona nenhuma: canvas transparente, pointer-events none,
   escondido abaixo de 1100px, em aparelho fraco e sem WebGL. */
(function () {
  "use strict";
  var reduzido = false;
  try { reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  var fraco = false;
  try {
    fraco = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) ||
      (navigator.deviceMemory && navigator.deviceMemory <= 2) ||
      (navigator.connection && navigator.connection.saveData);
  } catch (e) {}
  window.AcervoModelos3D = { pronto: false, props: [] };
  if (!window.THREE || fraco) return;

  /* Props de mesa, nao protagonistas: pousados nas calhas vazias de
     pergaminho entre os paineis laterais e o campo central — a
     "borda" da mesa em perspectiva, sem encostar em zona nenhuma.
     Centros de tela (x = fracao do frustum, tela = 50% + 100*x):
     relogio 26.5%, lanterna 25.5%, busto 73.5%. A posicao antiga
     (21%/20%/78%) colava nos paineis: em 1366 o relogio invadia a
     Linha do Tempo e o busto invadia Fontes/decks. Agora cada prop
     fica no meio da calha (painel esq. termina ~15-19%, banco
     comeca ~36%; banco termina ~63%, painel dir. comeca ~82-84%),
     com folga dos dois lados em 1280/1366/1920. Alturas menores
     tambem: decoracao de borda, nao protagonista. Bases (baseY)
     encostam no tampo e cada prop ganha sombra de contato. */
  var PROPS = [
    { nome: "relogio", arquivo: "relogio", /* calha sup. esquerda */
      x: -0.235, baseY: 0.115, z: -1.6, altura: 0.58, giro: 0.42, fase: 0 },
    { nome: "lanterna", arquivo: "lanterna", /* calha inf. esquerda */
      x: -0.245, baseY: -0.235, z: 0.8, altura: 0.84, giro: -0.38, fase: 2.1, luz: true },
    { nome: "busto", arquivo: "busto", /* calha sup. direita */
      x: 0.235, baseY: 0.105, z: -1.4, altura: 0.68, giro: -0.30, fase: 4.2 }
  ];

  function carregarLoader(cb) {
    var faltam = [];
    if (!THREE.GLTFLoader) faltam.push(
      "js/vendor/GLTFLoader.js");
    if (!window.AcervoModelos3DDados) faltam.push("js/modelos3d-dados.js");
    if (!faltam.length) return cb();
    var restantes = faltam.length;
    faltam.forEach(function (src) {
      var s = document.createElement("script");
      s.src = src;
      s.onload = function () { if (--restantes === 0) cb(); };
      s.onerror = function () { /* sem loader/dados, sem props: jogo intacto */ };
      document.head.appendChild(s);
    });
  }

  function texturaSombra() {
    var c = document.createElement("canvas"); c.width = c.height = 128;
    var g = c.getContext("2d");
    var gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, "rgba(26,13,3,.72)");
    gr.addColorStop(0.55, "rgba(26,13,3,.38)");
    gr.addColorStop(1, "rgba(30,16,4,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  function iniciar() {
    var canvas = document.createElement("canvas");
    canvas.id = "modelos3d-props";
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;" +
      "z-index:2;pointer-events:none;opacity:0;transition:opacity 1.2s ease";
    document.body.appendChild(canvas);

    var credito = document.createElement("div");
    credito.textContent = "Modelos 3D: Poly Haven (CC0)";
    credito.setAttribute("aria-hidden", "true");
    credito.style.cssText = "position:fixed;left:10px;bottom:6px;z-index:3;" +
      "pointer-events:none;font:11px Georgia,serif;color:#e8d9ae;opacity:0;" +
      "text-shadow:0 1px 3px rgba(0,0,0,.8);transition:opacity 1.2s ease";
    document.body.appendChild(credito);

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true,
        antialias: false, powerPreference: "low-power" });
    } catch (e) { canvas.remove(); credito.remove(); return; }
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    var cena = new THREE.Scene();
    /* camera de mesa: acima do tampo olhando pra baixo, como no HS */
    var cam = new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 0.1, 60);
    cam.position.set(0, 4.6, 15.5);
    cam.lookAt(0, -0.35, 0);

    cena.add(new THREE.HemisphereLight(0xfff0d0, 0x3a2410, 0.85));
    var chave = new THREE.DirectionalLight(0xffdfae, 1.15);
    chave.position.set(-4, 6, 7); cena.add(chave);
    var contra = new THREE.DirectionalLight(0xbfd4ff, 0.35);
    contra.position.set(6, 3, 5); cena.add(contra);
    var vela = new THREE.PointLight(0xffa640, 1.6, 9, 2);
    cena.add(vela);

    var sombraTex = texturaSombra();
    var grupos = [];
    var loader = new THREE.GLTFLoader();
    var carregados = 0;

    PROPS.forEach(function (p) {
      var b64 = (window.AcervoModelos3DDados || {})[p.arquivo];
      if (!b64) return;
      var bin = atob(b64), bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      loader.parse(bytes.buffer, "", function (gltf) {
        var obj = gltf.scene;
        var caixa = new THREE.Box3().setFromObject(obj);
        var tam = caixa.getSize(new THREE.Vector3());
        var centro = caixa.getCenter(new THREE.Vector3());
        var escala = p.altura / Math.max(tam.y, 0.001);
        obj.scale.setScalar(escala);
        obj.position.set(-centro.x * escala, -centro.y * escala, -centro.z * escala);
        obj.traverse(function (n) {
          if (n.isMesh && n.material) {
            n.material.envMapIntensity = 0.6;
            if (p.nome === "busto" && n.material.color)
              n.material.color.multiplyScalar(0.72);
            if ("roughness" in n.material) n.material.roughness = Math.max(n.material.roughness, 0.35);
          }
        });
        var grupo = new THREE.Group();
        grupo.add(obj);
        /* sombra de contato no tampo: disco largo e suave + nucleo
           escuro sob a base (AO fake). Largura vem da caixa real do
           modelo — o relogio e largo e baixo, a lanterna estreita. */
        var largura = Math.max(tam.x * escala, p.altura * 0.55);
        [[largura * 1.65, 0.8], [largura * 1.05, 1]].forEach(function (s) {
          var sombra = new THREE.Mesh(
            new THREE.PlaneGeometry(s[0], s[0] * 0.7),
            new THREE.MeshBasicMaterial({ map: sombraTex, transparent: true,
              opacity: s[1], depthWrite: false, depthTest: false }));
          sombra.rotation.x = -Math.PI / 2.6;
          sombra.position.set(p.altura * 0.05, -p.altura / 2 + 0.01, 0.18);
          sombra.renderOrder = -1;
          grupo.add(sombra);
        });
        grupo.userData = p;
        cena.add(grupo);
        grupos.push(grupo);
        window.AcervoModelos3D.props.push(p.nome);
        if (++carregados === PROPS.length) {
          window.AcervoModelos3D.pronto = true;
          canvas.style.opacity = "1";
          credito.style.opacity = "0.55";
        }
        posicionar();
        if (reduzido) renderer.render(cena, cam);
      }, undefined, function () { /* prop que falhar some, os outros ficam */ });
    });

    function posicionar() {
      var aspecto = innerWidth / innerHeight;
      cam.aspect = aspecto; cam.updateProjectionMatrix();
      renderer.setPixelRatio(window.AcervoPerf ? AcervoPerf.dpr() : Math.min(devicePixelRatio || 1, 1.35));
      renderer.setSize(innerWidth, innerHeight);
      /* frustum em z=0: altura visível ~10.1, largura proporcional */
      var altVis = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * 16.5;
      var largVis = altVis * aspecto;
      /* tela menor = prop menor ainda, recolhido no pergaminho:
         o board (paineis/cartas em px) ocupa mais da largura */
      var escalaTela = innerWidth < 1280 ? 0.76 : innerWidth < 1500 ? 0.88 : 1;
      grupos.forEach(function (g) {
        var p = g.userData;
        /* projeta a borda no plano de profundidade do prop: quem esta
           atras (z menor) enxerga um frustum mais largo, entao o mesmo
           x fracionario cai mais perto da borda real da tela */
        var dist = 15.5 - p.z;
        var altPlano = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * dist;
        g.scale.setScalar(escalaTela);
        g.position.x = p.x * altPlano * aspecto;
        /* base continua no tampo mesmo encolhendo o grupo */
        g.position.y = p.baseY * altVis + p.altura * escalaTela / 2;
        g.position.z = p.z;
        g.userData.basePosY = g.position.y;
        /* virado levemente pro centro da mesa, como objeto pousado */
        g.rotation.y = p.giro;
        g.rotation.x = 0.04;
        if (p.luz) vela.position.set(g.position.x, g.position.y + 0.2, p.z + 1.4);
      });
    }
    posicionar();
    var tPos = null;
    window.addEventListener("resize", function () {
      clearTimeout(tPos); tPos = setTimeout(posicionar, 160);
    }, { passive: true });

    var mouseX = 0, mouseY = 0;
    window.addEventListener("pointermove", function (e) {
      mouseX = (e.clientX / innerWidth - 0.5) * 2;
      mouseY = (e.clientY / innerHeight - 0.5) * 2;
    }, { passive: true });

    function visivel() {
      if (innerWidth < 1100 || document.hidden) return false;
      var tela = document.getElementById("tela-jogo");
      return !!(tela && !tela.hidden);
    }

    if (!reduzido) {
      var relogio = new THREE.Clock();
      (function loop() {
        requestAnimationFrame(loop);
        if (window.AcervoPerf && !AcervoPerf.podeDecorar("props3d")) return;
        if (!visivel()) {
          if (canvas.style.opacity !== "0" && window.AcervoModelos3D.pronto)
            canvas.style.opacity = "0";
          return;
        }
        if (window.AcervoModelos3D.pronto && canvas.style.opacity !== "1")
          canvas.style.opacity = "1";
        var t = relogio.getElapsedTime();
        /* parallax por profundidade: prop da frente desloca mais que
           o do fundo; nada flutua, so a camera respira de leve */
        /* parallax contido: respira sem invadir o centro nem as zonas */
        cam.position.x += (mouseX * 0.14 - cam.position.x) * 0.03;
        cam.position.y += (4.6 - mouseY * 0.16 - cam.position.y) * 0.03;
        cam.lookAt(0, -0.35, 0);
        grupos.forEach(function (g) {
          var p = g.userData;
          g.rotation.y = p.giro + Math.sin(t * 0.45 + p.fase) * 0.03 + mouseX * 0.02;
          g.position.y = p.basePosY; /* pousado: sem bob, sem deriva */
        });
        /* chama da lanterna: tremulação orgânica, não seno puro */
        vela.intensity = 1.55 + Math.sin(t * 9.3) * 0.16 +
          Math.sin(t * 23.7) * 0.1 + Math.sin(t * 3.1) * 0.14;
        renderer.render(cena, cam);
      })();
    }
  }

  /* lazy: só baixa loader+modelos quando a mesa aparece no desktop */
  var tentou = false;
  var vigia = setInterval(function () {
    var tela = document.getElementById("tela-jogo");
    if (!tentou && innerWidth >= 1100 && tela && !tela.hidden) {
      tentou = true;
      clearInterval(vigia);
      carregarLoader(iniciar);
    }
  }, 600);
})();
