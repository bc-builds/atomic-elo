import { leerRango, nombreTotal } from './analisis';
import { COLAS } from './partida';
import { apuntar } from './registro';
import { aRol, ROLES } from './roles';
import type { FichaRival, Fuente, Jugador, Rol } from './tipos';

// Quién es tu rival de línea: cuánto juega ese campeón, cómo viene y si muere pronto. Sale de su historial, que es público en el cliente.
// Con el perfil oculto no se mira nada, y de lo leído no se guarda nada

const ULTIMAS = 40, PAGINA = 20, CON_TIEMPOS = 5, LINEA = 14 * 60;
export const enLinea = (r: Rol | null) => r === 'TOP' ? 'top' : r === 'BOTTOM' ? 'bot' : r === 'MIDDLE' ? 'mid' : r === 'JUNGLE' ? 'la jungla' : 'support';

/** El que tienes delante, de los diez de la partida. «campeon» es el del draft, por si el cliente no da las posiciones */
export function elRival(s: any, yo: string, campeon: number): { puuid: string; campeon: number } | null {
  const g = s?.gameData, equipos: any[][] = [g?.teamOne ?? [], g?.teamTwo ?? []], mio = equipos.findIndex(e => e.some(p => p?.puuid === yo));
  if (mio < 0) return null;
  const rol = aRol(equipos[mio].find(p => p.puuid === yo).selectedPosition), ellos = equipos[1 - mio], porRol = rol ? ellos.filter(p => aRol(p.selectedPosition) === rol) : [];
  const x = campeon && ellos.find(p => p.championId === campeon) || (porRol.length === 1 ? porRol[0] : null);
  return x ? { puuid: String(x.puuid ?? ''), campeon: x.championId } : null;
}

interface Juego { id: number; pid: number; campeon: number; gana: boolean; rol: Rol | null; fecha: number }
function leerJuego(g: any, puuid: string): Juego | null {
  if (!COLAS[g?.queueId] || g.gameDuration < 300) return null;
  const pid = g.participantIdentities?.find((i: any) => i.player?.puuid === puuid)?.participantId, p = g.participants?.length === 1 ? g.participants[0] : g.participants?.find((p: any) => p.participantId === pid);
  if (!p) return null;
  const l = String(p.timeline?.lane ?? ''), rol: Rol | null = l === 'TOP' ? 'TOP' : l === 'JUNGLE' ? 'JUNGLE' : /^MID/.test(l) ? 'MIDDLE' : /^BOT/.test(l) ? /SUPPORT/.test(p.timeline?.role ?? '') ? 'UTILITY' : 'BOTTOM' : null;
  return { id: g.gameId, pid: p.participantId, campeon: p.championId, gana: !!p.stats?.win, rol, fecha: g.gameCreation };
}
/** Minutos en que muere antes del 14. Null si no vino la línea de tiempo */
const muertesDe = (tl: any, pid: number): number[] | null => tl?.frames?.length ? tl.frames.flatMap((f: any) => f.events ?? []).filter((e: any) => e.type === 'CHAMPION_KILL' && e.victimId === pid && e.timestamp < LINEA * 1000).map((e: any) => e.timestamp / 60000) : null;

const rachaDe = (l: Juego[]) => { const i = l.findIndex(j => j.gana !== l[0].gana); return i < 0 ? l.length : i; };
export function resumirRival(x: { campeon: number; rol: Rol | null; rango: string; juegos: Juego[]; pronto: number[][]; nombre: (c: number) => string }): FichaRival {
  const l = [...x.juegos].sort((a, b) => b.fecha - a.fecha), con = l.filter(j => j.campeon === x.campeon), n = x.nombre(x.campeon), frases: string[] = [];
  const pct = Math.round(con.filter(j => j.gana).length / Math.max(1, con.length) * 100);
  if (l.length >= 5) frases.push(!con.length ? `No ha jugado ${n} en sus últimas ${l.length}.` : `${n} en ${con.length} de sus últimas ${l.length}${con.length >= 5 ? `, y gana el ${pct}%` : ''}.`);
  const lineas = l.filter(j => j.rol), suyas = lineas.filter(j => j.rol === x.rol).length;
  if (x.rol && lineas.length >= 10 && suyas / lineas.length < .2) frases.push(`Casi nunca juega ${enLinea(x.rol)}.`);
  const todas = x.pronto.flat(), media = todas.length / Math.max(1, x.pronto.length);
  if (x.pronto.length >= 3) {
    const ratos = [[0, 6], [6, 10], [10, 14]].map(([de, a]) => ({ de, a, n: todas.filter(m => m >= de && m < a).length })).sort((a, b) => b.n - a.n)[0];
    const cuando = todas.length >= 3 && ratos.n / todas.length >= .5 ? `, sobre todo ${ratos.de ? `del ${ratos.de} al ${ratos.a}` : 'antes del 6'}` : '';
    if (media >= 1.5) frases.push(`Muere pronto: ${media.toLocaleString('es-ES', { maximumFractionDigits: 1 })} veces antes del 14${cuando}.`);
    else if (media <= .6) frases.push('Casi no muere en línea.');
  }
  const racha = rachaDe(l);
  if (racha >= 3) frases.push(`Viene de ${racha} ${l[0].gana ? 'victorias' : 'derrotas'} seguidas.`);
  return { campeon: x.campeon, rango: x.rango, n: l.length, frases };
}

