import { A_DISTANCIA } from './build';
import { misTramos } from './aprender';
import { planDeBot } from './bot';
import { cruceDe } from './cruces';
import type { Ficha, Partida, Plan, Rol } from './tipos';

// Plan de línea de top. Las habilidades y los enfriamientos los da el cliente; quién manda en cada tramo y cómo jugarlo es criterio propio, no estadística

type Tipo = 'lejos' | 'largo' | 'corto' | 'tanque';
type Fuerza = [number, number, number]; // niveles 1-2, 3-5 y 6 en adelante, del 1 al 5
interface Mio { fuerza: Fuerza; golpes: Record<Tipo, string>; combo: string; momento: string }

const MIOS: Record<number, Mio> = {
  39: { fuerza: [2, 4, 4], momento: 'Cetro vampírico y, sobre todo, la Espada del Rey Arruinado.',
    combo: 'Carga la pasiva con súbditos a punto de morir y entra con las 4 cargas. Si aciertas la E, tienes otra Q.',
    golpes: { lejos: 'Acércate saltando con la Q por súbditos a punto de morir y pega con la pasiva cargada. Sin súbditos cerca, no vayas.', largo: 'Pelea solo con la pasiva cargada y la E acertada. Si la fallas, vete con la Q a un súbdito.',
      corto: 'Aguanta su entrada con la W y contesta con la E cuando ya lo haya gastado todo.', tanque: 'Alarga las peleas con la pasiva cargada: él no te mata rápido y tú le ganas a golpes.' } },
  164: { fuerza: [2, 3, 4], momento: 'El Brillo. Hasta entonces, sobrevive.',
    combo: 'Primera Q a un súbdito, espera a que se cargue y mete la segunda al campeón. La W, siempre con el borde de fuera.',
    golpes: { lejos: 'Empieza con la W y farmea con ella. Entra con la E solo cuando haya gastado su escape.', largo: 'Cambios cortos: segunda Q, W de lejos y fuera. No te quedes pegando.',
      corto: 'Gasta el escudo de la pasiva en su entrada y contesta con la segunda Q. Sin escudo, no cambies golpes.', tanque: 'Segunda Q cada vez que la tengas y te vas. No hace falta matarlo: gánale en torres.' } },
  777: { fuerza: [2, 3, 3], momento: 'Las Grebas y la Espada del Rey Arruinado.',
    combo: 'Carga dos Q en súbditos, entra con la E, tira la tercera Q, W y pega. Vuelve antes de que te castigue.',
    golpes: { lejos: 'Farmea con la punta de la Q y espera a tener tercera Q y E a la vez. Sin las dos, no vayas.', largo: 'Entra con la E, pega y vuelve. No te quedes a pelear sin ella.',
      corto: 'Guarda la E para después de su entrada: si la gastas tú primero, te castiga al volver.', tanque: 'Puedes pegarle a menudo con Q y W. Cuidado con su control justo cuando tu E esté acabando.' } },
  10: { fuerza: [1, 1, 3], momento: 'Nivel 6, y luego 11 y 16. Cada uno te cambia la partida.',
    combo: 'Q para frenarlo y bajarle defensas, E de lejos y fuera. Tu W es para salir, no para seguir pegando.',
    golpes: { lejos: 'No le discutas la oleada. Pierde los súbditos que te cuesten vida y usa la E para los que se te escapen.', largo: 'Hasta el 6 no pelees nunca. Q para frenarlo y te vas.',
      corto: 'Quédate detrás de tus súbditos y guarda la W para salir cuando entre.', tanque: 'Es una línea tranquila: farmea y ráscale con la E, sin quedarte a tiro de su control.' } },
  36: { fuerza: [2, 2, 3], momento: 'El primer objeto de vida. Ahí ya no te echa de la línea.',
    combo: 'Q en cuanto no haya súbditos en medio. Si se acerca: W, E y reactivas la W antes de irte.',
    golpes: { lejos: 'Farmea con la Q desde atrás y deja que la pasiva te cure. No lo persigas.', largo: 'Tírale Q y no dejes que se te pegue. Si llega, W y E y te vas.',
      corto: 'Mete la W cuando te esté pegando, que guarda parte del daño como vida, y reactívala cerca de él.', tanque: 'Farmea y tírale Q cuando se descubra. Nadie mata a nadie: gana quien llegue mejor a las peleas.' } },
  82: { fuerza: [2, 4, 5], momento: 'Nivel 6, y luego Creagrietas con Rylai.',
    combo: 'E para atraerlo, Q cuando esté solo y golpes hasta cargar la pasiva. La W, cuando ya hayas recibido daño.',
    golpes: { lejos: 'Guarda la E para cuando gaste su escape. Si la fallas, atrás hasta que vuelva.', largo: 'Pégale con la Q cuando no tenga súbditos al lado y alarga la pelea solo con la pasiva cargada.',
      corto: 'Recibe su entrada con la W y contesta con E y Q mientras no tiene nada.', tanque: 'Pelea largo y a menudo: con la pasiva puesta le ganas.' } },
};

