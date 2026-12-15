# 03 · Rede de gente: pesquisadores, NREs e prefeituras

Estado: preparação e canais públicos no site concluídos em 15/12/2026 (PR #73 — passos 1, 2, 3, 4, 5, 6, 7 e 11 entregues; passos 8–10 e 12 aguardam aprovação expressa de envio do Guilherme pela Regra 17).
- **Planilha interna no Drive (passo 1, fora do repositório — Regra 22):** `contatos-institucionais-2026-12-15.csv` (pasta interna do projeto no Google Drive, fora do repositório público) — 399 municípios conferidos nos portais oficiais `.pr.gov.br` (313 portais lidos, 182 municípios com e-mail institucional direto, zero e-mails pessoais).
- **Autores por cidade no Drive (passo 3, fora do repositório — Regra 22):** `autores-por-cidade-2026-12-15.csv` (pasta interna do projeto no Google Drive, fora do repositório público) — recorte filtrado de 1.029 trabalhos `pronto`/`restricao` não-IBGE em 381 cidades.
- **Mapa dos 32 NREs (passo 2):** `src/data/nre-municipios.json` (399/399 municípios, promovido de `docs/planejamento/dados/`) exibido em toda página `/cidade/<slug>/`.
- **Modelos de mensagem (passo 4):** `docs/planejamento/modelos/mensagens-rede.md` (rascunhos para aprovação antes de qualquer envio — Regra 17).
- **Canais no site (passos 5, 6 e 7):** link público `mailto:contato@ncs.org.br` (*Sugerir correção*) em toda ficha e cidade (D6), linha `"Informação confirmada por <quem>, em DD/MM/AAAA"` nas 6 fichas confirmadas e página `/quem-ajuda/` (sem logotipos e sem a palavra parceria — Regra 12).
- **Turismo na Escola (passo 11, D7):** nota de 1 página em `docs/planejamento/notas/turismo-na-escola.md` e bloco complementar neutro em `/escola/`.

## Objetivo

Trazer para dentro do Te Amo Paraná as pessoas que sabem mais de cada cidade: os autores das pesquisas, os Núcleos Regionais de Educação (NREs) e as prefeituras. Elas confirmam e completam fichas, com crédito, e o site se mantém vivo sem depender só de nós.

## O que já existe

- Em 14/12/2026, pedidos de confirmação de endereço e acesso foram enviados a museus e prefeituras (Palmas, Piraquara, Loanda, Bituruna, Arapongas, Almirante Tamandaré, Ibaiti, entre outros). Respostas do Museu do Milênio, do Parque Estadual da Serra da Baitaca, da Colônia Cecília, de Jaguariaíva e do IAT (Ibiporã) já entraram no site. Nas palavras do Guilherme: "Apenas deixe registrado, não precisa ficar monitorando".
- O comparativo de 14/12/2026 achou o programa **Turismo na Escola** da Secretaria de Turismo (Decreto 12.550/2026), com caderno do professor e curso EAD.
- O site não tem parceria formal com nenhum órgão (regra 12).

## Critério de pronto da frente

- Existe um jeito simples e público de qualquer pessoa sugerir correção numa ficha ou cidade, que chega ao Guilherme.
- Cada sugestão aceita entra no site com crédito ("informação confirmada por …, em DD/MM/AAAA").
- Existe uma lista de contatos públicos por cidade (só canais institucionais), pronta para o Guilherme decidir os envios.
- Existem modelos de mensagem aprovados pelo Guilherme para os três públicos.
- Pelo menos 50 cidades com alguma confirmação de quem é do lugar.

## Passos executáveis

### A. Preparar (agentes podem fazer já, sem contatar ninguém)

1. **Lista de contatos institucionais.** Para cada cidade da rede, um agente lê o site oficial da prefeitura e anota o e-mail público da secretaria de cultura, turismo ou educação, com o link da página onde leu. Nada de e-mail pessoal, telefone pessoal ou perfil em rede social. Saída: uma planilha nova no Drive do Guilherme, na pasta do projeto, e não no repositório (uso interno; **não publicar**). Critério: cada linha tem a URL da fonte e a data de leitura.
2. **Mapa dos NREs.** Ler na página oficial da Secretaria da Educação a lista de Núcleos Regionais de Educação e os municípios de cada um. Gravar `src/data/nre-municipios.json` (32 núcleos limpos sem prefixo `"NRE "`, promovido na Higiene H8 e saneado em M2) com fonte e data. Serve também para mostrar, na página da cidade, a qual NRE ela pertence.
3. **Autores por cidade.** Do acervo (`eixos-escola.json`), listar por cidade os trabalhos `pronto` com autoria e instituição. Só informação profissional pública. Isso vira a base do convite aos pesquisadores; nunca uma lista pública de nomes (regra 4).
4. **Modelos de mensagem.** Escrever três rascunhos curtos em `modelos/mensagens-rede.md` (criado no PR #73): para prefeituras (confirmar dados de um lugar), para NREs (apresentar o material para escolas) e para pesquisadores (avisar que o trabalho foi creditado e convidar a corrigir o texto da cidade). **Decisão do Guilherme**: aprovar o texto e o remetente.

### B. Abrir o canal de sugestão (código no site)

5. **"Sugerir correção" em cada ficha e cidade.** Um link `mailto:` para o endereço que o Guilherme escolher, com assunto preenchido (nome da ficha e id). Sem formulário e sem coleta de dados no site. **Decisão do Guilherme**: qual endereço recebe.
6. **Crédito de confirmação.** Campo novo opcional `confirmadoPor` em `atrativos-detalhes.json` (`{quem, data, como}`), mostrado no rodapé da ficha. Quem: o órgão ou o lugar (por exemplo "Museu do Milênio"), nunca o nome de uma pessoa sem o consentimento dela.
7. **Página "Quem ajuda".** Lista de órgãos e lugares que confirmaram dados, com a data. Sem logotipos e sem a palavra parceria.

### C. Contatar (só com o sim do Guilherme)

8. **Prefeituras, em lotes de 20.** O agente prepara os rascunhos no Gmail do Guilherme, um por prefeitura, a partir do modelo aprovado. O Guilherme envia ou aprova o envio de cada lote. Respostas entram no site pelo passo 6.
9. **NREs.** Um e-mail por NRE apresentando a página da escola e o caderno do 4º ano, se o Guilherme quiser. **Decisão do Guilherme**: se e quando.
10. **Pesquisadores.** Aviso de crédito e convite a revisar o texto da cidade, pelo e-mail institucional que aparece no próprio trabalho. **Decisão do Guilherme**: se e quando, e com qual texto.
11. **Turismo na Escola.** Ler o caderno do professor e mapear onde o Te Amo Paraná complementa o programa. Escrever uma nota de 1 página para o Guilherme. **Decisão do Guilherme**: se procura a Secretaria de Turismo.

### D. Manter

12. **Registro de respostas.** Planilha interna com data, quem respondeu, o que mudou e o PR em que entrou. Sem monitoramento ativo de caixa de entrada, salvo pedido do Guilherme.

## Riscos

- **Parecer parceria oficial.** Mitigação: regra 12; texto "informação confirmada por", nunca "em parceria com".
- **Dados pessoais.** Mitigação: só canais institucionais; a lista de contatos fica no Drive, fora do site e do repositório.
- **Volume de respostas.** Mitigação: lotes de 20 e registro simples.
- **Mensagem em massa vista como spam.** Mitigação: cada mensagem é sobre um lugar específico da própria cidade, enviada pelo Guilherme.
- **Correção que contradiz a pesquisa.** Mitigação: a ficha passa a dizer as duas versões e quem afirma cada uma.

## Dependências

- Frente 02 (texto por cidade) antes do convite a pesquisadores, para que haja o que revisar.
- Frente 01 entrega a lista de municípios "sem pesquisa suficiente", que vira prioridade no passo 10.
- Passos 5 a 7 não dependem de contato e podem ir para o ar antes.

## Como conferir no ar

- Uma ficha com `confirmadoPor` mostra a linha de crédito.
- O link "Sugerir correção" abre o e-mail com o assunto certo.
- A página "Quem ajuda" lista as confirmações com data.
