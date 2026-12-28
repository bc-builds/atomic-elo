import { ordenDe } from './build';
import { cruceDe } from './cruces';
import type { Build, Compra, Objeto, PiezaBuild } from './tipos';

// Con el oro que llevas y lo que ya tienes: cuánto falta para el siguiente objeto de tu build y qué te puedes llevar ya

type Objetos = Record<number, Objeto>;
export interface Llevo { itemID: number; count?: number; slot?: number }
const BOTAS = 1001, REGALADAS = 2422, CALZADO = 8304, HUECOS = 6;
export const calzadoMagico = (pagina: any): boolean => !!pagina?.selectedPerkIds?.includes(CALZADO);
/** Con Calzado mágico te regalan las botas, y hasta entonces el juego no deja comprar ninguna */
export const botasGratis = (j: any): boolean => !!j?.activePlayer?.fullRunes?.generalRunes?.some((r: any) => r.id === CALZADO);
/** Estos cambian solos al cargarse, y el juego no los enlaza como mejora */
const CAMBIAN: Record<number, number> = { 3004: 3042, 3003: 3040, 3119: 3121 };

const lleva = (O: Objetos, id: number, dentro: number): boolean => (O[id]?.de ?? []).some(x => x === dentro || lleva(O, x, dentro));

/** Un objeto y sus componentes. «coste» es lo que queda por pagar y «gasta» los huecos que libera al juntarse */
interface Nodo { id: number; coste: number; gasta: number; tengo: boolean; hijos: Nodo[] }
function arbol(O: Objetos, id: number, bolsa: Map<number, number>): Nodo {
  const n = bolsa.get(id) ?? 0;
  if (n > 0) { bolsa.set(id, n - 1); return { id, coste: 0, gasta: 1, tengo: true, hijos: [] }; }
  const de = O[id]?.de ?? [];
  // primero los componentes caros: así una espada suelta no se cuenta dentro de algo que ya está hecho
  const hijos = [...de].sort((a, b) => (O[b]?.precio ?? 0) - (O[a]?.precio ?? 0)).map(h => arbol(O, h, bolsa));
  const base = Math.max(0, (O[id]?.precio ?? 0) - de.reduce((s, h) => s + (O[h]?.precio ?? 0), 0));
  return { id, coste: base + hijos.reduce((s, h) => s + h.coste, 0), gasta: hijos.reduce((s, h) => s + h.gasta, 0), tengo: false, hijos };
}

interface Cesta { ids: Nodo[]; oro: number; huecos: number }
/** Todas las compras posibles dentro de un objeto con ese oro */
function cestas(n: Nodo, oro: number): Cesta[] {
  const r: Cesta[] = [{ ids: [], oro: 0, huecos: 0 }];
  if (n.tengo) return r;
  if (n.coste <= oro) r.push({ ids: [n], oro: n.coste, huecos: 1 - n.gasta });
  return [...r, ...juntas(n.hijos, oro).filter(c => c.ids.length)];
}
const juntas = (l: Nodo[], oro: number): Cesta[] => l.reduce<Cesta[]>((ya, h) => ya.flatMap(a => cestas(h, oro - a.oro)
  .map(b => ({ ids: [...a.ids, ...b.ids], oro: a.oro + b.oro, huecos: a.huecos + b.huecos }))), [{ ids: [], oro: 0, huecos: 0 }]);

const bolsaDe = (l: Llevo[]) => { const m = new Map<number, number>(); for (const x of l) m.set(x.itemID, (m.get(x.itemID) ?? 0) + (x.count || 1)); return m; };

/** Lo que falta de la build, en orden, quitando lo que ya llevas o lo que has cambiado por otra cosa */
export function pendientes(b: Build, llevo: Llevo[], O: Objetos): PiezaBuild[] {
  const mios = [...new Set(llevo.map(x => x.itemID))];
  const es = (o: number, id: number) => o === id || CAMBIAN[id] === o || lleva(O, o, id);
  const hecho = (id: number) => mios.some(o => es(o, id));
  const quedan = ordenDe({ ...b, salida: [] }).filter(p => p === b.botas ? !mios.some(o => lleva(O, o, BOTAS))
    : !hecho(p.id) && !(b.variables.find(v => v === p)?.otras.some(o => hecho(o.id))));
  // si te has hecho algo que no estaba en la build, ocupa el hueco del último
  const previstos = [...b.core, ...b.variables, ...b.variables.flatMap(v => v.otras)];
  let fuera = mios.filter(o => O[o]?.final && !previstos.some(p => es(o, p.id))).length;
  return [...quedan].reverse().filter(p => !(fuera > 0 && b.variables.some(v => v === p) && fuera--)).reverse();
}

