import { buscarCampeon, errores, evaluar, ganarPerder, listaCampeones, llano, lunes, media, MINIMO, nombreTotal, porCampeon, porOrden, progreso, recientes, ventajas, wr, type Nota } from '../src/analisis';
import { CLAVES, CONSEJOS, formato, METRICAS } from '../src/metricas';
import { COLAS } from '../src/partida';
import { ordenDe } from '../src/build';
import { candidatos, DE, esFallo, FALLOS, ganadas, medibles, progreso as avance, veces, type Fallo } from '../src/objetivo';
import { foco } from '../src/repaso';
import { FASES, mediaFases, repartir, type Fase } from '../src/fases';
import { csEsperados } from '../src/vivo';
import { socioDe, sopDe } from '../src/bot';
import { CAPAS, NOMBRES, TAMANOS } from '../src/capas';
import { COLAS_DRAFT, PUESTOS } from '../src/mando';
import { mediaBot, repasarBot } from '../src/repasobot';
import { chequear, resumen } from '../src/chequeo';
import { rivalDe } from '../src/roles';
import { BASTANTES, cambio, otroLunes, PASA, resumir, TEMAS } from '../src/semana';
import type { Baneo, Build, CruceGuia, Despues, Draft, Estado, Guia, Habilidades, Jugada, Leccion, Modo, Novedad, Opcion, ParteNota, Metrica, MiRol, Marca, Partida, Pick, PiezaBuild, Plan, Rol, Runas, Tier, Video } from '../src/tipos';
import { columnas, esc, linea } from './graficas';
import { POOL } from '../src/pool';
import { reloj } from '../src/texto';
import { contraMiElo, BASTAN } from '../src/elo';
import { AVISOS, VOCES } from '../src/voz';
import { conQuien, cuantas, enSesion, resumirSesion, type Con } from '../src/sesion';
import { loQueGana, type Clave } from '../src/ganar';
import { countersDe, DE_QUIEN } from '../src/counters';
import { comparar, enNota, PARTES, POCAS, puntuar, queMide, tendencia, varaDe, type ClaveParte } from '../src/nota';
import { Carrete, type Toma } from './carrete';
import { peores, Visor, type Momento } from './visor';

declare const window: Window & { elo: {
  estado(): Promise<Estado>; accion(q: string, x?: unknown): Promise<{ ok: boolean; error?: string; valor?: any }>; alCambiar(f: (toca: boolean) => void): void; alSonar(f: (muestras: Float32Array, hz: number, volumen: number) => void): void; alCoach(f: (texto: string) => void): void; alAbrir(f: (id: number) => void): void; alDecir(f: (texto: string, volumen: number, ritmo: number) => void): void } };

type Vista = 'inicio' | 'partidas' | 'draft' | 'campeones' | 'coach' | 'semana' | 'ajustes';
const VISTAS: Record<Vista, string> = { inicio: 'Inicio', partidas: 'Partidas', draft: 'Draft', campeones: 'Campeones', coach: 'Coach', semana: 'Semana', ajustes: 'Ajustes' };
const ROLES: Record<Rol, string> = { TOP: 'Top', JUNGLE: 'Jungla', MIDDLE: 'Mid', BOTTOM: 'ADC', UTILITY: 'Support' };
const ANIMOS = ['', 'Fatal', 'Mal', 'Normal', 'Bien', 'Genial'];

