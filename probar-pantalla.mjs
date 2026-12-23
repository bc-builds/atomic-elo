// En Windows: abre una ventana como la del juego, le pinta los CS y comprueba que se leen de la pantalla de verdad
import { buildSync } from 'esbuild';
import { createRequire } from 'node:module';
import { abrir } from './juego-falso.mjs';
const require = createRequire(import.meta.url), koffi = require('koffi');
buildSync({ entryPoints: ['src/pantalla.ts', 'src/cifras.ts'], bundle: true, platform: 'node', format: 'cjs', external: ['koffi'], outdir: 'dist-test' });
const { lectorCs, sitioCs } = require('./dist-test/pantalla.js'), { CIFRAS } = require('./dist-test/cifras.js');
const u = koffi.load('user32.dll'), g = koffi.load('gdi32.dll'), W = 2560, H = 1440, h = abrir(W, H);
const pedir = u.func('intptr __stdcall GetDC(intptr h)'), pintar = g.func('int __stdcall SetDIBitsToDevice(intptr d, int x, int y, uint32 w, uint32 h, int sx, int sy, uint32 i, uint32 n, uint8_t *px, uint8_t *info, uint32 uso)');
const r = sitioCs({ x: 0, y: 0, ancho: W, alto: H }), leer = lectorCs(), dormir = ms => new Promise(s => setTimeout(s, ms));
await dormir(1000);
let bien = 0;
for (const n of [0, 7, 57, 83, 104, 129, 246, 315]) {
  const px = Buffer.alloc(r.ancho * r.alto * 4, 30);
  [...String(n)].forEach((c, i) => { for (let f = 0; f < 16; f++) for (let q = 0; q < 12; q++) { const v = Number(CIFRAS[c][f * 12 + q]) / 9, o = ((f + 7) * r.ancho + q + 12 + i * 14) * 4; px[o + 2] = 30 + 205 * v; px[o + 1] = 30 + 185 * v; px[o] = 30 + 100 * v; } });
  const info = Buffer.alloc(44); info.writeUInt32LE(40, 0); info.writeInt32LE(r.ancho, 4); info.writeInt32LE(-r.alto, 8); info.writeUInt16LE(1, 12); info.writeUInt16LE(32, 14);
  pintar(pedir(h), r.x, r.y, r.ancho, r.alto, 0, 0, 0, r.alto, px, info, 0);
  await dormir(200);
  const l = leer(Math.floor(n / 10) * 10);
  if (l === n) bien++; else console.log(`Pone ${n} y lee ${l}`);
}
if (bien < 8) { console.error(`Solo lee ${bien} de 8`); process.exit(1); }
console.log('Lee los CS de la pantalla: 8 de 8');
