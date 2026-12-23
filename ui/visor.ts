import { TEMAS } from '../src/semana';
import type { Clip } from '../src/tipos';

export interface Momento { t: number; que: 'mal' | 'bien' | 'muerte' | 'nota'; texto: string; consejo?: string; /** lo que influye en la partida */ peso?: number }
const ANTES = 15, DESPUES = 8, RITMOS = [1, 1.5, 2, .5];
const reloj = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
const nuevo = <K extends keyof HTMLElementTagNameMap>(t: K, clase = '', texto = '') => { const x = document.createElement(t); x.className = clase; x.textContent = texto; return x; };

/** Los ratos que se ven en «Lo importante», sin repetir lo que se pisa */
export function ratos(l: Momento[]): { de: number; a: number }[] {
  const r: { de: number; a: number }[] = [];
  for (const m of [...l].sort((a, b) => a.t - b.t)) {
    const x = { de: m.t - ANTES, a: m.t + DESPUES }, u = r.at(-1);
    if (u && x.de <= u.a) u.a = Math.max(u.a, x.a); else r.push(x);
  }
  return r;
}

/** Los tres peores, en orden y sin que se pisen. Si el repaso trae menos, se completa con muertes */
export function peores(l: Momento[], hay: (t: number) => boolean): Momento[] {
  const r: Momento[] = [];
  for (const m of l.filter(m => (m.que === 'mal' || m.que === 'muerte') && hay(m.t)).sort((a, b) => (b.peso ?? 0) - (a.peso ?? 0)))
    if (r.length < 3 && !r.some(x => Math.abs(x.t - m.t) < ANTES + DESPUES)) r.push(m);
  return r.sort((a, b) => a.t - b.t);
}

/** El reproductor. Siempre es el mismo elemento: al repintar la pantalla se vuelve a colocar sin cortar el vídeo. Va con el minuto de la partida, no con el del archivo */
export class Visor {
  readonly el = nuevo('div', 'visor');
  /** guarda una nota tuya; devuelve si ha ido bien */
  apuntar: (x: { clave: string; t: number; texto: string; tema: string }) => Promise<boolean> = async () => false;
  clave = '';
  private v = nuevo('video'); private tira = nuevo('div', 'tira'); private barra = nuevo('i'); private marcas = nuevo('div', 'marcas'); private hora = nuevo('span', 'reloj'); private dice = nuevo('p', 'dice');
  private b = { play: this.boton('Reproducir', () => this.play()), atras: this.boton('-10 s', () => this.mover(-10)), alante: this.boton('+10 s', () => this.mover(10)), previo: this.boton('← Momento', () => this.saltar(-1)), otro: this.boton('Momento →', () => this.saltar(1)),
    tres: this.boton('Repaso exprés', () => this.tres.length ? this.dejar() : this.expres()), apunta: this.boton('Apuntar', () => this.abrirNota()), solo: this.boton('Lo importante', () => this.importante()), ritmo: this.boton('x1', () => this.ritmo()), grande: this.boton('Pantalla completa', () => this.grande()) };
  private nota = nuevo('form', 'nota'); private texto = nuevo('input'); private tema = nuevo('select'); private enNota = 0;
  private clips: Clip[] = []; private i = 0; private momentos: Momento[] = []; private soloEso = false; /** los del repaso exprés, mientras se ve */ private tres: Momento[] = []; private fin = ''; private vel = 0; private destino: number | null = null;

