# Acervo — jogo funcional: contrato entre os agentes

Base: `../jogar.html` (protótipo já funcional), `../DESIGN-v0.5.md`,
`../PROTOTIPO-decks.md`, `../cartas-prototipo.csv`. Dados prontos em
`js/dados.js`: `window.ACERVO_CARTAS` (50 cartas) e `window.ACERVO_ARTES`
(52 artes em data URI). Não editar dados.js.

## Arquitetura (arquivos e donos)

- Agente 1 (design/frontend): `index.html`, `css/tema.css`
- Agente 2 (design/frontend): `css/animacoes.css`, `js/ui.js`, `js/som.js`
- Agente 3 (backend/motor): `js/motor.js`
- Agente 4 (backend/IA): `js/ia.js`
- Agente 5 (QA): `testes/qa.mjs`, `testes/RELATORIO-QA.md`

Ninguém edita arquivo de outro agente. Integração final é do agente principal.

## Contrato motor ↔ UI ↔ IA

`js/motor.js` expõe `window.AcervoMotor` com:

- `criarJogo(minhaChave, hooks)` → estado `G` (mesma forma do jogar.html:
  voce, ia, turno, atual, fase, pending, log; jogador com mao, deck, fontes,
  fontesDeck, ativo, banco, linha, descarte, reliquias, consagracoes, kos,
  teseUsada, histVirada, ultimoMarco; instância com nome, pilha, dano, feito,
  entrou, naoAtacaAte)
- `hooks`: `{ aoMudar(), aoEvento(tipo, dados), escolher(pergunta, opcoes) }`
  - `aoMudar()` chamado após cada mudança de estado (UI re-renderiza)
  - `aoEvento(tipo, dados)` para som/animação: tipos `comprar`, `jogar`,
    `atacar`, `dano`, `nocaute`, `marco`, `evoluir`, `virada`, `tese`,
    `turno`, `vitoria`, `derrota`, `erro`
  - `escolher(pergunta, opcoes)` → Promise<índice> (UI mostra botões)
- Ações assíncronas: `manterMao(mulligan)`, `jogarCarta(indice)`,
  `trocarAtivo(indiceBanco)`, `atacar(alvoBanco)`, `habilidade()`, `tese()`,
  `encerrarTurno()`, `registrarMarco()` (via escolher no início do turno)
- Consultas puras: `jogavel(nome)`, `podeAtacar()`, `marcos(jogador)`,
  `vidaMax(jogador, inst)`, `carta(nome)`, `HISTORIADORES`, `TEMPOS`
- O motor NÃO toca no DOM. Log fica em `G.log` (array de strings) e cada
  linha nova também sai por `aoEvento('log', {texto, classe})`.

`js/ia.js` expõe `window.AcervoIA` com `turnoIA(motor, jogador)` e
`querRegistrar(motor, jogador)`, usando só a API do motor. O motor chama a IA
quando o turno é dela (hooks.turnoIA injetado na criação, para QA poder
pilotar os dois lados).

`js/ui.js` expõe `window.AcervoUI.iniciar()` chamado pelo index.html:
monta a tela de escolha, cria o jogo com hooks que renderizam, tocam som
(`js/som.js`, `window.AcervoSom.tocar(tipo)`, `alternarMudo()`) e disparam
animações CSS por classe temporária nos elementos com `data-zona`.

## Regras que não mudam

As do DESIGN-v0.5 e do jogar.html atual: Marco com Feito, evolução com limite
aprovado, Fontes canalizar/virar/reciclar, Virada de Era, sem fraqueza entre
Tempos, IA pilota o deck oposto, mulligan, log copiável.

## Requisitos do Hohnny

HTML + JavaScript + CSS + Bootstrap 5 (CDN), som (Web Audio, com mudo),
animações (ataque, dano, Marco, evolução, compra, vitória), intuitivo
(habilidade legível: hover/toque mostra detalhe grande; primeiro toque lê,
segundo joga), responsivo (360px a desktop, sem esconder o detalhe).
