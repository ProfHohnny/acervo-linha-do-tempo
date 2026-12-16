/* Acervo — camada AA de efeitos (Agente 4).
   Three.js: poeira dourada + brilho de vela atrás da mesa.
   GSAP: entradas e microinterações com easing profissional.
   Fallback total: sem CDN/WebGL vira canvas 2D; sem canvas, jogo intacto.
   API: window.AcervoEfeitos = { burst(x,y,n), pulso(intensidade), modo } */
(function () {
  "use strict";
  var reduzido = false;
  try { reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  var canvas = document.createElement("canvas");
  canvas.id = "efeitos-fundo";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none";
  function montar() {
    document.body.insertBefore(canvas, document.body.firstChild);
    // conteúdo acima do fundo, sem mexer em IDs nem layout
    [".hud", ".palco"].forEach(function (s) {
      document.querySelectorAll(s).forEach(function (el) {
        if (getComputedStyle(el).position === "static") el.style.position = "relative";
        el.style.zIndex = Math.max(1, parseInt(el.style.zIndex || "0", 10) || 1);
      });
    });
    entradaGSAP();
    if (!reduzido && window.THREE) { try { cena3D(); return; } catch (e) { /* cai pro 2D */ } }
    if (!reduzido) cena2D();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar);
  else montar();

  /* ---------- GSAP: entrada cinematográfica ---------- */
  function entradaGSAP() {
    if (!window.gsap || reduzido) return;
    try {
      gsap.from(".titulo-selo", { scale: .4, opacity: 0, duration: 1.1, ease: "elastic.out(1,.55)" });
      gsap.from(".titulo-jogo", { y: 34, opacity: 0, letterSpacing: ".45em", duration: 1, ease: "power3.out", delay: .12 });
      gsap.from(".titulo-sub,.titulo-escolha,.texto-intro", { y: 18, opacity: 0, duration: .8, stagger: .09, ease: "power2.out", delay: .3 });
      gsap.from(".hud", { y: -22, opacity: 0, duration: .7, stagger: .08, ease: "power2.out" });
      // cartas da escolha entram em leque quando a UI as injeta
      var obs = new MutationObserver(function () {
        var op = document.querySelectorAll("#escolha .deck-opcao");
        if (op.length && !op[0].dataset.gsap) {
          op.forEach(function (el) { el.dataset.gsap = "1"; });
          gsap.from(op, { y: 70, opacity: 0, rotation: function (i) { return i ? 4 : -4; },
            duration: .9, stagger: .14, ease: "back.out(1.5)" });
          obs.disconnect();
        }
      });
      var esc = document.getElementById("escolha");
      if (esc) obs.observe(esc, { childList: true });
    } catch (e) { /* GSAP é enfeite, nunca quebra */ }
  }

  var burstFn = null, pulsoFn = null, modo = "nenhum";
  var mouse = { x: 0, y: 0 };
  window.addEventListener("pointermove", function (e) {
    mouse.x = (e.clientX / innerWidth - .5) * 2;
    mouse.y = (e.clientY / innerHeight - .5) * 2;
  }, { passive: true });

  function texturaPonto() {
    var c = document.createElement("canvas"); c.width = c.height = 64;
    var g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,236,180,1)"); gr.addColorStop(.35, "rgba(255,201,90,.75)");
    gr.addColorStop(1, "rgba(255,170,40,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  /* ---------- Three.js: poeira dourada + vela ---------- */
  function cena3D() {
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: false, powerPreference: "low-power" });
    var cena = new THREE.Scene();
    cena.fog = new THREE.FogExp2(0x120a04, .055);
    var cam = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, .1, 60);
    cam.position.set(0, 0, 11);
    var movel = innerWidth < 760;
    var N = movel ? 260 : 620;
    var pos = new Float32Array(N * 3), vel = new Float32Array(N);
    for (var i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() - .5) * 22;
      pos[i * 3 + 1] = (Math.random() - .5) * 13;
      pos[i * 3 + 2] = -Math.random() * 9;
      vel[i] = .12 + Math.random() * .5;
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    var mat = new THREE.PointsMaterial({ size: .14, map: texturaPonto(), transparent: true,
      opacity: .75, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffd98a });
    var poeira = new THREE.Points(geo, mat); cena.add(poeira);
    // halo de vela: sprite grande pulsante no centro-baixo
    var halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPonto(), transparent: true,
      opacity: .34, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffb45e }));
    halo.scale.set(17, 10, 1); halo.position.set(0, -1.4, -4); cena.add(halo);
    // explosões (Marco/Mito/vitória): pool reutilizável
    var BN = 240, bpos = new Float32Array(BN * 3), bvel = new Float32Array(BN * 3), bvida = 0;
    var bgeo = new THREE.BufferGeometry();
    bgeo.setAttribute("position", new THREE.BufferAttribute(bpos, 3));
    var bmat = new THREE.PointsMaterial({ size: .2, map: texturaPonto(), transparent: true, opacity: 0,
      depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffe9a3 });
    cena.add(new THREE.Points(bgeo, bmat));
    burstFn = function (x, y, n) {
      var v = new THREE.Vector3((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1, .5).unproject(cam);
      var dir = v.sub(cam.position).normalize(), p = cam.position.clone().add(dir.multiplyScalar(9));
      for (var j = 0; j < BN; j++) {
        bpos[j * 3] = p.x; bpos[j * 3 + 1] = p.y; bpos[j * 3 + 2] = p.z;
        var a = Math.random() * Math.PI * 2, s = .8 + Math.random() * 3.4;
        bvel[j * 3] = Math.cos(a) * s; bvel[j * 3 + 1] = Math.sin(a) * s + 1.1; bvel[j * 3 + 2] = (Math.random() - .5) * 1.4;
      }
      bvida = 1; bgeo.attributes.position.needsUpdate = true;
    };
    var brilho = 0;
    pulsoFn = function (k) { brilho = Math.min(1.4, brilho + (k || .6)); };
    var largAnt = 0, altAnt = 0, tDim = null;
    function dimensionar() {
      if (innerWidth === largAnt && innerHeight === altAnt) return;
      largAnt = innerWidth; altAnt = innerHeight;
      renderer.setPixelRatio(window.AcervoPerf ? AcervoPerf.dpr() : Math.min(devicePixelRatio || 1, 1.35));
      renderer.setSize(innerWidth, innerHeight);
      cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
    }
    dimensionar();
    window.addEventListener("resize", function () {
      clearTimeout(tDim); tDim = setTimeout(dimensionar, 160);
    }, { passive: true });
    var relogio = new THREE.Clock(), rodando = true;
    document.addEventListener("visibilitychange", function () { rodando = !document.hidden; relogio.getDelta(); });
    (function loop() {
      requestAnimationFrame(loop);
      if (!rodando) return;
      /* ambiente a 30/24/15fps por qualidade; minima não pinta */
      if (window.AcervoPerf && !AcervoPerf.podeDecorar("fundo")) { relogio.getDelta(); return; }
      var dt = Math.min(relogio.getDelta(), .09), t = relogio.elapsedTime;
      var arr = geo.attributes.position.array;
      for (var j = 0; j < N; j++) {
        arr[j * 3 + 1] += vel[j] * dt;
        arr[j * 3] += Math.sin(t * .7 + j) * dt * .14;
        if (arr[j * 3 + 1] > 7) arr[j * 3 + 1] = -7;
      }
      geo.attributes.position.needsUpdate = true;
      halo.material.opacity = .3 + Math.sin(t * 2.3) * .045 + Math.sin(t * 7.7) * .02 + brilho * .3;
      mat.opacity = .68 + brilho * .3;
      brilho = Math.max(0, brilho - dt * .8);
      cam.position.x += (mouse.x * .85 - cam.position.x) * .035;
      cam.position.y += (-mouse.y * .5 - cam.position.y) * .035;
      cam.lookAt(0, 0, -2);
      if (bvida > 0) {
        bvida -= dt * .75;
        for (var k = 0; k < BN; k++) {
          bpos[k * 3] += bvel[k * 3] * dt; bpos[k * 3 + 1] += bvel[k * 3 + 1] * dt;
          bpos[k * 3 + 2] += bvel[k * 3 + 2] * dt; bvel[k * 3 + 1] -= dt * 2.1;
        }
        bmat.opacity = Math.max(0, bvida);
        bgeo.attributes.position.needsUpdate = true;
      }
      renderer.render(cena, cam);
    })();
    modo = "three";
  }

  /* ---------- fallback 2D (offline/sem WebGL) ---------- */
  function cena2D() {
    var g = canvas.getContext("2d"); if (!g) return;
    var N = innerWidth < 760 ? 70 : 150, ps = [], brilho = 0;
    for (var i = 0; i < N; i++) ps.push({ x: Math.random(), y: Math.random(),
      r: .8 + Math.random() * 2.2, v: .008 + Math.random() * .03, f: Math.random() * 6.28 });
    burstFn = function () { brilho = 1; };
    pulsoFn = function (k) { brilho = Math.min(1.4, brilho + (k || .6)); };
    var haloCache = null, tDim2 = null;
    function dimensionar() {
      if (canvas.width === innerWidth && canvas.height === innerHeight) return;
      canvas.width = innerWidth; canvas.height = innerHeight;
      haloCache = g.createRadialGradient(canvas.width / 2, canvas.height * .62, 0,
        canvas.width / 2, canvas.height * .62, canvas.width * .55);
      haloCache.addColorStop(0, "rgba(255,180,94,.28)");
      haloCache.addColorStop(1, "rgba(255,180,94,0)");
    }
    dimensionar();
    window.addEventListener("resize", function () {
      clearTimeout(tDim2); tDim2 = setTimeout(dimensionar, 160);
    }, { passive: true });
    (function loop(t) {
      requestAnimationFrame(loop);
      if (document.hidden) return;
      if (window.AcervoPerf && !AcervoPerf.podeDecorar("fundo2d", t)) return;
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.globalAlpha = .57 + brilho * .43; /* brilho sem recriar gradiente */
      g.fillStyle = haloCache; g.fillRect(0, 0, canvas.width, canvas.height);
      g.globalAlpha = 1;
      ps.forEach(function (p) {
        p.y -= p.v / 60; if (p.y < -.02) p.y = 1.02;
        var x = (p.x + Math.sin(t / 1600 + p.f) * .008 + mouse.x * .012) * canvas.width;
        g.beginPath(); g.arc(x, p.y * canvas.height, p.r, 0, 6.29);
        g.fillStyle = "rgba(255,217,138," + (.35 + .3 * Math.sin(t / 700 + p.f) + brilho * .25) + ")";
        g.fill();
      });
      brilho = Math.max(0, brilho - .012);
    })(0);
    modo = "canvas2d";
  }

  // celebrações automáticas: observa banners/classes de evento da UI
  document.addEventListener("animationstart", function (e) {
    var n = e.animationName || "";
    if (/mito|vitoria|marco/.test(n)) {
      var r = e.target.getBoundingClientRect && e.target.getBoundingClientRect();
      if (burstFn && r) burstFn(r.left + r.width / 2, r.top + r.height / 2);
      if (pulsoFn) pulsoFn(/mito/.test(n) ? 1.2 : .7);
    }
  }, true);

  window.AcervoEfeitos = {
    burst: function (x, y, n) { if (burstFn) burstFn(x || innerWidth / 2, y || innerHeight / 2, n); },
    pulso: function (k) { if (pulsoFn) pulsoFn(k); },
    get modo() { return modo; }
  };
})();