  constructor() {
    this.v.preload = 'metadata'; this.v.playsInline = true; this.v.disablePictureInPicture = true;
    this.tira.append(this.barra); this.tira.tabIndex = 0; this.tira.setAttribute('role', 'slider'); this.tira.setAttribute('aria-label', 'Minuto de la partida');
    const mandos = nuevo('div', 'mandos'), b = this.b;
    mandos.append(b.play, b.atras, b.alante, b.previo, b.otro, b.tres, b.apunta, b.solo, b.ritmo, b.grande, this.hora);
    this.dice.setAttribute('role', 'status');
    const guardar = nuevo('button', 'accion', 'Guardar'), fuera = this.boton('Cancelar', () => this.cerrarNota());
    this.texto.type = 'text'; this.texto.maxLength = 500; this.texto.autocomplete = 'off'; this.texto.setAttribute('aria-label', 'Tu nota'); this.tema.setAttribute('aria-label', 'Tema');
    this.tema.append(...['', ...TEMAS].map(t => { const o = nuevo('option', '', t || 'Sin tema'); o.value = t; return o; }));
    this.nota.hidden = true; this.nota.append(this.texto, this.tema, guardar, fuera);
    this.nota.onsubmit = async e => { e.preventDefault(); if (await this.apuntar({ clave: this.clave, t: this.enNota, texto: this.texto.value, tema: this.tema.value })) this.cerrarNota(); };
    this.nota.onkeydown = e => { if (e.key === 'Escape') { e.preventDefault(); this.cerrarNota(); } };
    this.el.append(this.v, this.marcas, this.tira, mandos, this.nota, this.dice);
    this.v.onclick = () => this.play();
    this.v.ondblclick = () => this.grande();
    this.v.onplay = this.v.onpause = () => { if (!this.v.paused) this.fin = ''; b.play.textContent = this.v.paused ? 'Reproducir' : 'Pausa'; };
    this.v.ontimeupdate = () => this.avanza();
    this.v.onloadedmetadata = () => { this.v.playbackRate = RITMOS[this.vel]; if (this.destino != null) { this.v.currentTime = this.destino; this.destino = null; } };
    this.v.onended = () => { if (this.clips[this.i + 1]) { this.cargar(this.i + 1, 0); void this.v.play(); } };
    this.v.onerror = () => { if (this.v.getAttribute('src')) this.dice.textContent = 'No se puede abrir el vídeo. Puede que lo hayas movido o borrado.'; };
    const ir = (e: PointerEvent) => { const r = this.tira.getBoundingClientRect(); this.ir(this.de + Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * (this.a - this.de)); };
    this.tira.onpointerdown = e => { this.dejar(); this.tira.setPointerCapture(e.pointerId); ir(e); };
    this.tira.onpointermove = e => { if (this.tira.hasPointerCapture(e.pointerId)) ir(e); };
    document.addEventListener('keydown', e => this.tecla(e));
    document.addEventListener('fullscreenchange', () => { b.grande.textContent = document.fullscreenElement ? 'Salir' : 'Pantalla completa'; });
  }
  private boton(t: string, f: () => void) { const b = nuevo('button', 'accion', t); b.type = 'button'; b.onclick = f; return b; }
  private get de() { return this.clips[0]?.de ?? 0; }
  private get a() { const c = this.clips.at(-1); return c ? c.de + c.dur : 1; }
  get minuto() { return (this.clips[this.i]?.de ?? 0) + (this.destino ?? this.v.currentTime); }

  /** Lo coloca en su hueco, o lo quita si no hay */
  poner(hueco: Element | null, x: { clave: string; clips: Clip[]; momentos: Momento[] } | null) {
    if (!hueco || !x) { this.v.pause(); this.el.remove(); return; }
    if (x.clave !== this.clave || x.clips.length !== this.clips.length) {
      this.clave = x.clave; this.clips = x.clips; this.soloEso = false; this.tres = []; this.fin = ''; this.dice.textContent = ''; this.cerrarNota();
      this.cargar(0, 0);
    }
    this.marcar(x.momentos);
    hueco.replaceWith(this.el);
    this.avanza();
  }
  marcar(l: Momento[]) {
    this.momentos = [...l].sort((a, b) => a.t - b.t);
    this.marcas.replaceChildren(...this.momentos.filter(m => m.t >= this.de && m.t <= this.a).map(m => {
      const b = nuevo('button', m.que); b.type = 'button'; b.style.left = (m.t - this.de) / (this.a - this.de) * 100 + '%';
      b.dataset.globo = `${reloj(m.t)} ${m.texto}`; b.setAttribute('aria-label', b.dataset.globo); b.onclick = () => { this.dejar(); this.ver(m.t); };
      return b;
    }));
    for (const b of [this.b.previo, this.b.otro, this.b.solo]) b.disabled = !this.momentos.length;
    this.b.tres.disabled = !this.peores().length;
  }
  tiene(t: number) { return this.clips.some(c => t >= c.de - ANTES && t <= c.de + c.dur); }
  /** Unos segundos antes, para ver cómo se llega */
  ver(t: number) { this.ir(t - ANTES); void this.v.play(); }
  private peores() { return peores(this.momentos, t => this.clips.some(c => t >= c.de && t <= c.de + c.dur)); }
  /** Los tres peores momentos seguidos. Al acabar deja escrito qué hacer con el que más pesó */
  expres() {
    this.tres = this.peores();
    if (!this.tres.length) return;
    this.soloEso = false; this.ver(this.tres[0].t);
  }
  private dejar() { this.tres = []; this.pinta(); }
  private pinta() { this.b.solo.setAttribute('aria-pressed', String(this.soloEso)); this.b.tres.setAttribute('aria-pressed', String(this.tres.length > 0)); }
  soltar(clave: string) { if (this.clave === clave) { this.clave = ''; this.clips = []; this.v.removeAttribute('src'); this.v.load(); } }

