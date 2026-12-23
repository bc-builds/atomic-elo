import { createWriteStream, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statfsSync, statSync, writeFileSync, type WriteStream } from 'node:fs';
import { join } from 'node:path';
import type { Almacen } from './almacen';
import { cerrarMp4 } from './mp4';
import { apuntar } from './registro';
import type { Clip } from './tipos';

// Graba solo la ventana del juego, sin sonido, y lo deja en este PC. La captura y la compresión las hace una ventana escondida (ui/grabar.ts)
const GB = 1024 ** 3, LIBRE = 5 * GB, NOMBRE = /^[\w-]+\.mp4$/;

export interface Camara {
  /** la ventana del juego, si está */
  juego(): { id: string; ancho: number; alto: number } | null;
  empezar(x: { id: string; ancho: number; alto: number; bits: number }): void;
  parar(): void;
  cerrar(): void;
}
/** Hasta 1080p y siempre par, que el vídeo no admite medidas impares */
export function medidas(ancho: number, alto: number) {
  const k = Math.min(1, 1080 / alto), par = (n: number) => Math.max(2, Math.round(n * k / 2) * 2), a = par(ancho), h = par(alto);
  return { ancho: a, alto: h, bits: Math.round(Math.min(10e6, a * h * 3)) };
}

interface Toma { clave: string; archivo: string; salida: WriteStream; inicio: number; muestras: number[]; pedida: number; parando: boolean; reloj?: ReturnType<typeof setTimeout> }
export class Grabador {
  private toma: Toma | null = null;
  private fallida = ''; // en esta partida ya ha fallado: no se insiste
  constructor(private o: { carpeta: string; almacen: Almacen; camara: Camara; cambia: () => void; avisar: (t: string, x: string) => void }) {}
  get grabando() { return !!this.toma?.inicio && !this.toma.parando; }
  private get d() { return this.o.almacen.datos; }
  ruta(archivo: string) { return join(this.o.carpeta, archivo); }

  /** Se llama en cada paso de la partida, con el minuto que marca el juego */
  paso(clave: string, minuto: number) {
    if (this.toma) {
      const x = this.toma;
      if (x.clave !== clave) return this.parar();
      if (x.inicio) {
        if (x.muestras.length < 200) x.muestras.push(minuto - (Date.now() - x.inicio) / 1000);
        if (x.muestras.length === 5) writeFileSync(this.ruta(x.archivo) + '.json', JSON.stringify({ clave, de: this.desde(x) }));
      } else if (Date.now() - x.pedida > 15_000) this.falla('el juego no se deja capturar');
      return;
    }
    if (this.fallida === clave || minuto < 1) return;
    const v = this.o.camara.juego();
    if (!v) return; // aún no ha salido la ventana
    try {
      mkdirSync(this.o.carpeta, { recursive: true });
      this.limpiar();
      const s = statfsSync(this.o.carpeta);
      if (s.bavail * s.bsize < LIBRE) throw Error('quedan menos de 5 GB libres en el disco');
      const archivo = `${clave}-${Date.now()}.parte`;
      const salida = createWriteStream(this.ruta(archivo));
      salida.on('error', e => this.falla(e.message));
      this.toma = { clave, archivo, salida, inicio: 0, muestras: [], pedida: Date.now(), parando: false };
      this.o.camara.empezar({ id: v.id, ...medidas(v.ancho, v.alto) });
    } catch (e) { this.fallida = clave; this.di((e as Error).message); }
  }
  private di(x: string) { apuntar(`vídeo: ${x}`); this.o.avisar('No se está grabando la partida', x[0].toUpperCase() + x.slice(1) + '.'); }
  private desde(x: Toma) { const l = [...x.muestras].sort((a, b) => a - b); return Math.round((l[l.length >> 1] ?? 0) * 100) / 100; }

