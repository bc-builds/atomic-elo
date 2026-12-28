import type { Hechizo, Fuente } from './tipos';

// Hechizos de invocador: los de siempre de tu campeón, con Teleportar si la línea pinta mal. Van junto a las runas
export const DESTELLO = 4, TELE = 12, PRENDER = 14, EXTENUAR = 3, FANTASMAL = 6, APLASTAR = 11;
export type Lado = '' | 'D' | 'F';
export interface DatosHechizos { [id: number]: { nombre: string; icono: string } }

/** Los más usados en top a finales de 2026 (OP.GG, Mobalytics y Mobafire) */
export const HECHIZOS: Record<number, [number, number]> = { 39: [DESTELLO, PRENDER], 164: [DESTELLO, PRENDER], 777: [DESTELLO, EXTENUAR], 10: [DESTELLO, TELE], 36: [FANTASMAL, TELE], 82: [DESTELLO, PRENDER] };

export const BARRERA = 21;
/** Los más usados abajo en el 16.24 (OP.GG) */
export const HECHIZOS_BOT: Record<number, [number, number]> = { 67: [DESTELLO, BARRERA], 145: [DESTELLO, BARRERA], 222: [DESTELLO, BARRERA], 81: [DESTELLO, BARRERA], 804: [DESTELLO, BARRERA], 157: [DESTELLO, EXTENUAR], 42: [DESTELLO, EXTENUAR],
  523: [DESTELLO, BARRERA], 202: [DESTELLO, BARRERA], 498: [DESTELLO, BARRERA], 110: [DESTELLO, BARRERA], 22: [DESTELLO, BARRERA], 15: [DESTELLO, BARRERA], 236: [DESTELLO, BARRERA] };

/** Solo los de la Grieta */
export const leerHechizos = (l: any): DatosHechizos => Object.fromEntries((Array.isArray(l) ? l : []).filter((h: any) => !h.gameModes || h.gameModes.includes('CLASSIC')).map((h: any) => [h.id, { nombre: h.name, icono: h.iconPath ?? '' }]));

export function elegirHechizos(x: { base: number[] | undefined; propio: boolean; jungla: boolean; motivoLinea: string; tanque: string; D: DatosHechizos }): Hechizo[] | null {
  let ids = [...new Set(x.base ?? [])], motivo = '';
  if (x.propio && !ids.includes(TELE) && x.D[TELE] && (x.motivoLinea || x.tanque && ids.includes(EXTENUAR))) {
    ids = [ids[0], TELE];
    motivo = x.motivoLinea ? `${x.motivoLinea}: así vuelves a línea sin perder oleadas` : `Contra ${x.tanque} la Extenuación no decide nada`;
  }
  if (ids.length !== 2 || ids.some(i => !x.D[i]) || x.jungla !== ids.includes(APLASTAR)) return null;
  return ids.map(id => ({ id, nombre: x.D[id].nombre, motivo: id === TELE ? motivo : '' }));
}
/** [tecla D, tecla F]. Sin Destello, manda el Fantasmal; Teleportar se queda siempre en la otra */
export function colocar(ids: number[], lado: Lado, ahora?: number[] | null): [number, number] {
  const movil = ids.find(i => i === DESTELLO) ?? ids.find(i => i === FANTASMAL) ?? ids.find(i => i !== TELE && i !== APLASTAR) ?? ids[0], otro = ids.find(i => i !== movil)!;
  const enF = lado ? lado === 'F' : ahora?.[1] === DESTELLO;
  return enF ? [otro, movil] : [movil, otro];
}
const RUTA = '/lol-champ-select/v1/session/my-selection';
export const puestos = async (f: Fuente): Promise<[number, number]> => { const s = await f.get(RUTA); return [s.spell1Id, s.spell2Id]; };
export const iguales = (a: number[] | null | undefined, b: number[] | null | undefined) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
export async function ponerHechizos(f: Fuente, [spell1Id, spell2Id]: [number, number]): Promise<void> {
  await f.patch(RUTA, { spell1Id, spell2Id });
  if (!iguales(await puestos(f), [spell1Id, spell2Id])) throw Error('El cliente no ha aceptado los hechizos.');
}
