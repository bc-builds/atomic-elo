import type { Compra } from '../src/tipos';
import { esc } from './graficas';

const num = (n: number) => Math.floor(n).toLocaleString('es-ES', { useGrouping: 'always' } as any);
const elo = (window as any).elo, capa = document.getElementById('capa')!;
let antes = '';
elo.alVivo((c: Compra, mover: boolean) => {
  capa.classList.toggle('mover', mover);
  const icono = (id: number) => `<i>${esc((id === c.id ? c.nombre : '').slice(0, 2))}<img src="champ://o${id}/" alt=""></i>`;
  const entero = !c.falta, html = `<div class="meta">${icono(c.id)}<div><span>Siguiente</span><b>${esc(c.nombre)}</b></div></div>
    <div class="falta"><b class="${entero ? 'inv' : ''}">${entero ? 'Ya te llega' : `Faltan ${num(c.falta)}`}</b><span>${num(c.oro)} de ${num(c.coste)}</span></div>
    <div class="barra"><i style="width:${Math.min(100, c.coste ? c.oro / c.coste * 100 : 100)}%"></i></div>
    <h2>${c.comprar.length ? 'Compra ya' : c.lleno ? 'Inventario lleno: vende algo' : 'Aún no te llega para nada'}</h2>
    <ul>${c.comprar.slice(0, 3).map(x => `<li><span>${esc(x.nombre)}</span><b>${num(x.precio)}</b></li>`).join('')}${c.comprar.length > 3 ? `<li><span>y ${c.comprar.length - 3} más</span></li>` : ''}</ul>
    <p>${mover ? 'Arrástrame. Ctrl+Shift+M para fijar' : c.luego ? `Luego: ${esc(c.luego)}` : 'El último de tu build'}</p>`;
  if (html === antes) return; // sin parpadeo de iconos
  capa.innerHTML = antes = html;
  capa.querySelectorAll('img').forEach(i => { i.onerror = () => i.remove(); });
});
elo.alTab((tab: boolean) => capa.classList.toggle('tab', tab));
