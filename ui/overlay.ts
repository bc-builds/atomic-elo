import type { Vivo } from '../src/tipos';

const reloj = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const uno = (n: number) => n.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
(window as any).elo.alVivo((v: Vivo, mover: boolean) => {
  const capa = document.getElementById('capa')!;
  capa.classList.toggle('mover', mover);
  // al principio aún no hay oleadas y saldría siempre en rojo
  const color = v.tiempo < 120 || !v.difCs ? '' : v.difCs > 0 ? 'bien' : 'mal';
  const fila = (n: string, x: string, inv = false) => `<div><dt>${n}</dt><dd><span class="${inv ? 'inv' : ''}">${x}</span></dd></div>`;
  capa.innerHTML = `<div class="cs"><b class="${color}">${uno(v.csMin)}</b><span>CS/min, meta ${uno(v.metaCs)}<br>${v.aprox ? '≈' : ''}${v.cs} CS${v.difCs ? `, <span class="dif ${color}">${v.difCs > 0 ? '+' : ''}${v.difCs}</span>` : ''}</span></div>
    <dl>${fila('Oro sin gastar', v.oro.toLocaleString('es-ES'), v.oroAlto)}
    ${fila('Visión', v.visionParada ? `${v.vision}, igual ${v.visionParada} min` : String(v.vision), v.visionParada != null)}
    ${v.rival ? fila(v.rival.nombre, `niv. ${v.rival.nivel}, ${v.rival.cs}-${v.rival.cs + 9} CS`) + fila('Ventaja en objetos', `${v.rival.objetos > 0 ? '+' : ''}${v.rival.objetos.toLocaleString('es-ES')} oro`) : ''}
    ${v.objetivos.map(o => fila(o.nombre, o.en ? reloj(o.en) : 'en el mapa')).join('')}</dl>
    <p>${v.recuerda && !mover ? `<b>${v.recuerda}</b>` : mover ? 'Arrástrame. Ctrl+Shift+M para fijar' : 'Tab y arrastra para moverlo'}</p>`;
});
(window as any).elo.alTab((tab: boolean) => document.getElementById('capa')!.classList.toggle('tab', tab));
