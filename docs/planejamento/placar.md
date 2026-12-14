# Placar: como saber se estamos à frente

Estado: planejado. Ponto de partida: 14/12/2026.

"Superar o que tem de melhor no estado em todos os aspectos" só vale se der para medir. Este placar diz, para cada aspecto, o número de hoje, a meta e como medir. Ele é atualizado ao fim de cada onda (frente 01) e a cada comparativo trimestral (frente 10, passo 12).

As referências são as do comparativo de 14/12/2026: Viaje Paraná e Secretaria de Turismo. Onde o comparativo não mediu a referência, a coluna diz "a medir", e o primeiro comparativo trimestral preenche. Nenhum número de referência entra aqui sem ter sido lido no próprio portal.

| Aspecto | Hoje (14/12/2026) | Meta | Referência | Como medir | Frente |
|---|---|---|---|---|---|
| Municípios com página, nível principal | 145 | cerca de 300 | a medir | `resumo.cidades` | 01 |
| Municípios com página, segundo nível (regional) | 0 | os restantes, até somar 380 a 399 | a medir | `resumo.cidadesRegionais` | 01b |
| Cidades que subiram do segundo nível ao principal | 0 | crescer | não se aplica | relatório de cada onda | 01b, 03 |
| Municípios com texto de guia escolar | 37 | todos os da rede | não têm | `leituras-cidades.json` | 02 |
| Municípios com menos de 2 pesquisas lidas | 9 | 0 | não se aplica | `eixos-escola.json`, `porCidade` | 02 |
| Pesquisas creditadas | 1328 | crescer a cada onda | não têm | `acervo-academico.json` | 01, 02 |
| Lugares com ponto no mapa | 322 | registrar, sem meta de volume | a medir | `atrativos.json` | 01, 02 |
| Fichas com acessibilidade descrita por fonte | 17 | 150 | a medir | campo `acessibilidade` | 02, 04 |
| Fichas com foto de licença livre ou cedida | 122 | 250 | a medir | campo de foto | 02 |
| Fichas com data da última conferência | 0 | todas | a medir | campo `conferidoEm` | 10 |
| Acessibilidade do site (WCAG 2.1 AA nas 8 páginas-tipo) | não medida | sem falha grave | a medir | frente 04, passo 1 | 04 |
| Idiomas | 1 | 3 (pt, en, es), se D4 | Viaje Paraná tem tradução automática e material em en/es | páginas com `hreflang` | 05 |
| Festas por cidade com edição vigente | 12 | uma por cidade da rede, quando houver fonte | Secretaria de Turismo tem calendário | `festas.json` | 06 |
| Dados para baixar | 0 | conjunto completo, se D5 | a medir | `/dados/` | 07 |
| Velocidade no celular (LCP) | não medida | abaixo de 2,5 s nas 8 páginas | a medir | PageSpeed, frente 10 passo 1 | 10 |
| Links de fonte quebrados | não medido | menos de 2% | não se aplica | frente 12, passo 7 | 12 |
| Correções recebidas e aplicadas com crédito | 5 respostas em 14/12/2026 | crescer | não têm | registro da frente 03 | 03 |
| Uso do site | não medido | depende de D8 | não se aplica | depende de D8 | — |

## Regras do placar

- Número sem fonte não entra. Se uma medição falhar (por exemplo, cota esgotada), a célula fica "não medido" com a data.
- O placar mostra também onde estamos atrás. O comparativo de 14/12/2026 apontou atraso em acessibilidade do site, idiomas, agenda e material para baixar; essas linhas são as primeiras a acompanhar.
- Volume não é meta onde volume pode baixar a qualidade: lugares no mapa e pesquisas têm "registrar" ou "crescer", nunca um número a bater a qualquer custo.
