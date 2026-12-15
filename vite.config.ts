import { defineConfig, type Plugin } from 'vite';

// Plugin Node puro (zero dependências novas — Regra 14):
// No empacotamento cliente, omite coords e mascara endereço de registros modoLeitura (Regra 7)
// sem alterar src/data/atrativos.json nem enfraquecer testes de integridade do JSON-fonte.
function sanitizarModoLeituraCliente(): Plugin {
  return {
    name: 'sanitizar-modo-leitura-cliente',
    enforce: 'pre',
    transform(code, id) {
      if (!/[\\/]src[\\/]data[\\/]atrativos\.json$/.test(id)) return null;
      const lista = JSON.parse(code) as Array<Record<string, unknown>>;
      const limpa = lista.map((item) => {
        const restrito = Boolean(item.modoLeitura) || /restrito/i.test(String(item.acesso || ''));
        if (!restrito) return item;
        const { coords: _omit, ...resto } = item;
        return {
          ...resto,
          endereco: `${String(item.cidade || 'Paraná')}, PR · referência documental (modo leitura)`,
        };
      });
      return { code: JSON.stringify(limpa), map: null };
    },
  };
}

export default defineConfig({
  base: '/te-amo-parana/',
  plugins: [sanitizarModoLeituraCliente()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    target: 'es2022',
    chunkSizeWarningLimit: 1100,
    modulePreload: {
      resolveDependencies(_url, deps) {
        // Nunca faz modulepreload de chunks estritamente sob demanda (ex.: maplibre-gl em modo 2D, modais, QR, XR 360°/VR, detalhes/estudos lazy, eixos-escola).
        return deps.filter((d) => !/maplibre|Mapa2DFallback|Modal|displayQr|atrativos-detalhes|ficha-estudos|eixos-escola|xrModal|pontos-xr/i.test(d));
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
