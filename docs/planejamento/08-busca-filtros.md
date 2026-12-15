# 08 · Busca e filtros

Estado: concluída em 14/12/2026 (PR #58 — índice `dist/busca.json` no build com particionamento automático acima de 280 KB gz e teto de 300 KB no CI, busca global única no topo com carregamento sob demanda, teclado e sugestões para "Minha cidade", filtros compartilháveis por URL em `/lugares/`, chip "Com informação de acessibilidade" no mapa e em `/lugares/`, filtros de linha/tipo revisado/ano no acervo escolar e `tests/busca.test.mjs`).

## Objetivo

Achar qualquer coisa do site em uma busca só, de qualquer página: cidade, lugar, rota, referência, festa. E filtrar a lista de lugares e o acervo pelo que interessa a uma escola.

## Ponto de partida

- O mapa (SPA, `src/main.ts`) já tem busca de lugares e filtros por categoria e por momento.
- O acervo tem busca própria no painel da escola (`EscolaEixosModal.ts`); a galeria de fotos e "Minha cidade" também têm a sua.
- As páginas geradas (`/lugares/`, `/cidade/…`, `/eixo/…`) não têm busca nem filtro. O comparativo de 14/12/2026 apontou essa lacuna.

## Critério de pronto da frente

- Caixa de busca única no cabeçalho de todas as páginas, que acha cidades, lugares, rotas e trabalhos, com resultado em menos de 100 ms num celular comum.
- Busca tolerante a acento e a maiúsculas ("sao jose" acha "São José").
- `/lugares/` com filtros por eixo, território, categoria, acesso gratuito, momento e "com informação de acessibilidade", com o estado do filtro no endereço (pode ser compartilhado).
- Acervo com filtros por eixo, linha temática, cidade, tipo de trabalho e ano.

## Passos executáveis

1. **Índice de busca no build.** `scripts/indice-busca.mjs` gera `dist/busca.json` pequeno: para cada item, `{tipo, titulo, cidade, url, termos}`, com termos sem acento. Sem biblioteca nova. Medir o tamanho; se passar de 280 KB comprimido (teto CI: 300 KB), dividir por tipo e carregar sob demanda.
2. **Busca no cabeçalho.** Componente pequeno em TypeScript que carrega o índice no primeiro foco da caixa, busca por prefixo e por palavras, e agrupa o resultado por tipo. Teclado completo (setas, Enter, Esc) e anúncio do número de resultados em `aria-live`.
3. **Páginas geradas.** `scripts/edicao.mjs` injeta a caixa de busca em todas as páginas, como já faz com o link de pular.
4. **Filtros em `/lugares/`.** Os dados já estão em `atrativos.json`; os filtros são botões que escondem e mostram itens da lista gerada, sem recarregar. Estado no endereço (`?eixo=5&gratuito=1`).
5. **Filtros no acervo.** Mesma lógica nas páginas de eixo e no painel da escola, reaproveitando o componente.
6. **Busca vazia útil.** Quando nada for achado, sugerir "Minha cidade" (que cobre os 399 municípios) e as cidades mais próximas pelo nome.
7. **Teste.** O índice tem um item para cada cidade da rede, cada lugar e cada rota; "sao jose" e "foz" retornam o que devem.

## Riscos

- **Índice pesado com o crescimento das ondas.** Mitigação: medir a cada onda; dividir por tipo.
- **Duas buscas diferentes confundem** (mapa e cabeçalho). Mitigação: a do cabeçalho leva ao mapa já filtrado quando o resultado é um lugar.

## Dependências

- Nenhuma para começar. A frente 04 (passo 9) usa o filtro de acessibilidade daqui.

## Como conferir no ar

- Em `/cidade/<slug>/`, buscar o nome de outra cidade e chegar à página dela.
- Em `/lugares/?eixo=5&gratuito=1`, ver só lugares gratuitos do eixo 5.
