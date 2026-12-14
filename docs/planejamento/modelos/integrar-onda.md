# Modelo: integração de uma onda (frente 01, passo 1)

Regras que o integrador (`scripts/onda/integrar.mjs`, a criar) deve cumprir ao juntar a saída dos agentes aos dados do site. São as mesmas checagens usadas na onda 1 (14/12/2026), escritas para virar código.

## Entradas

- `trabalho/ondas/onda-N/agents/<grupo>.json`: saída dos agentes, no formato do [brief](brief-onda.md).
- `trabalho/ondas/onda-N/entrada_<grupo>.json`: eixo e prefixo de cada município.
- `docs/planejamento/dados/territorios-oficiais.json`: território de cada município.

## Arquivos de dados que mudam

| Arquivo | O que muda |
|---|---|
| `src/data/eixos-escola.json` | `porCidade[<cidade>]` com os trabalhos; `resumoContagens`; `eixos[].cidades`; `versao` |
| `src/data/rede-parana.json` | nova entrada em `cidades` (`papel: "parada"`, `fase: "Depois"`, `noMapa: false`, `trabalhos`); cidade acrescentada em `territorios[].cidadesDaRede`; `resumo`; `versao` |
| `src/data/leituras-cidades.json` | texto da cidade |
| `src/data/acervo-academico.json` | contagens do acervo |
| `src/data/ficha-estudos.json` | resumo curto por cidade |

## Uma cidade entra só se

1. tem 2 ou mais trabalhos com `s: "pronto"`;
2. pelo menos um `pronto` não é do IBGE (URL ou crédito sem "ibge");
3. ainda não está em `porCidade` nem em `rede-parana.json`;
4. existe em `src/data/municipios.json` e tem território oficial;
5. tem `leitura_cidade` não vazia, sem palavra proibida (regra 8) e sem marcas de rascunho (como "NÃO").

## Nível da cidade

- Se a cidade fecha o critério acima só com trabalhos `escopo: "municipio"`, entra com `nivel: "principal"`.
- Se não fecha, mas tem 2 ou mais `pronto` com `escopo: "regiao"`, cada um com o trecho de prova gravado, entra com `nivel: "regional"` ([01b](../01b-segundo-nivel.md)).
- Um trabalho regional já lido pode servir a outra cidade que ele cite no texto, desde que o trecho daquela cidade também esteja gravado.
- Cidade já `regional` que agora fecha o principal sobe de nível; registrar no relatório.

## Cada trabalho é recusado ou ajustado assim

- `s` precisa ser `pronto`, `complementar`, `restricao` ou `conferir`; `p` precisa ser `A`, `B` ou `C`.
- `u` precisa casar com `^https://\S+$` (espaços viram `%20`) e não conter `parana.pr.gov.br`.
- `pronto` sem `tx` é erro; `conferir` perde o `tx`.
- `l` e `cr` são obrigatórios.
- `e` é reescrito como `Eixo <n>` do município; `f` vira `Depois`; `nc` vira booleano.
- Ordem dentro da cidade: `pronto`, `restricao`, `complementar`, `conferir`; dentro de cada um, prioridade A, B, C.
- Trabalho sobre tema que não serve a escola (por exemplo, casos individuais de violência) fica de fora, e a exclusão é registrada no relatório.

## Depois de integrar

- Recontar `resumoContagens` (total, por estado, `priA`, `nc`) sobre todo `porCidade`.
- Reordenar `rede.cidades` por eixo, papel (`porta`, `trecho`, `parada`) e nome.
- Atualizar `resumo.cidades`, `resumo.cidadesRegionais` e `resumo.cidadesNoMapa`.
- Ajustar nos testes só as constantes que contam cidades e trabalhos.
- Gravar `trabalho/ondas/onda-N/gerados.json` com as cidades que entraram, as que ficaram de fora e o motivo de cada uma.
