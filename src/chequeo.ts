import type { Apunte, Partida, Prueba, Rol, Video } from './tipos';
import { reloj } from './texto';

// Qué ha funcionado de la app en cada partida. Se apunta mientras pasa y se compara con lo que da luego el juego.
// Lo que no se puede comprobar se dice; nunca cuenta como bueno

export const GUARDA = 40; // partidas
const ROL: Record<Rol, string> = { TOP: 'top', JUNGLE: 'jungla', MIDDLE: 'mid', BOTTOM: 'ADC', UTILITY: 'support' };

export function chequear(x: { a: Apunte; p?: Partida; video?: Video; nombre: (c: number) => string; /** el vídeo o el historial aún pueden llegar */ pronto?: boolean }): Prueba[] {
  const { a, p, nombre: n } = x, r: Prueba[] = [], pon = (que: string, estado: Prueba['estado'], texto: string) => { r.push({ que, estado, texto }); };
  const on = a.puesto, dur = p?.dur ?? a.fin ?? a.visto ?? 0;
  const enPartida = (que: string) => pon(que, a.visto == null ? 'mal' : 'no', a.visto == null ? 'El juego no ha dado nada durante la partida.' : '');

  // el draft contra los diez de verdad
  if (!a.draft) pon('Draft', a.tarde ? 'no' : 'mal', a.tarde ? 'La app se abrió con la partida empezada.' : 'No se ha visto la selección de campeón.');
  else {
    if (a.draft.maestrias != null) pon('Maestría', a.draft.maestrias ? 'bien' : 'mal', a.draft.maestrias ? `Leída de ${a.draft.maestrias} campeones.` : 'El cliente no la ha dado.');
    const mio = p?.campeon ?? a.vivo?.mio, rol = p?.rol ?? (a.vivo?.real ? a.vivo.rol : null), roles = p?.roles ? new Map(p.roles) : null, quienes = new Map(a.vivo?.rivales.filter(y => y[2]).map(y => [y[0], y[1]] as [number, Rol]));
    const de = (c: number) => roles?.get(c) ?? quienes.get(c), van = a.draft.rivales.filter(y => de(y[0])), bien = van.filter(y => de(y[0]) === y[1]).length;
    if (!mio) pon('Tu campeón', 'no', 'No se ha podido comparar con la partida.');
    else pon('Tu campeón', mio === a.draft.mio ? 'bien' : 'mal', mio === a.draft.mio ? `${n(mio)}${rol && a.draft.rol ? rol === a.draft.rol ? `, de ${ROL[rol]}` : `. Pero creía que ibas de ${ROL[a.draft.rol]} e ibas de ${ROL[rol]}` : ''}.` : `Creía que era ${a.draft.mio ? n(a.draft.mio) : 'ninguno'} y era ${n(mio)}.`);
    if (mio === a.draft.mio && rol && a.draft.rol && rol !== a.draft.rol) r.at(-1)!.estado = 'mal';
    const rival = p?.rival || (a.vivo?.real ? a.vivo.rival : 0);
    if (!rival) pon('Rival de línea', 'no', 'El juego no dice las posiciones, así que no se puede comparar. Pasa en personalizadas.');
    else if (!a.draft.rivales.length) pon('Rival de línea', 'no', 'En esta cola no se ven los rivales en la selección.');
    else pon('Rival de línea', a.draft.rival === rival ? 'bien' : 'mal', a.draft.rival === rival ? `${n(rival)}, desde la selección.` : `Creía que era ${a.draft.rival ? n(a.draft.rival) : 'ninguno'} y era ${n(rival)}.`);
    if (van.length) pon('Roles rivales', bien >= van.length - 1 ? 'bien' : 'mal', `${bien} de ${van.length} bien.`);
    if (rol === 'BOTTOM' && a.vivo?.real) {
      const l = p?.builds?.filter(b => b[1] === 'UTILITY') ?? [], socio = l.find(b => b[2] === p!.gana)?.[0] ?? a.vivo.socio, sop = l.find(b => b[2] !== p!.gana)?.[0] ?? a.vivo.sop;
      const mal = [a.draft.socio !== socio && socio ? `el tuyo era ${n(socio)}` : '', a.draft.sop !== sop && sop && a.draft.rivales.length ? `el suyo era ${n(sop)}` : ''].filter(Boolean);
      if (socio || sop) pon('Supports', mal.length ? 'mal' : 'bien', mal.length ? `No acertó: ${mal.join(' y ')}.` : `${[socio, sop].filter(Boolean).map(n).join(' y ')}.`);
    }
  }
  if (a.vivo) pon('Build y planes', a.vivo.build && a.vivo.plan ? 'bien' : 'mal', a.vivo.build ? a.vivo.plan ? 'Hechos con los campeones de la partida.' : 'La build sí. El plan de línea, no.' : 'No se ha podido hacer la build.');

  // runas y hechizos: lo que se puso contra lo que llevabas
  if (!on.runas && !a.runas) pon('Runas', 'no', 'No las importaste, y lo de ponerlas solas está quitado.');
  else if (!a.runas) pon('Runas', a.tarde ? 'no' : 'mal', a.tarde ? 'La app se abrió con la partida empezada.' : 'Tenían que ponerse solas al bloquear y no lo hicieron.');
  else if (!a.runas.ok) pon('Runas', 'mal', a.runas.texto);
  else if (a.runas.aMano) pon('Runas', 'no', 'Las cambiaste tú después.');
  else if (!a.llevas?.runas.length) pon('Runas', 'no', 'Puestas en el cliente. El juego no ha dicho cuáles llevabas.');
  else { const faltan = a.runas.ids.filter(i => !a.llevas!.runas.includes(i)).length; pon('Runas', faltan ? 'mal' : 'bien', faltan ? `Puestas en el cliente, pero entraste con ${faltan} ${faltan === 1 ? 'distinta' : 'distintas'}.` : 'Entraste con las que puso la app.'); }
  if (a.runas?.hechizos?.length) {
    const l = a.llevas?.hechizos ?? [], ok = a.runas.hechizos.every(h => l.includes(h));
    pon('Hechizos', !l.length ? 'no' : ok ? 'bien' : a.runas.hechizosAMano ? 'no' : 'mal', !l.length ? 'El juego no ha dicho cuáles llevabas.' : ok ? `${a.runas.hechizos.join(' y ')}.` : a.runas.hechizosAMano ? 'Los cambiaste tú.' : `Puso ${a.runas.hechizos.join(' y ')} y entraste con ${l.join(' y ')}.`);
  }
  if (on.tienda) pon('Build en la tienda', a.tienda ? /^Metida/.test(a.tienda) ? 'bien' : 'mal' : a.tarde ? 'no' : 'mal', a.tienda || (a.tarde ? 'La app se abrió con la partida empezada.' : 'No se ha metido.'));

  // lo que se pone encima del juego. Que la ventana esté puesta no quiere decir que el juego la deje ver
  if (!on.carga) pon('Tarjeta de carga', 'no', 'Quitada en Ajustes.');
  else if (a.tarde) pon('Tarjeta de carga', 'no', 'La app se abrió con la partida empezada.');
  else if (!a.carga) pon('Tarjeta de carga', 'mal', 'No ha salido.');
  else if (a.carga.vacia) pon('Tarjeta de carga', 'no', 'No tenía nada que decirte, así que no ha salido.');
  else pon('Tarjeta de carga', a.carga.vista ? 'bien' : 'mal', a.carga.vista ? `Puesta ${Math.round(a.carga.seg)} s.` : 'Estaba lista, pero la ventana no ha llegado a salir.');
  if (a.jugadores) { const { leidos, ocultos, mal } = a.jugadores; pon('Los diez jugadores', mal > leidos ? 'mal' : 'bien', `Leídos ${leidos}${ocultos ? `, ${ocultos} con el perfil oculto` : ''}${mal ? `, ${mal} no se han podido leer` : ''}.`); }
  if (a.rival) pon('Ficha del rival', a.rival === 'bien' ? 'bien' : a.rival === 'oculto' ? 'no' : 'mal', a.rival === 'bien' ? 'Leída del cliente.' : a.rival === 'oculto' ? 'Tiene el perfil oculto, así que no se mira.' : a.rival);
  const encima = (que: string, activo: boolean, c: Apunte['general'], extra = '') => {
    if (!activo) pon(que, 'no', 'Quitado en Ajustes.');
    else if (a.visto == null) enPartida(que);
    else if (!c?.toca) pon(que, 'mal', 'No ha tenido nada que enseñar en toda la partida.');
    else { const v = c.vista / c.toca; pon(que, c.oculto > c.toca / 2 ? 'no' : v >= .8 ? 'bien' : 'mal', c.oculto > c.toca / 2 ? 'Lo escondiste tú.' : `Puesto el ${Math.round(v * 100)}% del rato${extra}.`); }
  };
  encima('Overlay', on.overlay, a.general, a.recuerda ? ', con el aviso del minuto 14' : '');
  if (on.overlay && a.visto != null && a.visto > 890 && a.tocaba14 && !a.recuerda) pon('Aviso del minuto 14', 'mal', 'No ha salido.');
  encima('Overlay de objetos', on.compras, a.objetos);

  // minions: los que contó contra los de verdad
  if (on.overlay) {
    const c = a.cs, leidos = c && c.muestras ? c.leidos / c.muestras : 0, como = !on.leerCs ? 'Sin leer la pantalla' : `Leídos de la pantalla el ${Math.round(leidos * 100)}% del rato`;
    if (!c || !c.muestras) enPartida('Minions');
    else if (p) { const d = c.n - p.cs, cerca = Math.abs(d) <= Math.max(3, Math.ceil((p.dur - c.t) / 60 * 9)); pon('Minions', cerca && (!on.leerCs || leidos >= .5) ? 'bien' : 'mal', `Contó ${c.n} y eran ${p.cs}. ${como}.`); }
    else pon('Minions', !on.leerCs ? 'no' : leidos >= .5 ? 'bien' : 'mal', `Acabó en ${c.n}. ${como}.`);
  }
  // vídeo
  const seg = x.video?.clips.reduce((s, c) => s + c.dur, 0) ?? 0;
  if (!on.grabar) pon('Vídeo', 'no', 'No tienes puesto grabar.');
  else if (seg) pon('Vídeo', !dur || seg >= dur * .85 || a.tarde ? 'bien' : 'mal', `${reloj(seg)}${dur ? ` de ${reloj(dur)}` : ''}.${a.video ? ` ${a.video}` : ''}`);
  else pon('Vídeo', x.pronto ? 'no' : 'mal', a.video || (x.pronto ? 'Se está guardando.' : 'No hay vídeo de esta partida, y no se ha avisado de ningún fallo. Si lo borraste tú, no cuentes esto.'));
  // el repaso
  if (p) pon('Repaso', p.repaso?.hay ? 'bien' : 'mal', p.repaso?.hay ? 'Hecho, con la línea de tiempo.' : 'El cliente no ha dado la línea de tiempo.');
  else pon('Repaso', 'no', a.historial ? x.pronto ? 'La partida aún no está en el historial.' : 'La partida no ha llegado al historial.' : 'Las personalizadas y las prácticas no se repasan.');
  if (!p && a.historial && !x.pronto) r.at(-1)!.estado = 'mal';
  return r;
}
export const resumen = (l: Prueba[]) => { const m = l.filter(x => x.estado === 'mal').length, b = l.filter(x => x.estado === 'bien').length; return m ? `${m} ${m === 1 ? 'cosa ha fallado' : 'cosas han fallado'} y ${b} ${b === 1 ? 'ha ido' : 'han ido'} bien.` : `Todo lo que se ha podido comprobar ha ido bien: ${b} de ${b}.`; };
/** Para pegarlo en un chat */
export const enTexto = (l: Prueba[], cab: string) => [`${cab}`, resumen(l), '', ...l.map(x => `[${x.estado === 'bien' ? 'bien' : x.estado === 'mal' ? 'FALLO' : '-'}] ${x.que}: ${x.texto}`)].join('\n');
