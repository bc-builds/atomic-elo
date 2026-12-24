import { ContadorCs } from './cs';
import { aRol, repartir } from './roles';
import type { Ajustes, Draft, MiRol, Objeto, Pista, Rol, Vivo } from './tipos';

// Tiempos de la temporada 2026, en segundos. Si Riot los cambia, se tocan solo aquí
const T = { dragon: 300, dragonVuelve: 300, ancestral: 360, larvas: 480, heraldo: 900, baron: 1200, baronVuelve: 360 };

const nombre = (p: any) => p?.riotId || p?.summonerName;
export const yoEnVivo = (j: any) => j.allPlayers?.find((p: any) => nombre(p) === nombre(j.activePlayer));
const esRol = (r: string): r is Rol => ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'].includes(r);

/** Solo tiempos que el propio juego enseña en el marcador */
export function objetivos(j: any): Vivo['objetivos'] {
  const t = j.gameData.gameTime, ev: any[] = j.events?.Events ?? [];
  const de = (n: string) => ev.filter(e => e.EventName === n);
  const r: Vivo['objetivos'] = [];
  const dragones = de('DragonKill');
  const equipo = (quien: string) => j.allPlayers.find((p: any) => [p.riotId, p.riotIdGameName, p.summonerName].includes(quien))?.team;
  const cuenta = new Map<string, number>();
  for (const d of dragones) if (d.DragonType !== 'Elder') { const e = equipo(d.KillerName); if (e) cuenta.set(e, (cuenta.get(e) ?? 0) + 1); }
  const alma = [...cuenta.values()].some(n => n >= 4);
  const ultimo = dragones.at(-1);
  r.push({ nombre: alma ? 'Dragón ancestral' : 'Dragón', en: (ultimo ? ultimo.EventTime + (alma ? T.ancestral : T.dragonVuelve) : T.dragon) - t });
  if (t < T.larvas) r.push({ nombre: 'Larvas', en: T.larvas - t });
  else if (t < T.heraldo) r.push({ nombre: 'Heraldo', en: T.heraldo - t });
  else {
    const baron = de('BaronKill').at(-1);
    r.push({ nombre: 'Barón', en: (baron ? baron.EventTime + T.baronVuelve : T.baron) - t });
  }
  return r.map(o => ({ ...o, en: Math.max(0, Math.round(o.en)) })).sort((a, b) => a.en - b.en);
}

// en Swiftplay los objetivos salen a otras horas: mejor nada que un tiempo falso
const CON_TIEMPOS = ['CLASSIC', 'PRACTICETOOL'];
export const enGrieta = (g: any) => g.mapNumber ? g.mapNumber === 11 : CON_TIEMPOS.includes(g.gameMode);

/** Los que deberías llevar a estas alturas: tu meta del 10 y luego la de toda la partida. Hasta el minuto 1 no hay oleada en línea */
export const csEsperados = (t: number, m: { csMin: number; cs10: number }) => t < 600 ? m.cs10 * Math.max(0, t - 60) / 540
  : m.csMin * t / 60 + (m.cs10 - m.csMin * 10) * Math.max(0, 1200 - t) / 600;

