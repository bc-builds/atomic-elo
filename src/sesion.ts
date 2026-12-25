import { DESCANSO, fin, media, sesiones } from './analisis';
import { fuerza } from './ganar';
import { CLAVES, distancia } from './metricas';
import { FALLOS, medibles, veces, type Fallo } from './objetivo';
import type { Datos, Metrica, MiRol, Objetivo, Partida, Rango } from './tipos';

// El plan de hoy: con quién, cuántas y cuándo parar, y al acabar, qué ha pasado

const DIA = 86_400_000, DE_SERIE = 4, RECIENTE = 45 * DIA, VALE = 4 * 3_600_000, SE_VE = 10 * 3_600_000;
const wr = (l: Partida[]) => l.filter(p => p.gana).length / l.length * 100, ganadas = (l: Partida[]) => l.filter(p => p.gana).length;

/** Con cuáles te va mejor ahora. «deja» es el que peor te está saliendo */
export interface Con { campeon: number; n: number; ganadas: number }
export function conQuien(l: Partida[], pool: number[], ahora: number): { bueno: Con | null; reserva: Con | null; deja: Con | null } {
  const cerca = l.filter(p => ahora - p.fecha < RECIENTE), juega = [...Map.groupBy(cerca, p => p.campeon)].map(([campeon, x]) => ({ campeon, n: x.length, ganadas: ganadas(x) })).filter(c => c.n >= 5);
  // como en el draft, a pocas partidas se les cree menos. Los que no son tuyos solo salen si los juegas de verdad
  const peso = (c: Con) => (c.ganadas + 5) / (c.n + 10), [bueno = null, reserva = null] = juega.filter(c => pool.includes(c.campeon) || c.n >= 10).sort((a, b) => peso(b) - peso(a) || b.n - a.n).filter(c => c.ganadas / c.n >= .45);
  const deja = juega.filter(c => c.n >= 6 && c.ganadas / c.n <= .4 && c.campeon !== bueno?.campeon && c.campeon !== reserva?.campeon).sort((a, b) => peso(a) - peso(b))[0] ?? null;
  return { bueno, reserva, deja };
}

/** Cuántas te convienen seguidas: a partir de cuál empiezas a perder más, si tus partidas lo dicen */
export interface Cuantas { n: number; datos: { antes: number; despues: number; nDespues: number } | null }
export function cuantas(todas: Partida[]): Cuantas {
  const s = sesiones(todas), hasta = (k: number) => s.flatMap(x => x.slice(0, k)), desde = (k: number) => s.flatMap(x => x.slice(k));
  // de los cortes con bastantes partidas a cada lado, el que más separa; como se elige entre cuatro, se le pide más
  const mejor = [2, 3, 4, 5].map(k => ({ k, a: hasta(k), b: desde(k) })).filter(x => x.a.length >= 12 && x.b.length >= 12 && wr(x.a) - wr(x.b) >= 12)
    .map(x => ({ ...x, z: fuerza(ganadas(x.b), x.b.length, ganadas(x.a), x.a.length) })).sort((x, y) => y.z - x.z)[0];
  if (mejor?.z >= 1.8) return { n: mejor.k, datos: { antes: wr(mejor.a), despues: wr(mejor.b), nDespues: mejor.b.length } };
  return { n: DE_SERIE, datos: null };
}

