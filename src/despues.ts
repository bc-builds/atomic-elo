import { mias } from './aprender';
import { claseDe } from './build';
import { LINEA, mediaFases } from './fases';
import type { Despues, Ficha, Metas, Partida, Rol } from './tipos';

// Qué hacer cuando acaba la línea. Es criterio propio: no hay estadística fiable de esto por campeón.
// Lo que sí sale de datos es lo tuyo: dónde mueres, cuánto duran las que ganas y los minions que dejas

interface Mio {
  /** cuánto rinde solo en una lateral, de -3 a 3 */ banda: number;
  /** del 14 al 20, del 20 al 30 y a partir del 30 */ fuerza: [number, number, number];
  pico: string; solo: string; pelea: string; delante: string; detras: string;
  /** a por quién va en pelea: los de atrás, el que tenga más cerca o el que se tire a por los suyos */ busca: 'atras' | 'cerca' | 'guardar';
}
const MIOS: Record<number, Mio> = {
  39: { banda: 2, fuerza: [5, 4, 3], busca: 'atras', pico: 'Con la Hoja del rey arruinado y uno más. Ese es tu rato: aprovéchalo antes del 30.',
    solo: 'Empuja rápido con la Q y ten las cargas a tope antes de que llegue nadie. Con ellas puestas casi nadie te gana solo.', pelea: 'Llega con las cargas puestas de una oleada. La R, para juntar a los de atrás, y entra saltando sobre los marcados.', delante: 'Haz que vengan dos a por ti y no mueras: con eso tu equipo coge lo del otro lado.', detras: 'Deja la lateral sin visión. Coge lo que llegue a tu mitad y entra segunda en las peleas, cuando ya hayan gastado el control.' },
  164: { banda: 3, fuerza: [4, 5, 5], busca: 'atras', pico: 'Con la Fuerza de trinidad y la Hidra. Cuanto más dura, más pega tu Q en el 1 contra 1.',
    solo: 'Es lo tuyo: empuja, desaparece por la jungla y vuelve. Con la E sales de casi todo si no la usas para entrar.', pelea: 'No entres de frente. Da la vuelta y usa la R sobre su tirador o su mago: lo encierras y nadie le ayuda.', delante: 'Una lateral siempre empujada. Si va uno, lo matas; si van dos, te vas con la E y los tuyos quedan cuatro contra tres.', detras: 'Sigues valiendo por tu R: encierra a uno y que lo maten los tuyos. No pelees sola hasta tener la Fuerza de trinidad.' },
  777: { banda: 1, fuerza: [3, 5, 5], busca: 'atras', pico: 'Con dos objetos, cuando ya llegas al crítico al máximo. De ahí en adelante mandas en las peleas.',
    solo: 'Empuja con la W y la Q y usa la E para mirar sin arriesgar: si aparecen, vuelves.', pelea: 'Entra con la E, tira la R cuando estén en fila y vuelve a tu sitio. Si te quedas dentro, mueres.', delante: 'Coge oleadas de las dos laterales y ve a cada objetivo: tu R lo decide.', detras: 'Farmea tu lado hasta los dos objetos. Sin ellos, solo entra a rematar.' },
  10: { banda: 1, fuerza: [2, 3, 5], busca: 'cerca', pico: 'El nivel 16. Antes sobrevives; después, la partida es tuya.',
    solo: 'Coge la lateral más segura y sube niveles: cada oleada cuenta más que cualquier pelea pequeña. Vuelve en cuanto falten dos en el mapa.', pelea: 'Detrás de quien aguante, pegando al que tengas cerca. Guarda la R para ti o para quien más daño haga: nunca para el que ya está muerto.', delante: 'No tengas prisa: farmea y ve solo a dragones y barón. El tiempo te da la razón.', detras: 'No pelees si puedes evitarlo. Cambia objetivos por oleadas y torres hasta el 16.' },
  36: { banda: 1, fuerza: [3, 5, 4], busca: 'cerca', pico: 'Con la vida de Warmog y el Corazón de acero. Ahí ya no te mueven.',
    solo: 'Empuja y pega a la torre: necesitan a dos para echarte. Guarda la pasiva para salir.', pelea: 'Ponte delante, tira hachas al de atrás y obliga a que te peguen a ti. La R, a media vida, no cuando ya no queda nada.', delante: 'Métete en su mitad y quédate ahí. Si te siguen dos, tu equipo tiene hueco.', detras: 'Sigues aguantando: ve con los tuyos y ponte delante. Hacer de muro no pide oro.' },
  82: { banda: 1, fuerza: [4, 5, 4], busca: 'cerca', pico: 'Con el Cetro de cristal y el Tormento de Liandry. Las peleas largas y juntas son tuyas.',
    solo: 'Empuja y espera a que venga uno: con la R lo pasas a un 1 contra 1 que casi nunca pierdes.', pelea: 'La R, para quitar de la pelea al que más os estorba, no para el que ya ibais a matar. Luego quédate en medio pegando.', delante: 'Ve a los dragones y al barón: en sitios estrechos no pueden pegarte de lejos.', detras: 'No tienes cómo llegar a nadie: ponte cerca de tu tirador y pega a los que se le tiren.' },
  67: { banda: -1, fuerza: [3, 4, 5], busca: 'cerca', pico: 'Con tres objetos. Ahí no hay tanque que te aguante.',
    solo: 'Puedes ganar a casi cualquiera sola, pero solo si ves dónde está el resto.', pelea: 'No entres la primera. Espera a que gasten el control, usa la R y pega al más cercano. La E, para quien se te eche encima.', delante: 'Ve al tanque sin miedo y cierra: tu daño verdadero se ríe de su vida.', detras: 'Pide medio y coge oleadas seguras. Con tres objetos vuelves a la partida aunque vayas mal.' },
  145: { banda: -2, fuerza: [4, 4, 4], busca: 'atras', pico: 'Con la Q evolucionada y dos objetos, para matar a uno solo antes de que conteste.',
    solo: 'Coge la oleada y vuelve. La E invisible te saca de una, no de dos.', pelea: 'Pega al que tengas delante y guarda la R: es para rematar a quien ya no tiene cómo huir, no para empezar.', delante: 'Busca a los que van solos con tu support: entre los dos se mueren antes de que llegue nadie.', detras: 'Usa la W de lejos antes de cada pelea y no uses la R para entrar: solo para escapar o rematar.' },
  222: { banda: -2, fuerza: [3, 4, 5], busca: 'cerca', pico: 'Con tres objetos. Si cae uno, con tu pasiva caen todos.',
    solo: 'No tienes huida: solo oleadas que estén en tu mitad.', pelea: 'Cohetes desde lo más atrás que puedas hasta que muera el primero. Con la pasiva activa, ya sí, hacia delante. La E, a tus pies si te saltan.', delante: 'Agrupaos y tirad torres: con la pasiva las derrites. No hace falta buscar peleas raras.', detras: 'Cohetes para limpiar oleadas bajo torre y a esperar. Tu R sirve para quitarles un barón o rematar de lejos.' },
  81: { banda: 0, fuerza: [5, 4, 3], busca: 'cerca', pico: 'Con la Fuerza de trinidad y la Muramana. Tu rato es del 15 al 28: juega objetivos ahí.',
    solo: 'Es de los pocos ADC que pueden coger la lateral, porque la E te saca. Guárdala siempre para eso.', pelea: 'Desgasta con la Q antes de que empiece: si llegan con media vida, ya la habéis ganado. No uses la E hacia ellos.', delante: 'Aprieta ya: ponte antes en cada dragón y castígalos al llegar. Luego otros tiradores te pasan.', detras: 'Q de lejos y R para limpiar oleadas. Evita la pelea abierta y busca pillar a uno.' },
  804: { banda: -2, fuerza: [3, 4, 5], busca: 'cerca', pico: 'Con tres objetos y la R lista. No pelees por nada grande sin ella.',
    solo: 'Solo oleadas en tu mitad: sin la R casi no tienes cómo salir.', pelea: 'Deja que choquen los tuyos y espera a que gasten el control. La R primero, con la Q apagada: ella la enciende y la mantiene. Son 15 segundos, no los gastes andando.', delante: 'Marca el ritmo con tu R: cada vez que la tengas, buscad un objetivo.', detras: 'Limpia con la Q, no pelees sin la R y espera al tercer objeto.' },
  157: { banda: 1, fuerza: [3, 5, 5], busca: 'atras', pico: 'Con el Arcoescudo y el Filo infinito. Con esos dos ya decides peleas.',
    solo: 'No eres un tirador normal: tú sí puedes ir a la lateral. Empuja y vuelve con la E entre minions.', pelea: 'No entres hasta que alguien levante. Pon el muro para su tirador y entra con la R donde haya más gente.', delante: 'Presiona una lateral y júntate cuando haya objetivo. Con un equipo que levante, cinco contra cinco.', detras: 'Farmea hasta los dos objetos. Mientras, tu muro ya vale mucho: úsalo para salvar a los tuyos.' },
  42: { banda: -1, fuerza: [4, 5, 4], busca: 'cerca', pico: 'Con el Segador de esencia, la Recaudadora y el Filo infinito: dos cohetes y no se atreven a acercarse.',
    solo: 'Limpias rápido, así que coge la oleada y vuelve. La W solo para salir.', pelea: 'Desgasta con la R antes de que empiece y no entres con la W. De cerca, la E sobre su tanque.', delante: 'Asediad: con tus cohetes no pueden defender la torre con vida entera.', detras: 'Limpia oleadas de lejos con Q y R. Podéis aguantar mucho bajo torre.' },
  523: { banda: -3, fuerza: [3, 4, 5], busca: 'cerca', pico: 'Con la Recaudadora, el Filo infinito y Lord Dominik. Con la azul o la blanca en la mano, las peleas las decides tú.',
    solo: 'No tienes salto: solo oleadas en tu mitad y con visión. Aprovéchalas para gastar las armas que no quieres.', pelea: 'Un minuto antes, prepara las armas. R con la azul si van juntos o con la morada para que no se vayan. Si te saltan, la roja.', delante: 'Agrupaos y a por torres: la blanca de cerca las derrite. No vayas nunca el primero.', detras: 'Limpia con la azul, de lejos con la verde, y espera al tercer objeto. Escalas mejor que casi todos.' },
  202: { banda: -2, fuerza: [4, 5, 4], busca: 'atras', pico: 'Con la Soberbia y el Bailarín espectral. Si llegas matando, del 15 al 30 mandas.',
    solo: 'Limpia con la Q y la cuarta bala, deja una trampa y vuelve. Tu R ayuda desde una pantalla de distancia.', pelea: 'Una pantalla por detrás. W para sujetar a quien toquen los tuyos, la R cuando nadie pueda llegar a ti, y golpes al final.', delante: 'Pillad a gente sola: tu W la sujeta de lejísimos. Trampas en sus arbustos antes de cada objetivo.', detras: 'Evita las peleas largas, que ahí recargas mucho. W y R desde atrás y trampas en vuestra jungla.' },
  498: { banda: -1, fuerza: [4, 5, 4], busca: 'cerca', pico: 'Con las Flechas de los Yun Tal, el Filofugaz y el Filo infinito: E cada pocos segundos y siempre con plumas.',
    solo: 'La R te salva de uno, así que puedes alargar una oleada si la tienes. Sin ella, no.', pelea: 'No vayas tú: espera a que entren, R para esquivar lo gordo y E con todos encima de las plumas. Pega siempre a través del primero.', delante: 'Poneos en el paso estrecho antes de cada objetivo: si entran, pierden.', detras: 'Defiende: bajo torre y con la R lista, tirarse a por ti sale caro. Q para limpiar.' },
  110: { banda: -2, fuerza: [4, 5, 4], busca: 'cerca', pico: 'Con las Flechas de los Yun Tal y la Sangría del soberano: aguantas más de lo que parece y las marcas bajan a cualquiera.',
    solo: 'Sin salto y sin ver a su jungla, no. La Q cargada limpia desde lejos.', pelea: 'Empieza tú desde lejos: R a los que vayan juntos o Q cargada. Luego marca al de delante, y siempre un golpe antes de cada habilidad.', delante: 'Desgasta con la Q antes de cada objetivo: que lleguen a media vida. Tu R abre la pelea.', detras: 'Guarda la R para quien salte a los tuyos y limpia desde atrás con la Q y la E.' },
  22: { banda: -3, fuerza: [4, 4, 4], busca: 'cerca', pico: 'Con la Óptica, el Bailarín espectral y el Filo infinito. Pero tu flecha vale lo mismo aunque vayas mal.',
    solo: 'No tienes salto: solo oleadas en tu mitad, y con un halcón antes de pasar del río.', pelea: 'Empieza con la flecha desde donde no te vean, o guárdala si ellos tienen quien salte a por ti. Luego, golpes al de delante y paso atrás.', delante: 'Flecha a quien veas solo en el mapa: la mitad de tus asesinatos no hace falta ni que los remates tú.', detras: 'Halcones a sus campamentos y al dragón, y flecha al primero que se adelante. Se puede ganar yendo por detrás.' },
  15: { banda: 0, fuerza: [3, 5, 5], busca: 'cerca', pico: 'Con las Flechas de los Yun Tal, el Filofugaz y el Filo infinito: una W y desaparece la oleada, o el equipo.',
    solo: 'Limpias una oleada en un momento: hazlo, vuelve y llega antes que ellos. No te quedes a por la torre.', pelea: 'R cuando entren los tuyos, no después. W en el de delante, que rebota a los demás, y la E para lo que venga a por ti.', delante: 'Empujad las tres líneas: con tu R llegáis siempre primero al objetivo.', detras: 'Eres de lo mejor para aguantar: W a cada oleada bajo torre y nadie te asedia. Espera al tercer objeto.' },
  236: { banda: 0, fuerza: [5, 4, 3], busca: 'cerca', pico: 'Con el Segador de esencia y el Filofugaz: la E casi no se acaba. Aprovéchalo antes del minuto 25.',
    solo: 'La E te salva una vez. Limpia rápido con la Q y sal, que a partir de ahí todos te aguantan más.', pelea: 'Espera a que gasten el control. Después E de lado, golpe doble entre cada habilidad y siempre al que tengas más cerca.', delante: 'Cierra ya: torre, dragón, torre. Cada minuto de más es para ellos.', detras: 'Tu R limpia de lejos. Busca al que se quede solo, porque una pelea larga de cinco no la ganas.' },
};
const GENERAL: Record<'tirador' | 'asesino' | 'luchador' | 'tanque' | 'mago', Mio> = {
  tirador: { banda: -2, fuerza: [3, 4, 5], busca: 'cerca', pico: 'Con tres objetos.', solo: 'Solo oleadas en tu mitad del mapa y con visión.', pelea: 'Pega al más cercano que sea seguro y quédate detrás de los tuyos.', delante: 'Agrupaos y tirad torres.', detras: 'Coge oleadas seguras y no pelees hasta tener dos objetos.' },
  asesino: { banda: 0, fuerza: [5, 4, 2], busca: 'atras', pico: 'Con el primer o segundo objeto: juega rápido, que luego baja.', solo: 'Empuja y desaparece: que no sepan dónde estás.', pelea: 'No empieces tú. Espera de lado y entra a por el de atrás.', delante: 'Quita visión y pilla a los que vayan solos.', detras: 'Busca pillar a uno en vez de pelear cinco contra cinco.' },
  luchador: { banda: 1, fuerza: [4, 4, 3], busca: 'cerca', pico: 'Con dos objetos.', solo: 'Empuja la lateral y vuelve cuando falten dos en el mapa.', pelea: 'Entra después de quien aguante, cuando ya hayan gastado el control.', delante: 'Haz que vayan dos a pararte.', detras: 'Protege a tu tirador en vez de buscar al suyo.' },
  tanque: { banda: -3, fuerza: [4, 5, 4], busca: 'guardar', pico: 'Con dos objetos de aguante.', solo: 'Coge la oleada y vuelve: tu sitio es con el equipo.', pelea: 'Empiezas tú, y solo si los tuyos están cerca para seguirte.', delante: 'Ponte delante y entrad en su jungla con visión.', detras: 'Quédate con tu tirador y aparta a quien se le eche encima.' },
  mago: { banda: -1, fuerza: [3, 5, 4], busca: 'cerca', pico: 'Con dos objetos.', solo: 'Limpia de lejos y no pases del centro.', pelea: 'Suelta lo tuyo desde atrás y guarda el control para quien te salte.', delante: 'Llega antes a cada objetivo y colócate.', detras: 'Limpia oleadas bajo torre: así ganáis tiempo.' },
};

