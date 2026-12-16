// Avaliação estatística da leitura humana independente (Plano 17, P17.8).
// Node ESM puro, zero dependências externas: calcula taxa de erro, IC 95% (Wilson),
// concordância bruta e kappa de Cohen contra leituras do Claude, e aplica a trava pré-DOI (> 5%).
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCsvLine } from './alarme-lote.mjs';

export const Z_95 = 1.959963984540054;
export const LIMITE_SUPERIOR_IC95_DOI = 0.05;

export function parseCsvObjetos(conteudo) {
  const linhas = String(conteudo || '')
    .replace(/\r/g, '')
    .split('\n')
    .filter((l) => l.trim().length > 0);
  if (linhas.length < 2) return [];
  const cab = parseCsvLine(linhas[0]);
  return linhas.slice(1).map((l) => {
    const cols = parseCsvLine(l);
    const obj = {};
    for (let i = 0; i < cab.length; i++) {
      obj[cab[i]] = cols[i] ?? '';
    }
    return obj;
  });
}

function normalizarUrlChave(u) {
  return String(u || '').trim().replace(/#.*$/, '').replace(/\/+$/, '').toLowerCase();
}

function extrairHost(u) {
  try {
    return new URL(String(u || '').trim()).hostname.toLowerCase();
  } catch {
    return '(sem-host)';
  }
}

export function wilsonIc95(erros, total, z = Z_95) {
  if (!Number.isFinite(total) || total <= 0) {
    return { erros: 0, total: 0, taxa: null, ic95Inferior: null, ic95Superior: null };
  }
  const k = Math.max(0, Math.min(total, Number(erros) || 0));
  const p = k / total;
  const z2 = z * z;
  const denom = 1 + z2 / total;
  const centro = (p + z2 / (2 * total)) / denom;
  const margem = (z * Math.sqrt((p * (1 - p)) / total + z2 / (4 * total * total))) / denom;
  return {
    erros: k,
    total,
    taxa: Number(p.toFixed(6)),
    ic95Inferior: Number(Math.max(0, centro - margem).toFixed(6)),
    ic95Superior: Number(Math.min(1, centro + margem).toFixed(6)),
  };
}

// Compara classificação binária (confere vs erro) entre leitura humana e leitura do Claude.
export function cohenKappa(pares) {
  const validos = (pares || []).filter(
    (p) => (p.humano === 'confere' || p.humano === 'erro') && (p.claude === 'confere' || p.claude === 'erro'),
  );
  const n = validos.length;
  if (n === 0) {
    return { nSobrepostas: 0, concordanciaBruta: null, kappa: null, matriz: { cc: 0, ce: 0, ec: 0, ee: 0 } };
  }
  let cc = 0;
  let ce = 0;
  let ec = 0;
  let ee = 0;
  for (const p of validos) {
    if (p.humano === 'confere' && p.claude === 'confere') cc++;
    else if (p.humano === 'confere' && p.claude === 'erro') ce++;
    else if (p.humano === 'erro' && p.claude === 'confere') ec++;
    else ee++;
  }
  const po = (cc + ee) / n;
  const pHumC = (cc + ce) / n;
  const pHumE = (ec + ee) / n;
  const pClaC = (cc + ec) / n;
  const pClaE = (ce + ee) / n;
  const pe = pHumC * pClaC + pHumE * pClaE;
  const kappa = Math.abs(1 - pe) < 1e-12 ? null : Number(((po - pe) / (1 - pe)).toFixed(4));
  return {
    nSobrepostas: n,
    concordanciaBruta: Number(po.toFixed(4)),
    kappa,
    matriz: { cc, ce, ec, ee },
  };
}

function carregarLeiturasClaude(qualidadeDir = 'trabalho/qualidade') {
  const mapa = new Map();
  if (!existsSync(qualidadeDir)) return mapa;
  for (const dia of readdirSync(qualidadeDir).sort()) {
    const dirDia = path.join(qualidadeDir, dia);
    let arquivos = [];
    try {
      arquivos = readdirSync(dirDia).filter((f) => /^leitura-claude-.*\.csv$/i.test(f)).sort();
    } catch {
      continue;
    }
    for (const arq of arquivos) {
      const linhas = parseCsvObjetos(readFileSync(path.join(dirDia, arq), 'utf8'));
      for (const r of linhas) {
        const v = String(r.veredito || '').trim();
        if (!['confere', 'corrigir', 'retirar'].includes(v)) continue;
        const chave = `${r.cidade}||${normalizarUrlChave(r.fonte)}`;
        mapa.set(chave, v === 'confere' ? 'confere' : 'erro');
      }
    }
  }
  return mapa;
}

function resumirConjunto(linhas, mapaClaude) {
  const avaliadas = linhas.filter((r) => ['confere', 'corrigir', 'retirar'].includes(String(r.veredito || '').trim()));
  const naoLidas = linhas.filter((r) => String(r.veredito || '').trim() === 'nao_lida').length;
  const confere = avaliadas.filter((r) => r.veredito === 'confere').length;
  const corrigir = avaliadas.filter((r) => r.veredito === 'corrigir').length;
  const retirar = avaliadas.filter((r) => r.veredito === 'retirar').length;
  const erros = corrigir + retirar;
  const stats = wilsonIc95(erros, avaliadas.length);

  const errosPorCampo = {
    autoria: 0,
    ano: 0,
    instituicao: 0,
    pertinencia: 0,
    resumo: 0,
    leitura_cidade: 0,
  };
  const errosPorHost = {};
  const paresClaude = [];

  for (const r of avaliadas) {
    const ehErro = r.veredito === 'corrigir' || r.veredito === 'retirar';
    if (ehErro) {
      const host = extrairHost(r.fonte);
      errosPorHost[host] = (errosPorHost[host] || 0) + 1;
      for (const campo of Object.keys(errosPorCampo)) {
        const val = String(r[campo] || '').trim().toLowerCase();
        if (val && val !== 'ok' && val !== 'nao_cita' && val !== r[`${campo}_site`]?.toLowerCase()) {
          if (campo === 'pertinencia' && val === String(r.pertinencia_site || '').trim().toLowerCase()) continue;
          errosPorCampo[campo]++;
        }
      }
    }
    const chave = `${r.cidade}||${normalizarUrlChave(r.fonte)}`;
    if (mapaClaude.has(chave)) {
      paresClaude.push({ humano: ehErro ? 'erro' : 'confere', claude: mapaClaude.get(chave) });
    }
  }

  return {
    totalLinhas: linhas.length,
    nLidas: avaliadas.length,
    naoLidas,
    confere,
    corrigir,
    retirar,
    erros,
    ...stats,
    concordanciaClaude: cohenKappa(paresClaude),
    errosPorCampo,
    errosPorHost,
  };
}

export function avaliarLeituraHumana({
  amostraPath = 'docs/leitura-humana/amostra-60-fichas.csv',
  suplementoPath = 'docs/leitura-humana/suplemento-10-barreiras.csv',
  qualidadeDir = 'trabalho/qualidade',
} = {}) {
  const mapaClaude = carregarLeiturasClaude(qualidadeDir);
  const linhasAmostra = existsSync(amostraPath) ? parseCsvObjetos(readFileSync(amostraPath, 'utf8')) : [];
  const linhasSup = existsSync(suplementoPath) ? parseCsvObjetos(readFileSync(suplementoPath, 'utf8')) : [];

  const principal = resumirConjunto(linhasAmostra, mapaClaude);
  const suplementoBarreiras = resumirConjunto(linhasSup, mapaClaude);
  const combinado = resumirConjunto([...linhasAmostra, ...linhasSup], mapaClaude);

  const limSupRef =
    combinado.nLidas > principal.nLidas ? combinado.ic95Superior : principal.ic95Superior;
  const exigeRodadaCorretiva = limSupRef === null ? true : limSupRef > LIMITE_SUPERIOR_IC95_DOI;

  return {
    geradoEm: new Date().toISOString().slice(0, 10),
    criterioDoi: `Limite superior do IC 95% (Wilson) <= ${(LIMITE_SUPERIOR_IC95_DOI * 100).toFixed(0)}% (ou rodada corretiva por classe concluída — Plano 17, P17.8)`,
    principal,
    suplementoBarreiras,
    combinado,
    exigeRodadaCorretiva,
    rodadaCorretivaConcluida: false,
  };
}

export function validarTravaPreDoi(resultadoPath = 'docs/leitura-humana/resultado-leitura-humana.json') {
  if (!existsSync(resultadoPath)) {
    return {
      ok: false,
      motivo: `Trava pré-DOI (Plano 17, P17.8): falta ${resultadoPath}. A publicação de DOI no Zenodo só pode ocorrer após a leitura humana das 60 fichas (e correção por classe se o limite superior do IC 95% passar de 5%).`,
    };
  }
  const dado = JSON.parse(readFileSync(resultadoPath, 'utf8'));
  const nPrincipal = dado?.principal?.nLidas ?? 0;
  if (nPrincipal < 60) {
    return {
      ok: false,
      motivo: `Trava pré-DOI (Plano 17, P17.8): apenas ${nPrincipal} de 60 fichas da amostra principal foram lidas por pessoa especialista.`,
    };
  }
  const limSup = dado?.combinado?.ic95Superior ?? dado?.principal?.ic95Superior;
  if (typeof limSup !== 'number') {
    return { ok: false, motivo: 'Trava pré-DOI: resultado sem cálculo válido de IC 95%.' };
  }
  if (limSup > LIMITE_SUPERIOR_IC95_DOI && !dado.rodadaCorretivaConcluida) {
    return {
      ok: false,
      motivo: `Trava pré-DOI (Plano 17, P17.8): limite superior do IC 95% (${(limSup * 100).toFixed(2)}%) supera 5% e rodadaCorretivaConcluida não está marcada como true.`,
    };
  }
  return {
    ok: true,
    motivo: `Trava pré-DOI liberada: ${nPrincipal} fichas lidas na amostra principal, limite superior IC 95% = ${(limSup * 100).toFixed(2)}%${dado.rodadaCorretivaConcluida ? ' (com rodada corretiva concluída)' : ''}.`,
  };
}

const ehEntrypoint = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (ehEntrypoint) {
  const args = process.argv.slice(2);
  if (args.includes('--checar-trava-doi')) {
    const res = validarTravaPreDoi();
    if (!res.ok) {
      console.error(`::error::${res.motivo}`);
      process.exit(1);
    }
    console.log(res.motivo);
    process.exit(0);
  }
  const res = avaliarLeituraHumana();
  const fmtPct = (v) => (v === null ? 'n/a' : `${(v * 100).toFixed(2)}%`);
  console.log(
    `Leitura humana — principal: ${res.principal.nLidas}/60 lidas, ${res.principal.erros} erros ` +
      `(taxa=${fmtPct(res.principal.taxa)}, IC95=[${fmtPct(res.principal.ic95Inferior)}, ${fmtPct(res.principal.ic95Superior)}]), ` +
      `suplemento barreiras: ${res.suplementoBarreiras.nLidas}/10 lidas, kappa=${res.combinado.concordanciaClaude.kappa ?? 'n/a'}.`,
  );
  if (args.includes('--gravar')) {
    if (res.principal.nLidas === 0) {
      console.error('Nenhuma linha preenchida na amostra principal; resultado-leitura-humana.json não foi gravado.');
      process.exit(1);
    }
    const outPath = 'docs/leitura-humana/resultado-leitura-humana.json';
    writeFileSync(outPath, JSON.stringify(res, null, 2) + '\n', 'utf8');
    console.log(`Resultado gravado em ${outPath}`);
  }
}
