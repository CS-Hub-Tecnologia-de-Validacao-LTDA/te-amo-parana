# 04 · Acessibilidade do site e dos lugares

Estado: parte técnica e estrutura concluídas em 14/12/2026 (PR #57 — medição em `medicoes/a11y-2026-12-14.md`, fonte 16px e ≥0,8rem, contraste, `prefers-reduced-motion`, `prefers-contrast`, barra persistente Alto contraste + A/A+/A++ + VLibras sob demanda conforme D3, teclado e `aria-live` no mapa, `/acessibilidade/`, campo estruturado `acessibilidade` e `tests/acessibilidade.test.mjs`). Filtro "Com informação de acessibilidade" entra na frente 08; preenchimento contínuo até 150 fichas segue com as fontes da frente 03.

## Objetivo

Deixar de estar atrás do Viaje Paraná no único ponto em que ele é claramente melhor (contraste, tamanho de fonte, Libras) e passar à frente em acessibilidade dos lugares, que nenhum portal do estado informa por atrativo.

## Ponto de partida (14/12/2026)

- Fonte base de 15px e muitos textos entre 0,71rem e 0,8rem em `src/style.css`.
- O mapa (`src/components/MapaInterativo.ts`, MapLibre) não tem nenhum atributo `aria-`; a lista lateral é o caminho acessível hoje.
- Sem regra para `prefers-reduced-motion` nem `prefers-contrast`.
- Sem controles de contraste e de tamanho de fonte; sem VLibras.
- 17 de 322 fichas descrevem acessibilidade do lugar; não existe filtro por acessibilidade.

## Critério de pronto da frente

- Todas as páginas passam numa checagem automática de WCAG 2.1 AA (contraste, nomes acessíveis, hierarquia de títulos) com zero erros graves.
- Barra de acessibilidade com alto contraste e três tamanhos de fonte, que lembra a escolha entre páginas.
- O mapa pode ser usado só com teclado, ou a página diz claramente onde está a alternativa em lista.
- VLibras no ar, se o Guilherme decidir (passo 6).
- Pelo menos 150 fichas com acessibilidade descrita a partir de fonte; filtro "com informação de acessibilidade" na lista e no mapa.

## Passos executáveis

1. **Medir antes de mexer.** Rodar uma checagem automática (axe ou Lighthouse, pelo navegador, sem instalar nada no repositório) em 8 páginas: início, mapa, `/lugares/`, uma cidade com mapa, uma cidade só com pesquisas, um lugar, uma rota, `/escola/`. Gravar o resultado em `docs/planejamento/medicoes/a11y-AAAA-MM-DD.md`.
2. **Tamanho e contraste no CSS.** Subir a fonte base para 16px, nenhum texto abaixo de 0,8rem, e corrigir as cores que falharem no contraste 4,5:1. Acrescentar `@media (prefers-reduced-motion: reduce)` para desligar animações e voos de câmera do mapa.
3. **Barra de acessibilidade.** Botões "Alto contraste" e "A A+ A++" no cabeçalho de todas as páginas (SPA e páginas geradas por `scripts/edicao.mjs`). A escolha fica em `localStorage` e vira uma classe no `<html>`. Sem biblioteca nova.
4. **Mapa e teclado.** Dar nome acessível ao mapa, anunciar a ficha aberta numa região `aria-live`, permitir navegar pelos marcadores visíveis com Tab ou setas, e pôr ao lado do mapa o link "Ver estes lugares em lista".
5. **Títulos e regiões.** Um único `h1` por página, regiões `main`, `nav` e `footer` com nome, e botões que são botões (não `div` clicável).
6. **VLibras.** **Decisão do Guilherme**: o VLibras é um script externo do governo federal que carrega código de outro domínio em todas as páginas. Se ele aprovar, carregar o widget só quando a pessoa clicar em "Libras" na barra (carga sob demanda), e ajustar a política de segurança em `public/_headers` para o domínio do VLibras.
7. **Página de acessibilidade.** `/acessibilidade/` explica os recursos do site, como pedir ajuda e como sugerir correção (liga com a frente 03, passo 5).
8. **Acessibilidade dos lugares.** Campo `acessibilidade` estruturado em `atrativos-detalhes.json`: `{rampa, banheiro, piso, estacionamento, observacao, fonte, data}`, cada item só com fonte oficial ou resposta escrita do lugar. Sem fonte, o item fica ausente e a ficha diz "Confirmar condições de acesso antes de ir". Migrar os 17 textos de hoje sem perder nada.
9. **Filtro de acessibilidade.** Chip "Com informação de acessibilidade" no mapa e em `/lugares/` (frente 08). O filtro nunca diz "acessível"; diz "com informação".
10. **Teste que não deixa voltar atrás.** Teste novo em `tests/` que falha se surgir texto com fonte abaixo de 0,8rem no CSS, imagem sem `alt` nas páginas geradas ou página sem o link de pular. Sem dependência nova.

## Riscos

- **Mudança de fonte quebra o layout do painel do mapa.** Mitigação: conferir em celular de 360px antes de mesclar.
- **VLibras pesa e chama domínio externo.** Mitigação: carga sob demanda e decisão do Guilherme.
- **Dizer que um lugar é acessível sem ter certeza.** Mitigação: só "com informação", sempre com fonte e data.

## Dependências

- Passo 9 depende da frente 08 (filtros).
- Passo 8 recebe dados da frente 03 (respostas das prefeituras).

## Como conferir no ar

- Tab a partir do topo de qualquer página mostra "Pular para o conteúdo" e depois a barra de acessibilidade.
- Alto contraste e fonte maior continuam ligados ao trocar de página.
- Nova medição em `medicoes/` sem erros graves.
