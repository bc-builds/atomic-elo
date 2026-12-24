import type { Cambio } from './cambios';
import type { Build, Hecha, Objeto, Partida, Rol } from './tipos';

// Lo que cambias tú una y otra vez. Si siempre quitas lo mismo, deja de salir; salvo que con tu cambio ganes bastante menos

const ULTIMAS = 8, VECES = 3, JUEGOS = 5;
/** Lo que se apunta al acabar: qué te recomendaba y qué cambiaste por tu cuenta */
export const hecha = (partida: number, fecha: number, receta: Build, cambios: Cambio[]): Hecha => ({ partida, fecha, mio: receta.mio, rol: receta.rol,
  puesto: [...receta.core, ...receta.variables, ...(receta.botas ? [receta.botas] : [])].map(p => p.id), cambios: cambios.filter(c => !c.consejo).map(({ de, a }) => [de, a]) });

/** Cómo te ha ido con un objeto y sin el otro, y al revés */
export function cuentas(partidas: Partida[], puuid: string, mio: number, rol: Rol, de: number, a: number) {
  const r = { a: [0, 0] as [number, number], de: [0, 0] as [number, number] };
  for (const p of partidas) {
    if (p.puuid !== puuid || p.campeon !== mio || p.rol !== rol) continue;
    const ids = p.builds?.find(x => x[0] === mio && x[1] === rol && x[2] === p.gana)?.[3];
    if (!ids || ids.includes(a) === ids.includes(de)) continue;
    r[ids.includes(a) ? 'a' : 'de'][p.gana ? 0 : 1]++;
  }
  return r;
}
const pct = ([g, p]: [number, number]) => g / Math.max(1, g + p) * 100, juegos = ([g, p]: [number, number]) => g + p;
/** Con cinco partidas de cada, veinte puntos menos ya no es casualidad tonta */
const sale = (c: ReturnType<typeof cuentas>) => juegos(c.a) >= JUEGOS && juegos(c.de) >= JUEGOS && pct(c.a) <= pct(c.de) - 20;

export interface Costumbre { de: number; a: number; veces: number; total: number; mala: boolean; cuentas: ReturnType<typeof cuentas> }
export function costumbres(hechas: Hecha[], partidas: Partida[], puuid: string, mio: number, rol: Rol, O: Record<number, Objeto>): Costumbre[] {
  const l = hechas.filter(h => h.mio === mio && h.rol === rol).sort((x, y) => y.fecha - x.fecha).slice(0, ULTIMAS), r: Costumbre[] = [];
  for (const de of new Set(l.flatMap(h => h.cambios.map(c => c[0])))) {
    // cuenta cuando salía de serie y cuando lo has recuperado tú
    const total = l.filter(h => h.puesto.includes(de) || h.cambios.some(c => c[1] === de)), quita = l.flatMap(h => h.cambios.filter(c => c[0] === de).map(c => c[1]));
    const n = new Map<number, number>(); for (const a of quita) n.set(a, (n.get(a) ?? 0) + 1);
    const [a, veces] = [...n].sort((x, y) => y[1] - x[1])[0];
    if (veces < VECES || veces / total.length < .6 || !O[a]?.tienda) continue;
    const c = cuentas(partidas, puuid, mio, rol, de, a);
    r.push({ de, a, veces, total: total.length, mala: sale(c), cuentas: c });
  }
  // si dos acaban en el mismo objeto, el que más
  return r.sort((x, y) => y.veces - x.veces).filter((x, i, t) => t.findIndex(y => y.a === x.a) === i && !t.slice(0, i).some(y => y.de === x.a));
}
export const enPalabras = (c: Costumbre, nombre: (id: number) => string): string => {
  const [x, y] = [c.cuentas.a, c.cuentas.de], van = juegos(x) && juegos(y) ? ` Con ${nombre(c.a)} vas ${x[0]}-${x[1]}; con ${nombre(c.de)}, ${y[0]}-${y[1]}.` : '';
  return c.mala ? `Cambias ${nombre(c.de)} por ${nombre(c.a)} casi siempre, pero ganas menos: te lo dejo como estaba.${van}` : `Ya te pongo ${nombre(c.a)} en vez de ${nombre(c.de)}: lo has cambiado ${c.veces} de las últimas ${c.total} veces.${van}`;
};
