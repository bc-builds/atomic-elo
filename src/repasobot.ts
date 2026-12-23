import { planDeBot } from './bot';
import type { Golpe, LineaBot, Partida, Plan, Rol } from './tipos';

// La línea de abajo, jugada contra planeada: qué tocaba en cada tramo, qué pasó y si fue en el 2 contra 2 o vino alguien más.
// El cliente da el nivel de cada minuto, no el segundo en que subes: los tramos son aproximados

const FIN = 14 * 60;
/** Abajo o en el río de ese lado. La posición va de 0 a 14.900 y en medio x e y son parecidas */
const abajo = (p: any) => !p || p.x - p.y > 3000;

/** Los datos crudos, al leer la partida. Null si no eres ADC o el cliente no ha dado los minutos */
export function leerBot(c: { cuadros: any[]; dur: number; yo: number; rival: number | null; rol: Rol | null; equipo: Map<number, number>; roles: Map<number, Rol>; campeon: Map<number, number> }): LineaBot | undefined {
  const F = c.cuadros, lado = c.equipo.get(c.yo);
  if (c.rol !== 'BOTTOM' || F.length < 4) return;
  const sup = (mio: boolean) => [...c.roles].find(([id, r]) => r === 'UTILITY' && id !== c.yo && (c.equipo.get(id) === lado) === mio)?.[0] ?? 0;
  const socio = sup(true), sop = sup(false), nuestros = [c.yo, socio].filter(Boolean), suyos = [c.rival ?? 0, sop].filter(Boolean), id = (p: number) => c.campeon.get(p) ?? 0;
  const cuadro = (m: number) => F.find(f => Math.round(f.timestamp / 60000) === m)?.participantFrames, nivel = (m: number) => cuadro(m)?.[c.yo]?.level ?? 0;
  const hasta = Math.min(14, Math.floor(c.dur / 60)), llega = (n: number) => { for (let m = 1; m <= hasta; m++) if (nivel(m) >= n) return m; return hasta; };
  const oro: number[] = [];
  for (let m = 0; m <= hasta; m++) {
    const q = cuadro(m), s = (l: number[]) => l.reduce((n, p) => n + (q?.[p]?.totalGold ?? 0), 0);
    if (!q || suyos.length !== nuestros.length) break;
    oro.push(s(nuestros) - s(suyos));
  }
  const golpes = F.flatMap(f => f.events ?? []).filter((e: any) => e.type === 'CHAMPION_KILL' && e.timestamp < FIN * 1000 && [...nuestros, ...suyos].includes(e.victimId)).sort((a: any, b: any) => a.timestamp - b.timestamp).flatMap((e: any): Golpe[] => {
    const nuestro = suyos.includes(e.victimId), van: number[] = [...new Set<number>([e.killerId, ...(e.assistingParticipantIds ?? [])])].filter(p => c.equipo.has(p) && c.equipo.get(p) !== c.equipo.get(e.victimId));
    // las tuyas cuentan estés donde estés; las de los demás, solo si son abajo
    if (e.victimId !== c.yo && !abajo(e.position)) return [];
    const linea = nuestro ? nuestros : suyos;
    return [{ t: Math.round(e.timestamp / 1000), v: id(e.victimId), de: van.map(id), nuestro, yo: e.victimId === c.yo || van.includes(c.yo), nivel: nivel(Math.floor(e.timestamp / 60000)),
      por: !van.length ? 'torre' : van.some(p => c.roles.get(p) === 'JUNGLE') ? 'jungla' : van.every(p => linea.includes(p)) ? 'dos' : 'otro' }];
  });
  return { socio: id(socio), sop: id(sop), niveles: [llega(3), llega(6)], oro, golpes };
}

