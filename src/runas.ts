import { A_DISTANCIA, necesidades, type Entrada } from './build';
import { cruceDe } from './cruces';
import { varianteDe } from './variantes';
import { miDuelo } from './aprender';
import { elegirHechizos, HECHIZOS, HECHIZOS_BOT, type DatosHechizos } from './hechizos';
import { estiloDe } from './bot';
import type { Fuente, Runas } from './tipos';

// Runas para esta partida: la página de siempre de tu campeón, con los cambios que pide el rival de línea y su equipo

export interface Estilo { id: number; nombre: string; filas: number[][]; fragmentos: number[][] }
export interface DatosRunas { nombres: Record<number, { nombre: string; icono: string }>; estilos: Record<number, Estilo> }
const PRECISION = 8000, INSPIRACION = 8300, VALOR = 8400, BRUJERIA = 8200;
const R = { segundo: 8444, huesos: 8473, inquebrantable: 8242, crecer: 8451, derribado: 8017 };
const F = { fuerza: 5008, ataque: 5005, vidaNivel: 5001, vida: 5011, tenacidad: 5013 };

/** Las más usadas en top en el parche 16.24 (Mobalytics y OP.GG, diciembre de 2026). Donde otra runa de la misma fila la lleva al menos uno de cada cuatro y gana dos puntos más, va esa (MetaBot, 27 de diciembre): [rama, cuatro runas, segunda rama, dos runas, fragmentos] */
const PAGINAS: Record<number, [number, number[], number, number[], number[]]> = {
  39: [PRECISION, [8010, 9111, 9104, 8299], INSPIRACION, [8313, 8316], [F.ataque, F.fuerza, F.vida]],
  164: [VALOR, [8437, 8401, 8444, 8451], INSPIRACION, [8304, 8345], [F.fuerza, F.fuerza, F.vida]],
  777: [PRECISION, [8008, 9101, 9104, 8299], VALOR, [8444, 8451], [F.ataque, F.fuerza, F.vida]],
  10: [PRECISION, [8005, 9101, 9104, 8299], BRUJERIA, [8234, 8236], [F.ataque, F.fuerza, F.vida]],
  36: [VALOR, [8437, 8446, 8444, 8451], INSPIRACION, [8304, 8345], [F.fuerza, F.vidaNivel, F.vidaNivel]],
  82: [PRECISION, [8010, 9111, 9105, 8299], VALOR, [8473, 8453], [F.fuerza, F.fuerza, F.vida]],
};

/** Lo mismo abajo, en el 16.24 (MetaBot, Esmeralda+, 23 de diciembre de 2026) */
const PAGINAS_BOT: typeof PAGINAS = {
  67: [PRECISION, [8008, 9111, 9104, 8014], VALOR, [8429, 8451], [F.ataque, F.fuerza, F.vida]],
  145: [PRECISION, [8008, 9111, 9103, 8017], INSPIRACION, [8321, 8345], [F.ataque, F.fuerza, F.vida]],
  222: [PRECISION, [8008, 8009, 9103, 8017], INSPIRACION, [8321, 8313], [F.ataque, F.fuerza, F.vida]],
  81: [PRECISION, [8008, 8009, 9103, 8017], INSPIRACION, [8321, 8316], [F.ataque, F.fuerza, F.vida]],
  804: [PRECISION, [8008, 9111, 9103, 8017], INSPIRACION, [8321, 8347], [F.ataque, F.fuerza, F.vida]],
  157: [PRECISION, [8008, 9111, 9104, 8299], VALOR, [8444, 8451], [F.ataque, F.fuerza, F.vida]],
  42: [PRECISION, [8010, 8009, 9104, 8017], INSPIRACION, [8321, 8313], [F.fuerza, F.fuerza, F.vida]],
  523: [PRECISION, [8005, 9111, 9103, 8017], INSPIRACION, [8321, 8313], [F.ataque, F.fuerza, F.vida]],
  202: [PRECISION, [8021, 8009, 9103, 8017], INSPIRACION, [8321, 8316], [F.fuerza, F.fuerza, F.vida]],
  498: [PRECISION, [8008, 8009, 9103, 8017], INSPIRACION, [8321, 8345], [F.ataque, F.fuerza, F.vidaNivel]],
  110: [PRECISION, [8008, 9111, 9104, 8017], INSPIRACION, [8321, 8347], [F.ataque, F.fuerza, F.vida]],
};

export function leerRunas(perks: any, estilos: any): DatosRunas {
  const lista = Array.isArray(perks) ? perks : [], ramas = Array.isArray(estilos) ? estilos : estilos?.styles ?? [];
  const filas = (e: any, frag: boolean) => (e.slots ?? []).filter((s: any) => /stat/i.test(s.type ?? '') === frag).map((s: any) => (s.perks ?? []).map(Number));
  return { nombres: Object.fromEntries(lista.map((p: any) => [p.id, { nombre: p.name, icono: p.iconPath ?? '' }])),
    estilos: Object.fromEntries(ramas.map((e: any) => [e.id, { id: e.id, nombre: e.name, filas: filas(e, false), fragmentos: filas(e, true) }])) };
}

