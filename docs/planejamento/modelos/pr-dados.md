# Modelo: descrição de PR que mexe em `src/data/` (regra 24)

Cole no corpo do PR e preencha. Os quatro títulos `##` são lidos pela guarda do CI (T1.2); não mude o texto deles.

```markdown
Tarefa: N14 T_._ (link para o arquivo da frente)

## O que mudou
Em frases: o que a pessoa passa a ver no site e quais arquivos de `src/data/` mudaram.

## Números
| Medida (de `pnpm qualidade:check`) | Antes | Depois |
|---|---:|---:|
| ... | ... | ... |

## Como foi conferido
- Fontes abertas na tarefa: quantas, e onde está a lista.
- Conferência 1 em 3: `trabalho/qualidade/<data>/conferencia-<id>.csv` (quantos itens; quantos confere, corrigido, retirado).
- `pnpm check` local: verde.

## O que ficou de fora
O que não foi feito e por quê: base mínima, fonte que recusou acesso, bloqueio D11 ou D14.
```

Um caminho de arquivo local não é descrição. Escreva tudo no próprio corpo do PR.
