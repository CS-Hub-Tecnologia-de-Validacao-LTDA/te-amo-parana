// Sincronização determinística do campo `conf` (Plano 17, P17.1 e P17.4).
// Lê exclusivamente CSVs públicos em `trabalho/qualidade/**/leitura-claude-*.csv`,
// `trabalho/qualidade/**/piloto-*.csv` (veredito = confere) e planilhas preenchidas
// de `docs/leitura-humana/` para marcar `conf: "claude"` ou `conf: "humano"` em `eixos-escola.json`.
// Sem CSV correspondente, nenhuma ficha recebe `claude` ou `humano`.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCsvObjetos } from './avaliar-leitura-humana.mjs';

export const GRAUS_CONF_VALIDOS = new Set(['agente', 'claude', 'humano']);

export function normalizarUrlConf(u) {
  return String(u || '')
    .trim()
    .replace(/#.*$/, '')
    .replace(/\/+$/, '')
    .replace(/^http:\/\//i, 'https://')
    .replace(/\/(?:xmlui|jspui)\/handle\//i, '/handle/')
    .toLowerCase();
}

export function coletarConfirmacoesPorGrau({
  qualidadeDir = 'trabalho/qualidade',
  leituraHumanaDir = 'docs/leitura-humana',
} = {}) {
  const claudeSet = new Set();
  const humanoSet = new Set();
  const fontesClaude = [];
  const fontesHumano = [];

  if (existsSync(qualidadeDir)) {
    for (const dia of readdirSync(qualidadeDir).sort()) {
      const dirDia = path.join(qualidadeDir, dia);
      let arquivos = [];
      try {
        arquivos = readdirSync(dirDia).sort();
      } catch {
        continue;
      }
      for (const arq of arquivos) {
        if (!/^(leitura-claude-|piloto-).*\.csv$/i.test(arq)) continue;
        const full = path.join(dirDia, arq);
        const rows = parseCsvObjetos(readFileSync(full, 'utf8'));
        let nConfere = 0;
        for (const r of rows) {
          if (String(r.veredito || '').trim() !== 'confere') continue;
          const tipoItem = String(r.tipo_item || 'pesquisa').trim().toLowerCase();
          if (!['pesquisa', 'ibge', ''].includes(tipoItem)) continue;
          const cid = String(r.cidade || '').trim();
          const u = normalizarUrlConf(r.fonte);
          if (cid && u) {
            claudeSet.add(`${cid}||${u}`);
            nConfere++;
          }
        }
        if (nConfere > 0) fontesClaude.push({ arquivo: path.relative(process.cwd(), full).replaceAll('\\', '/'), confere: nConfere });
      }
    }
  }

  if (existsSync(leituraHumanaDir)) {
    for (const arq of readdirSync(leituraHumanaDir).sort()) {
      if (!/^(amostra-60-fichas|reservas-substituicao|suplemento-10-barreiras).*\.csv$/i.test(arq)) continue;
      const full = path.join(leituraHumanaDir, arq);
      const rows = parseCsvObjetos(readFileSync(full, 'utf8'));
      let nConfere = 0;
      for (const r of rows) {
        if (String(r.veredito || '').trim() !== 'confere') continue;
        const cid = String(r.cidade || '').trim();
        const u = normalizarUrlConf(r.fonte);
        if (cid && u) {
          humanoSet.add(`${cid}||${u}`);
          nConfere++;
        }
      }
      if (nConfere > 0) fontesHumano.push({ arquivo: path.relative(process.cwd(), full).replaceAll('\\', '/'), confere: nConfere });
    }
  }

  return { claudeSet, humanoSet, fontesClaude, fontesHumano };
}

export function sincronizarConf({
  dataDir = 'src/data',
  qualidadeDir = 'trabalho/qualidade',
  leituraHumanaDir = 'docs/leitura-humana',
  aplicar = false,
} = {}) {
  const eixosPath = path.join(dataDir, 'eixos-escola.json');
  const fichaPath = path.join(dataDir, 'ficha-estudos.json');
  const eixos = JSON.parse(readFileSync(eixosPath, 'utf8'));
  const ficha = existsSync(fichaPath) ? JSON.parse(readFileSync(fichaPath, 'utf8')) : null;
  const { claudeSet, humanoSet, fontesClaude, fontesHumano } = coletarConfirmacoesPorGrau({
    qualidadeDir,
    leituraHumanaDir,
  });

  const contagem = { agente: 0, claude: 0, humano: 0, alterados: 0 };
  const marcadosClaude = [];
  const marcadosHumano = [];

  for (const [cid, lista] of Object.entries(eixos.porCidade || {})) {
    for (const item of lista) {
      const chave = `${cid}||${normalizarUrlConf(item.u)}`;
      const antes = item.conf || 'agente';
      let novo = 'agente';
      if (humanoSet.has(chave)) novo = 'humano';
      else if (claudeSet.has(chave)) novo = 'claude';

      contagem[novo]++;
      if (novo === 'claude') marcadosClaude.push(`${cid} | ${item.u}`);
      if (novo === 'humano') marcadosHumano.push(`${cid} | ${item.u}`);

      if (novo !== antes) {
        contagem.alterados++;
        if (novo === 'agente') delete item.conf;
        else item.conf = novo;
      }
    }

    if (ficha && Array.isArray(ficha[cid])) {
      const mapaConf = new Map(lista.map((it) => [normalizarUrlConf(it.u), it.conf]));
      for (const fIt of ficha[cid]) {
        const c = mapaConf.get(normalizarUrlConf(fIt.u));
        if (c) fIt.conf = c;
        else delete fIt.conf;
      }
    }
  }

  if (aplicar) {
    writeFileSync(eixosPath, JSON.stringify(eixos, null, 2) + '\n', 'utf8');
    if (ficha) writeFileSync(fichaPath, JSON.stringify(ficha, null, 2) + '\n', 'utf8');
  }

  return { contagem, fontesClaude, fontesHumano, marcadosClaude, marcadosHumano, aplicado: Boolean(aplicar) };
}

const ehEntrypoint = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (ehEntrypoint) {
  const aplicar = process.argv.includes('--aplicar');
  const res = sincronizarConf({ aplicar });
  console.log(
    `sincronizar-conf (${aplicar ? 'gravado' : 'dry-run'}): ` +
      `agente=${res.contagem.agente}, claude=${res.contagem.claude}, humano=${res.contagem.humano}, ` +
      `alterados=${res.contagem.alterados}.`,
  );
}
