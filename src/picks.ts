import { miTipo } from './aprender';
import { tipoRival } from './linea';
import { claseDe, necesidades, type Clase } from './build';
import { encaje } from './bot';
import { countersDe, DE_QUIEN, esCounter } from './counters';
import { duelo, RIVALES_DE } from './cruces';
import { ganasDe } from './guias';
import { barra, valeMaestria } from './maestria';
import { tierDe, valeTier } from './tier';
import type { Draft, Ficha, Maestria, Partida, ParteNota, Pick, Rol } from './tipos';

// Qué campeón de los tuyos encaja mejor en este momento del draft. Son puntos, no un porcentaje de victoria

export { duelo } from './cruces';

type Enemigo = 'cc' | 'explosion' | 'tanques' | 'magico' | 'lejos' | 'cuerpo';
type Aliado = 'cc' | 'frente' | 'proteccion';
interface Rasgos { sufre: Partial<Record<Enemigo, number>>; castiga: Partial<Record<Enemigo, number>>; pide: Partial<Record<Aliado, number>>; ciego: number }
const POR_CLASE: Record<Clase, Rasgos> = {
  critico: { sufre: { explosion: 4, cc: 2 }, castiga: { tanques: 1 }, pide: { frente: 3, proteccion: 3 }, ciego: 1 },
  impacto: { sufre: { explosion: 4, cc: 2 }, castiga: { tanques: 4 }, pide: { frente: 3, proteccion: 3 }, ciego: 0 },
  letal: { sufre: { tanques: 4 }, castiga: { lejos: 2 }, pide: { frente: 3 }, ciego: 1 },
  luchador: { sufre: { lejos: 3 }, castiga: { cuerpo: 2 }, pide: { cc: 3 }, ciego: 0 },
  tanque: { sufre: { tanques: 1 }, castiga: { explosion: 3 }, pide: {}, ciego: 3 },
  mago: { sufre: { explosion: 3 }, castiga: { cuerpo: 2 }, pide: { cc: 2, frente: 2 }, ciego: 0 },
  magoLuchador: { sufre: { lejos: 3 }, castiga: { cuerpo: 2 }, pide: { cc: 2 }, ciego: 0 },
};
/** Los seis de tu pool, afinados a mano. «ciego» es lo seguro que es sacarlo sin saber el rival, de -4 a 4: sale de cuánto pierde en sus cruces malos y de lo que te los encuentras */
const PROPIOS: Record<number, Rasgos> = {
  39: { sufre: { cc: 3 }, castiga: { lejos: 3 }, pide: { cc: 4 }, ciego: -3 },
  164: { sufre: { cc: 2 }, castiga: { lejos: 3 }, pide: { cc: 3 }, ciego: 3 },
  777: { sufre: { cc: 4 }, castiga: { cuerpo: 2 }, pide: { frente: 3, proteccion: 2 }, ciego: 1 },
  10: { sufre: { explosion: 4, cc: 2 }, castiga: { tanques: 3 }, pide: { frente: 4, proteccion: 3 }, ciego: -1 },
  36: { sufre: { lejos: 2 }, castiga: { cc: 4, magico: 2 }, pide: {}, ciego: -2 },
  82: { sufre: { lejos: 4 }, castiga: { cuerpo: 3 }, pide: { cc: 3 }, ciego: 2 },
};
const SUFRE: Record<Enemigo, string> = { cc: 'Su control le hace daño', explosion: 'Lo pueden reventar', tanques: 'Le cuesta bajar a sus tanques', magico: 'Sufre el daño mágico', lejos: 'Le pegan de lejos', cuerpo: 'Sufre el cuerpo a cuerpo' };
const CASTIGA: Record<Enemigo, string> = { cc: 'Aguanta bien su control', explosion: 'No lo pueden reventar', tanques: 'Funde a sus tanques', magico: 'Aguanta bien su daño mágico', lejos: 'Llega a sus campeones de atrás', cuerpo: 'Van mucho al cuerpo a cuerpo y le viene bien' };
const PIDE: Record<Aliado, string> = { cc: 'Aprovecha el control de', frente: 'Tiene por delante a', proteccion: 'Lo protege' };

export interface Mesa { draft: Draft; rol: Rol; rival: number; aMano: boolean; /** abajo: tu support y el suyo */ socio?: number; sop?: number; pool: number[]; /** null si el cliente no la da */ maestrias?: Record<number, Maestria> | null; partidas: Partida[]; puuid: string; fichas: Record<number, Ficha>; nombre: (id: number) => string }

