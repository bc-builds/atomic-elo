import { build } from 'esbuild';
import { cpSync, readdirSync, rmSync } from 'node:fs';

const comun = { bundle: true, logLevel: 'warning', target: 'es2023' };
if (process.argv.includes('--test')) {
  rmSync('dist-test', { recursive: true, force: true });
  await build({ ...comun, platform: 'node', format: 'cjs', external: ['koffi', 'sherpa-onnx-node'], outdir: 'dist-test',
    entryPoints: readdirSync('test').filter(f => f.endsWith('.test.ts')).map(f => 'test/' + f) });
} else {
  rmSync('dist', { recursive: true, force: true });
  await build({ ...comun, platform: 'node', format: 'cjs', external: ['electron', 'koffi', 'sherpa-onnx-node'], outdir: 'dist',
    entryPoints: ['src/main.ts', 'src/preload.ts', 'src/preload-grabar.ts', 'src/voz-proceso.ts'] });
  await build({ ...comun, platform: 'browser', format: 'iife', outdir: 'dist/ui', entryPoints: ['ui/app.ts', 'ui/overlay.ts', 'ui/objetos.ts', 'ui/aviso.ts', 'ui/grabar.ts'] });
  cpSync('ui', 'dist/ui', { recursive: true, filter: f => !f.endsWith('.ts') });
}
