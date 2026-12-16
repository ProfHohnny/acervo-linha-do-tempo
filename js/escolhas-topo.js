/* § ACERVO — UI das escolhas de topo/busca do motor.
   Presságio (manter no topo / mandar pro fundo + ordem), Catálogo
   (ordenar o topo), Escavação (deixar ou pegar e descartar outra),
   buscar no grimório (escolher ou não buscar) e mão revelada.
   O motor pausa em estado.escolhaPendente; aqui o jogador clica e
   resolverEscolha() continua o efeito. Sem clique, nada resolve. */
(function () {
"use strict";
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const slug = n => String(n || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const escHTML = s => String(s ?? "").replace(/[&<>"']/g,
  c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const imgCarta = nome => `img/cartas/${slug(nome)}.jpg`;
const jogo = () => window.AcervoUIV2 && window.AcervoUIV2.jogo;

const raiz = document.createElement("div");
raiz.id = "escolha-topo";
raiz.setAttribute("role", "dialog");
raiz.setAttribute("aria-modal", "true");
raiz.setAttribute("aria-labelledby", "esc-titulo");
document.body.appendChild(raiz);

let atualId = null, fechando = false, local = null;

function custoNum(nome) {
  const c = jogo() && jogo().cartaDe(nome);
  const m = String((c && c.custo_v2) || "0").match(/(\d+)?\s*\+?\s*(◆*)/);
  return m ? (+(m[1] || 0) + m[2].length) : 0;
}
function cartaHTML(inst, opcoes) {
  const o = opcoes || {};
  const c = jogo().cartaDe(inst.nome) || {};
  const meta = [c.tempo, c.tipo_v2, c.custo_v2 ? `custo ${c.custo_v2}` : null,
    c.tipo_v2 === "Personagem" ? `Poder ${c.poder} / Resistência ${c.resistencia}` : null]
    .filter(Boolean).join(" · ");
  const miolo = `
    ${o.badge ? `<span class="esc-badge">${escHTML(o.badge)}</span>` : ""}
    <img src="${imgCarta(inst.nome)}" alt="${escHTML(inst.nome)}">
    <span class="esc-cap"><b>${escHTML(inst.nome)}</b>
      <small>${escHTML(meta)}</small>
      ${c.keywords ? `<small>${escHTML(c.keywords)}</small>` : ""}
      ${o.texto && c.texto_v2 ? `<small>${escHTML(c.texto_v2)}</small>` : ""}
    </span>`;
  return `<div class="esc-carta${o.classe ? " " + o.classe : ""}"
      style="animation-delay:${(o.indice || 0) * 90}ms" data-uid="${inst.uid}">
    ${o.botao === false ? `<div>${miolo}</div>`
      : `<button type="button" data-esc-carta="${inst.uid}"
          aria-pressed="${!!o.pressionado}"
          aria-label="${escHTML(o.rotulo || inst.nome)}">${miolo}</button>`}
    ${o.ordem ? `<div class="esc-ordem">
      <button type="button" data-esc-mover="-1" data-uid="${inst.uid}"
        ${o.primeira ? "disabled" : ""} aria-label="Comprar ${escHTML(inst.nome)} mais cedo">←</button>
      <button type="button" data-esc-mover="1" data-uid="${inst.uid}"
        ${o.ultima ? "disabled" : ""} aria-label="Comprar ${escHTML(inst.nome)} mais tarde">→</button>
    </div>` : ""}
  </div>`;
}
function cabecalho(esc, resumo) {
  return `<div class="esc-kicker">👁 Escolha antes de continuar</div>
    <h2 id="esc-titulo">${escHTML(esc.titulo)}</h2>
    ${esc.fonteNome && !String(esc.titulo).startsWith(esc.fonteNome)
      ? `<div class="esc-fonte">${escHTML(esc.fonteNome)}</div>` : ""}
    <p class="esc-instrucao">${escHTML(esc.instrucao || "")}</p>
    <div class="esc-resumo" role="status">${escHTML(resumo || "")}</div>`;
}
function pintar() {
  const j = jogo(), esc = j && j.estado.escolhaPendente;
  if (!esc || esc.id !== atualId) return;
  let html = "";
  if (esc.tipo === "pressagio") {
    const topo = local.ordem.filter(uid => !local.fundo.has(uid));
    const fundo = local.ordem.filter(uid => local.fundo.has(uid));
    const resumo = esc.permitirFundo
      ? `${topo.length} no topo${topo.length ? ` (próxima: ${nomeDe(topo[0])})` : ""} · ${fundo.length} no fundo`
      : `Ordem de compra: ${topo.map(uid => nomeDe(uid)).join(" → ")}`;
    html = cabecalho(esc, resumo) + `<div class="esc-cartas">` +
      local.ordem.map((uid, i) => {
        const inst = esc.cartas.find(c => c.uid === uid);
        const noFundo = local.fundo.has(uid);
        const posTopo = topo.indexOf(uid);
        return cartaHTML(inst, { indice: i, ordem: esc.cartas.length > 1,
          primeira: i === 0, ultima: i === local.ordem.length - 1,
          classe: noFundo ? "fundo" : "", pressionado: noFundo,
          badge: noFundo ? "⬇ FUNDO DO GRIMÓRIO"
            : esc.permitirFundo ? `⬆ TOPO · ${posTopo + 1}ª a comprar`
            : posTopo === 0 ? "⬆ PRÓXIMA COMPRA" : `⬆ TOPO · ${posTopo + 1}ª`,
          rotulo: esc.permitirFundo
            ? `${inst.nome}. Tocar para ${noFundo ? "manter no topo" : "mandar pro fundo"}`
            : inst.nome });
      }).join("") + `</div>
      <div class="esc-acoes">
        ${esc.permitirFundo ? `<button type="button" data-esc-acao="tudo-topo">Manter tudo no topo</button>
        <button type="button" data-esc-acao="tudo-fundo">Mandar tudo pro fundo</button>` : ""}
        <button type="button" class="principal" data-esc-acao="confirmar">
          ✓ Confirmar ${esc.permitirFundo ? "Presságio" : "ordem do topo"}</button>
      </div>`;
  } else if (esc.tipo === "escavacao") {
    const inst = esc.cartas[0];
    if (local.etapa === "topo") {
      html = cabecalho(esc, `Topo do grimório: ${inst.nome}`) +
        `<div class="esc-cartas">${cartaHTML(inst, { texto: true,
          badge: "⬆ CARTA DO TOPO", rotulo: inst.nome })}</div>
        <div class="esc-acoes">
          <button type="button" data-esc-acao="deixar">Deixar no topo</button>
          <button type="button" class="principal" data-esc-acao="pegar"
            ${esc.mao.length ? "" : "disabled"}>
            Pegar pra mão e descartar outra${esc.mao.length ? "" : " (mão vazia)"}</button>
        </div>`;
    } else {
      html = cabecalho(esc, local.descartarUid
          ? `Descartar: ${nomeDe(local.descartarUid, esc.mao)}`
          : "Escolhe a carta que tu descartas") +
        `<p class="esc-instrucao">Tu pegas <b>${escHTML(inst.nome)}</b>. Agora toca na carta da tua mão que vai pro Arquivo.</p>
        <div class="esc-grade">${esc.mao.map((c, i) => cartaHTML(c, {
          indice: i, classe: local.descartarUid === c.uid ? "sel" : "",
          pressionado: local.descartarUid === c.uid,
          badge: local.descartarUid === c.uid ? "🗑 DESCARTAR" : "",
          rotulo: `Descartar ${c.nome}` })).join("")}</div>
        <div class="esc-acoes">
          <button type="button" data-esc-acao="voltar">← Voltar</button>
          <button type="button" class="principal" data-esc-acao="confirmar-escavacao"
            ${local.descartarUid ? "" : "disabled"}>✓ Pegar ${escHTML(inst.nome)}</button>
        </div>`;
    }
  } else if (esc.tipo === "buscar") {
    const filtro = (local.filtro || "").trim().toLowerCase();
    const opcoes = [...esc.opcoes]
      .sort((a, b) => custoNum(a.nome) - custoNum(b.nome) || a.nome.localeCompare(b.nome))
      .filter(c => !filtro || c.nome.toLowerCase().includes(filtro));
    html = cabecalho(esc, esc.opcoes.length
        ? `${esc.opcoes.length} carta(s) elegível(is) no grimório` +
          (local.selUid ? ` · escolhida: ${nomeDe(local.selUid, esc.opcoes)}` : "")
        : "Nenhuma carta elegível no grimório") +
      (esc.opcoes.length > 8
        ? `<input class="esc-busca-filtro" data-esc-filtro type="search"
             placeholder="Filtrar por nome…" value="${escHTML(local.filtro || "")}"
             aria-label="Filtrar cartas da busca por nome">` : "") +
      (opcoes.length
        ? `<div class="esc-grade">${opcoes.map((c, i) => cartaHTML(c, {
            indice: Math.min(i, 10), texto: true,
            classe: local.selUid === c.uid ? "sel" : "",
            pressionado: local.selUid === c.uid,
            badge: local.selUid === c.uid ? "🔎 PRA TUA MÃO" : "",
            rotulo: `Buscar ${c.nome}` })).join("")}</div>`
        : `<div class="esc-vazio">${esc.opcoes.length
            ? "Nenhuma carta com esse nome." : "O grimório não tem carta elegível — confirma pra embaralhar."}</div>`) +
      `<div class="esc-acoes">
        <button type="button" data-esc-acao="nao-buscar">Não buscar nada</button>
        <button type="button" class="principal" data-esc-acao="confirmar-busca"
          ${local.selUid || !esc.opcoes.length ? "" : "disabled"}>
          ${local.selUid ? `✓ Buscar ${escHTML(nomeDe(local.selUid, esc.opcoes))}` : "✓ Embaralhar e continuar"}</button>
      </div>`;
  } else if (esc.tipo === "revelar-mao") {
    html = cabecalho(esc, esc.cartas.length
        ? `${esc.cartas.length} carta(s) na mão da oponente` : "Mão vazia") +
      (esc.cartas.length
        ? `<div class="esc-cartas">${esc.cartas.map((c, i) =>
            cartaHTML(c, { indice: i, botao: false, texto: true })).join("")}</div>`
        : `<div class="esc-vazio">Nada pra revelar.</div>`) +
      `<div class="esc-acoes"><button type="button" class="principal"
        data-esc-acao="continuar">✓ Vi a mão — continuar</button></div>`;
  }
  raiz.innerHTML = `<div class="esc-panel">${html}</div>`;
  raiz.classList.add("open");
  ligar(esc);
}
function nomeDe(uid, lista) {
  const j = jogo(), esc = j && j.estado.escolhaPendente;
  const fonte = Array.isArray(lista) ? lista : (esc && (esc.cartas || esc.opcoes)) || [];
  const inst = fonte.find(c => c.uid === uid);
  return inst ? inst.nome : "";
}
function animarCarta(uid, fundo) {
  const el = raiz.querySelector(`.esc-carta[data-uid="${uid}"]`);
  if (!el || reduced) return;
  el.animate([
    { transform: "translateY(0) rotateY(0) scale(1)" },
    { transform: `translateY(${fundo ? 26 : -18}px) rotateY(38deg) scale(.96)`, offset: .45 },
    { transform: "translateY(0) rotateY(0) scale(1)" },
  ], { duration: 340, easing: "cubic-bezier(.2,.9,.3,1.2)" });
}
async function resolver(resposta) {
  const j = jogo(), esc = j && j.estado.escolhaPendente;
  if (!esc || fechando) return;
  fechando = true;
  raiz.classList.add("saindo");
  if (window.AcervoSom) AcervoSom.tocar(esc.tipo === "buscar" ? "buscar" : "carta");
  await new Promise(r => setTimeout(r, reduced ? 0 : 190));
  const ok = j.resolverEscolha({ id: esc.id, ...resposta });
  raiz.classList.remove("saindo");
  fechando = false;
  if (!ok) { pintar(); return; }
  atualId = null; local = null;
  if (window.AcervoUIV2) window.AcervoUIV2.render();
  sincronizar(); /* próxima escolha encadeada abre na hora */
  if (!j.estado.escolhaPendente && window.AcervoUIV2 &&
      window.AcervoUIV2.retomarAposEscolha)
    window.AcervoUIV2.retomarAposEscolha();
}
function ligar(esc) {
  raiz.querySelectorAll("[data-esc-carta]").forEach(b => b.onclick = () => {
    const uid = +b.dataset.escCarta;
    if (esc.tipo === "pressagio") {
      if (!esc.permitirFundo) return;
      local.fundo.has(uid) ? local.fundo.delete(uid) : local.fundo.add(uid);
      pintar(); animarCarta(uid, local.fundo.has(uid));
    } else if (esc.tipo === "escavacao" && local.etapa === "descartar") {
      local.descartarUid = uid; pintar(); animarCarta(uid, true);
    } else if (esc.tipo === "buscar") {
      local.selUid = local.selUid === uid ? null : uid;
      pintar(); animarCarta(uid, false);
    }
  });
  raiz.querySelectorAll("[data-esc-mover]").forEach(b => b.onclick = () => {
    const uid = +b.dataset.uid, i = local.ordem.indexOf(uid);
    const k = i + (+b.dataset.escMover);
    if (i < 0 || k < 0 || k >= local.ordem.length) return;
    [local.ordem[i], local.ordem[k]] = [local.ordem[k], local.ordem[i]];
    pintar(); animarCarta(uid, false);
  });
  const filtro = raiz.querySelector("[data-esc-filtro]");
  if (filtro) filtro.oninput = () => {
    local.filtro = filtro.value;
    const pos = filtro.selectionStart;
    pintar();
    const novo = raiz.querySelector("[data-esc-filtro]");
    if (novo) { novo.focus(); novo.setSelectionRange(pos, pos); }
  };
  raiz.querySelectorAll("[data-esc-acao]").forEach(b => b.onclick = () => {
    const acao = b.dataset.escAcao;
    if (acao === "tudo-topo") { local.fundo.clear(); pintar(); }
    else if (acao === "tudo-fundo") {
      local.fundo = new Set(local.ordem); pintar();
    } else if (acao === "confirmar") {
      resolver({ topo: local.ordem.filter(uid => !local.fundo.has(uid)),
        fundo: local.ordem.filter(uid => local.fundo.has(uid)) });
    } else if (acao === "deixar") resolver({ acao: "topo" });
    else if (acao === "pegar") { local.etapa = "descartar"; pintar(); }
    else if (acao === "voltar") {
      local.etapa = "topo"; local.descartarUid = null; pintar();
    } else if (acao === "confirmar-escavacao") {
      resolver({ acao: "mao", descartarUid: local.descartarUid });
    } else if (acao === "nao-buscar") resolver({ uid: null });
    else if (acao === "confirmar-busca") resolver({ uid: local.selUid });
    else if (acao === "continuar") resolver({});
  });
}
function sincronizar() {
  const j = jogo(), esc = j && j.estado && j.estado.escolhaPendente;
  if (!esc) {
    if (!fechando) { raiz.classList.remove("open"); raiz.innerHTML = ""; }
    atualId = null; local = null;
    return;
  }
  if (esc.id === atualId) return;
  atualId = esc.id;
  local = esc.tipo === "pressagio"
    ? { ordem: esc.cartas.map(c => c.uid), fundo: new Set() }
    : esc.tipo === "escavacao" ? { etapa: "topo", descartarUid: null }
    : esc.tipo === "buscar" ? { selUid: null, filtro: "" } : {};
  if (window.AcervoSom) AcervoSom.tocar("buscar");
  const insp = document.querySelector("#inspector");
  if (insp) insp.classList.remove("open", "preview");
  pintar();
  const foco = raiz.querySelector(".esc-acoes .principal:not(:disabled)") ||
    raiz.querySelector("[data-esc-carta]");
  if (foco) foco.focus({ preventScroll: true });
}
raiz.addEventListener("keydown", e => {
  if (e.key === "Escape") { e.preventDefault(); return; } /* escolha é obrigatória */
  if (e.key !== "Tab") return;
  const focaveis = [...raiz.querySelectorAll(
    "button:not(:disabled),input")].filter(el => el.offsetParent !== null);
  if (!focaveis.length) return;
  const primeiro = focaveis[0], ultimo = focaveis[focaveis.length - 1];
  if (e.shiftKey && document.activeElement === primeiro) {
    e.preventDefault(); ultimo.focus();
  } else if (!e.shiftKey && document.activeElement === ultimo) {
    e.preventDefault(); primeiro.focus();
  }
});
setInterval(sincronizar, 140);
window.AcervoEscolhasTopo = { sincronizar,
  get aberta() { return raiz.classList.contains("open"); },
  get idAtual() { return atualId; } };
})();