/** Null: aún no se sabe quién es. Lanza si el cliente no contesta */
export async function mirarRival(f: Fuente, s: any, yo: string, campeon: number, rol: Rol | null, nombre: (c: number) => string): Promise<FichaRival | null> {
  const el = elRival(s, yo, campeon);
  if (!el) return null;
  const nada = (oculto: boolean): FichaRival => ({ campeon: el.campeon, rango: '', n: 0, frases: [], ...(oculto ? { oculto } : {}) });
  if (!/[1-9a-f]/i.test(el.puuid)) return nada(true); // sin identificar: así lo da el juego, y así se queda
  const q = encodeURIComponent(el.puuid), quien = await f.get(`/lol-summoner/v2/summoners/puuid/${q}`);
  if (quien?.privacy == null) apuntar('ficha del rival: el cliente no dice si el perfil está oculto');
  if (quien?.privacy !== 'PUBLIC') return nada(true);
  const pag = (i: number) => f.get(`/lol-match-history/v1/products/lol/${q}/matches?begIndex=${i}&endIndex=${i + PAGINA - 1}`);
  const [a, b, r] = await Promise.all([pag(0), pag(PAGINA).catch(() => null), f.get(`/lol-ranked/v1/ranked-stats/${q}`).catch(() => null)]);
  const vistos = new Set<number>(), juegos = [a, b].flatMap(p => p?.games?.games ?? []).map(g => leerJuego(g, el.puuid)).filter((j): j is Juego => !!j && !vistos.has(j.id) && !!vistos.add(j.id)).slice(0, ULTIMAS);
  // las muertes pronto, primero en las que llevaba este campeón. De una en una, que el cliente está cargando la partida
  const pronto: number[][] = [];
  for (const j of [...juegos].sort((x, y) => Number(y.campeon === el.campeon) - Number(x.campeon === el.campeon) || y.fecha - x.fecha).slice(0, CON_TIEMPOS)) {
    const m = muertesDe(await f.get(`/lol-match-history/v1/game-timelines/${j.id}`).catch(() => null), j.pid);
    if (m) pronto.push(m);
  }
  const rango = leerRango(r, 0);
  return resumirRival({ campeon: el.campeon, rol, rango: rango ? nombreTotal(rango.total) : '', juegos, pronto, nombre });
}

/** Lo que cabe en una línea de cada uno */
export function resumirJugador(x: { campeon: number; rol: Rol | null; mio: boolean; rango: string; juegos: Juego[] }): Jugador {
  const l = [...x.juegos].sort((a, b) => b.fecha - a.fecha), con = l.filter(j => j.campeon === x.campeon), notas: string[] = [], lineas = l.filter(j => j.rol), racha = rachaDe(l);
  if (con.length >= 8 && con.length / l.length >= .5) notas.push('su main');
  else if (l.length >= 10 && !con.length) notas.push('no lo juega');
  if (x.rol && lineas.length >= 10 && lineas.filter(j => j.rol === x.rol).length / lineas.length < .15) notas.push('fuera de rol');
  if (racha >= 3) notas.push(`${racha} ${l[0].gana ? 'ganadas' : 'perdidas'} seguidas`);
  return { campeon: x.campeon, rol: x.rol, mio: x.mio, rango: x.rango, n: l.length, con: con.length, gana: con.length >= 5 ? Math.round(con.filter(j => j.gana).length / con.length * 100) : null, notas };
}

const A_LA_VEZ = 3;
/** Los otros nueve, de tres en tres. «rolDe» dice el rol si el cliente no lo da. Quien falla se queda con lo que se sepa: su campeón */
export async function mirarTodos(f: Fuente, s: any, yo: string, rolDe: (campeon: number, mio: boolean) => Rol | null): Promise<{ l: Jugador[]; leidos: number; ocultos: number; mal: number }> {
  const g = s?.gameData, equipos: any[][] = [g?.teamOne ?? [], g?.teamTwo ?? []], mio = equipos.findIndex(e => e.some(p => p?.puuid === yo)), r = { l: [] as Jugador[], leidos: 0, ocultos: 0, mal: 0 };
  if (mio < 0) return r;
  const cola = equipos.flatMap((e, i) => e.filter(p => p?.championId > 0).map(p => ({ p, mio: i === mio })));
  const uno = async ({ p, mio }: typeof cola[number]): Promise<Jugador> => {
    const base = { campeon: p.championId, rol: aRol(p.selectedPosition) ?? rolDe(p.championId, mio), mio }, nada = { ...base, rango: '', n: 0, con: 0, gana: null, notas: [] };
    if (p.puuid === yo) return { ...nada, yo: true };
    const id = String(p.puuid ?? '');
    if (!/[1-9a-f]/i.test(id)) { r.ocultos++; return { ...nada, oculto: true }; }
    try {
      const q = encodeURIComponent(id);
      if ((await f.get(`/lol-summoner/v2/summoners/puuid/${q}`))?.privacy !== 'PUBLIC') { r.ocultos++; return { ...nada, oculto: true }; }
      const [h, k] = await Promise.all([f.get(`/lol-match-history/v1/products/lol/${q}/matches?begIndex=0&endIndex=${PAGINA - 1}`), f.get(`/lol-ranked/v1/ranked-stats/${q}`).catch(() => null)]), rango = leerRango(k, 0);
      r.leidos++;
      return resumirJugador({ ...base, rango: rango ? nombreTotal(rango.total) : '', juegos: (h?.games?.games ?? []).map((g: any) => leerJuego(g, id)).filter(Boolean) });
    } catch { r.mal++; return nada; }
  };
  const sale: Jugador[] = [];
  let n = 0;
  await Promise.all(Array.from({ length: A_LA_VEZ }, async () => { while (n < cola.length) { const i = n++; sale[i] = await uno(cola[i]); } }));
  const orden = (x: Jugador) => x.rol ? ROLES.indexOf(x.rol) : 9;
  r.l = sale.sort((a, b) => Number(b.mio) - Number(a.mio) || orden(a) - orden(b));
  return r;
}