const acotar = (x: number, t: number) => Math.min(t, Math.max(-t, x));
const NOMBRES = { maestria: 'Maestría', tier: 'Tier list', linea: 'Tu línea', rival: 'Rival', ciego: 'Sin saber rival', equipo: 'Tu equipo', contra: 'Su equipo' } as const;

/** Tu pool y lo que juegas de verdad en ese rol, sin lo baneado ni lo cogido. El que tengas marcado entra siempre */
export function candidatos(d: Draft, rol: Rol, pool: number[], partidas: Partida[], puuid: string): number[] {
  const n = new Map<number, number>();
  for (const p of partidas) if (p.puuid === puuid && p.rol === rol) n.set(p.campeon, (n.get(p.campeon) ?? 0) + 1);
  const jugados = [...n].filter(([, x]) => x >= 5).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([c]) => c);
  return [...new Set([...pool, ...jugados, d.mio])].filter(c => c > 0 && !d.fuera.includes(c));
}
/** Cómo de seguro es que ya se ve a tu rival de línea, de 0 a 1 */
export const seguridad = (m: Pick2) => !m.rival ? 0 : m.aMano ? 1 : (m.draft.rivales.find(r => r.campeon === m.rival)?.seguro ?? 100) / 100;
type Pick2 = { draft: Draft; rival: number; aMano: boolean };

