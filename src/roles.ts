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
/** Dónde se juega cada campeón, de más a menos (T top, J jungla, M mid, A adc, S support). Riot no siempre lo da, y sin esto un jungla podía acabar en top. Del parche 26.24 */
const HABITUAL: Record<string, number[]> = {
  A: [15, 51, 81, 96, 119, 145, 202, 221, 222, 360, 429, 498, 523, 804, 895],
  AJ: [29],
  AM: [18, 42, 236, 901],
  AMT: [110],
  AS: [21, 22],
  AT: [67],
  J: [11, 20, 28, 56, 59, 76, 102, 113, 120, 121, 141, 200, 203, 254, 421, 876],
  JAM: [30],
  JM: [91, 131, 163, 234, 950],
  JS: [9, 32, 33, 35, 60, 427],
  JT: [5, 19, 48, 62, 64, 77, 104, 107, 233],
  JTM: [31],
  JTMS: [14, 79],
  JTS: [72, 78, 154],
  M: [38, 61, 103, 246, 268, 711],
  MA: [4, 55, 112, 136],
  MAS: [115, 910],
  MJ: [245],
  MJT: [105, 238, 517],
  MS: [1, 7, 90, 134, 142, 800],
  MSA: [45],
  MSJ: [518],
  MST: [3, 34],
  MT: [8, 84, 127, 166, 777, 893],
  MTA: [69, 157],
  S: [12, 16, 37, 40, 44, 53, 89, 111, 117, 201, 267, 350, 412, 432, 497, 526, 555, 888, 902],
  SA: [147, 235],
  SJ: [25, 143],
  SJM: [63],
  SJT: [57],
  SJTM: [80],
  SM: [99, 101],
  SMA: [50, 161],
  SMT: [43],
  ST: [26],
  T: [2, 6, 114, 150, 240, 420, 516],
  TJ: [24, 36, 75, 83, 86, 106, 122, 133, 266, 799, 904],
  TJM: [68, 82, 126, 887],
  TJMS: [805],
  TJS: [17, 164],
  TM: [10, 13, 23, 27, 39, 41, 58, 92],
  TMS: [85, 897],
  TS: [98, 875],
  TSA: [223],
  TSJM: [54],
  TSM: [74],
};
const LETRA: Record<string, Rol> = { T: 'TOP', J: 'JUNGLE', M: 'MIDDLE', A: 'BOTTOM', S: 'UTILITY' };
const SITIOS = new Map(Object.entries(HABITUAL).flatMap(([l, c]) => c.map(id => [id, [...l].map(x => LETRA[x])] as [number, Rol[]])));
export function probabilidades(campeon: number, vistas: Map<number, Pesos>, riot: Record<string, Rol[]>): Pesos {
  const v = vistas.get(campeon), rec = riot[campeon] ?? [], n = v ? ROLES.reduce((s, r) => s + v[r], 0) : 0;
  const sitios = SITIOS.get(campeon) ?? [];
  // el primero de la lista pesa más
  const de = (l: Rol[], r: Rol) => { const i = l.indexOf(r); return .02 + (i < 0 ? 0 : .9 * (l.length - i) / (l.length * (l.length + 1) / 2)); };
  const fuentes = [rec, sitios].filter(l => l.length), base = (r: Rol) => fuentes.length ? fuentes.reduce((s, l) => s + de(l, r), 0) / fuentes.length : .2;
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
