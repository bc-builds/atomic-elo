import { FALLOS, veces, type Fallo } from './objetivo';
import type { Leccion, Partida, Rol } from './tipos';

// Lo que dicen tus propias partidas de un cruce. Las viejas pesan menos y, con pocas, casi no mueven nada

const MITAD = 120 * 86_400_000; // a los cuatro meses una partida vale la mitad
/** Minutos de cada tramo de la línea: niveles 1 y 2, 3 a 5, y del 6 en adelante. «escala» es el oro que ya es mucho en ese rato */
const TRAMOS = [{ de: 0, a: 3, escala: 150 }, { de: 3, a: 6, escala: 250 }, { de: 6, a: 14, escala: 600 }];
const LINEA = 14 * 60;

const acotar = (x: number, t: number) => Math.min(t, Math.max(-t, x));
const media = (l: number[]) => l.reduce((s, x) => s + x, 0) / (l.length || 1);
const signo = (n: number) => `${n > 0 ? '+' : ''}${Math.round(n)}`;
const ganadas = (l: Partida[]) => l.filter(p => p.gana).length;
const wr = (l: Partida[]) => ganadas(l) / (l.length || 1);

export interface Yo { mio: number; rol: Rol; partidas: Partida[]; puuid: string }
export const mias = (x: Yo) => x.partidas.filter(p => p.puuid === x.puuid && p.rol === x.rol && p.campeon === x.mio);
/** Cuánto vale cada una, según lo vieja que sea al lado de tu última */
export function pesos(l: Partida[]): number[] {
  const ultima = Math.max(0, ...l.map(p => p.fecha));
  return l.map(p => .5 ** ((ultima - p.fecha) / MITAD));
}
export const conPeso = (l: Partida[], f: (p: Partida) => number) => {
  const w = pesos(l), total = w.reduce((s, x) => s + x, 0);
  return { total, media: total ? l.reduce((s, p, i) => s + f(p) * w[i], 0) / total : 0 };
};

/** El % del matchup, corregido con cómo te va a ti. Con una sola partida se queda como estaba */
export function miDuelo(general: number | null, x: Yo & { rival: number }): number | null {
  const l = x.rival ? mias(x).filter(p => p.rival === x.rival) : [];
  if (l.length < 2) return general;
  const base = general ?? 50, r = conPeso(l, p => (p.gana ? .5 : -.5) + .5 * acotar((p.metricas.oro15 ?? 0) / 600, 1));
  return base + (50 + r.media * 15 - base) * r.total / (r.total + 6);
}

/** Cuánto mueve cada tramo de la línea lo que te ha pasado en él, de -2 a 2 */
export function misTramos(x: Yo & { rival: number }): { cambio: number; texto: string }[] | null {
  const todas = mias(x).filter(p => p.rival === x.rival);
  const r = TRAMOS.map(t => {
    const l = todas.filter(p => p.oro.length > t.a && p.metricas.muertesLinea != null);
    if (l.length < 2) return { cambio: 0, texto: '' };
    const oro = (p: Partida) => p.oro[t.a] - p.oro[t.de], muere = (p: Partida) => p.muertes.filter(m => m.t >= t.de * 60 && m.t < t.a * 60).length;
    const s = conPeso(l, p => acotar(oro(p) / t.escala - muere(p) * .5, 2)), muertes = l.reduce((n, p) => n + muere(p), 0);
    return { cambio: s.media * s.total / (s.total + 2), texto: `${signo(media(l.map(oro)))} de oro de media${muertes ? ` y ${muertes} ${muertes === 1 ? 'muerte' : 'muertes'}` : ''} en ${l.length} partidas` };
  });
  return r.some(t => t.texto) ? r : null;
}

/** Los tres minutos de la línea en que mueres en más partidas, si se repite */
export function malRato(l: Partida[]): { de: number; a: number; n: number } | null {
  const con = l.filter(p => p.muertes.some(m => m.t < LINEA));
  let r = { de: 0, a: 0, n: 0 };
  for (let de = 1; de <= 11; de++) {
    const n = con.filter(p => p.muertes.some(m => m.t >= de * 60 && m.t < (de + 3) * 60)).length;
    if (n > r.n) r = { de, a: de + 3, n };
  }
  return r.n >= 2 && r.n >= l.length * .5 ? r : null;
}