/** Quién gana con los minutos y quién los pierde, de -2 a 2. El que no está, ni una cosa ni otra */
const ESCALA: Record<number, number> = Object.fromEntries(([
  [2, [10, 67, 222, 38, 45, 136, 901, 96, 29, 75, 8, 895, 804, 350, 11, 200]],
  [1, [902, 37, 117, 40, 157, 777, 268, 69, 13, 41, 114, 24, 164, 23, 36, 516, 523, 221, 498, 145, 30, 34, 61, 112, 910, 50, 14, 31, 887, 234, 235, 15, 147]],
  [-1, [110, 122, 2, 7, 91, 238, 111, 89, 53, 43, 59, 5, 68, 246, 950, 799, 126, 240, 106, 19, 39, 21]],
  [-2, [58, 64, 60, 80, 119, 236, 429, 76, 555, 421]],
] as [number, number[]][]).flatMap(([n, l]) => l.map(c => [c, n])));
/** Limpian una oleada sin acercarse: con ellos tu equipo aguanta siendo uno menos */
const LIMPIAN = new Set([115, 34, 101, 61, 112, 910, 90, 134, 268, 45, 99, 103, 15, 51, 222, 42, 711, 163, 3, 30, 74, 147, 50, 136, 69, 21, 800, 18, 221, 901]);
/** Los que van a irse a una lateral a tirar torres */
const LATERALES = new Set([114, 24, 164, 23, 83, 48, 75, 14, 887, 39, 777, 92, 420, 77, 2]);
export const deDespues = (c: number) => MIOS[c] ?? null;
export const CON_DESPUES = Object.keys(MIOS).map(Number);

