# Onda 2 · 15/12/2026 · PR #67

| | Planejado | Entrou (principal) | Entrou (2º nível regional) | Ficou de fora |
|---|---:|---:|---:|---:|
| Municípios | 15 | 11 | 2 | 2 |
| Trabalhos adicionados | — | +43 | +6 | — |
| Lugares no mapa | 0 (etapa Mapa depois) | 0 | 0 | — |

**Totais da rede após a Onda 2:** 158 municípios (**156** nível principal + **2** segundo nível regional), 1.384 referências catalogadas (571 `pronto`).

## Entraram no nível principal (11)

Céu Azul, Santo Inácio, Atalaia, Jussara, Nossa Senhora das Graças, Rancho Alegre, Rebouças, Rio Branco do Ivaí, Sengés, Teixeira Soares e Tupãssi.

## Entraram no segundo nível regional (2)

Boa Esperança do Iguaçu e Coronel Domingos Soares (ambas com aviso obrigatório e título próprio de pesquisa regional).

## Ficaram de fora (2 — seguem para a 2ª passada)

| Município | Motivo | O que foi tentado | Próximo passo |
|---|---|---|---|
| Ariranha do Ivaí | Apenas histórico IBGE fechou critério municipal; 0 não-IBGE suficiente | BDTD IBICT, OpenAlex PT/geral/fulltext e PDF IBGE | 2ª passada (passo 9) / busca regional no Vale do Ivaí |
| Barracão | 1 IBGE municipal + 1 trabalho regional (Hoffmann 2019 reclassificado pelo revisor) | BDTD IBICT, OpenAlex PT/geral/fulltext e PDF IBGE | 2ª passada (passo 9) — buscar 2º estudo específico ou regional sobre a tríplice fronteira/Sudoeste |

## Divergências achadas na revisão independente (passo 6)

| Município | Trabalho | O que estava errado | O que foi feito |
|---|---|---|---|
| Barracão | Hoffmann (2019) — cidades-gêmeas do Paraná | Marcado como `escopo: "municipio"` sendo estudo multimunicipal | Reclassificado para `escopo: "regiao"` com `recorte` e prova literal; cidade recusada pelo integrador para aguardar 2ª passada |
| Coronel Domingos Soares | Stanqueviski (2022, UTFPR) | Reticências finais em `prova` não constavam do trecho bruto | Reticências removidas para manter correspondência literal exata |

## Aprendizados para as próximas ondas

- A extração direta de PDF oficial do IBGE combinada a BDTD + OpenAlex elevou o aproveitamento real (13/15 = 86,7% com revisão independente 100% sobre as fontes brutas).
- A revisão independente impediu a entrada indevida de estudo multimunicipal como municipal em Barracão.