type Ola = 'crece' | 'empuja';
/** [tipo, fuerza, tecla que hay que respetar, qué hacer con ella, qué oleada le gusta] */
const RIVALES: Record<number, [Tipo, Fuerza, 'P' | 'Q' | 'W' | 'E' | 'R', string, Ola?]> = {
  266: ['corto', [3, 4, 4], 'Q', 'Son tres golpes y duele la punta. Pégate a él o sal de lado, y contesta cuando acabe el tercero.'],
  84: ['corto', [2, 3, 5], 'E', 'Si te da el shuriken, puede saltar hasta ti. Ponte detrás de un súbdito y pégale cuando la haya gastado.'],
  799: ['corto', [3, 4, 4], 'W', 'Se cubre y te devuelve más si le pegas en ese momento. Espera a que se le acabe el escudo.'],
  893: ['lejos', [3, 3, 4], 'E', 'Con ella te frena y salta hacia atrás. Cuando la gaste, no tiene cómo alejarte.'],
  164: ['corto', [2, 3, 4], 'E', 'Necesita un muro para engancharse. Aléjate de las paredes y pégale cuando falle.'],
  31: ['tanque', [2, 3, 4], 'Q', 'Muévete sin parar cuando estés a su alcance: el golpe tarda en salir.', 'empuja'],
  122: ['largo', [4, 5, 5], 'E', 'Es su única forma de atraparte. Con ella gastada, pégale y sal antes de llevar 5 cargas de sangrado. En la Q, pégate a él: duele el borde.'],
  36: ['tanque', [2, 2, 3], 'Q', 'Ponte detrás de tus súbditos y no te da.', 'crece'],
  114: ['largo', [3, 4, 5], 'W', 'Si bloquea tu control, el aturdido eres tú. Pégale sin control hasta que la gaste, y pon el punto débil contra un muro.'],
  41: ['lejos', [2, 3, 4], 'E', 'Pisa o rompe los barriles cuando les quede un golpe. Sin barril, no te gana un cambio.'],
  86: ['corto', [3, 3, 4], 'Q', 'Te silencia: tira tus habilidades antes de que llegue. Si se va, síguele pegando para que no se cure con la pasiva.'],
  150: ['lejos', [4, 4, 3], 'P', 'Mira su barra de furia. En pequeño, ve a por él cuando gaste el salto; a punto de ser grande, aléjate de los muros.', 'empuja'],
  79: ['corto', [2, 4, 4], 'E', 'Se frena con el primero que toca: con un súbdito en medio no te llega.'],
  887: ['largo', [2, 3, 5], 'W', 'Dentro de la niebla solo le pegas de cerca. O entras del todo o esperas fuera a que se vaya.', 'crece'],
  74: ['lejos', [4, 4, 4], 'E', 'Es lo único que te para. Cuando la gaste, rompe torretas o entra. Nunca pelees rodeado de ellas.', 'empuja'],
  420: ['largo', [3, 4, 5], 'E', 'Si te arranca el espíritu, sal de los tentáculos. Ponte detrás de súbditos. Y cuando tire la R, te vas.', 'empuja'],
  39: ['largo', [2, 4, 4], 'P', 'Con las 4 cargas no pelees: aléjate hasta que se le caigan. Y muévete a un lado cuando ponga la primera cuchilla.'],
  24: ['largo', [2, 4, 4], 'E', 'Mientras la tiene, no le pegues ni te quedes cerca: esquiva los ataques y luego aturde. Vuelve cuando se le acabe.', 'crece'],
  126: ['lejos', [4, 4, 3], 'E', 'En martillo te empuja lejos. Si la gasta, ya no tiene cómo quitarte de encima.', 'empuja'],
  897: ['tanque', [2, 3, 4], 'W', 'Se cubre y luego te empuja. No le pegues mientras carga: apártate de su línea.'],
  10: ['largo', [1, 1, 3], 'R', 'Hasta el 6 es tu momento: no la dejes farmear gratis. Luego, espera a que gaste la R antes de ir a matar.', 'crece'],
  85: ['lejos', [4, 4, 4], 'E', 'Es su escape y su entrada. Cuando la gaste, ve. Si llevas dos marcas, aléjate: a la tercera te aturde.', 'empuja'],
  240: ['corto', [4, 5, 4], 'Q', 'Si te engancha, aléjate enseguida para romperla. A pie es débil: entonces no le dejes recuperar a Skaarl.'],
  54: ['tanque', [2, 3, 4], 'Q', 'Con ella te frena y te va desgastando. Rómpele el escudo de la pasiva con un golpe antes de cambiar en serio. Con la R, no te quedes a media vida.'],
  82: ['largo', [2, 4, 5], 'E', 'Esquívala de lado y se queda sin nada. Quédate junto a tus súbditos: su Q pega más si estás solo.'],
  75: ['largo', [2, 2, 4], 'W', 'Te deja sin moverte ni pegar rápido. No pelees lejos de tu torre mientras la tenga. Antes del 6 es cuando hay que apretarle.', 'crece'],
  2: ['largo', [4, 5, 4], 'Q', 'Si no recoge el hacha, se queda sin ella. Ponte lejos de donde caiga y no pelees cuando vaya bajo de vida.', 'empuja'],
  516: ['tanque', [3, 3, 4], 'W', 'Si te deja quebradizo, su siguiente golpe te retiene. Sal de lado y no te pongas junto a muros ni a su pilar.'],
  80: ['corto', [4, 4, 3], 'E', 'Bloquea todo lo que le venga de frente. Espera a que baje el escudo o rodéalo. Con la W te aturde seguro: no vayas justo de vida.'],
  78: ['tanque', [3, 4, 3], 'W', 'Corta el primer deslizamiento que hagas a su lado. Espera a que la gaste y no te pongas junto a muros, que ahí te aturde.'],
  133: ['lejos', [4, 4, 4], 'E', 'Con ella te corta la entrada y se aleja. Haz que la gaste antes de entrar de verdad.', 'empuja'],
  58: ['corto', [4, 5, 4], 'W', 'Con la furia por encima de la mitad te aturde más y pega más. Cambia golpes cuando tenga poca.'],
  92: ['corto', [3, 4, 5], 'Q', 'Son tres tajos. Aléjate del tercero y pégale justo después, cuando ya no le queda nada.'],
  68: ['corto', [3, 5, 5], 'Q', 'No te quedes dentro del fuego. Aléjate y vuelve cuando se apague o cuando se caliente de más.', 'empuja'],
  875: ['largo', [4, 5, 4], 'W', 'El daño gordo es el del centro. Con la barra llena, sal hacia un lado y vuelve cuando la haya soltado.'],
  98: ['tanque', [3, 4, 3], 'E', 'Es su provocación. Si la falla, tienes un rato largo para pegarle. Desde el 6, avisa si desaparece.'],
  27: ['tanque', [2, 3, 4], 'E', 'No lo persigas: es lo que quiere. Farmea y que venga él.', 'empuja'],
  14: ['tanque', [2, 3, 3], 'Q', 'Se ve venir: sal de lado y pégale mientras carga. No te quedes a medias dentro.', 'empuja'],
  517: ['corto', [2, 4, 5], 'E', 'Si falla las cadenas, se queda sin entrar. Ponte detrás de un súbdito.'],
  223: ['tanque', [3, 5, 4], 'Q', 'Con tres cargas te retiene. Esquívala y deja que se le caigan antes de volver a cambiar golpes.'],
  17: ['lejos', [4, 4, 4], 'Q', 'Te ciega y tus ataques fallan. Espera a que se te pase y entonces entra. Desde el 6, cuidado con las setas.'],
  48: ['largo', [4, 4, 5], 'E', 'Con el pilar te corta la salida. No te alejes de tu torre ni pelees largo dentro de su hielo.'],
  23: ['largo', [4, 4, 5], 'E', 'Si la gasta para entrar, no puede salir. Quítale vida pronto, y desde el 6 guarda algo para cuando se le acabe la R.'],
  6: ['corto', [3, 4, 4], 'E', 'Si te coge, te comes todo lo demás. Esquívala de lado y entonces pégate a él.'],
  67: ['lejos', [3, 4, 5], 'E', 'Lejos de los muros solo te empuja. Al entrar, procura que no te quede uno detrás.', 'crece'],
  8: ['lejos', [2, 3, 5], 'W', 'Cuando se mete en el charco ya no tiene cómo escapar otra vez. Entra justo después. Y aléjate si tiene la Q roja.', 'crece'],
  106: ['largo', [4, 5, 4], 'Q', 'Si corre hacia ti, te aturde. Frénalo o aléjate, y no dejes que te muerda dos veces con la W, que se cura.'],
  19: ['largo', [4, 5, 5], 'E', 'Recibe menos daño y luego te asusta. Espera a que acabe antes de pegarle, y no pelees cuando vaya bajo de vida: se cura más.'],
  62: ['corto', [3, 4, 4], 'W', 'El que se queda quieto es el clon. No gastes nada hasta ver dónde sale.'],
  157: ['largo', [3, 4, 4], 'Q', 'Con el tornado cargado, sal de su línea y aléjate de tus súbditos, que es por donde se mueve.', 'empuja'],
  777: ['largo', [2, 3, 3], 'E', 'Deja su cuerpo atrás y tiene que volver: espéralo ahí y pégale al llegar.'],
  83: ['largo', [3, 4, 5], 'W', 'Rompe el muro cuanto antes. No pelees con tumbas cerca y mata a los bichos si te ha marcado con la E.', 'empuja'],
  904: ['largo', [3, 4, 5], 'Q', 'El segundo golpe te levanta. Cambia golpes cuando la haya gastado y no le dejes cargar la pasiva.'],
  154: ['tanque', [2, 3, 4], 'E', 'Se ve cómo carga el salto: muévete de lado y se queda vendido.'],
};