/** Pone cada runa en su sitio. Null si no sale una página que el cliente vaya a aceptar */
export function ordenar(D: DatosRunas, principal: number, segunda: number, ids: number[], frag: number[]): number[] | null {
  const a = D.estilos[principal], b = D.estilos[segunda];
  if (!a || !b || a === b || a.filas.length < 4) return null;
  const mias = a.filas.slice(0, 4).map(f => ids.find(i => f.includes(i)));
  const otras = b.filas.slice(1).map(f => ids.find(i => f.includes(i))).filter(x => x != null).slice(0, 2);
  const f = a.fragmentos.slice(0, 3).map((fila, i) => fila.includes(frag[i]) ? frag[i] : fila[0]);
  const todas = [...mias, ...otras, ...f];
  return todas.length === 9 && todas.every(x => x != null) ? todas as number[] : null;
}

export async function recomendarRunas(x: Entrada, D: DatosRunas, deRiot: () => Promise<any[]>, H: DatosHechizos = {}): Promise<Runas | null> {
  if (!x.mio || !Object.keys(D.estilos).length) return null;
  const motivos: Runas['motivos'] = {}, R0 = x.fichas[x.rival], nec = necesidades(x), n = x.nombre;
  const vale = (b?: typeof PAGINAS[number]) => b && ordenar(D, b[0], b[2], [...b[1], ...b[3]], b[4]) ? b : undefined, modo = varianteDe(x.mio, x.rol, x.variante), suya = vale(modo?.runas);
  let base = suya ?? vale(x.rol === 'TOP' ? PAGINAS[x.mio] : x.rol === 'BOTTOM' ? PAGINAS_BOT[x.mio] : undefined), riot = false, deEllos: number[] | undefined;
  if (!base) { // no la tengo, o el parche ha quitado alguna
    const p = (await deRiot())[0], ids = [p?.keystone?.id, ...(p?.perks ?? []).map((y: any) => y.id)].filter(Boolean);
    if (!p) return null;
    const suyas = D.estilos[p.primaryPerkStyleId]?.fragmentos.map(f => ids.find(i => f.includes(i))) ?? [];
    base = [p.primaryPerkStyleId, ids, p.secondaryPerkStyleId, [], suyas.map((v, i) => v ?? [F.fuerza, F.fuerza, F.vida][i])];
    riot = true; deEllos = p.summonerSpellIds;
  }
  let [principal, ids, segunda, dos, frag] = base;
  ids = [...ids, ...dos]; frag = [...frag];
  if (suya && modo) motivos[ids[0]] = `La que va con «${modo.nombre}»`;
  const cambia = (fila: number[], por: number, motivo: string) => {
    const i = ids.findIndex(y => fila.includes(y));
    if (i < 0 || !D.nombres[por]) return;
    ids[i] = por; motivos[por] = motivo;
  };
  const enLinea = x.rol === 'TOP' || x.rol === 'MIDDLE', lejos = enLinea && !!x.rival && (A_DISTANCIA.has(x.rival) || ['marksman', 'mage'].includes(R0?.roles[0] ?? ''));
  const papel = x.rival ? cruceDe(x.mio, x.rival) : null, w = miDuelo(papel, { ...x, puuid: x.puuid ?? '' }), porTi = (papel ?? 50) >= 48 && w != null && w < 48 ? ', según tus partidas' : '', dura = lejos || w != null && w < 48, control = nec.cc.cuanto >= .5;

  // con una línea difícil, la segunda rama pasa a Valor para aguantarla
  if (!riot && dura && principal !== VALOR && segunda !== VALOR && D.estilos[VALOR]) {
    segunda = VALOR;
    ids = [...base[1], lejos ? R.segundo : R.huesos, control ? R.inquebrantable : R.crecer];
    motivos[ids[4]] = lejos ? `${n(x.rival)} te pega de lejos` : `Línea difícil contra ${n(x.rival)}${porTi}`;
    if (control) motivos[R.inquebrantable] = `Mucho control: ${nec.cc.quien.slice(0, 2).map(n).join(', ')}`;
  } else {
    const linea = [8429, R.segundo, R.huesos], final = [R.crecer, 8453, R.inquebrantable];
    if (lejos) cambia(linea, R.segundo, `${n(x.rival)} te pega de lejos`);
    else if (enLinea && x.rival && (R0?.roles[0] === 'assassin' || R0?.roles[0] === 'fighter' && x.mio !== 36)) cambia(linea, R.huesos, `Para los cambios de golpes con ${n(x.rival)}`);
    // abajo lo que manda es el support de enfrente
    const sop = x.rol === 'BOTTOM' ? x.sop ?? 0 : 0, est = estiloDe(sop, x.fichas[sop]);
    if (est === 'pega') cambia(linea, R.segundo, `${n(sop)} te desgasta de lejos`);
    else if (est === 'engancha' || est === 'mata') cambia(linea, R.huesos, `Para cuando entre ${n(sop)}`);
    if (control) cambia(final, R.inquebrantable, `Mucho control: ${nec.cc.quien.slice(0, 2).map(n).join(', ')}`);
    else if (x.rivales.length >= 4) { const i = ids.indexOf(R.inquebrantable); if (i >= 0) { ids[i] = R.crecer; motivos[R.crecer] = 'Tienen poco control'; } }
  }
  if (nec.tanques.cuanto >= .6) cambia([8014, R.derribado, 8299], R.derribado, `Aguantan mucho: ${nec.tanques.quien.slice(0, 2).map(n).join(', ')}`);
  if (control && nec.cc.cuanto >= .7) { frag[2] = F.tenacidad; motivos[F.tenacidad] = 'Para que el control te dure menos'; }

  const orden = ordenar(D, principal, segunda, ids, frag);
  if (!orden) return null;
  const suyos = x.rol === 'TOP' ? HECHIZOS[x.mio] : x.rol === 'BOTTOM' ? HECHIZOS_BOT[x.mio] : undefined, arriba = x.rol === 'TOP';
  if (!suyos && !deEllos) deEllos = (await deRiot())[0]?.summonerSpellIds;
  const hechizos = elegirHechizos({ base: suyos ?? deEllos, propio: !!suyos && arriba, jungla: x.rol === 'JUNGLE', D: H, tanque: x.rival && R0?.roles[0] === 'tank' ? n(x.rival) : '',
    motivoLinea: !dura ? '' : lejos ? `${n(x.rival)} te pega de lejos` : `Línea difícil contra ${n(x.rival)}${porTi}` });
  const pieza = (id: number) => ({ id, nombre: D.nombres[id]?.nombre ?? String(id) });
  return { mio: x.mio, rival: x.rival, riot, hechizos, pagina: nombrePagina(n(x.mio), x.rival ? n(x.rival) : ''), principal: { id: principal, nombre: D.estilos[principal].nombre }, segunda: { id: segunda, nombre: D.estilos[segunda].nombre }, runas: orden.map(pieza),
    motivos: Object.fromEntries(Object.entries(motivos).filter(([id]) => orden.includes(Number(id)))) };
}

