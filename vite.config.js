import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Injecte la liste des chunks buildés (dist/assets/*) dans dist/sw.js
 * pour garantir un fonctionnement hors-ligne complet dès la première visite.
 */
function injectSwPrecachePlugin() {
  return {
    name: 'inject-sw-precache',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist');
      const swPath = path.join(distDir, 'sw.js');
      const assetsDir = path.join(distDir, 'assets');
      if (!fs.existsSync(swPath) || !fs.existsSync(assetsDir)) return;

      const assetFiles = fs
        .readdirSync(assetsDir)
        .filter((f) => f.endsWith('.js') || f.endsWith('.css'))
        .sort()
        .map((f) => `/assets/${f}`);

      const swContent = fs.readFileSync(swPath, 'utf8');
      const injected = swContent.replace(
        '/*__PRECACHE_BUILD_ASSETS__*/ []',
        JSON.stringify(assetFiles)
      );
      fs.writeFileSync(swPath, injected, 'utf8');
    }
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), injectSwPrecachePlugin()],
});
