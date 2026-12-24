import { CLAVES, distancia } from './metricas';
import type { Metas, Metrica, Partida } from './tipos';

// Tu elo son tus rivales: los que te ponen delante están a tu nivel. Se compara lo que haces tú con lo que hacen ellos en las mismas partidas

export const BASTAN = 5, BASTAN_GANANDO = 3;
/** «dist» va en pasos, como en las metas: negativo es que ellos lo hacen mejor. «gana» es su media cuando te ganan */
export interface Contra { metrica: Metrica; yo: number; ellos: number; gana: number | null; dist: number }
const media = (l: number[]) => l.reduce((s, x) => s + x, 0) / l.length;

/** De peor a mejor. El oro contra el rival no entra: el suyo es el tuyo al revés */
export function contraMiElo(l: Partida[]): { n: number; filas: Contra[] } | null {
  const con = l.filter(p => p.suyo);
  if (con.length < BASTAN) return null;
  const filas = CLAVES.filter(m => m !== 'oro15').flatMap((metrica): Contra[] => {
    const x = con.filter(p => p.metricas[metrica] != null && p.suyo![metrica] != null), g = x.filter(p => !p.gana);
    if (x.length < BASTAN) return [];
    const yo = media(x.map(p => p.metricas[metrica]!)), ellos = media(x.map(p => p.suyo![metrica]!));
    return [{ metrica, yo, ellos, gana: g.length >= BASTAN_GANANDO ? media(g.map(p => p.suyo![metrica]!)) : null, dist: distancia(metrica, yo, ellos) }];
  });
  return filas.length ? { n: con.length, filas: filas.sort((a, b) => a.dist - b.dist) } : null;
}
/** Sus medias cuando te ganan, para ponértelas de meta. Lo que no se sabe se queda como estaba */
export function metasDeElo(l: Partida[], metas: Metas): Metas | null {
  const x = contraMiElo(l);
  return x && x.filas.some(f => f.gana != null) ? { ...metas, ...Object.fromEntries(x.filas.filter(f => f.gana != null).map(f => [f.metrica, Number(f.gana!.toFixed(f.metrica === 'vision' ? 2 : 1))])) } : null;
}
