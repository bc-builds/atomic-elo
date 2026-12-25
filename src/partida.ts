import { leerMinutos } from './fases';
import { leerSubidas } from './habilidades';
import { repasar } from './repaso';
import { leerBot } from './repasobot';
import type { Metrica, Partida, Pista, Rol } from './tipos';

export const COLAS: Record<number, string> = { 420: 'SoloQ', 440: 'Flex', 400: 'Normal', 430: 'Normal', 490: 'Rápida' };
const SMITE = 11;
const csDe = (p: any) => (p.stats.totalMinionsKilled ?? 0) + (p.stats.neutralMinionsKilled ?? 0);

/** El historial del cliente no trae el rol fiable: se saca de smite, la línea y el CS */
export function roles(participantes: any[]): Map<number, Rol> {
  const r = new Map<number, Rol>();
  for (const equipo of [100, 200]) {
    const suyos = participantes.filter(p => p.teamId === equipo);
    const poner = (rol: Rol, p?: any) => { if (p) r.set(p.participantId, rol); };
    const en = (...lineas: string[]) => suyos.filter(p => !r.has(p.participantId) && lineas.includes(p.timeline?.lane))
      .sort((a, b) => csDe(b) - csDe(a));
    poner('JUNGLE', suyos.filter(p => p.spell1Id === SMITE || p.spell2Id === SMITE)
      .sort((a, b) => (b.stats.neutralMinionsKilled ?? 0) - (a.stats.neutralMinionsKilled ?? 0))[0]);
    poner('TOP', en('TOP')[0]);
    poner('MIDDLE', en('MIDDLE', 'MID')[0]);
    const bot = en('BOTTOM', 'BOT');
    if (bot.length === 1) poner(bot[0].timeline.role?.includes('SUPPORT') ? 'UTILITY' : 'BOTTOM', bot[0]);
    else { poner('BOTTOM', bot[0]); poner('UTILITY', bot[1]); }
    // si solo queda uno por colocar, el hueco que falta es el suyo
    const libres = suyos.filter(p => !r.has(p.participantId));
    const huecos = (['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'] as Rol[]).filter(x => !suyos.some(p => r.get(p.participantId) === x));
    if (libres.length === 1 && huecos.length === 1) poner(huecos[0], libres[0]);
  }
  return r;
}

/** Devuelve null si la partida no cuenta: remake, otro mapa u otra cola */
export function leerPartida(j: any, tl: any, puuid: string, pista?: Pista, extra: { nombre?: (c: number) => string; csMin?: (r: Rol | null) => number } = {}): Partida | null {
  if (!COLAS[j.queueId] || j.mapId !== 11 || j.gameDuration < 300) return null;
  const pid = j.participantIdentities?.find((i: any) => i.player?.puuid === puuid)?.participantId;
  const yo = j.participants?.find((p: any) => p.participantId === pid);
  if (!yo) return null;

  const mapa = roles(j.participants);
  const rol = pista?.rol ?? mapa.get(pid) ?? null;
  const rivales = j.participants.filter((p: any) => p.teamId !== yo.teamId);
  const rival = rivales.find((p: any) => p.championId === pista?.rival) ?? (rol && rivales.find((p: any) => mapa.get(p.participantId) === rol)) ?? null;

  const s = yo.stats;
  const cuadros: any[] = tl?.frames ?? [];
  const en = (m: number, id: number) => cuadros.find(f => Math.round(f.timestamp / 60000) === m)?.participantFrames?.[id];
  const oro: number[] = [];
  if (rival) for (let m = 0; ; m++) {
    const a = en(m, pid), b = en(m, rival.participantId);
    if (!a || !b) break;
    oro.push(a.totalGold - b.totalGold);
  }
  const caidas = (id: number) => cuadros.flatMap(f => f.events ?? []).filter((e: any) => e.type === 'CHAMPION_KILL' && e.victimId === id)
    .map((e: any) => ({ t: Math.round(e.timestamp / 1000), solo: e.killerId > 0 && !e.assistingParticipantIds?.length }))
    .sort((a, b) => a.t - b.t);
  const muertes = caidas(pid), hayTl = cuadros.length > 0;
  /** Las métricas de cualquiera de los diez */
  const medir = (p: any, oro15: number | null, m = caidas(p.participantId)): Record<Metrica, number | null> => {
    const min = j.gameDuration / 60, s = p.stats, f = en(10, p.participantId);
    const suma = (clave: string) => j.participants.filter((q: any) => q.teamId === p.teamId).reduce((n: number, q: any) => n + (q.stats[clave] ?? 0), 0), parte = (x: number, total: number) => total ? x / total * 100 : null;
    return {
      csMin: csDe(p) / min,
      cs10: f ? f.minionsKilled + f.jungleMinionsKilled : null,
      oro15,
      muertes: s.deaths,
      muertesLinea: hayTl ? m.filter(x => x.t < 14 * 60).length : null,
      muertesSolo: hayTl ? m.filter(x => x.solo).length : null,
      kp: parte(s.kills + s.assists, suma('kills')),
      dano: parte(s.totalDamageDealtToChampions ?? 0, suma('totalDamageDealtToChampions')),
      vision: (s.visionScore ?? 0) / min,
    };
  };

  const papeles = new Map(mapa);
  if (rol) papeles.set(pid, rol);
  const base = { cuadros, dur: j.gameDuration, yo: pid, rival: rival?.participantId ?? null, rol, roles: papeles, equipo: new Map<number, number>(j.participants.map((p: any) => [p.participantId, p.teamId])),
    campeon: new Map<number, number>(j.participants.map((p: any) => [p.participantId, p.championId])) }, bot = leerBot(base);
  const repaso = repasar({ ...base, nombre: extra.nombre ?? String, csMin: extra.csMin?.(rol) ?? 7 });

  return {
    subidas: leerSubidas(cuadros, new Map(j.participants.flatMap((p: any) => { const r = mapa.get(p.participantId); return r ? [[p.participantId, [p.championId, r, !!p.stats.win]] as [number, [number, Rol, boolean]]] : []; }))),
    repaso, ...(bot ? { bot } : {}),
    id: j.gameId, puuid, fecha: j.gameCreation, dur: j.gameDuration, cola: j.queueId,
    campeon: yo.championId, rival: rival?.championId ?? null, rol,
    gana: !!s.win, k: s.kills, d: s.deaths, a: s.assists, cs: csDe(yo),
    metricas: medir(yo, oro[15] ?? null, muertes), suyo: rival ? medir(rival, oro[15] == null ? null : -oro[15]) : null,
    oro, muertes, minutos: leerMinutos(cuadros, j.gameDuration, pid, rival?.participantId ?? null),
    roles: j.participants.flatMap((p: any) => { const r = mapa.get(p.participantId); return r ? [[p.championId, r] as [number, Rol]] : []; }),
    builds: j.participants.flatMap((p: any) => {
      const r = mapa.get(p.participantId), o = [...[0, 1, 2, 3, 4, 5, 6].map(i => p.stats[`item${i}`] ?? 0), p.stats.roleBoundItem ?? 0].filter(x => x > 0);
      return r && o.length ? [[p.championId, r, !!p.stats.win, o] as [number, Rol, boolean, number[]]] : [];
    }),
  };
}
