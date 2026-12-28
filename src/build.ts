import { enPalabras, type Costumbre } from './costumbre';
import { modaDe, parcheDe } from './cruces';
import { encajes, modosDe } from './variantes';
import type { Rival } from './viva';
import type { Build, Ficha, Objeto, Partida, PiezaBuild, Rol } from './tipos';

// Qué objeto toca según tu campeón, a quién te enfrentas y qué le falta a tu equipo.
// Los objetos salen del cliente: si un parche quita uno, se salta solo; si mete uno nuevo, entra cuando se vea en tus partidas.

export type Necesidad = 'fisico' | 'magico' | 'ataques' | 'curas' | 'escudos' | 'tanques' | 'explosion' | 'cc' | 'aguantar';
export type Clase = 'critico' | 'impacto' | 'letal' | 'luchador' | 'tanque' | 'mago' | 'magoLuchador';
interface Efecto { sirve: Partial<Record<Necesidad, number>>; defensa?: boolean; grupo?: string; corta?: boolean }

const ARMADURA = 'penetración', HIDRA = 'hidra', VIDA = 'salvavidas', HOJA = 'hoja encantada', ARDE = 'inmolar', MAGIA = 'penetración mágica', MANA = 'maná', VELO = 'velo';
/** Para qué sirve cada objeto, de 0 a 4. Del mismo grupo solo se puede llevar uno */
export const EFECTOS: Record<number, Efecto> = {
  3036: { sirve: { tanques: 3 }, grupo: ARMADURA }, 3033: { sirve: { curas: 3.5, tanques: 1.5 }, grupo: ARMADURA, corta: true }, 6694: { sirve: { tanques: 3 }, grupo: ARMADURA },
  3302: { sirve: { tanques: 2.5 }, grupo: ARMADURA }, 3071: { sirve: { tanques: 2.5 }, grupo: ARMADURA },
  3153: { sirve: { tanques: 2.5 } }, 3161: { sirve: {} }, 6610: { sirve: {} }, 6692: { sirve: {} },
  3026: { sirve: { explosion: 2, fisico: 1.5 }, defensa: true }, 3139: { sirve: { cc: 2.5, magico: 1.5 }, defensa: true },
  3156: { sirve: { magico: 3.5 }, defensa: true, grupo: VIDA }, 6673: { sirve: { explosion: 3 }, defensa: true, grupo: VIDA }, 3053: { sirve: { explosion: 2, cc: 1 }, grupo: VIDA },
  3091: { sirve: { magico: 3, cc: 1 }, defensa: true }, 6333: { sirve: { fisico: 3, explosion: 1 }, defensa: true }, 6609: { sirve: { curas: 4 }, corta: true },
  6695: { sirve: { escudos: 4 } }, 3814: { sirve: { magico: 1, cc: 1.5 }, grupo: VELO },
  3074: { sirve: {}, grupo: HIDRA }, 3748: { sirve: { aguantar: 1 }, grupo: HIDRA }, 6631: { sirve: {}, grupo: HIDRA }, 6698: { sirve: {}, grupo: HIDRA },
  3078: { sirve: {}, grupo: HOJA }, 6662: { sirve: { fisico: 2 }, grupo: HOJA }, 3508: { sirve: {}, grupo: HOJA }, 3100: { sirve: {}, grupo: HOJA }, 2510: { sirve: {}, grupo: HOJA },
  3075: { sirve: { curas: 3, ataques: 2, fisico: 2 }, defensa: true, corta: true }, 3143: { sirve: { ataques: 2.5, fisico: 2 }, defensa: true }, 3110: { sirve: { ataques: 3, fisico: 1.5 }, defensa: true },
  3742: { sirve: { fisico: 2.5, aguantar: 1 }, defensa: true }, 2502: { sirve: { fisico: 2, aguantar: 1 }, defensa: true }, 3068: { sirve: { fisico: 1.5, aguantar: 1 }, defensa: true, grupo: ARDE },
  6664: { sirve: { magico: 2, aguantar: 1 }, defensa: true, grupo: ARDE }, 2504: { sirve: { magico: 4 }, defensa: true }, 3065: { sirve: { magico: 3 }, defensa: true },
  4401: { sirve: { magico: 3.5 }, defensa: true }, 8020: { sirve: { magico: 2 }, defensa: true }, 6665: { sirve: { aguantar: 2, fisico: 1, magico: 1 }, defensa: true }, 3084: { sirve: { aguantar: 1 } }, 3083: { sirve: {} },
  3157: { sirve: { fisico: 2.5, explosion: 2 }, defensa: true }, 3102: { sirve: { magico: 3, cc: 1 }, defensa: true, grupo: VELO }, 3165: { sirve: { curas: 4 }, corta: true },
  6653: { sirve: { tanques: 3 } }, 3135: { sirve: { tanques: 2 }, grupo: MAGIA }, 3137: { sirve: { tanques: 1.5 }, grupo: MAGIA }, 8010: { sirve: { tanques: 1.5 }, grupo: MAGIA },
  3003: { sirve: {}, grupo: MANA }, 3004: { sirve: {}, grupo: MANA },
};
/** Con los de un mismo grupo solo cabe uno, y cortar curas dos veces no suma */
export const gruposDe = (id: number): string[] => [EFECTOS[id]?.grupo, EFECTOS[id]?.corta ? 'cortar curas' : undefined].filter((g): g is string => !!g);
/** Lo que suele llevar cada tipo de campeón, con lo que vale de partida antes de mirar la partida */
const FONDO: Record<Clase, [number, number][]> = {
  critico: [[3031, 5], [3036, 4], [3072, 3.5], [3033, 2.5], [3046, 2.5], [3094, 2.5], [6673, 2], [3026, 2], [3085, 1.5], [3139, 1], [3156, 1], [3153, 1]],
  impacto: [[3124, 5], [3153, 5], [3302, 4], [6672, 3.5], [3091, 3], [3085, 2.5], [3026, 2], [3046, 1.5], [3139, 1.5], [3072, 1.5], [3033, .5]],
  letal: [[6694, 4], [3142, 3.5], [6697, 3.5], [6699, 3], [6696, 2.5], [3814, 2.5], [3026, 1.5], [3156, 1.5], [6609, 1], [6695, .5]],
  luchador: [[3053, 4], [6610, 3], [3071, 3], [3161, 3], [6333, 2.5], [6665, 2], [3156, 2], [3748, 2], [3026, 1.5], [6609, 1.5], [3742, 1.5], [3065, 1], [4401, 1], [3143, 1], [3075, .5], [3153, .5]],
  tanque: [[6665, 4.5], [3068, 3], [2502, 2.5], [3742, 2], [3084, 2], [3065, 2], [4401, 2], [2504, 2], [3143, 2], [3110, 2], [3075, 1.5], [6664, 1.5], [8020, 1.5]],
  mago: [[3089, 5], [4645, 4], [3157, 3], [3135, 3], [6653, 2.5], [3137, 2], [3102, 2], [4629, 2], [3116, 1.5], [4633, 1.5], [3165, .5]],
  magoLuchador: [[4633, 4], [3157, 3], [3116, 3], [6653, 3], [3089, 3], [4629, 2.5], [3135, 2], [3102, 1.5], [3065, 1], [3165, .5]],
};
const BOTAS: Record<Clase, number> = { critico: 3006, impacto: 3006, letal: 3158, luchador: 0, tanque: 0, mago: 3020, magoLuchador: 3020 }; // 0: según el rival
/** Base de cada campeón: tipo, primeros objetos, botas (0: según el rival) y otros que le van mejor de lo normal.
 *  Puesta a mano; tus partidas la van corrigiendo. Los seis primeros y los catorce ADC de serie están contrastados con las estadísticas de Esmeralda+ del 16.24 */
