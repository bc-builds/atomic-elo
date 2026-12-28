import { listaTier, sonMeta, type Meta } from './tier';
import type { MiRol, Novedad, Novedades, Tier } from './tipos';
import { PAGINAS, PAGINAS_BOT, sonCores, variantesDe, type Core } from './variantes';

// Qué les cambia a tus campeones un parche nuevo: lo que ha tocado Riot, si suben o bajan y si se arman de otra manera

type Runa = [number, number, number, number];
interface Lado { parche: string; campeones: Record<string, { cores: Core[]; runas: Runa[] }>; meta: Meta; juegan: Record<string, Record<string, number>>; nombres: Record<string, string> }
type Cambio = [string, number | string, number | string];
interface Riot { parche: string; antes: string; campeones: Record<string, Cambio[]>; objetos: Record<string, { nombre: string; cambios: Cambio[] }> }
let ahora: Lado | null = null, antes: Lado | null = null, riot: Riot | null = null, puesto = '';

const PARCHE = /^\d+\.\d+$/, obj = (x: unknown): x is Record<string, any> => !!x && typeof x === 'object' && !Array.isArray(x);
const runaBien = (r: unknown): r is Runa => Array.isArray(r) && r.length === 4 && r.every(n => typeof n === 'number' && n >= 0) && r[2] <= 100 && r[3] <= 100;
const corto = (x: unknown) => typeof x === 'number' && isFinite(x) || typeof x === 'string' && x.length <= 60, cambioBien = (c: unknown): c is Cambio => Array.isArray(c) && c.length === 3 && typeof c[0] === 'string' && c[0].length <= 60 && corto(c[1]) && corto(c[2]);
function lado(j: any): Lado | null {
  if (!obj(j) || !PARCHE.test(j.parche) || !obj(j.campeones) || !sonMeta(j.meta)) return null;
  const nombres = Object.fromEntries(Object.entries(obj(j.nombres) ? j.nombres : {}).filter(([, v]) => typeof v === 'string' && v.length <= 60)) as Record<string, string>;
  return { parche: j.parche, meta: j.meta, juegan: obj(j.juegan) ? j.juegan : {}, nombres, campeones: Object.fromEntries(Object.entries(j.campeones).map(([k, x]: [string, any]) => [k, { cores: sonCores(x?.cores) ? x.cores : [], runas: Array.isArray(x?.runas) ? x.runas.filter(runaBien) : [] }])) };
}
/** Pone lo que se ha bajado. False si no sirve o ya estaba */
export function ponNovedades(j: any): boolean {
  const a = lado(j);
  if (!a) return false;
  const b = lado(j.antes), r = obj(j.riot) && PARCHE.test(j.riot.parche) && PARCHE.test(j.riot.antes) && obj(j.riot.campeones) && obj(j.riot.objetos) ? j.riot : null, seria = JSON.stringify([a, b, r]);
  if (seria === puesto) return false;
  puesto = seria; ahora = a; antes = b;
  riot = r && { parche: r.parche, antes: r.antes, campeones: Object.fromEntries(Object.entries(r.campeones).map(([k, l]) => [k, Array.isArray(l) ? l.filter(cambioBien) : []])),
    objetos: Object.fromEntries(Object.entries(r.objetos).flatMap(([k, o]: [string, any]) => typeof o?.nombre === 'string' && Array.isArray(o.cambios) ? [[k, { nombre: o.nombre.slice(0, 60), cambios: o.cambios.filter(cambioBien) }]] : [])) };
  return true;
}

const STATS: Record<string, string> = { hp: 'Vida', hpperlevel: 'Vida por nivel', mp: 'Maná', mpperlevel: 'Maná por nivel', movespeed: 'Velocidad', armor: 'Armadura', armorperlevel: 'Armadura por nivel', spellblock: 'Resistencia mágica', spellblockperlevel: 'Resistencia mágica por nivel',
  attackrange: 'Alcance de los básicos', hpregen: 'Regeneración de vida', hpregenperlevel: 'Regeneración de vida por nivel', mpregen: 'Regeneración de maná', mpregenperlevel: 'Regeneración de maná por nivel', attackdamage: 'Daño de ataque', attackdamageperlevel: 'Daño de ataque por nivel', attackspeed: 'Velocidad de ataque', attackspeedperlevel: 'Velocidad de ataque por nivel' };
const HAB: Record<string, string> = { cd: 'enfriamiento', coste: 'coste', alcance: 'alcance' };
const num = (x: number | string) => typeof x === 'number' ? x.toLocaleString('es-ES', { maximumFractionDigits: 3 }) : x.replace(/\./g, ',');
const suma = (x: number | string) => String(x).split('/').map(Number), media = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
function decir([que, de, a]: Cambio): Novedad['riot'][number] | null {
  const [t, h] = que.split('.'), nombre = h && HAB[h] ? `${t}, ${HAB[h]}` : STATS[que], x = media(suma(de)), y = media(suma(a));
  return nombre ? { texto: `${nombre}: de ${num(de)} a ${num(a)}`, mejor: x === y || isNaN(x + y) ? null : y > x !== (h === 'cd' || h === 'coste') } : null;
}
function decirObjeto(nombre: string, l: Cambio[]): Novedad['objetos'][number] {
  const [primero] = l, x = l.filter(c => c[0] !== 'texto').map(([que, de, a]) => ({ t: que === 'precio' ? `cuesta ${num(a)}, antes ${num(de)}` : `${que.startsWith('% de ') ? `${que.slice(5)}: de ${num(de)}% a ${num(a)}%` : `${que}: de ${num(de)} a ${num(a)}`}`, mejor: a > de !== (que === 'precio') }));
  if (primero?.[0] === 'fuera') return { texto: `${nombre} ya no se vende`, mejor: false };
  if (primero?.[0] === 'nuevo') return { texto: `${nombre} vuelve a la tienda`, mejor: true };
  return { texto: `${nombre}: ${[...x.map(y => y.t), ...(l.some(c => c[0] === 'texto') ? ['ha cambiado su descripción, léela en la tienda'] : [])].join('; ')}`, mejor: x.length && x.every(y => y.mejor === x[0].mejor) && !l.some(c => c[0] === 'texto') ? x[0].mejor : null };
}

