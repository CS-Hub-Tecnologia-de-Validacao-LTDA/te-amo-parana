# Medição de Qualidade dos Dados · 2026-12-15

Gerado por `node scripts/conferir-qualidade.mjs` sobre `src/data/`. Listas detalhadas em `trabalho/qualidade/2026-12-15/`.

| Indicador | Valor |
|---|---:|
| Cidades na rede (principais + regionais) | **381** (357 + 24) |
| Vínculos obra×cidade em `eixos-escola.json` | **2116** |
| Cidades principais com ≤ 1 trabalho `pronto` próprio não-IBGE (Lista 01) | **98** |
| Trabalhos `pronto` sem `escopo` — não-IBGE / IBGE (Lista 02a) | **490** / 33 |
| `pronto` com `escopo: municipio` sem citar município em `cr`/`pt` (Lista 02b) | **84** |
| Vínculos em URL usada em ≥ 3 cidades (Lista 02c) | **166** |
| Links a trocar ou ausentes — total / `pronto` (Lista 03) | **30** (6 `pronto`) |
| Ocorrências de gênero adivinhado em `leituras-cidades.json` / `eixos-escola.json` (Lista 04) | **0** / **0** |
| Leituras que abrem pelo IBGE (Lista 05) | **155** de 381 |
| Linhas com resumo `tx` repetido — total / mesma cidade (Lista 06) | **87** (0 na mesma cidade) |
| Cidades da rede sem lugar no mapa (Lista 07) | **273** |
| NREs distintos brutos / limpos / com prefixo `NRE ` | **32** / **32** / **0** |
| Campos legados (`f` / `eixos.fase` / `papel` / `cidade.fase` / `papeis` / `destaques.fase` / `faseLabel`) | 0 / 0 / 0 / 0 / 0 / 0 / 0 |
