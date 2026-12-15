# 10 · Velocidade, SEO e comparativo contínuo

Estado: implementada (PR #60 código/SEO/velocidade + PR #61 carga real de `conferidoEm` — 15/12/2026). Medição móvel 4G registrada em `docs/planejamento/medicoes/velocidade-2026-12-15.md` (8/8 páginas com LCP < 2,5 s, CLS ≤ 0,0155 e capa inicial em 10,9 KB JS + 9,5 KB CSS gzip); teste de peso (`tests/peso-bundle.test.mjs`) e sitemap particionado acima de 300 cidades (`scripts/sitemap.mjs`) ativos no CI; JSON-LD `Place`/`City` com `containedInPlace` Paraná, ligações internas entre cidades vizinhas do território e rotas nos lugares, `conferidoEm` real sem datas inventadas e destaque do território turístico oficial no ar.

## Objetivo

Ser encontrado antes dos portais oficiais quando alguém procura uma cidade ou um lugar do Paraná para estudar, e abrir rápido no celular de uma escola com internet fraca. E medir, de tempos em tempos, se continuamos à frente das melhores referências do estado.

## Ponto de partida

- Velocidade nunca medida: a cota pública do PageSpeed estava esgotada em 14/12/2026.
- `src/data/eixos-escola.json` tem cerca de 1 MB e cresce a cada onda da frente 01; `atrativos.json` e `atrativos-detalhes.json` têm cerca de 320 KB e 370 KB. Só `atrativos.json` vai na página inicial; os outros dois já carregam sob demanda.
- As fichas não dizem quando foram conferidas pela última vez.
- Cada cidade da rede já tem o campo `territorio` (território turístico oficial), mas ele não aparece com destaque na página da cidade.
- O comparativo de 14/12/2026 não conseguiu abrir o portal de turismo de Curitiba nem o portal do Patrimônio Cultural do Paraná.

## Critério de pronto da frente

- Medição de velocidade registrada para 8 páginas, em celular, com LCP abaixo de 2,5 s e CLS abaixo de 0,1 em todas.
- Nenhum arquivo de dados carregado na página inicial acima de 300 KB comprimido.
- Cada ficha mostra "Conferido em DD/MM/AAAA" com a data real da última leitura da fonte.
- A página da cidade mostra o território turístico oficial e se a cidade está no Mapa do Turismo Brasileiro, com fonte.
- Comparativo refeito a cada trimestre, com as referências que faltaram.

## Passos executáveis

### Velocidade

1. **Medir.** Rodar o PageSpeed Insights (pelo site, à mão ou por agente com navegador) em: início, mapa, `/lugares/`, uma cidade com mapa, uma cidade só com pesquisas, um lugar, uma rota, `/escola/`. Gravar em `docs/planejamento/medicoes/velocidade-AAAA-MM-DD.md`.
2. **Dividir os dados grandes.** Conferido em 14/12/2026: o painel da escola, com `eixos-escola.json`, já carrega só quando é aberto (`import()` em `src/main.ts`), e o mesmo vale para `atrativos-detalhes.json` e `ficha-estudos.json` na ficha. O que vai para a página inicial é `atrativos.json` (cerca de 320 KB, importado direto em `src/data/catalogo.ts`). Passos: (a) medir o pedaço da página inicial no `dist/`; (b) tirar de `atrativos.json` o que só a ficha usa (`resumo` longo, `horarios`, `acesso`) e mandar para o arquivo carregado sob demanda; (c) dividir `eixos-escola.json` por eixo quando passar de 2 MB, para o painel abrir mais rápido. Junto com a frente 12, que já reformata esses arquivos.
3. **Imagens.** Conferir que as fotos têm largura e altura declaradas, formato moderno e carregamento tardio abaixo da dobra.
4. **Mapa sob demanda.** O MapLibre só carrega quando a pessoa abre o mapa; nas páginas geradas, nunca.
5. **Teste de peso.** Teste novo que falha se algum JSON em `dist/` carregado na página inicial passar do limite combinado.

### SEO

6. **Conferir o que já existe.** Com o build, validar o JSON-LD de 10 páginas no validador de dados estruturados e anotar avisos.
7. **Página de cidade como resposta.** Título "<Cidade> (PR): o que as pesquisas contam, lugares e rotas"; descrição a partir do texto da cidade (frente 02); JSON-LD `Place` com `containedInPlace` do Paraná.
8. **Ligações internas.** Cada cidade liga às vizinhas do mesmo território; cada lugar liga à cidade, ao eixo e às rotas onde aparece.
9. **Sitemap por tipo.** Dividir o `sitemap.xml` em índice + cidades, lugares, rotas e eixos quando a rede passar de 300 cidades.

### Confiabilidade visível

10. **"Conferido em".** Campo `conferidoEm` em `atrativos-detalhes.json`, preenchido só com a data real em que a fonte foi lida numa tarefa registrada (PR ou relatório de onda). Fichas sem data registrada mostram "Data de conferência não registrada", nunca uma data inventada. Primeira carga: as fichas mexidas em PRs com data conhecida.
11. **Território e Mapa do Turismo.** Na página da cidade, "Território turístico: … (Secretaria de Turismo do Paraná)" e, se confirmado na fonte oficial, "Integra o Mapa do Turismo Brasileiro". A lista oficial de municípios do Mapa do Turismo precisa ser lida na fonte do Ministério do Turismo; o comparativo de 14/12/2026 não conseguiu (página em JavaScript). Prioridade das ondas da frente 01 pode subir para esses municípios.

### Comparativo contínuo

12. **Refazer a cada trimestre** com o mesmo roteiro do comparativo de 14/12/2026 (Viaje Paraná, Secretaria de Turismo), mais o portal de turismo de Curitiba, o Patrimônio Cultural do Paraná, os portais municipais de Foz do Iguaçu e Londrina e o Museu Paranaense. Salvar no Drive como documento novo, com a data no nome, e resumir aqui a tabela "quem está melhor".

## Riscos

- **Medição varia de um dia para outro.** Mitigação: três medições por página, registrar a mediana.
- **Data de conferência falsa.** Mitigação: só data registrada; regra 1.
- **Dividir os JSON quebra o painel da escola.** Mitigação: teste de integração antes e depois.

## Dependências

- Frente 02 dá o texto para a descrição da página da cidade.
- Frente 01 aumenta o peso dos dados; o passo 2 deve vir antes da onda 5.

## Como conferir no ar

- Nova medição com os limites atingidos.
- Uma ficha mostra "Conferido em" e uma cidade mostra o território.

## Resumo do comparativo — 15/12/2026

Documento completo salvo no Drive como `comparativo-2026-12-15.md` (pasta interna do projeto), incluindo os 5 portais que faltaram em 14/12/2026 (Curitiba, Patrimônio Cultural/CPC, Museu Paranaense, Destino Foz e Portal de Londrina) e a base oficial do **Mapa do Turismo Brasileiro 2026** (166 municípios do Paraná em `src/data/mapa-turismo-2026.json`).

| Dimensão | Te Amo Paraná (15/12/2026 — pós-Frentes 01–12) | Referências estaduais e municipais | Quem está melhor |
|---|---|---|---|
| Pesquisas acadêmicas por cidade com crédito e link | 381 cidades, 2.116 referências (rumo a 399) | CPC só bens tombados; demais não têm | **Te Amo Paraná** |
| Mapa interativo + páginas estáticas + PDF A4 + busca global | Sim (Frentes 08, 09, 10) | Busca parcial; sem PDF escolar A4 | **Te Amo Paraná** |
| Acessibilidade web (WCAG AA, barra, VLibras, teclado) | Sim (VLibras sob demanda, 16px, alto contraste) | SETU, CPC, MUPA, Curitiba e Foz têm VLibras; Londrina sem VLibras | **Empate técnico** |
| Idiomas | 3 idiomas no ar (`/`, `/en/`, `/es/`, 112 páginas + `hreflang` — Frente 05) | Destino Foz (7 idiomas); Viaje PR (GTranslate + EN/ES) | **Destino Foz (volume de idiomas) / Te Amo Paraná (SEO estático trilíngue)** |
| Calendário de festas por município | 318 festas em 165 cidades com filtro por mês/território (Frente 06) | SETU sem filtro por município; agendas locais | **Te Amo Paraná** |
| Dados abertos (CSV/GeoJSON CC BY 4.0) | 4 conjuntos abertos em `/dados/` com Dataset JSON-LD (Frente 07) | Nenhum portal estadual oferece | **Te Amo Paraná** |
| Velocidade móvel 4G (LCP < 2,5 s / CLS < 0,1) | 8/8 páginas medidas (0,65 s a 2,49 s; CLS ≤ 0,0155) | Não medido | **Te Amo Paraná** |
