# Listas de qualidade dos dados · 15/12/2026

Geradas por `como-gerar.py` (só leitura sobre `src/data/` e `docs/planejamento/dados/`) na `main` `99622f8` e geradas de novo às 9h45 na `main` `eba1fc9`, depois da série Higiene H1 a H8. Para gerar de novo: `python3 -I docs/planejamento/dados/qualidade-2026-12-15/como-gerar.py`. O script grava nesta mesma pasta; para uma medição nova, copie para uma pasta com a data do dia.

São listas **para conferir**, não para mudar em massa. As regras que as geram erram para os dois lados. O que fazer com cada uma está em [../../13-qualidade-dos-dados.md](../../13-qualidade-dos-dados.md).

| Arquivo | O que lista | Como foi feita |
|---|---|---|
| `01-cidades-principais-finas.csv` | Cidades do nível principal com 1 trabalho `pronto` próprio que não é do IBGE | `pronto`, link fora de `ibge.gov.br`, `escopo` `municipio` ou vazio |
| `02a-prontos-sem-escopo.csv` | `pronto` sem o campo `escopo` | fora o IBGE |
| `02b-escopo-municipal-suspeito.csv` | `pronto` com `escopo: municipio` cujo crédito (`cr`) e ponto (`pt`) não citam o nome do município | comparação sem acento e sem maiúscula; o resumo (`tx`) é do próprio acervo e não conta |
| `02c-mesmo-trabalho-em-varias-cidades.csv` | Mesmo link em 3 ou mais cidades | fora o IBGE; inclui trabalhos regionais legítimos |
| `03-links-a-trocar.csv` | Link para a lista de dissertações da Unicentro, Google Livros, página de busca, raiz de um site, ou sem link | por padrão no endereço |
| `04-leituras-genero.csv` | Frases com "a autora", "o autor", "a pesquisadora", "o pesquisador" e formas com "da", "do", "pela", "pelo" | em `leituras-cidades.json` |
| `05-leituras-abertura-ibge.csv` | Leituras que começam com "Conforme", "Segundo" ou "De acordo com" seguido de IBGE | primeiros caracteres do texto |
| `06-resumos-repetidos.csv` | Resumos (`tx`) idênticos em cidades diferentes | texto exato |
| `07-cidades-sem-mapa.csv` | Cidades com `noMapa: false`, Mapa do Turismo 2026 primeiro | `mapa-turismo-2026.json` |
| `08-cidades-regionais.csv` | Cidades do segundo nível, com quantos `pronto` municipais já têm | `nivel: "regional"` |

A coluna `sede_nre` sai "não" em todas as linhas porque todos os municípios sede de NRE já estão no mapa e têm mais de uma pesquisa própria. Para montá-la, o script tira o prefixo "NRE " que aparece em 10 municípios de `nre-municipios.json` (ver frente 13, passo 15b).
