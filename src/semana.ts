import { lunes, media } from './analisis';
import { CLAVES, distancia } from './metricas';
import { FALLOS, medibles, veces, type Fallo } from './objetivo';
import type { Diario, Marca, Metrica, MiRol, Partida } from './tipos';

// El resumen de una semana: cómo ha ido contra la anterior, qué has apuntado tú y la única cosa en la que centrarte

export const TEMAS = ['Pillado solo', 'Mala pelea', 'Mala gestión de oleadas', 'Mal recall', 'Objetivo perdido', 'Tilt', 'Draft', 'Nada grave'];
/** Lo que apuntas tú y mide también el repaso */
const MISMO: Record<string, Fallo> = { 'Pillado solo': 'pillado', 'Mala pelea': 'pelea', 'Mala gestión de oleadas': 'farmeo', 'Mal recall': 'parado' };
/** El fallo dicho como fallo, para las listas */
export const PASA: Record<Fallo, string> = { gank: 'Te pilla su jungla', duelo: 'Pierdes el 1 contra 1', pillado: 'Te pillan solo', seguidas: 'Mueres dos veces seguidas', torre: 'Mueres a torres o minions', pelea: 'Mueres en peleas que no ganáis', oro: 'Pierdes oro sin pelear', farmeo: 'Dejas de coger minions', parado: 'Juegas con el oro sin gastar' };
export const BASTANTES = 3; // con menos partidas no se saca nada en claro

export interface Datos { partidas: Partida[]; marcas: Record<string, Marca[]>; diario: Record<string, Diario> }
export interface Foco { clave: Fallo; falla: number; de: number; /** partidas en las que lo has apuntado tú */ propias: number; peor: { id: number; t: number } | null }
export interface Semana {
  de: number; a: number; n: number; ganadas: number; antes: { n: number; ganadas: number };
  /** de lo que más ha mejorado a lo que más ha empeorado */
  metricas: { metrica: Metrica; ahora: number; antes: number; dist: number }[];
  fallos: { clave: Fallo; falla: number; de: number }[];
  notas: { partida: Partida; marca: Marca }[];
  foco: Foco | null;
  /** lo que tocaba según la semana anterior, y si se ha notado */
  tocaba: { clave: Fallo; antes: number; deAntes: number; ahora: number; deAhora: number; va: 'mejor' | 'peor' | 'igual' } | null;
}

/** El lunes de «n» semanas más allá. Pasa por mediodía para que no lo mueva el cambio de hora */
export const otroLunes = (de: number, n: number) => { const d = new Date(de); d.setDate(d.getDate() + n * 7); d.setHours(12); return lunes(d.getTime()); };
const dentro = (l: Partida[], de: number) => l.filter(p => p.fecha >= de && p.fecha < otroLunes(de, 1));

function apuntado(p: Partida, x: Datos): Set<Fallo> {
  const temas = [x.diario[p.id]?.error, ...(x.marcas[p.id] ?? []).map(m => m.tema)];
  return new Set(temas.flatMap(t => t && MISMO[t] ? [MISMO[t]] : []));
}
function focoDe(l: Partida[], x: Datos): Foco | null {
  if (l.length < BASTANTES) return null;
  const pesa = (p: Partida, k: Fallo) => p.repaso?.total?.[k]?.peso ?? p.repaso?.mal.filter(j => j.clave === k).reduce((s, j) => s + j.peso, 0) ?? 0;
  const r = (Object.keys(FALLOS) as Fallo[]).map(clave => {
    const con = l.filter(p => veces(p, clave)), propias = l.filter(p => apuntado(p, x).has(clave)).length;
    // si además lo has visto tú, cuenta más
    return { clave, falla: con.length, de: l.length, propias, coste: l.reduce((s, p) => s + pesa(p, clave), 0) * FALLOS[clave].control + propias * 3, con };
  }).filter(f => f.falla >= 2 || f.propias >= 2).sort((a, b) => b.coste - a.coste)[0];
  if (!r) return null;
  const peor = r.con.flatMap(p => p.repaso!.mal.filter(j => j.clave === r.clave).map(j => ({ id: p.id, t: j.t, peso: j.peso }))).sort((a, b) => b.peso - a.peso)[0];
  return { clave: r.clave, falla: r.falla, de: r.de, propias: r.propias, peor: peor ? { id: peor.id, t: peor.t } : null };
}

const va = (baja: number) => Math.abs(baja) < .15 ? 'igual' : baja > 0 ? 'mejor' : 'peor'; // una partida más o menos no dice nada
export function resumir(x: Datos, rol: MiRol, de: number): Semana {
  const suyas = x.partidas.filter(p => p.rol === rol), l = dentro(suyas, de).sort((a, b) => a.fecha - b.fecha), v = dentro(suyas, otroLunes(de, -1)), sirven = medibles(l, rol), previas = medibles(v, rol);
  const metricas = l.length < BASTANTES || v.length < BASTANTES ? [] : CLAVES.flatMap(metrica => {
    const ahora = media(l.map(p => p.metricas[metrica])), antes = media(v.map(p => p.metricas[metrica]));
    return ahora == null || antes == null ? [] : [{ metrica, ahora, antes, dist: distancia(metrica, ahora, antes) }];
  }).sort((a, b) => b.dist - a.dist);
  const fallos = (Object.keys(FALLOS) as Fallo[]).map(clave => ({ clave, falla: sirven.filter(p => veces(p, clave)).length, de: sirven.length })).filter(f => f.falla).sort((a, b) => b.falla - a.falla);
  const f = focoDe(previas, x), ahora = f ? sirven.filter(p => veces(p, f.clave)).length : 0;
  return { de, a: otroLunes(de, 1), n: l.length, ganadas: l.filter(p => p.gana).length, antes: { n: v.length, ganadas: v.filter(p => p.gana).length }, metricas, fallos,
    notas: l.flatMap(partida => [...(x.marcas[partida.id] ?? [])].sort((a, b) => a.t - b.t).map(marca => ({ partida, marca }))),
    foco: focoDe(sirven, x),
    tocaba: f && sirven.length >= BASTANTES ? { clave: f.clave, antes: f.falla, deAntes: f.de, ahora, deAhora: sirven.length, va: va(f.falla / f.de - ahora / sirven.length) } : null };
}
/** Igual que antes si la diferencia no llega a un cuarto de lo que se nota */
export const cambio = (m: Semana['metricas'][number]): 'mejor' | 'peor' | 'igual' => Math.abs(m.dist) < .25 ? 'igual' : m.dist > 0 ? 'mejor' : 'peor';
