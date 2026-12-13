import { defineConfig } from 'vite';

export default defineConfig({
  base: '/te-amo-parana/',
  build: {
    outDir: 'dist',
    sourcemap: false,
    target: 'es2022',
    chunkSizeWarningLimit: 1100,
    modulePreload: {
      resolveDependencies(_url, deps) {
        // Nunca faz modulepreload de chunks estritamente sob demanda (ex.: maplibre-gl em modo 2D, modais, QR, XR 360°/VR, detalhes/estudos lazy).
        return deps.filter((d) => !/maplibre|Mapa2DFallback|Modal|displayQr|atrativos-detalhes|ficha-estudos|xrModal|pontos-xr/i.test(d));
      },
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/maplibre-gl')) return 'maplibre';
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
