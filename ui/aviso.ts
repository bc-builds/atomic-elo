import type { Aviso } from '../src/tipos';
import { mover as colocar, talla } from './capa';
import { esc } from './graficas';

const capa = document.getElementById('capa')!;
(window as any).elo.alVivo((a: Aviso, mover: boolean, _s: boolean, fuera: string[], tamano: number) => {
  const no = (k: string) => fuera.includes(k);
  talla(tamano);
  capa.classList.toggle('mover', mover);
  const parte = (t: string, x: string) => x ? `<h2>${t}</h2>${x}` : '';
  capa.innerHTML = `<h1>${esc(a.titulo)}</h1>
    ${a.rival && !no('rival') ? parte(a.rival.rango ? `Tu rival: ${esc(a.rival.rango)}` : 'Tu rival', `<div>${esc(a.rival.texto) || 'Sin partidas recientes.'}</div>`) : ''}
    ${a.objetivo && !no('objetivo') ? parte('Tu objetivo', `<div><b class="inv">${esc(a.objetivo.nombre)}</b> ${esc(a.objetivo.regla)}</div>`) : ''}
    ${parte('Ojo con esto', no('peligro') ? '' : a.peligro && `<div>${esc(a.peligro)}</div>`)}
    ${parte('Con tu support', a.con && !no('con') ? `<div>${esc(a.con)}</div>` : '')}
    ${parte('Lo que apuntaste', no('nota') ? '' : a.nota && `<div class="cita">${esc(a.nota)}</div>`)}
    ${a.todos && !no('todos') ? parte('Los diez', `<ul class="diez">${a.todos.flat().map(x => `<li><b class="${x.yo ? 'inv' : ''}">${esc(x.nombre)}</b><span>${esc(x.texto)}</span></li>`).join('')}</ul>`) : ''}
    ${mover ? colocar : `<p>${esc(a.ultima)}</p>`}`;
});
(window as any).elo.alTab((tab: boolean) => capa.classList.toggle('tab', tab));
