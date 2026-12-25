import { CLAVES, distancia } from './metricas';
import type { Diario, Meta, Metas, Metrica, Partida, Rango } from './tipos';

export const media = (v: (number | null)[]) => {
  const n = v.filter((x): x is number => x != null);
  return n.length ? n.reduce((a, b) => a + b, 0) / n.length : null;
};
export const wr = (p: Partida[]) => p.length ? p.filter(x => x.gana).length / p.length * 100 : null;
export const recientes = (p: Partida[]) => [...p].sort((a, b) => b.fecha - a.fecha);

export interface Nota { metrica: Metrica; valor: number; meta: number; dist: number }
/** Media de cada métrica contra su meta, de peor a mejor */
export function evaluar(partidas: Partida[], metas: Metas): Nota[] {
  return CLAVES.flatMap(metrica => {
    const valor = media(partidas.map(p => p.metricas[metrica]));
    return valor == null ? [] : [{ metrica, valor, meta: metas[metrica], dist: distancia(metrica, valor, metas[metrica]) }];
  }).sort((a, b) => a.dist - b.dist);
}

export const MINIMO = 5;
/** Qué cambia entre ganar y perder. Hace falta un mínimo de cada para no leer ruido */
export function ganarPerder(partidas: Partida[]) {
  const g = partidas.filter(p => p.gana), d = partidas.filter(p => !p.gana);
  if (g.length < MINIMO || d.length < MINIMO) return null;
  return CLAVES.flatMap(metrica => {
    const a = media(g.map(p => p.metricas[metrica])), b = media(d.map(p => p.metricas[metrica]));
    return a == null || b == null ? [] : [{ metrica, gana: a, pierde: b, dist: distancia(metrica, a, b) }];
  }).sort((x, y) => Math.abs(y.dist) - Math.abs(x.dist));
}

export function ventajas(partidas: Partida[]) {
  const con = partidas.filter(p => p.metricas.oro15 != null);
  const grupo = (f: (o: number) => boolean) => { const g = con.filter(p => f(p.metricas.oro15!)); return { n: g.length, wr: wr(g) }; };
  return { delante: grupo(o => o >= 500), igual: grupo(o => Math.abs(o) < 500), detras: grupo(o => o <= -500) };
}

export const DESCANSO = 90 * 60_000;
export const fin = (p: Partida) => p.fecha + p.dur * 1000;
export function sesiones(partidas: Partida[]): Partida[][] {
  const r: Partida[][] = [];
  for (const p of recientes(partidas).reverse()) {
    const s = r.at(-1);
    if (s && p.fecha - fin(s.at(-1)!) < DESCANSO) s.push(p); else r.push([p]);
  }
  return r;
}
/** Winrate de la 1.ª, 2.ª, 3.ª… partida de cada sesión; de la 5.ª en adelante van juntas */
export function porOrden(partidas: Partida[]) {
  const g: Partida[][] = [[], [], [], [], []];
  for (const s of sesiones(partidas)) s.forEach((p, i) => g[Math.min(i, 4)].push(p));
  return g.map((p, i) => ({ nombre: i === 4 ? '5.ª o más' : `${i + 1}.ª`, n: p.length, wr: wr(p) }));
}
/** Derrotas seguidas en la sesión abierta; 0 si ya has descansado */
export function rachaMala(partidas: Partida[], ahora: number) {
  const s = sesiones(partidas).at(-1);
  if (!s || ahora - fin(s.at(-1)!) > DESCANSO) return 0;
  const i = s.findLastIndex(p => p.gana);
  return s.length - 1 - i;
}

export function porCampeon(partidas: Partida[]) {
  const g = Map.groupBy(partidas, p => p.campeon);
  // se acerca al 50 % con pocas partidas, para que un 2 de 2 no salga el primero
  return [...g].map(([campeon, p]) => ({ campeon, n: p.length, wr: wr(p)!, peso: (p.filter(x => x.gana).length + 5) / (p.length + 10) }))
    .sort((a, b) => b.peso - a.peso || b.n - a.n);
}

