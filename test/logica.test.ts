import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:https';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { Almacen } from '../src/almacen';
import { evaluar, ganarPerder, lpTotal, lunes, nombreTotal, porCampeon, progreso, rachaMala, sesiones } from '../src/analisis';
import { fuenteDemo, vivoDemo } from '../src/demo';
import { Entrenador, leerDraft } from '../src/entrenador';
import { buscarCliente } from '../src/lcu';
import { formato, METAS } from '../src/metricas';
import { leerPartida } from '../src/partida';
import { contar, repartir } from '../src/roles';
import type { Fuente, Partida, Vivo } from '../src/tipos';
import { objetivos, pistaDe, Seguidor } from '../src/vivo';

const f = fuenteDemo();
const leer = async (id: number, pista?: any) => leerPartida(await f.get(`/lol-match-history/v1/games/${id}`), await f.get(`/lol-match-history/v1/game-timelines/${id}`), 'demo-puuid', pista);
const p = (x: Partial<Partida>): Partida => ({ id: 1, puuid: 'a', fecha: 0, dur: 1800, cola: 420, campeon: 1, rival: 2, rol: 'TOP', gana: true, k: 0, d: 0, a: 0, cs: 0, oro: [], muertes: [],
  metricas: { csMin: 7, cs10: 70, oro15: 0, muertes: 5, muertesLinea: 1, muertesSolo: 1, kp: 50, dano: 22, vision: .7 }, ...x });
const montar = (fuente: Fuente, extra: any = {}) => {
  const almacen = new Almacen(null), capas: (Vivo | null)[] = [], avisos: string[] = [];
  return { almacen, capas, avisos, ent: new Entrenador({ almacen, demo: false, buscar: () => fuente, vivo: async () => vivoDemo(), cambia() {}, overlay: v => capas.push(v), avisar: t => avisos.push(t), ...extra }) };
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
  delete vieja.roles; almacen.datos.partidas.push(vieja);
  await ent.paso(); await esperar(() => !ent.estado().sincronizando && almacen.datos.partidas.length === 48);
  assert.equal(almacen.datos.partidas.filter(x => x.id === 5000).length, 1);
  assert.ok(almacen.datos.partidas.every(x => x.roles!.length === 10)); assert.deepEqual(almacen.datos.rolesRiot[122], ['TOP']);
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
  const srv = createServer({ key: readFileSync(join(c, 'k')), cert: readFileSync(join(c, 'c')) }, (q, r) => {
    const ok = q.headers.authorization === 'Basic ' + Buffer.from('riot:secreta').toString('base64');
    r.writeHead(ok ? 200 : 401); r.end(JSON.stringify({ ruta: q.url }));
  });
  await new Promise<void>(ok => srv.listen(0, '127.0.0.1', ok));
  writeFileSync(join(c, 'lockfile'), `LeagueClient:1:${(srv.address() as any).port}:secreta:https`);
  assert.deepEqual(await buscarCliente(c)!.get('/hola'), { ruta: '/hola' });
  srv.closeAllConnections(); srv.close();
});
