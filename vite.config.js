// @ts-check
import { defineConfig } from 'vite';

/**
 * Configuración de Vite para el sitio de Portofino.
 *
 * Sitio multipágina: la portada (`index.html`) y la experiencia 3D a pantalla
 * completa (`experiencia-3d/index.html`), que comparten estilos, datos y la
 * escena 3D. `base` relativo ('./') para que funcione en la raíz de un dominio
 * (Netlify) o en una subruta (GitHub Pages) sin reconfigurar. Three.js solo lo
 * usa el 3D y se carga con `import()` dinámico; Rollup lo separa en su propio
 * chunk, de modo que no pesa en la carga inicial.
 */
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    outDir: 'dist',
    assetsInlineLimit: 4096,
    // Three.js supera los 500 KB, pero va en su propio chunk de carga diferida
    // (solo se descarga al ver el mapa 3D), así que se sube el umbral del aviso.
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      // Rutas relativas a la raíz del proyecto (Vite las resuelve desde ahí).
      input: {
        main: 'index.html',
        experiencia3d: 'experiencia-3d/index.html',
      },
    },
  },
});
