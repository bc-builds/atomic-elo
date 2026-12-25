import type { Jugada, Logro, MiRol, Objetivo, Partida } from './tipos';

// El entrenador: elige el fallo que más te cuesta, lo convierte en objetivo y no lo cambia hasta que te sale en casi todas

export type Fallo = Exclude<Jugada['clave'], 'convertir' | 'seguro'>;
export const DE = 5;            // el objetivo se mira en tus últimas cinco
const MINIMO = 5, MIRA = 20, LARGA = 15 * 60; // las que acaban antes del 15 no cuentan: salen limpias sin mérito

/** «control» rebaja lo que depende menos de ti; «cuenta» es lo que hace que una partida no valga */
export const FALLOS: Record<Fallo, { nombre: string; regla: string; cuenta: string; control: number }> = {
  gank: { nombre: 'Que no te pille su jungla', regla: 'Si no ves a su jungla y tu oleada pasa del centro, vuelve a tu lado o pon visión en el río antes de seguir.', cuenta: 'mueres en línea con su jungla de por medio', control: 1 },
  duelo: { nombre: 'Elegir mejor el 1 contra 1', regla: 'Antes de entrar mira tres cosas: su nivel, su último objeto y si ha gastado lo importante. Si una falla, no entres.', cuenta: 'te matan 1 contra 1', control: 1 },
  pillado: { nombre: 'Que no te pillen solo', regla: 'Cada vez que vayas a pasar el río cuenta los rivales que ves. Si faltan tres, no pases.', cuenta: 'te matan entre varios sin que haya pelea', control: 1 },
  seguidas: { nombre: 'No morir dos veces seguidas', regla: 'Al reaparecer, lo primero es una oleada segura. Nada de buscar la revancha en los dos minutos siguientes.', cuenta: 'mueres menos de dos minutos y medio después de la anterior', control: 1 },
  torre: { nombre: 'No regalar muertes a torres', regla: 'Decide cuántos golpes de torre aguantas antes de entrar y sal cuando lleves uno menos.', cuenta: 'mueres sin que te mate un campeón', control: 1 },
  pelea: { nombre: 'Elegir y entrar mejor en las peleas', regla: 'Antes de cada pelea busca su control más peligroso. Hasta que no lo gasten, tú no entras.', cuenta: 'mueres en una pelea que perdéis o empatáis', control: .7 },
  oro: { nombre: 'No perder oro sin pelear', regla: 'No vuelvas a base con la oleada a medias: empújala entera en su torre y entonces vete.', cuenta: 'tu rival te saca 500 de oro en tres minutos sin matarte', control: .8 },
  farmeo: { nombre: 'No dejar de coger minions', regla: 'Cuando acabe la línea, si no hay pelea ni objetivo claro, ve a por la oleada más cercana.', cuenta: 'pasas cuatro minutos casi sin minions y sin sacar nada a cambio', control: 1 },
  parado: { nombre: 'Gastar el oro antes', regla: 'Con 1.300 de oro encima, empuja la oleada que tengas y vuelve a base.', cuenta: 'juegas tres minutos con más de 1.900 de oro', control: 1 },
};
const CLAVES = Object.keys(FALLOS) as Fallo[];
export const esFallo = (k: unknown): k is Fallo => CLAVES.includes(k as Fallo);

/** Las que sirven para medir, de la más vieja a la última */
export const medibles = (l: Partida[], rol: MiRol) => l.filter(p => p.rol === rol && p.repaso?.hay && p.dur >= LARGA).sort((a, b) => a.fecha - b.fecha);
export const veces = (p: Partida, k: Fallo) => p.repaso?.total?.[k]?.n ?? p.repaso?.mal.filter(j => j.clave === k).length ?? 0;
const peso = (p: Partida, k: Fallo) => p.repaso?.total?.[k]?.peso ?? p.repaso?.mal.filter(j => j.clave === k).reduce((s, j) => s + j.peso, 0) ?? 0;