export const BASES: Record<number, [Clase, number[], number?, [number, number][]?]> = {
  39: ['luchador', [3153, 3181], 0, [[3091, 4], [6333, 3.5], [3026, 3], [2517, 2]]], 164: ['luchador', [3078, 3074], 0, [[6333, 4], [3026, 2.5]]], 777: ['critico', [3153, 6673, 3031], 3006, [[6333, 3.5]]],
  10: ['mago', [3115, 2510, 3089], 3009], 36: ['tanque', [3083, 3084, 3748], 3009, [[3065, 3.5]]], 82: ['magoLuchador', [3116, 4633, 6653], 0],
  // ADC
  222: ['critico', [2523, 3085, 3031]], 202: ['critico', [6697, 3046, 3031], 3009, [[3036, 6], [3094, 4.5]]], 145: ['impacto', [6672, 3124, 3302]], 81: ['letal', [3078, 3004, 3161], 3158, [[6694, 4.5]]], 51: ['critico', [3032, 3031, 3094]],
  22: ['critico', [2523, 3046, 3031], 3006, [[3085, 5], [3036, 4.5]]], 236: ['critico', [3508, 6675, 3031], 3008, [[3036, 5]]], 21: ['critico', [6676, 3031], 3009], 119: ['critico', [3072, 6676, 3031]], 18: ['critico', [3032, 3094, 3031]],
  67: ['impacto', [3153, 3124, 3302]], 96: ['impacto', [3153, 3124, 3302]], 110: ['impacto', [3032, 2501, 3085], 3006, [[3053, 5], [6665, 4.5], [3036, 4], [3026, 3], [3302, 1], [3091, 1], [3124, 0], [3153, 0], [6672, 0], [3046, 0]]], 429: ['impacto', [3153, 3124, 3302]], 29: ['critico', [3032, 3085, 3031]],
  15: ['critico', [3032, 6675, 3031], 3006, [[3036, 6]]], 360: ['critico', [6676, 3031, 3072]], 498: ['critico', [3032, 6675, 3031], 3006, [[3036, 6]]], 523: ['critico', [6676, 3031, 3036], 3006, [[3085, 5], [3046, 3.5]]], 895: ['critico', [3508, 3031, 3046]],
  901: ['critico', [3508, 3094, 3031], 3158], 804: ['critico', [3032, 3085, 3031], 3008, [[6672, 2.4]]], 221: ['critico', [3032, 3085, 3031]], 42: ['critico', [3508, 6676, 3031], 3008], 166: ['critico', [6676, 3031]], 235: ['critico', [6676, 3094, 3031], 3009],
  // top
  266: ['luchador', [6610, 3071]], 24: ['luchador', [3078, 6610]], 58: ['luchador', [6692, 3071]], 86: ['luchador', [6631, 3071]], 122: ['luchador', [6631, 3742]],
  875: ['luchador', [6631, 3053]], 114: ['luchador', [3074, 3078]], 92: ['luchador', [6692, 3071], 3158], 150: ['luchador', [3078, 3071]], 80: ['luchador', [6692, 3071]],
  83: ['luchador', [3078, 3161]], 420: ['luchador', [3071, 6610]], 6: ['luchador', [3071, 3748]], 48: ['luchador', [3078, 3153]], 2: ['luchador', [6631, 3071]], 62: ['luchador', [3078, 3071]],
  240: ['luchador', [3748, 3071]], 799: ['luchador', [6692, 3161]], 904: ['luchador', [3078, 6610]], 75: ['luchador', [3078, 6665]], 106: ['luchador', [3078, 6665]],
  157: ['critico', [3153, 3031]], 23: ['critico', [3074, 3031, 3046]], 41: ['critico', [3078, 6676, 3031], 3158], 133: ['critico', [6676, 3031]], 126: ['letal', [3004, 6692], 3158],
  516: ['tanque', [3068, 6665]], 897: ['tanque', [6662, 6665]], 54: ['tanque', [3068]], 14: ['tanque', [3068, 3084]], 98: ['tanque', [3748, 6665]], 78: ['tanque', [3068, 6665]],
  31: ['tanque', [3084, 6665]], 223: ['tanque', [3084, 6665]],
  27: ['magoLuchador', [3116, 6653]], 887: ['magoLuchador', [3115, 4633]], 68: ['magoLuchador', [6653, 3157]], 50: ['magoLuchador', [3116, 6653]], 517: ['magoLuchador', [4633, 3157]],
  85: ['mago', [3157, 4645]], 17: ['mago', [3115, 6653]], 8: ['mago', [3152, 4645]], 13: ['mago', [6657, 3003]], 84: ['mago', [3152, 3157]],
};
/** Abajo se los hacen de otra manera */
const BASES_BOT: Record<number, number[]> = { 157: [6673, 3031, 6333] };
/** Abajo tus ADC empiezan con Arco de Doran (16.24). A Yasuo la velocidad de ataque le acorta la Q: por eso también Grebas lo primero */
const ARCO = [1086, 'La que más se usa abajo ahora'] as [number, string];
const SALIDA_BOT: Record<number, [id: number, motivo: string]> = { 67: ARCO, 145: ARCO, 222: ARCO, 81: ARCO, 804: ARCO, 42: ARCO, 523: ARCO, 498: ARCO, 110: ARCO, 22: ARCO, 15: ARCO, 236: ARCO, 202: [1120, 'La lleva casi todo el mundo con Jhin: la velocidad de ataque no te sirve'], 157: [1086, 'La velocidad de ataque te acorta la Q'] }, BOTAS_BOT: Record<number, number> = { 157: 0 };
/** Arriba: con Yone la lleva el 85% (LoLalytics) */
const SALIDA_TOP: typeof SALIDA_BOT = { 777: [1086, 'La velocidad de ataque te acorta la Q'] };
// lo que la ficha del cliente no dice. 2 es mucho, 1 es algo
const CURAN: Record<number, number> = { 266: 2, 16: 2, 8: 2, 517: 2, 50: 2, 36: 2, 350: 2, 37: 1, 267: 1, 19: 2, 233: 2, 9: 1, 420: 1, 114: 1, 2: 1, 360: 1, 106: 1, 154: 1, 122: 1, 141: 1, 200: 1, 234: 1, 39: 1, 887: 1, 235: 1, 895: 1, 23: 1, 77: 1, 11: 1, 58: 1, 44: 1, 147: 1, 902: 1, 75: 1 };
const ESCUDAN: Record<number, number> = { 117: 2, 40: 2, 43: 2, 147: 2, 875: 2, 98: 1, 427: 2, 61: 1, 157: 1, 92: 1, 223: 2, 72: 1, 14: 2, 82: 2, 99: 1, 350: 1, 497: 1, 888: 1, 164: 1 };
const PEGAN = new Set([157, 777, 23, 11, 24, 39, 114, 200, 234, 887, 48, 10]);       // cuerpo a cuerpo que viven del básico
const NO_PEGAN = new Set([81, 202, 21, 901, 42, 104]);                          // tiradores que viven de habilidades
const MELES_CRITICO = new Set([157, 777, 23, 895]), SOLO_A_DISTANCIA = new Set([3085, 3094]);
/** El que va cuerpo a cuerpo no puede comprar algunos */
export const esMele = (id: number): boolean => MELES_CRITICO.has(id) || !A_DISTANCIA.has(id) && !['critico', 'impacto', 'letal'].includes(BASES[id]?.[0] ?? '');
export { SOLO_A_DISTANCIA };
export const A_DISTANCIA = new Set([85, 150, 126, 17, 133, 67, 10, 8, 13, 41, 50, 6, 68, 893, 112, 222]);
/** Cuántos objetos se hace cada uno antes de las botas mejoradas. Los demás, uno */
const BOTAS_EN: Record<number, number> = { 777: 0, 36: 2 };
export const COMPONENTES = { fisico: 3123, magico: 3916, tanque: 3076 }, SALIDA = { espada: 1055, escudo: 1054, anillo: 1056, pocion: 2003 };