export class Seguidor {
  readonly contador = new ContadorCs();
  private vision = -1;
  private desde = 0;
  private antes = 0;
  /** «habitual» es tu rol si la partida no lo dice, como pasa en práctica y personalizadas */
  leer(j: any, aj: Ajustes, habitual: MiRol = 'TOP', pantalla: (api: number) => number | null = () => null): Vivo | null {
    const yo = yoEnVivo(j), t = j.gameData?.gameTime;
    if (!yo || !(t >= 0) || !enGrieta(j.gameData)) return null;
    if (t < this.antes) this.vision = -1; // partida nueva
    this.antes = t;
    if (yo.scores.wardScore !== this.vision) { this.vision = yo.scores.wardScore; this.desde = t; }
    const min = t / 60, s = yo.scores, oro = Math.floor(j.activePlayer.currentGold ?? 0);
    const cs = this.contador.leer({ t, cs: s.creepScore, oro: j.activePlayer.currentGold ?? 0, ruido: [s.kills, s.assists, j.events?.Events?.length, (yo.items ?? []).map((i: any) => `${i.itemID}x${i.count}`).sort()].join() }, pantalla(s.creepScore));
    const metas = aj.metas[yo.position === 'TOP' || yo.position === 'BOTTOM' ? yo.position as MiRol : habitual], metaCs = metas.csMin;
    const parada = t - this.desde;
    return {
      tiempo: t, cs, ...(this.contador.seguro ? {} : { aprox: true }), csMin: min >= 1 ? cs / min : 0, metaCs, difCs: Math.round(cs - csEsperados(t, metas)),
      oro, oroAlto: oro >= aj.avisoOro, vision: Math.round(this.vision),
      visionParada: t > 300 && parada >= 180 ? Math.floor(parada / 60) : null, objetivos: CON_TIEMPOS.includes(j.gameData.gameMode) ? objetivos(j) : [],
    };
  }
}

export const valor = (p: any, O: Record<number, Objeto>) => (p.items ?? []).reduce((s: number, i: any) => s + (O[i.itemID]?.precio ?? 0) * (i.count || 1), 0);
/** «previsto» es el rival del draft, por si la partida no dice la posición */
export function rivalEnVivo(j: any, campeones: Record<string, { alias: string; nombre?: string }>, O: Record<number, Objeto>, previsto = 0): Vivo['rival'] {
  const yo = yoEnVivo(j), ellos = j.allPlayers.filter((p: any) => p.team !== yo?.team);
  const el = yo && (esRol(yo.position) && ellos.find((p: any) => p.position === yo.position) || previsto && ellos.find((p: any) => idDe(p, campeones) === previsto));
  return el ? { nombre: campeones[idDe(el, campeones)]?.nombre ?? el.championName ?? 'Tu rival', nivel: el.level ?? 1, cs: el.scores?.creepScore ?? 0, objetos: valor(yo, O) - valor(el, O) } : undefined;
}

export const idDe = (p: any, campeones: Record<string, { alias: string }>) => {
  const alias = p?.rawChampionName?.split('_').at(-1)?.toLowerCase();
  return Number(alias && Object.keys(campeones).find(k => campeones[k].alias.toLowerCase() === alias)) || 0;
};
/** Los diez que han entrado de verdad, por si hubo cambios de última hora, no hubo draft o la app se abrió tarde */
export function draftDe(j: any, campeones: Record<string, { alias: string }>, ...roles: [Parameters<typeof repartir>[1], Parameters<typeof repartir>[2]]): Draft | null {
  const yo = yoEnVivo(j), mio = idDe(yo, campeones);
  if (!mio || !enGrieta(j.gameData)) return null;
  const de = (suyos: boolean) => j.allPlayers.filter((p: any) => p !== yo && (p.team === yo.team) === suyos).map((p: any) => ({ campeon: idDe(p, campeones), real: aRol(p.position) })).filter((p: any) => p.campeon);
  const socio = j.allPlayers.find((p: any) => p !== yo && p.team === yo.team && aRol(p.position) === 'UTILITY');
  return { rol: aRol(yo.position), mio, socio: socio ? idDe(socio, campeones) : 0, rivales: repartir(de(false), ...roles), aliados: de(true).map((p: any) => p.campeon), fuera: [], turno: null };
}

/** En partida sí se sabe la posición de verdad: se guarda para no tener que adivinarla luego */
export function pistaDe(j: any, campeones: Record<string, { alias: string }>): Pista | null {
  const yo = yoEnVivo(j);
  if (!yo || !esRol(yo.position)) return null;
  const rival = j.allPlayers.find((p: any) => p.team !== yo.team && p.position === yo.position);
  const id = idDe(rival, campeones);
  return { rol: yo.position, ...(id ? { rival: id } : {}) };
}
