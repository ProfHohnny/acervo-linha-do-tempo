# Acervo — melhorias de gameplay e código

Rodada de 15/12/2026 (Agente 4/5): microanimações de mesa + melhorias
seguras implementadas e propostas que precisam de decisão do Hohnny.

## Implementado nesta rodada (seguro, sem tocar em motor/ui)

### Microanimações (`css/animacoes.css` v6 + `js/efeitos.js` v6)
- **Carta pousando com sombra** (`.anim-pousar`): cai, amassa de leve,
  sombra longa vira sombra de contato e um anel de poeira dourada marca
  o ponto de contato. Auto-dispara quando a UI aplica `anim-jogar`.
- **Marco carimbando** (`.anim-carimbo-marco`): o selo desce torto,
  bate, assenta com anel dourado e burst de partículas. Auto-dispara em
  `anim-marco`, na última casa cheia da Linha do Tempo.
- **Fonte acendendo** (`.anim-fonte-acende`): brasa sobe com faísca ✦ e
  halo, escalonado Fonte a Fonte. Auto-dispara em `anim-canalizar`.
- Botão afunda ao apertar; foco visível dourado; tudo respeita
  `prefers-reduced-motion` e só anima transform/opacity/filter.
- API manual: `AcervoEfeitos.micro.{pousar,carimbar,acenderFonte}(el)`.

### Atalhos de teclado (seguros)
Só clicam em botões que a UI já ofereceu — nunca chamam o motor direto,
então regra, turno e escolha continuam validados pela UI/motor.
Ignorados com modal aberto, em campo de texto ou fora da mesa.

| Tecla | Ação |
|---|---|
| E | Encerrar turno |
| A | Atacar |
| H | Habilidade do historiador |
| T | Tese |
| M | Manter a mão (mulligan) |
| 1–9 | Carta da mão na posição |
| L | Registro da partida |
| S | Som liga/desliga |
| ? | Regras |

Uma dica discreta aparece no canto ao usar o primeiro atalho (some em
4,2s; não aparece no celular).

### Performance
- Aparelho fraco (≤2 núcleos, ≤2 GB de RAM reportados ou economia de
  dados) desliga o fundo animado Three.js/canvas:
  `AcervoEfeitos.qualidade === "reduzida"`.
- Já existia: pausa fora da aba, DPR limitado a 1,6, menos partículas
  no celular, fallback canvas 2D sem WebGL/CDN.

### Testes
- `testes/micro.mjs`: checa sintaxe de `efeitos.js`, classes/keyframes
  das três microanimações, reduced-motion, atalhos e a trava de modal.

## Propostas (não implementadas — precisam de decisão/escopo)

1. **Desfazer (undo)**: só é seguro com snapshot do estado no motor
   antes de cada ação do jogador, restaurável apenas antes de a IA agir
   e sem informação nova revelada (compra/busca anulam o desfazer).
   Exige mexer em `motor.js` + UI; não dá pra improvisar por cima.
2. **Replay com seed**: motor aceitar seed do embaralhamento e gravar
   ações; permite rever partida, depurar balanceamento e compartilhar.
3. **Dificuldade da IA**: fácil (erra de propósito às vezes), normal
   (atual), difícil (avalia troca de ativo e segura Tese pro momento).
   IA atual já é heurística sólida; dificuldade muda sensação, não regra.
4. **Histórico visual por turno**: linha do tempo clicável do log com
   ícone por evento (Marco, nocaute, Tese), em vez de só texto corrido.
5. **Salvar partida** (localStorage): retomar depois de fechar a aba;
   depende de serializar o estado G — viável, mas precisa de versão do
   formato pra não quebrar quando o motor mudar.
6. **Consolidar CSS**: tema.css + jogo.css + responsivo.css +
   texturas.css + animacoes.css têm camadas históricas que se vencem
   por especificidade; uma passada de limpeza com prints antes/depois
   reduz risco de regressão visual a cada rodada.
7. **Acessibilidade**: anunciar eventos no `aria-live` já existente
   (Marco, dano, turno), cartas da mão focáveis com nome/custo lidos.