const acotar = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const aguanta = (f?: Ficha) => !f ? 0 : f.roles[0] === 'tank' || f.aguante >= 3 ? 1 : f.roles.includes('tank') ? .6 : 0;
export const claseDe = (id: number, f?: Ficha): Clase => BASES[id]?.[0] ?? (!f ? 'luchador' : f.roles[0] === 'tank' ? 'tanque' : f.roles[0] === 'marksman' ? 'critico'
  : f.dano === 'magico' ? f.roles.includes('fighter') ? 'magoLuchador' : 'mago' : f.roles[0] === 'assassin' ? 'letal' : 'luchador');

export interface Entrada {
  mio: number; rol: Rol; rival: number; /** solo abajo: tu support y el suyo */ socio?: number; sop?: number; rivales: number[]; aliados: number[];
  fichas: Record<number, Ficha>; objetos: Record<number, Objeto>; partidas: Partida[]; puuid?: string; nombre: (id: number) => string;
  /** cómo van los rivales, ya en partida */ vivo?: Record<number, Rival>; /** la build que has elegido; sin ella, la que mejor encaje */ variante?: string; /** lo que cambias siempre */ costumbres?: Costumbre[];
}
interface Aprieta { cuanto: number; quien: number[] }

/** Cuánto aprieta cada cosa en esta partida, de 0 a 1, y por culpa de quién */
export function necesidades(x: Entrada): Record<Necesidad, Aprieta> {
  // al de tu línea lo sufres más; en partida cuenta sobre todo cómo va cada uno
  const { rivales: r, fichas, vivo } = x, peso = (c: number) => vivo ? (vivo[c]?.fuerza ?? 1) * (c === x.rival ? 1.2 : 1) : c === x.rival ? 1.6 : c && c === x.sop ? 1.3 : 1;
  const suma = (de: (c: number, f?: Ficha) => number, tope: number): Aprieta => {
    const l = r.map(c => ({ c, v: de(c, fichas[c]) * peso(c) })).filter(y => y.v > 0).sort((a, b) => b.v - a.v);
    return { cuanto: acotar(l.reduce((s, y) => s + y.v, 0) / tope), quien: l.map(y => y.c) };
  };
  // los que aún no han elegido cuentan como mitad y mitad
  const faltan = Math.max(0, 5 - r.length), pega = (c: number) => peso(c) * (fichas[c]?.roles[0] === 'tank' ? .6 : 1) * (fichas[c]?.roles[0] === 'support' ? .5 : 1);
  const total = r.reduce((s, c) => s + pega(c), 0) + faltan;
  const parte = (tipo: 'fisico' | 'magico'): Aprieta => {
    const v = (c: number) => fichas[c]?.dano === tipo ? 1 : !fichas[c] || fichas[c].dano === 'mixto' ? .5 : 0;
    return { cuanto: acotar((r.reduce((s, c) => s + v(c) * pega(c), 0) + faltan * .5) / total * 2 - .6), quien: r.filter(c => v(c) === 1) };
  };
  const conocidos = x.aliados.filter(c => fichas[c]), yo = fichas[x.mio];
  // en partida se ve lo que se están comprando contra lo tuyo; un tanque sin objetos aún no aguanta tanto
  const defensa = (c: number) => { const v = vivo![c]; return !v ? 0 : yo?.dano === 'magico' ? v.magica : yo?.dano === 'fisico' ? v.armadura : (v.armadura + v.magica) / 2; };
  const tanques = suma((c, f) => vivo ? (aguanta(f) * .6 + Math.min(1.2, defensa(c) / 3000)) / peso(c) : aguanta(f), 3);
  // si todo tu equipo pega de lo mismo, el rival se hace esa defensa y la penetración vale más
  if (yo && yo.dano !== 'mixto' && conocidos.length >= 3 && conocidos.every(c => fichas[c].dano === yo.dano || fichas[c].roles[0] === 'support')) tanques.cuanto = acotar(tanques.cuanto + .3);
  return {
    fisico: parte('fisico'), magico: parte('magico'), tanques,
    ataques: suma((c, f) => PEGAN.has(c) || f?.roles.includes('marksman') && !NO_PEGAN.has(c) ? 1 : 0, 3),
    curas: suma(c => CURAN[c] ?? 0, 4), escudos: suma(c => ESCUDAN[c] ?? 0, 5),
    explosion: suma((_c, f) => f?.roles[0] === 'assassin' ? 1 : f?.roles.includes('assassin') ? .6 : 0, 2.2),
    cc: suma((_c, f) => (f?.cc ?? 0) >= 3 ? 1 : (f?.cc ?? 0) === 2 ? .4 : 0, 3.5),
    aguantar: { cuanto: conocidos.length >= 2 && !conocidos.some(c => aguanta(fichas[c]) === 1) ? conocidos.length / 4 : 0, quien: [] },
  };
}

