/* § ACERVO — animações de TODOS os triggers/efeitos, em fila visual.
   Contrato: AcervoEfeitos.evento(tipo, dados) é chamado pelo hook
   aoEvento da UI. A fila é só visual e assíncrona: nunca espera clique
   e nunca segura o motor. Notificação é SEQUENCIAL e legível: uma por
   vez, duração mínima pelo tamanho do texto, rajada NÃO acelera (só
   agrupa repetições iguais) e as recentes ficam no histórico. */
(function () {
"use strict";
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const slug = n => String(n || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const imgCarta = nome => nome ? `img/cartas/${slug(nome)}.jpg` : "img/verso.jpg";
const imgFonte = tempo => `img/fontes/${slug(tempo)}.jpg`;
let pausado = false, pausadoPorToque = false, pausaTimer = null;
const sleep = async ms => {
  let restante = reduced ? Math.min(ms, 40) : ms;
  while (restante > 0) {
    if (pausado) { await new Promise(r => setTimeout(r, 60)); continue; }
    const passo = Math.min(restante, 60), inicio = performance.now();
    await new Promise(r => setTimeout(r, passo));
    if (!pausado) restante -= performance.now() - inicio;
  }
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* Velocidade das notificações (controle lento/normal/rápido).
   Padrão LENTO: usa integralmente o tempo de leitura calculado abaixo.
   Normal e rápido encurtam leitura e animação na mesma proporção. */
const LS_VELOCIDADE = "acervo-notificacoes-velocidade-v1";
const VELOCIDADES = {
  lento:  { rotulo: "Lento",  leitura: 1,   animacao: 1 },
  normal: { rotulo: "Normal", leitura: .62, animacao: .7 },
  rapido: { rotulo: "Rápido", leitura: .36, animacao: .45 },
};
let velocidadePref = "lento";
try {
  const salva = localStorage.getItem(LS_VELOCIDADE);
  if (VELOCIDADES[salva]) velocidadePref = salva;
} catch (e) {}
const fatorLeitura = () => VELOCIDADES[velocidadePref].leitura;
const dur = ms => Math.round(ms * VELOCIDADES[velocidadePref].animacao);
function definirVelocidade(v) {
  if (!VELOCIDADES[v]) return velocidadePref;
  velocidadePref = v;
  try { localStorage.setItem(LS_VELOCIDADE, v); } catch (e) {}
  document.querySelectorAll("#fx-velocidade button[data-velocidade]").forEach(b => {
    const ativa = b.dataset.velocidade === v;
    b.classList.toggle("ativa", ativa);
    b.setAttribute("aria-pressed", String(ativa));
  });
  pintarStack();
  return velocidadePref;
}

const layer = document.createElement("div"); layer.id = "fx-layer";
layer.setAttribute("aria-hidden", "true");
const stack = document.createElement("div"); stack.id = "fx-stack";
stack.setAttribute("aria-live", "polite");
const controleVelocidade = document.createElement("div");
controleVelocidade.id = "fx-velocidade";
controleVelocidade.setAttribute("role", "group");
controleVelocidade.setAttribute("aria-label", "Velocidade das notificações");
controleVelocidade.innerHTML = `<span>Avisos</span>` + Object.entries(VELOCIDADES)
  .map(([v, cfg]) => `<button type="button" data-velocidade="${v}"
    aria-pressed="${v === velocidadePref}" class="${v === velocidadePref ? "ativa" : ""}"
    title="Notificações em ritmo ${cfg.rotulo.toLowerCase()}">${cfg.rotulo}</button>`).join("");
controleVelocidade.addEventListener("click", e => {
  const b = e.target.closest("button[data-velocidade]");
  if (b) definirVelocidade(b.dataset.velocidade);
});
document.body.append(layer, stack, controleVelocidade);
stack.title = "Passe o mouse ou toque para pausar e ler";
function aplicarPausa() {
  stack.classList.toggle("pausado", pausado);
  const anims = [...layer.getAnimations({ subtree:true }),
    ...stack.getAnimations({ subtree:true })];
  anims.forEach(a => { try { pausado ? a.pause() : a.play(); } catch (e) {} });
  const dica = stack.querySelector(".fx-pause-hint");
  if (dica) dica.textContent = pausado
    ? "⏸ Pausado pra ler — mouse fora / toque retoma"
    : "Passe o mouse ou toque pra pausar e ler";
}
function definirPausa(v, porToque) {
  if (porToque != null) pausadoPorToque = !!porToque;
  pausado = !!v;
  clearTimeout(pausaTimer); pausaTimer = null;
  if (pausado) /* cursor estacionado não congela a fila pra sempre */
    pausaTimer = setTimeout(() => definirPausa(false, false), 15000);
  aplicarPausa();
}
stack.addEventListener("mouseenter", () => { if (!pausadoPorToque) definirPausa(true); });
stack.addEventListener("mouseleave", () => { if (!pausadoPorToque) definirPausa(false); });
stack.addEventListener("pointerdown", ev => {
  if (ev.pointerType === "mouse") return;
  ev.preventDefault(); ev.stopPropagation();
  definirPausa(!pausadoPorToque, !pausadoPorToque);
});

let fila = [], rodando = false, suprimirDanoCombate = false, seq = 0;
let lote = [], loteTimer = null; /* rajada síncrona: agrupa o trivial */
let atual = null, historico = [], historicoAberto = false, geracao = 0;
const recentes = new Map(); /* sacrificio -> destruida do mesmo uid não duplica */

const META = {
  "entrar":          { ico:"✦", cor:"#8ee6a8", titulo:"Entrou em campo", dur:720 },
  "jogar":           { ico:"🃏", cor:"#e8c877", titulo:"Carta jogada", dur:680 },
  "habilidade-carta":{ ico:"✦", cor:"#ffd76a", titulo:"Trigger", dur:1050 },
  "habilidade":      { ico:"✦", cor:"#ffd76a", titulo:"Habilidade", dur:900 },
  "tese":            { ico:"🔴", cor:"#ff7a6b", titulo:"Tese", dur:1250 },
  "dano":            { ico:"💥", cor:"#ff6b5e", titulo:"Dano", dur:760 },
  "dano-jogador":    { ico:"💥", cor:"#ff6b5e", titulo:"Dano na Memória", dur:820 },
  "buff":            { ico:"⬆", cor:"#8ee6a8", titulo:"Fortalecida", dur:780 },
  "marcador":        { ico:"⬆", cor:"#8ee6a8", titulo:"Marcador permanente", dur:780 },
  "proteger":        { ico:"🛡", cor:"#7ee7ff", titulo:"Escudo", dur:850 },
  "prevenido":       { ico:"🛡", cor:"#7ee7ff", titulo:"Dano prevenido", dur:760 },
  "cura-jogador":    { ico:"✚", cor:"#8ee6a8", titulo:"Memória", dur:780 },
  "comprar":         { ico:"🂠", cor:"#aee9f7", titulo:"Comprou", dur:720 },
  "buscar":          { ico:"⌕", cor:"#aee9f7", titulo:"Buscou no grimório", dur:1050 },
  "pressagio":       { ico:"👁", cor:"#c9a7ff", titulo:"Presságio", dur:1250 },
  "olhar-topo":      { ico:"👁", cor:"#c9a7ff", titulo:"Topo do grimório", dur:1250 },
  "revelar-mao":     { ico:"👁", cor:"#c9a7ff", titulo:"Mão revelada", dur:1250 },
  "descartar":       { ico:"🗑", cor:"#d8b25c", titulo:"Descartou", dur:720 },
  "exilar":          { ico:"⌦", cor:"#c9a7ff", titulo:"Exilada", dur:820 },
  "devolver-mao":    { ico:"↩", cor:"#aee9f7", titulo:"Voltou pra mão", dur:820 },
  "lenda-duplicada": { ico:"§", cor:"#d8b25c", titulo:"Regra da lenda", dur:900 },
  "destruida":       { ico:"✝", cor:"#ff8f7a", titulo:"Foi pro Arquivo", dur:920 },
  "sacrificio":      { ico:"🕯", cor:"#c9a7ff", titulo:"Sacrifício", dur:1050 },
  "transformar":     { ico:"§", cor:"#ffd76a", titulo:"Transformação única", dur:1450 },
  "canalizar":       { ico:"◆", cor:"#8ee6a8", titulo:"Fonte canalizada", dur:680 },
  "virar-fonte":     { ico:"◆", cor:"#d8b25c", titulo:"Fonte virada", dur:520 },
  "reciclar-fonte":  { ico:"◆", cor:"#7ee7ff", titulo:"Fonte reciclada", dur:650 },
  "desvirar-fontes": { ico:"◆", cor:"#8ee6a8", titulo:"Fontes desviradas", dur:700 },
  "virar-criatura":  { ico:"⟳", cor:"#aee9f7", titulo:"Virada", dur:700 },
  "desvirar":        { ico:"⟲", cor:"#8ee6a8", titulo:"Desvirada", dur:700 },
  "atacar":          { ico:"⚔", cor:"#ff6b5e", titulo:"Atacando", dur:620 },
  "bloquear":        { ico:"🛡", cor:"#38b6d3", titulo:"Bloqueando", dur:620 },
  "vitoria":         { ico:"🏆", cor:"#ffd76a", titulo:"Nocaute", dur:1500 },
};
const IGNORAR = new Set(["log", "fase", "turno"]);

function rectDe(el) {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return r.width && r.height ? { left:r.left, top:r.top, width:r.width, height:r.height } : null;
}
function rectUid(uid) {
  return uid == null ? null : rectDe(document.querySelector(`.unit[data-uid="${uid}"]`));
}
function rectJogador(jogador, zona) {
  const sel = zona === "mao"
    ? (jogador === "ia" ? "#opp-backs" : "#hand")
    : zona === "fontes"
      ? (jogador === "ia" ? "#foe-fontes" : "#fontes")
      : zona === "pilhas" ? "#piles"
      : (jogador === "ia" ? "#life-foe" : "#life-me");
  return rectDe(document.querySelector(sel));
}
function capturar(t, d) {
  return {
    id: ++seq, t, d: { ...d }, n: 1, em: performance.now(),
    rectAlvo: rectUid(d.alvo), rectFonte: rectUid(d.fonte),
    rectVida: rectJogador(d.jogador || d.dono, "vida"),
    rectMao: rectJogador(d.jogador || d.dono, "mao"),
    rectFontes: rectJogador(d.jogador || d.dono, "fontes"),
    rectPilhas: rectJogador(d.jogador || d.dono, "pilhas"),
    danoCombate: suprimirDanoCombate && (t === "dano" || t === "dano-jogador"),
  };
}
const TRIVIAIS = new Set(["jogar","entrar","virar-fonte","reciclar-fonte",
  "canalizar","comprar","desvirar-fontes","atacar","bloquear"]);
function chaveGrupo(e) {
  const d = e.d;
  if (TRIVIAIS.has(e.t)) return `trivial|${e.t}|${d.jogador || d.dono || ""}`;
  if (["proteger","buff","marcador","prevenido","dano"].includes(e.t))
    return `${e.t}|${d.alvo}`;
  if (e.t === "cura-jogador" || e.t === "dano-jogador")
    return `${e.t}|${d.jogador}`;
  return null;
}
function fundir(destino, e) {
  destino.n += e.n || 1;
  destino.d.quantidade = (destino.d.quantidade || 0) + (e.d.quantidade || 0);
  if (e.d.escudo != null) destino.d.escudo = e.d.escudo;
  const nomes = destino.d.nomes || (destino.d.nome ? [destino.d.nome] : []);
  for (const nome of e.d.nomes || (e.d.nome ? [e.d.nome] : []))
    if (!nomes.includes(nome)) nomes.push(nome);
  if (nomes.length) destino.d.nomes = nomes;
  const tempos = destino.d.tempos || (destino.d.tempo ? [destino.d.tempo] : []);
  for (const tempo of e.d.tempos || (e.d.tempo ? [e.d.tempo] : []))
    if (!tempos.includes(tempo)) tempos.push(tempo);
  if (tempos.length) destino.d.tempos = tempos;
  return destino;
}
function enfileirar(e) {
  const chave = chaveGrupo(e);
  if (chave) {
    const igual = fila.find(x => chaveGrupo(x) === chave);
    if (igual && (!TRIVIAIS.has(e.t) || fila.length >= 3)) {
      fundir(igual, e); pintarStack(); return; }
    /* trivial igual ao que já está na tela: só soma no contador,
       sem reiniciar nem enfileirar outro aviso inteiro */
    if (atual && TRIVIAIS.has(e.t) && chaveGrupo(atual) === chave &&
        performance.now() - (atual.inicioExibicao || 0) < 450) {
      fundir(atual, e); pintarStack(atual); return;
    }
  }
  fila.push(e);
  pintarStack();
  processar();
}
function despejarLote() {
  loteTimer = null;
  const eventos = lote; lote = [];
  /* jogar + entrar da mesma carta é um fato só: fica o entrou */
  const entraram = new Set(eventos.filter(e => e.t === "entrar")
    .map(e => `${e.d.jogador || ""}|${e.d.nome || ""}`));
  const grupos = new Map();
  for (const e of eventos) {
    if (e.t === "jogar" && entraram.has(`${e.d.jogador || ""}|${e.d.nome || ""}`))
      continue;
    if (TRIVIAIS.has(e.t)) {
      const chave = chaveGrupo(e);
      if (grupos.has(chave)) { fundir(grupos.get(chave), e); continue; }
      grupos.set(chave, e);
    }
    enfileirar(e); /* importante entra na ordem, sem agrupar nem encurtar */
  }
}
function evento(t, d) {
  d = d || {};
  if (IGNORAR.has(t)) return;
  if (t === "destruida" && recentes.get("sac:" + d.alvo) > performance.now() - 900) return;
  if (t === "sacrificio") recentes.set("sac:" + d.alvo, performance.now());
  lote.push(capturar(t, d));
  /* 140ms juntam a rajada síncrona de uma ação (virar Fontes + jogar +
     entrar + trigger) sem atrasar a leitura de forma perceptível */
  if (!loteTimer) loteTimer = setTimeout(despejarLote, reduced ? 0 : 140);
}
/* Tempo de leitura: piso por importância + ~55ms/caractere do texto
   exibido (≈18 car/s, leitura confortável). Texto curto não some em
   menos de 2,6s; trigger/Tese com texto longo segura até 7,5s. */
const IMPORTANTES = new Set(["habilidade-carta","habilidade","tese","transformar",
  "pressagio","olhar-topo","revelar-mao","buscar","sacrificio","destruida","vitoria"]);
function leituraMs(e) {
  const m = META[e.t] || { titulo:e.t };
  const chars = (m.titulo + " " + detalhe(e)).length;
  if (TRIVIAIS.has(e.t)) /* resumo curto: não rouba a vez do trigger */
    return Math.round(clamp(700 + chars * 12, 750, 1250) * fatorLeitura());
  const CURTOS = new Set(["buff","marcador","proteger","prevenido",
    "cura-jogador","dano-jogador","descartar","virar-criatura","desvirar"]);
  if (CURTOS.has(e.t))
    return Math.round(clamp(1050 + chars * 18, 1150, 1900) * fatorLeitura());
  const piso = IMPORTANTES.has(e.t) ? 2600 : 2000;
  return Math.round(clamp(Math.max(piso, 1150 + chars * 32), piso,
    IMPORTANTES.has(e.t) ? 4300 : 3400) * fatorLeitura());
}
async function processar() {
  if (rodando) return;
  rodando = true;
  const g = geracao;
  while (fila.length && g === geracao) {
    const e = fila.shift();
    atual = e;
    e.inicioExibicao = performance.now();
    e.leitura = leituraMs(e);
    pintarStack(e);
    const inicio = performance.now();
    try {
      /* animação e leitura correm juntas; o aviso só sai quando os
         DOIS terminam — rajada atrás não encurta nada */
      await Promise.all([
        Promise.race([animar(e), sleep(Math.max(e.leitura, 9000))]),
        sleep(reduced ? Math.min(e.leitura, 1200) : e.leitura),
      ]);
    } catch (err) { /* efeito visual nunca quebra a partida */ }
    e.exibidoMs = Math.round(performance.now() - inicio);
    if (g !== geracao) break; /* limpar() no meio: não ressuscita histórico */
    layer.replaceChildren();
    atual = null;
    historico.unshift(e);
    historico = historico.slice(0, 8);
    pintarStack();
    if (fila.length) await sleep(reduced ? 40 : dur(TRIVIAIS.has(e.t) ? 90 : 280));
  }
  rodando = false;
  pintarStack();
  if (fila.length) processar(); /* fila nova após limpar() durante a antiga */
}
function detalhe(e) {
  const d = e.d, quem = d.jogador === "ia" || d.dono === "ia" ? "Oponente · " : "";
  switch (e.t) {
    case "habilidade-carta": {
      const modo = { entrada:"Trigger de entrada", gatilho:"Trigger", passiva:"Passiva",
        transformacao:"Trigger de transformação", intervencao:"Intervenção", episodio:"Episódio" }[d.modo] || "Trigger";
      return `${quem}${modo} — ${d.nome || ""}${d.texto ? " · " + d.texto : ""}`;
    }
    case "habilidade": case "tese": return `${quem}${d.historiador || ""}${d.texto ? " · " + d.texto : ""}`;
    case "dano": return `${d.fonteNome ? d.fonteNome + " → " : ""}${d.nome || "alvo"} sofre ${d.quantidade || 0}`;
    case "dano-jogador": return `${quem}${d.fonteNome ? d.fonteNome + " → " : ""}Memória −${d.quantidade || 0}`;
    case "buff": return `${d.nome || "alvo"} +${d.poder || 0}/+${d.resistencia || 0} até o fim do turno`;
    case "marcador": return `${d.nome || "alvo"} +0/+${d.resistencia || 0} permanente`;
    case "proteger": return `${d.nome || "alvo"} ganha escudo ${d.quantidade || 0}${d.escudo != null ? ` (total ${d.escudo})` : ""}`;
    case "prevenido": return `${d.nome || "alvo"} previne ${d.quantidade || 0} de dano`;
    case "cura-jogador": return `${quem}+${d.quantidade || 0} de Memória`;
    case "comprar": return d.jogador === "ia"
      ? `Oponente compra ${e.n > 1 ? e.n + " cartas" : "uma carta"}`
      : `Você compra ${(d.nomes || [d.nome]).filter(Boolean).join(" · ") || "uma carta"}`;
    case "jogar": return `${quem}${(d.nomes || [d.nome]).filter(Boolean).join(" · ")}`;
    case "entrar": return `${quem}${(d.nomes || [d.nome]).filter(Boolean).join(" · ")} entrou${e.n > 1 ? " (" + e.n + ")" : ""}`;
    case "buscar": return d.jogador === "ia" ? "Oponente busca uma carta" : `Pra tua mão: ${d.nome || ""}`;
    case "pressagio": case "olhar-topo":
      return d.jogador === "ia" ? "Oponente olha o topo" :
        `Topo: ${(d.cartas || [d.nome]).filter(Boolean).join(" · ") || "grimório vazio"}`;
    case "revelar-mao": return `Mão revelada: ${(d.cartas || []).join(" · ") || "vazia"}`;
    case "transformar": return `${d.de || ""} → ${d.para || ""} · full art`;
    case "sacrificio": return `${d.nome || "permanente"} é sacrificada`;
    case "destruida": return `${d.nome || "permanente"} morre e vai pro Arquivo`;
    case "canalizar": return `${quem}${e.n} Fonte(s) canalizada(s)${e.n === 1 && d.tempo ? " · " + d.tempo : ""}`;
    case "virar-fonte": return `${quem}${e.n} Fonte(s) virada(s) por Energia`;
    case "reciclar-fonte": return `${quem}${e.n} Fonte(s) reciclada(s) por Evidência`;
    case "desvirar-fontes": return `${quem}${d.quantidade || 0} Fonte(s) desvirada(s)`;
    case "atacar": return `${quem}${(d.nomes || [d.nome]).filter(Boolean).join(" · ")} ataca${e.n > 1 ? "m (" + e.n + ")" : ""}`;
    case "bloquear": return `${quem}${(d.nomes || [d.nome]).filter(Boolean).join(" · ")} bloqueia${e.n > 1 ? "m (" + e.n + ")" : ""}`;
    case "vitoria": return d.vencedor === "voce" ? "Você vence a partida" : "Oponente vence a partida";
    default: return `${quem}${d.nome || d.historiador || d.texto || "efeito resolvido"}`;
  }
}
const esc = t => String(t ?? "").replace(/[&<>"']/g,
  c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
function chipHTML(e, classe, dur) {
  const m = META[e.t] || { ico:"✦", cor:"#e8c877", titulo:e.t };
  const nomeImg = e.t === "transformar" ? e.d.para : e.d.nome;
  const esconder = (e.t === "comprar" || e.t === "buscar" ||
    e.t === "pressagio" || e.t === "olhar-topo") && e.d.jogador === "ia";
  const visual = nomeImg && !esconder
    ? `<img src="${imgCarta(nomeImg)}" alt="">`
    : `<span class="fx-ico">${m.ico}</span>`;
  return `<div class="fx-chip ${classe}${e.d.jogador === "ia" || e.d.dono === "ia" ? " ia" : ""}"
    style="--fx-cor:${m.cor};--fx-dur:${dur || 0}ms">
    ${visual}<span><b>${esc(m.titulo)}</b><small>${esc(detalhe(e))}</small></span>
    ${e.n > 1 ? `<span class="fx-count">×${e.n}</span>` : ""}</div>`;
}
function pintarStack(eAtual) {
  /* Uma notificação por vez em destaque (a da vez, com barra do tempo
     de leitura), quantas esperam atrás e o histórico recente embaixo —
     nada de 4 avisos disputando leitura ao mesmo tempo. */
  const e = eAtual || atual;
  const recentes = historico.slice(0, historicoAberto ? 8 : 2);
  stack.innerHTML =
    (e ? chipHTML(e, "fx-atual", e.leitura || leituraMs(e)) : "") +
    (e ? `<div class="fx-pause-hint">${pausado ? "⏸ Pausado pra ler — mouse fora / toque retoma" : "Passe o mouse ou toque pra pausar e ler"}</div>` : "") +
    (fila.length ? `<div class="fx-queue-more">+${fila.length} aviso(s) na fila — um por vez, sem pressa</div>` : "") +
    (historico.length ? `<div class="fx-historico${historicoAberto ? " aberto" : ""}">
       <button type="button" class="fx-historico-btn" aria-expanded="${historicoAberto}">
         🕘 Recentes (${historico.length}) ${historicoAberto ? "▾" : "▸"}</button>
       ${recentes.map(h => chipHTML(h, "fx-recente", 0)).join("")}
     </div>` : "");
  const btn = stack.querySelector(".fx-historico-btn");
  if (btn) btn.addEventListener("click", () => {
    historicoAberto = !historicoAberto; pintarStack();
  });
  const primeiro = stack.querySelector(".fx-atual");
  if (primeiro && e && !reduced && e._pintado !== e.id) {
    e._pintado = e.id;
    primeiro.animate([{ transform:"translateX(-28px) scale(.94)", opacity:0 },
      { transform:"translateX(0) scale(1)", opacity:1 }],
      { duration:300, easing:"cubic-bezier(.2,.9,.3,1.2)" });
  }
}
function centro(r) {
  return r ? { x:r.left + r.width / 2, y:r.top + r.height / 2 }
    : { x:innerWidth / 2, y:innerHeight / 2 };
}
function rectAtual(e) {
  return rectUid(e.d.alvo) || e.rectAlvo ||
    (["cura-jogador","dano-jogador"].includes(e.t)
      ? rectJogador(e.d.jogador, "vida") || e.rectVida : null);
}
function por(cor, el) { el.style.setProperty("--fx-cor", cor); layer.appendChild(el); return el; }
function clone(nome, r, cor, verso) {
  const img = document.createElement("img");
  img.className = "fx-clone"; img.alt = "";
  img.src = verso ? "img/verso.jpg" : imgCarta(nome);
  const w = r ? clamp(r.width, 54, 190) : 118, h = w * 1.4;
  Object.assign(img.style, {
    left:((r ? r.left + r.width / 2 : innerWidth / 2) - w / 2) + "px",
    top:((r ? r.top + r.height / 2 : innerHeight / 2) - h / 2) + "px",
    width:w + "px", height:h + "px" });
  return por(cor, img);
}
function anel(r, cor, escudo) {
  const c = centro(r), size = r ? Math.max(r.width, r.height) * 1.22 : 130;
  const el = document.createElement("span");
  el.className = escudo ? "fx-shield" : "fx-ring";
  Object.assign(el.style, { left:(c.x - size / 2) + "px", top:(c.y - size / 2) + "px",
    width:size + "px", height:size + "px" });
  return por(cor, el);
}
function rotulo(texto, r, cor, dy) {
  const c = centro(r), el = document.createElement("span");
  el.className = "fx-label"; el.textContent = texto;
  el.style.left = clamp(c.x, 90, innerWidth - 90) + "px";
  el.style.top = clamp(c.y + (dy || -54), 54, innerHeight - 44) + "px";
  return por(cor, el);
}
function particulas(r, cor, n) {
  if (reduced) return;
  const c = centro(r);
  for (let i = 0; i < (n || 14); i++) {
    const p = document.createElement("span"); p.className = "fx-particle";
    p.style.left = c.x + "px"; p.style.top = c.y + "px";
    por(cor, p);
    const a = (i / (n || 14)) * Math.PI * 2 + Math.random() * .35;
    const dist = 46 + Math.random() * 78;
    p.animate([{ transform:"translate(-50%,-50%) scale(1)", opacity:1 },
      { transform:`translate(${Math.cos(a) * dist - 3}px,${Math.sin(a) * dist - 28}px) scale(.25)`, opacity:0 }],
      { duration:dur(620 + Math.random() * 260), easing:"cubic-bezier(.15,.8,.3,1)" });
  }
}
async function pulsoAlvo(e, texto, opts) {
  opts = opts || {};
  const m = META[e.t] || { cor:"#e8c877" }, r = rectAtual(e);
  const ring = anel(r, m.cor, opts.escudo);
  const label = texto ? rotulo(texto, r, m.cor, opts.dy) : null;
  particulas(r, m.cor, opts.particulas || 14);
  const el = e.d.alvo != null && document.querySelector(`.unit[data-uid="${e.d.alvo}"]`);
  if (el && !reduced) el.animate(opts.tremer
    ? [{ transform:"translateX(0)" }, { transform:"translateX(-7px) rotate(-1.4deg)" },
       { transform:"translateX(7px) rotate(1.4deg)" }, { transform:"translateX(0)" }]
    : [{ transform:"scale(1)" }, { transform:"scale(1.09)" }, { transform:"scale(1)" }],
    { duration:dur(460), easing:"ease-out" });
  if (!reduced) {
    ring.animate([{ transform:"scale(.45)", opacity:1 },
      { transform:"scale(1.28)", opacity:0 }], { duration:dur(650), easing:"ease-out" });
    if (label) label.animate([
      { transform:"translate(-50%,-50%) scale(.72)", opacity:0 },
      { transform:"translate(-50%,-72%) scale(1.08)", opacity:1, offset:.28 },
      { transform:"translate(-50%,-118%) scale(1)", opacity:0 }],
      { duration:dur(820), easing:"ease-out" });
  }
  await sleep(620);
}
async function voarClone(nome, de, para, cor, opts) {
  opts = opts || {};
  const img = clone(nome, de, cor, opts.verso);
  const a = centro(de), b = centro(para);
  const dx = b.x - a.x, dy = b.y - a.y;
  if (!reduced) img.animate([
    { transform:"translate(0,18px) rotate(-5deg) scale(.82)", opacity:0 },
    { transform:"translate(0,0) rotate(0deg) scale(1)", opacity:1, offset:.22 },
    { transform:`translate(${dx * .72}px,${dy * .72 - 34}px) rotate(4deg) scale(.94)`, opacity:1, offset:.72 },
    { transform:`translate(${dx}px,${dy}px) rotate(0deg) scale(${opts.escalaFinal || .58})`,
      opacity:opts.sumir === false ? 1 : 0 }],
    { duration:dur(760), easing:"cubic-bezier(.25,.8,.3,1)" });
  await sleep(720);
  img.remove();
}
async function revelar(e, nomes, titulo) {
  const m = META[e.t] || { cor:"#c9a7ff" };
  const wrap = document.createElement("div"); wrap.className = "fx-reveal";
  wrap.style.setProperty("--fx-cor", m.cor);
  const lista = (nomes || []).filter(Boolean).slice(0, 4);
  wrap.style.setProperty("--fx-n", String(Math.max(1, lista.length)));
  wrap.innerHTML = (lista.length ? lista : [null]).map(nome =>
    `<figure><img src="${nome ? imgCarta(nome) : "img/verso.jpg"}" alt="">
     <figcaption>${esc(titulo)}${nome ? " · " + esc(nome) : ""}</figcaption></figure>`).join("");
  layer.appendChild(wrap);
  if (!reduced) wrap.animate([
    { transform:"translate(-50%,-42%) rotateY(-55deg) scale(.9)", opacity:0, offset:0 },
    { transform:"translate(-50%,-50%) rotateY(0deg) scale(1)", opacity:1, offset:.07 },
    { transform:"translate(-50%,-50%) scale(1)", opacity:1, offset:.92 },
    { transform:"translate(-50%,-56%) scale(.96)", opacity:0, offset:1 }],
    { duration:Math.max(dur(1500), e.leitura || 0), easing:"linear" });
  particulas(null, m.cor, 18);
  await sleep(Math.max(dur(1400), (e.leitura || 0) - 120));
  wrap.remove();
}
async function major(e, nome, titulo, texto) {
  const m = META[e.t] || { cor:"#ffd76a" };
  const wrap = document.createElement("div"); wrap.className = "fx-major";
  wrap.style.setProperty("--fx-cor", m.cor);
  wrap.innerHTML = `${nome ? `<img src="${imgCarta(nome)}" alt="">` : ""}
    <div class="fx-major-title">${esc(titulo)}</div>${texto ? `<small>${esc(texto)}</small>` : ""}`;
  layer.appendChild(wrap);
  particulas(null, m.cor, 26);
  if (!reduced) wrap.animate([
    { transform:"translate(-50%,-44%) rotateY(-55deg) scale(.88)", opacity:0, offset:0 },
    { transform:"translate(-50%,-50%) rotateY(0deg) scale(1)", opacity:1, offset:.07 },
    { transform:"translate(-50%,-50%) scale(1)", opacity:1, offset:.92 },
    { transform:"translate(-50%,-56%) scale(.96)", opacity:0, offset:1 }],
    { duration:Math.max(dur(1320), e.leitura || 0), easing:"linear" });
  await sleep(Math.max(dur(1220), (e.leitura || 0) - 120));
  wrap.remove();
}
async function animar(e) {
  const d = e.d, m = META[e.t] || { cor:"#e8c877", dur:800 };
  /* render() da ação já aconteceu: dá um frame pra achar o alvo novo */
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  switch (e.t) {
    case "entrar": case "jogar": {
      const r = rectAtual(e);
      if (r) {
        const img = clone(d.nome, r, m.cor);
        if (!reduced) img.animate([
          { transform:"translateY(54px) rotate(-6deg) scale(.78)", opacity:0 },
          { transform:"translateY(-12px) rotate(1deg) scale(1.1)", opacity:1, offset:.55 },
          { transform:"translateY(0) scale(1)", opacity:0 }],
          { duration:dur(720), easing:"cubic-bezier(.2,.9,.3,1.15)" });
        anel(r, m.cor); particulas(r, m.cor, 12);
        await sleep(dur(680)); img.remove();
      } else await major(e, d.nome, e.t === "entrar" ? "✦ ENTROU" : "🃏 " + d.nome, detalhe(e));
      break;
    }
    case "habilidade-carta":
      await major(e, d.nome,
        d.modo === "entrada" ? "✦ TRIGGER DE ENTRADA" :
        d.modo === "gatilho" ? "✦ TRIGGER" :
        d.modo === "transformacao" ? "§ TRIGGER DE TRANSFORMAÇÃO" : "✦ " + d.nome,
        d.texto || detalhe(e));
      break;
    case "habilidade": case "tese":
      await major(e, null, `${m.ico} ${(d.historiador || "").toUpperCase()}`, d.texto || detalhe(e));
      break;
    case "transformar":
      await major(e, d.para, "§ TRANSFORMAÇÃO ÚNICA", `${d.de} → ${d.para}`);
      await pulsoAlvo(e, "§ MITO", { particulas:24 });
      break;
    case "pressagio": case "olhar-topo":
      if (d.jogador === "ia") await pulsoAlvo(e, "👁 TOPO", {});
      else await revelar(e, d.cartas || [d.nome], "👁 TOPO");
      break;
    case "revelar-mao":
      await revelar(e, d.cartas, "👁 REVELADA");
      break;
    case "buscar":
      if (d.jogador === "ia") await voarClone(null, e.rectPilhas, e.rectMao, m.cor, { verso:true });
      else await revelar(e, [d.nome], "⌕ BUSCADA");
      break;
    case "comprar": {
      const de = e.rectPilhas, para = rectJogador(d.jogador, "mao") || e.rectMao;
      await voarClone(d.nome, de, para, m.cor, { verso:d.jogador === "ia" });
      if (e.n > 1) await pulsoAlvo(e, `🂠 ×${e.n}`, {});
      break;
    }
    case "dano": case "dano-jogador": {
      const alvo = rectAtual(e);
      const fonte = rectUid(d.fonte) || e.rectFonte;
      if (fonte && alvo && !e.danoCombate && !reduced) {
        const a = centro(fonte), b = centro(alvo);
        const beam = document.createElement("span"); beam.className = "fx-beam";
        const dist = Math.hypot(b.x - a.x, b.y - a.y);
        Object.assign(beam.style, { left:a.x + "px", top:a.y + "px", width:dist + "px",
          transform:`rotate(${Math.atan2(b.y - a.y, b.x - a.x)}rad)` });
        por(m.cor, beam);
        const orb = document.createElement("span"); orb.className = "fx-orb";
        orb.style.left = (a.x - 9) + "px"; orb.style.top = (a.y - 9) + "px";
        por(m.cor, orb);
        orb.animate([{ transform:"translate(0,0) scale(.7)", opacity:1 },
          { transform:`translate(${b.x - a.x}px,${b.y - a.y}px) scale(1.25)`, opacity:1 }],
          { duration:dur(430), easing:"cubic-bezier(.3,.7,.4,1)" });
        beam.animate([{ opacity:0 }, { opacity:1, offset:.35 }, { opacity:0 }],
          { duration:dur(560) });
        await sleep(dur(430));
        beam.remove(); orb.remove();
      }
      await pulsoAlvo(e, `−${d.quantidade || 0}${e.t === "dano-jogador" ? " Memória" : ""}`,
        { tremer:true, particulas:18 });
      break;
    }
    case "buff":
      await pulsoAlvo(e, `⬆ +${d.poder || 0}/+${d.resistencia || 0}`, {}); break;
    case "marcador":
      await pulsoAlvo(e, `⬆ +0/+${d.resistencia || 0} permanente`, {}); break;
    case "proteger":
      await pulsoAlvo(e, `🛡 ESCUDO ${d.escudo != null ? d.escudo : d.quantidade || 0}`,
        { escudo:true, particulas:16 }); break;
    case "prevenido":
      await pulsoAlvo(e, `🛡 PREVENIU ${d.quantidade || 0}`, { escudo:true }); break;
    case "cura-jogador":
      await pulsoAlvo(e, `✚ +${d.quantidade || 0} Memória`, {}); break;
    case "sacrificio": case "destruida": {
      const r = e.rectAlvo || rectAtual(e);
      const img = clone(d.nome, r, m.cor);
      anel(r, m.cor); particulas(r, m.cor, 22);
      rotulo(e.t === "sacrificio" ? "🕯 SACRIFICADA" : "✝ ARQUIVO", r, m.cor, -58);
      if (!reduced) img.animate([
        { transform:"scale(1.06)", opacity:1, filter:"grayscale(0)" },
        { transform:"translateY(18px) rotate(-4deg) scale(.96)", opacity:.92,
          filter:"grayscale(.75) brightness(.72)", offset:.45 },
        { transform:"translateY(92px) rotate(7deg) scale(.62)", opacity:0,
          filter:"grayscale(1) brightness(.45)" }],
        { duration:dur(900), easing:"cubic-bezier(.3,.7,.4,1)" });
      await sleep(dur(860)); img.remove();
      break;
    }
    case "descartar": case "exilar": case "devolver-mao": case "lenda-duplicada": {
      const de = e.rectAlvo || e.rectMao;
      const para = e.t === "devolver-mao" ? (rectJogador(d.dono, "mao") || e.rectMao)
        : e.rectPilhas;
      await voarClone(d.nome, de, para, m.cor, {});
      break;
    }
    case "canalizar": case "virar-fonte": case "reciclar-fonte": case "desvirar-fontes": {
      const r = rectJogador(d.jogador, "fontes") || e.rectFontes;
      if (d.tempo) {
        const img = document.createElement("img");
        img.className = "fx-clone"; img.src = imgFonte(d.tempo); img.alt = "";
        const c = centro(r), w = 82;
        Object.assign(img.style, { left:(c.x - w / 2) + "px", top:(c.y - w * .7) + "px",
          width:w + "px", height:(w * 1.4) + "px" });
        por(m.cor, img);
        if (!reduced) img.animate([
          { transform:"translateY(34px) rotate(-7deg) scale(.8)", opacity:0 },
          { transform:"translateY(-8px) rotate(2deg) scale(1.06)", opacity:1, offset:.55 },
          { transform:"translateY(0) scale(.9)", opacity:0 }],
          { duration:dur(680), easing:"ease-out" });
        await sleep(dur(640)); img.remove();
      }
      await pulsoAlvo({ ...e, d:{ ...d, alvo:null } },
        e.t === "canalizar" ? `◆ FONTE${e.n > 1 ? " ×" + e.n : ""}` :
        e.t === "reciclar-fonte" ? "◆ EVIDÊNCIA" : "◆ ENERGIA", {});
      break;
    }
    case "virar-criatura": case "desvirar": {
      const r = rectAtual(e), img = clone(d.nome, r, m.cor);
      if (!reduced) img.animate([
        { transform:"rotate(0deg) scale(1.04)", opacity:1 },
        { transform:`rotate(${e.t === "virar-criatura" ? 90 : -90}deg) scale(1.02)`, opacity:.95, offset:.62 },
        { transform:`rotate(${e.t === "virar-criatura" ? 90 : 0}deg) scale(.96)`, opacity:0 }],
        { duration:dur(720), easing:"cubic-bezier(.25,.85,.3,1)" });
      rotulo(e.t === "virar-criatura" ? "⟳ VIRADA" : "⟲ DESVIRADA", r, m.cor, -54);
      await sleep(dur(680)); img.remove();
      break;
    }
    case "atacar": await pulsoAlvo(e, `⚔ ATACANDO${e.n > 1 ? " ×" + e.n : ""}`, { tremer:true }); break;
    case "bloquear": await pulsoAlvo(e, `🛡 BLOQUEIA${e.n > 1 ? " ×" + e.n : ""}`, {}); break;
    case "vitoria":
      await major(e, null, d.vencedor === "voce" ? "🏆 NOCAUTE!" : "💀 NOCAUTE", detalhe(e));
      break;
    default:
      if (d.nome) await major(e, d.nome, "✦ " + d.nome, d.texto || detalhe(e));
      else await pulsoAlvo(e, m.ico + " EFEITO", {});
  }
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { pausado = pausadoPorToque = false; layer.replaceChildren(); pintarStack(); }
});
window.AcervoEfeitos = {
  evento,
  enfileirar: lista => (lista || []).forEach(([t, d]) => evento(t, d)),
  suprimirDanoCombate: v => { suprimirDanoCombate = !!v; },
  limpar: () => { geracao++; fila = []; lote = []; clearTimeout(loteTimer); loteTimer = null; historico = []; atual = null;
    pausado = pausadoPorToque = false; layer.replaceChildren(); pintarStack(); },
  leituraMs: (t, d) => leituraMs({ t, d: d || {}, n: 1 }),
  get atual() { return atual && { tipo: atual.t, detalhe: detalhe(atual),
    leituraMs: atual.leitura }; },
  get historico() { return historico.map(h => ({ tipo: h.t,
    titulo: (META[h.t] || {}).titulo || h.t, detalhe: detalhe(h),
    exibidoMs: h.exibidoMs })); },
  pausar: v => definirPausa(!!v, !!v),
  get pausado() { return pausado; },
  definirVelocidade,
  get velocidadeNotificacoes() { return velocidadePref; },
  get fila() { return fila.length + lote.length; },
  get rodando() { return rodando; },
};
})();