export function recomendar(m: Mesa): Pick[] {
  const { draft: d, fichas: F, nombre } = m, rivales = d.rivales.map(r => r.campeon), visto = seguridad(m);
  const quien = (l: number[]) => l.slice(0, 2).map(nombre).join(' y ');
  const lejos = (c: number) => ['marksman', 'mage'].includes(F[c]?.roles[0] ?? '');
  const nec = necesidades({ mio: 0, rol: m.rol, rival: 0, rivales, aliados: [], fichas: F, objetos: {}, partidas: [], nombre });
  const deLejos = rivales.filter(lejos), cuerpo = rivales.filter(c => F[c] && !lejos(c));
  const rivalTiene: Record<Enemigo, { cuanto: number; quien: number[] }> = { cc: nec.cc, explosion: nec.explosion, tanques: nec.tanques,
    magico: { cuanto: rivales.length >= 2 ? nec.magico.cuanto : 0, quien: nec.magico.quien },
    lejos: { cuanto: Math.max(0, deLejos.length - 1) / 2.5, quien: deLejos }, cuerpo: { cuanto: Math.max(0, cuerpo.length - 1) / 3, quien: cuerpo } };
  const tanque = (c: number) => F[c]?.roles[0] === 'tank' || (F[c]?.aguante ?? 0) >= 3;
  const ofrece: Record<Aliado, number[]> = { cc: d.aliados.filter(c => (F[c]?.cc ?? 0) >= 2).sort((a, b) => F[b].cc - F[a].cc), frente: d.aliados.filter(tanque), proteccion: d.aliados.filter(c => F[c]?.roles[0] === 'support') };
  const dano = (c: number) => { const k = claseDe(c, F[c]); return k === 'mago' || k === 'magoLuchador' ? 'magico' : F[c]?.dano ?? 'fisico'; };
  const pegan = d.aliados.filter(c => F[c] && !ofrece.proteccion.includes(c)), deAlgo = (t: string) => pegan.filter(c => F[c].dano === t).length;

  const l = candidatos(d, m.rol, m.pool, m.partidas, m.puuid).map(c => {
    const partes: ParteNota[] = [], pon = (clave: keyof typeof NOMBRES, puntos: number, texto: string) => {
      if (Math.abs(puntos) >= .5) partes.push({ clave, puntos: Math.round(puntos * 10) / 10, texto });
    };
    const r = PROPIOS[c] ?? POR_CLASE[claseDe(c, F[c])], mias = m.partidas.filter(p => p.puuid === m.puuid && p.rol === m.rol && p.campeon === c);

    // lo que lo tienes por la mano, según tu maestría en el cliente
    const M = m.maestrias?.[c];
    if (m.maestrias) { const v = valeMaestria(M, Date.now()); pon('maestria', v.puntos, v.texto); }

    // cómo está en el parche. El % contra tu rival ya lleva dentro lo fuerte que es: con el rival a la vista no se cuenta dos veces
    const T = tierDe(m.rol, c);
    if (T) pon('tier', valeTier(T) * (m.rival && duelo(c, m.rival) != null ? 1 - visto : 1), `${T.letra} en la tier list: ${T.puesto}.º de ${T.de}`);
    const oros = mias.map(p => p.metricas.oro15).filter((x): x is number => x != null), oro = oros.reduce((s, x) => s + x, 0) / (oros.length || 1);
    if (oros.length >= 3) pon('linea', acotar(oro * oros.length / (oros.length + 4) / 120, 5), `Sacas ${oro > 0 ? '+' : ''}${Math.round(oro)} de oro de media al 15`);

    // contra tu rival, y cuánto arriesgas si aún no se sabe
    if (m.rival && visto > 0) {
      const w = duelo(c, m.rival), R = nombre(m.rival);
      if (w != null) pon('rival', acotar((w - 50) * 1.6, 10) * visto, `${w >= 51.5 ? 'Buen matchup' : w <= 48.5 ? 'Mal matchup' : 'Matchup igualado'} contra ${R}: gana cerca del ${Math.round(w)}%${w >= 50 && esCounter(c, m.rival, m.rol) || w <= 50 && esCounter(m.rival, c, m.rol) ? `, y ${DE_QUIEN} lo ve igual` : ''}`);
      // sin cifras del cruce vale la tabla de counters, con menos peso
      else if (esCounter(c, m.rival, m.rol)) pon('rival', 4 * visto, `Counter de ${R}, según ${DE_QUIEN}`);
      else if (esCounter(m.rival, c, m.rol)) pon('rival', -4 * visto, `${R} es de sus counters, según ${DE_QUIEN}`);
      let g = 0, t = 0;
      for (const p of m.partidas) {
        const yo = p.builds?.find(b => b[0] === c && b[1] === m.rol), el = p.builds?.find(b => b[0] === m.rival && b[1] === m.rol);
        if (yo && el && yo[2] !== el[2]) { t++; if (yo[2]) g++; }
      }
      if (t >= 2) pon('rival', acotar((g - t / 2) / (t + 6) * 24, 4) * visto, `Contra ${R}, ${g} de ${t} en tus partidas guardadas`);
      const mu = mias.filter(p => p.rival === m.rival && p.metricas.oro15 != null), om = mu.reduce((s, p) => s + p.metricas.oro15!, 0) / (mu.length || 1);
      if (mu.length >= 2) pon('rival', acotar(om / 250 * mu.length / (mu.length + 2), 3) * visto, `Contra ${R} sacas ${om > 0 ? '+' : ''}${Math.round(om)} de oro al 15`);
      // si casi no conoces el cruce, lo que más se parece: cómo te va contra ese tipo de campeón
      const parecido = mu.length < 2 && miTipo(mias, m.rival, y => tipoRival(y, F[y]));
      if (parecido) pon('rival', acotar(parecido.dif * 10, 3) * visto, parecido.texto);
    }
    if (d.turno?.despues || !d.turno) pon('ciego', r.ciego * (1 - visto), r.ciego > 0 ? 'Seguro sin saber el rival' : 'Arriesgado sin saber el rival: tiene counters duros');

    // lo que le falta a tu equipo
    if (pegan.length >= 2) {
      const mio = dano(c), otro = mio === 'magico' ? 'fisico' : 'magico', nom = (t: string) => t === 'magico' ? 'mágico' : 'físico';
      if (mio !== 'mixto' && deAlgo(otro) === pegan.length) pon('equipo', 5, `Pone el daño ${nom(mio)} que os falta`);
      else if (mio === 'mixto' && (deAlgo('fisico') === pegan.length || deAlgo('magico') === pegan.length)) pon('equipo', 3, 'Mezcla el daño del equipo');
      else if (mio !== 'mixto' && deAlgo(mio) === pegan.length) pon('equipo', pegan.length >= 3 ? -5 : -2.5, `Todo vuestro daño sería ${nom(mio)}`);
    }
    if (d.aliados.length >= 2) {
      const aguanta = claseDe(c, F[c]) === 'tanque' || tanque(c) ? 1 : F[c]?.roles.includes('tank') || claseDe(c, F[c]) === 'luchador' || claseDe(c, F[c]) === 'magoLuchador' ? .5 : 0;
      if (!ofrece.frente.length) pon('equipo', aguanta === 1 ? 5 : aguanta ? 1.5 : -3, aguanta === 1 ? 'Os falta alguien que aguante, y aguanta' : aguanta ? 'Os falta alguien que aguante, y algo aguanta' : 'Os quedáis sin nadie que aguante');
      else if (ofrece.frente.length >= 2 && aguanta === 1) pon('equipo', -3, `Ya aguantan ${quien(ofrece.frente)}`);
      if (!ofrece.cc.length && (F[c]?.cc ?? 0) >= 2) pon('equipo', 3, 'Trae el control que os falta');
    }
    // abajo, lo de tu support lo dice la pareja, con cifras
    for (const [k, w] of Object.entries(r.pide) as [Aliado, number][]) if (ofrece[k].length && !(k === 'proteccion' && m.rol === 'BOTTOM' && m.socio)) pon('equipo', w * Math.min(1, ofrece[k].length / 2 + (k === 'cc' ? 0 : .3)), `${PIDE[k]} ${quien(ofrece[k])}`);
    if (m.rol === 'BOTTOM') for (const y of encaje(c, m.socio ?? 0, m.sop ?? 0, F, nombre)) pon(y.clave, y.puntos, y.texto);
    for (const a of d.aliados) {
      const js = m.partidas.flatMap(p => { const x = p.builds?.find(b => b[0] === c && b[1] === m.rol), y = p.builds?.find(b => b[0] === a && b !== x); return x && y && x[2] === y[2] ? [x[2]] : []; });
      const g = js.filter(Boolean).length;
      if (js.length >= 3) pon('equipo', acotar((g - js.length / 2) / (js.length + 8) * 20, 3), `Con ${nombre(a)}, ${g} de ${js.length} en tus partidas guardadas`);
    }

    // contra su equipo entero
    for (const [k, w] of Object.entries(r.sufre) as [Enemigo, number][]) pon('contra', -w * Math.min(1, rivalTiene[k].cuanto), `${SUFRE[k]}: ${quien(rivalTiene[k].quien)}`);
    for (const [k, w] of Object.entries(r.castiga) as [Enemigo, number][]) pon('contra', w * Math.min(1, rivalTiene[k].cuanto), `${CASTIGA[k]}: ${quien(rivalTiene[k].quien)}`);
    // aún puede salir lo que peor le viene: solo los que se ven de verdad en el rol
    const cerrado = visto >= .6 || d.turno && !d.turno.despues && !d.turno.antes, puede = (x: number) => !cerrado && x !== c && !d.fuera.includes(x) && !d.aliados.includes(x) && !rivales.includes(x) && (tierDe(m.rol, x)?.sale ?? 0) >= 1;
    const malos = RIVALES_DE(c).filter(x => puede(x) && duelo(c, x)! <= 48).sort((a, b) => duelo(c, a)! - duelo(c, b)!).slice(0, 2);
    const ojo = malos.length ? `Lo pasa mal si te sacan a ${malos.map(x => `${nombre(x)} (gana el ${String(duelo(c, x)).replace('.', ',')}%)`).join(' o a ')}` : (l => l.length ? `Lo pasa mal si te sacan a ${l.map(nombre).join(' o a ')}, según ${DE_QUIEN}` : '')(countersDe(c, m.rol).filter(x => puede(x) && duelo(c, x) == null));
    return { campeon: c, porque: '', ganas: ganasDe(c), ...(ojo ? { ojo } : {}), puntos: Math.round(partes.reduce((s, p) => s + p.puntos, 0)), partes: partes.sort((a, b) => Math.abs(b.puntos) - Math.abs(a.puntos)),
      ...(m.maestrias ? { maestria: { nivel: M?.nivel ?? 0, puntos: M?.puntos ?? 0, barra: barra(M?.puntos ?? 0) } } : {}), ...(T ? { tier: T } : {}) };
  }).sort((a, b) => b.puntos - a.puntos);
  for (const p of l) p.porque = porque(p, l, m.rival && visto > 0 ? nombre(m.rival) : '');
  return l;
}

