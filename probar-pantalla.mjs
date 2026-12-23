// En Windows: abre una ventana como la del juego, le pinta los CS y comprueba que se leen de la pantalla de verdad
import { buildSync } from 'esbuild';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), koffi = require('koffi');
buildSync({ entryPoints: ['src/pantalla.ts', 'src/cifras.ts'], bundle: true, platform: 'node', format: 'cjs', external: ['koffi'], outdir: 'dist-test' });
const { lectorCs, sitioCs } = require('./dist-test/pantalla.js'), { CIFRAS } = require('./dist-test/cifras.js');
const u = koffi.load('user32.dll'), k = koffi.load('kernel32.dll'), g = koffi.load('gdi32.dll');
koffi.struct('Clase', { estilo: 'uint32', proc: 'intptr', a: 'int', b: 'int', inst: 'intptr', icono: 'intptr', cursor: 'intptr', fondo: 'intptr', menu: 'str16', nombre: 'str16' });
u.func('bool __stdcall SetProcessDPIAware()')();
const proc = k.func('intptr __stdcall GetProcAddress(intptr m, str n)')(k.func('intptr __stdcall GetModuleHandleW(str16 n)')('user32.dll'), 'DefWindowProcW');
if (!u.func('uint16 __stdcall RegisterClassW(Clase *c)')({ estilo: 0, proc, a: 0, b: 0, inst: 0, icono: 0, cursor: 0, fondo: 0, menu: null, nombre: 'RiotWindowClass' })) throw Error('No se registra la ventana');
const W = 2560, H = 1440, sx = u.func('int __stdcall GetSystemMetrics(int i)')(0) - W;
const h = u.func('intptr __stdcall CreateWindowExW(uint32 e, str16 c, str16 t, uint32 s, int x, int y, int w, int h, intptr p, intptr m, intptr i, intptr l)')(8, 'RiotWindowClass', 'Juego falso', 0x90000000, sx, 0, W, H, 0, 0, 0, 0);
u.func('bool __stdcall SetForegroundWindow(intptr h)')(h);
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