/** Cómo se compra cada campeón: «piezas» es el orden dentro de cada objeto, «calzar» cuántas piezas van antes de las botas básicas
 *  (null: no se compran sueltas) y «antes», lo que se coge primero aunque sea de otro objeto. Sale de sus guías, no se inventa en partida */
interface Manera { piezas: Record<number, number[]>; calzar: number | null; antes?: [number, number][] }
const MANERAS: Record<number, Manera> = {
  39: { calzar: 1, piezas: { 3153: [1053, 1043, 1037], 3181: [2021, 1037, 3066], 3091: [1043, 1057] } },   // Irelia: Cetro para aguantar la línea
  164: { calzar: 1, piezas: { 3078: [3057, 3044, 3051], 3074: [3077, 1053, 3133] } },                      // Camille: Brillo cuanto antes
  777: { calzar: 1, piezas: { 3153: [1043, 1053, 1037], 6673: [6670, 1037], 3031: [1038, 1037, 1018] } },  // Yone: Grebas y luego velocidad de ataque
  157: { calzar: 1, piezas: { 6673: [6670, 1037], 3031: [1038, 1037, 1018], 6333: [3133, 1037, 2019] } }, // Yasuo: Carcaj del mediodía antes que el Pico
  67: { calzar: 1, piezas: { 3153: [1053, 1043, 1037], 3124: [1043, 1037, 1052] } },                        // Vayne: Cetro para aguantar la línea
  145: { calzar: 1, piezas: { 6672: [6690, 1043, 3051], 3124: [1043, 1037, 1052] } },                      // Kai'Sa
  222: { calzar: 1, piezas: { 2523: [1037, 6670, 1036], 3085: [3086, 3144], 3031: [1038, 1037, 1018] } },  // Jinx
  81: { calzar: 1, piezas: { 3078: [3057, 3044, 3051], 3004: [3070, 3133, 1036] }, antes: [[3004, 3070]] }, // Ezreal: la Lágrima cuanto antes, que tarda en cargarse
  804: { calzar: 1, piezas: { 3032: [1038, 3144, 1036], 3085: [3086, 3144], 3031: [1038, 1037, 1018] } },  // Yunara
  42: { calzar: 1, piezas: { 3508: [3057, 3133, 1018], 6676: [3134, 1037, 1018], 3031: [1038, 1037, 1018] } }, // Corki: Brillo cuanto antes
  523: { calzar: 1, piezas: { 6676: [3134, 1037, 1018], 3031: [1038, 1037, 1018], 3036: [3035, 6670] } },  // Aphelios
  202: { calzar: 1, piezas: { 6697: [3134, 3133], 3046: [3086, 1042, 1042], 3031: [1038, 1037, 1018] } },  // Jhin
  498: { calzar: 1, piezas: { 3032: [1038, 3144, 1036], 6675: [3086, 1042, 1042], 3031: [1038, 1037, 1018] } }, // Xayah
  110: { calzar: 1, piezas: { 3032: [1038, 3144, 1036], 2501: [2021, 2021], 3085: [3086, 3144] } },        // Varus
  22: { calzar: 1, piezas: { 2523: [1037, 6670, 1036], 3046: [3086, 1042, 1042], 3031: [1038, 1037, 1018] } }, // Ashe
  15: { calzar: 1, piezas: { 3032: [1038, 3144, 1036], 6675: [3086, 1042, 1042], 3031: [1038, 1037, 1018] } }, // Sivir
  236: { calzar: 1, piezas: { 3508: [3057, 3133, 1018], 6675: [3086, 1042, 1042], 3031: [1038, 1037, 1018] } }, // Lucian: Brillo cuanto antes
  10: { calzar: 1, piezas: { 3115: [1043, 1026, 3108], 2510: [3057, 1026, 3067, 1042] } },                 // Kayle
  36: { calzar: null, piezas: { 3083: [1011, 1011, 3801], 3084: [1011, 1011, 3801], 3748: [3077, 1011, 2021] }, antes: [[3083, 1011], [3083, 1011], [3084, 1011]] }, // Mundo: tres cinturones
  82: { calzar: 1, piezas: { 4633: [3147, 3108], 3116: [1026, 1011, 1052], 6653: [3147, 2508] } },         // Mordekaiser
};
const manera = (b: Build): Manera => {
  const m = MANERAS[b.mio] ?? { calzar: 1, piezas: {} }, malo = (b.duelo ?? cruceDe(b.mio, b.rival) ?? 50) < 48;
  return b.mio === 777 && malo ? { ...m, antes: [[3153, 1053]] } : m; // en línea difícil, el Cetro antes que las Grebas
};

