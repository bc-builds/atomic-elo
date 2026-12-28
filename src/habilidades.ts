import type { Habilidades, Partida, Rol } from './tipos';
import { yoEnVivo } from './vivo';

// Qué habilidad subir. La de tus campeones va fija, contrastada en varias webs (parches 26.20 a 26.24); la del resto sale de los diez jugadores de tus partidas

type Tecla = 'Q' | 'W' | 'E' | 'R';
const TECLAS: Tecla[] = ['Q', 'W', 'E', 'R'];
/** Con cuál se empieza y cuál se sube antes al máximo. La R va siempre que se puede */
const SERIE: Record<number, [empieza: string, maximo: string]> = {
  39: ['QEW', 'QWE'], 164: ['QWE', 'QEW'], 777: ['QWE', 'QEW'], 10: ['EQW', 'EQW'], 36: ['QEW', 'QEW'], 82: ['QWE', 'QEW'],
  67: ['QWE', 'QWE'], 145: ['QEW', 'QEW'], 222: ['QWQE', 'QWE'], 81: ['QEW', 'QEW'], 804: ['QEW', 'QEW'], 157: ['QEW', 'QEW'], 42: ['EQW', 'QEW'], 202: ['QWE', 'QWE'], 498: ['QEW', 'EWQ'], 110: ['EWQ', 'QWE'], 22: ['WQE', 'WQE'], 15: ['WQE', 'QWE'], 236: ['QEW', 'QEW'],
};
// Udyr, Jayce, Elise, Nidalee y Aphelios las suben de otra manera: mejor no decir nada
const RAROS = new Set([77, 126, 60, 76, 523]);
export type Subida = [campeon: number, rol: Rol, gana: boolean, empieza: string, maximo: string];

/** Lo que subió cada uno de los diez. Vacío si la línea de tiempo no lo trae */
export function leerSubidas(frames: any[], gente: Map<number, [number, Rol, boolean]>): Subida[] {
  const de = new Map<number, Tecla[]>();
  for (const e of frames.flatMap(f => f.events ?? []).filter((e: any) => e.type === 'SKILL_LEVEL_UP' && e.levelUpType !== 'EVOLVE').sort((a: any, b: any) => a.timestamp - b.timestamp)) {
    const t = TECLAS[e.skillSlot - 1];
    if (t) de.set(e.participantId, [...de.get(e.participantId) ?? [], t]);
  }
  return [...de].flatMap(([id, l]): Subida[] => {
    const x = gente.get(id), n = (t: Tecla) => l.slice(0, 13).filter(y => y === t).length;
    if (!x || l.length < 9) return []; // con menos no se sabe qué sube antes
    const basicas = (['Q', 'W', 'E'] as Tecla[]).sort((a, b) => n(b) - n(a) || l.indexOf(a) - l.indexOf(b));
    return [[...x, l.slice(0, 3).join(''), basicas.join('')]];
  });
}

/** Cuál toca ahora con lo que llevas. Null si ya no queda nada que subir */
export function siguiente(lleva: Record<string, number>, nivel: number, empieza: string, maximo: string): Tecla | null {
  const n = (t: string) => lleva[t] ?? 0, puestos = TECLAS.reduce((s, t) => s + n(t), 0);
  const cabe = (t: string) => t === 'R' ? n('R') < (nivel >= 16 ? 3 : nivel >= 11 ? 2 : nivel >= 6 ? 1 : 0) : n(t) < Math.min(5, Math.ceil(nivel / 2));
  if (cabe('R')) return 'R';
  if (puestos < empieza.length) { // si has empezado por otra, la que falte de las primeras
    const quiere = [...empieza].find((t, i) => n(t) < [...empieza.slice(0, i + 1)].filter(x => x === t).length && cabe(t));
    if (quiere) return quiere as Tecla;
  }
  return ([...maximo].find(cabe) as Tecla) ?? null;
}
export function ordenEntero(empieza: string, maximo: string): string {
  const lleva: Record<string, number> = {}; let r = '';
  for (let n = 1; n <= 18; n++) { const t = siguiente(lleva, n, empieza, maximo); if (!t) break; lleva[t] = (lleva[t] ?? 0) + 1; r += t; }
  return r;
}

export function habilidadesDe(mio: number, rol: Rol | null, partidas: Partida[]): Habilidades | null {
  if (!mio || RAROS.has(mio)) return null;
  const fijo = SERIE[mio], pon = (empieza: string, maximo: string, vistas: number): Habilidades => ({ campeon: mio, empieza, maximo, orden: ordenEntero(empieza, maximo), vistas });
  if (fijo) return pon(...fijo, 0);
  const todas = partidas.flatMap(p => p.subidas ?? []).filter(s => s[0] === mio), suyas = todas.filter(s => s[1] === rol), l = suyas.length >= 3 ? suyas : todas;
  if (l.length < 3) return null;
  const votado = (de: (s: Subida) => string) => { const m = new Map<string, number>(); for (const s of l) m.set(de(s), (m.get(de(s)) ?? 0) + (s[2] ? 1.5 : 1)); return [...m].sort((a, b) => b[1] - a[1])[0][0]; };
  const maximo = votado(s => s[4]);
  return pon(votado(s => s[4] === maximo ? s[3] : '') || maximo, maximo, l.length);
}

/** En partida: cuál subir, y si ya tienes el punto */
export function subirAhora(j: any, h: Habilidades | null): { tecla: string; ya: boolean } | null {
  const a = j.activePlayer?.abilities, nivel = j.activePlayer?.level ?? yoEnVivo(j)?.level;
  if (!h || !a || !(nivel >= 1)) return null;
  const lleva = Object.fromEntries(TECLAS.map(t => [t, Number(a[t]?.abilityLevel) || 0])), puestos = TECLAS.reduce((s, t) => s + lleva[t], 0), ya = nivel > puestos;
  const tecla = siguiente(lleva, ya ? nivel : nivel + 1, h.empieza, h.maximo);
  return tecla && (ya || nivel < 18) ? { tecla, ya } : null;
}