export interface Sesion { que: 'antes' | 'dentro' | 'parar' | 'acabada'; juegos: Partida[]; tope: number; /** lo has elegido tú */ tuyo: boolean; seguidas: number; motivo: 'racha' | 'tope' | '' }
export function enSesion(todas: Partida[], ahora: number, d: Datos['sesion'], derrotas: number, recomendadas: number): Sesion {
  const juegos = sesiones(todas).at(-1) ?? [], ult = juegos.at(-1), sigue = !!ult && ahora - fin(ult) <= DESCANSO && !(d.cerrada > ult.fecha);
  // el número que pusiste vale para la sesión de entonces, no para la del día siguiente
  const tuyo = d.tope > 0 && (sigue ? d.puesta > juegos[0].fecha - VALE : ahora - d.puesta < VALE && d.puesta > (ult ? fin(ult) : 0)), tope = tuyo ? d.tope : recomendadas;
  if (!sigue) return { que: ult && ahora - fin(ult) < SE_VE && !(tuyo && d.puesta > d.cerrada) ? 'acabada' : 'antes', juegos, tope, tuyo, seguidas: 0, motivo: '' };
  const seguidas = juegos.length - 1 - juegos.findLastIndex(p => p.gana), motivo = seguidas >= derrotas ? 'racha' : juegos.length >= tope ? 'tope' : '';
  return { que: motivo ? 'parar' : 'dentro', juegos, tope, tuyo, seguidas, motivo };
}

export interface Resumen { n: number; ganadas: number; lp: number | null; objetivo: { nombre: string; bien: number; de: number } | null; mejor: Cambio | null; peor: Cambio | null; repite: { fallo: Fallo; en: number; de: number } | null }
export interface Cambio { metrica: Metrica; hoy: number; antes: number }
export function resumirSesion(s: Partida[], todas: Partida[], rangos: Rango[], objetivos: Partial<Record<MiRol, Objetivo>>): Resumen {
  const ini = s[0].fecha, solo = s.filter(p => p.cola === 420).length;
  // los LP solo si cuadran con lo jugado: si la app estaba cerrada, el último apunte puede ser de hace días
  const antes = rangos.filter(r => r.fecha <= ini).at(-1), luego = rangos.filter(r => r.fecha > ini && r.fecha < fin(s.at(-1)!) + DESCANSO).at(-1), dif = antes && luego ? luego.total - antes.total : null;
  const lp = solo && dif != null && Math.abs(dif) <= solo * 40 ? dif : null;
  // el rol que más has jugado
  const rol = (['TOP', 'BOTTOM'] as MiRol[]).map(r => [r, s.filter(p => p.rol === r).length] as const).sort((a, b) => b[1] - a[1])[0], r = rol[1] ? rol[0] : null;
  const mias = s.filter(p => p.rol === r), base = todas.filter(p => p.rol === r && p.fecha < ini).sort((a, b) => b.fecha - a.fecha).slice(0, 30), con = r ? medibles(s, r) : [];
  const cambios = mias.length < 2 || base.length < 10 ? [] : CLAVES.flatMap(metrica => {
    const hoy = media(mias.map(p => p.metricas[metrica])), a = media(base.map(p => p.metricas[metrica]));
    return hoy == null || a == null ? [] : [{ metrica, hoy, antes: a, dist: distancia(metrica, hoy, a) }];
  }).sort((a, b) => b.dist - a.dist), limpio = ({ metrica, hoy, antes }: Cambio) => ({ metrica, hoy, antes });
  const o = r && objetivos[r], cuentan = o ? con.filter(p => p.fecha > o.desde) : [];
  const repite = (Object.keys(FALLOS) as Fallo[]).filter(k => k !== o?.clave).map(fallo => ({ fallo, en: con.filter(p => veces(p, fallo)).length, de: con.length })).filter(x => x.en >= 2 && x.en / x.de >= .5).sort((a, b) => b.en - a.en)[0] ?? null;
  return { n: s.length, ganadas: ganadas(s), lp, objetivo: o && cuentan.length ? { nombre: FALLOS[o.clave as Fallo].nombre, bien: cuentan.filter(p => !veces(p, o.clave as Fallo)).length, de: cuentan.length } : null,
    mejor: cambios[0]?.dist >= .3 ? limpio(cambios[0]) : null, peor: cambios.length && cambios.at(-1)!.dist <= -.3 ? limpio(cambios.at(-1)!) : null, repite };
}