  // ---- lo que cuenta la cámara ----
  empieza() { if (this.toma && !this.toma.inicio) { this.toma.inicio = Date.now(); apuntar('vídeo: grabando'); this.o.cambia(); } }
  trozo(b: Uint8Array) { this.toma?.salida.write(b); }
  falla(x: string) {
    const t = this.toma;
    if (!t) return;
    this.fallida = t.clave;
    this.di(x);
    void this.acaba(); // lo grabado hasta aquí se guarda
  }
  parar() {
    const x = this.toma;
    if (!x || x.parando) return;
    x.parando = true;
    this.o.camara.parar();
    x.reloj = setTimeout(() => void this.acaba(), 5000); // por si la ventana no contesta
  }
  async acaba() {
    const x = this.toma;
    if (!x) return;
    this.toma = null;
    clearTimeout(x.reloj);
    this.o.camara.cerrar();
    await new Promise<void>(r => { x.salida.once('error', () => r()); x.salida.end(() => r()); });
    this.guardar(x.archivo, x.clave, this.desde(x), Date.now());
    this.o.cambia();
  }
  private guardar(archivo: string, clave: string, de: number, fecha: number) {
    const f = this.ruta(archivo), bueno = archivo.replace(/\.parte$/, '.mp4');
    try {
      const dur = cerrarMp4(f), tam = statSync(f).size;
      renameSync(f, this.ruta(bueno));
      const v = this.d.videos[clave] ??= { fecha: fecha - dur * 1000, clips: [] };
      v.clips.push({ archivo: bueno, de, dur, tam });
      v.clips.sort((a, b) => a.de - b.de);
      apuntar(`vídeo: guardado, ${Math.round(dur)} s y ${Math.round(tam / 1e6)} MB`);
    } catch (e) { apuntar(`vídeo: ${(e as Error).message}`); rmSync(f, { force: true }); }
    rmSync(f + '.json', { force: true });
    this.limpiar();
    this.o.almacen.guardar();
  }

  /** Al abrir la app: rescata lo que se quedó a medias y olvida lo que ya no está en la carpeta */
  recuperar() {
    if (!existsSync(this.o.carpeta)) return;
    for (const a of readdirSync(this.o.carpeta).filter(a => /^[\w-]+\.parte$/.test(a))) {
      let x = { clave: a.replace(/-\d+\.parte$/, ''), de: 0 };
      try { x = { ...x, ...JSON.parse(readFileSync(this.ruta(a) + '.json', 'utf8')) }; } catch { /* se cortó nada más empezar */ }
      this.guardar(a, x.clave, x.de, statSync(this.ruta(a)).mtimeMs);
    }
    for (const [k, v] of Object.entries(this.d.videos)) {
      v.clips = v.clips.filter(c => existsSync(this.ruta(c.archivo)));
      if (!v.clips.length) delete this.d.videos[k];
    }
    this.o.almacen.guardar();
  }
  /** Borra los más viejos hasta caber en lo que has dicho. Los que has marcado para conservar y el último no se tocan */
  limpiar() {
    const l = Object.entries(this.d.videos).sort((a, b) => a[1].fecha - b[1].fecha), peso = (c: Clip[]) => c.reduce((s, x) => s + x.tam, 0);
    let total = l.reduce((s, [, v]) => s + peso(v.clips), 0);
    for (const [k, v] of l.slice(0, -1)) {
      if (total <= this.d.ajustes.gigas * GB) return;
      if (v.fijo) continue;
      total -= peso(v.clips);
      this.borrar(k);
    }
  }
  borrar(clave: string) {
    for (const c of this.d.videos[clave]?.clips ?? []) if (NOMBRE.test(c.archivo)) rmSync(this.ruta(c.archivo), { force: true });
    delete this.d.videos[clave];
    this.o.almacen.guardar();
  }
}

/** El trozo del archivo que pide el reproductor: «bytes=100-» */
export function rango(cabecera: string | null, tam: number): { de: number; a: number } | null {
  const m = /^bytes=(\d*)-(\d*)$/.exec(cabecera ?? '');
  if (!m || !m[1] && !m[2]) return null;
  const de = m[1] ? Number(m[1]) : Math.max(0, tam - Number(m[2])), a = m[1] && m[2] ? Math.min(Number(m[2]), tam - 1) : tam - 1;
  return de <= a ? { de, a } : null;
}
