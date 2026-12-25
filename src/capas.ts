import type { Ajustes } from './tipos';

// Los tres overlays y lo que se puede quitar de cada uno. «alto» son los puntos que ocupa la pieza: al quitarla, la ventana encoge
export type NombreCapa = 'general' | 'objetos' | 'carga';
export const CAPAS: Record<NombreCapa, { nombre: string; que: string; ajuste: 'overlay' | 'compras' | 'carga'; pos: 'overlayPos' | 'comprasPos' | 'avisoPos'; ancho: number; alto: number; /** lo que crece al colocarlo, para el botón de quitar */ mueve: number; partes: [clave: string, nombre: string, alto: number][] }> = {
  general: { nombre: 'Overlay de partida', que: 'Tu CS, el oro, la visión, tu rival y los objetivos.', ajuste: 'overlay', pos: 'overlayPos', ancho: 272, alto: 256, mueve: 30,
    partes: [['cs', 'CS por minuto y diferencia', 45], ['sube', 'Qué habilidad subir', 20], ['oro', 'Oro sin gastar', 20], ['vision', 'Visión', 20], ['rival', 'Nivel y CS de tu rival', 20], ['ventaja', 'Ventaja en objetos', 20], ['objetivos', 'Dragón, larvas, heraldo y barón', 60], ['pie', 'Recordatorios y ayuda de Tab', 18]] },
  objetos: { nombre: 'Overlay de objetos', que: 'Lo que puedes comprar ya con tu oro.', ajuste: 'compras', pos: 'comprasPos', ancho: 272, alto: 346, mueve: 30,
    partes: [['meta', 'El objeto que toca, su barra y otras opciones', 92], ['luego', 'Lo que te falta después', 118], ['consejo', 'Cambios que pide la partida', 0]] },
  carga: { nombre: 'Tarjeta de la pantalla de carga', que: 'Contra quién juegas y lo que tienes que recordar.', ajuste: 'carga', pos: 'avisoPos', ancho: 440, alto: 752, mueve: 0,
    partes: [['rival', 'Quién es tu rival de línea', 77], ['objetivo', 'Tu objetivo', 77], ['peligro', 'El peligro del cruce', 77], ['con', 'Cómo jugar con tu support', 77], ['nota', 'Lo que apuntaste', 77], ['todos', 'Los diez jugadores', 205]] },
};
export const NOMBRES = Object.keys(CAPAS) as NombreCapa[];
export const TAMANOS: [number, string][] = [[80, 'Pequeño'], [100, 'Normal'], [120, 'Grande'], [140, 'Muy grande']];
type A = Pick<Ajustes, 'overlay' | 'compras' | 'carga' | 'fuera' | 'tamanos'>;

export const fueraDe = (a: A, c: NombreCapa) => CAPAS[c].partes.map(p => p[0]).filter(p => a.fuera.includes(`${c}.${p}`));
/** Si sale: puesto y con algo dentro. El de partida se queda vacío si le quitas todo; los otros siempre dicen algo */
export const sale = (a: A, c: NombreCapa) => a[CAPAS[c].ajuste] && !(c === 'general' && fueraDe(a, c).length === CAPAS[c].partes.length);
/** «con» es que hay un consejo: ocupa el sitio de lo que falta después o, si lo has quitado, el suyo */
export function medida(a: A, c: NombreCapa, moviendo: boolean, con = false) {
  const x = CAPAS[c], f = fueraDe(a, c), z = (a.tamanos[c] ?? 100) / 100;
  // sin ninguna fila se va también la raya que las separa
  const filas = c === 'general' && ['sube', 'oro', 'vision', 'rival', 'ventaja', 'objetivos'].every(p => f.includes(p)) ? 12 : 0;
  const alto = x.alto - filas - x.partes.reduce((n, p) => n + (f.includes(p[0]) ? p[2] : 0), 0) + (moviendo ? x.mueve : 0) + (con && f.includes('luego') && !f.includes('consejo') ? 118 : 0);
  return { width: Math.round(x.ancho * z), height: Math.round(alto * z) };
}
/** De los campos del formulario a los ajustes. Una casilla sin marcar no llega */
export function deFormulario(x: Record<string, unknown>): A {
  const talla = (v: unknown) => { const n = Number(v); if (!TAMANOS.some(t => t[0] === n)) throw Error('Tamaño no válido.'); return n; };
  return { overlay: !!x.overlay, compras: !!x.compras, carga: !!x.carga, fuera: NOMBRES.flatMap(c => CAPAS[c].partes.filter(p => !x[`${c}.${p[0]}`]).map(p => `${c}.${p[0]}`)),
    tamanos: { general: talla(x['tamano.general']), objetos: talla(x['tamano.objetos']), carga: talla(x['tamano.carga']) } };
}
