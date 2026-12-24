import { armar, EFECTOS, gruposDe, necesidades, type Entrada, type Necesidad } from './build';
import { esBota, pega, type Cambio } from './cambios';
import { idDe, valor, yoEnVivo } from './vivo';
import type { Build, Consejo, Objeto, PiezaBuild } from './tipos';

// La build sigue a la partida: mira el marcador, lo mismo que sale con Tab, y si pide otra cosa propone un cambio. No cambia nada solo

type Objetos = Record<number, Objeto>;
/** «fuerza» es cuánto peso tiene ese rival: 1 es lo normal. Las defensas, en oro */
export interface Rival { fuerza: number; armadura: number; magica: number; k: number; d: number }
const TELA = 1029, MANTO = 1033, DESDE = 480, AGUANTA = 20;
export const lleva = (O: Objetos, id: number, x: number): boolean => id === x || (O[id]?.de ?? []).some(y => lleva(O, y, x));

/** Los rivales tal como van. Null si aún es pronto para sacar nada en claro */
export function verRivales(j: any, campeones: Record<string, { alias: string }>, O: Objetos): Record<number, Rival> | null {
  const yo = yoEnVivo(j), ellos = (j.allPlayers ?? []).filter((p: any) => p.team !== yo?.team).map((p: any) => ({ p, c: idDe(p, campeones), v: valor(p, O) })).filter((x: any) => x.c);
  if (!yo || ellos.length < 4 || (j.gameData?.gameTime ?? 0) < DESDE) return null;
  const media = ellos.reduce((s: number, x: any) => s + x.v, 0) / ellos.length;
  if (media < 1500) return null;
  const parte = (p: any, base: number) => valor({ items: (p.items ?? []).filter((i: any) => lleva(O, i.itemID, base)) }, O);
  return Object.fromEntries(ellos.map(({ p, c, v }: any) => {
    const k = p.scores?.kills ?? 0, d = p.scores?.deaths ?? 0;
    return [c, { fuerza: Math.min(2, Math.max(.5, (v + 200 * (k - d)) / media)), armadura: parte(p, TELA), magica: parte(p, MANTO), k, d }];
  }));
}

const num = (n: number) => Math.round(n / 100) * 100;
/** Qué ha cambiado, con el que más tiene la culpa */
function porque(n: Necesidad, quien: number[], vivo: Record<number, Rival>, x: Entrada, magico: boolean): string {
  const v = quien.filter(c => vivo[c]);
  if (n === 'tanques') {
    const def = (c: number) => magico ? vivo[c].magica : vivo[c].armadura, c = v.sort((a, b) => def(b) - def(a))[0];
    return c && def(c) >= 1000 ? `${x.nombre(c)} ya lleva ${num(def(c)).toLocaleString('es-ES', { useGrouping: 'always' } as any)} de oro en ${magico ? 'resistencia mágica' : 'armadura'}` : 'Aguantan cada vez más';
  }
  const c = v.sort((a, b) => vivo[b].fuerza - vivo[a].fuerza)[0], que: Partial<Record<Necesidad, string>> = { fisico: 'pega físico', magico: 'pega mágico', ataques: 'vive del básico', curas: 'se cura mucho', escudos: 'pone escudos', explosion: 'te puede reventar', cc: 'tiene mucho control' };
  return c ? `${x.nombre(c)} va ${vivo[c].k}/${vivo[c].d} y ${que[n] ?? 'aprieta'}` : '';
}

/** El cambio que más falta hace, o null. Solo quita lo que no llevas, no has empezado y no has puesto tú */
export function aconsejar(b: Build, x: Entrada, vivo: Record<number, Rival>, llevo: number[], fuera: number[] = []): Consejo | null {
  const O = x.objetos, antes = necesidades(x), ahora = necesidades({ ...x, vivo }), otra = armar({ ...x, vivo });
  if (!otra) return null;
  const tengo = new Set(llevo), empezado = (p: PiezaBuild) => tengo.has(p.id) || (O[p.id]?.de ?? []).some(c => tengo.has(c) && (O[c]?.precio ?? 0) >= 800);
  const sube = (id: number) => (Object.entries(EFECTOS[id]?.sirve ?? (id === 3047 ? { fisico: 2, ataques: 2 } : id === 3111 ? { magico: 2, cc: 2 } : {})) as [Necesidad, number][])
    .map(([n, w]) => ({ n, v: (ahora[n].cuanto - antes[n].cuanto) * w, salto: ahora[n].cuanto - antes[n].cuanto })).filter(y => y.salto >= .12).sort((p, q) => q.v - p.v)[0];
  const suya = new Set([...otra.core, ...otra.variables].map(p => p.id)), gruposMios = llevo.flatMap(gruposDe);
  const sobran = [...b.core, ...b.variables].filter(p => !p.antes && !suya.has(p.id) && !empezado(p)).reverse(); // primero los últimos en comprarse
  const parejas = [...otra.core, ...otra.variables].flatMap(p => {
    const s = sube(p.id);
    if (!s || tengo.has(p.id) || fuera.includes(p.id) || gruposDe(p.id).some(g => gruposMios.includes(g))) return [];
    const de = sobran.find(q => !pega(b, O, q.id, p.id));
    return de ? [{ de, a: p, s }] : [];
  });
  if (b.botas && otra.botas && !b.botas.antes && b.botas.id !== otra.botas.id && !llevo.some(i => esBota(O, i)) && !fuera.includes(otra.botas.id)) { const s = sube(otra.botas.id); if (s) parejas.push({ de: b.botas, a: otra.botas, s }); }
  const m = parejas.sort((p, q) => q.s.v - p.s.v)[0];
  if (!m) return null;
  const pieza = (p: PiezaBuild) => ({ id: p.id, nombre: p.nombre });
  return { de: pieza(m.de), a: pieza(m.a), porque: porque(m.s.n, ahora[m.s.n].quien, vivo, x, x.fichas[x.mio]?.dano === 'magico') || otra.pide[0] || 'Lo pide la partida' };
}

/** Si te has comprado algo que no estaba en la build, ese es el cambio: entra por el que choca o por el último que no llevas */
export function seguir(b: Build, llevo: number[], O: Objetos): Cambio | null {
  const l = [...b.core, ...b.variables], a = llevo.find(id => O[id]?.final && !esBota(O, id) && !l.some(p => p.id === id));
  if (!a) return null;
  const libres = [...l].reverse().filter(p => !llevo.includes(p.id) && !pega(b, O, p.id, a));
  const de = libres.find(p => !p.antes) ?? libres[0];
  return de ? { de: de.id, a } : null;
}

/** Un consejo no sale hasta que se mantiene un rato, y tampoco se va al primer vaivén */
export class Consejero {
  consejo: Consejo | null = null;
  private otro = ''; private desde = 0;
  mira(c: Consejo | null, t: number): boolean {
    const k = (y: Consejo | null) => y ? `${y.de.id}>${y.a.id}` : '';
    if (k(c) === k(this.consejo)) { this.otro = ''; this.desde = 0; const nuevo = c?.porque !== this.consejo?.porque; this.consejo = c; return nuevo; }
    if (!this.desde || k(c) !== this.otro) { this.otro = k(c); this.desde = t || 1; return false; }
    if (t - this.desde < AGUANTA) return false;
    this.consejo = c; this.otro = ''; this.desde = 0;
    return true;
  }
  quita() { this.consejo = null; this.otro = ''; this.desde = 0; }
}
