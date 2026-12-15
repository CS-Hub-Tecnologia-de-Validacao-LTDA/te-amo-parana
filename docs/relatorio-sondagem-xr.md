# Relatório de Sondagem XR Aberta — Te Amo Paraná (Expansão Estadual v2.0)

> **Registro histórico de 11/12/2026.** Este relatório descreve a rede daquele dia (32 cidades, 7 eixos) e usa a numeração antiga dos eixos, como "4 · Norte Verde", "5 · Oeste" e "6 · Sudoeste". Hoje a rede usa 9 eixos e cresce por ondas de pesquisa. Para o rumo atual, leia [NORTE.md](NORTE.md); para os números de hoje, [planejamento/00-estado-atual.md](planejamento/00-estado-atual.md). Os achados técnicos sobre fotos 360° abertas continuam úteis, mas as contagens de cidades, lugares e eixos abaixo estão superadas.

Gerado em: `2026-12-11` via `scripts/sondar-xr-aberto.mjs` (script legado removido na higiene H8 e preservado no histórico git) + sondagem estadual das 32 cidades em repositórios abertos + inspeção visual individual de todas as prévias.

## Resumo Executivo (Custo Recorrente R$ 0 · 0 B no Boot)
- **Atrativos públicos avaliados:** 133 em 32 cidades e 7 eixos territoriais (os 5 pontos em `modoLeitura: true` — TI Apucaraninha, propriedades privadas e áreas de proteção restrita — foram excluídos por ética territorial).
- **Panoramax (`api.panoramax.xyz` e `panoramax.openstreetmap.fr`):** 26 registros totais no Paraná hoje (20 fotos planas MapComplete em Curitiba + 6 capturas de celular FOV 72°–76°) e **0 panoramas 360° equiretangulares** (`field_of_view=360` → 0). O script permanece pronto para novas rodadas conforme crescer o mapeamento colaborativo no estado.
- **KartaView (`api.openstreetcam.org` / `api.kartaview.org`):** endpoint legado offline e API v2 sem retorno aberto CORS/equiretangular utilizável no Paraná (descartado).
- **Mapillary Graph API v4:** suporte opcional no script legado `scripts/sondar-xr-aberto.mjs` (histórico git) via `--mapillary-token=TOKEN` (gratuito com token de cliente; não exigido para operação Dia 1 com custo R$ 0).
- **Wikimedia Commons (API MediaWiki + categorias 360° + busca estadual de panoramas amplos):**
  - **2 esferas 360° equiretangulares reais aprovadas visualmente** (razão exata `2:1`, `CC BY-SA 4.0`, HTTP 200 e `Access-Control-Allow-Origin: *` nos degraus oficiais `3840px` desktop / `1920px` mobile / `960px` fallback via `thumb.wikimedia.org`).
  - **13 panoramas curvos panorâmicos em alta definição aprovados visualmente** (razão `2,89:1` a `6,65:1`, até `17002×3212 px`, `CC0 1.0`, `CC BY 2.0`, `CC BY-SA 3.0` e `CC BY-SA 4.0`, HTTP 200 + `CORS *` em `3840px` / `1920px` / `960px`), renderizados em **anfiteatro cilíndrico 3D sem distorção** dentro do motor WebGL/Cardboard/WebXR.
  - **Descartados na inspeção visual:** sequência veicular `Mapillary (projevias)` na PR-151 em Castro (asfalto rodoviário com caminhão e faixa preta no nadir) e panorama estourado de céu branco no Lago Municipal de Cascavel.
- **Câmara Panorâmica 3D Universal (R$ 0):** cobre **100% dos demais 114 atrativos públicos nas 32 cidades** usando as 122 fotografias livres WebP locais (`public/fotos/`), incluindo **4 âncoras curadas** com hotspots e paisagem sonora dedicada (Curitiba — Jardim Botânico, Ponta Grossa — Vila Velha, Londrina — Museu Histórico e Campo Mourão — Catedral & Museu, fechando 100% dos 7 eixos territoriais). Qualquer ponto promove automaticamente para esfera 360° ou *3D Gaussian Splat* (`.spz` no Cloudflare R2) trocando apenas 1 entrada em [`src/data/pontos-xr.json`](../src/data/pontos-xr.json).

## 1. Esferas 360° Equiretangulares Reais (2 localidades)

| Cidade | Atrativo | Original → WebGL (Desktop / Mobile) | Razão | Licença | Autor | CORS | Origem |
|---|---|---|---|---|---|---|---|
| Foz do Iguaçu | `foz-cataratas-iguacu` (Cataratas do Iguaçu) | 7168×3584 → **3840px / 1920px** | 2,00:1 | CC BY-SA 4.0 | Ricardo de Sampaio Dagnino | `*` | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Cataratas_do_Igua%C3%A7u_-_Panorama_360.jpg) |
| Paranaguá | `pgu-centro-historico` (Centro Histórico & Rua da Praia) | 6080×3040 → **3840px / 1920px** | 2,00:1 | CC BY-SA 4.0 | Tonatrilhatonomundo (19/07/2024) | `*` | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Uma_vis%C3%A3o_360_aberta.jpg) |

## 2. Panoramas Curvos 3D Validados Visualmente (13 localidades · 11 cidades · 6 eixos)