/** Cuánto pesa en ganar, de 0,7 a 1,8, con tus últimas cien. Con pocas de un lado no dice nada */
export function influye(l: Partida[], k: Fallo): number {
  const si = l.filter(p => veces(p, k)), no = l.filter(p => !veces(p, k)), n = Math.min(si.length, no.length), wr = (x: Partida[]) => x.filter(p => p.gana).length / x.length;
  return n < 8 ? 1 : Math.min(1.8, Math.max(.7, 1 + 2 * (wr(no) - wr(si)) * n / (n + 10)));
}
/** De lo que más te cuesta a lo que menos, contando también lo que te hace perder. Fuera lo que casi nunca te pasa */
export function candidatos(partidas: Partida[], rol: MiRol) {
  const todas = medibles(partidas, rol).slice(-100), l = todas.slice(-MIRA);
  if (l.length < MINIMO) return [];
  return CLAVES.map(clave => ({ clave, falla: l.filter(p => veces(p, clave)).length, de: l.length, coste: l.reduce((s, p) => s + peso(p, clave), 0) / l.length * FALLOS[clave].control * influye(todas, clave) }))
    .filter(x => x.falla / x.de > .2).sort((a, b) => b.coste - a.coste);
}
/** Empieza a contar desde la última jugada. Si te pasa casi siempre, para empezar pide menos */
export function crear(partidas: Partida[], rol: MiRol, clave: Fallo): Objetivo {
  const l = medibles(partidas, rol), antes = l.slice(-10), falla = antes.filter(p => veces(p, clave)).length;
  return { clave, desde: l.at(-1)?.fecha ?? 0, meta: falla / (antes.length || 1) >= .7 ? 3 : 4, antes: { falla, de: antes.length } };
}
export function progreso(o: Objetivo, partidas: Partida[], rol: MiRol) {
  const l = medibles(partidas, rol).filter(p => p.fecha > o.desde), bien = l.map(p => !veces(p, o.clave as Fallo));
  const limpias = (hasta: number) => bien.slice(Math.max(0, hasta - DE), hasta).filter(Boolean).length;
  let logrado: Partida | null = null;
  for (let n = DE; n <= l.length && !logrado; n++) if (limpias(n) >= o.meta) logrado = l[n - 1];
  return { jugadas: l.length, limpias: limpias(l.length), falla: bien.filter(x => !x).length, ultimas: l.slice(-DE).map((p, i, u) => ({ id: p.id, bien: bien[l.length - u.length + i] })), logrado };
}
/** Pone objetivo si no hay y pasa al siguiente si ya lo tienes, también si has jugado con la app cerrada */
export function revisar(actual: Objetivo | undefined, partidas: Partida[], rol: MiRol): { objetivo: Objetivo | undefined; logros: Logro[] } {
  const logros: Logro[] = [], elegir = (l: Partida[], menos?: string) => { const c = candidatos(l, rol).find(x => x.clave !== menos); return c && crear(l, rol, c.clave); };
  let o = actual ?? elegir(partidas);
  for (let i = 0; o && i < 20; i++) {
    const x: ReturnType<typeof progreso> = progreso(o, partidas, rol);
    if (!x.logrado) break;
    const hasta = partidas.filter(p => p.fecha <= x.logrado!.fecha);
    logros.push({ rol, clave: o.clave, fecha: x.logrado.fecha, antes: o.antes, meta: o.meta });
    o = elegir(hasta, o.clave); // no repite el que acabas de sacar
  }
  return { objetivo: o, logros };
}
/** Ganadas cuando te pasa y cuando no, si hay bastantes de las dos */
export function ganadas(partidas: Partida[], rol: MiRol, clave: Fallo) {
  const l = medibles(partidas, rol).slice(-40), si = l.filter(p => veces(p, clave)), no = l.filter(p => !veces(p, clave)), wr = (x: Partida[]) => x.filter(p => p.gana).length / x.length * 100;
  return si.length >= 5 && no.length >= 5 ? { si: wr(si), no: wr(no) } : null;
}
