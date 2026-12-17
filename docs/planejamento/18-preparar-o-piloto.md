# Plano 18 · Preparar o piloto em blocos grandes

Versão de 16/12/2026, tarde. Origem: pedido do Guilherme depois da mesclagem do PR #191 (*"Faz um trabalho aí maior, para não ficar esses PRzinho pequeno não. Já libera lá uma cota maior de trabalho para ele"*). Medições sobre a `main` 738ece6 (16/12/2026, depois do #191).

> **Atualização de 17/12/2026 (D22):** o piloto ficou no NRE de Londrina (19 municípios; aulas em Londrina, Cambé, Ibiporã, Rolândia e Tamarana). A lista de 15 candidatas abaixo fica como registro do dia 16/12. Regras 26 e 27.

Este plano **continua o plano 17** e não o substitui. O veredito, o que parar e o critério de "pronto para piloto" do [17-rumo-ao-piloto.md](17-rumo-ao-piloto.md) seguem valendo. O que muda é a forma: em vez de um PR por tarefa, **cinco PRs grandes**, cada um com várias horas de trabalho, para o executor trabalhar sem precisar do Guilherme.

## Onde estamos (16/12/2026, depois do #191)

| Indicador | Valor |
|---|---:|
| Cidades na rede (principais + regionais) | 345 (273 + 72) |
| Fora da rede, com motivo | 54 |
| Principais com menos de 2 pesquisas próprias `lugar` | 0 (travado no CI) |
| Vínculos obra×cidade | 2.149 |
| Grau de conferência (`agente` / `claude` / `humano`) | 2.136 / 17 / 0 |
| Candidatos técnicos à triagem D13 ainda listados | 240 |
| `escopo: municipio` sem citar o município (Lista 02b) | 95 |
| Vínculos em URL usada em 3 ou mais cidades (Lista 02c) | 152 |
| Cidades cuja primeira referência de aula não é pesquisa | 48 |
| Leituras: mediana de palavras por frase | 32 (8 cidades com até 20) |
| Perguntas norteadoras com mais de 25 palavras | 151 |
| Links a trocar ou ausentes | 7 (0 em `pronto`) |