/** Qué se lleva ese campeón en ese rol en las partidas que tienes guardadas. Las ganadas pesan más */
export function vistos(partidas: Partida[], mio: number, rol: Rol, objetos: Record<number, Objeto>) {
  const m = new Map<number, number>();
  let n = 0, total = 0;
  for (const p of partidas) for (const [c, r, gana, ids] of p.builds ?? []) if (c === mio && r === rol) {
    const w = gana ? 1.25 : .75; n++; total += w;
    for (const id of new Set(ids)) if (EFECTOS[id] || objetos[id]?.final) m.set(id, (m.get(id) ?? 0) + w);
  }
  return { n, parte: (id: number) => total ? (m.get(id) ?? 0) / total : 0, ids: [...m.keys()] };
}

const MOTIVO: Record<Necesidad, (q: string) => string> = {
  fisico: q => `Mucho daño físico${q && `: ${q}`}`, magico: q => `Mucho daño mágico${q && `: ${q}`}`, ataques: q => `Viven del básico: ${q}`, curas: q => `Se curan: ${q}`,
  escudos: q => `Llevan escudos: ${q}`, tanques: q => q ? `Aguantan mucho: ${q}` : 'Tu equipo pega todo de lo mismo', explosion: q => `Te pueden reventar: ${q}`,
  cc: q => `Mucho control: ${q}`, aguantar: () => 'A tu equipo le falta alguien que aguante',
};
const CAMBIO: [Necesidad, string][] = [['magico', 'Si te revienta el daño mágico'], ['fisico', 'Si te revienta el daño físico'], ['curas', 'Si se curan demasiado'], ['tanques', 'Si no bajas a los tanques'],
  ['explosion', 'Si te matan de golpe'], ['cc', 'Si no te dejan moverte'], ['escudos', 'Si sus escudos lo paran todo']];

