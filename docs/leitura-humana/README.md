# Pacote da leitura humana final · Te Amo Paraná

Este diretório reúne o pacote de leitura humana independente previsto no [Plano 15 (P5, D17)](../planejamento/15-prova-publica.md) e no lote **N13 (T15.13)** do plano da rodada noturna.

> **Estado atual:** pacote preparado e versionado para conferência do Claude e encaminhamento posterior pelo Guilherme (Regra 17). **Nenhuma pessoa de fora leu, revisou ou aprovou o site até o momento** (Regra 12). Caso os lotes L6 a L9 sejam mesclados antes do envio, a amostra pode ser mantida como base de `main d4b7e99` ou atualizada no fechamento (N14) com a mesma regra de estratificação.

## Arquivos

- [roteiro-leitura-humana.md](roteiro-leitura-humana.md) — roteiro curto de conferência na fonte original, com os mesmos campos da Regra 25 para permitir cálculo de concordância entre a leitura do Claude e a leitura humana.
- [amostra-60-fichas.csv](amostra-60-fichas.csv) — **60 fichas** sorteadas de forma estratificada e determinística (60 municípios distintos), já com os dados exibidos no site e as colunas de veredito em branco.
- [reservas-substituicao.csv](reservas-substituicao.csv) — **18 fichas reserva** (2 por eixo territorial) para substituição em ordem caso alguma fonte original esteja indisponível ou bloqueada no dia da leitura (Regra 18).

## Desenho da amostra (`semente = 20261215`)

Sorteio determinístico (PRNG Mulberry32, semente `20261215`) sobre o universo de fichas `pronto` com link direto aberto da edição `2026.12` (`main d4b7e99`), excluindo agregadores com barreira de navegador e as 34 fontes previamente registradas como indisponíveis na origem pela Regra 18:

| Dimensão | Distribuição nas 60 fichas |
|---|---|
| **Municípios distintos** | 60 (1 ficha por cidade) |
| **Nível da cidade** | 52 `principal` (86,7%) · 8 `regional` (13,3%) — proporcional à rede de 329 principais e 48 regionais |
| **Eixos territoriais** | Eixos 1 a 6: 7 fichas cada · Eixos 7 a 9: 6 fichas cada |
| **Tipo de fonte** | 31 repositórios universitários · 25 periódicos científicos · 4 dados oficiais/públicos |
| **Recortes sensíveis incluídos** | 21 obras com coautoria múltipla · 11 obras com marca `nc: true` (uso não comercial) |

## Encaminhamento

1. O convite à Prof.ª Eliane (ou a outra pessoa especialista convidada) e o envio deste pacote são exclusivos do **Guilherme** (Regra 17).
2. Cada divergência encontrada na leitura humana (`corrigir` ou `retirar`) entra por PR de correção no repositório e é registrada publicamente em `/errata/`.
3. A taxa de concordância observada (bruta e kappa de Cohen, quando aplicável às fichas sobrepostas com a Regra 25) alimentará a seção de resultados do rascunho de metodologia em `docs/artigo/metodologia-rascunho.md`.
