// @ts-check
import { defineConfig } from 'vite';

/**
 * Configuración de Vite para el sitio de Portofino.
 *
 * `base` se deja relativo ('./') para que el sitio funcione tanto en la raíz de
 * un dominio (Netlify) como en una subruta (GitHub Pages) sin reconfigurar.
 * Three.js solo lo usa el mapa 3D y se carga con `import()` dinámico; Rollup lo
 * separa automáticamente en su propio chunk, de modo que no pesa en la carga
 * inicial del resto del sitio. Por eso no se define un `manualChunks` manual.
 */
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    outDir: 'dist',
    assetsInlineLimit: 4096,
  },
});
