import { apuntar } from './registro';
import type { Fuente, Mando } from './tipos';

// El mando del cliente: buscar partida, aceptarla, banear y elegir. Solo hace algo cuando lo pulsas tú: nada de aceptar ni bloquear por su cuenta

const SALA = '/lol-lobby/v2/lobby', BUSCA = `${SALA}/matchmaking/search`, SELE = '/lol-champ-select/v1/session', LISTA = '/lol-matchmaking/v1/ready-check';
/** Las colas con draft, que es donde ayuda la app */
export const COLAS_DRAFT: Record<number, string> = { 420: 'SoloQ', 440: 'Flex', 400: 'Normal' };
export const PUESTOS: Record<string, string> = { TOP: 'Top', JUNGLE: 'Jungla', MIDDLE: 'Mid', BOTTOM: 'ADC', UTILITY: 'Support', FILL: 'Autocompletar' };
const nada = (que: Mando['que'] = 'nada'): Mando => ({ que });

export async function colasAbiertas(f: Fuente): Promise<number[]> {
  const l: any[] = await f.get('/lol-game-queues/v1/queues').catch(() => []), ids = Object.keys(COLAS_DRAFT).map(Number);
  if (!Array.isArray(l) || !l.length) return ids;
  return ids.filter(id => l.some(q => q.id === id && q.queueAvailability === 'Available' && q.isEnabled !== false));
}

/** Tus acciones de la selección: la que toca ahora y, si no, la de elegir que queda, para ir marcando */
function mias(j: any) {
  const l: any[] = (j?.actions ?? []).flat().filter((a: any) => a.actorCellId === j.localPlayerCellId && !a.completed && a.id != null && (a.type === 'ban' || a.type === 'pick'));
  return { toca: l.find(a => a.isInProgress && j.timer?.phase !== 'PLANNING'), elegir: l.find(a => a.type === 'pick') };
}
/** Cuándo se acaba el turno, en el reloj del PC. Redondeado, para que no baile entre lecturas */
function acaba(t: any, ahora: number): number | undefined {
  if (!t || t.isInfinite || !(t.adjustedTimeLeftInPhase > 0)) return undefined;
  const f = (t.internalNowInEpochMs || ahora) + t.adjustedTimeLeftInPhase;
  return Math.round((Math.abs(f - ahora) > 180_000 ? ahora + t.adjustedTimeLeftInPhase : f) / 1000) * 1000;
}

export async function leerMando(f: Fuente, fase: string, sesion: any, ahora = Date.now()): Promise<Mando> {
  if (fase === 'ReadyCheck') {
    const r = await f.get(LISTA).catch(() => null);
    return { que: 'aceptar', respuesta: r?.playerResponse === 'Accepted' ? 'si' : r?.playerResponse === 'Declined' ? 'no' : '' };
  }
  if (fase === 'Matchmaking') {
    const s = await f.get('/lol-matchmaking/v1/search').catch(() => null);
    return { que: 'cola', cola: COLAS_DRAFT[s?.queueId] ?? '', desde: Math.round((ahora - (s?.timeInQueue ?? 0) * 1000) / 2000) * 2000, estimado: Math.round(s?.estimatedQueueTime ?? 0) };
  }
  if (fase === 'Lobby') {
    const l = await f.get(SALA).catch(() => null), yo = l?.localMember;
    if (!l) return nada('sala');
    const s = l.gameConfig?.isCustom ? null : await f.get(`${BUSCA}-state`).catch(() => null), pena = Math.ceil(s?.lowPriorityData?.penaltyTimeRemaining || Math.max(0, ...(s?.errors ?? []).map((x: any) => x.penaltyTimeRemaining ?? 0)));
    return { que: 'sala', cola: l.gameConfig?.isCustom ? 'Personalizada' : COLAS_DRAFT[l.gameConfig?.queueId] ?? 'Otra cola', gente: l.members?.length ?? 1, lider: !!yo?.isLeader, puede: !!l.canStartActivity && !!yo?.allowedStartActivity && !l.gameConfig?.isCustom,
      ...(l.gameConfig?.showPositionSelector ? { puestos: [yo?.firstPositionPreference || 'UNSELECTED', yo?.secondPositionPreference || 'UNSELECTED'] as [string, string] } : {}), ...(pena > 0 ? { pena } : {}) };
  }
  if (fase === 'ChampSelect') {
    const { toca, elegir } = mias(sesion), a = toca ?? elegir;
    if (!a) return nada('listo');
    const yo = sesion.myTeam?.find((p: any) => p.cellId === sesion.localPlayerCellId), fin = acaba(sesion.timer, ahora);
    return { que: !toca ? 'marcar' : toca.type === 'ban' ? 'banear' : 'elegir', accion: a.id, fuera: cogidos(sesion), marcado: a.championId || (a.type === 'pick' ? yo?.championPickIntent : 0) || 0, ...(toca && fin ? { fin } : {}) };
  }
  return nada(fase === 'EndOfGame' || fase === 'PreEndOfGame' ? 'fin' : ['None', ''].includes(fase) ? 'nada' : 'jugando');
}
/** Los que ya no están libres: baneados o cogidos. Sale de la propia selección; las listas de «puedes elegir» del cliente a veces llegan vacías o a medias, así que no mandan */
export const cogidos = (j: any): number[] => [...new Set<number>([...(j?.bans?.myTeamBans ?? []), ...(j?.bans?.theirTeamBans ?? []), ...[...(j?.theirTeam ?? []), ...(j?.myTeam ?? []).filter((p: any) => p.cellId !== j.localPlayerCellId)].map((p: any) => p.championId)].filter((x: any) => x > 0))];
/** El cliente puede decir que vale y no bloquear, así que se mira en la selección. Null si no se ha podido leer */
async function hecho(f: Fuente, id: number, c: number): Promise<boolean | null> {
  let v: boolean | null = null;
  for (const espera of [150, 250, 400, 600]) {
    await new Promise(r => setTimeout(r, espera));
    const j = await f.get(SELE).catch(() => null), a = (j?.actions ?? []).flat().find((x: any) => x.id === id);
    if (a) { v = !!a.completed && a.championId === c; if (v) return v; }
  }
  return v;
}

