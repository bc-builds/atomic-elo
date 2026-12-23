import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:https';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { Almacen } from '../src/almacen';
import { armar, BASES, conjuntos, gruposDe, ordenDe, leerFicha, leerObjetos } from '../src/build';
import { OBJETOS } from '../src/demo-objetos';
import { comprar, pendientes } from '../src/compra';
import { evaluar, ganarPerder, lpTotal, lunes, nombreTotal, porCampeon, progreso, rachaMala, sesiones } from '../src/analisis';
import { fuenteDemo, vivoDemo } from '../src/demo';
import { Entrenador, leerDraft, leerTurno } from '../src/entrenador';
import { buscarCliente } from '../src/lcu';
import { formato, METAS } from '../src/metricas';
import { leerPartida } from '../src/partida';
import { duelo, recomendar, situacion, type Mesa } from '../src/picks';
import { contar, repartir } from '../src/roles';
import type { Fuente, Partida, Vivo } from '../src/tipos';
import { objetivos, pistaDe, Seguidor } from '../src/vivo';

const f = fuenteDemo();
const leer = async (id: number, pista?: any) => leerPartida(await f.get(`/lol-match-history/v1/games/${id}`), await f.get(`/lol-match-history/v1/game-timelines/${id}`), 'demo-puuid', pista);
const p = (x: Partial<Partida>): Partida => ({ id: 1, puuid: 'a', fecha: 0, dur: 1800, cola: 420, campeon: 1, rival: 2, rol: 'TOP', gana: true, k: 0, d: 0, a: 0, cs: 0, oro: [], muertes: [],
  metricas: { csMin: 7, cs10: 70, oro15: 0, muertes: 5, muertesLinea: 1, muertesSolo: 1, kp: 50, dano: 22, vision: .7 }, ...x });
const montar = (fuente: Fuente, extra: any = {}) => {
  const almacen = new Almacen(null), capas: (Vivo | null)[] = [], avisos: string[] = [];
  return { almacen, capas, avisos, ent: new Entrenador({ almacen, demo: false, buscar: () => fuente, vivo: async () => vivoDemo(), cambia() {}, overlay: v => capas.push(v), compras() {}, avisar: t => avisos.push(t), ...extra }) };
};
const esperar = async (ok: () => boolean) => { for (let i = 0; i < 200 && !ok(); i++) await new Promise(r => setTimeout(r, 5)); assert.ok(ok()); };

test('lee una partida: rol, rival, CS, oro y muertes', async () => {
  const top = (await leer(5000))!, adc = (await leer(5003))!;
  assert.equal(top.rol, 'TOP'); assert.equal(adc.rol, 'BOTTOM');
  assert.ok([516, 86, 122, 875].includes(top.rival!)); assert.ok([81, 51, 22].includes(adc.rival!));
  assert.equal(top.metricas.oro15, top.oro[15]);
  assert.equal(top.muertes.length, top.d);
  assert.ok(Math.abs(top.metricas.csMin! - top.cs / (top.dur / 60)) < 1e-9);
});
test('la pista de la partida en vivo manda sobre lo deducido', async () => {
  const x = (await leer(5000, { rol: 'MIDDLE', rival: 134 }))!;
  assert.equal(x.rol, 'MIDDLE'); assert.equal(x.rival, 134);
});
test('remakes, ARAM y partidas de otra cuenta no cuentan; sin timeline no revienta', async () => {
  const j = await f.get('/lol-match-history/v1/games/5000');
  assert.equal(leerPartida({ ...j, gameDuration: 200 }, null, 'demo-puuid'), null);
  assert.equal(leerPartida({ ...j, queueId: 450 }, null, 'demo-puuid'), null);
  assert.equal(leerPartida(j, null, 'otra'), null);
  const x = leerPartida(j, null, 'demo-puuid')!;
  assert.equal(x.metricas.cs10, null); assert.equal(x.metricas.muertesLinea, null); assert.equal(x.metricas.muertes, x.d);
});
test('evaluar ordena de peor a mejor y respeta las de «cuantas menos, mejor»', () => {
  const n = evaluar([p({ metricas: { ...p({}).metricas, muertes: 11, csMin: 9 } })], METAS.TOP);
  assert.equal(n[0].metrica, 'muertes'); assert.ok(n[0].dist < 0);
  assert.ok(n.find(x => x.metrica === 'csMin')!.dist > 0);
});
test('ganar/perder pide un mínimo de partidas', () => {
  assert.equal(ganarPerder([p({}), p({ gana: false })]), null);
  assert.ok(ganarPerder(Array.from({ length: 10 }, (_, i) => p({ gana: i % 2 === 0 }))));
});
test('racha mala: solo la sesión abierta', () => {
  const H = 3_600_000, l = [p({ fecha: 0 }), p({ fecha: H, gana: false }), p({ fecha: 2 * H, gana: false })];
  assert.equal(rachaMala(l, 2.6 * H), 2);
  assert.equal(rachaMala(l, 9 * H), 0);
  assert.equal(rachaMala([], 0), 0);
  assert.equal(sesiones([...l, p({ fecha: 10 * H })]).length, 2);
});
test('un 2 de 2 no pasa por delante de un 60% en 20', () => {
  const l = [p({ campeon: 1 }), p({ campeon: 1 }), ...Array.from({ length: 20 }, (_, i) => p({ campeon: 2, gana: i < 12 }))];
  assert.equal(porCampeon(l)[0].campeon, 1 + Number((12 + 5) / 30 > (2 + 5) / 12));
});
test('metas de la semana: desde el lunes y solo su rol', () => {
  const ahora = new Date(2026, 11, 23, 20).getTime(), l = lunes(ahora);
  assert.equal(new Date(l).getDate(), 21);
  assert.equal(new Date(lunes(new Date(2026, 11, 27, 23).getTime())).getDate(), 21);
  const m = { id: 'x', rol: 'TOP' as const, metrica: 'muertes' as const, valor: 5, veces: 3 };
  assert.deepEqual(progreso(m, [p({ fecha: l + 1 }), p({ fecha: l - 1 }), p({ fecha: l + 2, rol: 'BOTTOM' }), p({ fecha: l + 3, metricas: { ...p({}).metricas, muertes: 6 } })], ahora), { hechas: 1, jugadas: 2 });
});
test('LP en una escala', () => {
  assert.equal(lpTotal('EMERALD', 'IV', 43), 2043); assert.equal(nombreTotal(2043), 'Esmeralda IV');
  assert.equal(nombreTotal(lpTotal('PLATINUM', 'I', 99)), 'Platino I'); assert.equal(lpTotal('MASTER', 'I', 50), 2850);
});
test('formato', () => { assert.equal(formato('oro15', 250), '+250'); assert.equal(formato('kp', 51.2), '51%'); assert.equal(formato('csMin', null), '–'); });