/* ===== v5 ativação legível: quem agiu, o quê, em quem =====
   UI: AcervoEfeitos.ativacao.cartaUsada(elOuNome,{efeito,img})
       .habilidade(el,'✦') .feixe(origem,alvo,'#ffd968')
       .cura(el,3) .dano(el,4) .marco(origem,destino) .banner('SEU TURNO','sub')
   Também auto-dispara em anim-jogar/anim-tese/anim-marco já existentes. */
(function(){
 "use strict";
 var reduzido=false; try{reduzido=matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){}
 function camada(){var c=document.getElementById("efeitos-ativacao");
  if(!c){c=document.createElement("div");c.id="efeitos-ativacao";c.setAttribute("aria-hidden","true");document.body.appendChild(c);}return c;}
 function centro(el){if(!el||!el.getBoundingClientRect)return{x:innerWidth/2,y:innerHeight/2,w:120,h:168};
  var r=el.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height};}
 function some(el,ms){setTimeout(function(){el.remove();},reduzido?60:ms);}
 function esc(s){return String(s||"").replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
 function cartaUsada(origem,opt){opt=opt||{};var el=origem&&origem.nodeType?origem:null;
  var nome=opt.nome||(el&&(el.dataset.carta||el.getAttribute("aria-label")))||origem||"Carta";
  var img=opt.img||(el&&el.querySelector("img")&&el.querySelector("img").src)||"";
  var d=document.createElement("div");d.className="anim-ativacao-carta";
  d.innerHTML=(img?'<img src="'+esc(img)+'" alt="">':"")+'<div class="ativ-legenda"><b>'+esc(nome)+"</b>"+
   (opt.efeito?"<span>"+esc(opt.efeito)+"</span>":"")+"</div>";
  camada().appendChild(d);some(d,1750);return d;}
 function habilidade(el,icone){if(!el)return;el.classList.remove("anim-habilidade");void el.offsetWidth;el.classList.add("anim-habilidade");
  var c=centro(el),d=document.createElement("div");d.className="anim-ativacao-anel";
  d.style.cssText="left:"+c.x+"px;top:"+c.y+"px;width:"+Math.max(c.w,c.h)*1.12+"px;height:"+Math.max(c.w,c.h)*1.12+"px";
  d.innerHTML='<span class="ativ-icone">'+esc(icone||"✦")+"</span>";camada().appendChild(d);some(d,1100);
  if(window.AcervoEfeitos)AcervoEfeitos.pulso(.55);}
 function feixe(origem,alvo,cor){var a=centro(origem),b=centro(alvo);cor=cor||"#ffd968";
  var svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("class","anim-ativacao-feixe");svg.style.color=cor;
  var mx=(a.x+b.x)/2,my=Math.min(a.y,b.y)-110;
  svg.innerHTML='<path d="M'+a.x+" "+a.y+" Q"+mx+" "+my+" "+b.x+" "+b.y+'" stroke="'+cor+'" stroke-width="5"/>'+
   '<circle cx="'+b.x+'" cy="'+b.y+'" r="13" fill="none" stroke="'+cor+'" stroke-width="4"/>';
  camada().appendChild(svg);some(svg,850);habilidade(alvo,"◎");}
 function numero(el,qtd,tipo){var c=centro(el),d=document.createElement("div");
  d.className="anim-ativacao-numero "+tipo;d.textContent=(tipo==="cura"?"+":"−")+Math.abs(qtd||1);
  d.style.left=c.x+"px";d.style.top=c.y+"px";camada().appendChild(d);some(d,1350);
  if(el){el.classList.remove(tipo==="cura"?"anim-cura":"anim-dano");void el.offsetWidth;
   el.dataset.dano="−"+Math.abs(qtd||1);el.style.setProperty("--dano",Math.abs(qtd||1));
   el.classList.add(tipo==="cura"?"anim-cura":"anim-dano");}
  if(tipo==="cura")for(var i=0;i<6;i++){var x=document.createElement("span");x.className="anim-ativacao-cura-cruz";
   x.textContent="✚";x.style.left=(c.x-70+Math.random()*140)+"px";x.style.top=(c.y+30-Math.random()*50)+"px";
   x.style.animationDelay=(i*.09)+"s";camada().appendChild(x);some(x,1500);}}
 function marco(origem,destino){var a=centro(origem),b=centro(destino||document.querySelector(".pip:not(.cheio)")||origem);
  var d=document.createElement("div");d.className="anim-ativacao-ficha";d.textContent="§";
  d.style.left=a.x+"px";d.style.top=a.y+"px";camada().appendChild(d);
  if(d.animate&&!reduzido)d.animate([
   {transform:"translate(0,0) scale(.6) rotate(-24deg)",opacity:0},
   {transform:"translate("+((b.x-a.x)*.5)+"px,"+((b.y-a.y)*.5-120)+"px) scale(1.35) rotate(10deg)",opacity:1,offset:.55},
   {transform:"translate("+(b.x-a.x)+"px,"+(b.y-a.y)+"px) scale(1) rotate(0)",opacity:1}],
   {duration:1050,easing:"cubic-bezier(.16,1,.3,1)"});
  some(d,1150);if(window.AcervoEfeitos)AcervoEfeitos.burst(b.x,b.y);}
 function banner(titulo,sub){var d=document.createElement("div");d.className="anim-ativacao-banner";
  d.innerHTML='<div class="faixa"><h2>'+esc(titulo)+"</h2>"+(sub?"<p>"+esc(sub)+"</p>":"")+"</div>";
  camada().appendChild(d);some(d,1650);}
 var api={cartaUsada:cartaUsada,habilidade:habilidade,feixe:feixe,
  cura:function(el,q){numero(el,q,"cura");},dano:function(el,q){numero(el,q,"dano");},
  marco:marco,banner:banner};
 window.AcervoEfeitos=window.AcervoEfeitos||{};window.AcervoEfeitos.ativacao=api;
 Object.keys(api).forEach(function(k){window.AcervoEfeitos[k]=api[k];});
 var visto=new WeakMap();
 document.addEventListener("animationstart",function(e){
  var t=e.target;if(!t||!t.classList)return;var agora=Date.now();
  if(visto.get(t)&&agora-visto.get(t)<900)return;
  if(t.classList.contains("anim-jogar")&&t.dataset&&t.dataset.carta){visto.set(t,agora);cartaUsada(t,{efeito:"entrou em jogo"});}
  else if(t.classList.contains("anim-tese")){visto.set(t,agora);habilidade(t,"§");}
  else if(t.classList.contains("anim-marco")){visto.set(t,agora);marco(t,t);}
 },true);
})();

