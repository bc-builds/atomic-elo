import type { Vivo } from '../src/tipos';
import { mover as colocar, talla } from './capa';

const reloj = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const uno = (n: number) => n.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
(window as any).elo.alVivo((v: Vivo, mover: boolean, _s: boolean, fuera: string[], tamano: number) => {
  const capa = document.getElementById('capa')!;
  capa.classList.toggle('mover', mover);
  // al principio aún no hay oleadas y saldría siempre en rojo
  const color = v.tiempo < 120 || !v.difCs ? '' : v.difCs > 0 ? 'bien' : 'mal';
  const fila = (n: string, x: string, inv = false) => `<div><dt>${n}</dt><dd><span class="${inv ? 'inv' : ''}">${x}</span></dd></div>`;
  const si = (k: string, x: string) => fuera.includes(k) ? '' : x;
  talla(tamano);
  const filas = (v.sube ? si('sube', fila(v.sube.ya ? 'Sube ya' : 'Al subir de nivel', v.sube.tecla, v.sube.ya)) : '') + si('oro', fila('Oro sin gastar', v.oro.toLocaleString('es-ES'), v.oroAlto))
    + si('vision', fila('Visión', v.visionParada ? `${v.vision}, igual ${v.visionParada} min` : String(v.vision), v.visionParada != null))
    + (v.rival ? si('rival', fila(v.rival.nombre, `niv. ${v.rival.nivel}, ${v.rival.cs}-${v.rival.cs + 9} CS`)) + si('ventaja', fila('Ventaja en objetos', `${v.rival.objetos > 0 ? '+' : ''}${v.rival.objetos.toLocaleString('es-ES')} oro`)) : '')
    + si('objetivos', v.objetivos.map(o => fila(o.nombre, o.en ? reloj(o.en) : 'en el mapa')).join(''));
  capa.innerHTML = `${si('cs', `<div class="cs"><b class="${color}">${uno(v.csMin)}</b><span>CS/min, meta ${uno(v.metaCs)}<br>${v.aprox ? '≈' : ''}${v.cs} CS${v.difCs ? `, <span class="dif ${color}">${v.difCs > 0 ? '+' : ''}${v.difCs}</span>` : ''}</span></div>`)}${filas ? `<dl>${filas}</dl>` : ''}
    ${mover ? colocar : si('pie', `<p>${v.recuerda ? `<b>${v.recuerda}</b>` : 'Tab y arrastra para moverlo'}</p>`)}`;
});
(window as any).elo.alTab((tab: boolean) => document.getElementById('capa')!.classList.toggle('tab', tab));
