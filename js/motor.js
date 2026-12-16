/* Acervo — motor de regras (Agente 3).
   Sem acesso ao DOM. Expõe window.AcervoMotor no navegador e
   module.exports no Node (QA). Regras extraídas do protótipo jogar.html
   já testado: Fontes, Marco/Feito, evolução com limite, Virada de Era,
   efeitos de entrada e Documentos, historiadores e vitória.
   Dados: window.ACERVO_CARTAS (js/dados.js) ou globalThis.ACERVO_CARTAS. */
(function (global) {
"use strict";

const TEMPOS = {
  "Pré-História":       { cor: "#c07a2a", simbolo: "✋" },
  "Antiguidade":        { cor: "#b8862b", simbolo: "🏛" },
  "Idade Média":        { cor: "#6d4a8a", simbolo: "🛡" },
  "Idade Moderna":      { cor: "#274b73", simbolo: "🧭" },
  "Idade Contemporânea":{ cor: "#a33327", simbolo: "⚙" },
  "Neutra":             { cor: "#6b6257", simbolo: "§" }
};
const HISTORIADORES = {
  mira: { nome:"Mira Talha", epiteto:"a Cronista da Pedra", tempos:["Pré-História","Antiguidade"], coluna:"copias_mira",
    habilidade:"Escavação — vire Mira: olhe o topo do deck; se for personagem, pode pegar e descartar outra carta.",
    tese:"Primeira Inscrição — devolve um personagem do descarte pro banco, sem dano.",
    resumo:"Corpos grandes, cura e segunda chance. Linha de evolução: Alexandre." },
  bento: { nome:"Bento Fagulha", epiteto:"o Guardião da Fogueira", tempos:["Pré-História","Idade Média"],
    habilidade:"Fogueira Acesa — vire Bento: cure 3 de dano do teu ativo e 2 de cada personagem do teu banco.", // buff 15/12/2026: 42,3% pós-ajuste
    tese:"A Noite Longa — neste turno, teu ativo não pode ser nocauteado; fica com 1 de vida. Compre 1 carta e canalize 1 Fonte.",
    resumo:"O deck que não morre: vida alta, cura e proteção medieval. Linha: Joana." },
  cora: { nome:"Cora Ventania", epiteto:"a Cartógrafa das Origens", tempos:["Pré-História","Idade Moderna"],
    habilidade:"Rota Antiga — vire Cora: troque teu ativo por um do banco sem pagar a troca.",
    tese:"Terra à Vista — busque um personagem no teu deck, coloque na mão e descarte 2 cartas.",
    resumo:"Mobilidade: troca de ativo pra registrar Marco com quem sobreviveu." },
  ravi: { nome:"Ravi Cinzas", epiteto:"o Arqueólogo do Amanhã", tempos:["Pré-História","Idade Contemporânea"],
    habilidade:"Camada por Camada — vire Ravi: descarte 1 carta e compre 2.",
    tese:"Extinção Reversa — devolve até 2 personagens do descarte pro banco, com 1 de dano cada.",
    resumo:"Descarte como recurso. Linha de evolução: a Operária." },
  helena: { nome:"Helena Muralha", epiteto:"a Arquiteta dos Reinos", tempos:["Antiguidade","Idade Média"],
    habilidade:"Fundação — vire Helena: tua próxima Relíquia neste turno custa 1 Energia a menos.",
    tese:"Cidade Eterna — cure todo o dano dos teus personagens.",
    resumo:"Construir e segurar: Relíquias e ativo-fortaleza. Linha: Alexandre ou Joana." },
  tomas: { nome:"Tomás Horizonte", epiteto:"o Navegador de Bibliotecas", tempos:["Antiguidade","Idade Moderna"],
    habilidade:"Catálogo — vire Tomás: olhe as 2 cartas do topo do deck e devolva na ordem que quiser.",
    tese:"A Biblioteca Perdida — compre 2 cartas e descarte 1.",
    resumo:"Controle de mão: sempre com a carta certa. Linha: Alexandre." },
  zara: { nome:"Zara Coluna", epiteto:"a Voz das Ruínas", tempos:["Antiguidade","Idade Contemporânea"],
    habilidade:"Discurso — teu ativo causa +1 de dano. Vire Zara: vire Zara: teu ativo causa +3 de dano no próximo ataque.",
    tese:"Monumento Vivo — compre 2 cartas e teu ativo pode atacar uma segunda vez neste turno.",
    resumo:"Agressão com plateia: bate forte, registra Marco, repete." },
  ines: { nome:"Inês Travessia", epiteto:"a Cronista das Caravelas", tempos:["Idade Média","Idade Moderna"],
    habilidade:"Diário de Bordo — vire Inês: teu próximo Documento neste turno custa 1 Energia a menos.",
    tese:"Novo Mundo — canalize 1 Fonte extra, desvirada.",
    resumo:"Aceleração: chega nas cartas caras um turno antes. Linha: Joana." },
  caio: { nome:"Caio Vitral", epiteto:"o Restaurador de Catedrais", tempos:["Idade Média","Idade Contemporânea"],
    habilidade:"Restauração — teus personagens têm +2 de Vida. Vire Caio: vire Caio: remova 4 de dano de um personagem teu.",
    tese:"Luz Refeita — compre 1 carta, cure todo o dano dos teus personagens e desvire teu ativo pra atacar de novo.",
    resumo:"Manutenção: o banco nunca está machucado. Linha: Joana ou Operária." },
  valentina: { nome:"Valentina Maré-Alta", epiteto:"a Senhora das Marés Longas", tempos:["Idade Moderna","Idade Contemporânea"], coluna:"copias_valentina",
    habilidade:"Maré Longa — vire Valentina e descarte 1 carta: desvire 1 Fonte tua.", // nerf forte 15/12/2026: 60,4% pós-ajuste; custo de descarte
    tese:"Um Século em um Dia — compre 2 cartas e canalize 1 Fonte extra.", // nerf 15/12/2026: 59,2% em 10.800 partidas IA×IA (BALANCEAMENTO-historiadores.md); canalizar 2→1
    resumo:"Recurso, compra e mobilidade. Linha de evolução: a Operária." }
};
const EVOLUI_DE = {
  "Alexandre, o Conquistador": "Alexandre, Príncipe da Macedônia",
  "Alexandre Magno, Lenda dos Dois Mundos": "Alexandre, o Conquistador",
  "Líder Sindical": "Operária da Fábrica",
  "Voz das Ruas, Mito Urbano": "Líder Sindical",
  "Joana, a Guerreira de Orléans": "Joana, a Camponesa",
  "Santa Joana, Voz das Chamas": "Joana, a Guerreira de Orléans"
};
/* Pool mínimo da Idade Média (js/dados-extra.js espelha pra UI/arte).
   Efeitos só dos tipos que o motor já suporta: entrada cura/compra/dano/
   revelar mão, Documento dano/cura/compra, Relíquia buff de vida. */
const POOL_MEDIEVAL = [
  {nome:"Joana, a Camponesa",tempo:"Idade Média",tipo:"Personagem",estagio:"Figura",custo:"1",vida:5,ataque:"Foice e Fé",custo_ataque:"1◆",dano:2,habilidade:"",data:"c. 1429",raridade:"comum"},
  {nome:"Joana, a Guerreira de Orléans",tempo:"Idade Média",tipo:"Personagem",estagio:"Consagrado",custo:"Consagração 1+◆",vida:8,ataque:"Estandarte",custo_ataque:"1◆",dano:4,habilidade:"Teu banco tem +1 de Vida.",data:"1429",raridade:"rara"},
  {nome:"Santa Joana, Voz das Chamas",tempo:"Idade Média",tipo:"Personagem",estagio:"Mito",custo:"Consagração 2+◆◆",vida:11,ataque:"Voz das Chamas",custo_ataque:"2◆",dano:6,habilidade:"Ao evoluir pra Santa Joana, cure todo o dano dos teus personagens.",data:"1431",raridade:"mítica"},
  {nome:"Monge Copista",tempo:"Idade Média",tipo:"Personagem",estagio:"",custo:"1",vida:4,ataque:"Pena Afiada",custo_ataque:"1◆",dano:2,habilidade:"Entrada: compre 1 carta e descarte 1.",data:"c. 1100",raridade:"comum"},
  {nome:"Cavaleiro da Ordem",tempo:"Idade Média",tipo:"Personagem",estagio:"",custo:"3",vida:8,ataque:"Lança de Justa",custo_ataque:"1◆",dano:4,habilidade:"Sofre 1 de dano a menos de ataques.",data:"c. 1200",raridade:"incomum"},
  {nome:"Curandeira do Mosteiro",tempo:"Idade Média",tipo:"Personagem",estagio:"",custo:"2",vida:5,ataque:"Ervas e Reza",custo_ataque:"1◆",dano:2,habilidade:"Entrada: cure 2 de dano de um personagem teu.",data:"c. 1150",raridade:"comum"},
  {nome:"Arqueiro de Muralha",tempo:"Idade Média",tipo:"Personagem",estagio:"",custo:"2",vida:5,ataque:"Flecha Longa",custo_ataque:"1◆",dano:3,habilidade:"Entrada: cause 1 de dano a um personagem do banco do oponente.",data:"1346",raridade:"comum"},
  {nome:"Rainha Regente",tempo:"Idade Média",tipo:"Personagem",estagio:"",custo:"4+◆",vida:9,ataque:"Decreto Real",custo_ataque:"2◆",dano:5,habilidade:"Entrada: olhe a mão do oponente.",data:"c. 1300",raridade:"rara"},
  {nome:"Ferreiro da Vila",tempo:"Idade Média",tipo:"Personagem",estagio:"",custo:"2",vida:6,ataque:"Martelo",custo_ataque:"1◆",dano:3,habilidade:"Tuas Relíquias custam 1 Energia a menos.",data:"c. 1250",raridade:"comum"},
  {nome:"Bula Papal",tempo:"Idade Média",tipo:"Documento",estagio:"",custo:"2+◆",vida:"",ataque:"",custo_ataque:"",dano:"",habilidade:"Cause 3 de dano ao ativo do oponente.",data:"1302",raridade:"incomum"},
  {nome:"Crônica do Reino",tempo:"Idade Média",tipo:"Documento",estagio:"",custo:"2",vida:"",ataque:"",custo_ataque:"",dano:"",habilidade:"Compre 2 cartas.",data:"c. 1350",raridade:"comum"},
  {nome:"Vitral da Catedral",tempo:"Idade Média",tipo:"Relíquia",estagio:"",custo:"2",vida:"",ataque:"",custo_ataque:"",dano:"",habilidade:"Teus personagens da Idade Média têm +1 de Vida.",data:"c. 1220",raridade:"incomum"}
];

let CARTAS = [];
let POR_NOME = {};
function definirCartas(cartas) {
  const base = cartas || [];
  const extra = (global.ACERVO_CARTAS_EXTRA || POOL_MEDIEVAL)
    .filter(c => !base.some(b => b.nome === c.nome));
  CARTAS = [...base, ...extra];
  POR_NOME = Object.fromEntries(CARTAS.map(c => [c.nome, c]));
}
definirCartas(global.ACERVO_CARTAS || []);

let G = null;
let hooks = {};
let rng = Math.random;

function embaralhar(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function carta(nome) { return POR_NOME[nome]; }
function mudou() { if (hooks.aoMudar) hooks.aoMudar(); }
function evento(tipo, dados) { if (hooks.aoEvento) hooks.aoEvento(tipo, dados || {}); }
/* Habilidade de carta: evento unico p/ UI animar e explicar.
   modo: entrada | documento | passiva | gatilho | evolucao.
   Nao existe ativacao manual de carta: Entrada/Documento disparam ao
   jogar, passiva vale enquanto esta na mesa, gatilho dispara na condicao. */
function habilidadeCarta(p, nome, modo, extra) {
  const c = carta(nome); if (!c || !c.habilidade) return;
  evento("habilidade-carta", { jogador: p.id, nome, modo: modo || "passiva",
    tipo: c.tipo, texto: c.habilidade, custo: c.custo, ...(extra || {}) });
}
function log(msg, classe) {
  G.log.push(msg);
  evento("log", { texto: msg, classe: classe || "" });
  mudou();
}
function erro(msg) {
  evento("erro", { texto: msg });
  return false;
}

function deckDaColuna(h) {
  const deck = [];
  for (const c of CARTAS) for (let i = 0; i < Number(c[h.coluna]); i++) deck.push(c.nome);
  if (h.coluna === "copias_valentina") {
    // Nerf forte 15/12/2026 (60,4% pós-ajuste): sai 1 Greve Geral e o
    // Revisionismo (interação com Marco), entram neutras fracas de recursão.
    for (const [sai, entra] of [["Greve Geral", "Fotografia Antiga"], ["Revisionismo", "Escavação"]]) {
      const i = deck.indexOf(sai);
      if (i >= 0) deck[i] = entra;
    }
  }
  return deck;
}
/* Deck de 40 pros historiadores sem coluna própria: cartas dos 2 Tempos
   + Neutras, 1 linha de evolução (3-2-1), resto por custo crescente. */
function montarDeck(h) {
  /* Bento (buff 15/12/2026, 42,3% pós-ajuste): deck curado em vez do
     automático, que só enchia de carta barata e ficava sem finalizador.
     Linha da Joana completa, 3 cópias dos personagens baratos dos Tempos
     dele, curva até Matriarca/Rainha e remoção/compra de verdade. */
  if (h.nome === "Bento Fagulha") {
    const curado = [
      ["Joana, a Camponesa", 3], ["Joana, a Guerreira de Orléans", 2],
      ["Santa Joana, Voz das Chamas", 1],
      ["Caçadora de Lagoa Santa", 3], ["Monge Copista", 3],
      ["Homem do Gelo", 3], ["Domadora de Lobos", 3],
      ["Arqueiro de Muralha", 3], ["Ferreiro da Vila", 3],
      ["Caçador de Mamutes", 2], ["Cavaleiro da Ordem", 2],
      ["Matriarca do Clã", 1], ["Rainha Regente", 1],
      ["Pedra Lascada", 2], ["Bula Papal", 2], ["Crônica do Reino", 2],
      ["Fogueira Antiga", 1], ["Fonte Falsa", 1],
      ["Totem do Clã", 1], ["Vitral da Catedral", 1]
    ];
    const deck = [];
    for (const [nome, n] of curado) if (carta(nome)) for (let i = 0; i < n; i++) deck.push(nome);
    return deck.slice(0, 40);
  }

  if (h.nome === "Zara Coluna") {
    const curado = h.nome === "Zara Coluna" ? [
      ["Alexandre, Príncipe da Macedônia",3],["Alexandre, o Conquistador",2],["Alexandre Magno, Lenda dos Dois Mundos",1],
      ["Escriba do Nilo",3],["Espartano",3],["Operária da Fábrica",3],["Ada Lovelace",3],["Fotógrafa de Guerra",3],["Médico de Campanha",3],
      ["Legião Romana",2],["Hipátia de Alexandria",2],["Marie Curie",2],["Amelia Earhart",2],
      ["Cleópatra",1],["Astronauta",1],
      ["Tábua de Argila",1],["Coluna Quebrada",1],["Greve Geral",2],["Fonte Falsa",1],["Revisionismo",1]
    ] : [
      ["Joana, a Camponesa",3],["Joana, a Guerreira de Orléans",2],["Santa Joana, Voz das Chamas",1],
      ["Monge Copista",3],["Arqueiro de Muralha",3],["Ferreiro da Vila",3],["Operária da Fábrica",3],["Ada Lovelace",3],["Médico de Campanha",3],
      ["Cavaleiro da Ordem",2],["Curandeira do Mosteiro",2],["Marie Curie",2],["Amelia Earhart",2],
      ["Rainha Regente",1],["Astronauta",1],
      ["Bula Papal",2],["Crônica do Reino",1],["Jornal da Manhã",1],["Vitral da Catedral",1],["Greve Geral",1],["Fonte Falsa",1]
    ];
    const deck=[]; for(const [nome,n] of curado) if(carta(nome)) for(let i=0;i<n;i++) deck.push(nome);
    return deck.slice(0,40);
  }
  const pool = CARTAS.filter(c => h.tempos.includes(c.tempo) || c.tempo === "Neutra");
  const linhas = [...new Set(pool.filter(c => EVOLUI_DE[c.nome])
    .map(c => EVOLUI_DE[EVOLUI_DE[c.nome]] || EVOLUI_DE[c.nome]))];
  const linha = linhas[0]; // primeira linha dos Tempos dele
  const deck = [];
  const add = (nome, n) => { for (let i = 0; i < n; i++) deck.push(nome); };
  if (linha) {
    add(linha, 3);
    const cons = Object.keys(EVOLUI_DE).find(n => EVOLUI_DE[n] === linha);
    const mito = Object.keys(EVOLUI_DE).find(n => EVOLUI_DE[n] === cons);
    if (cons) add(cons, 2);
    if (mito) add(mito, 1);
  }
  const resto = pool.filter(c => !EVOLUI_DE[c.nome] && c.nome !== linha)
    .sort((a, b) => parseCusto(a.custo).energia - parseCusto(b.custo).energia);
  for (const c of resto) {
    if (deck.length >= 40) break;
    const copias = c.tipo === "Relíquia" ? 1
      : parseCusto(c.custo).energia <= 2 ? 2 : 1;
    add(c.nome, Math.min(copias, 40 - deck.length));
  }
  let i = 0;
  while (deck.length < 40 && resto.length) add(resto[i++ % resto.length].nome, 1);
  return deck.slice(0, 40);
}
function novoJogador(id, chave) {
  const h = HISTORIADORES[chave];
  const deck = h.coluna ? deckDaColuna(h) : montarDeck(h);
  embaralhar(deck);
  const fontes = embaralhar([...Array(6).fill(h.tempos[0]), ...Array(6).fill(h.tempos[1])]);
  const linha = {};
  for (const t of h.tempos) linha[t] = [null, null, null];
  return {
    id, chave, hist: h, tempos: h.tempos, deck, mao: [],
    fontesDeck: fontes, fontes: [], ativo: null, banco: [], linha,
    descarte: [], reliquias: [], consagracoes: 0, kos: 0,
    teseUsada: false, histVirada: false, ultimoMarco: null,
    descontoReliquia: false, descontoDocumento: false, bonusDano: 0, noiteLonga: false
  };
}
function oponente(p) { return p === G.voce ? G.ia : G.voce; }
function marcos(p) { return p.tempos.reduce((s, t) => s + p.linha[t].filter(Boolean).length, 0); }
function personagens(p) { return [p.ativo, ...p.banco].filter(Boolean); }
function inst(nome) {
  return { nome, pilha: [nome], dano: 0, feito: false, entrou: G.turno, naoAtacaAte: 0 };
}
function ehIA(p) { return p.id === "ia" || p.controladoPorIA === true; }

/* ---------- custos e Fontes ---------- */
function parseCusto(texto) {
  const t = String(texto).replace("Consagração", "").trim();
  const energia = parseInt((t.match(/^\d+/) || ["0"])[0], 10);
  const evidencia = (t.match(/◆/g) || []).length;
  return { energia, evidencia };
}
function custoCarta(p, nome) {
  const c = carta(nome);
  let { energia, evidencia } = parseCusto(c.custo);
  if (c.tipo === "Documento") {
    if (personagens(p).some(x => x.nome === "Gutenberg")) energia = Math.max(0, energia - 1);
    if (p.reliquias.includes("Imprensa") && !G.imprensaUsou[p.id]) energia = Math.max(0, energia - 1);
  }
  if (c.tipo === "Documento" && p.descontoDocumento) energia = Math.max(0, energia - 1);
  if (c.tipo === "Relíquia" && p.descontoReliquia) energia = Math.max(0, energia - 1);
  if (c.tipo === "Relíquia" &&
      personagens(p).some(x => x.nome === "Construtor de Göbekli Tepe"))
    energia = Math.max(0, energia - 1);
  return { energia, evidencia };
}
function podePagar(p, custo, tempoEvidencia) {
  const livres = p.fontes.filter(f => !f.virada).length;
  const doTempo = p.fontes.filter(f => f.tempo === tempoEvidencia).length;
  return livres >= custo.energia && doTempo >= custo.evidencia &&
         p.fontes.length >= custo.energia + custo.evidencia;
}
function pagar(p, custo, tempoEvidencia) {
  // Evidência primeiro: recicla Fonte do Tempo, preferindo as já viradas.
  for (let i = 0; i < custo.evidencia; i++) {
    let idx = p.fontes.findIndex(f => f.tempo === tempoEvidencia && f.virada);
    if (idx < 0) idx = p.fontes.findIndex(f => f.tempo === tempoEvidencia);
    const [f] = p.fontes.splice(idx, 1);
    p.fontesDeck.push(f.tempo);
  }
  // Energia: vira Fontes, poupando as do Tempo da evidência quando dá.
  let falta = custo.energia;
  const ordem = [...p.fontes.filter(f => !f.virada && f.tempo !== tempoEvidencia),
                 ...p.fontes.filter(f => !f.virada && f.tempo === tempoEvidencia)];
  for (const f of ordem) { if (!falta) break; f.virada = true; falta--; }
}
function canalizar(p, n) {
  const tempos = [];
  for (let i = 0; i < n && p.fontesDeck.length; i++) {
    const tempo = p.fontesDeck.shift();
    p.fontes.push({ tempo, virada: false });
    tempos.push(tempo);
  }
  if (tempos.length)
    evento("canalizar", { jogador: p.id, quantidade: tempos.length, tempos,
      restantes: p.fontesDeck.length, totalMesa: p.fontes.length });
  return tempos.length;
}
function comprar(p, n) {
  for (let i = 0; i < n; i++) {
    if (!p.deck.length) { fimPorDeck(p); return false; }
    const nome = p.deck.shift();
    p.mao.push(nome);
    evento("comprar", { jogador: p.id, nome, restantes: p.deck.length,
      totalMao: p.mao.length });
  }
  mudou();
  return true;
}

/* Eventos de informação: UI anima sem precisar inferir do log. */
function verTopo(p, fonte, cartas, escopo) {
  evento("topo", { jogador: p.id, fonte, nome: cartas[0] || null,
    cartas: [...cartas], escopo: escopo || "deck", restantes: p.deck.length });
}
function buscar(p, fonte, opcoes, origem, escolhido) {
  evento("buscar", { jogador: p.id, fonte, opcoes: [...opcoes],
    origem: origem || "deck", nome: escolhido || null,
    fase: escolhido ? "escolhida" : "procurando", restantes: p.deck.length });
}

/* ---------- vida, dano, nocaute ---------- */
function vidaMax(p, x) {
  let v = Number(carta(x.nome).vida);
  const todos = personagens(p);
  if (p.banco.includes(x)) {
    if (todos.some(y => y.nome === "Domadora de Lobos")) v += 1;
    if (todos.some(y => y.nome === "Alexandre, o Conquistador")) v += 1;
  }
  if (carta(x.nome).tempo === "Pré-História") {
    if (todos.some(y => y !== x && y.nome === "Matriarca do Clã")) v += 1;
    if (p.reliquias.includes("Totem do Clã")) v += 1;
  }
  if (todos.some(y => y !== x && y.nome === "Líder Sindical")) v += 1;
  if (p.banco.includes(x) && todos.some(y => y.nome === "Joana, a Guerreira de Orléans")) v += 1;
  if (carta(x.nome).tempo === "Idade Média" && p.reliquias.includes("Vitral da Catedral")) v += 1;
  if (p.chave === "caio") v += 2; // Restauração permanente
  return v;
}
function danoAtaque(p, x) {
  let d = Number(carta(x.nome).dano);
  if (p.reliquias.includes("Coluna Quebrada")) d += 1;
  if (p.ativo === x) d += p.bonusDano || 0;
  if (p.chave === "zara" && p.ativo === x) d += 1; // Voz das Ruínas: plateia empurra
  return d;
}
async function causarDano(p, x, quantidade, fonte) {
  if (!x || quantidade <= 0 || G.fase === "fim") return;
  if (p.noiteLonga && p.ativo === x)
    quantidade = Math.min(quantidade, Math.max(0, vidaMax(p, x) - 1 - x.dano));
  if (quantidade <= 0) { log(`A Noite Longa segura ${x.nome} com 1 de vida.`); return; }
  x.dano += quantidade;
  if (x.dano > 0) x.feito = true;
  const vm = vidaMax(p, x);
  evento("dano", { jogador: p.id, nome: x.nome, alvo: x.nome, quantidade,
    fonte: fonte || "", zona: p.ativo === x ? "ativo" : "banco",
    danoTotal: x.dano, vidaMax: vm, vidaRestante: Math.max(0, vm - x.dano),
    nocaute: x.dano >= vm });
  log(`${x.nome} sofre ${quantidade} de dano${fonte ? " de " + fonte : ""} (${x.dano}/${vidaMax(p, x)}).`);
  if (x.dano >= vidaMax(p, x)) await nocautear(p, x);
  mudou();
}
async function nocautear(p, x) {
  const eraAtivo = p.ativo === x;
  if (eraAtivo) p.ativo = null;
  p.banco = p.banco.filter(y => y !== x);
  p.descarte.push(...x.pilha);
  oponente(p).kos++;
  evento("nocaute", { jogador: p.id, nome: x.nome });
  log(`💀 ${x.nome} foi nocauteado e vai pro descarte.`);
  if (eraAtivo) {
    if (p.banco.length) {
      let escolha = 0;
      if (p.banco.length > 1)
        escolha = await decidir(p, "Quem assume como ativo?", p.banco.map(y => y.nome),
                                p.banco.map(y => vidaMax(p, y) - y.dano));
      p.ativo = p.banco.splice(escolha, 1)[0];
      log(`${p.ativo.nome} assume como ativo de ${p.hist.nome}.`);
    } else if (G.fase !== "fim") {
      fimDeJogo(oponente(p), `${p.hist.nome} ficou sem ativo nem banco.`);
    }
  }
  mudou();
}
async function checarNocautes(p) {
  for (const x of [...personagens(p)])
    if (x.dano >= vidaMax(p, x)) await nocautear(p, x);
}
function fimDeJogo(vencedor, motivo) {
  if (G.fase === "fim") return;
  G.fase = "fim";
  G.vencedor = vencedor ? vencedor.id : null;
  log(`🏆 ${vencedor.hist.nome} venceu! ${motivo}`, "marco");
  log(`Placar de Marcos: você ${marcos(G.voce)} × ${marcos(G.ia)} IA · nocautes ${G.voce.kos} × ${G.ia.kos} · ${G.turno} turnos.`);
  evento(vencedor.id === "voce" ? "vitoria" : "derrota",
         { vencedor: vencedor.id, motivo });
  mudou();
}
function fimPorDeck(p) {
  const o = oponente(p);
  if (marcos(p) !== marcos(o))
    fimDeJogo(marcos(p) > marcos(o) ? p : o, "O deck acabou e quem tinha mais Marcos levou.");
  else if (p.kos !== o.kos)
    fimDeJogo(p.kos > o.kos ? p : o, "Deck acabou, Marcos empatados, desempate por nocautes.");
  else {
    G.fase = "fim"; G.vencedor = null;
    log("🏆 Empate: deck acabou com Marcos e nocautes iguais.", "marco");
    evento("vitoria", { vencedor: null, empate: true });
    mudou();
  }
}

/* ---------- escolhas: humano via hook, IA via AcervoIA ---------- */
async function decidir(p, pergunta, opcoes, pontos) {
  pontos = pontos || opcoes.map(() => 0);
  if (ehIA(p)) {
    const ia = global.AcervoIA;
    if (ia && typeof ia.decidir === "function") {
      const i = await ia.decidir(api, p, pergunta, opcoes, pontos);
      if (Number.isInteger(i) && i >= 0 && i < opcoes.length) return i;
    }
    let melhor = 0;
    for (let i = 1; i < opcoes.length; i++)
      if ((pontos[i] ?? 0) > (pontos[melhor] ?? 0)) melhor = i;
    return melhor;
  }
  G.pending = { pergunta, opcoes };
  mudou();
  let i = 0;
  if (hooks.escolher) i = await hooks.escolher(pergunta, opcoes);
  G.pending = null;
  mudou();
  return Number.isInteger(i) && i >= 0 && i < opcoes.length ? i : 0;
}
async function descartarEscolha(p) {
  if (!p.mao.length) return;
  const i = await decidir(p, "Escolha uma carta pra descartar:", p.mao,
    p.mao.map(n => carta(n).estagio === "Mito" ? -10 : parseCusto(carta(n).custo).energia));
  log(`${p.hist.nome} descarta ${p.mao[i]}.`);
  p.descarte.push(p.mao.splice(i, 1)[0]);
  mudou();
}
async function revelarMao(p) {
  const o = oponente(p);
  verTopo(p, "revelar-mao", o.mao, "mao-oponente");
  if (!ehIA(p))
    await decidir(p, `Mão da IA: ${o.mao.join(" · ") || "(vazia)"}`, ["Entendi"], [0]);
  else log(`A IA viu sua mão: ${o.mao.join(", ") || "(vazia)"}.`);
}
async function curarEscolha(p, quantidade) {
  const alvos = personagens(p).filter(x => x.dano > 0);
  if (!alvos.length) return;
  const i = await decidir(p, `Curar ${quantidade} de dano de quem?`,
    alvos.map(x => `${x.nome} (${x.dano} de dano)`), alvos.map(x => x.dano));
  alvos[i].dano = Math.max(0, alvos[i].dano - quantidade);
  log(`${alvos[i].nome} cura ${quantidade} de dano.`);
  mudou();
}

/* ---------- jogar cartas ---------- */
function jogavelInterno(p, nome) {
  const c = carta(nome);
  if (!c) return false;
  if (!podePagar(p, custoCarta(p, nome), c.tempo === "Neutra" ? p.tempos[0] : c.tempo) &&
      !(c.tempo === "Neutra" && podePagar(p, custoCarta(p, nome), p.tempos[1])))
    return false;
  if (c.tipo === "Personagem") {
    if (c.estagio === "Consagrado" || c.estagio === "Mito") {
      const base = EVOLUI_DE[nome];
      return !!(p.ativo && p.ativo.nome === base && p.ativo.feito &&
                p.ativo.entrou < G.turno && p.consagracoes < 2);
    }
    return !p.ativo || p.banco.length < 3;
  }
  if (c.tipo === "Relíquia") return p.reliquias.length < 2;
  const o = oponente(p);
  if (nome === "Fonte Falsa") return marcos(o) > 0 && o.banco.length < 3;
  if (nome === "Revisionismo") return !!(o.ultimoMarco && o.ultimoMarco.turno === G.turno - 1);
  if (nome === "Escavação")
    return p.descarte.some(n => carta(n).tipo === "Personagem" &&
      carta(n).estagio !== "Consagrado" && carta(n).estagio !== "Mito");
  if (nome === "Fotografia Antiga")
    return p.descarte.some(n => carta(n).tipo === "Documento");
  if (["Pedra Lascada", "Canhão de Bordo", "Bula Papal", "Greve Geral"].includes(nome)) return !!o.ativo;
  if (nome === "Fogueira Antiga") return !!p.ativo;
  if (nome === "Rota de Fuga") return !!p.ativo && p.banco.length > 0;
  return true;
}
async function jogarCartaInterno(p, indice) {
  const nome = p.mao[indice], c = carta(nome);
  const tempoEv = c.tempo === "Neutra"
    ? (podePagar(p, custoCarta(p, nome), p.tempos[0]) ? p.tempos[0] : p.tempos[1])
    : c.tempo;
  pagar(p, custoCarta(p, nome), tempoEv);
  if (c.tipo === "Documento") p.descontoDocumento = false;
  if (c.tipo === "Relíquia") p.descontoReliquia = false;
  p.mao.splice(indice, 1);
  evento("jogar", { jogador: p.id, nome, tipo: c.tipo });
  log(`${p.hist.nome} joga ${nome}.`);
  if (c.tipo === "Personagem" && (c.estagio === "Consagrado" || c.estagio === "Mito")) {
    await evoluir(p, nome);
  } else if (c.tipo === "Personagem") {
    const x = inst(nome);
    if (!p.ativo) { p.ativo = x; log(`${nome} entra como ativo.`); }
    else { p.banco.push(x); log(`${nome} entra no banco.`); }
    mudou();
    if (c.habilidade)
      habilidadeCarta(p, nome, /^Entrada:/.test(c.habilidade) ? "entrada" : "passiva");
    await efeitoEntrada(p, x);
  } else if (c.tipo === "Relíquia") {
    p.reliquias.push(nome);
    habilidadeCarta(p, nome, /^(Quando|Teu primeiro)/.test(c.habilidade) ? "gatilho" : "passiva");
    log(`${nome} fica na mesa.`);
  } else {
    if (p.reliquias.includes("Imprensa") && !G.imprensaUsou[p.id]) {
      G.imprensaUsou[p.id] = true;
      habilidadeCarta(p, "Imprensa", "gatilho");
    }
    habilidadeCarta(p, nome, "documento");
    await efeitoDocumento(p, nome);
    p.descarte.push(nome);
    if (personagens(p).some(x => x.nome === "Ada Lovelace") && !G.adaUsou[p.id]) {
      G.adaUsou[p.id] = true;
      habilidadeCarta(p, "Ada Lovelace", "gatilho");
      log("Ada Lovelace: algoritmo roda, compre 1.");
      comprar(p, 1);
    }
  }
  await checarNocautes(p);
  await checarNocautes(oponente(p));
  mudou();
  return true;
}
async function evoluir(p, nome) {
  const x = p.ativo;
  x.pilha.push(nome); x.nome = nome;
  x.dano = Math.max(0, x.dano - 2); x.feito = false;
  p.consagracoes++;
  evento("evoluir", { jogador: p.id, nome, de: EVOLUI_DE[nome] });
  if (carta(nome).habilidade)
    habilidadeCarta(p, nome, /^Ao evoluir/.test(carta(nome).habilidade) ? "evolucao" : "passiva");
  log(`✨ ${EVOLUI_DE[nome]} evolui pra ${nome}! Cura 2, mantém o dano marcado. Consagrações: ${p.consagracoes}/2.`, "marco");
  if (nome === "Santa Joana, Voz das Chamas")
    for (const y of personagens(p)) y.dano = 0;
  if (nome === "Voz das Ruas, Mito Urbano")
    for (const y of [...oponente(p).banco])
      await causarDano(oponente(p), y, 1, "Voz das Ruas");
  mudou();
}
async function efeitoEntrada(p, x) {
  const o = oponente(p);
  switch (x.nome) {
    case "Pintora de Altamira": {
      if (!p.deck.length) break;
      const topo = p.deck[0];
      verTopo(p, x.nome, [topo]);
      const i = await decidir(p, `Topo do deck: ${topo}. Manter ou mandar pro fundo?`,
        ["Manter no topo", "Mandar pro fundo"],
        [carta(topo).tipo === "Personagem" ? 1 : 0, carta(topo).tipo === "Personagem" ? 0 : 1]);
      if (i === 1) { p.deck.push(p.deck.shift()); log("Pintora manda a carta pro fundo."); }
      break; }
    case "Cartógrafa": {
      const duas = p.deck.slice(0, 2);
      verTopo(p, x.nome, duas);
      if (duas.length === 2 && carta(duas[1]).tipo === "Personagem" &&
          carta(duas[0]).tipo !== "Personagem")
        [p.deck[0], p.deck[1]] = [p.deck[1], p.deck[0]];
      log("Cartógrafa confere a rota (topo do deck organizado).");
      break; }
    case "Escriba do Nilo":
    case "Monge Copista": comprar(p, 1); await descartarEscolha(p); break;
    case "Xamã das Cavernas":
    case "Médico de Campanha":
    case "Curandeira do Mosteiro": await curarEscolha(p, 4); break;
    case "Hipátia de Alexandria":
    case "Galileu Galilei":
      log(`${x.nome}: compre 1 carta.`); comprar(p, 1); break;
    case "Cleópatra":
    case "Fotógrafa de Guerra":
    case "Rainha Regente": await revelarMao(p); break;
    case "Grumete": {
      if (p.banco.length && p.ativo !== x) {
        const i = await decidir(p, "Grumete: trocar o ativo pelo banco sem custo?",
          ["Trocar", "Não trocar"], [p.ativo.dano >= 3 ? 2 : 0, 1]);
        if (i === 0) trocarInterno(p, p.banco.indexOf(x));
      } break; }
    case "Arqueiro de Muralha":
    case "Pirata do Caribe": {
      if (o.banco.length) {
        const i = await decidir(p, `${x.nome} mira em quem no banco?`,
          o.banco.map(y => y.nome), o.banco.map(y => y.dano));
        await causarDano(o, o.banco[i], 1, x.nome);
      } break; }
    case "Leonardo, o Inventor": {
      const idx = p.deck.findIndex(n => carta(n).tipo === "Relíquia");
      buscar(p, x.nome, p.deck.filter(n => carta(n).tipo === "Relíquia"));
      if (idx >= 0) {
        const achada = p.deck.splice(idx, 1)[0];
        p.mao.push(achada);
        buscar(p, x.nome, [achada], "deck", achada);
        log("Leonardo busca uma Relíquia no deck.");
      }
      break; }
    case "Marie Curie":
      await causarDano(o, o.ativo, 1, "radiação de Marie Curie");
      await causarDano(p, p.ativo, 1, "radiação de Marie Curie");
      break;
    case "Rainha Nzinga":
      if (o.ativo) {
        o.ativo.naoAtacaAte = G.turno + 1;
        log("Rainha Nzinga: o ativo oponente não ataca no próximo turno.");
      }
      break;
  }
  mudou();
}
async function efeitoDocumento(p, nome) {
  const o = oponente(p);
  switch (nome) {
    case "Fogueira Antiga":
      p.ativo.dano = Math.max(0, p.ativo.dano - 3);
      log("Fogueira Antiga cura 3 do ativo."); break;
    case "Pedra Lascada": await causarDano(o, o.ativo, 2, "Pedra Lascada"); break;
    case "Canhão de Bordo":
    case "Bula Papal": await causarDano(o, o.ativo, 3, nome); break;
    case "Tábua de Argila": comprar(p, 1); await descartarEscolha(p); break;
    case "Manuscrito Perdido":
    case "Crônica do Reino": comprar(p, 2); log(`${nome}: compre 2.`); break;
    case "Jornal da Manhã": comprar(p, 2); await descartarEscolha(p); break;
    case "Escavação": {
      const opcoes = p.descarte.filter(n => carta(n).tipo === "Personagem" &&
        carta(n).estagio !== "Consagrado" && carta(n).estagio !== "Mito");
      buscar(p, nome, opcoes, "descarte");
      const i = await decidir(p, "Escavação: voltar quem do descarte pra mão?", opcoes,
        opcoes.map(n => Number(carta(n).vida)));
      const alvo = opcoes[i];
      buscar(p, nome, opcoes, "descarte", alvo);
      p.descarte.splice(p.descarte.indexOf(alvo), 1); p.mao.push(alvo);
      log(`${alvo} volta do descarte pra mão de ${p.hist.nome}.`);
      break; }
    case "Fotografia Antiga": {
      const opcoes = p.descarte.filter(n => carta(n).tipo === "Documento");
      buscar(p, nome, opcoes, "descarte");
      const i = await decidir(p, "Fotografia Antiga: voltar qual Documento?", opcoes,
        opcoes.map(() => 1));
      const alvo = opcoes[i];
      buscar(p, nome, opcoes, "descarte", alvo);
      p.descarte.splice(p.descarte.indexOf(alvo), 1); p.mao.push(alvo);
      log(`${alvo} volta do descarte pra mão.`);
      break; }
    case "Fonte Falsa": {
      const tempos = o.tempos.filter(t => o.linha[t].some(Boolean));
      const i = await decidir(p, "Fonte Falsa: devolver qual Marco pro banco do oponente?",
        tempos.map(t => {
          const m = [...o.linha[t]].reverse().find(Boolean);
          return `${m.nome} (${t})`;
        }), tempos.map(() => 1));
      const t = tempos[i];
      const casa = o.linha[t].map((m, j) => m ? j : -1).filter(j => j >= 0).pop();
      const m = o.linha[t][casa]; o.linha[t][casa] = null;
      m.dano = 0; m.feito = false; m.entrou = G.turno; o.banco.push(m);
      log(`Fonte Falsa! ${m.nome} sai da Linha do Tempo e volta pro banco.`);
      break; }
    case "Revisionismo": {
      const { tempo, casa } = o.ultimoMarco;
      const m = o.linha[tempo][casa];
      if (m) {
        o.linha[tempo][casa] = null; o.descarte.push(...m.pilha);
        log(`Revisionismo! ${m.nome} sai da Linha do Tempo e vai pro descarte.`);
      }
      o.ultimoMarco = null;
      break; }
    case "Rota de Fuga": {
      const i = await decidir(p, "Rota de Fuga: trocar o ativo por quem?",
        p.banco.map(y => y.nome), p.banco.map(y => vidaMax(p, y) - y.dano));
      const saindo = p.ativo;
      trocarInterno(p, i);
      saindo.dano = Math.max(0, saindo.dano - 2);
      log("Rota de Fuga cura 2 de quem saiu.");
      break; }
    case "Greve Geral":
      o.ativo.naoAtacaAte = G.turno + 1;
      log("Greve Geral: o ativo oponente não ataca no próximo turno."); break;
  }
  mudou();
}
function trocarInterno(p, indiceBanco) {
  const novo = p.banco.splice(indiceBanco, 1)[0];
  if (!novo) return false;
  if (p.ativo) p.banco.push(p.ativo);
  p.ativo = novo;
  log(`${novo.nome} vira o ativo de ${p.hist.nome}.`);
  mudou();
  return true;
}

/* ---------- Marco, ataque, historiador ---------- */
function podeRegistrar(p) {
  if (!p.ativo || !p.ativo.feito) return false;
  const t = carta(p.ativo.nome).tempo;
  if (!p.linha[t].some(c => !c)) return false;
  // sem banco pra promover, registrar deixaria o campo vazio (exceto no 6º Marco)
  if (!p.banco.length && marcos(p) < 5) return false;
  return true;
}
async function registrarMarcoInterno(p) {
  const x = p.ativo, t = carta(x.nome).tempo;
  const casa = p.linha[t].findIndex(c => !c);
  const rotulos = ["Origem", "Apogeu", "Legado"];
  p.ativo = null; x.dano = 0; x.feito = false; p.linha[t][casa] = x;
  p.ultimoMarco = { tempo: t, casa, turno: G.turno };
  evento("marco", { jogador: p.id, nome: x.nome, tempo: t, casa, total: marcos(p) });
  log(`📜 ${x.nome} vira Marco de ${t} (${rotulos[casa]}) na Linha do Tempo de ${p.hist.nome}. ${marcos(p)}/6.`, "marco");
  if (carta(x.nome).estagio === "Consagrado") { log("Consagrado registrado: compre 1."); comprar(p, 1); }
  if (carta(x.nome).estagio === "Mito") {
    log("Mito registrado: compre 1 e canalize 1 Fonte extra.");
    comprar(p, 1); canalizar(p, 1);
  }
  if (x.nome === "Alexandre Magno, Lenda dos Dois Mundos") {
    habilidadeCarta(p, x.nome, "gatilho");
    log("Alexandre Magno: compre 1 extra."); comprar(p, 1);
  }
  if (p.reliquias.includes("Rádio")) {
    habilidadeCarta(p, "Rádio", "gatilho");
    log("Rádio: compre 1 ao registrar Marco."); comprar(p, 1);
  }
  if (marcos(p) >= 6) {
    fimDeJogo(p, "Linha do Tempo completa, os 6 Marcos escritos.");
    return true;
  }
  if (p.linha[t].every(Boolean)) {
    evento("virada", { jogador: p.id, tempo: t });
    log(`🌅 Virada de Era de ${t}! Compre 2 e busque um personagem do outro Tempo.`, "marco");
    comprar(p, 2);
    const outro = p.tempos.find(u => u !== t);
    const opcoes = [...new Set(p.deck.filter(n => carta(n).tipo === "Personagem" &&
      carta(n).tempo === outro && carta(n).estagio !== "Consagrado" &&
      carta(n).estagio !== "Mito"))];
    if (opcoes.length) {
      buscar(p, "Virada de Era", opcoes);
      const i = await decidir(p, `Virada de Era: buscar qual personagem de ${outro}?`, opcoes,
        opcoes.map(n => -parseCusto(carta(n).custo).energia));
      p.mao.push(p.deck.splice(p.deck.indexOf(opcoes[i]), 1)[0]);
      buscar(p, "Virada de Era", opcoes, "deck", opcoes[i]);
      log(`${p.hist.nome} busca ${opcoes[i]} no deck.`);
    }
  }
  if (p.banco.length) {
    let i = 0;
    if (p.banco.length > 1)
      i = await decidir(p, "Quem assume como ativo?", p.banco.map(y => y.nome),
                        p.banco.map(y => vidaMax(p, y) - y.dano));
    p.ativo = p.banco.splice(i, 1)[0];
    log(`${p.ativo.nome} assume como ativo.`);
  }
  mudou();
  return true;
}
function podeAtacarInterno(p) {
  const x = p.ativo, o = oponente(p);
  if (!x || !o.ativo || (G.atacou && !G.ataquesExtras) || G.fase !== "principal" || G.atual !== p) return false;
  if (x.entrou >= G.turno) return false;
  if (x.naoAtacaAte >= G.turno) return false;
  const custo = { energia: 0, evidencia: parseCusto(carta(x.nome).custo_ataque).evidencia };
  return podePagar(p, custo, carta(x.nome).tempo);
}
async function atacarInterno(p, alvoBanco) {
  const x = p.ativo, o = oponente(p);
  if (alvoBanco === undefined && x.nome === "Mosqueteiro" && o.banco.length) {
    const opcoes = [`Ativo: ${o.ativo.nome} (${danoAtaque(p, x)} de dano)`,
                    ...o.banco.map(y => `Banco: ${y.nome} (2 de dano)`)];
    const pontos = [danoAtaque(p, x),
                    ...o.banco.map(y => y.dano + 2 >= vidaMax(o, y) ? 10 : 2)];
    alvoBanco = (await decidir(p, "Mosqueteiro atira em quem?", opcoes, pontos)) - 1;
  }
  if (alvoBanco === undefined) alvoBanco = -1;
  pagar(p, { energia: 0, evidencia: parseCusto(carta(x.nome).custo_ataque).evidencia },
        carta(x.nome).tempo);
  if (G.atacou && G.ataquesExtras) G.ataquesExtras--;
  G.atacou = true; x.feito = true; p.bonusDano = 0;
  let alvo = o.ativo, dano = danoAtaque(p, x);
  if (alvoBanco >= 0 && x.nome === "Mosqueteiro" && o.banco[alvoBanco]) {
    alvo = o.banco[alvoBanco]; dano = 2;
  }
  if (["Espartano", "Cavaleiro da Ordem"].includes(alvo.nome)) dano = Math.max(0, dano - 1);
  evento("atacar", { jogador: p.id, nome: x.nome, alvo: alvo.nome, dano });
  log(`⚔️ ${x.nome} usa ${carta(x.nome).ataque} em ${alvo.nome} por ${dano} de dano.`);
  mudou();
  await causarDano(o, alvo, dano, x.nome);
  mudou();
  return true;
}
async function habilidadeInterno(p) {
  if (p.histVirada) return erro("Historiador já virado neste turno.");
  p.histVirada = true;
  evento("habilidade", { jogador: p.id, nome: p.hist.nome, texto: p.hist.habilidade });
  log(`${p.hist.nome} usa a habilidade: ${p.hist.habilidade.split("—")[0].trim()}.`);
  if (p.chave === "mira") {
    if (p.deck.length) {
      const topo = p.deck[0];
      verTopo(p, "Escavação", [topo]);
      if (carta(topo).tipo === "Personagem") {
        const i = await decidir(p, `Escavação: topo é ${topo}. Pegar e descartar outra?`,
          ["Pegar", "Deixar"], [p.mao.length > 1 ? 2 : 0, 1]);
        if (i === 0) { p.mao.push(p.deck.shift()); await descartarEscolha(p); }
      } else log(`Escavação: topo é ${topo}, não é personagem, fica lá.`);
    }
  } else if (p.chave === "bento") {
    if (p.ativo) p.ativo.dano = Math.max(0, p.ativo.dano - 3);
    for (const y of p.banco) y.dano = Math.max(0, y.dano - 2);
    log("Fogueira Acesa cura 3 do ativo e 2 de cada um do banco.");
  } else if (p.chave === "cora") {
    if (p.ativo && p.banco.length) {
      const i = await decidir(p, "Rota Antiga: trocar o ativo por quem?",
        p.banco.map(y => y.nome), p.banco.map(y => vidaMax(p, y) - y.dano));
      trocarInterno(p, i); G.trocou = true;
    } else log("Rota Antiga: sem banco pra trocar.");
  } else if (p.chave === "ravi") {
    await descartarEscolha(p); comprar(p, 2); // buff Ravi 44,0%: escavar rende carta
  } else if (p.chave === "helena") {
    p.descontoReliquia = true; log("Fundação: próxima Relíquia custa 1 a menos.");
  } else if (p.chave === "tomas") {
    const duas = p.deck.slice(0, 2);
    verTopo(p, "Catálogo", duas);
    if (duas.length === 2) {
      const i = await decidir(p, `Catálogo: topo é ${duas[0]} e depois ${duas[1]}. Inverter?`,
        ["Manter", "Inverter"],
        [carta(duas[0]).tipo === "Personagem" ? 1 : 0, carta(duas[1]).tipo === "Personagem" ? 1 : 0]);
      if (i === 1) [p.deck[0], p.deck[1]] = [p.deck[1], p.deck[0]];
    }
  } else if (p.chave === "zara") {
    if (p.ativo) { p.bonusDano = 3; log("Discurso: +3 de dano no próximo ataque."); }
  } else if (p.chave === "ines") {
    p.descontoDocumento = true; log("Diário de Bordo: próximo Documento custa 1 a menos.");
  } else if (p.chave === "caio") {
    await curarEscolha(p, 4);
  } else { // valentina: Maré Longa custa descartar 1 (nerf forte 15/12/2026)
    const f = p.fontes.find(f => f.virada);
    if (f && p.mao.length) {
      await descartarEscolha(p);
      f.virada = false; log("Maré Longa: descartou 1 e desvirou 1 Fonte.");
    } else log("Maré Longa: sem Fonte virada ou sem carta pra descartar.");
  }
  mudou();
  return true;
}
async function teseInterno(p) {
  if (p.teseUsada) return erro("Tese já usada nesta partida.");
  p.teseUsada = true;
  evento("tese", { jogador: p.id, nome: p.hist.nome });
  log(`🔴 TESE de ${p.hist.nome}: ${p.hist.tese}`, "marco");
  if (p.chave === "mira") {
    const opcoes = p.descarte.filter(n => carta(n).tipo === "Personagem" &&
      carta(n).estagio !== "Consagrado" && carta(n).estagio !== "Mito");
    if (opcoes.length && p.banco.length < 3) {
      const i = await decidir(p, "Primeira Inscrição: devolver quem pro banco?", opcoes,
        opcoes.map(n => Number(carta(n).vida)));
      const nome = opcoes[i];
      p.descarte.splice(p.descarte.indexOf(nome), 1);
      const x = inst(nome);
      if (!p.ativo) p.ativo = x; else p.banco.push(x);
      log(`${nome} volta do descarte sem dano.`);
    } else log("Tese sem alvo válido no descarte ou banco cheio.");
  } else if (p.chave === "valentina") {
    // Nerf mínimo/temático (15/12/2026): Valentina 59,2% de vitória em 2.160 jogos
    // na simulação de 10.800 partidas. Tese canaliza 1 Fonte extra (era 2);
    // Maré Longa e o deck curado ficam intactos pra isolar o efeito.
    comprar(p, 2);
    const n = canalizar(p, 1);
    log(`Um Século em um Dia: compre 2, canalize ${n} Fontes.`);
  } else if (p.chave === "bento") {
    p.noiteLonga = true; comprar(p, 1); canalizar(p, 1); log("A Noite Longa: o ativo não cai neste turno; compre 1 e canalize 1 Fonte.");
  } else if (p.chave === "cora") {
    const opcoes = [...new Set(p.deck.filter(n => carta(n).tipo === "Personagem" &&
      carta(n).estagio !== "Consagrado" && carta(n).estagio !== "Mito"))];
    if (opcoes.length) {
      buscar(p, "Terra à Vista", opcoes);
      const i = await decidir(p, "Terra à Vista: buscar qual personagem?", opcoes,
        opcoes.map(n => Number(carta(n).vida)));
      p.mao.push(p.deck.splice(p.deck.indexOf(opcoes[i]), 1)[0]);
      buscar(p, "Terra à Vista", opcoes, "deck", opcoes[i]);
      await descartarEscolha(p); await descartarEscolha(p);
    }
  } else if (p.chave === "ravi") {
    for (let k = 0; k < 2 && p.banco.length < 3; k++) {
      const opcoes = p.descarte.filter(n => carta(n).tipo === "Personagem" &&
        carta(n).estagio !== "Consagrado" && carta(n).estagio !== "Mito");
      if (!opcoes.length) break;
      const i = await decidir(p, "Extinção Reversa: devolver quem pro banco?", opcoes,
        opcoes.map(n => Number(carta(n).vida)));
      const nome = opcoes[i];
      p.descarte.splice(p.descarte.indexOf(nome), 1);
      const x = inst(nome); x.dano = 1;
      if (!p.ativo) p.ativo = x; else p.banco.push(x);
      log(`${nome} volta do descarte com 1 de dano.`);
    }
  } else if (p.chave === "helena" || p.chave === "caio") {
    for (const y of personagens(p)) y.dano = 0;
    log("Todo o dano dos teus personagens é curado.");
    if (p.chave === "caio") { comprar(p,1); if (p.ativo) { G.ataquesExtras = 1; G.atacou = false; } }
  } else if (p.chave === "tomas") {
    comprar(p, 2); await descartarEscolha(p);
  } else if (p.chave === "zara") {
    comprar(p,2); G.ataquesExtras = 1; log("Monumento Vivo: compre 2 e o ativo pode atacar de novo.");
  } else if (p.chave === "ines") {
    const n = canalizar(p, 1); log(`Novo Mundo: canalize ${n} Fonte extra.`);
  }
  mudou();
  return true;
}

/* ---------- fluxo de turno ---------- */
function querRegistrarPadrao(p) {
  const x = p.ativo, c = carta(x.nome);
  if (marcos(p) >= 5) return true;
  const evolucaoNaMao = p.mao.some(n => EVOLUI_DE[n] === x.nome);
  if (evolucaoNaMao && p.consagracoes < 2) return false;
  if (x.dano >= vidaMax(p, x) - 2) return true;
  if (parseCusto(c.custo).energia <= 2) return true;
  if (c.estagio === "Mito") return true;
  return rng() < 0.55;
}
async function iniciarTurno(p, primeiroTurno) {
  if (G.fase === "fim") return;
  G.atual = p; G.turno++; G.atacou = false; G.ataquesExtras = 0; G.trocou = false;
  p.noiteLonga = false; p.bonusDano = 0; p.descontoReliquia = false; p.descontoDocumento = false;
  G.adaUsou[p.id] = false; G.imprensaUsou[p.id] = false;
  evento("turno", { jogador: p.id, turno: G.turno });
  log(`— Turno ${G.turno}: ${p.hist.nome}${ehIA(p) ? " (IA)" : " (você)"} —`, "turno");
  // 1. registrar Marco
  if (podeRegistrar(p)) {
    if (ehIA(p)) {
      const ia = global.AcervoIA;
      const quer = ia && typeof ia.querRegistrar === "function"
        ? await ia.querRegistrar(api, p)
        : querRegistrarPadrao(p);
      if (quer) await registrarMarcoInterno(p);
      else log(`A IA guarda ${p.ativo.nome} lutando em vez de registrar.`);
    } else {
      const i = await decidir(p,
        `${p.ativo.nome} fez história! Registrar como Marco de ${carta(p.ativo.nome).tempo} (${marcos(p)}/6) ou guardar lutando?`,
        ["📜 Registrar Marco", "⚔️ Guardar lutando"], [0, 0]);
      if (i === 0) await registrarMarcoInterno(p);
      else log(`Você guarda ${p.ativo.nome} lutando.`);
    }
    if (G.fase === "fim") return;
  }
  // feito expira se não virou Marco nem evolução
  if (p.ativo && p.ativo.feito && !podeRegistrar(p)) p.ativo.feito = false;
  // 2. desvira, canaliza, compra
  p.histVirada = false;
  for (const f of p.fontes) f.virada = false;
  let canal = 2;
  // Compensação do segundo jogador: canaliza 4 Fontes (quem começa canaliza 1) no primeiro turno
  // (era 3; quem começa seguia vencendo 55,6% após o ajuste Valentina/Bento).
  if (primeiroTurno && p !== G.primeiro) canal = 4;
  if (primeiroTurno && p === G.primeiro) canal = 1;
  if (marcos(oponente(p)) - marcos(p) >= 2) {
    canal += 1;
    log("Revisão Histórica: quem está atrás canaliza 1 Fonte extra.");
  }
  canalizar(p, canal);
  if (!(primeiroTurno && p === G.primeiro)) comprar(p, 1);
  // Compensação do segundo jogador (quem começa vencia 55,8% em 10.800
  // partidas IA×IA e 55,6% pós-ajuste): além de canalizar 4 Fontes, compra
  // 1 carta extra no primeiro turno. O primeiro já não compra no turno 1
  // (linha acima). Ajuste simples e reversível pra retestar na simulação.
  if (primeiroTurno && p !== G.primeiro) {
    comprar(p, 2);
    log("Compensação: quem joga em segundo compra 2 cartas extras no primeiro turno.");
  }
  log(`${p.hist.nome} canaliza ${canal} Fontes (${p.fontes.length} na mesa).`);
  mudou();
  if (ehIA(p)) {
    const turnoIA = hooks.turnoIA ||
      (global.AcervoIA && global.AcervoIA.turnoIA);
    if (turnoIA) await turnoIA(api, p);
    // se a IA não encerrou o próprio turno, o motor encerra por ela
    if (G.fase !== "fim" && G.atual === p) await iniciarTurno(oponente(p), false);
  }
}

/* ---------- API pública ---------- */
function criarJogo(minhaChave, hooksArg, cartasArg) {
  if (cartasArg) definirCartas(cartasArg);
  else if (global.ACERVO_CARTAS) definirCartas(global.ACERVO_CARTAS);
  hooks = hooksArg || {};
  rng = typeof hooks.seed === "number" ? mulberry32(hooks.seed) : Math.random;
  if (!HISTORIADORES[minhaChave]) minhaChave = "mira";
  const chaves = Object.keys(HISTORIADORES).filter(c => c !== minhaChave);
  const outra = HISTORIADORES[hooks.oponente] && hooks.oponente !== minhaChave
    ? hooks.oponente
    : (minhaChave === "mira" ? "valentina" : chaves[Math.floor(rng() * chaves.length)]);
  G = {
    turno: 0, atual: null, primeiro: null, fase: "mulligan",
    atacou: false, trocou: false, adaUsou: {}, imprensaUsou: {},
    pending: null, log: [], vencedor: null,
    voce: novoJogador("voce", minhaChave),
    ia: novoJogador("ia", outra)
  };
  for (const p of [G.voce, G.ia])
    for (let i = 0; i < 5; i++) p.mao.push(p.deck.shift());
  G.primeiro = hooks.primeiro === "voce" ? G.voce
    : hooks.primeiro === "ia" ? G.ia
    : (rng() < 0.5 ? G.voce : G.ia);
  log(`Partida: você de ${G.voce.hist.nome} contra a IA de ${G.ia.hist.nome}.`);
  log(`${G.primeiro.hist.nome} começa. Quem joga em segundo canaliza 4 Fontes (quem começa canaliza 1) e compra 2 cartas extras no primeiro turno.`);
  // IA decide mulligan sozinha
  if (!G.ia.mao.some(n => carta(n).tipo === "Personagem" &&
                          parseCusto(carta(n).custo).energia <= 2)) {
    G.ia.deck.push(...G.ia.mao);
    embaralhar(G.ia.deck);
    G.ia.mao = [];
    for (let i = 0; i < 5; i++) G.ia.mao.push(G.ia.deck.shift());
    log("A IA fez mulligan.");
  }
  mudou();
  return G;
}
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function turnoValido(p) {
  return G && G.fase === "principal" && G.atual === p && !G.pending;
}
const api = {
  criarJogo,
  definirCartas,
  get estado() { return G; },
  get G() { return G; },
  HISTORIADORES, TEMPOS, EVOLUI_DE, POOL_MEDIEVAL, montarDeck,
  carta, marcos, vidaMax, danoAtaque, parseCusto, custoCarta, podePagar,
  oponente, personagens, podeRegistrar, decidir,
  jogavel(nome, jogador) {
    return !!G && jogavelInterno(jogador || G.atual || G.voce, nome);
  },
  podeAtacar(jogador) {
    return !!G && podeAtacarInterno(jogador || G.atual || G.voce);
  },
  async manterMao(mulligan) {
    if (!G || G.fase !== "mulligan") return erro("Mulligan fora de hora.");
    if (mulligan) {
      G.voce.deck.push(...G.voce.mao);
      embaralhar(G.voce.deck);
      G.voce.mao = [];
      for (let i = 0; i < 5; i++) G.voce.mao.push(G.voce.deck.shift());
      log("Você fez mulligan.");
    }
    G.fase = "principal";
    mudou();
    await iniciarTurno(G.primeiro, true);
    return true;
  },
  async jogarCarta(indice, jogador) {
    const p = jogador || (G && G.atual);
    if (!p || !turnoValido(p)) return erro("Não é o turno de jogar carta.");
    const nome = p.mao[indice];
    if (!nome || !jogavelInterno(p, nome))
      return erro(`Carta não jogável agora: ${nome || indice}.`);
    return jogarCartaInterno(p, indice);
  },
  async trocarAtivo(indiceBanco, jogador) {
    const p = jogador || (G && G.atual);
    if (!p || !turnoValido(p)) return erro("Não é o turno de trocar o ativo.");
    if (G.trocou) return erro("Você já trocou o ativo neste turno.");
    if (!p.banco[indiceBanco]) return erro("Banco vazio nessa posição.");
    const gratis = personagens(p).some(x => x.nome === "Amelia Earhart");
    if (!gratis) {
      if (!p.fontes.some(f => !f.virada))
        return erro("Sem Fonte desvirada pra pagar 1 Energia de troca.");
      pagar(p, { energia: 1, evidencia: 0 }, p.tempos[0]);
    }
    G.trocou = true;
    if (gratis) habilidadeCarta(p, "Amelia Earhart", "gatilho", { custo: "0 (troca grátis)" });
    return trocarInterno(p, indiceBanco);
  },
  async atacar(alvoBanco, jogador) {
    const p = jogador || (G && G.atual);
    if (!p || !podeAtacarInterno(p)) return erro("Não dá pra atacar agora.");
    return atacarInterno(p, alvoBanco);
  },
  async habilidade(jogador) {
    const p = jogador || (G && G.atual);
    if (!p || !turnoValido(p)) return erro("Não é o turno de usar a habilidade.");
    return habilidadeInterno(p);
  },
  async tese(jogador) {
    const p = jogador || (G && G.atual);
    if (!p || !turnoValido(p)) return erro("Não é o turno de usar a Tese.");
    return teseInterno(p);
  },
  async registrarMarco(jogador) {
    const p = jogador || (G && G.atual);
    if (!p || !podeRegistrar(p)) return erro("Sem Marco pra registrar agora.");
    return registrarMarcoInterno(p);
  },
  async encerrarTurno(jogador) {
    if (!G || G.fase !== "principal") return erro("Sem turno pra encerrar.");
    if (jogador && G.atual !== jogador) return erro("Não é o turno desse jogador.");
    await iniciarTurno(oponente(G.atual), false);
    return true;
  }
};

global.AcervoMotor = api;
if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