const TIPOS: Record<string, string> = { lejos: 'campeones que pegan de lejos', largo: 'luchadores que aguantan peleas largas', corto: 'campeones que entran y revientan', tanque: 'tanques' };
/** Cómo te va con un campeón contra los del tipo de ese rival, al lado de contra los demás. Solo si se nota */
export function miTipo(yo: Partida[], rival: number, tipo: (c: number) => string | null): { dif: number; texto: string } | null {
  const t = tipo(rival), de = (c: number | null) => c ? tipo(c) : null, si = yo.filter(p => t && de(p.rival) === t), no = yo.filter(p => de(p.rival) && de(p.rival) !== t);
  if (!t || si.length < 4 || no.length < 4 || Math.abs(wr(si) - wr(no)) < .15) return null;
  return { dif: wr(si) - wr(no), texto: `Contra ${TIPOS[t]} ganas ${ganadas(si)} de ${si.length}. Contra el resto, ${ganadas(no)} de ${no.length}` };
}
export function lecciones(x: Yo & { rival: number; nombre: (c: number) => string; tipo: (c: number) => string | null }): Leccion[] {
  if (!x.mio || !x.rival) return [];
  const r: Leccion[] = [], pon = (que: Leccion['que'], texto: string, consejo = '') => r.push({ que, texto, consejo });
  const yo = mias(x), cruce = yo.filter(p => p.rival === x.rival), M = x.nombre(x.mio), R = x.nombre(x.rival), n = cruce.length;
  const van = (l: Partida[]) => `ganas ${ganadas(l)} de ${l.length}`;

  if (n) {
    const oros = cruce.map(p => p.metricas.oro15).filter((y): y is number => y != null), oro = media(oros);
    pon(n < 2 ? '' : wr(cruce) >= .6 ? 'bien' : wr(cruce) <= .4 ? 'mal' : '', `En este cruce ${van(cruce)}${oros.length ? `, con ${signo(oro)} de oro${oros.length > 1 ? ' de media' : ''} al 15` : ''}.`);
    const l = cruce.filter(p => p.metricas.muertesLinea != null), mueren = l.filter(p => p.metricas.muertesLinea! > 0).length, rato = malRato(l);
    if (l.length >= 2 && !mueren) pon('bien', `No has muerto en línea en ninguna de las ${l.length}.`);
    else if (rato) pon('mal', `En ${rato.n} de ${l.length} mueres entre el ${rato.de} y el ${rato.a}.`, 'En esos minutos juega más atrás de lo que te pida el cuerpo.');
    else if (l.length >= 2 && mueren >= l.length * .6) pon('mal', `Mueres en línea en ${mueren} de ${l.length}, sin un minuto fijo.`);
    const con = cruce.filter(p => p.repaso?.hay), peor = (Object.keys(FALLOS) as Fallo[]).map(k => ({ k, n: con.filter(p => veces(p, k)).length })).sort((a, b) => b.n - a.n)[0];
    if (peor.n >= 2 && peor.n >= con.length * .6) pon('mal', `En ${peor.n} de ${con.length} ${FALLOS[peor.k].cuenta}.`, FALLOS[peor.k].regla);
  }
  if (n < 3) {
    const otros = x.partidas.filter(p => p.puuid === x.puuid && p.rol === x.rol && p.rival === x.rival && p.campeon !== x.mio);
    if (otros.length >= 2) {
      const mejor = [...new Set(otros.map(p => p.campeon))].map(c => ({ c, l: otros.filter(p => p.campeon === c) })).filter(y => y.l.length >= 2 && wr(y.l) >= .6).sort((a, b) => ganadas(b.l) - ganadas(a.l))[0];
      pon('', `Contra ${R} con otros campeones ${van(otros)}${mejor ? `. Con el que mejor te va es ${x.nombre(mejor.c)}: ${ganadas(mejor.l)} de ${mejor.l.length}` : ''}.`);
    }
    const t = miTipo(yo, x.rival, x.tipo);
    if (t) pon(t.dif > 0 ? 'bien' : 'mal', `Con ${M}: ${t.texto[0].toLowerCase()}${t.texto.slice(1)}.`);
  }
  const l = yo.filter(p => p.metricas.muertesLinea != null), limpias = l.filter(p => !p.metricas.muertesLinea), otras = l.filter(p => p.metricas.muertesLinea);
  if (limpias.length >= 3 && otras.length >= 3 && wr(limpias) - wr(otras) >= .2) pon('', `Con ${M}, si no mueres en línea ${van(limpias)}. Si mueres, ${ganadas(otras)} de ${otras.length}.`);
  return r.slice(0, 5);
}
