import { CIFRAS, COLUMNAS, FILAS } from './cifras';

// Lee tus CS del marcador de arriba a la derecha, como los ves tú. Copia solo ese trocito de pantalla: ni toca el juego ni guarda nada.
// La posición, las medidas y la forma de los números salen de Farmy, de Jamy Haas (MIT, licencias/farmy.txt)

/** Un trozo de pantalla en BGRA */
export interface Trozo { ancho: number; alto: number; px: Uint8Array }
export interface Marco { x: number; y: number; ancho: number; alto: number }

/** Dónde van los CS: el marcador crece con el alto de la ventana y está pegado a la derecha */
export function sitioCs(v: Marco): Marco {
  const k = v.alto / 1440, r = Math.round;
  return { x: v.x + r(v.ancho - 190 * k), y: v.y + r(4 * k), ancho: r(78 * k), alto: r(30 * k) };
}

interface Caja { x0: number; y0: number; x1: number; y1: number; n: number }
/** Las manchas claras con altura de número, de izquierda a derecha */
function manchas(t: Trozo): Caja[] {
  const { ancho: A, alto: H, px } = t, m = new Uint8Array(A * H), visto = new Uint8Array(A * H), l: Caja[] = [];
  for (let i = 0; i < m.length; i++) m[i] = px[i * 4 + 2] > 150 && px[i * 4 + 1] > 130 ? 1 : 0;
  for (let i = 0; i < m.length; i++) {
    if (!m[i] || visto[i]) continue;
    const c: Caja = { x0: A, y0: H, x1: -1, y1: -1, n: 0 }, cola = [i];
    visto[i] = 1;
    while (cola.length) {
      const p = cola.pop()!, x = p % A, y = (p - x) / A;
      c.n++; c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x); c.y0 = Math.min(c.y0, y); c.y1 = Math.max(c.y1, y);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy, q = ny * A + nx;
        if (nx >= 0 && ny >= 0 && nx < A && ny < H && m[q] && !visto[q]) { visto[q] = 1; cola.push(q); }
      }
    }
    l.push(c);
  }
  // un número partido por el suavizado se vuelve a juntar
  const juntas: Caja[] = [];
  for (const c of l.sort((a, b) => a.x0 - b.x0)) {
    const u = juntas.at(-1);
    if (u && c.x0 <= u.x1 && Math.max(c.y0 - u.y1, u.y0 - c.y1) <= 3) Object.assign(u, { x1: Math.max(u.x1, c.x1), y0: Math.min(u.y0, c.y0), y1: Math.max(u.y1, c.y1), n: u.n + c.n });
    else juntas.push({ ...c });
  }
  // y dos números que se tocan se parten por la columna más vacía: ninguno es tan ancho como alto
  for (let i = 0; i < juntas.length; i++) {
    const c = juntas[i], h = c.y1 - c.y0 + 1, w = c.x1 - c.x0 + 1;
    if (w <= h * .95 || h < H * .25) continue;
    const tinta = (x: number) => { let n = 0; for (let y = c.y0; y <= c.y1; y++) n += m[y * A + x]; return n; };
    let corte = 0, menos = Infinity;
    for (let x = c.x0 + Math.round(h * .35); x <= Math.min(c.x1 - Math.round(h * .2), c.x0 + Math.round(h * .85)); x++) if (tinta(x) < menos) { menos = tinta(x); corte = x; }
    if (!corte || menos > h * .3) continue;
    // cada trozo, ajustado a lo suyo
    const trozo = (x0: number, x1: number): Caja => { const r: Caja = { x0: x1, y0: c.y1, x1: x0, y1: c.y0, n: 0 }; for (let y = c.y0; y <= c.y1; y++) for (let x = x0; x <= x1; x++) if (m[y * A + x]) { r.n++; r.x0 = Math.min(r.x0, x); r.x1 = Math.max(r.x1, x); r.y0 = Math.min(r.y0, y); r.y1 = Math.max(r.y1, y); } return r; };
    juntas.splice(i, 1, trozo(c.x0, corte - (menos ? 0 : 1)), trozo(corte + 1, c.x1)); // el segundo se vuelve a mirar
  }
  const alto = (c: Caja) => c.y1 - c.y0 + 1, tope = Math.max(0, ...juntas.map(alto));
  return juntas.filter(c => alto(c) >= H * .25 && alto(c) >= tope * .6 && c.n >= Math.max(4, alto(c) * .9));
}
/** Lo que se aleja una mancha de cada uno de los diez números */
function parecido(t: Trozo, c: Caja): number[] {
  // con el brillo y no solo blanco o negro: a 1080p un número tiene 12 píxeles de alto y el borde cuenta
  const A = t.ancho, luz = (x: number, y: number) => Math.min(1, Math.max(0, (t.px[(y * A + x) * 4 + 2] - 70) / 130));
  const s = (c.y1 - c.y0 + 1) / FILAS, cx = (c.x0 + c.x1 + 1) / 2, d = new Array(10).fill(0);
  for (let f = 0; f < FILAS; f++) for (let k = 0; k < COLUMNAS; k++) {
    let v = 0;
    for (let i = 0; i < 9; i++) {
      const x = Math.floor(cx + (k - COLUMNAS / 2 + (i % 3 + .5) / 3) * s), y = Math.floor(c.y0 + (f + (Math.floor(i / 3) + .5) / 3) * s);
      if (x >= c.x0 && x <= c.x1 && y >= c.y0 && y <= c.y1) v += luz(x, y);
    }
    for (let n = 0; n < 10; n++) d[n] += Math.abs(v / 9 - Number(CIFRAS[n][f * COLUMNAS + k]) / 9);
  }
  return d.map(x => x / (FILAS * COLUMNAS));
}
const LEJOS = .22, MARGEN = .035;
/** El juego ya dice la decena («api»), así que solo se busca entre los números que encajan con ella. Ante la duda, null */
export function leerCifras(t: Trozo, api: number): number | null {
  const cajas = manchas(t);
  if (!cajas.length || cajas.length > 3) return null;
  const d = cajas.map(c => parecido(t, c));
  const l = Array.from({ length: 13 }, (_, i) => api + i).filter(n => String(n).length === cajas.length)
    .map(n => { const x = [...String(n)].map((c, i) => d[i][Number(c)]); return { n, total: x.reduce((s, y) => s + y, 0), peor: Math.max(...x) }; }).sort((a, b) => a.total - b.total);
  return l[0] && l[0].peor <= LEJOS && (!l[1] || l[1].total - l[0].total >= MARGEN) ? l[0].n : null;
}

