# 00 · Estado atual (14/12/2026)

## Números no ar

| Item | Valor | Onde está |
|---|---|---|
| Cidades na rede | 145 de 399 | `src/data/rede-parana.json` (`resumo.cidades`) |
| Cidades com lugar no mapa | 108 | `noMapa: true` em `rede-parana.json` |
| Cidades que entraram só pelas pesquisas | 37 | `noMapa: false`; texto em `src/data/leituras-cidades.json` |
| Cidades no segundo nível (pesquisas da região) | 0 | decidido em 14/12/2026, ainda não implementado ([01b](01b-segundo-nivel.md)) |
| Lugares no mapa | 322 | `src/data/atrativos.json` + `atrativos-detalhes.json` |
| Cidades com 1 lugar / 2 lugares / 3 ou mais | 24 / 41 / 43 | contagem de `atrativos.json` |
| Fichas com acessibilidade descrita | 17 de 322 | `acessibilidade` em `atrativos-detalhes.json` |
| Fichas com foto principal | 122 de 322 | `fotoPrincipal` em `atrativos.json` |
| Referências acadêmicas | 1328 (511 prontas, 619 complementares, 185 a conferir, 13 com restrição) | `src/data/eixos-escola.json` |
| Rotas | 21 | `src/data/roteiros.json` |
| Eixos / territórios turísticos | 9 / 18 | `rede-parana.json` |
| "Minha cidade" | 399 municípios | `src/components/MinhaCidade.ts` |

## Páginas geradas

- `/cidade/<slug>/` para cada cidade da rede (`scripts/hubs.mjs`). Cidade sem lugar mostra "O que as pesquisas contam" e os trabalhos.
- `/lugar/<id>/` para cada lugar (`scripts/lugares.mjs`).
- `/eixo/…`, `/territorio/…`, `/passeios/`, `/escola/`, `/agenda-2030/`, `/sobre/`.
- Dados estruturados (JSON-LD) em todas as páginas geradas (`scripts/seo-jsonld.mjs`).
- Link "Pular para o conteúdo" em todas as páginas (PR #48, já no ar).

## Como testar

- `node --test tests/*.test.mjs` roda local; 7 testes precisam do build (`npm run build`) e passam no CI.
- O CI `verificar` constrói e roda tudo. Publicação pela Cloudflare Pages ao mesclar na `main`.
- No ar: `https://ncs.org.br/te-amo-parana/`.

## Fora da rede

254 municípios, listados em [dados/municipios-fora-da-rede.csv](dados/municipios-fora-da-rede.csv) com região intermediária do IBGE, território turístico oficial e quantas referências já apareceram no acervo:

| Referências já vistas | Municípios |
|---|---|
| 2 ou mais | 13 |
| 1 | 63 |
| nenhuma | 178 |

Cinco municípios não casaram com a lista oficial de territórios por grafia: Bela Vista da Caroba, Catanduvas, Espigão Alto do Iguaçu, Ibema e Pérola d'Oeste. Nova Londrina aparece em dois territórios na página oficial.

## Material de trabalho fora do repositório

- Pasta do Drive "Team Olondrina — Expansão Paraná": Visão geral v11, Pendências das 79 cidades, Comparativo com as referências do estado (14/12/2026).
- Lista oficial de territórios: página "Territórios do Turismo do Paraná" da Secretaria de Turismo (Decreto Estadual 10.256/2025).
