# Nota sobre correções do P4b (N14 T1.4)

Data: 15/12/2026. Registro das correções aplicadas no PR separado de dados (`N14 T1.4-fix`) em decorrência da conferência independente 1 em 3 (`trabalho/qualidade/2026-12-15/conferencia-t1-4.csv`).

## Janiópolis — escopo regional corrigido + dissertação municipal da UEM incorporada
- A conferência ao vivo do PDF de Pericinoto e Colavite (`https://ocs.ige.unicamp.br/ojs/sbgfa/pt_BR/article/view/2266`) mostrou que o recorte da bacia hidrográfica do rio Riozinho (453 km²) abrange **4 municípios** (`Janiópolis`, `Farol`, `Boa Esperança` e `Mamborê`), sem resultados individualizados para Janiópolis.
- O vínculo foi corrigido de `escopo: "municipio"` para `escopo: "regiao"` com `recorte: "Bacia hidrográfica do rio Riozinho (Janiópolis, Farol, Boa Esperança e Mamborê)"` e texto-base ajustado.
- Para manter a conformidade plena com a Opção A + D13 sem alterar nível nem afrouxar testes, incorporou-se a dissertação de mestrado lida ao vivo na fonte (PDF aberto no RI-UEM): **Luana Karoline Pereira (2018, UEM — PROF-CIAMB)**, *"Desafios para a formalização de uma Associação de Catadores de Materiais Recicláveis no Município de Janiópolis – PR numa perspectiva com a Educação Ambiental Crítica"* (`https://repositorio.uem.br/jspui/handle/1/6392`, `escopo: "municipio"`, `pertinencia: "lugar"`, `linha: "educacao-escola"`). Janiópolis segue no Lote L7 da frente F2 para ganhar sua segunda pesquisa própria.

## Correção sistêmica de créditos (Regra 4) e licenças `nc`
- Na amostra de `T1.4`, 7 de 15 obras do lote P4b omitiam o título da obra em `cr` (padrão `Autor — Revista/Instituição, Ano`). A conferência foi estendida a todas as **20 obras do P4b** com esse padrão, restaurando os títulos literais, autoria completa e periódicos/volumes lidos ao vivo nas fontes originais (incluindo correção do título literal de Tomazina). Como efeito colateral positivo, a Lista `02b` caiu de `143` para `123` (`-20` casos).
- Atualizadas as marcas `nc: true` nas **6 obras** cujas fontes vivas declaram licença não comercial (`Catanduvas`, `Conselheiro Mairinck`, `Engenheiro Beltrão`, `Itaúna do Sul`, `Juranda`, `Quedas do Iguaçu`), e movido o artigo sobre a guerra de trincheiras de 1924/1925 em `Catanduvas` de `patrimonio-fe` para `memoria-conflitos`.
