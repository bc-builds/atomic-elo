import type { Compra } from '../src/tipos';
import { mover as colocar, talla } from './capa';
import { esc } from './graficas';

const num = (n: number) => Math.floor(n).toLocaleString('es-ES', { useGrouping: 'always' } as any);
const elo = (window as any).elo, capa = document.getElementById('capa')!;
type Pieza = { id: number; nombre: string };
/** El icono, en la trama de puntos de la app, se enciende de abajo arriba según el oro que llevas para él: encendido entero, te lo puedes llevar */
const icono = (x: Pieza, lleno: number, veces = 1) => `<i class="objeto ${lleno >= 1 ? 'listo' : ''}" style="--p:${Math.round(Math.min(1, Math.max(0, lleno)) * 100)}%">${esc(x.nombre.slice(0, 2))}<span class="trama"><img src="champ://o${x.id}/" alt="${esc(x.nombre)}"><img class="luz" src="champ://o${x.id}/" alt=""></span>${veces > 1 ? `<b>x${veces}</b>` : ''}</i>`;

export function pintar(c: Compra, mover: boolean, fuera: string[] = []): string {
  const juntos = new Map<number, Pieza & { precio: number; n: number }>();
  for (const x of c.comprar) { const y = juntos.get(x.id); if (y) { y.n++; y.precio += x.precio; } else juntos.set(x.id, { ...x, n: 1 }); }
  const ya = [...juntos.values()], pct = (n: number) => `${Math.max(0, Math.min(100, n / Math.max(1, c.precio) * 100))}%`, sig = c.pasos[0];
  const pagado = c.precio - c.coste, gasto = ya.reduce((s, x) => s + x.precio, 0);
  const grande = (x: Pieza, lleno: number, texto: string, n = 1) => `<div class="uno">${icono(x, lleno, n)}<div><b>${esc(x.nombre)}</b><span>${texto}</span></div></div>`;
  const medio = ya.length === 1 ? grande(ya[0], 1, `${num(ya[0].precio)} de oro`, ya[0].n)
    : ya.length ? `<ul class="fila">${ya.slice(0, fuera.includes('luego') ? 4 : 8).map(x => `<li>${icono(x, 1, x.n)}<b>${num(x.precio)}</b><span>${esc(x.nombre)}</span></li>`).join('')}</ul>`
    : c.lleno ? '<p class="uno">Inventario lleno: vende algo.</p>'
    : sig ? grande(sig, 1 - sig.falta / Math.max(1, sig.precio), `Te faltan ${num(Math.ceil(sig.falta))}`) : `<p class="uno">Te faltan ${num(Math.ceil(c.falta))}.</p>`;
  const p = !fuera.includes('consejo') && c.consejo;
  const luego = p || fuera.includes('luego') || ya.length > 4 ? [] : ya.length || c.lleno ? c.pasos : c.pasos.slice(1); // con dos filas de compras no cabe más
  return `${fuera.includes('meta') ? '' : `<div class="meta">${icono(c, (pagado + Math.min(c.coste, c.oro)) / Math.max(1, c.precio))}<div><b>${esc(c.nombre)}</b>
    <div class="barra"><i style="width:${pct(pagado)}"></i><i class="oro" style="width:${pct(Math.min(c.coste, c.oro))}"></i></div><span>${c.falta ? `Faltan ${num(Math.ceil(c.falta))}` : 'Te llega entero'}</span>${c.otras?.length ? `<span class="otras">O ${c.otras.map(x => esc(x.nombre)).join(', o ')}</span>` : ''}</div></div>`}
    <h2><span class="${ya.length ? 'inv' : ''}">${ya.length ? `Compra ya${ya.length > 1 ? `: ${num(gasto)}` : ''}` : c.lleno ? 'Sin hueco' : 'Aún no'}</span><span>Oro <b>${num(c.oro)}</b></span></h2>${medio}
    ${luego.length ? '<h2>Después te falta</h2>' : ''}
    ${luego.length ? `<ul class="fila luego">${luego.slice(0, 4).map(x => `<li>${icono(x, 1 - x.falta / Math.max(1, x.precio))}<b>${num(Math.ceil(x.falta))}</b><span>${esc(x.nombre)}</span></li>`).join('')}</ul>` : ''}${p ? `<div class="consejo" data-consejo><h2><span class="inv">Cambia</span><span>Tab y clic</span></h2><div class="uno">${icono(p.de, 0)}<b>&gt;</b>${icono(p.a, 1)}<div><b>${esc(p.a.nombre)}</b><span>en vez de ${esc(p.de.nombre)}</span></div></div><p>${esc(p.porque)}</p></div>` : ''}${mover ? colocar : ''}`;
}

let antes = '';
elo.alVivo((c: Compra, mover: boolean, sinFiltro: boolean, fuera: string[], tamano: number) => {
  talla(tamano);
  document.body.classList.toggle('sinfiltro', sinFiltro);
  capa.classList.toggle('mover', mover);
  const html = pintar(c, mover, fuera);
  if (html === antes) return;
  antes = html;
  // los iconos que ya estaban se reaprovechan, para que no parpadeen al subir el oro
  const viejos = [...capa.querySelectorAll<HTMLImageElement>('img')];
  capa.innerHTML = html;
  capa.querySelectorAll<HTMLImageElement>('img').forEach(i => {
    const k = viejos.findIndex(v => v.getAttribute('src') === i.getAttribute('src') && v.className === i.className);
    if (k >= 0) { const [v] = viejos.splice(k, 1); v.alt = i.alt; i.replaceWith(v); } else i.onerror = () => i.closest('.trama')?.remove();
  });
});
// con Tab apretado un clic lo acepta; si lo que haces es arrastrar el overlay, no
let baja = [0, 0];
capa.addEventListener('mousedown', ev => { baja = [ev.screenX, ev.screenY]; });
capa.addEventListener('click', ev => {
  if ((ev.target as Element).closest('[data-consejo]') && !capa.classList.contains('mover') && Math.abs(ev.screenX - baja[0]) + Math.abs(ev.screenY - baja[1]) < 6) void elo.accion('aceptaConsejo');
});
elo.alTab((tab: boolean) => capa.classList.toggle('tab', tab));
