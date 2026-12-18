# Cidades candidatas ao piloto escolar (Plano 17 · P17.3 / Plano 18 · P18.1)

Gerado automaticamente por `node scripts/gerar-candidatas-piloto.mjs` em 2026-12-16.

> **Decisão pendente (Regra 23):** esta lista **não escolhe** as cidades do piloto. A seleção final de **5 a 10 municípios** cabe ao **Guilherme**, antes do início da conferência integral (P17.4). Nenhum texto do site ou do repositório trata estas cidades como definidas para o piloto.

## Critérios aplicados pelo script

1. **Critério único D21 (obrigatório):** município no nível `principal` com **2 ou mais pesquisas próprias `pronto` com `pertinencia: "lugar"`** (sem contar IBGE, dado oficial, pesquisa regional nem `coleta`).
2. **Prioridade geográfica:** NRE de Londrina primeiro, seguido pelos NREs vizinhos (Apucarana, Cornélio Procópio, Maringá, Ibaiti, Telêmaco Borba).
3. **Abertura das fontes:** cruza 100% das URLs de cada município com o mapa real de fontes (`trabalho/qualidade/<data>/fontes-acesso.csv`, Regra 18), dando preferência na ordenação a municípios cujas fontes abrem sem barreira.
4. **Inventário por tipo de ficha:** discrimina pesquisas (e quantas são próprias `lugar`), IBGE, outras referências, lugares no mapa, festas e leitura escolar, além da média atual de palavras por frase da leitura.

## Lista de até 15 candidatas

| # | Município | NRE | Eixo | Pesq. próprias (`lugar`) | Fichas por tipo (pesq / IBGE / outras / mapa / festa / leitura) | Total de fichas | Fontes que abrem sem barreira | Média atual (pal./frase) |
|---:|---|---|---:|---:|---|---:|---|---:|
| 1 | **Tamarana** | Londrina | 5 | 3 | 4 / 1 / 0 / 0 / 2 / 1 | 8 | 6/6 | 16.8 |
| 2 | **Cafeara** | Londrina | 5 | 2 | 2 / 1 / 0 / 0 / 0 / 1 | 4 | 3/3 | 16.7 |
| 3 | **Guaraci** | Londrina | 5 | 2 | 2 / 1 / 0 / 0 / 0 / 1 | 4 | 3/3 | 16.5 |
| 4 | **Sertanópolis** | Londrina | 5 | 2 | 3 / 1 / 0 / 0 / 0 / 1 | 5 | 4/4 | 16.3 |
| 5 | **Bela Vista do Paraíso** | Londrina | 5 | 2 | 3 / 1 / 1 / 0 / 0 / 1 | 6 | 5/5 | 15.6 |
| 6 | **Primeiro de Maio** | Londrina | 5 | 2 | 2 / 1 / 0 / 0 / 2 / 1 | 6 | 4/4 | 16.8 |
| 7 | **Rolândia** | Londrina | 5 | 6 | 16 / 0 / 0 / 2 / 4 / 1 | 23 | 16/17 (1 com barreira/erro) | 16.7 |
| 8 | **Cambé** | Londrina | 5 | 4 | 9 / 1 / 1 / 2 / 1 / 1 | 15 | 15/16 (1 com barreira/erro) | 16.5 |
| 9 | **Porecatu** | Londrina | 5 | 2 | 3 / 0 / 0 / 2 / 2 / 1 | 8 | 5/6 (1 com barreira/erro) | 16.8 |
| 10 | **Ibiporã** | Londrina | 5 | 2 | 8 / 1 / 1 / 2 / 2 / 1 | 15 | 12/14 (2 com barreira/erro) | 16.3 |
| 11 | **Londrina** | Londrina | 5 | 2 | 3 / 0 / 0 / 11 / 5 / 1 | 20 | 17/18 (1 com barreira/erro) | 17.2 |
| 12 | **Marilândia do Sul** | Apucarana | 9 | 2 | 2 / 1 / 0 / 0 / 0 / 1 | 4 | 3/3 | 16.2 |
| 13 | **Faxinal** | Apucarana | 9 | 2 | 2 / 1 / 0 / 0 / 2 / 1 | 6 | 4/4 | 16.3 |
| 14 | **Jandaia do Sul** | Apucarana | 5 | 2 | 2 / 1 / 0 / 0 / 3 / 1 | 7 | 5/5 | 16.4 |
| 15 | **Apucarana** | Apucarana | 5 | 3 | 14 / 0 / 0 / 2 / 1 / 1 | 18 | 14/17 (3 com barreira/erro) | 17.2 |

## Próximo passo após decisão do Guilherme

As planilhas em branco pré-geradas para cada candidata já estão em `trabalho/piloto/candidatas/` (com cabeçalho indicando que aguardam a decisão do Guilherme). Assim que o Guilherme indicar de 5 a 10 municípios, basta copiar os arquivos correspondentes para a pasta de conferência da P17.4 ou executar `node scripts/preparar-conferencia-piloto.mjs --cidades "<lista>"`.