| Eixo | Cidade | Atrativo | Original | Arco 3D | Licença | Autor | Origem |
|---|---|---|---|---|---|---|---|
| 1 · Litoral | Paranaguá | `pgu-ilha-do-mel` (Ilha do Mel) | 11488×3050 | 200° | CC BY-SA 4.0 | Zzrafz | [Commons](https://commons.wikimedia.org/wiki/File:Panorama_-_Ilha_do_Mel.jpg) |
| 1 · Litoral | Antonina | `ant-centro-pilar` (Baía de Paranaguá) | 16686×3022 | 240° | CC BY-SA 4.0 | Rafaelpietsch | [Commons](https://commons.wikimedia.org/wiki/File:Paranagua_Bay_from_Antonina,_PR,_Brazil.jpg) |
| 1 · Litoral | Morretes | `mrt-estrada-graciosa` (Serra do Mar & Marumbi) | 6301×1450 | 220° | CC0 1.0 | Saturnalia0 | [Commons](https://commons.wikimedia.org/wiki/File:Panorama_Morretes_Serra_do_Mar.jpg) |
| 1 · Litoral | Morretes | `mrt-centro-nhundiaquara` (Rio Nhundiaquara) | 5009×1293 | 205° | CC0 1.0 | Saturnalia0 | [Commons](https://commons.wikimedia.org/wiki/File:Panorama_Morretes_Nhundiaquara.jpg) |
| 1 · Litoral | Guaraqueçaba | `grq-superagui-salto-morato` (Reserva de Guaraqueçaba) | 2608×688 | 200° | CC BY-SA 4.0 | Luiz Eduardo Milani Zech | [Commons](https://commons.wikimedia.org/wiki/File:Panorama_of_the_Guaraque%C3%A7aba_reserve.jpg) |
| 2 · Campos Gerais | Tibagi | `tbg-canion-guartela` (Cânion Guartelá) | 12506×3823 | 180° | CC BY-SA 4.0 | Alessandro Augusto Alves Pinto | [Commons](https://commons.wikimedia.org/wiki/File:Parque_Estadual_do_Guartela_Alessandro_Augusto_Alves_Pinto_(03).jpg) |
| 2 · Campos Gerais | Guarapuava | `gpv-parque-do-lago` (Parque do Lago) | 5981×900 | 250° | CC BY-SA 3.0 | Harald Essert | [Commons](https://commons.wikimedia.org/wiki/File:Parque_do_Lago_Guarapuava.jpg) |
| 4 · Norte Verde | Londrina | `lnd-catedral-londrina` (Catedral & Praça) | 3474×960 | 195° | CC BY-SA 3.0 | Isack Ryuji Minowa | [Commons](https://commons.wikimedia.org/wiki/File:Catedral_e_pra%C3%A7a_-_panorama_-_Isack_-_panoramio.jpg) |
| 4 · Norte Verde | Maringá | `mga-catedral-maringa` (Catedral & Cidade-Jardim) | 4331×1500 | 165° | CC BY-SA 3.0 | Mariordo (Mario Roberto Durán Ortiz) | [Commons](https://commons.wikimedia.org/wiki/File:Maring%C3%A1_Panorama.jpg) |
| 5 · Oeste | Foz do Iguaçu | `foz-usina-itaipu` (Topo da Barragem de Itaipu) | 3975×723 | 240° | CC BY 2.0 | John Seb Barber | [Commons](https://commons.wikimedia.org/wiki/File:Topo_itaipu_panorama.jpg) |
| 6 · Sudoeste | Francisco Beltrão | `fbl-torre-concatedral` (Horizonte Sudoeste) | 17002×3212 | 235° | CC BY-SA 4.0 | Ricardo Toseto Ciquelero | [Commons](https://commons.wikimedia.org/wiki/File:Panorama_de_Francisco_Beltr%C3%A3o.jpg) |
| 7 · Grande Curitiba | Curitiba | `cwb-parque-barigui` (Parque Barigui) | 5171×1500 | 190° | CC BY-SA 4.0 | Mariordo (Mario Roberto Duran Ortiz) | [Commons](https://commons.wikimedia.org/wiki/File:Barigui_Panorama_05_2015_CWB_3460.JPG) |
| 7 · Grande Curitiba | Curitiba | `cwb-parque-tangua` (Parque Tanguá) | 4914×1570 | 175° | CC BY-SA 3.0 | Vittau | [Commons](https://commons.wikimedia.org/wiki/File:Parque_Tangu%C3%A1_Panorama.jpg) |

## 3. Âncoras Curadas em Câmara Panorâmica 3D + Cobertura das 32 Cidades
- **4 âncoras curadas** em `pontos-xr.json` (incluindo `cmr-catedral-museu` no Eixo 3 · Peabiru & Centro-Oeste, garantindo presença explícita nos **7 eixos territoriais**): `cwb-jardim-botanico`, `pg-vila-velha`, `lnd-museu-historico` e `cmr-catedral-museu`.
- **Seletor estadual `#xr-seletor-pr` dentro do visualizador XR:** permite saltar diretamente para qualquer uma das **2 esferas 360°**, **13 panoramas curvos 3D** ou **demais cidades visitáveis do Paraná** (31 cidades visitáveis com 0 opções duplicadas; Peabiru permanece exclusivamente em `modoLeitura: true` por ética territorial), sem nunca retornar ao mapa principal nem abrir os 5 pontos restritos.

## Origens Externas Validadas para CSP Restritiva (`public/_headers`)
- `https://thumb.wikimedia.org` (`Access-Control-Allow-Origin: *`, degraus oficiais `960px`, `1920px` e `3840px` — nunca `2560px`)
- `https://upload.wikimedia.org` (`Access-Control-Allow-Origin: *`, origem canônica Wikimedia Commons)
- *(Para panoramas 8K próprios ou 3D Gaussian Splats `.spz` no Cloudflare R2, basta adicionar o domínio do bucket R2 em `img-src`/`connect-src` e alterar 1 registro no `src/data/pontos-xr.json`.)*
