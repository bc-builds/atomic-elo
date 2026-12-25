// Lo que usan muchos para escribir

/** Segundos en minutos: 754 es 12:34 */
export const reloj = (s: number) => { const x = Math.floor(Math.max(0, s)); return `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`; };
/** «a, b y c» */
export const lista = (l: string[]) => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} y ${l.at(-1)}`;