export function lunes(ahora: number) {
  const d = new Date(ahora);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  return d.getTime();
}
export function progreso(m: Meta, partidas: Partida[], ahora: number) {
  const p = partidas.filter(x => x.rol === m.rol && x.fecha >= lunes(ahora) && x.metricas[m.metrica] != null);
  return { hechas: p.filter(x => distancia(m.metrica, x.metricas[m.metrica]!, m.valor) >= 0).length, jugadas: p.length };
}
export function errores(partidas: Partida[], diario: Record<string, Diario>) {
  const g = new Map<string, number>();
  for (const p of partidas) { const e = diario[p.id]?.error; if (e) g.set(e, (g.get(e) ?? 0) + 1); }
  return [...g].map(([nombre, n]) => ({ nombre, n })).sort((a, b) => b.n - a.n);
}

const TIERS = ['IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND'];
export const TIER: Record<string, string> = { IRON: 'Hierro', BRONZE: 'Bronce', SILVER: 'Plata', GOLD: 'Oro', PLATINUM: 'Platino',
  EMERALD: 'Esmeralda', DIAMOND: 'Diamante', MASTER: 'Maestro', GRANDMASTER: 'Gran Maestro', CHALLENGER: 'Aspirante' };
/** LP en una sola escala, contando 100 por división, para poder dibujarlos */
export function lpTotal(tier: string, division: string, lp: number) {
  const i = TIERS.indexOf(tier);
  return i < 0 ? TIERS.length * 400 + lp : i * 400 + (3 - ['I', 'II', 'III', 'IV'].indexOf(division)) * 100 + lp;
}
export function nombreTotal(total: number) {
  const i = Math.floor(total / 400);
  if (i >= TIERS.length) return `Maestro ${total - TIERS.length * 400} LP`;
  return `${TIER[TIERS[i]]} ${['IV', 'III', 'II', 'I'][Math.floor(total % 400 / 100)]}`;
}
export function leerRango(j: any, fecha: number): Rango | null {
  const q = j?.queueMap?.RANKED_SOLO_5x5;
  if (!q || !TIER[q.tier]) return null;
  return { fecha, tier: q.tier, division: q.division, lp: q.leaguePoints, total: lpTotal(q.tier, q.division, q.leaguePoints) };
}

export const llano = (t: string) => t.normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
type Campeones = Record<string, { nombre: string; alias: string }>;
/** Todos por orden alfabético y una vez cada uno: el cliente puede traer el mismo nombre con otro número, y el bueno es el más bajo */
export function listaCampeones(l: Campeones): [number, string][] {
  const m = new Map<string, [number, string]>();
  for (const [k, c] of Object.entries(l)) { const n = Number(k), x = m.get(llano(c.nombre)); if (!x || n < x[0]) m.set(llano(c.nombre), [n, c.nombre]); }
  return [...m.values()].sort((a, b) => a[1].localeCompare(b[1], 'es'));
}
/** Tus campeones sin repetidos y por orden alfabético */
export function ordenarPool(pool: number[], l: Campeones): number[] {
  const todos = listaCampeones(l), orden = new Map(todos.map(([id], i) => [id, i])), porNombre = new Map(todos.map(([id, n]) => [llano(n), id]));
  const bueno = (c: number) => l[c] ? porNombre.get(llano(l[c].nombre))! : c;
  return [...new Set(pool.map(bueno))].sort((a, b) => (orden.get(a) ?? Infinity) - (orden.get(b) ?? Infinity) || 0);
}
/** Lo que encaja con lo escrito, sin mirar tildes, espacios ni apóstrofos. Primero los que empiezan así */
export function buscarCampeon(texto: string, l: Campeones, fuera: number[] = []): [number, string][] {
  const t = llano(texto);
  if (!t) return [];
  const nota = ([id, n]: [number, string]) => llano(n) === t ? 0 : llano(n).startsWith(t) ? 1 : n.split(/[\s'.]+/).some(x => llano(x).startsWith(t)) ? 2 : llano(n).includes(t) || llano(l[id].alias).startsWith(t) ? 3 : 9;
  return listaCampeones(l).filter(x => !fuera.includes(x[0]) && nota(x) < 9).sort((a, b) => nota(a) - nota(b));
}
