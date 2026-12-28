import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:https';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { Almacen } from '../src/almacen';
import { armar, BASES, conjuntos, gruposDe, ordenDe, leerFicha, leerObjetos } from '../src/build';
import { OBJETOS } from '../src/demo-objetos';
import { botasGratis, comprar, pendientes } from '../src/compra';
import { buscarCampeon, evaluar, ganarPerder, listaCampeones, lpTotal, lunes, nombreTotal, ordenarPool, porCampeon, progreso, sesiones } from '../src/analisis';
import { fuenteDemo, parcheDemo, vivoDemo, vivoLleno } from '../src/demo';
import { Entrenador, leerDraft, leerTurno } from '../src/entrenador';
import { buscarCliente } from '../src/lcu';
import { formato, METAS } from '../src/metricas';
import { leerPartida } from '../src/partida';
import { META } from '../src/meta';
import { datosDe, ponCores, sonCores, runasDe as textoRunas, variantesDe } from '../src/variantes';
import { ponMeta, tierDe } from '../src/tier';
import { barra, traerMaestria, valeMaestria } from '../src/maestria';
import { lectura, duelo, recomendar, situacion, type Mesa } from '../src/picks';
import { cruceDe, CRUZ } from '../src/cruces';
import { aplicar, cambiar, opcionesDe, pega } from '../src/cambios';
import { colasAbiertas, leerMando, mandar } from '../src/mando';
import { aconsejar, Consejero, seguir, verRivales } from '../src/viva';
import { costumbres, enPalabras, hecha } from '../src/costumbre';
import { conSop, cifras, modaDe, ponCifras } from '../src/cruces';
import { candidatos, crear, ganadas, influye, medibles, progreso as avance, revisar } from '../src/objetivo';
import { comparar, puntuar, tendencia, varaDe } from '../src/nota';
import { novedades, ponNovedades } from '../src/novedades';
import { cambiosRiot } from '../cambios-riot.mjs';
import { COUNTERS, countersDe, counterea } from '../src/counters';
import { apuntar, limpiar } from '../src/registro';
import { foco, repasar } from '../src/repaso';
import { permitir, ponerLinea, verEn } from '../src/repeticion';
import { CON_PLAN, planDeLinea } from '../src/linea';
import { colocar, elegirHechizos, leerHechizos } from '../src/hechizos';
import { importar, leerRunas, nombrePagina, ordenar, recomendarRunas } from '../src/runas';
import { createServer as servidorHttp } from 'node:http';
import { Coach, conClaude, contexto, cuesta, deMentira, GENERAL, porque, probarClave, type Responde } from '../src/coach';
import { hablado } from '../src/hablado';
import { Locutor, type Proceso } from '../src/locutor';
import { CON_GUIA, guiaDe } from '../src/guias';
import { contar, ponSitios, probabilidades, repartir, ROLES } from '../src/roles';
import { SITIOS } from '../src/sitios';
import type { Fuente, Partida, Vivo } from '../src/tipos';
import { lecciones, malRato, miDuelo, misTramos } from '../src/aprender';
import { recomendarBaneos } from '../src/baneos';
import { Grabador, medidas, rango, type Camara } from '../src/grabar';
import { cerrarMp4, recortarMp4 } from '../src/mp4';
import { elRival, mirarRival, mirarTodos, resumirRival } from '../src/rival';
import { habilidadesDe, leerSubidas, ordenEntero, siguiente, subirAhora } from '../src/habilidades';
import { conQuien, cuantas, enSesion, resumirSesion } from '../src/sesion';
import { corte, fuerza, loQueGana } from '../src/ganar';
import { POOL as SERIE_POOL } from '../src/pool';
import { contraMiElo, metasDeElo } from '../src/elo';
import { AVISOS, frases, Voz } from '../src/voz';
import { cambio, otroLunes, resumir } from '../src/semana';
import { leerMinutos, mediaFases, repartir as porFases } from '../src/fases';
import { avisar, enCorto } from '../src/aviso';
import { Calzado } from '../src/calzado';
import { CAPAS, medida, NOMBRES, sale } from '../src/capas';
import { leerBot, mediaBot, repasarBot } from '../src/repasobot';
import { chequear, enTexto, GUARDA, resumen as cuentaChequeo } from '../src/chequeo';
import { CHEQUEO_DEMO } from '../src/demo';
import { CON_DESPUES, muertesPorTramo, planDespues } from '../src/despues';
import { CON_PLAN_BOT, encaje, estiloDe, leccionesBot, planDeBot, supports } from '../src/bot';
import { peores, ratos } from '../ui/visor';
import { CIFRAS } from '../src/cifras';
import { leerCifras, sitioCs, type Trozo } from '../src/pantalla';
import { ContadorCs, minions } from '../src/cs';
import { csEsperados, objetivos, pistaDe, rivalEnVivo, Seguidor } from '../src/vivo';

const f = fuenteDemo();
const leer = async (id: number, pista?: any) => leerPartida(await f.get(`/lol-match-history/v1/games/${id}`), await f.get(`/lol-match-history/v1/game-timelines/${id}`), 'demo-puuid', pista);
const p = (x: Partial<Partida>): Partida => ({ id: 1, puuid: 'a', fecha: 0, dur: 1800, cola: 420, campeon: 1, rival: 2, rol: 'TOP', gana: true, k: 0, d: 0, a: 0, cs: 0, oro: [], muertes: [],
  metricas: { csMin: 7, cs10: 70, oro15: 0, muertes: 5, muertesLinea: 1, muertesSolo: 1, kp: 50, dano: 22, vision: .7 }, ...x });
