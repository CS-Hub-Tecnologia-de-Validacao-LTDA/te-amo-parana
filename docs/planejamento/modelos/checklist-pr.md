# Modelo: checklist de um PR do plano

Cole no corpo do PR e marque cada item.

## Antes de abrir

- [ ] A mudança é de uma frente só e o arquivo da frente foi citado no PR.
- [ ] Nenhum dado novo sem fonte lida na própria tarefa (regra 1).
- [ ] Nenhum lugar sensível com ponto no mapa (regra 7).
- [ ] Nenhuma palavra proibida (regra 8) e nenhuma URL com `parana.pr.gov.br` (regra 13).
- [ ] Nenhuma dependência nova e nenhum teste afrouxado; só constantes de contagem mudaram (regra 14).
- [ ] `node --test tests/*.test.mjs` passou local (os 7 que pedem build passam no CI).

## Corpo do PR

- **Antes:** o que a pessoa via no site.
- **Depois:** o que passa a ver.
- **Como:** os arquivos tocados e o script usado.
- **Números:** cidades, lugares e trabalhos antes e depois.

## Depois de mesclar

- [ ] CI `verificar` verde e publicação da Cloudflare Pages concluída.
- [ ] 3 páginas conferidas no ar com `?v=<data>`.
- [ ] Linha de estado atualizada no arquivo da frente (`Estado: … (PR #N)`).
- [ ] Números atualizados em `00-estado-atual.md`, se mudaram.
