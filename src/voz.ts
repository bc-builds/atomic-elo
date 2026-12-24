import type { Vivo } from './tipos';

// Lo que se dice en voz alta durante la partida: lo mismo que ya sale en el overlay, nunca algo que el juego no enseñe

export const AVISOS: Record<string, string> = { objetivos: 'Un minuto antes de dragón, larvas, heraldo y barón', recuerda: 'Tu objetivo y los recordatorios', oro: 'Cuando juntas oro para volver a base', vision: 'Cuando llevas un rato sin poner visión' };
const ANTES = 60, CADA_ORO = 120, CADA_VISION = 240;
const EN: Record<string, string> = { 'Dragón ancestral': 'Dragón ancestral', Dragón: 'Dragón', Larvas: 'Larvas', Heraldo: 'Heraldo', Barón: 'Barón' };

export class Voz {
  private t = -1; private antes = new Map<string, number>(); private dicho = ''; private alto = false; private oro = -999; private vision = -999;
  /** Lo que toca decir ahora. Lo que ya había pasado al abrir la app no se dice */
  mira(v: Vivo, recuerda: string, quiere: string[]): string[] {
    if (v.tiempo < this.t - 5) { this.antes.clear(); this.dicho = ''; this.alto = false; this.oro = this.vision = -999; this.t = -1; } // otra partida
    const nueva = this.t < 0, r: string[] = [], si = (k: string, x: string) => { if (quiere.includes(k)) r.push(x); };
    for (const o of v.objetivos) {
      const a = this.antes.get(o.nombre);
      if (a != null && a > ANTES && o.en <= ANTES && o.en > ANTES - 10) si('objetivos', `${EN[o.nombre] ?? o.nombre} en un minuto.`);
    }
    this.antes = new Map(v.objetivos.map(o => [o.nombre, o.en]));
    if (recuerda !== this.dicho) { this.dicho = recuerda; if (recuerda) si('recuerda', `Recuerda: ${recuerda}.`.replace(/\.\.$/, '.')); }
    if (v.oroAlto && !this.alto && !nueva && v.tiempo > 120 && v.tiempo - this.oro > CADA_ORO) { this.oro = v.tiempo; si('oro', `Tienes ${Math.floor(v.oro / 100) * 100} de oro.`); }
    this.alto = v.oroAlto;
    if (v.visionParada != null && v.tiempo - this.vision > CADA_VISION) { this.vision = v.tiempo; if (!nueva) si('vision', `Llevas ${v.visionParada} minutos sin poner visión.`); }
    this.t = v.tiempo;
    return r;
  }
}
