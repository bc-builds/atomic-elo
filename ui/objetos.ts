import type { Compra } from '../src/tipos';
import { esc } from './graficas';

const num = (n: number) => Math.floor(n).toLocaleString('es-ES', { useGrouping: 'always' } as any);
const elo = (window as any).elo, capa = document.getElementById('capa')!;
let antes = '';
elo.alVivo((c: Compra, mover: boolean) => {
  capa.classList.toggle('mover', mover);
  const icono = (id: number) => `<i>${esc((id === c.id ? c.nombre : '').slice(0, 2))}<img src="champ://o${id}/" alt=""></i>`;
  const html = `<div class="meta">${icono(c.id)}<div><span>Vas a por</span><b>${esc(c.nombre)}</b></div></div>
    <h2>${c.comprar.length ? 'Te da para' : c.lleno ? 'Inventario lleno: vende algo' : 'Aún no te da para nada'}</h2>
    ${c.comprar.length ? `<div class="ya"><b class="inv">${c.comprar.map(x => esc(x.nombre)).join(' + ')}</b></div>` : ''}
    ${c.pasos.length ? `<h2>Te faltan</h2><ul>${c.pasos.slice(0, c.comprar.length > 1 ? 3 : 4).map((x, i) => `<li><b>${num(Math.ceil(x.falta))}</b><span>${i || c.comprar.length ? '+ ' : ''}${esc(x.nombre)}</span></li>`).join('')}</ul>` : ''}
    <p>${mover ? 'Arrástrame. Ctrl+Shift+M para fijar' : `Tienes ${num(c.oro)} de oro`}</p>`;
  if (html === antes) return; // sin parpadeo de iconos
  capa.innerHTML = antes = html;
  capa.querySelectorAll('img').forEach(i => { i.onerror = () => i.remove(); });
});
elo.alTab((tab: boolean) => capa.classList.toggle('tab', tab));
