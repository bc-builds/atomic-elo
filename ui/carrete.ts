import type { Clip } from '../src/tipos';

/** Una muerte con vídeo: de qué partida, en qué archivo y qué se puede sacar de ella */
export interface Toma { clave: string; t: number; clip: Clip; cab: string; texto: string; consejo: string; causa: string }
const ANTES = 15, DESPUES = 8;
const reloj = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const nuevo = <K extends keyof HTMLElementTagNameMap>(t: K, clase = '', texto = '') => { const x = document.createElement(t); x.className = clase; x.textContent = texto; return x; };

/** Tus muertes una detrás de otra, aunque sean de partidas distintas. Como el visor, es siempre el mismo elemento */
export class Carrete {
  readonly el = nuevo('div', 'visor');
  private v = nuevo('video'); private cab = nuevo('b'); private dice = nuevo('p', 'dice'); private hora = nuevo('span', 'reloj');
  private l: Toma[] = []; private i = 0; private quien = '';
  /** cuando cambia la que se ve, para marcarla en la lista */ alCambiar: (i: number) => void = () => {};
  private b = { play: this.boton('Reproducir', () => this.play()), previo: this.boton('← Anterior', () => this.ver(this.i - 1)), otro: this.boton('Siguiente →', () => this.ver(this.i + 1)), otra: this.boton('Repetir', () => this.ver(this.i)), lento: this.boton('x1', () => { this.v.playbackRate = this.v.playbackRate === 1 ? .5 : 1; }) };
  constructor() {
    this.v.playsInline = true; this.v.disablePictureInPicture = true; this.v.preload = 'metadata';
    this.dice.setAttribute('role', 'status');
    const mandos = nuevo('div', 'mandos'); mandos.append(...Object.values(this.b), this.hora);
    this.el.append(this.v, mandos, this.dice);
    this.v.onclick = () => this.play();
    this.v.onplay = this.v.onpause = this.v.onemptied = () => { this.b.play.textContent = this.v.paused ? 'Reproducir' : 'Pausa'; };
    this.v.onratechange = () => { this.b.lento.textContent = this.v.playbackRate === 1 ? 'x1' : 'x0,5'; };
    this.v.ontimeupdate = () => this.avanza();
    this.v.onended = () => this.sigue();
    this.v.onerror = () => { if (this.v.getAttribute('src')) this.dice.textContent = 'No se puede abrir este vídeo. Puede que lo hayas movido o borrado.'; };
    document.addEventListener('keydown', e => {
      const t = e.target as HTMLElement;
      if (!this.el.isConnected || e.ctrlKey || e.altKey || e.metaKey || t.matches?.('input, textarea, select') || e.key === ' ' && t.closest?.('button, summary')) return;
      const f = ({ ' ': () => this.play(), n: () => this.ver(this.i + 1), p: () => this.ver(this.i - 1) } as Record<string, () => void>)[e.key];
      if (f) { e.preventDefault(); f(); }
    });
  }
  private boton(t: string, f: () => void) { const b = nuevo('button', 'accion', t); b.type = 'button'; b.onclick = f; return b; }
  get actual() { return this.i; }
  poner(hueco: Element | null, l: Toma[]) {
    if (!hueco || !l.length) { this.v.pause(); this.el.remove(); return; }
    const quien = l.map(x => `${x.clave}:${x.t}:${x.clip.archivo}`).join();
    this.l = l;
    hueco.replaceWith(this.el);
    if (quien !== this.quien) { this.quien = quien; this.cargar(0); }
  }
  soltar() { this.quien = ''; this.v.pause(); this.v.removeAttribute('src'); this.v.load(); }
  private cargar(i: number) {
    const x = this.l[i], ritmo = this.v.playbackRate;
    this.i = i;
    // el «#t=» deja el vídeo en su sitio desde el principio
    this.v.src = `vod://v/${x.clip.archivo}#t=${Math.max(0, x.t - ANTES - x.clip.de).toFixed(2)}`; this.v.playbackRate = ritmo;
    this.cab.textContent = `${x.cab}, ${reloj(x.t)}. `;
    this.dice.replaceChildren(this.cab, `${x.texto}${x.consejo ? ` ${x.consejo}` : ''}`);
    this.b.previo.disabled = i === 0; this.b.otro.disabled = i === this.l.length - 1;
    this.avanza();
    this.alCambiar(i);
  }
  ver(i: number) { if (this.l[i]) { this.cargar(i); void this.v.play(); } }
  private sigue() { if (this.l[this.i + 1]) this.ver(this.i + 1); else this.v.pause(); }
  private play() { if (this.v.paused) { if (this.v.currentTime + (this.l[this.i]?.clip.de ?? 0) >= (this.l[this.i]?.t ?? 0) + DESPUES) this.ver(this.i); else void this.v.play(); } else this.v.pause(); }
  private avanza() {
    const x = this.l[this.i];
    if (!x) return;
    this.hora.textContent = `${this.i + 1} de ${this.l.length}`;
    if (!this.v.paused && !this.v.seeking && this.v.readyState && x.clip.de + this.v.currentTime >= x.t + DESPUES) this.sigue();
  }
}
