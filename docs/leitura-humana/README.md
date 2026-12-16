# Pacote da leitura humana final · Te Amo Paraná

Este diretório reúne o pacote de leitura humana independente previsto no [Plano 15 (P5, D17)](../planejamento/15-prova-publica.md), no lote **N13 (T15.13)** e atualizado pelo [Plano 17 (P17.8)](../planejamento/17-rumo-ao-piloto.md).

> **Estado atual:** pacote preparado e versionado para encaminhamento pelo Guilherme (Regra 17). **Nenhuma pessoa de fora leu, revisou ou aprovou o site até o momento** (Regra 12). Pela diretriz do Plano 17 (P17.8), o DOI no Zenodo (D19) permanece **travado** até a conclusão desta leitura humana e da rodada corretiva que ela exigir.

## Arquivos

- [roteiro-leitura-humana.md](roteiro-leitura-humana.md) — roteiro curto de conferência na fonte original, com os mesmos campos da Regra 25 para permitir cálculo de concordância entre a leitura do Claude e a leitura humana.
- [caderno.md](caderno.md) e [caderno.html](caderno.html) — versão para imprimir ou ler sem GitHub (gerada por `scripts/gerar-caderno-leitura-humana.mjs`), com **1 ficha por página** no `@media print`, links clicáveis das fontes e campos para marcar nas 88 fichas (60 da amostra + 10 do suplemento de barreiras + 18 reservas).
- [amostra-60-fichas.csv](amostra-60-fichas.csv) — **60 fichas** sorteadas de forma estratificada e determinística (60 municípios distintos), com os dados exibidos no site, URLs municipais conferidas e colunas de veredito em branco.
- [reservas-substituicao.csv](reservas-substituicao.csv) — **18 fichas reserva** (2 por eixo territorial) para substituição em ordem caso alguma fonte original esteja indisponível ou bloqueada no dia da leitura (Regra 18).
- [suplemento-10-barreiras.csv](suplemento-10-barreiras.csv) — **10 fichas suplementares** (semente `20261216`) de fontes com barreira de navegador ou agregadores excluídos da amostra principal, destinadas a leitura por quem tiver acesso humano/institucional (Plano 17, P17.8 / Achado A8).

## Desenho da amostra (`semente = 20261215`)

Sorteio determinístico (PRNG Mulberry32, semente `20261215`) sobre o universo de fichas `pronto` com link direto aberto da edição `2026.12` (`main d4b7e99`), excluindo agregadores com barreira de navegador e as 34 fontes previamente registradas como indisponíveis na origem pela Regra 18:

| Dimensão | Distribuição nas 60 fichas |
|---|---|
| **Municípios distintos** | 60 (1 ficha por cidade) |
| **Nível da cidade** | 52 `principal` (86,7%) · 8 `regional` (13,3%) — proporcional à rede na data do sorteio |
| **Eixos territoriais** | Eixos 1 a 6: 7 fichas cada · Eixos 7 a 9: 6 fichas cada |
| **Tipo de fonte** | 31 repositórios universitários · 25 periódicos científicos · 4 dados oficiais/públicos |
| **Recortes sensíveis incluídos** | 21 obras com coautoria múltipla · 11 obras com marca `nc: true` (uso não comercial) |

## Nota metodológica sobre viés de seleção (Achado A8 · P17.8)

A amostra principal de 60 fichas **exclui** agregadores com barreira automatizada (`oasisbr.ibict.br`, `bdtd.ibict.br`) e as **34 fontes problemáticas** bloqueadas na coleta por agentes (Regra 18). Como fontes com barreira costumam ser menos revisadas na origem, **a taxa de erro real do acervo inteiro tende a ser maior do que a taxa medida apenas nas 60 fichas**.

Para tornar esse viés visível sem descartar o sorteio original, o pacote inclui a recomendação e a planilha [suplemento-10-barreiras.csv](suplemento-10-barreiras.csv) com **10 fichas de fontes com barreira** (8 domínios distintos, 10 municípios distintos), para leitura por quem tiver acesso direto por navegador ou rede institucional. Os resultados dos dois conjuntos serão publicados separadamente e em conjunto.

## Cálculo pós-leitura e trava pré-DOI (P17.8)

Assim que as planilhas retornarem preenchidas:

1. Rodar `node scripts/avaliar-leitura-humana.mjs --gravar` para gerar `docs/leitura-humana/resultado-leitura-humana.json` com:
   - taxa pontual de erro (`corrigir + retirar`) e **intervalo de confiança de 95% (Wilson)**;
   - **concordância bruta e kappa de Cohen** frente às fichas sobrepostas com a leitura independente do Claude (`trabalho/qualidade/**/leitura-claude-*.csv`);
   - quebra dos erros por campo (`autoria`, `ano`, `instituicao`, `pertinencia`, `resumo`, `leitura_cidade`) e por repositório de origem.
2. **Publicação sem atenuação:** o resultado entra em `docs/artigo/metodologia-rascunho.md` e em `/sobre/`, com o número real de erros encontrados, mesmo se alto.
3. **Trava pré-DOI (5%):** se o **limite superior do IC 95%** ultrapassar **5%**, é obrigatória uma rodada corretiva sistemática por tipo/repositório de erro encontrado (com registro em `/errata/`) antes da liberação do workflow `.github/workflows/release-zenodo.yml` e da publicação do DOI (D19).

## Encaminhamento

1. O convite à Prof.ª Eliane (ou a outra pessoa especialista convidada) e o envio deste pacote são exclusivos do **Guilherme** (Regra 17).
2. Cada divergência encontrada na leitura humana (`corrigir` ou `retirar`) entra por PR de correção no repositório e é registrada publicamente em `/errata/`.
