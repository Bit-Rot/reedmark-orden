import { cpSync, existsSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => {
  const variant = mode === 'pool' ? 'pool' : 'fixed';
  const orden = mode === 'orden';
  const withEditor = variant === 'fixed' && !orden;
  const outDir = `dist/${orden ? 'orden' : variant}`;
  // The design-data editor ships with the fixed build only.
  const input: Record<string, string> = { main: resolve(import.meta.dirname, 'index.html') };
  if (withEditor) input.editor = resolve(import.meta.dirname, 'editor/index.html');
  return {
    base: './',
    define: { __VARIANT__: JSON.stringify(variant), __ORDEN__: JSON.stringify(orden) },
    build: {
      outDir,
      rollupOptions: { input },
    },
    plugins: withEditor ? [{
      name: 'publish-data',
      // Publish data/*.json next to the site so the editor can fall back to the deployed copy.
      closeBundle() {
        if (existsSync('data')) cpSync('data', `${outDir}/data`, { recursive: true });
      },
    }] : [{
      name: 'drop-editor-files',
      // The editor's manifest and service worker live in public/; the pool build does not ship the editor.
      closeBundle() { rmSync(`${outDir}/editor`, { recursive: true, force: true }); },
    }],
  };
});