const suma = (p: Pick, k: ParteNota['clave']) => p.partes.filter(x => x.clave === k).reduce((s, x) => s + x.puntos, 0);
/** En qué gana a los demás tuyos. Si en nada, se dice */
function porque(p: Pick, l: Pick[], rival: string): string {
  const LEMA: Partial<Record<ParteNota['clave'], [lema: string, en: string]>> = { rival: [rival ? `el que mejor lleva a ${rival}` : 'el que mejor lleva su línea', 'el matchup'], ciego: ['el más seguro sin saber tu rival', 'lo seguro que es a ciegas'], equipo: ['el que mejor encaja con tu equipo', 'lo que le da a tu equipo'],
    contra: ['el que mejor responde a su equipo', 'cómo responde a su equipo'], maestria: ['el que más tienes por la mano', 'la mano que tienes con él'], tier: ['el más fuerte del parche', 'lo fuerte que está en el parche'], linea: ['el que más oro te saca en línea', 'el oro que sacas en línea'] };
  const mio = (Object.keys(LEMA) as ParteNota['clave'][]).map(k => ({ k, v: suma(p, k), saca: suma(p, k) - Math.max(0, ...l.filter(x => x !== p).map(x => suma(x, k))) })).filter(x => x.v >= 1).sort((a, b) => b.v - a.v);
  const primero = !l.some(x => x !== p && x.tier && x.tier.puesto < (p.tier?.puesto ?? 99)); // la nota de la tier baja al ver al rival: aquí cuenta el puesto
  const gana = mio.filter(x => l.length > 1 && (x.k === 'tier' ? primero : x.saca >= .5)).slice(0, 2);
  if (gana.length) return `De los tuyos, es ${gana.map(x => LEMA[x.k]![0]).join(' y ')}.`;
  if (mio.length > 1) return `Suma por varios lados. Sobre todo, ${LEMA[mio[0].k]![1]} y ${LEMA[mio[1].k]![1]}.`;
  return mio.length ? `A su favor, ${LEMA[mio[0].k]![1]}.` : l[0] === p ? 'Con lo que se ve no destaca ninguno: es el que menos pierde.' : 'Aquí no destaca en nada.';
}

