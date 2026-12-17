# NRE de Londrina: segundo lote da conferência do piloto (D22)

Gerado em 17/12/2026 com:

```
node scripts/preparar-conferencia-piloto.mjs --cidades "<13 municípios abaixo e Prado Ferreira>" --out-dir trabalho/piloto/nre-londrina
```

Escopo decidido pelo Guilherme em 17/12/2026 (D22): os 19 municípios do NRE de Londrina na lista da SEED-PR (`src/data/nre-municipios.json`). As 5 cidades da aula já foram lidas (`trabalho/qualidade/2026-12-17/`, PR #203). Este diretório traz os 13 restantes que estão na rede.

| Município | Nível | Fichas |
|---|---|---|
| Alvorada do Sul | regional | 8 |
| Bela Vista do Paraíso | principal | 6 |
| Cafeara | principal | 4 |
| Centenário do Sul | regional | 5 |
| Florestópolis | regional | 5 |
| Guaraci | principal | 4 |
| Jaguapitã | regional | 4 |
| Lupionópolis | regional | 6 |
| Miraselva | regional | 4 |
| Pitangueiras | regional | 3 |
| Porecatu | principal | 8 |
| Primeiro de Maio | principal | 6 |
| Sertanópolis | principal | 5 |
| **Total** | | **68** |

Prado Ferreira não está na rede hoje (0 fichas), por isso não tem CSV.

## Como preencher

- Mesmo formato e mesmas regras da P17.4 e da regra 25: cada linha lida na fonte, sem amostra, com `veredito` em `confere`, `corrigir`, `retirar` ou `nao_abriu` e a data em `lido_em`.
- Nos municípios do nível regional, a leitura confere também se a pesquisa fala do município (D13). Se não falar, o veredito é `retirar` para aquela cidade.
- Fonte que não abre fica como `nao_abriu` (regra 18). Não usar cópia em cache nem espelho.
- `conf: claude` na ficha não muda o aviso público: o site segue dizendo que tudo foi revisado por agente até haver revisão humana registrada.