export function armar(x: Entrada): Build | null {
  const { objetos: O, mio, rol } = x, ficha = x.fichas[mio];
  if (!mio || rol === 'UTILITY' || !Object.keys(O).length || !BASES[mio] && !ficha) return null;
  const nec = necesidades(x), modos = encajes(x, nec), modo = (modos.find(m => m.v.id === x.variante) ?? modos[0])?.v;
  const clase = modo?.clase ?? claseDe(mio, ficha), [, suya, botasSuyas0, extra0] = BASES[mio] ?? [clase, clase === 'mago' ? [6655, 4645] : []];
  // los de sus otras builds del mismo estilo valen para rellenar
  const extra: [number, number][] = [...(modo?.clase ? [] : extra0 ?? []), ...(modo ? modos.filter(m => (m.v.clase ?? claseDe(mio, ficha)) === clase).flatMap(m => m.v.base.map(i => [i, Math.max(3, extra0?.find(e => e[0] === i)?.[1] ?? 0)] as [number, number])) : []), ...modo?.extra ?? []];
  const botasSuyas = modo?.botas ?? botasSuyas0, deSiempre = modo?.base ?? (rol === 'BOTTOM' && BASES_BOT[mio] || suya);
  // Mordekaiser cambia de primer objeto: Creagrietas para pelear cuerpo a cuerpo, Rylai para llegar a los que pegan de lejos
  const manda = (id: number) => x.costumbres?.find(c => !c.mala && c.de === id)?.a ?? id, puestas = new Set(x.costumbres?.filter(c => !c.mala).map(c => c.a));
  const base = [...new Set((mio === 82 && x.rival && !A_DISTANCIA.has(x.rival) && !['marksman', 'mage'].includes(x.fichas[x.rival]?.roles[0] ?? '') ? [4633, 3116, ...deSiempre.filter(i => i !== 4633 && i !== 3116)] : deSiempre).map(manda))];
  const moda = modaDe(mio), v = vistos(x.partidas, mio, rol, O), fe = v.n / (v.n + 5);
  const hay = (id: number) => !!O[id]?.tienda && !(MELES_CRITICO.has(mio) && SOLO_A_DISTANCIA.has(id));
  const quien = (n: Necesidad) => nec[n].quien.slice(0, 3).map(x.nombre).join(', ');
  const aporte = (id: number) => (Object.entries(EFECTOS[id]?.sirve ?? {}) as [Necesidad, number][]).map(([n, w]) => ({ n, v: w * nec[n].cuanto })).sort((a, b) => b.v - a.v);

  const fondo = new Map([...FONDO[clase], ...extra]);
  const candidatos = [...new Set([...base, ...fondo.keys(), ...v.ids, ...puestas, ...Object.keys(moda).map(Number)])].filter(id => hay(id) && !O[id].de?.includes(1001)).map(id => {
    const i = base.indexOf(id), f = v.parte(id), a = aporte(id);
    // lo que quitas siempre deja de salir y lo que pones tú entra
    let puntos = i >= 0 ? 8.5 - i * .5 - (f < .1 && !puestas.has(id) && !modo ? 4 * fe : 0) : fondo.get(id) ?? 0;
    // en un parche nuevo, lo que lleva todo el mundo entra aunque aquí no lo conozca
    if (i < 0 && moda[id] >= 12) puntos = Math.max(puntos, Math.min(7.5, 4 + moda[id] * .12));
    if (manda(id) !== id) puntos -= 8; else if (puestas.has(id) && i < 0) puntos += 6;
    puntos += 5 * f * fe + Math.min(5, a.reduce((s, y) => s + y.v, 0));
    // armadura contra un equipo mágico, o al revés: no, aunque sea de su base, salvo que la build ya se haya elegido por algo
    const s = EFECTOS[id]?.sirve;
    if (!(modo && i >= 0)) if (s?.fisico && !s.magico && nec.fisico.cuanto < .2 || s?.magico && !s.fisico && nec.magico.cuanto < .2) puntos -= 8;
    const motivo = puestas.has(id) ? 'Lo pones tú casi siempre' : a[0]?.v >= 1 ? MOTIVO[a[0].n](quien(a[0].n)) : f >= .4 && v.n >= 4 ? `Lo llevan ${Math.round(f * 100)} de cada 100 ${x.nombre(mio)} en tus partidas` : i >= 0 ? modo ? `Base de «${modo.nombre}»` : `Base de ${x.nombre(mio)}` : moda[id] >= 12 ? `De lo más llevado en el ${parcheDe()}` : 'Encaja con tu campeón';
    return { id, puntos, motivo, f };
  }).sort((a, b) => b.puntos - a.puntos);

  // los que hacen daño no se llenan de defensa: con un objeto basta, o dos si aprieta mucho
  const fragil = clase !== 'luchador' && clase !== 'tanque';
  const topeDefensa = !fragil ? 9 : nec.explosion.cuanto + nec.cc.cuanto > 1.2 ? 2 : 1;
  const huecos = rol === 'BOTTOM' ? 6 : 5; // el ADC lleva las botas aparte al completar su misión
  const elegidos: typeof candidatos = [], grupos = new Set<string>();
  let defensas = 0;
  for (const c of candidatos) {
    const defiende = EFECTOS[c.id]?.defensa && !base.includes(c.id);
    if (elegidos.length === huecos) break;
    if (gruposDe(c.id).some(g => grupos.has(g)) || defiende && defensas >= topeDefensa) continue;
    for (const g of gruposDe(c.id)) grupos.add(g);
    if (defiende) defensas++;
    elegidos.push(c);
  }
  // primero su base y en su orden, luego lo que pide la partida
  const orden = (id: number) => base.includes(id) ? base.indexOf(id) : 99;
  elegidos.sort((a, b) => orden(a.id) - orden(b.id) || b.puntos - a.puntos);
  const pieza = (id: number, motivo: string): PiezaBuild => ({ id, nombre: O[id].nombre, precio: O[id].precio, motivo });

  // botas
  const acero = nec.fisico.cuanto + nec.ataques.cuanto, mercurio = nec.magico.cuanto + nec.cc.cuanto;
  const deFabrica = botasSuyas ?? BOTAS[clase], fijas = deFabrica && manda(deFabrica), defensivas = acero >= mercurio ? 3047 : 3111;
  const bota = !fijas || !fragil && Math.max(acero, mercurio) > 1.6 ? defensivas : fijas;
  const porque = bota === 3047 ? MOTIVO[nec.ataques.cuanto > nec.fisico.cuanto ? 'ataques' : 'fisico'](quien(nec.ataques.cuanto > nec.fisico.cuanto ? 'ataques' : 'fisico'))
    : bota === 3111 ? MOTIVO[nec.cc.cuanto > nec.magico.cuanto ? 'cc' : 'magico'](quien(nec.cc.cuanto > nec.magico.cuanto ? 'cc' : 'magico')) : puestas.has(bota) ? 'Las pones tú casi siempre' : 'Las suyas de siempre';

  // cuándo: cada campeón tiene su momento, pero si su equipo no aprieta para tenerlas pueden esperar al tercer objeto, y si aprieta mucho se adelantan
  const conocidos5 = x.rivales.length >= 4, defiende3 = bota === defensivas && (bota === 3047 || bota === 3111), aprieta = Math.max(acero, mercurio);
  const suyo = (rol === 'BOTTOM' ? BOTAS_BOT[mio] : undefined) ?? BOTAS_EN[mio] ?? 1, botasEn = !conocidos5 || !defiende3 ? suyo : aprieta < 1 ? Math.max(2, suyo) : aprieta > 1.4 ? Math.min(1, suyo) : suyo;
  const cuando = ['Lo primero que se hace', '', 'Pueden esperar al tercer objeto'][botasEn];

  // salida: con daño mágico anillo; en top contra uno a distancia, escudo
  const magico = clase === 'mago' || clase === 'magoLuchador', lejos = rol === 'TOP' && (A_DISTANCIA.has(x.rival) || x.fichas[x.rival]?.roles[0] === 'marksman');
  const otra = rol === 'BOTTOM' ? SALIDA_BOT[mio] : rol === 'TOP' && !lejos ? SALIDA_TOP[mio] : undefined;
  const salida = rol === 'JUNGLE' ? [] : [otra && O[otra[0]]?.tienda ? pieza(...otra) : lejos ? pieza2(SALIDA.escudo, `${x.nombre(x.rival)} te pega de lejos`) : clase === 'tanque' ? pieza2(SALIDA.escudo, 'La normal de los tanques') : pieza2(magico ? SALIDA.anillo : SALIDA.espada, 'La normal de línea'), pieza2(SALIDA.pocion, '')];
  function pieza2(id: number, m: string) { return O[id] ? pieza(id, m) : null; }

  // core: su base y lo que casi siempre lleva la gente en tus partidas. Mínimo dos objetos y máximo tres
  const esCore = elegidos.filter(c => base.includes(c.id) || c.f * fe >= .5).slice(0, 3);
  for (const c of elegidos) if (esCore.length < 2 && !esCore.includes(c)) esCore.push(c);
  const huecosVar = elegidos.filter(c => !esCore.includes(c)).map(c => ({ ...c, otras: [] as PiezaBuild[] }));

  const cortan = [3033, 6609, 3075, 3165];
  // cada alternativa ocupa el hueco del que es incompatible con ella o, si no choca con nada, el que menos alternativas tenga
  const usados = new Set(elegidos.map(c => c.id)), gruposCore = new Set(esCore.flatMap(c => gruposDe(c.id)));
  const cabe = (id: number) => !usados.has(id) && !gruposDe(id).some(g => gruposCore.has(g));
  const chocan = (id: number) => huecosVar.filter(h => gruposDe(id).some(g => gruposDe(h.id).includes(g)));
  const vital = (h: { id: number }) => Number(nec.curas.cuanto >= .5 && cortan.includes(h.id)); // si se curan mucho, eso no se quita
  const poner = (id: number, motivo: string) => {
    const [choca, otro] = chocan(id);
    if (otro) return; // habría que quitar dos
    const h = choca ?? [...huecosVar].sort((a, b) => vital(a) - vital(b) || a.otras.length - b.otras.length || a.puntos - b.puntos)[0];
    if (h) { h.otras.push(pieza(id, motivo)); usados.add(id); }
  };
  const componente = COMPONENTES[clase === 'tanque' ? 'tanque' : magico ? 'magico' : 'fisico'];
  const pronto = nec.curas.cuanto >= .5 && O[componente]?.tienda ? pieza(componente, `Pronto, y lo mejoras luego. ${MOTIVO.curas(quien('curas'))}`) : null;
  for (const [n, cuando] of CAMBIO) {
    if (n === 'curas' && elegidos.some(c => cortan.includes(c.id))) continue;
    const c = candidatos.filter(y => cabe(y.id) && y.id !== 3153 && (EFECTOS[y.id]?.sirve[n] ?? 0) >= 1.5).sort((a, b) => EFECTOS[b.id].sirve[n]! - EFECTOS[a.id].sirve[n]! || b.puntos - a.puntos)[0];
    if (c) poner(c.id, cuando);
  }
  // que ningún hueco se quede sin alternativa
  for (let k = huecosVar.filter(h => !h.otras.length && !vital(h)).length; k > 0; k--) {
    const c = candidatos.find(y => cabe(y.id) && y.puntos >= 1 && !chocan(y.id).length);
    if (c) poner(c.id, 'También vale');
  }
  const mas = candidatos.filter(c => cabe(c.id) && c.puntos >= 1).slice(0, 6).map(c => pieza(c.id, c.motivo));
  const pide = (Object.keys(MOTIVO) as Necesidad[]).filter(n => nec[n].cuanto >= .45).sort((a, b) => nec[b].cuanto - nec[a].cuanto).map(n => MOTIVO[n](quien(n)));
  return { ...(modo ? { variante: modo.id, modos: modosDe(x, modos, modo.id) } : {}), mio, rival: x.rival, rol, salida: salida.filter((p): p is PiezaBuild => !!p), botas: O[bota]?.tienda ? pieza(bota, cuando ? `${porque}. ${cuando}` : porque) : null, botasEn, pronto,
    core: esCore.map(c => pieza(c.id, c.motivo)), variables: huecosVar.map(h => ({ ...pieza(h.id, h.motivo), otras: h.otras })), mas, pide: pide.slice(0, 5), ...(x.costumbres?.length ? { aprendido: x.costumbres.map(c => enPalabras(c, id => O[id]?.nombre ?? 'ese objeto')) } : {}), vistas: v.n, conocidos: x.rivales.length };
}