const montar = (fuente: Fuente, extra: any = {}) => {
  const almacen = new Almacen(null), capas: (Vivo | null)[] = [], avisos: string[] = [];
  return { almacen, capas, avisos, ent: new Entrenador({ almacen, demo: false, buscar: () => fuente, vivo: async () => vivoDemo(), cambia() {}, overlay: v => capas.push(v), compras() {}, rep: { leer: async () => { throw Error('nada'); }, poner: async () => {} }, carpetas: () => [], avisar: t => avisos.push(t), ...extra }) };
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
  const riot: Record<string, any> = { 9001: ['MIDDLE', 'TOP'], 9002: ['MIDDLE'], 9003: ['TOP'] }, e = (campeon: number, real: any = null) => ({ campeon, real });
  const de = (l: any[], v = new Map()) => Object.fromEntries(repartir(l, v, riot).map(x => [x.campeon, x.rol]));
  assert.equal(de([e(9001)])[9001], 'MIDDLE');
  assert.deepEqual(de([e(9001), e(9002)]), { 9001: 'TOP', 9002: 'MIDDLE' });
  const vistas = contar(Array.from({ length: 30 }, () => p({ roles: [[9001, 'UTILITY']] })));
  assert.equal(de([e(9001)], vistas)[9001], 'UTILITY');
  assert.deepEqual(repartir([e(9001, 'JUNGLE'), e(9002)], new Map(), riot)[0], { campeon: 9001, rol: 'JUNGLE', seguro: 100, real: true });
  assert.equal(repartir([9001, 9002, 9003, 9098, 9099].map(x => e(x)), new Map(), riot).length, 5);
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
  assert.deepEqual([...b.core, ...b.variables].filter(v => v.id === 3165).flatMap((v: any) => v.otras ?? []), []); assert.ok(lleva(b).some(i => [3165, 3075].includes(i)));
});
test('build: el core de tus seis campeones', () => {
  const core = (id: number, f: any[]) => build(id, 'TOP', f).core.map(c => c.id), nada: any[] = [];
  assert.deepEqual(core(39, nada), [3153, 3181, 6333]); assert.deepEqual(core(164, nada), [3078, 3074, 6333]); assert.deepEqual(core(777, nada), [3153, 6673, 3031]);
  assert.deepEqual(core(10, nada), [3115, 2510, 3089]); assert.deepEqual(core(36, nada), [3083, 3084, 3748]); assert.deepEqual(core(82, nada), [4633, 3116, 6653]);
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
    const or = ordenDe(b); assert.equal(or.filter(p => p !== b.botas)[2].id, b.core[0].id); assert.equal(or.indexOf(b.botas!), 2 + b.botasEn + (b.pronto && b.botasEn > 1 ? 1 : 0)); assert.equal(or.at(-1)!.id, b.variables.at(-1)!.id);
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
  const f = c(750, 1055, 1036, 3057, 3051, 1001); assert.deepEqual(f.comprar.map(y => [y.id, y.precio]), [[3044, 750]]);
  const ya = c(3400, 1055); assert.equal(ya.falta, 0); assert.equal(ya.comprar[0].id, 3078);
  assert.deepEqual(c(133 + 1200, 1055, 3057, 3044, 3051).comprar[0], { id: 3078, nombre: 'Fuerza de trinidad', precio: 133 }); assert.ok(c(133 + 1200, 1055, 3057, 3044, 3051).comprar.length > 1);
});
const ruta = (b: any, oro: number, ...l: number[]) => { const x = comprar(b, con(...l), oro, 600, objetos)!; return { ya: x.comprar.map(y => y.id), pasos: x.pasos.map(y => [y.id, y.falta]) }; };
test('compra: pieza a pieza y en orden, con lo que falta para llegar a cada una', () => {
  const b = build(164, 'TOP', [AD, AD, AD, AD, AD]), c = (oro: number, ...l: number[]) => ruta(b, oro, 1055, ...l);
  assert.deepEqual(c(0), { ya: [], pasos: [[3057, 900], [1001, 1200], [3044, 2300], [3051, 3500]] }); // Brillo, Brillo y botas, y Fago…
  assert.deepEqual(c(900), { ya: [3057], pasos: [[1001, 300], [3044, 1400], [3051, 2600], [3078, 2733]] });
  assert.deepEqual(c(1250).ya, [3057, 1001]);
  assert.deepEqual(c(1600).ya, [3057, 1001, 1028]); assert.deepEqual(c(1600).pasos[0], [3044, 700]); // y con lo que sobra, parte del Fago
  assert.equal(c(0, 3057).pasos[0][0], 1001); assert.deepEqual(c(0, 3057, 1001).pasos[0], [3044, 1100]);
  assert.deepEqual(c(0, 3047).pasos.slice(0, 2), [[3057, 900], [3044, 2000]]); // con botas hechas no salen
  assert.deepEqual(c(0, 1028).pasos[0], [3044, 700]); // lo empezado va primero
  assert.deepEqual(c(3400).ya, [3078]); assert.deepEqual(c(3400).pasos[0], [1001, 233]);
});
test('compra: cada campeón compra a su manera', () => {
  const nada = [AD, AP, TIRADOR, TANQUE, AP], ids = (id: number, x: any = {}, ...l: number[]) => ruta(build(id, 'TOP', nada, x), 0, 1055, ...l).pasos.map(y => y[0]);
  assert.deepEqual(ids(39), [1053, 1001, 1043, 1037]);          // Irelia: Cetro, botas
  assert.deepEqual(ids(777).slice(0, 4), [1001, 1042, 1042, 3006]); // Yone: Grebas del tirón
  assert.equal(ruta({ ...build(777, 'TOP', nada), rival: 114 }, 0, 1055).pasos[0][0], 1053); // en mal matchup, Cetro antes
  assert.deepEqual(ids(10).slice(0, 2), [1043, 1001]);
  assert.deepEqual(ids(36), [1011, 1011, 1011, 3801]);          // Mundo: tres cinturones y sin botas sueltas
  assert.deepEqual(ids(36, {}, 1011, 1011), [1011, 3801, 3083, 1011]); // con dos, solo falta uno para el siguiente
  const morde = (rival: number, f: any) => build(82, 'TOP', [], { rival, rivales: [rival], fichas: { 82: ficha('kMagic', ['fighter']), [rival]: f } });
  assert.equal(morde(122, AD).core[0].id, 4633); assert.equal(ruta(morde(122, AD), 0, 1056).pasos[0][0], 3147); assert.equal(morde(17, AP).core[0].id, 3116);
});
test('botas: las mejoradas van cuando tocan, también de tercer objeto', () => {
  const suave = [TANQUE, AD, AP, ficha('kMixed', ['fighter']), ficha('kMixed', ['mage'])], en = (id: number, r: any[]) => build(id, 'TOP', r);
  const duro = en(39, [AD, AD, TIRADOR, AD, AD]), tarde = Array.from([suave, [ficha('kMixed', ['fighter']), ficha('kMixed', ['mage']), ficha('kMixed', ['fighter']), AP, AD]]).map(r => en(39, r)).find(b => b.botasEn === 2)!;
  assert.equal(duro.botasEn, 1); assert.ok(tarde);
  const o = ordenDe(tarde).map(x => x.id); assert.equal(o.indexOf(tarde.botas!.id), o.indexOf(tarde.core[1].id) + 1); assert.match(tarde.botas!.motivo, /tercer/);
  // con dos objetos, tocan las botas mejoradas; y las básicas no esperan tanto
  assert.ok(ruta(tarde, 0, tarde.core[0].id, 1001).pasos.every(x => x[0] !== tarde.botas!.id)); assert.ok(ruta(tarde, 0, tarde.core[0].id, tarde.core[1].id, 1001).pasos.some(x => x[0] === tarde.botas!.id));
  assert.equal(en(36, suave).botasEn, 2); assert.equal(en(777, suave).botasEn, 0); assert.equal(ordenDe(en(777, suave)).find(x => x.precio > 500)!.id, 3006);
});
test('compra: sigue la build aunque cambies cosas', () => {
  const b = build(164, 'TOP', [AD, AD, AD, AD, AD]), ids = (...l: number[]) => pendientes(b, con(...l), objetos).map(x => x.id), v = b.variables;
  assert.equal(ids(3078)[0], b.botas!.id); assert.equal(ids(3078, 3158)[0], 3074); // otras botas también valen
  assert.ok(!ids(3078, v[0].otras[0].id).includes(v[0].id)); assert.equal(ids(3089).length, ids().length - 1); assert.ok(!ids(3089).includes(v.at(-1)!.id));
  assert.equal(comprar(b, con(3078, 3047, 3074, ...b.core.map(x => x.id), ...v.map(x => x.id)), 5000, 2000, objetos), null);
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
      assert.ok(gasto <= oro, `${id} con ${oro}: ${gasto}`); assert.ok(c.coste >= 0 && c.coste <= c.precio); assert.ok(c.comprar.every(x => x.nombre)); assert.ok(c.pasos.every((x, i, l) => x.falta > 0 && x.nombre && (!i || x.falta >= l[i - 1].falta)));
    } }
});
test('tienda: respeta tus conjuntos, no se duplica y no escribe si el cliente no los da', () => {
  const b = build(222, 'BOTTOM', [AD]), uno = conjuntos({ accountId: 7, itemSets: [{ uid: 'mio' }] }, b, 'x'), dos = conjuntos(uno, b, 'y');
  assert.equal(dos.itemSets.length, 2); assert.equal(dos.itemSets[1].uid, 'mio'); assert.equal(dos.accountId, 7);
  assert.throws(() => conjuntos({}, b, 'x'));
  const y = build(777, 'TOP', [AD]), ids = (sin: boolean) => conjuntos({ itemSets: [] }, y, 'x', sin).itemSets[0].blocks.flatMap((q: any) => q.items.map((i: any) => Number(i.id)));
  assert.ok(ids(false).includes(y.botas!.id)); assert.ok(!ids(true).includes(y.botas!.id) && !ids(true).includes(1001)); assert.ok(ids(true).includes(y.core[0].id)); // con Calzado mágico
});
test('draft: pilla el campeón marcado sin bloquear, y si cambias se rehace la build', async () => {
  const s = (championId: number) => ({ localPlayerCellId: 2, myTeam: [{ cellId: 2, championId: 0, championPickIntent: 0, assignedPosition: 'bottom' }], theirTeam: [{ championId: 122 }],
    actions: [[{ type: 'ban', actorCellId: 2, championId: 51, completed: true }], [{ type: 'pick', actorCellId: 2, championId, completed: false }]] });
  assert.equal(leerDraft(s(222), new Map(), {}).mio, 222);
  let sesion = s(222);
  const tienda: any = {}; let runas: number[] = [];

  const { ent } = montar({ ...f, get: async r => r.includes('champ-select') ? sesion : r.endsWith('/currentpage') ? { selectedPerkIds: runas } : f.get(r), put: async (_r, c) => { tienda.puesto = c; } });
  assert.equal(await ent.paso(), 1000); assert.equal(ent.estado().build!.mio, 222); assert.equal(tienda.puesto, undefined); // sin activarlo no toca la tienda
  await ent.accion('tienda', {}); assert.equal(tienda.puesto.itemSets[0].associatedChampions[0], 222);
  await ent.accion('elegir', { mio: 202, rival: 0, rol: 'BOTTOM' }); assert.equal(ent.estado().build!.mio, 202);
  sesion = s(145); await ent.paso(); assert.equal(ent.estado().build!.mio, 145); assert.equal(tienda.puesto.itemSets[0].associatedChampions[0], 145);
  runas = [8304]; await ent.paso(); assert.match(ent.estado().enTienda, /sin botas/); runas = []; await ent.paso(); assert.doesNotMatch(ent.estado().enTienda, /sin botas/); // y si cambias de runas, se rehace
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
  const ciego = recomendar(mesa()); const aCiegas = [...POOL].sort((a, b) => de(ciego, b, 'ciego') - de(ciego, a, 'ciego')); assert.equal(aCiegas[0], 164); assert.ok([39, 36].includes(aCiegas.at(-1)!));
  const heimer = recomendar(mesa({ rivales: [riv(238)] }, { rival: 238 })); assert.ok(de(heimer, 82, 'rival') < -7 && de(heimer, 82, 'ciego') === 0);
  // si solo es probable que sea tu rival, pesa a medias y sigue contando el riesgo
  const duda = recomendar(mesa({ rivales: [riv(238, 50)] }, { rival: 238 })); assert.ok(de(duda, 82, 'rival') > de(heimer, 82, 'rival')); assert.ok(de(duda, 39, 'ciego') < 0);
  assert.equal(duelo(39, 777), 53.5); assert.equal(duelo(1, 2), null);
});
test('picks: mira el daño y el aguante que faltan, y a su equipo', () => {
  const fisicos = recomendar(mesa({ aliados: [1, 2, 3] })); assert.ok(de(fisicos, 82, 'equipo') > de(fisicos, 39, 'equipo') + 5); assert.ok(de(fisicos, 36, 'equipo') > de(fisicos, 39, 'equipo'));
  const magicos = recomendar(mesa({ aliados: [4, 7, 9] })); assert.ok(de(magicos, 39, 'equipo') > de(magicos, 82, 'equipo'));
  const lejos = recomendar(mesa({ rivales: [riv(7, 90, 'MIDDLE'), riv(8, 90, 'BOTTOM'), riv(9, 90, 'UTILITY'), riv(4, 90, 'JUNGLE')] })); assert.ok(de(lejos, 82, 'contra') < 0 && de(lejos, 39, 'contra') > 0);
});
test('picks: cada uno dice por qué, y a ciegas quién lo puede castigar', () => {
  const l = recomendar(mesa()); assert.ok(l.every(x => x.porque && x.ganas)); assert.ok(l.some(x => /seguro sin saber/.test(x.porque)));
  assert.ok(l.some(x => /te sacan a \d+ \(gana el [\d,]+%\)/.test(x.ojo ?? '')));
  const y = recomendar(mesa({ rivales: [riv(238)] }, { rival: 238 })); assert.ok(y.every(x => !x.ojo)); assert.equal(y.filter(x => /mejor lleva a 238/.test(x.porque)).length, 1); // con el rival a la vista ya no hace falta
  const solo = recomendar(mesa({}, { pool: [39] })); assert.equal(solo.length, 1); assert.ok(!/De los tuyos/.test(solo[0].porque));
});
test('maestría: se lee del cliente, puntúa y sin ella no se inventa nada', async () => {
  const hoy = Date.now(), M = (puntos: number, dias = 1) => ({ nivel: 9, puntos, fecha: hoy - dias * 86_400_000 });
  const v = (x: any) => valeMaestria(x, hoy).puntos;
  assert.ok(v(undefined) < v(M(5000)) && v(M(5000)) < v(M(60_000)) && v(M(60_000)) < v(M(300_000)) && v(M(9e6)) <= 8);
  assert.ok(v(M(300_000, 200)) < v(M(300_000))); assert.match(valeMaestria(M(148_200, 95), hoy).texto, /Maestría 9, con 148 mil puntos\. Llevas 3 meses/);
  assert.deepEqual([barra(0), barra(600_000), barra(9e6)], [0, 100, 100]);
  const fuente = (rutas: Record<string, any>) => ({ get: async (r: string) => { if (r in rutas) return rutas[r]; throw new Error('404'); } }) as any, uno = [{ championId: 39, championLevel: 12, championPoints: 148_000, lastPlayTime: 5 }, { championId: 0 }];
  assert.deepEqual(await traerMaestria(fuente({ '/lol-champion-mastery/v1/local-player/champion-mastery': uno }), 0), { 39: { nivel: 12, puntos: 148_000, fecha: 5 } });
  assert.ok(await traerMaestria(fuente({ '/lol-collections/v1/inventories/7/champion-mastery': uno }), 7)); assert.equal(await traerMaestria(fuente({}), 7), null);
  const con = recomendar(mesa({}, { maestrias: { 39: M(400_000) } })), sin = recomendar(mesa());
  assert.ok(de(con, 39, 'maestria') > 0 && de(con, 82, 'maestria') < 0); assert.ok(con.find(x => x.campeon === 39)!.maestria!.barra > 80);
  assert.ok(sin.every(x => !x.maestria && !x.partes.some(y => y.clave === 'maestria')));
  // ganar o perder con él ya no toca esa nota
  const gana = (g: boolean) => de(recomendar(mesa({}, { maestrias: { 39: M(50_000) }, partidas: Array.from({ length: 9 }, () => p({ campeon: 39, gana: g })) })), 39, 'maestria'); assert.equal(gana(true), gana(false));
});
test('draft: los cinco tuyos por rol, quién ha bloqueado, y qué falta', () => {
  const d = leerDraft({ localPlayerCellId: 0, myTeam: [{ cellId: 0, championId: 0, championPickIntent: 39, assignedPosition: 'top' }, { cellId: 1, championId: 64, assignedPosition: 'jungle' }, { cellId: 2, championId: 0, championPickIntent: 103, assignedPosition: 'middle' }], theirTeam: [],
    actions: [[{ type: 'pick', actorCellId: 1, championId: 64, completed: true }], [{ type: 'pick', actorCellId: 0, championId: 39, completed: false }]], bans: { myTeamBans: [1, 0], theirTeamBans: [1, 2] } }, new Map(), {});
  assert.deepEqual(d.equipo, [{ campeon: 39, rol: 'TOP', cerrado: false, yo: true }, { campeon: 64, rol: 'JUNGLE', cerrado: true }, { campeon: 103, rol: 'MIDDLE', cerrado: false }]); assert.deepEqual(d.vetos, [1, 2]);
  const x = lectura(mesa({ mio: 39, aliados: [1, 3], rivales: [riv(5), riv(6), riv(4)] }).draft, FI); assert.ok(x.falta.includes('alguien que aguante') && x.falta.includes('daño mágico'), String(x.falta));
  assert.deepEqual(lectura(mesa({ mio: 39 }).draft, FI), { falta: [], suyo: [] });
});
test('picks: tus partidas cuentan, y lo baneado o cogido no sale', () => {
  const m = (gana: boolean, oro15: number) => Array.from({ length: 12 }, () => p({ campeon: 164, gana, metricas: { ...p({}).metricas, oro15 } }));
  const bien = recomendar(mesa({}, { partidas: m(true, 600) })), mal = recomendar(mesa({}, { partidas: m(false, -600) }));
  assert.equal(bien[0].campeon, 164); assert.ok(de(bien, 164, 'linea') > 0 && de(mal, 164, 'linea') < 0);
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
// yo soy el 1 (top azul), rival el 6; el 7 es su jungla. Minuto a minuto vamos iguales salvo lo que cambie «x»
const cinta = (eventos: any[], x: (m: number, id: number) => any = () => ({}), extra: any = {}) => {
  const ids = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], R = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'] as const, dur = 1800;
  const cuadros = Array.from({ length: 31 }, (_, m) => ({ timestamp: m * 60000 + 15, participantFrames: Object.fromEntries(ids.map(id => [id, { totalGold: 500 + m * 400, currentGold: 300, level: 1 + Math.floor(m / 2), minionsKilled: m * 7, jungleMinionsKilled: 0, ...x(m, id) }])), events: [] as any[] }));
  for (const e of eventos) cuadros[Math.min(30, Math.ceil(e.timestamp / 60000))].events.push(e);
  return repasar({ cuadros, dur, yo: 1, rival: 6, rol: 'TOP', roles: new Map(ids.map(i => [i, R[(i - 1) % 5]])), equipo: new Map(ids.map(i => [i, i < 6 ? 100 : 200])), campeon: new Map(ids.map(i => [i, i])), nombre: c => 'C' + c, csMin: 7, ...extra });
};
const mata = (t: number, killerId: number, victimId: number, ayudan: number[] = [], pos = 5000) => ({ type: 'CHAMPION_KILL', timestamp: t * 1000, killerId, victimId, assistingParticipantIds: ayudan, position: { x: pos, y: pos } });
const torre = (t: number, teamId: number, killerId = 0) => ({ type: 'BUILDING_KILL', timestamp: t * 1000, teamId, killerId, buildingType: 'TOWER_BUILDING' });
const claves = (l: any[]) => l.map(j => j.clave);
test('repaso: distingue gank, 1 contra 1, pillada, revancha y torre', () => {
  const g = cinta([mata(400, 7, 1, [6], 9000)]).mal[0]; assert.equal(g.clave, 'gank'); assert.match(g.texto, /gank de C7 con C6, y estabas en su lado/); assert.equal(g.t, 400);
  assert.doesNotMatch(cinta([mata(400, 7, 1, [6], 4000)]).mal[0].texto, /su lado/);
  assert.doesNotMatch(cinta([mata(400, 2, 6, [], 0), { ...mata(400, 7, 1, [6]), position: undefined }]).mal[0].texto, /su lado/); // sin posición no se inventa
  const d = cinta([mata(400, 6, 1), torre(430, 100, 6)], (m, id) => id === 6 ? { level: 6, totalGold: 500 + m * 400 + 700 } : {}).mal[0];
  assert.equal(d.clave, 'duelo'); assert.match(d.texto, /2 niveles menos y 700 de oro menos.*se llevan una torre/);
  assert.match(cinta([mata(400, 6, 1)]).mal[0].consejo!, /ejecución/);
  assert.deepEqual(claves(cinta([mata(1200, 8, 1, [9, 7]), mata(1290, 8, 1)]).mal), ['pillado', 'seguidas']);
  assert.equal(cinta([mata(400, 0, 1)]).mal[0].clave, 'torre');
});
test('repaso: las peleas ganadas no son fallo, y las perdidas dicen si caes el primero', () => {
  const gana = cinta([mata(1200, 6, 1), mata(1205, 2, 6), mata(1206, 3, 7, [1]), mata(1208, 3, 8), { type: 'ELITE_MONSTER_KILL', timestamp: 1240000, monsterType: 'BARON_NASHOR', killerId: 2 }]);
  assert.deepEqual(gana.mal, []); assert.match(gana.bien.find(j => j.clave === 'pelea')!.texto, /3 a 1 y participas en 1 kill. Luego cae el barón/);
  const pierde = cinta([mata(1200, 6, 1, [7]), mata(1205, 7, 2), mata(1206, 8, 3), mata(1210, 4, 9)]).mal[0];
  assert.equal(pierde.clave, 'pelea'); assert.match(pierde.texto, /primero.*1 a 3/);
});
test('repaso: oro, minions y oro sin gastar', () => {
  const r = cinta([], (m, id) => id === 1 ? { totalGold: 500 + m * 400 - Math.min(3, Math.max(0, m - 5)) * 250, minionsKilled: m * 7 - Math.min(3, Math.max(0, m - 5)) * 4 } : {});
  const o = r.mal.find(j => j.clave === 'oro')!; assert.match(o.texto, /Del 5 al 8, C6 te saca 750 de oro sin matarte: coge 21 minions y tú 9/); assert.equal(o.t, 300);
  const seco = (e: any[]) => cinta(e, (m, id) => id === 1 ? { minionsKilled: m < 18 ? m * 7 : m < 22 ? 119 : 119 + (m - 22) * 7 } : {}).mal.find(j => j.clave === 'farmeo');
  assert.match(seco([])!.texto, /solo coges \d minions/); assert.equal(seco([torre(1200, 200, 2)]), undefined); // si sacáis algo, está bien
  assert.match(cinta([], (m, id) => id === 1 && m >= 20 ? { currentGold: 2500 } : {}).mal.find(j => j.clave === 'parado')!.texto, /Del 20 al 23/);
  assert.match(cinta([mata(1210, 6, 1)], (m, id) => id === 1 && m === 20 ? { currentGold: 1600 } : {}).mal[0].texto, /1.600 de oro encima/);
  assert.doesNotMatch(cinta([mata(1210, 6, 1), { type: 'ITEM_PURCHASED', timestamp: 1205000, participantId: 1, itemId: 1 }], (m, id) => id === 1 && m === 20 ? { currentGold: 1600 } : {}).mal[0].texto, /encima/);
});
test('repaso: lo bueno, el equipo rojo, lo que se repite y sin línea de tiempo', () => {
  const r = cinta([mata(500, 1, 6), torre(530, 200, 1), mata(1300, 1, 8, [2]), torre(1340, 200)]);
  assert.match(r.bien.find(j => j.clave === 'duelo')!.texto, /Matas a C6 1 contra 1 y luego cae una torre/); assert.ok(claves(r.bien).includes('convertir')); assert.ok(claves(r.bien).includes('seguro')); assert.ok(claves(r.bien).includes('farmeo'));
  const rojo = cinta([mata(1200, 1, 6, [2], 5000)], undefined, { yo: 6, rival: 1 }).mal[0]; assert.match(rojo.texto, /en su lado/); // para el rojo, abajo a la izquierda es del rival
  assert.deepEqual(cinta([], undefined, { cuadros: [] }), { v: 4, hay: false, mal: [], bien: [] });
  const dos = cinta([mata(400, 7, 1, [6]), mata(900, 6, 1)]), f = foco(dos, Array.from({ length: 10 }, () => cinta([mata(400, 7, 1, [6])])))!;
  assert.equal(f.clave, 'gank'); assert.equal(f.antes, 10); assert.equal(f.de, 10); assert.equal(foco(cinta([]), []), null);
  const muchas = cinta(Array.from({ length: 9 }, (_, i) => mata(300 + i * 160, 6, 1))); assert.equal(muchas.mal.length, 5); assert.ok(muchas.mal.every((j, i, l) => !i || l[i - 1].t <= j.t));
});
test('repaso: sale solo al acabar, avisa una vez y espera si la línea de tiempo tarda', async () => {
  let fase = 'InProgress', tarda = 2, hecha = false; const avisos: any[] = [];
  const { ent } = montar({ ...f, get: async r => {
    if (r.endsWith('gameflow-phase')) return fase;
    if (r.endsWith('gameflow/v1/session')) return { gameData: { gameId: 5047 } };
    if (r.includes('/matches?') && !hecha) { const x = await f.get(r); return { games: { games: x.games.games.filter((g: any) => g.gameId !== 5047) } }; }
    if (r.endsWith('game-timelines/5047') && tarda-- > 0) throw Error('aún no');
    return f.get(r); } }, { avisar: (...a: any[]) => avisos.push(a) });
  await ent.paso(); await esperar(() => !ent.estado().sincronizando); assert.equal(ent.estado().repasada, 0);
  fase = 'EndOfGame'; hecha = true;
  for (let i = 0; i < 6; i++) { await ent.paso(); await esperar(() => !ent.estado().sincronizando); }
  assert.equal(ent.estado().repasada, 5047); assert.equal(ent.estado().partidas.filter(x => x.id === 5047).length, 1); assert.ok(ent.estado().partidas.find(x => x.id === 5047)!.repaso!.hay);
  assert.deepEqual(avisos.filter(a => a[0] === 'Partida repasada').map(a => a[2]), [5047]);
});
test('repetición: baja, abre y salta; y dice por qué si no puede', async () => {
  const prueba = async (estados: (string | undefined)[], x: any = {}) => {
    const posts: string[] = [], saltos: any[] = []; let vistas = 0;
    const fuente = { ...f, get: async (r: string) => { if (!r.includes('lol-replays')) return f.get(r); const s = estados.length > 1 ? estados.shift() : estados[0]; if (!s) throw Error('404'); return { state: s }; }, post: async (r: string) => { posts.push(r.split('/').slice(-1)[0]); } };
    const rep = { leer: async () => { if (x.ya) return x.ya; if (!posts.includes('watch') || ++vistas < 3) throw Error('cerrado'); return { time: 1, length: 1803 }; }, poner: async (p: any) => { saltos.push(p); } };
    const dice = await verEn({ fuente, rep, id: 5000, dur: 1800, t: 754, saltar: true, di() {}, espera: 0, ...x }); return { dice, posts, saltos };
  };
  const a = await prueba([undefined, 'checking', 'download', 'download', 'downloading', 'watch']); assert.deepEqual(a.posts, ['create', 'download', 'watch']); assert.deepEqual(a.saltos, [{ time: 734, paused: false }]); assert.match(a.dice, /12:34/);
  const b = await prueba(['watch'], { saltar: false }); assert.deepEqual(b.saltos, []); assert.match(b.dice, /Ajustes/);
  const c = await prueba(['watch'], { ya: { time: 5, length: 1801 }, t: 5 }); assert.deepEqual(c.posts, []); assert.equal(c.saltos[0].time, 0); // ya abierta: solo salta
  await assert.rejects(prueba(['watch'], { ya: { time: 5, length: 900 } }), /otra partida/); await assert.rejects(prueba(['incompatible']), /parche/); await assert.rejects(prueba(['downloading']), /no ha podido/);
});
test('game.cfg: solo toca su línea, y se puede deshacer', () => {
  const t = '[General]\r\nWidth=1920\r\nUserSetTitle=\xf1\r\n\r\n[HUD]\r\nX=1\r\n', si = ponerLinea(t, true);
  assert.equal(si, t.replace('[General]\r\n', '[General]\r\nEnableReplayApi=1\r\n')); assert.equal(ponerLinea(si, true), si); assert.equal(ponerLinea(si, false), t);
  assert.equal(ponerLinea('[General]\nEnableReplayApi=0\nA=1\n', true), '[General]\nEnableReplayApi=1\nA=1\n'); assert.equal(ponerLinea('[HUD]\nX=1\n', true), '[General]\nEnableReplayApi=1\n[HUD]\nX=1\n');
  const c = mkdtempSync(join(tmpdir(), 'elo-')); assert.equal(permitir([c], true), false);
  mkdirSync(join(c, 'Config')); writeFileSync(join(c, 'Config/game.cfg'), t, 'latin1'); assert.equal(permitir([c, c], true), true); assert.equal(readFileSync(join(c, 'Config/game.cfg'), 'latin1'), si); assert.deepEqual(readdirSync(join(c, 'Config')), ['game.cfg']);
});
const DR = async () => leerRunas(await f.get('/lol-perks/v1/perks'), await f.get('/lol-perks/v1/styles'));
const runasDe = async (mio: number, rivales: any[], extra: any = {}) => {
  const fichas: any = { [mio]: FI[mio] ?? AD }, ids = rivales.map((r, i) => { const id = r.id ?? 900 + i; fichas[id] = r.f ?? r; return id; });
  return (await recomendarRunas({ mio, rol: 'TOP', rival: ids[0] ?? 0, rivales: ids, aliados: [], fichas, objetos: {}, partidas: [], nombre: (c: number) => 'C' + c, ...extra }, await DR(), extra.riot ?? (() => f.get('/recommended-pages/')), leerHechizos(await f.get('/summoner-spells.json'))))!;
};
const idsDe = (r: any): number[] => r.runas.map((x: any) => x.id);
test('runas: la página de cada uno y siempre válida', async () => {
  const D = await DR(), claves: Record<number, number> = { 39: 8010, 164: 8437, 777: 8008, 10: 8005, 36: 8437, 82: 8010 };
  for (const c of POOL) for (const l of [[], [AD], [AP, AP, AP, AP, AP], [TANQUE, TANQUE, TANQUE, TANQUE, TANQUE], [TIRADOR, AD, AP, TANQUE, TANQUE]]) {
    const r = await runasDe(c, l); assert.equal(r.runas.length, 9); assert.equal(idsDe(r)[0], claves[c]); assert.equal(r.riot, false); assert.ok(r.runas.every(x => /[a-z]/.test(x.nombre)));
    assert.deepEqual(ordenar(D, r.principal.id, r.segunda.id, idsDe(r).slice(0, 6), idsDe(r).slice(6)), idsDe(r)); assert.notEqual(r.principal.id, r.segunda.id);
  }
});
test('runas: cambian con el rival y con su equipo', async () => {
  const lejos = await runasDe(39, [TIRADOR]); assert.equal(lejos.segunda.id, 8400); assert.ok(idsDe(lejos).includes(8444)); assert.match(lejos.motivos[8444], /lejos/);
  const facil = await runasDe(39, [{ id: 266, f: AD }]); assert.equal(facil.segunda.id, 8300); assert.deepEqual(facil.motivos, {});
  const jax = await runasDe(39, [{ id: 24, f: AD }]); assert.ok(idsDe(jax).includes(8473)); assert.match(jax.motivos[8473], /difícil/); // mal matchup
  const tanques = await runasDe(777, [TANQUE, TANQUE, TANQUE, TANQUE, AD]); assert.ok(idsDe(tanques).includes(8017)); assert.ok(idsDe(tanques).includes(8242)); assert.ok(idsDe(tanques).includes(5013));
  const poco = await runasDe(164, [AD, AD, AD, AD, AD].map(x => ({ ...x, cc: 0 }))); assert.ok(idsDe(poco).includes(8451)); assert.ok(!idsDe(poco).includes(8242));
});
test('runas: el resto de campeones usa la de Riot, y si no hay, nada', async () => {
  const r = await runasDe(266, [TIRADOR]); assert.equal(r.riot, true); assert.ok(idsDe(r).includes(8444));
  assert.equal(await runasDe(266, [AD], { riot: async () => [] }), null); assert.equal((await runasDe(39, [AD], { rol: 'MIDDLE' })).riot, true);
  assert.equal(await recomendarRunas({ mio: 39 } as any, { nombres: {}, estilos: {} }, async () => []), null);
});
const llena = (extra: any[] = []) => { // cliente sin huecos: rechaza crear, como el de verdad
  const g = fuenteDemo(), l: any[] = [{ id: 1, name: 'Vieja', lastModified: 10 }, { id: 2, name: 'Nueva', lastModified: 99 }, { id: 3, name: 'Rápida', lastModified: 1, quickPlayChampionIds: [39] }, { id: 4, name: 'Temporal', lastModified: 0, isTemporary: true }, { id: 5, name: 'De Riot', lastModified: 0, isEditable: false }, ...extra].map(p => ({ selectedPerkIds: [1], ...p }));
  let actual = 2;
  return { l, f: { ...g, get: async (r: string) => r.endsWith('inventory') ? { canAddCustomPage: false } : r.endsWith('/lol-perks/v1/pages') ? structuredClone(l) : r.endsWith('currentpage') ? structuredClone(l.find(p => p.id === actual)) : g.get(r),
    post: async () => { throw Error('Max pages reached'); }, put: async (r: string, c: any) => { if (r.endsWith('currentpage')) actual = c; else { l[l.findIndex(p => p.id === Number(r.split('/').at(-1)))] = c; actual = c.id; } } } as Fuente };
};
test('runas: importa en su página, le cambia el nombre y no toca las tuyas', async () => {
  const g = fuenteDemo(), r = await runasDe(39, [AD]), otra = await runasDe(39, [TIRADOR]);
  const uno = await importar(g, r, null), dos = await importar(g, { ...otra, pagina: 'Otra' }, uno); const l = await g.get('/lol-perks/v1/pages');
  assert.equal(uno.nombre, 'C39 contra C900'); assert.equal(uno.usada, ''); assert.equal(dos.id, uno.id);
  assert.deepEqual(l.map((p: any) => p.name), ['La mía', 'Otra']); assert.deepEqual(l[0].selectedPerkIds, [1]); assert.deepEqual(l[1].selectedPerkIds, idsDe(otra)); assert.equal((await g.get('/lol-perks/v1/currentpage')).name, 'Otra');
  const sordo = fuenteDemo(); await assert.rejects(importar({ ...sordo, post: async () => {} }, r, null), /no ha aceptado/); assert.equal((await sordo.get('/lol-perks/v1/currentpage')).name, 'La mía');
});
test('runas: sin hueco usa la más vieja, y luego siempre la misma', async () => {
  const { l, f: g } = llena(), r = await runasDe(39, [AD]);
  const uno = await importar(g, r, null); assert.equal(uno.usada, 'Vieja'); assert.equal(uno.id, 1);
  const dos = await importar(g, { ...r, pagina: 'Otra' }, uno); assert.equal(dos.usada, ''); assert.equal(dos.id, 1);
  assert.deepEqual(l.map(p => p.name), ['Otra', 'Nueva', 'Rápida', 'Temporal', 'De Riot']); assert.ok(l.slice(1).every(p => p.selectedPerkIds[0] === 1));
  const antigua = llena([{ id: 9, name: 'Atomic Elo', lastModified: 50 }]); assert.equal((await importar(antigua.f, r, null)).id, 9); // la de la versión anterior
  const nada = llena(); nada.l.splice(0, 3); await assert.rejects(importar(nada.f, r, null), /libres/);
});
test('runas: el nombre de la página cabe', () => {
  assert.equal(nombrePagina('Yone', 'Darius'), 'Yone contra Darius'); assert.equal(nombrePagina('Yone', ''), 'Runas de Yone');
  for (const n of [nombrePagina('Mordekaiser', 'Heimerdinger'), nombrePagina('Mordekaiser', 'Tryndamere')]) { assert.ok(n.length <= 25); assert.match(n, /^Mordekaiser vs /); }
});
test('runas solas: al bloquear, se rehacen si sale tu rival y respetan lo que toques', async () => {
  const g = fuenteDemo(); let hecho = false, rival: any = [], rol = 'top', fase = 'ChampSelect';
  const { ent } = montar({ ...g, get: async r => r.endsWith('gameflow-phase') ? fase : r.endsWith('champ-select/v1/session') ? { localPlayerCellId: 0, myTeam: [{ cellId: 0, championId: 39, assignedPosition: rol }], theirTeam: rival, actions: [[{ type: 'pick', actorCellId: 0, championId: 39, completed: hecho }]] } : g.get(r) });
  const paginas = async () => (await g.get('/lol-perks/v1/pages')).filter((p: any) => p.name !== 'La mía');
  await ent.paso(); await esperar(() => !ent.estado().sincronizando); assert.ok(ent.estado().runas);
  hecho = true; await ent.paso(); assert.equal((await paginas()).length, 0); // apagado de serie
  await ent.accion('runasSolas', {}); assert.equal((await paginas()).length, 1); assert.match(ent.estado().enRunas, /Puestas/);
  await ent.accion('elegir', { mio: 777, rival: 0, rol: 'TOP' }); await ent.paso(); assert.equal((await paginas())[0].selectedPerkIds[0], 8010); // mirar otro campeón no las cambia
  await ent.accion('elegir', { mio: 0, rival: 0, rol: 'TOP' });
  rival = [{ championId: 51 }]; await ent.accion('elegir', { mio: 0, rival: 51, rol: 'TOP' }); await ent.paso(); assert.ok((await paginas())[0].selectedPerkIds.includes(8444));
  await g.put('/lol-perks/v1/currentpage', 7); await ent.accion('elegir', { mio: 0, rival: 266, rol: 'TOP' }); await ent.paso(); assert.match(ent.estado().enRunas, /cambiado tú/); assert.equal((await g.get('/lol-perks/v1/currentpage')).id, 7);
  await ent.accion('runas', {}); assert.equal((await g.get('/lol-perks/v1/currentpage')).id, (await paginas())[0].id); // a mano sí
  fase = 'InProgress'; await ent.paso(); await assert.rejects(ent.accion('runas', {}), /empezado/);
});
const plan = (mio: number, rival: number, extra: any = {}) => planDeLinea({ mio, rival, rol: 'TOP', fichas: { [rival]: extra.f ?? AD }, nombre: String, ...extra });
test('plan de línea: los seis contra todos, sin huecos', () => {
  for (const mio of POOL) for (const rival of CON_PLAN.rivales) {
    const p = plan(mio, rival); if (mio === rival) { assert.equal(p, null); continue; }
    assert.equal(p!.tramos.length, 3); assert.ok(p!.golpes && p!.combo && p!.ola && p!.momento && p!.espera!.texto);
  }
  for (const c of CON_PLAN.cruces) { const [a, b] = c.split(':').map(Number); assert.ok(plan(a, b)!.cruce, c); }
});
test('plan de línea: tramos, oleada y lo que falta', () => {
  const q = (p: any) => p.tramos.map((t: any) => t.que);
  assert.deepEqual(q(plan(10, 122)), ['cuidado', 'cuidado', 'cuidado']); assert.match(plan(10, 122)!.ola, /torre/); assert.equal(q(plan(82, 10))[1], 'pelea'); assert.match(plan(82, 10)!.ola, /Congélala/);
  assert.deepEqual([plan(39, 9999)!.conocido, plan(39, 9999)!.tramos.length, plan(39, 9999)!.espera], [false, 0, null]); assert.match(plan(39, 9999, { f: TIRADOR })!.golpes, /Acércate/);
  assert.equal(plan(266, 122)!.propio, false); assert.equal(plan(266, 122)!.golpes, ''); assert.equal(plan(266, 9999), null); assert.equal(plan(39, 122, { rol: 'MIDDLE' }), null); assert.equal(plan(39, 0), null);
});
test('plan de línea: nombre y segundos salen del cliente', () => {
  const f = leerFicha({ passive: { name: 'P' }, spells: [{ spellKey: 'e', name: 'Atrapar', cooldownCoefficients: [26, 24] }] });
  assert.deepEqual([plan(39, 122, { f })!.espera!.nombre, plan(39, 122, { f })!.espera!.segundos], ['Atrapar', 26]); assert.equal(plan(39, 122)!.espera!.segundos, 0);
});
// partidas de top: cada letra es una, g = le pilla el jungla, d = pierde un 1 contra 1, . = limpia
const serie = (s: string, desde = 0, x: any = {}): any[] => [...s].map((c, i) => { const k = c === 'g' ? 'gank' : c === 'd' ? 'duelo' : ''; return { id: desde + i + 1, fecha: desde + i + 1, puuid: 'a', rol: 'TOP', dur: 1800, gana: c === '.', campeon: 39, rival: 122,
  repaso: { v: 2, hay: true, bien: [], mal: k ? [{ clave: k, t: 1, peso: 3, texto: '' }] : [], total: k ? { [k]: { n: 1, peso: 3 } } : {} }, ...x }; });
test('objetivo: elige lo que más cuesta y cuenta desde ahí', () => {
  const l = serie('gg.gdg.gdg'); assert.deepEqual(candidatos(l, 'TOP').map(c => c.clave), ['gank']); // el duelo pasa en 2 de 10
  const o = revisar(undefined, l, 'TOP').objetivo!; assert.deepEqual(o, { clave: 'gank', desde: 10, meta: 4, antes: { falla: 6, de: 10 } });
  assert.equal(crear(serie('gggggggg..'), 'TOP', 'gank').meta, 3);
  assert.equal(revisar(undefined, serie('gggg'), 'TOP').objetivo, undefined); assert.equal(revisar(undefined, serie('..........'), 'TOP').objetivo, undefined);
  assert.equal(revisar(undefined, l, 'BOTTOM').objetivo, undefined);
  const p = avance(o, [...l, ...serie('.g.', 10)], 'TOP'); assert.deepEqual([p.jugadas, p.limpias, p.falla, p.logrado, p.ultimas.map(u => u.bien)], [3, 2, 1, null, [true, false, true]]);
  assert.equal(medibles([...serie('.', 0, { dur: 800 }), ...serie('.', 1, { repaso: { v: 3, hay: false, mal: [], bien: [] } }), ...serie('.', 2, { rol: 'MIDDLE' })], 'TOP').length, 0);
});
test('objetivo: no cambia hasta que lo tienes, y luego pasa al siguiente', () => {
  const l = serie('ggdgdgdggd'), o = revisar(undefined, l, 'TOP').objetivo!; assert.equal(o.clave, 'gank');
  for (const s of ['....', 'g.g.g.g', 'ddddg..g']) { const r = revisar(o, [...l, ...serie(s, 10)], 'TOP'); if (s === 'ddddg..g') break; assert.deepEqual(r.objetivo, o, s); assert.equal(r.logros.length, 0); }
  const r = revisar(o, [...l, ...serie('g.ddd.', 10)], 'TOP'); assert.equal(r.logros.length, 1); assert.equal(r.logros[0].clave, 'gank'); assert.equal(r.logros[0].fecha, 15); // cinco jugadas, una con gank
  assert.equal(r.objetivo!.clave, 'duelo'); assert.equal(r.objetivo!.desde, 15);
  assert.deepEqual(revisar(r.objetivo, [...l, ...serie('g.ddd.', 10)], 'TOP'), { objetivo: r.objetivo, logros: [] }); // repetirlo no cambia nada
  assert.equal(ganadas(serie('gggg.....'), 'TOP', 'gank'), null); assert.deepEqual(ganadas(serie('ggggg.....'), 'TOP', 'gank'), { si: 0, no: 100 });
});
test('objetivo: cuenta también los fallos que no se enseñan', () => {
  const r = cinta(Array.from({ length: 9 }, (_, i) => mata(300 + i * 160, 6, 1))); assert.equal(r.mal.length, 5); assert.equal(Object.values(r.total!).reduce((s, x) => s + x!.n, 0), 9);
});
test('objetivo: sale solo, se puede cambiar y se recuerda al empezar la partida', async () => {
  const { ent, almacen, capas } = montar(f); await ent.paso(); await esperar(() => !ent.estado().sincronizando);
  const o = almacen.datos.objetivos.TOP!; assert.ok(o); const otra = o.clave === 'duelo' ? 'gank' : 'duelo';
  await ent.accion('objetivo', { rol: 'TOP', clave: otra }); assert.equal(almacen.datos.objetivos.TOP!.clave, otra); await assert.rejects(ent.accion('objetivo', { rol: 'TOP', clave: 'seguro' }), /válido/);
  const vivo = vivoDemo(); vivo.gameData.gameTime = 30; const x = montar(f, { vivo: async () => vivo }); x.almacen.datos.objetivos = almacen.datos.objetivos;
  await x.ent.pasoVivo(); assert.ok(x.capas.at(-1)!.recuerda); vivo.gameData.gameTime = 200; await x.ent.pasoVivo(); assert.equal(x.capas.at(-1)!.recuerda, undefined); void capas;
});
test('informe: sirve para arreglarlo y no dice quién eres', async () => {
  const { ent, almacen } = montar(f); await ent.paso(); await esperar(() => !ent.estado().sincronizando);
  const e = ent.estado(); almacen.datos.notas['39:122'] = 'nota secreta'; almacen.datos.ajustes.carpeta = 'C:\\Users\\pepe\\lol';
  apuntar(`cliente PUT /x/${e.puuid}: 400 Max pages reached`); const t = ent.informe('1.2.3');
  assert.match(t, /1\.2\.3/); assert.match(t, /400 Max pages reached/); assert.match(t, /ChampSelect/);
  for (const x of [e.puuid, e.nombre, 'nota secreta', 'pepe']) assert.ok(!t.includes(x), x);
  assert.equal(limpiar('abre C:\\Users\\pepe\\x y /item-sets/12345/sets', []), 'abre C:\\Users\\<tú>\\x y /item-sets/<tú>/sets');
});
test('informe: sin números de partida', () => { assert.equal(limpiar('partida 7412345678: 404 a /games/7412345678', []), 'partida <n>: 404 a /games/<n>'); });
test('hechizos: los de cada uno, y Teleportar si la línea es mala', async () => {
  const h = async (c: number, l: any[], x: any = {}) => (await runasDe(c, l, x)).hechizos?.map(y => y.id);
  assert.deepEqual(await h(39, [{ id: 266, f: AD }]), [4, 14]); assert.deepEqual(await h(777, [AD]), [4, 3]); assert.deepEqual(await h(10, [TIRADOR]), [4, 12]); assert.deepEqual(await h(36, [AD]), [6, 12]);
  const r = await runasDe(39, [TIRADOR]); assert.deepEqual(r.hechizos!.map(y => y.id), [4, 12]); assert.match(r.hechizos![1].motivo, /lejos/);
  assert.deepEqual(await h(777, [TANQUE]), [4, 12]); assert.deepEqual(await h(266, [AD]), [4, 12]); // el resto, los de Riot
  assert.equal(await h(266, [AD], { rol: 'JUNGLE' }), undefined); // en jungla sin Aplastar, mejor nada
  const D = leerHechizos(await f.get('/summoner-spells.json')); assert.equal(D[32], undefined); assert.equal(elegirHechizos({ base: [4, 32], propio: false, jungla: false, motivoLinea: '', tanque: '', D }), null);
});
test('hechizos: el Destello va donde digas', () => {
  assert.deepEqual(colocar([4, 14], 'D'), [4, 14]); assert.deepEqual(colocar([4, 14], 'F'), [14, 4]); assert.deepEqual(colocar([14, 4], 'D'), [4, 14]);
  assert.deepEqual(colocar([4, 12], '', [12, 4]), [12, 4]); assert.deepEqual(colocar([4, 12], '', [4, 14]), [4, 12]); assert.deepEqual(colocar([4, 12], ''), [4, 12]);
  assert.deepEqual(colocar([12, 6], 'F'), [12, 6]); assert.deepEqual(colocar([12, 6], 'D'), [6, 12]); // sin Destello, el Fantasmal
});
test('hechizos: entran con las runas y se respeta lo que cambies', async () => {
  const g = fuenteDemo(); let mapa = 11, rival: any[] = [], bloqueado = true, falla = false;
  const { ent, almacen } = montar({ ...g, patch: async (r, c) => { if (!falla) await g.patch(r, c); }, get: async r => r.endsWith('gameflow/v1/session') ? { map: { id: mapa } } : r.endsWith('v1/session') && r.includes('champ-select') ? { localPlayerCellId: 0, myTeam: [{ cellId: 0, championId: 39, assignedPosition: 'top', ...await g.get('/my-selection') }], theirTeam: rival, actions: [[{ type: 'pick', actorCellId: 0, championId: 39, completed: bloqueado }]] } : g.get(r) });
  const van = async () => { const s = await g.get('/my-selection'); return [s.spell1Id, s.spell2Id]; };
  await ent.paso(); await esperar(() => !ent.estado().sincronizando); assert.deepEqual(await van(), [12, 4]);
  await ent.accion('runas', {}); assert.deepEqual(await van(), [14, 4]); assert.match(ent.estado().enRunas, /Puestas.*Prender en la D y Destello en la F/); // la demo lo tenía en la F
  almacen.datos.ajustes.flash = 'D'; almacen.datos.ajustes.runasSolas = true; await ent.paso(); await ent.paso(); assert.deepEqual(await van(), [4, 14]); assert.deepEqual(ent.estado().teclas, [4, 14]);
  await g.patch('/my-selection', { spell1Id: 7, spell2Id: 4 }); await ent.accion('elegir', { mio: 0, rival: 51, rol: 'TOP' }); await ent.paso(); assert.deepEqual(await van(), [7, 4]); // los has cambiado tú
  assert.equal((await g.get('/lol-perks/v1/currentpage')).name, ent.estado().runas!.pagina); // y las runas siguen a lo suyo
  await ent.accion('runas', {}); assert.deepEqual(await van(), [4, 12]); // a mano sí
  mapa = 12; await g.patch('/my-selection', { spell1Id: 32, spell2Id: 4 }); await ent.accion('runas', {}); assert.deepEqual(await van(), [32, 4]); // en ARAM no se tocan
  mapa = 11; falla = true; await assert.rejects(ent.accion('runas', {}), /Puestas.*no ha dejado cambiar los hechizos/); void rival;
});
test('compra: con Calzado mágico las botas no cuentan hasta que te las dan', () => {
  assert.equal(botasGratis({ activePlayer: { fullRunes: { generalRunes: [{ id: 8437 }, { id: 8304 }] } } }), true); assert.equal(botasGratis({ activePlayer: { fullRunes: { generalRunes: [{ id: 8437 }] } } }), false); assert.equal(botasGratis(vivoDemo()), false);
  for (const mio of [39, 164, 777, 10, 36, 82]) {
    const b = build(mio, 'TOP', [AD]), c = (gratis: boolean, oro: number, ...l: number[]) => comprar(b, con(...l), oro, 600, objetos, gratis), van = (x: any): number[] => [...x.comprar, ...x.pasos].map((y: any) => y.id);
    for (const oro of [0, 700, 1500, 4000, 9000]) for (const l of [[1055], [1055, b.core[0].id]]) assert.ok(!van(c(true, oro, ...l)).some(i => i === 1001 || i === b.botas!.id), `${mio} con ${oro}`);
    // ya regaladas: solo queda pagar la mejora, igual que con unas normales
    const hechos = [...b.core, ...b.variables].map(p => p.id), final = c(true, 0, ...hechos, 2422)!;
    assert.equal(final.id, b.botas!.id); assert.equal(final.coste, b.botas!.precio - 300); assert.deepEqual(final, c(false, 0, ...hechos, 1001));
  }
  const y = build(777, 'TOP', [AD]); assert.notEqual(comprar(y, con(1055), 0, 600, objetos, true)!.id, y.botas!.id); assert.equal(comprar(y, con(1055), 0, 600, objetos)!.id, y.botas!.id);
});
test('cs: entre decena y decena cuenta por el oro', () => {
  assert.deepEqual([1, 14, 20, 34, 54, 60, 91, 300].map(o => minions(o, 100)), [0, 1, 1, 2, 3, 3, 3, 0]); assert.equal(minions(51, 100), 1); // el de asedio
  const c = new ContadorCs(); let t = 200, oro = 500, ruido = 'a'; const lee = (cs: number, sube = 0) => c.leer({ t: t += .5, cs, oro: oro += sube + 1.05, ruido });
  assert.equal(lee(20), 20); assert.equal(lee(20, 14), 21); assert.equal(lee(20, 40), 23); assert.equal(lee(20), 23);
  ruido = 'b'; assert.equal(lee(20, 300), 23); assert.equal(lee(20, -900), 23); // una baja o una compra no son minions
  assert.equal(lee(20, 20), 24); ruido = 'c'; assert.equal(lee(20), 23); // era el oro de una asistencia, apuntada después
  for (let i = 0; i < 9; i++) lee(20, 20); assert.equal(lee(20), 29); // nunca pasa de la decena sin que lo diga el juego
  assert.equal(lee(30, 20), 30); assert.equal(lee(40), 40); assert.deepEqual(c.desvios, [0, -10]);
  assert.equal(lee(43), 43); assert.equal(lee(43, 20), 43); // si el juego da el número exacto, manda
  t = 0; assert.equal(lee(0), 0); assert.equal(lee(0, 13), 1); // partida nueva
});
test('cs: los que deberías llevar', () => {
  const m = { csMin: 7, cs10: 80 }; assert.equal(csEsperados(50, m), 0); assert.equal(csEsperados(600, m), 80); assert.ok(Math.abs(csEsperados(599.99, m) - 80) < .01); assert.equal(csEsperados(1200, m), 140);
});
// partidas de Irelia contra Darius: oro minuto a minuto y minutos en que mueres
const linea = (oro: (m: number) => number, muere: number[], x: any = {}): Partida => p({ campeon: 39, rival: 122, oro: Array.from({ length: 20 }, (_, m) => oro(m)), muertes: muere.map(m => ({ t: m * 60 + 5, solo: true })), ...x,
  metricas: { ...p({}).metricas, oro15: oro(15), muertesLinea: muere.filter(m => m < 14).length } });
const yoI = (partidas: Partida[], x: any = {}) => ({ mio: 39, rival: 122, rol: 'TOP' as const, puuid: 'a', partidas, ...x });
const mala = (x: any = {}) => linea(m => m > 3 ? -90 * (m - 3) : 0, [4], { gana: false, ...x }), buena = (x: any = {}) => linea(m => 80 * m, [], { gana: true, ...x });
test('aprender: el matchup se corrige con tus partidas, poco a poco', () => {
  assert.equal(miDuelo(52, yoI([])), 52); assert.equal(miDuelo(null, yoI([])), null); assert.equal(miDuelo(52, yoI([mala()])), 52); // una no dice nada
  const con = (n: number, q = mala) => miDuelo(52, yoI(Array.from({ length: n }, () => q())))!; assert.ok(con(2) < 52 && con(4) < con(2) && con(10) < con(4) && con(10) > 35); assert.ok(con(4, buena) > 52);
  // las de hace un año pesan menos, y las de otros o de otro rol no cuentan
  const viejas = [...Array.from({ length: 4 }, () => mala({ fecha: 0 })), buena({ fecha: 365 * 86_400_000 }), buena({ fecha: 365 * 86_400_000 })]; assert.ok(miDuelo(50, yoI(viejas))! > 50);
  assert.equal(miDuelo(52, yoI([mala({ puuid: 'b' }), mala({ rol: 'MIDDLE' }), mala({ campeon: 1 }), mala()])), 52);
});
test('aprender: el plan de línea cambia en el tramo que se te atraganta, y dice por qué', () => {
  const con = (partidas: Partida[]) => plan(39, 122, { partidas, puuid: 'a' })!, sin = plan(39, 122)!;
  assert.ok(sin.tramos.every(t => !t.tuyo)); assert.deepEqual(con([mala()]).tramos, sin.tramos);
  const t = con(Array.from({ length: 5 }, () => mala())).tramos; assert.match(t[1].tuyo!, /-270 de oro de media y 5 muertes en 5 partidas/); assert.equal(t[0].que, sin.tramos[0].que);
  const orden = ['cuidado', 'igual', 'pelea']; assert.ok(orden.indexOf(t[1].que) < orden.indexOf(sin.tramos[1].que)); assert.equal(t[1].papel, sin.tramos[1].que);
  const b = con(Array.from({ length: 5 }, () => buena())).tramos; assert.ok(b.every((y, i) => orden.indexOf(y.que) >= orden.indexOf(sin.tramos[i].que)));
  assert.equal(misTramos(yoI([mala({ oro: [] }), mala({ oro: [] })])), null); // sin línea de tiempo no se inventa
});
test('aprender: lo que te dice de cada cruce', () => {
  const dice = (l: Partida[], x: any = {}) => lecciones({ ...yoI(l, x), nombre: c => ({ 39: 'Irelia', 122: 'Darius', 164: 'Camille' })[c] ?? String(c), tipo: c => c === 122 || c === 86 ? 'largo' : c === 5 ? null : 'lejos' }).map(y => y.texto).join(' ');
  assert.equal(dice([]), ''); assert.equal(dice([mala()], { rival: 0 }), '');
  const m = dice([mala(), mala(), mala()]); assert.match(m, /ganas 0 de 3, con -1080 de oro de media al 15/); assert.match(m, /En 3 de 3 mueres entre el 2 y el 5/);
  assert.match(dice([buena(), buena()]), /No has muerto en línea en ninguna de las 2/);
  assert.match(dice([buena({ campeon: 164 }), buena({ campeon: 164 }), mala({ campeon: 1 })]), /otros campeones ganas 2 de 3. Con el que mejor te va es Camille: 2 de 2/);
  assert.match(dice([...Array.from({ length: 4 }, () => mala({ rival: 86 })), ...Array.from({ length: 4 }, () => buena({ rival: 51 }))]), /Con Irelia: contra luchadores.*ganas 0 de 4. Contra el resto, 4 de 4.*si no mueres en línea ganas 4 de 4. Si mueres, 0 de 4/);
  assert.doesNotMatch(dice(Array.from({ length: 8 }, (_, i) => mala({ rival: i < 4 ? 86 : 5 }))), /el resto/); // sin saber el tipo, fuera
  assert.equal(malRato([linea(() => 0, [2]), linea(() => 0, [9])]), null); assert.deepEqual(malRato([linea(() => 0, [4]), linea(() => 0, [6]), linea(() => 0, [])]), { de: 4, a: 7, n: 2 });
});
test('aprender: llega a las runas, al draft y al aviso del principio', async () => {
  const cuatro = Array.from({ length: 5 }, () => mala({ rival: 266 })), r = await runasDe(39, [{ id: 266, f: AD }], { partidas: cuatro, puuid: 'a' }); assert.ok(r.hechizos!.some(h => /según tus partidas/.test(h.motivo)));
  const tipo = [...Array.from({ length: 5 }, () => mala({ rival: 875 })), ...Array.from({ length: 5 }, () => buena({ rival: 74 }))];
  const q = recomendar(mesa({ rivales: [riv(122)] }, { rival: 122, partidas: tipo })).find(y => y.campeon === 39)!; assert.ok(q.partes.some(y => /Contra el resto/.test(y.texto) && y.puntos < 0));
  const { ent, almacen, capas } = montar({ ...f, get: async r => r.endsWith('gameflow-phase') ? 'InProgress' : r.includes('/matches') ? { games: { games: [] } } : f.get(r) }, { vivo: async () => vivoDemo(20) });
  await ent.paso(); await esperar(() => !ent.estado().sincronizando);
  almacen.datos.partidas = Array.from({ length: 3 }, (_, i) => mala({ id: i, campeon: 266, puuid: almacen.datos.puuid })); await ent.pasoVivo(); await ent.pasoVivo();
  assert.equal(capas.at(-1)!.recuerda, 'Ojo del 2 al 5 contra Darius'); assert.equal(ent.estado().lecciones[0].que, 'mal');
});
test('historial: la primera vez va hasta el fondo aunque ya tengas las últimas, y luego no', async () => {
  const todas = (await f.get('/lol-match-history/v1/products/lol/current-summoner/matches?begIndex=0&endIndex=47')).games.games, pide: number[] = []; let corta = false;
  const { ent, almacen } = montar({ ...f, get: async r => { const m = r.match(/begIndex=(\d+)/); if (!m) return f.get(r); pide.push(+m[1]); if (corta && +m[1] >= 80) throw Error('no');
    return { games: { games: todas.slice(0, 20).map((g: any) => ({ ...g, queueId: +m[1] < 80 ? g.queueId : 450 })) } }; } });
  await ent.paso(); await esperar(() => !ent.estado().sincronizando); assert.equal(pide.length, 10); assert.equal(almacen.datos.hondo.length, 1);
  pide.length = 0; await ent.sincronizar(); assert.deepEqual(pide, [0, 20, 40]);
  almacen.datos.hondo = []; corta = true; pide.length = 0; await ent.sincronizar(); assert.deepEqual(pide, [0, 20, 40, 60, 80]); assert.equal(ent.estado().aviso, '');
});
test('baneos: lo que peor llevas y más te sale', () => {
  const b = (x: any = {}) => recomendarBaneos({ rol: 'TOP', mio: 0, pool: POOL, rivales: CON_PLAN.rivales, fuera: [], partidas: [], puuid: 'a', nombre: c => 'C' + c, ...x }), ids = (x: any) => b(x).map(y => y.campeon);
  const m = b({ mio: 82 }); assert.equal(m[0].campeon, 777); assert.match(m[0].motivos[0], /Le gana a C82 cerca del 53%/); assert.equal(b({ mio: 39 }).length, 3);
  assert.ok(!ids({ mio: 82, fuera: [777] }).includes(777)); assert.ok(!ids({ mio: 39 }).includes(39)); // ni lo ya baneado, ni lo de tu equipo, ni el tuyo
  // Darius no está entre los malos de Irelia, pero si te sale siempre y pierdes, pasa delante
  assert.ok(!ids({ mio: 39 }).includes(122)); const d = b({ mio: 39, partidas: Array.from({ length: 8 }, () => mala()) })[0]; assert.equal(d.campeon, 122); assert.match(d.motivos.join(), /ganas 0 de 8/);
  assert.ok(!ids({ mio: 39, partidas: Array.from({ length: 8 }, () => buena()) }).includes(122));
  assert.deepEqual(b({ rol: 'BOTTOM', pool: [9999] }), []); assert.ok(!ids({ pool: [36, 39] }).includes(39)); // en ADC, sin partidas no se inventa
  assert.equal(ids({ rol: 'BOTTOM', pool: [222], partidas: Array.from({ length: 5 }, () => mala({ rol: 'BOTTOM', campeon: 222, rival: 51 })) })[0], 51);
});
test('baneos: salen mientras te toca banear y se quitan', async () => {
  let hecho = false; const { ent } = montar({ ...f, get: async r => r.endsWith('champ-select/v1/session') ? { localPlayerCellId: 0, myTeam: [{ cellId: 0, championPickIntent: 39, assignedPosition: 'top' }, { cellId: 1, championPickIntent: 19 }], theirTeam: [], actions: [[{ type: 'ban', actorCellId: 0, completed: hecho }], [{ type: 'pick', actorCellId: 0, completed: false }]] } : f.get(r) });
  await ent.paso(); const l = ent.estado().baneos.map(x => x.campeon); assert.equal(l[0], 54); assert.ok(!l.includes(19)); // Warwick lo quiere tu compi
  hecho = true; await ent.paso(); assert.deepEqual(ent.estado().baneos, []);
});
test('overlay: tu rival, con lo del marcador', () => {
  const C: any = { 122: { alias: 'Darius', nombre: 'Darius' }, 266: { alias: 'Aatrox', nombre: 'Aatrox' } }, j: any = vivoDemo();
  assert.deepEqual(rivalEnVivo(j, C, objetos), { nombre: 'Darius', nivel: 8, cs: 80, objetos: objetos[3133].precio - objetos[3044].precio - 300 });
  for (const q of j.allPlayers) q.position = ''; assert.equal(rivalEnVivo(j, C, objetos), undefined); assert.equal(rivalEnVivo(j, C, objetos, 122)!.nombre, 'Darius'); // sin posición, el del draft
  j.allPlayers.pop(); assert.equal(rivalEnVivo(j, C, objetos, 122), undefined);
});
// el marcador pintado como en el juego: números amarillos suavizados, a cualquier tamaño, con fondo que cambia y ruido
const pinta = (n: number, alto = 1440, x: { ruido?: number; brillo?: number; fondo?: number } = {}): Trozo => {
  const s = sitioCs({ x: 0, y: 0, ancho: alto * 16 / 9, alto }), h = 16 * alto / 1440, w = h * 12 / 16, paso = h * .82, px = new Uint8Array(s.ancho * s.alto * 4), t = String(n); let z = n * 7919 + alto; const al = () => (z = (z * 48271 + 11) % 2147483647) / 2147483647;
  for (let y = 0; y < s.alto; y++) for (let c = 0; c < s.ancho; c++) {
    let v = 0;
    for (let k = 0; k < t.length; k++) for (let i = 0; i < 9; i++) {
      const u = (c + (i % 3 + .5) / 3 - s.ancho * .2 - k * paso) / w * 12, f = (y + (Math.floor(i / 3) + .5) / 3 - s.alto * .22) / h * 16;
      if (u >= 0 && f >= 0 && u < 12 && f < 16) v = Math.max(v, 0) + (Number(CIFRAS[Number(t[k])][Math.floor(f) * 12 + Math.floor(u)]) / 9) / 9;
    }
    v = Math.min(1, v); const o = (y * s.ancho + c) * 4, b = x.fondo ?? 30, r = () => (al() - .5) * (x.ruido ?? 20);
    px[o + 2] = Math.max(0, Math.min(255, b + (235 * (x.brillo ?? 1) - b) * v + r())); px[o + 1] = Math.max(0, Math.min(255, b + (215 * (x.brillo ?? 1) - b) * v + r())); px[o] = Math.max(0, Math.min(255, b + (140 - b) * v + r()));
  }
  return { ancho: s.ancho, alto: s.alto, px };
};
test('pantalla: lee los CS de 0 a 400 a cualquier resolución', () => {
  assert.deepEqual(sitioCs({ x: 0, y: 0, ancho: 3440, alto: 1440 }), { x: 3250, y: 4, ancho: 78, alto: 30 }); assert.deepEqual(sitioCs({ x: 100, y: 50, ancho: 1920, alto: 1080 }), { x: 1878, y: 53, ancho: 59, alto: 23 });
  for (const alto of [900, 1080, 1440, 2160]) { let bien = 0, mal = 0; for (let n = 0; n <= 400; n++) { const l = leerCifras(pinta(n, alto), Math.floor(n / 10) * 10); if (l === n) bien++; else if (l != null) mal++; } assert.equal(mal, 0, `${alto}: ${mal} mal`); assert.ok(bien >= 380, `${alto}: ${bien}`); }
});
test('pantalla: si no se ve, no se inventa', () => {
  const t = pinta(57); assert.equal(leerCifras(t, 50), 57); assert.equal(leerCifras(t, 80), null); assert.equal(leerCifras(pinta(61), 50), 61); // el juego avisa de la decena un pelo después
  assert.equal(leerCifras({ ...t, px: new Uint8Array(t.px.length) }, 50), null); assert.equal(leerCifras({ ...t, px: new Uint8Array(t.px.length).fill(255) }, 50), null); // en negro o en blanco
  let z = 1; for (let i = 0; i < 300; i++) { const px = new Uint8Array(t.px.length).map(() => (z = z * 48271 % 2147483647) % 256); assert.equal(leerCifras({ ...t, px }, 50), null); }
});
test('cs: manda lo que pone en la pantalla, y si se tapa sigue por el oro', () => {
  const c = new ContadorCs(); let t = 100, oro = 500; const lee = (cs: number, p: number | null, sube = 0) => c.leer({ t: t += .5, cs, oro: oro += sube + 1.05, ruido: '' }, p);
  assert.equal(lee(20, 27), 20); assert.equal(c.seguro, false); assert.equal(lee(20, 27), 27); assert.equal(c.seguro, true); // hasta verlo dos veces no
  assert.equal(lee(20, 28, 20), 28); assert.equal(lee(20, null, 20), 29); assert.equal(c.seguro, false); assert.equal(lee(30, 30, 14), 30);
  assert.equal(lee(30, 38), 30); assert.equal(lee(30, 30), 30); assert.equal(lee(30, 31), 31); // una lectura suelta rara no cuela
  assert.equal(c.muestras, 8);
});
test('mis campeones: sin repetidos, por orden y se buscan escribiendo', async () => {
  const c = (nombre: string, alias = nombre) => ({ nombre, alias }), L = { 82: c('Mordekaiser'), 36: c('Dr. Mundo', 'DrMundo'), 145: c("Kai'Sa", 'Kaisa'), 222: c('Jinx'), 3222: c('Jinx', 'Strawberry_Jinx'), 62: c('Wukong', 'MonkeyKing'), 64: c('Lee Sin', 'LeeSin'), 104: c('Graves') };
  assert.deepEqual(listaCampeones(L).map(x => x[0]), [36, 104, 222, 145, 64, 82, 62]);
  assert.deepEqual(ordenarPool([82, 3222, 36, 222, 36], L), [36, 222, 82]); assert.deepEqual(ordenarPool([82, 36], {}), [82, 36]); // sin cliente no se pierde nada
  const b = (t: string, f: number[] = []) => buscarCampeon(t, L, f).map(x => x[0]);
  assert.deepEqual(b('mundo'), [36]); assert.deepEqual(b('KAISA'), [145]); assert.deepEqual(b('jínx'), [222]); assert.deepEqual(b('monkey'), [62]); assert.deepEqual(b('sin'), [64]);
  assert.deepEqual(b('jinx', [222]), []); assert.deepEqual(b(' '), []); assert.deepEqual(b('zzz'), []);
  const almacen = new Almacen(null), ent = new Entrenador({ almacen, buscar: () => null, vivo: async () => { throw Error(); }, cambia() {}, overlay() {}, compras() {}, avisar() {}, demo: true, rep: null as any, carpetas: () => [] });
  almacen.datos.campeones = L; almacen.datos.ajustes.pool.BOTTOM = [];
  for (const id of [82, 222, 36, 145, 62, 64, 104]) await ent.accion('pool', { rol: 'BOTTOM', id, dentro: true });
  assert.deepEqual(almacen.datos.ajustes.pool.BOTTOM, [36, 104, 222, 145, 64, 82, 62]); // más de cuatro, sin tope
  await ent.accion('pool', { rol: 'BOTTOM', id: 222 }); assert.ok(!almacen.datos.ajustes.pool.BOTTOM.includes(222));
});
const FRAGMENTADO = 'test/datos/trozos.mp4'; // grabado con el mismo Chromium de la app
const cajasDe = (f: string) => { const b = readFileSync(f), l: string[] = []; for (let o = 0; o < b.length;) { let n = b.readUInt32BE(o); if (n === 1) n = Number(b.readBigUInt64BE(o + 8)); l.push(b.toString('latin1', o + 4, o + 8)); o += n; } return l.join(' '); };
test('vídeo: el archivo grabado a trozos acaba siendo un MP4 normal, aunque se corte', () => {
  const c = mkdtempSync(join(tmpdir(), 'elo-')), f = join(c, 'a.mp4');
  copyFileSync(FRAGMENTADO, f); const dur = cerrarMp4(f); assert.ok(dur > 4 && dur < 6, String(dur)); assert.equal(cajasDe(f), 'ftyp mdat moov');
  const b = readFileSync(FRAGMENTADO); writeFileSync(f, b.subarray(0, Math.floor(b.length * .7))); const menos = cerrarMp4(f); assert.ok(menos > 1 && menos < dur); assert.equal(cajasDe(f), 'ftyp mdat moov');
  writeFileSync(f, b.subarray(0, 200)); assert.throws(() => cerrarMp4(f)); writeFileSync(f, ''); assert.throws(() => cerrarMp4(f));
});
test('grabador: empieza con la partida, cuadra el minuto, guarda, rescata y no pasa del espacio', async () => {
  const carpeta = mkdtempSync(join(tmpdir(), 'elo-')), almacen = new Almacen(null), avisos: string[] = [], pasos: string[] = [], V = almacen.datos.videos; let hay = false;
  const camara: Camara = { juego: () => hay ? { id: 'window:1:0', ancho: 2560, alto: 1440 } : null, empezar: x => pasos.push(`empieza ${x.ancho}x${x.alto}`), parar: () => pasos.push('para'), cerrar: () => pasos.push('cierra') };
  const nuevo = () => new Grabador({ carpeta, almacen, camara, cambia() {}, avisar: (_t, x) => avisos.push(x) }), g = nuevo(), datos = readFileSync(FRAGMENTADO);
  g.paso('7', 5); assert.deepEqual(pasos, []); hay = true; g.paso('7', .2); assert.deepEqual(pasos, []); // cargando
  g.paso('7', 12); assert.deepEqual(pasos, ['empieza 1920x1080']); g.empieza(); assert.ok(g.grabando); for (let i = 0; i < 6; i++) g.paso('7', 12.5);
  for (let o = 0; o < datos.length; o += 5000) g.trozo(datos.subarray(o, o + 5000));
  g.parar(); assert.equal(g.grabando, false); await g.acaba(); assert.deepEqual(pasos.slice(1), ['para', 'cierra']);
  assert.equal(V[7].clips.length, 1); assert.ok(Math.abs(V[7].clips[0].de - 12.5) < .5); assert.deepEqual(readdirSync(carpeta), [V[7].clips[0].archivo]);
  // si se cierra la app a medias, al volver se rescata
  copyFileSync(FRAGMENTADO, join(carpeta, '8-123.parte')); writeFileSync(join(carpeta, '8-123.parte.json'), JSON.stringify({ clave: '8', de: 30 })); writeFileSync(join(carpeta, '9-124.parte'), 'x');
  nuevo().recuperar(); assert.equal(V[8].clips[0].de, 30); assert.equal(V[9], undefined); assert.equal(readdirSync(carpeta).length, 2);
  // sin sitio: fuera lo más viejo, menos lo que se conserva y lo último
  const G = 1024 ** 3; for (const [i, k] of ['7', '8', '20'].entries()) { V[k] ??= { fecha: 0, clips: [{ archivo: 'z.mp4', de: 0, dur: 1, tam: 0 }] }; V[k].fecha = i; V[k].clips[0].tam = 20 * G; }
  V[7].fijo = true; g.limpiar(); assert.deepEqual(Object.keys(V), ['7', '20']);
  // un fallo se avisa una vez y no se insiste en esa partida
  g.paso('30', 9); g.falla('no se deja'); await esperar(() => pasos.at(-1) === 'cierra'); const n = pasos.length; g.paso('30', 10); assert.equal(pasos.length, n); assert.deepEqual(avisos, ['No se deja.']);
});
test('vídeo: medidas, trozos que pide el reproductor y ratos importantes', () => {
  assert.deepEqual(medidas(1366, 768), { ancho: 1366, alto: 768, bits: 3147264 }); assert.deepEqual([medidas(3440, 1440).ancho, medidas(3440, 1440).alto], [2580, 1080]); assert.equal(medidas(1367, 769).ancho % 2, 0);
  assert.deepEqual(rango('bytes=0-', 100), { de: 0, a: 99 }); assert.deepEqual(rango('bytes=90-200', 100), { de: 90, a: 99 }); assert.deepEqual(rango('bytes=-10', 100), { de: 90, a: 99 }); assert.equal(rango('bytes=100-', 100), null); assert.equal(rango(null, 100), null);
  const m = (t: number) => ({ t, que: 'mal' as const, texto: '' }); assert.deepEqual(ratos([m(100), m(110), m(300)]), [{ de: 85, a: 118 }, { de: 285, a: 308 }]);
});
test('grabar: solo partidas tuyas y si está activado', async () => {
  const pide = async (sesion: any, fase = 'InProgress', activo = true, modo = 'CLASSIC') => {
    const l: (string | null)[] = [], { ent, almacen } = montar({ ...f, get: async r => r.endsWith('gameflow-phase') ? fase : r.endsWith('gameflow/v1/session') ? { gameData: sesion } : f.get(r) }, { grabar: (k: string | null) => l.push(k), vivo: async () => { const v: any = vivoDemo(); return { ...v, gameData: { ...v.gameData, gameMode: modo } }; } });
    almacen.datos.ajustes.grabar = activo; await ent.paso(); await ent.pasoVivo(); return l;
  };
  assert.deepEqual(await pide({ gameId: 99, queue: { id: 420 } }), ['99']); assert.deepEqual(await pide({ gameId: 99, queue: { id: 420 } }, 'InProgress', false), []);
  assert.deepEqual(await pide({ gameId: 99, queue: { id: 450 } }), []); assert.deepEqual(await pide({ gameId: 98, queue: { id: -1 }, isCustomGame: true }), ['98']);
  assert.deepEqual(await pide({ gameId: 99, queue: { id: 420 } }, 'WatchInProgress'), []); assert.match((await pide({}, 'InProgress', true, 'PRACTICETOOL'))[0]!, /^p\d+$/);
});
test('minions por fases: cada minuto a lo suyo y los peores ratos', () => {
  const meta = { csMin: 7, cs10: 72 }, van = [0]; // 8 por minuto, menos al volver a base (6-7), al morir (10-11) y del 16 al 18
  for (let m = 0; m < 25; m++) van.push(van[m] + (!m ? 0 : [6, 7, 10, 11, 16, 17].includes(m) ? 1 : 8));
  const cuadros = (compra = true) => van.map((c, m) => ({ timestamp: m * 60000 + 30, participantFrames: { 1: { minionsKilled: c, jungleMinionsKilled: 0, totalGold: 500 + m * 400, currentGold: m < 7 ? m * 400 : (m - 7) * 400 }, 2: { minionsKilled: m * 7 } },
    events: compra && m === 7 ? [390, 392, 400].map(s => ({ type: 'ITEM_PURCHASED', participantId: 1, timestamp: s * 1000 })) : compra && m === 1 ? [{ type: 'ITEM_PURCHASED', participantId: 1, timestamp: 9000 }] : m === 12 ? [{ type: 'ITEM_PURCHASED', participantId: compra ? 1 : 2, timestamp: 660000 }] : [] }));
  const x = leerMinutos(cuadros(), 1510, 1, 2)!; assert.deepEqual([x.yo.length, x.rival!.length, x.bases], [26, 26, [390, 660]]);
  assert.deepEqual(leerMinutos(cuadros(false), 1510, 1, null), { yo: van, rival: null, bases: [390] }); assert.equal(leerMinutos([], 1510, 1, 2), undefined);
  const p: any = { minutos: x, muertes: [{ t: 620, solo: true }], rival: 82 }, r = porFases(p, meta)!, F = r.fases;
  assert.deepEqual([F.base.min, F.base.yo, F.muerte.min, F.muerte.yo], [2, 2, 2, 2]); assert.equal(F.linea.min + F.base.min + F.muerte.min, 14); assert.equal(F.despues.min, 11);
  assert.equal(Math.round(Object.values(F).reduce((s, c) => s + c.pierde, 0)), Math.round(r.total.pierde)); assert.equal(r.total.yo, van[25]);
  assert.deepEqual(r.tramos.map(t => [t.fase, t.de, t.a]).slice(0, 2), [['base', 6, 8], ['muerte', 10, 12]]); assert.equal(r.tramos[2].fase, 'despues'); assert.ok(r.tramos[2].de >= 15 && r.tramos[2].de <= 16);
  assert.equal(mediaFases([p, p], meta), null); const m = mediaFases([p, p, { ...p, rival: 1 }], meta)!; assert.deepEqual([m.n, m.rivales.map(v => [v.rival, v.n])], [3, [[82, 2]]]); assert.ok(m.fases[0].pierde >= m.fases[3].pierde);
});
test('resumen de la semana: compara, junta notas y deja una sola cosa', () => {
  const L = lunes(new Date(2026, 9, 28, 12).getTime()), D = 86_400_000; let id = 0; // la del cambio de hora
  assert.equal(new Date(otroLunes(L, 0)).getHours(), 0); assert.equal(new Date(otroLunes(L, -1)).getDate(), 19); assert.equal(new Date(otroLunes(L, 1)).getDate(), 2);
  const p = (fecha: number, fallos: string[], cs: number, x: any = {}): any => ({ id: ++id, rol: 'TOP', fecha, dur: 1800, gana: true, campeon: 39, rival: 82, metricas: { csMin: cs }, muertes: [], repaso: { v: 2, hay: true, bien: [], mal: fallos.map(clave => ({ clave, t: 300, peso: 3, texto: '' })) }, ...x });
  const partidas = [...[1, 2, 3, 4].map(i => p(L - D * i, ['pillado'], 6)), ...[0, 1, 2, 3].map(i => p(L + D * i, i ? ['gank'] : ['pillado', 'gank'], 7.5, { gana: i < 3 })), p(L + D, ['torre'], 1, { rol: 'JUNGLE' })];
  const base = { partidas, marcas: {}, diario: {} }, s = resumir(base, 'TOP', L);
  assert.deepEqual([s.n, s.ganadas, s.antes.n], [4, 3, 4]); assert.equal(s.foco!.clave, 'gank'); assert.deepEqual([s.foco!.falla, s.foco!.de], [4, 4]); assert.ok(s.foco!.peor);
  assert.deepEqual(s.tocaba, { clave: 'pillado', antes: 4, deAntes: 4, ahora: 1, deAhora: 4, va: 'mejor' }); assert.equal(cambio(s.metricas.find(m => m.metrica === 'csMin')!), 'mejor');
  // lo que apuntas tú pesa, aunque el repaso no lo vea
  const n = (t: number, tema = 'Mal recall') => [{ id: 'x' + t, t, texto: 'a', tema }], mias = resumir({ ...base, marcas: { 5: n(90), 6: n(20), 7: n(30), 8: n(40), 1: n(5) }, diario: {} }, 'TOP', L);
  assert.equal(mias.notas.length, 4); assert.equal(resumir({ ...base, partidas: partidas.map(q => ({ ...q, repaso: { ...q.repaso, mal: [] } })), marcas: { 5: n(1), 6: n(2) } }, 'TOP', L).foco!.clave, 'parado');
  const poca = resumir(base, 'TOP', otroLunes(L, 1)); assert.deepEqual([poca.n, poca.foco, poca.tocaba, poca.metricas.length], [0, null, null, 0]);
});
test('repaso exprés: los tres peores, sin pisarse y solo si están en el vídeo', () => {
  const m = (t: number, peso?: number, que: any = 'mal') => ({ t, que, texto: '', ...(peso ? { peso } : {}) });
  assert.deepEqual(peores([m(900, 5), m(100, 3), m(910, 4), m(500, 2), m(300, 9, 'bien'), m(1200, 2.5)], () => true).map(x => x.t), [100, 900, 1200]);
  assert.deepEqual(peores([m(900, 5), m(200, 0, 'muerte'), m(50, 9)], t => t > 60).map(x => x.t), [200, 900]); assert.deepEqual(peores([m(1, 1, 'nota')], () => true), []);
});
test('tarjeta de carga: lo tuyo manda, y si no hay nada, lo del rival', () => {
  const x: any = { mio: 164, rival: 122, partidas: [], plan: { mio: 164, rival: 122, tramos: [], espera: { tecla: 'E', nombre: 'Atrapar', segundos: 24, texto: 'Sin ella no te pilla.' } }, lecciones: [], ojo: '', notas: {}, diario: {}, marcas: {}, nombre: (c: number) => 'C' + c };
  assert.deepEqual(avisar(x), { titulo: 'C164 contra C122', objetivo: null, peligro: 'Espera a su E (Atrapar). Sin ella no te pilla.', nota: '', ultima: '' });
  const l = [p({ id: 1, fecha: 1, campeon: 39, rival: 122 }), p({ id: 2, fecha: 2, campeon: 39, rival: 122, gana: false, k: 1, d: 5, a: 2 }), p({ id: 3, fecha: 3, rival: 9 })];
  const y = avisar({ ...x, partidas: l, objetivo: { clave: 'gank' }, lecciones: [{ que: 'mal', texto: 'Mueres.', consejo: 'Atrás.' }], marcas: { 1: [{ id: 'a', t: 1, texto: 'tarde a base', tema: '' }], 3: [{ id: 'b', t: 1, texto: 'otro', tema: '' }] } });
  assert.deepEqual([y.peligro, y.nota, y.ultima, !!y.objetivo], ['Mueres. Atrás.', 'tarde a base', 'La última vez perdiste con C39: 1/5/2', true]);
  assert.equal(avisar({ ...x, notas: { '164:122': 'a '.repeat(300) } }).nota.length <= 170, true); assert.equal(avisar({ ...x, rival: 0 }).peligro, '');
});
test('tarjeta de carga: sale al cargar y se quita al empezar; si abres la app a media partida, no', async () => {
  let fase = 'ChampSelect', t: number | null = null; const cartas: any[] = [];
  const fuente: Fuente = { ...f, get: async r => r.endsWith('gameflow-phase') ? fase : r === '/lol-gameflow/v1/session' ? { gameData: { gameId: 77, queue: { id: 420 } } } : f.get(r) };
  const extra = { carga: (a: any) => cartas.push(a), vivo: async () => { if (t == null) throw Error('cargando'); return vivoDemo(t); } }, { ent, almacen } = montar(fuente, extra);
  await ent.paso(); await ent.paso(); const d = ent.estado().draft!; assert.ok(d.mio); assert.equal(cartas.length, 0);
  fase = 'InProgress'; await ent.paso(); assert.equal(cartas.length, 1); assert.match(cartas[0].titulo, new RegExp(almacen.datos.campeones[d.mio].nombre));
  await ent.pasoVivo(); await ent.paso(); assert.equal(cartas.length, 1);
  t = 1; await ent.pasoVivo(); assert.ok(cartas.at(-1)); t = 20; await ent.pasoVivo(); assert.equal(cartas.at(-1), null); const n = cartas.length; await ent.paso(); await ent.pasoVivo(); assert.equal(cartas.length, n);
  const otra = montar(fuente, extra); t = null; cartas.length = 0; await otra.ent.paso(); await otra.ent.paso(); assert.equal(cartas.length, 0);
});
test('notas del vídeo: se guardan en su minuto y se borran', async () => {
  const { ent, almacen } = montar(f), M = almacen.datos.marcas; almacen.datos.videos['p1'] = { fecha: 1, clips: [] };
  await ent.accion('marca', { clave: 'p1', t: 61.4, texto: ' tarde a base ', tema: 'Mal recall' }); await ent.accion('marca', { clave: 'p1', t: 5, texto: 'x', tema: 'inventado' });
  assert.deepEqual(M.p1.map(m => [m.t, m.texto, m.tema]), [[61, 'tarde a base', 'Mal recall'], [5, 'x', '']]);
  await assert.rejects(ent.accion('marca', { clave: 'p1', t: 5, texto: ' ', tema: '' })); await assert.rejects(ent.accion('marca', { clave: '__proto__x', t: 5, texto: 'a' }));
  for (const m of [...M.p1]) await ent.accion('marcaFuera', { clave: 'p1', id: m.id }); assert.equal(M.p1, undefined);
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
  const aj = { avisoOro: 1300, derrotas: 2, gigas: 30, carpeta: '' };
  await ent.accion('ajustes', aj); assert.equal(almacen.datos.ajustes.avisoOro, 1300); assert.equal(almacen.datos.ajustes.overlay, true); // el otro formulario no los quita
  await assert.rejects(ent.accion('ajustes', { ...aj, avisoOro: 0 }));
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
    if (q.method !== 'GET') { let t = q.method === 'POST' ? 'POST' : ''; q.on('data', d => t += d).on('end', () => { recibido = t; r.writeHead(204); r.end(); }); return; }
    const ok = q.headers.authorization === 'Basic ' + Buffer.from('riot:secreta').toString('base64');
    r.writeHead(ok ? 200 : 401); r.end(JSON.stringify({ ruta: q.url }));
  });
  await new Promise<void>(ok => srv.listen(0, '127.0.0.1', ok));
  writeFileSync(join(c, 'lockfile'), `LeagueClient:1:${(srv.address() as any).port}:secreta:https`);
  assert.deepEqual(await buscarCliente(c)!.get('/hola'), { ruta: '/hola' });
  await buscarCliente(c)!.put('/x', { a: 'ñ' }); assert.equal(recibido, '{"a":"ñ"}');
  await buscarCliente(c)!.post('/x', { b: 1 }); assert.equal(recibido, 'POST{"b":1}');
  srv.closeAllConnections(); srv.close();
});

