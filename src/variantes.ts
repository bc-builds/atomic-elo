import { A_DISTANCIA, EFECTOS, type Clase, type Entrada, type Necesidad } from './build';
import type { Modo, Partida, Rol } from './tipos';

// Las builds que de verdad se hacen con cada campeón, cada una con sus runas, y cuál va mejor en esta partida.
// Objetos, orden y uso: MetaBot (Esmeralda+) y RiftMind, clasificatorias del parche 26.24, 27 y 28 de diciembre de 2026.
// Cuándo conviene cada una está puesto a mano, por lo que hacen sus objetos. Las runas propias de una build, también: nadie publica runas por objetos.
// Salen de cruzar qué páginas y qué primeros objetos se juegan las mismas veces, unas cuantas partidas de pros y lo que hace cada runa

/** Además de lo que ya mira la build: si son blandos, si pegan de lejos, si se te echan encima y si a tu equipo le falta daño mágico */
type Senal = Necesidad | 'blandos' | 'lejos' | 'encima' | 'faltaMagico';
export type PaginaRunas = [number, number[], number, number[], number[]];
export interface Variante {
  id: string; nombre: string; /** cuándo va mejor, en una frase */ para: string; base: number[]; cuando: Partial<Record<Senal, number>>;
  /** en qué % de sus partidas se completa ese core y cuánto ganan entonces */ uso?: number; gana?: number;
  /** los tres con los que se cuenta, si no son los primeros de la base */ trio?: number[];
  clase?: Clase; botas?: number; extra?: [number, number][]; runas?: PaginaRunas;
}
const PRECISION = 8000, INSPIRACION = 8300, VALOR = 8400, BRUJERIA = 8200, DOMINACION = 8100, AD = 5008, VEL = 5005, VIDA = 5011, VIDA_NIVEL = 5001;

/** La página de cada uno si su build no pide otra. Arriba, las más usadas del 26.24 (Mobalytics y OP.GG); donde otra runa de la misma fila la lleva al menos uno de cada cuatro
 *  y gana dos puntos más, va esa (MetaBot, 27 de diciembre) */
