# Pasta de trabalho das ondas e checagens

Esta pasta guarda, fora do build de produção (`dist/`), os insumos e saídas versionados do plano de execução em escala (Frente 12, passo 3; decisão D9):

- `trabalho/ondas/onda-N/`:
  - `entrada_<grupo>.json` — lista de municípios do grupo com eixo, prefixo, região imediata e território oficial;
  - `agents/<grupo>.json` — saída incremental dos agentes de pesquisa (gravada cidade a cidade);
  - `gerados.json` — resumo produzido por `scripts/onda/integrar.mjs` (cidades integradas por nível, promovidas, recusadas e motivos).
- `trabalho/ondas/profundidade/` — lotes de textos de guia escolar e revisões cruzadas da Frente 02.
- `trabalho/links/AAAA-MM-DD.csv` — relatórios gerados por `scripts/conferir-links.mjs` (rodado fora do CI).

Nada nesta pasta é empacotado pelo Vite ou publicado no Cloudflare Pages.