const DE_BOT = [67, 145, 222, 81, 804, 157, 42, 523, 202, 498, 110, 22, 15, 236];
const bot = (mio: number, rival: number, socio = 0, sop = 0, extra: any = {}) => planDeBot({ mio, rival, rol: 'BOTTOM', socio, sop, fichas: {}, nombre: String, ...extra });
test('plan de bot: los catorce con y contra todos, sin huecos', () => {
  assert.deepEqual([...CON_PLAN_BOT.mios].sort(), [...DE_BOT].sort());
  for (const mio of DE_BOT) for (const rival of CON_PLAN_BOT.tiradores) for (const s of CON_PLAN_BOT.supports) {
    const p = bot(mio, rival, s, s)!;
    assert.equal(p.tramos.length, 3); assert.ok(p.golpes && p.combo && p.ola && p.momento && p.espera!.texto && p.bot!.con && p.bot!.consejo && p.bot!.ojo!.texto, `${mio} ${rival} ${s}`);
  }
  for (const c of CON_PLAN_BOT.parejas) { const [a, b] = c.split('+').map(Number); assert.ok(DE_BOT.includes(a) && CON_PLAN_BOT.supports.includes(b), c); }
  for (const c of CON_PLAN_BOT.cruces) { const [a, b] = c.split(':').map(Number); assert.ok(DE_BOT.includes(a) && (CON_PLAN_BOT.supports.includes(b) || CON_PLAN_BOT.tiradores.includes(b)), c); }
});
test('plan de bot: el support cambia la línea, y con datos a medias no se inventa nada', () => {
  const q = (x: any) => x.tramos.map((t: any) => t.que);
  assert.notDeepEqual(q(bot(222, 51, 89, 350)), q(bot(222, 51, 350, 89))); // con Leona o contra Leona no es lo mismo
  const solo = bot(222, 0, 0, 111)!; assert.deepEqual(solo.tramos, []); assert.equal(solo.ola, ''); assert.equal(solo.espera, null); assert.match(solo.bot!.ojo!.texto, /ancla/); assert.equal(solo.bot!.con, '');
  assert.equal(bot(222, 0), null); assert.equal(planDeBot({ mio: 222, rival: 51, rol: 'TOP', fichas: {}, nombre: String }), null);
  const raro = bot(222, 51, 9001, 9002, { fichas: { 9001: { roles: ['tank'] }, 9002: { roles: ['mage'] } } })!; assert.ok(raro.bot!.con && raro.golpes); assert.equal(raro.bot!.ojo, null);
  assert.equal(planDeLinea({ mio: 222, rival: 51, rol: 'BOTTOM', socio: 412, fichas: {}, nombre: String })!.bot!.socio, 412);
  assert.equal(estiloDe(0), null); assert.ok(encaje(157, 350, 0, {}, String)[0].puntos > 0 && encaje(157, 111, 0, {}, String)[0].puntos < 0); assert.deepEqual(encaje(266, 111, 89, {}, String), []);
});
test('bot: tus partidas con y contra cada support', () => {
  const j = (id: number, gana: boolean, socio: number, sop: number) => p({ id, puuid: 'yo', rol: 'BOTTOM', campeon: 222, gana, builds: [[socio, 'UTILITY', gana ? 1 : 0, []], [sop, 'UTILITY', gana ? 0 : 1, []]].map(x => [x[0], x[1], x[2] ? true : false, x[3]]) as any });
  const l = [j(1, false, 412, 53), j(2, false, 412, 53), j(3, true, 117, 111)];
  assert.deepEqual([supports(l[0]), supports(l[2])], [{ socio: 412, sop: 53 }, { socio: 117, sop: 111 }]);
  const r = leccionesBot({ mio: 222, partidas: l, puuid: 'yo', socio: 412, sop: 53, nombre: c => 'C' + c });
  assert.deepEqual(r.map(x => [x.que, x.texto]), [['mal', 'Contra C53 de support ganas 0 de 2, con 1 muerte en línea de media.'], ['mal', 'Con C412 de support ganas 0 de 2, con 1 muerte en línea de media.']]); assert.ok(r[0].consejo);
  assert.deepEqual(leccionesBot({ mio: 222, partidas: l, puuid: 'yo', socio: 117, sop: 111, nombre: String }), []); // una no dice nada
});
test('ADC de serie: se ponen una vez y no pisan los tuyos', () => {
  const con = (ajustes: any) => { const c = mkdtempSync(join(tmpdir(), 'elo-')); writeFileSync(join(c, 'datos.json'), JSON.stringify({ ajustes })); return new Almacen(c).datos.ajustes.pool.BOTTOM; };
  assert.deepEqual(con({ pool: { TOP: [39], BOTTOM: [] } }), DE_BOT); assert.deepEqual(con({ pool: { TOP: [39], BOTTOM: [51] } }), [51]); assert.deepEqual(con({ adcPuestos: true, pool: { TOP: [39], BOTTOM: [] } }), []);
  const antes = [67, 145, 222, 81, 804, 157, 42]; // los nuevos llegan una vez a quien llevaba los de antes
  assert.deepEqual(con({ adcPuestos: true, pool: { TOP: [39], BOTTOM: antes } }), DE_BOT); assert.deepEqual(con({ adcPuestos: true, adcMas: true, adcOtros: true, pool: { TOP: [39], BOTTOM: antes } }), antes);
  assert.deepEqual(con({ adcPuestos: true, adcMas: true, pool: { TOP: [39], BOTTOM: antes } }), [...antes, 22, 15, 236]); // quien quitó los cuatro no los recupera
  assert.deepEqual(con({ adcPuestos: true, pool: { TOP: [39], BOTTOM: [67, 145] } }), [67, 145]);
});
test('champ select: se sabe quién es tu support', () => {
  const s = (cs: any[]) => leerDraft({ localPlayerCellId: 0, myTeam: [{ cellId: 0, championId: 222, assignedPosition: 'bottom' }, ...cs], theirTeam: [] }, new Map() as any, {} as any)!.socio;
  assert.equal(s([{ cellId: 1, championId: 266, assignedPosition: 'top' }, { cellId: 2, championId: 412, assignedPosition: 'utility' }]), 412); assert.equal(s([]), 0);
});
test('tarjeta de carga de bot: su support, el tuyo y sin pasarse', () => {
  const x = avisar({ mio: 222, rival: 51, partidas: [], plan: bot(222, 51, 412, 111), lecciones: [], ojo: '', notas: { '222:51': 'a '.repeat(200) }, diario: {}, marcas: {}, nombre: c => 'C' + c });
  assert.equal(x.titulo, 'C222 y C412 contra C51 y C111'); assert.match(x.peligro, /^Espera a la Q de C111/); assert.match(x.con!, /^Con C412: /); assert.ok(x.peligro.length <= 150 && x.con!.length <= 130 && x.nota.length <= 100);
});

