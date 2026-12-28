import type { Fuente, Maestria } from './tipos';

// Tu maestría con cada campeón, la que enseña el propio cliente

const DIA = 86_400_000, TOPE = 600_000;
/** Del mejor al peor sitio: la primera es la de ahora; la otra, la de clientes más viejos */
const RUTAS = (invocador: number) => ['/lol-champion-mastery/v1/local-player/champion-mastery', ...(invocador ? [`/lol-collections/v1/inventories/${invocador}/champion-mastery`] : [])];

export function leerMaestria(j: any): Record<number, Maestria> {
  const l = Array.isArray(j) ? j : j?.masteries ?? [];
  return Object.fromEntries(l.filter((x: any) => x?.championId > 0 && x.championPoints >= 0)
    .map((x: any) => [x.championId, { nivel: x.championLevel ?? 0, puntos: x.championPoints, fecha: x.lastPlayTime ?? 0 }]));
}
/** Null si el cliente no la da: no es lo mismo que no haberlo jugado nunca */
export async function traerMaestria(f: Fuente, invocador: number): Promise<Record<number, Maestria> | null> {
  for (const r of RUTAS(invocador)) {
    const x = leerMaestria(await f.get(r).catch(() => null));
    if (Object.keys(x).length) return x;
  }
  return null;
}

/** Cuánto llena la barra, de 0 a 100. Los primeros puntos cuentan más que los últimos: de 0 a 50 000 se aprende casi todo */
export const barra = (puntos: number): number => Math.round(Math.min(1, Math.log2(1 + puntos / 10_000) / Math.log2(1 + TOPE / 10_000)) * 100);
const miles = (n: number) => n >= 1000 ? `${Math.round(n / 1000).toLocaleString('es-ES')} mil` : String(n);

/** Lo que suma tenerlo por la mano, de -6 a 8. Si hace meses que no lo tocas, algo menos */
export function valeMaestria(m: Maestria | undefined, ahora: number): { puntos: number; texto: string } {
  if (!m?.puntos) return { puntos: -6, texto: 'Sin maestría: no lo has jugado nunca' };
  const meses = m.fecha ? Math.floor((ahora - m.fecha) / (30 * DIA)) : 0, base = Math.min(8, Math.max(-5, Math.log2(m.puntos / 20_000) * 1.7));
  return { puntos: Math.max(-6, base - (meses >= 2 ? Math.min(3, meses / 2) : 0)), texto: `Maestría ${m.nivel}, con ${miles(m.puntos)} puntos${meses >= 2 ? `. Llevas ${meses >= 24 ? 'años' : `${meses} meses`} sin jugarlo` : ''}` };
}
