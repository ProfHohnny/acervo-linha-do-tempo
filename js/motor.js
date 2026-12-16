/* § ACERVO v2 — motor de regras (Commander/Riftbound, sem Pokémon).
   Decisões do Hohnny (16/12/2026):
   - Historiador NÃO entra em campo: fica no Gabinete, 2 Tempos (cores),
     habilidade e Tese ativadas pagando Fontes, 1x por turno CADA
     (Tese não é mais 1x por partida).
   - Vitória por NOCAUTE: vida 20, dano não bloqueado baixa a vida.
     Sem vitória por Marco. Deck-out também perde.
   - Deck de 40, SINGLETON (1 cópia), 1 Mito transformável por deck.
   - Fontes estilo Riftbound: deck separado de 12, canaliza 2/turno,
     virar = 1 Energia, reciclar (fundo do deck de Fontes) = 1 Evidência
     ◆ do Tempo da Fonte.
   - Campo aberto: várias criaturas Poder/Resistência, atacantes miram o
     jogador, defensor declara bloqueadores, fases principal/combate/
     principal 2, janela de resposta (Intervenções) após bloqueadores.
   - IDENTIDADE: deck só com os 2 Tempos do historiador + neutras
     (pool 22/Tempo + 8 neutras). ZERO anacronismo nos decks.
   Sem DOM. window.AcervoMotorV2 no navegador, module.exports no Node.
   Dados: ACERVO_CARTAS_V2 (js/pool-v2.js) ou hooks.cartas. */
