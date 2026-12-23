import { csEsperados } from './vivo';
import type { Minutos, Partida } from './tipos';

// En qué momento se van los minions: cada minuto va a una fase y se compara lo que coges con lo que toca para tu meta.
// Se suma con signo: si dejas una oleada y luego la recoges bajo la torre, no la has perdido

export type Fase = 'linea' | 'base' | 'muerte' | 'despues';
export const FASES: Record<Fase, { nombre: string; tramo: string; consejo: string }> = {
  linea: { nombre: 'En línea', tramo: 'En línea', consejo: 'Se te escapan en la propia línea. No cambies golpes cuando un minion está a punto de morir y practica el último golpe bajo torre.' },
  base: { nombre: 'Al volver a base', tramo: 'Vuelta a base', consejo: 'Empuja la oleada hasta su torre antes de irte: la pierde él y tú llegas a la siguiente. Si no puedes empujarla, espera a la que lleva cañón.' },
  muerte: { nombre: 'Por morir', tramo: 'Tras morir', consejo: 'Cada muerte te cuesta una o dos oleadas además de la kill. Con la oleada empujada y sin ver a su jungla, retrocede.' },
  despues: { nombre: 'Después de línea', tramo: 'Después de línea', consejo: 'Entre objetivos hay oleadas libres. Coge la lateral segura antes de juntarte con tu equipo en vez de esperar con ellos.' },
};
export const LINEA = 14;
export interface Cuenta { min: number; yo: number; toca: number; /** lo que cogió tu rival en esos mismos minutos */ rival: number | null; pierde: number }
export interface Tramo extends Cuenta { fase: Fase; de: number; a: number }
export interface Reparto { fases: Record<Fase, Cuenta>; tramos: Tramo[]; /** hasta el final de la línea, sea por lo que sea */ linea: number; total: Cuenta }
type Meta = { csMin: number; cs10: number };

/** Los minions de cada minuto, sacados de la línea de tiempo del cliente */
export function leerMinutos(cuadros: any[], dur: number, yo: number, rival: number | null): Minutos | undefined {
  const en = (m: number, id: number) => cuadros.find(f => Math.round(f.timestamp / 60000) === m)?.participantFrames?.[id];
  const cs = (x: any) => (x.minionsKilled ?? 0) + (x.jungleMinionsKilled ?? 0), van: number[] = [], suyos: number[] = [], gastado: number[] = [];
  for (let m = 0; m * 60 <= dur; m++) { // el último cuadro es del final y no llega a un minuto entero
    const x = en(m, yo), y = rival == null ? null : en(m, rival);
    if (!x) break;
    van.push(cs(x)); gastado.push((x.totalGold ?? 0) - (x.currentGold ?? 0));
    if (y && suyos.length === m) suyos.push(cs(y));
  }
  if (van.length < 6) return;
  const compras = cuadros.flatMap(f => f.events ?? []).filter((e: any) => e.type === 'ITEM_PURCHASED' && e.participantId === yo).map((e: any) => e.timestamp / 1000).sort((a, b) => a - b);
  // sin compras apuntadas, se ve en qué minuto baja el oro
  const cuando = compras.length ? compras : gastado.flatMap((g, m) => m && g - gastado[m - 1] >= 300 ? [m * 60 - 30] : []);
  const bases = cuando.filter((t, i) => t > 100 && (!i || t - cuando[i - 1] > 45)).map(Math.round);
  return { yo: van, rival: suyos.length === van.length ? suyos : null, bases };
}

/** De qué es cada minuto. Manda la muerte, luego la vuelta a base y lo demás es línea o después */
function fasesDe(p: Partida, x: Minutos): Fase[] {
  const n = x.yo.length - 1, r = Array.from({ length: n }, (_, m): Fase => m < LINEA ? 'linea' : 'despues');
  const pinta = (de: number, a: number, f: Fase) => { for (let m = Math.max(1, Math.floor(de / 60)); m <= Math.floor(a / 60) && m < n; m++) r[m] = f; };
  // desde que te vas hasta que estás otra vez en la oleada; lo que compras muerto es de la muerte
  for (const t of x.bases) if (!p.muertes.some(k => t >= k.t && t - k.t <= 75)) pinta(t - 20, t + 45, 'base');
  for (const k of p.muertes) pinta(k.t, k.t + 45 + Math.min(40, k.t / 45), 'muerte');
  return r;
}

export function repartir(p: Partida, meta: Meta): Reparto | null {
  const x = p.minutos;
  if (!x) return null;
  const de = fasesDe(p, x), n = de.length;
  const cuenta = (ms: number[]): Cuenta => {
    const suma = (f: (m: number) => number) => ms.reduce((s, m) => s + f(m), 0);
    const yo = suma(m => x.yo[m + 1] - x.yo[m]), toca = suma(m => csEsperados((m + 1) * 60, meta) - csEsperados(m * 60, meta));
    return { min: ms.length, yo, toca, rival: x.rival && suma(m => x.rival![m + 1] - x.rival![m]), pierde: toca - yo };
  };
  const todos = [...de.keys()], fases = Object.fromEntries((Object.keys(FASES) as Fase[]).map(f => [f, cuenta(todos.filter(m => de[m] === f))])) as Reparto['fases'];
  // los ratos en que más se van: cada vuelta o muerte entera, y de línea o después, de tres en tres minutos
  const ratos: Tramo[] = [];
  for (let a = 0; a < n;) {
    let b = a; while (b < n && de[b] === de[a]) b++;
    const largo = de[a] === 'base' || de[a] === 'muerte' ? b - a : Math.min(3, b - a);
    for (let m = a; m + largo <= b; m++) ratos.push({ ...cuenta(todos.slice(m, m + largo)), fase: de[a], de: m, a: m + largo });
    a = b;
  }
  const tramos: Tramo[] = [];
  for (const t of ratos.filter(t => t.pierde >= 4).sort((a, b) => b.pierde - a.pierde)) if (tramos.length < 4 && !tramos.some(y => t.de < y.a && y.de < t.a)) tramos.push(t);
  return { fases, tramos: tramos.sort((a, b) => a.de - b.de), linea: cuenta(todos.filter(m => m < LINEA)).pierde, total: cuenta(todos) };
}

export interface Medias { n: number; /** minions que pierdes por partida, de más a menos */ fases: { fase: Fase; pierde: number }[]; rivales: { rival: number; n: number; linea: number }[] }
export function mediaFases(l: Partida[], meta: Meta): Medias | null {
  const con = l.flatMap(p => { const r = repartir(p, meta); return r ? [{ p, r }] : []; });
  if (con.length < 3) return null;
  const media = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length, por = new Map<number, number[]>();
  for (const { p, r } of con) if (p.rival) por.set(p.rival, [...(por.get(p.rival) ?? []), r.linea]);
  return { n: con.length, fases: (Object.keys(FASES) as Fase[]).map(fase => ({ fase, pierde: media(con.map(c => c.r.fases[fase].pierde)) })).sort((a, b) => b.pierde - a.pierde),
    rivales: [...por].filter(([, v]) => v.length > 1).map(([rival, v]) => ({ rival, n: v.length, linea: media(v) })).sort((a, b) => b.linea - a.linea) };
}