/* ===== v6 microanimações + atalhos + performance (Agente 4) =====
   Micro: carta pousando com sombra, Marco carimbando, Fonte acendendo.
   Auto-dispara a partir das classes que a UI já aplica (anim-jogar,
   anim-marco, anim-canalizar) sem tocar em ui.js/motor.js.
   Atalhos seguros: só clicam em botões que a UI já ofereceu na tela —
   nunca chamam o motor direto, então regra/turno continuam da UI.
   E encerrar · A atacar · H habilidade · T tese · M manter mão
   1–9 carta da mão · L registro · ? regras · S som
   Desfazer NÃO entra: ação assíncrona + IA + aleatoriedade exigem
   snapshot no motor (proposta em MELHORIAS-GAMEPLAY.md). */
(function () {
  "use strict";
  var reduzido = false;
  try { reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}

  function aplicar(el, classe, ms) {
    if (!el || !el.classList) return;
    el.classList.remove(classe); void el.offsetWidth;
    el.classList.add(classe);
    setTimeout(function () { el.classList.remove(classe); }, reduzido ? 80 : ms);
  }
  function pousar(el) { aplicar(el, "anim-pousar", 700); }
  function carimbar(el) {
    aplicar(el, "anim-carimbo-marco", 860);
    if (el && window.AcervoEfeitos && AcervoEfeitos.burst) {
      var r = el.getBoundingClientRect();
      AcervoEfeitos.burst(r.left + r.width / 2, r.top + r.height / 2);
    }
  }
  function acenderFonte(el) { aplicar(el, "anim-fonte-acende", 1050); }

  window.AcervoEfeitos = window.AcervoEfeitos || {};
  window.AcervoEfeitos.micro = { pousar: pousar, carimbar: carimbar, acenderFonte: acenderFonte };

  /* auto-disparo: observa as animações existentes da UI */
  var ultimo = new WeakMap();
  document.addEventListener("animationstart", function (e) {
    var t = e.target;
    if (!t || !t.classList || reduzido) return;
    var agora = Date.now();
    if (ultimo.get(t) && agora - ultimo.get(t) < 500) return;
    if (t.classList.contains("anim-jogar")) {
      ultimo.set(t, agora);
      /* zona animada é o contêiner: pousa a carta mais recente dele */
      var cartas = t.querySelectorAll ? t.querySelectorAll(".carta") : [];
      pousar(cartas.length ? cartas[cartas.length - 1] : t);
    } else if (t.classList.contains("anim-marco")) {
      ultimo.set(t, agora);
      var cheias = document.querySelectorAll(".casa.cheia, .casa-selo, .pip.cheio");
      if (cheias.length) carimbar(cheias[cheias.length - 1]);
    } else if (t.classList.contains("anim-canalizar")) {
      ultimo.set(t, agora);
      var fontes = document.querySelectorAll(".fonte:not(.virada)");
      /* escalona: cada Fonte acende um tique depois da anterior */
      fontes.forEach(function (f, i) {
        setTimeout(function () { acenderFonte(f); }, i * 110);
      });
    }
  }, true);

  /* performance: aparelho fraco/economia de dados desliga o fundo animado */
  try {
    var fraco = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) ||
      (navigator.deviceMemory && navigator.deviceMemory <= 2) ||
      (navigator.connection && navigator.connection.saveData);
    if (fraco) {
      var fundo = document.getElementById("efeitos-fundo");
      if (fundo) fundo.style.display = "none";
      window.AcervoEfeitos.qualidade = "reduzida";
    } else window.AcervoEfeitos.qualidade = "normal";
  } catch (e) { window.AcervoEfeitos.qualidade = "normal"; }

  /* ---------- atalhos de teclado (seguros: clicam no botão visível) ---------- */
  function botaoPorTexto(padrao) {
    var bs = document.querySelectorAll("#botoes button");
    for (var i = 0; i < bs.length; i++)
      if (!bs[i].disabled && padrao.test(bs[i].textContent)) return bs[i];
    return null;
  }
  function clicar(el) { if (el) { el.click(); return true; } return false; }

  var dica = null, dicaTimer = null;
  function mostrarDica() {
    if (!dica) {
      dica = document.createElement("div");
      dica.className = "acervo-atalhos-dica";
      dica.textContent = "Atalhos: E encerrar · A atacar · H habilidade · T tese · 1–9 mão · L registro · ? regras";
      document.body.appendChild(dica);
    }
    dica.classList.add("visivel");
    clearTimeout(dicaTimer);
    dicaTimer = setTimeout(function () { dica.classList.remove("visivel"); }, 4200);
  }

  document.addEventListener("keydown", function (ev) {
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    var alvo = ev.target;
    if (alvo && (/INPUT|TEXTAREA|SELECT/.test(alvo.tagName) || alvo.isContentEditable)) return;
    if (document.querySelector(".modal.show")) return; /* modal aberto: teclado é dele */
    var tela = document.getElementById("tela-jogo");
    if (!tela || tela.hidden) return;
    var k = ev.key.toLowerCase();
    var feito = false;
    if (k === "e") feito = clicar(botaoPorTexto(/encerrar/i));
    else if (k === "a") feito = clicar(botaoPorTexto(/atacar/i));
    else if (k === "h") feito = clicar(botaoPorTexto(/habilidade/i));
    else if (k === "t") feito = clicar(botaoPorTexto(/tese/i));
    else if (k === "m") feito = clicar(botaoPorTexto(/manter/i));
    else if (k === "s") feito = clicar(document.getElementById("btn-mudo") || document.getElementById("btn-som"));
    else if (k === "?") feito = clicar(document.getElementById("btn-regras"));
    else if (k === "l") {
      feito = clicar(document.getElementById("btn-log-gaveta"));
      if (!feito) {
        var log = document.getElementById("log");
        if (log) { log.scrollTop = log.scrollHeight; feito = true; }
      }
    } else if (/^[1-9]$/.test(k)) {
      var mao = document.querySelectorAll("#mao .carta");
      var carta = mao[Number(k) - 1];
      if (carta) { carta.click(); feito = true; }
    }
    if (feito) { ev.preventDefault(); mostrarDica(); }
  });
})();

