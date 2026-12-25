import { createHash } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { hablado } from './hablado';
import { apuntar } from './registro';
import type { Da, Pide } from './voz-proceso';

// La voz natural: Supertonic 3, que corre en tu PC. Se baja una vez y, mientras no esté o si falla, habla la de Windows
const NOMBRE = 'sherpa-onnx-supertonic-3-tts-int8-2026-05-11';
export const VOZ = { url: `https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/${NOMBRE}.tar.bz2`, sha: '82fa96f91c4ef8abaae3a14a3f4153facf88bed821d1f7331cec2700f432c427', megas: 122 };
const PACIENCIA = 6000, OCIOSO = 300_000;

export interface Proceso { postMessage(x: Pide): void; on(que: 'message', f: (x: Da) => void): unknown; on(que: 'exit', f: () => void): unknown; kill(): unknown }
interface Opciones {
  carpeta: string; /** baja la dirección al archivo, avisando del tanto por uno */ bajar: (url: string, a: string, va: (n: number) => void) => Promise<void>;
  lanzar: () => Proceso; /** qué voz has elegido; menos de 0 es la de Windows */ voz: () => number; ritmo: () => number;
  suena: (muestras: Float32Array, hz: number) => void; windows: (texto: string) => void; cambia: () => void; sha?: string; paciencia?: number;
}
export class Locutor {
  private p: Proceso | null = null; private que: 'no' | 'bajando' | 'abriendo' | 'falla' = 'no'; private pct = 0; private n = 0; private fallos = 0;
  private espera = new Map<number, { texto: string; reloj: ReturnType<typeof setTimeout> }>(); private abierto: { si: () => void; no: (e: Error) => void } | null = null;
  private ocio: ReturnType<typeof setTimeout> | null = null; private readonly sitio: string;
  constructor(private o: Opciones) { this.sitio = join(o.carpeta, NOMBRE); }
  private hay() { return existsSync(join(this.sitio, 'voice.bin')); }
  estado() { return { que: this.que !== 'no' ? this.que : this.hay() ? 'lista' as const : 'no' as const, pct: Math.floor(this.pct * 100) }; }

  /** La baja si hace falta. No lanza: si no puede, se queda con la de Windows */
  async preparar(): Promise<boolean> {
    if (this.o.voz() < 0 || this.que === 'bajando' || this.que === 'abriendo') return false;
    if (this.hay()) return true;
    const f = join(this.o.carpeta, 'voz.parte');
    try {
      this.que = 'bajando'; this.pct = 0; this.o.cambia(); mkdirSync(this.o.carpeta, { recursive: true });
      await this.o.bajar(VOZ.url, f, n => { if (n - this.pct >= .05) { this.pct = n; this.o.cambia(); } });
      this.que = 'abriendo'; this.o.cambia();
      const h = createHash('sha256'); await pipeline(createReadStream(f), h);
      if (h.digest('hex') !== (this.o.sha ?? VOZ.sha)) throw Error('lo bajado no es lo que tocaba');
      await new Promise<void>((si, no) => { this.abierto = { si, no }; this.proceso().postMessage({ que: 'abrir', archivo: f, carpeta: this.sitio }); });
      this.que = 'no'; this.fallos = 0; apuntar('voz: lista'); this.descansa(); this.o.cambia();
      return true;
    } catch (e) { this.que = 'falla'; apuntar(`voz: ${(e as Error).message}`); this.o.cambia(); return false; }
    finally { this.abierto = null; }
  }

  /** Lo dice con la natural si está; si no, con la de Windows. Devuelve con cuál */
  decir(texto: string): 'natural' | 'windows' {
    if (this.o.voz() < 0 || this.estado().que !== 'lista' || this.fallos > 2) { this.o.windows(texto); return 'windows'; }
    const id = ++this.n;
    // si el PC va muy justo, más vale la otra voz a tiempo que esta tarde
    this.espera.set(id, { texto, reloj: setTimeout(() => this.falla(id, 'tarda demasiado'), this.o.paciencia ?? PACIENCIA) });
    this.proceso().postMessage({ que: 'di', id, carpeta: this.sitio, texto: hablado(texto), voz: this.o.voz(), ritmo: this.o.ritmo() });
    this.descansa();
    return 'natural';
  }
  private falla(id: number, porque: string) {
    const x = this.espera.get(id);
    if (!x) return;
    clearTimeout(x.reloj); this.espera.delete(id); this.fallos++;
    apuntar(`voz: ${porque}`); this.o.windows(x.texto);
  }
  private proceso(): Proceso {
    if (this.p) return this.p;
    const p = this.p = this.o.lanzar();
    p.on('message', m => {
      if (m.que === 'abierto') this.abierto?.si();
      else if (m.que === 'falla') { if (m.id) this.falla(m.id, m.porque); else this.abierto?.no(Error(m.porque)); }
      else { const x = this.espera.get(m.id); if (x) { clearTimeout(x.reloj); this.espera.delete(m.id); this.fallos = 0; this.o.suena(m.muestras, m.hz); } }
    });
    p.on('exit', () => { if (this.p !== p) return; this.p = null; this.abierto?.no(Error('se ha cerrado')); for (const id of [...this.espera.keys()]) this.falla(id, 'se ha cerrado'); });
    return p;
  }
  /** Ocupa unos 400 MB: si lleva un rato callada, se cierra */
  private descansa() { if (this.ocio) clearTimeout(this.ocio); this.ocio = setTimeout(() => this.cerrar(), OCIOSO); this.ocio.unref?.(); }
  cerrar() { const p = this.p; this.p = null; p?.kill(); }
}
