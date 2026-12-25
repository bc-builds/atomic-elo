import { FALLOS, type Fallo } from './objetivo';
import type { Aviso, Diario, FichaRival, Jugador, Leccion, Marca, Objetivo, Partida, Plan } from './tipos';

// La tarjeta de la pantalla de carga: tres cosas y a jugar

const corta = (t: string, max: number) => { const x = t.replace(/\s+/g, ' ').trim(); return x.length <= max ? x : x.slice(0, max - 1).replace(/\s+\S*$/, '') + '…'; };
export interface Mesa {
  /** lo que se sabe de quien tienes delante */ ficha?: FichaRival | null;
  jugadores?: Jugador[];
  mio: number; rival: number; partidas: Partida[]; objetivo?: Objetivo; plan: Plan | null; lecciones: Leccion[]; ojo: string;
  notas: Record<string, string>; diario: Record<string, Diario>; marcas: Record<string, Marca[]>; nombre: (c: number) => string;
}
/** De quién es ese campeón, en una línea */
export const enCorto = (j: Jugador): string => j.yo ? 'tú' : j.oculto ? 'perfil oculto' : [j.rango, j.notas[0]?.replace(' seguidas', '') ?? (j.n ? `${j.con} de ${j.n}` : ''), j.gana == null ? '' : `${j.gana}%`].filter(Boolean).join(', ') || 'sin datos';
/** El tuyo a la izquierda y el suyo a la derecha */
function enFilas(l: Jugador[], nombre: (c: number) => string) {
  const celda = (j?: Jugador) => j ? { nombre: nombre(j.campeon), texto: enCorto(j), ...(j.yo ? { yo: true } : {}) } : { nombre: '', texto: '' }, a = l.filter(j => j.mio), b = l.filter(j => !j.mio);
  return Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [celda(a[i]), celda(b[i])]);
}
/** «partidas» son las tuyas de ese rol */
export function avisar(x: Mesa): Aviso {
  const o = x.objetivo && FALLOS[x.objetivo.clave as Fallo], plan = x.plan?.mio === x.mio && x.plan.rival === x.rival ? x.plan : null, b = plan?.bot, s = b?.ojo ?? plan?.espera, quien = b ? x.nombre(b.ojo ? b.sop : x.rival) : '', mala = x.lecciones.find(l => l.que === 'mal'), cuidado = plan?.tramos.find(t => t.que === 'cuidado');
  // manda lo que te ha pasado a ti; si no hay nada, lo que hace el rival
  const peligro = !x.rival && !b ? '' : mala ? [mala.texto, mala.consejo].filter(Boolean).join(' ') : x.ojo ? `${x.ojo}.` : s ? `${s.tecla === 'P' ? `Vigila ${quien ? `la pasiva de ${quien}` : 'su pasiva'}` : `Espera a ${quien ? `la ${s.tecla} de ${quien}` : `su ${s.tecla}`}`}${s.nombre ? ` (${s.nombre})` : ''}. ${s.texto}` : cuidado ? `${cuidado.cuando}: juega seguro.` : '';
  const contra = x.rival ? x.partidas.filter(p => p.rival === x.rival).sort((a, b) => b.fecha - a.fecha) : [], ult = contra[0];
  const suyo = (p: Partida) => [x.diario[p.id]?.nota ?? '', ...(x.marcas[p.id] ?? []).map(m => m.texto || m.tema)].map(t => t.trim()).filter(Boolean).join('. ');
  const nota = x.notas[`${x.mio}:${x.rival}`]?.trim() || contra.map(suyo).find(Boolean) || '';
  return { titulo: x.rival ? `${x.nombre(x.mio)}${b?.socio ? ` y ${x.nombre(b.socio)}` : ''} contra ${x.nombre(x.rival)}${b?.sop ? ` y ${x.nombre(b.sop)}` : ''}` : x.nombre(x.mio), objetivo: o ? { nombre: o.nombre, regla: o.regla } : null, peligro: corta(peligro, b ? 150 : 180), nota: corta(nota, b ? 100 : 160), ...(b?.socio && (b.consejo || b.con) ? { con: corta(`Con ${x.nombre(b.socio)}: ${b.consejo || b.con}`, 130) } : {}),
    ...(x.ficha && x.ficha.campeon === x.rival && (x.ficha.rango || x.ficha.frases.length) ? { rival: { rango: x.ficha.rango, texto: corta(x.ficha.frases.join(' '), 150) } } : {}),
    ...(x.jugadores?.length ? { todos: enFilas(x.jugadores, x.nombre) } : {}),
    ultima: ult ? `La última vez ${ult.gana ? 'ganaste' : 'perdiste'}${ult.campeon === x.mio ? '' : ` con ${x.nombre(ult.campeon)}`}: ${ult.k}/${ult.d}/${ult.a}` : '' };
}
