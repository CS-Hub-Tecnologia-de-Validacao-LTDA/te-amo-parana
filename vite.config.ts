import { readFileSync } from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { descricaoCapaCurta } from './scripts/seo-jsonld.mjs';
import { temInfoAcessibilidadeComFonte } from './src/lib/acessibilidadeLocal';
import type { AtrativoDetalhe } from './src/types';

function injetarMetasCapaDinamicas(): Plugin {
  return {
    name: 'injetar-metas-capa-dinamicas',
    transformIndexHtml(html) {
      const desc = descricaoCapaCurta()
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
      // Preserva estritamente a ordem de atributos (<meta (name|property)="..." content="...">) exigida por scripts/edicao.mjs e scripts/idiomas.mjs.
      return html.replace(
        /(<meta\s+(?:property|name)="(?:description|og:description|twitter:description)"\s+content=")[^"]*"/g,
        `$1${desc}"`,
      );
    },
  };
}

// Plugin Node puro (zero dependências novas — Regra 14):
// 1) Sanitiza registros modoLeitura (Regra 7) em src/data/atrativos.json apenas no bundle cliente.
// 2) No build de produção, projeta ficha-estudos.json para conter apenas cidades do mapa (exceto Londrina, ~68% menor)
//    e projeta eixos-escola.json para metadados + índices leves (~97% menor), deixando porCidade sob demanda via /dados/eixos/eixo-{1..9}.json.
function sanitizarModoLeituraCliente(): Plugin {
  let detalhesCache: Record<string, AtrativoDetalhe> | null = null;
  const obterDetalhes = (): Record<string, AtrativoDetalhe> => {
    if (!detalhesCache) {
      detalhesCache = JSON.parse(
        readFileSync(path.resolve('src/data/atrativos-detalhes.json'), 'utf8'),
      ) as Record<string, AtrativoDetalhe>;
    }
    return detalhesCache;
  };

  return {
    name: 'sanitizar-modo-leitura-cliente',
    enforce: 'pre',
    transform(code, id) {
      if (!/[\\/]src[\\/]data[\\/]atrativos\.json$/.test(id)) return null;
      const lista = JSON.parse(code) as Array<Record<string, unknown>>;
      const detalhes = obterDetalhes();
      const limpa = lista.map((item) => {
        const restrito = Boolean(item.modoLeitura) || /restrito/i.test(String(item.acesso || ''));
        const det = detalhes[String(item.id || '')];
        const temAcess = temInfoAcessibilidadeComFonte(det);
        if (!restrito) return temAcess ? { ...item, acessFonte: true } : item;
        const { coords: _omit, ...resto } = item;
        return {
          ...resto,
          ...(temAcess ? { acessFonte: true } : {}),
          endereco: `${String(item.cidade || 'Paraná')}, PR · referência documental (modo leitura)`,
        };
      });
      return { code: JSON.stringify(limpa), map: null };
    },
  };
}

