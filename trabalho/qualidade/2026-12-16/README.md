# Conferências na fonte — 16/12/2026 (Onda B)

Registros de conferência lida diretamente na fonte pública (Regras 1, 18 e 21), prontos para aplicação em `src/data/` assim que a fila da Regra 25 (`#165` e `#167`) for mesclada sem conflito (Regra 20).

## Arquivos desta pasta

1. **`revisao-uel-2024-t15-18.csv`** (43 obras da UEL com `(2024)` em `cr`):
   - **38 obras** tinham data falsa de 2024 herdada da migração do DSpace 7; o ano real de defesa (`dc.date.defesa` / `dc.date.created`, entre 2006 e 2022) foi recuperado em `/items/<uuid>/full`.
   - **5 obras** confirmadas como de 2024.
2. **`revisao-licencas-ojs.csv`** (20 periódicos OJS com divergência interna de `nc`):
   - **11 revistas** com licença `CC BY-NC*` declarada na fonte (`nc: true`).
   - **8 revistas** com `CC BY 4.0` ou acesso aberto sem cláusula NC (`nc: false`).
   - **1 revista** (`seer.assis.unesp.br/index.php/facesdahistoria`) indisponível na consulta (mantida conservadora como `nc: true` pela Regra 18).
3. **`revisao-bloqueios-t15-17-e2.csv`** (22 vínculos `pronto` ligados às URLs de bloqueio da T15.17):
   - **12 vínculos** (8 páginas oficiais da UEL OJS/Anais) responderam HTTP 200 na conferência de 16/12/2026, com autoria confirmada na fonte — incluindo os **5 coautores de Itaperuçu** (`conserdigeo/article/view/3218`), eliminando o último `et al.` em `cr`, e marcação `nc: true` em `Tamarana` (`Geografia UEL`, CC BY-NC 4.0) e `Catanduvas` (`Geographia UEL`, CC BY-NC-ND 4.0).
   - **1 vínculo HTTP 404** (`Guarapuava`, *Revista Percurso*, UEM): substituído pela URL ativa HTTP 200 (`https://periodicos.uem.br/ojs/index.php/Percurso/article/view/49457`, v. 2, n. 1, 2010).
   - **4 vínculos Dialnet** (`São Pedro do Paraná`, `Loanda`, `Marilena`, `Nova Londrina`): substituídos pela revista universitária original HTTP 200 (*Territórios e Fronteiras*, UFMT, `article/view/889`).
   - **1 vínculo Oasisbr com barreira antibot** (`Paraíso do Norte`): identificada substituta territorial aberta HTTP 200 (*Geofronter*, UEMS, 2025, `article/view/9302`, `CC BY-NC-ND 4.0`).
   - **4 vínculos indisponíveis ou sob login** (`Santo Inácio`, `Boa Ventura de São Roque`, `Marilândia do Sul`, `Rio Bom`): marcados para rebaixamento a `conferir` pela Regra 18 até leitura em espelho aberto.
4. **`revisao-d13-escapes.csv`** (10 novos achados com o regex técnico corrigido + 2 itens 02b):
   - Triagem explícita de `pertinencia` (`lugar` vs `coleta`), incluindo `Honório Serpa[1]` (`coleta`, zootecnia de bezerros), `Conselheiro Mairinck[1]` (`coleta`, helmintofauna), `Ibema[2]` e `Sertaneja[2]` (`coleta`, uso/descarte de medicamentos) e confirmação de `São José dos Pinhais[6]` (`lugar`, Museu Municipal Atílio Rocco).
5. **`triagem-p17-2-d13-02b-02c.csv`** (Plano 17, P17.2 — **502 vínculos distintos**, 100% da união de `pertinencia-candidatos.csv` [268], Lista `02b` [110] e Lista `02c` [155]):
   - **213 fontes primárias abertas ao vivo** (HTTP 200, incluindo leitura de resumos e PDFs integrais nos casos limítrofes), **11 bloqueios Regra 18** registrados sem contorno e **3 erros HTTP**; **0** violações da Regra 8.
   - **47 mudanças fundamentadas** prontas para o PR de dados da P17.2 (assim que `#167` for mesclado, Regra 20): **36** reclassificações `pertinencia: lugar -> coleta`, **8** mudanças `escopo: municipio -> regiao` (com `recorte_sugerido`) e **3** rebaixamentos `s: pronto -> conferir` (`Ivaté[2]`, `Kaloré[0]` e `Munhoz de Melo[0]`).
   - **Simulação exata pós-`#167` + D21 + D12:** `329 -> 273` cidades principais (`-56`), `48 -> 72` cidades regionais (`+24`: 47 mantidas + 25 rebaixadas), `32` saídas para `docs/planejamento/dados/sem-pesquisa-suficiente.csv` (**0** com `noMapa: true`; as 4 cidades mapeadas que perdem o 2º vínculo próprio descem para `regional` mantendo os lugares no mapa).