/** Lo que solo pasa en ese cruce */
const CRUCES: Record<string, string> = {
  '39:19': 'De tus peores cruces: por debajo de media vida se cura mucho más. O lo bajas de golpe o te vas.', '39:54': 'De tus peores cruces: su E te quita velocidad de ataque. Cambios cortos y vete cuando la use.', '39:875': 'Cuanto más le pegas, más fuerte te da la W. Cuando la cargue, salta con la Q a un lado.', '39:240': 'Cuando se baja de la montura, pegándote la recupera. No le regales golpes: o lo rematas o te apartas.', '39:27': 'No lo persigas por el veneno: te lleva a donde quiere. Que venga él a la oleada.', '39:106': 'Su segundo mordisco seguido pega más y lo cura. Corta después del primero.', '39:48': 'Te quita ataque con el mordisco y se lo queda él. Cambio corto y fuera antes de que te dé otro.', '39:23': 'Guarda la E para cuando se le acabe la R.',
  '39:78': 'Su W te corta la Q. No entres saltando hasta que la gaste.', '39:114': 'Tu E es lo que quiere bloquear. Guárdala hasta ver su W.', '39:24': 'Con su E puesta, tus ataques no le hacen nada. Vete con la Q a un súbdito y vuelve luego.',
  '39:75': 'Pelea corto y pronto: si te marchita, se te acaba la velocidad de ataque.', '39:17': 'Ciego, tus golpes fallan aunque tengas la pasiva cargada. Espera.',
  '164:19': 'De tus peores cruces: por debajo de media vida se cura mucho más. Cambios cortos, sin rematarlo a lo loco.', '164:98': 'Su W para los golpes, y tu Q es un golpe. Espera a que se le acabe.', '164:17': 'Ciego, tu segunda Q falla. Contesta con la W hasta que se le pase.',
  '164:78': 'Su W te corta la E. Tienes toda la línea para esperar a que la gaste.', '164:114': 'Puede bloquearte la E y aturdirte. Úsala después de su W.', '164:24': 'Tu Q es un ataque: con su E puesta no le entra.', '164:92': 'Tu W con el borde de fuera la mantiene lejos entre entrada y entrada.',
  '777:19': 'De tus peores cruces: por debajo de media vida se cura mucho más. Vuelve con la E antes de que la pelea se alargue.', '777:41': 'Con la naranja se quita tu control. Que la gaste antes de tu R.',
  '777:114': 'Si te bloquea la tercera Q, el aturdido eres tú.', '777:39': 'Se junta contigo cuando quiere: guarda la E para salir, no para entrar.', '777:223': 'Tu E te salva de sus tres cargas: vuelve al cuerpo antes de la tercera.',
  '10:75': 'De tus peores cruces: si te marchita, pierdes velocidad y golpes. No te acerques a pegar si la tiene.', '10:54': 'De tus peores cruces: su E te quita velocidad de ataque. Pégale de lejos y guarda la R para la suya.', '10:39': 'Salta por los minions a punto de morir. No te quedes al lado de uno.', '10:84': 'Con el humo puesto no la puedes apuntar. Aléjate y vuelve cuando se quite.',
  '10:122': 'Tu R te hace invulnerable justo cuando va a tirar la suya. Guárdala para eso.', '10:23': 'Aléjate mientras dura su R: con tu alcance del 6 puedes esperar sin que te toque.', '10:157': 'Su muro para tus proyectiles. No gastes la Q hasta que lo haya puesto.', '10:17': 'La ceguera también te anula a ti. Farmea con la Q cuando te la meta.',
  '36:887': 'Tu peor cruce: dentro de su niebla no le entra la Q si tú estás fuera. Espera a que se le acabe y no alargues.', '36:39': 'Te gana cuanto más dure la pelea. Q de lejos, y no te quedes entre minions a punto de morir.', '36:23': 'Con la R no muere. Cuando la use, W y vete hasta que se le pase.', '36:266': 'Solo duele de verdad con la punta de la Q: pégate a él o sal del todo, nunca a media distancia.',
  '36:114': 'Puede bloquearte la Q. No la tires cuando se plante delante.', '36:157': 'Su muro te para la Q. Tírasela después.', '36:164': 'Tu pasiva se come el aturdido de su E: tenla lista y recoge el vial.', '36:58': 'Tu pasiva se come su aturdido. Con ella lista puedes contestarle.', '36:875': 'Tu pasiva se come su atracción si te aturde. Recoge el vial.', '36:48': 'Su R te roba vida y defensas. Desde el 6 no pelees sin torre cerca.',
  '82:238': 'Tu peor cruce. Guarda la W para su R: el golpe gordo llega al final.', '82:27': 'No lo persigas por el veneno. Que venga él, y E cuando pase cerca.', '82:887': 'Dentro de su niebla no le entra lo que tires desde fuera. Espera a que se le acabe.', '82:777': 'Con la E deja el cuerpo atrás y vuelve a él. Espérale ahí con la Q.', '82:19': 'Por debajo de media vida se cura mucho más. No entres en su terreno con poca vida.',
  '82:420': 'Llévatela con la R: sus tentáculos no entran.', '82:83': 'A tu R solo entráis los dos: tírasela a él y pelea sin su gente.', '82:2': 'Tira tu R antes que él la suya: con la suya puesta no te lo llevas.', '82:23': 'No gastes la R si aún tiene la suya: aguanta casi todo lo que dura.', '82:74': 'Con la R lo sacas de sus torretas. Hasta entonces, farmea.', '82:114': 'Puede bloquearte la E. Espera a su W para atraerla.',
};