const FD: any = { 1: { dano: 'fisico', roles: ['fighter'], aguante: 2, cc: 1 }, 54: { dano: 'magico', roles: ['tank'], aguante: 3, cc: 3 }, 103: { dano: 'magico', roles: ['mage', 'assassin'], aguante: 1, cc: 2 }, 51: { dano: 'fisico', roles: ['marksman'], aguante: 1, cc: 1 }, 238: { dano: 'fisico', roles: ['assassin'], aguante: 1, cc: 0 }, 117: { dano: 'magico', roles: ['support'], aguante: 1, cc: 2 }, 114: { dano: 'fisico', roles: ['fighter'], aguante: 1, cc: 1 }, 64: { dano: 'fisico', roles: ['fighter'], aguante: 2, cc: 1 }, 119: { dano: 'fisico', roles: ['marksman'], aguante: 1, cc: 1 } };
for (const [c, r] of [[10, 'mage'], [222, 'marksman']] as any) FD[c] = { dano: 'fisico', roles: [r], aguante: 1, cc: 1 };
const des = (mio: number, rol: any, extra: any = {}) => planDespues({ mio, rol, rival: 0, rivales: [], aliados: [], fichas: FD, partidas: [], puuid: 'yo', nombre: c => 'C' + c, ...extra });
test('después de la línea: los veinte, sin huecos ni con el draft vacío', () => {
  assert.equal(CON_DESPUES.length, 20);
  for (const c of CON_DESPUES) for (const rol of ['TOP', 'BOTTOM']) for (const rivales of [[], [114, 238, 54, 51]]) {
    const x = des(c, rol, { rivales })!; assert.equal(x.tramos.length, 3); assert.equal(x.tramos.filter(t => t.fuerte).length, 1, String(c)); assert.ok(x.pico && x.pelea && x.delante && x.detras && x.recuerda.length <= 30); assert.ok(!JSON.stringify(x).includes('undefined'));
  }
  assert.equal(des(39, 'JUNGLE'), null); assert.equal(des(0, 'TOP'), null); assert.equal(des(54, 'TOP')!.propio, false);
});
test('después de la línea: lateral o equipo según la partida, y a quién le conviene que dure', () => {
  assert.equal(des(164, 'TOP', { aliados: [54, 103, 51, 117], rival: 1, duelo: 55 })!.solo, true);
  const no = des(777, 'TOP', { aliados: [64, 238, 117], rival: 114, rivales: [114], duelo: 44 })!; assert.equal(no.solo, false); assert.match(no.porque, /C114 te gana solo/); assert.match(no.suLateral, /C114/);
  assert.equal(des(222, 'BOTTOM', { aliados: [54, 103, 51, 117] })!.solo, false); // un ADC no se queda solo
  assert.equal(des(10, 'TOP', { aliados: [117, 51, 54], rivales: [64, 119, 238, 1] })!.reloj!.que, 'vuestro'); assert.equal(des(39, 'TOP', { aliados: [64, 119, 1], rivales: [10, 222, 117, 54] })!.reloj!.que, 'suyo'); assert.equal(des(10, 'TOP', { rivales: [64] })!.reloj, null);
  assert.match(des(222, 'BOTTOM', { rivales: [238, 54] })!.ojo, /C238 va a ir a por ti.*C54 gaste el control/); assert.match(des(164, 'TOP', { rivales: [103, 51] })!.pelea, /Tu objetivo es C51, y si no llegas, C103/);
});
test('después de la línea: lo tuyo sale de tus partidas', () => {
  const j = (id: number, dur: number, gana: boolean, muertes: any[] = []) => p({ id, puuid: 'yo', campeon: 39, dur, gana, muertes });
  const l = [1, 2, 3].map(i => j(i, 1300, true)).concat([4, 5, 6].map(i => j(i, 2400, false, [{ t: 600, solo: true }, { t: 1300, solo: true }, { t: 1500, solo: false }])));
  const m = muertesPorTramo(l); assert.equal(m[0]!.media, 0); assert.deepEqual([m[1]!.n, m[1]!.media, m[1]!.solo], [3, 2, 3]); assert.equal(m[2]!.media, 0);
  const x = des(39, 'TOP', { partidas: l })!; assert.match(x.tuyo[0], /Ganas 3 de 3 si acaba antes del 25 y 0 de 3.*cerrar pronto/); assert.match(x.tuyo[1], /del 20 al 30/); assert.match(x.tramos[1].tuyo!, /^2 muertes/);
  assert.deepEqual(des(39, 'TOP')!.tuyo, []);
});
test('después de la línea: el overlay lo recuerda en el 14 y se quita', async () => {
  let t = 700;
  const { ent, capas } = montar({ ...f, get: async r => r.endsWith('gameflow-phase') ? 'InProgress' : r.includes('/matches') ? { games: { games: [] } } : f.get(r) }, { vivo: async () => vivoDemo(t) });
  await ent.paso(); await esperar(() => !ent.estado().sincronizando); await ent.pasoVivo(); await ent.pasoVivo();
  const v = ent.estado().despues!; assert.equal(v.mio, 266); assert.equal(capas.at(-1)!.recuerda, undefined);
  t = 850; await ent.pasoVivo(); assert.equal(capas.at(-1)!.recuerda, v.recuerda); t = 900; await ent.pasoVivo(); assert.equal(capas.at(-1)!.recuerda, undefined);
});

const che = (a: any = {}, x: any = {}): any => Object.fromEntries(chequear({ a: { ...CHEQUEO_DEMO, ...a }, nombre: c => 'C' + c, ...x }).map(y => [y.que, y]));
test('chequeo: distingue lo que falla de lo que no tocaba', () => {
  const roles: any = [[266, 'TOP'], [122, 'TOP'], [134, 'MIDDLE'], [111, 'UTILITY']], ok = p({ campeon: 266, rival: 122, cs: 160, dur: 1500, roles, repaso: { v: 3, hay: true, mal: [], bien: [] } });
  const r = che({}, { p: ok }); for (const q of ['Tu campeón', 'Rival de línea', 'Roles rivales', 'Runas', 'Hechizos', 'Build en la tienda', 'Tarjeta de carga', 'Overlay', 'Minions', 'Repaso']) assert.equal(r[q].estado, 'bien', q);
  assert.equal(r['Overlay de objetos'].estado, 'mal'); assert.equal(r['Vídeo'].estado, 'mal'); assert.match(r['Vídeo'].texto, /capturar/);
  assert.equal(che({}, { p: { ...ok, cs: 190 } }).Minions.estado, 'mal'); assert.match(che({}, { p: { ...ok, rival: 86 } })['Rival de línea'].texto, /Creía que era C122 y era C86/);
  assert.equal(che({ llevas: { runas: [8010], hechizos: ['Destello', 'Prender'] } }).Runas.estado, 'mal'); assert.equal(che({ llevas: { runas: [], hechizos: [] } }).Hechizos.estado, 'no');
  const nada = che({ puesto: { runas: false, tienda: false, carga: false, overlay: false, compras: false, leerCs: false, grabar: false }, runas: undefined, historial: false }); assert.ok(!Object.values(nada).some((y: any) => y.estado === 'mal'));
  const tarde = che({ tarde: true, draft: undefined, runas: undefined, tienda: undefined, carga: undefined }); for (const q of ['Draft', 'Runas', 'Build en la tienda', 'Tarjeta de carga']) assert.equal(tarde[q].estado, 'no', q);
  assert.equal(che({ visto: undefined, fin: 0, vivo: undefined, general: undefined, objetos: undefined, cs: undefined }).Overlay.estado, 'mal');
  const bot = che({ draft: { ...CHEQUEO_DEMO.draft!, mio: 222, rol: 'BOTTOM', rival: 51, socio: 412, sop: 53 }, vivo: { ...CHEQUEO_DEMO.vivo!, mio: 222, rol: 'BOTTOM', rival: 51, socio: 412, sop: 111 } }); assert.match(bot.Supports.texto, /el suyo era C111/);
  assert.match(cuentaChequeo(chequear({ a: CHEQUEO_DEMO, p: ok, nombre: String })), /^2 cosas han fallado/); assert.match(enTexto(chequear({ a: CHEQUEO_DEMO, nombre: String }), 'cab'), /\[FALLO\] Vídeo/);
});
test('chequeo: se apunta solo durante la partida, y al acabar queda guardado', async () => {
  let fase = 'ChampSelect', t = 5, hay = true;
  const vivo = async () => { if (!hay) throw Error(); const v: any = vivoDemo(t); v.activePlayer.fullRunes = { generalRunes: [{ id: 8010 }] }; return v; };
  const { ent, almacen } = montar({ ...f, get: async r => r.endsWith('gameflow-phase') ? fase : r.endsWith('gameflow/v1/session') ? { gameData: { gameId: 777, queue: { id: 420, mapId: 11 } } } : r.includes('/matches') ? { games: { games: [] } } : f.get(r) },
    { vivo, version: '9', seVe: () => ({ general: true, objetos: false, carga: true, oculto: false }) });
  await ent.paso(); await esperar(() => !ent.estado().sincronizando); await ent.paso(); const mio = ent.estado().draft!.mio;
  await ent.accion('runas', {}).catch(() => {}); await ent.paso();
  fase = 'InProgress'; await ent.paso(); const a = almacen.datos.chequeos[777]; assert.ok(a && !a.tarde && a.draft!.mio === mio && a.runas);
  for (t of [5, 20, 700, 850, 870]) await ent.pasoVivo();
  assert.ok(a.vivo!.mio === 266 && a.vivo!.rival === 122 && a.vivo!.build); assert.deepEqual(a.llevas!.runas, [8010]); assert.ok(a.general!.vista === a.general!.toca && a.general!.toca >= 3); assert.equal(a.objetos!.vista, 0); assert.ok(a.recuerda && a.tocaba14); assert.equal(a.cs!.t, 870);
  ent.sinVideo('No.'); assert.equal(a.video, 'No.'); assert.equal(a.fin, undefined); assert.match(ent.chequeo('777'), /chequeo del/);
  hay = false; fase = 'WaitForStats'; await ent.paso(); assert.equal(a.fin, 870); assert.doesNotMatch(ent.chequeo('777'), /demo-puuid|Invocador/); assert.throws(() => ent.chequeo('1'));
});
test('chequeo: en otros mapas nada, y solo se guardan los últimos', async () => {
  const con = async (mapId: number) => { const x = montar({ ...f, get: async r => r.endsWith('gameflow-phase') ? 'InProgress' : r.endsWith('gameflow/v1/session') ? { gameData: { gameId: 9, queue: { id: 450, mapId } } } : r.includes('/matches') ? { games: { games: [] } } : f.get(r) }); x.almacen.datos.chequeos = Object.fromEntries(Array.from({ length: 60 }, (_, i) => [String(1000 + i), { ...CHEQUEO_DEMO, fecha: i }])); await x.ent.paso(); return x.almacen.datos.chequeos; };
  assert.equal((await con(12))[9], undefined); const c = await con(11); assert.equal(Object.keys(c).length, GUARDA); assert.ok(c[9].tarde && c[1059] && !c[1000]);
});