/** La página de la app. Se guarda porque su nombre cambia con cada partida */
export interface Pagina { id: number; nombre: string }
const paginas = async (f: Fuente) => ((await f.get('/lol-perks/v1/pages')) as any[]).filter(p => p.isEditable !== false && !p.isTemporary);
/** Si le has cambiado el nombre es que te la has quedado, y deja de ser de la app */
export const buscarPagina = async (f: Fuente, mia: Pagina | null) => (await paginas(f)).find(p => mia ? p.id === mia.id && p.name === mia.nombre : p.name === 'Atomic Elo');

/** «Yone contra Darius», recortado a lo que cabe en el cliente */
export function nombrePagina(yo: string, rival: string): string {
  if (!rival) return `Runas de ${yo}`.slice(0, 25);
  const largo = `${yo} contra ${rival}`;
  return (largo.length <= 25 ? largo : `${yo} vs ${rival}`).slice(0, 25).trim();
}
/** Pone las runas en la página de la app y la deja elegida. Si no existe la crea, y si no queda hueco usa la tuya que lleve más tiempo sin cambiar */
export async function importar(f: Fuente, r: Runas, mia: Pagina | null): Promise<Pagina & { usada: string }> {
  const ids = r.runas.map(x => x.id), cuerpo = { name: r.pagina, primaryStyleId: r.principal.id, subStyleId: r.segunda.id, selectedPerkIds: ids, current: true };
  let p = await buscarPagina(f, mia), usada = '';
  if (!p && (await f.get('/lol-perks/v1/inventory').catch(() => null))?.canAddCustomPage === false) {
    const atada = (x: any) => x.quickPlayChampionIds?.length ? 1 : 0; // las de partida rápida, solo si no hay otra
    p = (await paginas(f)).sort((a, b) => atada(a) - atada(b) || (a.lastModified ?? 0) - (b.lastModified ?? 0))[0];
    if (!p) throw Error('No te quedan páginas de runas libres ni ninguna que se pueda cambiar.');
    usada = p.name;
  }
  if (p) await f.put(`/lol-perks/v1/pages/${p.id}`, { ...p, ...cuerpo });
  else {
    const antes = (await paginas(f)).map(x => x.id);
    await f.post('/lol-perks/v1/pages', cuerpo);
    p = (await paginas(f)).find(x => !antes.includes(x.id));
  }
  let puesta = await f.get('/lol-perks/v1/currentpage');
  if (p && puesta?.id !== p.id) { await f.put('/lol-perks/v1/currentpage', p.id); puesta = await f.get('/lol-perks/v1/currentpage'); }
  if (!p || puesta?.id !== p.id || puesta.isValid === false || !mismas(puesta.selectedPerkIds, ids)) throw Error('El cliente no ha aceptado las runas. Ponlas a mano.');
  return { id: p.id, nombre: puesta.name, usada };
}
export const mismas = (a: number[] | undefined, b: number[]) => !!a && a.length === b.length && b.every(x => a.includes(x));