function otimizarPayloadsCliente(): Plugin {
  let cidadesMapaCache: Set<string> | null = null;
  let eixoPorCidadeCache: Map<string, number> | null = null;

  const obterCidadesMapa = (): Set<string> => {
    if (!cidadesMapaCache) {
      const atr = JSON.parse(readFileSync(path.resolve('src/data/atrativos.json'), 'utf8')) as Array<{ cidade?: string }>;
      cidadesMapaCache = new Set(atr.map((a) => a.cidade || '').filter(Boolean));
      cidadesMapaCache.delete('Londrina');
    }
    return cidadesMapaCache;
  };

  const obterEixoPorCidade = (): Map<string, number> => {
    if (!eixoPorCidadeCache) {
      const rede = JSON.parse(readFileSync(path.resolve('src/data/rede-parana.json'), 'utf8')) as {
        cidades: Array<{ nome: string; eixo: number }>;
      };
      eixoPorCidadeCache = new Map(rede.cidades.map((c) => [c.nome, c.eixo]));
    }
    return eixoPorCidadeCache;
  };

  return {
    name: 'otimizar-payloads-cliente',
    apply: 'build',
    enforce: 'pre',
    transform(code, id) {
      if (/[\\/]src[\\/]data[\\/]ficha-estudos\.json$/.test(id)) {
        const mapa = JSON.parse(code) as Record<string, unknown>;
        const permitidas = obterCidadesMapa();
        const podado: Record<string, unknown> = {};
        for (const [cidade, estudos] of Object.entries(mapa)) {
          if (permitidas.has(cidade)) podado[cidade] = estudos;
        }
        return { code: JSON.stringify(podado), map: null };
      }

      if (/[\\/]src[\\/]data[\\/]eixos-escola\.json$/.test(id)) {
        const bruto = JSON.parse(code) as {
          versao: string;
          resumoContagens: unknown;
          regrasPublicacao: unknown;
          linhasTematicas: unknown;
          eixos: Array<{ numero: number; cidades?: string[]; cidadesRede?: string[] }>;
          porCidade?: Record<string, Array<{ l?: string; linha?: string; cr?: string }>>;
          porRecorte?: Record<string, { eixo?: number; cidadesCitadas?: string[]; itens?: Array<{ l?: string; linha?: string; cr?: string }> }>;
        };
        const porCidade = bruto.porCidade || {};
        const porRecorte = bruto.porRecorte || {};
        const eixoMapa = obterEixoPorCidade();
        const cidadesContagem: Record<string, number> = {};
        const eixoPorCidade: Record<string, number> = {};
        const recortesContagem: Record<string, number> = {};
        const eixoPorRecorte: Record<string, number> = {};
        const linhasSet = new Set<string>();
        const anosSet = new Set<string>();

        const coletarFacets = (lista: Array<{ linha?: string; cr?: string }>) => {
          for (const it of lista) {
            if (it.linha) linhasSet.add(it.linha);
            const m = /\b(19\d{2}|20[0-2]\d)\b/.exec(it.cr || '');
            if (m) anosSet.add(m[1]);
          }
        };

        for (const [cidade, lista] of Object.entries(porCidade)) {
          cidadesContagem[cidade] = lista.length;
          let num = eixoMapa.get(cidade);
          if (!num) {
            const eixoContendo = bruto.eixos.find(
              (e) => e.cidades?.includes(cidade) || e.cidadesRede?.includes(cidade),
            );
            num = eixoContendo?.numero || 1;
          }
          eixoPorCidade[cidade] = num;
          coletarFacets(lista);
        }

        for (const [recorte, dadosRec] of Object.entries(porRecorte)) {
          const itens = Array.isArray(dadosRec?.itens) ? dadosRec.itens : [];
          recortesContagem[recorte] = itens.length;
          eixoPorRecorte[recorte] = dadosRec?.eixo || 6;
          coletarFacets(itens);
        }

        const leve = {
          versao: bruto.versao,
          resumoContagens: bruto.resumoContagens,
          regrasPublicacao: bruto.regrasPublicacao,
          linhasTematicas: bruto.linhasTematicas,
          eixos: bruto.eixos,
          cidadesContagem,
          eixoPorCidade,
          recortesContagem,
          eixoPorRecorte,
          todasLinhas: [...linhasSet].sort((a, b) => a.localeCompare(b, 'pt-BR')),
          todosAnos: [...anosSet].sort((a, b) => b.localeCompare(a)),
          porCidade: {},
          porRecorte: {},
        };
        return { code: JSON.stringify(leve), map: null };
      }

      return null;
    },
  };
}

export default defineConfig({
  base: '/te-amo-parana/',
  plugins: [injetarMetasCapaDinamicas(), sanitizarModoLeituraCliente(), otimizarPayloadsCliente()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    target: 'es2022',
    chunkSizeWarningLimit: 1100,
    modulePreload: {
      resolveDependencies(_url, deps) {
        // Nunca faz modulepreload de chunks estritamente sob demanda (ex.: maplibre-gl em modo 2D, modais, QR, XR 360°/VR, detalhes/estudos lazy, eixos-escola, festas).
        return deps.filter((d) => !/maplibre|Mapa2DFallback|Modal|displayQr|atrativos-detalhes|ficha-estudos|eixos-escola|festas|xrModal|pontos-xr/i.test(d));
      },
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/maplibre-gl')) return 'maplibre';
          if (id.includes('src/data/eixos-escola.json')) return 'eixos-escola';
          if (id.includes('src/data/atrativos.json')) return 'catalogo-atrativos';
          return undefined;
        },
      },
    },
  },
  server: {
    host: '127.0.0.1',
    port: 4380,
  },
});