// yo soy el 4 (Jinx) con el 5 (Thresh) contra el 9 (Caitlyn) y el 10 (Nautilus)
const QUIEN: Record<number, number> = { 1: 266, 2: 64, 3: 103, 4: 222, 5: 412, 6: 122, 7: 254, 8: 134, 9: 51, 10: 111 };
const bajo = (eventos: any[], oro = 0) => {
  const ids = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], R = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'] as const;
  const cuadros = Array.from({ length: 31 }, (_, m) => ({ timestamp: m * 60000, participantFrames: Object.fromEntries(ids.map(i => [i, { totalGold: 500 + m * 300 + (i === 4 ? m * oro : 0), level: m < 3 ? 1 + Math.min(1, m) : m < 8 ? 3 : 6 }])), events: eventos.filter(e => Math.ceil(e.timestamp / 60000) === m) }));
  return { cuadros, dur: 1800, yo: 4, rival: 9, rol: 'BOTTOM' as const, equipo: new Map(ids.map(i => [i, i < 6 ? 100 : 200])), roles: new Map(ids.map(i => [i, R[(i - 1) % 5]])), campeon: new Map(ids.map(i => [i, QUIEN[i]])) };
};
const cae = (t: number, killerId: number, victimId: number, ayudan: number[] = [], x = 12000, y = 2500) => ({ type: 'CHAMPION_KILL', timestamp: t * 1000, killerId, victimId, assistingParticipantIds: ayudan, position: { x, y } });
const deBot = (eventos: any[], oro = 0, extra: any = {}) => p({ campeon: 222, rival: 51, rol: 'BOTTOM', bot: leerBot(bajo(eventos, oro)), ...extra });
const nom = (c: number) => 'C' + c;
test('repaso de bot: separa el 2 contra 2 del jungla y de fuera', () => {
  const b = leerBot(bajo([cae(100, 9, 4, [10]), cae(300, 7, 4, [9]), cae(400, 8, 4), cae(500, 0, 4), cae(520, 4, 9, [5]), cae(560, 8, 5, [], 7000, 7000), cae(600, 9, 5, [10]), cae(900, 9, 4, [10])]))!;
  assert.deepEqual([b.socio, b.sop, b.niveles], [412, 111, [3, 8]]); assert.deepEqual(b.golpes.map(g => g.por), ['dos', 'jungla', 'otro', 'torre', 'dos', 'dos']); // ni la de medio ni la de después del 14
  assert.deepEqual([b.golpes[0].nivel, b.golpes[4].nuestro, b.golpes[4].yo], [2, true, true]); assert.equal(b.oro.length, 15);
  assert.equal(leerBot({ ...bajo([]), rol: 'TOP' }), undefined); assert.equal(leerBot({ ...bajo([]), cuadros: [] }), undefined); assert.equal(leerBot({ ...bajo([]), rival: null })!.oro.length, 0);
});
test('repaso de bot: compara con lo que tocaba', () => {
  const toca = planDeBot({ mio: 222, rival: 51, rol: 'BOTTOM', socio: 412, sop: 111, fichas: {}, nombre: nom })!.tramos.map(t => t.que); assert.equal(toca[0], 'cuidado');
  const mal = repasarBot(deBot([cae(100, 9, 4, [10])]), nom)!; assert.equal(mal.tramos[0].va, 'mal'); assert.match(mal.tramos[0].texto, /Tocaba jugar seguro y peleaste. Mueres 1 vez en el 2 contra 2/);
  assert.match(mal.muertes[0].texto, /^Nivel 2: te matan C51 y C111 en el 2 contra 2, y tocaba jugar seguro/); assert.match(mal.muertes[0].consejo, /ancla/);
  const bien = repasarBot(deBot([]), nom)!; assert.equal(bien.tramos[0].va, 'bien'); assert.match(bien.resumen, /No mueres/); assert.equal(repasarBot(deBot([], -300), nom)!.tramos[0].va, 'mal');
  const gank = repasarBot(deBot([cae(100, 7, 4, [9]), cae(130, 7, 4)]), nom)!; assert.notEqual(gank.tramos[0].va, 'mal'); assert.match(gank.consejo, /jungla/);
  assert.equal(repasarBot(p({}), nom), null); assert.equal(repasarBot(deBot([], 0, { rival: null, campeon: 9999 }), nom)!.tramos.length, 3); // sin plan, solo lo que pasó
  assert.deepEqual(repasarBot(deBot([], 0, { dur: 420 }), nom)!.tramos.map(t => [t.de, t.a]), [[0, 3], [3, 7]]);
});
test('repaso de bot: la suma de varias partidas', () => {
  assert.equal(mediaBot([deBot([]), deBot([])], nom), null);
  const x = mediaBot([1, 2, 3].map(() => deBot([cae(100, 9, 4, [10]), cae(620, 7, 4)])), nom)!;
  assert.deepEqual([x.n, x.muertes, x.por.dos, x.por.jungla], [3, 6, 3, 3]); assert.deepEqual(x.tramo, { cuando: 'Niveles 1 y 2', n: 3 }); assert.deepEqual(x.sops, [{ sop: 111, n: 3, muertes: 3, ganadas: 3 }]); assert.ok(x.seguro.de >= 3 && x.seguro.cumple < x.seguro.de);
});
test('repaso de bot: sale al leer la partida, y solo de ADC', async () => { assert.ok((await leer(5003))!.bot!.golpes.length >= 0); assert.equal((await leer(5000))!.bot, undefined); });

test('overlays: se quitan enteros o por piezas, cambian de tamaño y vuelven a como venían', async () => {
  const quita: any[] = [], { ent, almacen } = montar(f, { compras: (c: any) => quita.push(c) }), a = () => almacen.datos.ajustes;
  const todo = { ...Object.fromEntries(NOMBRES.flatMap(c => [[CAPAS[c].ajuste, 'on'], [`tamano.${c}`, '100'], ...CAPAS[c].partes.map(p => [`${c}.${p[0]}`, 'on'])])), opacidad: '40', opacidadTab: '90' };
  const de: any = (sin: string[], mas = {}) => Object.fromEntries(Object.entries({ ...todo, ...mas }).filter(([k]) => !sin.includes(k)));
  await ent.accion('overlays', todo); assert.deepEqual([a().fuera, a().opacidad], [[], 40]); assert.deepEqual(medida(a(), 'general', false), { width: 272, height: 256 });
  await ent.accion('overlays', de(['general.vision', 'compras'], { 'tamano.general': '120' })); assert.deepEqual(a().fuera, ['general.vision']); assert.equal(a().compras, false); assert.equal(quita.at(-1), null);
  assert.deepEqual(medida(a(), 'general', false), { width: 326, height: 283 });
  await ent.accion('overlays', de(CAPAS.general.partes.map(p => 'general.' + p[0]))); assert.equal(sale(a(), 'general'), false); assert.equal(sale(a(), 'objetos'), true);
  await assert.rejects(ent.accion('overlays', { ...todo, 'tamano.carga': '999' })); await assert.rejects(ent.accion('overlays', { ...todo, opacidad: 0 }));
  await ent.accion('capaFuera', { capa: 'carga' }); assert.equal(a().carga, false); await assert.rejects(ent.accion('capaFuera', {}));
  a().overlayPos = { x: 1, y: 2 }; await ent.accion('capasDeSerie', {}); assert.deepEqual([a().fuera, a().carga, a().overlayPos, a().opacidad], [[], true, null, 85]);
});

// el juego deja de decir las botas al pasar al hueco de la misión de ADC
const O_ = objetos, PR = (id: number) => O_[id].precio;
const mision = (position = 'BOTTOM') => {
  const c = new Calzado(), b = build(222, 'BOTTOM', [AD]);
  const lee = (t: number, oro: number, ids: number[], mas: any = {}, rival: number[] = []) => {
    const yo = { riotId: 'Yo#1', rawChampionName: 'x_Jinx', team: 'ORDER', position, items: ids.map((itemID, slot) => ({ itemID, slot, count: 1 })), scores: { kills: mas.kills ?? 0, assists: 0 } };
    const el = { riotId: 'El#1', rawChampionName: 'x_Caitlyn', team: 'CHAOS', position: 'BOTTOM', items: rival.map((itemID, slot) => ({ itemID, slot, count: 1 })) };
    const j = c.mira({ activePlayer: { riotId: 'Yo#1', currentGold: oro }, allPlayers: [yo, el], gameData: { gameTime: t }, events: { Events: [] } }, O_, b.botas, position);
    return { items: j.allPlayers[0].items, suyas: j.allPlayers[1].items.at(-1)?.itemID, botas: c.puestas, compra: comprar(b, j.allPlayers[0].items, oro, t, O_) };
  };
  return { lee, b };
};
const pideBotas = (x: any, b: any) => x.compra && [x.compra.id, ...x.compra.comprar.map((y: any) => y.id), ...x.compra.pasos.map((y: any) => y.id)].some(i => i === 1001 || i === b.botas.id);
test('misión de ADC: las botas que ya llevabas siguen contando al cambiar de hueco', () => {
  const { lee, b } = mision(), bota = b.botas!.id, n = b.core[0].id;
  lee(800, 500, [1055, n, bota], {}, [1055, bota]); const x = lee(801, 802, [1055, n], {}, [1055]); // también si la misión da oro
  assert.equal(x.botas, bota); assert.ok(!pideBotas(x, b)); assert.equal(x.suyas, bota); assert.ok(!pideBotas(lee(1500, 3000, [1055, n]), b));
  // con las básicas, solo queda la mejora y sin volver a pagarlas
  const y = mision(); y.lee(700, 100, [1055, n, 1001]); const z = y.lee(701, 100, [1055, n]); assert.equal(z.botas, 1001);
  assert.equal(z.compra!.id, bota); assert.equal(z.compra!.coste, b.botas!.precio - 300); assert.ok(![...z.compra!.comprar, ...z.compra!.pasos].some(i => i.id === 1001));
});
test('misión de ADC: compradas con la misión hecha', () => {
  const { lee, b } = mision(), bota = b.botas!.id, p = b.botas!.precio, n = b.core[0].id, pieza = O_[bota].de.find((x: number) => x !== 1001)!;
  assert.ok(pideBotas(lee(800, 1500, [1055, n]), b)); const de1 = lee(801, 1500 - p + 3, [1055, n]); assert.equal(de1.botas, bota); assert.ok(!pideBotas(de1, b));
  const x = mision(); x.lee(800, 1500, [1055, n]); assert.equal(x.lee(801, 1200, [1055, n]).botas, 1001); // básicas
  assert.equal(x.lee(802, 1200 - PR(pieza), [1055, n, pieza]).botas, 1001);
  assert.equal(x.lee(803, 1200 - PR(pieza) - (p - 300 - PR(pieza)), [1055, n]).botas, bota); // y la mejora, gastando la pieza de la bolsa
  const y = mision(); y.lee(800, 3000, [1055, n]); assert.equal(y.lee(801, 3000 - p - PR(1038), [1055, n, 1038]).botas, bota); // junto a otra cosa
  const d = mision(); d.lee(800, 1500, [1055, n]); d.lee(801, 1200, [1055, n]); assert.equal(d.lee(803, 1502, [1055, n]).botas, 0); // deshecha
});
test('misión de ADC: no se inventa botas', () => {
  const { lee, b } = mision(), n = b.core[0].id, bota = b.botas!.id;
  lee(300, 2000, [1055]); assert.equal(lee(301, 2000 - PR(1038), [1055, 1038]).botas, 0); assert.equal(lee(302, 1950 - PR(1038), [1055, 1038]).botas, 0);
  const v = mision(); v.lee(500, 100, [1055, n, bota]); v.lee(700, 100, [1055, n, bota]); assert.equal(v.lee(701, 100 + Math.round(PR(bota) * .7), [1055, n]).botas, 0); // vendidas
  const u = mision(); u.lee(500, 400, [1055]); u.lee(501, 100, [1055, 1001]); assert.equal(u.lee(503, 402, [1055]).botas, 0); // deshecha
  const k = mision(); k.lee(700, 100, [1055, 1001]); k.lee(701, 100, [1055]); assert.equal(k.lee(702, 400, [1055], { kills: 1 }).botas, 1001); // el oro de una kill no las quita
  const t = mision('TOP'); t.lee(700, 100, [1055, 1001]); assert.equal(t.lee(701, 100, [1055]).botas, 0);
  assert.equal(mision().lee(1200, 100, [1055, n]).botas, bota); assert.equal(mision().lee(600, 100, [1055, n]).botas, 0); // app abierta tarde
  k.lee(5, 500, []); assert.equal(k.lee(6, 500, [1055]).botas, 0); // partida nueva
});

test('Yasuo abajo: Arco de Doran, Grebas pronto, su camino y sus parejas', () => {
  const b = build(157, 'BOTTOM', [AD, AD, AP, TIRADOR, AP]); assert.deepEqual([b.salida[0].id, b.botasEn, b.botas!.id], [1086, 0, 3006]); assert.deepEqual(b.core.map(p => p.id), [6673, 3031, 6333]);
  assert.equal(build(157, 'TOP', [AD]).salida[0].id === 1086, false); assert.equal(build(51, 'BOTTOM', [AD]).salida[0].id, 1055); // solo los tuyos y solo abajo
  const c = comprar(b, con(1086, 3006), 0, 500, objetos)!; assert.equal(c.id, 6673); assert.equal(c.pasos[0].id, 6670); assert.equal(comprar(b, con(1086), 0, 300, objetos)!.id, 3006);
  const x = (s: number) => encaje(157, s, 0, {}, String)[0].puntos; assert.ok(x(350) > x(267) && x(267) > x(117) && x(117) > x(111));
  const pl = planDeBot({ mio: 157, rival: 50, rol: 'BOTTOM', socio: 267, sop: 412, fichas: {}, nombre: String })!; assert.match(pl.cruce, /burbuja.*gancho.*Muro a la garra/); assert.equal(pl.tramos[0].que, 'cuidado');
});

test('tus ADC: salida, botas, primeras piezas y parejas al día', () => {
  for (const mio of DE_BOT) assert.equal(build(mio, 'BOTTOM', [AD]).salida[0].id, mio === 202 ? 1120 : 1086, String(mio));
  assert.deepEqual(build(804, 'BOTTOM', [AD]).core.map(p => p.id), [6672, 3085, 3031]); assert.equal(build(804, 'BOTTOM', [AD]).botas!.id, 3008); assert.equal(build(42, 'BOTTOM', [AD, AD, AD, AD, AD]).botas!.id, 3008);
  const pide = (mio: number, oro: number) => { const c = comprar(build(mio, 'BOTTOM', [AD]), con(1086), oro, 300, objetos)!; return [...c.comprar, ...c.pasos].map(x => x.id); };
  assert.equal(pide(81, 0)[0], 3070); assert.deepEqual(pide(67, 0).slice(0, 2), [1053, 1001]); assert.equal(pide(42, 0)[0], 3057);
  const x = (mio: number, s: number) => encaje(mio, s, 0, {}, String)[0].puntos;
  assert.ok(x(222, 201) > x(222, 117) && x(222, 432) < 0 && x(81, 432) > x(81, 412) && x(81, 350) < 0 && x(804, 201) > x(804, 235) && x(42, 37) > x(42, 350) && x(145, 53) > x(145, 117));
});

test('los cuatro ADC nuevos: build, botas, runas, habilidades y parejas', () => {
  const core = (m: number) => build(m, 'BOTTOM', [AD]).core.map(p => p.id);
  assert.deepEqual([523, 202, 498, 110].map(core), [[6676, 3031, 3036], [6697, 3046, 3031], [3032, 6675, 3031], [3032, 2501, 3085]]);
  assert.deepEqual([523, 202, 498, 110].map(m => build(m, 'BOTTOM', [AD]).botas!.id), [3006, 3009, 3006, 3006]);
  assert.ok(!build(110, 'BOTTOM', [AD]).variables.some(v => [3124, 3153].includes(v.id))); // no mezcla la build de golpes con la de críticos
  const h = (m: number) => habilidadesDe(m, 'BOTTOM', []); assert.equal(h(523), null); assert.equal(h(498)!.orden.slice(0, 6), 'QEWEER'); assert.equal(h(110)!.empieza, 'EWQ');
  const x = (mio: number, s: number) => encaje(mio, s, 0, {}, String)[0].puntos;
  assert.ok(x(202, 143) > 0 && x(202, 350) <= -5 && x(498, 412) > x(498, 432) && x(110, 497) > x(110, 143) && x(523, 902) > x(523, 235));
});

test('compra: si lo que toca no llega, se adelanta lo que sí', () => {
  const b = build(804, 'BOTTOM', [AD], { variante: 'yuntal' }), c = (oro: number) => comprar(b, con(1086), oro, 300, objetos)!;
  assert.deepEqual(c(900).comprar.map(x => x.id)[0], 1001); assert.equal(c(900).pasos[0].id, 1038); assert.ok(c(900).comprar.reduce((s, x) => s + x.precio, 0) <= 900); // botas mientras no llega el Espadón
  assert.equal(c(1300).comprar[0].id, 1038); assert.equal(c(200).comprar.length, 0);
});

test('cifras: salen de una sola tabla y cuadran entre sí', () => {
  for (const [a, l] of Object.entries(CRUZ)) for (const [b, w] of Object.entries(l)) { assert.ok(w > 35 && w < 65 && a !== b); if (CRUZ[+b]?.[+a] != null && POOL.includes(+a) === POOL.includes(+b)) assert.ok(Math.abs(w + CRUZ[+b][+a] - 100) <= .5, `${a} y ${b}`); }
  assert.ok(cruceDe(81, 145)! > duelo(81, 145)!); assert.equal(cruceDe(1, 2), null); // Ezreal gana poco siempre: el cruce no tiene la culpa
  assert.equal(build(777, 'TOP', [AD]).salida[0].id, 1086); assert.equal(build(777, 'TOP', [], { rival: 17, rivales: [17], fichas: { 777: AD, 17: AP } }).salida[0].id, 1054); // contra uno a distancia, escudo
  assert.ok(encaje(81, 350, 0, {}, String)[0].puntos <= -4 && encaje(157, 0, 12, {}, String)[0].puntos === -4);
});

test('cambios: quitas uno, pones otro y aguanta aunque se recalcule', () => {
  assert.deepEqual(cambiar([], 1, 2), [{ de: 1, a: 2 }]); assert.deepEqual(cambiar([{ de: 1, a: 2 }], 2, 3), [{ de: 1, a: 3 }]); assert.deepEqual(cambiar([{ de: 1, a: 2 }], 2, 1), []);
  const b = build(222, 'BOTTOM', [AD]), copia = JSON.stringify(b), v = b.variables.find(x => x.otras.length)!, o = v.otras[0], ids = (x: any) => [...x.core, ...x.variables].map((p: any) => p.id);
  const c = aplicar(b, [{ de: v.id, a: o.id }], objetos); assert.equal(JSON.stringify(b), copia); assert.equal(ids(c).indexOf(o.id), ids(b).indexOf(v.id)); assert.ok(c.cambiada && !ids(c).includes(v.id));
  assert.equal(c.variables.find(x => x.id === o.id)!.otras[0].id, v.id); assert.match(c.variables.find(x => x.id === o.id)!.motivo, /Lo has puesto tú/); // y puedes volver
  // core y botas también
  const d = aplicar(b, [{ de: 2523, a: 3032 }, { de: 3006, a: 3047 }], objetos); assert.equal(d.core[0].id, 3032); assert.equal(d.core[0].antes!.id, 2523); assert.equal(d.botas!.id, 3047);
  assert.equal(comprar(d, con(1086, 1001), 0, 500, objetos)!.id, 3032); assert.equal(comprar(d, con(1086, 3032), 0, 900, objetos)!.id, 3047); // la tienda va detrás
  assert.ok(conjuntos({ itemSets: [] }, d, 'x').itemSets[0].blocks[1].items.some((i: any) => i.id === '3032'));
  // con una pieza cara de otro objeto en la bolsa, lo que has puesto tú sigue siendo lo primero
  const m = build(164, 'TOP', [AD]), n = aplicar(m, [{ de: 3078, a: 3161 }], objetos); assert.ok(m.variables.concat(m.core as any).some(p => p.id === 6333)); assert.equal(comprar(n, con(1055, 3133), 500, 600, objetos)!.id, 3161);
  // si el que quitabas ya no sale, lo tuyo entra igual, una sola vez y sin pisar el core
  const e = aplicar(b, [{ de: 9999, a: 3139 }], objetos); assert.equal(ids(e).filter((i: number) => i === 3139).length, 1); assert.equal(ids(e).length, ids(b).length); assert.deepEqual(e.core.map(p => p.id), b.core.map(p => p.id));
  assert.equal(aplicar(b, [], objetos), b); assert.equal(aplicar(b, [{ de: v.id, a: 123456 }], objetos), b); // lo que ya no exista se ignora
});
test('cambios: qué cabe en cada hueco', () => {
  const b = build(222, 'BOTTOM', [AD]), v = b.variables.find(x => x.otras.length)!;
  assert.match(pega(b, objetos, v.id, 3047), /botas/i); assert.match(pega(b, objetos, 3006, 3031), /botas/); assert.match(pega(b, objetos, v.id, 3031), /Ya está/); assert.match(pega(b, objetos, 9999, 3139), /ya no está/); assert.equal(pega(b, objetos, 3006, 3047), '');
  const dom = b.variables.find(x => [3036, 3033].includes(x.id))!, otro = b.variables.find(x => x !== dom)!; assert.match(pega(b, objetos, otro.id, 6694), /No cabe con/); assert.equal(pega(b, objetos, dom.id, 6694), '');
  assert.match(pega(build(39, 'TOP', [AD]), objetos, 3153, 3085), /distancia/); assert.equal(pega(build(67, 'BOTTOM', [AD]), objetos, 3153, 3085) === '' || build(67, 'BOTTOM', [AD]).variables.some(p => p.id === 3085), true);
  const l = opcionesDe(b, objetos, otro.id); assert.ok(l[0].sugerido && l.filter(o => o.sugerido).length >= 3 && l.length > 40); assert.equal(new Set(l.map(o => o.nombre)).size, l.length); assert.ok(l.every(o => !o.sugerido || !o.no)); assert.ok(l.some(o => o.id === 3042 || o.id === 3004));
  const z = opcionesDe(b, objetos, 3006); assert.ok(z.length >= 5 && z.every(o => objetos[o.id].de.includes(1001)) && !z.some(o => o.id === 3006)); assert.deepEqual(opcionesDe(b, objetos, 1), []);
});

const NOMBRES_X = (c: number) => `N${c}`;
const mesaViva = (mio: number, f: any[], extra: any = {}) => ({ mio, rol: 'TOP' as const, rival: 9001, rivales: f.map((_, i) => 9001 + i), aliados: [], fichas: { [mio]: AD, ...Object.fromEntries(f.map((x, i) => [9001 + i, x])) }, objetos, partidas: [], nombre: NOMBRES_X, ...extra });
const van = (x: any, cambia: Record<number, any> = {}) => Object.fromEntries(x.rivales.map((c: number) => [c, { fuerza: 1, armadura: 0, magica: 0, k: 1, d: 1, ...cambia[c] }]));
test('build viva: se calla si va normal y propone lo que pide la partida', () => {
  const x = mesaViva(39, [AD, AD, AP, TIRADOR, ficha('kMagic', ['tank', 'support'], 3, 3)]), b = armar(x)!, primero = b.core[0].id;
  assert.equal(aconsejar(b, x, van(x), [primero]), null);
  const mago = van(x, { 9003: { fuerza: 2, k: 7, d: 0 }, 9004: { fuerza: .6 }, 9001: { fuerza: .8 } }), c = aconsejar(b, x, mago, [primero])!;
  assert.match(c.porque, /N9003 va 7\/0 y pega mágico/); assert.ok([...b.core, ...b.variables, b.botas!].some(p => p.id === c.de.id)); assert.ok(![...b.core, ...b.variables].some(p => p.id === c.a.id));
  // ni lo que ya llevas o has empezado, ni lo que has puesto tú, ni lo que has dicho que no
  assert.notEqual(aconsejar(b, x, mago, [primero, c.de.id])?.de.id, c.de.id); assert.notEqual(aconsejar(b, x, mago, [primero], [c.a.id])?.a.id, c.a.id);
  const tuyo = aplicar(b, [{ de: c.de.id, a: 3074 }], objetos); assert.notEqual(aconsejar(tuyo, x, mago, [primero])?.de.id, 3074);
  // aceptado, ya no lo repite
  const otra = aplicar(b, [{ de: c.de.id, a: c.a.id }], objetos), d = aconsejar(otra, x, mago, [primero]); assert.ok(!d || d.a.id !== c.a.id);
  assert.match(aconsejar(b, x, van(x, { 9001: { armadura: 3500 }, 9005: { armadura: 4000 }, 9002: { armadura: 2500 } }), [primero])!.porque, /N9005 ya lleva 4\.000 de oro en armadura/);
});
test('build viva: lee el marcador, espera a tener datos y no va a saltos', () => {
  const champs = { 122: { alias: 'Darius' }, 64: { alias: 'LeeSin' }, 134: { alias: 'Syndra' }, 51: { alias: 'Caitlyn' }, 111: { alias: 'Nautilus' }, 266: { alias: 'Aatrox' } }, v = verRivales(vivoLleno(), champs, objetos)!;
  assert.equal(Object.keys(v).length, 5); assert.equal(v[134].fuerza, 2); assert.ok(v[51].fuerza < 1); assert.ok(v[111].armadura > 0 && !v[134].magica);
  const pronto = vivoLleno(); pronto.gameData.gameTime = 300; assert.equal(verRivales(pronto, champs, objetos), null); assert.equal(verRivales(vivoDemo(), champs, objetos), null);
  const q = new Consejero(), c = { de: { id: 1, nombre: 'a' }, a: { id: 2, nombre: 'b' }, porque: 'x' };
  assert.equal(q.mira(c, 500), false); assert.equal(q.mira(c, 510), false); assert.equal(q.consejo, null); assert.equal(q.mira(c, 520), true); assert.equal(q.consejo, c);
  assert.equal(q.mira(null, 530), false); assert.equal(q.mira(c, 540), false); assert.equal(q.mira(null, 550), false); assert.ok(q.consejo); assert.equal(q.mira(null, 570), true); assert.equal(q.consejo, null);
});
test('build viva: lo que te compras por tu cuenta entra en la build', () => {
  const b = build(39, 'TOP', [AD]), l = [...b.core, ...b.variables], ultimo = l.at(-1)!.id;
  assert.deepEqual(seguir(b, [b.core[0].id, 3074], objetos), { de: ultimo, a: 3074 }); assert.equal(seguir(b, [b.core[0].id, 3057, 1055, 3047], objetos), null); assert.equal(seguir(b, l.map(p => p.id).concat(3074), objetos), null);
  const j = build(222, 'BOTTOM', [AD]); assert.deepEqual(seguir(j, [6694], objetos), { de: 3036, a: 6694 }); // el que choca con él
  assert.equal(seguir(aplicar(j, [{ de: 3036, a: 6694 }], objetos), [6694], objetos), null);
});
test('build viva: en la partida sale en el overlay, se acepta y no se repite', async () => {
  let t = 0; const compras: any[] = [];
  const f = fuenteDemo(Date.now(), 'InProgress'), almacen = new Almacen(null), ent = new Entrenador({ almacen, demo: true, buscar: () => f, vivo: async () => vivoLleno(t), cambia() {}, overlay() {}, compras: (c: any) => compras.push(c), rep: {} as any, carpetas: () => [], avisar() {} } as any);
  await ent.paso(); for (; t < 60; t += 5) await ent.pasoVivo();
  const c = ent.estado().consejo!; assert.ok(c, 'hay consejo'); assert.match(c.porque, /Syndra va 7\/0/); assert.deepEqual(compras.at(-1).consejo, c);
  await ent.accion('aceptaConsejo', {}); const b = ent.estado().build!; assert.ok([...b.core, ...b.variables, b.botas!].some(p => p.id === c.a.id)); assert.notEqual(ent.estado().consejo?.a.id, c.a.id);
  for (const hasta = t + 60; t < hasta; t += 5) await ent.pasoVivo(); assert.notEqual(ent.estado().consejo?.a.id, c.a.id);
  await ent.accion('recomendada', {}); for (const hasta = t + 60; t < hasta; t += 5) await ent.pasoVivo(); const d = ent.estado().consejo!; await ent.accion('descartaConsejo', {}); for (const hasta = t + 60; t < hasta; t += 5) await ent.pasoVivo(); assert.notEqual(ent.estado().consejo?.a.id, d.a.id);
  const aj = almacen.datos.ajustes; assert.deepEqual(medida(aj, 'objetos', false, true), medida(aj, 'objetos', false)); assert.deepEqual(medida({ ...aj, fuera: ['objetos.luego'] }, 'objetos', false, true), medida(aj, 'objetos', false));
});
test('costumbres: lo que cambias siempre deja de salir, salvo que te vaya peor', () => {
  const b = build(39, 'TOP', [AD]), quita = b.core[1].id, pone = 3074, ch = (n: number, de = quita, a = pone, extra = {}) => Array.from({ length: n }, (_, i) => hecha(i, i, b, [{ de, a, ...extra }])), sin = (n: number) => Array.from({ length: n }, (_, i) => hecha(100 + i, 100 + i, b, []));
  const mira = (h: any[], partidas: any[] = []) => costumbres(h, partidas, 'yo', 39, 'TOP', objetos);
  assert.equal(mira(ch(2)).length, 0); assert.equal(mira([...ch(3), ...sin(3)]).length, 0); assert.equal(mira([...ch(4), ...sin(1)])[0].a, pone); assert.equal(mira(ch(4, quita, pone, { consejo: true })).length, 0); // los que propuso la app no cuentan
  const c = mira(ch(4)), n = build(39, 'TOP', [AD], { costumbres: c }), ids = [...n.core, ...n.variables].map(p => p.id);
  assert.ok(ids.includes(pone) && !ids.includes(quita)); assert.match(n.aprendido![0], /lo has cambiado 4 de las últimas 4/); assert.equal([...n.core, ...n.variables].find(p => p.id === pone)!.motivo, 'Lo pones tú casi siempre');
  const p = (gana: boolean, id: number) => ({ puuid: 'yo', campeon: 39, rol: 'TOP', gana, builds: [[39, 'TOP', gana, [id]]] }) as any, mal = [...Array(5)].map(() => p(false, pone)).concat([...Array(5)].map(() => p(true, quita)));
  const m = mira(ch(4), mal); assert.ok(m[0].mala); assert.match(enPalabras(m[0], id => objetos[id].nombre), /ganas menos.*0-5.*5-0/); assert.ok([...build(39, 'TOP', [AD], { costumbres: m }).core].some(q => q.id === quita));
  // lo recuperas tú: deja de ser costumbre. Y con unas botas también vale
  assert.equal(mira([...ch(3), ...Array.from({ length: 3 }, (_, i) => hecha(50 + i, 50 + i, n, [{ de: pone, a: quita }]))]).filter(q => q.de === quita).length, 0);
  assert.equal(build(222, 'BOTTOM', [AD], { costumbres: costumbres(Array.from({ length: 3 }, (_, i) => hecha(i, i, build(222, 'BOTTOM', [AD]), [{ de: 3006, a: 3047 }])), [], 'yo', 222, 'BOTTOM', objetos) }).botas!.id, 3047);
});
test('tier list: ganar cuenta más que salir, los rarísimos no entran, y con el rival a la vista no se cuenta dos veces', () => {
  for (const r of ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'] as const) assert.ok(Object.keys(META[r]).length >= 20, r);
  for (const c of [39, 164, 777, 10, 36, 82]) assert.ok(tierDe('TOP', c), String(c)); for (const c of [67, 145, 222, 81, 804, 157, 42, 523, 202, 498, 110]) assert.ok(tierDe('BOTTOM', c), String(c));
  const rol = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [i + 1, [54 - i * .25, 3]])) as any; rol[31] = [60, .1]; rol[32] = [53.9, 12];
  const x = { TOP: rol, JUNGLE: rol, MIDDLE: rol, BOTTOM: rol, UTILITY: rol };
  assert.equal(ponMeta({ ...x, TOP: { 1: [50, 5] } }), false); assert.equal(ponMeta({ ...x, TOP: { ...rol, 2: [900, 5] } }), false); assert.equal(ponMeta(null), false);
  try {
    assert.equal(ponMeta(x), true); assert.equal(tierDe('TOP', 31), null);
    assert.deepEqual([tierDe('TOP', 32)!.puesto, tierDe('TOP', 32)!.letra, tierDe('TOP', 1)!.puesto, tierDe('TOP', 30)!.letra, tierDe('TOP', 30)!.de], [1, 'S+', 2, 'D', 31]);
    const y = { ...rol, 82: [58, 9], 36: [42, 1] }; ponMeta({ ...x, TOP: y });
    const l = recomendar(mesa()); assert.equal(de(l, 82, 'tier'), 4); assert.equal(de(l, 36, 'tier'), -4); assert.equal(l.find(q => q.campeon === 82)!.tier!.letra, 'S+'); assert.equal(l.find(q => q.campeon === 39)!.tier, undefined);
    const con = recomendar(mesa({ rivales: [riv(24)] }, { rival: 24 })); assert.equal(de(con, 82, 'tier'), 0); assert.equal(con.find(q => q.campeon === 82)!.tier!.puesto, 1);
  } finally { ponMeta(META); }
});
test('cifras del parche: entran las buenas, las raras no, y en uno nuevo lo más llevado', () => {
  const uno = (m: number) => ({ cruz: { 24: 40 }, topes: [45, 55], media: 51, ...(m === 222 ? { contra: { 9: -4 }, topesContra: [-1, 1], con: { 201: 5 }, topesCon: [-1, 1] } : {}), moda: { 3074: 40, 3047: 50 } }), ids = Object.keys(CRUZ).map(Number);
  const j = (parche: string, fecha: string, x: any = {}) => ({ v: 1, parche, fecha, campeones: Object.fromEntries(ids.map(m => [m, { ...uno(m), ...x }])) });
  assert.throws(() => ponCifras({ v: 2 })); assert.throws(() => ponCifras(j('26.24', '2026-12-24', { cruz: { 24: 400 } }))); assert.throws(() => ponCifras(null)); assert.equal(ponCifras(j('26.23', '2026-12-30')), false);
  const antes = build(39, 'TOP', [AD]); assert.equal(ponCifras(j('26.24', '2026-12-24')), true); assert.equal(ponCifras(j('26.24', '2026-12-24')), false); assert.equal(CRUZ[39][24], 40); assert.ok(Object.values(CRUZ[39]).every(v => v === 40 || v >= 45 && v <= 55)); assert.equal(conSop(222, 201), 5); assert.ok(Math.abs(conSop(222, 350)!) <= 1);
  assert.deepEqual(modaDe(39), {}); assert.deepEqual(build(39, 'TOP', [AD]), antes); // mismo parche: la build no se toca
  assert.equal(ponCifras(j('27.1', '2027-01-10')), true); assert.equal(cifras.parche, '27.1'); const n = build(39, 'TOP', [AD]), h = [...n.core, ...n.variables].find(p => p.id === 3074)!; assert.equal(h.motivo, 'De lo más llevado en el 27.1'); assert.ok(![...n.core, ...n.variables].some(p => p.id === 3047));
});

