import { sesiones } from './analisis';
import { CONSEJOS } from './metricas';
import { FALLOS, medibles, veces, type Fallo } from './objetivo';
import type { Metrica, MiRol, Partida } from './tipos';

// Qué separa tus ganadas de tus perdidas. Solo entra lo que decides tú o pasa pronto: morir mucho o ir por detrás al 25 suele venir de ir perdiendo, no al revés

const MIRA = 100, MINIMO = 8, DIFERENCIA = 12, LARGA = 15 * 60;
/** Cuando pasa «cuando» ganas «si»; cuando no, «no». «claro» es que difícilmente sale por azar */
export interface Clave { id: string; cuando: string; si: number; no: number; nSi: number; nNo: number; claro: boolean; fallo?: Fallo; consejo: string }

/** Diferencia entre dos porcentajes contando con que hay pocas partidas (Agresti-Caffo): cuántos márgenes de error la separan de cero */
export function fuerza(gSi: number, nSi: number, gNo: number, nNo: number) {
  const a = (gSi + 1) / (nSi + 2), b = (gNo + 1) / (nNo + 2);
  return (b - a) / Math.sqrt(a * (1 - a) / (nSi + 2) + b * (1 - b) / (nNo + 2));
}
/** El corte que mejor parte tus partidas por la mitad. No mira quién gana: si buscase el que más separa, encontraría siempre alguno */
export function corte(v: number[], menos: boolean): number | null {
  const pasa = (c: number) => v.filter(x => menos ? x >= c : x < c).length;
  return [...new Set(v)].sort((a, b) => a - b).slice(1).sort((a, b) => Math.abs(pasa(a) - v.length / 2) - Math.abs(pasa(b) - v.length / 2))[0] ?? null;
}
const num = (n: number, d = 0) => n.toLocaleString('es-ES', { maximumFractionDigits: d });

/** «l», las de ese rol; «todas», también las demás, para saber cómo venías */
export function loQueGana(l: Partida[], todas: Partida[], rol: MiRol): Clave[] {
  const largas = l.filter(p => p.rol === rol && p.dur >= LARGA).sort((a, b) => b.fecha - a.fecha).slice(0, MIRA), sale: Clave[] = [];
  const mira = (id: string, base: Partida[], cuando: string, pasa: (p: Partida) => boolean, consejo: string, fallo?: Fallo) => {
    const a = base.filter(pasa), b = base.filter(p => !pasa(p)), gana = (x: Partida[]) => x.filter(p => p.gana).length;
    if (a.length < MINIMO || b.length < MINIMO) return;
    const si = gana(a) / a.length * 100, no = gana(b) / b.length * 100, z = fuerza(gana(a), a.length, gana(b), b.length);
    if (no - si >= DIFERENCIA && z >= 1.28) sale.push({ id, cuando, si, no, nSi: a.length, nNo: b.length, claro: z >= 2, ...(fallo ? { fallo } : {}), consejo });
  };
  const porCorte = (m: Metrica, d: number, menos: boolean, cuando: (c: number) => string) => {
    const base = largas.filter(p => p.metricas[m] != null), c = corte(base.map(p => Number(p.metricas[m]!.toFixed(d))), menos);
    if (c != null) mira(m, base, cuando(c), p => { const x = Number(p.metricas[m]!.toFixed(d)); return menos ? x >= c : x < c; }, CONSEJOS[rol][m]);
  };
  porCorte('muertesLinea', 0, true, c => `mueres ${c === 1 ? 'alguna vez' : `${c} veces o más`} antes del 14`);
  porCorte('cs10', 0, false, c => `llegas al minuto 10 con menos de ${num(c)} CS`);
  porCorte('vision', 1, false, c => `haces menos de ${num(c, 1)} de visión por minuto`);
  const con = medibles(largas, rol);
  for (const [k, f] of Object.entries(FALLOS) as [Fallo, typeof FALLOS[Fallo]][]) mira(k, con, f.cuenta, p => !!veces(p, k), f.regla, k);
  const quemado = new Set(sesiones(todas).flatMap(s => s.filter((_, i) => i > 1 && !s[i - 1].gana && !s[i - 2].gana).map(p => p.id)));
  mira('seguir', largas, 'juegas otra después de perder dos seguidas', p => quemado.has(p.id), 'Con dos perdidas seguidas, para un rato. Con hora y media de descanso cuenta como sesión nueva.');
  // primero lo claro y, dentro, lo que más cambia; a pocas partidas se les cree menos
  const peso = (c: Clave) => (c.no - c.si) * Math.min(c.nSi, c.nNo) / (Math.min(c.nSi, c.nNo) + 10);
  return sale.sort((a, b) => Number(b.claro) - Number(a.claro) || peso(b) - peso(a)).slice(0, 5);
}
