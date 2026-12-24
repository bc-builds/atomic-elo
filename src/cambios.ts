import { BASES, EFECTOS, esMele, SOLO_A_DISTANCIA } from './build';
import type { Build, Objeto, Opcion, PiezaBuild } from './tipos';

// Lo que cambias tú de la build. Se guarda qué quitas y qué pones, y se vuelve a aplicar cada vez que se recalcula: así aguanta aunque salgan más rivales

type Objetos = Record<number, Objeto>;
export interface Cambio { de: number; a: number; /** te lo propuso la app en partida */ consejo?: boolean }
const BOTAS = 1001;
export const esBota = (O: Objetos, id: number) => !!O[id]?.de.includes(BOTAS);
/** Dos del mismo grupo no caben a la vez. Cortar curas dos veces sí cabe, aunque no sume */
const choca = (a: number, b: number) => { const g = EFECTOS[a]?.grupo; return !!g && g === EFECTOS[b]?.grupo; };

/** Quita uno y pone otro. Si vuelves al que había, el cambio desaparece */
export function cambiar(l: Cambio[], sale: number, entra: number, consejo = false): Cambio[] {
  const i = l.findIndex(c => c.a === sale);
  if (i < 0) return [...l, { de: sale, a: entra, ...(consejo ? { consejo } : {}) }];
  return l[i].de === entra ? l.filter((_, n) => n !== i) : l.map((c, n) => n === i ? { ...c, a: entra } : c);
}

export function aplicar(b: Build, l: Cambio[], O: Objetos): Build {
  const hay = l.filter(c => O[c.a]);
  if (!hay.length) return b;
  const r: Build = { ...b, core: [...b.core], variables: b.variables.map(v => ({ ...v, otras: [...v.otras] })) };
  const pieza = (id: number, antes: PiezaBuild, consejo?: boolean): PiezaBuild => ({ id, nombre: O[id].nombre, precio: O[id].precio, motivo: `${consejo ? 'Lo pedía la partida' : 'Lo has puesto tú'}, en vez de ${antes.nombre}`, antes: { id: antes.id, nombre: antes.nombre, precio: antes.precio, motivo: 'Lo que ponía la app' } });
  const mios = new Set<number>();
  for (const { de, a, consejo } of hay) {
    if (esBota(O, a)) { if (r.botas && r.botas.id !== a) r.botas = pieza(a, r.botas, consejo); continue; }
    mios.add(a);
    if ([...r.core, ...r.variables].some(p => p.id === a)) continue; // con lo que ha salido, ya lo pone la app
    const c = r.core.findIndex(p => p.id === de);
    if (c >= 0) { r.core[c] = pieza(a, r.core[c], consejo); continue; }
    // si el que quitabas ya no está, entra por el que choca con él o por el último que no hayas puesto tú
    const v = r.variables, libre = (p: PiezaBuild) => !mios.has(p.id);
    let i = v.findIndex(p => p.id === de);
    if (i < 0) i = v.findIndex(p => libre(p) && choca(p.id, a));
    if (i < 0) i = v.findLastIndex(libre);
    if (i >= 0) { const era = v[i], n = pieza(a, era, consejo); v[i] = { ...n, otras: [n.antes!, ...era.otras] }; }
  }
  // si la app recomienda ahora algo que no cabe con lo tuyo, manda lo tuyo
  const cabe = (id: number, menos: number) => [...r.core, ...r.variables].every(p => p.id === menos || p.id !== id && !choca(p.id, id));
  r.variables = r.variables.flatMap(v => {
    if (mios.has(v.id) || cabe(v.id, v.id)) return [v];
    const o = [...v.otras, ...b.mas].find(p => cabe(p.id, v.id));
    if (!o) return [];
    v.id = o.id; v.nombre = o.nombre; v.precio = o.precio; v.motivo = o.motivo;
    return [v];
  });
  const puestos = new Set([...r.core, ...r.variables].map(p => p.id));
  for (const v of r.variables) v.otras = v.otras.filter(o => !puestos.has(o.id));
  r.cambiada = [...r.core, ...r.variables, r.botas].some(p => p?.antes);
  return r;
}

/** Por qué no puedes poner ese objeto en ese hueco. Vacío si puedes */
export function pega(b: Build, O: Objetos, sale: number, entra: number): string {
  if (!O[entra]?.tienda) return 'Ese objeto no está en la tienda.';
  const botas = b.botas?.id === sale, l = [...b.core, ...b.variables];
  if (!botas && !l.some(p => p.id === sale)) return 'Ese objeto ya no está en la build.';
  if (botas !== esBota(O, entra)) return botas ? 'Ahí van unas botas.' : 'Las botas van en su hueco.';
  if (entra === sale || l.some(p => p.id === entra)) return 'Ya está en la build.';
  if (esMele(b.mio) && SOLO_A_DISTANCIA.has(entra)) return 'Solo para campeones a distancia.';
  const x = l.find(p => p.id !== sale && choca(p.id, entra));
  return x ? `No cabe con ${x.nombre}. Cambia ese.` : '';
}

/** Lo que se ofrece al pulsar un objeto: primero lo que recomiendo y luego toda la tienda, para buscar */
export function opcionesDe(b: Build, O: Objetos, sale: number): Opcion[] {
  const botas = b.botas?.id === sale, slot = [...b.core, ...b.variables, ...(b.botas ? [b.botas] : [])].find(p => p.id === sale);
  if (!slot) return [];
  const otras = 'otras' in slot ? slot.otras as PiezaBuild[] : [], reco = [...(slot.antes ? [slot.antes] : []), ...otras, ...(botas ? [] : b.mas)], vistos = new Set<string>(), r: Opcion[] = [];
  const mete = (id: number, motivo: string, sugerido: boolean) => {
    const o = O[id], no = pega(b, O, sale, id);
    // el cliente repite objetos con el mismo nombre para otros modos: vale el primero
    if (!o || vistos.has(o.nombre) || id === sale || sugerido && no) return;
    vistos.add(o.nombre); r.push({ id, nombre: o.nombre, precio: o.precio, motivo, sugerido, no });
  };
  for (const p of reco) mete(p.id, p.motivo, true);
  const conocidos = new Set([...Object.keys(EFECTOS).map(Number), ...Object.values(BASES).flatMap(x => x[1])]);
  const ids = Object.keys(O).map(Number).filter(id => O[id].tienda && (botas ? esBota(O, id) : !esBota(O, id) && (O[id].final || conocidos.has(id))));
  for (const id of ids.sort((x, y) => Number(conocidos.has(y)) - Number(conocidos.has(x)) || x - y)) mete(id, '', botas);
  return r;
}
