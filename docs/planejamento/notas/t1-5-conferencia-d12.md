# Nota para decisão humana — Conferência 1 em 3 da D12 (N14 T1.5)

Data: 15/12/2026. Conferência independente por segundo agente sobre **11 dos 31 municípios** que mudaram de nível no PR `#119` (`trabalho/qualidade/consequencias.csv`, sorteio determinístico `1º, 4º, 7º, ..., 31º` em ordem alfabética PT-BR). Registro completo em `trabalho/qualidade/2026-12-15/conferencia-t1-5.csv`.

## Resultado geral
- **11 de 11** decisões batem exatamente com a regra `reavaliarNiveisD12` em `scripts/onda/integrar.mjs` sobre os metadados vigentes em `src/data/eixos-escola.json` e `src/data/rede-parana.json`.
- Nenhum nível foi alterado nesta tarefa (fora de escopo do Plano 14).

## Três pontos registrados para decisão do Guilherme

1. **Ângulo e Nova Fátima (`mover_regional` por ausência de `pertinencia`, não por veredito `coleta`):**
   - **Ângulo** possui 2 pesquisas `pronto` com `escopo: "municipio"` ainda sem `pertinencia` (`Pazini, 2019`, UTFPR; `Barbieri, 2019`, UniCesumar), além do IBGE e de 1 regional.
   - **Nova Fátima** possui 1 pesquisa `pronto` com `escopo: "municipio"` sem `pertinencia` (`Souza, 2016`, UTFPR), além do IBGE e de 1 regional.
   - Ambas ficaram sem `pertinencia` no ciclo `13c` apenas por erro temporário/bloqueio no OASISBR. Concluída a tarefa `T3.1` (leitura direta nos repositórios institucionais), caso ao menos 1 pesquisa municipal de cada cidade seja confirmada como `pertinencia: "lugar"`, ambas voltarão a atender ao critério `principal` — ficando à decisão do Guilherme reintegrá-las ao nível principal em rodada futura.
   - Observação técnica menor: `reavaliarNiveisD12` registra o contador `munPesqSemPert` apenas na mensagem de `sair_rede`, omitindo-o na descrição de `mover_regional`.

2. **Prado Ferreira (`sair_rede` por IBGE em `conferir` + regional sem `pertinencia`):**
   - Antes do PR `#119`, Prado Ferreira tinha 1 pesquisa municipal `coleta` (`Santos, 2025`, UEL), 1 regional `lugar` (`Fuentes, 2024`, UEL), 1 regional sem `pertinencia` (`Belentani, 2023`, UEM) e o histórico do IBGE ainda em `s: "conferir"`. Com `0` municipais `lugar`, `0` IBGE `pronto` e `1` regional `lugar`, a regra retirou a cidade da rede corretamente.
   - Pista para a frente **F5**: além do histórico do IBGE e de `Belentani (2023)`, o trabalho `Oguido (2024, UEL, CIRES)` — já pronto no acervo de Lupionópolis — inclui Prado Ferreira entre os 9 municípios estudados.

3. **Califórnia (observação informativa):**
   - Possui 1 trabalho municipal (`Oliveira, 2019`, UFPR) ainda em `s: "conferir"`, fora da contagem de `pronto`. A reclassificação para `regional` está correta frente aos dados atuais.
