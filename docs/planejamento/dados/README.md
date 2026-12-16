# Dados auxiliares de planejamento

As três bases oficiais consumidas diretamente pelo build (`scripts/hubs.mjs`, `scripts/dados-abertos.mjs`, `scripts/onda/integrar.mjs`) foram promovidas para `src/data/`:

- `src/data/territorios-oficiais.json` (18 territórios turísticos oficiais, 399/399 municípios — Decreto Estadual 10.256/2025)
- `src/data/nre-municipios.json` (32 Núcleos Regionais de Educação, 399/399 municípios — SEED-PR)
- `src/data/mapa-turismo-2026.json` (166 municípios do Paraná no Mapa do Turismo Brasileiro 2026 — MTur)

Esta pasta conserva arquivos de apoio ao planejamento e registros históricos:

- `dicionario.md`: dicionário de colunas e contrato dos dados abertos em `/dados/` (atualizado com `escopo` vazio quando não classificado e coluna `tipo`).
- `fichas-traduzir.csv`: lista das 40 fichas prioritárias traduzidas em `/en/` e `/es/`.
- `sem-pesquisa-suficiente.csv`: lista transparente dos 22 municípios ainda fora da rede estadual.
- `municipios-fora-da-rede.csv`: **registro histórico** do recorte inicial de 14/12/2026 (pré-Ondas 2–8, quando 254 municípios estavam fora da rede).
- `qualidade-2026-12-15/`: **registro histórico** da primeira leitura de qualidade de 15/12/2026 (as medições correntes são geradas por `pnpm qualidade:check` em `trabalho/qualidade/` e `docs/planejamento/medicoes/`).