/** Todo lo que se compra, en orden: el corte de curas va tras el primer objeto y las botas mejoradas, cuando le tocan en esa partida */
export const ordenDe = (b: Build): PiezaBuild[] => {
  const l: PiezaBuild[] = [...b.core, ...b.variables], n = b.botasEn;
  return [...b.salida, ...l.slice(0, 1).flatMap(p => [...(b.botas && n === 0 ? [b.botas] : []), p, ...(b.botas && n === 1 ? [b.botas] : []), ...(b.pronto ? [b.pronto] : [])]),
    ...l.slice(1).flatMap((p, i) => [p, ...(b.botas && n === i + 2 ? [b.botas] : [])])];
};

/** items.json del cliente. «final» es que ya no se mejora: sirve para reconocer objetos nuevos en tus partidas */
export function leerObjetos(lista: any[]): Record<number, Objeto> {
  const r: Record<number, Objeto> = {};
  for (const o of Array.isArray(lista) ? lista : []) {
    const precio = o.priceTotal ?? o.price ?? 0, tienda = o.inStore !== false && precio > 0 && !o.requiredChampion && !o.requiredAlly;
    if (o.id > 0 && o.id < 10000) r[o.id] = { nombre: o.name, precio, tienda, final: tienda && precio >= 2200 && !o.to?.length, icono: o.iconPath ?? '', de: Array.isArray(o.from) ? o.from.map(Number) : [] };
  }
  return r;
}
export function leerFicha(j: any): Ficha {
  const t = String(j?.tacticalInfo?.damageType ?? ''), roles: string[] = j?.roles ?? [];
  return { dano: /magic/i.test(t) ? 'magico' : /physical/i.test(t) ? 'fisico' : /mixed/i.test(t) ? 'mixto' : roles[0] === 'mage' || roles[0] === 'support' ? 'magico' : 'fisico',
    roles, aguante: j?.playstyleInfo?.durability ?? 0, cc: j?.playstyleInfo?.crowdControl ?? 0,
    habilidades: Object.fromEntries([['P', { nombre: j?.passive?.name ?? '', segundos: 0 }], ...(j?.spells ?? []).map((s: any) => [String(s.spellKey ?? '').toUpperCase(), { nombre: s.name ?? '', segundos: Math.round(Number(s.cooldownCoefficients?.[0]) || 0) }])]) };
}

