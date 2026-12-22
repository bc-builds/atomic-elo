// Dos colores y nada más: lo que distingue es relleno o hueco, y línea continua o de trazos
export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export interface Punto { y: number; globo: string; hueco?: boolean; eje?: string }
export interface Linea { puntos: Punto[]; fmt: (n: number) => string; ref?: { y: number; nombre: string }; cero?: boolean; bolas?: boolean; paso?: number; margen?: number }

function marcas(min: number, max: number, minimo = 0) {
  const bruto = (max - min || 1) / 4, base = 10 ** Math.floor(Math.log10(bruto));
  const paso = Math.max(minimo, [1, 2, 5, 10].map(x => x * base).find(x => x >= bruto)!);
  const r: number[] = [];
  for (let v = Math.floor(min / paso) * paso; ; v += paso) { r.push(Number(v.toFixed(6))); if (v >= max) return r; }
}

export function linea(el: HTMLElement, g: Linea) {
  const W = el.clientWidth, H = 230, iz = g.margen ?? 64, de = g.ref ? 92 : 14, ar = 24, ab = 26;
  const ys = g.puntos.map(p => p.y).concat(g.ref ? [g.ref.y] : [], g.cero ? [0] : []);
  const tics = marcas(Math.min(...ys), Math.max(...ys), g.paso), lo = tics[0], hi = tics.at(-1)!;
  const n = g.puntos.length, x = (i: number) => n < 2 ? (iz + W - de) / 2 : iz + 8 + i * (W - iz - de - 16) / (n - 1);
  const y = (v: number) => ar + (hi - v) / (hi - lo || 1) * (H - ar - ab);
  const ancho = n < 2 ? W - iz - de : (W - iz - de - 16) / (n - 1);
  let ultimaEtq = -99;
  el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="${esc(el.dataset.titulo)}">
    ${tics.map(t => `<line class="${g.cero && t === 0 ? 'base' : 'reja'}" x1="${iz}" x2="${W - de}" y1="${y(t)}" y2="${y(t)}"/><text x="${iz - 10}" y="${y(t) + 4}" text-anchor="end">${esc(g.fmt(t))}</text>`).join('')}
    ${g.ref ? `<line class="ref" x1="${iz}" x2="${W - de}" y1="${y(g.ref.y)}" y2="${y(g.ref.y)}"/><text class="fondo" x="${W - de + 8}" y="${y(g.ref.y) + 4}">${esc(g.ref.nombre)}</text>` : ''}
    <polyline class="trazo" points="${g.puntos.map((p, i) => `${x(i)},${y(p.y)}`).join(' ')}"/>
    ${g.puntos.map((p, i) => {
      const etq = p.eje && x(i) - ultimaEtq > 74 && x(i) < W - 30 ? (ultimaEtq = x(i), `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${esc(p.eje)}</text>`) : '';
      return `<g class="punto" data-globo="${esc(p.globo)}"><rect class="zona" x="${x(i) - ancho / 2}" y="${ar}" width="${ancho}" height="${H - ar - ab}"/><line class="guia" x1="${x(i)}" x2="${x(i)}" y1="${ar}" y2="${H - ab}"/>
        <rect class="cuadro ${p.hueco ? 'hueco' : ''} ${g.bolas ? '' : 'solo'}" x="${x(i) - 4}" y="${y(p.y) - 4}" width="8" height="8"/></g>${etq}`;
    }).join('')}</svg>`;
}

export interface Columna { nombre: string; v: number | null; pie: string }
export function columnas(el: HTMLElement, c: Columna[], ref: { y: number; nombre: string }) {
  const W = el.clientWidth, H = 230, iz = 50, ar = 24, ab = 42, hueco = (W - iz - 10) / c.length;
  const y = (v: number) => ar + (100 - v) / 100 * (H - ar - ab);
  el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="${esc(el.dataset.titulo)}">
    ${[0, 50, 100].map(t => `<line class="${t ? 'reja' : 'base'}" x1="${iz}" x2="${W - 10}" y1="${y(t)}" y2="${y(t)}"/><text x="${iz - 8}" y="${y(t) + 4}" text-anchor="end">${t}%</text>`).join('')}
    <line class="ref" x1="${iz}" x2="${W - 10}" y1="${y(ref.y)}" y2="${y(ref.y)}"/>
    ${c.map((b, i) => {
      const cx = iz + hueco * (i + .5);
      return `<g class="punto" data-globo="${esc(`${b.nombre} partida: ${b.v == null ? 'sin datos' : Math.round(b.v) + '% ganadas'}, ${b.pie}`)}"><rect class="zona" x="${cx - hueco / 2}" y="${ar}" width="${hueco}" height="${H - ar - ab}"/>
      ${b.v == null ? '' : `<path class="barra" d="M${cx - 12} ${y(0)}V${y(b.v)}h24V${y(0)}z"/><text class="valor" x="${cx}" y="${y(b.v) - 7}" text-anchor="middle">${Math.round(b.v)}%</text>`}</g>
      <text x="${cx}" y="${H - 24}" text-anchor="middle">${esc(b.nombre)}</text><text x="${cx}" y="${H - 7}" text-anchor="middle">${esc(b.pie)}</text>`;
    }).join('')}</svg>`;
}