const clienteFalso = (fase: string, sesion: any = {}, mas: Record<string, any> = {}) => {
  const hecho: [string, string, any?][] = [], x = { fase, sesion };
  const f: any = { get: async (r: string) => { if (r.endsWith('gameflow-phase')) return x.fase; if (r in mas) return mas[r]; if (r === '/lol-champ-select/v1/session') return x.sesion; throw Error(r); },
    post: async (r: string, c: any) => { hecho.push(['POST', r, c]); if (r.endsWith('/v2/lobby')) x.fase = 'Lobby'; }, put: async (r: string, c: any) => { hecho.push(['PUT', r, c]); }, patch: async (r: string, c: any) => { hecho.push(['PATCH', r, c]); }, borra: async (r: string) => { hecho.push(['DELETE', r]); } };
  return { f, hecho, x };
};
const sele = (o: any = {}) => ({ localPlayerCellId: 0, timer: { phase: 'BAN_PICK', adjustedTimeLeftInPhase: 20_000, internalNowInEpochMs: 1_000_000 }, myTeam: [{ cellId: 0, championId: 0, championPickIntent: 39 }, { cellId: 1, championId: 64 }], theirTeam: [{ championId: 122 }], bans: { myTeamBans: [24], theirTeamBans: [] },
  actions: [[{ id: 1, type: 'ban', actorCellId: 0, championId: 0, completed: false, isInProgress: true }, { id: 9, type: 'ban', actorCellId: 1, championId: 0, completed: false, isInProgress: true }], [{ id: 2, type: 'pick', actorCellId: 0, championId: 0, completed: false, isInProgress: false }]], ...o });
test('mando: sabe qué toca en cada momento', async () => {
  const mira = (fase: string, s?: any, mas?: any) => leerMando(clienteFalso(fase, s, mas).f, fase, s, 1_000_000);
  assert.deepEqual(await mira('ChampSelect', sele()), { que: 'banear', accion: 1, fuera: [24, 122, 64], marcado: 0, fin: 1_020_000 });
  const s = sele(); s.actions[0][0].completed = true; assert.deepEqual(await mira('ChampSelect', s), { que: 'marcar', accion: 2, fuera: [24, 122, 64], marcado: 39 }); // aún no te toca
  s.actions[1][0].isInProgress = true; assert.equal((await mira('ChampSelect', s)).que, 'elegir'); s.actions[1][0].completed = true; assert.equal((await mira('ChampSelect', s)).que, 'listo');
  assert.equal((await mira('ChampSelect', sele({ timer: { phase: 'PLANNING' } }))).que, 'marcar'); assert.equal((await mira('ChampSelect', {})).que, 'listo'); // ARAM y compañía
  assert.deepEqual(await mira('ReadyCheck', null, { '/lol-matchmaking/v1/ready-check': { playerResponse: 'Accepted' } }), { que: 'aceptar', respuesta: 'si' });
  const sala = { gameConfig: { queueId: 420, showPositionSelector: true }, members: [1, 2], canStartActivity: true, localMember: { isLeader: false, allowedStartActivity: false, firstPositionPreference: 'TOP', secondPositionPreference: 'BOTTOM' } };
  const l = await mira('Lobby', null, { '/lol-lobby/v2/lobby': sala, '/lol-lobby/v2/lobby/matchmaking/search-state': { errors: [{ penaltyTimeRemaining: 300 }] } }); assert.equal(l.puede, false); assert.equal(l.pena, 300); assert.deepEqual(l.puestos, ['TOP', 'BOTTOM']);
  assert.equal((await mira('None')).que, 'nada'); assert.equal((await mira('InProgress')).que, 'jugando'); assert.equal((await mira('EndOfGame')).que, 'fin');
  assert.deepEqual(await colasAbiertas(clienteFalso('None', null, { '/lol-game-queues/v1/queues': [{ id: 420, queueAvailability: 'Available' }, { id: 440, queueAvailability: 'PlatformDisabled' }] }).f), [420]);
});
test('mando: banea y bloquea solo en tu turno, y vuelve a mirar antes', async () => {
  const a = clienteFalso('ChampSelect', sele()); await mandar(a.f, 'marcar', { accion: 1, campeon: 54 }); assert.deepEqual(a.hecho, [['PATCH', '/lol-champ-select/v1/session/actions/1', { championId: 54 }]]); // marcar no bloquea
  // de una vez, en dos pasos si el cliente dice que vale sin hacerlo, y si no hay manera lo cuenta
  const pega = async (cae: (h: any[]) => boolean) => { const c = clienteFalso('ChampSelect', sele()), a = c.x.sesion.actions[0][0]; for (const m of ['patch', 'post']) { const o = c.f[m]; c.f[m] = async (r: string, x: any) => { await o(r, x); if (x.championId) a.championId = x.championId; if (cae([r, x])) a.completed = true; }; } const e = await mandar(c.f, 'fijar', { accion: 1, campeon: 54 }).then(() => '', (e: any) => e.message); return [e, c.hecho.map(h => h[0]).join()]; };
  assert.deepEqual(await Promise.all([pega(([, x]) => x.completed), pega(([r]) => r.endsWith('/complete')), pega(() => false)]), [['', 'PATCH'], ['', 'PATCH,PATCH,POST'], ['El cliente no ha hecho el baneo. Hazlo allí.', 'PATCH,PATCH,POST']]);
  const no = async (s: any, x: any, r: RegExp, mas = {}) => { const c = clienteFalso('ChampSelect', s, mas); await assert.rejects(mandar(c.f, 'fijar', x), r); assert.equal(c.hecho.length, 0); };
  await no(sele(), { accion: 2, campeon: 39 }, /Ya no te toca/); await no(sele(), { accion: 1, campeon: 0 }, /Elige antes/); await no(sele(), { accion: 1, campeon: 24 }, /no está libre/); await no(sele(), { accion: 1, campeon: 122 }, /no está libre/);
  const p = sele(); p.actions[0][0].completed = true; await no(p, { accion: 2, campeon: 39 }, /Ya no te toca/); // fuera de turno solo se puede enseñar
  const c = clienteFalso('None'); await mandar(c.f, 'crear', { cola: 420, a: 'TOP', b: 'BOTTOM' }); assert.deepEqual(c.hecho, [['POST', '/lol-lobby/v2/lobby', { queueId: 420 }], ['PUT', '/lol-lobby/v2/lobby/members/localMember/position-preferences', { firstPreference: 'TOP', secondPreference: 'BOTTOM' }]]);
  await mandar(c.f, 'buscar', {}); assert.equal(c.hecho.at(-1)![1], '/lol-lobby/v2/lobby/matchmaking/search'); await assert.rejects(mandar(c.f, 'aceptar', {}), /ya no está en eso/); await assert.rejects(mandar(c.f, 'crear', { cola: 450, a: 'TOP', b: 'BOTTOM' }), /no la llevo/); await assert.rejects(mandar(c.f, 'puestos', { a: 'TOP', b: 'TOP' }), /distintos/);
});
test('mando: se pone delante una vez por turno y nunca hace nada solo', async () => {
  const frente: string[] = [], c = clienteFalso('ReadyCheck', sele()), g = fuenteDemo(), base = g.get.bind(g); let resp = 'None';
  const f: any = { ...c.f, get: async (r: string) => r === '/lol-matchmaking/v1/ready-check' ? { playerResponse: resp } : r.endsWith('gameflow-phase') || r === '/lol-champ-select/v1/session' ? c.f.get(r) : base(r) };
  const almacen = new Almacen(null), ent = new Entrenador({ almacen, demo: true, buscar: () => f, vivo: async () => null, cambia() {}, alFrente: (q: string) => frente.push(q), overlay() {}, compras() {}, rep: {} as any, carpetas: () => [], avisar() {} } as any);
  await ent.paso(); await ent.paso(); assert.deepEqual(frente, ['aceptar']); resp = 'Accepted'; await ent.paso(); assert.deepEqual(frente, ['aceptar']);
  c.x.fase = 'ChampSelect'; await ent.paso(); await ent.paso(); assert.deepEqual(frente, ['aceptar', 'banear']); c.x.sesion.actions[0][0].completed = true; await ent.paso(); assert.equal(frente.length, 2); c.x.sesion.actions[1][0].isInProgress = true; await ent.paso(); assert.deepEqual(frente, ['aceptar', 'banear', 'elegir']);
  assert.equal(c.hecho.filter(h => /actions|ready-check|search/.test(h[1])).length, 0); // mirar no toca nada
  almacen.datos.ajustes.delante = false; c.x.fase = 'ReadyCheck'; resp = 'None'; await ent.paso(); assert.equal(frente.length, 3);
});

test('vídeo: recorta un trozo y se puede volver a recortar', () => {
  const c = mkdtempSync(join(tmpdir(), 'elo-')), f = join(c, 'a.mp4'), g = join(c, 'b.mp4'), h = join(c, 'c.mp4');
  copyFileSync(FRAGMENTADO, f); const dur = cerrarMp4(f), antes = readFileSync(f), x = recortarMp4(f, g, 2.5, 4);
  assert.deepEqual(readFileSync(f), antes); assert.equal(cajasDe(g), 'ftyp mdat moov'); assert.ok(x.de <= 2.5 && x.de >= 0); assert.ok(Math.abs(x.de + x.dur - 4) < .2, JSON.stringify(x));
  const todo = recortarMp4(f, h, 0, 99); assert.ok(Math.abs(todo.dur - dur) < .05); assert.ok(readFileSync(g).length < readFileSync(h).length);
  const y = recortarMp4(h, g, 0, 1); assert.ok(y.de === 0 && y.dur > .8 && y.dur < 1.2); assert.throws(() => recortarMp4(f, h, 50, 60).dur || assert.fail());
});
test('vídeo: al llenarse se quedan tus muertes, y si no hay, se borra', () => {
  const carpeta = mkdtempSync(join(tmpdir(), 'elo-')), almacen = new Almacen(null), d = almacen.datos, G = 1024 ** 3;
  copyFileSync(FRAGMENTADO, join(carpeta, 'x.mp4')); const dur = cerrarMp4(join(carpeta, 'x.mp4'));
  for (const [i, k] of ['1', '2', '3', '4'].entries()) { copyFileSync(join(carpeta, 'x.mp4'), join(carpeta, `${k}.mp4`)); d.videos[k] = { fecha: i, clips: [{ archivo: `${k}.mp4`, de: 100, dur, tam: 20 * G }], ...(k === '3' ? { fijo: true } : {}) }; }
  d.partidas = [p({ id: 1, muertes: [{ t: 103, solo: true }, { t: 900, solo: false }] }), p({ id: 2 }), p({ id: 4, muertes: [{ t: 103, solo: true }] })]; d.ajustes.gigas = 45;
  const g = new Grabador({ carpeta, almacen, camara: {} as any, cambia() {}, avisar() {} }); g.limpiar();
  assert.deepEqual(Object.keys(d.videos), ['1', '3', '4']); assert.ok(d.videos['1'].recortado && d.videos['1'].clips.length === 1); assert.ok(d.videos['1'].clips[0].de >= 100 && d.videos['1'].clips[0].tam < G); assert.ok(!d.videos['4'].recortado);
  assert.deepEqual(readdirSync(carpeta).filter(a => /^[12]/.test(a)), [d.videos['1'].clips[0].archivo]); assert.equal(g.recortar('1'), false);
  assert.match(g.clip('3', 102), /3-minuto-1-42\.mp4$/); assert.throws(() => g.clip('3', 500), /no está en el vídeo/);
});
test('ficha del rival: quién es, qué juega y nada si está oculto', async () => {
  const s = (yo: string, l: any[]) => ({ gameData: { teamOne: [{ puuid: 'otro', selectedPosition: 'JUNGLE' }, { puuid: 'yo', selectedPosition: yo }], teamTwo: l } }), dos = [{ puuid: 'a1', championId: 122, selectedPosition: 'TOP' }, { puuid: 'b2', championId: 51, selectedPosition: 'BOTTOM' }];
  assert.equal(elRival(s('TOP', dos), 'yo', 0)!.puuid, 'a1'); assert.equal(elRival(s('TOP', dos), 'yo', 51)!.puuid, 'b2'); assert.equal(elRival(s('', dos), 'yo', 0), null); assert.equal(elRival(s('TOP', dos), 'nadie', 122), null); assert.equal(elRival(null, 'yo', 1), null);
  const j = (i: number, campeon: number, gana: boolean, rol: any = 'TOP') => ({ id: i, pid: 1, campeon, gana, rol, fecha: -i }), r = (o: any) => resumirRival({ campeon: 122, rol: 'TOP', rango: '', juegos: [], pronto: [], nombre: c => 'C' + c, ...o }).frases.join(' ');
  assert.equal(r({ juegos: Array.from({ length: 10 }, (_, i) => j(i, i < 6 ? 122 : 1, i > 2)) }), 'C122 en 6 de sus últimas 10, y gana el 50%. Viene de 3 derrotas seguidas.');
  assert.match(r({ juegos: Array.from({ length: 10 }, (_, i) => j(i, 1, i % 2 === 0, 'JUNGLE')) }), /No ha jugado C122 en sus últimas 10\. Casi nunca juega top\./);
  assert.equal(r({ pronto: [[3, 4], [2, 5], [12]] }), 'Muere pronto: 1,7 veces antes del 14, sobre todo antes del 6.'); assert.equal(r({ pronto: [[], [3], []] }), 'Casi no muere en línea.'); assert.equal(r({}), '');
  const pide: string[] = [], con = (quien: any) => mirarRival({ get: async (x: string) => { pide.push(x); if (x.includes('/summoners/')) return quien; throw Error('no'); } } as any, s('TOP', dos), 'yo', 122, 'TOP', String);
  assert.equal((await con({ privacy: 'PRIVATE' }))!.oculto, true); assert.equal(pide.length, 1); assert.equal((await con({}))!.oculto, true); await assert.rejects(con({ privacy: 'PUBLIC' }));
  assert.equal((await mirarRival({ get: async () => assert.fail() } as any, s('TOP', [{ championId: 122, puuid: '00000000-0000-0000-0000-000000000000' }]), 'yo', 122, 'TOP', String))!.oculto, true);
});
test('ficha del rival: sale en la carga y al acabar no queda nada', async () => {
  let fase = 'ChampSelect'; const g = fuenteDemo(Date.now()), cartas: any[] = [], f = { ...g, get: async (r: string) => r.endsWith('gameflow-phase') ? fase : g.get(r) };
  const { ent, almacen } = montar(f as any, { demo: true, carga: (a: any) => cartas.push(a) });
  await ent.paso(); await esperar(() => !ent.estado().sincronizando); fase = 'InProgress'; await ent.paso(); await esperar(() => !!ent.estado().ficha);
  const x = ent.estado().ficha!; assert.equal(x.campeon, 122); assert.equal(x.rango, 'Esmeralda II'); assert.match(x.frases[0], /^Darius en 24 de sus últimas 40, y gana el/); assert.equal(cartas.at(-1).rival.rango, 'Esmeralda II');
  fase = 'EndOfGame'; await ent.paso(); assert.equal(ent.estado().ficha, null); assert.ok(!JSON.stringify(almacen.datos).includes('rival-demo'));
});
test('tu elo: las métricas del rival y la comparación', async () => {
  const x = (await leer(5000))!; assert.ok(x.suyo!.csMin! > 3); assert.equal(x.suyo!.oro15, -x.metricas.oro15!); assert.ok(x.suyo!.muertesLinea != null);
  const m = (o: any) => ({ ...p({}).metricas, ...o }), l = Array.from({ length: 6 }, (_, i) => p({ id: i, gana: i % 2 === 0, metricas: m({ csMin: 6, muertes: 4 }), suyo: m({ csMin: i % 2 ? 8 : 7, muertes: 6 }) })), c = contraMiElo(l)!;
  assert.equal(c.n, 6); assert.deepEqual([c.filas[0].metrica, c.filas[0].ellos, c.filas[0].gana], ['csMin', 7.5, 8]); assert.equal(c.filas.at(-1)!.metrica, 'muertes'); assert.ok(!c.filas.some(f => f.metrica === 'oro15'));
  assert.equal(contraMiElo(l.slice(0, 4)), null); const n = metasDeElo(l, METAS.TOP)!; assert.equal(n.csMin, 8); assert.equal(n.oro15, METAS.TOP.oro15); assert.equal(metasDeElo(l.map(q => ({ ...q, gana: true })), METAS.TOP), null);
});
test('voz: cada cosa una vez y nada de lo que ya había pasado', () => {
  const v = (tiempo: number, o: any = {}): any => ({ tiempo, cs: 0, difCs: 0, oro: 0, oroAlto: false, visionParada: null, objetivos: [{ nombre: 'Dragón', en: 300 - tiempo }], ...o }), todo = Object.keys(AVISOS), n = { recuerda: '' };
  const z = new Voz(), r = { recuerda: 'No empujes.' }; assert.equal(z.mira(v(10), r, todo), 'Recuerda: No empujes.'); assert.equal(z.mira(v(20), r, todo), null); assert.equal(z.mira(v(239), n, todo), null);
  assert.equal(z.mira(v(240), n, todo), 'Dragón en un minuto.'); assert.equal(z.mira(v(241), n, todo), null); assert.equal(z.mira(v(250, { oro: 1380, oroAlto: true }), n, todo), 'Tienes 1300 de oro.');
  assert.equal(z.mira(v(256), n, todo), null); assert.equal(z.mira(v(260, { oro: 1400, oroAlto: true }), n, todo), null); z.mira(v(299), n, ['sale']); assert.equal(z.mira(v(300, { objetivos: [{ nombre: 'Dragón', en: 0 }] }), n, ['sale']), 'Ya está el dragón.');
  assert.equal(z.mira(v(400, { visionParada: 3 }), n, todo), 'Llevas 3 minutos sin poner visión.');
  const y = new Voz(); assert.equal(y.mira(v(270, { oroAlto: true, visionParada: 4 }), n, todo), null); assert.equal(y.mira(v(271, { oroAlto: true, visionParada: 4 }), n, todo), null);
  const w = new Voz(); w.mira(v(230), n, ['oro']); assert.equal(w.mira(v(241), n, ['oro']), null); assert.equal(w.mira(v(3), { recuerda: 'Otra' }, todo), 'Recuerda: Otra.');
});
test('voz: plan, compra, cambio, cuentas, muerte y sucesos, por turnos', () => {
  const v = (tiempo: number, o: any = {}): any => ({ tiempo, cs: 71, difCs: -9, oro: 0, oroAlto: false, visionParada: null, objetivos: [{ nombre: 'Dragón', en: 280 }], ...o }), todo = Object.keys(AVISOS);
  const j = (Events: any[] = [], yo: any = {}): any => ({ activePlayer: { riotId: 'yo' }, allPlayers: [{ riotId: 'yo', team: 'ORDER', ...yo }, { riotId: 'el', team: 'CHAOS' }], events: { Events } }), d = (KillerName: string, DragonType = 'Fire') => ({ EventName: 'DragonKill', KillerName, DragonType });
  const z = new Voz(), plan = { rival: 'Darius', texto: 'Cambios cortos. Y fuera.' }; assert.equal(z.mira(v(5), { j: j(), plan }, todo), null); assert.equal(z.mira(v(16), { j: j(), plan }, todo), 'Contra Darius: Cambios cortos. Y fuera.'); assert.equal(z.mira(v(60), { j: j(), plan }, todo), null);
  assert.equal(z.mira(v(596), { j: j() }, todo), null); assert.equal(z.mira(v(600), { j: j(), rival: { nombre: 'Darius', nivel: 8, cs: 80, objetos: 420 } }, todo), 'Minuto 10. Llevas 71 minions, 9 menos que tu meta. En objetos ganas por 400 de oro.');
  const c = (falta: number, o: any = {}): any => ({ id: 3153, nombre: 'Espada del Rey Arruinado', falta, lleno: false, comprar: [{ id: 1, nombre: 'Brillo', precio: 700 }], ...o });
  z.mira(v(640), { compra: c(100) }, todo); assert.equal(z.mira(v(641, { oro: 1400, oroAlto: true }), { compra: c(0) }, todo), 'Ya te llega para Espada del Rey Arruinado.'); assert.equal(z.mira(v(660, { oroAlto: true }), { compra: c(0) }, todo), null);
  const consejo = { de: { id: 1, nombre: 'Botas blindadas' }, a: { id: 2, nombre: 'Botas de mercurio' }, porque: 'Syndra va 7/0 y pega mágico' }; assert.equal(z.mira(v(680), { consejo }, todo), 'Mira la build: Botas de mercurio en vez de Botas blindadas. Syndra va 7 a 0 y pega mágico.'); assert.equal(z.mira(v(710), { consejo }, todo), null);
  // mueres y a la vez se llevan el dragón: primero lo tuyo y después lo otro
  const m = { isDead: true, respawnTimer: 27.6 }, ev = [d('el'), d('el')]; z.mira(v(720), { consejo, j: j([d('el')]) }, todo); z.mira(v(730), { consejo, j: j([d('el')]) }, todo);
  const o = { objetivos: [{ nombre: 'Barón', en: 40 }, { nombre: 'Dragón', en: 299 }] }; assert.equal(z.mira(v(740, o), { consejo, j: j(ev, m), compra: c(300) }, todo), 'Vuelves en 28 segundos. Barón en 40 segundos. Te da para Brillo.'); assert.equal(z.mira(v(741, o), { consejo, j: j(ev, m) }, todo), null);
  assert.equal(z.mira(v(750, o), { consejo, j: j(ev, m) }, todo), 'Dragón para ellos, llevan 2. El siguiente, en 5 minutos.');
  assert.equal(z.mira(v(770), { consejo, j: j([...ev, { EventName: 'InhibKilled', InhibKilled: 'Barracks_T1_L1', KillerName: 'el' }]) }, todo), 'Cae vuestro inhibidor. Vuelve en 5 minutos.');
  const y = new Voz(); assert.equal(y.mira(v(900), { j: j([d('el'), d('yo')], m), consejo, compra: c(0) }, todo), null); assert.equal(y.mira(v(901), { j: j([d('el'), d('yo')], m), consejo, compra: c(0) }, todo), null);
  assert.equal(frases('Una frase. ' + 'x'.repeat(200) + '. Fin.'), 'Una frase.');
});
test('voz: habla aunque los overlays estén quitados, y no los enseña', async () => {
  const dichos: string[] = [], capas: any[] = [], compras: any[] = []; let j: any = vivoDemo(12);
  const { ent, almacen } = montar(fuenteDemo(Date.now(), 'InProgress') as any, { demo: true, vivo: async () => j, decir: (t: string) => dichos.push(t), overlay: (x: any) => capas.push(x), compras: (x: any) => compras.push(x) });
  Object.assign(almacen.datos.ajustes, { voz: Object.keys(AVISOS), overlay: false, compras: false }); await ent.paso(); await esperar(() => !ent.estado().sincronizando);
  for (let t = 12; t < 90; t += 2) { j = vivoDemo(t); await ent.pasoVivo(); }
  if (process.env.VER) console.log(dichos);   assert.ok(dichos.some(t => t.startsWith('Contra Darius: ')), JSON.stringify(dichos));assert.equal(new Set(dichos).size, dichos.length); assert.ok(capas.every(x => !x) && compras.every(x => !x));
});