const puesto = (x: unknown) => { const p = String(x); if (!(p in PUESTOS) && p !== 'UNSELECTED') throw Error('Ese rol no existe.'); return p; };
const ponPuestos = (f: Fuente, a: unknown, b: unknown) => f.put(`${SALA}/members/localMember/position-preferences`, { firstPreference: puesto(a), secondPreference: a === 'FILL' ? 'UNSELECTED' : puesto(b) });
const di = async (p: Promise<void>, falla: string) => { try { await p; } catch { throw Error(falla); } };

export async function mandar(f: Fuente, que: string, x: any): Promise<void> {
  const debe = async (...fases: string[]) => { const v = await f.get('/lol-gameflow/v1/gameflow-phase'); if (!fases.includes(v)) throw Error('El cliente ya no está en eso.'); };
  switch (que) {
    case 'crear': {
      const id = Number(x.cola);
      if (!COLAS_DRAFT[id]) throw Error('Esa cola no la llevo.');
      if (x.a === x.b && x.a !== 'FILL') throw Error('Elige dos roles distintos.');
      puesto(x.a); puesto(x.b);
      await debe('None', 'EndOfGame', 'PreEndOfGame');
      await di(f.post(SALA, { queueId: id }), 'El cliente no ha abierto la sala. ¿Está abierta esa cola?');
      // tarda un momento en darse por enterado
      for (let i = 0; i < 15 && await f.get('/lol-gameflow/v1/gameflow-phase') !== 'Lobby'; i++) await new Promise(r => setTimeout(r, 200));
      await di(ponPuestos(f, x.a, x.b), 'La sala está abierta, pero no ha cogido tus roles. Ponlos y busca.');
      return;
    }
    case 'puestos':
      if (x.a === x.b && x.a !== 'FILL') throw Error('Elige dos roles distintos.');
      return di(ponPuestos(f, x.a, x.b), 'El cliente no ha cambiado los roles.');
    case 'buscar': await debe('Lobby'); return di(f.post(BUSCA, {}), 'El cliente no deja buscar. Mira si falta alguien o si tienes penalización.');
    case 'cancelar': await debe('Matchmaking', 'ReadyCheck'); return di(f.borra(BUSCA), 'No se ha podido cancelar.');
    case 'salir': await debe('Lobby', 'Matchmaking'); return di(f.borra(SALA), 'No se ha podido salir de la sala.');
    case 'otra': await debe('EndOfGame', 'PreEndOfGame'); return di(f.post('/lol-lobby/v2/play-again', {}), 'El cliente aún no deja volver a la sala.');
    case 'aceptar': case 'rechazar': await debe('ReadyCheck'); return di(f.post(`${LISTA}/${que === 'aceptar' ? 'accept' : 'decline'}`, {}), 'Ya no está esa partida.');
    case 'marcar': case 'fijar': {
      // se vuelve a leer: entre que lo ves y lo pulsas puede haber cambiado el turno
      const j = await f.get(SELE).catch(() => { throw Error('Ya no estás en la selección.'); }), { toca, elegir } = mias(j), a = que === 'fijar' ? toca : toca ?? elegir, c = Number(x.campeon);
      if (!a || a.id !== Number(x.accion)) throw Error(que === 'fijar' ? 'Ya no te toca.' : 'Ha cambiado el turno. Vuelve a pulsarlo.');
      if (!(c > 0)) throw Error('Elige antes un campeón.');
      const ban = a.type === 'ban', ruta = `${SELE}/actions/${a.id}`;
      if (cogidos(j).includes(c)) throw Error('Ese campeón ya no está libre.');
      if (que === 'marcar') { if (a.championId !== c) await di(f.patch(ruta, { championId: c }), ban ? 'El cliente no te deja banear a ese.' : 'El cliente no te deja elegir a ese. ¿Lo tienes?'); return; }
      const cayo = async (p: Promise<void>, forma: string) => { const m = await p.then(() => '', e => String(e?.message ?? e)), v = await hecho(f, a.id, c); apuntar(`bloquear ${a.type} ${forma}: ${m || 'aceptado'}, ${v ? 'hecho' : v == null ? 'sin poder mirarlo' : 'sin hacer'}`); return v; };
      // primero todo de una vez y, si no ha caído, en dos pasos: marcar y confirmar
      let v = await cayo(f.patch(ruta, { championId: c, completed: true, type: a.type }), 'de una');
      if (!v) v = await cayo(f.patch(ruta, { championId: c }).then(() => f.post(`${ruta}/complete`, {})), 'en dos');
      if (!v) throw Error(v == null ? 'No sé si ha entrado. Míralo en el cliente.' : ban ? 'El cliente no ha hecho el baneo. Hazlo allí.' : 'El cliente no lo ha bloqueado. Hazlo allí.');
      return;
    }
    default: throw Error('Orden desconocida.');
  }
}
