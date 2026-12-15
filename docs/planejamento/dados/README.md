# Dados auxiliares de planejamento

As três bases oficiais consumidas diretamente pelo build (`scripts/hubs.mjs`, `scripts/dados-abertos.mjs`, `scripts/onda/integrar.mjs`) foram promovidas para `src/data/`:

- `src/data/territorios-oficiais.json` (18 territórios turísticos oficiais, 399/399 municípios — Decreto Estadual 10.256/2025)
- `src/data/nre-municipios.json` (32 Núcleos Regionais de Educação, 399/399 municípios — SEED-PR)
- `src/data/mapa-turismo-2026.json` (166 municípios do Paraná no Mapa do Turismo Brasileiro 2026 — MTur)

Esta pasta conserva apenas arquivos de apoio ao planejamento e revisão editorial (`dicionario.md`, `fichas-traduzir.csv`, `municipios-fora-da-rede.csv`, `sem-pesquisa-suficiente.csv` e `qualidade-2026-12-15/`).