test('roles: los de siempre van a su sitio, y un caso dudoso se dice dudoso hasta que lo has visto', () => {
  const de = (l: number[], v = new Map()) => Object.fromEntries(repartir(l.map(campeon => ({ campeon, real: null })), v, {}).map(x => [x.rol, x])), quien = (l: number[], v?: any) => ROLES.map(r => de(l, v)[r]?.campeon);
  assert.deepEqual(quien([238, 9, 51, 122, 50]), [122, 9, 238, 51, 50]); assert.equal(de([64, 122]).JUNGLE.campeon, 64);
  // Fiddlesticks y Sylas: uno arriba y otro en la jungla, casi a cara o cruz
  const duda = de([9, 517, 238, 51, 50]); assert.ok(duda.TOP.seguro < 55 && duda.JUNGLE.seguro < 55); assert.ok(duda.BOTTOM.seguro > 95);
  assert.deepEqual(quien([9, 517, 238, 51, 50], contar([p({ campeon: 777, roles: [[517, 'TOP'], [9, 'JUNGLE'], [238, 'MIDDLE'], [51, 'BOTTOM'], [50, 'UTILITY']] })])), [517, 9, 238, 51, 50]);
});
test('pool: recuperar los de siempre no quita los tuyos', async () => {
  const { ent, almacen } = montar(fuenteDemo(Date.now()) as any, { demo: true }); await ent.paso(); await esperar(() => !ent.estado().sincronizando);
  almacen.datos.ajustes.pool.TOP = [122]; await ent.accion('poolDeSerie', { rol: 'TOP' }); assert.deepEqual([...almacen.datos.ajustes.pool.TOP].sort((a, b) => a - b), [10, 36, 39, 82, 122, 164, 777]);
  await ent.accion('poolDeSerie', { rol: 'TOP' }); assert.equal(almacen.datos.ajustes.pool.TOP.length, 7);
});

test('habilidades: el orden sale bien y se adapta a lo que lleves', () => {
  assert.equal(ordenEntero('QWE', 'QEW'), 'QWEQQRQEQEREEWWRWW'); assert.equal(ordenEntero('QWQE', 'QWE'), 'QWQEQRQWQWRWWEEREE'); assert.equal(ordenEntero('EQW', 'EQW').slice(0, 6), 'EQWEER');
  // Aphelios no: sus puntos no suben habilidades
  for (const c of [...SERIE_POOL.TOP, ...SERIE_POOL.BOTTOM.filter(c => c !== 523)]) { const h = habilidadesDe(c, 'TOP', [])!; assert.equal(h.orden.length, 18); for (const [t, n] of [['Q', 5], ['W', 5], ['E', 5], ['R', 3]] as const) assert.equal([...h.orden].filter(x => x === t).length, n, `${c} ${t}`); }
  assert.equal(siguiente({ Q: 1, W: 1 }, 3, 'QEW', 'QEW'), 'E'); assert.equal(siguiente({ Q: 2, W: 1, E: 2 }, 6, 'QEW', 'QEW'), 'R'); assert.equal(siguiente({ Q: 5, W: 5, E: 5, R: 3 }, 18, 'QEW', 'QEW'), null);
  const v = (level: number, Q: number, W: number, E: number, R = 0): any => ({ activePlayer: { level, abilities: { Q: { abilityLevel: Q }, W: { abilityLevel: W }, E: { abilityLevel: E }, R: { abilityLevel: R } } } }), yone = habilidadesDe(777, 'TOP', []);
  assert.deepEqual(subirAhora(v(4, 1, 1, 1), yone), { tecla: 'Q', ya: true }); assert.deepEqual(subirAhora(v(5, 3, 1, 1), yone), { tecla: 'R', ya: false }); assert.equal(subirAhora(v(18, 5, 5, 5, 3), yone), null); assert.equal(subirAhora({ activePlayer: {} }, yone), null); assert.equal(subirAhora(v(4, 1, 1, 1), null), null);
  // los que no son tuyos salen de las partidas, y con pocas no se dice nada
  const con = (n: number, e: string, m: string, rol: any = 'TOP') => Array.from({ length: n }, () => p({ subidas: [[122, rol, true, e, m]] })), h = habilidadesDe(122, 'TOP', [...con(3, 'QWE', 'QEW'), ...con(2, 'EQW', 'EQW')])!;
  assert.deepEqual([h.maximo, h.empieza, h.vistas], ['QEW', 'QWE', 5]); assert.equal(habilidadesDe(122, 'TOP', con(2, 'QWE', 'QEW')), null); assert.equal(habilidadesDe(77, 'TOP', []), null);
});
test('habilidades: se leen de los diez, y sin ellas no pasa nada', async () => {
  const x = (await leer(5000))!; assert.equal(x.subidas!.length, 10); assert.deepEqual(x.subidas![0].slice(3), ['QWE', 'QEW']); assert.deepEqual(leerSubidas([{ events: [] }], new Map()), []);
});
test('los diez: por rol, con lo que se sabe de cada uno, y el oculto sin mirar', async () => {
  const g = fuenteDemo(Date.now()), pide: string[] = [], s = await g.get('/lol-gameflow/v1/session'), f = { ...g, get: async (r: string) => { pide.push(r); if (r.includes('/b5/')) throw Error('no'); return g.get(r); } };
  const t = await mirarTodos(f as any, s, 'demo-puuid', () => null), de = (c: number) => t.l.find(j => j.campeon === c)!;
  assert.deepEqual(t.l.map(j => j.rol), [...ROLES, ...ROLES]); assert.deepEqual(t.l.map(j => j.mio), [true, true, true, true, true, false, false, false, false, false]); assert.deepEqual([t.leidos, t.ocultos, t.mal], [7, 1, 1]);
  assert.ok(t.l[0].yo); assert.ok(de(111).oculto && !pide.some(r => r.includes('/a5/matches'))); assert.deepEqual(de(254).notas, ['su main']); assert.deepEqual(de(134).notas, ['no lo juega']); assert.ok(de(51).notas.includes('4 perdidas seguidas'));
  assert.equal(enCorto(de(111)), 'perfil oculto'); assert.match(enCorto(de(254)), /^Esmeralda II, su main, \d+%$/); assert.equal(enCorto(de(89)), 'sin datos'); assert.deepEqual((await mirarTodos(f as any, {}, 'demo-puuid', () => null)).l, []);
});
test('voz: la habilidad, una vez por punto', () => {
  const v = (tiempo: number, tecla: string, ya: boolean): any => ({ tiempo, cs: 0, difCs: 0, oro: 0, oroAlto: false, visionParada: null, objetivos: [], sube: { tecla, ya } }), z = new Voz(), q = ['sube'];
  assert.equal(z.mira(v(100, 'Q', true), {}, q), null); assert.equal(z.mira(v(101, 'Q', true), {}, q), 'Sube la Q.'); assert.equal(z.mira(v(110, 'Q', true), {}, q), null); assert.equal(z.mira(v(111, 'R', false), {}, q), null); z.mira(v(150, 'R', true), {}, q); assert.equal(z.mira(v(151, 'R', true), {}, q), 'Sube la R.');
});

const muchas = (n: number, f: (i: number) => any) => Array.from({ length: n }, (_, i) => p({ id: 7000 + i, fecha: 1e12 + i * 86_400_000, dur: 1800, repaso: { v: 1, hay: true, mal: [], bien: [], total: {} }, ...f(i) }));
const mets = (x: any) => ({ csMin: 7, cs10: 70, oro15: 0, muertes: 5, muertesLinea: 1, muertesSolo: 1, kp: 50, dano: 20, vision: .7, ...x });
test('ganadas y perdidas: encuentra lo que cuenta y no se inventa nada', () => {
  // mueres dos veces en línea en la mitad, y esas las pierdes casi todas
  const l = muchas(40, i => ({ gana: i % 2 ? i % 10 !== 1 : i % 10 === 0, metricas: mets({ muertesLinea: i % 2 ? 0 : 2 }) })), [x, ...mas] = loQueGana(l, l, 'TOP');
  assert.equal(x.id, 'muertesLinea'); assert.match(x.cuando, /^mueres 2 veces o más antes del 14$/); assert.deepEqual([x.si, x.no, x.nSi, x.nNo, x.claro], [20, 80, 20, 20, true]); assert.equal(mas.length, 0);
  assert.deepEqual(loQueGana(muchas(40, i => ({ gana: i % 4 < 2, metricas: mets({ muertesLinea: i % 2 ? 0 : 2 }) })), [], 'TOP'), []); // da igual morir o no
  assert.deepEqual(loQueGana(l.slice(0, 12), [], 'TOP'), []); assert.deepEqual(loQueGana([], [], 'TOP'), []); assert.deepEqual(loQueGana(l, l, 'BOTTOM'), []); assert.deepEqual(loQueGana(l.map(x => ({ ...x, dur: 800 })), [], 'TOP'), []);
  // si sale al revés de lo normal, no se recomienda morir más
  assert.deepEqual(loQueGana(muchas(40, i => ({ gana: i % 2 === 0, metricas: mets({ muertesLinea: i % 2 ? 0 : 2 }) })), [], 'TOP'), []);
});
test('ganadas y perdidas: fallos del repaso y seguir jugando tras dos perdidas', () => {
  const f = muchas(40, i => ({ gana: i % 2 > 0, metricas: mets({}), repaso: { v: 1, hay: true, mal: [], bien: [], total: i % 2 ? {} : { gank: { n: 1, peso: 1 } } } })), x = loQueGana(f, [], 'TOP')[0];
  assert.deepEqual([x.id, x.fallo, x.claro], ['gank', 'gank', true]); assert.equal(influye(f, 'gank'), 1.8); assert.equal(influye(f, 'duelo'), 1); assert.equal(influye(f.slice(0, 10), 'gank'), 1);
  // sesiones de cuatro: pierde las dos primeras y, como sigue, las otras dos; un día sí y otro no
  const d = muchas(64, i => { const dia = Math.floor(i / 4); return { fecha: 1e12 + dia * 86_400_000 + (i % 4) * 2_400_000, gana: dia % 2 > 0 && i % 4 > 0, metricas: mets({}) }; }), y = loQueGana(d, d, 'TOP').find(c => c.id === 'seguir')!;
  assert.deepEqual([y.nSi, y.si], [16, 0]); assert.equal(loQueGana(d, [], 'TOP').find(c => c.id === 'seguir'), undefined);
});
test('ganadas y perdidas: el corte parte por la mitad sin mirar quién gana', () => {
  assert.equal(corte([0, 0, 1, 1, 2, 3], true), 1); assert.equal(corte([0, 0, 0, 0, 1, 2], true), 1); assert.equal(corte([60, 65, 70, 75], false), 70); assert.equal(corte([2, 2, 2], true), null); assert.equal(corte([], true), null);
  assert.ok(fuerza(5, 20, 15, 20) > 2.5); assert.ok(fuerza(3, 8, 5, 8) < 1.28); assert.equal(fuerza(5, 10, 5, 10), 0); assert.ok(Number.isFinite(fuerza(0, 8, 8, 8)));
});

const HORA = 3_600_000, hoy0 = 1e12, tanda = (s: string, ini = hoy0, mas: any = {}) => [...s].map((c, i) => p({ id: ini / 1000 + i, fecha: ini + i * .75 * HORA, dur: 1800, gana: c === 'g', cola: 420, ...mas })), nada = { tope: 0, puesta: 0, cerrada: 0 };
test('sesión: antes, dentro, parar y acabada', () => {
  const que = (s: string, h: number, d: any = nada, tope = 4) => { const x = enSesion(tanda(s), hoy0 + h * HORA, d, 2, tope); return [x.que, x.motivo, x.tope]; };
  assert.deepEqual(que('gpg', 2.5), ['dentro', '', 4]); assert.deepEqual(que('gpp', 2.5), ['parar', 'racha', 4]); assert.deepEqual(que('ggpg', 3), ['parar', 'tope', 4]); assert.deepEqual(que('gpg', 6), ['acabada', '', 4]); assert.deepEqual(que('gpg', 20), ['antes', '', 4]); assert.equal(enSesion([], hoy0, nada, 2, 4).que, 'antes');
  // acabar a mano, y volver a jugar después sigue la misma
  assert.deepEqual(que('gpg', 2.5, { ...nada, cerrada: hoy0 + 2.2 * HORA }), ['acabada', '', 4]); assert.deepEqual(que('gpg', 2.5, { ...nada, cerrada: hoy0 + 1.2 * HORA }), ['dentro', '', 4]);
  // las que te pones valen para esa sesión; al día siguiente, las recomendadas
  assert.deepEqual(que('gpgg', 3, { tope: 6, puesta: hoy0 - HORA, cerrada: 0 }), ['dentro', '', 6]); assert.deepEqual(que('gpgg', 3, { tope: 6, puesta: hoy0 - 20 * HORA, cerrada: 0 }), ['parar', 'tope', 4]);
  assert.deepEqual(que('gp', 6, { tope: 3, puesta: hoy0 + 5.5 * HORA, cerrada: 0 }), ['antes', '', 3]); assert.deepEqual(que('gp', 12, { tope: 3, puesta: hoy0 + 5.5 * HORA, cerrada: 0 }), ['antes', '', 4]);
});
test('sesión: cuántas y con quién salen de tus partidas', () => {
  const dias = (s: string, n: number) => Array.from({ length: n }, (_, i) => tanda(i % 2 ? s : s.replace(/x/g, 'p'), hoy0 - (n - i) * 24 * HORA)).flat();
  const mal = cuantas(dias('gggppp', 8)); assert.equal(mal.n, 3); assert.deepEqual(mal.datos, { antes: 100, despues: 0, nDespues: 24 }); assert.deepEqual(cuantas([...dias('gpgpgp', 10), ...tanda('pgpgpg', hoy0 + 24 * HORA), ...Array.from({ length: 9 }, (_, i) => tanda('pgpgpg', hoy0 + (i + 2) * 24 * HORA)).flat()]), { n: 4, datos: null }); assert.deepEqual(cuantas([]), { n: 4, datos: null });
  const c = (campeon: number, s: string, atras = 5) => tanda(s, hoy0 - atras * 24 * HORA, { campeon }), l = [...c(164, 'ggggpg'), ...c(39, 'ggpgp', 6), ...c(777, 'pppgpp', 7), ...c(10, 'gggggggg', 90), ...c(5, 'ggggg', 8)], x = conQuien(l, [164, 39, 777, 10], hoy0);
  assert.deepEqual([x.bueno, x.reserva?.campeon, x.deja?.campeon], [{ campeon: 164, n: 6, ganadas: 5 }, 39, 777]); assert.deepEqual(conQuien([], [164], hoy0), { bueno: null, reserva: null, deja: null });
});
test('sesión: el resumen compara contigo y no se inventa los LP', () => {
  const m = (x: any) => mets(x), rep = (total: any) => ({ v: 1, hay: true, mal: [], bien: [], total }), antes = muchas(20, i => ({ fecha: hoy0 - (30 - i) * 24 * HORA, gana: i % 2 > 0, metricas: m({}) }));
  const s = tanda('gpg', hoy0, { metricas: m({ csMin: 8.5, vision: .3 }), repaso: rep({ duelo: { n: 1, peso: 1 } }) }), rg = (fecha: number, total: number): any => ({ fecha, total, tier: '', division: '', lp: 0 }), o: any = { TOP: { clave: 'gank', desde: hoy0 - 1, meta: 4, antes: { falla: 5, de: 10 } } };
  const x = resumirSesion(s, [...antes, ...s], [rg(hoy0 - HORA, 2000), rg(hoy0 + HORA, 2020), rg(hoy0 + 2.4 * HORA, 2018)], o);
  assert.deepEqual([x.n, x.ganadas, x.lp, x.mejor?.metrica, x.peor?.metrica, x.repite], [3, 2, 18, 'csMin', 'vision', { fallo: 'duelo', en: 3, de: 3 }]); assert.deepEqual(x.objetivo, { nombre: 'Que no te pille su jungla', bien: 3, de: 3 });
  assert.equal(resumirSesion(s, s, [rg(hoy0 - 90 * HORA, 1500), rg(hoy0 + HORA, 2020)], {}).lp, null); assert.equal(resumirSesion(s, s, [], {}).lp, null); assert.deepEqual([resumirSesion(s, s, [], {}).mejor, resumirSesion(s, s, [], {}).objetivo], [null, null]);
});
test('sesión: se elige, se acaba y avisa una sola vez', async () => {
  const { ent, almacen, avisos } = montar(f); await ent.accion('sesion', { tope: 3 }); assert.equal(almacen.datos.sesion.tope, 3); assert.ok(almacen.datos.sesion.puesta > 0); await assert.rejects(ent.accion('sesion', { tope: 0 })); await assert.rejects(ent.accion('sesion', { tope: 99 }));
  const ya = Date.now(); almacen.datos.puuid = 'yo'; almacen.datos.partidas = tanda('ggg', ya - 2.2 * HORA, { puuid: 'yo' }); (ent as any).mirarRacha(); (ent as any).mirarRacha(); assert.equal(avisos.length, 1);
  await ent.accion('sesionFuera', {}); assert.equal(almacen.datos.sesion.tope, 0); assert.ok(almacen.datos.sesion.cerrada >= ya);
});

// ---- repaso: lo que solo pasa cuando algo falla ----
const enSala = (cambia: (r: string) => any = () => undefined) => { const g = fuenteDemo(Date.now()), x = { fase: 'ChampSelect' }; return { x, f: { ...g, get: async (r: string) => { if (r.endsWith('gameflow-phase')) return x.fase; const y = cambia(r); return y === undefined ? g.get(r) : y; } } as any }; };
test('los diez: salen aunque el rival falle, y si no salen se vuelve a probar', async () => {
  let falla = true;
  const { x, f } = enSala(r => { if (r.includes('/summoners/puuid/1a2b3c4d-rival-demo')) throw Error('no'); }), { ent } = montar(f, { demo: true });
  await ent.paso(); await esperar(() => !ent.estado().sincronizando); x.fase = 'InProgress'; await ent.paso(); await esperar(() => ent.estado().jugadores!.length === 10);
  const y = enSala(r => falla && r.includes('/summoners/puuid/') ? { privacy: 'PRIVATE' } : r === '/lol-gameflow/v1/session' && falla ? { map: { id: 11 }, gameData: { gameId: 6000, queue: { id: 420 }, teamOne: [], teamTwo: [] } } : undefined), b = montar(y.f, { demo: true }).ent;
  await b.paso(); await esperar(() => !b.estado().sincronizando); y.x.fase = 'InProgress'; await b.paso(); await new Promise(r => setTimeout(r, 20)); falla = false; await b.paso(); await esperar(() => b.estado().jugadores!.length === 10 && !!b.estado().ficha);
});
test('la tarjeta de carga sale aunque el cliente tarde en decir la partida, y sin dejar chequeos de más', async () => {
  let falla = true; const cartas: any[] = [], { x, f } = enSala(r => { if (falla && x.fase === 'InProgress' && r === '/lol-gameflow/v1/session') throw Error('no'); }), { ent, almacen } = montar(f, { demo: true, carga: (a: any) => cartas.push(a) });
  await ent.paso(); await esperar(() => !ent.estado().sincronizando); x.fase = 'InProgress'; await ent.paso(); await ent.paso(); falla = false; await ent.paso();
  assert.ok(cartas.length); assert.deepEqual(Object.keys(almacen.datos.chequeos), ['6000']); assert.ok(!almacen.datos.chequeos['6000']!.tarde);
});
test('si se cierra el cliente no se quedan en pantalla los jugadores de la partida', async () => {
  let roto = false; const { x, f } = enSala(() => { if (roto) throw Error('cerrado'); }), { ent } = montar(f, { demo: true });
  await ent.paso(); await esperar(() => !ent.estado().sincronizando); x.fase = 'InProgress'; await ent.paso(); await esperar(() => ent.estado().jugadores!.length === 10);
  const g = f.get; f.get = async (r: string) => { if (roto) throw Error('cerrado'); return g(r); }; roto = true; await ent.paso();
  const e = ent.estado(); assert.deepEqual([e.ficha, e.jugadores, e.habilidades, e.lecciones, e.baneos], [null, [], null, [], []]);
});
test('un «sin respuesta» suelto no es que se haya cerrado el cliente', async () => {
  let mudo = false; const { f } = enSala(), g = f.get, { ent } = montar({ ...f, get: async (r: string) => { if (mudo) throw Error('sin respuesta'); return g(r); } });
  await ent.paso(); await esperar(() => !ent.estado().sincronizando); mudo = true; await ent.paso(); assert.equal(ent.estado().conectado, true); assert.ok(ent.estado().draft);
  await ent.paso(); await ent.paso(); assert.equal(ent.estado().conectado, false);
});
test('si los objetos o las runas no están al conectar, se piden otra vez', async () => {
  let pronto = true; const { f } = enSala(r => { if (pronto && /items\.json|perks\/v1\/(perks|styles)/.test(r)) throw Error('404'); }), { ent } = montar(f);
  await ent.paso(); await esperar(() => !ent.estado().sincronizando); assert.equal(ent.estado().build, null); pronto = false; await ent.paso(); await ent.paso();
  assert.ok(ent.estado().build); assert.ok(ent.estado().runas);
});
test('mirar otro campeón en la app a media partida no cambia lo que dice el overlay', async () => {
  const { x, f } = enSala(), { ent, capas } = montar(f, { demo: true });
  await ent.paso(); await esperar(() => !ent.estado().sincronizando); x.fase = 'InProgress'; await ent.paso(); await ent.pasoVivo(); await ent.pasoVivo();
  const antes = capas.at(-1)!; assert.ok(antes.sube);
  await ent.accion('elegir', { mio: 222, rival: 51, rol: 'BOTTOM' }); assert.equal(ent.estado().build!.mio, 222); await ent.pasoVivo();
  assert.deepEqual(capas.at(-1)!.sube, antes!.sube); assert.deepEqual(capas.at(-1)!.recuerda, antes.recuerda);
});
test('dos cálculos a la vez: se queda el último que has pedido', async () => {
  const { f } = enSala(), g = f.get, { ent } = montar({ ...f, get: async (r: string) => { if (r.includes('/champions/498.json')) await new Promise(r => setTimeout(r, 60)); return g(r); } }, { demo: true });
  await ent.paso(); await esperar(() => !ent.estado().sincronizando);
  const uno = ent.accion('elegir', { mio: 498, rival: 51, rol: 'BOTTOM' }); await new Promise(r => setTimeout(r, 20)); await Promise.all([uno, ent.accion('elegir', { mio: 145, rival: 51, rol: 'BOTTOM' })]);
  assert.equal(ent.estado().build!.mio, 145); assert.equal(ent.estado().habilidades!.campeon, 145);
});
test('guardar: si Windows tiene el archivo cogido no revienta y lo vuelve a probar', async () => {
  const c = mkdtempSync(join(tmpdir(), 'ae-')), a = new Almacen(c); mkdirSync(join(c, 'datos.json')); // una carpeta en su sitio: no se puede cambiar por el archivo
  a.datos.puuid = 'x'; assert.doesNotThrow(() => a.guardar());
  rmdirSync(join(c, 'datos.json')); await esperar(() => { try { return JSON.parse(readFileSync(join(c, 'datos.json'), 'utf8')).puuid === 'x'; } catch { return false; } });
});
test('voz: si la quitas un rato y la vuelves a poner, no suelta todo lo de antes', async () => {
  let t = 700, n = 0; const dice: string[] = [], vivo = async () => { const j: any = vivoDemo(t); return { ...j, events: { Events: [...j.events.Events, ...Array.from({ length: n }, () => ({ EventName: 'InhibKilled', EventTime: t, InhibKilled: 'Barracks_T1_L1' }))] } }; };
  const { ent, almacen } = montar(f, { vivo, decir: (x: string) => dice.push(x) }), a = almacen.datos.ajustes;
  a.voz = ['sucesos']; await ent.pasoVivo(); a.voz = []; t = 900; n = 3; await ent.pasoVivo(); a.voz = ['sucesos']; t = 910; await ent.pasoVivo(); assert.deepEqual(dice, []); t = 911; n = 4; await ent.pasoVivo(); assert.match(dice[0], /inhibidor/); assert.equal(dice.length, 1);
});
test('un tirón de la partida no deja el overlay de objetos vacío hasta el final', async () => {
  let hay = true; const { x, f } = enSala(), compras: any[] = [], { ent } = montar(f, { demo: true, vivo: async () => { if (!hay) throw Error('no'); return vivoDemo(); }, compras: (c: any) => compras.push(c) });
  await ent.paso(); await esperar(() => !ent.estado().sincronizando); x.fase = 'InProgress'; await ent.paso(); await ent.pasoVivo(); await ent.pasoVivo(); assert.ok(compras.at(-1));
  hay = false; for (let i = 0; i < 3; i++) await ent.pasoVivo(); assert.equal(compras.at(-1), null); hay = true; await ent.pasoVivo(); await ent.pasoVivo(); assert.ok(compras.at(-1));
});
test('la tarjeta de carga aguanta si el cliente se cierra solo al empezar', async () => {
  let roto = false; const cartas: any[] = [], { x, f } = enSala(), g = f.get, { ent } = montar({ ...f, get: async (r: string) => { if (roto) throw Error('cerrado'); return g(r); } }, { demo: true, carga: (a: any) => cartas.push(a) });
  await ent.paso(); await esperar(() => !ent.estado().sincronizando); x.fase = 'InProgress'; await ent.paso(); assert.ok(cartas.at(-1)); roto = true; await ent.paso(); await ent.paso(); assert.ok(cartas.at(-1)); await ent.pasoVivo(); assert.equal(cartas.at(-1), null);
});
test('vídeo: si Windows no deja borrar uno, se queda apuntado y no tumba lo demás', () => {
  const c = mkdtempSync(join(tmpdir(), 'ae-')), a = new Almacen(null), g = new Grabador({ carpeta: c, almacen: a, camara: {} as any, cambia() {}, avisar() {} });
  mkdirSync(join(c, 'x.mp4')); mkdirSync(join(c, 'x.mp4', 'y')); a.datos.videos.k = { fecha: 1, clips: [{ archivo: 'x.mp4', de: 0, dur: 1, tam: 1 }] }; // borrar una carpeta también falla
  assert.equal(g.borrar('k'), false); assert.equal(a.datos.videos.k.clips.length, 1); rmdirSync(join(c, 'x.mp4', 'y')); rmdirSync(join(c, 'x.mp4')); assert.equal(g.borrar('k'), true); assert.equal(a.datos.videos.k, undefined);
});

test('roles: cifras de todos, y las que se bajan se miran antes de usarlas', () => {
  assert.ok(Object.keys(SITIOS).length >= 173); for (const [k, v] of Object.entries(SITIOS)) { assert.equal(v.length, 5, k); assert.equal(v.reduce((a, b) => a + b, 0), 100, k); }
  for (const c of SERIE_POOL.TOP) assert.ok(probabilidades(c, new Map(), {}).TOP > .3, `${c}`);
  const mueve = (c: number, v: number[]) => ({ ...SITIOS, [c]: v }), top = () => probabilidades(122, new Map(), {}).TOP;
  assert.ok(top() > .8); for (const malo of [null, {}, { 122: [0, 100, 0, 0, 0] }, mueve(122, [0, 50, 0, 0, 0]), mueve(122, [0, 100, 0, 0]), mueve(122, [0, 200, -100, 0, 0]), mueve(122, ['x'] as any)]) assert.equal(ponSitios(malo), false);
  assert.ok(top() > .8); assert.equal(ponSitios(mueve(122, [0, 100, 0, 0, 0])), true); assert.ok(top() < .05); assert.equal(ponSitios(SITIOS), true); assert.ok(top() > .8);
});
test('roles: lo que juegas tú no dice dónde va el del rival', () => {
  const l = Array.from({ length: 60 }, () => p({ campeon: 157, roles: [[157, 'BOTTOM'], [122, 'TOP']] })), v = contar(l);
  assert.equal(v.get(157), undefined); assert.equal(v.get(122)!.TOP, 60); assert.equal(repartir([{ campeon: 157, real: null }], v, {})[0].rol, 'MIDDLE');
});

test('guía: los veinte tienen de todo, y sin partidas ni cliente no se rompe', () => {
  assert.deepEqual([...CON_GUIA].sort(), [...SERIE_POOL.TOP, ...SERIE_POOL.BOTTOM].sort());
  const g = (mio: number, rol: any, extra: any = {}) => guiaDe({ mio, rol, fichas: {}, partidas: [], puuid: 'a', nombre: String, ...extra });
  for (const [rol, l] of Object.entries(SERIE_POOL)) for (const c of l) {
    const x = g(c, rol); assert.ok(x.es && x.ganas && x.momento && x.pico && x.pelea && (x.habilidades || c === 523), `${c}`); assert.equal(x.combos.length, 3); assert.equal(x.evita.length, 3); assert.equal(x.teclas.length, 5); assert.equal(x.fuerza.length, 6);
    assert.equal(x.peores.length, 6); assert.equal(x.mejores.length, 6); assert.ok(x.peores[0].pct! < x.mejores[0].pct!); assert.equal(x.plan, null); assert.equal(x.parejas.bien.length, rol === 'BOTTOM' ? 4 : 0); assert.ok(x.parejas.cuidado.every(s => s.puntos < 0));
    // lo que peor llevas nunca se queda sin nota propia
    for (const p of x.peores.slice(0, 3)) assert.ok(g(c, rol, { rival: p.rival }).plan, `${c}:${p.rival}`);
    for (const t of [x.es, x.ganas, ...x.combos.flat(), ...x.evita, ...x.teclas.map(t => t.texto)]) assert.ok(t.length < 190 && !/undefined|\s{2}/.test(t), t);
  }
  assert.equal(g(39, 'TOP', { rival: 58 }).plan!.cruce.startsWith('De tus cruces malos'), true);
  const l = [p({ campeon: 39, rival: 58, gana: true }), p({ campeon: 39, rival: 58, gana: false }), p({ campeon: 39, rival: 9999, gana: true })], y = g(39, 'TOP', { partidas: l });
  assert.deepEqual(y.tuyas, { n: 3, ganadas: 2 }); assert.deepEqual(y.vistos.map(v => [v.rival, v.n, v.ganadas]), [[58, 2, 1]]);
  const raro = g(54, 'TOP'); assert.equal(raro.propia, false); assert.deepEqual(raro.fuerza, []); assert.ok(g(99, 'BOTTOM', { rival: 51 }));
});
test('guía: se pide desde la app y un rol raro no pasa', async () => {
  const { ent } = montar(fuenteDemo(Date.now()) as any, { demo: true }); await ent.paso();
  const g: any = await ent.accion('guia', { mio: 222, rol: 'BOTTOM', rival: 51 }); assert.equal(g.campeon, 222); assert.ok(g.plan.cruce);
  await assert.rejects(ent.accion('guia', { mio: 0, rol: 'TOP' }) as any); await assert.rejects(ent.accion('guia', { mio: 39, rol: 'MIDDLE' }) as any);
});

