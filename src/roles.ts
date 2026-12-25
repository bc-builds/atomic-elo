import { SITIOS } from './sitios';
import type { Draft, Partida, RivalDraft, Rol } from './tipos';

export const ROLES: Rol[] = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'];
const NOMBRES: Record<string, Rol> = { top: 'TOP', jungle: 'JUNGLE', middle: 'MIDDLE', mid: 'MIDDLE', bottom: 'BOTTOM', bot: 'BOTTOM', utility: 'UTILITY', support: 'UTILITY' };
export const aRol = (x: unknown): Rol | null => NOMBRES[String(x ?? '').toLowerCase()] ?? null;

type Pesos = Record<Rol, number>;
/** Lo que se sabe de antes pesa como este número de partidas. Las cifras salen de miles, así que cuesta más moverlas que una lista de Riot */
const PESO_RIOT = 6, PESO_CIFRAS = 40;

/** Cuánto se juega cada campeón en cada rol, sumando a los demás de tus partidas. El tuyo no cuenta: que tú lleves Yasuo de ADC no dice dónde va el del rival */
export function contar(partidas: Partida[]): Map<number, Pesos> {
  const m = new Map<number, Pesos>();
  for (const p of partidas) for (const [c, r] of p.roles ?? []) {
    if (c === p.campeon) continue;
    let x = m.get(c);
    if (!x) m.set(c, x = { TOP: 0, JUNGLE: 0, MIDDLE: 0, BOTTOM: 0, UTILITY: 0 });
    x[r]++;
  }
  return m;
}
const MINIMO = .002;
let sitios: Record<string, number[]> = SITIOS;
/** Las del último parche, que se bajan solas. No valen si faltan campeones o las cuentas no salen */
export function ponSitios(x: unknown): boolean {
  if (!x || typeof x !== 'object') return false;
  const l = Object.entries(x);
  if (l.length < 150 || !l.every(([k, v]) => Number(k) > 0 && Array.isArray(v) && v.length === ROLES.length && v.every(n => typeof n === 'number' && n >= 0 && n <= 100) && Math.abs(v.reduce((a, b) => a + b, 0) - 100) <= 3)) return false;
  sitios = { ...SITIOS, ...x };
  return true;
}
export function probabilidades(campeon: number, vistas: Map<number, Pesos>, riot: Record<string, Rol[]>): Pesos {
  const v = vistas.get(campeon), n = v ? ROLES.reduce((s, r) => s + v[r], 0) : 0, pct = sitios[campeon], rec = riot[campeon] ?? [];
  // un campeón recién salido aún no tiene cifras: vale lo que diga Riot, y el primero de su lista pesa más
  const deRiot = (r: Rol) => { const i = rec.indexOf(r); return rec.length ? .02 + (i < 0 ? 0 : .9 * (rec.length - i) / (rec.length * (rec.length + 1) / 2)) : .2; };
  const peso = pct ? PESO_CIFRAS : PESO_RIOT;
  return Object.fromEntries(ROLES.map((r, i) => [r, ((v?.[r] ?? 0) + peso * (pct ? Math.max(MINIMO, pct[i] / 100) : deRiot(r))) / (n + peso)])) as Pesos;
}

/** Reparte los roles entre todo el equipo a la vez: un campeón flexible se coloca donde dejan hueco los demás */
export function repartir(equipo: { campeon: number; real: Rol | null }[], vistas: Map<number, Pesos>, riot: Record<string, Rol[]>): RivalDraft[] {
  const probs = equipo.map(e => e.real ? null : probabilidades(e.campeon, vistas, riot));
  const suma = equipo.map(() => ({ TOP: 0, JUNGLE: 0, MIDDLE: 0, BOTTOM: 0, UTILITY: 0 }));
  let mejor: Rol[] = [], tope = -1, total = 0;
  const probar = (i: number, usados: Rol[], p: number) => {
    if (i === equipo.length) {
      total += p;
      usados.forEach((r, k) => { suma[k][r] += p; });
      if (p > tope) { tope = p; mejor = usados; }
      return;
    }
    for (const r of equipo[i].real ? [equipo[i].real!] : ROLES) if (!usados.includes(r)) probar(i + 1, [...usados, r], p * (probs[i]?.[r] ?? 1));
  };
  probar(0, [], 1);
  if (tope < 0) return [];
  return equipo.map((e, i) => ({ campeon: e.campeon, rol: mejor[i], seguro: Math.round(suma[i][mejor[i]] / total * 100), real: !!e.real }))
    .sort((a, b) => ROLES.indexOf(a.rol) - ROLES.indexOf(b.rol));
}

/** Tu rival de línea: lo que marques a mano manda, salvo que el cliente ya haya dicho el rol de verdad */
export function rivalDe(d: Draft | null, rol: Rol, elegido: number): number {
  const x = d?.rivales.find(r => r.rol === rol);
  if (x?.real) return x.campeon;
  return elegido && (!d?.rivales.length || d.rivales.some(r => r.campeon === elegido)) ? elegido : x?.campeon ?? 0;
}