/** La ventana del juego tal como la pide la captura de Electron. Solo en Windows */
export function ventanaJuego(): () => { id: string; ancho: number; alto: number } | null {
  if (process.platform !== 'win32') return () => null;
  try {
    const koffi = require('koffi'), u = koffi.load('user32.dll'), r = koffi.struct({ left: 'long', top: 'long', right: 'long', bottom: 'long' });
    const buscar = u.func('intptr __stdcall FindWindowW(str16 c, str16 t)'), dentro = u.func('GetClientRect', 'bool', ['intptr', koffi.out(koffi.pointer(r))]), escondida = u.func('bool __stdcall IsIconic(intptr h)');
    return () => {
      const h = buscar('RiotWindowClass', null), m: any = {};
      return h && !escondida(h) && dentro(h, m) && m.right >= 640 && m.bottom >= 400 ? { id: `window:${h}:0`, ancho: m.right, alto: m.bottom } : null;
    };
  } catch { return () => null; }
}

export interface Lector { (api: number): number | null }
/** Solo en Windows y con el juego delante */
export function lectorCs(): Lector {
  if (process.platform !== 'win32') return () => null;
  try {
    const koffi = require('koffi'), u = koffi.load('user32.dll'), g = koffi.load('gdi32.dll');
    koffi.struct('EloRect', { left: 'long', top: 'long', right: 'long', bottom: 'long' }); koffi.struct('EloPunto', { x: 'long', y: 'long' });
    const buscar = u.func('intptr __stdcall FindWindowW(str16 c, str16 t)'), delante = u.func('intptr __stdcall GetForegroundWindow()'), dentro = u.func('bool __stdcall GetClientRect(intptr h, _Out_ EloRect *r)'), aPantalla = u.func('bool __stdcall ClientToScreen(intptr h, _Inout_ EloPunto *p)');
    const pedir = u.func('intptr __stdcall GetDC(intptr h)'), soltar = u.func('int __stdcall ReleaseDC(intptr h, intptr d)'), crear = g.func('intptr __stdcall CreateCompatibleDC(intptr d)'), mapa = g.func('intptr __stdcall CreateCompatibleBitmap(intptr d, int w, int h)');
    const elegir = g.func('intptr __stdcall SelectObject(intptr d, intptr o)'), borrar = g.func('int __stdcall DeleteObject(intptr o)'), cerrar = g.func('int __stdcall DeleteDC(intptr d)');
    const copiar = g.func('int __stdcall BitBlt(intptr d, int x, int y, int w, int h, intptr s, int sx, int sy, uint32 op)'), sacar = g.func('int __stdcall GetDIBits(intptr d, intptr b, uint32 i, uint32 n, _Out_ uint8_t *px, uint8_t *info, uint32 uso)');
    const copia = (r: Marco): Trozo | null => {
      const p = pedir(0), d = crear(p), b = mapa(p, r.ancho, r.alto);
      try {
        const antes = elegir(d, b); copiar(d, 0, 0, r.ancho, r.alto, p, r.x, r.y, 0x00cc0020); elegir(d, antes);
        const info = Buffer.alloc(44), px = Buffer.alloc(r.ancho * r.alto * 4);
        info.writeUInt32LE(40, 0); info.writeInt32LE(r.ancho, 4); info.writeInt32LE(-r.alto, 8); info.writeUInt16LE(1, 12); info.writeUInt16LE(32, 14);
        return sacar(d, b, 0, r.alto, px, info, 0) ? { ancho: r.ancho, alto: r.alto, px } : null;
      } finally { borrar(b); cerrar(d); soltar(0, p); }
    };
    return api => {
      try {
        const h = buscar('RiotWindowClass', null), r: any = {}, p = { x: 0, y: 0 };
        if (!h || delante() !== h || !dentro(h, r) || !aPantalla(h, p) || r.bottom < 400) return null;
        const t = copia(sitioCs({ ...p, ancho: r.right, alto: r.bottom }));
        return t && leerCifras(t, api);
      } catch { return null; }
    };
  } catch { return () => null; }
}
