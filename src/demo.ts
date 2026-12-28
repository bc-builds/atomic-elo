import { ROLES } from './roles';
import { BASES } from './build';
import { OBJETOS } from './demo-objetos';
import { FRAGMENTOS, RUNAS } from './demo-runas';
import { META } from './meta';
import type { Apunte, Aviso, Compra, Fuente } from './tipos';

// Datos inventados con la misma forma que los del cliente: así la demo pasa por el mismo código que lo real
const CAMPEONES: [number, string, string][] = [
  [266, 'Aatrox', 'Aatrox'], [164, 'Camille', 'Camille'], [24, 'Jax', 'Jax'], [516, 'Ornn', 'Ornn'], [58, 'Renekton', 'Renekton'],
  [86, 'Garen', 'Garen'], [122, 'Darius', 'Darius'], [875, 'Sett', 'Sett'], [222, 'Jinx', 'Jinx'], [145, "Kai'Sa", 'Kaisa'], [202, 'Jhin', 'Jhin'],
  [81, 'Ezreal', 'Ezreal'], [51, 'Caitlyn', 'Caitlyn'], [22, 'Ashe', 'Ashe'], [412, 'Thresh', 'Thresh'], [111, 'Nautilus', 'Nautilus'],
  [64, 'Lee Sin', 'LeeSin'], [254, 'Vi', 'Vi'], [103, 'Ahri', 'Ahri'], [134, 'Syndra', 'Syndra'], [117, 'Lulu', 'Lulu'],
  [39, 'Irelia', 'Irelia'], [777, 'Yone', 'Yone'], [10, 'Kayle', 'Kayle'], [36, 'Dr. Mundo', 'DrMundo'], [82, 'Mordekaiser', 'Mordekaiser'],
  [67, 'Vayne', 'Vayne'], [804, 'Yunara', 'Yunara'], [157, 'Yasuo', 'Yasuo'], [42, 'Corki', 'Corki'], [523, 'Aphelios', 'Aphelios'], [498, 'Xayah', 'Xayah'], [110, 'Varus', 'Varus'], [15, 'Sivir', 'Sivir'], [236, 'Lucian', 'Lucian'], [89, 'Leona', 'Leona'], [99, 'Lux', 'Lux'],
];
// lo que da el cliente de cada campeón: tipo de daño, roles, aguante y control
const FICHAS: Record<number, [string, string[], number, number]> = {
  10: ['kMixed', ['marksman', 'mage'], 1, 1], 36: ['kPhysical', ['tank', 'fighter'], 3, 1], 82: ['kMagic', ['fighter', 'mage'], 2, 1], 777: ['kPhysical', ['fighter', 'assassin'], 1, 2],
  122: ['kPhysical', ['fighter', 'tank'], 2, 2], 134: ['kMagic', ['mage'], 1, 2], 111: ['kMagic', ['tank', 'support'], 3, 3], 64: ['kPhysical', ['fighter', 'assassin'], 1, 2],
  103: ['kMagic', ['mage', 'assassin'], 1, 2], 222: ['kPhysical', ['marksman'], 1, 2], 117: ['kMagic', ['support', 'mage'], 1, 2], 516: ['kPhysical', ['tank'], 3, 3], 412: ['kMagic', ['support', 'tank'], 2, 3],
  254: ['kPhysical', ['fighter', 'assassin'], 2, 2], 145: ['kMixed', ['marksman'], 1, 0], 202: ['kPhysical', ['marksman', 'mage'], 1, 1], 81: ['kMixed', ['marksman', 'mage'], 1, 0], 51: ['kPhysical', ['marksman'], 1, 1], 67: ['kPhysical', ['marksman', 'assassin'], 1, 1], 804: ['kPhysical', ['marksman'], 1, 1], 157: ['kPhysical', ['fighter', 'assassin'], 1, 2], 42: ['kPhysical', ['marksman'], 1, 0], 523: ['kPhysical', ['marksman'], 1, 1], 498: ['kPhysical', ['marksman'], 1, 1], 110: ['kMixed', ['marksman', 'mage'], 1, 1], 15: ['kPhysical', ['marksman'], 1, 0], 236: ['kPhysical', ['marksman'], 1, 0], 89: ['kMagic', ['tank', 'support'], 3, 3], 99: ['kMagic', ['mage', 'support'], 1, 2], 22: ['kPhysical', ['marksman', 'support'], 1, 3],
};
const BAJAR = process.argv.includes('--adc'); // la demo, yendo de ADC
const TOPS = [266, 164, 24, 58], TOPS_R = [516, 86, 122, 875], ADCS = [222, 145, 202], ADCS_R = [81, 51, 22];
const YO = 'demo-puuid', CUANTAS = 48;
const SUYO = '1a2b3c4d-rival-demo';