(function (global) {
"use strict";

const TEMPOS = {
  "Pré-História":        { cor: "#c46a1d", simbolo: "pedra lascada", id: "pre-historia" },
  "Antiguidade":         { cor: "#d9ae4a", simbolo: "coluna", id: "antiguidade" },
  "Idade Média":         { cor: "#7757b8", simbolo: "arco ogival", id: "idade-media" },
  "Idade Moderna":       { cor: "#2b8fb3", simbolo: "rosa dos ventos", id: "idade-moderna" },
  "Idade Contemporânea": { cor: "#d84a3a", simbolo: "engrenagem", id: "idade-contemporanea" },
  "Neutra":              { cor: "#9a9282", simbolo: "selo §", id: "neutra" }
};

/* Historiadores: Gabinete permanente. custoHab/custoTese em Fontes.
   Tese padrão: 3 Energia + 1◆ de cada Tempo, 1x por turno. */
const HISTORIADORES = {
  mira:      { nome:"Mira Talha", epiteto:"a Cronista da Pedra", tempos:["Pré-História","Antiguidade"],
    habilidade:"Escavação — 1 Energia: olhe o topo do grimório; tu podes colocá-la na tua mão e descartar outra carta.",
    tese:"Primeira Inscrição — devolva um Personagem do teu Arquivo pro campo, virado.",
    resumo:"Ramp/Stompy + Control — acelera Fontes e desce monstros atrás de muralha e compra." },
  bento:     { nome:"Bento Fagulha", epiteto:"o Guardião da Fogueira", tempos:["Pré-História","Idade Média"],
    habilidade:"Fogueira Acesa — 3 Energia: um Personagem teu ganha um escudo que previne os próximos 3 de dano; cada outro Personagem teu previne 1.",
    tese:"A Noite Longa — neste turno teus Personagens não podem ser destruídos. Compre 1 e canalize 1 Fonte.",
    resumo:"Aristocrata de fichas — enche a mesa de gente pequena, sacrifica e drena." },
  cora:      { nome:"Cora Ventania", epiteto:"a Cartógrafa das Origens", tempos:["Pré-História","Idade Moderna"],
    habilidade:"Rota Antiga — 0 Energia: desvire um Personagem teu.",
    tese:"Terra à Vista — busque um Personagem com custo total 6 ou menos no grimório, ponha-o na tua mão e canalize 1 Fonte.",
    resumo:"Ramp/Combo — acelera Fontes, monta artefatos e desvira a ameaça grande." },
  ravi:      { nome:"Ravi Cinzas", epiteto:"o Arqueólogo do Amanhã", tempos:["Pré-História","Idade Contemporânea"],
    habilidade:"Camada por Camada — 5 Energia, descarte 1 carta: compre 2.",
    tese:"Extinção Reversa — devolva até 2 Personagens do teu Arquivo pro campo, virados, com 1 de dano cada.",
    resumo:"Aristocrata/Reanimator — Arquivo é mão extra, morte vira dano e retorno." },
  helena:    { nome:"Helena Muralha", epiteto:"a Arquiteta dos Reinos", tempos:["Antiguidade","Idade Média"],
    habilidade:"Fundação — 0 Energia: tua próxima Relíquia ou Instituição neste turno custa 2 a menos.",
    tese:"Cidade Eterna — compre 1 carta, ganhe 3 de Memória, teus Personagens ganham +0/+3 até o fim do turno e um escudo que previne os próximos 2 de dano que cada um sofreria.",
    resumo:"Control + Aristocrata — responde tudo, ganha Memória e drena com fichas até a cidade fechar." },
  tomas:     { nome:"Tomás Horizonte", epiteto:"o Navegador de Bibliotecas", tempos:["Antiguidade","Idade Moderna"],
    habilidade:"Catálogo — 0 Energia: olhe as 3 cartas do topo do grimório e devolva na ordem que quiser.",
    tese:"A Biblioteca Perdida — compre 3 cartas e canalize 2 Fontes extras.",
    resumo:"Control/Combo de artefatos — compra, descarta a mão alheia e monta a máquina." },
  zara:      { nome:"Zara Coluna", epiteto:"a Voz das Ruínas", tempos:["Antiguidade","Idade Contemporânea"],
    habilidade:"Discurso — 3 Energia: Personagem teu ganha +1/+0 até o fim do turno.",
    tese:"Monumento Vivo — desvire teus atacantes: há uma fase de combate adicional.",
    resumo:"Aggro/Burn — curva baixa, Assalto e dano direto pra fechar." },
  ines:      { nome:"Inês Travessia", epiteto:"a Cronista das Caravelas", tempos:["Idade Média","Idade Moderna"],
    habilidade:"Diário de Bordo — 0 Energia: teu próximo Documento (Intervenção/Episódio) neste turno custa 3 a menos.",
    tese:"Novo Mundo — canalize 2 Fontes extras, desviradas, e compre 1 carta.",
    resumo:"Tempo de fichas e artefatos — documentos baratos, mesa larga, virada de mesa." },
  caio:      { nome:"Caio Vitral", epiteto:"o Restaurador de Catedrais", tempos:["Idade Média","Idade Contemporânea"],
    habilidade:"Restauração — 3 Energia: um Personagem teu ganha um marcador +0/+1 e um escudo que previne os próximos 2 de dano.",
    tese:"Luz Refeita — compre 1 carta, teus Personagens ganham +0/+2 até o fim do turno e um escudo que previne os próximos 2 de dano que cada um sofreria, e desvire um Personagem teu.",
    resumo:"Aristocrata/Control — fichas, escudos, dreno e greve pra travar o oponente." },
  valentina: { nome:"Valentina Maré-Alta", epiteto:"a Senhora das Marés Longas", tempos:["Idade Moderna","Idade Contemporânea"],
    habilidade:"Maré Longa — 1 Energia: desvire 2 Fontes tuas.",
    tese:"Um Século em um Dia — compre 3 cartas e canalize 2 Fontes extras, desviradas.",
    resumo:"Tempo/Burn/Combo — Fontes desviradas, compra e dano direto no fim." }
};
const CUSTO_HAB = { energia: 1, evid: {}, evidQualquer: 0 };
/* Balanceamento IA×IA, decks de identidade pura, mão inicial de 4 +
   draw 1/turno (Riftbound): alavancas de Fontes/custos por (vida fixa em 20 pra todos)
   historiador. Comprar carta vale mais com mão de 4 — Ravi/Valentina
   pagam mais pelas habilidades de compra. */
const CUSTO_HAB_ENERGIA = { ines: 0, ravi: 5, cora: 0, zara: 3, valentina: 1, bento: 3, tomas: 0, caio: 3, helena: 0 };
const CUSTO_TESE_ENERGIA = { mira: 5, helena: 1, ines: 1, caio: 7, ravi: 4, cora: 1, zara: 5, valentina: 3, bento: 6, tomas: 0 };
const DESCARTA_HAB = { ravi: 1 };
/* Fonte extra ímpar (1 do primeiro Tempo) — ajuste fino sem mudar pares. */
const FONTES_EXTRA = {};
const VIDA_INICIAL = { bento: 20, caio: 20, helena: 20, mira: 20, valentina: 20, cora: 20, tomas: 20, ines: 20, ravi: 20, zara: 20 };
const PARES_FONTES = { cora: 11, valentina: 8, tomas: 13, ines: 10, ravi: 3, caio: 5, bento: 4, helena: 8, mira: 7, zara: 5 };
for (const [chave, h] of Object.entries(HISTORIADORES)) {
  h.custoHabEnergia = CUSTO_HAB_ENERGIA[chave] ?? 1;
  h.custoTeseEnergia = CUSTO_TESE_ENERGIA[chave] ?? 3;
  h.vidaInicial = VIDA_INICIAL[chave] ?? 20;
  h.fontesTotal = 2 * (PARES_FONTES[chave] ?? 6) + (FONTES_EXTRA[chave] ?? 0);
}

/* Arquétipos por Tempo (Hohnny: nem todo deck é Aggro):
   Pré-História Ramp/Stompy ÚNICO; Antiguidade
   Control + Tron de monumentos; Idade Média Aristocrata de fichas +
   Control; Idade Moderna Tempo + Combo/Tron de artefatos;
   Contemporânea Aggro/Burn + Aristocrata da greve. Cada historiador
   mistura os dois Tempos num plano próprio (curva, tetos e tags). */
const ARQUETIPOS = {
  mira:      { nome:"Ramp/Stompy-Control", curva:{2:4,3:7,4:10,5:9,6:6,7:3}, doc:12, perm:6, pesoCusto:2.6, pesoDoc:7,
               tags:{rampa:6,grande:5,compra:4,remocao:4,monumento:3,evasivo:0,barato:0} },
  bento:     { nome:"Aristocrata de fichas", curva:{2:10,3:11,4:9,5:6,6:3,7:0}, doc:8, perm:5, pesoCusto:-1.0, pesoDoc:0,
               tags:{ficha:7,sacrificio:7,morte:7,protecao:3,barato:4,grande:0} },
  cora:      { nome:"Ramp/Combo evasivo", curva:{2:9,3:11,4:10,5:6,6:3,7:0}, doc:10, perm:5, pesoCusto:-1.6, pesoDoc:3,
               tags:{evasivo:7,truque:6,rampa:6,artefato:4,compra:3,barato:4,grande:2} },
  ravi:      { nome:"Aristocrata/Reanimator", curva:{2:8,3:10,4:9,5:7,6:4,7:1}, doc:10, perm:4, pesoCusto:-0.6, pesoDoc:2,
               tags:{sacrificio:7,morte:7,arquivo:7,ficha:5,burn:3,barato:3} },
  helena:    { nome:"Tron de monumentos-Control", curva:{2:5,3:8,4:10,5:8,6:5,7:3}, doc:13, perm:8, pesoCusto:2.6, pesoDoc:9,
               tags:{monumento:8,tron:8,remocao:5,compra:5,protecao:4,barato:0,evasivo:0} },
  tomas:     { nome:"Control/Combo artefatos", curva:{2:8,3:10,4:10,5:7,6:4,7:2}, doc:10, perm:10, pesoCusto:1.5, pesoDoc:6,
               tags:{compra:5,descarte:3,remocao:6,artefato:14,monumento:10,barato:2} },
  zara:      { nome:"Aggro/Burn", curva:{2:12,3:12,4:8,5:5,6:2,7:0}, doc:11, perm:3, pesoCusto:-6, pesoDoc:-4,
               tags:{barato:7,burn:7,evasivo:4,grande:0,compra:0,protecao:0} },
  ines:      { nome:"Tempo fichas/artefatos", curva:{2:10,3:11,4:9,5:6,6:3,7:0}, doc:12, perm:6, pesoCusto:-1.0, pesoDoc:8,
               tags:{ficha:6,artefato:5,truque:6,compra:4,barato:4,grande:0} },
  caio:      { nome:"Aristocrata/Control greve", curva:{2:8,3:10,4:10,5:7,6:4,7:0}, doc:10, perm:5, pesoCusto:-0.4, pesoDoc:3,
               tags:{ficha:6,morte:6,sacrificio:5,protecao:5,greve:6,compra:3} },
  valentina: { nome:"Tempo/Burn/Combo", curva:{2:9,3:11,4:9,5:7,6:3,7:0}, doc:11, perm:5, pesoCusto:-1.6, pesoDoc:4,
               tags:{burn:6,truque:6,compra:5,artefato:4,evasivo:4,barato:4} }
};
function tagsCarta(c) {
  const t = new Set(), e = c.efeito || {}, kw = c.keywords || "";
  const custo = custoTotal(parseCusto(c.custo_v2, c.tempo));
  if (c.tipo_v2 === "Personagem" && custo <= 3) t.add("barato");
  if (c.tipo_v2 === "Personagem" && custo >= 5) t.add("grande");
  if (/Elevado|Ímpeto|Iniciativa|Cerco/.test(kw)) t.add("evasivo");
  if (["Relíquia","Instituição"].includes(c.tipo_v2)) { t.add("monumento"); t.add("artefato"); }
  const a = e.acao || "";
  if (a === "canalizar-extra" || a === "desvirar-fontes") t.add("rampa");
  if (a === "ficha" || a === "fichas") t.add("ficha");
  if (a.startsWith("sacrificar")) t.add("sacrificio");
  if (e.quando === "gatilho-morte") t.add("morte");
  if (/arquivo|reanimar/.test(a)) t.add("arquivo");
  if (["comprar","loot","pressagio","revelar-comprar","revelar-pressagio"].includes(a)) t.add("compra");
  if (a === "revelar-descartar") t.add("descarte");
  if (/dano|devolver-permanente|virar-congelar|virar-todos|exilar/.test(a)) t.add("remocao");
  if (a === "dano-qualquer" || a === "drenar") t.add("burn");
  if (["devolver-proprio-mao","desvirar-outro","virar-congelar-oponente","proteger"].includes(a) ||
      c.tipo_v2 === "Intervenção") t.add("truque");
  if (/proteger|marcador/.test(a) || /Baluarte|Sustento|Perene/.test(kw)) t.add("protecao");
  if (e.acao === "tron" || (e.condicao && e.condicao.tipo === "monumentos")) t.add("tron");
  if (a === "virar-todos-oponente") t.add("greve");
  if (e.acao === "desconto" || e.acao === "afinidade" ||
      e.quando === "gatilho-reliquia" || a === "buscar-reliquia") t.add("artefato");
  if (e.condicao && e.condicao.tipo === "monumentos") t.add("tron");
  return t;
}

let CARTAS = [], POR_NOME = {};
function definirCartas(cartas) {
  CARTAS = cartas || [];
  POR_NOME = Object.fromEntries(CARTAS.map(c => [c.nome, c]));
}
definirCartas(global.ACERVO_CARTAS_V2 || []);
const carta = nome => POR_NOME[nome];
const FACES = () => new Set(CARTAS.map(c => c.transforma_em).filter(Boolean));
const LINHAS_MITO = ["Caçadora de Lagoa Santa", "Alexandre, Príncipe da Macedônia",
  "Joana, a Camponesa", "Leonardo, o Inventor", "Operária da Fábrica"];
const MITOS = {
  luzia:{nome:"Luzia, Mãe das Origens",figura:"Caçadora de Lagoa Santa",tempo:"Pré-História",requisito:"Transformação única 3+◆◆: controle 3 ou mais Personagens."},
  alexandre:{nome:"Alexandre Magno, Lenda dos Dois Mundos",figura:"Alexandre, Príncipe da Macedônia",tempo:"Antiguidade",requisito:"Transformação única 3+◆◆: controle 3 ou mais Personagens."},
  joana:{nome:"Santa Joana, Voz das Chamas",figura:"Joana, a Camponesa",tempo:"Idade Média",requisito:"Transformação única 3+◆◆: controle uma Instituição."},
  leonardo:{nome:"Leonardo, Mente Universal",figura:"Leonardo, o Inventor",tempo:"Idade Moderna",requisito:"Transformação única 3+◆◆: controle uma Relíquia."},
  "voz-das-ruas":{nome:"Voz das Ruas, Mito Urbano",figura:"Operária da Fábrica",tempo:"Idade Contemporânea",requisito:"Transformação única 3+◆◆: controle 3 ou mais Personagens Trabalhadores."}
};

/* ---------- custos ---------- */
function parseCusto(txt, tempoCarta) {
  const c = { energia: 0, evid: {}, evidQualquer: 0 };
  if (!txt) return c;
  const m = String(txt).match(/(\d+)?\s*\+?\s*(◆*)/);
  if (m) {
    c.energia = m[1] ? +m[1] : 0;
    const n = (m[2] || "").length;
    if (n) {
      if (tempoCarta && tempoCarta !== "Neutra") c.evid[tempoCarta] = n;
      else c.evidQualquer = n;
    }
  }
  return c;
}
const custoTotal = c => c.energia + c.evidQualquer +
  Object.values(c.evid).reduce((a, b) => a + b, 0);
function custoCarta(jogador, cd) {
  const c = parseCusto(cd.custo_v2, cd.tempo);
  const hist = HISTORIADORES[jogador.historiador];
  let anacronismo = false;
  if (cd.tempo !== "Neutra" && !hist.tempos.includes(cd.tempo)) {
    anacronismo = true;
    c.energia += 3; c.evidQualquer += 1;
  }
  let desconto = 0;
  for (const perm of jogador.campo) {
    const e = carta(perm.nome).efeito;
    if (e && e.quando === "estatico" && e.acao === "desconto" &&
        e.tipos.includes(cd.tipo_v2) &&
        !(e.primeiroPorTurno && jogador.imprensaUsada))
      desconto += e.quantidade || 1;
    /* Afinidade (Moderna Combo/Tron): -1 por Relíquia/Instituição montada */
    if (e && e.quando === "estatico" && e.acao === "afinidade" &&
        e.tipos.includes(cd.tipo_v2))
      desconto += jogador.campo.filter(x => !ehCriatura(x)).length;
  }
  if ((cd.tipo_v2 === "Relíquia" || cd.tipo_v2 === "Instituição") && jogador.descontoReliquia)
    desconto += jogador.descontoReliquia;
  if ((cd.tipo_v2 === "Intervenção" || cd.tipo_v2 === "Episódio") && jogador.descontoDocumento)
    desconto += jogador.descontoDocumento;
  if (jogador.descontoProximaCriatura && cd.tipo_v2 === "Personagem")
    desconto += jogador.descontoProximaCriatura;
  c.energia = Math.max(0, c.energia - desconto);
  return { custo: c, anacronismo, desconto };
}
function podePagar(jogador, custo) {
  /* simula o pagamento exato: recicla Evidência (virada primeiro), depois
     Energia exige Fonte desvirada restante */
  const fontes = jogador.fontes.map(f => ({ tempo: f.tempo, virada: f.virada }));
  const reciclar = tempo => {
    const cand = fontes.filter(f => !tempo || f.tempo === tempo)
      .sort((a, b) => (b.virada ? 1 : 0) - (a.virada ? 1 : 0))[0];
    if (!cand) return false;
    fontes.splice(fontes.indexOf(cand), 1);
    return true;
  };
  for (const [tempo, n] of Object.entries(custo.evid))
    for (let i = 0; i < n; i++) if (!reciclar(tempo)) return false;
  for (let i = 0; i < custo.evidQualquer; i++) if (!reciclar(null)) return false;
  return fontes.filter(f => !f.virada).length >= custo.energia;
}
function pagar(G, jogador, custo, motivo) {
  if (!podePagar(jogador, custo)) return false;
  const reciclar = fonte => {
    jogador.fontes.splice(jogador.fontes.indexOf(fonte), 1);
    jogador.fontesDeck.push(fonte); /* fundo do deck de Fontes */
    fonte.virada = false;
    evento(G, "reciclar-fonte", { jogador: jogador.id, tempo: fonte.tempo, motivo });
  };
  for (const [tempo, n] of Object.entries(custo.evid))
    for (let i = 0; i < n; i++) {
      const cand = jogador.fontes.filter(f => f.tempo === tempo)
        .sort((a, b) => (b.virada ? 1 : 0) - (a.virada ? 1 : 0))[0];
      reciclar(cand);
    }
  for (let i = 0; i < custo.evidQualquer; i++) {
    const cand = [...jogador.fontes]
      .sort((a, b) => (b.virada ? 1 : 0) - (a.virada ? 1 : 0))[0];
    reciclar(cand);
  }
  for (let i = 0; i < custo.energia; i++) {
    const f = jogador.fontes.find(f => !f.virada);
    f.virada = true;
    evento(G, "virar-fonte", { jogador: jogador.id, tempo: f.tempo, motivo });
  }
  return true;
}

/* ---------- deck ---------- */
function montarDeck(chaveHist, mitoEscolhido) {
  const hist = HISTORIADORES[chaveHist];
  const faces = FACES();
  const pool = CARTAS.filter(c => !faces.has(c.nome));
  const proprio = c => hist.tempos.includes(c.tempo);
  const valor = c => custoTotal(parseCusto(c.custo_v2, c.tempo));
  /* 1 Mito transformável por deck: prefere linha de um Tempo do historiador */
  const mitos = LINHAS_MITO.map(carta).filter(Boolean)
    .sort((a, b) => (proprio(b) ? 1 : 0) - (proprio(a) ? 1 : 0));
  const pedido = MITOS[mitoEscolhido] ? MITOS[mitoEscolhido].figura : mitoEscolhido;
  /* sem escolha explícita, alterna entre os 2 Tempos do historiador pra
     rodar os 5 Mitos (escolha da UI sempre vence) */
  const idxHist = Object.keys(HISTORIADORES).indexOf(chaveHist);
  const tempoPadrao = hist.tempos[idxHist % 2];
  const mito = mitos.find(c => c.nome === pedido && proprio(c)) ||
    mitos.find(c => c.tempo === tempoPadrao) || mitos.find(proprio) || mitos[0];
  /* Seleção pelo arquétipo do historiador: curva, tetos de tipo e tags
     do plano (rampa/ficha/monumento/burn...) decidem o que entra e,
     principalmente, o que FICA DE FORA — é isso que separa Aggro de
     Control de Tron de Aristocrata com o mesmo pool singleton. */
  const arq = ARQUETIPOS[chaveHist] || { curva:{2:6,3:9,4:9,5:7,6:5,7:4}, doc:12, perm:6, tags:{} };
  const escolhidas = [], contagem = {}, tipos = {};
  const candidatas = pool.filter(c => !LINHAS_MITO.includes(c.nome) && (proprio(c) || c.tempo === "Neutra"));
  const pontos = c => {
    const faixa = Math.min(7, valor(c));
    let p = 0;
    for (const t of tagsCarta(c)) p += arq.tags[t] || 0;
    p += Math.max(-10, ((arq.curva[faixa] || 0) - (contagem[faixa] || 0)) * 3);
    p += (arq.pesoCusto || 0) * valor(c);
    if (["Intervenção","Episódio"].includes(c.tipo_v2)) {
      p += arq.pesoDoc || 0;
      if ((tipos.doc || 0) >= arq.doc) p -= 120;
    }
    if (["Relíquia","Instituição"].includes(c.tipo_v2) && (tipos.perm || 0) >= arq.perm) p -= 120;
    if (c.tempo === "Neutra") p -= 2;
    if (c.raridade === "rara") p += 1;
    return p;
  };
  while (escolhidas.length < 39 && candidatas.length) {
    candidatas.sort((a, b) => pontos(b) - pontos(a) || valor(a) - valor(b));
    const c = candidatas.shift();
    escolhidas.push(c);
    const faixa = Math.min(7, valor(c));
    contagem[faixa] = (contagem[faixa] || 0) + 1;
    if (["Intervenção","Episódio"].includes(c.tipo_v2)) tipos.doc = (tipos.doc || 0) + 1;
    if (["Relíquia","Instituição"].includes(c.tipo_v2)) tipos.perm = (tipos.perm || 0) + 1;
  }
  const deck = [mito, ...escolhidas].filter(Boolean).slice(0, 40).map(c => c.nome);
  if (deck.length !== 40 || new Set(deck).size !== 40)
    throw new Error("deck inválido " + chaveHist + ": " + deck.length);
  const fontes = [];
  const paresFontes = PARES_FONTES[chaveHist] ?? 6;
  for (let i = 0; i < paresFontes; i++) fontes.push(hist.tempos[0], hist.tempos[1]);
  for (let i = 0; i < (FONTES_EXTRA[chaveHist] ?? 0); i++) fontes.push(hist.tempos[0]);
  return { deck, fontes, mito: mito && mito.nome, arquetipo: arq.nome,
    anacronismos: deck.filter(n => { const c = carta(n);
      return c.tempo !== "Neutra" && !proprio(c); }).length };
}

/* ---------- estado ---------- */
let UID = 1;
function novoJogador(id, chaveHist, rng, mito) {
  const montado = montarDeck(chaveHist, mito); const { deck, fontes } = montado;
  const embaralhar = a => { for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return {
    id, historiador: chaveHist, mito: montado.mito, vida: VIDA_INICIAL[chaveHist] ?? 20,
    mao: [], deck: embaralhar(deck.map(nome => ({ uid: UID++, nome }))),
    arquivo: [], campo: [],
    fontes: [], fontesDeck: embaralhar(fontes.map(tempo => ({ uid: UID++, tempo, virada: false }))),
    habUsada: false, teseUsada: false, mulligans: 0,
    descontoReliquia: 0, descontoDocumento: 0, descontoProximaCriatura: 0,
    imprensaUsada: false, adaUsada: false, indestrutivelAte: -1
  };
}
function evento(G, tipo, dados) { if (G.hooks.aoEvento) G.hooks.aoEvento(tipo, dados || {}); }
function log(G, msg) { G.log.push(msg); evento(G, "log", { msg }); }
function mudou(G) { if (G.hooks.aoMudar) G.hooks.aoMudar(G); }
const oponente = (G, j) => G.jogadores[j.id === "voce" ? "ia" : "voce"];
const nomeJogador = j => HISTORIADORES[j.historiador].nome;

function keywordsBase(perm) {
  return (carta(perm.nome).keywords || "").split(",").map(s => s.trim()).filter(Boolean);
}
function keywordsDe(perm, G) {
  const kws = [...keywordsBase(perm), ...perm.keywordsTemp];
  if (G) {
    const dono = G.jogadores[perm.dono];
    for (const outro of dono.campo) {
      const e = carta(outro.nome).efeito;
      const concede = e && ((e.quando === "estatico" && e.acao === "concede-keyword") ||
        (e.estatico && e.estatico.acao === "concede-keyword"));
      if (!concede) continue;
      const g = e.quando === "estatico" ? e : e.estatico;
      if (g.escopo === "outros" && outro === perm) continue;
      if (g.exigeKeyword && !keywordsBase(perm).some(k => k.startsWith(g.exigeKeyword))) continue;
      if (!kws.includes(g.keyword)) kws.push(g.keyword);
    }
  }
  return kws;
}
const temKw = (perm, kw, G) => keywordsDe(perm, G).some(k => k.startsWith(kw));
function bonusEstatico(G, perm) {
  let p = 0, r = 0;
  const dono = G.jogadores[perm.dono];
  for (const outro of dono.campo) {
    const e = carta(outro.nome).efeito;
    if (!e || e.quando !== "estatico") continue;
    if (e.acao === "lord") {
      if (e.escopo === "outros" && outro === perm) continue;
      if (e.tempo && carta(perm.nome).tempo !== e.tempo) continue;
      if (e.subtipo && !(carta(perm.nome).subtipos || "").split(/\s+/).includes(e.subtipo)) continue;
      p += e.poder || 0; r += e.resistencia || 0;
    }
    if (e.acao === "assalto-atacantes" && perm.atacando) p += e.quantidade || 1;
    if (e.acao === "tron") {
      /* Tron de monumentos: com 3+ Relíquias/Instituições montadas, a
         cidade inteira cresce (o payoff de montar a máquina). */
      const monumentos = dono.campo.filter(x => !ehCriatura(x)).length;
      if (monumentos >= (e.minimo || 3)) { p += e.poder || 0; r += e.resistencia || 0; }
    }
  }
  return { p, r };
}
function poderDe(G, perm) {
  const assalto = keywordsDe(perm).find(k => k.startsWith("Assalto"));
  return (carta(perm.nome).poder || 0) + perm.tempP + bonusEstatico(G, perm).p +
    (perm.atacando && assalto ? +(assalto.split(" ")[1] || 1) : 0);
}
function resistenciaDe(G, perm) {
  return (carta(perm.nome).resistencia || 0) + perm.tempR + (perm.marcR || 0) + bonusEstatico(G, perm).r;
}
const ehCriatura = perm => carta(perm.nome).tipo_v2 === "Personagem";
const criaturas = j => j.campo.filter(ehCriatura);

function comprar(G, jogador, n) {
  for (let i = 0; i < n; i++) {
    if (!jogador.deck.length) { fimDeJogo(G, oponente(G, jogador), "deck-out"); return false; }
    const c = jogador.deck.pop();
    jogador.mao.push(c);
    evento(G, "comprar", { jogador: jogador.id, nome: c.nome });
  }
  return true;
}
function canalizar(G, jogador, n) {
  let feitas = 0;
  for (let i = 0; i < n && jogador.fontesDeck.length; i++) {
    const f = jogador.fontesDeck.pop();
    f.virada = false;
    jogador.fontes.push(f); feitas++;
    evento(G, "canalizar", { jogador: jogador.id, tempo: f.tempo,
      total: jogador.fontes.length });
  }
  if (feitas) log(G, `${nomeJogador(jogador)} canaliza ${feitas} Fonte(s) (${jogador.fontes.length} em jogo).`);
  return feitas;
}
function descartarPior(G, jogador) {
  if (!jogador.mao.length) return null;
  let idx = 0, maior = -1;
  jogador.mao.forEach((c, i) => {
    const v = custoTotal(parseCusto(carta(c.nome).custo_v2, carta(c.nome).tempo));
    if (v > maior) { maior = v; idx = i; }
  });
  const [c] = jogador.mao.splice(idx, 1);
  jogador.arquivo.push(c);
  evento(G, "descartar", { jogador: jogador.id, nome: c.nome });
  return c;
}
/* Dano marcado limpa no fim de TODO turno (como Magic), então "remover
   dano" é efeito morto fora da janela de resposta. Cura vira prevenção:
   escudo previne os próximos N de dano e dura até o fim do turno
   seguinte (protege no combate do oponente); marcador +0/+X é permanente;
   ganhar Memória é a cura do jogador. */
function proteger(G, perm, qtd) {
  perm.escudo = (perm.escudo || 0) + qtd;
  perm.escudoAte = G.turno + 1;
  evento(G, "proteger", { alvo: perm.uid, nome: perm.nome, quantidade: qtd, escudo: perm.escudo });
}
function marcador(G, perm, r) {
  perm.marcR = (perm.marcR || 0) + r;
  evento(G, "marcador", { alvo: perm.uid, nome: perm.nome, resistencia: r });
}
function ganharMemoria(G, jogador, qtd) {
  if (!qtd) return;
  jogador.vida += qtd;
  evento(G, "cura-jogador", { jogador: jogador.id, quantidade: qtd, vida: jogador.vida });
}
function destruir(G, perm, motivo) {
  const dono = G.jogadores[perm.dono];
  if (dono.indestrutivelAte >= G.turno && motivo === "dano") { perm.dano = resistenciaDe(G, perm) - 1; return false; }
  if (temKw(perm, "Perene", G) && motivo === "dano") { perm.dano = resistenciaDe(G, perm) - 1; return false; }
  dono.campo.splice(dono.campo.indexOf(perm), 1);
  if (!perm.ficha) dono.arquivo.push({ uid: perm.uid, nome: perm.nomeBase || perm.nome });
  evento(G, "destruida", { alvo: perm.uid, nome: perm.nome, dono: perm.dono, motivo, ficha: !!perm.ficha });
  log(G, `${perm.nome} vai pro Arquivo.`);
  /* Aristocrata: morte de Personagem teu dispara os pagadores em campo */
  if (ehCriatura(perm)) {
    const ep = carta(perm.nome).efeito;
    if (ep && ep.quando === "gatilho-morte-propria") {
      evento(G, "habilidade-carta", { jogador: dono.id, nome: perm.nome,
        modo: "gatilho", texto: carta(perm.nome).texto_v2 });
      executarEfeito(G, dono, carta(perm.nome), ep, { fonte: perm });
    }
    for (const outro of [...dono.campo]) {
      const e = carta(outro.nome).efeito;
      if (e && e.quando === "gatilho-morte" &&
          !(e.umaVezPorTurno && outro.morteTurno === G.turno)) {
        outro.morteTurno = G.turno;
        evento(G, "habilidade-carta", { jogador: dono.id, nome: outro.nome,
          modo: "gatilho", texto: carta(outro.nome).texto_v2 });
        executarEfeito(G, dono, carta(outro.nome), e, { fonte: outro });
      }
    }
  }
  return true;
}
function checarMortes(G) {
  for (const j of Object.values(G.jogadores))
    for (const perm of [...j.campo])
      if (ehCriatura(perm) && (perm.dano >= resistenciaDe(G, perm) || perm.letal))
        destruir(G, perm, "dano");
}
function causarDanoCriatura(G, perm, qtd, fontePerm) {
  if (qtd <= 0) return 0;
  let dano = qtd;
  if (perm.escudo > 0) {
    const prevenido = Math.min(perm.escudo, dano);
    perm.escudo -= prevenido; dano -= prevenido;
    evento(G, "prevenido", { alvo: perm.uid, nome: perm.nome, quantidade: prevenido, escudo: perm.escudo });
    if (dano <= 0) return 0;
  }
  if (temKw(perm, "Baluarte", G)) dano = Math.max(0, dano - 1);
  perm.dano += dano;
  if (fontePerm && temKw(fontePerm, "Letal", G) && dano > 0) perm.letal = true;
  if (fontePerm && temKw(fontePerm, "Sustento", G) && dano > 0) {
    const dono = G.jogadores[fontePerm.dono];
    dono.vida += dano;
    evento(G, "cura-jogador", { jogador: dono.id, quantidade: dano, vida: dono.vida });
  }
  evento(G, "dano", { alvo: perm.uid, nome: perm.nome, dono: perm.dono,
    quantidade: dano, fonte: fontePerm && fontePerm.uid, fonteNome: fontePerm && fontePerm.nome });
  return dano;
}
function causarDanoJogador(G, jogador, qtd, fontePerm) {
  if (qtd <= 0) return;
  jogador.vida -= qtd;
  if (fontePerm && temKw(fontePerm, "Sustento", G)) {
    const dono = G.jogadores[fontePerm.dono]; dono.vida += qtd;
  }
  evento(G, "dano-jogador", { jogador: jogador.id, quantidade: qtd,
    vida: jogador.vida, fonte: fontePerm && fontePerm.uid,
    fonteNome: fontePerm && fontePerm.nome });
  log(G, `${nomeJogador(jogador)} sofre ${qtd} de dano (vida ${jogador.vida}).`);
  if (jogador.vida <= 0) fimDeJogo(G, oponente(G, jogador), "nocaute");
}
function fimDeJogo(G, vencedor, motivo) {
  if (G.fim) return;
  G.fim = { vencedor: vencedor.id, motivo };
  G.fase = "fim-de-jogo";
  log(G, `🏆 ${nomeJogador(vencedor)} vence por ${motivo === "nocaute" ? "NOCAUTE" : motivo}!`);
  evento(G, "vitoria", { vencedor: vencedor.id, motivo });
  mudou(G);
}
function entrarEmCampo(G, jogador, nome, opts) {
  opts = opts || {};
  const perm = { uid: opts.uid || UID++, nome, nomeBase: opts.nomeBase || nome,
    dono: jogador.id, virada: !!opts.virada, dano: opts.dano || 0,
    letal: false, entrouTurno: G.turno, atacando: false,
    bloqueando: null, tempP: 0, tempR: 0, keywordsTemp: [], naoDesvira: false,
    transformacoes: 0, transformouTurno: -1, danoCombateJogadorTurno: -1 };
  /* regra da lenda: 1 cópia lendária com o mesmo nome por jogador */
  if (carta(nome).supertipo === "Lendário" &&
      jogador.campo.some(p => p.nome === nome)) {
    jogador.arquivo.push({ uid: perm.uid, nome: perm.nomeBase });
    evento(G, "lenda-duplicada", { jogador: jogador.id, nome });
    log(G, `${nome} já está em campo: a cópia vai pro Arquivo (regra da lenda).`);
    return perm;
  }
  jogador.campo.push(perm);
  evento(G, "entrar", { jogador: jogador.id, alvo: perm.uid, nome });
  if (!opts.semEfeito) efeitoEntrada(G, jogador, perm, opts.alvoUid);
  checarMortes(G);
  return perm;
}
function alvoLegal(G, jogador, perm, donoEsperado) {
  if (!perm) return false;
  if (donoEsperado && perm.dono !== donoEsperado) return false;
  /* Intocável: oponente não pode mirar */
  if (perm.dono !== jogador.id && temKw(perm, "Intocável", G)) return false;
  return true;
}
function alvoAuto(G, jogador, filtro) {
  const opp = oponente(G, jogador);
  const candidatos = [...criaturas(opp), ...criaturas(jogador)]
    .filter(p => alvoLegal(G, jogador, p) && (!filtro || filtro(p)));
  return candidatos.sort((a, b) => poderDe(G, b) - poderDe(G, a))[0] || null;
}
function acharPerm(G, uid) {
  for (const j of Object.values(G.jogadores)) {
    const p = j.campo.find(x => x.uid === uid);
    if (p) return p;
  }
  return null;
}
/* ---------- alvo pendente (trigger/spell que pede escolha) ----------
   Fonte única da verdade de QUEM pode ser alvo: a UI (mira), a IA e o
   motor leem a mesma especificação, então nenhum trigger cai mais no
   alvo automático silencioso. Efeito novo pode declarar o próprio
   alvo no dado: efeito.alvo = {lado, tipo, excluirFonte, apenasVirada,
   memoria}. lado: "proprio" | "oponente" | "qualquer";
   tipo: "Personagem" | "permanente". */
const ALVO_POR_ACAO = {
  "proteger":                { lado: "proprio",  tipo: "Personagem" },
  "marcador":                { lado: "proprio",  tipo: "Personagem" },
  "desvirar-outro":          { lado: "proprio",  tipo: "Personagem", excluirFonte: true, apenasVirada: true },
  "devolver-proprio-mao":    { lado: "proprio",  tipo: "Personagem" },
  "sacrificar-drenar":       { lado: "proprio",  tipo: "Personagem", excluirFonte: true },
  "sacrificar-comprar":      { lado: "proprio",  tipo: "Personagem", excluirFonte: true },
  "virar-congelar-oponente": { lado: "oponente", tipo: "Personagem" },
  "dano-oponente":           { lado: "oponente", tipo: "Personagem" },
  "dano-oponente-e-si":      { lado: "oponente", tipo: "Personagem" },
  "devolver-permanente-mao": { lado: "oponente", tipo: "permanente" },
  "dano-qualquer":           { lado: "qualquer", tipo: "Personagem", memoria: "oponente" },
};
function especificacaoAlvo(efeito) {
  if (!efeito) return null;
  const base = ALVO_POR_ACAO[efeito.acao] || null;
  if (!efeito.alvo) return base;
  /* dado pode declarar alvo: "proprio" (string) ou objeto completo */
  const declarado = typeof efeito.alvo === "string"
    ? { lado: efeito.alvo } : efeito.alvo;
  return { tipo: "Personagem", ...(base || {}), ...declarado };
}
function opcoesAlvo(G, jogador, efeito, fonte) {
  const spec = especificacaoAlvo(efeito);
  if (!spec) return [];
  const opp = oponente(G, jogador);
  const donos = spec.lado === "proprio" ? [jogador]
    : spec.lado === "oponente" ? [opp] : [opp, jogador];
  const opcoes = [];
  for (const dono of donos)
    for (const p of dono.campo) {
      if (spec.tipo === "Personagem" && !ehCriatura(p)) continue;
      if (spec.excluirFonte && fonte && p.uid === fonte.uid) continue;
      if (spec.apenasVirada && !p.virada) continue;
      if (!alvoLegal(G, jogador, p)) continue;
      opcoes.push(p.uid);
    }
  if (spec.memoria === "oponente") opcoes.push("memoria-" + opp.id);
  if (spec.memoria === "qualquer") opcoes.push("memoria-" + opp.id, "memoria-" + jogador.id);
  return opcoes;
}
/* Escolha da IA (e fallback fora da UI humana): mesma lista de opções,
   heurística por ação — nunca mira ilegal, nunca mira a própria fonte
   quando o texto diz "outro". */
function escolhaAutomaticaAlvo(G, jogador, efeito, fonte) {
  const opcoes = opcoesAlvo(G, jogador, efeito, fonte);
  if (!opcoes.length) return null;
  const opp = oponente(G, jogador), q = efeito.quantidade || 1;
  const perms = opcoes.filter(o => typeof o === "number")
    .map(uid => acharPerm(G, uid)).filter(Boolean);
  const forte = lista => [...lista].sort((a, b) => poderDe(G, b) - poderDe(G, a))[0];
  const custo = p => custoTotal(parseCusto(carta(p.nome).custo_v2, carta(p.nome).tempo));
  let escolhido = null;
  switch (efeito.acao) {
    case "dano-oponente": case "dano-oponente-e-si": case "dano-qualquer": {
      if (efeito.acao === "dano-qualquer" && opp.vida <= q &&
          opcoes.includes("memoria-" + opp.id)) return "memoria-" + opp.id;
      const mataveis = perms.filter(p => p.dono === opp.id &&
        resistenciaDe(G, p) - p.dano <= q);
      escolhido = forte(mataveis) || forte(perms.filter(p => p.dono === opp.id));
      if (!escolhido && opcoes.includes("memoria-" + opp.id))
        return "memoria-" + opp.id;
      break; }
    case "virar-congelar-oponente":
      escolhido = forte(perms.filter(p => !p.virada)) || forte(perms); break;
    case "devolver-permanente-mao":
      escolhido = [...perms].sort((a, b) => custo(b) - custo(a))[0]; break;
    case "devolver-proprio-mao":
      escolhido = [...perms].sort((a, b) => b.dano - a.dano)[0]; break;
    case "sacrificar-drenar": case "sacrificar-comprar":
      escolhido = [...perms].sort((a, b) => poderDe(G, a) - poderDe(G, b))[0]; break;
    default: /* proteger/marcador/desvirar-outro: o teu mais forte */
      escolhido = forte(perms);
  }
  return escolhido ? escolhido.uid : opcoes[0];
}
let PENDENTE_ID = 1;
function enfileirarPendente(G, jogador, cd, efeito, ctx, opcoes) {
  G.pendentes = G.pendentes || [];
  const pendente = {
    id: PENDENTE_ID++, tipo: "alvo", jogador: jogador.id,
    nome: cd.nome, texto: cd.texto_v2 || "", acao: efeito.acao,
    quando: efeito.quando || null,
    fonteUid: ctx.fonte ? ctx.fonte.uid : null,
    opcoes, rotulo: `Escolhe o alvo de ${cd.nome}`,
    /* guardados pra resolver depois; não vão pra UI além de opcoes */
    _efeito: efeito, _carta: cd, _fonte: ctx.fonte || null,
  };
  G.pendentes.push(pendente);
  G.pendente = G.pendentes[0];
  evento(G, "alvo-pendente", { jogador: jogador.id, nome: cd.nome,
    fonte: pendente.fonteUid, opcoes, texto: pendente.texto });
  log(G, `◎ ${cd.nome}: escolhe um alvo.`);
  return pendente;
}
/* ---------- escolhas de topo / busca (scry & search) ----------
   O jogador humano (hooks.escolhaManual, ligado pela UI) escolhe de
   verdade: o efeito pausa em G.escolhaPendente, as ações do jogo ficam
   bloqueadas e o restante do efeito continua só após resolverEscolha().
   IA e simulação (sem o hook) resolvem automaticamente na hora, com a
   mesma régua de antes — nenhum teste/simulação trava esperando clique. */
const escolhaManual = (G, jogador) =>
  !!(G.hooks && G.hooks.escolhaManual && jogador.id === "voce");
function adiarSePendente(G, fn) {
  if (!G.escolhaPendente && !(G.pendentes && G.pendentes.length)) return false;
  G.continuacoes.push(fn);
  return true;
}
function criarEscolha(G, dados) {
  dados.id = G.proximaEscolhaId++;
  G.escolhaPendente = dados;
  evento(G, "escolha-pendente", { id: dados.id, tipo: dados.tipo,
    jogador: dados.jogador, fonteNome: dados.fonteNome,
    cartas: (dados.cartas || dados.opcoes || []).map(c => c.nome) });
  log(G, `👁 ${dados.titulo}: escolhe antes de continuar.`);
  mudou(G);
  return true;
}
function embaralharGrimorio(G, jogador) {
  for (let i = jogador.deck.length - 1; i > 0; i--) {
    const k = Math.floor(G.rng() * (i + 1));
    [jogador.deck[i], jogador.deck[k]] = [jogador.deck[k], jogador.deck[i]];
  }
  evento(G, "embaralhar-grimorio", { jogador: jogador.id });
}
function pressagio(G, jogador, n, fonteNome) {
  if (adiarSePendente(G, () => pressagio(G, jogador, n, fonteNome))) return true;
  const topo = [];
  for (let i = 0; i < n && jogador.deck.length; i++) topo.push(jogador.deck.pop());
  evento(G, "pressagio", { jogador: jogador.id, fonteNome,
    cartas: topo.map(c => c.nome) });
  if (!topo.length) return false;
  if (escolhaManual(G, jogador)) {
    return criarEscolha(G, { tipo: "pressagio", jogador: jogador.id,
      fonteNome: fonteNome || "Presságio", permitirFundo: true,
      titulo: `Presságio ${topo.length}`,
      instrucao: "Olha o topo do teu grimório. Toca numa carta pra mandar pro fundo ou manter no topo; usa as setas pra ordenar o que fica.",
      cartas: topo });
  }
  /* IA/simulação: carta morta (custa mais que Fontes+2) vai pro fundo;
     as demais ficam no topo, mais barata primeiro */
  const valor = c => custoTotal(parseCusto(carta(c.nome).custo_v2, carta(c.nome).tempo));
  const limite = jogador.fontes.length + 2;
  const fundo = topo.filter(c => valor(c) > limite);
  const ficam = topo.filter(c => valor(c) <= limite).sort((a, b) => valor(b) - valor(a));
  jogador.deck.unshift(...fundo);
  jogador.deck.push(...ficam);
  return false;
}
function olharTopoOrdenar(G, jogador, n, fonteNome) {
  if (adiarSePendente(G, () => olharTopoOrdenar(G, jogador, n, fonteNome))) return true;
  const topo = jogador.deck.slice(-n).reverse(); /* [topo, próxima, ...] */
  evento(G, "olhar-topo", { jogador: jogador.id, fonteNome,
    cartas: topo.map(c => c.nome) });
  if (!topo.length || !escolhaManual(G, jogador)) return false;
  jogador.deck.splice(jogador.deck.length - topo.length, topo.length);
  return criarEscolha(G, { tipo: "pressagio", jogador: jogador.id,
    fonteNome: fonteNome || "Olhar o topo", permitirFundo: false,
    titulo: fonteNome || "Olhar o topo",
    instrucao: "Olha as cartas do topo e devolve na ordem que quiser: a primeira é a próxima que tu compras.",
    cartas: topo });
}
function escavarTopo(G, jogador, fonteNome) {
  if (adiarSePendente(G, () => escavarTopo(G, jogador, fonteNome))) return true;
  const topo = jogador.deck[jogador.deck.length - 1];
  evento(G, "olhar-topo", { jogador: jogador.id, fonteNome,
    nome: topo && topo.nome, cartas: topo ? [topo.nome] : [] });
  if (!topo) return false;
  if (escolhaManual(G, jogador)) {
    jogador.deck.pop();
    return criarEscolha(G, { tipo: "escavacao", jogador: jogador.id,
      fonteNome: fonteNome || "Escavação", titulo: fonteNome || "Escavação",
      instrucao: "Olha a carta do topo: deixa ela lá ou pega pra tua mão descartando outra carta.",
      cartas: [topo], mao: jogador.mao.map(c => ({ uid: c.uid, nome: c.nome })) });
  }
  jogador.mao.push(jogador.deck.pop());
  descartarPior(G, jogador);
  return false;
}
function buscarNoGrimorio(G, jogador, filtro, fonteNome, descricao) {
  if (adiarSePendente(G, () =>
    buscarNoGrimorio(G, jogador, filtro, fonteNome, descricao))) return true;
  const opcoes = jogador.deck.filter(c => filtro(carta(c.nome)));
  evento(G, "buscar", { jogador: jogador.id, fonteNome,
    opcoes: opcoes.map(c => c.nome) });
  if (escolhaManual(G, jogador)) {
    return criarEscolha(G, { tipo: "buscar", jogador: jogador.id,
      fonteNome: fonteNome || "Busca", titulo: fonteNome || "Buscar no grimório",
      instrucao: descricao || "Escolhe uma carta do teu grimório pra tua mão. Depois o grimório é embaralhado.",
      opcoes: opcoes.map(c => ({ uid: c.uid, nome: c.nome })) });
  }
  /* IA/simulação: pega a opção de maior custo (régua antiga) e embaralha */
  const valor = c => custoTotal(parseCusto(carta(c.nome).custo_v2, carta(c.nome).tempo));
  const escolhida = [...opcoes].sort((a, b) => valor(b) - valor(a))[0];
  if (escolhida) {
    jogador.deck.splice(jogador.deck.indexOf(escolhida), 1);
    jogador.mao.push(escolhida);
    evento(G, "buscar-resolvido", { jogador: jogador.id, nome: escolhida.nome });
  }
  embaralharGrimorio(G, jogador);
  return false;
}
function revelarMao(G, jogador, opp, fonteNome, continuar) {
  if (adiarSePendente(G, () => revelarMao(G, jogador, opp, fonteNome, continuar)))
    return true;
  evento(G, "revelar-mao", { jogador: opp.id, fonteNome,
    cartas: opp.mao.map(c => c.nome) });
  if (!escolhaManual(G, jogador)) { if (continuar) continuar(); return false; }
  return criarEscolha(G, { tipo: "revelar-mao", jogador: jogador.id,
    fonteNome: fonteNome || "Revelar mão",
    titulo: `${fonteNome || "Revelar"} — mão de ${nomeJogador(opp)}`,
    instrucao: opp.mao.length
      ? "Estas são as cartas na mão da oponente agora. Olha com calma e continua."
      : "A oponente está sem cartas na mão.",
    cartas: opp.mao.map(c => ({ uid: c.uid, nome: c.nome })),
    continuar });
}
/* Interpretador único: TODO efeito de carta vem de carta.efeito (dado).
   Ação desconhecida é erro de dado e aparece no QA, nunca silêncio. */
function executarEfeito(G, jogador, cd, efeito, ctx) {
  ctx = ctx || {};
  const opp = oponente(G, jogador);
  const fonte = ctx.fonte || null;
  /* Cancelamento explícito da escolha: o efeito inteiro não resolve
     (nem a parte sem alvo, ex.: Memória do escudo). */
  if (ctx.cancelado) {
    evento(G, "alvo-cancelado", { jogador: jogador.id, nome: cd.nome });
    log(G, `◎ ${cd.nome}: escolha de alvo cancelada, efeito não resolve.`);
    return;
  }
  /* Efeito com alvo: sem escolha válida, NUNCA resolve sozinho na UI
     humana — vira alvo pendente (a carta já entrou, então ela mesma
     é opção quando o texto permite). IA e simulação (sem o hook
     alvoPendente) escolhem pela heurística na hora. */
  /* Já há escolha/alvo pendente do humano: este efeito espera na fila
     de continuações pra resolver na ordem, sem sobrepor miras. */
  if (jogador.id === "voce" && !ctx.resolvendoPendente &&
      ((G.pendentes && G.pendentes.length) || G.escolhaPendente)) {
    G.continuacoes.push(() => executarEfeito(G, jogador, cd, efeito, ctx));
    return;
  }
  if (efeito.condicao && efeito.condicao.tipo === "monumentos" &&
      jogador.campo.filter(x => !ehCriatura(x)).length < (efeito.condicao.minimo || 3)) {
    log(G, `⚙ ${cd.nome}: Tron não montado, payoff não dispara.`);
    return;
  }
  const spec = especificacaoAlvo(efeito);
  if (spec && !ctx.resolvendoPendente) {
    const opcoes = opcoesAlvo(G, jogador, efeito, fonte);
    if (opcoes.length && !opcoes.includes(ctx.alvoUid)) {
      if (jogador.id === "voce" && (G.hooks.alvoPendente || G.hooks.escolhaManual)) {
        enfileirarPendente(G, jogador, cd, efeito, ctx, opcoes);
        return;
      }
      ctx = { ...ctx, alvoUid: escolhaAutomaticaAlvo(G, jogador, efeito, fonte) };
    }
  }
  const alvo = typeof ctx.alvoUid === "number" ? acharPerm(G, ctx.alvoUid) : null;
  const q = efeito.quantidade || 1;
  const alvoOponente = () => alvoLegal(G, jogador, alvo, opp.id) ? alvo :
    alvoAuto(G, jogador, p => p.dono === opp.id);
  const alvoProprio = () => alvoLegal(G, jogador, alvo, jogador.id) ? alvo :
    criaturas(jogador).sort((a, b) => poderDe(G, b) - poderDe(G, a))[0];
  switch (efeito.acao) {
    case "pressagio": pressagio(G, jogador, q, cd.nome); break;
    case "proteger": { const t = alvoProprio();
      if (t) { proteger(G, t, q); if (efeito.tempR) t.tempR += efeito.tempR; if (efeito.tempP) t.tempP += efeito.tempP; }
      ganharMemoria(G, jogador, efeito.memoria || 0); break; }
    case "marcador": { const t = alvoProprio();
      if (t) marcador(G, t, efeito.resistencia || 1);
      ganharMemoria(G, jogador, efeito.memoria || 0); break; }
    case "proteger-todos":
      for (const p of criaturas(jogador)) { proteger(G, p, q); if (efeito.tempR) p.tempR += efeito.tempR; }
      ganharMemoria(G, jogador, efeito.memoria || 0); break;
    case "loot": comprar(G, jogador, efeito.comprar || 1);
      for (let i = 0; i < (efeito.descartar || 0); i++) descartarPior(G, jogador); break;
    case "comprar": comprar(G, jogador, q); break;
    case "revelar-mao": case "revelar-comprar": case "revelar-descartar":
    case "revelar-pressagio": {
      /* humano vê a mão revelada e confirma; só então o resto resolve */
      revelarMao(G, jogador, opp, cd.nome, () => {
        if (efeito.acao === "revelar-comprar") comprar(G, jogador, q);
        if (efeito.acao === "revelar-descartar") descartarPior(G, opp);
        if (efeito.acao === "revelar-pressagio") pressagio(G, jogador, q, cd.nome);
      });
      break; }
    case "desvirar-outro": {
      const t = alvo && alvo.dono === jogador.id && alvo.virada && alvo !== fonte ? alvo :
        criaturas(jogador).filter(p => p.virada && p !== fonte)
          .sort((a, b) => poderDe(G, b) - poderDe(G, a))[0];
      if (t) { t.virada = false; evento(G, "desvirar", { alvo: t.uid, nome: t.nome }); } break; }
    case "virar-congelar-oponente": {
      const t = alvoOponente();
      if (t) { t.virada = true; t.naoDesvira = true;
        evento(G, "virar-criatura", { alvo: t.uid, nome: t.nome }); } break; }
    case "virar-todos-oponente":
      for (const p of criaturas(opp)) { p.virada = true; p.naoDesvira = true;
        evento(G, "virar-criatura", { alvo: p.uid, nome: p.nome }); } break;
    case "dano-oponente": { const t = alvoOponente();
      if (t) causarDanoCriatura(G, t, q, fonte); break; }
    case "dano-oponente-e-si": { const t = alvoOponente();
      if (t) causarDanoCriatura(G, t, q, fonte);
      if (fonte) causarDanoCriatura(G, fonte, q, null); break; }
    case "dano-qualquer": {
      if (ctx.alvoUid === "memoria-" + opp.id) { causarDanoJogador(G, opp, q, fonte); break; }
      if (ctx.alvoUid === "memoria-" + jogador.id) { causarDanoJogador(G, jogador, q, fonte); break; }
      /* "qualquer alvo": Personagem dos dois lados (respeitando
         Intocável) ou a Memória da oponente. */
      const t = alvo && alvoLegal(G, jogador, alvo) && ehCriatura(alvo) ? alvo :
        alvoAuto(G, jogador, p => p.dono === opp.id &&
          resistenciaDe(G, p) - p.dano <= q);
      if (t) causarDanoCriatura(G, t, q, fonte);
      else causarDanoJogador(G, opp, q, fonte);
      break; }
    case "dano-todos-oponente":
      for (const p of [...criaturas(opp)]) causarDanoCriatura(G, p, q, fonte); break;
    case "buscar-reliquia": case "buscar": case "buscar-carta":
    case "buscar-personagem": case "buscar-tipo": {
      const tipos = efeito.tipos || (efeito.tipo ? [efeito.tipo] :
        efeito.acao === "buscar-reliquia" ? ["Relíquia"] :
        efeito.acao === "buscar-personagem" ? ["Personagem"] : null);
      const custoMax = efeito.custoMax ?? efeito.custo_max ?? null;
      buscarNoGrimorio(G, jogador, c =>
        (!tipos || tipos.includes(c.tipo_v2)) &&
        (custoMax == null ||
          custoTotal(parseCusto(c.custo_v2, c.tempo)) <= custoMax) &&
        (!efeito.tempo || c.tempo === efeito.tempo) &&
        (!efeito.subtipo || (c.subtipos || "").split(/\s+/).includes(efeito.subtipo)),
        cd.nome,
        `Busca ${tipos ? tipos.join(" ou ") : "uma carta"}` +
        `${custoMax != null ? ` com custo total ${custoMax} ou menos` : ""} no teu grimório e põe na tua mão. Depois o grimório é embaralhado.`);
      break; }
    case "devolver-arquivo-mao": {
      const tipos = efeito.tipos || [efeito.tipo];
      const idx = jogador.arquivo.map((c, i) => [c, i])
        .filter(([c]) => carta(c.nome) && tipos.includes(carta(c.nome).tipo_v2)).pop();
      if (idx) jogador.mao.push(jogador.arquivo.splice(idx[1], 1)[0]);
      break; }
    case "devolver-permanente-mao": {
      const t = alvoLegal(G, jogador, alvo, opp.id) ? alvo :
        [...opp.campo].filter(p => alvoLegal(G, jogador, p))
          .sort((a, b) => custoTotal(parseCusto(carta(b.nome).custo_v2, carta(b.nome).tempo)) -
            custoTotal(parseCusto(carta(a.nome).custo_v2, carta(a.nome).tempo)))[0];
      if (t) { opp.campo.splice(opp.campo.indexOf(t), 1);
        opp.mao.push({ uid: t.uid, nome: t.nomeBase || t.nome });
        evento(G, "devolver-mao", { alvo: t.uid, nome: t.nome, dono: opp.id }); }
      break; }
    case "devolver-proprio-mao": {
      const t = alvoLegal(G, jogador, alvo, jogador.id) ? alvo :
        criaturas(jogador).sort((a, b) => b.dano - a.dano)[0];
      if (t) { jogador.campo.splice(jogador.campo.indexOf(t), 1);
        jogador.mao.push({ uid: t.uid, nome: t.nomeBase || t.nome });
        evento(G, "devolver-mao", { alvo: t.uid, nome: t.nome, dono: jogador.id }); }
      break; }
    case "exilar-arquivo-comprar": {
      const c = opp.arquivo.pop();
      if (c) evento(G, "exilar", { jogador: opp.id, nome: c.nome });
      comprar(G, jogador, q); break; }
    case "reanimar-arquivo": {
      let feitos = 0;
      for (let i = jogador.arquivo.length - 1; i >= 0 && feitos < q; i--) {
        const c = jogador.arquivo[i];
        if (carta(c.nome) && carta(c.nome).tipo_v2 === "Personagem") {
          jogador.arquivo.splice(i, 1);
          entrarEmCampo(G, jogador, c.nome, { uid: c.uid });
          feitos++;
        }
      } break; }
    case "canalizar-extra": canalizar(G, jogador, q); break;
    case "desvirar-fontes": {
      let n = 0;
      for (const f of jogador.fontes) if (f.virada && n < q) { f.virada = false; n++; }
      evento(G, "desvirar-fontes", { jogador: jogador.id, quantidade: n }); break; }
    case "ficha": case "fichas": {
      /* Ficha usa o corpo/arte de um Personagem pequeno do Tempo (sem
         disparar o efeito dele) e some ao morrer, sem ir pro Arquivo. */
      for (let i = 0; i < q; i++) {
        const f = entrarEmCampo(G, jogador, efeito.fichaNome, { semEfeito: true });
        f.ficha = true;
        evento(G, "ficha", { jogador: jogador.id, alvo: f.uid, nome: f.nome });
      }
      ganharMemoria(G, jogador, efeito.memoria || 0); break; }
    case "sacrificar-drenar": case "sacrificar-comprar": {
      const candidatas = criaturas(jogador).filter(p => p !== fonte);
      const vitima = candidatas.find(p => p.uid === ctx.alvoUid) ||
        candidatas.sort((a, b) => poderDe(G, a) - poderDe(G, b))[0];
      if (vitima) {
        evento(G, "sacrificio", { alvo: vitima.uid, nome: vitima.nome });
        destruir(G, vitima, "sacrificio");
        if (efeito.acao === "sacrificar-drenar") {
          causarDanoJogador(G, opp, q, null); ganharMemoria(G, jogador, q);
        } else comprar(G, jogador, q);
      } break; }
    case "drenar":
      causarDanoJogador(G, opp, q, null); ganharMemoria(G, jogador, q); break;
    case "dano-todos":
      for (const p of [...criaturas(jogador), ...criaturas(opp)])
        causarDanoCriatura(G, p, q, fonte); break;
    case "buff-time":
      for (const p of criaturas(jogador)) { p.tempP += efeito.poder || 0;
        p.tempR += efeito.resistencia || 0; } break;
    default:
      throw new Error("efeito não implementado: " + cd.nome + " / " + efeito.acao);
  }
  checarMortes(G);
}
function efeitoEntrada(G, jogador, perm, alvoUid) {
  const cd = carta(perm.nome), e = cd.efeito;
  if (e && e.etbFichas) executarEfeito(G, jogador, cd,
    { quando: "entrada", acao: "ficha", quantidade: e.etbFichas, fichaNome: e.fichaNome },
    { fonte: perm });
  if (!e || e.quando !== "entrada") return;
  evento(G, "habilidade-carta", { jogador: jogador.id, nome: perm.nome,
    modo: e.quando === "entrada" ? "entrada" : "passiva", texto: cd.texto_v2 });
  if (e.quando === "entrada") executarEfeito(G, jogador, cd, e, { fonte: perm, alvoUid });
}
function efeitoDocumento(G, jogador, cd, alvoUid) {
  evento(G, "habilidade-carta", { jogador: jogador.id, nome: cd.nome,
    modo: cd.tipo_v2 === "Intervenção" ? "intervencao" : "episodio", texto: cd.texto_v2 });
  if (cd.efeito) executarEfeito(G, jogador, cd, cd.efeito, { alvoUid });
}

/* ---------- criação / fluxo ---------- */
function criarJogo(minhaChave, hooks) {
  hooks = hooks || {};
  if (hooks.cartas) definirCartas(hooks.cartas);
  if (!HISTORIADORES[minhaChave]) minhaChave = "mira";
  let seed = hooks.seed != null ? hooks.seed : Math.floor(Math.random() * 1e9);
  const rng = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const chaves = Object.keys(HISTORIADORES).filter(c => c !== minhaChave);
  const outra = HISTORIADORES[hooks.oponente] && hooks.oponente !== minhaChave
    ? hooks.oponente : chaves[Math.floor(rng() * chaves.length)];
  const G = {
    hooks, rng, turno: 0, fase: "mulligan", atual: null, primeiro: null,
    prioridade: null, atacantes: [], bloqueios: {}, combateExtra: false,
    escolhaPendente: null, continuacoes: [], proximaEscolhaId: 1,
    pendentes: [], pendente: null, retomarAposPendente: null,
    log: [], fim: null,
    jogadores: { voce: novoJogador("voce", minhaChave, rng, hooks.mito),
                 ia: novoJogador("ia", outra, rng, hooks.mitoOponente) }
  };
  for (const j of Object.values(G.jogadores)) comprar(G, j, 4); /* mão inicial de 4 (Riftbound) */
  G.primeiro = rng() < 0.5 ? "voce" : "ia";
  log(G, `${nomeJogador(G.jogadores[G.primeiro])} começa. Vida 20, deck singleton de 40, historiador no Gabinete.`);

  const atual = () => G.jogadores[G.atual];
  const defensor = () => oponente(G, atual());

  function iniciarTurno() {
    G.turno++;
    const j = atual();
    for (const p of Object.values(G.jogadores)) {
      p.habUsada = false; p.teseUsada = false;
      p.imprensaUsada = false; p.adaUsada = false;
    }
    j.descontoReliquia = 0; j.descontoDocumento = 0; j.descontoProximaCriatura = 0;
    for (const perm of j.campo) {
      if (perm.naoDesvira) { perm.naoDesvira = false; }
      else perm.virada = false;
    }
    for (const f of j.fontes) f.virada = false;
    G.fase = "principal"; G.atacantes = []; G.bloqueios = {}; G.prioridade = null;
    evento(G, "turno", { jogador: j.id, turno: G.turno });
    log(G, `— Turno ${G.turno}: ${nomeJogador(j)} (vida ${j.vida}) —`);
    /* Riftbound 1v1: compra 1 em TODO turno, inclusive o primeiro de
       quem começa; a compensação é de Fonte — quem começa canaliza só
       1 no turno 1 (quem vai em segundo canaliza 2 no seu primeiro,
       ou seja, +1 Fonte relativa, igual ao Riftbound). */
    canalizar(G, j, G.turno === 1 ? 1 : 2);
    comprar(G, j, 1);
    mudou(G);
  }
  function limparFimDeTurno() {
    for (const j of Object.values(G.jogadores)) {
      for (const perm of j.campo) {
        perm.dano = 0; perm.letal = false; perm.tempP = 0; perm.tempR = 0;
        if (perm.escudoAte !== undefined && G.turno >= perm.escudoAte) perm.escudo = 0;
        perm.keywordsTemp = []; perm.atacando = false; perm.bloqueando = null;
      }
      while (j.mao.length > 7) descartarPior(G, j);
    }
    G.atacantes = []; G.bloqueios = {};
  }

  /* IA também faz mulligan de Londres (mão de 4): mão sem jogada cedo
     (nenhuma carta de custo total <=3 ou nenhum Personagem <=5) é
     embaralhada e comprada de novo, 1x; ao manter, a carta mais cara
     vai pro fundo. Mão boa fica com as 4. */
  function mulliganIA() {
    const ia = G.jogadores.ia;
    const custo = nome => custoTotal(parseCusto(carta(nome).custo_v2, carta(nome).tempo));
    const boa = mao => mao.some(c => custo(c.nome) <= 3) &&
      mao.some(c => carta(c.nome).tipo_v2 === "Personagem" && custo(c.nome) <= 5);
    if (boa(ia.mao)) return;
    ia.mulligans++;
    ia.deck.push(...ia.mao); ia.mao = [];
    for (let i = ia.deck.length - 1; i > 0; i--) {
      const k = Math.floor(rng() * (i + 1)); [ia.deck[i], ia.deck[k]] = [ia.deck[k], ia.deck[i]];
    }
    comprar(G, ia, 4);
    const pior = ia.mao.reduce((a, c, i) => custo(c.nome) > custo(ia.mao[a].nome) ? i : a, 0);
    const [fundo] = ia.mao.splice(pior, 1);
    ia.deck.unshift(fundo);
    log(G, `${nomeJogador(ia)} fez mulligan de Londres e ficou com ${ia.mao.length} cartas.`);
  }

  const jogo = {
    estado: G, HISTORIADORES, TEMPOS, MITOS,
    cartaDe: nome => carta(nome),
    poderDe: perm => poderDe(G, perm),
    resistenciaDe: perm => resistenciaDe(G, perm),
    keywordsDe: perm => keywordsDe(perm, G), custoDe: (jogador, nome) => custoCarta(jogador, carta(nome)),
    podePagar: (jogador, custo) => podePagar(jogador, custo),

    /* Mulligan de Londres com mão de 4: cada mulligan embaralha a mão e
       compra 4 de novo; ao manter, o jogador escolhe exatamente
       `mulligans` cartas para o fundo do grimório (índices da mão).
       Teto de 3 mulligans para sempre sobrar ao menos 1 carta. */
    manterMao(descartar) {
      if (G.fase !== "mulligan") return false;
      const j = G.jogadores.voce;
      const idx = [...new Set(descartar || [])];
      if (idx.length !== j.mulligans ||
          idx.some(i => !Number.isInteger(i) || i < 0 || i >= j.mao.length))
        return false;
      const fundo = idx.map(i => j.mao[i]);
      j.mao = j.mao.filter((_, i) => !idx.includes(i));
      j.deck.unshift(...fundo); /* topo é o fim do array (pop) */
      if (fundo.length)
        log(G, `Mulligan de Londres: ${fundo.length} carta(s) no fundo do grimório, mão de ${j.mao.length}.`);
      mulliganIA();
      G.atual = G.primeiro;
      iniciarTurno();
      return true;
    },
    mulligan() {
      if (G.fase !== "mulligan") return false;
      const j = G.jogadores.voce;
      if (j.mulligans >= 3) return false;
      j.mulligans++;
      j.deck.push(...j.mao); j.mao = [];
      for (let i = j.deck.length - 1; i > 0; i--) {
        const k = Math.floor(rng() * (i + 1)); [j.deck[i], j.deck[k]] = [j.deck[k], j.deck[i]];
      }
      comprar(G, j, 4);
      mudou(G); return true;
    },

    /* Resolve a escolha de topo/busca/revelar do jogador humano e só
       então roda o restante do efeito que estava pausado. Resposta
       inválida é recusada sem mexer no estado. */
    resolverEscolha(resposta) {
      const esc = G.escolhaPendente;
      if (!esc || !resposta || resposta.id !== esc.id) return false;
      const jogador = G.jogadores[esc.jogador];
      if (esc.tipo === "pressagio") {
        const topo = resposta.topo || [], fundo = resposta.fundo || [];
        const uids = esc.cartas.map(c => c.uid);
        const todos = [...topo, ...fundo];
        if (todos.length !== uids.length ||
            new Set(todos).size !== todos.length ||
            todos.some(uid => !uids.includes(uid)) ||
            (!esc.permitirFundo && fundo.length)) return false;
        const porUid = Object.fromEntries(esc.cartas.map(c => [c.uid, c]));
        jogador.deck.unshift(...fundo.map(uid => porUid[uid]));
        jogador.deck.push(...[...topo].reverse().map(uid => porUid[uid]));
        evento(G, "pressagio-resolvido", { jogador: jogador.id,
          topo: topo.map(uid => porUid[uid].nome),
          fundo: fundo.map(uid => porUid[uid].nome) });
        log(G, `👁 ${esc.fonteNome}: ${topo.length} no topo` +
          `${fundo.length ? `, ${fundo.length} no fundo` : ""}.`);
      } else if (esc.tipo === "escavacao") {
        const cartaTopo = esc.cartas[0];
        if (resposta.acao === "topo") {
          jogador.deck.push(cartaTopo);
          log(G, `👁 ${esc.fonteNome}: ${cartaTopo.nome} fica no topo.`);
        } else if (resposta.acao === "mao") {
          const idx = jogador.mao.findIndex(c => c.uid === resposta.descartarUid);
          if (idx < 0) return false;
          const [descartada] = jogador.mao.splice(idx, 1);
          jogador.arquivo.push(descartada);
          evento(G, "descartar", { jogador: jogador.id, nome: descartada.nome });
          jogador.mao.push(cartaTopo);
          evento(G, "comprar", { jogador: jogador.id, nome: cartaTopo.nome });
          log(G, `👁 ${esc.fonteNome}: pega ${cartaTopo.nome} e descarta ${descartada.nome}.`);
        } else return false;
        evento(G, "olhar-topo-resolvido", { jogador: jogador.id,
          nome: cartaTopo.nome, acao: resposta.acao });
      } else if (esc.tipo === "buscar") {
        let escolhida = null;
        if (resposta.uid != null) {
          if (!esc.opcoes.some(c => c.uid === resposta.uid)) return false;
          const idx = jogador.deck.findIndex(c => c.uid === resposta.uid);
          if (idx < 0) return false;
          escolhida = jogador.deck.splice(idx, 1)[0];
          jogador.mao.push(escolhida);
        }
        evento(G, "buscar-resolvido", { jogador: jogador.id,
          nome: escolhida && escolhida.nome });
        log(G, escolhida
          ? `🔎 ${esc.fonteNome}: busca ${escolhida.nome} pra mão e embaralha o grimório.`
          : `🔎 ${esc.fonteNome}: não busca nada e embaralha o grimório.`);
        embaralharGrimorio(G, jogador);
      } else if (esc.tipo === "revelar-mao") {
        evento(G, "revelar-mao-resolvido", { jogador: jogador.id });
      } else return false;
      const continuar = esc.continuar;
      G.escolhaPendente = null;
      evento(G, "escolha-resolvida", { id: esc.id, tipo: esc.tipo,
        jogador: esc.jogador });
      if (continuar) continuar();
      while (!G.escolhaPendente && !(G.pendentes && G.pendentes.length) &&
             G.continuacoes.length)
        G.continuacoes.shift()();
      if (G.retomarAposPendente === "declarar-atacantes" &&
          !G.escolhaPendente && !(G.pendentes && G.pendentes.length) &&
          !G.continuacoes.length && !G.fim) {
        G.retomarAposPendente = null;
        if (!G.atacantes.length) {
          G.fase = "principal2"; G.combateExtra = false;
          evento(G, "fase", { fase: G.fase, jogador: atual().id });
        } else {
          G.fase = "bloqueadores"; G.bloqueios = {};
          log(G, `⚔ ${nomeJogador(atual())} ataca com ${G.atacantes.length} criatura(s)!`);
          evento(G, "fase", { fase: G.fase, jogador: defensor().id });
        }
      }
      checarMortes(G);
      mudou(G);
      return true;
    },

    /* Alvo pendente: mesma especificação/opções que a UI usa na mira
       e que a IA usa pra escolher. resolverPendente(uid) resolve no
       alvo clicado; resolverPendente(null) cancela o efeito. Uid fora
       das opções é recusado sem mexer no estado. */
    especificacaoAlvo: efeito => especificacaoAlvo(efeito),
    opcoesAlvo: (jogadorId, efeito, fonteUid) =>
      opcoesAlvo(G, G.jogadores[jogadorId], efeito,
        fonteUid != null ? acharPerm(G, fonteUid) : null),
    escolhaAutomaticaAlvo: (jogadorId, efeito, fonteUid) =>
      escolhaAutomaticaAlvo(G, G.jogadores[jogadorId], efeito,
        fonteUid != null ? acharPerm(G, fonteUid) : null),
    resolverPendente(alvoUid) {
      const pendente = G.pendentes && G.pendentes[0];
      if (!pendente) return false;
      if (alvoUid !== null && !pendente.opcoes.includes(alvoUid)) return false;
      const jogador = G.jogadores[pendente.jogador];
      /* alvo saiu de campo/mudou de legalidade entre a mira e o clique:
         o efeito falha (fizzle) em vez de travar a partida */
      const aindaLegal = alvoUid === null ||
        opcoesAlvo(G, jogador, pendente._efeito, pendente._fonte).includes(alvoUid);
      G.pendentes.shift();
      G.pendente = G.pendentes[0] || null;
      evento(G, "alvo-resolvido", { jogador: pendente.jogador,
        nome: pendente.nome, alvo: alvoUid, cancelado: alvoUid === null || !aindaLegal });
      executarEfeito(G, jogador, pendente._carta, pendente._efeito, {
        fonte: pendente._fonte, alvoUid,
        cancelado: alvoUid === null || !aindaLegal, resolvendoPendente: true });
      while (!G.escolhaPendente && !(G.pendentes && G.pendentes.length) &&
             G.continuacoes.length)
        G.continuacoes.shift()();
      G.pendente = (G.pendentes && G.pendentes[0]) || null;
      if (G.retomarAposPendente === "declarar-atacantes" &&
          !G.pendente && !G.escolhaPendente && !G.continuacoes.length && !G.fim) {
        G.retomarAposPendente = null;
        if (!G.atacantes.length) {
          G.fase = "principal2"; G.combateExtra = false;
          evento(G, "fase", { fase: G.fase, jogador: atual().id });
        } else {
          G.fase = "bloqueadores"; G.bloqueios = {};
          log(G, `⚔ ${nomeJogador(atual())} ataca com ${G.atacantes.length} criatura(s)!`);
          evento(G, "fase", { fase: G.fase, jogador: defensor().id });
        }
      }
      checarMortes(G); mudou(G);
      return true;
    },

    podeJogar(jogador, idx) {
      const inst = jogador.mao[idx];
      if (!inst || G.fim || G.escolhaPendente ||
          (G.pendentes && G.pendentes.length)) return false;
      const cd = carta(inst.nome);
      const { custo } = custoCarta(jogador, cd);
      if (!podePagar(jogador, custo)) return false;
      if (cd.tipo_v2 === "Intervenção")
        return (G.fase === "resposta" && G.prioridade === jogador.id) ||
               (jogador === atual() && ["principal", "principal2"].includes(G.fase));
      return jogador === atual() && ["principal", "principal2"].includes(G.fase);
    },
    jogarCarta(idx, jogadorId, alvoUid) {
      const jogador = G.jogadores[jogadorId || G.atual];
      if (!jogo.podeJogar(jogador, idx)) return false;
      const inst = jogador.mao[idx], cd = carta(inst.nome);
      const { custo, anacronismo } = custoCarta(jogador, cd);
      if (!pagar(G, jogador, custo, cd.nome)) return false;
      jogador.mao.splice(idx, 1);
      if (jogador.descontoProximaCriatura && cd.tipo_v2 === "Personagem")
        jogador.descontoProximaCriatura = 0;
      if (jogador.descontoReliquia && ["Relíquia", "Instituição"].includes(cd.tipo_v2))
        jogador.descontoReliquia = 0;
      if (jogador.descontoDocumento && ["Intervenção", "Episódio"].includes(cd.tipo_v2))
        jogador.descontoDocumento = 0;
      if (["Intervenção", "Episódio"].includes(cd.tipo_v2) &&
          jogador.campo.some(p => { const e = carta(p.nome).efeito;
            return e && e.acao === "desconto" && e.primeiroPorTurno; }))
        jogador.imprensaUsada = true;
      evento(G, "jogar", { jogador: jogador.id, nome: cd.nome, tipo: cd.tipo_v2,
        tempo: cd.tempo, anacronismo });
      log(G, `${nomeJogador(jogador)} joga ${cd.nome}${anacronismo ? " (Anacronismo!)" : ""}.`);
      if (["Personagem", "Relíquia", "Instituição"].includes(cd.tipo_v2)) {
        entrarEmCampo(G, jogador, cd.nome, { uid: inst.uid, alvoUid });
      } else {
        efeitoDocumento(G, jogador, cd, alvoUid);
      }
      /* Se o efeito pausou numa escolha (Presságio/busca/revelar), o
         documento só vai pro Arquivo e os gatilhos só disparam depois
         que o jogador escolher — nada resolve por baixo do modal. */
      const depois = () => {
        if (!["Personagem", "Relíquia", "Instituição"].includes(cd.tipo_v2) &&
            !jogador.arquivo.some(c => c.uid === inst.uid))
          jogador.arquivo.push(inst);
        const perms = [...jogador.campo];
        const processar = i => {
          if (adiarSePendente(G, () => processar(i))) return;
          if (i >= perms.length) { mudou(G); return; }
          const perm = perms[i], e = carta(perm.nome).efeito;
          if (e && e.quando === "gatilho-documento" &&
              ["Intervenção", "Episódio"].includes(cd.tipo_v2) &&
              !(e.umaVezPorTurno && jogador.adaUsada)) {
            if (e.umaVezPorTurno) jogador.adaUsada = true;
            evento(G, "habilidade-carta", { jogador: jogador.id, nome: perm.nome,
              modo: "gatilho", texto: carta(perm.nome).texto_v2 });
            executarEfeito(G, jogador, carta(perm.nome), e, { fonte: perm });
          }
          if (!G.escolhaPendente && e && e.quando === "gatilho-reliquia" &&
              cd.tipo_v2 === "Relíquia") {
            evento(G, "habilidade-carta", { jogador: jogador.id, nome: perm.nome,
              modo: "gatilho", texto: carta(perm.nome).texto_v2 });
            executarEfeito(G, jogador, carta(perm.nome), e, { fonte: perm, alvoUid });
          } else if (G.escolhaPendente && e &&
              e.quando === "gatilho-reliquia" && cd.tipo_v2 === "Relíquia") {
            /* gatilho de Relíquia espera a escolha atual terminar */
            G.continuacoes.push(() => {
              evento(G, "habilidade-carta", { jogador: jogador.id, nome: perm.nome,
                modo: "gatilho", texto: carta(perm.nome).texto_v2 });
              executarEfeito(G, jogador, carta(perm.nome), e, { fonte: perm, alvoUid });
            });
          }
          processar(i + 1);
        };
        processar(0);
      };
      if (!adiarSePendente(G, depois)) depois();
      mudou(G); return true;
    },

    custoHabilidade(jogador) {
      return { energia: CUSTO_HAB_ENERGIA[jogador.historiador] ?? CUSTO_HAB.energia,
        evid: {}, evidQualquer: 0 };
    },
    custoTese(jogador) {
      const t = HISTORIADORES[jogador.historiador].tempos;
      return { energia: CUSTO_TESE_ENERGIA[jogador.historiador] ?? 3,
        evid: { [t[0]]: 1, [t[1]]: 1 }, evidQualquer: 0 };
    },
    podeAtivar(jogador, tipo) {
      if (G.fim || G.escolhaPendente || (G.pendentes && G.pendentes.length)) return false;
      const naJanela = (jogador === atual() && ["principal", "principal2"].includes(G.fase)) ||
        (G.fase === "resposta" && G.prioridade === jogador.id);
      if (!naJanela) return false;
      if (tipo === "habilidade")
        return !jogador.habUsada && podePagar(jogador, jogo.custoHabilidade(jogador)) &&
          (!DESCARTA_HAB[jogador.historiador] || jogador.mao.length > 0);
      return !jogador.teseUsada && podePagar(jogador, jogo.custoTese(jogador));
    },
    ativarHabilidade(jogadorId, alvoUid) {
      const jogador = G.jogadores[jogadorId || G.atual];
      if (!jogo.podeAtivar(jogador, "habilidade")) return false;
      pagar(G, jogador, jogo.custoHabilidade(jogador), "habilidade");
      if (DESCARTA_HAB[jogador.historiador]) descartarPior(G, jogador);
      jogador.habUsada = true;
      const hist = HISTORIADORES[jogador.historiador];
      evento(G, "habilidade", { jogador: jogador.id, historiador: hist.nome, texto: hist.habilidade });
      log(G, `✦ ${hist.nome}: ${hist.habilidade.split("—")[0].trim()}`);
      const alvo = alvoUid ? acharPerm(G, alvoUid) : null;
      switch (jogador.historiador) {
        case "mira": escavarTopo(G, jogador, "Escavação"); break;
        case "bento": {
          const t = alvo && alvo.dono === jogador.id ? alvo :
            criaturas(jogador).sort((a, b) => poderDe(G, b) - poderDe(G, a))[0];
          if (t) proteger(G, t, 3);
          for (const p of criaturas(jogador)) if (p !== t) proteger(G, p, 1);
          break; }
        case "cora": {
          const elegivel = p => true;
          const t = alvo && alvo.dono === jogador.id && elegivel(alvo) ? alvo :
            criaturas(jogador).filter(p => p.virada && elegivel(p))
              .sort((a, b) => poderDe(G, b) - poderDe(G, a))[0];
          if (t) { t.virada = false;
            evento(G, "desvirar", { alvo: t.uid, nome: t.nome }); }
          break; }
        case "ravi": comprar(G, jogador, 2); break;
        case "helena": jogador.descontoReliquia = 2; break;
        case "tomas": olharTopoOrdenar(G, jogador, 3, "Catálogo"); break;
        case "zara": {
          const t = alvo && alvo.dono === jogador.id ? alvo :
            criaturas(jogador).sort((a, b) => poderDe(G, b) - poderDe(G, a))[0];
          if (t) { t.tempP += 1;
            evento(G, "buff", { alvo: t.uid, nome: t.nome, poder: 1, resistencia: 0 }); }
          break; }
        case "ines": jogador.descontoDocumento = 3; break;
        case "caio": {
          const t = alvo && alvo.dono === jogador.id ? alvo :
            criaturas(jogador).sort((a, b) => poderDe(G, b) - poderDe(G, a))[0];
          if (t) { marcador(G, t, 1); proteger(G, t, 2); }
          break; }
        case "valentina": {
          let n = 0;
          for (const f of jogador.fontes) if (f.virada && n < 2) { f.virada = false; n++; }
          evento(G, "desvirar-fontes", { jogador: jogador.id, quantidade: n });
          break; }
      }
      mudou(G); return true;
    },
    ativarTese(jogadorId, alvoUid) {
      const jogador = G.jogadores[jogadorId || G.atual];
      if (!jogo.podeAtivar(jogador, "tese")) return false;
      pagar(G, jogador, jogo.custoTese(jogador), "tese");
      jogador.teseUsada = true;
      const hist = HISTORIADORES[jogador.historiador];
      evento(G, "tese", { jogador: jogador.id, historiador: hist.nome, texto: hist.tese });
      log(G, `🔴 TESE de ${hist.nome}: ${hist.tese.split("—")[0].trim()}`);
      const reanimar = (max, virada = true) => {
        let feitos = 0;
        for (let i = jogador.arquivo.length - 1; i >= 0 && feitos < max; i--) {
          const c = jogador.arquivo[i];
          if (carta(c.nome) && carta(c.nome).tipo_v2 === "Personagem") {
            jogador.arquivo.splice(i, 1);
            entrarEmCampo(G, jogador, c.nome, { uid: c.uid, virada,
              dano: max > 1 ? 1 : 0 });
            feitos++;
          }
        }
      };
      switch (jogador.historiador) {
        case "mira": reanimar(1, false); break;
        case "bento":
          jogador.indestrutivelAte = G.turno;
          comprar(G, jogador, 1); canalizar(G, jogador, 1); break;
        case "cora":
          buscarNoGrimorio(G, jogador, c => c.tipo_v2 === "Personagem" &&
            custoTotal(parseCusto(c.custo_v2, c.tempo)) <= 6,
            "Terra à Vista",
            "Busca um Personagem com custo total 6 ou menos no teu grimório e põe na tua mão. Depois o grimório é embaralhado.");
          canalizar(G, jogador, 1);
          break;
        case "ravi": reanimar(2, true); break;
        case "helena": comprar(G, jogador, 1); ganharMemoria(G, jogador, 3); for (const p of criaturas(jogador)) { p.tempR += 3; proteger(G, p, 2); } break;
        case "tomas": comprar(G, jogador, 3); canalizar(G, jogador, 2); break;
        case "zara":
          for (const p of criaturas(jogador)) if (p.atacando) p.virada = false;
          G.combateExtra = true; break;
        case "ines": canalizar(G, jogador, 2); comprar(G, jogador, 1); break;
        case "caio": {
          comprar(G, jogador, 1);
          for (const p of criaturas(jogador)) { p.tempR += 2; proteger(G, p, 2); }
          const t = alvoUid ? acharPerm(G, alvoUid) :
            criaturas(jogador).find(p => p.virada);
          if (t && t.dono === jogador.id) { t.virada = false;
            evento(G, "desvirar", { alvo: t.uid, nome: t.nome }); }
          break; }
        case "valentina": comprar(G, jogador, 3); canalizar(G, jogador, 2); break;
      }
      checarMortes(G); mudou(G); return true;
    },

    /* Transformação ÚNICA Figura->Mito (sem Consagrado intermediário):
       custo 3+◆◆ + requisito temático, 1x na partida por carta, nunca
       no turno em que entrou, só na fase principal. Sacrifício é custo
       adicional. A face Mito não tem transforma_em: não transforma de novo. */
    infoTransformacao(perm) {
      const cd = carta(perm.nome);
      if (!cd.transforma_em || !cd.transformacao) return null;
      return { para: cd.transforma_em,
        custo: parseCusto(cd.transformacao.custo, cd.tempo),
        custoTexto: cd.transformacao.custo,
        requisito: cd.transformacao.requisito };
    },
    requisitoAtendido(jogador, perm) {
      const info = jogo.infoTransformacao(perm);
      if (!info) return false;
      const req = info.requisito, q = req.quantidade || 1;
      switch (req.tipo) {
        case "sacrificar_personagem":
          return criaturas(jogador).filter(p => p !== perm).length >= q;
        case "sacrificar_instituicao":
        case "controlar_instituicao":
          return jogador.campo.filter(p =>
            carta(p.nome).tipo_v2 === "Instituição").length >= q;
        case "controlar_reliquia":
          return jogador.campo.filter(p =>
            carta(p.nome).tipo_v2 === "Relíquia").length >= q;
        case "controlar_personagens_min":
          return criaturas(jogador).length >= q;
        case "controlar_trabalhadores_min":
          return criaturas(jogador).filter(p =>
            (carta(p.nome).subtipos || "").includes("Trabalhador")).length >= q;
        case "controlar_nao_personagens_min":
          return jogador.campo.filter(p => !ehCriatura(p)).length >= q;
        case "arquivo_personagens_min":
          return jogador.arquivo.filter(c => carta(c.nome) &&
            carta(c.nome).tipo_v2 === "Personagem").length >= q;
        case "dano_combate_jogador_neste_turno":
          return perm.danoCombateJogadorTurno === G.turno;
        default: return false;
      }
    },
    podeTransformar(jogador, perm) {
      const info = jogo.infoTransformacao(perm);
      if (!info || G.fim || G.escolhaPendente || (G.pendentes && G.pendentes.length)) return false;
      if (!(jogador === atual() && ["principal", "principal2"].includes(G.fase))) return false;
      if (perm.entrouTurno >= G.turno) return false;
      if (perm.transformacoes >= 1) return false; /* 1x na partida */
      if (perm.transformouTurno === G.turno) return false;
      if (!podePagar(jogador, info.custo)) return false;
      return jogo.requisitoAtendido(jogador, perm);
    },
    transformar(uid, jogadorId, sacrificioUid) {
      const jogador = G.jogadores[jogadorId || G.atual];
      const perm = jogador.campo.find(p => p.uid === uid);
      if (!perm || !jogo.podeTransformar(jogador, perm)) return false;
      const info = jogo.infoTransformacao(perm);
      if (!pagar(G, jogador, info.custo, "transformacao")) return false;
      const req = info.requisito;
      if (req.tipo === "sacrificar_personagem" || req.tipo === "sacrificar_instituicao") {
        const tipo = req.tipo === "sacrificar_personagem" ? "Personagem" : "Instituição";
        const candidatas = jogador.campo.filter(p => p !== perm &&
          carta(p.nome).tipo_v2 === tipo);
        const vitima = candidatas.find(p => p.uid === sacrificioUid) ||
          candidatas.sort((a, b) =>
            custoTotal(parseCusto(carta(a.nome).custo_v2, carta(a.nome).tempo)) -
            custoTotal(parseCusto(carta(b.nome).custo_v2, carta(b.nome).tempo)))[0];
        if (!vitima) return false;
        evento(G, "sacrificio", { alvo: vitima.uid, nome: vitima.nome });
        destruir(G, vitima, "sacrificio");
      }
      const de = perm.nome;
      perm.nome = info.para; perm.transformacoes++;
      perm.transformouTurno = G.turno;
      evento(G, "transformar", { jogador: jogador.id, alvo: perm.uid, de, para: perm.nome,
        fullArt: true, unica: true });
      log(G, `§ ${de} se transforma em ${perm.nome}!`);
      const cd = carta(perm.nome);
      if (cd.efeito && cd.efeito.transformacaoFichas)
        executarEfeito(G, jogador, cd, { quando: "transformacao", acao: "ficha",
          quantidade: cd.efeito.transformacaoFichas, fichaNome: cd.efeito.fichaNome },
          { fonte: perm });
      if (cd.efeito && cd.efeito.quando === "transformacao") {
        evento(G, "habilidade-carta", { jogador: jogador.id, nome: perm.nome,
          modo: "transformacao", texto: cd.texto_v2 });
        executarEfeito(G, jogador, cd, cd.efeito, { fonte: perm });
      }
      const depoisTransformacao = () => {
        const outros = [...jogador.campo];
        const processar = i => {
          if (adiarSePendente(G, () => processar(i))) return;
          if (i >= outros.length) { checarMortes(G); mudou(G); return; }
          const outro = outros[i], e = carta(outro.nome).efeito;
          if (e && e.quando === "gatilho-transformacao") {
            evento(G, "habilidade-carta", { jogador: jogador.id, nome: outro.nome,
              modo: "gatilho", texto: carta(outro.nome).texto_v2 });
            executarEfeito(G, jogador, carta(outro.nome), e, { fonte: outro });
          }
          processar(i + 1);
        };
        processar(0);
      };
      if (!adiarSePendente(G, depoisTransformacao)) depoisTransformacao();
      mudou(G); return true;
    },

    /* ---------- combate ---------- */
    podeAtacar(perm) {
      return ehCriatura(perm) && !perm.virada &&
        (perm.entrouTurno < G.turno || temKw(perm, "Ímpeto", G));
    },
    declararAtacantes(uids) {
      if (G.escolhaPendente || (G.pendentes && G.pendentes.length)) return false;
      if (G.fase !== "principal" && !(G.fase === "principal2" && G.combateExtra)) return false;
      const jogador = atual();
      G.atacantes = [];
      for (const uid of uids || []) {
        const perm = jogador.campo.find(p => p.uid === uid);
        if (!perm || !jogo.podeAtacar(perm)) continue;
        perm.atacando = true;
        if (!temKw(perm, "Guarda", G)) perm.virada = true;
        G.atacantes.push(uid);
        evento(G, "atacar", { jogador: jogador.id, atacante: uid, nome: perm.nome,
          alvo: defensor().id, poder: poderDe(G, perm) });
      }
      for (const uid of [...G.atacantes]) {
        const perm = acharPerm(G, uid);
        if (!perm) continue;
        const e = carta(perm.nome).efeito;
        if (e && e.quando === "gatilho-ataque") {
          evento(G, "habilidade-carta", { jogador: jogador.id, nome: perm.nome,
            modo: "gatilho", texto: carta(perm.nome).texto_v2 });
          executarEfeito(G, jogador, carta(perm.nome), e, { fonte: perm });
        }
      }
      if (G.fim) { mudou(G); return true; }
      /* Trigger de ataque com alvo (ex.: Mosqueteiro) pausa a declaração:
         bloqueadores só depois que o humano escolher/cancelar. */
      if ((G.pendentes && G.pendentes.length) || G.escolhaPendente ||
          G.continuacoes.length) {
        G.retomarAposPendente = "declarar-atacantes";
        mudou(G); return true;
      }
      if (!G.atacantes.length) {
        G.fase = G.fase === "principal" ? "principal2" : "principal2";
        G.combateExtra = false;
        evento(G, "fase", { fase: G.fase, jogador: jogador.id });
        mudou(G); return true;
      }
      G.fase = "bloqueadores"; G.bloqueios = {};
      log(G, `⚔ ${nomeJogador(jogador)} ataca com ${G.atacantes.length} criatura(s)!`);
      evento(G, "fase", { fase: G.fase, jogador: defensor().id });
      mudou(G); return true;
    },
    bloqueadoresLegais(atacanteUid) {
      const atk = acharPerm(G, atacanteUid);
      if (!atk) return [];
      return criaturas(defensor()).filter(p => !p.virada && !p.bloqueando &&
        (!temKw(atk, "Elevado", G) || temKw(p, "Elevado", G) || temKw(p, "Alcance", G)));
    },
    declararBloqueadores(mapa) {
      if (G.escolhaPendente || (G.pendentes && G.pendentes.length)) return false;
      if (G.fase !== "bloqueadores") return false;
      const usados = new Set();
      G.bloqueios = {};
      for (const [atkUid, blkUids] of Object.entries(mapa || {})) {
        const atk = acharPerm(G, +atkUid);
        if (!atk || !G.atacantes.includes(+atkUid)) continue;
        const legais = (blkUids || []).filter(uid => {
          const p = acharPerm(G, uid);
          return p && !usados.has(uid) &&
            jogo.bloqueadoresLegais(+atkUid).some(x => x.uid === uid);
        });
        if (temKw(atk, "Cerco", G) && legais.length === 1) continue;
        G.bloqueios[atkUid] = legais;
        for (const uid of legais) {
          usados.add(uid);
          const p = acharPerm(G, uid);
          p.bloqueando = +atkUid;
          evento(G, "bloquear", { jogador: defensor().id, bloqueador: uid,
            nome: p.nome, atacante: +atkUid, atacanteNome: atk.nome });
        }
      }
      G.fase = "resposta"; G.prioridade = defensor().id;
      evento(G, "fase", { fase: "resposta", jogador: G.prioridade });
      mudou(G); return true;
    },
    passarPrioridade() {
      if (G.escolhaPendente || (G.pendentes && G.pendentes.length)) return false;
      if (G.fase !== "resposta") return false;
      if (G.prioridade === defensor().id) {
        G.prioridade = atual().id;
        evento(G, "fase", { fase: "resposta", jogador: G.prioridade });
        mudou(G); return true;
      }
      resolverCombate();
      return true;
    },
    avancarFase() {
      if (G.fim || G.escolhaPendente) return false;
      if (G.fase === "principal") return jogo.declararAtacantes([]);
      if (G.fase === "principal2" && G.combateExtra) return jogo.declararAtacantes([]);
      if (G.fase === "principal2") return jogo.encerrarTurno();
      return false;
    },
    /* Outlet de sacrifício (Aristocrats): habilidade ativada de permanente,
       grátis e repetível, na fase principal ou na janela de resposta.
       Humano sem alvo abre a mira (pendente); IA resolve no fodder menor. */
    ativarCarta(uid, jogadorId, alvoUid) {
      const jogador = G.jogadores[jogadorId || G.atual];
      const perm = jogador.campo.find(p => p.uid === uid);
      if (!perm || G.fim || G.escolhaPendente || (G.pendentes && G.pendentes.length))
        return false;
      const cd = carta(perm.nome), e = cd.efeito;
      if (!e || e.quando !== "ativada") return false;
      const naJanela = (jogador === atual() && ["principal", "principal2"].includes(G.fase)) ||
        (G.fase === "resposta" && G.prioridade === jogador.id);
      if (!naJanela) return false;
      const opcoes = opcoesAlvo(G, jogador, e, perm);
      if (!opcoes.length) return false;
      evento(G, "habilidade-carta", { jogador: jogador.id, nome: perm.nome,
        modo: "ativada", texto: cd.texto_v2 });
      if (alvoUid == null && escolhaManual(G, jogador)) {
        enfileirarPendente(G, jogador, cd, e, { fonte: perm }, opcoes);
        mudou(G); return true;
      }
      const alvo = alvoUid != null && opcoes.includes(alvoUid) ? alvoUid
        : escolhaAutomaticaAlvo(G, jogador, e, perm);
      executarEfeito(G, jogador, cd, e, { fonte: perm, alvoUid: alvo });
      mudou(G); return true;
    },
    encerrarTurno() {
      if (G.escolhaPendente || (G.pendentes && G.pendentes.length)) return false;
      if (!["principal", "principal2"].includes(G.fase)) return false;
      limparFimDeTurno();
      G.atual = defensor().id;
      G.combateExtra = false;
      iniciarTurno();
      return true;
    },
    acoesLegais(jogadorId) {
      const jogador = G.jogadores[jogadorId];
      return {
        cartasJogaveis: jogador.mao.map((c, i) => i).filter(i => jogo.podeJogar(jogador, i)),
        atacantes: !G.escolhaPendente && jogador === atual() && G.fase === "principal"
          ? criaturas(jogador).filter(p => jogo.podeAtacar(p)).map(p => p.uid) : [],
        habilidade: jogo.podeAtivar(jogador, "habilidade"),
        tese: jogo.podeAtivar(jogador, "tese"),
        transformar: criaturas(jogador).filter(p => jogo.podeTransformar(jogador, p))
          .map(p => p.uid),
        outlets: jogador.campo.filter(p => {
          const e = carta(p.nome).efeito;
          return e && e.quando === "ativada" &&
            opcoesAlvo(G, jogador, e, p).length > 0;
        }).map(p => p.uid)
      };
    }
  };

  function resolverCombate() {
    const jogador = atual(), def = defensor();
    G.fase = "dano-combate"; G.prioridade = null;
    evento(G, "fase", { fase: "dano-combate", jogador: jogador.id });
    const passo = iniciativa => {
      const danos = []; /* [alvoPerm|null, qtd, fontePerm] */
      for (const atkUid of G.atacantes) {
        const atk = acharPerm(G, atkUid);
        if (!atk) continue;
        const temIniciativa = temKw(atk, "Iniciativa", G);
        if (iniciativa !== temIniciativa) continue;
        let poder = poderDe(G, atk);
        const blks = (G.bloqueios[atkUid] || []).map(uid => acharPerm(G, uid)).filter(Boolean);
        if (!blks.length) {
          danos.push([null, poder, atk]);
        } else {
          for (const blk of blks) {
            if (poder <= 0) break;
            const letal = Math.max(0, resistenciaDe(G, blk) - blk.dano);
            const qtd = Math.min(poder, Math.max(letal, 1));
            danos.push([blk, qtd, atk]); poder -= qtd;
          }
          if (poder > 0 && temKw(atk, "Avanço", G)) danos.push([null, poder, atk]);
        }
      }
      for (const [atkUid, blkUids] of Object.entries(G.bloqueios)) {
        const atk = acharPerm(G, +atkUid);
        if (!atk) continue;
        for (const uid of blkUids) {
          const blk = acharPerm(G, uid);
          if (!blk) continue;
          if (iniciativa !== temKw(blk, "Iniciativa", G)) continue;
          danos.push([atk, poderDe(G, blk), blk]);
        }
      }
      for (const [alvo, qtd, fonte] of danos) {
        if (alvo) causarDanoCriatura(G, alvo, qtd, fonte);
        else { if (fonte && qtd > 0) fonte.danoCombateJogadorTurno = G.turno;
          causarDanoJogador(G, def, qtd, fonte); }
        if (G.fim) return;
      }
      checarMortes(G);
    };
    passo(true);
    if (!G.fim) passo(false);
    for (const uid of G.atacantes) {
      const p = acharPerm(G, uid);
      if (p) p.atacando = false;
    }
    for (const p of criaturas(def)) if (p.bloqueando) p.bloqueando = null;
    G.atacantes = []; G.bloqueios = {};
    if (!G.fim) {
      G.fase = "principal2";
      evento(G, "fase", { fase: "principal2", jogador: jogador.id });
    }
    mudou(G);
  }

  return jogo;
}

const api = { criarJogo, HISTORIADORES, TEMPOS, MITOS, ARQUETIPOS, tagsCarta, montarDeck, definirCartas,
  parseCusto, LINHAS_MITO };
global.AcervoMotorV2 = api;
if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