test('overlay: diferencia de CS, oro y visión parada', () => {
  const s = new Seguidor(), aj = new Almacen(null).datos.ajustes, a = s.leer(vivoDemo(600), aj)!;
  assert.equal(a.difCs, 84 - 72); assert.equal(a.oroAlto, true); assert.equal(a.visionParada, null);
  assert.equal(s.leer(vivoDemo(800), aj)!.visionParada, 3);
  assert.equal(s.leer({ ...vivoDemo(), gameData: { gameTime: 60, gameMode: 'ARAM' } }, aj), null);
});
test('objetivos: vuelta del dragón, alma y barón', () => {
  const con = (t: number, Events: any[]) => Object.fromEntries(objetivos({ ...vivoDemo(t), events: { Events } }).map(o => [o.nombre, o.en]));
  const d = (EventTime: number) => ({ EventName: 'DragonKill', EventTime, KillerName: 'Rival', DragonType: 'Fire' });
  assert.deepEqual(con(100, []), { Dragón: 200, Larvas: 380 });
  assert.deepEqual(con(1300, [d(1200)]), { Barón: 0, Dragón: 200 });
  assert.deepEqual(con(1700, [d(400), d(800), d(1200), d(1600), { EventName: 'BaronKill', EventTime: 1650 }]), { 'Dragón ancestral': 260, Barón: 310 });
});
test('pista en vivo: rol y rival', () => assert.deepEqual(pistaDe(vivoDemo(), { 122: { alias: 'Darius' } }), { rol: 'TOP', rival: 122 }));
test('draft: rol, rivales y no disponibles', async () => {
  const d = leerDraft(await f.get('/lol-champ-select/v1/session'), new Map(), { 122: ['TOP'], 134: ['MIDDLE', 'BOTTOM'], 111: ['UTILITY', 'JUNGLE'] });
  assert.equal(d.rol, 'TOP'); assert.equal(d.mio, 266); assert.deepEqual(d.rivales.map(x => [x.campeon, x.rol]), [[122, 'TOP'], [134, 'MIDDLE'], [111, 'UTILITY']]);
  assert.ok(d.fuera.includes(24) && d.fuera.includes(64) && !d.fuera.includes(266));
});

