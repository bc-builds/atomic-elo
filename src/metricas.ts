import type { Metas, Metrica, MiRol } from './tipos';

// «paso» es lo que se considera una diferencia notable: permite comparar métricas entre sí
export const METRICAS: Record<Metrica, { nombre: string; corto: string; menos?: true; paso: number; dec: number; uni?: string; signo?: true }> = {
  csMin: { nombre: 'CS por minuto', corto: 'CS/min', paso: 1, dec: 1 },
  cs10: { nombre: 'CS al minuto 10', corto: 'CS a los 10', paso: 12, dec: 0 },
  oro15: { nombre: 'Oro contra tu rival al 15', corto: 'Oro al 15', paso: 700, dec: 0, signo: true },
  muertes: { nombre: 'Muertes', corto: 'Muertes', menos: true, paso: 2, dec: 1 },
  muertesLinea: { nombre: 'Muertes antes del 14', corto: 'Muertes en línea', menos: true, paso: 1, dec: 1 },
  muertesSolo: { nombre: 'Muertes en solitario (1 contra 1)', corto: 'Muertes 1c1', menos: true, paso: 1, dec: 1 },
  kp: { nombre: 'Participación en kills', corto: 'Participación', paso: 12, dec: 0, uni: '%' },
  dano: { nombre: 'Parte del daño del equipo', corto: 'Daño', paso: 5, dec: 0, uni: '%' },
  vision: { nombre: 'Visión por minuto', corto: 'Visión/min', paso: .25, dec: 2 },
};
export const CLAVES = Object.keys(METRICAS) as Metrica[];

// Punto de partida puesto a ojo para Platino-Esmeralda, no son medias oficiales: se cambian en Ajustes
export const METAS: Record<MiRol, Metas> = {
  TOP: { csMin: 7.2, cs10: 72, oro15: 200, muertes: 5, muertesLinea: 1.5, muertesSolo: 1.5, kp: 45, dano: 22, vision: .7 },
  BOTTOM: { csMin: 7.8, cs10: 74, oro15: 200, muertes: 5, muertesLinea: 1.5, muertesSolo: 1, kp: 55, dano: 27, vision: .65 },
};

export const CONSEJOS: Record<MiRol, Record<Metrica, string>> = {
  TOP: {
    csMin: 'Después de línea, coge la oleada de la lateral antes de ir a agruparte. Ahí se pierde casi todo el CS.',
    cs10: 'No cambies golpes cuando un minion está a punto de morir. Si te toca volver a base, empuja antes la oleada bajo su torre.',
    oro15: 'Mira en el detalle de la partida en qué minuto se abre la diferencia y repasa esa jugada en la repetición.',
    muertes: 'Antes de avanzar en la lateral cuenta cuántos rivales ves en el mapa. Si faltan tres, limpia la oleada y retrocede.',
    muertesLinea: 'Con la oleada empujada y sin visión del río, juega pegado a tu lado. Congela si vas por delante.',
    muertesSolo: 'Apunta en las notas del matchup en qué niveles pierdes el 1 contra 1 y no fuerces en esa ventana.',
    kp: 'Si tu equipo va a un objetivo, empuja la lateral antes y llega andando o con teleport, no tarde.',
    dano: 'En peleas busca entrar cuando ya han gastado el control, no el primero por sistema.',
    vision: 'Un control ward en cada vuelta a base y el trinket en el río antes de empujar.',
  },
  BOTTOM: {
    csMin: 'Entre objetivos hay oleadas libres en medio y en la lateral segura. Recógelas en vez de esperar agrupado.',
    cs10: 'Practica last hit bajo torre: dos golpes de torre y uno tuyo a los melee; a los caster, uno antes y otro después.',
    oro15: 'Mira en el detalle de la partida en qué minuto se abre la diferencia y repasa esa jugada en la repetición.',
    muertes: 'Pega al objetivo más cercano que sea seguro. Llegar al carry rival casi nunca vale tu muerte.',
    muertesLinea: 'Si tu support se va, juega como si fueras 1 contra 2: cede oleada antes que vida.',
    muertesSolo: 'No recojas laterales sin visión pasado el 15. Si no ves a su asesino, vuelve con tu equipo.',
    kp: 'Al caer la primera torre, muévete a medio con tu support para estar cerca de todo.',
    dano: 'Sigue pegando mientras te mueves en vez de esperar el momento perfecto. El daño sale de estar vivo y a rango.',
    vision: 'Usa el trinket azul cuando acabe la línea y mira los arbustos sin acercarte.',
  },
};

export const formato = (m: Metrica, v: number | null) => {
  if (v == null) return '–';
  const { dec, uni = '', signo } = METRICAS[m];
  const n = Number(v.toFixed(dec));
  return (signo && n > 0 ? '+' : '') + n.toLocaleString('es-ES', { maximumFractionDigits: dec }) + uni;
};
/** Distancia a la meta en pasos: positivo es mejor que la meta */
export const distancia = (m: Metrica, valor: number, meta: number) =>
  (METRICAS[m].menos ? meta - valor : valor - meta) / METRICAS[m].paso;