/** Una compra pequeña del camino. «de» es el objeto al que pertenece y «huecos», los que ocupa de más */
interface Paso { id: number; de: number; precio: number; huecos: number; fin: boolean; nodo: Nodo | null }
/** La build pieza a pieza: los componentes de cada objeto y luego el objeto */
function camino(orden: PiezaBuild[], b: Build, bolsa: Map<number, number>, O: Objetos, oro: number, enOrden: boolean): Paso[] {
  const r: Paso[] = [], m = manera(b), puestos = new Set<Nodo>();
  const arboles = orden.map(p => ({ p, n: arbol(O, p.id, bolsa) }));
  const pieza = (p: PiezaBuild, h: Nodo) => { if (h.tengo || puestos.has(h)) return; puestos.add(h); r.push({ id: h.id, de: p.id, precio: h.coste, huecos: 1 - h.gasta, fin: false, nodo: h }); };
  const botas = arboles.find(x => x.p === b.botas), basicas = botas?.n.hijos.find(h => h.id === BOTAS);
  let mias = 0;
  // cuentan también las piezas que ya llevas: si vuelves a base con una, tocan las botas
  for (const { p, n } of arboles.slice(0, 1)) if (p !== b.botas) mias = n.hijos.filter(h => h.tengo).length;
  if (!orden.includes(b.core[0])) mias = 9; // con un objeto hecho ya tocan
  const calzar = () => { if (botas && basicas && m.calzar != null && mias >= m.calzar) pieza(botas.p, basicas); };
  const entero = arboles[0].n.coste <= oro;
  if (!entero && enOrden) {
    const vez = new Map<string, number>();
    for (const [de, id] of m.antes ?? []) {
      const x = arboles.find(y => y.p.id === de), k = `${de}:${id}`, i = vez.get(k) ?? 0;
      vez.set(k, i + 1);
      // la que hace «i» de ese objeto, primero las que ya tienes
      const h = x?.n.hijos.filter(y => y.id === id).sort((a, c) => Number(c.tengo) - Number(a.tengo))[i];
      if (x && h) pieza(x.p, h);
    }
    if (arboles[0].p !== b.botas) calzar();
  }
  for (const { p, n } of arboles) {
    if (r.length > 14) break;
    const receta = m.piezas[p.id] ?? O[p.id]?.de ?? [], puesto = (h: Nodo) => { const i = receta.indexOf(h.id); return i < 0 ? 99 : i; };
    // lo que ya está empezado va primero; el resto, en el orden de tu campeón
    const empezado = (h: Nodo) => h.coste < (O[h.id]?.precio ?? 0) ? 0 : 1;
    const faltan = n.hijos.filter(h => !h.tengo).sort((x, y) => empezado(x) - empezado(y) || puesto(x) - puesto(y));
    for (const h of faltan) {
      pieza(p, h); mias++;
      if (p !== b.botas && !(entero && p === arboles[0].p)) calzar(); // si te llega el objeto entero, primero el objeto
    }
    r.push({ id: p.id, de: p.id, precio: n.coste - faltan.reduce((s, h) => s + h.coste, 0), huecos: 1 - n.gasta, fin: true, nodo: null });
    if (p !== b.botas) calzar();
  }
  return r;
}
/** Si te llega un objeto entero, sale el objeto y no sus piezas */
const juntar = (l: Paso[]) => l.filter(p => p.fin || !l.some(q => q.fin && q.de === p.de))
  .map(p => p.fin ? { ...p, precio: l.filter(q => q.de === p.de).reduce((s, q) => s + q.precio, 0) } : p);

