import type { Rol } from './tipos';

// Los tres counters de cada top, de la tabla «Toplane counterpick» de CherkessADC. Es la opinión de quien la hizo, sin porcentajes:
// donde hay cifras del parche mandan ellas, y esto completa los cruces de los que no las hay
export const COUNTERS: Record<number, number[]> = {
  54: [36, 517, 31], 41: [10, 240, 133], 14: [114, 887, 240], 17: [34, 157, 2], 777: [24, 58, 6], 799: [58, 19, 78], 36: [777, 887, 240], 79: [83, 36, 27],
  266: [39, 54, 27], 897: [10, 80, 27], 106: [240, 17, 24], 75: [420, 86, 240], 24: [86, 27, 78], 39: [78, 54, 24], 98: [74, 420, 266], 23: [54, 75, 133],
  126: [54, 240, 36], 150: [54, 39, 517], 80: [54, 78, 79], 31: [114, 887, 10], 86: [10, 164, 67], 82: [27, 19, 238], 84: [3, 14, 133], 27: [67, 17, 133],
  122: [133, 36, 17], 875: [27, 58, 67], 887: [114, 84, 777], 83: [19, 27, 23], 58: [133, 240, 98], 904: [78, 17, 27], 92: [58, 31, 133], 10: [39, 24, 80],
  164: [17, 98, 58], 516: [82, 114, 10], 157: [58, 92, 80], 6: [2, 17, 420], 114: [78, 19, 10], 2: [240, 23, 420], 85: [3, 36, 14], 67: [54, 39, 80],
};
export const DE_QUIEN = 'CherkessADC';
/** Quién le hace daño a uno. Solo hay de top */
export const countersDe = (c: number, rol: Rol): number[] => rol === 'TOP' ? COUNTERS[c] ?? [] : [];
export const esCounter = (de: number, c: number, rol: Rol): boolean => countersDe(c, rol).includes(de);
/** A quién se los hace él */
export const counterea = (de: number, rol: Rol): number[] => rol === 'TOP' ? Object.keys(COUNTERS).map(Number).filter(c => COUNTERS[c].includes(de)) : [];