test('roles: el flexible va donde dejan hueco, y tus partidas pesan más que Riot cuando hay muchas', () => {
  const riot: Record<string, any> = { 1: ['MIDDLE', 'TOP'], 2: ['MIDDLE'], 3: ['TOP'] }, e = (campeon: number, real: any = null) => ({ campeon, real });
  const de = (l: any[], v = new Map()) => Object.fromEntries(repartir(l, v, riot).map(x => [x.campeon, x.rol]));
  assert.equal(de([e(1)])[1], 'MIDDLE');
  assert.deepEqual(de([e(1), e(2)]), { 1: 'TOP', 2: 'MIDDLE' });
  const vistas = contar(Array.from({ length: 30 }, () => p({ roles: [[1, 'UTILITY']] })));
  assert.equal(de([e(1)], vistas)[1], 'UTILITY');
  assert.deepEqual(repartir([e(1, 'JUNGLE'), e(2)], new Map(), riot)[0], { campeon: 1, rol: 'JUNGLE', seguro: 100, real: true });
  assert.equal(repartir([1, 2, 3, 98, 99].map(x => e(x)), new Map(), riot).length, 5);
  assert.deepEqual(repartir([], new Map(), riot), []);
});
test('las partidas guardadas por versiones viejas se completan sin duplicarse', async () => {
  const { ent, almacen } = montar(f), vieja = (await leer(5000))!;
  delete vieja.builds; almacen.datos.partidas.push(vieja);
  await ent.paso(); await esperar(() => !ent.estado().sincronizando && almacen.datos.partidas.length === 48);
  assert.equal(almacen.datos.partidas.filter(x => x.id === 5000).length, 1);
  assert.ok(almacen.datos.partidas.every(x => x.roles!.length === 10)); assert.deepEqual(almacen.datos.rolesRiot[122], ['TOP']);
});
const objetos = leerObjetos(OBJETOS.map(([id, name, priceTotal, m, from]) => ({ id, name, priceTotal, from, inStore: true, to: m ? [1] : [] })));
const ficha = (damageType: string, roles: string[], durability = 1, crowdControl = 1) => leerFicha({ tacticalInfo: { damageType }, roles, playstyleInfo: { durability, crowdControl } });
const AD = ficha('kPhysical', ['fighter'], 2), AP = ficha('kMagic', ['mage']), TANQUE = ficha('kPhysical', ['tank'], 3, 3), TIRADOR = ficha('kPhysical', ['marksman']);
// 9001-9005: rivales inventados, para probar una sola cosa cada vez
const build = (mio: number, rol: any, f: any[], extra: any = {}) => armar({ mio, rol, rival: 9001, rivales: f.map((_, i) => 9001 + i), aliados: [], fichas: { [mio]: BASES[mio][0] === 'critico' ? TIRADOR : AD, ...Object.fromEntries(f.map((x, i) => [9001 + i, x])) }, objetos, partidas: [], nombre: String, ...extra })!;
const lleva = (b: any) => [...b.core, ...b.variables].map((o: any) => o.id);
test('build: cambia según el daño, los tanques y las curas del rival', () => {
  const ap = lleva(build(266, 'TOP', [AP, AP, AP, AP, AP])), ad = lleva(build(266, 'TOP', [AD, AD, AD, AD, AD]));
  assert.ok(ap.includes(3156) && !ap.includes(6333)); assert.ok(ad.includes(6333) && !ad.includes(3156));
  assert.equal(build(266, 'TOP', [AP, AP, AP, AP, AP]).botas!.id, 3111); assert.equal(build(266, 'TOP', [AD, AD, AD, AD, AD]).botas!.id, 3047);
  assert.ok(lleva(build(222, 'BOTTOM', [TANQUE, TANQUE, AD, AP, TIRADOR])).includes(3036));
  const curan = build(222, 'BOTTOM', [], { rival: 0, rivales: [266, 16, 8], fichas: { 222: TIRADOR, 266: AD, 16: AP, 8: AP } });
  assert.ok(lleva(curan).includes(3033) && !lleva(curan).includes(3036)); assert.equal(curan.pronto!.id, 3123);
});
test('build: ni armadura contra un equipo mágico, ni se salta el orden de su base', () => {
  assert.ok(!lleva(build(122, 'TOP', [AP, AP, AP, AP, AP])).includes(3742)); assert.ok(lleva(build(122, 'TOP', [AD, AD, AD, AD, AD])).includes(3742));
  assert.deepEqual(lleva(build(81, 'BOTTOM', [TANQUE, TANQUE, TANQUE, AP, TIRADOR])).slice(0, 3), [3078, 3004, 6694]);
  assert.ok(!build(222, 'BOTTOM', [TANQUE, AD]).variables.some(v => v.otras.some(c => c.id === 3153)));
});
const ADCS = new Set([222, 202, 145, 81, 51, 22, 236, 21, 119, 18, 67, 96, 110, 429, 29, 15, 360, 498, 523, 895, 901, 804, 221, 42, 166, 235]);
test('build: si se curan mucho no propone quitar el corte de curas', () => {
  const b = build(82, 'TOP', [], { rival: 0, rivales: [266, 16, 8], fichas: { 82: ficha('kMagic', ['fighter']), 266: AD, 16: AP, 8: AP } });
  assert.deepEqual([...b.core, ...b.variables].filter(v => v.id === 3165).flatMap((v: any) => v.otras ?? []), []); assert.ok(lleva(b).includes(3165));
});
test('build: el core de tus seis campeones', () => {
  const core = (id: number, f: any[]) => build(id, 'TOP', f).core.map(c => c.id), nada: any[] = [];
  assert.deepEqual(core(39, nada), [3153, 3181]); assert.deepEqual(core(164, nada), [3078, 3074]); assert.deepEqual(core(777, nada), [3153, 6673, 3031]);
  assert.deepEqual(core(10, nada), [3115, 2510, 3089]); assert.deepEqual(core(36, nada), [3083, 3084, 3748]); assert.deepEqual(core(82, nada), [3116, 4633, 6653]);
  assert.equal(build(10, 'TOP', nada).botas!.id, 3009); assert.equal(build(82, 'TOP', [AD, AD, AD, AD, AD]).botas!.id, 3047); assert.equal(build(36, 'TOP', nada).salida[0].id, 1054);
});
test('build: vale para todos los campeones, sin repetir objetos ni grupos', () => {
  for (const id of Object.keys(BASES).map(Number)) for (const rol of ['TOP', 'BOTTOM']) for (const f of [[], [AP, TANQUE, AD, TIRADOR, AP], [TANQUE, TANQUE, TANQUE, TANQUE, TANQUE]]) {
    const b = build(id, rol, f), l = lleva(b), g = l.flatMap(gruposDe);
    assert.equal(l.length, rol === 'TOP' ? 5 : 6, `${id} ${rol}`); assert.equal(new Set(l).size, l.length); assert.equal(new Set(g).size, g.length, `${id}: ${l}`);
    assert.ok(b.botas && b.salida.length === 2);
    assert.ok(b.core.length >= 2 && b.core.length <= 3); if (rol === (ADCS.has(id) ? 'BOTTOM' : 'TOP')) assert.ok(b.variables.every(v => v.otras.length), `${id} ${rol} sin alternativa`);
    // al cambiar un hueco por cualquiera de sus alternativas, la build sigue siendo legal
    const todas = [...l, ...b.variables.flatMap(v => v.otras.map(o => o.id))]; assert.equal(new Set(todas).size, todas.length);
    for (const v of b.variables) for (const o of v.otras) { const h = l.map((y: number) => y === v.id ? o.id : y).flatMap(gruposDe); assert.equal(new Set(h).size, h.length, `${id}: ${o.nombre}`); }
    const or = ordenDe(b); assert.equal(or[2].id, b.core[0].id); assert.equal(or[3].id, b.botas!.id); assert.equal(or.at(-1)!.id, b.variables.at(-1)!.id);
  }
});
test('build: si el parche quita un objeto se salta, y uno nuevo entra si se ve en tus partidas', () => {
  const sin: any = { ...objetos, 9999: { nombre: 'Nuevo', precio: 3000, tienda: true, final: true, icono: '' } }; delete sin[3031];
  const partidas = Array.from({ length: 12 }, () => p({ builds: [[222, 'BOTTOM', true, [9999, 3032]]] }));
  const l = lleva(build(222, 'BOTTOM', [AD], { objetos: sin, partidas }));
  assert.ok(!l.includes(3031) && l.includes(9999)); assert.equal(build(222, 'BOTTOM', [], { objetos: {} }), null); assert.equal(build(222, 'UTILITY', []), null);
});
const con = (...ids: number[]) => ids.map((itemID, slot) => ({ itemID, count: 1, slot }));
test('compra: descuenta los componentes que llevas y gasta lo más posible', () => {
  const b = build(164, 'TOP', [AD, AD, AD, AD, AD]), c = (oro: number, ...l: number[]) => comprar(b, con(...l), oro, 600, objetos)!; // Camille: Trinidad 3333 = Brillo 900 + Fago 1100 + Hacha 1200 + 133
  const nada = c(0, 1055); assert.equal(nada.id, 3078); assert.equal(nada.coste, 3333); assert.equal(nada.falta, 3333); assert.deepEqual(nada.comprar, []);
  const x = c(1300, 1055, 3057); assert.equal(x.coste, 2433); assert.equal(x.falta, 1133); assert.ok(x.comprar.reduce((s, y) => s + y.precio, 0) <= 1300 && x.comprar.length > 0);
  // un Fago a medias (espada larga) solo cuesta lo que le queda
  const f = c(750, 1055, 1036, 3057, 3051); assert.deepEqual(f.comprar.map(y => [y.id, y.precio]), [[3044, 750]]);
  const ya = c(3400, 1055); assert.equal(ya.falta, 0); assert.equal(ya.comprar[0].id, 3078);
  assert.deepEqual(c(133 + 1200, 1055, 3057, 3044, 3051).comprar[0], { id: 3078, nombre: 'Fuerza de trinidad', precio: 133 }); assert.ok(c(133 + 1200, 1055, 3057, 3044, 3051).comprar.length > 1);
});
test('compra: sigue la build aunque cambies cosas', () => {
  const b = build(164, 'TOP', [AD, AD, AD, AD, AD]), ids = (...l: number[]) => pendientes(b, con(...l), objetos).map(x => x.id), v = b.variables;
  assert.equal(ids(3078)[0], b.botas!.id); assert.equal(ids(3078, 3158)[0], 3074); // otras botas también valen
  assert.ok(!ids(3078, v[0].otras[0].id).includes(v[0].id)); assert.equal(ids(3089).length, ids().length - 1); assert.ok(!ids(3089).includes(v.at(-1)!.id));
  assert.equal(comprar(b, con(3078, 3047, 3074, ...v.map(x => x.id)), 5000, 2000, objetos), null);
  // con la Hidra casi hecha, no te manda a otra cosa
  assert.equal(comprar(b, con(3078, 3077, 1053), 0, 900, objetos)!.id, 3074);
});
test('compra: salida, inventario lleno, talismán aparte y Manamune cargado', () => {
  const b = build(164, 'TOP', [AD]), s = comprar(b, [{ itemID: 3340, slot: 6 }], 500, 5, objetos)!;
  assert.deepEqual(s.comprar.map(x => x.id), [1055, 2003]); assert.equal(comprar(b, [], 500, 600, objetos)!.id, 3078);
  const lleno = comprar(b, con(1055, 2055, 2003, 1083, 1054, 1056), 1200, 600, objetos)!; assert.equal(lleno.lleno, true); assert.deepEqual(lleno.comprar, []);
  // lleno pero juntando piezas sí cabe
  assert.equal(comprar(b, con(1055, 2055, 2003, 3057, 3044, 3051), 133, 600, objetos)!.comprar[0].id, 3078);
  const ez = build(81, 'BOTTOM', [AD]); assert.ok(!pendientes(ez, con(3042), objetos).some(x => x.id === 3004));
});
test('compra: ninguna sugerencia se pasa de oro ni de huecos, con ningún campeón', () => {
  for (const id of Object.keys(BASES).map(Number)) { const b = build(id, 'TOP', [AP, TANQUE, AD, TIRADOR, AP]);
    for (const oro of [0, 350, 875, 1300, 2150, 3600, 7000]) for (const l of [[1055], [1055, 1036, 1028], [1055, b.core[0].id, 1001, 3133, 1029, 2003]]) {
      const c = comprar(b, con(...l), oro, 700, objetos)!, gasto = c.comprar.reduce((s, x) => s + x.precio, 0);
      assert.ok(gasto <= oro, `${id} con ${oro}: ${gasto}`); assert.ok(c.coste >= 0 && c.coste <= c.precio); assert.ok(c.comprar.every(x => x.nombre));
    } }
});
test('tienda: respeta tus conjuntos, no se duplica y no escribe si el cliente no los da', () => {
  const b = build(222, 'BOTTOM', [AD]), uno = conjuntos({ accountId: 7, itemSets: [{ uid: 'mio' }] }, b, 'x'), dos = conjuntos(uno, b, 'y');
  assert.equal(dos.itemSets.length, 2); assert.equal(dos.itemSets[1].uid, 'mio'); assert.equal(dos.accountId, 7);
  assert.throws(() => conjuntos({}, b, 'x'));
});
test('draft: pilla el campeón marcado sin bloquear, y si cambias se rehace la build', async () => {
  const s = (championId: number) => ({ localPlayerCellId: 2, myTeam: [{ cellId: 2, championId: 0, championPickIntent: 0, assignedPosition: 'bottom' }], theirTeam: [{ championId: 122 }],
    actions: [[{ type: 'ban', actorCellId: 2, championId: 51, completed: true }], [{ type: 'pick', actorCellId: 2, championId, completed: false }]] });
  assert.equal(leerDraft(s(222), new Map(), {}).mio, 222);
  let sesion = s(222);
  const tienda: any = {};

  const { ent } = montar({ ...f, get: async r => r.includes('champ-select') ? sesion : f.get(r), put: async (_r, c) => { tienda.puesto = c; } });
  assert.equal(await ent.paso(), 1000); assert.equal(ent.estado().build!.mio, 222); assert.equal(tienda.puesto, undefined); // sin activarlo no toca la tienda
  await ent.accion('tienda', {}); assert.equal(tienda.puesto.itemSets[0].associatedChampions[0], 222);
  await ent.accion('elegir', { mio: 202, rival: 0, rol: 'BOTTOM' }); assert.equal(ent.estado().build!.mio, 202);
  sesion = s(145); await ent.paso(); assert.equal(ent.estado().build!.mio, 145); assert.equal(tienda.puesto.itemSets[0].associatedChampions[0], 145);
});
test('build en partida: sale aunque no hubiera draft, una sola vez, y se quita al acabar', async () => {
  let fase = 'InProgress', j: any = vivoDemo();
  const compras: any[] = [];
  const { ent } = montar({ ...f, get: async r => r.endsWith('gameflow-phase') ? fase : f.get(r) }, { vivo: async () => j, compras: (c: any) => compras.push(c) });
  await ent.paso(); assert.equal(ent.estado().build, null);
  await ent.pasoVivo(); const b = ent.estado().build!; assert.equal(b.mio, 266); assert.equal(b.rival, 122); assert.equal(b.rol, 'TOP');
  assert.equal(compras.at(-1).id, b.core[0].id); assert.ok(compras.at(-1).coste < compras.at(-1).precio);
  await ent.accion('elegir', { mio: 58, rival: 0, rol: 'TOP' }); await ent.pasoVivo(); assert.equal(compras.at(-1).id, b.core[0].id); // mirar otro no cambia el overlay
  await ent.accion('elegir', { mio: 0, rival: 0, rol: 'TOP' });
  j = { ...j, allPlayers: [j.allPlayers[0]] }; await ent.pasoVivo(); await ent.paso(); assert.deepEqual([ent.estado().build!.mio, ent.estado().build!.rival], [266, 122]);
  fase = 'Lobby'; await ent.paso(); assert.equal(ent.estado().build, null);
});
const POOL = [39, 164, 777, 10, 36, 82];
const FI: any = { 39: AD, 164: AD, 777: AD, 10: ficha('kMixed', ['marksman']), 36: ficha('kPhysical', ['tank'], 3), 82: ficha('kMagic', ['fighter'], 2), 1: AD, 2: TIRADOR, 3: AD, 4: AP, 5: TANQUE, 6: TANQUE, 7: AP, 8: TIRADOR, 9: AP, 54: TANQUE, 74: AP, 238: ficha('kPhysical', ['assassin']) };
const mesa = (x: any = {}, extra: Partial<Mesa> = {}): Mesa => ({ draft: { rol: 'TOP', mio: 0, rivales: [], aliados: [], fuera: [], turno: { antes: 0, despues: 5, hecho: false }, ...x }, rol: 'TOP', rival: 0, aMano: false, pool: POOL, partidas: [], puuid: 'a', fichas: FI, nombre: String, ...extra });
const riv = (campeon: number, seguro = 100, rol: any = 'TOP') => ({ campeon, rol, seguro, real: false });
const de = (l: any[], c: number, k: string) => l.find(x => x.campeon === c).partes.filter((y: any) => y.clave === k).reduce((s: number, y: any) => s + y.puntos, 0);
test('picks: a ciegas prima lo seguro, y viendo al rival manda el matchup', () => {
  const ciego = recomendar(mesa()); assert.equal(ciego[0].campeon, 36); assert.equal(ciego.at(-1)!.campeon, 777);
  const heimer = recomendar(mesa({ rivales: [riv(74)] }, { rival: 74 })); assert.ok(de(heimer, 82, 'rival') < -7 && de(heimer, 82, 'ciego') === 0);
  // si solo es probable que sea tu rival, pesa a medias y sigue contando el riesgo
  const duda = recomendar(mesa({ rivales: [riv(74, 50)] }, { rival: 74 })); assert.ok(de(duda, 82, 'rival') > de(heimer, 82, 'rival')); assert.ok(de(duda, 777, 'ciego') < 0);
  assert.equal(duelo(39, 777), 55); assert.equal(duelo(1, 2), null);
});
test('picks: mira el daño y el aguante que faltan, y a su equipo', () => {
  const fisicos = recomendar(mesa({ aliados: [1, 2, 3] })); assert.ok(de(fisicos, 82, 'equipo') > de(fisicos, 39, 'equipo') + 5); assert.ok(de(fisicos, 36, 'equipo') > de(fisicos, 39, 'equipo'));
  const magicos = recomendar(mesa({ aliados: [4, 7, 9] })); assert.ok(de(magicos, 39, 'equipo') > de(magicos, 82, 'equipo'));
  const lejos = recomendar(mesa({ rivales: [riv(7, 90, 'MIDDLE'), riv(8, 90, 'BOTTOM'), riv(9, 90, 'UTILITY'), riv(4, 90, 'JUNGLE')] })); assert.ok(de(lejos, 82, 'contra') < 0 && de(lejos, 39, 'contra') > 0);
});
test('picks: tus partidas cuentan, y lo baneado o cogido no sale', () => {
  const m = (gana: boolean, oro15: number) => Array.from({ length: 12 }, () => p({ campeon: 164, gana, metricas: { ...p({}).metricas, oro15 } }));
  const bien = recomendar(mesa({}, { partidas: m(true, 600) })), mal = recomendar(mesa({}, { partidas: m(false, -600) }));
  assert.equal(bien[0].campeon, 164); assert.ok(de(bien, 164, 'linea') > 0 && de(mal, 164, 'linea') < 0 && de(mal, 164, 'tu') < 0);
  assert.ok(!recomendar(mesa({ fuera: [36, 82] })).some(x => [36, 82].includes(x.campeon)));
  assert.ok(recomendar(mesa({ mio: 54 })).some(x => x.campeon === 54)); // lo que marcas se valora aunque no sea de tu pool
  const vs = [[1, 'TOP', false, []], [39, 'TOP', true, []]] as any; assert.ok(de(recomendar(mesa({ rivales: [riv(1)] }, { rival: 1, partidas: Array.from({ length: 6 }, () => p({ builds: vs })) })), 39, 'rival') > 0);
});
test('turno: cuántos rivales eligen antes y después', () => {
  const a = (actorCellId: number, completed = false) => ({ type: 'pick', actorCellId, completed }), s = (actions: any[]) => ({ localPlayerCellId: 1, myTeam: [0, 1, 2, 3, 4].map(cellId => ({ cellId })), theirTeam: [], actions });
  const orden = [[{ ...a(5), type: 'ban' }], [a(5, true)], [a(0), a(1)], [a(6), a(7)], [a(2), a(3)], [a(8), a(9)], [a(4)]];
  assert.deepEqual(leerTurno(s(orden)), { antes: 0, despues: 4, hecho: false });
  assert.deepEqual(leerTurno({ ...s(orden), localPlayerCellId: 4 }), { antes: 4, despues: 0, hecho: false });
  assert.deepEqual(leerTurno({}), { antes: 0, despues: 5, hecho: false });
  assert.match(situacion(mesa()), /a ciegas: 5/); assert.match(situacion(mesa({ rivales: [riv(74)] }, { rival: 74 })), /counterpickear: tu/); assert.match(situacion(mesa({ turno: { antes: 2, despues: 0, hecho: false } })), /espera/);
});
test('picks en el draft: salen sin marcar nada y se van al bloquear; el pool se edita', async () => {
  let hecho = false;
  const { ent, almacen } = montar({ ...f, get: async r => { const x = await f.get(r); return r.includes('champ-select') && hecho ? { ...x, actions: [[{ type: 'pick', actorCellId: 0, championId: 266, completed: true }]] } : x; } });
  await ent.paso(); await esperar(() => !ent.estado().sincronizando); assert.ok(ent.estado().picks.length >= 5); assert.ok(ent.estado().situacion);
  assert.ok(!ent.estado().picks.some(x => x.campeon === 164)); // baneada
  await ent.accion('pool', { rol: 'TOP', id: '36' }); assert.ok(!almacen.datos.ajustes.pool.TOP.includes(36)); assert.ok(!ent.estado().picks.some(x => x.campeon === 36));
  await ent.accion('pool', { rol: 'TOP', id: '36', dentro: true }); assert.ok(ent.estado().picks.some(x => x.campeon === 36)); await assert.rejects(ent.accion('pool', { rol: 'TOP', id: 'x' }));
  hecho = true; await ent.paso(); assert.deepEqual(ent.estado().picks, []); assert.equal(ent.estado().build!.mio, 266);
});
test('ciclo entero: conecta, juega, detecta el final y mete la partida nueva una sola vez', async () => {
  let fase = 'Lobby', acabada = false;
  const fuente: Fuente = { ...f, get: async r => {
    if (r.endsWith('gameflow-phase')) return fase;
    if (r === '/lol-gameflow/v1/session') return { gameData: { gameId: 5047 } };
    const x = await f.get(r);
    return r.includes('/matches?') && !acabada ? { games: { games: x.games.games.filter((g: any) => g.gameId !== 5047) } } : x;
  } };
  const { ent, almacen, capas } = montar(fuente);
  await ent.paso(); await esperar(() => !ent.estado().sincronizando && almacen.datos.partidas.length > 0);
  assert.equal(almacen.datos.partidas.some(x => x.id === 5047), false);
  fase = 'InProgress'; await ent.paso(); await ent.pasoVivo();
  assert.ok(capas.at(-1)); assert.equal(almacen.datos.pistas[5047].rol, 'TOP');
  fase = 'EndOfGame'; await ent.paso();
  acabada = true; await ent.paso(); await ent.paso(); await ent.paso();
  assert.equal(almacen.datos.partidas.filter(x => x.id === 5047).length, 1);
  assert.equal(new Set(almacen.datos.partidas.map(x => x.id)).size, almacen.datos.partidas.length);
});
test('overlay: sale sin el cliente, aguanta un fallo suelto y se quita al acabar', async () => {
  let hay = false;
  const { ent, capas } = montar(f, { buscar: () => null, vivo: async () => { if (!hay) throw Error('no'); return vivoDemo(); } });
  assert.equal(await ent.pasoVivo(), 2000); assert.equal(capas.length, 0);
  hay = true; await ent.paso(); await ent.pasoVivo(); assert.ok(capas.at(-1));
  hay = false; await ent.pasoVivo(); assert.ok(capas.at(-1));
  await ent.pasoVivo(); await ent.pasoVivo(); assert.equal(capas.at(-1), null);
});
test('overlay: práctica sí, ARAM no, y Swiftplay sin tiempos', () => {
  const aj = new Almacen(null).datos.ajustes, con = (gameMode: string, mapNumber?: number) => new Seguidor().leer({ ...vivoDemo(), gameData: { gameTime: 700, gameMode, mapNumber } }, aj);
  assert.equal(con('PRACTICETOOL', 11)!.objetivos.length, 2); assert.equal(con('SWIFTPLAY', 11)!.objetivos.length, 0); assert.equal(con('ARAM', 12), null);
});
test('si se cierra el cliente, se desconecta sin perder datos', async () => {
  let roto = false;
  const { ent, almacen } = montar({ ...f, get: async r => { if (roto) throw Error('cerrado'); return f.get(r); } }, {});
  await ent.paso(); await esperar(() => !ent.estado().sincronizando && almacen.datos.partidas.length === 48);
  roto = true; await ent.paso();
  assert.equal(ent.estado().conectado, false); assert.equal(ent.estado().partidas.length, 48);
});
test('acciones: rechaza números malos y guarda los buenos', async () => {
  const { ent, almacen } = montar(f);
  await assert.rejects(ent.accion('metas', { rol: 'TOP', metas: { csMin: 'hola' } }));
  await assert.rejects(ent.accion('metas', { rol: 'TOP', metas: { csMin: '' } }));
  await ent.accion('metas', { rol: 'TOP', metas: { csMin: '8.5' } });
  assert.equal(almacen.datos.ajustes.metas.TOP.csMin, 8.5);
  const aj = { avisoOro: 1300, derrotas: 2, carpeta: '', overlay: 'on', opacidad: '40', opacidadTab: '90' };
  await ent.accion('ajustes', aj); assert.equal(almacen.datos.ajustes.opacidad, 40);
  await assert.rejects(ent.accion('ajustes', { ...aj, opacidad: 0 }));
  await ent.accion('nota', { mio: 266, rival: 122, texto: ' ojo ' }); assert.equal(almacen.datos.notas['266:122'], 'ojo');
  await ent.accion('nota', { mio: 266, rival: 122, texto: '' }); assert.equal('266:122' in almacen.datos.notas, false);
});
test('almacén: guarda, recupera y aparta un archivo roto', () => {
  const c = mkdtempSync(join(tmpdir(), 'elo-')), a = new Almacen(c);
  a.datos.notas['1:2'] = 'hola'; a.guardar();
  assert.equal(new Almacen(c).datos.notas['1:2'], 'hola');
  writeFileSync(join(c, 'datos.json'), '{roto');
  assert.deepEqual(new Almacen(c).datos.partidas, []);
  assert.ok(readdirSync(c).some(x => x.includes('.roto-')));
});
test('cliente: lee el lockfile y se identifica por HTTPS', async () => {
  const c = mkdtempSync(join(tmpdir(), 'elo-'));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', join(c, 'k'), '-out', join(c, 'c'), '-days', '1', '-subj', '/CN=rclient'], { stdio: 'ignore' });
  let recibido = '';
  const srv = createServer({ key: readFileSync(join(c, 'k')), cert: readFileSync(join(c, 'c')) }, (q, r) => {
    if (q.method === 'PUT') { let t = ''; q.on('data', d => t += d).on('end', () => { recibido = t; r.writeHead(204); r.end(); }); return; }
    const ok = q.headers.authorization === 'Basic ' + Buffer.from('riot:secreta').toString('base64');
    r.writeHead(ok ? 200 : 401); r.end(JSON.stringify({ ruta: q.url }));
  });
  await new Promise<void>(ok => srv.listen(0, '127.0.0.1', ok));
  writeFileSync(join(c, 'lockfile'), `LeagueClient:1:${(srv.address() as any).port}:secreta:https`);
  assert.deepEqual(await buscarCliente(c)!.get('/hola'), { ruta: '/hola' });
  await buscarCliente(c)!.put('/x', { a: 'ñ' }); assert.equal(recibido, '{"a":"ñ"}');
  srv.closeAllConnections(); srv.close();
});
