# 07 · Dados abertos

Estado: **concluída em 15/12/2026** (Decisão D5: opção 1 — abrir lugares, cidades e referências sob licença **CC BY 4.0**, excluindo fotografias, sem coordenadas em `modoLeitura` e preservando restrição `nc: true` nas referências não comerciais).
- **Dicionário de dados:** `docs/planejamento/dados/dicionario.md`.
- **Gerador no build:** `scripts/dados-abertos.mjs` gera automaticamente `dist/dados/{lugares.csv,lugares.geojson,cidades.csv,referencias.csv,versoes.json}` diretamente dos JSON do site.
- **Página pública `/dados/`:** exibe licença CC BY 4.0, tamanhos reais, data de versão, forma de citar, histórico de versões e marcação estruturada `Dataset` em JSON-LD (`scripts/seo-jsonld.mjs`).
- **Testes pós-build:** `tests/dados-abertos.test.mjs` valida existência, contagens 1:1 com os JSON de origem, zero coordenadas em `modoLeitura` (Regra 7), preservação integral de `nc: true`, zero `parana.pr.gov.br` (Regra 13) e `Dataset` JSON-LD.

## Objetivo

Oferecer planilha e mapa dos lugares e da rede de cidades com licença clara, para professores, pesquisadores e órgãos usarem e citarem o Te Amo Paraná.

## Opções para o Guilherme decidir

1. **Abrir tudo** (lugares, cidades, referências acadêmicas) com licença CC BY 4.0: máximo de uso, exige crédito.
2. **Abrir com uso não comercial** (CC BY-NC 4.0): protege contra uso comercial, mas não é considerado "dado aberto" pela definição usual.
3. **Abrir só a camada de referência** (nome, cidade, coordenadas, link da ficha) e manter os textos no site: o site continua sendo o lugar de ler.

Antes de qualquer opção, conferir: as fotos já têm licença própria (Commons, cessões por escrito) e não entram no pacote; trabalhos marcados `nc: true` (licença não comercial) só entram com essa licença preservada.

## Critério de pronto da frente

- Página `/dados/` com a licença escolhida, a data da versão, o que cada arquivo contém e como citar.
- Arquivos gerados no build a partir dos mesmos JSON do site, nunca editados à mão: `lugares.csv`, `lugares.geojson`, `cidades.csv`, e, se a opção incluir, `referencias.csv`.
- Cada linha traz o link da ficha e a fonte original.
- Nenhum lugar sensível (regra 7) com coordenada no pacote: eles já não têm ponto no mapa, e um teste confirma.

## Passos executáveis

1. **Decisão.** Apresentar as três opções ao Guilherme numa página curta, com exemplos de quem usaria cada uma. Esperar a escolha.
2. **Dicionário de dados.** `docs/planejamento/dados/dicionario.md` com cada coluna, tipo e origem.
3. **Gerador.** `scripts/dados-abertos.mjs`, chamado no fim do build, escreve os arquivos em `dist/dados/`. Sem dependência nova (CSV e GeoJSON se escrevem à mão em Node).
4. **Página `/dados/`.** Gerada no build, com tamanho e data de cada arquivo e a forma de citar.
5. **Testes.** Os arquivos existem depois do build, têm o mesmo número de linhas que os JSON de origem, nenhuma coordenada de lugar com `modoLeitura`, e nenhuma URL com `parana.pr.gov.br`.
6. **Versionamento.** Cada arquivo leva a data no cabeçalho; a página guarda as três últimas versões.

## Riscos

- **Cópia do acervo por concorrente.** É o preço da opção 1; a opção 3 reduz.
- **Licença incompatível de alguma fonte.** Mitigação: passo de conferência das licenças antes de abrir; fotos fora do pacote.
- **Pacote desatualizado.** Mitigação: gerado no build, nunca à mão.

## Dependências

- Frente 02 deixa os textos melhores antes de abrir.
- Frente 10 (SEO): marcar `/dados/` com `Dataset` em JSON-LD.

## Como conferir no ar

- `/dados/` abre, os arquivos baixam, o GeoJSON abre num visualizador de mapas e as contagens batem com o site.