const CLAVE = 'sk-ant-' + 'x'.repeat(30);
const conCoach = async (responde: Responde = deMentira(), extra: any = {}) => {
  const { ent, almacen } = montar(fuenteDemo(Date.now()) as any, { demo: true }); await ent.paso(); await ent.accion('sincronizar', {}).catch(() => {});
  let k = CLAVE; const escrito: string[] = [];
  const c = new Coach({ almacen, llavero: { leer: () => k, guardar: x => { k = x; } }, fuentes: () => ent.fuentesCoach(), enPartida: () => false, cambia() {}, escribe: t => escrito.push(t), responde: () => responde, probar: async () => {}, ...extra });
  return { c, d: almacen.datos, escrito, ent, id: String(almacen.datos.partidas.find(p => p.rol === 'TOP' && p.repaso?.mal.length)!.id), clave: () => k };
};
test('coach: lo que se manda lleva los datos y no quién eres', async () => {
  const { d, ent, id } = await conCoach(), f = { ...ent.fuentesCoach(), yo: 'Pepito Grillo#EUW' }, p = d.partidas.find(p => String(p.id) === id)!;
  d.diario[id] = { animo: 2, error: 'Tilt', nota: 'Pepito Grillo se tiltea' };
  const t = contexto(f, id), g = contexto(f, GENERAL);
  for (const x of ['Sus números', 'Oro contra su rival', 'Sus muertes', 'Fallos que ha marcado', 'se tiltea', `${p.k}/${p.d}/${p.a}`]) assert.ok(t.includes(x), x);
  assert.ok(g.includes('# Top') && g.includes('Últimas') && g.includes('Rango'));
  for (const x of [t, g]) { assert.ok(!x.includes(d.puuid) && !x.includes('Pepito') && !x.includes(id)); assert.ok(!/undefined|NaN|\[object|null/.test(x), x); assert.ok(x.length < 14000, String(x.length)); }
  assert.throws(() => contexto(f, '1')); d.partidas = []; assert.throws(() => contexto(f, GENERAL), /Aún no hay/);
});
test('coach: guarda la charla, solo añade al final y suma lo gastado', async () => {
  const vistos: any[] = [], { c, d, escrito, id } = await conCoach(async (l, w) => { vistos.push(structuredClone(l)); w('Hola'); w(' [1:20]'); return { dolares: .1 }; });
  await c.preguntar(id, 'uno'); await c.preguntar(id, 'dos');
  assert.deepEqual(d.charlas[id].turnos.map(t => t.texto), ['uno', 'Hola [1:20]', 'dos', 'Hola [1:20]']);
  assert.deepEqual(vistos[1].slice(0, 1), vistos[0]); assert.deepEqual(vistos[1].map((m: any) => m.role), ['user', 'assistant', 'user']);
  assert.ok(vistos[0][0].content.endsWith('uno') && vistos[0][0].content.startsWith('<resumen>')); assert.deepEqual(escrito.slice(0, 2), ['Hola', 'Hola [1:20]']);
  assert.ok(Math.abs(c.estado().gastado - .2) < 1e-9); assert.equal(c.estado().escribiendo, null);
  c.ponerTope(.5); d.gastoCoach.dolares = .5; await assert.rejects(c.preguntar(id, 'tres'), /tope/);
  d.gastoCoach.mes = '2020-1'; assert.equal(c.estado().gastado, 0); await c.preguntar(id, 'tres'); // mes nuevo
  c.borrar(id); assert.equal(d.charlas[id], undefined); assert.throws(() => c.ponerTope('')); assert.throws(() => c.ponerTope('hola'));
});
test('coach: ni en partida, ni sin clave, ni dos a la vez; y se puede parar', async () => {
  await assert.rejects((await conCoach(undefined, { enPartida: () => true })).c.preguntar(GENERAL, 'x'), /partida/);
  const { c, d, clave } = await conCoach((_l, w, para) => new Promise((_ok, no) => { w('A medias'); para.addEventListener('abort', () => no(Error('fuera'))); }));
  const a = c.preguntar(GENERAL, 'x'); await assert.rejects(c.preguntar(GENERAL, 'y'), /Espera/); c.parar(); await a;
  assert.equal(d.charlas[GENERAL].turnos[1].corte, 'parado'); assert.ok(d.gastoCoach.dolares > 0);
  await assert.rejects(c.ponerClave('hola'), /no parece/); c.quitarClave(); assert.equal(clave(), ''); await assert.rejects(c.preguntar(GENERAL, 'x'), /clave/);
  const mal = await conCoach(async () => { throw Error('roto'); }); await assert.rejects(mal.c.preguntar(GENERAL, 'x'), /roto/); assert.equal(mal.d.charlas[GENERAL], undefined); assert.equal(mal.d.gastoCoach.dolares, 0);
  assert.ok(!JSON.stringify(mal.d).includes(CLAVE));
});
test('coach: lo que sale por la red es lo que pide la API, y los errores se entienden', async () => {
  let pide: any, cab: any, modo = 200;
  const srv = servidorHttp((q, r) => { let b = ''; q.on('data', x => b += x).on('end', () => {
    if (modo !== 200) { r.writeHead(modo, { 'content-type': 'application/json', 'x-should-retry': 'false' }); r.end(JSON.stringify({ type: 'error', error: { type: 'x', message: 'Your credit balance is too low' } })); return; }
    if (q.method === 'GET') { r.writeHead(200, { 'content-type': 'application/json' }); r.end('{"id":"claude-opus-5-6","type":"model"}'); return; }
    pide = JSON.parse(b); cab = q.headers; r.writeHead(200, { 'content-type': 'text/event-stream' });
    const s = (x: any) => r.write(`event: ${x.type}\ndata: ${JSON.stringify(x)}\n\n`);
    s({ type: 'message_start', message: { id: 'm', type: 'message', role: 'assistant', model: 'claude-opus-5-6', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1000, output_tokens: 1 } } });
    s({ type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } }); s({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Vale' } }); s({ type: 'content_block_stop', index: 0 });
    s({ type: 'message_delta', delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 500 } }); s({ type: 'message_stop' }); r.end();
  }); });
  await new Promise<void>(ok => srv.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${(srv.address() as any).port}`, va = (t: string[] = []) => conClaude(CLAVE, url)([{ role: 'user', content: 'x' }], w => t.push(w), new AbortController().signal);
  try {
    const t: string[] = [], x = await va(t); assert.deepEqual(t, ['Vale']); assert.ok(Math.abs(x.dolares - .014) < 1e-9);
    assert.equal(pide.model, 'claude-opus-5-6'); assert.equal(pide.stream, true); assert.equal(pide.fallbacks, 'default'); assert.equal(cab.authorization, 'Bearer ' + CLAVE); assert.match(cab['anthropic-beta'], /server-side-fallback-2026-07-01/);
    for (const k of ['temperature', 'thinking', 'betas']) assert.ok(!(k in pide), k);
    await probarClave(CLAVE, url);
    for (const [n, re] of [[401, /no vale/], [402, /saldo/], [400, /credit balance/], [429, /límite/], [529, /saturado/]] as const) { modo = n; const f = await va().then(() => null, porque); assert.match(f!, re); assert.ok(!f!.includes(CLAVE)); }
  } finally { srv.close(); srv.closeAllConnections(); }
  assert.match(await va().then(() => '', porque), /internet/); assert.equal(cuesta({ input_tokens: 1e6, output_tokens: 0 }), 4);
});

test('voz: los números y las teclas se escriben como suenan', () => {
  for (const [a, b] of [['Llevas 71 minions, 9 menos que tu meta.', 'Llevas setenta y un minions, nueve menos que tu meta.'], ['Tienes 1300 de oro.', 'Tienes mil trescientos de oro.'], ['Tienes 1.300 de oro', 'Tienes mil trescientos de oro'],
    ['El siguiente, en 5 minutos.', 'El siguiente, en cinco minutos.'], ['1 minuto', 'un minuto'], ['1 muerte y 21 partidas', 'una muerte y veintiuna partidas'], ['Va 7 a 0', 'Va siete a cero'], ['llevan 1.', 'llevan uno.'], ['Sube la W.', 'Sube la uve doble.'], ['Sube la E.', 'Sube la e.'],
    ['Con la Q y la R', 'Con la cu y la erre'], ['Ezreal y Renekton', 'Ezreal y Renekton'], ['54%', 'cincuenta y cuatro por ciento'], ['7,2 por minuto', 'siete coma dos por minuto'], ['21300 de oro', 'veintiún mil trescientos de oro'], ['100 y 101', 'cien y ciento uno'], ["Espera a su E, y luego", 'Espera a su e, y luego']]) assert.equal(hablado(a), b);
});
test('voz: natural si está; si no baja, se cae o tarda, la de Windows, y cada frase una sola vez', async () => {
  const c = mkdtempSync(join(tmpdir(), 'elo-voz-')), dicho: string[] = [], pide: any[] = []; let da: any, cae: any, modo = 'bien', elegida = 4;
  const sha = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'; // de «abc»
  const lanzar = (): Proceso => ({ kill() {}, on(q: string, f: any) { if (q === 'message') da = f; else cae = f; }, postMessage(x: any) { pide.push(x); queueMicrotask(() => {
    if (x.que === 'abrir') { mkdirSync(x.carpeta, { recursive: true }); writeFileSync(join(x.carpeta, 'voice.bin'), ''); da({ que: 'abierto' }); }
    else if (modo === 'bien') da({ que: 'dicho', id: x.id, muestras: new Float32Array(3), hz: 44100 }); else if (modo === 'cae') cae(); else if (modo === 'falla') da({ que: 'falla', id: x.id, porque: 'x' }); }); } });
  const nuevo = (texto: string) => new Locutor({ carpeta: c, lanzar, sha, paciencia: 30, voz: () => elegida, ritmo: () => 1, cambia() {}, bajar: async (_u, a) => writeFileSync(a, texto), suena: () => dicho.push('natural'), windows: t => dicho.push(t) });
  const mal = nuevo('otra cosa'); assert.equal(await mal.preparar(), false); assert.equal(mal.estado().que, 'falla'); assert.equal(mal.decir('uno'), 'windows');
  const l = nuevo('abc'); assert.equal(l.decir('dos'), 'windows'); assert.equal(await l.preparar(), true); assert.equal(l.estado().que, 'lista');
  assert.equal(l.decir('71 minions'), 'natural'); await esperar(() => dicho.length === 3); assert.equal(pide.at(-1).texto, 'setenta y un minions');
  for (const m of ['cae', 'falla', 'tarda']) { modo = m; l.decir(m); await esperar(() => dicho.includes(m)); }
  const n = dicho.length; da({ que: 'dicho', id: pide.at(-1).id, muestras: new Float32Array(1), hz: 1 }); assert.equal(dicho.length, n); // llega tarde: ya se ha dicho
  assert.deepEqual(dicho, ['uno', 'dos', 'natural', 'cae', 'falla', 'tarda']); assert.equal(l.decir('harta'), 'windows'); // tres fallos seguidos
  elegida = -1; assert.equal(nuevo('abc').decir('x'), 'windows'); l.cerrar();
});

test('variantes: cada build existe entera y sus runas son válidas', async () => {
  const D = await DR();
  for (const [rol, l] of [['TOP', POOL], ['BOTTOM', DE_BOT]] as const) for (const c of l) {
    const t = variantesDe(c, rol as any); assert.ok(t.length >= 2, String(c)); assert.equal(new Set(t.map(v => v.id)).size, t.length);
    for (const v of t) {
      for (const i of [...v.base, ...v.trio ?? [], ...(v.extra ?? []).map(e => e[0]), ...v.botas ? [v.botas] : []]) assert.ok(objetos[i]?.tienda, `${c} ${v.id} ${i}`);
      if (v.runas) assert.ok(ordenar(D, v.runas[0], v.runas[2], [...v.runas[1], ...v.runas[3]], v.runas[4]), `${c} ${v.id}`);
      const b = build(c, rol, [AD, AP], { variante: v.id }); assert.equal(b.variante, v.id); assert.deepEqual(b.core.map(x => x.id).sort(), v.base.slice(0, 3).sort(), `${c} ${v.id}`);
    }
  }
});
test('variantes: la recomendada cambia con la partida, y la que eliges tú se respeta con sus runas', async () => {
  const va = (c: number, rol: string, r: any[], x: any = {}) => build(c, rol, r, x), SOP = ficha('kMagic', ['support']);
  const tanques = [TANQUE, TANQUE, TANQUE, AP, TIRADOR], magia = [AP, AP, AP, AP, SOP];
  assert.equal(va(110, 'BOTTOM', tanques).variante, 'impacto'); assert.match(va(110, 'BOTTOM', tanques).modos![0].motivo, /Aguantan mucho: 9001/);
  assert.equal(va(39, 'TOP', magia).variante, 'magia'); assert.equal(va(39, 'TOP', [AD, AD, AD, TIRADOR, AD]).variante, 'torres'); assert.equal(va(82, 'TOP', tanques).variante, 'quemar');
  assert.ok(!lleva(va(157, 'BOTTOM', magia)).slice(0, 3).includes(6333)); // Baile de la muerte contra todo magia, no
  for (const c of POOL) { const b = va(c, 'TOP', []); assert.equal(b.variante, variantesDe(c, 'TOP')[0].id); assert.equal(b.modos![0].motivo, ''); }
  const mia = va(110, 'BOTTOM', tanques, { variante: 'letal' }); assert.equal(mia.modos!.filter(m => m.puesta).length, 1); assert.equal(mia.modos!.find(m => m.puesta)!.id, 'letal'); assert.equal(mia.modos![0].id, 'impacto'); assert.ok(!lleva(mia).includes(3124)); assert.equal(mia.botas!.id, 3158);
  const r = await runasDe(110, [AD], { rol: 'BOTTOM', variante: 'letal' }); assert.equal(idsDe(r)[0], 8229); assert.match(r.motivos[8229], /Flechazos/); assert.notEqual(idsDe(await runasDe(110, [AD], { rol: 'BOTTOM' }))[0], 8229);
  assert.equal(va(266, 'TOP', tanques).modos, undefined); // de los que no tengo builds, como siempre
});
test('variantes: cada build enseña sus runas, y todas son páginas que el cliente acepta', async () => {
  const D = await DR();
  for (const [rol, l] of [['TOP', POOL], ['BOTTOM', DE_BOT]] as const) for (const c of l) {
    const v = variantesDe(c, rol); assert.ok(v.length >= 2, String(c));
    for (const x of v) {
      const t = textoRunas(c, rol, x), r = await runasDe(c, [], { rol, variante: x.id }); assert.ok(t && !/undefined/.test(t), `${c} ${x.id}: ${t}`);
      assert.equal(r.runas.length, 9); assert.equal(t.split(',')[0], r.runas[0].nombre, `${c} ${x.id}`);
      if (x.runas) assert.ok(ordenar(D, x.runas[0], x.runas[2], [...x.runas[1], ...x.runas[3]], x.runas[4]), `${c} ${x.id}`);
    }
  }
  const clave = async (c: number, variante: string) => idsDe(await runasDe(c, [AD], { rol: 'BOTTOM', variante }))[0];
  assert.deepEqual(await Promise.all(['vida', 'impacto', 'letal'].map(v => clave(110, v))), [8005, 8008, 8229]); assert.equal(await clave(202, 'fantasma'), 8992);
});
test('Ashe, Sivir y Lucian: build, botas, habilidades, runas y parejas', async () => {
  const tres = [22, 15, 236], b = tres.map(m => build(m, 'BOTTOM', [AD]));
  assert.deepEqual(b.map(x => x.core.map(p => p.id)), [[2523, 3046, 3031], [3032, 6675, 3031], [3508, 6675, 3031]]); assert.deepEqual(b.map(x => x.botas!.id), [3006, 3006, 3008]);
  assert.deepEqual(tres.map(m => habilidadesDe(m, 'BOTTOM', [])!.maximo), ['WQE', 'QWE', 'QEW']);
  const TQ = [TANQUE, TANQUE, TANQUE, AP, TIRADOR]; for (const m of tres) assert.equal(build(m, 'BOTTOM', TQ).variante, 'tanques', String(m));
  const x = (mio: number, s: number) => encaje(mio, s, 0, {}, String)[0].puntos;
  assert.ok(x(22, 37) > x(22, 111) && x(15, 555) > x(15, 63) && x(236, 350) > x(236, 235)); // y Yuumi, al revés con Ashe que con Lucian
  assert.ok(x(22, 350) < 0 && x(236, 350) > 0);
});
test('variantes: las tuyas cuentan, y las cifras nuevas entran solo si son buenas', () => {
  const p1 = (ids: number[], gana: boolean, id: number) => ({ id, puuid: 'yo', campeon: 39, rol: 'TOP', gana, builds: [[39, 'TOP', gana, ids]] }) as any;
  const x = { puuid: 'yo', partidas: Array.from({ length: 20 }, (_, i) => p1([3153, 3091, 6333], i % 4 > 0, i)) };
  const b = build(39, 'TOP', [], x); assert.equal(b.variante, 'pelea'); assert.deepEqual(b.modos![0].tuyas, { n: 20, g: 15 });
  assert.ok(sonCores([[[1, 2, 3], 20, 55]])); assert.ok(!sonCores([[[1, 2], 20, 55]])); assert.ok(!sonCores([[[1, 2, 3], 20, 99]])); assert.ok(!sonCores(null));
  const v = variantesDe(39, 'TOP')[0]; ponCores({ 39: [[[6333, 3153, 3181], 31, 57]] }); assert.deepEqual(datosDe(39, v), { uso: 31, gana: 57 }); ponCores({}); assert.deepEqual(datosDe(39, v), { uso: v.uso, gana: v.gana });
});

test('variantes: elegir otra en el draft cambia build y runas, y volver a la recomendada la deja libre', async () => {
  const { ent } = montar(fuenteDemo(Date.now(), 'ChampSelect')); await ent.paso(); await esperar(() => !!ent.estado().campeones[39] && !ent.estado().sincronizando);
  await ent.accion('elegir', { mio: 39, rival: 122, rol: 'TOP' }); const b = ent.estado().build!; assert.equal(b.mio, 39); assert.equal(b.modos!.length, 3);
  assert.equal(b.variante, 'pelea'); assert.match(ent.estado().runas!.motivos[8010], /De pelea/); // a su equipo le falta quien aguante
  await ent.accion('modo', { id: 'magia' }); assert.equal(ent.estado().build!.variante, 'magia'); assert.equal(ent.estado().runas!.motivos[8010], undefined);
  await ent.paso(); await ent.paso(); assert.equal((ent as any).modo.id, 'magia'); // no se pierde al refrescar
  await ent.accion('modo', { id: b.modos![0].id }); assert.equal(ent.estado().build!.variante, b.modos![0].id); assert.equal((ent as any).modo, null);
  await assert.rejects(async () => ent.accion('modo', { id: 'nada' }));
});

test('nota: clavar las metas es un 7, ganar no cuenta y practicar sí', () => {
  const M = METAS.TOP, x = (i: number, y: any = {}, veces = 0): any => p({ id: 8000 + i, fecha: 1e12 + i * 1e8, metricas: { ...M, ...y.metricas }, repaso: { v: 1, hay: true, mal: [], bien: [], total: veces ? { gank: { n: veces, peso: 1 } } : {} }, ...(y.x ?? {}) });
  const v: any = { rol: 'TOP', metas: M, practica: null }, g = { ...v, practica: 'gank' };
  assert.ok(Math.abs(puntuar(x(1), v)!.nota - 7) < 1e-9);
  assert.equal(puntuar(x(1, { x: { gana: false } }), g)!.nota, puntuar(x(1), g)!.nota);
  assert.ok(puntuar(x(1), g)!.nota > puntuar(x(1, {}, 1), g)!.nota && puntuar(x(1, {}, 1), g)!.nota > puntuar(x(1, {}, 5), g)!.nota);
  const mal = puntuar(x(1, { metricas: { csMin: 0, cs10: 0, oro15: -9000, muertes: 30, muertesLinea: 20, muertesSolo: 20, kp: 0, dano: 0, vision: 0 } }, 9), g)!.nota; assert.ok(mal >= 0 && mal < 2);
  // sin rival de línea el resto pesa más, y suma uno
  const sin = puntuar(x(1, { metricas: { cs10: null, oro15: null, muertesLinea: null } }), v)!; assert.equal(sin.partes.length, 3); assert.ok(Math.abs(sin.partes.reduce((s, y) => s + y.peso, 0) - 1) < 1e-9);
  for (const y of [{ dur: 800 }, { rol: 'MIDDLE' }, { repaso: undefined }]) assert.equal(puntuar(x(1, { x: y }), v), null);
  const l = Array.from({ length: 8 }, (_, i) => x(i)), c = comparar(x(20, { metricas: { csMin: M.csMin + 1, muertes: M.muertes + 4, muertesSolo: M.muertesSolo + 1 } }), l, v)!;
  assert.deepEqual([c.normal!.de, c.normal!.sube, c.normal!.baja], [8, 'minions', 'muertes']); assert.equal(comparar(l[3], l, v)!.normal, null);
  // la que cierra un objetivo se mide con ese, no con el que viene detrás
  const o: any = { clave: 'duelo', desde: l[7].fecha, meta: 4, antes: { falla: 0, de: 0 } }, logros: any = [{ rol: 'TOP', clave: 'gank', fecha: l[7].fecha }];
  assert.equal(varaDe('TOP', M, o, logros, l).practica, 'gank'); assert.equal(varaDe('TOP', M, o, logros, [...l, x(20)]).practica, 'duelo'); assert.equal(varaDe('TOP', M, o, [], l).practica, 'duelo'); assert.equal(varaDe('TOP', M, undefined, [], l).practica, null);
  const baila = (m: number) => Array.from({ length: 10 }, (_, i) => m + (i % 2 ? 1 : -1));
  assert.equal(tendencia([...baila(5), ...baila(7)])!.va, 'mas'); assert.equal(tendencia([...baila(7), ...baila(5)])!.va, 'menos'); assert.equal(tendencia([...baila(6), ...baila(6.5)])!.va, 'igual'); assert.equal(tendencia(baila(6)), null);
});

test('parche: lo que toca Riot, quién sube de verdad y qué builds cambian', () => {
  const c = (x: any = {}, cd = '10/9/8') => ({ X: { key: '222', stats: { hp: 630, armor: 26, ...x }, spells: [{ cooldownBurn: cd, costBurn: '0', rangeBurn: '25000' }] } });
  const o = (precio: number, vida: number, pasiva: string, mapa = true) => ({ maps: { 11: mapa }, name: 'Cosa', gold: { total: precio, purchasable: true }, description: `<mainText><stats><attention>${vida}</attention> de vida<br><attention>20%</attention> de velocidad de ataque</stats><br>${pasiva}</mainText>` });
  assert.deepEqual(cambiosRiot(c(), c({ hp: 610 }, '9/8/7'), { 1: o(3000, 300, 'a'), 2: o(1, 1, 'a'), 3: o(1, 1, 'a', false), 4: o(5, 5, 'a') }, { 1: o(2900, 350, 'b'), 2: o(1, 1, 'a', false), 3: o(1, 1, 'a'), 4: o(5, 5, 'a') }),
    { campeones: { 222: [['hp', 630, 610], ['Q.cd', '10/9/8', '9/8/7']] }, objetos: { 1: { nombre: 'Cosa', cambios: [['precio', 3000, 2900], ['vida', 300, 350], ['texto', 0, 0]] }, 2: { nombre: 'Cosa', cambios: [['fuera', 0, 0]] }, 3: { nombre: 'Cosa', cambios: [['nuevo', 0, 0]] } } });
  const pool: any = { TOP: [10, 82], BOTTOM: [222, 67, 145] }, d = parcheDemo() as any;
  assert.equal(ponNovedades({ v: 1, parche: 'x' }), false); assert.equal(ponNovedades(d), true); assert.equal(ponNovedades(d), false);
  let n = novedades(pool)!; const de = (k: number) => [...n.TOP, ...n.BOTTOM].find(x => x.campeon === k)!;
  assert.deepEqual([n.compara, de(10).va, de(82).va, de(82).cambia, de(67).va], ['26.23', 'sube', 'igual', false, 'sube']);
  assert.deepEqual(de(10).riot.map(x => x.mejor), [true, true]); assert.deepEqual(de(222).riot, [{ texto: 'Vida: de 630 a 610', mejor: false }]);
  assert.match(de(222).build, /^Ahora lo más normal es Óptica hextech C44, Filo infinito, Huracán de Runaan, en el 36%\. Antes, Filo/); assert.equal(de(222).runas, ''); assert.equal(de(222).objetos[0].mejor, false);
  assert.match(de(10).runas, /^Ahora lo más normal es Ataque intensificado con Brujería/);
  // con pocas partidas no se dice quién sube
  ponNovedades({ ...d, juegan: { ...d.juegan, TOP: { 10: 1200, 82: 1200 } } }); n = novedades(pool)!; assert.equal(de(10).va, 'pronto');
  // Riot ya ha sacado el siguiente y aún no hay partidas
  ponNovedades({ ...d, riot: { ...d.riot, parche: '27.1', antes: '26.24' } }); n = novedades(pool)!; assert.deepEqual([n.parche, n.espera, n.compara, de(10).va, de(10).riot.length], ['27.1', true, '', null, 2]);
  // sin parche anterior guardado, y con basura dentro
  ponNovedades({ ...d, antes: null, riot: { ...d.riot, campeones: { 10: [['raro', 1, 2], 'x', ['hp', {}, 2]] }, objetos: { 1: null } } }); n = novedades(pool)!; assert.deepEqual([n.compara, de(10).va, de(10).riot.length, de(10).cambia], ['', null, 0, false]);
});

test('counters: la tabla completa los cruces sin cifras y no pisa los que las tienen', () => {
  assert.equal(Object.keys(COUNTERS).length, 40); assert.ok(Object.entries(COUNTERS).every(([c, l]) => new Set(l).size === 3 && !l.includes(+c)));
  assert.deepEqual(countersDe(122, 'TOP'), [133, 36, 17]); assert.deepEqual(countersDe(122, 'BOTTOM'), []); assert.ok(counterea(36, 'TOP').includes(122));
  const x = (c: number, rival: number) => recomendar(mesa({ rivales: [riv(rival)] }, { rival, pool: [c, 39] })).find(y => y.campeon === c)!.partes.filter(y => y.clave === 'rival');
  // Renekton contra Yasuo, y Renekton contra Quinn: ninguno tiene cifras
  assert.deepEqual([duelo(58, 157), duelo(58, 133)], [null, null]); assert.ok(x(58, 157)[0].puntos === 4 && /Counter de 157, según/.test(x(58, 157)[0].texto)); assert.equal(x(58, 133)[0].puntos, -4);
  assert.match(x(36, 122)[0].texto, /gana cerca del \d+%, y CherkessADC lo ve igual/); assert.ok(Math.abs(x(36, 122)[0].puntos - (duelo(36, 122)! - 50) * 1.6) < .06); // la tabla no suma encima
  const b = recomendarBaneos({ rol: 'TOP', mio: 58, pool: [58], rivales: CON_PLAN.rivales, fuera: [], partidas: [], puuid: 'a', nombre: c => 'C' + c }); assert.ok(b.some(y => /Es counter de C58/.test(y.motivos[0]) && [133, 240, 98].includes(y.campeon)), JSON.stringify(b));
});
