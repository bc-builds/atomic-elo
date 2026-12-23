import type { Ajustes, MiRol, Pista, Rol, Vivo } from './tipos';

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
const enGrieta = (g: any) => g.mapNumber ? g.mapNumber === 11 : CON_TIEMPOS.includes(g.gameMode);

export class Seguidor {
  private vision = -1;
  private desde = 0;
  private antes = 0;
  /** «habitual» es tu rol si la partida no lo dice, como pasa en práctica y personalizadas */
  leer(j: any, aj: Ajustes, habitual: MiRol = 'TOP'): Vivo | null {
    const yo = yoEnVivo(j), t = j.gameData?.gameTime;
    if (!yo || !(t >= 0) || !enGrieta(j.gameData)) return null;
    if (t < this.antes) this.vision = -1; // partida nueva
    this.antes = t;
    if (yo.scores.wardScore !== this.vision) { this.vision = yo.scores.wardScore; this.desde = t; }
    const min = t / 60, cs = yo.scores.creepScore, oro = Math.floor(j.activePlayer.currentGold ?? 0);
    const metaCs = aj.metas[yo.position === 'TOP' || yo.position === 'BOTTOM' ? yo.position as MiRol : habitual].csMin;
    const parada = t - this.desde;
    return {
      tiempo: t, cs, csMin: min >= 1 ? cs / min : 0, metaCs, difCs: Math.round(cs - metaCs * min),
      oro, oroAlto: oro >= aj.avisoOro, vision: Math.round(this.vision),
      visionParada: t > 300 && parada >= 180 ? Math.floor(parada / 60) : null, objetivos: CON_TIEMPOS.includes(j.gameData.gameMode) ? objetivos(j) : [],
    };
  }
}

/** En partida sí se sabe la posición de verdad: se guarda para no tener que adivinarla luego */
export function pistaDe(j: any, campeones: Record<string, { alias: string }>): Pista | null {
  const yo = yoEnVivo(j);
  if (!yo || !esRol(yo.position)) return null;
  const rival = j.allPlayers.find((p: any) => p.team !== yo.team && p.position === yo.position);
  const alias = rival?.rawChampionName?.split('_').at(-1)?.toLowerCase();
  const id = alias && Object.keys(campeones).find(k => campeones[k].alias.toLowerCase() === alias);
  return { rol: yo.position, ...(id ? { rival: Number(id) } : {}) };
}
