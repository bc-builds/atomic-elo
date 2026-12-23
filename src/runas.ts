import { A_DISTANCIA, necesidades, type Entrada } from './build';
import { duelo } from './picks';
import type { Fuente, Runas } from './tipos';

// Runas para esta partida: la página de siempre de tu campeón, con los cambios que pide el rival de línea y su equipo

export interface Estilo { id: number; nombre: string; filas: number[][]; fragmentos: number[][] }
export interface DatosRunas { nombres: Record<number, { nombre: string; icono: string }>; estilos: Record<number, Estilo> }
const PRECISION = 8000, INSPIRACION = 8300, VALOR = 8400, BRUJERIA = 8200;
const R = { segundo: 8444, huesos: 8473, inquebrantable: 8242, crecer: 8451, derribado: 8017 };
const F = { fuerza: 5008, ataque: 5005, vidaNivel: 5001, vida: 5011, tenacidad: 5013 };

/** Las más usadas en top en el parche 16.24 (Mobalytics y OP.GG, diciembre de 2026): [rama, cuatro runas, segunda rama, dos runas, fragmentos] */
const PAGINAS: Record<number, [number, number[], number, number[], number[]]> = {
  39: [PRECISION, [8010, 9111, 9104, 8299], INSPIRACION, [8313, 8316], [F.ataque, F.fuerza, F.vida]],
  164: [VALOR, [8437, 8401, 8473, 8242], INSPIRACION, [8304, 8345], [F.fuerza, F.fuerza, F.vida]],
  777: [PRECISION, [8008, 9101, 9104, 8299], VALOR, [8444, 8451], [F.ataque, F.fuerza, F.vida]],
  10: [PRECISION, [8005, 9101, 9104, 8299], BRUJERIA, [8234, 8236], [F.ataque, F.fuerza, F.vida]],
  36: [VALOR, [8437, 8446, 8444, 8451], INSPIRACION, [8304, 8410], [F.fuerza, F.vidaNivel, F.vidaNivel]],
  82: [PRECISION, [8010, 9111, 9105, 8299], VALOR, [8473, 8453], [F.fuerza, F.fuerza, F.vida]],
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

export async function recomendarRunas(x: Entrada, D: DatosRunas, deRiot: () => Promise<any[]>): Promise<Runas | null> {
  if (!x.mio || !Object.keys(D.estilos).length) return null;
  const motivos: Runas['motivos'] = {}, R0 = x.fichas[x.rival], nec = necesidades(x), n = x.nombre;
  let base = x.rol === 'TOP' ? PAGINAS[x.mio] : undefined, riot = false;
  if (base && !ordenar(D, base[0], base[2], [...base[1], ...base[3]], base[4])) base = undefined; // el parche ha quitado alguna
  if (!base) {
    const p = (await deRiot())[0], ids = [p?.keystone?.id, ...(p?.perks ?? []).map((y: any) => y.id)].filter(Boolean);
    if (!p) return null;
    const suyas = D.estilos[p.primaryPerkStyleId]?.fragmentos.map(f => ids.find(i => f.includes(i))) ?? [];
    base = [p.primaryPerkStyleId, ids, p.secondaryPerkStyleId, [], suyas.map((v, i) => v ?? [F.fuerza, F.fuerza, F.vida][i])];
    riot = true;
  }
  let [principal, ids, segunda, dos, frag] = base;
  ids = [...ids, ...dos]; frag = [...frag];
  const cambia = (fila: number[], por: number, motivo: string) => {
    const i = ids.findIndex(y => fila.includes(y));
    if (i < 0 || !D.nombres[por]) return;
    ids[i] = por; motivos[por] = motivo;
  };
  const enLinea = x.rol === 'TOP' || x.rol === 'MIDDLE', lejos = enLinea && !!x.rival && (A_DISTANCIA.has(x.rival) || ['marksman', 'mage'].includes(R0?.roles[0] ?? ''));
  const w = x.rival ? duelo(x.mio, x.rival) : null, dura = lejos || w != null && w < 46, control = nec.cc.cuanto >= .5;

  // con una línea difícil, la segunda rama pasa a Valor para aguantarla
  if (!riot && dura && principal !== VALOR && segunda !== VALOR && D.estilos[VALOR]) {
    segunda = VALOR;
    ids = [...base[1], lejos ? R.segundo : R.huesos, control ? R.inquebrantable : R.crecer];
    motivos[ids[4]] = lejos ? `${n(x.rival)} te pega de lejos` : `Línea difícil contra ${n(x.rival)}`;
    if (control) motivos[R.inquebrantable] = `Mucho control: ${nec.cc.quien.slice(0, 2).map(n).join(', ')}`;
  } else {
    const linea = [8429, R.segundo, R.huesos], final = [R.crecer, 8453, R.inquebrantable];
    if (lejos) cambia(linea, R.segundo, `${n(x.rival)} te pega de lejos`);
    else if (enLinea && x.rival && (R0?.roles[0] === 'assassin' || R0?.roles[0] === 'fighter' && x.mio !== 36)) cambia(linea, R.huesos, `Para los cambios de golpes con ${n(x.rival)}`);
    if (control) cambia(final, R.inquebrantable, `Mucho control: ${nec.cc.quien.slice(0, 2).map(n).join(', ')}`);
    else if (x.rivales.length >= 4) { const i = ids.indexOf(R.inquebrantable); if (i >= 0) { ids[i] = R.crecer; motivos[R.crecer] = 'Tienen poco control'; } }
  }
  if (nec.tanques.cuanto >= .6) cambia([8014, R.derribado, 8299], R.derribado, `Aguantan mucho: ${nec.tanques.quien.slice(0, 2).map(n).join(', ')}`);
  if (control && nec.cc.cuanto >= .7) { frag[2] = F.tenacidad; motivos[F.tenacidad] = 'Para que el control te dure menos'; }

  const orden = ordenar(D, principal, segunda, ids, frag);
  if (!orden) return null;
  const pieza = (id: number) => ({ id, nombre: D.nombres[id]?.nombre ?? String(id) });
  return { mio: x.mio, rival: x.rival, riot, principal: { id: principal, nombre: D.estilos[principal].nombre }, segunda: { id: segunda, nombre: D.estilos[segunda].nombre }, runas: orden.map(pieza),
    motivos: Object.fromEntries(Object.entries(motivos).filter(([id]) => orden.includes(Number(id)))) };
}

export const PAGINA = 'Atomic Elo';
/** Crea o cambia la página «Atomic Elo» y la deja puesta. Las demás no se tocan */
export async function importar(f: Fuente, r: Runas): Promise<void> {
  const ids = r.runas.map(x => x.id), cuerpo = { name: PAGINA, primaryStyleId: r.principal.id, subStyleId: r.segunda.id, selectedPerkIds: ids, current: true };
  const mia = await buscarPagina(f);
  if (mia) await f.put(`/lol-perks/v1/pages/${mia.id}`, { ...mia, ...cuerpo });
  else {
    const inv = await f.get('/lol-perks/v1/inventory').catch(() => null);
    if (inv?.canAddCustomPage === false) throw Error('No te quedan páginas de runas libres. Borra una en el cliente y prueba otra vez.');
    await f.post('/lol-perks/v1/pages', cuerpo);
  }
  let puesta = await f.get('/lol-perks/v1/currentpage');
  if (puesta?.name !== PAGINA) {
    const p = await buscarPagina(f);
    if (p) { await f.put('/lol-perks/v1/currentpage', p.id); puesta = await f.get('/lol-perks/v1/currentpage'); }
  }
  if (puesta?.name !== PAGINA || puesta.isValid === false || !mismas(puesta.selectedPerkIds, ids)) throw Error('El cliente no ha aceptado las runas. Ponlas a mano.');
}
export const mismas = (a: number[] | undefined, b: number[]) => !!a && a.length === b.length && b.every(x => a.includes(x));
export const buscarPagina = async (f: Fuente) => ((await f.get('/lol-perks/v1/pages')) as any[]).find(p => p.name === PAGINA && p.isEditable !== false);
