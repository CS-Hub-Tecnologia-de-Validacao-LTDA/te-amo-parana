# Medição de velocidade — 15/12/2026 (Frente 10)

## Ambiente e metodologia

- **Data:** 15/12/2026
- **Motivo do método local:** A cota pública sem chave da API do PageSpeed Insights retornou HTTP `429 Too Many Requests` (mesma restrição registrada em 14/12/2026). Para manter medição real e reproduzível sem inventar dados (Regra 1), rodamos o **Google Chrome real (`--headless=new`)** sobre o build de produção (`vite preview` servindo `dist/`), em viewport móvel **390×844 (DPR 2)**, rede **4G escolar simulada (1,6 Mbps download, 750 kbps upload, 150 ms latência)** e **CPU 4x throttled**, com cache limpo antes de cada execução e **mediana de 3 execuções** por página via `PerformanceObserver` (`largest-contentful-paint`, `paint`, `layout-shift`) e `Resource Timing`.
- **Critério da Frente 10:** LCP < 2,5 s (2.500 ms), CLS < 0,1, nenhum arquivo inicial > 300 KB comprimido (gzip), zero `maplibre` em páginas geradas.

## Resultados (mediana de 3 execuções móveis 4G)

| Página | Rota | LCP (ms) | FCP (ms) | CLS | Recursos | Transferido (KB) | MapLibre carregado | Overflow 390px | Situação |
|---|---|---:|---:|---:|---:|---:|---|---|---|
| Início | `/` | 2.496 | 768 | 0,0035 | 10 | 412,4 | Não | Não | Dentro da meta (< 2,5 s / < 0,1) |
| Mapa interativo | `/?mapa=1` | 2.280 | 740 | 0,0017 | 15 | 488,4 | Não (2D / sob demanda) | Não | Dentro da meta |
| Lugares | `/lugares/` | 852 | 852 | 0,0000 | 9 | 205,6 | Não | Não | Dentro da meta |
| Cidade com mapa (Curitiba) | `/cidade/curitiba/` | 700 | 700 | 0,0006 | 10 | 359,6 | Não | Não | Dentro da meta |
| Cidade só com pesquisas (Maripá) | `/cidade/maripa/` | 660 | 660 | 0,0000 | 8 | 200,2 | Não | Não | Dentro da meta |
| Lugar (Cataratas do Iguaçu) | `/lugar/foz-cataratas-iguacu/` | 1.364 | 732 | 0,0155 | 11 | 272,7 | Não | Não | Dentro da meta |
| Rota (Caminho das Tropas) | `/passeios/caminho-das-tropas/` | 1.656 | 692 | 0,0001 | 8 | 300,4 | Não | Não | Dentro da meta |
| Escola | `/escola/` | 652 | 652 | 0,0006 | 10 | 399,3 | Não | Não | Dentro da meta |

> **Ajuste aplicado entre a 1ª e a 2ª rodada:** Na 1ª rodada, `/` marcou LCP de 2.588 ms (88 ms acima da meta) porque a foto principal da capa (`pg-buraco-padre-cach-960.webp`, 150 KB) não tinha `<link rel="preload" as="image" fetchpriority="high">` no `<head>` e 4 imagens da capa não declaravam `width`/`height`. Após adicionar o preload exclusivo da capa (removido nas demais páginas SSG em `scripts/edicao.mjs`) e declarar `width`/`height` em todas as imagens da capa, de `/lugar/` e de `/olhares/`, `/` caiu para **2.496 ms** (e CLS **0,0035**).

## Peso dos arquivos em `dist/` (gzip)

| Artefato | Bruto | Gzip | Carregamento | Limite Frente 10 |
|---|---:|---:|---|---|
| `dist/assets/index-*.js` (entrada capa/SSG) | 29,3 KB | **10,9 KB** | Inicial (capa e SSG) | ≤ 300 KB |
| `dist/assets/index-*.css` | 36,7 KB | **9,5 KB** | Inicial (capa e SSG) | ≤ 300 KB |
| `dist/assets/catalogo-atrativos-*.js` (`atrativos.json`) | 269,7 KB | **60,2 KB** | Sob demanda (`?mapa=1`) | ≤ 300 KB |
| `dist/assets/main-*.js` (motor do mapa) | 270,8 KB | **65,7 KB** | Sob demanda (`?mapa=1`) | ≤ 300 KB |
| `dist/busca.json` (índice global) | — | **88,4 KB** | Sob demanda (foco na busca) | ≤ 300 KB |
| `dist/assets/EscolaEixosModal-*.js` (UI Escola) | 45,8 KB | **15,0 KB** | Sob demanda (modal Escola) | ≤ 300 KB |
| `dist/assets/eixos-escola-*.js` (`eixos-escola.json`) | 1.046,5 KB | **297,9 KB** | Sob demanda (modal Escola; divide por eixo ao passar de 2 MB) | — |
| `dist/assets/maplibre-*.js` | 1.054,8 KB | **285,3 KB** | Sob demanda (WebGL; nunca em SSG) | — |

## Validação de JSON-LD (10 páginas)

Conferência automatizada em `tests/peso-bundle.test.mjs` sobre 10 tipos de página (`/`, `/lugares/`, `/cidade/curitiba/`, `/cidade/maripa/`, `/lugar/foz-cataratas-iguacu/`, `/passeios/caminho-das-tropas/`, `/eixo/eixo-1-porto-serra/`, `/territorio/campos-gerais/`, `/escola/`, `/aula/passeio/`): 10/10 com `@context: "https://schema.org"`, `@graph >= 4`, `BreadcrumbList`, tipos específicos (`City`/`Place` com `containedInPlace: Paraná`, `Park`, `TouristTrip`, `LearningResource`, `CollectionPage`), `width`/`height` em 100% das imagens e zero vazamento de `maplibre`.