export const PAGINAS: Record<number, PaginaRunas> = {
  39: [PRECISION, [8010, 9111, 9104, 8299], INSPIRACION, [8313, 8316], [VEL, AD, VIDA]],
  164: [VALOR, [8437, 8401, 8444, 8451], INSPIRACION, [8304, 8345], [AD, AD, VIDA]],
  777: [PRECISION, [8008, 9101, 9104, 8299], VALOR, [8444, 8451], [VEL, AD, VIDA]],
  10: [PRECISION, [8005, 9101, 9104, 8299], BRUJERIA, [8234, 8236], [VEL, AD, VIDA]],
  36: [VALOR, [8437, 8446, 8444, 8451], INSPIRACION, [8304, 8345], [AD, VIDA_NIVEL, VIDA_NIVEL]],
  82: [PRECISION, [8010, 9111, 9105, 8299], VALOR, [8473, 8453], [AD, AD, VIDA]],
};
/** Abajo, de las dos páginas enteras más jugadas, la que más gana (MetaBot, Esmeralda+, 28 de diciembre) */
export const PAGINAS_BOT: Record<number, PaginaRunas> = {
  67: [PRECISION, [8008, 9111, 9104, 8014], VALOR, [8429, 8451], [VEL, AD, VIDA]],
  145: [PRECISION, [8008, 9111, 9103, 8017], INSPIRACION, [8321, 8347], [VEL, AD, VIDA]],
  222: [PRECISION, [8008, 8009, 9103, 8017], INSPIRACION, [8321, 8347], [VEL, AD, VIDA]],
  81: [PRECISION, [8008, 8009, 9103, 8017], INSPIRACION, [8321, 8316], [VEL, AD, VIDA]],
  804: [PRECISION, [8008, 9111, 9103, 8017], INSPIRACION, [8321, 8347], [VEL, AD, VIDA]],
  157: [PRECISION, [8008, 9111, 9104, 8299], VALOR, [8444, 8451], [VEL, AD, VIDA]],
  42: [PRECISION, [8010, 8009, 9103, 8017], INSPIRACION, [8321, 8347], [AD, AD, VIDA]],
  523: [PRECISION, [8005, 9111, 9103, 8017], INSPIRACION, [8321, 8347], [VEL, AD, VIDA]],
  202: [PRECISION, [8021, 8009, 9103, 8017], INSPIRACION, [8321, 8316], [AD, AD, VIDA]],
  498: [PRECISION, [8008, 8009, 9103, 8017], INSPIRACION, [8321, 8347], [VEL, AD, VIDA_NIVEL]],
  110: [PRECISION, [8005, 9111, 9103, 8299], INSPIRACION, [8321, 8345], [VEL, AD, VIDA]],
  22: [PRECISION, [8008, 8009, 9103, 8017], INSPIRACION, [8321, 8410], [VEL, AD, VIDA]],
  15: [PRECISION, [8008, 8009, 9103, 8017], INSPIRACION, [8321, 8347], [VEL, AD, VIDA]],
  236: [PRECISION, [8005, 8009, 9103, 8017], INSPIRACION, [8321, 8347], [VEL, AD, VIDA]],
};
/** Para decirlas junto a cada build sin el cliente abierto: piedra clave y las dos de la segunda rama */
const NOMBRES: Record<number, string> = {
  8005: 'Ataque intensificado', 8008: 'Compás letal', 8021: 'Pies veloces', 8010: 'Conquistador', 8437: 'Garras del inmortal', 8229: 'Cometa arcano', 8992: 'Toque de muerte ígnea',
  8009: 'Claridad mental', 8017: 'Derribado', 8313: 'Tónico triple', 8316: 'Manitas', 8304: 'Calzado mágico', 8345: 'Entrega de galletas', 8321: 'Reembolso', 8347: 'Perspicacia cósmica', 8410: 'Velocidad de acercamiento',
  8401: 'Golpe de escudo', 8429: 'Condicionamiento', 8444: 'Fuerzas renovadas', 8473: 'Revestimiento de huesos', 8451: 'Sobrecrecimiento', 8453: 'Revitalizar', 8242: 'Inquebrantable',
  8210: 'Trascendencia', 8234: 'Celeridad', 8236: 'Se avecina tormenta', 8143: 'Impacto repentino', 8135: 'Cazador de tesoros',
};
export function runasDe(mio: number, rol: Rol, v: Variante): string {
  const p = v.runas ?? (rol === 'BOTTOM' ? PAGINAS_BOT : PAGINAS)[mio];
  return p ? `${NOMBRES[p[1][0]]}, con ${p[3].map(i => NOMBRES[i]).join(' y ')}` : '';
}

