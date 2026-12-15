# Modelos 3D do board — fontes, licença e crivo

Todos os modelos são **CC0 1.0** (domínio público, uso comercial
permitido, crédito não exigido pela licença; o crédito visível no
jogo é exigência dos termos da API do Poly Haven). Baixados pela API
pública oficial (`api.polyhaven.com/files/<id>`, glTF 1K), com
texturas reduzidas para 512px para web. GLBs otimizados ≈ 2,3 MB, embutidos em base64 em
`js/modelos3d-dados.js` (≈ 3,1 MB) porque o jogo abre via
`file://`, onde fetch de `.gltf`/`.glb` é bloqueado, lazy-load
só no desktop (≥1100px), fora de aparelho fraco.

## Usados

| Pasta | Modelo | Autor | Fonte | Triângulos | Tamanho |
|---|---|---|---|---|---|
| `lanterna` (embutido) | Lantern 01 — lanterna hurricane antiga de latão | Rajil Jose Macatangay | https://polyhaven.com/a/Lantern_01 | 33.902 | 972 KB |
| `busto` (embutido) | Marble Bust 01 — busto de mármore renascentista | Rico Cilliers | https://polyhaven.com/a/marble_bust_01 | 17.456 | 532 KB |
| `relogio` (embutido) | Mantel Clock 01 — relógio de lareira antigo de madeira | Rico Cilliers (modelagem/textura), Yann Kervran (rig) | https://polyhaven.com/a/mantel_clock_01 | 25.721 | 806 KB |

Licença Poly Haven: https://polyhaven.com/license (CC0 para todos
os assets). API: https://api.polyhaven.com — User-Agent nomeando o
app (`AcervoCardgame/1.0`) e crédito visível "Modelos 3D: Poly
Haven (CC0)" no canto da mesa, conforme os termos da API.

Integração em `js/modelos3d.js`: props nas laterais vazias do
pergaminho (relógio e lanterna à esquerda, busto à direita),
balanço lento, parallax de mouse, luz de vela tremulando na
lanterna e sombra de contato. Canvas transparente com
`pointer-events:none`; some abaixo de 1100px, com
`prefers-reduced-motion` renderiza estático.

## Rejeitados no crivo (não entraram)

- **Kenney (Furniture/Graveyard Kit, CC0)** — livros, vela e
  estante de 7–23 KB, mas low-poly cartoon de cor chapada: brigaria
  com a pintura óleo/gouache das cartas e com o pergaminho
  fotorealista. Barato e errado.
- **Quaternius Fantasy Props MegaKit (CC0)** — mesmo problema de
  estilo low-poly estilizado, e o pacote gratuito tem ~143 MB para
  aproveitar 3 props.
- **Wooden Candlestick (Poly Haven)** — tema perfeito, mas
  212.992 triângulos e `.bin` de 6,2 MB: pesado demais para enfeite
  de canto.
- **Brass Candleholders (Poly Haven)** — 9,3 MB mesmo em 1K
  (15 arquivos de textura); a lanterna entrega a mesma luz com
  1/10 do peso.
- **Book Encyclopedia Set 01 / Decorative Book Set 01** — `.bin`
  de 2,5 MB e lombadas modernas coloridas; livro de arquivo pede
  couro gasto, não enciclopédia de prateleira.
- **Seadogs Compass** — baixada e testada na mesa: é um anel de
  relógio de sol escuro, de lado parece lupa; o relógio de lareira
  conversa melhor com a Linha do Tempo e entrou no lugar.
- **Chess Set, Binder Notebook, Brass Vase 03** —
  bons e CC0, mas três props já bastam; mais que isso vira vitrine
  e rouba atenção das cartas. Ficam como reserva se o Hohnny
  quiser trocar algum.
