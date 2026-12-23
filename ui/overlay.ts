import type { Vivo } from '../src/tipos';

const reloj = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const uno = (n: number) => n.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
(window as any).elo.alVivo((v: Vivo, mover: boolean) => {
  const capa = document.getElementById('capa')!;
  capa.classList.toggle('mover', mover);
  const fila = (n: string, x: string, inv = false) => `<dt>${n}</dt><dd><span class="${inv ? 'inv' : ''}">${x}</span></dd>`;
  capa.innerHTML = `<div class="cs"><b>${uno(v.csMin)}</b><span>CS/min, meta ${uno(v.metaCs)}<br><span class="${v.difCs < 0 ? 'inv' : ''}">${v.difCs > 0 ? '+' : ''}${v.difCs} CS</span></span></div>
    <dl>${fila('Oro sin gastar', v.oro.toLocaleString('es-ES'), v.oroAlto)}
    ${fila('Visión', v.visionParada ? `${v.vision}, igual ${v.visionParada} min` : String(v.vision), v.visionParada != null)}
    ${v.objetivos.map(o => fila(o.nombre, o.en ? reloj(o.en) : 'en el mapa')).join('')}</dl>
    <p>${mover ? 'Arrástrame. Ctrl+Shift+M para fijar' : 'Tab y arrastra para moverlo'}</p>`;
});
(window as any).elo.alTab((tab: boolean) => document.getElementById('capa')!.classList.toggle('tab', tab));
