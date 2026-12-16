# Texturas do board — fontes, licença e crivo

Todas as texturas-base são **CC0 1.0** (domínio público, uso comercial
permitido, crédito não exigido). Os arquivos finais são recortes,
clareamentos, tingimentos e composições dessas bases, otimizados
para web (total ≈ 240 KB).

## Usadas

| Arquivo | Base | Fonte | Tratamento |
|---|---|---|---|
| `madeira.jpg` | Poly Haven **Dark Wooden Planks** (Diffuse + AO, 1K) | https://polyhaven.com/a/dark_wooden_planks | AO multiplicado, aquecimento leve |
| `pergaminho.jpg` | Poly Haven **Clay Plaster** + **Decrepit Wallpaper** (véu desfocado) + ambientCG **Paper 001** (fibra) | https://polyhaven.com/a/clay_plaster · https://polyhaven.com/a/decrepit_wallpaper · https://ambientcg.com/view?id=Paper001 | Clareado, dessaturado, tingido quente; envelhecimento só como véu |
| `pedra.jpg` | Poly Haven **Sandstone Blocks 08** (Diffuse + AO, 1K) | https://polyhaven.com/a/sandstone_blocks_08 | AO suave, dessaturação leve |
| `latao.jpg` | ambientCG **Metal 009** (escovado fino, luminância) + Poly Haven **Metal Plate 02** (pátina) | https://ambientcg.com/view?id=Metal009 · https://polyhaven.com/a/metal_plate_02 | Tingido latão, pátina discreta |

Downloads Poly Haven via API pública (`api.polyhaven.com/files/<id>`,
mapa Diffuse/AO 1K JPG). Downloads ambientCG via
`ambientCG.com/get?file=<id>_1K-JPG.zip`.

Licença Poly Haven: https://polyhaven.com/license (CC0).
Licença ambientCG: CC0 1.0 em cada página de asset.

## Rejeitadas no crivo (não entraram)

- **Metal Plate** (Poly Haven): chapa diamantada industrial, cara de
  piso de fábrica, não de arquivo histórico.
- **Worn Planks**: tábuas coloridas/descascadas demais, compete com as cartas.
- **Large Sandstone Blocks 01**: musgo e sujeira fortes, centro ficaria sujo.
- **Plastered Wall 05**: cinza-azulado, mata o pergaminho quente.
- **Black Walnut Veneer 02 / Walnut Veneer**: veio repetido e liso,
  cara de laminado genérico.
- **Dark Wood**: vermelho envernizado, brilho de móvel novo.
- **Metal 034** (ambientCG): ouro chapado saturado, sem grão; latão
  veio do escovado do Metal 009 tingido.
- **Decrepit Wallpaper puro**: sujeira azulada e grão de parede;
  entrou só desfocado e em véu de 18% no pergaminho.
