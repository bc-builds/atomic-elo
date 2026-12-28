import { META } from './meta';
import type { Rol, Tier } from './tipos';

// La tier list de cada rol. Sale de lo que gana cada campeón y de cuánto se juega, en partidas de verdad

const ROLES: Rol[] = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'];
/** % que gana y % de partidas en las que sale, por rol */
export type Meta = Record<string, Record<number, [number, number]>>;
/** Por debajo de este % de partidas no entra: son cuatro especialistas y su winrate engaña */
const MINIMO = 1;
/** Hasta qué parte de la lista llega cada letra */
const CORTES: [Tier['letra'], number][] = [['S+', .06], ['S', .22], ['A', .48], ['B', .75], ['C', .92], ['D', 1]];
/** Lo que suma o resta cada una al elegir */
const VALE: Record<Tier['letra'], number> = { 'S+': 4, S: 2.5, A: 1, B: -.5, C: -2, D: -4 };

/** Ganar mucho cuenta más que salir mucho. Pero ganar lo mismo saliendo en una de cada diez tiene más mérito que en una de cada cien, que solo lo llevan los suyos */
const nota = ([gana, sale]: [number, number]) => gana - 50 + Math.max(-1, Math.min(1.5, Math.log2(sale / 2) * .5));

/** Cada rol ordenado, con su letra */
export function listaTier(m: Meta): Map<string, Map<number, Tier>> {
  return new Map(ROLES.map(r => {
    const l = Object.entries(m[r] ?? {}).filter(([, x]) => x[1] >= MINIMO).sort((a, b) => nota(b[1]) - nota(a[1]) || b[1][1] - a[1][1]);
    return [r, new Map(l.map(([c, [gana, sale]], i) => [+c, { letra: CORTES.find(k => (i + 1) / l.length <= k[1] || i === 0)![0], puesto: i + 1, de: l.length, gana, sale }]))];
  }));
}
let lista = listaTier(META);

/** Las del último parche. No valen si falta algún rol o las cifras no pueden ser */
export const sonMeta = (x: any): x is Meta => !!x && typeof x === 'object' && ROLES.every(r => { const l = Object.entries(x[r] ?? {}); return l.length >= 20 && l.every(([c, v]) => Number(c) > 0 && Array.isArray(v) && v.length === 2 && v[0] >= 30 && v[0] <= 70 && v[1] > 0 && v[1] <= 100); });
export function ponMeta(x: any): boolean {
  if (!sonMeta(x)) return false;
  lista = listaTier(x);
  return true;
}
export const tierDe = (rol: Rol, c: number): Tier | null => lista.get(rol)?.get(c) ?? null;
export const valeTier = (t: Tier): number => VALE[t.letra];
