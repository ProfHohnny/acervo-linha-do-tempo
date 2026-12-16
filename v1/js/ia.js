/*
 * Acervo — inteligência artificial (Agente 4)
 *
 * Expõe window.AcervoIA (e module.exports no Node) com:
 *   turnoIA(motor, jogador)      — pilota um turno inteiro e encerra
 *   querRegistrar(motor, jogador) — decisão de registrar Marco no início
 *   decidir(motor, jogador, pergunta, opcoes, pontos) — escolhas internas
 *
 * Programado contra js/CONTRATO.md: usa só a API do motor
 * (jogarCarta, trocarAtivo, atacar, habilidade, tese, encerrarTurno,
 * jogavel, podeAtacar, marcos, vidaMax, carta) e lê o estado G.
 * Sem acesso ao DOM.
 *
 * Adaptador defensivo: o contrato lista as ações sem o parâmetro jogador
 * (agem sobre o turno atual), mas se o motor aceitar (jogador, ...) a IA
 * detecta pela aridade da função e passa o jogador. O estado pode vir em
 * motor.G, motor.estado, motor.jogo ou ser o próprio motor.
 * motor.rapido = true pula as pausas (testes/QA).
 */
(function (global) {
  "use strict";

  var EVOLUI_DE = {
    "Alexandre, o Conquistador": "Alexandre, Príncipe da Macedônia",
    "Alexandre Magno, Lenda dos Dois Mundos": "Alexandre, o Conquistador",
    "Líder Sindical": "Operária da Fábrica",
    "Voz das Ruas, Mito Urbano": "Líder Sindical",
    "Joana, a Guerreira de Orléans": "Joana, a Camponesa",
    "Santa Joana, Voz das Chamas": "Joana, a Guerreira de Orléans"
  };

  function estado(motor) {
    if (!motor) return null;
    return motor.G || motor.estado || motor.jogo ||
      (motor.voce && motor.ia ? motor : null);
  }

  function oponente(motor, jogador) {
    var G = estado(motor);
    if (!G) return null;
    return jogador === G.voce ? G.ia : G.voce;
  }

  function pausar(motor, ms) {
    var G = estado(motor);
    if ((motor && motor.rapido) || (G && G.rapido)) return Promise.resolve();
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  /* Chama ação do motor respeitando a aridade: (jogador, arg) ou (arg). */
  function acao(motor, jogador, nome, arg) {
    var fn = motor && motor[nome];
    if (typeof fn !== "function") return Promise.resolve(undefined);
    if (fn.length >= 2) return Promise.resolve(fn.call(motor, arg, jogador));
    if (fn.length === 1) return Promise.resolve(fn.call(motor, arg));
    return Promise.resolve(fn.call(motor));
  }

  /* Consulta pura do motor, com o mesmo adaptador de aridade. */
  function consulta(motor, jogador, nome, arg) {
    var fn = motor && motor[nome];
    if (typeof fn !== "function") return undefined;
    if (fn.length >= 2) return fn.call(motor, arg, jogador);
    if (fn.length === 1) return fn.call(motor, arg);
    return fn.call(motor);
  }

  function carta(motor, nome) {
    if (motor && typeof motor.carta === "function") return motor.carta(nome);
    var lista = (global && global.ACERVO_CARTAS) || [];
    for (var i = 0; i < lista.length; i++)
      if (lista[i].nome === nome) return lista[i];
    return { nome: nome, tipo: "Personagem", custo: "0", vida: 1, dano: 0 };
  }

  function energiaDoCusto(texto) {
    var m = String(texto || "").replace("Consagração", "").trim().match(/^\d+/);
    return m ? parseInt(m[0], 10) : 0;
  }

  function marcos(motor, jogador) {
    if (motor && typeof motor.marcos === "function") return motor.marcos(jogador);
    if (!jogador || !jogador.linha) return 0;
    return jogador.tempos.reduce(function (s, t) {
      return s + jogador.linha[t].filter(Boolean).length;
    }, 0);
  }

  function vidaMax(motor, jogador, inst) {
    if (motor && typeof motor.vidaMax === "function")
      return motor.vidaMax(jogador, inst);
    return Number(carta(motor, inst.nome).vida) || 1;
  }

  function vidaRestante(motor, jogador, inst) {
    return vidaMax(motor, jogador, inst) - (inst.dano || 0);
  }

  function jogavel(motor, jogador, nome) {
    var r = consulta(motor, jogador, "jogavel", nome);
    return r === undefined ? false : !!r;
  }

  function podeAtacar(motor, jogador) {
    var r = consulta(motor, jogador, "podeAtacar");
    return r === undefined ? false : !!r;
  }

  function acabou(motor) {
    var G = estado(motor);
    return !G || G.fase === "fim";
  }

  /* ---------------- decisão de registrar Marco ---------------- */

  function querRegistrar(motor, jogador) {
    if (!jogador || !jogador.ativo || !jogador.ativo.feito) return false;
    var x = jogador.ativo;
    var c = carta(motor, x.nome);
    var total = marcos(motor, jogador);

    if (total >= 5) return true; // 6º Marco vence na hora

    var machucadoGrave = vidaRestante(motor, jogador, x) <= 1;
    var evolucaoNaMao = jogador.mao.some(function (n) {
      return EVOLUI_DE[n] === x.nome;
    });
    // Guarda o Feito pra evoluir, salvo se o ativo está a 1 de dano de cair:
    // aí registrar salva o Marco antes de perder o personagem.
    if (evolucaoNaMao && jogador.consagracoes < 2 && !machucadoGrave)
      return false;

    if (c.estagio === "Mito" || c.estagio === "Consagrado") return true;
    if (energiaDoCusto(c.custo) <= 2) return true; // barato: registra e segue
    if (vidaRestante(motor, jogador, x) <= 2) return true; // machucado

    // Fechar um Tempo dispara Virada de Era: vale registrar.
    var linha = jogador.linha && jogador.linha[c.tempo];
    if (linha && linha.filter(Boolean).length === 2) return true;

    // Ativo caro e saudável: só registra com banco pronto pra assumir.
    if (jogador.banco.length >= 2) return true;
    if (x.dano > 0) return true;
    return false;
  }

  /* ---------------- escolhas internas ---------------- */

  function decidir(motor, jogador, pergunta, opcoes, pontos) {
    if (!opcoes || !opcoes.length) return 0;
    if (pontos && pontos.length) {
      var melhor = 0;
      for (var i = 1; i < opcoes.length; i++)
        if ((pontos[i] || 0) > (pontos[melhor] || 0)) melhor = i;
      return melhor;
    }
    // Sem pontos: heurística pelo texto da opção.
    var texto = String(pergunta || "").toLowerCase();
    for (var j = 0; j < opcoes.length; j++) {
      var op = String(opcoes[j]).toLowerCase();
      if (texto.indexOf("registrar") >= 0 && op.indexOf("registrar") >= 0)
        return querRegistrar(motor, jogador) ? j : (j === 0 ? 1 : 0);
      if (op.indexOf("pegar") >= 0 || op.indexOf("manter") >= 0) return j;
    }
    return 0;
  }

  /* ---------------- prioridades de jogada ---------------- */

  function prioridade(motor, jogador, nome) {
    var o = oponente(motor, jogador);
    var c = carta(motor, nome);
    var ativoOponente = o && o.ativo;
    var vidaOponente = ativoOponente
      ? vidaRestante(motor, o, ativoOponente) : Infinity;

    if (c.estagio === "Consagrado" || c.estagio === "Mito") return 100;

    if (nome === "Fonte Falsa" || nome === "Revisionismo")
      return o && marcos(motor, o) >= 5 ? 99 : 92;

    if (["Pedra Lascada", "Canhão de Bordo", "Bula Papal"].indexOf(nome) >= 0) {
      var danoDoc = nome === "Pedra Lascada" ? 2 : 3;
      if (ativoOponente && danoDoc >= vidaOponente)
        return ativoOponente.feito ? 98 : 95; // nocaute, ainda mais com Feito
      // Sem nocaute: segura a remoção, salvo pra negar Marco iminente
      // somando com o ataque deste turno.
      if (ativoOponente && ativoOponente.feito && podeAtacar(motor, jogador) &&
          jogador.ativo &&
          danoDoc + Number(carta(motor, jogador.ativo.nome).dano || 0) >= vidaOponente)
        return 90;
      return 12;
    }

    if (c.tipo === "Personagem") {
      var base = 62 - energiaDoCusto(c.custo) * 3;
      if (!jogador.ativo) base += 30;              // campo vazio é emergência
      else if (jogador.banco.length < 3) base += 8; // encher o banco
      // Personagem do Tempo que falta na Linha vale mais (recorte completo).
      var linha = jogador.linha && jogador.linha[c.tempo];
      if (linha && !linha.some(Boolean)) base += 6;
      return base;
    }

    if (c.tipo === "Relíquia") return 45;

    if (nome === "Fogueira Antiga")
      return jogador.ativo && jogador.ativo.dano >= 3 ? 70 : 5;
    if (nome === "Greve Geral")
      return ativoOponente && ativoOponente.feito ? 85 : 18;
    if (nome === "Rota de Fuga")
      return jogador.ativo && jogador.ativo.dano >= 4 && jogador.banco.length
        ? 55 : 10;
    if (["Manuscrito Perdido", "Jornal da Manhã", "Tábua de Argila", "Crônica do Reino",
         "Escavação", "Fotografia Antiga"].indexOf(nome) >= 0)
      return 38;
    return 25;
  }

  /* Joga cartas em loop até não restar jogada que valha a pena. */
  function jogarCartas(motor, jogador) {
    var voltas = 0;
    function passo() {
      if (acabou(motor) || voltas++ >= 14) return Promise.resolve();
      var candidatas = jogador.mao
        .map(function (nome, i) { return { nome: nome, i: i }; })
        .filter(function (x) { return jogavel(motor, jogador, x.nome); })
        .map(function (x) {
          x.p = prioridade(motor, jogador, x.nome);
          return x;
        })
        .sort(function (a, b) { return b.p - a.p; });
      if (!candidatas.length || candidatas[0].p < 15) return Promise.resolve();
      return acao(motor, jogador, "jogarCarta", candidatas[0].i)
        .then(function () { return pausar(motor, 620); })
        .then(passo);
    }
    return passo();
  }

  /* ---------------- Tese e habilidade ---------------- */

  function teseVale(motor, jogador) {
    if (jogador.teseUsada) return false;
    var G = estado(motor);
    var turno = G ? G.turno : 0;
    var o = oponente(motor, jogador);
    var atras = marcos(motor, o) - marcos(motor, jogador) >= 2;
    var machucados = [jogador.ativo].concat(jogador.banco)
      .filter(function (y) { return y && y.dano >= 3; }).length;
    var descarteUtil = jogador.descarte.some(function (n) {
      var c = carta(motor, n);
      return c.tipo === "Personagem" && c.estagio !== "Consagrado" &&
        c.estagio !== "Mito" && (Number(c.vida) >= 7 || !jogador.ativo);
    });
    switch (jogador.chave) {
      case "valentina": return (jogador.mao.length <= 3 && turno >= 5) || atras;
      case "mira": case "ravi":
        return jogador.banco.length < 3 && descarteUtil;
      case "bento":
        return !!jogador.ativo && vidaRestante(motor, jogador, jogador.ativo) <= 3;
      case "cora": return jogador.mao.length <= 2 && turno >= 4;
      case "helena": case "caio": return machucados >= 2;
      case "tomas": return jogador.mao.length <= 3 && turno >= 4;
      case "zara": return podeAtacar(motor, jogador);
      case "ines": return turno >= 4 && jogador.fontesDeck.length >= 2;
      default: return atras;
    }
  }

  function habilidadeVale(motor, jogador) {
    if (jogador.histVirada) return false;
    switch (jogador.chave) {
      case "mira": case "tomas": return jogador.deck.length > 0;
      case "valentina":
        return jogador.fontes.some(function (f) { return f.virada; });
      case "bento": return !!jogador.ativo && jogador.ativo.dano >= 2;
      case "cora": return !!jogador.ativo && jogador.banco.length > 0 &&
        jogador.ativo.dano >= 3;
      case "ravi": return jogador.mao.length >= 3;
      case "helena": return jogador.mao.some(function (n) {
        return carta(motor, n).tipo === "Relíquia"; });
      case "zara": return !!jogador.ativo &&
        carta(motor, jogador.ativo.nome).tempo === "Antiguidade" &&
        podeAtacar(motor, jogador);
      case "ines": return jogador.mao.some(function (n) {
        return carta(motor, n).tipo === "Documento"; });
      case "caio": return [jogador.ativo].concat(jogador.banco)
        .some(function (y) { return y && y.dano >= 2; });
      default: return false;
    }
  }

  /* ---------------- turno completo ---------------- */

  function turnoIA(motor, jogador) {
    var o = oponente(motor, jogador);

    return pausar(motor, 620)
      .then(function () {
        if (acabou(motor)) return;
        if (teseVale(motor, jogador))
          return acao(motor, jogador, "tese")
            .then(function () { return pausar(motor, 620); });
      })
      .then(function () {
        if (acabou(motor)) return;
        return jogarCartas(motor, jogador);
      })
      .then(function () {
        if (acabou(motor) || !habilidadeVale(motor, jogador)) return;
        return acao(motor, jogador, "habilidade")
          .then(function () { return pausar(motor, 500); })
          // Desvirar Fonte (Valentina) ou comprar (Mira) pode liberar jogada.
          .then(function () { return jogarCartas(motor, jogador); });
      })
      .then(function () {
        // Troca ativo quase morto por banco saudável, se ele não tem Feito
        // pra virar Marco/evolução no próximo turno.
        if (acabou(motor)) return;
        var x = jogador.ativo;
        if (!x || !jogador.banco.length || x.feito) return;
        if (vidaRestante(motor, jogador, x) > 1) return;
        var melhor = jogador.banco
          .map(function (y, i) {
            return { i: i, vida: vidaRestante(motor, jogador, y) };
          })
          .sort(function (a, b) { return b.vida - a.vida; })[0];
        var gratis = [jogador.ativo].concat(jogador.banco).some(function (y) {
          return y && y.nome === "Amelia Earhart";
        });
        if (melhor.vida < 5) return;
        if (!gratis && !jogador.fontes.some(function (f) { return !f.virada; }))
          return;
        return acao(motor, jogador, "trocarAtivo", melhor.i)
          .then(function () { return pausar(motor, 620); });
      })
      .then(function () {
        if (acabou(motor) || !podeAtacar(motor, jogador)) return;
        var alvoBanco = -1;
        var x = jogador.ativo;
        if (x && x.nome === "Mosqueteiro" && o && o.banco.length) {
          var danoAtivo = Number(carta(motor, x.nome).dano || 0);
          var nocauteiaAtivo = o.ativo &&
            danoAtivo >= vidaRestante(motor, o, o.ativo);
          if (!nocauteiaAtivo) {
            for (var i = 0; i < o.banco.length; i++) {
              if (2 >= vidaRestante(motor, o, o.banco[i])) {
                alvoBanco = i;
                break;
              }
            }
          }
        }
        return acao(motor, jogador, "atacar", alvoBanco)
          .then(function () { return pausar(motor, 620); });
      })
      .then(function () {
        var G = estado(motor);
        if (acabou(motor)) return;
        // Só encerra se o turno ainda é nosso (evita encerrar duas vezes
        // se o motor já tiver passado o turno).
        if (G && G.atual && G.atual !== jogador) return;
        return acao(motor, jogador, "encerrarTurno");
      });
  }

  var AcervoIA = {
    turnoIA: turnoIA,
    querRegistrar: querRegistrar,
    decidir: decidir
  };

  if (typeof module !== "undefined" && module.exports)
    module.exports = AcervoIA;
  if (global) global.AcervoIA = AcervoIA;
})(typeof window !== "undefined" ? window : globalThis);