const UID = 'a70e1c00-e10a-4b1d-9a11-a70e1c0be100';
/** Deja intactos los conjuntos del jugador y pone el nuestro, siempre el mismo, delante */
export function conjuntos(actual: any, b: Build, titulo: string, sinBotas = false) {
  if (sinBotas) b = { ...b, botas: null, salida: b.salida.filter(p => p.id !== 1001) }; // te las regala Calzado mágico
  if (!Array.isArray(actual?.itemSets)) throw Error('El cliente no ha dado tus conjuntos de objetos.');
  const bloque = (type: string, l: PiezaBuild[]) => ({ type, hideIfSummonerSpell: '', showIfSummonerSpell: '', items: l.map(p => ({ id: String(p.id), count: 1 })) });
  const blocks = [bloque('Salida', b.salida), bloque('Core, en orden', ordenDe({ ...b, salida: [], variables: [] })), bloque('Pueden variar, en orden', b.variables),
    ...b.variables.flatMap(v => v.otras.map(o => bloque(`${o.motivo}, en vez de ${v.nombre}`, [o])))].filter(x => x.items.length);
  return { ...actual, itemSets: [{ uid: UID, title: titulo.slice(0, 75), mode: 'any', map: 'any', type: 'custom', sortrank: 0, startedFrom: 'blank',
    associatedChampions: [b.mio], associatedMaps: [11], blocks, preferredItemSlots: [] }, ...actual.itemSets.filter((s: any) => s.uid !== UID)] };
}