const POCAS = 3000, SE_NOTA = 5, MUCHO = 8;
/** Si lo que ha cambiado de victorias es más de lo que baila solo por azar */
const deVerdad = (dif: number, n: number, m: number) => Math.abs(dif) > Math.max(.7, 2 * Math.sqrt(2500 / n + 2500 / m));
/** Lo más usado, si ya no es lo de antes o si algo ha crecido mucho */
function giro<T>(a: T[], b: T[], clave: (x: T) => string, uso: (x: T) => number, nombre: (x: T, antes: boolean) => string): string {
  if (!a.length || !b.length) return '';
  const orden = (l: T[]) => [...l].sort((x, y) => uso(y) - uso(x)), [x] = orden(a), [y] = orden(b), de = (z: T) => { const v = a.find(w => clave(w) === clave(z)); return v ? uso(v) : 0; }, pc = (n: number) => `${Math.round(n)}%`;
  if (clave(x) !== clave(y) && uso(y) - de(y) >= SE_NOTA) return `Ahora lo más normal es ${nombre(y, false)}, en el ${pc(uso(y))}. Antes, ${nombre(x, true)}.`;
  const crece = orden(b).filter(z => de(z) && uso(z) - de(z) >= MUCHO).sort((p, q) => uso(q) - de(q) - uso(p) + de(p))[0];
  return crece ? `Se hace más ${nombre(crece, false)}: del ${pc(de(crece))} al ${pc(uso(crece))}.` : '';
}
const ORDEN = ['D', 'C', 'B', 'A', 'S', 'S+'], letra = (t: Tier | null) => t ? ORDEN.indexOf(t.letra) : -1;

export function novedades(pool: Record<MiRol, number[]>): Novedades | null {
  if (!ahora) return null;
  const parche = riot?.parche ?? ahora.parche, hay = ahora.parche === parche, A = hay && antes && antes.parche !== parche ? antes : null, B = ahora;
  const deRol = (rol: MiRol): Novedad[] => {
    const la = A && listaTier(A.meta).get(rol), lb = listaTier(B.meta).get(rol);
    return pool[rol].map(campeon => {
      const t = la?.get(campeon) ?? null, u = A ? lb?.get(campeon) ?? null : null, n = A?.juegan[rol]?.[campeon] ?? 0, m = B.juegan[rol]?.[campeon] ?? 0;
      const va: Novedad['va'] = !A ? null : !t || !u || !n ? 'poco' : m < POCAS ? 'pronto' : deVerdad(u.gana - t.gana, n, m) ? u.gana > t.gana ? 'sube' : 'baja' : 'igual';
      const x = A?.campeones[campeon], y = B.campeones[campeon], lista = (ids: number[], l: Lado) => ids.map(i => l.nombres[i] ?? '?').join(', ');
      const build = A && x && y ? giro(x.cores, y.cores, c => [...c[0]].sort().join(), c => c[1], (c, a) => lista(c[0], a ? A : B)) : '';
      const runas = A && x && y ? giro(x.runas, y.runas, r => `${r[0]} ${r[1]}`, r => r[2], (r, a) => { const l = a ? A : B; return `${l.nombres[r[0]] ?? '?'} con ${l.nombres[r[1]] ?? '?'}`; }) : '';
      const mia = (rol === 'BOTTOM' ? PAGINAS_BOT : PAGINAS)[campeon], top = y && [...y.runas].sort((p, q) => q[2] - p[2])[0];
      const suyos = new Set([...variantesDe(campeon, rol).flatMap(v => [...v.base, v.botas ?? 0]), ...(y?.cores ?? []).flatMap(c => c[0])]);
      const nov = { campeon, va, antes: t, ahora: u, riot: (riot?.campeones[campeon] ?? []).flatMap(c => decir(c) ?? []), objetos: Object.entries(riot?.objetos ?? {}).filter(([id]) => suyos.has(+id)).map(([, o]) => decirObjeto(o.nombre, o.cambios)),
        build, runas, repasar: !!runas && !!mia && !!top && top[0] !== mia[1][0] };
      return { ...nov, cambia: !!(nov.riot.length || nov.objetos.length || build || runas || va === 'sube' || va === 'baja') };
    }).sort((p, q) => Number(q.cambia) - Number(p.cambia) || peso(q) - peso(p));
  };
  return { parche, de: riot?.antes ?? antes?.parche ?? '', espera: !hay, compara: A?.parche ?? '', TOP: deRol('TOP'), BOTTOM: deRol('BOTTOM') };
}
const peso = (x: Novedad) => x.riot.length * 2 + x.objetos.length + (x.va === 'sube' || x.va === 'baja' ? 2 + Math.abs(letra(x.ahora) - letra(x.antes)) : 0) + (x.build ? 2 : 0) + (x.runas ? 2 : 0);
