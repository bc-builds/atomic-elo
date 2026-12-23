import type { Jugada, Repaso, Rol } from './tipos';

// Repasa la partida con la línea de tiempo del cliente: no ve el vídeo, pero sabe quién mata a quién, dónde y cuándo, y el oro, el
// nivel y los minions de cada minuto. Solo dice lo que esos datos aseguran; el resto se mira en la repetición
export const VERSION = 3; // la 3 trae los minions de cada minuto

export interface Cinta {
  cuadros: any[]; dur: number; yo: number; rival: number | null; rol: Rol | null;
  equipo: Map<number, number>; roles: Map<number, Rol>; campeon: Map<number, number>;
  nombre: (campeon: number) => string; csMin: number;
}

const reloj = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const mil = (n: number) => Math.round(n).toLocaleString('es-ES', { useGrouping: true });
const lista = (l: string[]) => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} y ${l.at(-1)}`;
const veces = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
const MONSTRUOS: Record<string, [string, number]> = { DRAGON: ['el dragón', 1.5], BARON_NASHOR: ['el barón', 3], RIFTHERALD: ['el heraldo', 1], HORDE: ['las larvas', .7], ATAKHAN: ['Atakhan', 2] };
const MAPA = 14900; // x + y en el río

export function repasar(c: Cinta): Repaso {
  const F = c.cuadros, E = F.flatMap(f => f.events ?? []).map(e => ({ ...e, t: e.timestamp / 1000 })).sort((a, b) => a.t - b.t);
  if (F.length < 2) return { v: VERSION, hay: false, mal: [], bien: [] };
  const lado = c.equipo.get(c.yo)!, mio = (id: number) => c.equipo.get(id) === lado, suyo = (id: number) => c.equipo.has(id) && !mio(id);
  const n = (id: number) => c.nombre(c.campeon.get(id) ?? 0), rival = c.rival ? n(c.rival) : '';
  const cuadro = (m: number, id: number | null) => id == null ? undefined : F.find(f => Math.round(f.timestamp / 60000) === m)?.participantFrames?.[id];
  const cs = (x: any) => (x?.minionsKilled ?? 0) + (x?.jungleMinionsKilled ?? 0), ultimo = Math.floor(c.dur / 60);
  const kills = E.filter(e => e.type === 'CHAMPION_KILL'), muertes = kills.filter(e => e.victimId === c.yo), ayudan = (e: any): number[] => e.assistingParticipantIds ?? [];
  // lo que se lleva cada equipo: una torre, un inhibidor o un monstruo grande
  const premios = E.flatMap(e => {
    if (e.type === 'BUILDING_KILL') return [{ t: e.t, nuestro: c.equipo.has(e.killerId) ? mio(e.killerId) : e.teamId !== lado, que: e.buildingType === 'INHIBITOR_BUILDING' ? 'un inhibidor' : 'una torre', peso: e.buildingType === 'INHIBITOR_BUILDING' ? 2 : 1, quien: e.killerId }];
    const m = e.type === 'ELITE_MONSTER_KILL' && MONSTRUOS[e.monsterType];
    return m && c.equipo.has(e.killerId) ? [{ t: e.t, nuestro: mio(e.killerId), que: m[0], peso: m[1], quien: e.killerId }] : [];
  });
  const tras = (t: number, nuestro: boolean) => premios.filter(p => p.nuestro === nuestro && p.t > t && p.t <= t + 60);
  const loot = (l: typeof premios) => lista([...new Set(l.map(p => p.que))].map(q => { const k = l.filter(p => p.que === q).length; return k > 1 && q === 'una torre' ? `${k} torres` : q; }));
  const caen = (l: typeof premios) => { const x = loot(l); return `${/ y |torres|larvas/.test(x) ? 'caen' : 'cae'} ${x}`; };
  const mal: Jugada[] = [], bien: Jugada[] = [];
  const pon = (l: Jugada[], clave: Jugada['clave'], t: number, peso: number, texto: string, consejo?: string) => l.push({ clave, t: Math.round(t), peso: Math.round(peso * 10) / 10, texto, ...(consejo ? { consejo } : {}) });
  const pelea = (t: number) => { const l = kills.filter(e => Math.abs(e.t - t) <= 20); return { l, si: l.filter(e => suyo(e.victimId)).length, no: l.filter(e => mio(e.victimId)).length }; };

  // ---- muertes ----
  let antes = -999;
  for (const e of muertes) {
    const quienes = [...new Set([e.killerId, ...ayudan(e)])].filter(suyo), m = Math.floor(e.t / 60), p = pelea(e.t), pierden = tras(e.t, false);
    const pos = e.position, avance = pos && (pos.x + pos.y - MAPA) * (lado === 100 ? 1 : -1), dentro = avance != null && avance > 1500;
    const jungla = quienes.find(id => c.roles.get(id) === 'JUNGLE'), linea = e.t < 14 * 60, a = cuadro(m, c.yo), b = cuadro(m, e.killerId);
    const comprado = E.some(x => x.type === 'ITEM_PURCHASED' && x.participantId === c.yo && x.t > m * 60 && x.t <= e.t), oro = comprado ? 0 : a?.currentGold ?? 0;
    const extra = `${pierden.length ? ` En el minuto siguiente se llevan ${loot(pierden)}.` : ''}${oro >= 1500 ? ` Llevabas ${mil(oro)} de oro encima.` : ''}`;
    const peso = Math.min(4, pierden.reduce((s, x) => s + x.peso, 0)) + (oro >= 1500 ? .7 : 0), seguida = e.t - antes < 150, hace = Math.round(e.t - antes);
    antes = e.t;
    if (!quienes.length) pon(mal, 'torre', e.t, 2.5 + peso, `Mueres sin que te mate ningún campeón: torre, minions o monstruos.${extra}`, 'Cuenta los golpes de torre que aguantas y sal antes del último.');
    else if (p.si + p.no >= 4) {
      if (p.si > p.no) continue; // sale a cuenta
      const primero = p.l.find(x => mio(x.victimId)) === e;
      pon(mal, 'pelea', e.t, 2 + (p.no - p.si) * .4 + (primero ? .8 : 0) + peso, `${primero ? 'Eres el primero de tu equipo en caer en' : 'Mueres en'} una pelea que acaba ${p.si} a ${p.no}.${extra}`,
        primero ? 'Espera a que gasten el control en otro y entra después.' : 'Mira si la pelea se podía evitar: si no os tocaba, mejor cambiar por otra cosa del mapa.');
    } else if (seguida) pon(mal, 'seguidas', e.t, 3 + peso, `Mueres otra vez a los ${hace} segundos de la anterior, contra ${lista(quienes.map(n))}.${extra}`, 'Después de morir, recoge lo seguro y no busques la revancha hasta tener objetos o ayuda.');
    else if (linea && jungla && quienes.length > 1) pon(mal, 'gank', e.t, 2.5 + (dentro ? .7 : 0) + peso, `Te cae el gank de ${n(jungla)} con ${lista(quienes.filter(x => x !== jungla).map(n))}${dentro ? ', y estabas en su lado del mapa' : ''}.${extra}`,
      dentro ? 'Con la oleada empujada, pon visión en el río antes o retrocede.' : 'Aguanta la oleada más cerca de tu torre si no sabes dónde está su jungla.');
    else if (quienes.length === 1) {
      const nivel = (a?.level ?? 0) - (b?.level ?? 0), dif = (a?.totalGold ?? 0) - (b?.totalGold ?? 0), peor = [...(nivel < 0 ? [veces(-nivel, 'nivel menos', 'niveles menos')] : []), ...(dif <= -400 ? [`${mil(-dif)} de oro menos`] : [])];
      pon(mal, 'duelo', e.t, 2.5 + (peor.length ? .8 : 0) + peso, `${n(quienes[0])} te mata 1 contra 1${peor.length ? `, y empezabas el minuto con ${lista(peor)}` : ''}.${extra}`,
        peor.length ? 'Con esa desventaja no se pelea: cede la oleada y espera a tu objeto.' : 'Ibais parecidos, así que fue la ejecución: mira quién gastó primero lo importante.');
    } else pon(mal, 'pillado', e.t, 2.5 + (dentro ? .7 : 0) + peso, `Te pillan entre ${quienes.length}: ${lista(quienes.map(n))}${dentro ? ', en su lado del mapa' : ''}.${extra}`,
      dentro ? 'Antes de pasar el río cuenta cuántos rivales ves. Si faltan tres, no pases.' : 'Aunque sea tu lado, no vayas sin visión cuando no los ves en el mapa.');
  }

  // ---- oro y minions ----
  const conMinions = c.rol === 'TOP' || c.rol === 'MIDDLE' || c.rol === 'BOTTOM', dif = (m: number) => { const a = cuadro(m, c.yo), b = cuadro(m, c.rival); return a && b ? a.totalGold - b.totalGold : null; };
  const muerto = (a: number, b: number) => muertes.some(e => e.t > a * 60 - 45 && e.t < b * 60);
  let peor: { m: number; d: number } | null = null, mejor: { m: number; d: number } | null = null;
  for (let m = 2; m + 3 <= Math.min(ultimo, 25); m++) {
    const x = dif(m), y = dif(m + 3);
    if (x == null || y == null) continue;
    if (y - x <= -500 && !muerto(m, m + 3) && (!peor || y - x < peor.d)) peor = { m, d: y - x };
    if (y - x >= 500 && (!mejor || y - x > mejor.d)) mejor = { m, d: y - x };
  }
  const van = (m: number, k: number, id: number | null) => cs(cuadro(m + k, id)) - cs(cuadro(m, id));
  if (peor) {
    const yo = van(peor.m, 3, c.yo), el = van(peor.m, 3, c.rival), porCs = conMinions && el - yo >= 8;
    pon(mal, 'oro', peor.m * 60, 1.8 + -peor.d / 500, `Del ${peor.m} al ${peor.m + 3}, ${rival} te saca ${mil(-peor.d)} de oro sin matarte${porCs ? `: coge ${el} minions y tú ${yo}` : ''}.`,
      porCs ? 'Mira qué oleada se te va: suele ser una vuelta a base sin empujar o un paseo sin premio.' : 'Mira de dónde lo saca: placas, kills en otra línea o una torre.');
  }
  if (mejor) {
    const yo = van(mejor.m, 3, c.yo), el = van(mejor.m, 3, c.rival);
    pon(bien, 'oro', mejor.m * 60, 1.5 + mejor.d / 600, `Del ${mejor.m} al ${mejor.m + 3} le sacas ${mil(mejor.d)} de oro a ${rival}${conMinions && yo - el >= 6 ? `, con ${yo} minions por ${el} suyos` : ''}.`);
  }
  if (c.rol === 'TOP' || c.rol === 'BOTTOM') {
    let seco: { m: number; cs: number } | null = null;
    for (let m = 14; m + 4 <= ultimo; m++) {
      if (!cuadro(m, c.yo) || !cuadro(m + 4, c.yo) || muerto(m, m + 4)) continue;
      const x = van(m, 4, c.yo);
      if (x < c.csMin * 4 * .5 && (!seco || x < seco.cs)) seco = { m, cs: x };
    }
    if (seco) {
      const saca = premios.filter(p => p.nuestro && p.t > seco.m * 60 && p.t <= (seco.m + 4) * 60);
      if (!saca.length) pon(mal, 'farmeo', seco.m * 60, 2.4, `Del ${seco.m} al ${seco.m + 4} solo coges ${seco.cs} minions, sin morir y sin que tu equipo saque nada a cambio.`, 'Si no hay objetivo ni pelea clara, ve a la oleada lateral en vez de esperar con el equipo.');
    }
    const diez = cuadro(10, c.yo);
    if (diez && cs(diez) >= c.csMin * 10) pon(bien, 'farmeo', 600, 2, `Llegas al 10 con ${cs(diez)} minions, por encima de tu meta.`);
  }
  for (let m = 6, desde = 0; m <= Math.min(ultimo, 30); m++) {
    if ((cuadro(m, c.yo)?.currentGold ?? 0) >= 1900) { desde ||= m; if (m - desde === 3) { pon(mal, 'parado', desde * 60, 2, `Del ${desde} al ${m} juegas con más de 1.900 de oro sin gastar.`, 'Eso es medio objeto parado. Empuja la oleada y vuelve a base antes del siguiente objetivo.'); break; } }
    else desde = 0;
  }

  // ---- lo que sale bien ----
  const vistas = new Set<number>();
  for (const e of kills.filter(e => suyo(e.victimId) && (e.killerId === c.yo || ayudan(e).includes(c.yo)))) {
    const mia = e.killerId === c.yo, p = pelea(e.t), ganan = tras(e.t, true);
    if (mia && !ayudan(e).length && e.victimId === c.rival) pon(bien, 'duelo', e.t, 3 + Math.min(2, ganan.reduce((s, x) => s + x.peso, 0) / 2), `Matas a ${rival} 1 contra 1${ganan.length ? ` y luego ${caen(ganan)}` : ''}.`);
    else if (p.si + p.no >= 4 && p.si > p.no) {
      if ([...vistas].some(t => Math.abs(t - e.t) <= 40)) continue;
      vistas.add(e.t);
      const yo = p.l.filter(x => suyo(x.victimId) && (x.killerId === c.yo || ayudan(x).includes(c.yo))).length;
      pon(bien, 'pelea', e.t, 2 + (p.si - p.no) * .4 + yo * .2, `Ganáis una pelea ${p.si} a ${p.no} y participas en ${veces(yo, 'kill', 'kills')}${ganan.length ? `. Luego ${caen(ganan)}` : ''}.`);
    } else if (ganan.length && !bien.some(x => x.clave === 'convertir' && Math.abs(x.t - e.t) <= 60))
      pon(bien, 'convertir', e.t, 1.5 + ganan.reduce((s, x) => s + x.peso, 0) / 2, `${mia ? 'Tu kill' : 'Tu asistencia'} sobre ${n(e.victimId)} acaba en premio: ${caen(ganan)}.`);
  }
  for (const p of premios) if (p.nuestro && p.quien === c.yo && /torre|inhib/.test(p.que) && !bien.some(x => x.t <= p.t && p.t - x.t <= 60)) pon(bien, 'torre', p.t, 1.6 + p.peso * .4, `Tiras ${p.que}.`);
  if (!muertes.some(e => e.t < 14 * 60) && c.dur >= 14 * 60) pon(bien, 'seguro', 0, 2.2, 'No mueres ni una vez antes del 14.');
  else {
    const cortes = [0, ...muertes.map(e => e.t), c.dur], k = cortes.slice(1).map((t, i) => t - cortes[i]), max = Math.max(...k), i = k.indexOf(max);
    if (max >= 720) pon(bien, 'seguro', cortes[i], 1.7, `Pasas ${Math.floor(max / 60)} minutos sin morir, del ${reloj(cortes[i])} al ${reloj(cortes[i + 1])}.`);
  }
  const total: Repaso['total'] = {};
  for (const j of mal) { const x = total[j.clave] ??= { n: 0, peso: 0 }; x.n++; x.peso = Math.round((x.peso + j.peso) * 10) / 10; }
  // las que más pesan, contadas en orden
  const mejores = (l: Jugada[]) => l.sort((a, b) => b.peso - a.peso).slice(0, 5).sort((a, b) => a.t - b.t);
  return { v: VERSION, hay: true, mal: mejores(mal), bien: mejores(bien), total };
}

/** Lo que más te conviene arreglar: lo que más pesa en esta y más se repite en las anteriores de ese rol */
export function foco(r: Repaso, previas: (Repaso | undefined)[]) {
  const con = previas.filter((x): x is Repaso => !!x?.hay).slice(0, 10), en = (k: string) => con.filter(x => x.mal.some(j => j.clave === k)).length;
  const total = new Map<Jugada['clave'], { peso: number; peor: Jugada }>();
  for (const j of r.mal) { const x = total.get(j.clave); total.set(j.clave, { peso: (x?.peso ?? 0) + j.peso, peor: x && x.peor.peso >= j.peso ? x.peor : j }); }
  const [k, x] = [...total].sort((a, b) => b[1].peso * (1 + en(b[0]) / 10) - a[1].peso * (1 + en(a[0]) / 10))[0] ?? [];
  return k && x ? { clave: k, jugada: x.peor, aqui: r.mal.filter(j => j.clave === k).length, antes: en(k), de: con.length } : null;
}