const TRAMOS = [{ cuando: 'Del 14 al 20', de: LINEA * 60, a: 1200 }, { cuando: 'Del 20 al 30', de: 1200, a: 1800 }, { cuando: 'A partir del 30', de: 1800, a: Infinity }];
const num = (n: number, dec = 1) => n.toLocaleString('es-ES', { maximumFractionDigits: dec });

/** Tus muertes en cada tramo, contando solo las partidas que llegaron a él */
export function muertesPorTramo(l: Partida[]) {
  return TRAMOS.map(t => {
    const con = l.filter(p => p.dur >= Math.min(t.a, t.de + 300)), todas = con.flatMap(p => p.muertes.filter(m => m.t >= t.de && m.t < t.a));
    return con.length < 3 ? null : { n: con.length, media: todas.length / con.length, solo: todas.filter(m => m.solo).length };
  });
}

export function planDespues(x: { mio: number; rol: Rol; rival: number; rivales: number[]; aliados: number[]; fichas: Record<number, Ficha>; partidas: Partida[]; puuid: string; nombre: (c: number) => string;
  /** % del matchup, ya corregido con lo tuyo */ duelo?: number | null; metas?: Metas }): Despues | null {
  const { mio, rol, fichas: F, nombre } = x;
  if (!mio || rol !== 'TOP' && rol !== 'BOTTOM') return null;
  const clase = claseDe(mio, F[mio]), tipo = clase === 'tanque' ? 'tanque' : clase === 'mago' ? 'mago' : F[mio]?.roles[0] === 'assassin' ? 'asesino' : F[mio]?.roles[0] === 'marksman' || clase === 'critico' || clase === 'impacto' ? 'tirador' : 'luchador';
  const yo = MIOS[mio] ?? GENERAL[tipo], bot = rol === 'BOTTOM';
  const quien = (l: number[], n = 2) => l.slice(0, n).map(nombre).join(' y ');
  const ellos = x.rivales.filter(c => F[c]), nuestros = x.aliados.filter(c => F[c]);
  const aguanta = (c: number) => F[c]?.roles[0] === 'tank' || (F[c]?.aguante ?? 0) >= 3;

  // el reloj: a quién le conviene que dure
  const suma = (l: number[]) => l.reduce((s, c) => s + (ESCALA[c] ?? 0), 0);
  const seSabe = nuestros.length >= 3 && ellos.length >= 3, faltan = nuestros.length + 1 - ellos.length;
  const dif = suma([mio, ...nuestros]) - suma(ellos), tira = (l: number[], s: number) => l.filter(c => (ESCALA[c] ?? 0) * s > 0).sort((a, b) => (ESCALA[b] - ESCALA[a]) * s);
  const reloj: Despues['reloj'] = !seSabe || Math.abs(faltan) > 1 ? null : dif >= 3 ? { que: 'vuestro', texto: `Cuanto más dure, mejor para vosotros: ${quien(tira([mio, ...nuestros], 1)) || 'vuestro equipo'} ${tira([mio, ...nuestros], 1).length > 1 ? 'crecen' : 'crece'} con los minutos. No tengas prisa ni aceptes peleas a medias.` }
    : dif <= -3 ? { que: 'suyo', texto: `El tiempo es suyo${tira(ellos, 1).length ? `, por ${quien(tira(ellos, 1))}` : ''}. Buscad dragones y torres antes del 25 y no dejéis que farmeen tranquilos.` }
      : { que: 'igual', texto: 'A nadie le conviene mucho más que dure. Manda quien llegue antes y con visión a los objetivos.' };

  // solo en la lateral o con los demás
  const limpian = nuestros.filter(c => LIMPIAN.has(c)), sinFrente = nuestros.length >= 3 && !nuestros.some(aguanta), porque: string[] = [];
  let banda = yo.banda;
  if (!bot) {
    if (limpian.length) { banda += 1; porque.push(`${quien(limpian)} ${limpian.length > 1 ? 'limpian' : 'limpia'} de lejos: tu equipo aguanta sin ti`); }
    else if (nuestros.length >= 3) { banda -= 1.5; porque.push('nadie de los tuyos limpia bien de lejos, así que cuatro no aguantan mucho'); }
    if (x.rival && x.duelo != null && x.duelo >= 52) { banda += 1; porque.push(`a ${nombre(x.rival)} le ganas solo`); }
    if (x.rival && x.duelo != null && x.duelo <= 48) { banda -= 1.5; porque.push(`${nombre(x.rival)} te gana solo`); }
    if (sinFrente && (clase === 'tanque' || aguanta(mio))) { banda -= 2; porque.push('sin ti no hay nadie que aguante'); }
  }
  const solo = !bot && banda >= 1, peligro = ellos.filter(c => LATERALES.has(c)).sort((a, b) => Number(b === x.rival) - Number(a === x.rival));

  const l = mias({ mio, rol, partidas: x.partidas, puuid: x.puuid }), delRol = x.partidas.filter(p => p.puuid === x.puuid && p.rol === rol), base = l.length >= 5 ? l : delRol, de = l.length >= 5 ? `con ${nombre(mio)}` : `de ${bot ? 'ADC' : 'top'}`;
  const muertes = muertesPorTramo(base), mejor = Math.max(...yo.fuerza);
  const sitios: [string, string][] = bot ? [
    ['En medio, con tu support', yo.banda >= 1 ? 'Intercambia sitio con tu mid o tu top según haga falta. Coge oleadas y muévete al dragón un minuto antes.' : 'Cae la primera torre y te vas a medio. Desde ahí llegas a todo y tienes una torre cerca. La lateral lejana, para tu top.'],
    ['Cerca del objetivo', 'Oleada de medio, oleada segura y al sitio antes de que salga el barón o el dragón. Nunca llegues el último ni solo.'],
    ['Pegado a tu equipo', 'Una muerte tuya aquí es la partida. No des la cara a un arbusto sin visión, y si no ves a los que saltan, no pegas.'],
  ] : solo ? [
    ['En una lateral', `Empuja la que esté lejos del próximo objetivo${mio === 10 ? ', pero sin pasar del centro si no ves a nadie' : ''}. Si llevas Teleportar, llegas igual; si no, muévete un minuto antes.`],
    ['Lateral contraria al barón', 'Con el barón vivo, tu presión vale el doble: o vienen a pararte o pierden la torre. Si van tres a por ti, no pelees: vete y que tu equipo lo coja.'],
    ['Lateral corta y vuelves', 'Empuja hasta el centro y júntate antes de cada objetivo. Con reapariciones tan largas, que te pillen solo es perder.'],
  ] : [
    ['Oleada y a juntarte', 'Limpia tu lateral y ve con los tuyos al dragón. No te quedes a pegar a la torre si ellos ya se están agrupando.'],
    ['Con tu equipo', 'Entre objetivos coges la oleada de la lateral segura; un minuto antes ya estás en el sitio.'],
    ['Siempre con tu equipo', 'Nada de ir solo más allá del centro. La próxima pelea buena decide la partida.'],
  ];
  const tramos = TRAMOS.map((t, i) => {
    const m = muertes[i], tuyo = m && m.media >= .5 ? `${num(m.media)} ${num(m.media) === '1' ? 'muerte' : 'muertes'} de media en ${m.n} partidas ${de}${m.solo ? `, ${m.solo} en 1 contra 1` : ''}` : '';
    return { cuando: t.cuando, sitio: sitios[i][0], texto: sitios[i][1], fuerte: yo.fuerza[i] === mejor && (i === 0 || yo.fuerza[i - 1] < mejor), ...(tuyo ? { tuyo } : {}) };
  });

  // la pelea: de quién cuidarse y a por quién ir
  const saltan = ellos.filter(c => F[c].roles.includes('assassin') || F[c].roles[0] === 'fighter').sort((a, b) => Number(F[b].roles.includes('assassin')) - Number(F[a].roles.includes('assassin')));
  const control = ellos.filter(c => F[c].cc >= 3), blandos = ellos.filter(c => ['marksman', 'mage'].includes(F[c].roles[0]) && !aguanta(c)).sort((a, b) => Number(F[b].roles[0] === 'marksman') - Number(F[a].roles[0] === 'marksman'));
  const protege = nuestros.filter(c => F[c].roles[0] === 'marksman'), atras = tipo === 'tirador' && yo.busca === 'cerca' || tipo === 'mago';
  const ojo = [atras && saltan.length ? `${quien(saltan)} ${saltan.length > 1 ? 'van' : 'va'} a ir a por ti: colócate donde ${saltan.length > 1 ? 'tengan' : 'tenga'} que cruzar a los tuyos.` : '',
    control.length ? `Antes de entrar, espera a que ${quien(control)} ${control.length > 1 ? 'gasten' : 'gaste'} el control.` : ''].filter(Boolean).join(' ');
  const blanco = yo.busca === 'atras' && blandos.length ? `Tu objetivo es ${quien(blandos, 1)}${blandos[1] ? `, y si no llegas, ${nombre(blandos[1])}` : ''}.` : yo.busca === 'guardar' && protege.length ? `Quédate cerca de ${quien(protege, 1)}.` : yo.busca === 'cerca' ? 'Pega al más cercano que puedas pegar sin morir.' : '';
  const suLateral = peligro.length ? bot ? `${quien(peligro, 1)} va a empujar una lateral. No vayas tú a pararlo: que vaya quien le gane, y vosotros coged algo al otro lado.` : peligro[0] === x.rival ? solo ? `${nombre(x.rival)} también quiere la lateral. Ve a la suya y no dejes que empuje gratis.` : `${nombre(x.rival)} va a quedarse en la lateral. Límpiale la oleada desde la torre y no le aceptes el 1 contra 1.` : `Ojo a ${quien(peligro.filter(c => c !== x.rival), 1)} empujando la otra lateral.` : '';

  // lo tuyo
  const tuyo: string[] = [], corta = base.filter(p => p.dur >= 900 && p.dur < 1500), larga = base.filter(p => p.dur >= 1980), w = (y: Partida[]) => y.filter(p => p.gana).length;
  if (corta.length >= 3 && larga.length >= 3) {
    const a = w(corta) / corta.length, b = w(larga) / larga.length;
    tuyo.push(`Ganas ${w(corta)} de ${corta.length} si acaba antes del 25 y ${w(larga)} de ${larga.length} si pasa del 33 (${de}).${Math.abs(a - b) >= .2 ? a > b ? ' Se te da mejor cerrar pronto: no la alargues.' : ' Se te da mejor la larga: ten paciencia.' : ''}`);
  }
  const f = x.metas && mediaFases(base, x.metas)?.fases.find(y => y.fase === 'despues');
  if (f && f.pierde >= 8) tuyo.push(`Después de línea dejas ${Math.round(f.pierde)} minions por partida respecto a tu meta. Entre objetivos, siempre una oleada.`);
  const peor = muertes.map((m, i) => ({ m, i })).filter(y => y.m && y.m.media >= 1.5).sort((a, b) => b.m!.media - a.m!.media)[0];
  if (peor) tuyo.push(`Donde más mueres pasada la línea es ${TRAMOS[peor.i].cuando.replace(/^\S/, c => c.toLowerCase())}. Ahí, antes de avanzar, cuenta cuántos ves en el mapa.`);

  return { mio, solo, propio: !!MIOS[mio], tramos, porque: porque.length ? porque.join('; ').replace(/^\S/, c => c.toUpperCase()) + '.' : '', reloj, pico: yo.pico, como: solo || bot ? yo.solo : '', pelea: [yo.pelea, blanco].filter(Boolean).join(' '), ojo, suLateral, delante: yo.delante, detras: yo.detras, tuyo,
    recuerda: bot ? yo.fuerza[0] === mejor ? 'Ahora: a medio y al dragón' : 'Ahora: a medio y con visión' : solo ? 'Ahora: empuja la lateral' : 'Ahora: oleada y con tu equipo' };
}