const ARRIBA: Record<number, Variante[]> = {
  39: [
    { id: 'torres', nombre: 'Rompetorres', para: 'Contra daño físico, para mandar en la lateral', base: [3153, 3181, 6333], uso: 23.9, gana: 55.7, cuando: { fisico: 1.2, ataques: .5 } },
    { id: 'magia', nombre: 'Contra magia', para: 'Contra magos y mucho control', base: [3153, 3181, 3091], uso: 21, gana: 55.6, cuando: { magico: 1.6, cc: .9 } },
    { id: 'pelea', nombre: 'De pelea', para: 'Si a tu equipo le falta alguien que aguante', base: [3153, 3091, 6333], uso: 19, gana: 53.5, cuando: { aguantar: 1.3, magico: .5, fisico: .3 }, runas: [PRECISION, [8010, 9111, 9104, 8299], VALOR, [8473, 8242], [VEL, AD, VIDA]] },
  ],
  164: [
    { id: 'lateral', nombre: 'De lateral', para: 'Contra daño físico y duelos largos', base: [3078, 3074, 6333], uso: 29.9, gana: 57.6, cuando: { fisico: 1.2, ataques: .4 } },
    { id: 'aguante', nombre: 'Entrar y salir viva', para: 'Contra asesinos y mucho control', base: [3078, 3074, 3053], uso: 12.2, gana: 59.2, cuando: { explosion: 1.6, cc: 1, aguantar: .8 }, runas: [VALOR, [8437, 8401, 8473, 8242], INSPIRACION, [8345, 8304], [AD, AD, VIDA]] },
    { id: 'habilidades', nombre: 'Pelea larga', para: 'Contra equipos que aguantan mucho', base: [3078, 3074, 3161], uso: 11.2, gana: 60.4, cuando: { tanques: 1.7 } },
  ],
  777: [
    { id: 'hoja', nombre: 'Crítico con la Hoja', para: 'La normal, y la mejor contra tanques', base: [3153, 6673, 3031], uso: 23, gana: 58.9, cuando: { tanques: 1.2 } },
    { id: 'aguante', nombre: 'Crítico y aguante', para: 'Contra daño físico que te revienta', base: [6673, 3031, 6333], uso: 11.9, gana: 60.3, cuando: { fisico: 1.2, explosion: 1.1 }, runas: [PRECISION, [8008, 9111, 9104, 8299], VALOR, [8401, 8473], [VEL, AD, VIDA]] },
    { id: 'primera', nombre: 'Primera línea', para: 'Si nadie de tu equipo aguanta', base: [3153, 6673, 6333], uso: 9.6, gana: 59, cuando: { aguantar: 1.5, tanques: .5, fisico: .6 }, runas: [PRECISION, [8008, 9111, 9104, 8299], VALOR, [8473, 8451], [VEL, AD, VIDA]] },
  ],
  10: [
    { id: 'normal', nombre: 'Golpes y habilidades', para: 'La normal: vale para casi todo', base: [3115, 2510, 3089], uso: 23.9, gana: 64.6, cuando: { tanques: .6, encima: .4 } },
    { id: 'explota', nombre: 'Reventar', para: 'Contra equipos blandos', base: [3115, 2510, 4645], uso: 17, gana: 63.1, cuando: { blandos: 1.4 } },
  ],
  36: [
    { id: 'dano', nombre: 'Pegar fuerte', para: 'Contra equipos blandos', base: [3083, 3084, 3748], uso: 19.4, gana: 62.8, cuando: { blandos: 1.2 } },
    { id: 'magia', nombre: 'Contra magia', para: 'Contra mucho daño mágico', base: [3083, 3084, 3065], uso: 21.8, gana: 60, cuando: { magico: 1.8 } },
    { id: 'espinas', nombre: 'Espinas', para: 'Contra los que viven del básico y se curan', base: [3083, 3084, 3075], uso: 13.3, gana: 55.5, cuando: { curas: .7, ataques: 1.4, fisico: .7 } },
  ],
  82: [
    { id: 'quemar', nombre: 'Quemar', para: 'Contra equipos que aguantan mucho', base: [3116, 4633, 6653], uso: 19.1, gana: 58.2, cuando: { tanques: 1.5 }, runas: [PRECISION, [8010, 9111, 9105, 8299], BRUJERIA, [8210, 8236], [AD, AD, VIDA]] },
    { id: 'espiritu', nombre: 'Contra magia', para: 'Contra mucho daño mágico', base: [3116, 4633, 3065], uso: 12.4, gana: 58.7, cuando: { magico: 1.9 } },
    { id: 'espinas', nombre: 'Espinas', para: 'Contra los que viven del básico y se curan', base: [3116, 4633, 3075], uso: 13.8, gana: 55.1, cuando: { curas: .6, ataques: 1.1, fisico: .6 } },
  ],
};
const ABAJO: Record<number, Variante[]> = {
  67: [
    { id: 'impacto', nombre: 'Al impacto', para: 'La normal, y la mejor contra tanques', base: [3153, 3124, 3302], uso: 23.5, gana: 56.9, cuando: { tanques: 1.2 } },
    { id: 'kraken', nombre: 'Al impacto con Kraken', para: 'Si aguantan poco: pega antes', base: [3153, 3124, 6672], uso: 10.4, gana: 56, cuando: { blandos: .7, encima: .4 } },
    { id: 'critico', nombre: 'Crítico', para: 'Contra equipos blandos que no te saltan', base: [3508, 3095, 3031], uso: 5.6, clase: 'critico', cuando: { blandos: 1.3, explosion: -.8, encima: -.4, tanques: -1 }, runas: [PRECISION, [8005, 9111, 9104, 8014], DOMINACION, [8143, 8135], [VEL, AD, VIDA]] },
  ],
  145: [
    { id: 'impacto', nombre: 'Al impacto', para: 'La normal, y la mejor contra tanques', base: [6672, 3124, 3302], uso: 39.7, gana: 52.6, cuando: { tanques: 1.2 } },
    { id: 'hibrida', nombre: 'Híbrida', para: 'Si a tu equipo le falta daño mágico', base: [6672, 3124, 3115], uso: 22.1, gana: 53.1, cuando: { faltaMagico: 1.5, lejos: .4 }, extra: [[3157, 5], [3089, 4.8]] },
    { id: 'zhonya', nombre: 'Entrar con Zhonya', para: 'Contra los que te saltan encima', base: [6672, 3124, 3157], uso: 24.3, gana: 53.2, cuando: { explosion: 1.6, fisico: .5 }, extra: [[3115, 5], [3089, 4.5]] },
  ],
  222: [
    { id: 'optica', nombre: 'Crítico con Óptica', para: 'La normal: pega de lejos', base: [2523, 3085, 3031], uso: 35.7, gana: 58.4, cuando: { blandos: .5 } },
    { id: 'tanques', nombre: 'Contra tanques', para: 'Con dos o más que aguantan', base: [2523, 3085, 3036], uso: 22.8, gana: 57.9, cuando: { tanques: 2 } },
  ],
  81: [
    { id: 'shojin', nombre: 'Habilidades', para: 'La normal: pelear de lejos muchas veces', base: [3078, 3004, 3161], uso: 27.6, cuando: { tanques: .4, lejos: .4 } },
    { id: 'hambre', nombre: 'Aguantar la pelea', para: 'Contra control y gente que se te echa encima', base: [3078, 3004, 2517], uso: 16.9, cuando: { cc: 1, encima: .9, explosion: .5 } },
    { id: 'perforar', nombre: 'Contra armadura', para: 'Con dos o más que aguantan', base: [3078, 3004, 6694], cuando: { tanques: 2.1 } },
  ],
  804: [
    { id: 'kraken', nombre: 'Kraken primero', para: 'La normal: fuerte antes', base: [6672, 3085, 3031], uso: 29.5, gana: 56.3, cuando: { encima: .5 } },
    { id: 'yuntal', nombre: 'Todo a crítico', para: 'Contra equipos blandos', base: [3032, 3085, 3031], uso: 21.1, gana: 58.8, cuando: { blandos: 1.1 } },
    { id: 'tanques', nombre: 'Contra tanques', para: 'Con dos o más que aguantan', base: [6672, 3085, 3036, 3031], trio: [3031, 3036, 3085], uso: 23.8, gana: 60.9, cuando: { tanques: 1.9 } },
  ],
  157: [
    { id: 'aguante', nombre: 'Crítico y aguante', para: 'La normal, y la mejor contra daño físico', base: [6673, 3031, 6333], uso: 25.8, gana: 55.9, cuando: { fisico: 1, explosion: .6 }, runas: [PRECISION, [8008, 9111, 9104, 8299], VALOR, [8401, 8473], [VEL, AD, VIDA]] },
    { id: 'hoja', nombre: 'Crítico con la Hoja', para: 'Con dos o más que aguantan', base: [3153, 6673, 3031], uso: 19.7, gana: 54.7, cuando: { tanques: 1.7 } },
  ],
  42: [
    { id: 'recaudadora', nombre: 'Crítico con Recaudadora', para: 'La normal, y la mejor contra blandos', base: [3508, 6676, 3031], uso: 37.8, gana: 54.3, cuando: { blandos: .9 } },
    { id: 'optica', nombre: 'Crítico con Óptica', para: 'Si se te echan encima: pega de más lejos', base: [3508, 2523, 3031], uso: 18.1, gana: 56.5, cuando: { encima: 1.2, explosion: .6 } },
    { id: 'tanques', nombre: 'Contra tanques', para: 'Con dos o más que aguantan', base: [3508, 3031, 3036], uso: 26.9, gana: 57.5, cuando: { tanques: 1.9 } },
  ],
  523: [
    { id: 'recaudadora', nombre: 'Crítico con Recaudadora', para: 'La normal, y la mejor contra blandos', base: [6676, 3031, 3036], uso: 27.3, gana: 59.4, cuando: { blandos: .8 } },
    { id: 'huracan', nombre: 'Pelea de equipo', para: 'Si van juntos y al cuerpo a cuerpo', base: [6676, 3031, 3085, 3036], trio: [3031, 3036, 3085], uso: 12.5, gana: 60.2, cuando: { encima: 1.4, tanques: .7 }, runas: [PRECISION, [8010, 9111, 9103, 8017], INSPIRACION, [8321, 8347], [VEL, AD, VIDA]] },
    { id: 'navaja', nombre: 'Moverse', para: 'Contra asesinos y gente que pega de lejos', base: [3095, 3031, 3036], uso: 12.5, gana: 60.1, cuando: { explosion: 1.2, lejos: .9 } },
  ],
  202: [
    { id: 'soberbia', nombre: 'Soberbia', para: 'Contra equipos blandos: cada muerte te hace pegar más', base: [6697, 3046, 3031], uso: 19.4, gana: 55.8, cuando: { blandos: 1.1 } },
    { id: 'canon', nombre: 'De lejos', para: 'Contra asesinos y mucho control', base: [6676, 3094, 3031], uso: 22.4, gana: 54.6, cuando: { explosion: 1.3, cc: .8, encima: .4 } },
    { id: 'tanques', nombre: 'Contra tanques', para: 'Con dos o más que aguantan', base: [6676, 3031, 3036], uso: 20.9, gana: 54.6, cuando: { tanques: 2 } },
    { id: 'fantasma', nombre: 'Quemar de lejos', para: 'Contra blandos y con alguien que aguante delante', base: [3142, 3095, 3094], uso: 3.2, gana: 54.9, cuando: { blandos: 1, lejos: .8, aguantar: -.6, encima: -.8, tanques: -1 }, runas: [BRUJERIA, [8992, 8226, 8234, 8236], PRECISION, [8009, 8017], [AD, AD, VIDA]] },
  ],
  498: [
    { id: 'navori', nombre: 'Crítico y plumas', para: 'La normal: vale para casi todo', base: [3032, 6675, 3031], uso: 43.7, gana: 57.5, cuando: { blandos: .5 } },
    { id: 'tanques', nombre: 'Pelea larga', para: 'Con dos o más que aguantan', base: [3032, 6675, 3036], uso: 26.9, gana: 58, cuando: { tanques: 2.1 }, runas: [PRECISION, [8010, 9111, 9103, 8017], INSPIRACION, [8321, 8347], [VEL, AD, VIDA]] },
  ],
  110: [
    { id: 'vida', nombre: 'Vida y crítico', para: 'La normal: aguantas si te saltan', base: [3032, 2501, 3085], uso: 21.4, gana: 55.4, cuando: { explosion: .9, encima: .6 } },
    { id: 'impacto', nombre: 'Al impacto', para: 'Contra equipos que aguantan mucho', base: [3087, 3124, 3302], uso: 27.2, gana: 53, clase: 'impacto', extra: [[3153, 5], [3091, 3.5], [6665, 3.5]], cuando: { tanques: 1.8 }, runas: [PRECISION, [8008, 9111, 9104, 8017], INSPIRACION, [8321, 8347], [VEL, AD, VIDA]] },
    { id: 'letal', nombre: 'Flechazos de lejos', para: 'Contra blandos y con alguien que aguante delante', base: [3142, 3004, 3814], uso: 3.2, clase: 'letal', botas: 3158, cuando: { blandos: 1.4, aguantar: -1, encima: -.5, tanques: -1 }, runas: [BRUJERIA, [8229, 8226, 8210, 8237], INSPIRACION, [8321, 8345], [AD, AD, VIDA]] },
  ],
  22: [
    { id: 'optica', nombre: 'Crítico con Óptica', para: 'La normal: pega de lejos y frena', base: [2523, 3046, 3031], uso: 27, gana: 56.7, cuando: { blandos: .5, lejos: .4 } },
    { id: 'tanques', nombre: 'Contra tanques', para: 'Con dos o más que aguantan', base: [2523, 3046, 3036, 3031], trio: [3031, 3036, 3046], uso: 12.3, gana: 58.1, cuando: { tanques: 2 } },
    { id: 'huracan', nombre: 'Frenar a todos', para: 'Si van juntos y al cuerpo a cuerpo', base: [2523, 3085, 3031], uso: 3.2, gana: 56.6, cuando: { encima: 1.4 } },
  ],
  15: [
    { id: 'yuntal', nombre: 'Crítico y rebotes', para: 'La normal: vale para casi todo', base: [3032, 6675, 3031], uso: 37.2, gana: 58.6, cuando: { blandos: .6, encima: .4 } },
    { id: 'tanques', nombre: 'Contra tanques', para: 'Con dos o más que aguantan', base: [3032, 6675, 3036, 3031], trio: [3031, 3036, 6675], uso: 21.9, gana: 61.1, cuando: { tanques: 2 } },
    { id: 'segador', nombre: 'Limpiar de lejos', para: 'Contra los que no te dejan acercarte: más Q y más W', base: [3508, 6675, 3031], uso: 9.1, gana: 54.8, cuando: { lejos: 1.3 } },
  ],
  236: [
    { id: 'navori', nombre: 'Crítico y saltos', para: 'La normal: la E casi no se acaba', base: [3508, 6675, 3031], uso: 47, gana: 54.4, cuando: { blandos: .9 } },
    { id: 'tanques', nombre: 'Contra tanques', para: 'Con dos o más que aguantan', base: [3508, 3031, 3036], uso: 23, gana: 57, cuando: { tanques: 2 } },
    { id: 'cuchilla', nombre: 'Con Cuchilla negra', para: 'Contra los que te revientan: pegas y aguantas', base: [3508, 6675, 3071], uso: 7.7, gana: 52.7, cuando: { explosion: 1.3, encima: .8 }, runas: [PRECISION, [8005, 8009, 9103, 8017], VALOR, [8473, 8451], [VEL, AD, VIDA]] },
  ],
};
export const variantesDe = (mio: number, rol: Rol): Variante[] => (rol === 'TOP' ? ARRIBA : rol === 'BOTTOM' ? ABAJO : {})[mio] ?? [];
export const varianteDe = (mio: number, rol: Rol, id?: string): Variante | undefined => id ? variantesDe(mio, rol).find(v => v.id === id) : undefined;