let e: Estado;
let vista: Vista = 'inicio', rol: MiRol | null = null, cola = 'solo', metrica: Metrica = 'csMin', abierta: number | null = null;
let dMio = 0, dRival = 0, dSocio = 0, dSop = 0, sucio = false, pendiente = false, repasada = 0, busca = '';
const visor = new Visor(), carrete = new Carrete();
let muertes: { partida?: number; rival?: number; causa?: string } | null = null; // qué muertes se están viendo seguidas
let cambiando = 0, para: Opcion[] = [], buscaObj = ''; // el objeto de la build que estás cambiando y lo que cabe en su hueco
let gMio = 0, gRival = 0, guia: Guia | null = null; // el campeón que estás estudiando y contra quién
let charla = 'general', borrador = '', loQueVe = ''; // con el coach: de qué habláis, lo que estás escribiendo y lo que se le manda
let atras = 0; // semanas hacia atrás en el resumen
let suelto = ''; // vídeo abierto de una partida que no está en el historial
const abiertos = new Set<string>();
const quitados: Record<MiRol, number[]> = { TOP: [], BOTTOM: [] }; // los campeones que has quitado, para poder deshacer
let dibujos: ((el: HTMLElement) => void)[] = [];
/** Lo que has abierto o cerrado tú. Se recuerda entre sesiones, menos lo del draft, que va por momentos */
const pliegues = new Map<string, boolean>((() => { try { return JSON.parse(localStorage.getItem('pliegues') ?? '[]'); } catch { return []; } })());

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const fecha = (t: number) => new Date(t).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
const hora = (t: number) => new Date(t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
const pct = (n: number | null) => n == null ? '–' : Math.round(n) + '%';
const campeon = (id: number | null) => id ? e.campeones[id]?.nombre ?? `Campeón ${id}` : 'sin rival';
const cara = (id: number | null) => `<span class="cara" aria-hidden="true">${esc(id ? campeon(id).slice(0, 2) : '?')}${id && !e.demo ? `<span class="trama"><img src="champ://c${id}/" alt=""></span>` : ''}</span>`;
const boton = (a: string, v: string | number, t: string, clase = 'accion', extra = '') => `<button type="button" class="${clase}" data-a="${a}" data-v="${esc(v)}" ${extra}>${t}</button>`;
const opciones = (l: [string, string][], v: string) => l.map(([k, t]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(t)}</option>`).join('');
const titulo = (t: string) => `<h1><span class="banda">${t}</span><span class="cursor" aria-hidden="true"></span></h1>`;
const vacio = (t: string) => `<p class="vacio">${t}</p>`;
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** Un bloque que se abre y se cierra; plegado enseña su título y una línea con lo que hay dentro */
const pliegue = (k: string, t: string, asoma: string, html: string, abre = false) => html && `<details class="pliegue" data-p="${esc(k)}" data-de="${abre ? 1 : 0}" ${pliegues.get(k) ?? abre ? 'open' : ''}><summary><h2>${t}</h2><span>${esc(asoma)}</span></summary><div>${html}</div></details>`;
/** Lo mismo con un panel ya hecho: su título pasa a ser el del pliegue */
function plegar(k: string, asoma: string, html: string, abre = false) {
  const h = html.match(/<h2>(.*?)<\/h2>/s);
  return h ? pliegue(k, h[1], asoma, html.replace(h[0], ''), abre) : html;
}

function grafica(nombre: string, f: (el: HTMLElement) => void, tabla: [string, string][], cabeza: [string, string]) {
  dibujos.push(f);
  return `<div class="grafica" data-titulo="${esc(nombre)}"></div>
    <details data-k="${esc(nombre)}" ${abiertos.has(nombre) ? 'open' : ''}><summary>Ver en tabla</summary><table><thead><tr><th>${cabeza[0]}</th><th>${cabeza[1]}</th></tr></thead>
    <tbody>${tabla.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody></table></details>`;
}

const enCola = (p: Partida) => cola === 'todas' || p.cola === 420 || (cola === 'ranked' && p.cola === 440);
function rolActual(): MiRol {
  if (rol) return rol;
  const n = (r: Rol) => e.partidas.filter(p => p.rol === r).length;
  return n('BOTTOM') > n('TOP') ? 'BOTTOM' : 'TOP';
}
const mias = () => recientes(e.partidas.filter(p => p.rol === rolActual() && enCola(p)));

const filtros = () => `<div class="filtros">
  <div class="grupo" role="group" aria-label="Rol">${(['TOP', 'BOTTOM'] as MiRol[]).map(r => boton('rol', r, ROLES[r], 'accion', `aria-pressed="${r === rolActual()}"`)).join('')}</div>
  <div class="grupo" role="group" aria-label="Cola">${[['solo', 'SoloQ'], ['ranked', 'Rankeds'], ['todas', 'Todas']].map(([k, t]) => boton('cola', k, t, 'accion', `aria-pressed="${k === cola}"`)).join('')}</div></div>`;

const casilla = (n: Nota, elegible = false) => `<li class="${n.dist >= 0 ? 'cumple' : ''} ${elegible && n.metrica === metrica ? 'mira' : ''}">${elegible ? `<button type="button" data-a="verMetrica" data-v="${n.metrica}" aria-pressed="${n.metrica === metrica}" aria-label="Ver ${METRICAS[n.metrica].nombre} partida a partida"></button>` : ''}<span>${METRICAS[n.metrica].corto}</span><b>${formato(n.metrica, n.valor)}</b><span>${n.dist >= 0 ? 'Cumplida' : 'Falta'}, meta ${METRICAS[n.metrica].menos ? '≤' : '≥'} ${formato(n.metrica, n.meta)}</span></li>`;

const sesionDeHoy = () => { const c = cuantas(e.partidas); return { ...enSesion(e.partidas, Date.now(), e.sesion, e.ajustes.derrotas, c.n), porque: c }; };
const cuentaDe = (c: Con) => `ganas ${c.ganadas} de ${c.n}`;
/** Con quién, qué y cuántas */
function planDeHoy(x: ReturnType<typeof sesionDeHoy>) {
  const r = rolActual(), c = conQuien(e.partidas.filter(p => p.rol === r && enCola(p)), e.ajustes.pool[r], Date.now()), o = e.objetivos[r], F = o && esFallo(o.clave) ? FALLOS[o.clave] : null, { datos } = x.porque;
  return `<ul class="casillas tres hoy"><li><span>Juega</span><b>${c.bueno ? esc(campeon(c.bueno.campeon)) : 'Lo tuyo'}</b><span>${c.bueno ? `Últimamente ${cuentaDe(c.bueno)}.` : 'Con ninguno llevas 5 recientes que vayan bien: tira del que más controles.'}${c.reserva ? ` Si no puedes, ${esc(campeon(c.reserva.campeon))}: ${cuentaDe(c.reserva)}.` : ''}${c.deja ? ` Hoy deja a ${esc(campeon(c.deja.campeon))}: ${cuentaDe(c.deja)}.` : ''}</span></li>
  <li><span>Practica</span><b>${F ? F.nombre : 'Aún nada'}</b><span>${F ? 'Solo eso. Lo demás, como siempre.' : 'El objetivo sale solo cuando haya partidas repasadas.'}</span></li>
  <li><span>Para en</span><b>${plural(x.tope, 'partida', 'partidas')}</b><span>${x.tuyo ? 'Las que has elegido tú.' : datos ? `Hasta ahí ganas el ${pct(datos.antes)}; las siguientes, el ${pct(datos.despues)} de ${datos.nDespues}.` : 'Tus partidas no dicen que bajes a partir de ninguna. Es por poner un final.'} O antes, si pierdes ${e.ajustes.derrotas === 1 ? 'una' : `${e.ajustes.derrotas} seguidas`}.</span></li></ul>`;
}
const elegirTope = (x: ReturnType<typeof sesionDeHoy>) => `<label class="tope">Cuántas hoy<select data-c="tope">${opciones([...new Set([1, 2, 3, 4, 5, 6, 8, x.tope, x.juegos.length + 1])].filter(n => n <= 12 && (x.que === 'antes' || x.que === 'acabada' || n > x.juegos.length || n === x.tope)).sort((a, b) => a - b).map(n => [String(n), String(n)]), String(x.tope))}</select></label>`;
function resumenSesion(l: Partida[]) {
  const s = resumirSesion(l, e.partidas, e.rangos[e.puuid] ?? [], e.objetivos), cambio = (t: string, c: NonNullable<typeof s.mejor>) => `<li><b>${t}</b><div><b>${METRICAS[c.metrica].nombre}: ${formato(c.metrica, c.hoy)}</b><span>Lo normal en ti es ${formato(c.metrica, c.antes)}.</span></div></li>`;
  const filas = [s.objetivo ? `<li><b>${s.objetivo.bien * 2 >= s.objetivo.de ? '+' : '!'}</b><div><b>${s.objetivo.nombre}: ${s.objetivo.bien} de ${s.objetivo.de}</b><span>Es tu objetivo.</span></div></li>` : '', s.mejor ? cambio('+', s.mejor) : '', s.peor ? cambio('!', s.peor) : '',
    s.repite ? `<li><b>!</b><div><b>Se ha repetido en ${s.repite.en} de ${s.repite.de}: ${s.repite.fallo in FALLOS ? FALLOS[s.repite.fallo].cuenta : ''}</b><span>${FALLOS[s.repite.fallo].regla}</span></div></li>` : ''].join('');
  return `<ul class="chapas juegos">${l.map((p, i) => `<li>${boton('abrir', p.id, `${cara(p.campeon)}<span class="${p.gana ? 'inv' : ''}">${p.gana ? 'Ganada' : 'Perdida'}</span>`, 'accion', `aria-label="Partida ${i + 1} con ${esc(campeon(p.campeon))}, ${p.gana ? 'ganada' : 'perdida'}. Abrirla"`)}</li>`).join('')}</ul>
  <p>${s.ganadas} de ${s.n} ganadas${s.lp == null ? '' : `, <b>${s.lp > 0 ? '+' : s.lp < 0 ? '−' : ''}${Math.abs(s.lp)} LP</b>`}.</p>${filas ? `<div class="lecciones"><ul>${filas}</ul></div>` : ''}`;
}
/** Lo primero de Inicio: qué hacer hoy, cómo va y cuándo parar */
function panelSesion() {
  const x = sesionDeHoy(), van = x.juegos.length, G = x.juegos.filter(p => p.gana).length, acabar = boton('sesionFuera', '', 'Acabar por hoy');
  if (x.que === 'antes') return `<section class="panel sesion"><div class="cab"><h2>Plan de hoy</h2>${elegirTope(x)}</div>${planDeHoy(x)}</section>`;
  if (x.que === 'acabada') return `<section class="panel sesion"><h2>Tu última sesión</h2>${resumenSesion(x.juegos)}<h3>Para la siguiente</h3>${planDeHoy(x)}</section>`;
  if (x.que === 'parar') return `<section class="panel sesion"><div class="cab"><div><h2>${x.motivo === 'racha' ? `<span class="inv">${plural(x.seguidas, 'derrota', 'derrotas')} seguidas</span>: para aquí` : `<span class="inv">Van ${van} de ${x.tope}</span>: hasta aquí por hoy`}</h2><p>${x.motivo === 'racha' ? 'Si quieres seguir, descansa antes un rato largo. La cola sigue ahí.' : 'Es lo que tocaba. Si vas a jugar otra, que sea porque estás bien, no para recuperar.'}</p></div><div class="grupo">${acabar}</div></div>${resumenSesion(x.juegos)}${elegirTope(x)}</section>`;
  return `<section class="panel sesion"><div class="cab"><div><h2>Sesión: van ${van} de ${x.tope}</h2><p>${G} ${G === 1 ? 'ganada' : 'ganadas'}.${x.seguidas ? ` Vienes de perder ${x.seguidas === 1 ? 'una' : x.seguidas}: a la siguiente, sin prisa.` : ''}</p></div><div class="grupo">${acabar}</div></div>${planDeHoy(x)}${elegirTope(x)}</section>`;
}

function sinPartidas() {
  return vacio(!e.conectado && !e.partidas.length ? 'Abre el cliente del LoL e inicia sesión: tus partidas entran solas. Si no lo encuentra, elige su carpeta en Ajustes.'
    : e.sincronizando ? 'Leyendo tu historial…' : `No hay partidas de ${ROLES[rolActual()]} en esta cola. Prueba con otro filtro.`);
}

function inicio() {
  const r = e.rangos[e.puuid] ?? [], ult = r.at(-1), r_ = rolActual(), todas = mias(), p = todas.slice(0, 20), metas = e.ajustes.metas[r_];
  const cab = titulo(ult ? esc(nombreTotal(ult.total)) : 'Sin rango') +
    `<p class="sub"><span class="banda">${ult && ult.total < 2800 ? `${ult.lp} LP. ` : ''}${p.length ? `${pct(wr(p))} ganadas en ${p.length === 1 ? 'tu última partida' : `tus últimas ${p.length}`} de ${ROLES[r_]}` : ''}</span></p>${filtros()}`;
  if (!p.length) return cab + sinPartidas();
  const notas = evaluar(p, metas), foco = notas[0];
  const gp = ganarPerder(todas), v = ventajas(todas), orden = porOrden(e.partidas.filter(enCola));
  const serie = todas.slice(0, 30).reverse().filter(x => x.metricas[metrica] != null), M = METRICAS[metrica];
  const lp = r.slice(-60);
  const ventaja = (t: string, x: { n: number; wr: number | null }) => `<li><span>${t}</span><b>${pct(x.wr)}</b><span>${plural(x.n, 'partida', 'partidas')}</span></li>`;

  const pasada = resumir(e, r_, otroLunes(lunes(Date.now()), -1));
  const listo = pasada.n >= BASTANTES && e.semanaVista < lunes(Date.now()) ? `<section class="panel"><div class="cab"><div><h2>Tu semana, resumida</h2><p>${plural(pasada.n, 'partida', 'partidas')} de ${ROLES[r_]}, ${pasada.ganadas} ganadas. Mira en qué has mejorado y qué toca ahora.</p></div>${boton('verSemana', '', 'Ver resumen')}</div></section>` : '';
  const claves = loQueGana(todas, e.partidas.filter(enCola), r_), fallan = notas.filter(n => n.dist < 0).length, elo = contraMiElo(todas.slice(0, 40)), fases = mediaFases(todas.slice(0, 40), metas);
  return cab + panelSesion() + `
  ${panelObjetivo(r_) || `<section class="panel foco">${foco.dist < 0 ? `<div><h2>Tu foco: ${METRICAS[foco.metrica].nombre}</h2><p>${CONSEJOS[r_][foco.metrica]}</p></div>
    <p class="actual"><span class="pct">${formato(foco.metrica, foco.valor)}</span>Meta: ${formato(foco.metrica, foco.meta)}</p>` : '<div><h2>Cumples todas tus metas</h2><p>Súbelas un poco en Ajustes para seguir apretando.</p></div>'}</section>`}
  ${panelUltima(todas[0])}
  ${panelClaves(claves, r_)}
  ${listo}${avisoParche(r_)}${avisoChequeo()}
  <h2 class="banda aparte">Tus números</h2>
  ${panelNotasSeguidas(todas, r_)}
  ${pliegue('medias', 'Tus medias', fallan ? `Te faltan ${fallan} de ${notas.length}. La que más, ${METRICAS[foco.metrica].corto}` : 'Cumples todas tus metas', `<section><p>De peor a mejor. Pulsa una y la ves partida a partida.</p><ul class="casillas">${notas.map(n => casilla(n, true)).join('')}</ul></section>
  <section class="panel"><div class="cab"><h2>Partida a partida</h2><select data-c="metrica" aria-label="Métrica">${opciones(CLAVES.map(m => [m, METRICAS[m].nombre]), metrica)}</select></div>
    ${serie.length ? `<p class="leyenda"><i></i>Victoria <i class="hueco"></i>Derrota</p>` + grafica(`${M.nombre}, partida a partida`, el => linea(el, { bolas: true, cero: M.signo, fmt: n => formato(metrica, n), ref: { y: metas[metrica], nombre: `Meta ${formato(metrica, metas[metrica])}` },
      puntos: serie.map(x => ({ y: x.metricas[metrica]!, hueco: !x.gana, eje: fecha(x.fecha), globo: `${fecha(x.fecha)}, ${campeon(x.campeon)}: ${formato(metrica, x.metricas[metrica])}, ${x.gana ? 'victoria' : 'derrota'}` })) }),
      serie.map(x => [`${fecha(x.fecha)}, ${campeon(x.campeon)}, ${x.gana ? 'victoria' : 'derrota'}`, formato(metrica, x.metricas[metrica])]), ['Partida', M.corto]) : vacio('Sin datos de esta métrica.')}</section>`)}
  ${plegar('elo', !elo ? 'Faltan partidas' : elo.filas[0].dist < -.3 ? `Donde más te sacan: ${METRICAS[elo.filas[0].metrica].corto}` : 'No te sacan en nada', panelElo(todas.slice(0, 40), r_))}
  ${pliegue('minions', 'Minions', !fases ? 'Faltan partidas' : fases.fases[0].pierde >= 2 ? `Lo que más, ${FASES[fases.fases[0].fase].nombre.toLowerCase()}: ${seVan(fases.fases[0].pierde)} por partida` : 'Vas a tu meta', panelMinions(todas.slice(0, 40), r_))}
  ${r_ === 'BOTTOM' ? pliegue('bot', 'Tu línea de bot', 'Cómo mueres, si cumples el plan y qué supports te cuestan', panelBotMedia(todas.slice(0, 40))) : ''}
  ${pliegue('lp', 'LP y sesiones', lp.length > 1 ? `${lp.at(-1)!.total >= lp[0].total ? '+' : '−'}${Math.abs(lp.at(-1)!.total - lp[0].total)} LP desde el ${fecha(lp[0].fecha)}` : 'Aún sin cambios de LP apuntados', `<div class="dos">
  <section class="panel"><h2>LP en SoloQ</h2>${lp.length > 1 ? grafica('LP en SoloQ', el => linea(el, { fmt: nombreTotal, paso: 100, margen: 118, puntos: lp.map(x => ({ y: x.total, eje: fecha(x.fecha), globo: `${fecha(x.fecha)}: ${nombreTotal(x.total)}, ${x.total % 100} LP` })) }),
      lp.map(x => [`${fecha(x.fecha)} ${hora(x.fecha)}`, `${nombreTotal(x.total)}, ${x.total % 100} LP`]), ['Fecha', 'Rango']) : vacio('Se apunta cada vez que cambian tus LP con la app abierta. Vuelve después de unas partidas.')}</section>
  <section class="panel"><h2>Según cuántas llevas seguidas</h2>${grafica('Victorias según la partida de la sesión', el => columnas(el, orden.map(o => ({ nombre: o.nombre, v: o.wr, pie: `${o.n} part.` })), { y: 50, nombre: '50%' }),
      orden.map(o => [`${o.nombre} (${plural(o.n, 'partida', 'partidas')})`, pct(o.wr)]), ['Partida de la sesión', 'Ganadas'])}</section>
  </div>`)}
  ${pliegue('gp', 'Cuando ganas y cuando pierdes', gp ? `Lo que más cambia: ${METRICAS[gp[0].metrica].corto}` : 'Faltan partidas', `<div class="dos">
  <section class="panel"><h2>Tus medias en cada caso</h2>${gp ? `<table><thead><tr><th>Media</th><th>Ganas</th><th>Pierdes</th></tr></thead><tbody>${gp.slice(0, 6).map(x => `<tr><td>${METRICAS[x.metrica].corto}</td><td>${formato(x.metrica, x.gana)}</td><td>${formato(x.metrica, x.pierde)}</td></tr>`).join('')}</tbody></table>
    <p class="pie">Ordenado por diferencia. Ojo: parte es consecuencia de ir ganando, no la causa.</p>` : vacio(`Hacen falta al menos ${MINIMO} victorias y ${MINIMO} derrotas.`)}</section>
  <section class="panel"><h2>Qué haces con la ventaja</h2><p>Partidas ganadas según el oro contra tu rival de línea al 15.</p><ul class="casillas tres">${ventaja('Delante (+500)', v.delante)}${ventaja('Igualado', v.igual)}${ventaja('Detrás (−500)', v.detras)}</ul></section>
  </div>`)}`;
}

const avisoParche = (r: MiRol) => { const n = e.novedades; return n && e.parcheVisto !== n.parche && tocados(r).length ? `<section class="panel"><div class="cab"><div><h2>Qué te cambia el ${esc(n.parche)}</h2><p>${esc(enCorto(r))}</p></div>${boton('verParche', '', 'Ver los cambios')}</div></section>` : ''; };
/** Tus muertes con vídeo, de la partida más nueva a la más vieja */
/** La última, en dos líneas */
function panelUltima(p: Partida) {
  const o = objetivoEn(p), n = o ? veces(p, o.clave) : 0, x = !o && p.repaso?.hay ? foco(p.repaso, []) : null, peor = o && p.repaso?.mal.filter(j => j.clave === o.clave).sort((a, b) => b.peso - a.peso)[0];
  return `<section class="panel"><div class="cab"><div><h2>Tu última partida: <span class="${p.gana ? 'inv' : ''}">${p.gana ? 'Victoria' : 'Derrota'}</span></h2><p>${esc(campeon(p.campeon))} contra ${esc(campeon(p.rival))}, ${p.k}/${p.d}/${p.a}, ${fecha(p.fecha)}.</p>
  ${(x => x ? `<p><b>Tu nota: ${enNota(x.nota)}.</b> ${alLado(x)}</p>` : '')(laNota(p))}
  ${o ? `<p>${n ? `<b>El objetivo no salió.</b> ${peor ? `Minuto ${reloj(peor.t)}: ${esc(peor.texto)}` : ''}` : '<b>Objetivo cumplido.</b> No te pasó ni una vez.'}</p>` : x ? `<p><b>Lo que más te costó.</b> Minuto ${reloj(x.jugada.t)}: ${esc(x.jugada.texto)}</p>` : ''}</div><div class="grupo">${botonExpres(p)}${boton('abrir', p.id, 'Ver el repaso')}</div></div></section>`;
}
/** Qué separa tus ganadas de tus perdidas */
function panelClaves(l: Clave[], r: MiRol) {
  const [x, ...resto] = l, actual = e.objetivos[r]?.clave, barra = (t: string, v: number, n: number) => `<li><span>${t}</span><b>${pct(v)}</b><div class="avance" style="--p:${v}%"><i></i></div><small>${Math.round(v * n / 100)} de ${n}</small></li>`;
  const poner = (c: Clave) => c.claro && c.fallo && c.fallo !== actual ? boton('ponObjetivo', c.fallo, 'Ponerlo de objetivo') : '';
  if (!x) return `<section class="panel"><h2>Qué te hace ganar</h2><p>Aún no hay nada que se repita lo bastante como para fiarse. Con unas 40 partidas de ${ROLES[r]} suele salir algo.</p></section>`;
  return `<section class="panel claves"><div class="cab"><h2>Qué te hace ganar</h2>${poner(x)}</div>
  <div class="mitades"><div><p class="grande">Cuando ${esc(x.cuando)}, ganas el <b class="inv">${pct(x.si)}</b>. Cuando no, el <b class="inv">${pct(x.no)}</b>.</p><p>${x.fallo && x.fallo === actual ? 'Es justo tu objetivo. ' : ''}${esc(x.consejo)}</p></div>
  <ul class="errores">${barra('Cuando te pasa', x.si, x.nSi)}${barra('Cuando no', x.no, x.nNo)}</ul></div>
  ${x.claro ? '' : '<p class="pie">Con las partidas que hay es solo una pista: puede ser casualidad.</p>'}
  ${resto.length ? `<table><thead><tr><th>Cuando…</th><th>Ganas</th><th>Si no</th><th></th></tr></thead><tbody>${resto.map(c => `<tr><td>${esc(c.cuando)}</td><td>${pct(c.si)} de ${c.nSi}</td><td><b>${pct(c.no)}</b> de ${c.nNo}</td><td>${c.fallo && c.fallo === actual ? 'Tu objetivo' : c.claro ? poner(c) : 'Pista'}</td></tr>`).join('')}</tbody></table>` : ''}
  <p class="pie">De tus últimas ${Math.max(...l.map(c => c.nSi + c.nNo))} partidas que pasan del 15. Que vayan juntas no asegura que una cosa cause la otra, así que he dejado fuera lo que casi siempre viene de ir perdiendo.</p></section>`;
}
function tomas(x: { partida?: number; rival?: number; causa?: string } = {}): Toma[] {
  return recientes(e.partidas.filter(p => e.videos[p.id] && (!x.partida || p.id === x.partida) && (!x.rival || p.rival === x.rival))).flatMap(p => p.muertes.flatMap((m): Toma[] => {
    const clip = e.videos[p.id].clips.find(c => m.t >= c.de && m.t <= c.de + c.dur), j = p.repaso?.mal.find(j => Math.abs(j.t - m.t) <= 3);
    return clip ? [{ clave: String(p.id), t: m.t, clip, cab: `${campeon(p.campeon)} contra ${campeon(p.rival)}`, texto: j?.texto ?? (m.solo ? 'Mueres en 1 contra 1.' : 'Mueres.'), consejo: j?.consejo ?? '', causa: j && esFallo(j.clave) ? FALLOS[j.clave].nombre : m.solo ? 'En 1 contra 1' : 'Otras' }] : [];
  })).filter(t => !x.causa || t.causa === x.causa).slice(0, 40);
}
const botonMuertes = (x: { partida?: number; rival?: number }, t: string) => { const n = tomas(x).length; return n ? boton('muertes', JSON.stringify(x), `${t} (${n})`) : ''; };
function detalleMuertes() {
  const x = muertes!, todas = tomas({ ...x, causa: undefined }), l = tomas(x), causas = new Map<string, number>();
  for (const t of todas) causas.set(t.causa, (causas.get(t.causa) ?? 0) + 1);
  return `${boton('volver', '', '← Partidas')}${titulo('Tus muertes')}<p class="sub"><span class="banda">${x.rival ? `Contra ${esc(campeon(x.rival))}` : x.partida ? 'De una partida' : 'De tus partidas grabadas'}, una detrás de otra</span></p>
  ${causas.size > 1 ? `<div class="chapas">${boton('causa', '', `Todas (${todas.length})`, 'accion', `aria-pressed="${!x.causa}"`)}${[...causas].sort((a, b) => b[1] - a[1]).map(([c, n]) => boton('causa', c, `${esc(c)} (${n})`, 'accion', `aria-pressed="${x.causa === c}"`)).join('')}</div>` : ''}
  ${l.length ? `<section class="panel"><div id="carrete"></div><div class="cab"><p class="pie">Cada una empieza 15 segundos antes. Teclas: espacio, N (siguiente) y P (anterior).</p><div class="grupo">${boton('tomaClip', '', 'Guardar este clip')}${boton('tomaAbrir', '', 'Abrir la partida')}</div></div>
  <ul class="tomas">${l.map((t, i) => `<li>${boton('toma', i, reloj(t.t), 'accion hora', `data-globo="${esc(`${t.cab}. ${t.texto}`)}" aria-label="${esc(`${t.cab}, minuto ${reloj(t.t)}`)}"`)}</li>`).join('')}</ul></section>` : vacio('No hay ninguna con vídeo.')}`;
}
const marcarToma = (i: number) => document.querySelectorAll('.tomas button').forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
carrete.alCambiar = marcarToma;

/** Tú contra los que te ponen delante, en las mismas partidas */
function panelElo(l: Partida[], r: MiRol) {
  const x = contraMiElo(l), ult = (e.rangos[e.puuid] ?? []).at(-1);
  if (!x) return `<section class="panel"><h2>Tú contra tu elo</h2>${vacio(`Hacen falta ${BASTAN} partidas con los datos de tu rival. Las que ya tenías se vuelven a leer solas al abrir el cliente del LoL.`)}</section>`;
  const peor = x.filas[0], mejor = x.filas.at(-1)!, M = (c: typeof peor) => METRICAS[c.metrica];
  return `<section class="panel"><div class="cab"><div><h2>Tú contra tu elo${ult ? `: ${esc(nombreTotal(ult.total))}` : ''}</h2><p>Tus rivales de línea en tus últimas ${x.n} partidas de ${ROLES[r]}, que son los que hay a tu nivel.</p></div>${x.filas.some(f => f.gana != null) ? boton('metasElo', r, 'Ponerme sus medias de meta', 'accion', 'data-globo="Las que hacen cuando te ganan. Cambia tus metas de este rol"') : ''}</div>
  <table><thead><tr><th>Media</th><th>Tú</th><th>Ellos</th><th>Ellos cuando te ganan</th></tr></thead><tbody>${x.filas.map(f => `<tr><td>${M(f).corto}</td><td><b class="${f.dist > .3 ? 'gana' : ''}">${formato(f.metrica, f.yo)}</b></td><td><b class="${f.dist < -.3 ? 'gana' : ''}">${formato(f.metrica, f.ellos)}</b></td><td>${formato(f.metrica, f.gana)}</td></tr>`).join('')}</tbody></table>
  <p class="consejo">${peor.dist < -.3 ? `<b>Donde más te sacan: ${M(peor).nombre}.</b> ${CONSEJOS[r][peor.metrica]}` : '<b>No te sacan en nada.</b> Sube tus metas.'}${mejor.dist > .3 ? ` Donde más les sacas: ${M(mejor).nombre}.` : ''}</p></section>`;
}
/** Los diez, el tuyo a la izquierda. Solo en partida */
function panelDiez() {
  const l = e.jugadores ?? [];
  if (!l.length) return '';
  const lado = (mio: boolean) => `<table class="equipo diez"><thead><tr><th>${mio ? 'Tu equipo' : 'El suyo'}</th><th>Rango</th><th>Con él</th></tr></thead><tbody>${l.filter(j => j.mio === mio).map(j => `<tr><td><div class="quien">${cara(j.campeon)}<span>${esc(campeon(j.campeon))}${j.yo ? ' (tú)' : ''}${j.notas.length ? `<br><b>${esc(j.notas.join(', '))}</b>` : ''}</span></div></td><td>${j.oculto ? 'Oculto' : esc(j.rango) || (j.yo ? '' : j.n ? 'Sin rango' : 'Sin datos')}</td><td>${j.n ? `${j.con} de ${j.n}${j.gana == null ? '' : `, ${j.gana}%`}` : ''}</td></tr>`).join('')}</tbody></table>`;
  return `<section class="panel"><h2>Los diez</h2><div class="mitades">${lado(true)}${lado(false)}</div><p class="pie">«Con él» son las que ha jugado con ese campeón de sus últimas 20, y cuántas gana. Los perfiles ocultos no se miran y no se guarda nada.</p></section>`;
}
/** Qué habilidad subir en cada nivel */
function panelHabilidades(mio: number, h = e.habilidades) {
  if (!mio || h?.campeon !== mio) return '';
  return `<section class="panel"><h2>Qué subir: ${[...h.maximo].join(' > ')}</h2><p>Empieza ${[...h.empieza].join(', ')}. La R, siempre que puedas.</p>
  <table class="subir"><thead><tr><th>Nivel</th>${[...h.orden].map((_, i) => `<th>${i + 1}</th>`).join('')}</tr></thead><tbody>${['Q', 'W', 'E', 'R'].map(t => `<tr><th>${t}</th>${[...h.orden].map(x => `<td>${x === t ? `<b class="gana">${t}</b>` : ''}</td>`).join('')}</tr>`).join('')}</tbody></table>
  <p class="pie">${h.vistas ? `Es lo que más sube la gente en ${plural(h.vistas, 'partida tuya', 'partidas tuyas')} con este campeón.` : 'Lo más normal en los últimos parches.'} En partida te lo dice el overlay, y si subes otra cosa se adapta.</p></section>`;
}
/** Quién es el de delante. Solo en partida */
function panelFicha() {
  const f = e.ficha;
  if (!f) return '';
  return `<section class="panel ficha"><h2>Tu rival: ${esc(campeon(f.campeon))}${f.rango ? `, ${esc(f.rango)}` : ''}</h2>${f.oculto ? '<p>Tiene el perfil oculto, así que no lo miro.</p>' : f.frases.map(t => `<p>${esc(t)}</p>`).join('') || '<p>No hay partidas suyas para sacar nada.</p>'}<p class="pie">Sale de su historial en el cliente. No se guarda.</p></section>`;
}
const vozEs = () => speechSynthesis.getVoices().filter(v => /^es/i.test(v.lang)).sort((a, b) => Number(/ES$/i.test(b.lang)) - Number(/ES$/i.test(a.lang)))[0];
speechSynthesis.getVoices(); // la primera vez viene vacía: así ya están cuando haga falta
function decir(t: string, volumen: number, ritmo: number) {
  const x = new SpeechSynthesisUtterance(t), v = vozEs();
  x.lang = 'es-ES'; x.volume = volumen / 100; x.rate = ritmo / 100; if (v) x.voice = v;
  // si va con retraso, lo que quedaba por decir ya no vale
  if (speechSynthesis.pending) speechSynthesis.cancel();
  speechSynthesis.speak(x);
}
// la natural llega ya hecha: se dice una y, si se juntan varias, solo la última
let audio: AudioContext | null = null, sonando: AudioBufferSourceNode | null = null, luego: (() => void) | null = null;
function callar() { luego = null; sonando?.stop(); speechSynthesis.cancel(); }
function sonar(m: Float32Array, hz: number, volumen: number) {
  const ya = () => {
    audio ??= new AudioContext();
    const b = audio.createBuffer(1, m.length, hz), s = audio.createBufferSource(), g = audio.createGain();
    b.copyToChannel(new Float32Array(m), 0); g.gain.value = volumen / 100; s.buffer = b; s.connect(g).connect(audio.destination);
    sonando = s; s.onended = () => { if (sonando !== s) return; sonando = null; const x = luego; luego = null; x?.(); };
    void audio.resume(); s.start();
  };
  if (sonando) luego = ya; else ya();
}
function comoVaLaVoz() {
  const l = e.locutor;
  if (!l || e.ajustes.vozQuien < 0) return '';
  return { no: 'Es una voz natural que funciona en tu PC, sin internet. Se baja una vez, 122 MB, al marcar un aviso o pulsar «Oír».', bajando: `Bajando la voz, ${l.pct}%. Mientras tanto habla la de Windows.`, abriendo: 'Preparando la voz. Tarda un poco.',
    lista: '', falla: 'No he podido bajar la voz, así que habla la de Windows. Pulsa «Oír» para volver a probar.' }[l.que];
}
function panelVoz() {
  const a = e.ajustes;
  return `<section class="panel"><div class="cab"><div><h2>Avisos por voz</h2><p>Te los dice en partida para que no tengas que mirar. Marca los que quieras y pulsa «Oír» para escuchar un ejemplo.</p></div><div class="grupo">${boton('vozTodo', 1, 'Marcar todos')}${boton('vozTodo', 0, 'Ninguno')}</div></div>
  <form data-auto="voz">${Object.entries(AVISOS).map(([k, [t]]) => `<div class="aviso"><label class="marca"><input type="checkbox" name="${k}" ${a.voz.includes(k) ? 'checked' : ''}><span>${t}</span></label>${boton('probarVoz', k, 'Oír', 'accion', `aria-label="Oír un ejemplo: ${esc(t)}"`)}</div>`).join('')}
  <label>Voz<select name="vozQuien">${opciones(VOCES, String(a.vozQuien))}</select></label>${comoVaLaVoz() && `<p role="status">${comoVaLaVoz()}</p>`}
  <div class="mitades"><label>Volumen (%)<input name="vozVol" type="number" min="0" max="100" required value="${a.vozVol}"></label><label>Velocidad<select name="vozRitmo">${opciones([['90', 'Tranquila'], ['110', 'Normal'], ['135', 'Rápida'], ['160', 'Muy rápida']], String(a.vozRitmo))}</select></label></div></form>
  <p class="pie">Los dice de uno en uno, primero lo que más corre. Todo sale de lo que ya enseña el juego y de tu plan.</p></section>`;
}

function partidas() {
  if (muertes) return detalleMuertes();
  const l = recientes(e.partidas.filter(enCola)).slice(0, 100);
  if (suelto && e.videos[suelto]) return detalleSuelto(suelto);
  if (abierta != null) { const p = e.partidas.find(x => x.id === abierta); if (p) return detalle(p); abierta = null; }
  const notas = new Map((['TOP', 'BOTTOM'] as MiRol[]).flatMap(r => notasDe(l, r)).map(x => [x.p.id, enNota(x.nota)]));
  return titulo('Partidas') + filtros().replace(/<div class="grupo" role="group" aria-label="Rol">.*?<\/div>/s, '') + ((b => b && `<p class="expres">${b}</p>`)(botonMuertes({}, 'Ver tus últimas muertes seguidas'))) + (l.length ? `<ul class="lista">${l.map(p => `<li>${boton('abrir', p.id,
    `${cara(p.campeon)}<span class="res ${p.gana ? 'inv' : ''}">${p.gana ? 'Victoria' : 'Derrota'}</span><span><b>${esc(campeon(p.campeon))}</b> contra ${esc(campeon(p.rival))}</span><span>${p.rol ? ROLES[p.rol] : '–'}</span><span class="suNota">${notas.has(p.id) ? `Nota <b>${notas.get(p.id)}</b>` : '<span aria-label="Sin nota">–</span>'}</span><span>${p.k}/${p.d}/${p.a}</span><span>${formato('csMin', p.metricas.csMin)} CS/min</span><span>${fecha(p.fecha)}</span><span>${[e.videos[p.id] && 'Vídeo', e.diario[p.id] && 'Anotada'].filter(Boolean).join(', ')}</span>`, 'filaPartida')}</li>`).join('')}</ul>` : sinPartidas()) + sueltos();
}

const tamano = (v: Video) => v.clips.reduce((s, c) => s + c.tam, 0), gigas = (n: number) => (n / 1024 ** 3).toLocaleString('es-ES', { maximumFractionDigits: 1 }) + ' GB';
/** Lo grabado que no sale en el historial: personalizadas, herramienta de práctica y lo que aún se está leyendo */
function sueltos() {
  const l = Object.entries(e.videos).filter(([k]) => !e.partidas.some(p => String(p.id) === k)).sort((a, b) => b[1].fecha - a[1].fecha);
  return l.length ? `<section class="panel"><h2>Otros vídeos</h2><p>Personalizadas, prácticas y partidas que aún no están en el historial.</p><div class="chapas">${l.map(([k, v]) => boton('suelto', k, `${fecha(v.fecha)}, ${hora(v.fecha)}. ${reloj(v.clips.reduce((s, c) => s + c.dur, 0))}`)).join('')}</div></section>` : '';
}
const detalleSuelto = (k: string) => `${boton('volver', '', '← Partidas')}${titulo('Vídeo')}<p class="sub"><span class="banda">${fecha(e.videos[k].fecha)} a las ${hora(e.videos[k].fecha)}</span></p>${panelVideo(k)}${panelNotas(k)}${panelChequeo(k)}`;
function panelVideo(k: string) {
  const v = e.videos[k];
  if (!v) return `<section class="panel"><div class="cab"><div><h2>Vídeo</h2><p>${e.ajustes.grabar ? 'Esta partida no está grabada. Las siguientes sí se verán aquí.' : 'Graba tus partidas y míralas aquí, con tus fallos marcados. Se guardan en tu PC y ocupan alrededor de 1 GB cada una.'}</p></div>${e.ajustes.grabar ? '' : boton('grabar', '', 'Activar grabación')}</div></section>`;
  return `<section class="panel"><div id="visor"></div><div class="cab"><p class="pie">■ a mejorar &nbsp; □ bien hecho &nbsp; × muerte &nbsp; ◆ tu nota. Teclas: espacio, A (apuntar), flechas (5 s), N y P (momentos), coma y punto (imagen a imagen), F.</p>
  <div class="grupo">${e.player ? boton('videoPlayer', k, 'Ver en Player') : ''}${!v.recortado && e.partidas.some(p => String(p.id) === k && p.muertes.length) ? boton('videoMuertes', k, 'Dejar solo mis muertes', 'accion', 'data-globo="Borra el resto del vídeo para que ocupe mucho menos"') : ''}${boton('videoFijo', k, v.fijo ? 'Conservar: sí' : 'Conservar: no', 'accion', `aria-pressed="${!!v.fijo}" data-globo="Si dices que sí, no se borra al llenarse el espacio"`)}${boton('videoBorrar', k, `Borrar (${gigas(tamano(v))})`)}</div></div></section>`;
}
const textoNota = (m: Marca) => [m.tema, m.texto].filter(Boolean).join('. ');
/** Tus notas de una partida. Si se borra el vídeo, se quedan */
function panelNotas(k: string) {
  const l = [...(e.marcas[k] ?? [])].sort((a, b) => a.t - b.t);
  return l.length ? `<section class="panel"><h2>Tus notas</h2><ul class="jugadas notas">${l.map(m => `<li>${boton('ver', `${k}:${m.t}`, reloj(m.t), 'accion hora', `aria-label="Ver el ${reloj(m.t)}"`)}<div>${m.tema ? `<b>${esc(m.tema)}</b>` : ''}${m.texto ? `<span>${esc(m.texto)}</span>` : ''}</div>${boton('marcaFuera', `${k}:${m.id}`, 'Borrar', 'accion hora', `aria-label="Borrar la nota del ${reloj(m.t)}"`)}</li>`).join('')}</ul></section>` : '';
}
function momentos(k: string): Momento[] {
  const p = e.partidas.find(p => String(p.id) === k), notas: Momento[] = (e.marcas[k] ?? []).map(m => ({ t: m.t, que: 'nota', texto: textoNota(m) }));
  if (!p) return notas;
  const r = p.repaso, l: Momento[] = [...(r?.mal ?? []).map(j => ({ ...j, que: 'mal' as const })), ...(r?.bien ?? []).filter(j => j.t > 0).map(j => ({ ...j, que: 'bien' as const }))];
  return [...l, ...notas, ...p.muertes.filter(m => !l.some(j => j.que === 'mal' && Math.abs(j.t - m.t) <= 3)).map(m => ({ t: m.t, que: 'muerte' as const, texto: m.solo ? 'Mueres en 1 contra 1.' : 'Mueres.' }))];
}

const botonVer = (p: Partida, t: number, mas = '') => boton('ver', `${p.id}:${t}`, reloj(t) + mas, 'accion hora', `aria-label="Ver el ${reloj(t)} ${e.videos[p.id] ? 'en el vídeo' : 'en la repetición'}" ${e.viendo && !e.videos[p.id] ? 'disabled' : ''}`);
const jugadas = (p: Partida, l: Jugada[]) => l.length ? `<ul class="jugadas">${l.map(j => `<li>${botonVer(p, j.t)}<div><b>${esc(j.texto)}</b>${j.consejo ? `<span>${esc(j.consejo)}</span>` : ''}</div></li>`).join('')}</ul>` : '';
const seVan = (n: number) => Math.round(n) > 0 ? `−${Math.round(n)}` : Math.round(n) < 0 ? `+${-Math.round(n)}` : '0';
/** Los minions de una partida: en qué fase se van y los ratos en que más */
function panelFases(p: Partida, r: MiRol) {
  const m = e.ajustes.metas[r], x = repartir(p, m), y = p.minutos;
  if (!x || !y) return '';
  const toca = (i: number) => csEsperados(i * 60, m), ultimo = y.yo.length - 1;
  return `<div class="dos"><section class="panel"><h2>Tus minions, por fases</h2><p>Llevas ${y.yo[ultimo]} al ${ultimo}. Para tu meta tocaban ${Math.round(toca(ultimo))}${y.rival ? `, y ${esc(campeon(p.rival))} lleva ${y.rival[ultimo]}` : ''}.</p>
  <table><thead><tr><th>Fase</th><th>Coges</th><th>Tocaban</th><th></th>${y.rival ? '<th>Rival</th>' : ''}</tr></thead><tbody>${(Object.keys(FASES) as Fase[]).filter(f => x.fases[f].min).map(f => { const c = x.fases[f]; return `<tr><td>${FASES[f].nombre}</td><td>${c.yo}</td><td>${Math.round(c.toca)}</td><td><b>${seVan(c.pierde)}</b></td>${y.rival ? `<td>${c.rival}</td>` : ''}</tr>`; }).join('')}</tbody></table>
  <p class="pie">«Tocaban» sale de tu meta de CS, no de las oleadas que hubo. Va por minutos enteros, así que es aproximado.</p></section>
  <section class="panel"><h2>Dónde se te van</h2>${x.tramos.length ? `<ul class="jugadas">${x.tramos.map(t => `<li>${botonVer(p, t.de * 60)}<div><b>${FASES[t.fase].tramo}, del ${t.de} al ${t.a}: coges ${t.yo} y tocaban unos ${Math.round(t.toca)}</b>${t.rival != null ? `<span>${esc(campeon(p.rival))} coge ${t.rival} en ese rato.</span>` : ''}</div></li>`).join('')}</ul>` : vacio(x.total.pierde >= 8 ? 'Ningún rato destaca: se te van poco a poco, de uno en uno.' : 'Ningún rato malo de verdad. Buen farmeo.')}</section></div>
  <section class="panel"><h2>Minions contra tu meta</h2>${grafica('Minions por encima o por debajo de tu meta', el => linea(el, { cero: true, fmt: n => (n > 0 ? '+' : '') + n, puntos: y.yo.map((c, i) => ({ y: Math.round(c - toca(i)), eje: `min ${i}`, globo: `Minuto ${i}: llevas ${c} y tocan ${Math.round(toca(i))}${y.rival ? `. Tu rival, ${y.rival[i]}` : ''}` })) }),
    y.yo.map((c, i) => [String(i), `${c} (${seVan(toca(i) - c)})`]), ['Minuto', 'Minions'])}</section>`;
}
const TOCABA = { pelea: 'Tocaba buscar pelea', igual: 'Iba igualado', cuidado: 'Tocaba jugar seguro' };
/** La línea de abajo contra el plan: qué tocaba en cada tramo y qué pasó */
function panelBot(p: Partida) {
  const x = repasarBot(p, campeon), b = p.bot;
  if (!x || !b) return '';
  const contra = [p.rival, b.sop].filter(Boolean).map(c => esc(campeon(c!))).join(' y ');
  return `<section class="panel build plan"><h2>Tu línea: ${esc(campeon(p.campeon))}${b.socio ? ` y ${esc(campeon(b.socio))}` : ''}${contra ? ` contra ${contra}` : ''}</h2><p>${esc(x.resumen)}${x.consejo ? ` <b>${esc(x.consejo)}</b>` : ''}</p>
  <ul class="tramos">${x.tramos.map(t => `<li class="${t.va === 'mal' ? 'pelea' : t.va ? 'igual' : 'cuidado'}"><span>${t.cuando}, del ${t.de} al ${t.a}${t.va ? `. ${t.va === 'mal' ? 'Mal' : 'Bien'}` : ''}</span><b>${t.toca ? TOCABA[t.toca] : 'Sin plan para este cruce'}</b><span class="tuyo">${esc(t.texto)}</span></li>`).join('')}</ul>
  <div class="mitades"><div><h3>Muertes en línea</h3>${jugadas(p, x.muertes.map(m => ({ ...m, clave: 'duelo', peso: 0 }))) || '<p>Ninguna de los dos.</p>'}</div><div><h3>Lo que ganáis en el 2 contra 2</h3>${jugadas(p, x.bien.map(m => ({ ...m, clave: 'duelo', peso: 0 }))) || '<p>Ninguna kill sin ayuda de fuera.</p>'}</div></div>
  <p class="pie">Lo que tocaba es el plan del draft, sobre el papel y sin contar tus partidas. Los niveles van por minutos enteros, así que son aproximados.</p></section>`;
}
/** Lo mismo, sumado en tus últimas partidas de ADC */
function panelBotMedia(l: Partida[]) {
  const x = mediaBot(l, campeon);
  if (!x) return `<section class="panel"><h2>Tu línea de bot</h2>${vacio('Hacen falta 3 partidas de ADC con sus minutos. Las que ya tenías se vuelven a leer solas al abrir el cliente del LoL.')}</section>`;
  const POR = { dos: 'En el 2 contra 2', jungla: 'Con su jungla', otro: 'Con ayuda de otra línea', torre: 'Torre o minions' }, van = (y: { cumple: number; de: number }) => y.de ? `${y.cumple} de ${y.de}` : '–';
  return `<div class="dos"><section class="panel"><h2>Cómo mueres en línea</h2><p>${plural(x.muertes, 'muerte', 'muertes')} antes del 14 en ${x.n} partidas de ADC.</p>
  <ul class="errores">${(Object.keys(POR) as (keyof typeof POR)[]).filter(k => x.por[k]).sort((a, b) => x.por[b] - x.por[a]).map(k => `<li><span>${POR[k]}</span><b>${x.por[k]}</b><div class="avance" style="--p:${x.por[k] / x.muertes * 100}%"><i></i></div></li>`).join('')}</ul>
  <p class="consejo"><b>${x.consejo}</b></p></section>
  <section class="panel"><h2>El plan y lo que haces</h2><table><tbody><tr><td>Tocaba jugar seguro y cumples</td><td><b>${van(x.seguro)}</b></td></tr><tr><td>Mandabais y lo aprovecháis</td><td><b>${van(x.manda)}</b></td></tr>${x.tramo ? `<tr><td>Donde más caes en el 2 contra 2</td><td><b>${x.tramo.cuando}</b></td></tr>` : ''}</tbody></table>
  ${x.sops.length ? `<h3>Supports que más te matan</h3><table><thead><tr><th>Su support</th><th>Partidas</th><th>Ganadas</th><th>Muertes 2c2</th></tr></thead><tbody>${x.sops.slice(0, 5).map(s => `<tr><td>${esc(campeon(s.sop))}</td><td>${s.n}</td><td>${s.ganadas}</td><td><b>${s.muertes}</b></td></tr>`).join('')}</tbody></table>` : ''}</section></div>`;
}
/** Lo mismo, de media en tus últimas partidas */
function panelMinions(l: Partida[], r: MiRol) {
  const x = mediaFases(l, e.ajustes.metas[r]);
  if (!x) return `<section class="panel"><h2>Dónde se te van los minions</h2>${vacio('Hacen falta 3 partidas con sus minutos. Las que ya tenías se vuelven a leer solas al abrir el cliente del LoL.')}</section>`;
  const peor = x.fases[0], max = Math.max(1, ...x.fases.map(f => f.pierde));
  return `<div class="dos"><section class="panel"><h2>Dónde se te van los minions</h2><p>Por partida y contra tu meta, en ${x.n} partidas.</p>
  <ul class="errores">${x.fases.map(f => `<li><span>${FASES[f.fase].nombre}</span><b>${seVan(f.pierde)}</b><div class="avance" style="--p:${Math.max(0, f.pierde / max * 100)}%"><i></i></div></li>`).join('')}</ul>
  <p class="consejo">${peor.pierde >= 2 ? `<b>${FASES[peor.fase].consejo}</b>` : 'Vas a tu meta en todas las fases. Si te sobra, súbela en Ajustes.'}</p></section>
  <section class="panel"><h2>Contra quién te cuesta más</h2>${x.rivales.length ? `<table><thead><tr><th>Rival</th><th>Partidas</th><th>Hasta el 14</th></tr></thead><tbody>${x.rivales.slice(0, 8).map(v => `<tr><td>${esc(campeon(v.rival))}</td><td>${v.n}</td><td><b>${seVan(v.linea)}</b></td></tr>`).join('')}</tbody></table><p class="pie">Minions contra tu meta por partida. Con dos o tres partidas es solo una pista.</p>` : vacio('Sale cuando juegas dos veces contra el mismo campeón.')}</section></div>`;
}
/** Tu objetivo. En el draft va corto; en Inicio, con de dónde sale y para cambiarlo */
const esMio = (r: Rol | null): r is MiRol => r === 'TOP' || r === 'BOTTOM';
const vara = (r: MiRol) => varaDe(r, e.ajustes.metas[r], e.objetivos[r], e.logros, e.partidas);
const laNota = (p: Partida) => { const r = p.rol; return esMio(r) ? comparar(p, e.partidas.filter(q => q.puuid === p.puuid), vara(r)) : null; };
const notasDe = (l: Partida[], r: MiRol) => { const v = vara(r); return medibles(l, r).flatMap(p => { const n = puntuar(p, v); return n ? [{ p, nota: n.nota }] : []; }); };
const alLado = (x: { nota: number; normal: { nota: number } | null }) => {
  if (!x.normal) return `Cuando tengas ${POCAS} anteriores la comparo con lo normal en ti.`;
  const d = x.nota - x.normal.nota;
  return `${Math.abs(d) < .5 ? 'En tu línea' : d > 0 ? '<span class="inv">Mejor de lo normal</span>' : 'Peor de lo normal'}: sueles sacar un ${enNota(x.normal.nota)}.`;
};
/** La nota de una partida, por partes */
function panelNota(p: Partida) {
  const x = laNota(p);
  if (!x) return esMio(p.rol) && p.repaso?.hay ? `<section class="panel"><p>Sin nota: ${p.dur < 900 ? 'acabó antes del minuto 15' : 'faltan datos de la partida'}.</p></section>` : '';
  const v = vara(p.rol as MiRol), n = x.normal, parte = (c: ClaveParte) => PARTES[c].nombre.toLowerCase();
  const mueve = n ? [n.sube && `Lo que más te la sube: <b>${parte(n.sube)}</b>.`, n.baja && `Lo que más te la baja: <b>${parte(n.baja)}</b>.`].filter(Boolean).join(' ') : '';
  return `<section class="panel nota"><div><p class="actual"><span class="pct">${enNota(x.nota)}</span>sobre 10</p></div><div><h2>Tu nota</h2><p>${alLado(x)} ${mueve}</p>
  <ul class="errores">${x.partes.map(y => { const q = queMide(y.clave, v.practica); return `<li><span>${PARTES[y.clave].nombre}${q ? `: ${q.toLowerCase()}` : ''}</span><b>${enNota(y.valor)}</b><div class="avance" style="--p:${y.valor * 10}%"><i></i></div></li>`; }).join('')}</ul>
  <p class="pie">Clavar tus metas es un 7. Ganar o perder no cuenta. Si cambias de objetivo o de metas, se vuelven a puntuar todas igual.</p></div></section>`;
}
const VA = { mas: 'Vas a más', menos: 'Vas a menos', igual: 'Vas igual' };
/** Tus notas seguidas, para ver si mejoras aunque pierdas */
function panelNotasSeguidas(l: Partida[], r: MiRol) {
  const x = notasDe(l, r), t = tendencia(x.map(y => y.nota)), ver = x.slice(-30);
  const asoma = !x.length ? 'Faltan partidas' : t ? `${VA[t.va]}: ${enNota(t.antes)} → ${enNota(t.ahora)}` : `La última, un ${enNota(x.at(-1)!.nota)}`;
  return pliegue('nota', 'Tus notas', asoma, `<section class="panel">${x.length ? `<h2>Partida a partida</h2><p>${t ? `Tus últimas diez dan un ${enNota(t.ahora)}; las diez de antes, un ${enNota(t.antes)}. ${{ mas: '<b>Estás mejorando.</b>', menos: '<b>Has bajado.</b> Mira en las últimas qué te la baja.', igual: 'La diferencia es tan pequeña que puede ser casualidad.' }[t.va]}` : `Con 20 partidas te digo si vas a más. Llevas ${x.length}.`}</p>
    <p class="leyenda"><i></i>Victoria <i class="hueco"></i>Derrota</p>${grafica('Tus notas, partida a partida', el => linea(el, { bolas: true, fmt: enNota, ref: { y: 7, nombre: 'Tus metas' }, puntos: ver.map(({ p, nota }) => ({ y: nota, hueco: !p.gana, eje: fecha(p.fecha), globo: `${fecha(p.fecha)}, ${campeon(p.campeon)}: ${enNota(nota)}, ${p.gana ? 'victoria' : 'derrota'}` })) }),
    ver.map(({ p, nota }) => [`${fecha(p.fecha)}, ${campeon(p.campeon)}, ${p.gana ? 'victoria' : 'derrota'}`, enNota(nota)]), ['Partida', 'Nota'])}` : vacio('Puntúo las que pasan del minuto 15 y tienen repaso.')}</section>`);
}

function panelObjetivo(r: MiRol, corto = false) {
  const o = e.objetivos[r];
  if (!o || !esFallo(o.clave)) return '';
  const F = FALLOS[o.clave], x = avance(o, e.partidas, r), g = ganadas(e.partidas, r, o.clave), logros = e.logros.filter(l => l.rol === r);
  const huecos = Array.from({ length: DE }, (_, i) => { const u = x.ultimas[i]; return `<li class="${u ? u.bien ? 'si' : 'no' : ''}">${u ? boton('abrir', u.id, u.bien ? 'Bien' : 'Falló', 'accion', `aria-label="Partida ${i + 1}: ${u.bien ? 'cumplida' : 'fallada'}. Abrirla"`) : ''}</li>`; }).join('');
  return `<section class="panel objetivo"><h2>Tu objetivo${corto ? '' : ` de ${ROLES[r]}`}: <span class="inv">${F.nombre}</span></h2><p><b>${F.regla}</b></p>
  <div class="cab"><ul class="huecos" aria-label="Tus últimas ${DE} partidas con este objetivo">${huecos}</ul><p>${x.jugadas ? `Llevas ${x.limpias} de ${x.ultimas.length}. ` : 'Empieza a contar en la siguiente. '}Lo tienes cuando te salga en ${o.meta} de las últimas ${DE}.</p></div>
  ${corto ? '' : `<p>No vale si ${F.cuenta}. Antes te pasaba en ${o.antes.falla} de ${o.antes.de}${x.jugadas ? `; desde que lo tienes, en ${x.falla} de ${x.jugadas}` : ''}.${g ? ` Cuando te pasa ganas el ${pct(g.si)} y cuando no, el ${pct(g.no)}.` : ''}</p>
  <div class="cab"><label>Cambiar de objetivo<select data-c="objetivo">${opciones([...new Set<Fallo>([o.clave, ...candidatos(e.partidas, r).map(c => c.clave)])].map(k => [k, FALLOS[k].nombre]), o.clave)}</select></label>
  <p class="pie">Solo cuentan las de ${ROLES[r]} que pasan del minuto 15.${logros.length ? ` Ya conseguidos: ${logros.slice(-4).reverse().map(l => FALLOS[l.clave as Fallo].nombre).join(', ')}.` : ''}</p></div>`}</section>`;
}
/** Cómo ha ido el objetivo en una partida, si ya lo tenías cuando la jugaste */
function objetivoEn(p: Partida) {
  const r = p.rol as MiRol, l = e.logros.filter(x => x.rol === r && x.fecha >= p.fecha).sort((a, b) => a.fecha - b.fecha)[0], o = l ? null : e.objetivos[r];
  if (l && l.fecha === p.fecha) return { clave: l.clave as Fallo, logrado: true };
  return o && p.fecha > o.desde && medibles([p], r).length ? { clave: o.clave as Fallo, logrado: false } : null;
}
const cuantosPeores = (p: Partida) => peores(momentos(String(p.id)), t => !!e.videos[p.id]?.clips.some(c => t >= c.de && t <= c.de + c.dur)).length;
const botonExpres = (p: Partida) => { const n = cuantosPeores(p); return n ? boton('expres', p.id, `Repaso exprés: ${n > 1 ? `tus ${n} peores momentos` : 'tu peor momento'}`, 'accion lleno') : ''; };
function panelFoco(p: Partida) {
  if (!p.repaso) return `<section class="panel"><p>${e.conectado ? 'Esta partida es demasiado antigua para repasarla.' : 'Abre el cliente del LoL y la repaso jugada a jugada.'}</p></section>`;
  if (!p.repaso.hay) return `<section class="panel"><p>El cliente no ha dado los detalles de esta partida, así que no puedo repasarla jugada a jugada.</p></section>`;
  const o = objetivoEn(p);
  if (o) {
    const n = veces(p, o.clave), peor = p.repaso.mal.filter(j => j.clave === o.clave).sort((a, b) => b.peso - a.peso)[0], sig = e.objetivos[p.rol as MiRol];
    return `<section class="panel foco repaso"><div><h2>${o.logrado ? 'Objetivo conseguido' : n ? 'Esta vez no sale el objetivo' : 'Objetivo cumplido'}</h2><p><span class="inv">${FALLOS[o.clave].nombre}</span></p>
    <p>${n ? `${n > 1 ? `Te pasa ${n} veces. ` : ''}${peor ? `Minuto ${reloj(peor.t)}: ${esc(peor.texto)} ` : ''}<b>${FALLOS[o.clave].regla}</b>` : 'No te ha pasado ni una vez.'}${o.logrado && sig ? ` Ahora toca: <b>${FALLOS[sig.clave as Fallo].nombre}</b>.` : ''}</p></div>
    <p class="pie" role="status">${esc(e.viendo) || (e.videos[p.id] ? 'Pulsa un minuto y salta el vídeo ahí. El repaso sale de los datos de la partida.' : 'Pulsa un minuto y se abre la repetición. El repaso sale de los datos de la partida, no del vídeo.')}</p></section>`;
  }
  const x = foco(p.repaso, recientes(e.partidas.filter(q => q.rol === p.rol && q.fecha < p.fecha)).map(q => q.repaso));
  return `<section class="panel foco repaso"><div><h2>Para la siguiente</h2>${x ? `<p><span class="inv">${FALLOS[x.clave as Fallo].nombre}</span></p><p>Minuto ${reloj(x.jugada.t)}: ${esc(x.jugada.texto)} <b>${esc(x.jugada.consejo)}</b></p>
  <p class="pie">${x.antes ? `También te pasó en ${x.antes} de tus ${x.de} anteriores${p.rol ? ` de ${ROLES[p.rol]}` : ''}.` : x.de ? `No te había pasado en tus ${x.de} anteriores.` : ''}</p>` : '<p>Ningún fallo gordo. Repite lo que has hecho.</p>'}</div>
  <p class="pie" role="status">${esc(e.viendo) || (e.videos[p.id] ? 'Pulsa un minuto y salta el vídeo ahí. El repaso sale de los datos de la partida.' : 'Pulsa un minuto y se abre la repetición. El repaso sale de los datos de la partida, no del vídeo.')}</p></section>`;
}

/** Qué ha funcionado de la app en una partida */
function panelChequeo(k: string, titulo = 'Chequeo de la app') {
  const a = e.chequeos[k], p = e.partidas.find(x => String(x.id) === k);
  if (!a || !p && a.fin == null) return '';
  const l = chequear({ a, p, video: e.videos[a.toma ?? k], nombre: campeon, pronto: Date.now() - (a.acaba ?? 0) < 300_000 }), orden = { mal: 0, bien: 1, no: 2 };
  return `<section class="panel lecciones chequeo"><h2>${titulo}</h2><p>${resumen(l)}</p><ul>${[...l].sort((x, y) => orden[x.estado] - orden[y.estado]).map(x => `<li class="${x.estado}"><b>${{ mal: 'Falló', bien: 'Bien', no: '–' }[x.estado]}</b><div><b>${x.que}</b><span>${esc(x.texto)}</span></div></li>`).join('')}</ul>
  <p class="pie">«Puesto» quiere decir que la ventana estaba ahí. Si tú no la veías, pon el juego en «Sin bordes». Un guion es que no tocaba o no se puede comprobar.</p>${boton('copiarChequeo', k, 'Copiar para mandarlo')}</section>`;
}
/** En el inicio, solo si algo de la última partida ha fallado y es de hoy */
function avisoChequeo() {
  const u = ultimoChequeo();
  if (!u || Date.now() - u[1].fecha > 43_200_000) return '';
  const [k, a] = u, mal = chequear({ a, p: e.partidas.find(x => String(x.id) === k), video: e.videos[a.toma ?? k], nombre: campeon, pronto: Date.now() - (a.acaba ?? 0) < 300_000 }).filter(x => x.estado === 'mal');
  return mal.length ? `<section class="panel"><div class="cab"><div><h2>Algo de la app ha fallado en tu última partida</h2><p>${mal.map(x => x.que).join(', ')}.</p></div>${boton('copiarChequeo', k, 'Copiar para mandarlo')}</div></section>` : '';
}
const ultimoChequeo = () => Object.entries(e.chequeos).filter(([k, a]) => a.fin != null || e.partidas.some(p => String(p.id) === k)).sort((a, b) => b[1].fecha - a[1].fecha)[0];

function detalle(p: Partida) {
  const mio = p.rol === 'TOP' || p.rol === 'BOTTOM' ? p.rol : null, d = e.diario[p.id] ?? { animo: 0, error: '', nota: '' };
  const notas = mio ? evaluar([p], e.ajustes.metas[mio]) : [], mal = notas.filter(n => n.dist < 0).slice(0, 3), bien = notas.filter(n => n.dist >= 0).slice(-3).reverse();
  const hay = !!p.repaso?.hay, solas = p.muertes.filter(m => m.solo).length;
  return `${boton('volver', '', '← Partidas')}${titulo(p.gana ? 'Victoria' : 'Derrota')}
  <p class="sub"><span class="banda">${esc(campeon(p.campeon))} contra ${esc(campeon(p.rival))}. ${p.k}/${p.d}/${p.a}, ${p.cs} CS, ${reloj(p.dur)}. ${COLAS[p.cola]}, ${fecha(p.fecha)} a las ${hora(p.fecha)}</span></p>
  ${panelNota(p)}
  ${panelFoco(p)}
  <p class="expres">${boton('hablar', p.id, e.charlas[p.id] ? 'Seguir con el coach' : 'Repasarla con el coach')}${botonExpres(p)}</p>
  ${panelVideo(String(p.id))}${panelNotas(String(p.id))}
  ${mio || hay ? `<div class="dos"><section class="panel"><h2>Qué mejorar</h2>${hay ? jugadas(p, p.repaso!.mal) : ''}${mal.length ? mal.map(n => `<h3>${METRICAS[n.metrica].nombre}: ${formato(n.metrica, n.valor)}</h3><p>${CONSEJOS[mio!][n.metrica]}</p>`).join('') : ''}${!mal.length && !(hay && p.repaso!.mal.length) ? vacio('Ningún fallo gordo ni metas sin cumplir. Partidaza.') : ''}</section>
  <section class="panel"><h2>Qué has hecho bien</h2>${hay ? jugadas(p, p.repaso!.bien) : ''}${bien.length ? `<table><tbody>${bien.map(n => `<tr><td>${METRICAS[n.metrica].nombre}</td><td>${formato(n.metrica, n.valor)}</td></tr>`).join('')}</tbody></table>` : ''}${!bien.length && !(hay && p.repaso!.bien.length) ? vacio('Poco que destacar esta vez. Quédate con una sola cosa para la siguiente.') : ''}</section></div>` : ''}
  ${mio ? '' : `<section class="panel"><p>Las metas son de Top y ADC, así que esta partida${p.rol ? ` de ${ROLES[p.rol]}` : ''} no se puntúa.</p></section>`}
  <div class="dos"><section class="panel"><div class="cab"><h2>Tus muertes</h2>${botonMuertes({ partida: p.id }, 'Verlas seguidas')}</div>${p.muertes.length ? `<p>${solas ? `${plural(solas, 'fue', 'fueron')} en 1 contra 1. ` : ''}Pulsa una para verla en ${e.videos[p.id] ? 'el vídeo' : 'la repetición'}.</p><ul class="muertes">${p.muertes.map(m => `<li>${botonVer(p, m.t, m.solo ? ' 1c1' : '')}</li>`).join('')}</ul>` : vacio(p.d ? 'El cliente no ha dado los minutos.' : 'Ninguna. Así sí.')}</section>
  <section class="panel"><h2>Diario</h2><form data-auto="diario" data-id="${p.id}">
    <label>¿Cómo estabas?<select name="animo">${opciones(ANIMOS.map((a, i) => [String(i), a || 'Sin apuntar']), String(d.animo))}</select></label>
    <label>Error principal<select name="error">${opciones([['', 'Sin apuntar'], ...TEMAS.map(x => [x, x] as [string, string])], d.error)}</select></label>
    <label>Qué te llevas de esta partida<textarea name="nota" rows="3">${esc(d.nota)}</textarea></label></form></section></div>
  ${mio ? pliegue('p.metricas', 'Todas las métricas', `Cumples ${notas.filter(n => n.dist >= 0).length} de ${notas.length}`, `<ul class="casillas">${notas.map(n => casilla(n)).join('')}</ul>`) : ''}
  ${plegar('p.oro', p.metricas.oro15 == null ? '' : `${formato('oro15', p.metricas.oro15)} al 15`, `${p.oro.length > 1 ? `<section class="panel"><h2>Oro contra ${esc(campeon(p.rival))}</h2>${grafica('Diferencia de oro por minuto', el => linea(el, { cero: true, fmt: n => formato('oro15', n), puntos: p.oro.map((y, m) => ({ y, eje: `min ${m}`, globo: `Minuto ${m}: ${formato('oro15', y)} de oro` })) }),
    p.oro.map((y, m) => [String(m), formato('oro15', y)]), ['Minuto', 'Diferencia'])}</section>` : ''}`)}
  ${mio ? pliegue('p.minions', 'Tus minions, por fases', `${p.cs} CS, ${formato('csMin', p.metricas.csMin)} por minuto`, panelFases(p, mio)) : ''}
  ${plegar('p.bot', 'Contra el plan que tocaba', panelBot(p))}
  ${plegar('p.notas', e.notas[`${p.campeon}:${p.rival}`]?.trim() || 'Sin notas', `${p.rival && mio ? `<section class="panel"><h2>Notas de ${esc(campeon(p.campeon))} contra ${esc(campeon(p.rival))}</h2>${notaMatchup(p.campeon, p.rival)}</section>` : ''}`)}
  ${pliegue('p.rol', 'Rol de la partida', p.rol ? ROLES[p.rol] : 'Sin detectar', `<section class="panel"><label>¿Rol mal detectado?<select data-c="corregir" data-id="${p.id}">${opciones([...(p.rol ? [] : [['', 'Sin detectar'] as [string, string]]), ...Object.entries(ROLES)], p.rol ?? '')}</select></label></section>`)}
  ${plegar('p.chequeo', 'Qué ha hecho la app en esta partida', panelChequeo(String(p.id)))}`;
}

const notaMatchup = (mio: number, rival: number) => `<form data-auto="nota" data-mio="${mio}" data-rival="${rival}"><label>Se guardan solas y te salen en el draft<textarea name="texto" rows="3" placeholder="Niveles peligrosos, objetos, cómo llevar la oleada…">${esc(e.notas[`${mio}:${rival}`])}</textarea></label></form>`;

const iconoDe = (p: PiezaBuild) => `<span class="cara" aria-hidden="true">${esc(p.nombre.slice(0, 2))}${e.demo ? '' : `<span class="trama"><img src="champ://o${p.id}/" alt=""></span>`}</span>`;
const objeto = (p: PiezaBuild) => `<li>${iconoDe(p)}<div><b>${esc(p.nombre)}</b>${p.motivo ? `<span>${esc(p.motivo)}</span>` : ''}</div><i>${p.precio}</i></li>`;
const TRAMO = { pelea: 'Busca pelea', igual: 'Igualado: solo si falla algo', cuidado: 'Juega seguro' };
function panelPlan(p: Plan | null) {
  if (!p) return '';
  const punto = (t: string, x: string) => x ? `<h3>${t}</h3><p>${esc(x)}</p>` : '', s = p.espera, b = p.bot;
  const ojo = (s: Plan['espera'], de = '') => s ? `<h3>${s.tecla === 'P' ? `Vigila ${de ? `la pasiva de ${de}` : 'su pasiva'}` : `Espera a ${de ? `la ${s.tecla} de ${de}` : `su ${s.tecla}`}`}</h3><p>${s.nombre ? `<b>${esc(s.nombre)}</b>${s.segundos ? `, ${s.segundos} s al nivel 1` : ''}. ` : ''}${esc(s.texto)}</p>` : '';
  const abajo = b && `<div class="columnas"><div>${b.socio ? `${punto(`Con ${campeon(b.socio)}`, [b.consejo, b.con].filter(Boolean).join(' '))}` : `<h3>Con tu support</h3><p>Aún no se sabe quién es. Si ya lo sabes, elígelo abajo.</p>`}${punto('Lo especial de esta línea', p.cruce)}</div>
  <div>${b.sop ? ojo(b.ojo, esc(campeon(b.sop))) + punto(`Contra ${campeon(b.sop)}`, p.golpes) : '<h3>Contra su support</h3><p>Aún no ha salido. Es lo que más cambia tu línea.</p>'}${s ? ojo(s, esc(campeon(p.rival))) : ''}</div>
  <div>${punto('La oleada', p.ola)}${punto('Tu combo', p.combo)}${punto('Tu momento', p.momento)}</div></div>`;
  return `<section class="panel build plan"><h2>Cómo jugar la línea: ${esc(campeon(p.mio))}${b?.socio ? ` y ${esc(campeon(b.socio))}` : ''}${p.rival || b?.sop ? ` contra ${[p.rival, b?.sop].filter(Boolean).map(c => esc(campeon(c!))).join(' y ')}` : ''}</h2>
  ${p.tramos.length ? `<ul class="tramos">${p.tramos.map(t => `<li class="${t.que}"><span>${t.cuando}</span><b>${TRAMO[t.que]}</b>${t.tuyo ? `<span class="tuyo">Tú: ${esc(t.tuyo)}.${t.papel ? ` Sobre el papel, «${TRAMO[t.papel].toLowerCase()}».` : ''}</span>` : ''}</li>`).join('')}</ul>` : ''}
  ${abajo || `<div class="columnas"><div>${ojo(s)}${punto('En este cruce', p.cruce)}</div>
  <div>${punto('Cómo cambiar golpes', p.golpes)}${punto('Tu combo', p.combo)}</div>
  <div>${punto('La oleada', p.ola)}${punto('Tu momento', p.momento)}</div></div>`}
  <p class="pie">${!p.conocido ? `No tengo plan propio contra ${esc(campeon(p.rival))}, así que va por su tipo de campeón. ` : !p.propio ? `De ${esc(campeon(p.mio))} no tengo plan: esto es solo lo que hace tu rival. ` : ''}Son consejos, no estadística${p.tramos.some(t => t.tuyo) ? '; lo que pone «Tú» sí sale de tus partidas' : ''}. Si algo no te cuadra, apúntalo en las notas del matchup.</p></section>`;
}
const RELOJ = { vuestro: 'El tiempo juega con vosotros', suyo: 'El tiempo juega con ellos', igual: 'El tiempo no decide' };
function panelDespues(p: Despues | null) {
  if (!p) return '';
  const punto = (t: string, x: string) => x ? `<h3>${t}</h3><p>${esc(x)}</p>` : '';
  return `<section class="panel build plan"><h2>Después de la línea: ${esc(campeon(p.mio))}</h2>
  <ul class="tramos">${p.tramos.map(t => `<li class="${t.fuerte ? 'pelea' : 'igual'}"><span>${t.cuando}${t.fuerte ? ', tu mejor momento' : ''}</span><b>${esc(t.sitio)}</b><span class="tuyo">${esc(t.texto)}</span>${t.tuyo ? `<span class="tuyo">Tú: ${esc(t.tuyo)}.</span>` : ''}</li>`).join('')}</ul>
  <div class="columnas"><div>${p.reloj ? punto(RELOJ[p.reloj.que], p.reloj.texto) : '<h3>El tiempo</h3><p>Cuando se vean más campeones te digo a quién le conviene que dure.</p>'}${punto('Cuándo eres fuerte', p.pico)}${punto(p.solo ? 'Por qué solo' : 'Por qué con tu equipo', p.porque)}</div>
  <div>${punto('En pelea', p.pelea)}${punto('Cuidado', p.ojo)}${punto(p.solo ? 'Cuando estés solo' : 'Al coger la lateral', p.como)}${punto('Su lateral', p.suLateral)}</div>
  <div>${punto('Si vais por delante', p.delante)}${punto('Si vais por detrás', p.detras)}${p.tuyo.length ? `<h3>Lo que dicen tus partidas</h3>${p.tuyo.map(t => `<p>${esc(t)}</p>`).join('')}` : ''}</div></div>
  <p class="pie">${p.propio ? '' : `De ${esc(campeon(p.mio))} no tengo plan propio: va por su tipo de campeón. `}Son consejos, no estadística; lo tuyo sí sale de tus partidas. En el minuto 14 el overlay te lo recuerda en una línea.</p></section>`;
}
function panelRunas(r: Runas | null, mio: number) {
  if (!mio) return '';
  if (!r) return e.build ? `<section class="panel"><h2>Runas</h2>${vacio('El cliente no ha dado las runas de este campeón.')}</section>` : '';
  const una = (x: Runas['runas'][number], i: number) => `<li class="${i === 0 ? 'clave' : ''}"><span class="cara" aria-hidden="true">${esc(x.nombre.slice(0, 2))}${e.demo ? '' : `<span class="trama"><img src="champ://r${x.id}/" alt=""></span>`}</span><div><b>${esc(x.nombre)}</b>${r.motivos[x.id] ? `<span>${esc(r.motivos[x.id])}</span>` : ''}</div></li>`;
  return `<section class="panel build runas"><div class="cab"><h2>Runas y hechizos de ${esc(campeon(r.mio))}${r.rival ? ` contra ${esc(campeon(r.rival))}` : ''}</h2><div class="grupo">${boton('runas', '', 'Importar')}${boton('runasSolas', '', e.ajustes.runasSolas ? 'Solas al bloquear: sí' : 'Solas al bloquear: no', 'accion', `aria-pressed="${e.ajustes.runasSolas}"`)}</div></div>
  ${e.enRunas ? `<p role="status">${esc(e.enRunas)}</p>` : ''}
  <div class="columnas"><div><h3>${esc(r.principal.nombre)}</h3><ul class="objetos">${r.runas.slice(0, 4).map(una).join('')}</ul></div>
  <div><h3>${esc(r.segunda.nombre)}</h3><ul class="objetos">${r.runas.slice(4, 6).map((x, i) => una(x, i + 1)).join('')}</ul>${e.teclas && r.hechizos ? `<h3>Hechizos</h3><ul class="objetos teclas">${e.teclas.map((id, i) => {
    const h = r.hechizos!.find(x => x.id === id)!;
    return `<li><span class="cara" aria-hidden="true">${esc(h.nombre.slice(0, 2))}${e.demo ? '' : `<span class="trama"><img src="champ://s${id}/" alt=""></span>`}</span><div><b>${esc(h.nombre)}</b>${h.motivo ? `<span>${esc(h.motivo)}</span>` : ''}</div><i>${'DF'[i]}</i></li>`;
  }).join('')}</ul>` : ''}</div>
  <div><h3>Fragmentos</h3><ul class="objetos">${r.runas.slice(6).map((x, i) => una(x, i + 1)).join('')}</ul></div></div>
  <p class="pie">${r.riot ? 'Parte de la página que recomienda Riot en el cliente' : `Parte de la página más usada de ${esc(campeon(r.mio))}`}${Object.keys(r.motivos).length ? ' y cambia lo que lleva un motivo debajo' : ', que aquí encaja tal cual'}. Se guardan siempre en la misma página, con el nombre de la partida. Si no te queda hueco, usa la tuya que lleve más tiempo sin cambiar.</p></section>`;
}
/** De dónde sale cada cosa, con enlace a la página de ese campeón: MetaBot lo pide para usar sus cifras */
const fuentes = (c: number) => { const a = encodeURIComponent(e.campeones[c]?.alias ?? ''), de = (que: string, t: string) => `<a href="https://metabot.gg/en/league/champion/${a}/${que}" target="_blank">${t}</a>`;
  return `<a href="https://riftmind.gg" target="_blank">RiftMind</a> y MetaBot${a ? ` (${de('build', `builds de ${esc(campeon(c))}`)} y ${de('runes', 'sus runas')})` : ''}`; };
/** Las builds de un campeón, con la que mejor va en esta partida señalada */
const tarjetas = (l: Modo[], elegir: boolean) => `<ul class="modos">${l.map(m => { const dentro = `<span class="arriba"><b>${esc(m.nombre)}</b>${m.mejor ? '<b class="inv">Mejor aquí</b>' : ''}</span>
  <span class="caras">${m.objetos.map(o => iconoDe({ ...o, precio: 0, motivo: '' })).join('')}</span><span>${esc(m.objetos.map(o => o.nombre).join(', '))}</span>
  ${m.runas ? `<span>Runas: ${esc(m.runas)}</span>` : ''}
  <span><b>${esc(m.motivo || m.para)}.</b></span><span class="datos">${[m.uso != null ? `La hace el ${decimal(m.uso)}%` : 'Se ve menos', m.gana != null ? `Gana el ${decimal(m.gana)}% si la completa` : '', m.tuyas.n ? `Tú, ${m.tuyas.g} de ${m.tuyas.n}` : ''].filter(Boolean).join('. ')}</span>`;
  return `<li class="${m.puesta ? 'puesta' : ''}">${elegir ? boton('modo', m.id, dentro, 'plano', `aria-pressed="${m.puesta}"`) : `<div class="plano">${dentro}</div>`}</li>`; }).join('')}</ul>`;
function panelModos(b: Build | null) {
  if (!b?.modos?.length) return '';
  const p = b.modos.find(m => m.puesta)!, mejor = b.modos[0];
  return `<section class="panel"><h2>Qué build hacer: ${esc(p.nombre)}</h2><p>${p === mejor ? b.conocidos ? p.motivo ? `Es la que mejor va aquí. ${esc(p.motivo)}.` : 'Nada de lo que se ve pide otra cosa, así que la que mejor sale de normal.' : 'Aún no se ven rivales: es la que mejor sale de normal.' : `La has elegido tú. Aquí recomiendo «${esc(mejor.nombre)}»${mejor.motivo ? `. ${esc(mejor.motivo)}` : ''}.`} Pulsa otra y cambian los objetos y las runas.</p>
  ${tarjetas(b.modos, true)}<p class="pie">Uso y victorias de clasificatorias del parche, de ${fuentes(b.mio)}. Quien completa tres objetos suele ir ganando, así que esos porcentajes solo sirven para compararlas entre ellas.</p></section>`;
}
const pieza = (a: string, v: string | number, p: PiezaBuild, extra = '') => boton(a, v, objeto(p).slice(4, -5), 'pieza', extra);
/** Un hueco de la build que se puede cambiar. Al pulsarlo se abre debajo lo que cabe en él */
const hueco = (p: PiezaBuild) => `<li class="hueco${p.antes ? ' mia' : ''}">${pieza('cambiando', p.id, p, `aria-expanded="${cambiando === p.id}"`)}${cambiando === p.id ? cambiador(p) : ''}</li>`;
const cambiador = (p: PiezaBuild) => `<div class="cambiador"><label>Cambiar ${esc(p.nombre)} por<input data-c="objeto" value="${esc(buscaObj)}" placeholder="Escribe un objeto" autocomplete="off" spellcheck="false"></label><div id="otros">${otrosObjetos()}</div></div>`;
const objetosHallados = () => {
  const q = llano(buscaObj), nota = (n: string) => llano(n).startsWith(q) ? 0 : n.split(/[\s'-]+/).some(x => llano(x).startsWith(q)) ? 1 : llano(n).includes(q) ? 2 : 9;
  return (q ? para.filter(o => nota(o.nombre) < 9).sort((a, b) => nota(a.nombre) - nota(b.nombre)) : para.filter(o => o.sugerido)).slice(0, 6);
};
function otrosObjetos() {
  const l = objetosHallados(), primero = buscaObj.trim() ? l.find(o => !o.no) : null;
  return l.length ? `<ul>${l.map(o => `<li class="${o === primero ? 'primero' : ''}">${pieza('ponObjeto', `${cambiando}:${o.id}`, { ...o, motivo: o.no || o.motivo }, o.no ? 'disabled' : '')}</li>`).join('')}</ul>` : vacio(buscaObj.trim() ? 'No hay ninguno con ese nombre que vaya ahí.' : 'Escribe el que quieras poner.');
}
async function ponObjeto(v: string) {
  const [de, a] = v.split(':').map(Number), nombre = [...e.build?.variables.flatMap(x => x.otras) ?? [], ...para].find(o => o.id === a)?.nombre, r = await hacer('cambiarObjeto', { de, a });
  if (!r.ok) return;
  cambiando = 0; buscaObj = '';
  (document.activeElement as HTMLElement | null)?.blur();
  await repintar();
  avisar(`Cambiado${nombre ? `: ${nombre}` : ''}. Lo que te digo que compres ya cuenta con él.`);
}

// ---- el mando del cliente: va arriba y se ve en todas las pantallas ----
let buscaM = '', mandoAntes = '', mandando = false;
const selectPuesto = (n: 'puestoA' | 'puestoB', v: string, t: string) => `<label>${t}<select data-c="${n}">${opciones([...(v in PUESTOS ? [] : [['UNSELECTED', 'Elige'] as [string, string]]), ...Object.entries(PUESTOS)], v)}</select></label>`;
const libre = (c: number) => !e.mando.fuera?.includes(c);
/** Con el buscador vacío, lo que te recomiendo; si no, lo que encaja con lo escrito */
function chapasMando(): [number, string][] {
  const m = e.mando, r = e.draft?.rol === 'TOP' || e.draft?.rol === 'BOTTOM' ? e.draft.rol : rolActual();
  if (buscaM.trim()) return buscarCampeon(buscaM, e.campeones).filter(([id]) => libre(id)).slice(0, 6);
  const l = m.que === 'banear' ? e.baneos.map(x => x.campeon) : e.picks.length ? e.picks.map(x => x.campeon) : e.ajustes.pool[r];
  return l.filter(libre).slice(0, 6).map(c => [c, campeon(c)]);
}
/** Al ir a buscar otra, lo que te habías dicho */
const pararYa = () => { const x = sesionDeHoy(); return x.que === 'parar' ? `<p class="parar"><b>${x.motivo === 'racha' ? `Llevas ${x.seguidas} ${x.seguidas === 1 ? 'derrota' : 'derrotas seguidas'}.` : `Llevas ${x.juegos.length} y el plan eran ${x.tope}.`}</b> Mejor para aquí.</p>` : ''; };
function panelMando(): string {
  const m = e.mando, b = (q: string, t: string, clase = 'accion', extra = '') => boton('mando', q, t, clase, extra), caja = (t: string, x: string, clase = '') => `<section class="panel mando ${clase}" aria-label="Cliente del LoL"><div class="cab"><h2>${t}</h2>${m.fin ? `<b class="cuenta" data-fin="${m.fin}"></b>` : m.que === 'cola' ? `<b class="cuenta" data-desde="${m.desde}"></b>` : ''}</div>${x}</section>`;
  if (!e.conectado) return '';
  switch (m.que) {
    case 'nada': case 'fin': {
      if (vista !== 'inicio' && vista !== 'draft') return '';
      const [a, z] = e.ajustes.puestos;
      return caja('Buscar partida', `${pararYa()}<div class="fila-mando">${selectPuesto('puestoA', a, 'Primer rol')}${a === 'FILL' ? '' : selectPuesto('puestoB', z, 'Segundo rol')}<div class="grupo">${m.que === 'fin' ? b('otra', 'Volver a la sala') : ''}${[420, 440, 400].filter(c => e.colas.includes(c)).map((c, i) => boton('mandoCola', c, COLAS_DRAFT[c], i ? 'accion' : 'accion lleno')).join('')}</div></div>${e.colas.length ? '' : '<p>Ahora mismo no hay ninguna cola con draft abierta.</p>'}`);
    }
    case 'sala': return caja(`Sala${m.cola ? ` de ${esc(m.cola)}` : ''}${(m.gente ?? 1) > 1 ? `, sois ${m.gente}` : ''}`, `${pararYa()}<div class="fila-mando">${m.puestos ? selectPuesto('puestoA', m.puestos[0], 'Primer rol') + (m.puestos[0] === 'FILL' ? '' : selectPuesto('puestoB', m.puestos[1], 'Segundo rol')) : ''}<div class="grupo">${b('salir', 'Salir')}${b('buscar', 'Buscar partida', 'accion lleno', m.puede ? '' : 'disabled')}</div></div>${m.pena ? `<p class="pie">Tienes una penalización de ${reloj(m.pena)}.</p>` : m.puede ? '' : `<p class="pie">${m.cola === 'Personalizada' ? 'Las personalizadas se empiezan en el cliente.' : m.lider ? 'Aún no se puede buscar: mira en el cliente si falta algo.' : 'Busca quien lleva la sala.'}</p>`}`);
    case 'cola': return caja(`Buscando${m.cola ? ` ${esc(m.cola)}` : ''}`, `<div class="fila-mando"><p>${m.estimado ? `El cliente calcula ${reloj(m.estimado)}. ` : ''}${e.ajustes.delante ? 'Haz lo que quieras: cuando salga, me pongo delante.' : ''}</p><div class="grupo">${b('cancelar', 'Cancelar')}</div></div>`);
    case 'aceptar': return caja(m.respuesta === 'si' ? 'Aceptada. Faltan los demás' : m.respuesta === 'no' ? 'Rechazada' : 'Partida encontrada', m.respuesta ? '' : `<div class="grupo grandes dos-botones">${b('aceptar', 'Aceptar', 'accion lleno')}${b('rechazar', 'Rechazar')}</div>`, m.respuesta ? '' : 'toca');
    case 'banear': case 'elegir': case 'marcar': {
      const c = m.marcado ?? 0, l = chapasMando(), ban = m.que === 'banear', si = c > 0 && libre(c), n = c ? esc(campeon(c)) : '';
      return caja(ban ? 'Te toca banear' : m.que === 'elegir' ? 'Te toca elegir' : 'Aún no te toca elegir', `<div class="fila-mando"><label>${ban ? 'Banear a' : m.que === 'elegir' ? 'Elegir a' : 'Enseñar a tu equipo que quieres a'}<input data-c="mando" value="${esc(buscaM)}" placeholder="Escribe un campeón" autocomplete="off" spellcheck="false"></label>
      ${m.que === 'marcar' ? '' : `<div class="grupo grandes">${b('fijar', n ? `${ban ? 'Banear a' : 'Bloquear a'} ${n}` : 'Marca uno', 'accion lleno', si ? '' : 'disabled')}</div>`}</div>
      <div class="chapas">${l.map(([id, t]) => boton('mandoMarca', id, `${cara(id)}<span>${esc(t)}</span>`, 'accion', `aria-pressed="${id === c}"`)).join('') || `<p class="vacio">${buscaM.trim() ? 'No hay ninguno libre con ese nombre.' : 'Escribe el nombre de un campeón.'}</p>`}</div>
      ${c && !si ? `<p class="pie">${n} ya no está libre.</p>` : ban && c && e.draft?.aliados.includes(c) ? `<p class="pie">Ojo: alguien de tu equipo quiere jugar ${n}.</p>` : ''}`, m.que === 'marcar' ? '' : 'toca');
    }
    default: return '';
  }
}
/** Solo se repinta si cambia algo, para no comerse un clic ni lo que estés escribiendo */
// entre apretar y soltar no se repinta: el botón sería otro y el clic se perdería
let apretando = false;
document.addEventListener('pointerdown', ev => { apretando = !!(ev.target as Element).closest('#mando'); }, true);
for (const x of ['pointerup', 'pointercancel', 'blur']) addEventListener(x, () => { if (apretando) setTimeout(() => { apretando = false; pintarMando(); }); }, true);
function pintarMando() {
  const h = panelMando();
  if (h === mandoAntes || apretando || document.querySelector('#mando select:open')) return;
  mandoAntes = h;
  const f = document.activeElement as HTMLInputElement | null, era = f?.closest('#mando') ? f.dataset.c ?? '' : '', sitio = era === 'mando' ? f!.selectionStart : null;
  $('mando').innerHTML = h;
  if (era) { const n = document.querySelector<HTMLInputElement>(`#mando [data-c="${era}"]`); n?.focus({ preventScroll: true }); if (sitio != null) n?.setSelectionRange(sitio, sitio); }
  quitarRotas(); contarMando();
}
function contarMando() {
  document.querySelectorAll<HTMLElement>('.cuenta').forEach(x => { const s = x.dataset.fin ? (Number(x.dataset.fin) - Date.now()) / 1000 : (Date.now() - Number(x.dataset.desde)) / 1000; x.textContent = reloj(Math.max(0, Math.round(s))); });
}
setInterval(contarMando, 250);
async function mandar(que: string, x: Record<string, unknown> = {}) {
  if (mandando) return; // un doble clic no manda dos veces
  mandando = true;
  try {
    const r = await hacer('mando', { que, ...x });
    if (r.ok && (que === 'marcar' || que === 'fijar')) buscaM = '';
    if (r.ok && que === 'crear') { mandando = false; await mandar('buscar'); }
  } finally { mandando = false; }
  await traer();
}

const panelConsejo = () => e.consejo ? `<div class="novedad" role="status"><p><b>Cambia ${esc(e.consejo.de.nombre)} por ${esc(e.consejo.a.nombre)}.</b> ${esc(e.consejo.porque)}.</p><div class="grupo">${boton('aceptaConsejo', '', 'Cambiarlo')}${boton('descartaConsejo', '', 'Dejarlo')}</div></div>` : '';
function panelBuild(b: Build | null, mio: number, support: boolean) {
  if (!mio) return '';
  if (!b) return `<section class="panel"><h2>Build</h2>${vacio(support ? 'De support no hago builds, solo del resto de roles.' : 'Abre el cliente del LoL para sacarla: los objetos y sus precios vienen de ahí.')}</section>`;
  return `<section class="panel build"><div class="cab"><h2>Build de ${esc(campeon(b.mio))}${b.rival ? ` contra ${esc(campeon(b.rival))}` : ''}</h2><div class="grupo">${b.cambiada ? boton('recomendada', '', 'Volver a la recomendada') : ''}${boton('tienda', '', e.ajustes.tienda ? 'En la tienda: sí' : 'Meter en la tienda', 'accion', `aria-pressed="${e.ajustes.tienda}"`)}</div></div>
  <p>${b.conocidos < 5 ? `Con ${b.conocidos} de 5 rivales. Se afina según eligen.` : 'Con los 5 rivales.'}${e.enTienda ? ' ' + esc(e.enTienda) : ''} Pulsa un objeto para cambiarlo, solo en esta partida.</p>
  ${panelConsejo()}${b.aprendido ? `<div class="novedad"><p>${b.aprendido.map(esc).join('<br>')}</p>${boton('olvidarCostumbres', '', 'Olvidarlo')}</div>` : ''}
  <h3>Orden de compra</h3><ol class="orden">${ordenDe(b).map((p, i) => `<li>${iconoDe(p)}<span>${i + 1}. ${esc(p.nombre)}</span></li>`).join('')}</ol>
  <div class="columnas"><div><h3>Core de esta partida</h3><ul class="objetos">${b.core.map(hueco).join('')}</ul>${b.botas || b.pronto ? `<h3>Botas y componentes</h3><ul class="objetos">${b.botas ? hueco(b.botas) : ''}${b.pronto ? objeto(b.pronto) : ''}</ul>` : ''}</div>
  <div><h3>Pueden variar</h3><ul class="objetos">${b.variables.map(v => hueco(v.otras.length ? v : { ...v, motivo: `${v.motivo}. Mejor no lo cambies` }) + v.otras.map(o => `<li class="otra">${pieza('ponObjeto', `${v.id}:${o.id}`, o, `aria-label="Poner ${esc(o.nombre)} en vez de ${esc(v.nombre)}"`)}</li>`).join('')).join('')}</ul></div>
  <div><h3>Lo que pide la partida</h3>${b.pide.length ? `<ul class="pide">${b.pide.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p>Aún nada claro.</p>'}
  <p class="pie">${b.vistas ? `También mira ${plural(b.vistas, 'build', 'builds')} de ${esc(campeon(b.mio))} en tus partidas guardadas.` : `No hay partidas guardadas con ${esc(campeon(b.mio))}: va con su base de siempre.`}</p></div></div></section>`;
}

const COLUMNAS: [ParteNota['clave'][], string][] = [[['linea'], 'Tu línea'], [['rival', 'ciego'], 'Rival'], [['equipo'], 'Tu equipo'], [['contra'], 'Su equipo']];
const signo = (n: number) => n > 0 ? `+${n}` : String(n);
function panelBaneos(l: Baneo[], mio: number, toca: boolean) {
  if (!l.length) return toca ? `<section class="panel"><h2>A quién banear</h2><p>Con lo que sé de tus partidas no destaca ninguno. Banea al que peor lleves.</p></section>` : '';
  return `<section class="panel lecciones"><h2>A quién banear${mio ? ` si juegas ${esc(campeon(mio))}` : ''}</h2>
  <ul>${l.map((x, i) => `<li><b>${i + 1}</b><div>${i ? `<b>${esc(campeon(x.campeon))}</b>` : `<b class="inv">${esc(campeon(x.campeon))}</b>`}<span>${esc(x.motivos.join('. '))}.</span></div></li>`).join('')}</ul>
  ${mio ? '' : `<p class="pie">Marca el campeón que vas a jugar y lo ajusto a él.</p>`}</section>`;
}
function panelLecciones(l: Leccion[], mio: number, rival: number) {
  if (!mio || !rival) return '';
  return `<section class="panel lecciones"><h2>Lo que dicen tus partidas de ${esc(campeon(mio))} contra ${esc(campeon(rival))}</h2>
  ${l.length ? `<ul>${l.map(x => `<li><b>${x.que === 'bien' ? '+' : x.que === 'mal' ? '!' : '·'}</b><div>${esc(x.texto)}${x.consejo ? `<span>${esc(x.consejo)}</span>` : ''}</div></li>`).join('')}</ul>` : `<p>Aún no has jugado este cruce ni nada que se le parezca. En cuanto lo juegues, sale aquí.</p>`}</section>`;
}
/** Su sitio en la tier list, en palabras */
const enTier = (t?: Tier | null) => t ? `Gana el ${decimal(t.gana)}% y sale en el ${decimal(t.sale)}% de las partidas` : 'Se juega tan poco en este rol que no entra en la lista';
function panelPicks(mio: number, r: Rol) {
  if (!e.draft?.turno || e.draft.turno.hecho) return '';
  if (!e.picks.length) return `<section class="panel"><h2>Qué pickear</h2>${vacio('No tengo campeones tuyos de este rol. Añádelos en Ajustes, en «Mis campeones».')}</section>`;
  const tres = e.picks.slice(0, 3), resto = e.picks.slice(3), entre = (x: ParteNota) => Math.abs(Math.round(x.puntos)) >= 1;
  const razon = (p: ParteNota) => `<li><b>${signo(Math.round(p.puntos))}</b><span>${esc(p.texto)}</span></li>`;
  const marcar = (c: number) => { const ya = e.mando.marcado === c; return ['elegir', 'marcar'].includes(e.mando.que) && libre(c) ? boton('mandoMarca', c, ya ? 'Marcado en el cliente' : 'Marcarlo en el cliente', 'accion', ya ? 'disabled' : '') : ''; };
  const razones = (p: Pick) => {
    const si = p.partes.filter(x => x.puntos > 0 && entre(x)).slice(0, 4), no = p.partes.filter(x => x.puntos < 0 && entre(x)).slice(0, 3);
    return `<div><h4>A favor</h4>${si.length ? `<ul class="razones">${si.map(razon).join('')}</ul>` : '<p>Nada que destaque ahora mismo.</p>'}</div>
    <div><h4>En contra</h4>${no.length || p.ojo ? `<ul class="razones">${no.map(razon).join('')}${p.ojo ? `<li><b>!</b><span>${esc(p.ojo)}</span></li>` : ''}</ul>` : '<p>Nada claro con lo que se ve.</p>'}</div>`;
  };
  const porque = (p: Pick) => `<div><h4>Por qué</h4><p>${esc(p.porque)}${p.ganas ? ` <b>Cómo ganas:</b> ${esc(p.ganas)}` : ''}</p></div>`;
  const maestria = (p: Pick) => !p.maestria ? '–' : `<div class="maestria"><span>${p.maestria.nivel ? `<b>${p.maestria.nivel}</b> ${decimal(Math.round(p.maestria.puntos / 1000))} mil` : 'Nunca'}</span><div class="avance" style="--p:${p.maestria.barra}%"><i></i></div></div>`;
  const tier = (p: Pick) => p.tier ? `<b class="${p.tier.letra[0] === 'S' ? 'inv' : ''}">${p.tier.letra}</b><span>${p.tier.puesto}.º de ${p.tier.de}</span>` : '–';
  const carta = (p: Pick, i: number) => `<li class="${i ? '' : 'primera'}"><div class="cab"><b class="num">${i + 1}</b>${boton('mio', p.campeon, `${cara(p.campeon)}<span>${esc(campeon(p.campeon))}</span>`, 'enlace', `aria-pressed="${p.campeon === mio}" aria-label="${esc(campeon(p.campeon))}. Ver su plan, sus runas y su build"`)}<b class="total">${signo(p.puntos)}</b></div>
    <div class="cuerpo"><div class="ficha"><div class="tier" data-globo="${esc(enTier(p.tier))}">${tier(p)}</div>${p.maestria ? maestria(p) : ''}</div>${porque(p)}${razones(p)}${marcar(p.campeon)}</div></li>`;
  const fila = (p: Pick) => { const abierto = p.campeon === mio; return `<tr class="${abierto ? 'visto' : ''}"><td>${boton('mio', p.campeon, `${cara(p.campeon)}<span>${esc(campeon(p.campeon))}</span>`, 'enlace', `aria-pressed="${abierto}"`)}</td><td class="tier" data-globo="${esc(enTier(p.tier))}">${tier(p)}</td><td data-globo="${esc(p.partes.find(x => x.clave === 'maestria')?.texto ?? (p.maestria ? 'Ni suma ni resta' : 'El cliente no ha dado tu maestría'))}">${maestria(p)}</td>${COLUMNAS.map(([k]) => {
    const suyas = p.partes.filter(x => k.includes(x.clave));
    return `<td data-globo="${esc(suyas.map(x => x.texto).join('. ') || 'Sin datos o ni suma ni resta')}">${suyas.length ? signo(Math.round(suyas.reduce((s, x) => s + x.puntos, 0))) : '–'}</td>`;
  }).join('')}<td><b>${signo(p.puntos)}</b></td></tr>${abierto ? `<tr class="detalle"><td colspan="${COLUMNAS.length + 4}"><div>${porque(p)}${razones(p)}</div>${marcar(p.campeon)}</td></tr>` : ''}`; };
  const rival = rivalDe(e.draft, r, dRival), suyos = rival ? countersDe(rival, r) : [];
  return `<section class="panel picks"><h2>Qué pickear</h2><p>${esc(e.situacion)}</p>
  ${suyos.length ? `<p>Counters de ${esc(campeon(rival))}: ${suyos.map(c => { const mia = e.picks.some(p => p.campeon === c), n = esc(campeon(c)); return mia ? `<span class="inv">${n}</span>` : e.draft!.fuera.includes(c) ? `${n} (fuera)` : n; }).join(', ')}. <small>Tabla de ${DE_QUIEN}. En blanco, los tuyos.</small></p>` : ''}
  <ol class="tres">${tres.map(carta).join('')}</ol>
  ${resto.length ? `<div class="resto"><h3>Los demás tuyos</h3><p>Pulsa uno y te digo por qué sí y por qué no.</p><table class="pool"><thead><tr><th>${ROLES[r]}</th><th>Tier</th><th>Maestría</th>${COLUMNAS.map(c => `<th>${c[1]}</th>`).join('')}<th>Total</th></tr></thead><tbody>${resto.map(fila).join('')}</tbody></table></div>` : ''}
  <p class="pie">${e.picks[0].maestria ? 'La maestría es la de tu cliente y cuenta en el total.' : 'El cliente no ha dado tu maestría, así que no cuenta.'} La tier list la calculo con lo que gana y lo que se juega cada uno en el parche, según RiftMind; con tu rival a la vista manda el matchup. Son puntos para comparar, no un porcentaje de victoria.</p></section>`;
}
/** Los dos equipos en directo, rol a rol */
function panelMesa(d: Draft, rival: number) {
  const uno = (c: number, t: string) => `${cara(c)}<span><b>${esc(campeon(c))}</b>${t ? `<small>${t}</small>` : ''}</span>`, hueco = (t: string) => `<span class="cara" aria-hidden="true">?</span><span>${t}</span>`;
  const filas = (['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'] as Rol[]).map(r => {
    const a = d.equipo?.find(x => x.rol === r), b = d.rivales.find(x => x.rol === r);
    return `<li class="${d.rol === r ? 'tuya' : ''}"><div class="uno">${a?.campeon ? uno(a.campeon, a.cerrado ? a.yo ? 'Tú' : '' : a.yo ? 'Tú, sin bloquear' : 'Quiere jugarlo') : hueco(a?.yo ? 'Tú eliges' : 'Por elegir')}</div><b class="rol">${ROLES[r]}</b>
    <div class="uno suyo">${b ? boton('rival', b.campeon, uno(b.campeon, b.campeon === rival ? 'Tu rival' : b.real ? 'Rol confirmado' : `${b.seguro}% seguro`), 'plano', `aria-pressed="${b.campeon === rival}" aria-label="${esc(campeon(b.campeon))}. Marcarlo como tu rival"`) : hueco('Por elegir')}</div></li>`;
  }).join('');
  const x = e.lectura, dice = (t: string, l?: string[]) => l?.length ? `<p><b>${t}</b> ${esc(l.join(', '))}.</p>` : '';
  return `<section class="panel mesa"><div class="cab"><h2>La partida, en directo</h2><b>${d.rol ? `Vas de ${ROLES[d.rol]}` : ''}</b></div>
  <div class="lados" aria-hidden="true"><span>Tu equipo</span><span>El suyo</span></div><ol>${filas}</ol>
  <div class="lectura">${dice('Os falta', x?.falta)}${dice('Ellos traen', x?.suyo)}</div>
  <p class="pie">${[d.vetos?.length ? `Baneados: ${d.vetos.map(c => esc(campeon(c))).join(', ')}.` : '', d.rivales.some(b => !b.real) ? 'El rol de cada rival es una estimación: si el tuyo es otro, púlsalo.' : ''].filter(Boolean).join(' ')}</p></section>`;
}

function draft() {
  const d = e.draft, r = d?.rol === 'TOP' || d?.rol === 'BOTTOM' ? d.rol : rolActual();
  const del = e.partidas.filter(p => p.rol === r), pool = porCampeon(del).slice(0, 12);
  const nombres = listaCampeones(e.campeones).map(([k, n]) => [String(k), n] as [string, string]);
  const mio = dMio || d?.mio || 0, rival = rivalDe(d, d?.rol ?? r, dRival);
  const contra = rival ? del.filter(p => p.rival === rival) : [], mu = mio && rival ? contra.filter(p => p.campeon === mio) : [];
  const pliegueMano = `<div class="dos"><section class="panel"><h2>Tus campeones de ${ROLES[r]}</h2>${pool.length ? `<table class="pool"><thead><tr><th>Campeón</th><th>Ganadas</th><th>Partidas</th><th>${rival ? 'Contra ' + esc(campeon(rival)) : ''}</th></tr></thead><tbody>${pool.map(c => {
    const x = contra.filter(p => p.campeon === c.campeon), no = d?.fuera.includes(c.campeon);
    return `<tr class="${no ? 'fuera' : ''}"><td>${boton('mio', c.campeon, `${cara(c.campeon)}<span>${esc(campeon(c.campeon))}</span>`, 'enlace', `aria-pressed="${mio === c.campeon}"`)}${no ? ' <span>fuera</span>' : ''}</td><td>${pct(c.wr)}</td><td>${c.n}</td><td>${rival ? x.length ? `${x.filter(p => p.gana).length} de ${x.length}` : 'nunca' : ''}</td></tr>`;
  }).join('')}</tbody></table><p class="pie">El orden tiene en cuenta cuántas has jugado: un 2 de 2 no pasa por delante de un 60% en 20.</p>` : sinPartidas()}</section>
  <section class="panel"><h2>Matchup</h2>${d?.rivales.length ? `<table class="equipo"><thead><tr><th>Rol</th><th>Equipo rival</th><th>Seguridad</th></tr></thead><tbody>${d.rivales.map(x =>
      `<tr><td>${ROLES[x.rol]}</td><td>${boton('rival', x.campeon, `${cara(x.campeon)}<span>${esc(campeon(x.campeon))}</span>`, 'enlace', `aria-pressed="${x.campeon === rival}"`)}</td><td>${x.real ? 'Confirmado' : x.seguro + '%'}</td></tr>`).join('')}</tbody></table>
      <p class="pie">Roles según dónde se juega más cada campeón. Si tu rival es otro, púlsalo.</p>` : ''}
    <label>Tu campeón<select data-c="dMio">${opciones([['0', 'Elige'], ...nombres], String(mio))}</select></label>
    <label>Rival de línea<select data-c="dRival">${opciones([['0', 'Elige'], ...nombres], String(rival))}</select></label>
    ${(d?.rol ?? r) === 'BOTTOM' ? `<label>Tu support<select data-c="dSocio">${opciones([['0', 'Elige'], ...nombres], String(socioDe(d, dSocio)))}</select></label><label>Su support<select data-c="dSop">${opciones([['0', 'Elige'], ...nombres], String(sopDe(d, dSop)))}</select></label>` : ''}
    ${mio ? `<p>${boton('estudiar', mio, `Ver la guía de ${esc(campeon(mio))}`)}</p>` : ''}${mio && rival ? `<p>${mu.length ? `Has ganado ${mu.filter(p => p.gana).length} de ${mu.length}. Oro al 15 de media: ${formato('oro15', media(mu.map(p => p.metricas.oro15)))}.` : 'Nunca has jugado este matchup, al menos en el historial guardado.'}</p>${notaMatchup(mio, rival)}` : vacio('Elige los dos campeones para ver tu historial y tus notas.')}</section></div>`;
  /** qué toca ahora: lo abierto va primero y lo demás, plegado debajo */
  const momento = e.jugadores?.length || e.fase === 'InProgress' ? 'partida' : !d ? 'fuera' : d.banea && !d.turno?.hecho ? 'banear' : d.turno && !d.turno.hecho ? 'elegir' : 'preparar';
  const bloques = (medio = '') => {
    const l: [k: string, abre: string, asoma: string, html: string][] = [
      ['ficha', 'partida', e.ficha?.rango ?? '', panelFicha()],
      ['picks', 'elegir', e.picks.slice(0, 3).map(p => campeon(p.campeon)).join(', '), panelPicks(mio, d?.rol ?? r)],
      ['baneos', 'banear', e.baneos.map(b => campeon(b.campeon)).join(', '), !d || d.banea ? panelBaneos(e.baneos, mio, !!d) : ''],
      ['mano', 'fuera', [mio && campeon(mio), rival && `contra ${campeon(rival)}`].filter(Boolean).join(' ') || 'Elígelos a mano', pliegueMano],
      ['modos', 'preparar', e.build?.modos?.find(m => m.puesta)?.nombre ?? '', panelModos(e.build)],
      ['runas', 'preparar', e.enRunas || e.runas?.runas[0]?.nombre || '', panelRunas(e.runas, mio)],
      ['lecciones', 'fuera preparar partida', e.lecciones[0]?.texto ?? 'Cruce nuevo para ti', panelLecciones(e.lecciones, mio, rival)],
      ['plan', 'preparar partida', e.plan?.espera ? `Ojo con su ${e.plan.espera.tecla}` : e.plan?.tramos[0] ? TRAMO[e.plan.tramos[0].que] : '', panelPlan(e.plan)],
      ['build', e.consejo ? 'partida' : '', e.build ? ordenDe(e.build).filter(p => e.build!.core.some(c => c.id === p.id)).map(p => p.nombre).join(', ') : '', panelBuild(e.build, mio, d?.rol === 'UTILITY')],
      ['diez', 'partida', '', panelDiez()],
      ['subir', '', `Empieza ${[...e.habilidades?.empieza ?? ''].join(', ')}`, panelHabilidades(mio)],
      ['despues', '', e.despues?.tramos[0]?.sitio ?? '', panelDespues(e.despues)],
      ['objetivo', '', '', !d?.rol || d.rol === r ? panelObjetivo(r, true) : ''],
    ];
    const abre = (x: typeof l[number]) => x[1].split(' ').includes(momento);
    const muere = rival && momento !== 'banear' && momento !== 'elegir' ? botonMuertes({ rival }, `Cómo mueres contra ${esc(campeon(rival))}`) : '';
    const pinta = (y: typeof l) => y.map(x => x[0] === 'mano' ? pliegue(`draft.${momento}.mano`, 'Campeón y rival', x[2], x[3], abre(x)) : plegar(`draft.${momento}.${x[0]}`, x[2], x[3], abre(x))).join('');
    return pinta(l.filter(abre)) + medio + pinta(l.filter(x => !abre(x))) + (muere && `<p class="expres">${muere}</p>`);
  };
  // eligiendo manda el reloj: sin el título grande, y la mesa justo debajo de lo que toca
  if (d && momento !== 'partida' && momento !== 'fuera') return `<h1 class="oculto">Draft</h1>${d.rol ? '' : filtros()}${bloques(panelMesa(d, rival))}`;
  return titulo('Draft') + `<p class="sub"><span class="banda">${d ? `${d.rol ? `Vas de ${ROLES[d.rol]}. ` : ''}${rival ? `Tu rival: ${esc(campeon(rival))}` : 'Tu rival aún no ha elegido'}` : 'Fuera de selección. Se rellena sola cuando entres; mientras, puedes preparar matchups'}</span></p>${d?.rol ? '' : filtros()}${bloques()}`;
}

const dia = (t: number) => new Date(t).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
function resumenSemana(r: MiRol) {
  const s = resumir(e, r, otroLunes(lunes(Date.now()), -atras)), domingo = new Date(s.a); domingo.setDate(domingo.getDate() - 1);
  const hay = e.partidas.some(p => p.rol === r && p.fecha < s.de), o = e.objetivos[r], f = s.foco, t = s.tocaba;
  const cab = `<div class="filtros"><div class="grupo" role="group" aria-label="Rol">${(['TOP', 'BOTTOM'] as MiRol[]).map(x => boton('rol', x, ROLES[x], 'accion', `aria-pressed="${x === r}"`)).join('')}</div>
    <div class="grupo" role="group" aria-label="Semana">${boton('atras', atras + 1, '← Anterior', 'accion', hay ? '' : 'disabled')}${boton('atras', atras - 1, 'Siguiente →', 'accion', atras ? '' : 'disabled')}</div></div>
    <h2 class="banda">${atras ? '' : 'Esta semana, '}${atras ? 'D' : 'd'}el ${dia(s.de)} al ${dia(domingo.getTime())}</h2>`;
  if (!s.n) return `<section>${cab}${vacio(`Ninguna partida de ${ROLES[r]} esta semana.`)}</section>`;
  const w = (n: number, de: number) => pct(n / de * 100);
  return `<section>${cab}
  <section class="panel foco repaso"><div><h2>La única cosa para ${atras ? 'la semana siguiente' : 'lo que queda'}</h2>${f ? `<p><span class="inv">${FALLOS[f.clave].nombre}</span></p><p><b>${FALLOS[f.clave].regla}</b></p>
    <p>${f.falla ? `Te pasa en ${f.falla} de ${f.de} partidas` : 'El repaso no lo ve, pero tú sí'}${f.propias ? `${f.falla ? ', y ' : ': '}lo has apuntado en ${f.propias}` : ''}.</p>
    ${o?.clave === f.clave ? '<p>Ya es tu objetivo.</p>' : ''}<div class="grupo">${o?.clave === f.clave ? '' : boton('ponObjetivo', f.clave, 'Ponerlo de objetivo')}${f.peor ? boton('abrirEn', `${f.peor.id}:${f.peor.t}`, 'Ver la peor') : ''}</div>`
    : `<p>${s.n < BASTANTES ? `Con ${plural(s.n, 'partida', 'partidas')} no se saca nada en claro. Hacen falta ${BASTANTES}.` : 'Ningún fallo se repite lo bastante. Sigue así.'}</p>`}</div>
  ${t ? `<p class="pie">Lo que tocaba: <b>${FALLOS[t.clave].nombre}</b>. ${{ mejor: '<span class="inv">Mejor</span>', peor: 'Peor', igual: 'Más o menos igual' }[t.va]}: de ${t.antes} de ${t.deAntes} partidas a ${t.ahora} de ${t.deAhora}.</p>` : ''}</section>
  <div class="dos"><section class="panel"><h2>Contra la semana anterior</h2><p>${s.ganadas} ganadas de ${s.n} (${w(s.ganadas, s.n)})${s.antes.n ? `. Antes, ${s.antes.ganadas} de ${s.antes.n} (${w(s.antes.ganadas, s.antes.n)})` : ''}.</p>
    ${s.metricas.length ? `<table><thead><tr><th>Media</th><th>Antes</th><th>Ahora</th><th></th></tr></thead><tbody>${s.metricas.map(m => `<tr><td>${METRICAS[m.metrica].corto}</td><td>${formato(m.metrica, m.antes)}</td><td><b>${formato(m.metrica, m.ahora)}</b></td><td>${{ mejor: '<span class="inv">Mejor</span>', peor: 'Peor', igual: 'Igual' }[cambio(m)]}</td></tr>`).join('')}</tbody></table>${s.n < 10 || s.antes.n < 10 ? '<p class="pie">Son pocas partidas: tómatelo como una pista, no como una sentencia.</p>' : ''}` : vacio(`Para comparar hacen falta ${BASTANTES} partidas en cada semana.`)}</section>
  <section class="panel"><h2>Lo que más se repite</h2>${s.fallos.length ? `<ul class="errores">${s.fallos.slice(0, 5).map(x => `<li><span>${PASA[x.clave]}</span><b>${x.falla} de ${x.de}</b><div class="avance" style="--p:${x.falla / x.de * 100}%"><i></i></div></li>`).join('')}</ul>` : vacio('Nada que se repita.')}</section></div>
  <section class="panel"><h2>Tus notas de la semana</h2>${s.notas.length ? `<ul class="jugadas">${s.notas.map(({ partida: p, marca: m }) => `<li>${boton('abrirEn', `${p.id}:${m.t}`, reloj(m.t), 'accion hora', `aria-label="Abrir la partida en el ${reloj(m.t)}"`)}<div><b>${esc(textoNota(m))}</b><span>${esc(campeon(p.campeon))} contra ${esc(campeon(p.rival))}, ${fecha(p.fecha)}</span></div></li>`).join('')}</ul>` : vacio('Ninguna. Al ver el vídeo de una partida, pulsa «Apuntar» y se queda en ese minuto.')}</section></section>`;
}
function semana() {
  const ahora = Date.now(), err = errores(recientes(e.partidas).slice(0, 50), e.diario), r = rolActual(), sug = evaluar(mias().slice(0, 20), e.ajustes.metas[r])[0]?.metrica ?? 'csMin';
  const max = err[0]?.n ?? 1;
  const arriba = titulo('Semana') + `<p class="sub"><span class="banda">De lunes a domingo, con todo lo que has jugado y apuntado</span></p>` + resumenSemana(r);
  return arriba + `<h2 class="banda">Metas de esta semana</h2>
  ${e.semana.length ? `<ul class="metas">${e.semana.map(m => {
    const x = progreso(m, e.partidas, ahora), listo = x.hechas >= m.veces;
    return `<li class="panel"><div class="cab"><h2>${METRICAS[m.metrica].nombre} ${METRICAS[m.metrica].menos ? '≤' : '≥'} ${formato(m.metrica, m.valor)}</h2>${boton('metaFuera', m.id, 'Quitar', 'accion', `aria-label="Quitar meta de ${METRICAS[m.metrica].nombre}"`)}</div>
    <p>${ROLES[m.rol]}. ${listo ? '<span class="inv">Conseguida</span> ' : ''}${x.hechas} de ${m.veces}, con ${plural(x.jugadas, 'partida jugada', 'partidas jugadas')}</p><div class="avance" style="--p:${Math.min(100, x.hechas / m.veces * 100)}%"><i></i></div></li>`;
  }).join('')}</ul>` : `<section class="panel">${vacio('Aún no tienes metas. Con una o dos va sobrado: mejor clavar una cosa que mirar cinco.')}</section>`}
  <div class="dos"><section class="panel"><h2>Nueva meta</h2><form data-form="metaNueva">
    <label>Rol<select name="rol">${opciones([['TOP', 'Top'], ['BOTTOM', 'ADC']], r)}</select></label>
    <label>Métrica<select name="metrica">${opciones(CLAVES.map(m => [m, METRICAS[m].nombre + (m === sug ? ' (tu punto flojo)' : '')]), sug)}</select></label>
    <label>Valor a cumplir<input name="valor" type="number" step="any" required value="${e.ajustes.metas[r][sug]}"></label>
    <label>En cuántas partidas<input name="veces" type="number" min="1" max="100" required value="5"></label>
    <button class="accion lleno">Añadir meta</button></form></section>
  <section class="panel"><h2>Errores que más repites</h2>${err.length ? `<p>De lo que apuntas en el diario, en tus últimas 50 partidas.</p><ul class="errores">${err.map(x => `<li><span>${esc(x.nombre)}</span><b>${x.n}</b><div class="avance" style="--p:${x.n / max * 100}%"><i></i></div></li>`).join('')}</ul>` : vacio('Abre una partida y apunta el error principal. Aquí verás cuál se repite.')}</section></div>`;
}

const CUANDO = ['Nivel 1 y 2', 'Nivel 3 a 5', 'Desde el 6', 'Min 14 a 20', 'Min 20 a 30', 'Desde el 30'];
const decimal = (n: number) => n.toLocaleString('es-ES', { maximumFractionDigits: 1 });
/** Todo lo de un campeón tuyo, para estudiarlo sin partida */
const VAN = { sube: 'Sube', baja: 'Baja', igual: 'Igual', pronto: 'Pronto para saberlo', poco: 'Se juega poco' };
const tocados = (r: MiRol) => (e.novedades?.[r] ?? []).filter(x => x.cambia);
function enCorto(r: MiRol) {
  const l = tocados(r), de = (va: string) => l.filter(x => x.va === va).map(x => campeon(x.campeon)), sube = de('sube'), baja = de('baja'), otros = l.filter(x => x.va !== 'sube' && x.va !== 'baja').map(x => campeon(x.campeon));
  const di = (t: string, n: string[]) => n.length ? `${t} ${n.slice(0, 4).join(', ')}${n.length > 4 ? ` y ${n.length - 4} más` : ''}. ` : '';
  return (di(sube.length > 1 ? 'Suben' : 'Sube', sube) + di(baja.length > 1 ? 'Bajan' : 'Baja', baja) + di(sube.length + baja.length ? 'También cambia algo de' : 'Cambia algo de', otros)).trim() || 'Nada que te afecte';
}
/** Lo que les cambia el último parche a los tuyos */
function panelParche(r: MiRol) {
  const n = e.novedades;
  if (!n) return '';
  const l = tocados(r), quietos = n[r].filter(x => !x.cambia), marca = (m: boolean | null) => m == null ? '·' : m ? '+' : '−', letra = (t: Tier | null) => t ? `${t.letra} (${t.puesto}.º)` : 'fuera';
  const cambios = (x: Novedad) => [...x.riot, ...x.objetos].map(c => `<li><b>${marca(c.mejor)}</b><div>${esc(c.texto)}</div></li>`).join('') + [x.build && ['Build', x.build], x.runas && ['Runas', x.runas + (x.repasar ? ' Las que te pongo yo siguen siendo las de antes hasta que las repase.' : '')]].flatMap(y => y ? [`<li><b>·</b><div><b>${y[0]}.</b> ${esc(y[1])}</div></li>`] : []).join('');
  return pliegue('g.parche', `Qué te cambia el ${esc(n.parche)}`, enCorto(r), `<section class="panel lecciones parche"><p>${n.espera ? `El ${esc(n.parche)} acaba de salir: ya sé qué ha tocado Riot, pero aún no hay partidas para decirte quién sube y quién baja.` : n.compara ? `Tus campeones en el ${esc(n.parche)} al lado del ${esc(n.compara)}.` : `Aquí va lo que tocó Riot del ${esc(n.de)} al ${esc(n.parche)}. En el siguiente parche te diré también quién sube, quién baja y si cambian sus builds o sus runas: hasta ahora no guardaba el anterior.`}</p>
  ${l.map(x => `<article><h3>${cara(x.campeon)}${boton('gMio', x.campeon, esc(campeon(x.campeon)), 'enlace')}${x.va && x.va !== 'igual' ? `<span class="${x.va === 'sube' ? 'inv' : ''}">${VAN[x.va]}</span>` : ''}</h3>
    ${x.va === 'igual' && x.ahora ? `<p>Tier: ${letra(x.ahora)}, gana el ${decimal(x.ahora.gana)}%. Más o menos como antes.</p>` : x.antes || x.ahora ? `<p>Tier: ${letra(x.antes)} → <b>${letra(x.ahora)}</b>${x.antes && x.ahora ? `. Gana el ${decimal(x.ahora.gana)}%, antes el ${decimal(x.antes.gana)}%` : ''}.</p>` : ''}${(c => c && `<ul>${c}</ul>`)(cambios(x))}</article>`).join('') || vacio('Riot no ha tocado ni a tus campeones ni sus objetos, y nada se ha movido lo bastante.')}
  ${l.length && quietos.length ? `<p>Sin cambios: ${quietos.map(x => esc(campeon(x.campeon))).join(', ')}.</p>` : ''}
  <p class="pie">Lo que toca Riot sale de sus datos: vida, daño de ataque, enfriamientos, costes, alcances y objetos. El daño de cada habilidad no viene ahí, así que míralo en las notas del parche.${n.compara ? ' Lo demás es de las clasificatorias de RiftMind; solo digo que alguien sube o baja si no parece casualidad.' : ''}</p></section>`);
}

function campeones() {
  const r = rolActual(), l = e.ajustes.pool[r], g = guia?.campeon === gMio && guia.rol === r ? guia : null;
  let arriba = titulo('Campeones') + `<p class="sub"><span class="banda">Todo lo de los tuyos en un sitio, sin tener que estar en partida</span></p>
  <div class="filtros"><div class="grupo" role="group" aria-label="Rol">${(['TOP', 'BOTTOM'] as MiRol[]).map(x => boton('rol', x, ROLES[x], 'accion', `aria-pressed="${x === r}"`)).join('')}</div></div>
  <div class="chapas mios">${l.map(c => boton('gMio', c, `${cara(c)}<span>${esc(campeon(c))}</span>`, 'accion', `aria-pressed="${c === gMio}"`)).join('')}</div>`;
  if (l.length) arriba += panelParche(r);
  if (!l.length) return arriba + `<section class="panel">${vacio('No tienes campeones en este rol. Añádelos en Ajustes, en «Mis campeones».')}</section>`;
  if (!g) return arriba + `<section class="panel">${vacio('Leyendo…')}</section>`;
  const n = esc(campeon(g.campeon)), punto = (t: string, x: string) => x ? `<h3>${t}</h3><p>${esc(x)}</p>` : '';
  const max = Math.max(...g.fuerza);
  const fila = (c: CruceGuia) => `<tr><td>${boton('gRival', c.rival, `${cara(c.rival)}<span>${esc(campeon(c.rival))}</span>`, 'enlace', `aria-pressed="${c.rival === gRival}"`)}</td><td>${c.pct == null ? '–' : decimal(c.pct) + '%'}</td><td>${c.n ? `${c.ganadas} de ${c.n}` : ''}</td></tr>`;
  const tabla = (t: string, x: CruceGuia[]) => x.length ? `<div><h3>${t}</h3><table class="cruces"><thead><tr><th>Rival</th><th>Gana</th><th>Tú</th></tr></thead><tbody>${x.map(fila).join('')}</tbody></table></div>` : '';
  const sops = (t: string, x: Guia['parejas']['bien']) => x.length ? `<div><h3>${t}</h3><table class="cruces"><tbody>${x.map(s => `<tr><td><span class="enlace">${cara(s.campeon)}<b>${esc(campeon(s.campeon))}</b></span></td><td>${s.puntos > 0 ? '+' : ''}${decimal(s.puntos)}</td></tr>`).join('')}</tbody></table></div>` : '';
  const p = g.plan, nombres = listaCampeones(e.campeones).filter(([k]) => k !== g.campeon).map(([k, x]) => [String(k), x] as [string, string]);
  return arriba + `<section class="panel build estudio"><div class="cab"><h2>${n}</h2></div>
  ${g.propia ? `<p class="grande">${esc(g.es)}</p>` : `<p>De ${n} no tengo guía propia, solo de los que vienen de serie. Aun así, aquí salen sus cruces y lo tuyo.</p>`}
  <p>${g.tier ? `<b class="inv">${g.tier.letra}</b> en la tier list de ${ROLES[g.rol]}: ${g.tier.puesto}.º de ${g.tier.de}. ` : ''}${g.media != null ? `Gana el ${decimal(g.media)}% de sus partidas en el parche ${esc(g.parche)}. ` : ''}${g.tuyas.n ? `Tú llevas ${g.tuyas.ganadas} de ${g.tuyas.n}.` : 'Aún no lo has jugado en este rol.'}</p>
  ${g.fuerza.length === 6 ? `<h3>Cuándo eres fuerte</h3><ol class="fuerza">${g.fuerza.map((f, i) => `<li class="${f === max ? 'tope' : ''}"><span>${CUANDO[i]}</span><i role="img" aria-label="${f} de 5">${Array.from({ length: 5 }, (_, k) => `<b class="${k < f ? 'si' : ''}"></b>`).join('')}</i></li>`).join('')}</ol>` : ''}
  <div class="columnas"><div>${punto('Cómo ganas', g.ganas)}</div><div>${punto('Tu primer momento', g.momento)}</div><div>${punto('Tu mejor momento', g.pico)}</div></div></section>
  ${g.modos.length ? pliegue('g.modos', 'Sus builds', g.modos.map(m => m.nombre).join(', '), `<section class="panel"><p>En el draft te digo cuál va mejor contra los que salgan, con sus runas.</p>${tarjetas(g.modos, false)}</section>`, true) : ''}
  ${g.combos.length ? pliegue('g.combos', 'Combos y lo que no hay que hacer', g.combos.map(c => c[0]).join(', '), `<section class="panel lecciones"><div class="mitades"><div><h3>Combos</h3><ul>${g.combos.map(([a, b], i) => `<li><b>${i + 1}</b><div><b>${esc(a)}</b><span>${esc(b)}</span></div></li>`).join('')}</ul></div>
    <div><h3>No hagas esto</h3><ul>${g.evita.map(x => `<li><b>!</b><div>${esc(x)}</div></li>`).join('')}</ul></div></div></section>`, true) : ''}
  ${pliegue('g.cruces', 'Contra quién', g.peores[0] ? `Lo peor: ${g.peores.slice(0, 3).map(c => campeon(c.rival)).join(', ')}` : 'Elige un rival', `<section class="panel build"><p>Pulsa uno y te digo cómo jugarle.</p><div class="columnas">${tabla('Los peores', g.peores)}${tabla('Los mejores', g.mejores)}${tabla('Los que más te salen', g.vistos)}</div>
    ${g.counters.malos.length || g.counters.buenos.length ? `<p class="counters">${([['Lo counterean', g.counters.malos], ['Counterea a', g.counters.buenos]] as [string, number[]][]).filter(x => x[1].length).map(([t, l]) => `<b>${t}:</b> ${l.map(c => boton('gRival', c, esc(campeon(c)), 'enlace', `aria-pressed="${c === gRival}"`)).join(' ')}`).join('<br>')}<br><small>Según la tabla de ${DE_QUIEN}. Es su opinión; los porcentajes de arriba son de partidas.</small></p>` : ''}
    <label>Otro rival<select data-c="gRival">${opciones([['0', 'Elige'], ...nombres], String(gRival))}</select></label></section>
    <div id="contra">${gRival ? `${p ? panelPlan(p) : `<section class="panel"><p>Contra ${esc(campeon(gRival))} no tengo plan.</p></section>`}<section class="panel"><h2>Tus notas contra ${esc(campeon(gRival))}</h2>${notaMatchup(g.campeon, gRival)}</section>` : ''}</div>`, true)}
  ${g.teclas.length ? pliegue('g.teclas', 'Habilidad a habilidad', 'Para qué sirve cada una', `<section class="panel lecciones teclado"><ul>${g.teclas.map(t => `<li><b class="inv">${t.tecla}</b><div>${t.nombre ? `<b>${esc(t.nombre)}</b>${t.segundos ? `, ${decimal(t.segundos)} s al nivel 1` : ''}` : ''}<span>${esc(t.texto)}</span></div></li>`).join('')}</ul></section>`) : ''}
  ${g.habilidades ? plegar('g.subir', `Empieza ${[...g.habilidades.empieza].join(', ')}`, panelHabilidades(g.campeon, g.habilidades)) : ''}
  ${g.parejas.bien.length ? pliegue('g.sops', 'Supports', `Lo mejor: ${g.parejas.bien.slice(0, 3).map(s => campeon(s.campeon)).join(', ')}`, `<section class="panel build"><div class="columnas">${sops('Con quién va bien', g.parejas.bien)}${sops('Con quién va mal', g.parejas.mal)}${sops('Los que más le molestan', g.parejas.cuidado)}</div><p class="pie">Puntos de victoria por encima o por debajo de lo normal para esos dos.</p></section>`) : ''}
  ${g.pelea ? pliegue('g.luego', 'Después de la línea', g.pelea, `<section class="panel build plan"><div class="columnas"><div>${punto('En pelea', g.pelea)}</div><div>${punto('Si vais por delante', g.delante)}</div><div>${punto('Si vais por detrás', g.detras)}</div></div></section>`) : ''}
  <p class="pie">Los consejos están contrastados con las habilidades del parche 26.24 y con ${fuentes(g.campeon)}. Los porcentajes son de partidas de verdad y se ponen al día solos.</p>`;
}

const CORTES = { parado: 'La has parado aquí.', cortado: 'Se ha cortado aquí.', largo: 'Era tan larga que no ha cabido entera.', rechazo: 'No ha querido seguir por aquí.' };
/** Lo que escribe el coach: párrafos, listas, negrita y minutos. Todo lo demás sale tal cual */
function deCoach(t: string, id: string) {
  const p = e.partidas.find(p => String(p.id) === id);
  const linea = (l: string) => esc(l).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[(\d{1,2}):([0-5]\d)\]/g, (todo, m, s) => {
    const seg = Number(m) * 60 + Number(s);
    return p && seg <= p.dur ? boton('ver', `${p.id}:${seg}`, `${m}:${s}`, 'minuto', `aria-label="Ver el ${m}:${s}"`) : todo.slice(1, -1);
  });
  return t.split(/\n{2,}/).map(b => {
    let html = '', lista: string[] = [];
    const cierra = () => { if (lista.length) html += `<ul>${lista.map(x => `<li>${linea(x)}</li>`).join('')}</ul>`; lista = []; };
    for (const l of b.split('\n')) { const x = /^\s*(?:[-*•]|\d+[.)])\s+(.*)/.exec(l); if (x) lista.push(x[1]); else if (l.trim()) { cierra(); html += `<p>${linea(l.replace(/^#+\s*/, ''))}</p>`; } }
    cierra();
    return html;
  }).join('');
}
const deQue = (k: string) => { const p = e.partidas.find(p => String(p.id) === k); return k === 'general' ? 'Cómo voy' : p ? `${campeon(p.campeon)} contra ${campeon(p.rival)}, ${fecha(p.fecha)}` : 'Partida antigua'; };
const PREGUNTAS = {
  general: ['¿Qué es lo que más me frena?', '¿Qué practico esta semana?', '¿Con quién debería jugar más y con quién menos?', '¿Qué hago distinto cuando gano?'],
  partida: ['¿Dónde se me fue la partida?', '¿Qué hago distinto en este cruce la próxima vez?', 'Repasa mis muertes: ¿cuáles pude evitar?', '¿Cómo aprovecho mejor el oro que saco en línea?'],
};
/** El coach con IA. Sin clave explica qué es, qué se manda y cuánto cuesta */
function coach() {
  const x = e.coach, arriba = titulo('Coach');
  if (!x) return arriba;
  if (!x.clave) return arriba + `<p class="sub"><span class="banda">Pregúntale a Claude por tus partidas</span></p>
  <section class="panel lecciones"><h2>Ponlo en marcha</h2><p>Lee los datos de tus partidas y te contesta: dónde se te fue, qué practicar, qué cambiar en un cruce. No ve el vídeo.</p>
    <ul><li><b>1</b><div>Entra en la web de Claude para desarrolladores, crea una clave y mete algo de saldo. <span>Se paga aparte de claude.ai: tener Claude Pro no sirve aquí.</span><p>${boton('coachWeb', '', 'Abrir la web')}</p></div></li>
    <li><b>2</b><div>Pega la clave aquí.<span>Se guarda cifrada en este PC. No sale en los informes ni se la paso a nadie que no sea Claude.</span></div></li></ul>
    <form data-coach="clave"><label>Tu clave<input name="valor" type="password" required placeholder="sk-ant-…" autocomplete="off" spellcheck="false"></label><button class="accion">Guardar clave</button></form></section>
  <section class="panel"><h2>Antes de empezar</h2><h3>Qué se manda</h3><p>Tus números, tus fallos, los campeones de la partida y lo que has apuntado en el diario y en las notas. Va a Anthropic, que lo guarda 30 días. Tu nombre no va, ni los de los demás, salvo que los escribas tú.</p>
    <h3>Cuánto cuesta</h3><p>Calculo unos 7 céntimos de dólar por respuesta. Para solo al llegar a ${dolar(x.tope)} al mes, y ese tope lo cambias tú.</p></section>`;
  const c = e.charlas[charla], a = x.escribiendo, aqui = a?.clave === charla ? a : null, general = charla === 'general';
  const ultimas = recientes(e.partidas.filter(p => p.rol === 'TOP' || p.rol === 'BOTTOM')).slice(0, 4).map(p => String(p.id));
  const otras = Object.entries(e.charlas).filter(([k]) => k !== 'general').sort((p, q) => q[1].fecha - p[1].fecha).slice(0, 6).map(([k]) => k);
  const temas = [...new Set(['general', charla, ...ultimas, ...otras])];
  const nuevas = general && c ? e.partidas.filter(p => p.fecha > c.fecha).length : 0;
  return arriba + `<p class="sub"><span class="banda">Contesta con tus datos delante. No ha visto el vídeo y se puede equivocar</span></p>
  <div class="chapas">${temas.map(k => boton('charla', k, esc(deQue(k)), 'accion', `aria-pressed="${k === charla}"`)).join('')}</div>
  <section class="panel charla"><div class="cab"><h2>${esc(deQue(charla))}</h2>${c ? boton('coachBorrar', charla, 'Empezar de cero') : ''}</div>
    ${nuevas ? `<p>Has jugado ${plural(nuevas, 'partida', 'partidas')} desde que empezasteis. Empieza de cero para que las tenga en cuenta.</p>` : ''}
    ${(c?.turnos ?? []).map(t => `<div class="turno ${t.yo ? 'yo' : ''}"><b>${t.yo ? 'Tú' : 'Coach'}</b><div>${t.yo ? `<p>${esc(t.texto)}</p>` : deCoach(t.texto, charla)}${t.corte ? `<p class="pie">${CORTES[t.corte]}</p>` : ''}</div></div>`).join('')}
    ${aqui ? `<div class="turno yo"><b>Tú</b><div><p>${esc(aqui.pregunta)}</p></div></div><div class="turno"><b>Coach</b><div id="escribe">${aqui.texto ? deCoach(aqui.texto, charla) : '<p>Pensando…</p>'}</div></div><p>${boton('coachParar', '', 'Parar')}</p>` : ''}
    ${x.enPartida ? '<p>Estás en partida. Pregúntale al acabar.</p>' : a ? (aqui ? '' : '<p>Está contestando en otra charla.</p>') : `${c ? '' : `<div class="chapas sugeridas">${PREGUNTAS[general ? 'general' : 'partida'].map(t => boton('preguntar', t, esc(t))).join('')}</div>`}
    <form data-coach="preguntar"><label>${c ? 'Sigue preguntando' : 'O pregúntale lo que quieras'}<textarea name="texto" data-c="coach" rows="2" maxlength="2000" required>${esc(borrador)}</textarea></label><button class="accion">Preguntar</button></form>`}</section>
  <details class="pliegue" data-k="c.ve" ${abiertos.has('c.ve') ? 'open' : ''}><summary><h2>Qué se le manda</h2><span>Míralo tal cual</span></summary><section class="panel"><pre id="loqueve">${esc(loQueVe)}</pre></section></details>
  ${pliegue('c.gasto', 'Gasto y clave', `Unos ${dolar(x.gastado)} de ${dolar(x.tope)} este mes`, `<section class="panel"><p>Llevas unos ${dolar(x.gastado)} este mes. Lo calculo yo con lo que ocupa cada respuesta; lo que cuenta es lo que ponga en la web de Claude.</p>
    <form data-coach="tope"><label>Parar al llegar a (dólares al mes)<input name="valor" type="number" min="0.5" max="200" step="0.5" required value="${x.tope}"></label><button class="accion">Guardar tope</button></form>
    <p>${boton('coachSinClave', '', 'Quitar mi clave de este PC')}</p></section>`)}`;
}
const dolar = (n: number) => `${n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $`;
const alCoach = (que: string, x: object = {}) => hacer('coach', { que, clave: charla, ...x });
async function verLoQueManda() { const r = abiertos.has('c.ve') && e.coach?.clave ? await alCoach('ver') : null; loQueVe = r?.ok ? r.valor : ''; const el = document.getElementById('loqueve'); if (el) el.textContent = loQueVe; }
async function preguntar(texto: string) {
  borrador = '';
  (document.activeElement as HTMLElement | null)?.blur();
  const donde = charla, r = await alCoach('preguntar', { texto });
  e = await window.elo.estado();
  // si no ha llegado a contestar nada, que no haya que escribirlo otra vez
  if (!r.ok && donde === charla && !borrador && e.charlas[donde]?.turnos.at(-2)?.texto !== texto) borrador = texto;
  if (vista === 'coach' || !escribiendo()) pintar(); else pendiente = true;
}

// lo que sale debajo al escribir un campeón. Con Intro entra el primero
const encontrados = () => buscarCampeon(busca, e.campeones, e.ajustes.pool[rolActual()]).slice(0, 6);
function hallados() {
  if (!busca.trim()) return '';
  const l = encontrados(), ya = buscarCampeon(busca, e.campeones)[0];
  return l.length ? `<div class="chapas">${l.map(([id, n], i) => boton('poolDentro', id, esc(n), 'accion' + (i ? '' : ' primero'), `aria-label="Añadir ${esc(n)}"`)).join('')}</div>`
    : vacio(!Object.keys(e.campeones).length ? 'Abre el cliente del LoL para cargar los campeones.' : ya ? `${esc(ya[1])} ya está.` : 'No hay ninguno con ese nombre.');
}
async function meter(id: number) {
  const r = await hacer('pool', { rol: rolActual(), id, dentro: true });
  if (r.ok) busca = '';
  await repintar();
  document.querySelector<HTMLElement>('[data-c=pool]')?.focus({ preventScroll: true });
}

/** Qué sale de cada overlay. Se guarda solo, y si los estás colocando cambian al momento */
function panelOverlays() {
  const a = e.ajustes, casilla = (n: string, texto: string, si: boolean) => `<label class="marca"><input type="checkbox" name="${n}" ${si ? 'checked' : ''}><span>${texto}</span></label>`;
  return `<section class="panel overlays"><div class="cab"><h2>Overlays</h2><div class="grupo">${boton('capasDeSerie', '', 'Dejarlos como venían')}${boton('moverOverlay', '', e.moviendo ? 'Fijar aquí' : 'Ver y mover los overlays', 'accion lleno')}</div></div>
  <p>Marca lo que quieras ver. Se guarda solo, y con «Ver y mover» lo ves cambiar al momento.</p>
  <form data-auto="overlays"><div class="piezas">${NOMBRES.map(c => `<fieldset><legend>${CAPAS[c].nombre}</legend><p>${CAPAS[c].que}</p>${casilla(CAPAS[c].ajuste, '<b>Mostrarlo</b>', a[CAPAS[c].ajuste])}
    <div class="partes">${CAPAS[c].partes.map(([k, n]) => casilla(`${c}.${k}`, n, !a.fuera.includes(`${c}.${k}`))).join('')}</div>
    <label>Tamaño<select name="tamano.${c}">${opciones(TAMANOS.map(([n, t]) => [String(n), t]), String(a.tamanos[c]))}</select></label></fieldset>`).join('')}</div>
  <div class="mitades"><label>Opacidad (%)<input name="opacidad" type="number" min="15" max="100" required value="${a.opacidad}"></label><label>Opacidad con Tab apretado (%)<input name="opacidadTab" type="number" min="15" max="100" required value="${a.opacidadTab}"></label></div></form>
  <p class="pie">Pon el juego en «Sin bordes»: en pantalla completa no se ve nada encima. Salen solos al entrar en partida y no se pueden pinchar. En partida, mantén Tab y arrástralos. Ctrl+Shift+L los oculta y los vuelve a sacar.</p></section>`;
}
function ajustes() {
  const r = rolActual(), a = e.ajustes;
  return titulo('Ajustes') + `<div class="filtros"><div class="grupo" role="group" aria-label="Rol">${(['TOP', 'BOTTOM'] as MiRol[]).map(x => boton('rol', x, ROLES[x], 'accion', `aria-pressed="${x === r}"`)).join('')}</div></div>
  ${plegar('a.pool', a.pool[r].map(campeon).join(', ') || 'Ninguno', `<section class="panel"><h2>Mis campeones de ${ROLES[r]}</h2><p>De aquí salen las recomendaciones del draft, además de los que más juegas.</p>
    ${a.pool[r].length ? `<div class="chapas">${a.pool[r].map(c => boton('poolFuera', c, `${esc(campeon(c))} ×`, 'accion', `aria-label="Quitar ${esc(campeon(c))}"`)).join('')}</div>` : vacio('No tienes ninguno en este rol.')}
    ${quitados[r].length || POOL[r].some(c => !a.pool[r].includes(c)) ? `<div class="chapas">${quitados[r].length ? boton('poolVuelve', '', `Deshacer: vuelve ${esc(campeon(quitados[r].at(-1)!))}`) : ''}${POOL[r].some(c => !a.pool[r].includes(c)) ? boton('poolDeSerie', r, 'Recuperar los de siempre') : ''}</div>` : ''}
    <label>Añadir campeón<input data-c="pool" type="text" value="${esc(busca)}" placeholder="Escribe su nombre" autocomplete="off" spellcheck="false"></label>
    <div id="hallados" aria-live="polite">${hallados()}</div></section>`, true)}
  ${plegar('a.metas', `${formato('csMin', a.metas[r].csMin)} CS/min, ${formato('muertes', a.metas[r].muertes)} muertes…`, `<section class="panel"><h2>Metas de ${ROLES[r]}</h2>
    <p>Vienen puestas a ojo para Platino y Esmeralda, no son medias oficiales. Lo suyo es ajustarlas a lo que haces cuando ganas.</p>
    <form data-form="metas" data-rol="${r}">${CLAVES.map(m => `<label class="lado"><span>${METRICAS[m].nombre} ${METRICAS[m].menos ? '(máximo)' : '(mínimo)'}</span><input name="${m}" type="number" step="any" required value="${a.metas[r][m]}"></label>`).join('')}
    <div class="grupo"><button class="accion lleno">Guardar metas</button>${boton('usarMias', r, 'Usar mis medias al ganar')}</div></form></section>`)}
  ${plegar('a.app', 'Grabar, leer los CS, Destello, carpeta del LoL', `<section class="panel"><h2>App</h2><form data-form="ajustes">
    <label class="marca"><input type="checkbox" name="delante" ${a.delante ? 'checked' : ''}><span>Ponerme la app delante cuando sale partida y cuando me toca banear o elegir</span></label>
    <label class="marca"><input type="checkbox" name="leerCs" ${a.leerCs ? 'checked' : ''}><span>Leer los CS de la pantalla para que salgan exactos. Pon el juego en ventana sin bordes</span></label>
    <label class="marca"><input type="checkbox" name="sinFiltro" ${a.sinFiltro ? 'checked' : ''}><span>Imágenes a color, sin la trama de puntos</span></label>
    <label class="marca"><input type="checkbox" name="grabar" ${a.grabar ? 'checked' : ''}><span>Grabar mis partidas para verlas en la app</span></label>
    <label>Espacio máximo para los vídeos (GB)<input name="gigas" type="number" min="2" max="2000" required value="${a.gigas}"></label>
    <label>Tecla del Destello al importar<select name="flash">${opciones([['', 'Donde ya lo tenga'], ['D', 'En la D'], ['F', 'En la F']], a.flash)}</select></label>
    <label>Resaltar el oro sin gastar a partir de<input name="avisoOro" type="number" min="100" max="10000" required value="${a.avisoOro}"></label>
    <label>Avisarme de parar tras estas derrotas seguidas<input name="derrotas" type="number" min="1" max="10" required value="${a.derrotas}"></label>
    <label>Carpeta de League of Legends<span class="junto"><input name="carpeta" type="text" value="${esc(a.carpeta)}" placeholder="Se busca sola">${boton('elegirCarpeta', '', 'Elegir')}</span></label>
    <button class="accion">Guardar ajustes</button></form></section>`)}
  ${plegar('a.overlays', NOMBRES.filter(c => a[CAPAS[c].ajuste]).map(c => CAPAS[c].nombre).join(', ') || 'Todos quitados', panelOverlays())}
  ${plegar('a.voz', a.voz.length ? `${a.voz.length} de ${Object.keys(AVISOS).length} avisos` : 'Apagados', panelVoz())}
  ${pliegue('a.videos', 'Vídeos y repeticiones', a.grabar ? 'Grabando tus partidas' : 'Sin grabar', `<section class="panel"><h3>Vídeos</h3><p>Se graba solo la ventana del juego, sin sonido, y no sale de tu PC. Llevas ${gigas(Object.values(e.videos).reduce((s, v) => s + tamano(v), 0))}. Al llegar al máximo, de los más viejos se quedan solo tus muertes y, si no basta, se borran. Los que marques para conservar no se tocan.</p>${boton('videoCarpeta', '', 'Abrir la carpeta')}
    <h3>Repeticiones</h3><p>Al pulsar un minuto del repaso se abre la repetición. Para que además salte sola a ese minuto hay que permitirlo en el juego: añade la línea «EnableReplayApi=1» a su game.cfg y la quita si lo desactivas.</p>
    ${boton('saltar', '', a.saltar ? 'Saltar al minuto: sí' : 'Saltar al minuto: no', 'accion', `aria-pressed="${a.saltar}"`)}</section>`)}
  ${pliegue('a.version', 'Versión y problemas', e.version ?? '', `<section class="panel"><h3>Versión ${esc(e.version)}</h3><p>Se actualiza sola: busca versiones nuevas al abrirse y cada hora.</p>${boton('buscarVersion', '', 'Buscar ahora')}${e.cifras ? `<p class="pie">Los cruces y parejas son del parche ${esc(e.cifras.parche)}, con datos del ${dia(Date.parse(e.cifras.fecha))}. Se actualizan solos.</p>` : ''}
    <h3>¿Algo va mal?</h3><p>Guarda un archivo con lo último que ha hecho la app y lo que ha contestado el cliente. No lleva tu nombre, ni tus notas, ni sale de tu PC si no lo mandas tú.</p>${boton('informe', '', 'Guardar informe')}</section>`)}
        <p class="sub"><span class="banda">Atomic Elo no está avalada por Riot Games. Tus datos se quedan en este PC, menos lo que le preguntes al coach.</span></p>`;
}

const PANTALLAS: Record<Vista, () => string> = { inicio, partidas, draft, campeones, coach, semana, ajustes: () => { const u = ultimoChequeo(); return ajustes() + (u ? plegar('a.chequeo', '', panelChequeo(u[0], `Chequeo de tu última partida: ${esc(campeon(u[1].vivo?.mio ?? u[1].draft?.mio ?? 0))}, ${fecha(u[1].fecha)} a las ${hora(u[1].fecha)}`)) : ''); } };
const quitarRotas = () => document.querySelectorAll<HTMLImageElement>('.cara img').forEach(i => { i.onerror = () => i.parentElement!.remove(); });
function pintar() {
  pendiente = false; sucio = false; dibujos = [];
  const foco = document.activeElement as HTMLElement | null, clave = foco?.dataset?.a ? `[data-a="${foco.dataset.a}"][data-v="${CSS.escape(foco.dataset.v ?? '')}"]` : foco?.dataset?.c ? `[data-c="${foco.dataset.c}"]` : foco?.parentElement?.dataset.p ? `[data-p="${foco.parentElement.dataset.p}"] > summary` : '';
  const y = scrollY;
  document.body.classList.toggle('sinfiltro', e.ajustes.sinFiltro);
  $('nav').innerHTML = (Object.keys(VISTAS) as Vista[]).map(v => boton('ir', v, VISTAS[v], 'accion', v === vista ? 'aria-current="page"' : '')).join('');
  $('conexion').innerHTML = `<span class="banda">${e.demo ? 'Demo con datos inventados' : e.conectado ? esc(e.nombre) : 'Cliente del LoL cerrado'}${e.grabando ? '. Grabando' : ''}</span>${e.conectado ? boton('sincronizar', '', e.sincronizando ? 'Leyendo…' : 'Actualizar', 'accion', e.sincronizando ? 'disabled' : '') : ''}`;
  pintarMando();
  $('vista').innerHTML = (e.novedad ? `<div class="novedad"><p>Versión ${esc(e.novedad)} lista. Se instala al cerrar la app.</p>${boton('instalarVersion', '', 'Reiniciar ahora')}</div>` : '') + PANTALLAS[vista]() + (e.aviso ? `<p class="racha">${esc(e.aviso)}</p>` : '');
  const k = vista === 'partidas' ? suelto || String(abierta ?? '') : '', v = e.videos[k];
  visor.poner(document.getElementById('visor'), v ? { clave: k, clips: v.clips, momentos: momentos(k) } : null);
  carrete.poner(document.getElementById('carrete'), muertes ? tomas(muertes) : []);
  marcarToma(carrete.actual);
  document.querySelectorAll<HTMLElement>('.grafica').forEach((el, i) => { el.dataset.i = String(i); if (el.clientWidth) dibujos[i](el); }); // las plegadas, al abrir
  quitarRotas();
  $('globo').hidden = true;
  if (clave) document.querySelector<HTMLElement>(clave)?.focus({ preventScroll: true });
  scrollTo(0, y);
}
/** Pinta ya, sin perder lo que tengas a medias en un formulario */
async function repintar() {
  e = await window.elo.estado();
  const campos = () => [...document.querySelectorAll<HTMLInputElement>('form[data-form] [name]')], estaba = sucio, antes = campos().map(i => [i.name, i.value, i.checked] as const);
  pintar();
  if (!estaba) return;
  campos().forEach((i, n) => { const x = antes[n]; if (x?.[0] !== i.name) return; if (i.type === 'checkbox') i.checked = x[2]; else i.value = x[1]; });
  sucio = true;
}
const escribiendo = () => sucio || !!document.fullscreenElement || !!document.activeElement?.matches('main :is(input, textarea, select:open)');
let relojAviso: ReturnType<typeof setTimeout>;
function avisar(t: string) {
  $('aviso').textContent = t; $('aviso').hidden = false;
  clearTimeout(relojAviso); relojAviso = setTimeout(() => { $('aviso').hidden = true; }, 5000);
}
async function hacer(q: string, x?: unknown) {
  const r = await window.elo.accion(q, x);
  if (!r.ok) avisar(r.error ?? 'Algo ha fallado.');
  return r;
}
async function traerGuia() {
  const r = rolActual(), l = e.ajustes.pool[r], mio = gMio || (l.includes(guia?.campeon ?? 0) && guia!.campeon) || l[0] || 0, rival = gRival;
  gMio = mio;
  if (!mio) { guia = null; pintar(); return; }
  const x = await hacer('guia', { mio, rol: r, rival });
  if (gMio !== mio || gRival !== rival) return; // ya has pulsado otro
  guia = x.ok ? x.valor : null; pintar();
}
const elegir = () => { if (vista === 'draft') void hacer('elegir', { mio: dMio, rival: dRival, rol: e.draft?.rol ?? rolActual(), socio: dSocio, sop: dSop }); };
async function traer(forzar = false) {
  const antes = e?.fase, marcado = e?.draft?.mio, orden = e?.mando?.accion;
  e = await window.elo.estado();
  if (e.mando.accion !== orden) buscaM = '';
  if (e.fase === 'ChampSelect' && antes !== 'ChampSelect') { dMio = dRival = dSocio = dSop = 0; if (!e.demo && !escribiendo()) vista = 'draft'; }
  if (e.draft && e.draft.mio !== marcado) dMio = 0; // has marcado otro en el cliente: manda ese
  if (e.repasada && e.repasada !== repasada) { repasada = e.repasada; if (e.fase !== 'ChampSelect' && !escribiendo()) { vista = 'partidas'; muertes = null; suelto = ''; abierta = repasada; scrollTo(0, 0); } }
  if (forzar || !escribiendo()) { pintar(); return; }
  pendiente = true;
  pintarMando();
  // los overlays se pueden quitar desde fuera: sus casillas van al día aunque estés con otro formulario
  const o = document.querySelector('.overlays'), foco = document.activeElement as HTMLInputElement;
  if (!o || (o.contains(foco) && foco.matches('[type=number], select:open'))) return;
  const n = o.contains(foco) ? foco.name : '';
  o.outerHTML = panelOverlays();
  if (n) document.querySelector<HTMLElement>(`.overlays [name="${n}"]`)?.focus({ preventScroll: true });
}

document.addEventListener('click', async ev => {
  const b = (ev.target as Element).closest<HTMLElement>('[data-a]');
  if (!b) return;
  const v = b.dataset.v!;
  switch (b.dataset.a) {
    case 'ir': muertes = null; vista = v as Vista; atras = 0; abierta = null; suelto = ''; pintar(); scrollTo(0, 0); if (vista === 'campeones') await traerGuia(); break;
    case 'gMio': gMio = Number(v); gRival = 0; await traerGuia(); break;
    case 'gRival': gRival = gRival === Number(v) ? 0 : Number(v); await traerGuia(); if (gRival) document.getElementById('contra')?.scrollIntoView({ block: 'nearest' }); break;
    case 'estudiar': gMio = Number(v); gRival = rivalDe(e.draft, e.draft?.rol ?? rolActual(), dRival); vista = 'campeones'; scrollTo(0, 0); await traerGuia(); break;
    case 'hablar': charla = v; borrador = ''; vista = 'coach'; pintar(); scrollTo(0, 0); await verLoQueManda(); break;
    case 'charla': charla = v; borrador = ''; pintar(); await verLoQueManda(); break;
    case 'preguntar': await preguntar(v); break;
    case 'coachParar': await alCoach('parar'); break;
    case 'coachBorrar': await alCoach('borrar'); await traer(true); await verLoQueManda(); break;
    case 'coachWeb': await alCoach('web'); break;
    case 'coachSinClave': await alCoach('sinClave'); await traer(true); break;
    case 'expres': muertes = null; vista = 'partidas'; suelto = ''; abierta = Number(v); pintar(); visor.expres(); visor.el.scrollIntoView({ block: 'center' }); break;
    case 'atras': atras = Math.max(0, Number(v)); pintar(); break;
    case 'verParche': pliegues.set('g.parche', true); vista = 'campeones'; pintar(); scrollTo(0, 0); void hacer('parcheVisto', { parche: e.novedades?.parche }); await traerGuia(); break;
    case 'verSemana': vista = 'semana'; atras = 1; pintar(); scrollTo(0, 0); void hacer('semanaVista'); break;
    case 'ponObjetivo': await hacer('objetivo', { rol: rolActual(), clave: v }); await repintar(); break;
    case 'marcaFuera': { const i = v.indexOf(':'); await hacer('marcaFuera', { clave: v.slice(0, i), id: v.slice(i + 1) }); await repintar(); break; }
    case 'abrirEn': { const [id, t] = v.split(':').map(Number); vista = 'partidas'; suelto = ''; abierta = id; pintar(); scrollTo(0, 0); if (visor.clave === String(id) && visor.tiene(t)) { visor.ver(t); visor.el.scrollIntoView({ block: 'center' }); } break; }
    case 'mando': await mandar(v, v === 'fijar' ? { accion: e.mando.accion, campeon: e.mando.marcado } : {}); break;
    case 'mandoCola': await mandar('crear', { cola: v, a: e.ajustes.puestos[0], b: e.ajustes.puestos[1] }); break;
    case 'mandoMarca': await mandar('marcar', { accion: e.mando.accion, campeon: v }); break;
    case 'rol': rol = v as MiRol; if (vista === 'campeones') { gMio = gRival = 0; await traerGuia(); break; } pintar(); elegir(); break;
    case 'tienda': await hacer('tienda'); break;
    case 'cambiando': {
      const id = Number(v); buscaObj = '';
      if (cambiando === id) { cambiando = 0; pintar(); break; }
      const r = await hacer('opciones', { de: id });
      if (r.ok) { cambiando = id; para = r.valor; pintar(); }
      break;
    }
    case 'ponObjeto': await ponObjeto(v); break;
    case 'aceptaConsejo': case 'descartaConsejo': case 'olvidarCostumbres': cambiando = 0; await hacer(b.dataset.a); await repintar(); break;
    case 'modo': cambiando = 0; await hacer('modo', { id: v }); await repintar(); break;
    case 'recomendada': cambiando = 0; await hacer('recomendada'); await repintar(); break;
    case 'runas': { const r = await hacer('runas'); if (r.ok) avisar(e.enRunas || 'Puestas en el cliente.'); break; }
    case 'runasSolas': await hacer('runasSolas'); break;
    case 'poolFuera': { const r = await hacer('pool', { rol: rolActual(), id: v }); if (r.ok) quitados[rolActual()].push(Number(v)); await repintar(); break; }
    case 'poolVuelve': { const l = quitados[rolActual()], id = l.at(-1); if (id) { const r = await hacer('pool', { rol: rolActual(), id, dentro: true }); if (r.ok) l.pop(); } await repintar(); break; }
    case 'poolDeSerie': { const r = await hacer('poolDeSerie', { rol: v }); if (r.ok) quitados[v as MiRol] = []; await repintar(); if (r.ok) avisar('Recuperados.'); break; }
    case 'poolDentro': await meter(Number(v)); break;
    case 'sesionFuera': await hacer('sesionFuera'); await traer(true); break;
    case 'verMetrica': metrica = v as Metrica; pintar(); break;
    case 'cola': cola = v; pintar(); break;
    case 'abrir': muertes = null; vista = 'partidas'; suelto = ''; abierta = Number(v); pintar(); scrollTo(0, 0); break;
    case 'ver': { const [k, s] = v.split(':'), id = Number(k), t = Number(s);
      if (visor.clave === k && visor.tiene(t)) { visor.ver(t); visor.el.scrollIntoView({ block: 'center' }); break; }
      // desde el coach, si está grabada se ve en el vídeo
      if (vista === 'coach' && e.videos[k]?.clips.some(c => t >= c.de && t <= c.de + c.dur)) { muertes = null; vista = 'partidas'; suelto = ''; abierta = id; pintar(); visor.ver(t); visor.el.scrollIntoView({ block: 'center' }); break; }
      const r = await hacer('repeticion', { id, t }); if (r.valor) avisar(r.valor); break; }
    case 'saltar': { const r = await hacer('saltar'); await repintar(); if (r.ok) avisar(e.ajustes.saltar ? 'Activado. Vale para la próxima repetición que abras.' : 'Desactivado.'); break; }
    case 'suelto': muertes = null; suelto = v; pintar(); scrollTo(0, 0); break;
    case 'grabar': { const r = await hacer('grabar'); await repintar(); if (r.ok) avisar('Activado. La próxima partida se graba sola. Pon el juego en ventana sin bordes.'); break; }
    case 'videoFijo': await hacer('videoFijo', { clave: v }); await repintar(); break;
    case 'videoBorrar': visor.soltar(v); carrete.soltar(); await hacer('videoBorrar', { clave: v }); await repintar(); break;
    case 'videoMuertes': { visor.soltar(v); carrete.soltar(); const r = await hacer('videoMuertes', { clave: v }); await repintar(); if (r.valor) avisar('Recortado. Quedan solo tus muertes.'); break; }
    case 'muertes': muertes = JSON.parse(v); vista = 'partidas'; pintar(); scrollTo(0, 0); break;
    case 'causa': muertes = { ...muertes, causa: v || undefined }; pintar(); break;
    case 'toma': carrete.ver(Number(v)); break;
    case 'tomaClip': { const t = tomas(muertes!)[carrete.actual], r = t && await hacer('videoClip', { clave: t.clave, t: t.t }); if (r?.valor) avisar(r.valor); break; }
    case 'tomaAbrir': { const t = tomas(muertes!)[carrete.actual]; if (t) { muertes = null; suelto = ''; abierta = Number(t.clave); pintar(); scrollTo(0, 0); } break; }
    case 'metasElo': { const r = await hacer('metasElo', { rol: v }); await repintar(); if (r.ok) avisar('Metas cambiadas. Las tienes en Ajustes.'); break; }
    case 'vozTodo': await hacer('voz', { ...Object.fromEntries(Object.keys(AVISOS).map(k => [k, v === '1'])), vozVol: e.ajustes.vozVol, vozRitmo: e.ajustes.vozRitmo, vozQuien: e.ajustes.vozQuien }); await repintar(); break;
    case 'probarVoz': { callar(); const r = await hacer('probarVoz', { k: v }); await repintar(); if (r.valor === 'windows' && !vozEs()) avisar('Windows no tiene ninguna voz en español. Añádela en Configuración, Hora e idioma, Voz.'); break; }
    case 'videoPlayer': await hacer('videoPlayer', { clave: v }); break;
    case 'videoCarpeta': await hacer('videoCarpeta'); break;
    case 'volver': muertes = null; abierta = null; suelto = ''; pintar(); break;
    case 'mio': dMio = Number(v); pintar(); elegir(); break;
    case 'rival': dRival = Number(v); pintar(); elegir(); break;
    case 'sincronizar': void hacer('sincronizar'); break;
    case 'metaFuera': await hacer('metaFuera', { id: v }); break;
    case 'capasDeSerie': { const r = await hacer('capasDeSerie'); await repintar(); if (r.ok) avisar('Overlays como venían, y en su sitio.'); break; }
    case 'moverOverlay': await hacer('moverOverlay'); await repintar(); break;
    case 'instalarVersion': await hacer('instalarVersion'); break;
    case 'copiarChequeo': { const r = await hacer('copiarChequeo', { clave: v }); if (r.valor) avisar(r.valor); break; }
    case 'informe': { const r = await hacer('informe'); if (r.valor) avisar(r.valor); break; }
    case 'buscarVersion': { const r = await hacer('buscarVersion'); if (r.valor) avisar(r.valor); break; }
    case 'elegirCarpeta': {
      const r = await hacer('elegirCarpeta'), i = document.querySelector<HTMLInputElement>('[name=carpeta]');
      if (r.valor && i) { i.value = r.valor; sucio = true; }
      break;
    }
    case 'usarMias': {
      const g = mias().filter(p => p.gana);
      if (g.length < MINIMO) { avisar(`Necesitas al menos ${MINIMO} victorias con este filtro.`); break; }
      for (const m of CLAVES) {
        const x = media(g.map(p => p.metricas[m])), i = document.querySelector<HTMLInputElement>(`form[data-form=metas] [name=${m}]`);
        if (x != null && i) i.value = String(Number(x.toFixed(METRICAS[m].dec)));
      }
      sucio = true; avisar('Metas rellenadas con tus medias. Revísalas y dale a Guardar.');
    }
  }
});
document.addEventListener('input', ev => {
  const t = ev.target as HTMLInputElement;
  if (t.dataset.c === 'pool') { busca = t.value; $('hallados').innerHTML = hallados(); }
  if (t.dataset.c === 'coach') borrador = t.value;
  if (t.dataset.c === 'mando') { buscaM = t.value; pintarMando(); }
  if (t.dataset.c === 'objeto') { buscaObj = t.value; $('otros').innerHTML = otrosObjetos(); quitarRotas(); }
});
// Intro manda la pregunta; con Mayúsculas, salto de línea
document.addEventListener('keydown', ev => {
  const t = ev.target as HTMLElement;
  if (t.dataset?.c === 'coach' && ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); t.closest('form')!.requestSubmit(); }
});
// Intro marca al primero, no lo bloquea: para eso está el botón
document.addEventListener('keydown', ev => {
  if ((ev.target as HTMLElement).dataset?.c !== 'mando' || ev.isComposing) return;
  const x = buscaM.trim() ? chapasMando()[0] : null;
  if (ev.key === 'Enter' && x) void mandar('marcar', { accion: e.mando.accion, campeon: x[0] });
  if (ev.key === 'Escape') { buscaM = ''; pintarMando(); }
});
document.addEventListener('keydown', ev => {
  if ((ev.target as HTMLElement).dataset?.c !== 'objeto' || ev.isComposing) return;
  const x = buscaObj.trim() ? objetosHallados().find(o => !o.no) : null;
  if (ev.key === 'Enter' && x) void ponObjeto(`${cambiando}:${x.id}`);
  if (ev.key === 'Escape') { cambiando = 0; buscaObj = ''; pintar(); }
});
document.addEventListener('keydown', ev => {
  if ((ev.target as HTMLElement).dataset?.c !== 'pool' || ev.isComposing) return;
  const x = encontrados()[0];
  if (ev.key === 'Enter' && x) void meter(x[0]);
  if (ev.key === 'Escape') { busca = (ev.target as HTMLInputElement).value = ''; $('hallados').innerHTML = ''; }
});
document.addEventListener('input', ev => { if ((ev.target as Element).closest('form:not(.nota, [data-auto])')) sucio = true; });
document.addEventListener('change', async ev => {
  const t = ev.target as HTMLInputElement, f = t.closest('form');
  if (f?.dataset.auto) { await hacer(f.dataset.auto, { ...f.dataset, ...Object.fromEntries(new FormData(f)) }); return; }
  if (f?.dataset.form === 'metaNueva' && (t.name === 'metrica' || t.name === 'rol')) {
    const x = new FormData(f);
    f.querySelector<HTMLInputElement>('[name=valor]')!.value = String(e.ajustes.metas[x.get('rol') as MiRol][x.get('metrica') as Metrica]);
  }
  switch (t.dataset.c) {
    case 'puestoA': case 'puestoB': {
      const l = [...(e.mando.puestos ?? e.ajustes.puestos)], i = t.dataset.c === 'puestoA' ? 0 : 1;
      if (l[1 - i] === t.value) l[1 - i] = l[i]; // el mismo en los dos: se intercambian
      l[i] = t.value; t.blur();
      if (l[1] === 'UNSELECTED' || l[0] === 'UNSELECTED') l[l[0] === 'UNSELECTED' ? 0 : 1] = 'FILL';
      if (e.mando.que === 'sala') await mandar('puestos', { a: l[0], b: l[1] }); else { await hacer('misPuestos', { a: l[0], b: l[1] }); await traer(); }
      break;
    }
    case 'metrica': metrica = t.value as Metrica; pintar(); break;
    case 'dMio': dMio = Number(t.value); pintar(); elegir(); break;
    case 'dRival': dRival = Number(t.value); pintar(); elegir(); break;
    case 'dSocio': dSocio = Number(t.value); pintar(); elegir(); break;
    case 'dSop': dSop = Number(t.value); pintar(); elegir(); break;
    case 'gRival': gRival = Number(t.value); t.blur(); await traerGuia(); break;
    case 'tope': t.blur(); await hacer('sesion', { tope: Number(t.value) }); await traer(true); break;
    case 'objetivo': await hacer('objetivo', { rol: rolActual(), clave: t.value }); t.blur(); await traer(true); break;
    case 'corregir': await hacer('rol', { id: t.dataset.id, rol: t.value }); await traer(true);
  }
});
document.addEventListener('submit', async ev => {
  ev.preventDefault();
  const f = ev.target as HTMLFormElement, x: any = Object.fromEntries(new FormData(f));
  if (f.dataset.coach) {
    if (f.dataset.coach === 'preguntar') { sucio = false; await preguntar(x.texto); return; }
    const b = f.querySelector('button')!; b.disabled = true;
    const r = await alCoach(f.dataset.coach, x); b.disabled = false;
    if (r.ok) { avisar('Guardado.'); await traer(true); }
    return;
  }
  if (!f.dataset.form) return;
  const r = await hacer(f.dataset.form, f.dataset.form === 'metas' ? { rol: f.dataset.rol, metas: x } : x);
  if (r.ok) { avisar('Guardado.'); await traer(true); }
});
// lo que llegó mientras escribías se pinta al salir, con margen para no comerse el clic
document.addEventListener('focusout', () => setTimeout(() => { if (pendiente && !escribiendo()) pintar(); }, 250));
document.addEventListener('toggle', ev => { const d = ev.target as HTMLDetailsElement;
  if (d.dataset.p) {
    if (d.open === (d.dataset.de === '1')) pliegues.delete(d.dataset.p); else pliegues.set(d.dataset.p, d.open);
    if (!e.demo) localStorage.setItem('pliegues', JSON.stringify([...pliegues].filter(([k]) => !k.startsWith('draft.'))));
    if (d.open) d.querySelectorAll<HTMLElement>('.grafica').forEach(el => { if (!el.childElementCount && el.clientWidth) dibujos[Number(el.dataset.i)](el); });
  }
  if (d.dataset.k) d.open ? abiertos.add(d.dataset.k) : abiertos.delete(d.dataset.k);
  if (d.dataset.k === 'c.ve' && d.open && !loQueVe) void verLoQueManda(); }, true);
document.addEventListener('mousemove', ev => {
  const g = (ev.target as Element).closest<HTMLElement>('[data-globo]'), globo = $('globo');
  globo.hidden = !g;
  if (!g) return;
  globo.textContent = g.dataset.globo!;
  globo.style.left = Math.min(ev.clientX + 14, innerWidth - globo.offsetWidth - 8) + 'px';
  globo.style.top = Math.max(8, ev.clientY - globo.offsetHeight - 12) + 'px';
});
visor.apuntar = async x => {
  const r = await hacer('marca', x);
  if (!r.ok) return false;
  // a pantalla completa no se repinta todo, que se saldría
  if (document.fullscreenElement) { e = await window.elo.estado(); visor.marcar(momentos(x.clave)); pendiente = true; } else await repintar();
  return true;
};
document.addEventListener('fullscreenchange', () => { if (pendiente && !escribiendo()) pintar(); });
let relojTam: ReturnType<typeof setTimeout>;
// pasada la hora y media la sesión se da por acabada sola
setInterval(() => { if (e && vista === 'inicio' && !document.hidden && !escribiendo()) pintar(); }, 300_000);
addEventListener('resize', () => { clearTimeout(relojTam); relojTam = setTimeout(() => { if (escribiendo()) pendiente = true; else pintar(); }, 150); });
window.elo.alAbrir(id => { if (!escribiendo()) { vista = 'partidas'; muertes = null; suelto = ''; abierta = id; pintar(); scrollTo(0, 0); } });
window.elo.alDecir(decir);
window.elo.alSonar(sonar);
window.elo.alCoach(t => { const el = document.getElementById('escribe'); if (el && e.coach?.escribiendo?.clave === charla) { e.coach.escribiendo.texto = t; el.innerHTML = deCoach(t, charla); } });
window.elo.alCambiar(async toca => {
  // que un Intro que ibas a dar en otra ventana no pulse nada aquí
  if (toca && document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
  await traer();
  if (toca) scrollTo(0, 0);
});
void traer();
