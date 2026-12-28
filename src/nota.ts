import { media } from './analisis';
import { distancia } from './metricas';
import { esFallo, FALLOS, medibles, veces, type Fallo } from './objetivo';
import type { Logro, Metas, Metrica, MiRol, Objetivo, Partida } from './tipos';

// La nota de una partida, de 0 a 10. Va contra tus metas, no contra tu media: si mejoras, sube. Ganar o perder no entra

export type ClaveParte = 'practica' | 'linea' | 'minions' | 'muertes' | 'equipo';
export const PARTES: Record<ClaveParte, { nombre: string; peso: number; de: Metrica[] }> = {
  practica: { nombre: 'Lo que practicas', peso: 3, de: [] },
  linea: { nombre: 'La línea', peso: 2.5, de: ['cs10', 'oro15', 'muertesLinea'] },
  minions: { nombre: 'Los minions', peso: 1.5, de: ['csMin'] },
  muertes: { nombre: 'No morir', peso: 1.5, de: ['muertes', 'muertesSolo'] },
  equipo: { nombre: 'Con el equipo', peso: 1.5, de: ['kp', 'dano', 'vision'] },
};
const CUMPLIR = 7, POR_PASO = 2, PRACTICA = [10, 6, 3, 0]; // clavar la meta es un 7
export const NORMAL = 10, POCAS = 5;

export interface Puntos { clave: ClaveParte; valor: number; /** lo que pesa, de 0 a 1 */ peso: number }
export interface NotaPartida { nota: number; partes: Puntos[] }
export interface Comparada extends NotaPartida {
  /** la media de las anteriores, con cuántas, y lo que más te ha subido y bajado al lado de ellas */
  normal: { nota: number; de: number; sube: ClaveParte | null; baja: ClaveParte | null } | null;
}
export interface Vara { rol: MiRol; metas: Metas; practica: Fallo | null }

const acotar = (x: number) => Math.min(10, Math.max(0, x));

/** Con qué se mide un rol. El objetivo que acabas de sacar sigue contando hasta que juegues con el nuevo */
export function varaDe(rol: MiRol, metas: Metas, o: Objetivo | undefined, logros: Logro[], partidas: Partida[]): Vara {
  const ultima = medibles(partidas, rol).at(-1)?.fecha ?? 0, l = o && o.desde >= ultima ? logros.filter(x => x.rol === rol && x.fecha === o.desde).at(-1) : undefined, clave = (l ?? o)?.clave;
  return { rol, metas, practica: esFallo(clave) ? clave : null };
}

/** Null si no se puede medir: otro rol, sin repaso o antes del 15 */
export function puntuar(p: Partida, v: Vara): NotaPartida | null {
  if (!medibles([p], v.rol).length) return null;
  const partes = (Object.keys(PARTES) as ClaveParte[]).flatMap(clave => {
    const valor = clave === 'practica' ? v.practica && PRACTICA[Math.min(3, veces(p, v.practica))]
      : media(PARTES[clave].de.map(m => p.metricas[m] == null ? null : acotar(CUMPLIR + POR_PASO * distancia(m, p.metricas[m]!, v.metas[m]))));
    return valor == null ? [] : [{ clave, valor, peso: PARTES[clave].peso }];
  });
  if (partes.filter(x => x.clave !== 'practica').length < 3) return null;
  const total = partes.reduce((s, x) => s + x.peso, 0);
  for (const x of partes) x.peso /= total;
  return { nota: partes.reduce((s, x) => s + x.valor * x.peso, 0), partes };
}

/** La nota y cómo queda al lado de tus diez anteriores del mismo rol */
export function comparar(p: Partida, partidas: Partida[], v: Vara): Comparada | null {
  const x = puntuar(p, v);
  if (!x) return null;
  const antes = medibles(partidas, v.rol).filter(q => q.fecha < p.fecha).slice(-NORMAL).flatMap(q => puntuar(q, v) ?? []);
  if (antes.length < POCAS) return { ...x, normal: null };
  const mueve = x.partes.flatMap(y => { const m = media(antes.map(a => a.partes.find(z => z.clave === y.clave)?.valor ?? null)); return m == null ? [] : [{ clave: y.clave, por: (y.valor - m) * y.peso }]; }).sort((a, b) => b.por - a.por);
  const a = mueve[0], z = mueve.at(-1);
  return { ...x, normal: { nota: media(antes.map(q => q.nota))!, de: antes.length, sube: a && a.por >= .25 ? a.clave : null, baja: z && z.por <= -.25 ? z.clave : null } };
}

/** Tus últimas diez contra las diez de antes. Solo dice que cambia si la diferencia es mayor que lo que bailan tus notas */
export function tendencia(notas: number[]): { ahora: number; antes: number; va: 'mas' | 'menos' | 'igual' } | null {
  if (notas.length < NORMAL * 2) return null;
  const a = notas.slice(-NORMAL), b = notas.slice(-NORMAL * 2, -NORMAL), ahora = media(a)!, antes = media(b)!;
  const varianza = (l: number[], m: number) => l.reduce((s, x) => s + (x - m) ** 2, 0) / (l.length - 1);
  const ruido = Math.sqrt((varianza(a, ahora) + varianza(b, antes)) / NORMAL), dif = ahora - antes;
  return { ahora, antes, va: Math.abs(dif) < Math.max(.4, ruido * 1.5) ? 'igual' : dif > 0 ? 'mas' : 'menos' };
}

export const enNota = (n: number) => n.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const queMide = (c: ClaveParte, practica: Fallo | null) => c === 'practica' && practica ? FALLOS[practica].nombre : '';
