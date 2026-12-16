# Comece aqui: execução do plano 18

Versão de 16/12/2026. O porquê está em [../18-preparar-o-piloto.md](../18-preparar-o-piloto.md). Leia antes: [../../NORTE.md](../../NORTE.md), [../regras.md](../regras.md), [../decisoes.md](../decisoes.md) e [../17-rumo-ao-piloto.md](../17-rumo-ao-piloto.md).

## Como trabalhar sem esperar

- Faça os blocos na ordem **P18.1 → P18.2 e P18.3 em paralelo → P18.4 → P18.5**.
- P18.1 e P18.4 não mexem em `src/data/`: abra o PR, espere o CI e mescle.
- P18.2 e P18.3 mexem em arquivos diferentes de `src/data/` (regra 20). Abra cada PR, deixe parado para a leitura do Claude (regra 25) e **siga para o bloco seguinte** sem esperar. Não mescle sem o CSV `leitura-claude-p18-2.csv` ou `leitura-claude-p18-3.csv` no PR.
- Se o alarme do Claude disparar, corrija no mesmo PR; a leitura seguinte é de 10 fichas novas.
- Esbarrou numa decisão aberta? Faça o resto e pare ali (regra 23).

## Quadro

| Bloco | O que | Espera o Claude? | Estado |
|---|---|---|---|
| P18.1 | Candidatas, CSVs de conferência, mapa das fontes, guarda do alarme | não | feito (#194) |
| P18.2 | Triagem completa da D13, ordem das aulas, grau de conferência, páginas que saíram | sim, 10 fichas | feito (#195 · 10/10 `confere`) |
| P18.3 | Leituras do 6º ao 9º ano nas candidatas e perguntas curtas | sim, 5 cidades e 5 perguntas | feito (#196 · 10/10 `confere`) |
| P18.4 | Pacote da leitura humana | não | feito (#197) |
| P18.5 | Fechamento: medição, placar, NORTE, errata, o que falta para o piloto | não | feito (#199) |
