import { ordenDe } from './build';
import type { Build, Compra, Objeto, PiezaBuild } from './tipos';

// Con el oro que llevas y lo que ya tienes: cuánto falta para el siguiente objeto de tu build y qué te puedes llevar ya

type Objetos = Record<number, Objeto>;
export interface Llevo { itemID: number; count?: number; slot?: number }
const BOTAS = 1001, HUECOS = 6;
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

export function comprar(b: Build, llevo: Llevo[], oro: number, tiempo: number, O: Objetos): Compra | null {
  const quien = (id: number, precio: number) => ({ id, nombre: O[id]?.nombre ?? '', precio });
  const enBolsa = llevo.filter(x => (x.slot ?? 0) < HUECOS && O[x.itemID]?.precio > 0); // el talismán va aparte
  if (!enBolsa.length && tiempo < 120 && b.salida.length) {
    const coste = b.salida.reduce((s, p) => s + p.precio, 0), falta = Math.max(0, coste - oro);
    return { ...quien(b.salida[0].id, coste), oro, coste, falta, comprar: falta ? [] : b.salida.map(p => quien(p.id, p.precio)), lleno: false, luego: b.core[0]?.nombre ?? '' };
  }
  const quedan = pendientes(b, llevo, O);
  if (!quedan.length) return null;
  const nodo = (p: PiezaBuild) => arbol(O, p.id, bolsaDe(enBolsa)), pagado = (p: PiezaBuild) => p.precio - nodo(p).coste;
  // va en orden, salvo que ya tengas bastante metido en otro de los que quedan
  const otro = quedan.reduce((a, p) => pagado(p) > pagado(a) ? p : a), meta = pagado(otro) - pagado(quedan[0]) >= 900 ? otro : quedan[0];
  const n = nodo(meta), libres = HUECOS - enBolsa.length, luego = quedan.find(p => p !== meta);
  // gastar lo más posible, y a igualdad con menos piezas
  const mejor = (l: Cesta[], sitio: number) => l.filter(c => c.huecos <= sitio).sort((x, y) => y.oro - x.oro || x.ids.length - y.ids.length)[0];
  const todas = cestas(n, oro), c = mejor(todas, libres), lista = c.ids.map(x => quien(x.id, x.coste));
  if (c.ids[0]?.id === meta.id && luego) { // te llega entero: con lo que sobra se empieza el siguiente
    const usa = bolsaDe(enBolsa);
    arbol(O, meta.id, usa); // gasta de la bolsa lo que se junta
    lista.push(...mejor(cestas(arbol(O, luego.id, usa), oro - c.oro), libres - c.huecos).ids.map(x => quien(x.id, x.coste)));
  }
  return { ...quien(meta.id, meta.precio), oro, coste: n.coste, falta: Math.max(0, n.coste - oro), comprar: lista,
    lleno: !lista.length && todas.length > 1, luego: luego?.nombre ?? '' };
}