const TRAMOS = ['Niveles 1 y 2', 'Niveles 3 a 5', 'Del 6 en adelante'];
const tipoDe = (c: number, f?: Ficha): Tipo => A_DISTANCIA.has(c) || ['marksman', 'mage'].includes(f?.roles[0] ?? '') ? 'lejos' : f?.roles[0] === 'tank' ? 'tanque' : f?.roles[0] === 'assassin' ? 'corto' : 'largo';

/** null si no se sabe: mejor eso que meterlo en el saco que no es */
export const tipoRival = (c: number, f?: Ficha): Tipo | null => RIVALES[c]?.[0] ?? (f || A_DISTANCIA.has(c) ? tipoDe(c, f) : null);

export function planDeLinea(x: { mio: number; rival: number; rol: Rol; socio?: number; sop?: number; partidas?: Partida[]; puuid?: string; fichas: Record<number, Ficha>; nombre: (c: number) => string }): Plan | null {
  if (x.rol === 'BOTTOM') return planDeBot(x);
  if (x.rol !== 'TOP' || !x.mio || !x.rival || x.mio === x.rival) return null;
  const yo = MIOS[x.mio], el = RIVALES[x.rival], ficha = x.fichas[x.rival];
  if (!yo && !el) return null;
  const tipo = el?.[0] ?? tipoDe(x.rival, ficha), w = cruceDe(x.mio, x.rival);
  const sesgo = w == null ? 0 : Math.max(-1, Math.min(1, (w - 50) / 3.5));
  const dif = yo && el ? yo.fuerza.map((f, i) => f - el[1][i] + sesgo * [.6, .8, 1][i]) : [];
  const tuyos = misTramos({ mio: x.mio, rival: x.rival, rol: x.rol, partidas: x.partidas ?? [], puuid: x.puuid ?? '' });
  const segun = (d: number) => d >= 1 ? 'pelea' as const : d <= -1.5 ? 'cuidado' as const : 'igual' as const;
  const tramos: Plan['tramos'] = (dif.length || tuyos ? TRAMOS : []).map((cuando, i) => {
    const d = dif[i] ?? 0, t = tuyos?.[i], que = segun(d + (t?.cambio ?? 0)), papel = segun(d);
    return { cuando, que, ...(t?.texto ? { tuyo: t.texto, ...(dif.length && papel !== que ? { papel } : {}) } : {}) };
  });
  let espera: Plan['espera'] = null;
  if (el) {
    const s = ficha?.habilidades?.[el[2]];
    espera = { tecla: el[2], nombre: s?.nombre ?? '', segundos: s && s.segundos >= 4 ? s.segundos : 0, texto: el[3] };
  }
  const pronto = tramos.slice(0, 2), mal = pronto.filter(t => t.que === 'cuidado').length, bien = pronto.filter(t => t.que === 'pelea').length;
  // quien va peor quiere la oleada cerca de su torre; quien va mejor, negarle o empujar según lo que quiera el otro
  let ola = '';
  if (x.mio === 10 || mal > bien) ola = el?.[4] === 'empuja' ? 'Te va a empujar: pega lo justo para que choque cerca de tu torre y farmea ahí.' : 'Déjala cerca de tu torre: último golpe y nada más. Así tiene que venir él, y tu jungla puede ayudarte.';
  else if (bien > mal) ola = el?.[4] === 'crece' ? 'Congélala cerca de tu torre: quiere farmear tranquilo, así que oblígale a pelear por cada súbdito.' : 'Empuja despacio, junta dos oleadas y estréllalas en su torre. Luego pon visión y vuelve a base.';
  else if (yo && el) ola = el[4] === 'crece' ? 'Aprieta pronto: si farmea gratis, luego te supera.' : 'Tenla en el centro o en tu lado y no la empujes sin visión del jungla.';
  return { mio: x.mio, rival: x.rival, tramos, espera, golpes: yo?.golpes[tipo] ?? '', combo: yo?.combo ?? '', cruce: CRUCES[`${x.mio}:${x.rival}`] ?? '', ola, momento: yo?.momento ?? '', conocido: !!el, propio: !!yo };
}
export const RIVALES_TOP = Object.keys(RIVALES).map(Number);
export const CON_PLAN = { mios: Object.keys(MIOS).map(Number), rivales: Object.keys(RIVALES).map(Number), cruces: Object.keys(CRUCES), tecla: (c: number) => RIVALES[c][2] };
