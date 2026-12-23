import type { Aviso } from '../src/tipos';
import { esc } from './graficas';

const capa = document.getElementById('capa')!;
(window as any).elo.alVivo((a: Aviso, mover: boolean) => {
  capa.classList.toggle('mover', mover);
  const parte = (t: string, x: string) => x ? `<h2>${t}</h2>${x}` : '';
  capa.innerHTML = `<h1>${esc(a.titulo)}</h1>
    ${a.objetivo ? parte('Tu objetivo', `<div><b class="inv">${esc(a.objetivo.nombre)}</b> ${esc(a.objetivo.regla)}</div>`) : ''}
    ${parte('Ojo con esto', a.peligro && `<div>${esc(a.peligro)}</div>`)}
    ${parte('Con tu support', a.con ? `<div>${esc(a.con)}</div>` : '')}
    ${parte('Lo que apuntaste', a.nota && `<div class="cita">${esc(a.nota)}</div>`)}
    <p>${mover ? 'Arrástrame. Ctrl+Shift+M para fijar' : esc(a.ultima)}</p>`;
});
(window as any).elo.alTab((tab: boolean) => capa.classList.toggle('tab', tab));
