import { mias } from './aprender';
import { deBot, notaBot, RIVALES_BOT, SUPS } from './bot';
import { cifras, conSop, contraSop, duelo, mediaDe, RIVALES_DE } from './cruces';
import { deDespues } from './despues';
import { habilidadesDe } from './habilidades';
import { deTop, notaTop, planDeLinea, RIVALES_TOP } from './linea';
import type { Ficha, Guia, Partida, Rol } from './tipos';

// Todo lo que se sabe de un campeón tuyo, junto y sin partida delante. Los textos están contrastados con las habilidades del parche 26.24 y con las guías de RiftMind

interface Mia { es: string; ganas: string; teclas: Record<'P' | 'Q' | 'W' | 'E' | 'R', string>; combos: [cuando: string, como: string][]; evita: [string, string, string] }
const GUIAS: Record<number, Mia> = {
  39: { es: 'Duelista de ritmo: entra y sale saltando por los minions. Fuerte pronto y a media partida; luego baja.', ganas: 'Sacando ventaja antes del 25 y cayendo sobre su tirador desde un lado.',
    teclas: { P: 'Con las cargas a tope pegas muchísimo más. Mira siempre cuántas llevas antes de entrar.', Q: 'Si mata al minion o el rival está marcado, la recuperas al momento. Es tu farmeo, tu cura y tu escape.', W: 'Quita mucho daño físico mientras la cargas. Para el golpe gordo del rival, no para hacer daño tú.', E: 'El aturdido lo decide todo. Pon la segunda cuchilla de forma que la línea lo cruce.', R: 'Marca a todos los que toca: cada marca es una Q gratis.' },
    combos: [['Cambio corto', 'Q a un minion que muera, golpes y Q a otro que quede lejos de él.'], ['A matar', 'Primera E, R, Q a él, segunda E y Q otra vez. Golpes entre salto y salto.'], ['Al irte', 'Deja un minion a un toque de morir: es tu próxima salida.']],
    evita: ['Pelear con la E gastada o fallada: sin ella, o ganas o mueres.', 'Saltar a un minion que él ya espera: te pega al caer.', 'Empujar por empujar: se la queda junto a su torre y no puedes ni acercarte.'] },
  164: { es: 'Entra y sale en línea; después, la que mejor juega sola en una lateral.', ganas: 'Cambios cortos hasta la Fuerza de trinidad. Luego, lateral y caer sobre su tirador.',
    teclas: { P: 'El escudo se come su respuesta. Cambia golpes cuando lo tengas, espera cuando no.', Q: 'La segunda, si la dejas cargar, es la que pega de verdad. Gasta la primera en un minion.', W: 'Solo cuenta el borde de fuera: frena, pega más y te cura. Muévete mientras sale para dejarlo en la punta.', E: 'Es tu entrada y tu única salida. Si la gastas para entrar, que sea a matar.', R: 'Encierra a uno y esquiva lo que venga mientras saltas.' },
    combos: [['Cambio corto', 'Primera Q a un minion, E, golpe, segunda Q cargada y te vas con la W.'], ['Sin muro cerca', 'Andando: golpe, Q, segunda Q y te vas con la velocidad que da.'], ['A matar', 'E con la W tirada en el aire, golpe, segunda Q y R si intenta irse.']],
    evita: ['Cambiar golpes sin el escudo de la pasiva: el bueno espera justo a eso.', 'Entrar con la E sin saber dónde está su jungla.', 'Empezar tú las peleas: espera a que gasten el control y entra de lado.'] },
  777: { es: 'Carry a melé: flojo hasta el primer objeto, enorme con dos.', ganas: 'Llegando igualado a los dos objetos y pillando a varios en fila con la R.',
    teclas: { P: 'Tu crítico sube más que el de los demás: con dos objetos ya decides peleas.', Q: 'Dos aciertos y la tercera te lanza y levanta. Llévala cargada cuando él vaya a farmear.', W: 'El escudo que te salva los cambios. Justo antes de que te pegue, no para limpiar la oleada.', E: 'Vuelves siempre a donde la usaste. Sirve para cambiar golpes, no para escapar.', R: 'Mejor detrás de un control tuyo o de tu equipo. Sola, se ve venir.' },
    combos: [['Cambio de golpes', 'Dos Q en minions, E hacia él, tercera Q, W, golpe y vuelves.'], ['A matar', 'Tercera Q para levantar, R encima, W y golpes. La E, para seguirlo.'], ['En pelea', 'Espera a que gasten lo gordo. Entonces E, R en fila y vuelta.']],
    evita: ['Usar la E para huir: te esperan en tu cuerpo.', 'Tirar la W o la tercera Q al aire: es cuando te entran.', 'Usar la E si vas a teleportarte: mientras dura no puedes.'] },
  10: { es: 'De las que más crecen del juego. Cambia en el 6, el 11 y el 16.', ganas: 'Llegando al 16 sin regalar muertes. A partir de ahí, la partida es tuya.',
    teclas: { P: 'Al 6 pegas de lejos, al 11 sueltas ondas y al 16 van siempre. Por eso el nivel vale más que el oro.', Q: 'Frena y le baja las defensas unos segundos: todo lo demás, dentro de ese rato.', W: 'Tu única salida. Gastarla en curarte es invitarle a entrar.', E: 'Tu siguiente golpe sale de lejos. Antes del 6 es como farmeas sin que te peguen.', R: 'Para salvarte o salvar a quien más pega. No es para hacer daño.' },
    combos: [['Cambio de golpes', 'Q, golpe, E y golpe, sin dejar que se le pase la Q.'], ['Farmeo antes del 6', 'E a los que no puedas coger de cerca. Si cuesta vida, déjalo ir y quédate a la experiencia.'], ['En pelea', 'Q al que tengas a tiro, golpe, E, un paso atrás y otra vez.']],
    evita: ['Morir por un minion: pierdes más experiencia de la que ganabas.', 'Irte de tu línea al 11 porque ya tienes ondas: el 16 vale mucho más.', 'Tirar la Q o la E a un muro de viento, a un escudo o a quien esté esquivando.'] },
  36: { es: 'Montaña de vida: se sufre del 2 al 6 y desde el 11 no hay quien te mueva.', ganas: 'Aguantando la línea sin morir. Luego, empujar una lateral hasta que manden a dos.',
    teclas: { P: 'Se come el primer control que te deje quieto y suelta un vial. Recógelo solo si cae lejos de él.', Q: 'Frena y quita más cuanta más vida tenga. Si le das, recuperas la vida que cuesta.', W: 'Guarda daño, sobre todo al principio. Úsala contra un golpe gordo y reactívala pegado a alguien.', E: 'Reinicia el golpe: siempre después de uno normal.', R: 'Cura según la vida que te falte: cuando ya hayas recibido, no al entrar.' },
    combos: [['Cambio de golpes', 'Q y, solo si le das, golpe, E, golpe y fuera.'], ['A matar', 'W primero, Q, golpe, E y golpe. Reactivas la W antes de que se aleje.'], ['Bajo torre', 'Deja que empuje él: último golpe y la Q para los que no alcances.']],
    evita: ['Tirar la Q a un minion que ya puedes coger andando: te cuesta vida.', 'Encender la W contra golpecitos: gasta vida y no guarda nada.', 'Pasar de tu oleada sin la R: no tienes ningún salto.'] },
  82: { es: 'Luchador sin saltos: quiere peleas largas contra uno solo. Flojo antes del 6, fuerte con dos o tres objetos.', ganas: 'En la lateral a media partida, llevándote a uno a tu reino cuando sois menos.',
    teclas: { P: 'Tres golpes o habilidades y se enciende: quemas y corres más. Ahí empieza tu pelea.', Q: 'Pega muchísimo más si le da solo a uno. Espera a que se separe de los minions.', W: 'Deja que se llene antes de usarla. Reactivada, cura.', E: 'Tu única forma de llegar o de quitarte a alguien. Fallada, te entran.', R: 'Uno contra uno y con parte de sus estadísticas. No la tires a quien tenga un escudo de hechizos.' },
    combos: [['Cambio de golpes', 'E, Q mientras viene y golpe: pasiva encendida. La W, para lo que te devuelva.'], ['A matar', 'E y R seguidas: la R lo frena y la garra entra seguro.'], ['Para quitártelo', 'E hacia atrás de ti: lo pasas de largo y te vas.']],
    evita: ['Q al montón de minions con él en medio: no le hace nada.', 'Gastar la E y la W a la vez y quedarte ahí.', 'Tirar la R bajo su torre: también pega dentro.'] },
  67: { es: 'Empieza floja y acaba siendo la que más pega. Nadie funde tanques igual.', ganas: 'Llegando viva a tres objetos y pegando siempre al que tengas delante.',
    teclas: { P: 'Corres más hacia ellos, no al irte. Cuidado con venirte arriba.', Q: 'Reinicia el golpe. Guárdala mientras tengan algo que esquivar.', W: 'Tres golpes seguidos al mismo. Si tocas un minion en medio, vuelves a cero.', E: 'También cuenta como golpe. Aturde solo si hay un muro detrás de él.', R: 'Ruedas invisible y más a menudo. Es lo que te deja jugar las peleas.' },
    combos: [['Cambio corto', 'Golpe, Q, golpe y golpe: tercera marca y fuera.'], ['Lo más rápido', 'Golpe, Q, golpe y E: la E pone la tercera marca y lo aparta.'], ['En pelea', 'Primero a los de delante, hasta que gasten el control. Luego R y a los blandos.']],
    evita: ['Rodar para coger un minion con su agarre listo.', 'La E en campo abierto: te paras y no aturde.', 'Huir rodando: si no vas a pegar, no te salva.'] },
  145: { es: 'De corto alcance: busca a uno solo, lo revienta y se va.', ganas: 'Evolucionando la Q pronto y cazando a quien se quede separado.',
    teclas: { P: 'A la quinta carga explota, y más cuanta menos vida le quede. El control de tu support también pone cargas.', Q: 'Los misiles se reparten: solo contra alguien sin minions al lado. Es lo primero que se evoluciona.', W: 'Dos cargas de golpe. En cuanto tu support sujete a alguien, sale segura.', E: 'Mientras carga no puedes pegar. Para salir, no para empezar.', R: 'Solo va hacia alguien con cargas. No cuentes con ella para huir.' },
    combos: [['Cambio corto', 'Golpe y Q desde un lado de la oleada, y te vas con la E.'], ['A matar', 'Golpe, Q, golpe, W, golpe, R y golpe nada más caer.'], ['Con su control', 'W en cuanto quede quieto, golpes y Q.']],
    evita: ['Tirar la Q al empezar la R: se va a los minions. Espera a caer.', 'Rodear la oleada si su support engancha: te cogen a ti.', 'Pelear largo contra uno de más alcance antes de evolucionar.'] },
  222: { es: 'Crece muchísimo y no tiene huida. Si cae el primero, caen todos.', ganas: 'Sobreviviendo a la línea y pegando desde lo más atrás posible.',
    teclas: { P: 'Con cada muerte o torre corres y pegas más rápido. Es la señal para ir hacia delante.', Q: 'Minigun para pegar seguido, cohetes para llegar lejos. Al cambiar pierdes la velocidad de la minigun: tarda tres golpes en volver.', W: 'Tu único freno, y se esquiva fácil al principio. También mira arbustos.', E: 'Tarda en armarse: a los pies de quien ya no se mueve, o de quien viene a por ti.', R: 'Pega más cuanto más lejos y menos vida tenga. Para rematar.' },
    combos: [['A matar', 'W, E por donde vaya a pasar, minigun mientras está sujeto y R.'], ['Desgaste', 'Cohete cuando salga a por un minion y vuelta a la minigun.'], ['Si te saltan', 'E a tus pies, atrás y a pegar.']],
    evita: ['Tirar la E o la W a quien puede moverse: la fallas y te quedas sin nada.', 'Seguir con cohetes cuando ya está encima: pegas muy lento.', 'Andar hacia arbustos sin visión.'] },
  81: { es: 'Fuerte desde el nivel 1 y con dos objetos. Vive de acertar la Q.', ganas: 'Desgastando antes de cada objetivo. Tu rato es a media partida.',
    teclas: { P: 'Cada habilidad que aciertas te hace pegar más rápido, igual al 1 que al 18. Cárgala en los minions antes de pelear.', Q: 'Se para en lo primero que toca. Muévete al lado de la oleada y tira por los huecos.', W: 'No hace nada sola: revienta con lo siguiente que le des. Bajo su torre, la torre te pega.', E: 'Tu única salida y tarda mucho en volver. Va sola a por el que tenga la W.', R: 'Al empezar una pelea con varios en fila: te carga la pasiva de golpe.' },
    combos: [['Cambio corto', 'Golpe, Q y golpe.'], ['Fuerte', 'W, E y Q, solo si ya han gastado el control y sabes dónde está su jungla.'], ['De lejos', 'W y Q cuando no haya minions en medio.']],
    evita: ['Tirar la Q a través de la oleada.', 'Saltar hacia delante en los primeros niveles.', 'Entrar después de fallar la Q: sin ella no haces daño.'] },
  804: { es: 'Mejor pronto de lo que parece y brutal en peleas largas. Sin la R no tiene huida.', ganas: 'Buscando pelea cada vez que tengas la R y farmeando cuando no.',
    teclas: { P: 'Tus críticos pegan de más: el crítico va primero.', Q: 'Se carga con golpes: uno por minion, dos por campeón. Dura poco, y al apagarse eres floja.', W: 'Cuesta mucho maná. Para empezar una pelea o para escapar, no para molestar.', E: 'Corres más. Solo con la R es un salto de verdad.', R: 'Mejora todo y deja la Q encendida. Tírala con la Q apagada.' },
    combos: [['Cambio corto', 'Golpe, Q, golpe y atrás.'], ['Antes del 6', 'W que acierte, E para llegar, golpe, Q y golpes. Mejor si ya va tocado.'], ['Con la R', 'R, golpes, E para seguirlo o apartarte y W si se escapa.']],
    evita: ['Encender la Q y luego la R: pierdes un golpe gratis.', 'Perseguir dentro de sus minions.', 'Saltar con la E sin mirar dónde acabas: al terminar la R no hay otro.'] },
  157: { es: 'De ADC juega a todo o nada con su support. Malo hasta el 3, muy bueno cuando alguien levanta.', ganas: 'Con un support que levante y con dos objetos: ahí decides tú las peleas.',
    teclas: { P: 'Moverte llena el escudo. Entra siempre con él lleno.', Q: 'Dos aciertos y la tercera es el tornado. Durante la E sale en círculo y al instante.', W: 'Para proyectiles, no rayos ni saltos. Con el muro puesto, pelea; sin él, atrás.', E: 'Solo hacia algo: sin minions no tienes cómo moverte.', R: 'Vale cualquiera que esté en el aire, lo levantes tú o los tuyos.' },
    combos: [['Cambio corto', 'E por un minion, golpe o Q y E de vuelta por otro.'], ['A matar', 'Dos Q cargadas, E entre minions, tornado durante el salto y R.'], ['Con tu support', 'Cuando levante a alguien, R directa.']],
    evita: ['Acercarte a por minions antes del 3: ahí te destrozan.', 'Entrar si su tirador aún tiene su salto.', 'Pelear con el muro gastado.'] },
  42: { es: 'Agresivo: quiere pelear al 3 y mandar con uno o dos objetos. Luego baja.', ganas: 'Sacando ventaja pronto y asediando con los cohetes.',
    teclas: { P: 'Parte de tus golpes es daño verdadero: también bajas tanques.', Q: 'Para castigar, no para limpiar: hasta el Segador de esencia el maná se acaba.', W: 'Entrar con ella es quedarte sin salida. Solo si va a morir.', E: 'Baja armadura y resistencia mientras le da. Es cuando tienes que pegar.', R: 'Cada tercer cohete es el grande. Guárdalo para empezar.' },
    combos: [['Cambio corto', 'Q, un golpe y atrás. La Q primero, que después la esquivan.'], ['A matar', 'W encima, E mientras vuelas, golpes y Q.'], ['Desde el 6', 'Ten el cohete grande listo antes de ir a por todas.']],
    evita: ['Seguir peleando cuando se apaga la E.', 'Entrar con la W antes de que gaste su huida.', 'Limpiar oleadas con la Q al principio.'] },
};
export const CON_GUIA = Object.keys(GUIAS).map(Number);

