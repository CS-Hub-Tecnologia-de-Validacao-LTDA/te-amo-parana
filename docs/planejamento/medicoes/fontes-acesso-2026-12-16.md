# Mapa de Acesso das Fontes · 2026-12-16

Gerado por `node --use-system-ca scripts/conferir-links.mjs --mapa-fontes` sobre 100% das URLs de `eixos-escola.json`, `atrativos.json`, `atrativos-detalhes.json` e `festas.json` (Plano 18, P18.1 — fora do CI, Regra 18: uma requisição educada por URL, sem insistir em recusas, sem cópia ou cache).

Planilha completa: `trabalho/qualidade/2026-12-16/fontes-acesso.csv`.

## Totais por classe

| Classe | URLs distintas | % | Critério |
|---|---:|---:|---|
| `abre` | **1661** | 70.1% | HTTP 2xx direto, sem redirecionamento de destino e sem tela antibot |
| `redireciona` | **380** | 16.0% | HTTP 3xx que abre em outro destino (2xx) sem barreira |
| `barreira` | **323** | 13.6% | HTTP 401/403/406/429/503, tela antibot/CAPTCHA, timeout ou erro TLS/rede |
| `quebrado` | **6** | 0.3% | HTTP 404/410/500/502/504 ou DNS inexistente |
| **Total** | **2370** | **100,0%** | 100% das URLs únicas dos 4 arquivos de dados |

## Principais domínios em `barreira` (Regra 18)

| Domínio | URLs |
|---|---:|
| `bdtd.ibict.br` | 147 |
| `rd.uffs.edu.br` | 18 |
| `repositorio.utfpr.edu.br` | 16 |
| `www.wikidata.org` | 13 |
| `core.ac.uk` | 8 |
| `www.curitiba.pr.gov.br` | 8 |
| `museu.sjp.pr.gov.br` | 6 |
| `dialnet.unirioja.es` | 5 |
| `pph.uem.br` | 5 |
| `repositorio.ufsc.br` | 5 |
| `www.bemparana.com.br` | 4 |
| `doi.org` | 3 |
| `gcatholic.org` | 3 |
| `lume.ufrgs.br` | 3 |
| `ppghp.unespar.edu.br` | 3 |

## Principais domínios em `quebrado`

| Domínio | URLs |
|---|---:|
| `pph.uem.br` | 3 |
| `periodicos.uem.br` | 1 |
| `www.uel.br` | 1 |
| `www2.uepg.br` | 1 |
