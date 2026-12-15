# 02 · Profundidade por cidade: texto, eixos e roteiros

Estado: concluída em sua camada editorial e de rotas (PRs #62, #63, #64 e #65 + ondas da Frente 01 — 15/12/2026): **381/381 cidades da rede (100%)** com texto escolar conferido por revisor independente e pergunta de estudo (`{ texto, pergunta }`), **0 cidades principais com menos de 2 `pronto`**, linhas temáticas e bloco `"Para levar a turma"` em toda página de cidade, sequência geográfica de leitura em todos os 9 eixos, e **26 rotas** (5 novas rotas regionais de 1 dia cobrindo Norte Pioneiro, Vales do Iguaçu, Lago de Itaipu, Norte do Paraná e Rotas do Pinhão). A ampliação de acessibilidade local (passo 11, rumo a 150 fichas) e novas fotografias cedidas (passo 12) seguem vinculadas às respostas institucionais da Frente 03 (Regra 1 e Regra 17).

## Objetivo

Fazer cada página de cidade falar melhor do lugar do que qualquer outro site do estado: um texto próprio do que as pesquisas contam, ligado aos 9 eixos e às 9 linhas temáticas (D15), com lugares bem descritos e um roteiro de estudo e de visita.

## Ponto de partida (14/12/2026)

| Item | Hoje |
|---|---|
| Cidades com texto "O que as pesquisas contam" | 37 de 145 (só as que entraram pelas pesquisas) |
| Cidades com lugar no mapa e sem esse texto | 108 |
| Cidades com menos de 2 trabalhos `pronto` | 9: Londrina e Fazenda Rio Grande (0); Goioerê, Bituruna, Paiçandu, Mandirituba, Quatro Barras, Marilena e Nova Londrina (1) |
| Cidades citadas em alguma rota | 43 de 145 |
| Cidades com 1 lugar / 2 lugares no mapa | 24 / 41 |
| Fichas sem acessibilidade descrita | 305 de 322 |
| Fichas sem foto principal | 200 de 322 |

Os dois casos de zero têm causas diferentes, conferidas em 14/12/2026:

- **Londrina não tem nenhuma entrada** em `porCidade` de `eixos-escola.json`. Não é falta de pesquisa: a cidade com mais pesquisa do Norte ficou sem ligação ao acervo. O conteúdo do Team Olondrina pode ser a fonte, mas cada trabalho tem de ser reaberto e lido antes de virar `pronto`.
- **Fazenda Rio Grande tem 18 trabalhos** em `porCidade`, 14 `complementar` e 4 `conferir`, nenhum `pronto`. Basta reabrir os 4 `conferir` e os complementares mais promissores.

## Critério de pronto da frente

- As 145 cidades da rede (e todas as que entrarem pela frente 01) têm texto em `leituras-cidades.json`.
- Nenhuma cidade do nível principal com menos de 2 trabalhos `pronto` sobre ela. As cidades do segundo nível seguem os critérios de [01b](01b-segundo-nivel.md).
- Cada cidade aparece em pelo menos uma sequência de estudo (rota de leitura ou de visita).
- Cada cidade com lugar no mapa tem pelo menos 2 lugares, ou um registro dizendo por que não.
- Pelo menos 150 fichas com acessibilidade descrita a partir de fonte oficial ou resposta do próprio lugar.

## Passos executáveis

### A. Texto de cada cidade

1. **Texto para as 108 cidades do mapa.** Para cada cidade, um agente lê os trabalhos `pronto` dela em `eixos-escola.json` (abrindo os links, não só o campo `tx`) e escreve 3 a 5 frases de guia escolar, citando a autoria. Saída em `trabalho/ondas/profundidade/textos_<grupo>.json`, 12 cidades por grupo. Critério: cada frase aponta para um trabalho lido; nada de horário, preço ou superlativo sem fonte.
2. **Conferência cruzada.** Um segundo agente compara cada texto com os trabalhos citados e marca qualquer frase sem apoio. Frase sem apoio sai.
3. **Integrar.** Acrescentar os textos em `leituras-cidades.json`. A página `/cidade/<slug>/` já mostra a seção quando o texto existe (`scripts/hubs.mjs`, linha 133), então não há código novo.
4. **Fechar as 9 cidades curtas.** Mesmo processo da frente 01, passo 9, para chegar a 2 `pronto`. Londrina primeiro.

### B. Ligação aos eixos e às linhas temáticas

5. **Linha temática por cidade.** Cada trabalho já tem o campo `l` (linha). Gerar para cada cidade as 1 a 3 linhas mais presentes e mostrar na página da cidade, com link para a página do eixo. Mudança pequena em `scripts/hubs.mjs`, sem dado novo.
6. **Pergunta de estudo por cidade.** Para cada cidade, uma pergunta curta que a turma pode investigar, tirada das linhas temáticas de `eixos-escola.json` (`linhasTematicas[].pergunta`) e adaptada ao que as pesquisas da cidade contam. Campo novo `pergunta` em `leituras-cidades.json` (passa de texto para objeto `{texto, pergunta}`; ajustar `hubs.mjs` e o teste de integridade). **Atenção à ordem:** essa mudança de formato quebra o integrador da frente 01. Fazer num PR só, que muda o formato, o `hubs.mjs`, o teste e o integrador juntos, e nunca com uma onda aberta.

### C. Roteiros

7. **Sequências de leitura por eixo.** Cada eixo ganha uma rota "somente leitura" (o campo `somenteLeitura` já existe em `roteiros.json`) que passa por todas as cidades do eixo sem lugar no mapa, na ordem geográfica. Assim as cidades que entraram pelas pesquisas aparecem numa rota.
8. **Rotas de visita regionais.** Para cada território turístico com 4 ou mais cidades com lugar, uma rota regional de 1 dia, com 4 a 6 paradas, só com lugares que tenham horário conferido ou a frase "Confirmar horários". Começar pelos territórios sem rota hoje.
9. **Roteiro de estudo por cidade.** Na página da cidade, um bloco "Para levar a turma": o lugar, o trabalho que explica o lugar e a pergunta do passo 6. Sai dos dados que já existem; só código em `hubs.mjs`.

### D. Mais e melhores lugares

10. **Segundo lugar nas 24 cidades com um só.** Agente procura 1 ou 2 lugares públicos com fonte e ponto no OpenStreetMap com nome igual ao da fonte (regra 6). PR separado por lote de 12 cidades.
11. **Acessibilidade nas fichas.** Só de fonte oficial ou resposta escrita do próprio lugar (como as do Museu do Milênio e do PESB em 14/12/2026). Sem fonte, o campo fica vazio e a ficha diz "Confirmar condições de acesso antes de ir". Os pedidos às prefeituras são da frente 03.
12. **Fotos.** Só com licença livre (Wikimedia Commons) ou cedidas por escrito com crédito (como o Museu Histórico de Londrina). Prioridade: as 200 fichas sem foto principal, começando pelas que estão em rotas.

## Riscos

- **Texto genérico que serve a qualquer cidade.** Mitigação: cada frase precisa citar um trabalho da própria cidade.
- **Repetir a pesquisa com outras palavras e errar o sentido.** Mitigação: passo 2 com agente separado.
- **Arquivo de leituras grande demais.** 400 textos de 5 frases cabem em menos de 600 KB; sem problema.
- **Rotas com lugares de horário incerto.** Mitigação: só "Confirmar horários" quando não houver fonte, nunca horário inventado.
- **Fotos sem licença.** Mitigação: só Commons ou cessão por escrito, com o crédito na ficha.

## Dependências

- Passos 1 a 4 podem começar já, nas cidades que estão no ar.
- Passo 6 muda o formato de `leituras-cidades.json`; combinar com o integrador da frente 01 (passo 1) para que as ondas novas já gravem no formato novo.
- Passo 11 depende das respostas da frente 03.

## Como conferir no ar

- 5 páginas de cidade com mapa mostram "O que as pesquisas contam" e as linhas temáticas.
- A página de um eixo lista a rota de leitura com todas as cidades do eixo.
- Uma rota regional nova abre em `/passeios/<id>/` com todas as paradas no mapa.