  private abrirNota() {
    if (!this.clips.length) return;
    this.v.pause(); this.enNota = Math.max(0, this.minuto);
    this.texto.placeholder = `Qué ves en el ${reloj(this.enNota)}`; this.nota.hidden = false; this.texto.focus();
  }
  private cerrarNota() { this.nota.hidden = true; this.texto.value = ''; this.tema.value = ''; }

  private cargar(i: number, en: number) {
    this.i = i; this.destino = en;
    this.v.src = `vod://v/${this.clips[i].archivo}`;
  }
  private ir(t: number) {
    const x = Math.min(this.a - .1, Math.max(this.de, t)), k = this.clips.findIndex(c => x <= c.de + c.dur), i = k < 0 ? this.clips.length - 1 : k, en = Math.max(0, x - this.clips[i].de);
    const sonaba = !this.v.paused;
    if (i !== this.i) { this.cargar(i, en); if (sonaba) void this.v.play(); } else if (this.v.readyState) this.v.currentTime = en; else this.destino = en;
    this.avanza();
  }
  private play() { if (this.v.paused) void this.v.play(); else this.v.pause(); }
  private mover(s: number) { this.ir(this.minuto + s); }
  private saltar(a: 1 | -1) {
    const t = this.minuto + ANTES, l = this.tres.length ? this.tres : this.momentos, m = a > 0 ? l.find(m => m.t > t + 1) : l.findLast(m => m.t < t - 4);
    if (m) this.ver(m.t);
  }
  private importante() {
    this.soloEso = !this.soloEso; this.tres = [];
    this.pinta();
    if (this.soloEso) { this.avanza(); void this.v.play(); }
  }
  private ritmo() { this.vel = (this.vel + 1) % RITMOS.length; this.v.playbackRate = RITMOS[this.vel]; this.b.ritmo.textContent = `x${String(RITMOS[this.vel]).replace('.', ',')}`; }
  private grande() { if (document.fullscreenElement) void document.exitFullscreen(); else void this.el.requestFullscreen(); }
  private avanza() {
    const t = this.minuto;
    if ((this.soloEso || this.tres.length) && !this.v.seeking && this.destino == null) {
      const l = ratos(this.tres.length ? this.tres : this.momentos).filter(r => r.a > this.de), r = l.find(r => t < r.a);
      if (!r && this.tres.length) {
        const peor = [...this.tres].sort((a, b) => (b.peso ?? 0) - (a.peso ?? 0))[0];
        this.v.pause(); this.fin = `Ya está. Para la siguiente: ${peor.consejo || 'mira cómo llegas a cada muerte y sal un poco antes.'}`; this.dejar();
      } else if (!r) { this.v.pause(); this.importante(); return; }
      else if (t < r.de - .5 && r.de > this.de) return this.ir(r.de);
    }
    this.barra.style.width = (t - this.de) / (this.a - this.de) * 100 + '%';
    this.hora.textContent = `${reloj(t)} / ${reloj(this.a)}`;
    this.tira.setAttribute('aria-valuetext', reloj(t)); this.tira.setAttribute('aria-valuenow', String(Math.round(t))); this.tira.setAttribute('aria-valuemin', String(Math.round(this.de))); this.tira.setAttribute('aria-valuemax', String(Math.round(this.a)));
    const m = (this.tres.length ? this.tres : this.momentos).filter(m => t >= m.t - ANTES - .5 && t <= m.t + DESPUES).sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0];
    const n = this.tres.findIndex(x => x === m) + 1, x = this.fin ? this.fin : m ? `${n ? `${n} de ${this.tres.length}. ` : ''}${reloj(m.t)} ${m.que === 'nota' ? 'Tu nota: ' : ''}${m.texto}${m.consejo ? ` ${m.consejo}` : ''}` : '';
    if (this.dice.textContent !== x && !this.v.error) this.dice.textContent = x;
    this.pinta();
  }
  private tecla(e: KeyboardEvent) {
    const t = e.target as HTMLElement;
    if (!this.el.isConnected || e.ctrlKey || e.altKey || e.metaKey || t.matches?.('input, textarea, select')) return;
    const f = ({ ' ': () => this.play(), ArrowLeft: () => this.mover(-5), ArrowRight: () => this.mover(5), f: () => this.grande(), a: () => this.abrirNota(), n: () => this.saltar(1), p: () => this.saltar(-1), ',': () => { this.v.pause(); this.mover(-1 / 30); }, '.': () => { this.v.pause(); this.mover(1 / 30); } } as Record<string, () => void>)[e.key];
    if (!f || e.key === ' ' && t.closest?.('button, summary')) return;
    e.preventDefault(); f();
  }
}
