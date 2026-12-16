// Alarme de lote (Regra 25 · Plano 17, P17.9).
// Passar no alarme NÃO marca o lote inteiro como conferido; se houver 1 erro em 5,
// o lote volta e a nova leitura exige 10 fichas novas (salvo se o lote tiver menos fichas distintas).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function parseCsvLine(linha) {
  const out = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < linha.length; i++) {
    const ch = linha[i];
    if (inQ) {
      if (ch === '"' && linha[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQ = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQ = true;
    } else if (ch === ',') {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export function avaliarCsvAlarme(conteudo, { minimoExigido = 5 } = {}) {
  const linhas = String(conteudo || '')
    .replace(/\r/g, '')
    .split('\n')
    .filter((l) => l.trim());
  if (linhas.length < 2) {
    return { ok: false, motivo: 'CSV vazio ou sem linhas de dados.', confere: 0, ruins: 0, rodada: 1, minimo: minimoExigido };
  }
  const cab = parseCsvLine(linhas[0]);
  const iv = cab.indexOf('veredito');
  const ic = cab.indexOf('cidade');
  const it = cab.indexOf('titulo');
  const ifo = cab.indexOf('fonte');
  const ir = cab.indexOf('rodada');
  if (iv === -1) {
    return { ok: false, motivo: 'O CSV do alarme de lote não tem a coluna veredito.', confere: 0, ruins: 0, rodada: 1, minimo: minimoExigido };
  }

  const unicosConfere = new Set();
  let ruins = 0;
  let rodadaMax = 1;
  for (const l of linhas.slice(1)) {
    const cols = parseCsvLine(l);
    const v = cols[iv] || '';
    if (ir >= 0) {
      const nRod = Number.parseInt(cols[ir] || '1', 10);
      if (Number.isFinite(nRod) && nRod > rodadaMax) rodadaMax = nRod;
    }
    if (v === 'corrigir' || v === 'retirar') ruins++;
    if (v === 'confere') {
      const chave =
        ic >= 0 && ifo >= 0 && cols[ifo]
          ? `${cols[ic]}||${cols[ifo]}`
          : ic >= 0 && it >= 0
            ? `${cols[ic]}||${cols[it]}`
            : cols.join('||');
      unicosConfere.add(chave);
    }
  }

  const minimo = Math.max(minimoExigido, rodadaMax >= 2 ? 10 : 5);
  const confere = unicosConfere.size;
  if (ruins > 0) {
    return {
      ok: false,
      motivo: `Alarme de lote disparado: ${ruins} ficha(s) com erro (${confere} confere). O lote volta para correção e a leitura seguinte exige 10 fichas novas (Regra 25 · P17.9).`,
      confere,
      ruins,
      rodada: rodadaMax,
      minimo,
    };
  }
  if (confere < minimo) {
    return {
      ok: false,
      motivo: `Alarme de lote incompleto: ${confere} ficha(s) distintas confere; exigido mínimo de ${minimo} (rodada ${rodadaMax}, Regra 25 · P17.9).`,
      confere,
      ruins,
      rodada: rodadaMax,
      minimo,
    };
  }
  return {
    ok: true,
    motivo: `Alarme de lote aprovado com ${confere} fichas distintas confere (rodada ${rodadaMax}, mínimo ${minimo}). Atenção: passar no alarme não marca o restante do lote como conferido (Plano 17, P17.9).`,
    confere,
    ruins,
    rodada: rodadaMax,
    minimo,
  };
}

export function executarAlarmeLote({ tituloPr = '', baseDir = 'trabalho/qualidade' } = {}) {
  const m = String(tituloPr || '').match(/\b(?:T(2\.(?:[6-9]|10)|4\.[5-9])|P(18\.[23]))\b/);
  if (!m) {
    return { aplicavel: false, ok: true, mensagem: 'Tarefa fora do alarme de lote da regra 25; nada a conferir.' };
  }
  const ehPlano18 = Boolean(m[2]);
  const tarefa = ehPlano18 ? 'p' + m[2].replace('.', '-') : 't' + m[1].replace('.', '-');
  const minimoBase = ehPlano18 ? 10 : 5;
  const achados = [];
  if (existsSync(baseDir)) {
    for (const dia of readdirSync(baseDir).sort()) {
      const f = path.join(baseDir, dia, `leitura-claude-${tarefa}.csv`);
      if (existsSync(f)) achados.push(f);
    }
  }
  if (achados.length === 0) {
    return {
      aplicavel: true,
      ok: false,
      mensagem: `Falta trabalho/qualidade/<data>/leitura-claude-${tarefa}.csv para o alarme de lote (Regra 25).`,
    };
  }

  // Se houver CSV de dia anterior da mesma tarefa com veredito corrigir/retirar, trata como devolução (exige 10 fichas).
  let houveDevolucaoAnterior = false;
  for (const fAnt of achados.slice(0, -1)) {
    const prev = avaliarCsvAlarme(readFileSync(fAnt, 'utf8'));
    if (prev.ruins > 0) houveDevolucaoAnterior = true;
  }

  const ultimo = achados[achados.length - 1];
  const res = avaliarCsvAlarme(readFileSync(ultimo, 'utf8'), {
    minimoExigido: houveDevolucaoAnterior ? 10 : minimoBase,
  });
  return {
    aplicavel: true,
    ok: res.ok,
    arquivo: ultimo,
    ...res,
    mensagem: `[${tarefa.toUpperCase()}] ${res.motivo}`,
  };
}

const ehEntrypoint = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (ehEntrypoint) {
  const res = executarAlarmeLote({ tituloPr: process.env.PR_TITLE || process.argv[2] || '' });
  if (!res.ok) {
    console.error(`::error::${res.mensagem}`);
    process.exit(1);
  }
  console.log(res.mensagem);
}