/* ===== v7 eventos 3D de verdade (Agente 3) =====
   Substitui as microanimações CSS por modelos Three.js em primeiro plano:
   carimbo de cera/latão/madeira descendo no Marco, chama com brasas na
   Fonte, carta-caixa texturizada pousando com sombra e feixe tubular com
   projéteis de luz na habilidade/Tese. Dispara por diff do DOM (carta nova
   no campo, Fonte nova, casa cheia nova) + API manual, sem tocar na UI.
   API: AcervoEfeitos.eventos3d.{marco,fonte,carta,feixe,habilidade}
        AcervoEfeitos.micro.{pousar,carimbar,acenderFonte} (agora 3D)
        AcervoEfeitos.feixe / .ativacao.feixe / .ativacao.marco (agora 3D)
   Sem THREE ou com reduced-motion: mantém o comportamento anterior. */
(function () {
  "use strict";
  var reduzido = false;
  try { reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  if (reduzido || !window.THREE) return;
  var fraco = window.AcervoEfeitos && AcervoEfeitos.qualidade === "reduzida";
  var NP = fraco ? 26 : 64; /* partículas por explosão */

  /* ---------- palco 3D em primeiro plano, coordenadas em px ---------- */
  var canvas = document.createElement("canvas");
  canvas.id = "efeitos-eventos3d";
  canvas.setAttribute("aria-hidden", "true");
  var renderer, cena, cam, efeitos = [], rodando = false, relogio = null;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: false, powerPreference: "low-power" });
  } catch (e) { return; }
  renderer.setClearColor(0x000000, 0);
  cena = new THREE.Scene();
  cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 3000);
  cam.position.set(0, 0, 1200);
  cena.add(new THREE.AmbientLight(0xfff2d8, .85));
  var sol = new THREE.DirectionalLight(0xffe6b0, 1.15); sol.position.set(-260, 420, 700); cena.add(sol);
  var contra = new THREE.DirectionalLight(0xff9a4d, .45); contra.position.set(380, -220, 500); cena.add(contra);
  var largAntE = 0, altAntE = 0, tDimE = null;
  function dimensionar() {
    if (innerWidth === largAntE && innerHeight === altAntE) return;
    largAntE = innerWidth; altAntE = innerHeight;
    renderer.setPixelRatio(window.AcervoPerf ? AcervoPerf.dpr(1.35) : Math.min(devicePixelRatio || 1, fraco ? 1 : 1.35));
    renderer.setSize(innerWidth, innerHeight);
    cam.left = -innerWidth / 2; cam.right = innerWidth / 2;
    cam.top = innerHeight / 2; cam.bottom = -innerHeight / 2;
    cam.updateProjectionMatrix();
  }
  dimensionar();
  window.addEventListener("resize", function () {
    clearTimeout(tDimE); tDimE = setTimeout(dimensionar, 160);
  }, { passive: true });
  function montar() { document.body.appendChild(canvas); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar); else montar();

  function W(x, y, z) { return new THREE.Vector3(x - innerWidth / 2, innerHeight / 2 - y, z || 0); }
  function centro(el) {
    if (!el || !el.getBoundingClientRect) return { x: innerWidth / 2, y: innerHeight / 2, w: 110, h: 154 };
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, r: r };
  }
  var easeOut = function (k) { return 1 - Math.pow(1 - k, 3); };
  var easeIn = function (k) { return k * k * k; };
  var clamp01 = function (k) { return Math.max(0, Math.min(1, k)); };
  var trecho = function (k, a, b) { return clamp01((k - a) / (b - a)); };

  function registrar(grupo, dur, update) {
    cena.add(grupo);
    var mats = [];
    grupo.traverse(function (o) {
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) {
        m.transparent = true; mats.push({ m: m, base: m.opacity == null ? 1 : m.opacity });
      });
    });
    efeitos.push({ grupo: grupo, dur: dur, t: 0, update: update, mats: mats,
      fade: function (f) { mats.forEach(function (x) { x.m.opacity = x.base * f; }); } });
    if (!rodando) { rodando = true; relogio = new THREE.Clock(); requestAnimationFrame(loop); }
  }
  function descartar(ef) {
    cena.remove(ef.grupo);
    ef.grupo.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) {
        if (m.map && m.map.__descartar) m.map.dispose(); m.dispose();
      });
    });
  }
  function loop() {
    if (!efeitos.length) { rodando = false; renderer.clear(); return; }
    requestAnimationFrame(loop);
    if (document.hidden) { relogio.getDelta(); return; }
    var dt = Math.min(relogio.getDelta(), .09);
    for (var i = efeitos.length - 1; i >= 0; i--) {
      var ef = efeitos[i]; ef.t += dt;
      var k = clamp01(ef.t / ef.dur);
      try { ef.update(k, dt, ef); } catch (e) { k = 1; }
      if (k >= 1) { descartar(ef); efeitos.splice(i, 1); }
    }
    renderer.render(cena, cam);
  }

  /* ---------- texturas pintadas em canvas ---------- */
  function texturaCanvas(w, h, desenhar) {
    var c = document.createElement("canvas"); c.width = w; c.height = h;
    desenhar(c.getContext("2d"), w, h);
    var t = new THREE.CanvasTexture(c); t.__descartar = true; return t;
  }
  var texBrilho = texturaCanvas(128, 128, function (g) {
    var gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,244,200,1)"); gr.addColorStop(.35, "rgba(255,196,80,.65)");
    gr.addColorStop(1, "rgba(255,140,30,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  });
  var texChama = texturaCanvas(128, 192, function (g) {
    function lingua(cx, base, alt, larg, cor0, cor1) {
      var gr = g.createRadialGradient(cx, base - alt * .25, 4, cx, base - alt * .45, alt * .75);
      gr.addColorStop(0, cor0); gr.addColorStop(1, cor1); g.fillStyle = gr;
      g.beginPath(); g.moveTo(cx, base - alt);
      g.bezierCurveTo(cx + larg, base - alt * .55, cx + larg * .72, base - alt * .12, cx, base);
      g.bezierCurveTo(cx - larg * .72, base - alt * .12, cx - larg, base - alt * .55, cx, base - alt);
      g.fill();
    }
    lingua(64, 188, 182, 46, "rgba(255,150,40,.95)", "rgba(200,50,0,0)");
    lingua(64, 188, 132, 30, "rgba(255,205,80,.98)", "rgba(255,120,10,0)");
    lingua(64, 188, 80, 17, "rgba(255,248,215,1)", "rgba(255,190,60,0)");
  });
  var texCera = texturaCanvas(256, 256, function (g) {
    var gr = g.createRadialGradient(96, 84, 12, 128, 128, 132);
    gr.addColorStop(0, "#c93a2c"); gr.addColorStop(.62, "#9c1f16"); gr.addColorStop(1, "#64100b");
    g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 126, 0, 6.29); g.fill();
    for (var i = 0; i < 900; i++) { /* grão da cera */
      g.fillStyle = "rgba(" + (140 + Math.random() * 110 | 0) + ",40,28," + (Math.random() * .16) + ")";
      g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    g.strokeStyle = "rgba(255,205,160,.75)"; g.lineWidth = 5;
    g.beginPath(); g.arc(128, 128, 96, 0, 6.29); g.stroke();
    g.strokeStyle = "rgba(80,8,4,.8)"; g.lineWidth = 3;
    g.beginPath(); g.arc(128, 128, 86, 0, 6.29); g.stroke();
    g.fillStyle = "#ffe3c2"; g.font = "700 118px Georgia,serif";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.shadowColor = "rgba(60,5,2,.9)"; g.shadowOffsetY = 4;
    g.fillText("§", 128, 136);
  });
  var texMadeira = texturaCanvas(256, 256, function (g) {
    g.fillStyle = "#5a3418"; g.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 46; i++) {
      g.strokeStyle = "rgba(" + (30 + Math.random() * 60 | 0) + "," + (16 + Math.random() * 34 | 0) + ",6," + (.25 + Math.random() * .4) + ")";
      g.lineWidth = 1 + Math.random() * 3; g.beginPath();
      var y = Math.random() * 256; g.moveTo(0, y);
      g.bezierCurveTo(80, y + 8 - Math.random() * 16, 170, y + 8 - Math.random() * 16, 256, y);
      g.stroke();
    }
    var gr = g.createLinearGradient(0, 0, 256, 0);
    gr.addColorStop(0, "rgba(255,210,150,.20)"); gr.addColorStop(.5, "rgba(255,210,150,0)");
    gr.addColorStop(1, "rgba(0,0,0,.32)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  });
  function mat(cor, extra) {
    var m = new THREE.MeshStandardMaterial(Object.assign(
      { color: cor, roughness: .42, metalness: .35 }, extra || {}));
    return m;
  }
  var MAT_LATAO = function () { return mat(0xc9973f, { roughness: .28, metalness: .92 }); };
  var MAT_MADEIRA = function () { return new THREE.MeshStandardMaterial(
    { map: texMadeira, roughness: .62, metalness: .05 }); };

  /* ---------- peças reutilizáveis ---------- */
  /* opts (opcional): { n, tamanho, subidaMax, arrasto } — sem opts, o
     comportamento é o de sempre (marco/carta/habilidade intactos). subidaMax
     é o teto de subida em px acima da origem (brasas contidas da Fonte). */
  function explosao(origem, cores, forca, gravidade, opts) {
    opts = opts || {};
    var n = opts.n || NP;
    var pos = new Float32Array(n * 3), vel = [];
    for (var i = 0; i < n; i++) {
      pos.set([origem.x, origem.y, origem.z + 12], i * 3);
      var a = Math.random() * 6.283, s = (0.35 + Math.random()) * forca;
      vel.push([Math.cos(a) * s, Math.sin(a) * s + forca * .55, (Math.random() - .5) * forca * .8]);
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    var m = new THREE.PointsMaterial({ size: opts.tamanho || 13, map: texBrilho, transparent: true,
      depthWrite: false, blending: THREE.AdditiveBlending,
      color: cores[Math.random() * cores.length | 0] });
    var pts = new THREE.Points(geo, m);
    return { obj: pts, passo: function (dt) {
      var arr = geo.attributes.position.array;
      var freio = opts.arrasto ? Math.max(0, 1 - opts.arrasto * dt) : 1;
      for (var j = 0; j < n; j++) {
        vel[j][1] -= (gravidade || 620) * dt;
        vel[j][0] *= freio; vel[j][1] *= freio; vel[j][2] *= freio;
        arr[j * 3] += vel[j][0] * dt; arr[j * 3 + 1] += vel[j][1] * dt; arr[j * 3 + 2] += vel[j][2] * dt;
        if (opts.subidaMax != null && arr[j * 3 + 1] > origem.y + opts.subidaMax) {
          arr[j * 3 + 1] = origem.y + opts.subidaMax;
          if (vel[j][1] > 0) vel[j][1] = 0;
        }
      }
      geo.attributes.position.needsUpdate = true;
    } };
  }
  function anelChoque(raio, cor) {
    var m = new THREE.Mesh(new THREE.RingGeometry(raio * .965, raio, 64),
      new THREE.MeshBasicMaterial({ color: cor, transparent: true, side: THREE.DoubleSide,
        depthWrite: false, blending: THREE.AdditiveBlending }));
    return m;
  }
  function brilhoSprite(escala, cor, opacidade) {
    var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBrilho, color: cor || 0xffc45e,
      transparent: true, opacity: opacidade == null ? .8 : opacidade,
      depthWrite: false, blending: THREE.AdditiveBlending }));
    s.scale.set(escala, escala, 1); return s;
  }

  /* ---------- 1. MARCO: carimbo 3D descendo e batendo ---------- */
  function marco3d(destinoEl) {
    var c = centro(destinoEl), alvo = W(c.x, c.y, 0);
    var R = Math.max(46, Math.min(62, c.w * 1.5));
    var grupo = new THREE.Group();
    var carimbo = new THREE.Group();
    /* carimbo em pé: cera embaixo (face § pra mesa), cabo de madeira em cima */
    var cera = new THREE.Mesh(new THREE.CylinderGeometry(R * .94, R * 1.05, 15, 48),
      mat(0x8f1c12, { roughness: .38, metalness: .08 }));
    carimbo.add(cera);
    var face = new THREE.Mesh(new THREE.CircleGeometry(R * 1.02, 48),
      new THREE.MeshStandardMaterial({ map: texCera, roughness: .34, metalness: .06,
        side: THREE.DoubleSide }));
    face.rotation.x = Math.PI / 2; face.position.y = -8; carimbo.add(face);
    var aro = new THREE.Mesh(new THREE.TorusGeometry(R + 2, 5, 14, 56), MAT_LATAO());
    aro.rotation.x = Math.PI / 2; aro.position.y = 6; carimbo.add(aro);
    var base = new THREE.Mesh(new THREE.CylinderGeometry(R * .62, R * .86, R * .42, 36), MAT_LATAO());
    base.position.y = R * .34; carimbo.add(base);
    var pescoco = new THREE.Mesh(new THREE.CylinderGeometry(R * .27, R * .38, R * .72, 28), MAT_MADEIRA());
    pescoco.position.y = R * .88; carimbo.add(pescoco);
    var cabo = new THREE.Mesh(new THREE.SphereGeometry(R * .56, 32, 24), MAT_MADEIRA());
    cabo.scale.set(1, 1.22, 1); cabo.position.y = R * 1.62; carimbo.add(cabo);
    var pomo = new THREE.Mesh(new THREE.SphereGeometry(R * .19, 20, 16), MAT_LATAO());
    pomo.position.y = R * 2.34; carimbo.add(pomo);
    grupo.add(carimbo);
    var anel = anelChoque(R, 0xffd968); anel.position.copy(alvo).z = 16; grupo.add(anel);
    var halo = brilhoSprite(R * 5.2, 0xffb45e, 0); halo.position.copy(alvo).z = 10; grupo.add(halo);
    var exp = null, bateu = false;
    registrar(grupo, 1.55, function (k, dt, ef) {
      var queda = trecho(k, 0, .34), impacto = trecho(k, .34, .46), subida = trecho(k, .58, 1);
      var y = alvo.y + (1 - easeIn(queda)) * 300 + easeOut(subida) * 340;
      var z = 240 * (1 - easeIn(queda)) + easeOut(subida) * 300;
      var amassa = impacto > 0 && impacto < 1 ? Math.sin(impacto * Math.PI) : 0;
      carimbo.position.set(alvo.x + (1 - queda) * -46, y, z);
      carimbo.rotation.set(.58 - queda * .14 + subida * .30, .38 * (1 - queda),
        -.34 * (1 - queda) - .06 + Math.sin(k * 9) * .012);
      carimbo.scale.set(1 + amassa * .10, 1 - amassa * .13, 1 - amassa * .30);
      if (k >= .34 && !bateu) {
        bateu = true;
        exp = explosao(alvo, [0xffd968, 0xff8a4d, 0xfff3d6], 300, 700);
        grupo.add(exp.obj);
        if (window.AcervoEfeitos && AcervoEfeitos.pulso) AcervoEfeitos.pulso(.8);
      }
      if (exp) { exp.passo(dt); exp.obj.material.opacity = 1 - trecho(k, .62, 1); }
      var onda = trecho(k, .34, .78);
      anel.scale.setScalar(.55 + easeOut(onda) * 1.9);
      anel.material.opacity = onda > 0 ? (1 - onda) * .95 : 0;
      halo.material.opacity = Math.sin(trecho(k, .30, .95) * Math.PI) * .75;
      ef.fade(1 - trecho(k, .86, 1));
    });
  }

  /* ---------- 2. FONTE: chama 3D acendendo com brasas ----------
     Contida na própria Fonte: a chama tem no máximo ~1,15× a altura do
     elemento (sem mínimo grande que estoure no celular), ancorada na base
     dele, e as brasas têm teto de subida — nada alcança o cabeçalho de
     contadores do painel FONTES nem o botão de ação vizinho. */
  function fonte3d(el, atraso) {
    var c = centro(el), base = W(c.x, c.y + c.h * .38, 30);
    var grupo = new THREE.Group();
    var chama = new THREE.Sprite(new THREE.SpriteMaterial({ map: texChama, transparent: true,
      depthWrite: false, blending: THREE.AdditiveBlending }));
    var alt = Math.max(20, Math.min(c.h * 1.15, 46));
    chama.scale.set(alt * .5, alt, 1); chama.position.copy(base); grupo.add(chama);
    var nucleo = brilhoSprite(alt * .95, 0xffa63e, .30);
    nucleo.position.copy(base).y += alt * .10; grupo.add(nucleo);
    var anel = anelChoque(Math.min(c.w, c.h) * .42, 0xffc45e);
    anel.position.copy(W(c.x, c.y, 18)); grupo.add(anel);
    /* gravidade negativa leve: sobem devagar e param no teto (subidaMax) */
    var brasas = explosao(base, [0xffd968, 0xff9a3e, 0xfff3d6], 26, -60,
      { n: fraco ? 10 : 20, tamanho: 7, subidaMax: alt * .75, arrasto: 1.6 });
    grupo.add(brasas.obj);
    var luz = new THREE.PointLight(0xffa63e, 1.1, 200); luz.position.copy(base).z = 90; grupo.add(luz);
    var espera = atraso || 0;
    registrar(grupo, 1.5 + espera, function (k, dt, ef) {
      var kk = trecho(k, espera / (1.5 + espera), 1);
      var acende = easeOut(trecho(kk, 0, .30)), apaga = trecho(kk, .72, 1);
      var tremula = 1 + Math.sin(performance.now() / 47) * .07 + Math.sin(performance.now() / 23) * .045;
      chama.scale.set(alt * .5 * acende * tremula, alt * acende * (2 - tremula) * (1 - apaga * .55), 1);
      chama.position.y = base.y + chama.scale.y * .40;
      chama.material.opacity = .85 * acende * (1 - apaga);
      nucleo.material.opacity = .30 * acende * (1 - apaga) * tremula;
      luz.intensity = 1.2 * acende * (1 - apaga) * tremula;
      var onda = trecho(kk, 0, .55);
      anel.scale.setScalar(.55 + easeOut(onda) * .8);
      anel.material.opacity = (1 - onda) * .55;
      if (kk > 0) brasas.passo(dt);
      brasas.obj.material.opacity = .8 * acende * (1 - apaga);
      /* fade final manual: ef.fade() restauraria a opacidade-base capturada
         no registro e anularia os tetos acima */
      var f = 1 - trecho(kk, .92, 1);
      chama.material.opacity *= f; nucleo.material.opacity *= f;
      anel.material.opacity *= f; brasas.obj.material.opacity *= f;
    });
  }

  /* ---------- 3. CARTA: caixa 3D texturizada pousando ---------- */
  function texturaDaCarta(el) {
    var img = el && el.querySelector && el.querySelector("img");
    if (img && img.complete && img.naturalWidth) {
      var t = new THREE.Texture(img); t.needsUpdate = true; t.__descartar = true; return t;
    }
    var nome = (el && el.dataset && el.dataset.carta) || "Carta";
    return texturaCanvas(300, 420, function (g) {
      g.fillStyle = "#e8dcc0"; g.fillRect(0, 0, 300, 420);
      g.strokeStyle = "#8a6a2a"; g.lineWidth = 10; g.strokeRect(10, 10, 280, 400);
      g.fillStyle = "#3a2a12"; g.font = "700 30px Georgia,serif"; g.textAlign = "center";
      g.fillText("§", 150, 120);
      g.font = "700 24px Georgia,serif";
      nome.split(" ").reduce(function (linhas, p) {
        if ((linhas[linhas.length - 1] + " " + p).length > 16) linhas.push(p);
        else linhas[linhas.length - 1] += " " + p; return linhas;
      }, [""]).forEach(function (l, i) { g.fillText(l.trim(), 150, 210 + i * 34); });
    });
  }
  function carta3d(el) {
    var c = centro(el), alvo = W(c.x, c.y, 26);
    var larg = Math.max(64, c.w), alt = Math.max(90, c.h);
    var grupo = new THREE.Group();
    var frente = new THREE.MeshStandardMaterial({ map: texturaDaCarta(el), roughness: .5, metalness: .05 });
    var versoTex = new THREE.TextureLoader().load("img/verso.jpg");
    versoTex.__descartar = true;
    var verso = new THREE.MeshStandardMaterial({ map: versoTex, roughness: .55, metalness: .05 });
    var borda = mat(0x9a742f, { roughness: .35, metalness: .75 });
    var carta = new THREE.Mesh(new THREE.BoxGeometry(larg, alt, 5),
      [borda, borda, borda, borda, frente, verso]);
    grupo.add(carta);
    var sombra = new THREE.Mesh(new THREE.CircleGeometry(larg * .62, 40),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .45, depthWrite: false }));
    sombra.scale.set(1, .30, 1); sombra.position.copy(W(c.x, c.y + alt * .52, 6)); grupo.add(sombra);
    var anel = anelChoque(larg * .55, 0xffd968);
    anel.scale.set(1, .34, 1); anel.position.copy(W(c.x, c.y + alt * .50, 14)); grupo.add(anel);
    var exp = null, pousou = false;
    var deCima = c.y > innerHeight / 2; /* jogador: vem de baixo; IA: de cima */
    registrar(grupo, 1.25, function (k, dt, ef) {
      var voo = easeOut(trecho(k, 0, .58)), assenta = trecho(k, .58, .78);
      var arco = Math.sin(voo * Math.PI);
      carta.position.set(
        alvo.x + (1 - voo) * (deCima ? -150 : 150),
        alvo.y + (1 - voo) * (deCima ? -190 : 210) + arco * 46,
        26 + (1 - voo) * 330);
      carta.rotation.set(
        (1 - voo) * (deCima ? .85 : -.85) + Math.sin(assenta * Math.PI) * -.05,
        (1 - voo) * Math.PI * 2,
        (1 - voo) * (deCima ? -.28 : .28));
      var amassa = assenta > 0 && assenta < 1 ? Math.sin(assenta * Math.PI) : 0;
      carta.scale.set(1 + amassa * .035, 1 - amassa * .05, 1);
      sombra.material.opacity = .16 + voo * .34;
      sombra.scale.set(.55 + voo * .5, .17 + voo * .15, 1);
      if (k >= .58 && !pousou) {
        pousou = true;
        exp = explosao(W(c.x, c.y + alt * .48, 20), [0xffd968, 0xe8cf8f, 0xfff3d6], 150, 420);
        grupo.add(exp.obj);
      }
      if (exp) { exp.passo(dt); exp.obj.material.opacity = 1 - trecho(k, .72, 1); }
      var onda = trecho(k, .58, .96);
      anel.scale.set(.5 + easeOut(onda) * 1.7, .17 + easeOut(onda) * .58, 1);
      anel.material.opacity = onda > 0 ? (1 - onda) * .85 : 0;
      ef.fade(1 - trecho(k, .84, 1));
    });
  }

  /* ---------- 4. HABILIDADE: feixe 3D com projéteis de luz ---------- */
  function feixe3d(origemEl, alvoEl, corHex) {
    var a = centro(origemEl), b = centro(alvoEl);
    var cor = new THREE.Color(corHex || "#ffd968");
    var p0 = W(a.x, a.y, 90), p2 = W(b.x, b.y, 90);
    var p1 = p0.clone().add(p2).multiplyScalar(.5);
    p1.y += Math.min(240, 90 + p0.distanceTo(p2) * .28); p1.z = 260;
    var curva = new THREE.QuadraticBezierCurve3(p0, p1, p2);
    var grupo = new THREE.Group();
    var tubo = new THREE.Mesh(new THREE.TubeGeometry(curva, 42, 4.2, 10, false),
      new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: .55,
        depthWrite: false, blending: THREE.AdditiveBlending }));
    grupo.add(tubo);
    var nucleo = new THREE.Mesh(new THREE.TubeGeometry(curva, 42, 1.7, 8, false),
      new THREE.MeshBasicMaterial({ color: 0xfff6da, transparent: true, opacity: .95,
        depthWrite: false, blending: THREE.AdditiveBlending }));
    grupo.add(nucleo);
    var tiros = [];
    for (var i = 0; i < 16; i++) {
      var s = brilhoSprite(34 - i, cor.getHex(), .95); grupo.add(s); tiros.push(s);
    }
    var cabeca = brilhoSprite(96, cor.getHex(), .95); grupo.add(cabeca);
    var anel = anelChoque(46, cor.getHex()); anel.position.copy(p2).z = 96; grupo.add(anel);
    var exp = null, acertou = false;
    var luz = new THREE.PointLight(cor.getHex(), 2.2, 420); grupo.add(luz);
    registrar(grupo, 1.15, function (k, dt, ef) {
      var viaja = easeOut(trecho(k, 0, .52));
      var pos = curva.getPoint(Math.max(.001, viaja));
      cabeca.position.copy(pos); luz.position.copy(pos).z += 60;
      tiros.forEach(function (s, i) {
        var tt = viaja - i * .028;
        s.visible = tt > 0;
        if (tt > 0) s.position.copy(curva.getPoint(tt));
        s.material.opacity = .95 * (1 - i / tiros.length) * (1 - trecho(k, .62, .92));
      });
      tubo.material.opacity = .55 * Math.sin(trecho(k, 0, .92) * Math.PI);
      nucleo.material.opacity = .95 * Math.sin(trecho(k, 0, .92) * Math.PI);
      if (k >= .52 && !acertou) {
        acertou = true;
        exp = explosao(p2, [cor.getHex(), 0xfff3d6, 0xffd968], 280, 560);
        grupo.add(exp.obj);
        if (window.AcervoEfeitos && AcervoEfeitos.pulso) AcervoEfeitos.pulso(.7);
      }
      if (exp) { exp.passo(dt); exp.obj.material.opacity = 1 - trecho(k, .7, 1); }
      var onda = trecho(k, .52, .98);
      anel.scale.setScalar(.4 + easeOut(onda) * 2.4);
      anel.material.opacity = onda > 0 ? (1 - onda) * .95 : 0;
      cabeca.material.opacity = .95 * (1 - trecho(k, .52, .72));
      ef.fade(1 - trecho(k, .9, 1));
    });
  }
  function habilidade3d(histEl, cor) {
    if (!histEl) return;
    var zona = histEl.dataset && histEl.dataset.zona || "";
    var lado = /-ia$/.test(zona) ? "ia" : "voce";
    var campo = histEl.closest && histEl.closest(".hs-campo");
    var origem = (campo && campo.querySelector(".hs-poder:not(.usado), .hs-poder")) || histEl;
    var destino = document.querySelector('[data-zona="ativo-' + lado + '"] .carta') ||
      document.querySelector('[data-zona="ativo-' + lado + '"]') || histEl;
    feixe3d(origem, destino, cor || "#ffd968");
  }

  /* ---------- gatilhos por diff do DOM (estado real do jogo) ---------- */
  function ladoDe(el, prefixos) {
    var n = el;
    while (n && n !== document.body) {
      var z = n.dataset && n.dataset.zona;
      if (z) for (var i = 0; i < prefixos.length; i++)
        if (z.indexOf(prefixos[i]) === 0) return z.slice(prefixos[i].length);
      n = n.parentElement;
    }
    return "?";
  }
  function foto() {
    var cartas = {}, fontes = {}, casas = {};
    document.querySelectorAll('[data-zona^="ativo-"] .carta, [data-zona^="banco-"] .carta')
      .forEach(function (el) {
        var chave = ladoDe(el, ["ativo-", "banco-"]) + "|" + (el.dataset.carta || el.textContent.trim());
        cartas[chave] = (cartas[chave] || 0) + 1;
      });
    document.querySelectorAll(".fonte").forEach(function (el) {
      var lado = ladoDe(el, ["fontes-"]); fontes[lado] = (fontes[lado] || 0) + 1;
    });
    document.querySelectorAll(".casa.cheia").forEach(function (el) {
      var lado = ladoDe(el, ["linha-"]); casas[lado] = (casas[lado] || 0) + 1;
    });
    return { cartas: cartas, fontes: fontes, casas: casas };
  }
  var anterior = null, timerFoto = null, ultimoDisparo = {};
  function podeDisparar(tipo) {
    var agora = Date.now();
    if (ultimoDisparo[tipo] && agora - ultimoDisparo[tipo] < 650) return false;
    ultimoDisparo[tipo] = agora; return true;
  }
  function conferir() {
    var tela = document.getElementById("tela-jogo");
    var atual = foto();
    if (!anterior || !tela || tela.hidden) { anterior = atual; return; }
    /* carta nova no campo (jogada ou evolução) */
    Object.keys(atual.cartas).forEach(function (chave) {
      if (atual.cartas[chave] > (anterior.cartas[chave] || 0) && podeDisparar("carta:" + chave)) {
        var nome = chave.split("|").slice(1).join("|");
        var els = document.querySelectorAll('[data-zona^="ativo-"] .carta, [data-zona^="banco-"] .carta');
        for (var i = els.length - 1; i >= 0; i--)
          if ((els[i].dataset.carta || "") === nome) { carta3d(els[i]); break; }
      }
    });
    /* Fonte(s) nova(s) canalizada(s): chama em cada uma, escalonada */
    Object.keys(atual.fontes).forEach(function (lado) {
      var novas = atual.fontes[lado] - (anterior.fontes[lado] || 0);
      if (novas > 0 && podeDisparar("fonte:" + lado)) {
        var zona = document.querySelector('[data-zona="fontes-' + lado + '"]');
        var els = zona ? zona.querySelectorAll(".fonte") : [];
        for (var i = 0; i < Math.min(novas, 3); i++) {
          var el = els[els.length - 1 - i];
          if (el) fonte3d(el, i * .16);
        }
      }
    });
    /* casa cheia nova: carimbo descendo nela */
    Object.keys(atual.casas).forEach(function (lado) {
      if (atual.casas[lado] > (anterior.casas[lado] || 0) && podeDisparar("marco:" + lado)) {
        var zona = document.querySelector('[data-zona="linha-' + lado + '"]');
        var els = zona ? zona.querySelectorAll(".casa.cheia") : [];
        if (els.length) marco3d(els[els.length - 1]);
      }
    });
    anterior = atual;
  }
  function agendarFoto() { clearTimeout(timerFoto); timerFoto = setTimeout(conferir, 45); }
  function observar() {
    anterior = foto();
    new MutationObserver(agendarFoto).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", observar);
  else observar();

  /* habilidade/Tese: classes que a UI já aplica no historiador */
  document.addEventListener("animationstart", function (e) {
    var t = e.target;
    if (!t || !t.classList) return;
    if (t.classList.contains("usou-habilidade") && podeDisparar("habilidade"))
      habilidade3d(t, "#ffd968");
    else if (t.classList.contains("anim-tese") && podeDisparar("tese"))
      habilidade3d(t, "#ff7a4d");
  }, true);

  /* ---------- API pública (substitui micro/feixe/marco anteriores) ---------- */
  window.AcervoEfeitos = window.AcervoEfeitos || {};
  AcervoEfeitos.eventos3d = { marco: marco3d, fonte: fonte3d, carta: carta3d,
    feixe: feixe3d, habilidade: habilidade3d, ativo: true };
  AcervoEfeitos.micro = { pousar: carta3d, carimbar: marco3d,
    acenderFonte: function (el) { fonte3d(el, 0); } };
  AcervoEfeitos.feixe = feixe3d;
  if (AcervoEfeitos.ativacao) {
    AcervoEfeitos.ativacao.feixe = feixe3d;
    AcervoEfeitos.ativacao.marco = function (origem, destino) { marco3d(destino || origem); };
  }
})();

