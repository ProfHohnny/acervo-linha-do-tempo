/* Acervo — UI (Agente 2): interação, render da mesa, detalhe, som e animação.
   Programa contra o CONTRATO.md: motor em window.AcervoMotor, IA em
   window.AcervoIA, dados em window.ACERVO_CARTAS / ACERVO_ARTES.
   IDs assumidos do protótipo; o que faltar é criado via JS. */
(function () {
  "use strict";

  var motor = null;        // window.AcervoMotor
  var G = null;            // estado devolvido por criarJogo
  var escolhaAtual = null; // {pergunta, opcoes, resolve}
  var maoSelecionada = -1; // primeiro toque lê, segundo joga
  var animsPendentes = []; // [{zona, classe}] aplicadas após o render
  var ocupado = false;     // evita clique duplo durante ação assíncrona
  var ultimoTurno = null;  // detecta troca de turno pro banner
  var detalheFixado = false; // clique/toque fixa o inspetor; hover solta
  var descarteAbertoLado = null; // lado clicado no modal público de descartes
  var descarteAssinatura = ""; // evita redesenhar o modal a cada render
  var focoAntesDescarte = null; // devolve o foco pra pilha ao fechar
  var avisoPilhaTimer = null;
  var renderCache = {}; // anti-flicker: seção igual não é reconstruída

  var TEMPOS_FALLBACK = {
    "Pré-História": { cor: "#c07a2a", simbolo: "✋" },
    "Antiguidade": { cor: "#b8862b", simbolo: "🏛" },
    "Idade Média": { cor: "#6d4a8a", simbolo: "🛡" },
    "Idade Moderna": { cor: "#274b73", simbolo: "🧭" },
    "Idade Contemporânea": { cor: "#a33327", simbolo: "⚙" },
    "Neutra": { cor: "#6b6257", simbolo: "§" }
  };
  var HIST_FALLBACK = {
    mira: { nome: "Mira Talha", epiteto: "a Cronista da Pedra",
      tempos: ["Pré-História", "Antiguidade"],
      habilidade: "Escavação — vire Mira: olhe o topo do deck; se for personagem, pode pegar e descartar outra carta.",
      tese: "Primeira Inscrição — devolve um personagem do descarte pro banco, sem dano.",
      resumo: "Corpos grandes, cura e segunda chance. Linha de evolução: Alexandre, da Macedônia ao mito." },
    valentina: { nome: "Valentina Maré-Alta", epiteto: "a Senhora das Marés Longas",
      tempos: ["Idade Moderna", "Idade Contemporânea"],
      habilidade: "Maré Longa — vire Valentina: desvire 1 Fonte tua.",
      tese: "Um Século em um Dia — compre 2 cartas e canalize 2 Fontes extras.",
      resumo: "Recurso, compra e mobilidade. Linha de evolução: a Operária que vira Voz das Ruas." }
  };
  var REGRAS = [
    "ACERVO — regras do protótipo", "",
    "SÍMBOLOS: ✋ Pré-História · 🏛 Antiguidade · 🛡 Idade Média · 🧭 Idade Moderna · ⚙ Idade Contemporânea · § Neutra (na Linha do Tempo, casa registrada). Número sozinho = Energia; ◆ = Evidência do Tempo; 2+◆ = 2 Energia + 1 Evidência; (1◆) = custo do ataque; ⬆ = Consagração/evolução; 4/6 = vida atual/total; −2 = dano marcado; FEITO = pode evoluir ou virar Marco. Losango ◆ na linha de tipo = raridade: marrom-acinzentado Comum, azul-acinzentado Incomum, dourado Rara, vermelho Mítica. ⚡ = Energia/Fontes de pé; 3/6 = Marcos; O·A·L = Origem, Apogeu e Legado; ✦ = habilidade do historiador; 🔴 = Tese de uso único; botão cinza/virado = já usado.", "",
    "Vence quem registrar 6 Marcos na própria Linha do Tempo (3 de cada Tempo do historiador: Origem, Apogeu, Legado), deixar o oponente sem ativo nem banco, ou pelo deck acabar com mais Marcos.", "",
    "Turno: registrar Marco → desvira tudo → canaliza 2 Fontes → compra 1 → joga cartas → pode trocar o ativo por 1 Energia → ataca 1 vez. Quem joga em segundo canaliza 4 Fontes e compra 1 carta extra no primeiro turno; quem começa não compra no primeiro turno.", "",
    "Fontes: virar = 1 Energia (o número do custo). Reciclar uma Fonte do Tempo (volta pro fundo do deck de Fontes) = 1 Evidência ◆ daquele Tempo. Ataque custa Evidência do Tempo do personagem.", "",
    "Marco: no início do turno, o ativo que atacou no turno anterior ou sofreu dano e sobreviveu tem FEITO e pode ser registrado: sai da batalha pra sempre e ocupa a próxima casa do Tempo dele. Máximo 1 por turno. Fechar os 3 de um Tempo dispara Virada de Era: compre 2 e busque um personagem do outro Tempo.", "",
    "Evolução: só o ativo com FEITO evolui (Figura → Consagrado → Mito), pagando a Consagração, curando 2 e mantendo o dano. Máximo 2 Consagrações por jogador na partida. Consagrado e Mito nunca entram direto da mão.", "",
    "Personagem não ataca no turno em que entra. Banco de até 3. Relíquias até 2 na mesa. Sem fraqueza entre Tempos.",
    "Habilidade de carta não tem botão de ativação: ENTRADA/EFEITO dispara ao jogar, PASSIVA vale na mesa, GATILHO dispara na condição. O selo ✦ na carta mostra custo e estado; ao disparar, ela pulsa com nome e texto.",
    "Historiador: habilidade 1 vez por turno, Tese 1 vez por partida. Pra reler o texto das duas no meio da partida, toque no botão ✦ no topo da tela ou no retrato de um dos historiadores: abre a ficha dos dois, com habilidade, Tese e estado de cada uma. Consultar não ativa nada nem passa o turno.",
    "No celular: primeiro toque numa carta jogável lê a habilidade, segundo toque joga."
  ].join("\n");

  function $(s) { return document.querySelector(s); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function tempos() { return (motor && motor.TEMPOS) || TEMPOS_FALLBACK; }
  function historiadores() { return (motor && motor.HISTORIADORES) || HIST_FALLBACK; }
  function carta(nome) {
    if (motor && motor.carta) { try { return motor.carta(nome); } catch (e) { /* cai pro fallback */ } }
    return (window.ACERVO_CARTAS || []).find(function (c) { return c.nome === nome; }) || {};
  }
  function arte(nome) { return (window.ACERVO_ARTES || {})[nome] || ""; }
  function som(tipo) { try { if (window.AcervoSom) window.AcervoSom.tocar(tipo); } catch (e) { /* ignora */ } }
  function marcosDe(p) {
    if (motor && motor.marcos) { try { return motor.marcos(p); } catch (e) { /* fallback */ } }
    return p.tempos.reduce(function (s, t) { return s + p.linha[t].filter(Boolean).length; }, 0);
  }
  function vidaMaxDe(p, x) {
    if (motor && motor.vidaMax) { try { return motor.vidaMax(p, x); } catch (e) { /* fallback */ } }
    return Number(carta(x.nome).vida) || 0;
  }
  function ehMeuTurno() {
    return G && G.atual === G.voce && G.fase === "principal" && !escolhaAtual && !ocupado;
  }

  /* ---------- camada "jogo": banner, hierarquia, overlay, gaveta ---------- */
  function injetarEstiloJogo() {
    if (document.getElementById("acervo-ui-jogo")) return;
    var s = document.createElement("style"); s.id = "acervo-ui-jogo";
    s.textContent =
      "#banner-turno{position:fixed;inset:0;display:grid;place-items:center;z-index:200;pointer-events:none}" +
      "#banner-turno .faixa{background:linear-gradient(90deg,transparent,rgba(12,9,4,.92) 18%,rgba(12,9,4,.92) 82%,transparent);" +
      "padding:1.1rem 4.5rem;text-align:center;animation:bannerEntra .38s cubic-bezier(.2,1.4,.4,1)}" +
      "#banner-turno h2{margin:0;font-size:clamp(2rem,6vw,3.6rem);letter-spacing:.14em;color:#f3e9d2;text-shadow:0 4px 22px #000}" +
      "#banner-turno p{margin:.2rem 0 0;color:#c9a227;font-style:italic;font-size:clamp(.95rem,2vw,1.2rem)}" +
      "#banner-turno.saindo{opacity:0;transition:opacity .35s}" +
      "@keyframes bannerEntra{from{transform:scale(.82);opacity:0}to{transform:scale(1);opacity:1}}" +
      ".btn-primario-gigante{font-size:1.35rem!important;font-weight:800;padding:.85rem 2.4rem!important;" +
      "min-height:64px!important;letter-spacing:.06em;box-shadow:0 8px 24px rgba(0,0,0,.55)}" +
      ".btn-secundario{font-size:.92rem!important;padding:.45rem 1rem!important;opacity:.92}" +
      "#detalhe{transition:opacity .18s,transform .18s}" +
      "#detalhe.inspetor-oculto{opacity:0;pointer-events:none;transform:translateX(18px)}" +
      "#btn-log-gaveta{display:block;width:100%;margin:.6rem 0 .3rem;background:#2e2412;color:#f3e9d2;" +
      "border:1px solid #6b5322;border-radius:6px;padding:.55rem;font-family:inherit;cursor:pointer}" +
      "#log.log-recolhido{display:none}" +
      ".campo{grid-template-columns:auto auto minmax(0,1fr) auto auto!important}" +
      ".zona-pilhas{display:flex;gap:.7rem;align-items:flex-start;padding:.35rem .45rem 1.45rem}" +
      ".pilha{position:relative;width:clamp(68px,5.8vw,94px);aspect-ratio:5/7;border-radius:8px;" +
      "display:grid;place-items:center;font:inherit;font-size:1.5rem;color:#e8d5a3;flex:none;padding:0;appearance:none;cursor:pointer;" +
      "background-image:url(img/verso.jpg),repeating-linear-gradient(45deg,#3a2a12 0 6px,#2e2110 6px 12px);background-size:cover,auto;background-position:center;" +
      "border:2px solid #8a6d2f;box-shadow:3px 3px 0 #241a0c,6px 6px 0 rgba(0,0,0,.45),0 10px 18px rgba(0,0,0,.5)}" +
      ".pilha-fontes{border-color:#4d7a52;box-shadow:inset 0 0 0 999px rgba(24,86,44,.38),3px 3px 0 #241a0c,6px 6px 0 rgba(0,0,0,.45)}" +
      ".pilha-descarte{width:clamp(76px,6.5vw,106px);background:rgba(0,0,0,.3);border-style:dashed;overflow:visible}" +
      ".pilha-descarte img{width:100%;height:100%;object-fit:cover;border-radius:5px;display:block}" +
      ".pilha .contador{position:absolute;right:-8px;top:-10px;min-width:26px;height:26px;padding:0 5px;" +
      "border-radius:999px;background:#7a1f1a;color:#fff;font-size:.85rem;font-weight:800;" +
      "display:grid;place-items:center;border:2px solid #e8d5a3;box-shadow:0 4px 10px rgba(0,0,0,.55);z-index:2}" +
      ".pilha .rotulo-pilha{position:absolute;left:50%;bottom:-1.15rem;transform:translateX(-50%);" +
      "font-size:.62rem;letter-spacing:.08em;text-transform:uppercase;color:#cbb27a;white-space:nowrap}" +
      "@media(max-width:767px){.campo{grid-template-columns:auto minmax(0,1fr)!important}" +
      ".zona-pilhas{grid-column:1/-1;justify-content:center}.pilha{width:62px}.pilha-descarte{width:70px}}" +
      "@media(prefers-reduced-motion:reduce){#banner-turno .faixa{animation:none}}" +
      /* Board Hearthstone fiel: grade 3 colunas, ZERO absoluto sobre centro */
      "#tela-jogo .hs-campo{position:relative;display:grid!important;grid-template-columns:minmax(148px,196px) minmax(0,1fr) minmax(128px,176px);grid-template-areas:'esq meio dir';align-items:stretch;gap:.6rem;padding:.45rem .7rem;min-height:0}" +
      "#tela-jogo .hs-esq{grid-area:esq;display:flex;flex-direction:column;justify-content:space-between;gap:.45rem;min-width:0}" +
      "#tela-jogo .hs-ia .hs-esq{flex-direction:column-reverse}" +
      "#tela-jogo .hs-meio{grid-area:meio;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.3rem;min-width:0}" +
      "#tela-jogo .hs-ia .hs-heroi-linha{order:-1}" +
      "#tela-jogo .hs-dir{grid-area:dir;display:flex;align-items:center;min-width:0}" +
      "#tela-jogo .hs-centro{display:flex;align-items:flex-end;justify-content:center;gap:.55rem;min-width:0;max-width:100%}" +
      "#tela-jogo .hs-heroi-linha{display:flex;align-items:flex-end;justify-content:center}" +
      "#tela-jogo .hs-trilha{display:flex;flex-direction:column;gap:.3rem;align-items:flex-start;min-width:0}" +
      "#tela-jogo .hs-lado .trilha{gap:.25rem;padding:.3rem .45rem;flex-wrap:wrap}" +
      "#tela-jogo .hs-lado .casa{width:32px}#tela-jogo .hs-lado .casa-nome{font-size:.48rem;letter-spacing:0}" +
      "#tela-jogo .hs-lado .trilha-fio{gap:.4rem}" +
      "#tela-jogo .hs-pilhas .zona-pilhas{display:flex;flex-direction:row;gap:.4rem;padding:.15rem .15rem 1.15rem}" +
      "body #tela-jogo .hs-pilhas .pilha{width:44px!important}body #tela-jogo .hs-pilhas .pilha-descarte{width:50px!important}" +
      "#tela-jogo .hs-fontes{width:100%;min-width:0}" +
      "#tela-jogo .hs-retrato{position:relative;width:clamp(84px,11dvh,112px);aspect-ratio:1/1.08;border-radius:56px 56px 14px 14px;overflow:hidden;border:4px solid #c9a227;box-shadow:0 10px 22px rgba(0,0,0,.65),inset 0 0 0 2px #2e2110;background:#2e2110;cursor:pointer}" +
      "#tela-jogo .hs-ia .hs-retrato{width:clamp(72px,9.5dvh,96px)}" +
      "#tela-jogo .hs-retrato img{width:100%;height:100%;object-fit:cover;object-position:50% 18%;display:block}" +
      "#tela-jogo .hs-retrato.virada{filter:grayscale(.7) brightness(.65)}" +
      "#tela-jogo .hs-poder{flex:none;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;font-size:1.25rem;color:#ffe9a8;background:radial-gradient(circle at 35% 30%,#7a5a1e,#2e2110 72%);border:3px solid #c9a227;box-shadow:0 8px 18px rgba(0,0,0,.6);margin-bottom:.6rem}" +
      "#tela-jogo .hs-poder.usado{filter:grayscale(.85) brightness(.55)}" +
      "#tela-jogo .hs-heroi-coluna{display:flex;flex-direction:column;align-items:center;min-width:0}" +
      "#tela-jogo .hs-marcos{position:static;flex:none;min-width:36px;height:28px;padding:0 7px;border-radius:999px;display:inline-grid;place-items:center;background:radial-gradient(circle at 35% 30%,#b03a2e,#5e1710 75%);border:2px solid #e8d5a3;color:#fff;font:800 .82rem Georgia,serif;box-shadow:0 4px 10px rgba(0,0,0,.55),inset 0 1px 3px rgba(255,255,255,.35)}" +
      "#tela-jogo .hs-nome-heroi{display:flex;align-items:center;justify-content:center;gap:.45rem;text-align:left;color:#f3e9d2;font:700 .8rem Georgia,serif;text-shadow:0 2px 8px #000;margin-top:.3rem;max-width:230px}" +
      "#tela-jogo .hs-nome-texto{min-width:0}" +
      "#tela-jogo .hs-nome-heroi small{display:block;font-weight:400;font-style:italic;color:#cbb27a;font-size:.66rem}" +
      "#tela-jogo #mao .carta{transform:rotate(var(--giro,0deg)) translateY(var(--sobe,0px));transform-origin:50% 118%}" +
      "#tela-jogo #mao .carta:hover,#tela-jogo #mao .carta:focus-visible{transform:translateY(-46px) rotate(0deg) scale(1.32);z-index:95!important}" +
      "#tela-jogo #mao .carta.selecionada{transform:translateY(-30px) rotate(0deg) scale(1.18);z-index:90!important}" +
      "#tela-jogo #acoes{display:flex;align-items:center;gap:.8rem}" +
      "#tela-jogo #botoes{margin-left:auto;display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;justify-content:flex-end}" +
      "#tela-jogo .btn-encerrar-gigante{order:99;min-width:196px;min-height:74px!important;font-size:1.5rem!important;font-weight:900;letter-spacing:.05em;border-radius:14px;box-shadow:0 10px 26px rgba(0,0,0,.65),inset 0 2px 0 rgba(255,255,255,.35)}" +
      "@media(max-width:900px){#tela-jogo .hs-campo{grid-template-columns:minmax(104px,128px) minmax(0,1fr) minmax(92px,118px);gap:.35rem;padding:.35rem}#tela-jogo .hs-pilhas .pilha{width:40px}#tela-jogo .hs-pilhas .pilha-descarte{width:46px}#tela-jogo .hs-lado .casa{width:25px}#tela-jogo .hs-lado .casa-carta{display:none}}" +
      "@media(max-width:600px){#tela-jogo .hs-campo{grid-template-columns:minmax(82px,96px) minmax(0,1fr) minmax(76px,92px);gap:.25rem;padding:.3rem .25rem}#tela-jogo .hs-retrato{width:64px}#tela-jogo .hs-ia .hs-retrato{width:56px}#tela-jogo .hs-poder{width:36px;height:36px;font-size:1rem;margin-bottom:.3rem}#tela-jogo .hs-nome-heroi{font-size:.66rem;max-width:120px}#tela-jogo .hs-nome-heroi small{display:none}#tela-jogo .hs-centro{gap:.2rem}body #tela-jogo .hs-centro .zona-ativo .carta,body #tela-jogo .hs-centro .zona-ativo .vazio{width:54px!important}body #tela-jogo .hs-centro .zona-banco .carta,body #tela-jogo .hs-centro .zona-banco .slot-banco{width:42px!important}body #tela-jogo .hs-pilhas .pilha{width:26px!important;min-width:0!important;min-height:0!important}body #tela-jogo .hs-pilhas .pilha-descarte{width:30px!important}#tela-jogo .hs-pilhas .zona-pilhas{gap:.2rem;padding-bottom:1rem}#tela-jogo .hs-lado .casa{width:20px}#tela-jogo .hs-lado .casa-nome{display:none}#tela-jogo .btn-encerrar-gigante{flex:1 1 100%;min-width:160px;min-height:64px!important;font-size:1.25rem!important}#tela-jogo #mao .carta{transform:none}}" +
      "body #tela-jogo .hs-campo .hs-esq,body #tela-jogo .hs-campo .hs-meio,body #tela-jogo .hs-campo .hs-dir,body #tela-jogo .hs-campo .hs-trilha,body #tela-jogo .hs-campo .hs-pilhas,body #tela-jogo .hs-campo .hs-fontes,body #tela-jogo .hs-campo .hs-centro,body #tela-jogo .hs-campo .hs-heroi-linha{position:static!important;transform:none!important;max-width:100%!important}" +
      "html body #tela-jogo div.campo.hs-campo{display:grid!important;grid-template-rows:minmax(0,1fr)!important;grid-template-columns:minmax(148px,196px) minmax(0,1fr) minmax(128px,176px)!important;grid-template-areas:'esq meio dir'!important;width:100%!important;height:100%!important;overflow:hidden!important}" +
      "@media(max-width:900px){html body #tela-jogo div.campo.hs-campo{grid-template-columns:minmax(104px,128px) minmax(0,1fr) minmax(92px,118px)!important}}" +
      "@media(max-width:600px){html body #tela-jogo div.campo.hs-campo{grid-template-columns:minmax(82px,96px) minmax(0,1fr) minmax(76px,92px)!important}}";
    document.head.appendChild(s);
  }
  function bannerTurno(titulo, sub) {
    injetarEstiloJogo();
    var velho = document.getElementById("banner-turno");
    if (velho) velho.remove();
    var b = document.createElement("div");
    b.id = "banner-turno"; b.setAttribute("aria-hidden", "true");
    b.innerHTML = '<div class="faixa"><h2>' + esc(titulo) + "</h2>" +
      (sub ? "<p>" + esc(sub) + "</p>" : "") + "</div>";
    document.body.appendChild(b);
    setTimeout(function () { b.classList.add("saindo"); }, 1150);
    setTimeout(function () { b.remove(); }, 1550);
  }
  function prepararGavetaLog() {
    var log = $("#log");
    if (!log || document.getElementById("btn-log-gaveta")) return;
    var btn = document.createElement("button");
    btn.id = "btn-log-gaveta"; btn.type = "button";
    btn.textContent = "📜 Registro da partida ▸";
    btn.setAttribute("aria-expanded", "false");
    log.parentNode.insertBefore(btn, log);
    log.classList.add("log-recolhido");
    btn.addEventListener("click", function () {
      var aberto = log.classList.toggle("log-recolhido") === false;
      btn.textContent = "📜 Registro da partida " + (aberto ? "▾" : "▸");
      btn.setAttribute("aria-expanded", aberto ? "true" : "false");
      if (aberto) log.scrollTop = log.scrollHeight;
    });
  }

  /* ---------- elementos que podem faltar no index ---------- */
  function garantir(id, tag, pai, classe) {
    var el = document.getElementById(id);
    if (el) return el;
    el = document.createElement(tag || "div");
    el.id = id;
    if (classe) el.className = classe;
    (pai || document.body).appendChild(el);
    return el;
  }
  function garantirEstrutura() {
    var inicio = garantir("inicio", "section");
    if (!$("#escolha")) {
      inicio.innerHTML = "<h2>Escolha seu historiador</h2>" +
        "<p>Você pilota um deck; a inteligência artificial pilota o outro. " +
        "Registre 6 Marcos na sua Linha do Tempo antes dela.</p>" +
        '<div class="escolha" id="escolha"></div>';
    }
    var jogo = garantir("jogo", "main");
    if (!$("#lado-ia")) {
      jogo.innerHTML =
        '<div id="mesa"><div class="lado" id="lado-ia"></div>' +
        '<div id="acoes"><span class="recado" id="recado" role="status" aria-live="polite"></span>' +
        '<span id="botoes"></span></div>' +
        '<div class="lado" id="lado-voce"></div>' +
        '<div><div class="zona"><span class="rotulo">Sua mão — clique numa carta destacada pra jogar</span></div>' +
        '<div id="mao"></div></div></div>' +
        '<div id="lateral"><div id="detalhe"></div><h3>Registro da partida</h3><div id="log"></div></div>';
    }
    garantir("detalhe", "aside", $("#lateral") || jogo);
    garantir("log", "div", $("#lateral") || jogo);
    garantir("recado", "span", $("#acoes") || jogo);
    garantir("botoes", "span", $("#acoes") || jogo);
    // botão de mudo ao lado dos demais (ou solto no topo)
    if ($("#btn-som")) { $("#btn-som").id = "btn-mudo"; }
    if (!$("#btn-mudo")) {
      var ref = $("#btn-regras") || $("#btn-reiniciar");
      var b = document.createElement("button");
      b.id = "btn-mudo";
      b.className = "btn btn-outline-light escuro";
      b.type = "button";
      if (ref && ref.parentNode) ref.parentNode.insertBefore(b, ref);
      else document.body.appendChild(b);
    }
    atualizarBotaoMudo();
  }
  function atualizarBotaoMudo() {
    var b = $("#btn-mudo");
    if (!b) return;
    var mudo = window.AcervoSom && window.AcervoSom.estaMudo();
    b.textContent = mudo ? "🔇 Som desligado" : "🔊 Som ligado";
    b.setAttribute("aria-pressed", mudo ? "true" : "false");
    b.setAttribute("aria-label", mudo ? "Ligar o som" : "Desligar o som");
  }

  /* ---------- HTML das cartas ---------- */
  /* Habilidade de carta: nao ha botao de ativacao manual.
     Entrada/Documento disparam ao jogar; passiva vale na mesa;
     gatilho dispara na condicao escrita. Badge deixa isso visivel. */
  function infoHabilidade(nome, opt) {
    opt = opt || {};
    var c = carta(nome); if (!c || !c.habilidade) return null;
    var modo = c.tipo === "Documento" ? "documento"
      : /^Entrada:/.test(c.habilidade) ? "entrada"
      : /^Ao evoluir/.test(c.habilidade) ? "evolucao"
      : /^(Quando|Ao registrar|Teu primeiro)/.test(c.habilidade) || nome === "Amelia Earhart" ? "gatilho"
      : "passiva";
    var rotulo = { entrada: "ENTRADA", documento: "EFEITO", passiva: "PASSIVA",
                   gatilho: "GATILHO", evolucao: "EVOLUÇÃO" }[modo];
    var estado;
    if (opt.zona === "mao") {
      estado = opt.jogavel ? "✦ PRONTA · dispara ao jogar"
        : "custo " + c.custo + " · ainda não dá pra jogar";
    } else if (opt.inst) {
      if (nome === "Ada Lovelace")
        estado = G && opt.dono && G.adaUsou[opt.dono.id] ? "já disparou neste turno" : "aguardando Documento";
      else if (nome === "Amelia Earhart")
        estado = G && G.trocou ? "troca já usada neste turno" : "troca grátis disponível";
      else if (modo === "entrada" || modo === "evolucao") estado = "já disparou";
      else if (modo === "gatilho") estado = "aguardando condição";
      else estado = "sempre ativa";
    } else {
      estado = modo === "entrada" ? "dispara ao entrar"
        : modo === "documento" ? "usa ao jogar · custo " + c.custo
        : modo === "evolucao" ? "dispara ao evoluir"
        : modo === "gatilho" ? "dispara na condição" : "sempre ativa na mesa";
    }
    return { modo: modo, rotulo: rotulo, estado: estado, texto: c.habilidade, custo: c.custo };
  }
  function badgeHabilidade(nome, opt) {
    var info = infoHabilidade(nome, opt); if (!info) return "";
    var pronta = opt && opt.zona === "mao" && opt.jogavel;
    return '<span class="hab-badge hab-' + info.modo + (pronta ? " pronta" : "") +
      '" title="' + esc(info.rotulo + ": " + info.texto + " (" + info.estado + ")") + '">' +
      "✦ " + info.rotulo + " · " + esc(info.estado) + "</span>";
  }
  function cartaHTML(nome, opt) {
    opt = opt || {};
    var imgCarta = (window.ACERVO_CARTAS_IMG || {})[nome];
    if (imgCarta) {
      var x0 = opt.inst, p0 = opt.dono, c0 = carta(nome);
      var vidaAtual = x0 ? (vidaMaxDe(p0, x0) - x0.dano) : null; c0 = c0 || {};
      return '<div class="carta carta-img ' + (opt.tamanho || "") + " " + (opt.classe || "") + '"' +
        (opt.estilo ? ' style="' + opt.estilo + '"' : "") +
        (opt.zona ? ' data-zona="' + opt.zona + '"' : "") +
        ' data-carta="' + esc(nome) + '"' +
        (opt.acao ? ' data-acao="' + opt.acao + '" data-indice="' + opt.indice + '"' : "") +
        ' tabindex="0" role="button" aria-label="' + esc(nome) + (c0.habilidade ? ". " + esc(c0.habilidade) : "") + '"' +
        ' title="' + esc(nome) + '">' +
        '<img src="' + imgCarta + '" alt="Carta ' + esc(nome) + '" loading="lazy" draggable="false">' +
        (x0 && x0.dano ? '<span class="dano-marcado">−' + x0.dano + "</span>" : "") +
        (x0 && x0.feito ? '<span class="feito">FEITO</span>' : "") +
        (vidaAtual !== null && x0.dano ? '<span class="vida-atual">' + vidaAtual + "</span>" : "") +
        badgeHabilidade(nome, opt) + "</div>";
    }
    var c = carta(nome) || { tempo: "Neutra", tipo: "Historiador", habilidade: "", custo: "", raridade: "Mítica" };
    var t = tempos()[c.tempo] || tempos()["Neutra"] || { cor: "#8a6d3b", simbolo: "§" };
    var x = opt.inst, p = opt.dono;
    var vida = x ? (vidaMaxDe(p, x) - x.dano) + "/" + vidaMaxDe(p, x) : c.vida;
    var texto = c.tipo === "Personagem"
      ? "<b>" + esc(c.ataque) + "</b> (" + esc(c.custo_ataque) + "): " + esc(c.dano) + " de dano." +
        (c.habilidade ? "<br>" + esc(c.habilidade) : "")
      : esc(c.habilidade);
    return '<div class="carta ' + (opt.tamanho || "") + " " + (opt.classe || "") + '"' +
      ' style="--cor:' + t.cor + ";" + (opt.estilo || "") + '"' +
      (opt.zona ? ' data-zona="' + opt.zona + '"' : "") +
      ' data-carta="' + esc(nome) + '"' +
      (opt.acao ? ' data-acao="' + opt.acao + '" data-indice="' + opt.indice + '"' : "") +
      ' tabindex="0" role="button" aria-label="' + esc(nome) + '"' +
      ' title="' + esc(nome) + " — " + esc(c.tempo) + (c.data ? " · " + esc(c.data) : "") + '">' +
      '<div class="faixa" style="background:' + t.cor + '"></div>' +
      '<div class="cab"><span class="nome">' + esc(nome) + "</span>" +
      '<span class="custo" title="Custo: Energia + Evidência ◆ do Tempo">' +
      esc(String(c.custo || "").replace("Consagração ", "⬆")) + "</span></div>" +
      '<div class="arte"><img src="' + arte(nome) + '" alt="Arte de ' + esc(nome) + '" loading="lazy"></div>' +
      '<div class="tipo"><span>' + t.simbolo + " " + esc(c.tempo) + " · " + esc(c.tipo) +
      (c.estagio && c.estagio !== "Avulso" ? " · " + esc(c.estagio) : "") + "</span>" +
      '<span class="raridade ' + esc(c.raridade) + '" title="' + esc(c.raridade) + '">◆</span></div>' +
      '<div class="texto">' + texto + "</div>" +
      '<div class="rodape"><span>' + esc(c.data || "") + "</span>" +
      (c.tipo === "Personagem" ? '<span class="vida" title="Vida restante / total">' + vida + "</span>" : "") +
      "</div>" +
      (x && x.dano ? '<span class="dano-marcado">−' + x.dano + "</span>" : "") +
      (x && x.feito ? '<span class="feito">FEITO</span>' : "") +
      badgeHabilidade(nome, opt) + "</div>";
  }

  function historiadorHTML(p, lado) {
    var h = p.hist, slug = slugHistoriador(h.nome);
    /* Heroi HS: retrato proprio em arco (img/retratos), nao a foto da carta.
       Fallback pra arte full art enquanto o retrato nao existe. */
    return '<div class="hs-heroi"><div class="hs-heroi-linha-inner" style="display:flex;align-items:flex-end;gap:.5rem">' +
      '<span class="hs-poder poder-preview' + (p.histVirada ? " usado" : "") + '" tabindex="0" role="button" data-poder-preview="habilidade" data-lado="' + lado + '" data-historiador="' + esc(h.nome) + '" data-texto="' + esc(h.habilidade) + '" data-estado="' + (p.histVirada ? "usada neste turno" : "pronta") + '" aria-label="Ver habilidade de ' + esc(h.nome) + ' sem usar. ' + esc(h.habilidade) + '" aria-describedby="tooltip-poder">' + '<img src="img/icones/' + slug + '-habilidade.jpg" onerror="this.onerror=null;this.src=\'img/icones/habilidade.jpg\'" alt="" draggable="false"></span>' +
      '<div class="hs-heroi-coluna"><div class="hs-retrato' + (p.histVirada ? " virada usou-habilidade" : "") + (p.teseUsada ? " tese-usada" : "") +
      '" data-zona="historiador-' + lado + '" data-carta="' + esc(h.nome) + '" tabindex="0" role="button" aria-label="Historiador ' +
      esc(h.nome) + ", " + esc(h.epiteto) + ". " + esc(h.tempos.join(" + ")) + '">' +
      '<img src="img/retratos/' + slug + '.jpg" alt="Retrato de ' + esc(h.nome) + '" draggable="false" ' +
      'onerror="this.onerror=null;this.src=\'img/historiadores/' + slug + '.jpg\'"></div>' +
      /* Pontos fora do retrato: selo n/6 embutido na placa do nome,
         abaixo da imagem — retrato limpo, nada sobre o rosto. */
      '<div class="hs-nome-heroi"><span class="hs-nome-texto">' + (lado === "ia" ? "IA · " : "Você · ") + esc(h.nome) +
      "<small>" + esc(h.epiteto) + " · " + esc(h.tempos.join(" + ")) + "</small></span>" +
      '<span class="hs-marcos" title="Marcos registrados" aria-label="' + marcosDe(p) + ' de 6 Marcos">' + marcosDe(p) + "/6</span></div></div>" +
      '<span class="hs-poder poder-preview' + (p.teseUsada ? " usado" : "") + '" tabindex="0" role="button" data-poder-preview="tese" data-lado="' + lado + '" data-historiador="' + esc(h.nome) + '" data-texto="' + esc(h.tese) + '" data-estado="' + (p.teseUsada ? "já usada" : "pronta · 1 vez por partida") + '" aria-label="Ver Tese de ' + esc(h.nome) + ' sem usar. ' + esc(h.tese) + '" aria-describedby="tooltip-poder">' + '<img src="img/icones/' + slug + '-tese.jpg" onerror="this.onerror=null;this.src=\'img/icones/tese.jpg\'" alt="" draggable="false"></span>' +
      "</div></div>";
  }

  function ladoHTML(p, ehIA) {
    var T = tempos(), lado = ehIA ? "ia" : "voce";
    var pips = p.tempos.map(function (t) {
      var completo = p.linha[t].every(Boolean);
      return '<span class="trilha-tempo' + (completo ? " virada" : "") + '" style="--cor-tempo:' + T[t].cor + '">' +
        '<span class="trilha-rotulo">' + T[t].simbolo + " " + esc(t) + (completo ? " · VIRADA" : "") + "</span>" +
        '<span class="trilha-fio">' + p.linha[t].map(function (m, i) {
          return '<span class="casa ' + (m ? "cheia" : "") + '" title="' + esc(t) + " · " +
            ["Origem","Apogeu","Legado"][i] + (m ? ": " + esc(m.nome) : " — vazia") + '">' +
            '<span class="casa-selo">' + (m ? "§" : "") + "</span>" +
            '<span class="casa-nome">' + ["Origem","Apogeu","Legado"][i] + "</span>" +
            (m ? '<span class="casa-carta">' + esc(m.nome) + "</span>" : "") + "</span>";
        }).join("") + "</span></span>";
    }).join('<span class="trilha-sep" aria-hidden="true">✦</span>');
    var fontes = p.fontes.map(function (f) {
      var slug = f.tempo.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-");
      return '<span class="fonte ' + (f.virada ? "virada" : "") + '" style="background:' + T[f.tempo].cor +
        '" title="Fonte de ' + esc(f.tempo) + (f.virada ? " (virada)" : "") + '">' +
        '<img src="img/fontes/' + slug + '.jpg" alt="" draggable="false" loading="lazy" onerror="this.remove()">' +
        '<span class="fonte-simbolo">' + T[f.tempo].simbolo + "</span></span>";
    }).join("");
    var podeTrocar = !ehIA && ehMeuTurno() && !G.trocou;
    var banco = [0, 1, 2].map(function (i) {
      var x = p.banco[i];
      return '<div class="slot-banco' + (x ? " ocupado" : "") + '"><span class="slot-num">' + (i + 1) + "</span>" +
        (x ? cartaHTML(x.nome, { tamanho: "pequena", inst: x, dono: p, zona: "banco-" + lado,
          classe: podeTrocar ? "jogavel" : "", acao: podeTrocar ? "trocar" : "", indice: i })
          : '<span class="slot-vazio">banco</span>') + "</div>";
    }).join("");
    var versos = ehIA ? '<span class="mao-oponente" aria-label="Mão do oponente: ' + p.mao.length + ' cartas">' +
      p.mao.map(function (_, i) {
        var meio = (p.mao.length - 1) / 2;
        return '<span class="verso-mini" style="--giro:' + ((i - meio) * 7) + 'deg;--sobe:' + (Math.abs(i - meio) * 3) +
          'px;z-index:' + i + '" title="Carta na mão da IA"></span>';
      }).join("") + '<b class="mao-contador">' + p.mao.length + "</b></span>" : "";
    injetarEstiloJogo();
    var topoDescarte = p.descarte.length ? p.descarte[p.descarte.length - 1] : null;
    var imgDescarte = topoDescarte && (window.ACERVO_CARTAS_IMG || {})[topoDescarte];
    var donoPilha = ehIA ? "da IA" : "seu";
    var pilhas =
      '<div class="zona-pilhas" aria-label="Pilhas ' + donoPilha + '">' +
      '<button type="button" class="pilha pilha-deck" data-pilha="deck" data-lado="' + lado + '" data-zona="deck-' + lado + '" title="Deck principal ' + donoPilha + ': ' + p.deck.length + ' cartas. Clique para ver a contagem." aria-label="Deck principal ' + donoPilha + ', ' + p.deck.length + ' cartas. Clique para ver a contagem.">§' +
        '<span class="contador" aria-hidden="true">' + p.deck.length + '</span><span class="rotulo-pilha" aria-hidden="true">Deck</span></button>' +
      '<button type="button" class="pilha pilha-fontes" data-pilha="fontes" data-lado="' + lado + '" data-zona="fontes-deck-' + lado + '" title="Deck de Fontes ' + donoPilha + ': ' + p.fontesDeck.length + ' cartas. Clique para ver a contagem." aria-label="Deck de Fontes ' + donoPilha + ', ' + p.fontesDeck.length + ' cartas. Clique para ver a contagem.">◆' +
        '<span class="contador" aria-hidden="true">' + p.fontesDeck.length + '</span><span class="rotulo-pilha" aria-hidden="true">Fontes</span></button>' +
      '<button type="button" class="pilha pilha-descarte" data-pilha="descarte" data-lado="' + lado + '" data-zona="descarte-' + lado + '" title="Descarte público ' + donoPilha + ': ' + p.descarte.length + ' cartas' +
        (topoDescarte ? " · topo: " + esc(topoDescarte) : "") + '. Clique para ver os dois descartes." aria-label="Abrir descartes públicos. Descarte ' + donoPilha + ', ' + p.descarte.length + ' cartas.">' +
        (imgDescarte ? '<img src="' + imgDescarte + '" alt="" draggable="false">' : "§") +
        '<span class="contador" aria-hidden="true">' + p.descarte.length + '</span><span class="rotulo-pilha" aria-hidden="true">Descarte</span></button>' +
      "</div>";
    var bancoSlots = [0, 1, 2].map(function (i) {
      var x = p.banco[i];
      return '<div class="slot-banco' + (x ? " ocupado" : "") + '"><span class="slot-num">' + (i + 1) + "</span>" +
        (x ? cartaHTML(x.nome, { tamanho: "pequena", inst: x, dono: p, zona: "banco-" + lado,
          classe: podeTrocar ? "jogavel" : "", acao: podeTrocar ? "trocar" : "", indice: i })
          : '<span class="slot-vazio">banco</span>') + "</div>";
    });
    return '<div class="campo hs-campo hs-lado hs-' + lado + '" data-heroi="' + lado + '">' +
      '<div class="hs-esq"><div class="hs-trilha"><span class="trilha" data-zona="linha-' + lado + '" role="img" aria-label="Linha do Tempo: ' + marcosDe(p) + ' de 6 Marcos" title="Linha do Tempo: ' + marcosDe(p) + ' de 6 Marcos">' + pips +
        '<b class="trilha-contador">' + marcosDe(p) + '<small>/6</small></b></span>' + versos + "</div></div>" +
      '<div class="hs-meio"><div class="hs-centro" aria-label="Ativo e banco ' + (ehIA ? "da IA" : "seus") + '">' +
        '<div class="zona-banco" data-rotulo="Banco">' + bancoSlots[0] + "</div>" +
        '<div class="zona-ativo pedestal" data-rotulo="Ativo">' + (p.ativo
          ? cartaHTML(p.ativo.nome, { inst: p.ativo, dono: p, zona: "ativo-" + lado })
          : '<div class="vazio" data-zona="ativo-' + lado + '">sem ativo</div>') + "</div>" +
        '<div class="zona-banco" data-rotulo="Banco">' + bancoSlots[1] + bancoSlots[2] + "</div>" +
      "</div>" +
      '<div class="hs-heroi-linha">' + historiadorHTML(p, lado) + "</div></div>" +
      '<div class="hs-dir"><div class="hs-fontes"><div class="zona-fontes fontes-mana" data-zona="fontes-' + lado + '"><div class="fontes-cab"><span>Fontes</span>' +
        '<b class="fontes-contador" title="Energia disponível / Fontes na mesa">' +
        p.fontes.filter(function (f) { return !f.virada; }).length + '<small>/' + p.fontes.length + '</small></b>' +
        '<b title="Energia: Fontes de pé">⚡ ' +
        p.fontes.filter(function (f) { return !f.virada; }).length + '</b><b title="Evidência: Fontes na mesa por Tempo">◆ ' +
        p.tempos.map(function (t) { return T[t].simbolo + " " + p.fontes.filter(function (f) { return f.tempo === t; }).length; }).join(" · ") +
        '</b></div><div class="fontes-fileira">' + (fontes || '<span class="sem-fonte">canalize Fontes aqui</span>') + "</div>" +
        (p.reliquias.length ? '<span class="reliquias">' + p.reliquias.map(function (n) {
          var info = infoHabilidade(n, {});
          var est = n === "Imprensa" ? (G.imprensaUsou[p.id] ? "desconto já usado" : "desconto pronto")
            : info ? info.estado : "";
          return '<span class="reliquia-badge" data-carta="' + esc(n) + '" tabindex="0" role="button" title="' +
            esc(n + (info ? ": " + info.texto : "")) + '">✦ ' + esc(n) + " · " + esc(est) + "</span>";
        }).join("") + "</span>" : "") +
      '</div></div><div class="hs-pilhas">' + pilhas + "</div></div></div>";
  }

  function mostrarDetalhe(nome) {
    var el = $("#detalhe");
    if (!el || !nome) return;
    var fechar = '<button type="button" class="fechar" data-acao="fechar-detalhe">✕ fechar</button>';
    el.classList.add("aberto"); el.classList.remove("inspetor-oculto");
    var existe = (window.ACERVO_CARTAS || []).some(function (c) { return c.nome === nome; });
    if (existe || (window.ACERVO_CARTAS_IMG || {})[nome]) {
      var info = infoHabilidade(nome, {});
      el.innerHTML = fechar + cartaHTML(nome, { tamanho: "grande" }) +
        (info ? '<div class="hab-explicacao"><b>✦ ' + info.rotulo + " — " + esc(info.estado) +
          "</b><span>" + esc(info.texto) + "</span><small>Sem botão de ativação: " +
          (info.modo === "passiva" ? "vale enquanto a carta estiver na mesa."
            : info.modo === "gatilho" ? "dispara sozinha quando a condição acontece."
            : "dispara ao jogar a carta, pagando o custo " + esc(info.custo) + ".") +
          "</small></div>" : '<div class="hab-explicacao"><b>Sem habilidade</b><span>Esta carta só ataca / entra em jogo.</span></div>');
      return;
    }
    var h = Object.values(historiadores()).find(function (x) { return x.nome === nome; });
    if (h) {
      var T = tempos();
      el.innerHTML = fechar + '<div class="carta grande" style="--cor:#b8862b">' +
        '<div class="faixa" style="background:linear-gradient(90deg,' + T[h.tempos[0]].cor +
        " 50%," + T[h.tempos[1]].cor + ' 50%)"></div>' +
        '<div class="cab"><span class="nome">' + esc(h.nome) + "</span></div>" +
        '<div class="arte"><img src="' + arte(h.nome) + '" alt="Arte de ' + esc(h.nome) + '"></div>' +
        '<div class="tipo"><span>Historiador · ' + esc(h.epiteto) + "</span><span>§</span></div>" +
        '<div class="texto">' + esc(h.habilidade) + "<br><br><i>" + esc(h.tese) + "</i></div>" +
        '<div class="rodape"><span>' + esc(h.tempos.join(" + ")) + "</span></div></div>";
    }
  }

  /* ---------- pilhas: descarte público e contagem dos decks ---------- */
  function assinaturaDescartes() {
    return G ? JSON.stringify([G.voce.descarte, G.ia.descarte]) : "";
  }
  function secaoDescarte(p, lado, destaque) {
    var titulo = lado === "voce" ? "Seu descarte" : "Descarte da IA";
    var cartas = p.descarte.slice().reverse().map(function (nome, i) {
      var posicao = i === 0 ? "Topo" : (i + 1) + "ª do topo";
      return '<figure class="descarte-item">' +
        cartaHTML(nome, { tamanho: "descarte-publico", acao: "descarte-carta" }) +
        '<figcaption><span>' + posicao + "</span>" + esc(nome) + "</figcaption></figure>";
    }).join("");
    return '<section class="descarte-secao' + (destaque ? " destaque" : "") +
      '" aria-label="' + titulo + ', ' + p.descarte.length + ' cartas">' +
      '<header><h3>' + titulo + '</h3><b>' + p.descarte.length +
      (p.descarte.length === 1 ? " carta" : " cartas") + "</b></header>" +
      (cartas ? '<div class="descarte-grade">' + cartas + "</div>"
        : '<p class="descarte-vazio">Nenhuma carta descartada ainda.</p>') +
      "</section>";
  }
  function garantirModalDescarte() {
    var modal = document.getElementById("modal-descarte");
    if (modal) return modal;
    modal = document.createElement("div");
    modal.id = "modal-descarte";
    modal.hidden = true;
    modal.innerHTML =
      '<div class="descarte-dialogo" role="dialog" aria-modal="true" aria-labelledby="modal-descarte-titulo">' +
        '<header class="descarte-cabecalho"><div><span class="descarte-selo" aria-hidden="true">§</span>' +
        '<div><h2 id="modal-descarte-titulo">Descartes públicos</h2>' +
        '<p>Todas as cartas dos dois lados, do topo para a base. Clique numa carta para ler no inspetor.</p></div></div>' +
        '<button type="button" class="descarte-fechar" data-acao="fechar-descarte" aria-label="Fechar descartes">✕</button></header>' +
        '<div class="descarte-corpo"></div>' +
      "</div>";
    document.body.appendChild(modal);
    return modal;
  }
  function preencherModalDescarte() {
    if (!G || !descarteAbertoLado) return;
    var modal = garantirModalDescarte();
    var corpo = modal.querySelector(".descarte-corpo");
    var primeiro = descarteAbertoLado === "ia" ? "ia" : "voce";
    var segundo = primeiro === "voce" ? "ia" : "voce";
    corpo.innerHTML = '<div class="descarte-secoes">' +
      secaoDescarte(G[primeiro], primeiro, true) +
      secaoDescarte(G[segundo], segundo, false) + "</div>";
    descarteAssinatura = assinaturaDescartes();
  }
  function abrirDescarte(lado, origem) {
    if (!G) return;
    descarteAbertoLado = lado === "ia" ? "ia" : "voce";
    focoAntesDescarte = origem || document.activeElement;
    var modal = garantirModalDescarte();
    preencherModalDescarte();
    modal.hidden = false;
    document.body.classList.add("descarte-aberto");
    var fechar = modal.querySelector('[data-acao="fechar-descarte"]');
    if (fechar) fechar.focus();
  }
  function fecharDescarte() {
    var modal = document.getElementById("modal-descarte");
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    descarteAbertoLado = null;
    descarteAssinatura = "";
    document.body.classList.remove("descarte-aberto");
    if (focoAntesDescarte && document.contains(focoAntesDescarte)) focoAntesDescarte.focus();
    focoAntesDescarte = null;
  }
  function atualizarDescartePublico() {
    var modal = document.getElementById("modal-descarte");
    if (!modal || modal.hidden || !descarteAbertoLado) return;
    if (assinaturaDescartes() === descarteAssinatura) return;
    var corpo = modal.querySelector(".descarte-corpo");
    var rolagem = corpo ? corpo.scrollTop : 0;
    preencherModalDescarte();
    if (corpo) corpo.scrollTop = rolagem;
  }
  function mostrarContagemDeck(tipo, lado) {
    if (!G) return;
    var p = lado === "ia" ? G.ia : G.voce;
    var fontes = tipo === "fontes";
    var total = fontes ? p.fontesDeck.length : p.deck.length;
    var nome = fontes ? "Deck de Fontes" : "Deck principal";
    var dono = lado === "ia" ? "da IA" : "seu";
    var aviso = document.getElementById("pilha-aviso");
    if (!aviso) {
      aviso = document.createElement("div");
      aviso.id = "pilha-aviso";
      aviso.setAttribute("role", "status");
      aviso.setAttribute("aria-live", "polite");
      document.body.appendChild(aviso);
    }
    aviso.innerHTML = "<b>" + nome + " " + dono + "</b><span>" + total +
      (total === 1 ? " carta restante" : " cartas restantes") + "</span>";
    aviso.classList.remove("saindo");
    aviso.classList.add("visivel");
    clearTimeout(avisoPilhaTimer);
    avisoPilhaTimer = setTimeout(function () {
      aviso.classList.add("saindo");
      setTimeout(function () { aviso.classList.remove("visivel", "saindo"); }, 220);
    }, 2600);
  }

  /* ---------- render ---------- */
  /* Anti-flicker: o motor chama render várias vezes por ação
     (aoMudar + aoEvento + log). Reconstruir innerHTML igual
     reiniciava animações infinitas (foil/respira), recarregava
     imagens e repintava a mesa inteira — a tela piscava.
     Seção com HTML idêntico fica intocada no DOM. */
  function pintarSeMudou(chave, el, html) {
    if (!el || renderCache[chave] === html) return false;
    renderCache[chave] = html;
    el.innerHTML = html;
    return true;
  }
  function render() {
    if (!G) return;
    var histAntes = render._histVirada || {};
    pintarSeMudou("lado-ia", $("#lado-ia"), ladoHTML(G.ia, true));
    pintarSeMudou("lado-voce", $("#lado-voce"), ladoHTML(G.voce, false));
    [["ia", G.ia], ["voce", G.voce]].forEach(function (par) {
      if (par[1].histVirada && !histAntes[par[0]]) animar("historiador-" + par[0], "virando");
    });
    render._histVirada = { ia: G.ia.histVirada, voce: G.voce.histVirada };
    var meuTurno = ehMeuTurno();
    var total = G.voce.mao.length;
    $("#mao").setAttribute("data-n", total);
    pintarSeMudou("mao", $("#mao"), G.voce.mao.map(function (n, i) {
      var jogavel = meuTurno && motor.jogavel && motor.jogavel(n);
      var meio = (total - 1) / 2, dist = i - meio;
      return cartaHTML(n, {
        classe: (jogavel ? "jogavel" : "") + (maoSelecionada === i ? " selecionada" : ""),
        zona: "mao",
        estilo: "--giro:" + (dist * 4.5).toFixed(1) + "deg;--sobe:" + Math.round(Math.abs(dist) * Math.abs(dist) * 2.2) + "px;z-index:" + (20 + i),
        acao: jogavel ? "jogar" : "", indice: i, jogavel: jogavel
      });
    }).join("") || '<span class="info">Mão vazia.</span>');

    var logEl = $("#log");
    if (pintarSeMudou("log", logEl, G.log.map(function (linha) {
      var classe = linha.indexOf("— Turno") === 0 ? "turno"
        : /Marco|Virada|TESE|venceu|evolui/.test(linha) ? "marco" : "";
      return '<div class="' + classe + '">' + esc(linha) + "</div>";
    }).join(""))) logEl.scrollTop = logEl.scrollHeight;

    var chaveTurno = G.fase + ":" + (G.atual === G.voce ? "voce" : "ia") + ":" + (G.turno || "");
    if (ultimoTurno !== null && chaveTurno !== ultimoTurno && G.fase === "principal") {
      if (G.atual === G.voce) bannerTurno("SEU TURNO", G.voce.hist.nome + " · " + marcosDe(G.voce) + "/6 Marcos");
      else bannerTurno("TURNO DA IA", G.ia.hist.nome + " · " + marcosDe(G.ia) + "/6 Marcos");
    }
    ultimoTurno = chaveTurno;
    renderAcoes();
    aplicarAnims();
    atualizarDescartePublico();
  }

  function renderAcoes() {
    var botoes = $("#botoes"), recado = $("#recado");
    /* anti-flicker: botões iguais não são refeitos (hover/foco/
       animação não reiniciam a cada log do motor) */
    var assinaturaAcoes = [G.fase, G.atual === G.ia ? "ia" : "voce",
      escolhaAtual ? escolhaAtual.pergunta + "|" + escolhaAtual.opcoes.join("|") : "",
      G.voce.histVirada, G.voce.teseUsada,
      G.voce.ativo ? G.voce.ativo.nome + G.voce.ativo.feito : "",
      motor.podeAtacar && G.atual === G.voce && G.fase === "principal" && !escolhaAtual
        ? motor.podeAtacar() : ""].join("§");
    if (renderCache.acoes === assinaturaAcoes && botoes.children.length) return;
    renderCache.acoes = assinaturaAcoes;
    botoes.innerHTML = "";
    function botao(rotulo, fn, primario, extra, previa) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "btn " + (primario ? "btn-danger primario btn-primario-gigante" : "btn-warning btn-secundario") + (extra ? " " + extra : "");
      b.textContent = rotulo;
      b.style.minHeight = primario ? "64px" : "44px";
      if (previa) {
        b.classList.add("poder-preview");
        b.setAttribute("data-poder-preview", previa.tipo);
        b.setAttribute("data-lado", "voce");
        b.setAttribute("data-historiador", previa.nome);
        b.setAttribute("data-texto", previa.texto);
        b.setAttribute("data-estado", previa.estado);
        b.setAttribute("aria-describedby", "tooltip-poder");
        b.setAttribute("aria-label", rotulo + " de " + previa.nome + ". Passe o mouse, foque ou toque e segure para ler sem usar: " + previa.texto);
      }
      b.addEventListener("click", function () { som("clique"); fn(); });
      botoes.appendChild(b);
      botoes.appendChild(document.createTextNode(" "));
    }
    // Ler ≠ usar: botão explícito, sempre visível no meio da partida,
    // abre o painel com texto completo + estado dos dois historiadores
    // sem gastar habilidade nem Tese.
    function botaoVerHistoriadores() {
      botao("👁 Ver habilidade e Tese", function () {
        abrirPainelHistoriadores(G.voce && G.voce.hist ? G.voce.hist.nome : null);
      }, false, "btn-ver-hist-partida");
      var b = botoes.querySelector(".btn-ver-hist-partida");
      if (b) {
        b.id = "btn-ver-hist-partida";
        b.title = "Ler a habilidade e a Tese dos dois historiadores (não usa nada)";
        b.setAttribute("aria-label", "Ver habilidade e Tese dos historiadores, sem usar");
        b.setAttribute("aria-haspopup", "dialog");
      }
    }
    if (G.fase === "fim") {
      recado.textContent = "Fim de partida.";
      botaoVerHistoriadores();
      botao("Nova partida", function () { location.reload(); }, true);
    } else if (escolhaAtual) {
      recado.textContent = escolhaAtual.pergunta;
      escolhaAtual.opcoes.forEach(function (op, i) {
        botao(op, function () {
          var r = escolhaAtual.resolve;
          escolhaAtual = null;
          r(i);
          render();
        }, i === 0);
      });
      botaoVerHistoriadores();
    } else if (G.fase === "mulligan") {
      recado.textContent = "Mão inicial: manter ou mulligan?";
      botaoVerHistoriadores();
      botao("Manter a mão", function () { acao(function () { return motor.manterMao(false); }); }, true);
      botao("Mulligan", function () { acao(function () { return motor.manterMao(true); }); });
    } else if (G.atual === G.ia) {
      recado.textContent = "IA jogando…";
      botaoVerHistoriadores();
    } else {
      var p = G.voce;
      recado.textContent = p.ativo
        ? (p.ativo.feito ? "⚑ " + p.ativo.nome + " tem FEITO!" : "Sua vez.")
        : "Baixe um personagem.";
      botaoVerHistoriadores();
      if (motor.podeAtacar && motor.podeAtacar()) botao("⚔️ Atacar", atacarManual, true);
      if (!p.histVirada) botao("✦ Usar habilidade", function () { acao(function () { return motor.habilidade(); }); }, false, "", { tipo: "habilidade", nome: p.hist.nome, texto: p.hist.habilidade, estado: "pronta" });
      if (!p.teseUsada) botao("🔴 Usar Tese", function () { acao(function () { return motor.tese(); }); }, false, "", { tipo: "tese", nome: p.hist.nome, texto: p.hist.tese, estado: "pronta · 1 vez por partida" });
      botao("Encerrar ▶", function () { acao(function () { return motor.encerrarTurno(); }); }, true, "btn-encerrar-gigante");
    }
  }

  function aplicarAnims() {
    if (!animsPendentes.length) return;
    var fila = animsPendentes;
    animsPendentes = [];
    requestAnimationFrame(function () {
      fila.forEach(function (a) {
        document.querySelectorAll(a.seletor || ('[data-zona="' + a.zona + '"]')).forEach(function (el) {
          el.classList.remove(a.classe);
          void el.offsetWidth; // reinicia a animação
          el.classList.add(a.classe);
          setTimeout(function () { el.classList.remove(a.classe); },
            a.classe === "anim-atacando-voo" ? 980 : a.classe === "anim-habilidade-carta" ? 1500 : 1700);
        });
      });
    });
  }
  function animar(zona, classe) { animsPendentes.push({ zona: zona, classe: classe }); }
  function animarSeletor(seletor, classe) { animsPendentes.push({ seletor: seletor, classe: classe }); }

  /* ---------- ações do jogador ---------- */
  async function acao(fn) {
    if (ocupado) return;
    ocupado = true;
    render();
    try { await fn(); }
    catch (e) {
      som("erro");
      animar("mao", "anim-erro");
      console.error("[AcervoUI]", e);
    } finally {
      ocupado = false;
      maoSelecionada = -1;
      render();
    }
  }

  async function atacarManual() {
    var p = G.voce, o = G.ia;
    if (p.ativo && p.ativo.nome === "Mosqueteiro" && o.banco.length) {
      var opcoes = ["Ativo: " + o.ativo.nome].concat(
        o.banco.map(function (y) { return "Banco: " + y.nome + " (2 de dano)"; }));
      var i = await escolherUI("Mosqueteiro atira em quem?", opcoes);
      acao(function () { return motor.atacar(i - 1); });
    } else {
      acao(function () { return motor.atacar(-1); });
    }
  }

  function escolherUI(pergunta, opcoes) {
    return new Promise(function (resolve) {
      escolhaAtual = { pergunta: pergunta, opcoes: opcoes, resolve: resolve };
      render();
      try { if (window.AcervoAlvo) window.AcervoAlvo.ligarPorNomes(null, opcoes); } catch (e) {}
    });
  }

  /* ---------- eventos do motor → som + animação ---------- */
  function ladoDe(dados) {
    if (!dados) return null;
    var quem = dados.jogador || dados.quem || dados.lado || dados.id;
    if (quem === "voce" || quem === G.voce) return "voce";
    if (quem === "ia" || quem === G.ia) return "ia";
    if (dados.atacante && G.voce.ativo && dados.atacante === G.voce.ativo.nome) return "voce";
    if (dados.atacante && G.ia.ativo && dados.atacante === G.ia.ativo.nome) return "ia";
    return null;
  }
  function aoEvento(tipo, dados) {
    dados = dados || {};
    if (tipo === "log") { render(); return; }
    var lado = ladoDe(dados) || (G.atual === G.voce ? "voce" : "ia");
    var outro = lado === "voce" ? "ia" : "voce";
    switch (tipo) {
      case "comprar": som("comprar"); animar("deck-" + lado, "anim-draw"); animar(lado === "voce" ? "mao" : "lado-ia", "anim-comprar"); break;
      case "buscar": som("buscar"); animar("deck-" + lado, "anim-buscar"); break;
      case "topo": som("topo"); animar("deck-" + lado, "anim-topo"); break;
      case "canalizar": som("canalizar"); animar("fontes-deck-" + lado, "anim-canalizar"); break;
      case "jogar": som("jogar"); animar("ativo-" + lado, "anim-jogar"); animar("banco-" + lado, "anim-jogar"); break;
      case "atacar": {
        som("atacar");
        var voou = false;
        try { voou = !!(window.AcervoEfeitos && AcervoEfeitos.ataqueCarta && AcervoEfeitos.ataqueCarta(lado, dados)); } catch (e) {}
        if (voou) { window.__acervoAtaqueVoo = Date.now(); animar("ativo-" + lado, "anim-atacando-voo"); }
        else animar("ativo-" + lado, lado === "ia" ? "anim-atacar-ia" : "anim-atacar");
        break;
      }
      case "dano": {
        var espera = window.__acervoAtaqueVoo ? Math.max(0, 460 - (Date.now() - window.__acervoAtaqueVoo)) : 0;
        if (espera > 0) {
          window.__acervoAtaqueVoo = 0;
          setTimeout(function () { som("dano"); animar("ativo-" + outro, "anim-dano"); animar("banco-" + outro, "anim-dano"); aplicarAnims(); }, espera);
        } else { som("dano"); animar("ativo-" + outro, "anim-dano"); animar("banco-" + outro, "anim-dano"); }
        break;
      }
      case "nocaute": som("nocaute"); animar("ativo-" + outro, "anim-nocaute"); break;
      case "marco": som("marco"); bannerTurno("MARCO!", lado === "voce" ? "Registrado na tua Linha do Tempo" : "A IA registrou um Marco"); animar("linha-" + lado, "anim-marco"); break;
      case "evoluir": som("evoluir"); animar("ativo-" + lado, "anim-evoluir"); break;
      case "virada": som("virada"); bannerTurno("VIRADA DE ERA", ""); animar("linha-" + lado, "anim-virada"); break;
      case "tese": som("tese"); animar("historiador-" + lado, "anim-tese"); animar("historiador-" + lado, "virando"); animar("historiador-" + lado, "usou-tese"); break;
      case "habilidade": som("habilidade"); animar("historiador-" + lado, "virando"); animar("historiador-" + lado, "usou-habilidade"); break;
      case "habilidade-carta": {
        som("habilidade");
        var nomeHab = dados.nome || "";
        var rotulosHab = { entrada: "ENTRADA", documento: "EFEITO", passiva: "PASSIVA ATIVA",
                           gatilho: "GATILHO", evolucao: "EVOLUÇÃO" };
        var seletorHab = '[data-zona="ativo-' + lado + '"][data-carta="' + nomeHab + '"],' +
          '[data-zona="banco-' + lado + '"][data-carta="' + nomeHab + '"],' +
          '#mao [data-carta="' + nomeHab + '"], .reliquia-badge[data-carta="' + nomeHab + '"]';
        var elHab = document.querySelector(seletorHab);
        try {
          if (window.AcervoEfeitos && AcervoEfeitos.ativacao) {
            AcervoEfeitos.ativacao.cartaUsada(elHab || nomeHab, {
              nome: (lado === "ia" ? "IA · " : "Você · ") + nomeHab,
              efeito: "✦ " + (rotulosHab[dados.modo] || "HABILIDADE") + " — " + (dados.texto || "")
            });
            if (elHab) AcervoEfeitos.ativacao.habilidade(elHab, "✦");
          }
        } catch (e) {}
        animarSeletor(seletorHab, "anim-habilidade-carta");
        break;
      }
      case "turno": som("turno"); break;
      case "vitoria": som("vitoria"); bannerTurno("VITÓRIA!", "A Linha do Tempo é tua"); animar("lado-voce", "anim-vitoria"); break;
      case "derrota": som("derrota"); bannerTurno("DERROTA", "A IA fechou a Linha do Tempo"); animar("lado-voce", "anim-derrota"); break;
      case "erro": som("erro"); animar("mao", "anim-erro"); break;
      default: break;
    }
    render();
  }

  /* ---------- tela de escolha e início ---------- */
  function slugHistoriador(nome) {
    return String(nome).toLowerCase().normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }


  /* ---------- painel historiadores: habilidade + Tese, escolha e partida ---------- */
  function injetarEstiloHistoriadores(){
    if(document.getElementById('acervo-hist-painel-estilo'))return;
    var st=document.createElement('style');st.id='acervo-hist-painel-estilo';
    st.textContent=
    '#btn-historiadores{min-width:44px;min-height:48px;position:relative;z-index:500;width:auto;padding:0 12px;white-space:nowrap;font-weight:800}.hud-controles{z-index:500!important}'+
    '.btn-ver-hist-partida{min-height:48px!important;font-weight:900;outline:3px solid #2e2110;outline-offset:-3px}'+
    '@media(max-width:520px){#btn-historiadores{padding:0 8px;font-size:.82rem}.btn-ver-hist-partida{font-size:.95rem}}'+
    '#painel-historiadores{position:fixed;inset:0;z-index:950;display:none;background:rgba(8,5,2,.78);padding:max(10px,env(safe-area-inset-top)) 10px max(10px,env(safe-area-inset-bottom))}'+
    '#painel-historiadores.aberto{display:flex;align-items:flex-end;justify-content:center}'+
    '.hist-painel-caixa{background:#f7ecd2;color:#241a0c;width:min(1040px,100%);max-height:calc(100dvh - 20px);overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;border:3px solid #8a6d2f;border-radius:18px 18px 12px 12px;box-shadow:0 24px 60px #000;padding:16px}'+
    '.hist-painel-topo{position:sticky;top:-16px;background:#f7ecd2;display:flex;align-items:flex-start;gap:12px;justify-content:space-between;padding:12px 0 10px;z-index:2;border-bottom:1px solid #c9a86a}'+
    '.hist-painel-topo h2{font-size:clamp(1.3rem,5vw,1.9rem);line-height:1.15;margin:0}.hist-painel-sub{margin:4px 0 0;color:#5f4a20;font-size:.98rem;line-height:1.35}.hist-painel-fechar{flex:none;min-width:52px;min-height:52px;border-radius:999px;border:2px solid #8a6d2f;background:#2e2110;color:#ffe9a8;font-size:1.25rem}'+
    '.hist-painel-grade{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:14px;margin-top:14px}'+
    '.hist-painel-grade.partida{grid-template-columns:repeat(2,minmax(0,1fr))}'+
    '.hist-ficha{min-width:0;background:#fff8e6;border:1px solid #c9a86a;border-radius:14px;padding:14px;box-shadow:0 6px 18px rgba(60,40,10,.18)}'+
    '.hist-ficha.destaque{outline:4px solid #b8862b;outline-offset:-2px}.hist-ficha-topo{display:flex;gap:12px;align-items:center;min-width:0}.hist-ficha-topo>div{min-width:0}.hist-ficha .hist-retrato{width:76px;height:96px;object-fit:cover;object-position:50% 18%;border-radius:44px 44px 10px 10px;border:3px solid #b8862b;flex:none}'+
    '.hist-lado{display:inline-block;margin-bottom:5px;padding:3px 10px;border-radius:999px;background:#355e3b;color:#fff;font-size:.8rem;font-weight:900;letter-spacing:.05em;text-transform:uppercase}.hist-lado-ia{background:#7a2d24}'+
    '.hist-ficha h3{margin:0;font-size:1.25rem;line-height:1.2;overflow-wrap:anywhere}.hist-ficha .epiteto{font-style:italic;color:#6b5322;line-height:1.3}.hist-ficha .hist-tempos{color:#4b3512;font-size:.98rem;font-weight:900;letter-spacing:0;text-transform:none;text-shadow:none;margin-top:5px;line-height:1.35}'+
    '.hist-poder-texto{margin-top:12px;padding:12px;border-radius:10px;background:#f1dfb8;line-height:1.5;font-size:1.03rem;overflow-wrap:break-word}.hist-poder-texto .hist-poder-titulo{display:flex;align-items:center;flex-wrap:wrap;gap:7px;margin-bottom:5px;font-size:1.05rem}.hist-poder-icone{width:34px;height:34px;object-fit:cover;border-radius:50%;border:2px solid #8a6d2f;flex:none}.hist-estado{display:inline-block;padding:3px 9px;border-radius:999px;background:#355e3b;color:#fff;font-size:.8rem;font-weight:900}.hist-estado.usada{background:#6f6a61}'+
    '.btn-ver-hist{min-height:48px;width:100%;margin:.55rem 0;border:2px solid #8a6d2f;border-radius:10px;background:#2e2110;color:#ffe9a8;font-weight:800}'+
    '@media(min-width:760px){#painel-historiadores.aberto{align-items:center}.hist-painel-caixa{border-radius:18px}}'+
    '@media(max-width:759px){.hist-painel-grade.partida{grid-template-columns:minmax(0,1fr)}.hist-painel-caixa{padding:12px}.hist-painel-topo{top:-12px}.hist-ficha{padding:13px}.hist-ficha .hist-retrato{width:66px;height:84px}.hist-poder-texto{font-size:1.05rem}}'+
    '#tooltip-poder{position:fixed;z-index:900;width:min(340px,calc(100vw - 24px));background:#241a0c;color:#fff3d6;border:2px solid #c9a86a;border-radius:14px;box-shadow:0 18px 44px rgba(0,0,0,.62);padding:13px 15px;pointer-events:none;opacity:0;transform:translateY(4px);transition:opacity .14s ease,transform .14s ease}'+
    '#tooltip-poder.aberto{opacity:1;transform:none}'+
    '#tooltip-poder b{display:flex;align-items:center;gap:7px;font-size:1rem;line-height:1.25;color:#ffe9a8}'+
    '#tooltip-poder .tooltip-estado{margin-left:auto;flex:none;font-size:.72rem;font-weight:800;text-transform:uppercase;letter-spacing:.04em;background:#355e3b;color:#fff;border-radius:999px;padding:3px 8px}'+
    '#tooltip-poder .tooltip-estado.usada{background:#6f6a61}'+
    '#tooltip-poder p{margin:7px 0 0;line-height:1.45;font-size:.98rem}'+
    '#tooltip-poder small{display:block;margin-top:9px;color:#d8c493;line-height:1.35}'+
    '.poder-preview{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;touch-action:manipulation}'+
    '.hs-poder.poder-preview{cursor:help;position:relative;z-index:80;pointer-events:auto}.hs-poder.poder-preview img{pointer-events:none}.hs-poder.poder-preview:focus-visible{outline:3px solid #ffe9a8;outline-offset:3px}';
    document.head.appendChild(st);
  }
  var tooltipPoderTimer=null,tooltipPoderFixado=false,tooltipPoderAlvo=null;
  var toqueLongoTimer=null,toqueLongoInicio=null,suprimirCliqueAte=0;
  function garantirTooltipPoder(){
    injetarEstiloHistoriadores();
    var tip=document.getElementById('tooltip-poder');
    if(!tip){tip=document.createElement('div');tip.id='tooltip-poder';tip.setAttribute('role','tooltip');tip.hidden=true;document.body.appendChild(tip);}
    return tip;
  }
  function fecharTooltipPoder(){
    clearTimeout(tooltipPoderTimer);tooltipPoderTimer=null;tooltipPoderFixado=false;tooltipPoderAlvo=null;
    var tip=document.getElementById('tooltip-poder');if(tip){tip.classList.remove('aberto');tip.hidden=true;}
  }
  function mostrarTooltipPoder(alvo,fixar){
    if(!alvo)return;
    clearTimeout(tooltipPoderTimer);tooltipPoderTimer=null;
    var tip=garantirTooltipPoder(),tipo=alvo.getAttribute('data-poder-preview');
    var estado=alvo.getAttribute('data-estado')||'pronta';
    var usada=/usada/.test(estado);
    tooltipPoderAlvo=alvo;tooltipPoderFixado=!!fixar;
    tip.innerHTML='<b>'+(tipo==='tese'?'🔴 Tese':'✦ Habilidade')+' · '+esc(alvo.getAttribute('data-historiador')||'')+
      '<span class="tooltip-estado'+(usada?' usada':'')+'">'+esc(estado)+'</span></b>'+
      '<p>'+esc(alvo.getAttribute('data-texto')||'')+'</p>'+
      '<small>Só leitura: isto não usa '+(tipo==='tese'?'a Tese':'a habilidade')+'.</small>';
    tip.hidden=false;
    var r=alvo.getBoundingClientRect(),margem=12;
    var largura=tip.offsetWidth,altura=tip.offsetHeight;
    var esquerda=Math.min(Math.max(margem,r.left+r.width/2-largura/2),Math.max(margem,window.innerWidth-largura-margem));
    var topo=r.top-altura-10;
    if(topo<margem)topo=Math.min(window.innerHeight-altura-margem,r.bottom+10);
    tip.style.left=esquerda+'px';tip.style.top=Math.max(margem,topo)+'px';
    requestAnimationFrame(function(){tip.classList.add('aberto');});
  }
  function agendarTooltipPoder(alvo){
    clearTimeout(tooltipPoderTimer);
    tooltipPoderTimer=setTimeout(function(){mostrarTooltipPoder(alvo,false);},240);
  }
  function cancelarToqueLongo(){clearTimeout(toqueLongoTimer);toqueLongoTimer=null;toqueLongoInicio=null;}
  function fichaHistoriador(h,rotulo,estado,destaque,lado){
    var T=tempos(),slug=slugHistoriador(h.nome);
    var habEstado=estado?(estado.histVirada?'<span class="hist-estado usada">usada neste turno</span>':'<span class="hist-estado">pronta</span>'):'';
    var teseEstado=estado?(estado.teseUsada?'<span class="hist-estado usada">já usada</span>':'<span class="hist-estado">pronta</span>'):'';
    return '<article class="hist-ficha'+(destaque?' destaque':'')+'" data-hist-ficha="'+esc(h.nome)+'"'+(lado?' data-hist-lado="'+esc(lado)+'"':'')+'>'+
      '<div class="hist-ficha-topo"><img class="hist-retrato" src="img/retratos/'+slug+'.jpg" alt="Retrato de '+esc(h.nome)+'" onerror="this.onerror=null;this.src=\'img/historiadores/'+slug+'.jpg\'"><div>'+
      (rotulo?'<div class="hist-lado'+(lado==='ia'?' hist-lado-ia':'')+'">'+esc(rotulo)+'</div>':'')+'<h3>'+esc(h.nome)+'</h3><div class="epiteto">'+esc(h.epiteto||'')+'</div>'+
      '<div class="hist-tempos">'+h.tempos.map(function(t){return (T[t]?T[t].simbolo+' ':'')+esc(t)}).join(' + ')+'</div></div></div>'+
      '<div class="hist-poder-texto"><b class="hist-poder-titulo"><img class="hist-poder-icone" src="img/icones/'+slug+'-habilidade.jpg" alt="" onerror="this.onerror=null;this.src=\'img/icones/habilidade.jpg\'">✦ Habilidade'+habEstado+'</b>'+esc(h.habilidade)+'</div>'+
      '<div class="hist-poder-texto"><b class="hist-poder-titulo"><img class="hist-poder-icone" src="img/icones/'+slug+'-tese.jpg" alt="" onerror="this.onerror=null;this.src=\'img/icones/tese.jpg\'">🔴 Tese — 1 vez por partida'+teseEstado+'</b>'+esc(h.tese)+'</div></article>';
  }
  function garantirPainelHistoriadores(){
    injetarEstiloHistoriadores();
    var painel=document.getElementById('painel-historiadores');
    if(painel)return painel;
    painel=document.createElement('div');painel.id='painel-historiadores';painel.setAttribute('role','dialog');painel.setAttribute('aria-modal','true');painel.setAttribute('aria-labelledby','painel-hist-titulo');
    painel.innerHTML='<div class="hist-painel-caixa"><div class="hist-painel-topo"><div><h2 id="painel-hist-titulo">Historiadores: habilidade e Tese</h2><p class="hist-painel-sub" id="painel-hist-sub">Só leitura: abrir este painel não usa habilidade nem Tese.</p></div><button type="button" class="hist-painel-fechar" data-fechar-hist aria-label="Fechar painel dos historiadores">✕</button></div><div class="hist-painel-grade"></div></div>';
    document.body.appendChild(painel);
    painel.addEventListener('click',function(ev){if(ev.target===painel||ev.target.closest('[data-fechar-hist]'))fecharPainelHistoriadores();});
    return painel;
  }
  var focoAntesHist=null;
  function abrirPainelHistoriadores(nomeDestaque){
    var painel=garantirPainelHistoriadores(),grade=painel.querySelector('.hist-painel-grade');
    var titulo=painel.querySelector('#painel-hist-titulo'),sub=painel.querySelector('#painel-hist-sub');
    if(G&&G.voce&&G.ia){
      var fichas=[
        {lado:'voce',rotulo:'Você',jogador:G.voce},
        {lado:'ia',rotulo:'IA',jogador:G.ia}
      ];
      /* Quem foi tocado vem primeiro no celular; no desktop os dois
         ficam lado a lado. Sem destaque, Você primeiro e IA depois. */
      fichas.sort(function(a,b){
        return (b.jogador.hist.nome===nomeDestaque)-(a.jogador.hist.nome===nomeDestaque);
      });
      grade.classList.add('partida');
      if(titulo)titulo.textContent='Historiadores da partida';
      if(sub)sub.textContent='Habilidade e Tese dos dois lados, com o estado atual. Só leitura: nada é usado ao abrir.';
      grade.innerHTML=fichas.map(function(f){
        return fichaHistoriador(f.jogador.hist,f.rotulo,f.jogador,nomeDestaque===f.jogador.hist.nome,f.lado);
      }).join('');
    }else{
      grade.classList.remove('partida');
      if(titulo)titulo.textContent='Historiadores: habilidade e Tese';
      if(sub)sub.textContent='Só leitura: abrir este painel não usa habilidade nem Tese.';
      grade.innerHTML=Object.values(historiadores()).map(function(h){return fichaHistoriador(h,'',null,nomeDestaque===h.nome)}).join('');
    }
    focoAntesHist=document.activeElement;painel.classList.add('aberto');document.body.style.overflow='hidden';
    var caixa=painel.querySelector('.hist-painel-caixa');if(caixa)caixa.scrollTop=0;
    var fechar=painel.querySelector('[data-fechar-hist]');if(fechar)fechar.focus();
  }
  function fecharPainelHistoriadores(){
    var painel=document.getElementById('painel-historiadores');if(!painel||!painel.classList.contains('aberto'))return;
    painel.classList.remove('aberto');document.body.style.overflow='';
    if(focoAntesHist&&focoAntesHist.focus)focoAntesHist.focus();
  }
  function garantirBotaoHistoriadores(){
    garantirPainelHistoriadores();
    if(document.getElementById('btn-historiadores'))return;
    var b=document.createElement('button');b.id='btn-historiadores';b.type='button';b.className='btn-hud';b.textContent='✦ Habilidade/Tese';b.title='Ver habilidade e Tese dos historiadores (não usa nada)';b.setAttribute('aria-label','Ver habilidade e Tese dos historiadores, sem usar');b.setAttribute('aria-haspopup','dialog');
    b.addEventListener('click',function(){som('clique');abrirPainelHistoriadores();});
    var ref=$('#btn-regras');if(ref&&ref.parentNode)ref.parentNode.insertBefore(b,ref);else document.body.appendChild(b);
  }

  function telaInicial() {
    var T = tempos();
    var alvo = $("#escolha");
    if (!alvo) return;
    alvo.innerHTML = Object.entries(historiadores()).map(function (par) {
      var chave = par[0], h = par[1];
      var t0 = T[h.tempos[0]] || { simbolo: "§" };
      var t1 = T[h.tempos[1]] || { simbolo: "§" };
      return '<div class="deck-opcao">' +
        '<div style="display:flex;justify-content:center">' +
        '<img class="escolha-carta" src="img/historiadores/' + slugHistoriador(h.nome) + '.jpg"' +
        ' alt="Carta de ' + esc(h.nome) + '" width="375" height="525" loading="lazy" draggable="false"' +
        ' data-historiador="' + esc(h.nome) + '" style="max-width:100%;height:auto;display:block"></div>' +
        "<h3>" + esc(h.nome) + "</h3>" +
        '<div class="tempos">' + t0.simbolo + " " + esc(h.tempos[0]) + " + " +
        t1.simbolo + " " + esc(h.tempos[1]) + "</div>" +
        "<p>" + esc(h.resumo || "") + "</p>" +
        '<button type="button" class="btn-ver-hist" data-ver-hist="' + esc(h.nome) + '">✦ Ver habilidade e Tese</button>' +
        '<button type="button" class="btn btn-danger primario w-100" data-deck="' + esc(chave) +
        '" style="min-height:48px">Jogar de ' + esc(h.nome) + "</button></div>";
    }).join("");
    // Fallback seguro via DOM (nada de onerror inline com HTML embutido,
    // que quebrava o atributo nas aspas e vazava texto na tela):
    // se algum jpg faltar, troca a img pela carta renderizada em HTML.
    alvo.querySelectorAll("img.escolha-carta").forEach(function (img) {
      function trocarPelaCartaHTML() {
        var nome = img.getAttribute("data-historiador");
        var caixa = document.createElement("div");
        caixa.innerHTML = cartaHTML(nome, { tamanho: "escolha-carta" });
        if (caixa.firstElementChild) img.replaceWith(caixa.firstElementChild);
        else img.remove();
      }
      img.addEventListener("error", trocarPelaCartaHTML, { once: true });
      if (img.complete && img.naturalWidth === 0) trocarPelaCartaHTML();
    });
  }

  function comecar(minhaChave) {
    if (!motor || !motor.criarJogo) {
      alert("O motor do jogo (js/motor.js) ainda não carregou. Recarregue a página.");
      return;
    }
    var hooks = {
      aoMudar: render,
      aoEvento: aoEvento,
      escolher: escolherUI
    };
    if (window.AcervoIA && window.AcervoIA.turnoIA) {
      hooks.turnoIA = function (a, b) {
        // aceita turnoIA(jogador) ou turnoIA(motor, jogador)
        return b ? window.AcervoIA.turnoIA(a, b) : window.AcervoIA.turnoIA(motor, a);
      };
      if (window.AcervoIA.querRegistrar) {
        hooks.querRegistrar = function (a, b) {
          return b ? window.AcervoIA.querRegistrar(a, b) : window.AcervoIA.querRegistrar(motor, a);
        };
      }
    }
    G = motor.criarJogo(minhaChave, hooks);
    ["#inicio", "#tela-inicial"].forEach(function (s) { var e = $(s); if (e) e.style.display = "none"; });
    var telaJogo = $("#tela-jogo");
    if (telaJogo) { telaJogo.hidden = false; telaJogo.style.display = ""; }
    document.body.classList.add("jogando");
    var jogo = $("#jogo");
    if (jogo) jogo.style.display = telaJogo ? "none" : "grid";
    ["#btn-copiar-log", "#btn-reiniciar"].forEach(function (s) {
      var b = $(s); if (b) { b.hidden = false; b.style.display = ""; }
    });
    som("virada");
    bannerTurno("§ ACERVO", "Registre 6 Marcos antes da IA");
    render();
    /* inspetor não rouba a mesa: começa fechado, só abre no hover/toque */
    detalheFixado = false;
    var det = $("#detalhe");
    if (det) { det.classList.remove("aberto"); det.classList.add("inspetor-oculto"); }
  }

  /* ---------- interações globais (delegação) ---------- */
  function ligarInteracoes() {
    /* Prévia de Habilidade/Tese: hover/foco no desktop; toque longo no
       telemóvel. Ler nunca usa: o clique após o toque longo é suprimido
       na fase de captura, antes do botão de ação receber o evento. */
    document.addEventListener("mouseover", function (ev) {
      var alvo = ev.target.closest && ev.target.closest("[data-poder-preview]");
      if (alvo && !window.matchMedia("(hover: none)").matches) agendarTooltipPoder(alvo);
    });
    document.addEventListener("mouseout", function (ev) {
      var alvo = ev.target.closest && ev.target.closest("[data-poder-preview]");
      if (!alvo || tooltipPoderFixado) return;
      if (alvo.contains(ev.relatedTarget)) return;
      fecharTooltipPoder();
    });
    document.addEventListener("focusin", function (ev) {
      var alvo = ev.target.closest && ev.target.closest("[data-poder-preview]");
      if (alvo) mostrarTooltipPoder(alvo, false);
    });
    document.addEventListener("focusout", function (ev) {
      var alvo = ev.target.closest && ev.target.closest("[data-poder-preview]");
      if (alvo && !tooltipPoderFixado) fecharTooltipPoder();
    });
    document.addEventListener("pointerdown", function (ev) {
      var alvo = ev.target.closest && ev.target.closest("[data-poder-preview]");
      if (!alvo || (ev.pointerType === "mouse" && ev.button !== 0)) return;
      cancelarToqueLongo();
      toqueLongoInicio = { x: ev.clientX, y: ev.clientY, alvo: alvo };
      toqueLongoTimer = setTimeout(function () {
        suprimirCliqueAte = Date.now() + 900;
        mostrarTooltipPoder(alvo, true);
        if (navigator.vibrate) navigator.vibrate(12);
      }, 480);
    }, true);
    document.addEventListener("pointermove", function (ev) {
      if (!toqueLongoInicio) return;
      if (Math.hypot(ev.clientX - toqueLongoInicio.x, ev.clientY - toqueLongoInicio.y) > 14) cancelarToqueLongo();
    }, true);
    ["pointerup", "pointercancel"].forEach(function (tipo) {
      document.addEventListener(tipo, cancelarToqueLongo, true);
    });
    document.addEventListener("contextmenu", function (ev) {
      if (ev.target.closest && ev.target.closest("[data-poder-preview]")) ev.preventDefault();
    });
    document.addEventListener("click", function (ev) {
      var alvo = ev.target.closest && ev.target.closest("[data-poder-preview]");
      if (alvo && Date.now() < suprimirCliqueAte) {
        ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
        return;
      }
      /* Ícone circular não usa poder: clique/toque nele só alterna a leitura. */
      if (alvo && alvo.classList.contains("hs-poder")) {
        ev.preventDefault(); ev.stopPropagation();
        if (tooltipPoderFixado && tooltipPoderAlvo === alvo) fecharTooltipPoder();
        else { som("clique"); mostrarTooltipPoder(alvo, true); }
        return;
      }
      if (!alvo && tooltipPoderFixado && !(ev.target.closest && ev.target.closest("#tooltip-poder"))) {
        fecharTooltipPoder();
      }
    }, true);
    window.addEventListener("resize", fecharTooltipPoder);
    document.addEventListener("scroll", function (ev) {
      if (!tooltipPoderFixado) fecharTooltipPoder();
    }, true);
    document.addEventListener("click", function (ev) {
      if (ev.target.id === "modal-descarte" || ev.target.closest('[data-acao="fechar-descarte"]')) {
        som("clique"); fecharDescarte(); return;
      }
      var pilhaEl = ev.target.closest("[data-pilha]");
      if (pilhaEl) {
        som("clique");
        if (pilhaEl.getAttribute("data-pilha") === "descarte") {
          abrirDescarte(pilhaEl.getAttribute("data-lado"), pilhaEl);
        } else {
          mostrarContagemDeck(pilhaEl.getAttribute("data-pilha"), pilhaEl.getAttribute("data-lado"));
        }
        return;
      }
      var cartaDescarte = ev.target.closest('[data-acao="descarte-carta"]');
      if (cartaDescarte) {
        fecharDescarte();
        detalheFixado = true;
        mostrarDetalhe(cartaDescarte.getAttribute("data-carta"));
        return;
      }
      var fechar = ev.target.closest('[data-acao="fechar-detalhe"]');
      if (fechar) { detalheFixado = false; $("#detalhe").classList.remove("aberto"); $("#detalhe").classList.add("inspetor-oculto"); return; }
      var verHist = ev.target.closest("[data-ver-hist]");
      if (verHist) { som("clique"); abrirPainelHistoriadores(verHist.getAttribute("data-ver-hist")); return; }
      var retrato = ev.target.closest(".hs-retrato[data-carta]");
      if (retrato) { som("clique"); abrirPainelHistoriadores(retrato.getAttribute("data-carta")); return; }
      var deck = ev.target.closest("[data-deck]");
      if (deck) { som("clique"); comecar(deck.getAttribute("data-deck")); return; }
      var cartaEl = ev.target.closest("[data-carta]");
      if (!cartaEl) return;
      var nome = cartaEl.getAttribute("data-carta");
      var acaoCarta = cartaEl.getAttribute("data-acao");
      var indice = Number(cartaEl.getAttribute("data-indice"));
      if (acaoCarta === "jogar" && ehMeuTurno()) {
        var semHover = window.matchMedia("(hover: none)").matches;
        if (semHover && maoSelecionada !== indice) {
          maoSelecionada = indice;
          mostrarDetalhe(nome);
          som("clique");
          render();
          return;
        }
        maoSelecionada = -1;
        acao(function () { return motor.jogarCarta(indice); });
      } else if (acaoCarta === "trocar" && ehMeuTurno()) {
        acao(function () { return motor.trocarAtivo(indice); });
      } else {
        detalheFixado = true;
        mostrarDetalhe(nome);
      }
    });
    document.addEventListener("mouseover", function (ev) {
      if (ev.target.closest("#modal-descarte")) return;
      var cartaEl = ev.target.closest("[data-carta]");
      if (cartaEl) { detalheFixado = false; mostrarDetalhe(cartaEl.getAttribute("data-carta")); }
    });
    document.addEventListener("mouseout", function (ev) {
      var cartaEl = ev.target.closest && ev.target.closest("[data-carta]");
      if (!cartaEl || detalheFixado) return;
      if (window.matchMedia("(hover: none)").matches || window.innerWidth < 1100) return;
      if (cartaEl.contains(ev.relatedTarget)) return;
      var el = $("#detalhe");
      if (el && !el.contains(ev.relatedTarget)) el.classList.add("inspetor-oculto");
    });
    document.addEventListener("focusin", function (ev) {
      if (ev.target.closest && ev.target.closest("#modal-descarte")) return;
      var cartaEl = ev.target.closest && ev.target.closest("[data-carta]");
      if (cartaEl) mostrarDetalhe(cartaEl.getAttribute("data-carta"));
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") { fecharTooltipPoder(); fecharPainelHistoriadores(); fecharDescarte(); return; }
      if (ev.key !== "Enter" && ev.key !== " ") return;
      var poderEl = ev.target.closest && ev.target.closest(".hs-poder[data-poder-preview]");
      if (poderEl) { ev.preventDefault(); poderEl.click(); return; }
      var cartaEl = ev.target.closest && ev.target.closest("[data-carta]");
      if (cartaEl) { ev.preventDefault(); cartaEl.click(); }
    });

    var btnMudo = $("#btn-mudo");
    if (btnMudo) btnMudo.addEventListener("click", function () {
      if (window.AcervoSom) window.AcervoSom.alternarMudo();
      atualizarBotaoMudo();
    });
    var btnRegras = $("#btn-regras");
    if (btnRegras) btnRegras.addEventListener("click", function () {
      som("clique");
      var modal = $("#modal-regras");
      if (modal && window.bootstrap && window.bootstrap.Modal) {
        window.bootstrap.Modal.getOrCreateInstance(modal).show();
      } else alert(REGRAS);
    });
    var btnReiniciar = $("#btn-reiniciar");
    if (btnReiniciar) btnReiniciar.addEventListener("click", function () { location.reload(); });
    var btnCopiar = $("#btn-copiar-log");
    if (btnCopiar) btnCopiar.addEventListener("click", async function () {
      try {
        await navigator.clipboard.writeText(G ? G.log.join("\n") : "");
        btnCopiar.textContent = "Log copiado ✓";
        som("marco");
      } catch (e) {
        btnCopiar.textContent = "Não consegui copiar";
        som("erro");
      }
      setTimeout(function () { btnCopiar.textContent = "Copiar log"; }, 1800);
    });
  }

  function iniciar() {
    motor = window.AcervoMotor || null;
    injetarEstiloJogo();
    garantirEstrutura();
    garantirModalDescarte();
    garantirBotaoHistoriadores();
    prepararGavetaLog();
    var detalhe = $("#detalhe");
    if (detalhe && !detalhe.innerHTML.trim()) {
      detalhe.innerHTML = '<p class="dica">Passe o mouse ou toque numa carta pra ler a habilidade aqui, em tamanho grande.</p>';
    }
    telaInicial();
    ligarInteracoes();
  }

  window.AcervoUI = { iniciar: iniciar, render: render, mostrarDetalhe: mostrarDetalhe, abrirHistoriadores: abrirPainelHistoriadores };
})();
