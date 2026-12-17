import { execFileSync } from 'node:child_process';
import { build } from 'vite';

await build({
  configFile: false,
  publicDir: false,
  build: {
    ssr: 'scripts/qa/sudari-ux-02/main.ts',
    target: 'node24',
    outDir: 'artifacts/sudari-ux-02',
    emptyOutDir: false,
    rollupOptions: {
      external: ['electron', /^node:/],
      output: { format: 'es', entryFileNames: 'main.mjs', codeSplitting: false },
    },
  },
});
execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--config', 'scripts/qa/sudari-ux-02/vite.config.ts'], { stdio: 'inherit' });
