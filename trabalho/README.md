# Pasta de trabalho das ondas e checagens

Esta pasta guarda, fora do build de produção (`dist/`), os insumos e saídas versionados do plano de execução em escala (Frente 12, passo 3; decisão D9):

- `trabalho/ondas/onda-N/`:
  - `entrada_<grupo>.json` — lista de municípios do grupo com eixo, prefixo, região imediata e território oficial;
  - `agents/<grupo>.json` — saída incremental dos agentes de pesquisa (gravada cidade a cidade);
  - `gerados.json` — resumo produzido por `scripts/onda/integrar.mjs` (cidades integradas por nível, promovidas, recusadas e motivos).
- `trabalho/ondas/profundidade/` — lotes de textos de guia escolar e revisões cruzadas da Frente 02.
- `trabalho/links/AAAA-MM-DD.csv` — relatórios gerados por `pnpm links:check` (`scripts/conferir-links.mjs`, executado fora do CI).

## Esquema de `trabalho/links/AAAA-MM-DD.csv`

Formato CSV RFC 4180 (células com vírgula ou aspas protegidas por aspas duplas) com 5 colunas:

| Coluna | Tipo | Descrição |
|---|---|---|
| `url` | string (`https://...`) | URL externa conferida em `src/data/**/*.json` |
| `status` | inteiro (`0` ou HTTP) | Código HTTP retornado (`0` em erro de rede/timeout) |
| `erro` | string | Mensagem de erro quando `status = 0` |
| `reincidente_2x` | `sim` \| `nao` | Indica se a mesma URL já falhou no relatório anterior |
| `origens` | string | Até 3 caminhos JSON de origem separados por ` \| ` |

## Política de retenção

- **Ondas (`trabalho/ondas/`):** mantidas como registro histórico permanente de proveniência das fontes (D9), marcadas como `linguist-generated` em `.gitattributes` para manter diffs de PR limpos.
- **Checagens de links (`trabalho/links/`):** manter o relatório mais recente e o penúltimo (base de comparação de `reincidente_2x`), além de um marco trimestral quando relevante; relatórios intermediários mais antigos podem ser removidos em PRs de manutenção.

Nada nesta pasta é empacotado pelo Vite ou publicado no Cloudflare Pages.