Do plano 17, estão feitos P17.0, P17.1, P17.2 (#191), P17.6, P17.7, P17.9 e P17.10. Ferramentas já versionadas e ainda não usadas: `gerar-candidatas-piloto.mjs` (P17.3), `preparar-conferencia-piloto.mjs` (P17.4), `avaliar-leitura-humana.mjs` (P17.8), `conferir-links.mjs`.

## A escolha das cidades é do Guilherme

Nada neste plano escolhe as 5 a 10 cidades do piloto (regra 23). O executor prepara tudo para as **até 15 candidatas** da P17.3, para que, quando o Guilherme escolher, a conferência total (P17.4) comece no mesmo dia. Nenhum texto do site, do README ou do artigo pode dizer quais cidades "são" do piloto antes da escolha dele.

## Régua de aplicação da D13 (casos limítrofes)

A leitura do Claude no #191 achou dois casos em que a cidade aparece no título ou é o lugar estudado, mas a obra não trata do município (Santa Maria do Oeste e Anahy). Para que a triagem trate casos iguais do mesmo jeito, vale esta régua, que só aplica a D13 (b) e não a muda:

1. **Conta (`lugar`)** quando a obra descreve o município: território, história, população em geral, economia, ambiente, escolas ou serviços **como característica do lugar**, e a conclusão fala do município.
2. **Não conta (`coleta`)** quando a obra estuda uma amostra de um serviço ou de uma propriedade (uma UBS, uma turma, um sítio, uma área de descarte, um rio como ponto de coleta) e a conclusão é geral, mesmo que o título cite o município ou "a população de" o município.
3. **Escopo `regiao`** quando a obra estuda dois ou mais municípios juntos, mesmo que um deles seja o foco.
4. Na dúvida, fica a escolha que afirma menos (`coleta` ou `regiao`), e o motivo vai no CSV. Essa régua pode ser revista pelo Guilherme; enquanto ele não mudar, vale para todo o acervo.

## Os cinco blocos

Cada bloco é **um PR**. Regras 1 a 27 seguem valendo. Todo PR com `src/data/` traz números antes e depois (regra 24) e as quatro seções da descrição (`## O que mudou`, `## Números`, `## Como foi conferido`, `## O que ficou de fora`).

### P18.1 · Kit do piloto e mapa das fontes (sem `src/data/`, não espera o Claude)

1. **Candidatas (P17.3).** Rodar `scripts/gerar-candidatas-piloto.mjs` e versionar `docs/piloto/cidades-candidatas.md`. Para cada candidata, acrescentar: número de fichas por tipo (pesquisa, IBGE, lugar no mapa, festa, leitura), quantas fontes abrem sem barreira (item 3), média de palavras por frase da leitura e NRE. Critérios no topo. Nada de "escolhida".
2. **CSVs de conferência prontos para as candidatas (P17.4).** Dar ao `preparar-conferencia-piloto.mjs` um modo `--candidatas` que gera um CSV em branco por candidata em `trabalho/piloto/candidatas/`, com todas as fichas da cidade. O cabeçalho de cada arquivo diz "aguarda escolha do Guilherme". Quando ele escolher, o arquivo da cidade é copiado para o lugar de leitura sem retrabalho.
3. **Mapa das fontes.** Rodar `scripts/conferir-links.mjs` em **todas** as URLs de `eixos-escola.json`, `atrativos.json`, `atrativos-detalhes.json` e `festas.json` (fora do CI, regra 18: não insistir em site que recusa, não usar cópia ou cache). Gravar `trabalho/qualidade/2026-12-16/fontes-acesso.csv` com URL, cidades, status, classe (`abre`, `barreira`, `quebrado`, `redireciona`) e data. Resumo com os totais em `docs/planejamento/medicoes/`.
4. **Guarda do alarme para este plano.** Estender a expressão do `scripts/alarme-lote.mjs` para valer também em títulos `P18.2` e `P18.3`, com teste.

**Aceite:** `cidades-candidatas.md` gerado por script e reproduzível; um CSV por candidata; `fontes-acesso.csv` cobre 100% das URLs; teste novo do alarme passa para `P18.2` e `P18.3` e falha sem o CSV de leitura.

### P18.2 · Triagem completa da D13 e ordem das aulas (`eixos-escola.json`, `rede-parana.json`; espera o Claude)

1. **Fechar as três listas.** Todo vínculo listado em `pertinencia-candidatos.csv` (240), na Lista 02b (95) e na Lista 02c (152) ganha uma linha de decisão em `trabalho/qualidade/<data>/triagem-p18-2.csv`, com a fonte aberta e o motivo pela régua acima. Vínculo que já tem decisão no `triagem-p17-2-d13-02b-02c.csv` só é repetido se a régua mudar o resultado.
2. **Aplicar e recalcular** pelo integrador (regra 20, nunca à mão): mudanças de `pertinencia` e `escopo`, depois a D21 e a D12. Cidade que cair de nível segue o mesmo caminho do #191.
3. **Ordem das aulas.** Nas 48 cidades cuja primeira referência de aula não é pesquisa, pôr primeiro a pesquisa própria `lugar` mais forte, sem apagar nada.
4. **Grau de conferência.** Rodar `scripts/sincronizar-conf.mjs` para incluir as leituras do Claude já versionadas, inclusive `leitura-claude-p17-2.csv`, só para fichas que seguem na rede.
5. **Páginas que saíram.** As páginas das 32 cidades que saíram no #191 não podem dar erro 404: redirecionar (`public/_redirects`, 301) para uma página que explique em uma frase que o município ainda não tem pesquisa própria suficiente, com a lista dos 54 e o motivo de cada um tirado de `sem-pesquisa-suficiente.csv`. Sem frase de processo (regra 9) e sem prometer data.

**Aceite:** as três listas com 0 vínculo sem decisão; CI verde com a guarda D21; números antes e depois por nível e por grau de conferência; nenhuma URL de cidade antiga dá 404 no `dist/`; o Claude lê **10** mudanças sorteadas (regra 25, `leitura-claude-p18-2.csv`) antes de mesclar.

### P18.3 · Leituras que cabem no 6º ao 9º ano (`leituras-cidades.json` e páginas; espera o Claude)

Pode correr ao mesmo tempo que o P18.2, porque mexe em outro arquivo de `src/data/`.

1. **Suporte no site (P17.5).** Campo `leituraAprofundada` exibido na página da cidade como seção "Para professores e ensino médio", em PT, EN e ES. Sem o campo, nada muda na página.
2. **Guia de escrita.** `docs/piloto/guia-leitura-6-9.md`: frases de até 20 palavras em média, termo técnico explicado na mesma frase, pergunta norteadora com até 25 palavras, nenhuma afirmação sem ficha. Exemplos de antes e depois tirados do próprio site.
3. **Reescrever as leituras das até 15 candidatas** (lista do P18.1). O texto atual vai inteiro para `leituraAprofundada`. Cada frase nova tem, em `trabalho/qualidade/<data>/mapa-frases-p18-3.csv`, a ficha que a sustenta (cidade, frase, URL da ficha).
4. **Perguntas norteadoras.** Encurtar as 151 perguntas com mais de 25 palavras, em todas as cidades, sem mudar o sentido nem acrescentar fato.
5. **Medição.** `conferir-qualidade.mjs` mostra a média por frase das candidatas separada do resto.

**Aceite:** as candidatas com média de até 20 palavras por frase; 0 pergunta com mais de 25 palavras; 100% das frases novas com ficha no mapa; teste que falha se uma cidade tiver `leitura` reescrita sem `leituraAprofundada`; o Claude lê **5** cidades reescritas (frase por frase contra o mapa) e **5** perguntas encurtadas antes de mesclar (`leitura-claude-p18-3.csv`).

### P18.4 · Pacote da leitura humana pronto para enviar (sem `src/data/`, não espera o Claude)

1. Conferir se `docs/leitura-humana/` tem tudo o que a P17.8 pede: amostra de 60, suplemento de 10 fontes com barreira, reservas, roteiro e a nota sobre o viés de seleção. Completar o que faltar.
2. Gerar uma versão para imprimir ou ler sem GitHub (`docs/leitura-humana/caderno.md` e um HTML estático gerado por script), com uma ficha por página, o link da fonte e os campos para marcar.
3. Ensaio do cálculo: rodar `avaliar-leitura-humana.mjs` com uma planilha de teste (marcada como fictícia no nome do arquivo e fora de `docs/leitura-humana/`) para provar que a taxa de erro, o intervalo de 95% e o kappa saem certos. Nenhum resultado de teste aparece no site ou no artigo.
4. **Não enviar nada a ninguém.** O convite à Prof.ª Eliane é do Guilherme (regra 17).

**Aceite:** pacote completo e gerado por script; ensaio com resultado esperado conferido por teste; nenhum dado fictício em `src/`, `docs/artigo/` ou `docs/leitura-humana/`.

### P18.5 · Fechamento (depois de P18.2 e P18.3 mesclados)

1. Rodar a medição de qualidade na `main` e gravar em `docs/planejamento/medicoes/`.
2. Atualizar com os números novos: `00-estado-atual.md`, `placar.md`, `NORTE.md` (só a linha da fase atual), o quadro de `18-execucao/README.md` e a errata do site, se alguma correção do P18.2 ou do P18.3 mudou fato já publicado.
3. Listar em `docs/piloto/README.md` o que falta para o critério de "pronto para piloto" do plano 17, item por item, com quem faz cada um.

**Aceite:** números do placar iguais aos da medição; nenhum documento com número antigo de cidades, obras ou vínculos (`grep` pelos números anteriores não acha nada fora do histórico).

## O que continua parado

Tudo da lista "O que parar a partir de agora" do plano 17: cidades novas, subir cidade por volume, traduções novas, recursos novos de interface além do que este plano pede, DOI antes da leitura humana e qualquer frase dizendo que todas as fichas foram conferidas.

## O que fica com o Guilherme

| Item | Quando |
|---|---|
| Escolher de 5 a 10 cidades em `docs/piloto/cidades-candidatas.md` | Depois do P18.1; destrava a P17.4 |
| Convidar a Prof.ª Eliane para ler as 60 fichas (o pacote fica pronto no P18.4) | O quanto antes, porque trava o DOI |
| Assinar o termo Simprax–NCS (D11) | Antes de procurar o NRE ou escolas fora da própria rede |
| Convidar 2 ou 3 professores | Janeiro, para aplicar em fevereiro |
| Rever a régua da D13, se discordar | Quando quiser; até lá, vale a régua acima |
