// Gerador do índice de busca global no build (Frente 08, passo 1).
// Node puro, sem dependências externas. Particiona automaticamente se passar de 280 KB gzip (teto CI: 300 KB).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { cidadeSlug } from './bussola.mjs';
import { BASE } from './seo-jsonld.mjs';
import { ehModoLeitura } from '../src/lib/modoLeitura.ts';
import { nomeLinhaTematica } from '../src/lib/linhasTematicas.ts';

export const LIMITE_GZIP_BYTES = 120 * 1024;

export function normalizarTermo(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function montarIndiceBusca({ ler }) {
  const rede = ler('rede-parana');
  const atrativos = ler('atrativos');
  const roteiros = ler('roteiros');
  const passeios = ler('passeios');
  const eixosEscola = ler('eixos-escola');
  const municipios = ler('municipios');
  const regioes = ler('regioes');
  const passeioPorId = new Map(passeios.map((p) => [p.id, p]));
  const regiaoPorNum = new Map(regioes.map((r) => [r.eixoNumero, r]));

  const core = [];
  const trabalhos = [];

  // 1. Cidades da rede
  for (const c of rede.cidades) {
    const slug = cidadeSlug(c.nome);
    const reg = regiaoPorNum.get(c.eixo);
    const itemCidade = {
      tipo: 'cidade',
      titulo: c.nivel === 'regional' ? `${c.nome} (pesquisa regional)` : c.nome,
      cidade: c.nome,
      url: `${BASE}/cidade/${slug}/`,
      termos: normalizarTermo(`${c.nome} ${c.territorio} ${reg?.nome || ''} eixo ${c.eixo}`),
    };
    if (c.nivel === 'regional') itemCidade.regional = true;
    core.push(itemCidade);
  }

  // 2. Lugares (Regra 7: registros modoLeitura nunca recebem mapaUrl)
  for (const a of atrativos) {
    const item = {
      tipo: 'lugar',
      titulo: a.nome,
      cidade: a.cidade,
      url: `${BASE}/lugar/${a.id}/`,
      termos: normalizarTermo(`${a.nome} ${a.nomeCurto} ${a.cidade} ${a.categoria} ${a.subtipo || ''} ${a.acesso}`),
    };
    if (!ehModoLeitura(a)) item.mapaUrl = `${BASE}/?lugar=${a.id}`;
    core.push(item);
  }

  // 3. Rotas / passeios
  for (const r of roteiros) {
    const p = passeioPorId.get(r.id);
    const titulo = p?.titulo || r.nome;
    core.push({
      tipo: 'rota',
      titulo,
      cidade: r.cidades.slice(0, 3).join(', '),
      url: `${BASE}/passeios/${r.id}/`,
      termos: normalizarTermo(`${titulo} ${r.nome} ${r.subtitulo} ${r.cidades.join(' ')} ${r.escala}`),
    });
  }

  // 4. Festas (se src/data/festas.json existir — Frente 06)
  if (existsSync('src/data/festas.json')) {
    const festas = JSON.parse(readFileSync('src/data/festas.json', 'utf8'));
    for (const f of festas) {
      core.push({
        tipo: 'festa',
        titulo: f.nome,
        cidade: f.cidade,
        url: `${BASE}/festas/#${f.id}`,
        termos: normalizarTermo(`${f.nome} ${f.cidade} ${f.periodo || ''} ${f.oQueCelebra || ''}`),
      });
    }
  }

  // 5. Referências do acervo (pronto e restricao — porCidade e porRecorte)
  const redeCidadesSet = new Set(rede.cidades.map((c) => c.nome));
  const indexarItemAcervo = (chave, it, url) => {
    if (it.s !== 'pronto' && it.s !== 'restricao') return;
    const tituloCurto = it.cr.length > 120 ? it.cr.slice(0, 117).replace(/\s+\S*$/, '') + '…' : it.cr;
    trabalhos.push({
      tipo: 'trabalho',
      titulo: tituloCurto,
      cidade: chave,
      url,
      termos: normalizarTermo(`${chave} ${nomeLinhaTematica(it.linha, 'pt')} ${it.sublinha || ''} ${it.pt || ''} ${it.cr}`),
    });
  };
  for (const [cid, lista] of Object.entries(eixosEscola.porCidade || {})) {
    const ehCidadeRede = redeCidadesSet.has(cid);
    const slug = cidadeSlug(cid);
    for (const it of lista) {
      let url = `${BASE}/cidade/${slug}/`;
      if (!ehCidadeRede) {
        const numEixo = Number(/\d+/.exec(it.e || '')?.[0] || 6);
        const regAlvo = regiaoPorNum.get(numEixo);
        url = regAlvo ? `${BASE}/eixo/${regAlvo.id}/` : `${BASE}/escola/`;
      }
      indexarItemAcervo(cid, it, url);
    }
  }
  for (const [recorte, dadosRec] of Object.entries(eixosEscola.porRecorte || {})) {
    const itens = Array.isArray(dadosRec?.itens) ? dadosRec.itens : [];
    const regAlvo = regiaoPorNum.get(dadosRec?.eixo || 6);
    const url = regAlvo ? `${BASE}/eixo/${regAlvo.id}/` : `${BASE}/escola/`;
    for (const it of itens) indexarItemAcervo(recorte, it, url);
  }

  // 6. Lista compacta dos 399 municípios para sugestão em busca vazia ("Minha cidade")
  const listaMunicipios = municipios.map((m) => [m.id, m.nome, normalizarTermo(m.nome)]);

  return { core, trabalhos, municipios: listaMunicipios };
}

export function gerarIndiceBusca({ ler, outDir = 'dist', limiteGzipBytes = LIMITE_GZIP_BYTES }) {
  mkdirSync(outDir, { recursive: true });
  const { core, trabalhos, municipios } = montarIndiceBusca({ ler });

  const completo = {
    versao: 1,
    particionado: false,
    itens: [...core, ...trabalhos],
    municipios,
  };
  const jsonCompleto = JSON.stringify(completo);
  const gzCompleto = gzipSync(jsonCompleto).length;

  if (gzCompleto <= limiteGzipBytes) {
    writeFileSync(`${outDir}/busca.json`, jsonCompleto, 'utf8');
    return { particionado: false, itens: completo.itens.length, gzipBytes: gzCompleto };
  }

  // Particiona automaticamente quando ultrapassa o limite comprimido (mantém busca.json sob 300 KB gz)
  const payloadCore = JSON.stringify({
    versao: 1,
    particionado: true,
    trabalhosUrl: `${BASE}/busca-trabalhos.json`,
    itens: core,
    municipios,
  });
  const payloadTrabalhos = JSON.stringify({ versao: 1, itens: trabalhos });
  writeFileSync(`${outDir}/busca.json`, payloadCore, 'utf8');
  writeFileSync(`${outDir}/busca-trabalhos.json`, payloadTrabalhos, 'utf8');
  return {
    particionado: true,
    itens: core.length + trabalhos.length,
    gzipBytes: gzipSync(payloadCore).length,
    gzipTrabalhosBytes: gzipSync(payloadTrabalhos).length,
  };
}