export function guiaDe(x: { mio: number; rol: Rol; rival?: number; fichas: Record<number, Ficha>; partidas: Partida[]; puuid: string; nombre: (c: number) => string }): Guia {
  const { mio, rol } = x, abajo = rol === 'BOTTOM', g = GUIAS[mio], linea = abajo ? deBot(mio) : deTop(mio), luego = deDespues(mio), hab = x.fichas[mio]?.habilidades ?? {}, l = mias(x);
  const nota = (r: number) => abajo ? notaBot(mio, r) : notaTop(mio, r);
  const cuenta = new Map<number, { n: number; ganadas: number }>();
  for (const p of l) if (p.rival) { const c = cuenta.get(p.rival) ?? { n: 0, ganadas: 0 }; c.n++; if (p.gana) c.ganadas++; cuenta.set(p.rival, c); }
  const cruce = (r: number) => ({ rival: r, pct: duelo(mio, r), nota: nota(r), ...(cuenta.get(r) ?? { n: 0, ganadas: 0 }) });
  const todos = [...new Set([...RIVALES_DE(mio), ...cuenta.keys()])].filter(r => r !== mio && ((abajo ? RIVALES_BOT : RIVALES_TOP).includes(r) || cuenta.has(r))).map(cruce);
  const con = todos.filter(c => c.pct != null).sort((a, b) => a.pct! - b.pct!);
  const sops = (f: (a: number, b: number) => number | null) => SUPS.flatMap(s => { const v = f(mio, s); return v == null ? [] : [{ campeon: s, puntos: v }]; }).sort((a, b) => b.puntos - a.puntos);
  const parejas = abajo ? sops(conSop) : [], enfrente = abajo ? sops(contraSop) : [];
  return {
    campeon: mio, rol, propia: !!g, es: g?.es ?? '', ganas: g?.ganas ?? '', combos: g?.combos ?? [], evita: g?.evita ?? [],
    teclas: g ? (['P', 'Q', 'W', 'E', 'R'] as const).map(t => ({ tecla: t, nombre: hab[t]?.nombre ?? '', segundos: hab[t]?.segundos ?? 0, texto: g.teclas[t] })) : [],
    habilidades: habilidadesDe(mio, rol, x.partidas), fuerza: [...linea?.fuerza ?? [], ...luego?.fuerza ?? []], momento: linea?.momento ?? '', pico: luego?.pico ?? '',
    delante: luego?.delante ?? '', detras: luego?.detras ?? '', pelea: luego?.pelea ?? '', media: mediaDe(mio), parche: cifras.parche,
    peores: con.slice(0, 6), mejores: con.slice(-6).reverse(), vistos: todos.filter(c => c.n >= 2).sort((a, b) => b.n - a.n).slice(0, 6),
    parejas: { bien: parejas.slice(0, 4), mal: parejas.slice(-4).reverse(), cuidado: enfrente.slice(-4).reverse() },
    tuyas: { n: l.length, ganadas: l.filter(p => p.gana).length },
    plan: x.rival ? planDeLinea({ mio, rival: x.rival, rol, partidas: x.partidas, puuid: x.puuid, fichas: x.fichas, nombre: x.nombre }) : null,
  };
}