/** Uso y victorias del último parche, que se bajan solas: [los tres, % de uso, % que gana] */
export type Core = [number[], number, number];
let bajadas: Record<number, Core[]> = {};
export const ponCores = (x: Record<number, Core[]>) => { bajadas = x; };
export const sonCores = (x: unknown): x is Core[] => Array.isArray(x) && x.every(c => Array.isArray(c) && Array.isArray(c[0]) && c[0].length === 3 && c[0].every((i: unknown) => Number(i) > 0) && c[1] >= 0 && c[1] <= 100 && c[2] >= 25 && c[2] <= 85);
const trioDe = (v: Variante) => v.trio ?? v.base.slice(0, 3);
export function datosDe(mio: number, v: Variante): { uso?: number; gana?: number } {
  const c = bajadas[mio]?.find(([ids]) => trioDe(v).every(i => ids.includes(i)));
  return c ? { uso: c[1], gana: c[2] } : { uso: v.uso, gana: v.gana };
}

const MOTIVO: Record<Senal, (q: string) => string> = {
  fisico: q => `Pegan físico: ${q}`, magico: q => `Pegan mágico: ${q}`, ataques: q => `Viven del básico: ${q}`, curas: q => `Se curan: ${q}`, escudos: q => `Llevan escudos: ${q}`,
  tanques: q => `Aguantan mucho: ${q}`, explosion: q => `Te pueden reventar: ${q}`, cc: q => `Mucho control: ${q}`, aguantar: () => 'A tu equipo le falta alguien que aguante',
  blandos: q => `Aguantan poco: ${q}`, lejos: q => `Pegan de lejos: ${q}`, encima: q => `Se te echan encima: ${q}`, faltaMagico: () => 'A tu equipo le falta daño mágico',
};
/** Con cuál has acabado tú cada partida: la que más objetos tenga de esa, si gana a las demás */
function tuyas(l: Variante[], partidas: Partida[], puuid: string | undefined, mio: number, rol: Rol) {
  const r = l.map(() => ({ n: 0, g: 0 }));
  for (const p of partidas) {
    if (p.campeon !== mio || p.rol !== rol || puuid && p.puuid !== puuid) continue;
    const ids = p.builds?.find(b => b[0] === mio && b[1] === rol && b[2] === p.gana)?.[3];
    if (!ids) continue;
    const k = l.map(v => trioDe(v).filter(i => ids.includes(i)).length), tope = Math.max(...k);
    if (tope < 2 || k.filter(x => x === tope).length > 1) continue;
    const y = r[k.indexOf(tope)]; y.n++; if (p.gana) y.g++;
  }
  return r;
}
const acotar = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** De la que mejor encaja en esta partida a la que peor, y por qué */
export function encajes(x: Entrada, nec: Record<Necesidad, { cuanto: number; quien: number[] }>): { v: Variante; nota: number; motivo: string; tuyas: { n: number; g: number } }[] {
  const F = x.fichas, l = variantesDe(x.mio, x.rol), r = x.rivales.filter(c => F[c]), deLejos = (c: number) => A_DISTANCIA.has(c) || ['marksman', 'mage'].includes(F[c].roles[0] ?? '');
  const blando = r.filter(c => ['marksman', 'mage', 'assassin'].includes(F[c].roles[0] ?? '') || F[c].roles[0] === 'support' && F[c].aguante <= 1);
  const lejos = r.filter(deLejos), encima = r.filter(c => !deLejos(c) && F[c].roles[0] !== 'support'), pegan = x.aliados.filter(c => F[c] && F[c].roles[0] !== 'support');
  const S: Record<Senal, { cuanto: number; quien: number[] }> = { ...nec,
    blandos: { cuanto: r.length >= 3 ? acotar((blando.length - 2) / 2) : 0, quien: blando }, lejos: { cuanto: acotar((lejos.length - 2) / 2), quien: lejos }, encima: { cuanto: acotar((encima.length - 1) / 2), quien: encima },
    faltaMagico: { cuanto: pegan.length >= 2 && pegan.every(c => F[c].dano === 'fisico') ? acotar(pegan.length / 3) : 0, quien: [] } };
  // lo flojo no decide: hasta un cuarto es lo normal en cualquier partida, y un solo tanque también
  const pesa = (s: Senal) => { const m = s === 'tanques' ? .45 : .25; return acotar((S[s].cuanto - m) / (1 - m)); };
  const mias = tuyas(l, x.partidas, x.puuid, x.mio, x.rol), total = mias.reduce((s, y) => s + y.n, 0), ganas = l.map(v => datosDe(x.mio, v).gana).filter(g => g != null), media = ganas.reduce((s, g) => s + g, 0) / (ganas.length || 1);
  return l.map((v, i) => {
    const { uso, gana } = datosDe(x.mio, v), t = mias[i], de = (Object.entries(v.cuando) as [Senal, number][]).map(([s, w]) => ({ s, v: w * pesa(s) })).sort((a, b) => b.v - a.v);
    // la primera es la normal; sin rivales a la vista, manda eso
    let nota = (i ? 0 : .1) + (uso ?? 5) / 100 * 1.5;
    if (r.length) nota += (gana != null ? (gana - media) * .04 : 0) + de.reduce((s, y) => s + y.v, 0);
    // armadura contra un equipo mágico, o al revés, no pinta nada
    if (nec.fisico.cuanto + nec.magico.cuanto > .3) for (const id of v.base) { const e = EFECTOS[id]?.sirve; if (e?.fisico && !e.magico && nec.fisico.cuanto < .2 || e?.magico && !e.fisico && nec.magico.cuanto < .2) nota -= .8; }
    // la que sueles hacer tira un poco, y más si ganas con ella
    if (total) nota += .4 * t.n / total * total / (total + 6) + acotar((t.g + 3) / (t.n + 6) - .5, -.25, .25) * 1.6;
    const quien = (s: Senal) => S[s].quien.slice(0, 2).map(x.nombre).join(' y ');
    return { v, nota, tuyas: t, motivo: !r.length ? '' : de.filter(y => y.v >= .2 && (S[y.s].quien.length || y.s === 'aguantar' || y.s === 'faltaMagico')).slice(0, 2).map(y => MOTIVO[y.s](quien(y.s))).join('. ') };
  }).sort((a, b) => b.nota - a.nota);
}
/** Para enseñarlas: la primera es la recomendada */
export const modosDe = (x: Entrada, l: ReturnType<typeof encajes>, puesta: string): Modo[] => l.map(({ v, motivo, tuyas: t }, i) => ({ id: v.id, nombre: v.nombre, para: v.para, motivo, mejor: i === 0, puesta: v.id === puesta, ...datosDe(x.mio, v), tuyas: t, runas: runasDe(x.mio, x.rol, v),
  objetos: v.base.filter(o => x.objetos[o]).map(o => ({ id: o, nombre: x.objetos[o].nombre })) }));