const lista = (l: string[]) => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} y ${l.at(-1)}`;
const oroDe = (n: number) => `${n > 0 ? '+' : ''}${Math.round(n)}`, veces = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
export interface TramoBot { cuando: string; toca: 'pelea' | 'igual' | 'cuidado' | null; va: 'bien' | 'mal' | ''; texto: string; de: number; a: number }
export interface RepasoBot { tramos: TramoBot[]; /** tus muertes y las de tu support que cuentan */ muertes: { t: number; texto: string; consejo: string }[]; bien: { t: number; texto: string }[]; resumen: string; consejo: string }

/** A quién culpar de una muerte en el 2 contra 2: primero su support, que es quien suele empezarla */
const deQuien = (g: Golpe, b: LineaBot, p: Partida, plan: Plan | null) => g.de.includes(b.sop) && plan?.bot?.ojo ? plan.bot.ojo.texto : p.rival && g.de.includes(p.rival) && plan?.espera ? plan.espera.texto : plan?.golpes ?? '';
const CUANDO = ['Niveles 1 y 2', 'Niveles 3 a 5', 'Del 6 al final de línea'];
const PORQUE: Record<Golpe['por'], string> = { dos: 'en el 2 contra 2', jungla: 'con su jungla', otro: 'con ayuda de fuera', torre: 'sin que te mate un campeón' };

export function repasarBot(p: Partida, nombre: (c: number) => string): RepasoBot | null {
  const b = p.bot;
  if (!b) return null;
  // sin tus partidas: lo que tocaba sobre el papel, que es contra lo que se compara
  const plan = planDeBot({ mio: p.campeon, rival: p.rival ?? 0, rol: 'BOTTOM', socio: b.socio, sop: b.sop, fichas: {}, nombre });
  const fin = Math.min(14, Math.floor(p.dur / 60)), cortes = [0, Math.min(b.niveles[0], fin), Math.min(Math.max(b.niveles[0], b.niveles[1]), fin), fin];
  const en = (g: Golpe) => g.nivel < 3 ? 0 : g.nivel < 6 ? 1 : 2, mias = b.golpes.filter(g => !g.nuestro && g.v === p.campeon), suyas = b.golpes.filter(g => !g.nuestro && g.v !== p.campeon);
  const tramos = CUANDO.flatMap((cuando, i): TramoBot[] => {
    const de = cortes[i], a = cortes[i + 1];
    if (a <= de) return [];
    const g = b.golpes.filter(x => en(x) === i), toca = plan?.tramos[i]?.que ?? null, muero = g.filter(x => !x.nuestro && x.v === p.campeon), dos = muero.filter(x => x.por === 'dos').length;
    const kills = g.filter(x => x.nuestro && x.por === 'dos').length, caen = g.filter(x => !x.nuestro && x.por === 'dos').length, oro = b.oro.length > a ? b.oro[a] - b.oro[de] : null;
    const cuenta = [muero.length ? `Mueres ${veces(muero.length, 'vez', 'veces')}${dos === muero.length ? ' en el 2 contra 2' : dos ? `, ${dos} en el 2 contra 2` : ', ninguna en el 2 contra 2'}` : 'No mueres', kills ? `matáis a ${kills} de los suyos` : '', oro != null ? `${oroDe(oro)} de oro entre los dos` : ''].filter(Boolean).join(', ') + '.';
    let va: TramoBot['va'] = '', di = '';
    if (toca === 'cuidado') { if (dos) { va = 'mal'; di = 'Tocaba jugar seguro y peleaste.'; } else if (!caen && (oro ?? 0) > -500) { va = 'bien'; di = 'Tocaba aguantar y aguantaste.'; } else if (!caen) { va = 'mal'; di = 'Aguantaste vivo, pero perdiendo demasiado oro.'; } }
    else if (toca === 'pelea') { if (kills > caen) { va = 'bien'; di = 'Mandabais y lo aprovechasteis.'; } else if (caen > kills) { va = 'mal'; di = 'Mandabais, pero perdisteis la pelea.'; } else if (oro != null && oro < 150 && a - de >= 2) { va = 'mal'; di = 'Mandabais y no lo aprovechasteis.'; } else if (oro != null && oro >= 300) { va = 'bien'; di = 'Mandabais y sacasteis ventaja sin arriesgar.'; } }
    else if (caen > kills) { va = 'mal'; di = 'Salís perdiendo en el 2 contra 2.'; } else if (kills > caen) { va = 'bien'; di = 'Ganáis el 2 contra 2.'; }
    return [{ cuando, toca, va, de, a, texto: [di, cuenta].filter(Boolean).join(' ') }];
  });
  const cuenta = (l: Golpe[], por: Golpe['por']) => l.filter(g => g.por === por).length, dos = cuenta(mias, 'dos'), jungla = cuenta(mias, 'jungla');
  const partes = (['dos', 'jungla', 'otro', 'torre'] as const).filter(x => cuenta(mias, x)).map(x => `${cuenta(mias, x)} ${PORQUE[x]}`);
  const nivel = (g: Golpe) => g.nivel ? `Nivel ${g.nivel}: ` : '';
  const muertes = [...mias.map(g => { const toca = tramos.find(t => t.cuando === CUANDO[en(g)])?.toca;
    return { t: g.t, texto: `${nivel(g)}${g.de.length ? `${g.de.length > 1 ? 'te matan' : 'te mata'} ${lista(g.de.map(nombre))}` : 'mueres sin que te mate un campeón'}${g.por === 'dos' ? ' en el 2 contra 2' : ''}${toca === 'cuidado' && g.por === 'dos' ? ', y tocaba jugar seguro' : ''}.`,
      consejo: g.por === 'dos' ? deQuien(g, b, p, plan) : g.por === 'jungla' ? 'Si no habéis visto a su jungla y la oleada pasa del centro, volved a vuestro lado o poned visión en el río.' : g.por === 'otro' ? 'Cuando falte alguien de otra línea, no sigas empujando.' : 'Cuenta los golpes de torre antes de entrar.' }; }),
    ...suyas.filter(g => !mias.some(m => Math.abs(m.t - g.t) <= 15)).map(g => ({ t: g.t, texto: `${nivel(g)}cae ${nombre(g.v)}${g.de.length ? ` contra ${lista(g.de.map(nombre))}` : ''}.`, consejo: 'Te quedas solo: cede la oleada hasta que vuelva.' }))]
    .map(x => ({ ...x, texto: x.texto.replace(/^\S/, c => c.toUpperCase()).replace(/^(Nivel \d+: )(\S)/, '$1$2') })).sort((x, y) => x.t - y.t);
  const bien = b.golpes.filter(g => g.nuestro && g.por === 'dos').map(g => ({ t: g.t, texto: `${nivel(g)}${g.yo ? 'matáis a' : `${lista(g.de.map(nombre))} mata a`} ${nombre(g.v)} en el 2 contra 2.`.replace(/^\S/, c => c.toUpperCase()) }));
  return { tramos, muertes, bien, resumen: mias.length ? `Mueres ${veces(mias.length, 'vez', 'veces')} antes del 14: ${lista(partes)}.` : 'No mueres ni una vez antes del 14.',
    consejo: mias.length < 2 ? '' : dos > mias.length / 2 ? 'Tu problema aquí fue la pelea con ellos dos, no el jungla: mira qué habilidad te pilló.' : jungla > mias.length / 2 ? 'El 2 contra 2 no fue el problema: lo fue su jungla. Con la oleada empujada, visión en el río o atrás.' : '' };
}

export interface MediaBot { n: number; muertes: number; por: Record<Golpe['por'], number>; /** en qué tramo mueres más en el 2 contra 2 */ tramo: { cuando: string; n: number } | null; seguro: { cumple: number; de: number }; manda: { cumple: number; de: number }; sops: { sop: number; n: number; muertes: number; ganadas: number }[]; consejo: string }
/** Lo mismo, sumado en tus últimas partidas de ADC */
export function mediaBot(l: Partida[], nombre: (c: number) => string): MediaBot | null {
  const con = l.flatMap(p => { const r = repasarBot(p, nombre); return r ? [{ p, r }] : []; });
  if (con.length < 3) return null;
  const mias = con.flatMap(({ p }) => p.bot!.golpes.filter(g => !g.nuestro && g.v === p.campeon)), por = { dos: 0, jungla: 0, otro: 0, torre: 0 }, en = [0, 0, 0], sops = new Map<number, MediaBot['sops'][number]>();
  for (const g of mias) { por[g.por]++; if (g.por === 'dos') en[g.nivel < 3 ? 0 : g.nivel < 6 ? 1 : 2]++; }
  for (const { p } of con) if (p.bot!.sop) { const x = sops.get(p.bot!.sop) ?? { sop: p.bot!.sop, n: 0, muertes: 0, ganadas: 0 }; x.n++; x.ganadas += Number(p.gana); x.muertes += p.bot!.golpes.filter(g => !g.nuestro && g.v === p.campeon && g.por === 'dos').length; sops.set(x.sop, x); }
  const toca = (q: string) => { const t = con.flatMap(c => c.r.tramos).filter(t => t.toca === q && t.va); return { cumple: t.filter(t => t.va === 'bien').length, de: t.length }; };
  const seguro = toca('cuidado'), manda = toca('pelea'), max = Math.max(...en), n = mias.length;
  const consejo = n >= 3 && por.jungla > n / 2 ? 'Casi todo es su jungla, no el 2 contra 2. Una cosa: con la oleada pasada del centro, visión en el río o atrás.' : seguro.de >= 3 && seguro.cumple < seguro.de / 2 ? 'Peleas cuando toca esperar. Mira el plan antes de la partida y cede minions en ese tramo.'
    : manda.de >= 3 && manda.cumple < manda.de / 2 ? 'Cuando mandáis no lo aprovecháis. Subid antes al 2 y castigad cada minion que quieran coger.' : n >= 3 && por.dos > n / 2 ? 'Lo que te mata es el 2 contra 2. Antes de acercarte, mira si su support tiene su habilidad.' : 'Vas bien en línea. Sigue así.';
  return { n: con.length, muertes: n, por, tramo: max >= 2 ? { cuando: CUANDO[en.indexOf(max)], n: max } : null, seguro, manda, sops: [...sops.values()].filter(x => x.n >= 2).sort((a, b) => b.muertes / b.n - a.muertes / a.n), consejo };
}
