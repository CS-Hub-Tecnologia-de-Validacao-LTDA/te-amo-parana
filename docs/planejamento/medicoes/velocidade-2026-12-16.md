# Medição de velocidade — 16/12/2026 (Pós-lapidação PR-L6 e PR-L7)

## Ambiente e metodologia

- **Data:** 16/12/2026 (sobre o build de produção após `PR-L6` `#174` e `PR-L7` `#175`)
- **Ambiente:** **Chromium headless (`msedge --headless=new`, CDP)** servindo `dist/` com compressão `gzip` sob `/te-amo-parana/`, viewport móvel **390×844 (DPR 2)**, rede **4G escolar simulada (1,6 Mbps download, 750 kbps upload, 150 ms latência)** e **CPU 4x throttled**, cache limpo antes de cada rodada e **mediana de 3 execuções** por página via `PerformanceObserver` (`largest-contentful-paint`, `paint`, `layout-shift`).
- **Metas:** LCP `/` < 1.900 ms (meta da lapidação; Frente 10 < 2.500 ms), CLS < 0,02 em todas as páginas SSG, 0 `<img>` sem `width`/`height` em 100% de `dist/**/*.html`, zero `maplibre` em páginas SSG.

## Resultados (mediana de 3 execuções móveis 4G — comparação 15/12 → 16/12)

| Página | Rota | LCP 15/12 (ms) | LCP 16/12 (ms) | Delta LCP | FCP (ms) | CLS | Transferido 16/12 (KB) | Overflow 390px | Situação |
|---|---|---:|---:|---:|---:|---:|---:|---|---|
| Início | `/` | 2.496 | **1.504** | **-992 ms (-40%)** | 756 | 0,0035 | 383,7 | Não | Dentro da meta (< 1,9 s) |
| Mapa interativo | `/?mapa=1` | 2.280 | **2.272** | -8 ms | 744 | 0,0213 | 284,3 (-42%) | Não | Dentro da meta (< 2,5 s) |
| Lugares | `/lugares/` | 852 | **632** | -220 ms (-26%) | 632 | 0,0000 | 144,8 | Não | Dentro da meta |
| Cidade com mapa (Curitiba) | `/cidade/curitiba/` | 700 | **584** | -116 ms (-17%) | 584 | 0,0000 | 84,1 (-77%) | Não | Dentro da meta |
| Cidade só com pesquisas (Maripá) | `/cidade/maripa/` | 660 | **528** | -132 ms (-20%) | 528 | 0,0000 | 72,2 (-64%) | Não | Dentro da meta |
| Lugar (Cataratas do Iguaçu) | `/lugar/foz-cataratas-iguacu/` | 1.364 | **1.184** | -180 ms (-13%) | 604 | 0,0153 | 194,4 | Não | Dentro da meta |
| Rota (Caminho das Tropas) | `/passeios/caminho-das-tropas/` | 1.656 | **1.448** | -208 ms (-13%) | 544 | 0,0001 | 228,7 | Não | Dentro da meta |
| Escola | `/escola/` | 652 | **576** | -76 ms (-12%) | 576 | 0,0000 | 277,4 | Não | Dentro da meta |

> **Principais ganhos estruturais medidos:**
> - **LCP da capa `/` caiu de 2.496 ms para 1.504 ms (-992 ms)** com a troca de `caveat.woff` (135,3 KiB) por `caveat-latin.woff2` (50,0 KiB), criação do hero móvel `pg-buraco-padre-cach-640.webp` (50,0 KiB vs 146,7 KiB em 960w) com `imagesrcset`/`sizes` e carregamento sob demanda de `src/passeios.ts`.
> - **Transferência em `/cidade/curitiba/` caiu de 359,6 KB para 84,1 KB (-77%)** e em `/cidade/maripa/` de 200,2 KB para 72,2 KB (-64%).
> - **Zero `<img>` sem `width`/`height`** em 100% das 1.499 páginas HTML de `dist/` (conferido automaticamente em `tests/peso-bundle.test.mjs`).

## Peso dos arquivos em `dist/` (gzip)

| Artefato | Bruto | Gzip | Carregamento | Limite CI |
|---|---:|---:|---|---|
| `dist/assets/index-*.js` (entrada capa/SSG) | 31,2 KB | **11,0 KB** | Inicial (capa e SSG) | ≤ 300 KB |
| `dist/assets/index-*.css` | 40,1 KB | **10,0 KB** | Inicial (capa e SSG) | ≤ 25 KB |
| `dist/busca.json` (índice core particionado) | — | **58,9 KB** | Sob demanda (foco na busca) | ≤ 120 KB |
| `dist/busca-trabalhos.json` (obras do acervo) | — | **~145 KB** | Sob demanda (consulta ≥ 3 letras) | ≤ 300 KB |
| `dist/dados/detalhes/eixo-{1..9}.json` | — | **< 20 KB/eixo** | Sob demanda (clique no lugar; substitui chunk de 405,6 KB) | ≤ 50 KB/eixo |
| `dist/dados/eixos/eixo-{1..9}.json` | — | **15–55 KB/eixo** | Sob demanda compartilhado (Escola + Ficha; substitui `ficha-estudos` de 247,8 KB) | — |
| `dist/assets/catalogo-atrativos-*.js` | 279,0 KB | **61,7 KB** | Sob demanda (`?mapa=1`) | ≤ 300 KB |
| `dist/assets/main-*.js` | 287,9 KB | **69,7 KB** | Sob demanda (`?mapa=1`) | ≤ 300 KB |
| `dist/assets/maplibre-*.js` | 1.054,8 KB | **285,3 KB** | Sob demanda (WebGL; nunca em SSG) | ≤ 320 KB |