/** Qué le falta a tu equipo y qué trae el suyo, en dos palabras. Con menos de dos campeones no se dice nada */
export function lectura(d: Draft, fichas: Record<number, Ficha>): { falta: string[]; suyo: string[] } {
  const F = fichas, mios = [...new Set([...d.aliados, d.mio])].filter(c => F[c]), rivales = d.rivales.map(r => r.campeon).filter(c => F[c]), falta: string[] = [], suyo: string[] = [];
  if (mios.length >= 2) {
    if (!mios.some(c => F[c].roles[0] === 'tank' || F[c].aguante >= 3)) falta.push('alguien que aguante');
    if (!mios.some(c => F[c].cc >= 2)) falta.push('control');
    const pegan = mios.filter(c => F[c].roles[0] !== 'support');
    for (const [t, no] of [['fisico', 'daño mágico'], ['magico', 'daño físico']]) if (pegan.length >= 2 && pegan.every(c => F[c].dano === t)) falta.push(no);
  }
  if (rivales.length >= 2) {
    const n = necesidades({ mio: 0, rol: d.rol ?? 'TOP', rival: 0, rivales, aliados: [], fichas: F, objetos: {}, partidas: [], nombre: String });
    for (const [k, texto] of [['cc', 'mucho control'], ['explosion', 'quien te reviente'], ['tanques', 'mucho aguante'], ['curas', 'muchas curas']] as const) if (n[k].cuanto >= .5) suyo.push(texto);
    if (rivales.length >= 3) for (const [k, texto] of [['magico', 'casi todo daño mágico'], ['fisico', 'casi todo daño físico']] as const) if (n[k].cuanto >= .8) suyo.push(texto);
  }
  return { falta, suyo };
}

/** En qué situación eliges */
export function situacion(m: Pick2): string {
  const t = m.draft.turno, visto = seguridad(m);
  if (!t) return '';
  const antes = t.antes ? ` Antes de ti ${t.antes === 1 ? 'elige 1 rival' : `eligen ${t.antes} rivales`} más.` : '';
  if (visto >= .6) return `Puedes counterpickear: tu rival ya se ve.${antes}`;
  if (!t.despues) return t.antes ? `Eliges después de todo su equipo: espera a ver a tu rival.` : 'Ya se ve todo su equipo.';
  return `Vas a ciegas: ${t.despues === 1 ? '1 rival elige' : `${t.despues} rivales eligen`} después de ti y te pueden counterpickear. Si alguien te cambia el turno por uno más tarde, mejor.${antes}`;
}
