# 09 · PDF imprimível das rotas e das cidades

Estado: concluída (PR #59 — 15/12/2026; falta apenas a pergunta de estudo por cidade da frente 02, passo 6, que entra automaticamente no bloco da cidade assim que o arquivo for migrado). Já existiam o botão "Imprimir ou salvar PDF" nas páginas de rota (`scripts/passeios.mjs`) e os PDFs do caderno do 4º ano e das 10 aulas; agora toda rota gera mapa estático SVG (respeitando a Regra 7), ficha detalhada para impressão (o que observar, horários com aviso de confirmação e pesquisa) e QR, e toda página `/cidade/<slug>/` traz botão "Imprimir ou salvar PDF", mapa estático SVG quando há pontos visitáveis, QR e folha A4 com fontes `>= 10pt`.

## Objetivo

Que o professor imprima uma rota ou uma cidade numa folha boa de levar para a sala ou para a saída de campo: mapa, paradas, o que observar, a pesquisa que explica cada lugar e um código QR para voltar ao site.

## Critério de pronto da frente

- Cada rota e cada cidade imprimem em A4, em até 2 folhas, sem cortar texto, sem menus, com mapa estático e QR.
- O PDF gerado pelo navegador ("Salvar como PDF") sai igual ao impresso.
- Funciona sem internet depois de aberta a página (o app já guarda rotas offline).

## Passos executáveis

1. **CSS de impressão.** `@media print` para páginas de rota e de cidade: esconder cabeçalho, barra e mapa interativo; mostrar a versão para impressão; quebras de página entre paradas; links com o endereço visível.
2. **Mapa estático.** No build, gerar uma imagem SVG simples de cada rota (contorno do Paraná, paradas numeradas, sem fundo de satélite), usando os dados de `public/geo` que já existem. Sem dependência nova.
3. **QR.** A dependência `uqr` já está no projeto: gerar no build o QR de cada rota e cidade, em SVG.
4. **Conteúdo da folha.** Para cada parada: nome, o que observar (de `porQueVisitar`), "Confirmar horários" ou o horário com fonte, e a pesquisa que explica o lugar (autoria e ano). No fim, a pergunta de estudo da cidade (frente 02, passo 6).
5. **Botão também nas cidades.** "Imprimir ou salvar PDF" nas páginas `/cidade/<slug>/`.
6. **Teste.** Toda rota tem SVG de mapa e QR depois do build; a página de impressão não tem texto com fonte menor que 10pt.

## Riscos

- **Horário impresso fica velho.** Mitigação: a folha traz a data de impressão e "confirme horários antes de ir".
- **Mapa estático com ponto errado.** Mitigação: só lugares que já têm ponto conferido; leituras sem ponto aparecem em lista, não no mapa.

## Dependências

- Frente 02 (pergunta de estudo) para o fecho da folha; dá para lançar sem ele.

## Como conferir no ar

- Abrir uma rota, "Imprimir ou salvar PDF", conferir as 2 folhas e ler o QR com o celular.
