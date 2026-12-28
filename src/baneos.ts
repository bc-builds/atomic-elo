import { conPeso, miDuelo } from './aprender';
import { countersDe, DE_QUIEN, esCounter } from './counters';
import { cruceDe, duelo, sale } from './cruces';
import type { Baneo, Partida, Rol } from './tipos';

// A quién banear: lo mal que se te da y lo a menudo que te sale. Lo segundo, de tus partidas, que no hay datos fiables de cuánto se juega cada uno

export interface MesaBaneos { rol: Rol; mio: number; pool: number[]; rivales: number[]; fuera: number[]; partidas: Partida[]; puuid: string; nombre: (c: number) => string }
const DE_TABLA = 47; // lo que se supone que ganas contra un counter sin cifras
const MINIMO = 1.5; // puntos de matchup que tiene que costarte de media para merecer un baneo

export function recomendarBaneos(m: MesaBaneos): Baneo[] {
  const mias = m.partidas.filter(p => p.puuid === m.puuid && p.rol === m.rol && p.rival), N = mias.length;
  const juego = (c: number) => mias.filter(p => p.campeon === c).length;
  const hay = m.rol === 'TOP' || m.rol === 'BOTTOM';
  // si aún no has marcado a nadie, cuenta más quien más juegas
  const mios = (m.mio ? [m.mio] : [...new Set([...m.pool, ...mias.map(p => p.campeon).filter(c => juego(c) >= 5)])]).map(c => ({ c, peso: m.mio ? 1 : juego(c) + 2 }));
  if (!mios.length) return [];
  const total = mios.reduce((s, x) => s + x.peso, 0), no = new Set([...m.fuera, m.mio, ...(m.mio ? [] : m.pool)]); // sin elegir aún, no te banees a ti
  return [...new Set([...(hay ? m.rivales : []), ...mios.flatMap(x => countersDe(x.c, m.rol)), ...mias.map(p => p.rival!)])].filter(r => r > 0 && !no.has(r)).map(r => {
    const cruces = mios.map(({ c, peso }) => ({ c, peso, general: hay ? duelo(c, r) : null, w: miDuelo((hay ? cruceDe(c, r) : null) ?? (esCounter(r, c, m.rol) ? DE_TABLA : null), { mio: c, rival: r, rol: m.rol, partidas: m.partidas, puuid: m.puuid }) ?? 50 }));
    const contra = mias.filter(p => p.rival === r), n = contra.length, g = contra.filter(p => p.gana).length;
    // lo que te pasa con cualquier campeón también dice algo, aunque menos
    const gen = n >= 2 ? conPeso(contra, p => p.gana ? -1 : 1) : { media: 0, total: 0 };
    const cuesta = cruces.reduce((s, x) => s + (50 - x.w) * x.peso, 0) / total + gen.media * 6 * gen.total / (gen.total + 6);
    const peor = cruces.filter(x => x.general != null && x.general <= 48.5).sort((a, b) => (a.general! - b.general!) * 10 + b.peso - a.peso)[0], motivos: string[] = [];
    if (peor) motivos.push(`Le gana a ${m.nombre(peor.c)} cerca del ${Math.round(100 - peor.general!)}%`);
    const tabla = peor ? undefined : cruces.filter(x => x.general == null && esCounter(r, x.c, m.rol)).sort((a, b) => b.peso - a.peso)[0];
    if (tabla) motivos.push(`Es counter de ${m.nombre(tabla.c)}, según ${DE_QUIEN}`);
    if (n >= 2) motivos.push(`Contra ${m.nombre(r)} ganas ${g} de ${n}`);
    if (n >= 3) motivos.push(`Te sale en 1 de cada ${Math.round(N / n)} partidas`);
    return { campeon: r, cuesta, puntos: cuesta * (n + .5 + sale(m.rol, r)) / (N + 100), motivos };
  }).filter(x => x.cuesta >= MINIMO && x.motivos.length).sort((a, b) => b.puntos - a.puntos || b.cuesta - a.cuesta).slice(0, 3).map(({ campeon, motivos }) => ({ campeon, motivos }));
}
