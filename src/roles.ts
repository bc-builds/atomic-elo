import type { Draft, Partida, RivalDraft, Rol } from './tipos';

export const ROLES: Rol[] = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'];
const NOMBRES: Record<string, Rol> = { top: 'TOP', jungle: 'JUNGLE', middle: 'MIDDLE', mid: 'MIDDLE', bottom: 'BOTTOM', bot: 'BOTTOM', utility: 'UTILITY', support: 'UTILITY' };
export const aRol = (x: unknown): Rol | null => NOMBRES[String(x ?? '').toLowerCase()] ?? null;

type Pesos = Record<Rol, number>;
/** Lo que dice Riot de cada campeón pesa como este número de partidas: con pocas vistas manda Riot, con muchas mandan ellas */
const PESO_RIOT = 6;

/** Cuánto se juega cada campeón en cada rol, sumando a los diez jugadores de tus partidas */
export function contar(partidas: Partida[]): Map<number, Pesos> {
  const m = new Map<number, Pesos>();
  for (const p of partidas) for (const [c, r] of p.roles ?? []) {
    let x = m.get(c);
    if (!x) m.set(c, x = { TOP: 0, JUNGLE: 0, MIDDLE: 0, BOTTOM: 0, UTILITY: 0 });
    x[r]++;
  }
  return m;
}
export function probabilidades(campeon: number, vistas: Map<number, Pesos>, riot: Record<string, Rol[]>): Pesos {
  const v = vistas.get(campeon), rec = riot[campeon] ?? [], n = v ? ROLES.reduce((s, r) => s + v[r], 0) : 0;
  const base = (r: Rol) => {
    if (!rec.length) return .2;
    const i = rec.indexOf(r), total = rec.length * (rec.length + 1) / 2; // el primero de la lista pesa más
    return .02 + (i < 0 ? 0 : .9 * (rec.length - i) / total);
  };
  return Object.fromEntries(ROLES.map(r => [r, ((v?.[r] ?? 0) + PESO_RIOT * base(r)) / (n + PESO_RIOT)])) as Pesos;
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