function azar(semilla: number) {
  return () => { semilla = semilla + 0x6D2B79F5 | 0; let t = Math.imul(semilla ^ semilla >>> 15, 1 | semilla);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function crear(i: number, fecha: number) {
  const r = azar(i * 977 + 5), entre = (a: number, b: number) => a + r() * (b - a), de = <T>(l: T[]) => l[Math.floor(r() * l.length)];
  const adc = i % 5 >= 3, dur = Math.round(entre(23, 37) * 60), min = Math.floor(dur / 60), mejora = i / CUANTAS;
  const gana = r() < .43 + mejora * .2, mio = adc ? 4 : 1;
  const LINEAS = [['TOP', 'SOLO'], ['JUNGLE', 'NONE'], ['MIDDLE', 'SOLO'], ['BOTTOM', 'DUO_CARRY'], ['BOTTOM', 'DUO_SUPPORT']];
  const equipos = [[de(TOPS), de([64, 254]), 103, de(ADCS), de([412, 117])], [de(TOPS_R), 254, 134, de(ADCS_R), 111]];
  const csMin = [6.7, 5.6, 7.2, 7.3, 1.1];
  const ventaja = (gana ? 45 : -50) + entre(-60, 60);
  const participants = equipos.flatMap((e, t) => e.map((championId, l) => {
    const id = t * 5 + l + 1, yo = id === mio, win = t === 0 ? gana : !gana;
    const ritmo = csMin[l] + entre(-.7, .7) + (yo ? mejora * .8 - .3 : 0) + (win ? .2 : -.2), cs = Math.round(ritmo * dur / 60);
    const base = (BASES[championId]?.[1] ?? []).concat(3047), llevo = Object.fromEntries(base.map((o, n) => [`item${n}`, o]));
    return { participantId: id, teamId: t ? 200 : 100, championId, spell1Id: 4, spell2Id: l === 1 ? 11 : 14, timeline: { lane: LINEAS[l][0], role: LINEAS[l][1] },
      stats: { ...llevo, win, kills: Math.round(entre(win ? 4 : 2, win ? 10 : 7) * (l === 4 ? .3 : 1)), deaths: Math.round(entre(win ? 2 : 5, win ? 6 : 10)), assists: Math.round(entre(4, l === 4 ? 18 : 9)),
        totalMinionsKilled: l === 1 ? 30 : cs, neutralMinionsKilled: l === 1 ? cs - 30 : 0, visionScore: Math.round(entre(.35, .75) * min * (l === 4 ? 3 : 1)),
        totalDamageDealtToChampions: Math.round(entre(15, 28) * 1000 * [1, .7, 1.1, 1.2, .35][l]) }, ritmo };
  }));
  const yo = participants[mio - 1];
  const frames = Array.from({ length: min + 1 }, (_, m) => ({ timestamp: m * 60000 + 20,
    participantFrames: Object.fromEntries(participants.map(p => [p.participantId, { minionsKilled: Math.max(0, Math.round((m - .8) * p.ritmo * (p.teamId === 100 ? .98 : 1))), jungleMinionsKilled: 0,
      totalGold: Math.round(500 + m * 390 + (p.participantId === mio ? Math.max(0, m - 2) * ventaja + Math.sin(m / 3 + i) * 220 : 0)) }])), events: [] as any[] }));
  for (let n = 0; n < yo.stats.deaths; n++) {
    const t = Math.round(entre(4, min) * 60000);
    frames[Math.min(min, Math.ceil(t / 60000))].events.push({ type: 'CHAMPION_KILL', timestamp: t, victimId: mio, killerId: mio + 5, assistingParticipantIds: r() < .3 ? [] : [7] });
  }
  // con otro azar, para no cambiar el resto de la demo: nivel, oro encima, posiciones, compras, kills y objetivos
  const q = azar(i * 31 + 7), va = (a: number, b: number) => a + q() * (b - a), suceso = (t: number, e: any) => frames[Math.min(min, Math.ceil(t / 60000))].events.push({ timestamp: t, ...e });
  for (const [m, f] of frames.entries()) for (const [id, x] of Object.entries(f.participantFrames) as [string, any][]) {
    x.level = Math.min(18, 1 + Math.floor(m * (Number(id) === mio ? .6 + ventaja / 1500 : .6))); x.currentGold = (m % 6) * 390;
  }
  for (const f of frames) for (const e of f.events) { const d = va(-2500, 3500); e.position = { x: Math.round(7450 + d), y: Math.round(7450 + d) };
    if (adc && e.timestamp < 840000) { e.position = { x: 11800, y: 2600 }; if (e.assistingParticipantIds.length && e.timestamp % 3) e.assistingParticipantIds = [10]; } }
  for (let n = 0; n < yo.stats.kills; n++) {
    const t = Math.round(va(3, min - 1) * 60000), solo = q() < .4;
    suceso(t, { type: 'CHAMPION_KILL', victimId: solo ? mio + 5 : Math.ceil(va(5.01, 10)), killerId: mio, assistingParticipantIds: solo ? [] : [adc && t < 840000 ? 5 : 2], position: adc && t < 840000 ? { x: 11800, y: 2600 } : { x: 7000, y: 7000 } });
    if (q() < .5) suceso(t + 35000, { type: 'BUILDING_KILL', teamId: 200, killerId: mio, buildingType: 'TOWER_BUILDING' });
  }
  for (let m = 6; m < min; m += 5) { const nuestro = q() < (gana ? .65 : .35); suceso(m * 60000 + 9000, { type: 'ELITE_MONSTER_KILL', monsterType: m > 25 ? 'BARON_NASHOR' : 'DRAGON', killerId: nuestro ? 2 : 7 }); }
  // vueltas a base: ahí y al morir se cogen menos, con el mismo total al final
  const z = azar(i * 53 + 3), bajan = new Set<number>();
  for (let t = 5 * 60 + z() * 90; t < (min - 2) * 60; t += (5 + z() * 2.5) * 60) { suceso(Math.round(t * 1000), { type: 'ITEM_PURCHASED', participantId: mio, itemId: 1036 }); bajan.add(Math.floor(t / 60)); }
  for (const f of frames) for (const e of f.events) if (e.type === 'CHAMPION_KILL' && e.victimId === mio) bajan.add(Math.floor(e.timestamp / 60000));
  const van = frames.map(f => (f.participantFrames as any)[mio].minionsKilled as number), peso = van.slice(1).map((c, m) => (c - van[m]) * (bajan.has(m) ? .35 : 1) * (m > 14 ? .85 : 1)), escala = van.at(-1)! / peso.reduce((s, x) => s + x, 0);
  let suma = 0; frames.forEach((f, m) => { if (m) suma += peso[m - 1] * escala; (f.participantFrames as any)[mio].minionsKilled = Math.round(suma); });
  for (const p of participants) [...'QWEQQRQEQEREEWWRWW'].slice(0, Math.min(18, Math.floor(min * .6) + 1)).forEach((x, n) => frames[Math.min(min, Math.ceil(n / .6))].events.push({ type: 'SKILL_LEVEL_UP', levelUpType: 'NORMAL', participantId: p.participantId, skillSlot: 'QWER'.indexOf(x) + 1, timestamp: n / .6 * 60000 }));
  return { juego: { gameId: 5000 + i, gameCreation: fecha, gameDuration: dur, queueId: 420, mapId: 11, gameMode: 'CLASSIC', participants,
    participantIdentities: participants.map(p => ({ participantId: p.participantId, player: { puuid: p.participantId === mio ? YO : 'otro' + p.participantId } })) }, tl: { frames } };
}

export function fuenteDemo(ahora = Date.now(), fase = 'ChampSelect'): Fuente {
  // tandas de 1 a 5 partidas al día, la última acaba de terminar
  const fechas: number[] = [];
  for (let dia = 0; fechas.length < CUANTAS; dia++) for (let n = 0; n < [3, 2, 5, 1, 4, 2][dia % 6] && fechas.length < CUANTAS; n++)
    fechas.push(ahora - 86_400_000 * dia - (n + 1) * 2_700_000);
  const todas = fechas.reverse().map((f, i) => crear(i, f));
  let tienda: any = { accountId: 1, timestamp: 0, itemSets: [{ uid: 'mio', title: 'El mío', blocks: [] }] };
  const paginas: any[] = [{ id: 7, name: 'La mía', isEditable: true, isValid: true, selectedPerkIds: [1] }];
  let actual = 7, hechizos = { spell1Id: 12, spell2Id: 4 }, puestos = ['TOP', 'BOTTOM'], cola = 420, desde = 0;
  const elige = { ban: { champ: 0, hecho: BAJAR }, pick: { champ: 0, hecho: false } }, turno = () => elige.ban.hecho ? 'pick' : 'ban', limite = ahora + 27_000;
  const mia = (type: 'ban' | 'pick') => ({ id: type === 'ban' ? 1 : 2, type, actorCellId: 0, championId: elige[type].champ, completed: elige[type].hecho, isAllyAction: true, isInProgress: !elige[type].hecho && turno() === type });
  return {
    async borra(ruta) { if (ruta.endsWith('/search')) fase = 'Lobby'; else fase = 'None'; },
    async patch(ruta, cuerpo: any) { if (ruta.includes('/actions/')) Object.assign(elige[ruta.endsWith('/1') ? 'ban' : 'pick'], { champ: cuerpo.championId, ...(cuerpo.completed ? { hecho: true } : {}) }); if (ruta.endsWith('/my-selection')) hechizos = { ...hechizos, ...cuerpo }; },
    async put(ruta, cuerpo: any) {
      if (ruta.includes('position-preferences')) puestos = [cuerpo.firstPreference, cuerpo.secondPreference];
      else if (ruta.endsWith('currentpage')) actual = cuerpo;
      else if (ruta.includes('/lol-perks/')) { const i = paginas.findIndex(p => p.id === Number(ruta.split('/').at(-1))); paginas[i] = cuerpo; if (cuerpo.current) actual = cuerpo.id; }
      else tienda = cuerpo;
    },
    async post(ruta, cuerpo: any) {
      if (ruta.endsWith('/v2/lobby')) { cola = cuerpo.queueId; fase = 'Lobby'; } else if (ruta.endsWith('/matchmaking/search')) { fase = 'Matchmaking'; desde = Date.now(); }
      else if (ruta.endsWith('/accept')) fase = 'ChampSelect'; else if (ruta.endsWith('/decline')) fase = 'Lobby'; else if (ruta.endsWith('/complete')) elige[ruta.includes('/1/') ? 'ban' : 'pick'].hecho = true; if (ruta.endsWith('/pages')) { paginas.push({ ...cuerpo, id: 90 + paginas.length, isEditable: true, isValid: true }); actual = paginas.at(-1).id; } },
    async bin() { throw Error('la demo no lleva iconos'); },
    async get(ruta) {
      const id = Number(ruta.split('/').at(-1)), una = todas.find(t => t.juego.gameId === id);
      if (ruta.includes('/games/')) return una!.juego;
      if (ruta.includes('/game-timelines/') && id >= 9000) return { frames: [{ events: [2, 4, 11].slice(0, 1 + id % 3).map(m => ({ type: 'CHAMPION_KILL', victimId: 6, killerId: 1, timestamp: m * 60000 })) }] };
      if (ruta.includes('/game-timelines/')) return una!.tl;
      const otro = ruta.match(/\/lol\/([ab]([2-5]))\/matches/); // los demás: uno va de su main, otro no lo ha tocado, otro viene perdiendo
      if (otro) { const n = Number(otro[2]), c = { a2: 64, a3: 103, a4: 222, b2: 254, b3: 134, b4: 51, b5: 89 }[otro[1]] ?? 1; return { games: { games: Array.from({ length: 20 }, (_, i) => ({ gameId: 9100 + i, queueId: 420, gameDuration: 1800, gameCreation: ahora - i * 3_600_000, participants: [{ participantId: 1, championId: n === 3 ? 7 : i % n === 0 || n === 2 && i % 3 ? c : 99, timeline: { lane: ['', '', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'BOTTOM'][n], role: n === 5 ? 'DUO_SUPPORT' : 'DUO_CARRY' }, stats: { win: otro[1] === 'b4' ? i > 3 && i % 3 > 0 : i % 2 === 0 } }] })) } }; }
      if (ruta.includes(`/${SUYO}/matches?`)) { const q = new URL('http://x' + ruta).searchParams; return { games: { games: Array.from({ length: 40 }, (_, i) => ({ gameId: 9000 + i, queueId: 420, gameDuration: 1800, gameCreation: ahora - i * 3_600_000, participantIdentities: [{ participantId: 6, player: { puuid: SUYO } }], participants: [{ participantId: 6, championId: i % 5 < 3 ? 122 : 86, timeline: { lane: 'TOP', role: 'SOLO' }, stats: { win: i > 2 && i % 2 === 0 } }] })).slice(Number(q.get('begIndex')), Number(q.get('endIndex')) + 1) } }; }
      if (ruta.includes('/matches?')) {
        const q = new URL('http://x' + ruta).searchParams;
        return { games: { games: todas.map(t => t.juego).reverse().slice(Number(q.get('begIndex')), Number(q.get('endIndex')) + 1) } };
      }
      if (ruta.endsWith('current-summoner')) return { puuid: YO, summonerId: 1, gameName: 'Invocador', tagLine: 'DEMO' };
      if (ruta.endsWith('champion-summary.json')) return CAMPEONES.map(([id, name, alias]) => ({ id, name, alias }));
      if (ruta.endsWith('/lol-perks/v1/perks')) return [...RUNAS.flatMap(x => x[2].flat()), ...FRAGMENTOS.flat()].map(([id, name]) => ({ id, name, iconPath: '' }));
      if (ruta.endsWith('/lol-perks/v1/styles')) return RUNAS.map(([id, name, filas]) => ({ id, name, slots: [...filas.map((l, i) => ({ type: i ? 'kMixedRegularSplashable' : 'kKeyStone', perks: l.map(y => y[0]) })), ...FRAGMENTOS.map(l => ({ type: 'kStatMod', perks: l.map(y => y[0]) }))] }));
      if (ruta.includes('/recommended-pages/')) return [{ primaryPerkStyleId: 8000, secondaryPerkStyleId: 8400, summonerSpellIds: [4, 12], keystone: { id: 8010 }, perks: [8010, 9111, 9105, 8299, 8444, 8451, 5008, 5008, 5001].map(id => ({ id })) }];
      if (ruta.endsWith('/lol-perks/v1/pages')) return structuredClone(paginas);
      if (ruta.endsWith('/currentpage')) return structuredClone(paginas.find(p => p.id === actual));
      if (ruta.endsWith('/lol-perks/v1/inventory')) return { canAddCustomPage: true };
      if (ruta.includes('champion-mastery')) return CAMPEONES.map(([championId], i) => ({ championId, championLevel: [0, 34, 5, 12, 21, 8][(i + 3) % 6], championPoints: [0, 412_000, 9_400, 96_000, 214_000, 38_000][(i + 3) % 6], lastPlayTime: ahora - 86_400_000 * [0, 2, 150, 9, 1, 70][(i + 3) % 6] }));
      if (ruta.includes('/item-sets/')) return tienda;
      if (ruta.endsWith('/my-selection')) return { ...hechizos };
      if (ruta.endsWith('/summoner-spells.json')) return ([[4, 'Destello'], [12, 'Teleportar'], [14, 'Prender'], [3, 'Extenuación'], [6, 'Fantasmal'], [11, 'Aplastar'], [7, 'Curar'], [21, 'Barrera'], [32, 'Marca', 'ARAM']] as [number, string, string?][]).map(([id, name, modo]) => ({ id, name, iconPath: '', gameModes: [modo ?? 'CLASSIC'] }));
      if (ruta.endsWith('/items.json')) return OBJETOS.map(([id, name, priceTotal, mejora, from]) => ({ id, name, priceTotal, from, inStore: true, to: mejora ? [1] : [] }));
      if (ruta.includes('/v1/champions/')) {
        const [damageType, roles, durability, crowdControl] = FICHAS[parseInt(ruta.split('/').at(-1)!)] ?? ['kPhysical', ['fighter'], 2, 1];
        return { tacticalInfo: { damageType }, roles, playstyleInfo: { durability, crowdControl }, ...(ruta.endsWith('/122.json') ? { passive: { name: 'Hemorragia' },
          spells: [['q', 'Diezmar', 9], ['w', 'Golpe atroz', 5], ['e', 'Atrapar', 26], ['r', 'Guillotina noxiana', 120]].map(([spellKey, name, s]) => ({ spellKey, name, cooldownCoefficients: [s] })) } : {}) };
      }
      if (ruta.endsWith('recommended-champion-positions')) return { 122: { recommendedPositions: ['TOP'] }, 134: { recommendedPositions: ['MIDDLE', 'BOTTOM'] }, 111: { recommendedPositions: ['UTILITY', 'JUNGLE'] } };
      if (ruta.endsWith('current-ranked-stats')) return { queueMap: { RANKED_SOLO_5x5: { tier: 'EMERALD', division: 'IV', leaguePoints: 43 } } };
      if (ruta.endsWith('gameflow/v1/session')) return { map: { id: 11 }, gameData: { gameId: 6000, queue: { id: 420, mapId: 11 }, teamOne: [[YO, 266], ['a2', 64], ['a3', 103], ['a4', 222], ['a5', 111]].map(([puuid, championId], i) => ({ puuid, championId, selectedPosition: ROLES[i] })), teamTwo: [[SUYO, 122], ['b2', 254], ['b3', 134], ['b4', 51], ['b5', 89]].map(([puuid, championId], i) => ({ puuid, championId, selectedPosition: ROLES[i] })) } };
      if (ruta.includes('/summoners/puuid/')) return { privacy: ruta.endsWith('/a5') ? 'PRIVATE' : 'PUBLIC' };
      if (ruta.includes('/ranked-stats/')) return { queueMap: { RANKED_SOLO_5x5: { tier: 'EMERALD', division: 'II', leaguePoints: 12 } } };
      if (ruta.endsWith('gameflow-phase')) { if (fase === 'Matchmaking' && Date.now() - desde > 4000) fase = 'ReadyCheck'; return fase; }
      if (ruta.endsWith('/v2/lobby')) return { gameConfig: { queueId: cola, showPositionSelector: true }, members: [{}], canStartActivity: true, localMember: { isLeader: true, allowedStartActivity: true, firstPositionPreference: puestos[0], secondPositionPreference: puestos[1] } };
      if (ruta.endsWith('/v1/search')) return { queueId: cola, timeInQueue: (Date.now() - desde) / 1000, estimatedQueueTime: 95 };
      if (ruta.endsWith('/ready-check')) return { state: 'InProgress', playerResponse: 'None' };
      if (ruta.includes('champ-select') && BAJAR) return { localPlayerCellId: 0, myTeam: [{ cellId: 0, championId: 0, championPickIntent: 222, assignedPosition: 'bottom', ...hechizos }, { cellId: 1, championId: 412, assignedPosition: 'utility' }, { cellId: 2, championId: 103, assignedPosition: 'middle' }],
        theirTeam: [{ championId: 51 }, { championId: 111 }, { championId: 134 }], timer: { phase: 'BAN_PICK', adjustedTimeLeftInPhase: Math.max(1, limite - Date.now()), internalNowInEpochMs: Date.now() }, actions: [[mia('pick')]], bans: { myTeamBans: [24], theirTeamBans: [] } };
      if (ruta.includes('champ-select')) return { localPlayerCellId: 0, myTeam: [{ cellId: 0, championId: 0, championPickIntent: 266, assignedPosition: 'top', ...hechizos }, { cellId: 1, championId: 64 }, { cellId: 2, championId: 103 }, { cellId: 3, championId: 222 }],
        theirTeam: [{ championId: 122 }, { championId: 134 }, { championId: 111 }], timer: { phase: 'BAN_PICK', adjustedTimeLeftInPhase: Math.max(1, limite - Date.now()), internalNowInEpochMs: Date.now() }, actions: [[mia('ban')], [5, 6].map(actorCellId => ({ type: 'pick', actorCellId, completed: true })), [{ type: 'pick', actorCellId: 7, completed: true }], [mia('pick')], [8, 9].map(actorCellId => ({ type: 'pick', actorCellId, completed: false }))],
        bans: { myTeamBans: elige.ban.hecho && elige.ban.champ ? [24, elige.ban.champ] : [24], theirTeamBans: [164] } };
      throw Error('demo: ' + ruta);
    },
  };
}
/** Meses anteriores de LP, para que la gráfica de la demo tenga algo que enseñar */
export const rangosDemo = (ahora = Date.now()) => ({ [YO]: Array.from({ length: 24 }, (_, i) => {
  const total = Math.round(1862 + i * 7.6 + Math.sin(i * 1.3) * 34);
  return { fecha: ahora - (24 - i) * 43_200_000, tier: '', division: '', lp: total % 100, total };
}) });

export const vivoDemo = (t = 754) => ({
  activePlayer: { riotId: 'Invocador#DEMO', currentGold: 1460, level: 9, abilities: { Q: { abilityLevel: 4 }, W: { abilityLevel: 1 }, E: { abilityLevel: 2 }, R: { abilityLevel: 1 } } },
  allPlayers: [
    { riotId: 'Invocador#DEMO', riotIdGameName: 'Invocador', team: 'ORDER', position: 'TOP', rawChampionName: 'game_character_displayname_Aatrox', level: 9, items: [{ itemID: 1055, count: 1, slot: 0 }, { itemID: 3133, count: 1, slot: 1 }, { itemID: 3340, count: 1, slot: 6 }], scores: { creepScore: 84, wardScore: 6.2 } },
    { riotId: 'Rival#1', riotIdGameName: 'Rival', team: 'CHAOS', position: 'TOP', rawChampionName: 'game_character_displayname_Darius', level: 8, items: [{ itemID: 1055, count: 1, slot: 0 }, { itemID: 3044, count: 1, slot: 1 }, { itemID: 1001, count: 1, slot: 2 }], scores: { creepScore: 80, wardScore: 5 } },
  ],
  events: { Events: [{ EventName: 'DragonKill', EventTime: 512, KillerName: 'Rival', DragonType: 'Fire' }] },
  gameData: { gameTime: t, gameMode: 'CLASSIC' },
});
/** La misma partida con los diez, y su medio muy por delante: es lo que hace falta para que la build pida un cambio */
export function vivoLleno(mas = 0) {
  const j = vivoDemo(900 + mas), otro = (n: string, team: string, position: string, alias: string, items: number[], kills: number, deaths: number) => ({ riotId: `${n}#DEMO`, riotIdGameName: n, team, position, rawChampionName: `game_character_displayname_${alias}`, level: 10, items: items.map((itemID, slot) => ({ itemID, count: 1, slot })), scores: { creepScore: 80, wardScore: 5, kills, deaths, assists: 2 } });
  j.allPlayers.push(...[otro('Selva', 'CHAOS', 'JUNGLE', 'LeeSin', [3133, 1001], 1, 2), otro('Medio', 'CHAOS', 'MIDDLE', 'Syndra', [6655, 3020, 3916, 1058], 7, 0), otro('Tirador', 'CHAOS', 'BOTTOM', 'Caitlyn', [1055, 3133], 0, 3), otro('Apoyo', 'CHAOS', 'UTILITY', 'Nautilus', [1001, 1029], 0, 3)] as any);
  return j;
}
/** Lo que se ve al colocar el overlay de objetos fuera de partida */
export const COMPRA_DEMO: Compra = { otras: [{ id: 6631, nombre: 'Rompeavances' }, { id: 6610, nombre: 'Cielo hendido' }], id: 3078, nombre: 'Fuerza de trinidad', precio: 3333, oro: 1000, coste: 3333, falta: 2333, lleno: false, comprar: [{ id: 3057, nombre: 'Brillo', precio: 900 }],
  pasos: [{ id: 1001, nombre: 'Botas', precio: 300, falta: 200 }, { id: 3044, nombre: 'Fago', precio: 1100, falta: 1300 }, { id: 3051, nombre: 'Hacha del hogar', precio: 1200, falta: 2500 }, { id: 3078, nombre: 'Fuerza de trinidad', precio: 133, falta: 2633 }] };
export const AVISO_DEMO: Aviso = { todos: [[{ nombre: 'Camille', texto: 'tú', yo: true }, { nombre: 'Darius', texto: 'Esmeralda II, su main, 54%' }], [{ nombre: 'Lee Sin', texto: 'Platino I, 7 de 20, 57%' }, { nombre: 'Vi', texto: 'Esmeralda IV, no lo juega' }], [{ nombre: 'Ahri', texto: 'Esmeralda III, fuera de rol' }, { nombre: 'Syndra', texto: 'Platino II, 4 perdidas' }], [{ nombre: 'Jinx', texto: 'Esmeralda IV, su main, 61%' }, { nombre: 'Caitlyn', texto: 'Esmeralda I, 5 de 20, 40%' }], [{ nombre: 'Nautilus', texto: 'perfil oculto' }, { nombre: 'Leona', texto: 'Diamante IV, su main, 58%' }]], rival: { rango: 'Esmeralda II', texto: 'Darius en 24 de sus últimas 40, y gana el 54%. Muere pronto: 2 veces antes del 14, sobre todo antes del 6.' }, titulo: 'Camille contra Darius', objetivo: { nombre: 'Que no te pille su jungla', regla: 'No empujes sin saber dónde está.' }, peligro: 'En 3 de 4 mueres entre el 3 y el 6. En esos minutos juega más atrás de lo que te pida el cuerpo.', nota: 'No cambiar golpes si ya tiene el sangrado a cuatro.', ultima: 'La última vez perdiste: 3/6/4' };
export const CHEQUEO_DEMO: Apunte = { fecha: Date.now() - 3_600_000, version: '0.1.39', historial: true, fin: 1500, acaba: Date.now() - 1_800_000, visto: 1500, puesto: { runas: true, tienda: true, carga: true, overlay: true, compras: true, leerCs: true, grabar: true },
  draft: { mio: 266, rol: 'TOP', rival: 122, socio: 0, sop: 0, rivales: [[122, 'TOP'], [134, 'MIDDLE'], [111, 'UTILITY']], maestrias: 32 }, vivo: { mio: 266, rol: 'TOP', real: true, rival: 122, socio: 0, sop: 0, rivales: [[122, 'TOP', true], [134, 'MIDDLE', true], [111, 'UTILITY', true]], build: true, plan: true },
  runas: { ok: true, texto: '', ids: [8010, 9111], hechizos: ['Teleportar', 'Destello'] }, llevas: { runas: [8010, 9111], hechizos: ['Destello', 'Teleportar'] }, tienda: 'Metida en la tienda del juego.', carga: { vista: true, seg: 41 }, general: { toca: 900, vista: 890, oculto: 0 }, objetos: { toca: 900, vista: 0, oculto: 0 }, tocaba14: true, recuerda: true,
  cs: { n: 160, t: 1498, leidos: 2700, muestras: 2900 }, video: 'El juego no se deja capturar.' };

/** Un parche inventado, para ver qué cambia de uno a otro */
export function parcheDemo() {
  const mueve: Record<string, number> = { 10: -2.4, 39: 1.8, 67: -1.9, 81: 2.2, 222: -1.2 }, roles = Object.entries(META);
  const juegan = Object.fromEntries(roles.map(([r, l]) => [r, Object.fromEntries(Object.keys(l).map(k => [k, 60_000]))]));
  const nombres = { 2523: 'Óptica hextech C44', 3031: 'Filo infinito', 3032: 'Flechas de los Yun Tal', 3036: 'Recuerdos de lord Dominik', 3085: 'Huracán de Runaan', 8000: 'Precisión', 8005: 'Ataque intensificado', 8008: 'Compás letal', 8200: 'Brujería', 8300: 'Inspiración' };
  return { parche: '26.24', meta: META, juegan, nombres, campeones: { 222: { cores: [[[2523, 3031, 3085], 36, 58], [[3031, 3032, 3085], 14, 57]], runas: [[8008, 8300, 38, 51], [8008, 8200, 36, 51]] }, 10: { cores: [], runas: [[8005, 8200, 45, 52], [8008, 8200, 28, 51]] } },
    antes: { parche: '26.23', nombres, juegan, meta: Object.fromEntries(roles.map(([r, l]) => [r, Object.fromEntries(Object.entries(l).map(([k, [g, s]]) => [k, [g + (mueve[k] ?? 0), s]]))])), campeones: { 222: { cores: [[[3031, 3032, 3085], 33, 57], [[2523, 3031, 3085], 12, 58]], runas: [[8008, 8300, 40, 51], [8008, 8200, 34, 51]] }, 10: { cores: [], runas: [[8008, 8200, 41, 50], [8005, 8200, 25, 51]] } } },
    riot: { parche: '26.24', antes: '26.23', campeones: { 10: [['Q.cd', '12/11/10/9/8', '10/9.5/9/8.5/8'], ['R.cd', '160/120/80', '140/110/80']], 222: [['hp', 630, 610]] }, objetos: { 3032: { nombre: 'Flechas de los Yun Tal', cambios: [['precio', 3000, 3100]] } } } };
}
