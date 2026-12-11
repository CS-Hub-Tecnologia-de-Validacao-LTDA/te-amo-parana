# Relatório de Sondagem XR Aberta — Te Amo Paraná

Gerado em: `2026-12-11` via [`scripts/sondar-xr-aberto.mjs`](../scripts/sondar-xr-aberto.mjs) + inspeção visual de todas as prévias 2:1.

## Resumo Executivo
- **Atrativos públicos avaliados:** 133 em 32 cidades (os 5 pontos em `modoLeitura: true` — TI Apucaraninha, propriedades privadas e áreas de proteção restrita — foram excluídos por ética territorial).
- **Panoramax (`api.panoramax.xyz` e `panoramax.openstreetmap.fr`):** 26 registros totais no estado do Paraná hoje (20 fotos planas MapComplete em Curitiba + 6 capturas de celular FOV 72°–76°) e **0 panoramas 360° equiretangulares** (`field_of_view=360` → 0). O script permanece pronto para novas rodadas conforme crescer o mapeamento colaborativo no estado.
- **Wikimedia Commons (API MediaWiki + categorias 360° + geosearch):**
  - **2 panoramas 360° equiretangulares reais aprovados visualmente** (razão exata `2:1`, `CC BY-SA 4.0`, HTTP 200 e `Access-Control-Allow-Origin: *` em `3840×1920` via `thumb.wikimedia.org`).
  - **Descartados na inspeção visual:** sequência `Mapillary (projevias)` com câmera veicular `FLIR Ladybug5` na PR-151 em Castro (asfalto rodoviário com caminhão e faixa preta no nadir — sem valor turístico).
- **Mapillary Graph API v4:** suporte integrado no script via `--mapillary-token=TOKEN` (opcional gratuito; não exigido para operação Dia 1 com custo R$ 0).
- **Fallback Universal (Câmara Panorâmica 3D — R$ 0):** cobre **100% dos demais atrativos públicos com foto nas 32 cidades** usando as 122 fotografias livres WebP locais do próprio portal (`public/fotos/`), com 3 pilotos curados com hotspots espaciais e paisagem sonora dedicada (Curitiba, Ponta Grossa / Vila Velha e Londrina) + promoção automática para esfera 360° ou `.spz` (Cloudflare R2) com 1 linha no `src/data/pontos-xr.json`.

## Panoramas 360° Aprovados para o Piloto (WebGL / Cardboard / WebXR)

| Provedor | Cidade | Atrativo | Resolução Original / WebGL | Razão | Licença | Autor | CORS | Origem |
|---|---|---|---|---|---|---|---|---|
| `wikimedia` | Foz do Iguaçu | `foz-cataratas-iguacu` (Cataratas do Iguaçu — Passarela & Elevador Panorâmico) | 7168×3584 → **3840×1920** (~1,40 MB) | 2,00 | CC BY-SA 4.0 | Ricardo de Sampaio Dagnino | `*` | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Cataratas_do_Igua%C3%A7u_-_Panorama_360.jpg) |
| `wikimedia` | Paranaguá | `pgu-centro-historico` (Centro Histórico & Cais do Rio Itiberê / Rua da Praia) | 6080×3040 → **3840×1920** (~1,20 MB) | 2,00 | CC BY-SA 4.0 | Tonatrilhatonomundo (19/07/2024) | `*` | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Uma_vis%C3%A3o_360_aberta.jpg) |

## Origens Externas Validadas para CSP Restritiva (`public/_headers`)
- `https://thumb.wikimedia.org` (`Access-Control-Allow-Origin: *`, HTTP 200 confirmado nos degraus oficiais `960px` e `3840px`)
- `https://upload.wikimedia.org` (`Access-Control-Allow-Origin: *`, origem canônica Wikimedia Commons)
- *(Quando panoramas autorais 8K ou 3D Gaussian Splats `.spz` forem hospedados no Cloudflare R2, basta incluir o domínio do bucket R2 em `img-src`/`connect-src` e trocar 1 linha no `src/data/pontos-xr.json`.)*