/* ===== v8 ataque carta-contra-carta: voa, bate, volta ===== */
(function(){
 "use strict";
 var reduzido=false;try{reduzido=matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){}
 function achar(lado,nome){
  var outro=lado==="voce"?"ia":"voce";
  var zonas=document.querySelectorAll('[data-zona="ativo-'+outro+'"],[data-zona="banco-'+outro+'"]');
  for(var i=0;i<zonas.length;i++)if(zonas[i].dataset&&zonas[i].dataset.carta===nome)return zonas[i];
  return document.querySelector('[data-zona="ativo-'+outro+'"]');
 }
 function ataqueCarta(lado,dados){
  dados=dados||{};
  var atk=document.querySelector('[data-zona="ativo-'+lado+'"]');
  var alvo=achar(lado,dados.alvo);
  if(!atk||!alvo||reduzido||!atk.animate)return false;
  var a=atk.getBoundingClientRect(),b=alvo.getBoundingClientRect();
  if(!a.width||!b.width)return false;
  var dx=(b.left+b.width/2)-(a.left+a.width/2),dy=(b.top+b.height/2)-(a.top+a.height/2);
  var clone=atk.cloneNode(true);
  clone.removeAttribute("id");clone.classList.add("carta-ataque-voo");
  clone.style.cssText="left:"+a.left+"px;top:"+a.top+"px;width:"+a.width+"px;height:"+a.height+"px;margin:0";
  document.body.appendChild(clone);
  var giro=dx>=0?7:-7, impactoX=dx*.84, impactoY=dy*.84;
  clone.animate([
   {transform:"translate(0,0) scale(1) rotate(0deg)",offset:0},
   {transform:"translate("+(-dx*.07)+"px,"+(-dy*.07+10)+"px) scale(.94) rotate("+(-giro*.6)+"deg)",offset:.18},
   {transform:"translate("+(dx*.45)+"px,"+(dy*.45-46)+"px) scale(1.1) rotate("+giro+"deg)",offset:.36},
   {transform:"translate("+impactoX+"px,"+impactoY+"px) scale(1.14,.9) rotate("+giro*1.4+"deg)",offset:.47},
   {transform:"translate("+(dx*.68)+"px,"+(dy*.68-18)+"px) scale(1.05) rotate(0deg)",offset:.6},
   {transform:"translate("+(dx*.3)+"px,"+(dy*.3-30)+"px) scale(1.02) rotate("+(-giro*.5)+"deg)",offset:.8},
   {transform:"translate(0,0) scale(1) rotate(0deg)",offset:1}
  ],{duration:980,easing:"cubic-bezier(.25,.8,.3,1)"});
  setTimeout(function(){
   var alvo2=achar(lado,dados.alvo)||alvo;
   if(alvo2&&alvo2.animate)alvo2.animate([
    {transform:"translate(0,0) rotate(0deg)",filter:"brightness(2.2)"},
    {transform:"translate("+(dx>0?14:-14)+"px,"+(dy>0?10:-10)+"px) rotate("+(dx>0?4:-4)+"deg)",filter:"brightness(1.5)",offset:.35},
    {transform:"translate(0,0) rotate(0deg)",filter:"brightness(1)"}
   ],{duration:420,easing:"ease-out"});
   var ring=document.createElement("div");ring.className="ataque-impacto-ring";
   ring.style.left=(b.left+b.width/2)+"px";ring.style.top=(b.top+b.height/2)+"px";
   document.body.appendChild(ring);setTimeout(function(){ring.remove();},650);
   var num=document.createElement("div");num.className="ataque-impacto-dano";
   num.textContent="−"+Math.abs(dados.dano||1);
   num.style.left=(b.left+b.width/2)+"px";num.style.top=(b.top+b.height*.28)+"px";
   document.body.appendChild(num);setTimeout(function(){num.remove();},1250);
   if(window.AcervoEfeitos&&AcervoEfeitos.burst)AcervoEfeitos.burst(b.left+b.width/2,b.top+b.height/2,26);
   if(window.AcervoEfeitos&&AcervoEfeitos.pulso)AcervoEfeitos.pulso(.8);
  },460);
  setTimeout(function(){clone.remove();},1010);
  return true;
 }
 window.AcervoEfeitos=window.AcervoEfeitos||{};
 AcervoEfeitos.ataqueCarta=ataqueCarta;
})();