export function comprar(b: Build, llevo: Llevo[], oro: number, tiempo: number, O: Objetos, gratis = false): Compra | null {
  llevo = llevo.map(x => x.itemID === REGALADAS ? { ...x, itemID: BOTAS } : x); // se mejoran igual que las normales
  const quien = (id: number, precio: number) => ({ id, nombre: O[id]?.nombre ?? '', precio });
  const enBolsa = llevo.filter(x => (x.slot ?? 0) < HUECOS && O[x.itemID]?.precio > 0); // el talismán va aparte
  // las de la misión de ADC van en su hueco: cuentan para la build, pero no ocupan sitio
  const mias = [...enBolsa, ...llevo.filter(x => (x.slot ?? 0) >= HUECOS && (x.itemID === BOTAS || lleva(O, x.itemID, BOTAS)))];
  if (!enBolsa.length && tiempo < 120 && b.salida.length) {
    const coste = b.salida.reduce((s, p) => s + p.precio, 0), falta = Math.max(0, coste - oro);
    return { ...quien(b.salida[0].id, coste), oro, coste, falta, comprar: falta ? [] : b.salida.map(p => quien(p.id, p.precio)), pasos: [], lleno: false };
  }
  const sinBotas = gratis && !llevo.some(x => x.itemID === BOTAS || lleva(O, x.itemID, BOTAS));
  const quedan = pendientes(b, llevo, O).filter(p => !(sinBotas && p === b.botas));
  if (!quedan.length) return null;
  const nodo = (p: PiezaBuild) => arbol(O, p.id, bolsaDe(mias)), pagado = (p: PiezaBuild) => p.precio - nodo(p).coste;
  // va en orden, salvo que ya tengas bastante metido en otro de los que quedan. Si el primero lo has puesto tú, manda ese
  const otro = quedan.reduce((a, p) => pagado(p) > pagado(a) ? p : a), meta = !quedan[0].antes && pagado(otro) - pagado(quedan[0]) >= 900 ? otro : quedan[0];
  const pasos = camino([meta, ...quedan.filter(p => p !== meta)], b, bolsaDe(mias), O, oro, meta === quedan[0]), libres = HUECOS - enBolsa.length;
  // si lo que toca no te llega ni a trozos, se adelanta lo siguiente que sí: volver a línea con el oro encima no sirve de nada
  for (let i = 0, queda = oro; i < pasos.length && i < 8; i++) {
    const p = pasos[i];
    if (p.precio > queda) {
      if (p.fin || !p.nodo || cestas(p.nodo, queda).length > 1) break;
      const j = pasos.findIndex((x, n) => n > i && n <= i + 4 && !x.fin && x.precio <= queda);
      if (j < 0) break;
      pasos.splice(i, 0, ...pasos.splice(j, 1));
    }
    queda -= pasos[i].precio;
  }
  let suma = 0;
  const sumas = pasos.map(p => suma += p.precio), llega = sumas.filter(s => s <= oro).length;
  const ocupa = (l: Paso[]) => juntar(l).reduce((s, p) => s + p.huecos, 0);
  let k = llega;
  while (k && ocupa(pasos.slice(0, k)) > libres) k--;
  const mios = pasos.slice(0, k), lista = juntar(mios).map(p => quien(p.id, p.precio)), sigue = pasos[k];
  // con lo que sobra, un trozo de la siguiente pieza: lo más caro que quepa
  let trozos = false;
  if (k === llega && sigue?.nodo) {
    const l = cestas(sigue.nodo, oro - (sumas[k - 1] ?? 0)), sitio = libres - ocupa(mios);
    const c = l.filter(c => c.huecos <= sitio).sort((x, y) => y.oro - x.oro || x.ids.length - y.ids.length)[0];
    lista.push(...(c?.ids ?? []).map(x => quien(x.id, x.coste)));
    trozos = l.length > 1;
  }
  const n = nodo(meta), van = new Set([...b.core, ...b.variables, ...(b.botas ? [b.botas] : [])].map(p => p.id));
  // la que toca es una propuesta: al lado, un par que también encajan
  const otras = meta === b.botas ? [] : [...(b.variables.find(p => p.id === meta.id)?.otras ?? []), ...b.mas].filter((p, i, l) => !van.has(p.id) && !llevo.some(x => x.itemID === p.id) && l.findIndex(q => q.id === p.id) === i).slice(0, 2).map(p => ({ id: p.id, nombre: p.nombre }));
  return { ...(otras.length ? { otras } : {}), ...quien(meta.id, meta.precio), oro, coste: n.coste, falta: Math.max(0, n.coste - oro), comprar: lista, lleno: !lista.length && (llega > 0 || trozos),
    pasos: pasos.flatMap((p, i) => sumas[i] > oro ? [{ ...quien(p.id, p.precio), falta: sumas[i] - oro }] : []).slice(0, 4) };
}
