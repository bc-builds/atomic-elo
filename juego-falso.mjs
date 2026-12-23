// En Windows: una ventana como la del juego. Si se ejecuta sola, va cambiando de color para poder grabarla
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const koffi = createRequire(import.meta.url)('koffi');
const u = koffi.load('user32.dll'), k = koffi.load('kernel32.dll'), g = koffi.load('gdi32.dll');

export function abrir(ancho, alto) {
  koffi.struct('Clase', { estilo: 'uint32', proc: 'intptr', a: 'int', b: 'int', inst: 'intptr', icono: 'intptr', cursor: 'intptr', fondo: 'intptr', menu: 'str16', nombre: 'str16' });
  u.func('bool __stdcall SetProcessDPIAware()')();
  const proc = k.func('intptr __stdcall GetProcAddress(intptr m, str n)')(k.func('intptr __stdcall GetModuleHandleW(str16 n)')('user32.dll'), 'DefWindowProcW');
  if (!u.func('uint16 __stdcall RegisterClassW(Clase *c)')({ estilo: 0, proc, a: 0, b: 0, inst: 0, icono: 0, cursor: 0, fondo: 0, menu: null, nombre: 'RiotWindowClass' })) throw Error('No se registra la ventana');
  const x = u.func('int __stdcall GetSystemMetrics(int i)')(0) - ancho;
  const h = u.func('intptr __stdcall CreateWindowExW(uint32 e, str16 c, str16 t, uint32 s, int x, int y, int w, int h, intptr p, intptr m, intptr i, intptr l)')(8, 'RiotWindowClass', 'Juego falso', 0x90000000, x, 0, ancho, alto, 0, 0, 0, 0);
  if (!h) throw Error('No se abre la ventana');
  u.func('bool __stdcall SetForegroundWindow(intptr h)')(h);
  return h;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const W = 1000, H = 700, dc = u.func('intptr __stdcall GetDC(intptr h)')(abrir(W, H));
  koffi.struct('Trozo', { l: 'long', t: 'long', r: 'long', b: 'long' });
  const brocha = g.func('intptr __stdcall CreateSolidBrush(uint32 c)'), borrar = g.func('int __stdcall DeleteObject(intptr o)'), llenar = u.func('int __stdcall FillRect(intptr d, Trozo *r, intptr b)');
  const mirar = u.func('bool __stdcall PeekMessageW(uint8_t *m, intptr h, uint32 a, uint32 b, uint32 q)'), pasar = u.func('intptr __stdcall DispatchMessageW(uint8_t *m)'), m = Buffer.alloc(64);
  let n = 0;
  setInterval(() => {
    while (mirar(m, 0, 0, 0, 1)) pasar(m);
    // un segundo de cada color, y una barra que se mueve
    const pinta = (r, c) => { const b = brocha(c); llenar(dc, r, b); borrar(b); };
    pinta({ l: 0, t: 0, r: W, b: H }, [0x0000ff, 0x00ff00, 0xff0000][Math.floor(Date.now() / 1000) % 3]);
    pinta({ l: n % W, t: 300, r: n % W + 80, b: 400 }, 0xffffff);
    n += 12;
  }, 40);
}
