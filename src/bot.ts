import { conPeso, misTramos } from './aprender';
import { conSop, contraSop, cruceDe } from './cruces';
import type { Draft, Ficha, Leccion, Partida, Plan, Rol } from './tipos';

// La línea de abajo es un dos contra dos: manda más con quién vas y contra qué support que el cruce entre tiradores.
// Las habilidades y los enfriamientos los da el cliente; lo demás es criterio propio, no estadística

/** engancha: entra o agarra; pega: desgasta de lejos; protege: cura y escuda; mata: busca el todo o nada */
export type Estilo = 'engancha' | 'pega' | 'protege' | 'mata';
type Fuerza = [number, number, number]; // niveles 1-2, 3-5 y 6 en adelante, del 1 al 5
type Tecla = 'P' | 'Q' | 'W' | 'E' | 'R';
interface Mio { fuerza: Fuerza; combo: string; momento: string; con: Record<Estilo, string>; contra: Record<Estilo, string>; /** cuánto le viene bien cada tipo de support, de -4 a 4 */ bien: Record<Estilo, number>; mal: Record<Estilo, number> }

const MIOS: Record<number, Mio> = {
  67: { fuerza: [2, 3, 5], momento: 'La Hoja del rey arruinado y el nivel 6. Hasta ahí, llegar vivo ya es ganar.',
    combo: 'Golpe, Q y otros dos golpes seguidos al mismo: al tercero salta la W. La E, contra un muro o para quitarte a alguien de encima.',
    con: { engancha: 'Ve solo cuando él ya haya agarrado a alguien: Q hacia ellos, tres golpes y E si queda un muro detrás.', pega: 'Deja que desgaste él y farmea. Entra cuando el rival baje de media vida, no antes.', protege: 'Es tu mejor pareja: cambios de tres golpes en cuanto te ponga el escudo, y fuera.', mata: 'No le sigas en todas. Ve cuando puedas pegar tres veces seguidas al mismo.' },
    contra: { engancha: 'Guarda la E para el que entre: lo empujas y se acabó la jugada. No uses la Q hacia delante si aún tiene su agarre.', pega: 'Te pegan de más lejos, pero son blandos: cede algún minion y, en cuanto fallen lo suyo, Q y tres golpes.', protege: 'Su escudo se come tus cambios. Espera a que lo gasten y pega entonces. Sin prisa: no te van a matar.', mata: 'No gastes la E para hacer daño: es lo que te salva cuando salten.' },
    bien: { engancha: -1, pega: 0.5, protege: 1.5, mata: -1 }, mal: { engancha: 0.5, pega: 1.5, protege: -1, mata: 1 } },
  145: { fuerza: [3, 4, 4], momento: 'Cuando evolucione la Q. Desde ahí, si uno se queda solo, lo matas.',
    combo: 'Golpes hasta llegar a la quinta carga y Q cuando no haya minions cerca, para que todos los misiles vayan a él. La W, para añadir cargas a quien ya no se mueve.',
    con: { engancha: 'Su control también pone cargas. En cuanto agarre a alguien, W, golpes y Q.', pega: 'Tienes menos alcance que ellos. Usa la W cuando el suyo ya haya acertado y no fuerces cuerpo a cuerpo.', protege: 'No vais a matar pronto. Farmea, cambia golpes con su escudo puesto y espera a tu evolución.', mata: 'Ve con él al nivel 2 y 3: los dos sobre el mismo y se muere.' },
    contra: { engancha: 'Ponte detrás de los minions y guarda la E para alejarte. Si falla, contesta tú.', pega: 'No les regales vida: colócate a un lado de la oleada, nunca detrás de los minions que van a morir.', protege: 'Espera a que gaste el escudo y entonces entra con todo. Si lo tiene, no vayas.', mata: 'Si se te echan encima, Q al que esté solo: a esa distancia pegas tú más.' },
    bien: { engancha: 0, pega: 0.5, protege: -1.5, mata: 0.5 }, mal: { engancha: -1, pega: 1.5, protege: -1, mata: 1 } },
  222: { fuerza: [3, 3, 4], momento: 'El primer objeto y los Huracanes. Si llegas igualada, las peleas son tuyas.',
    combo: 'Carga la minigun con los minions y pégales con ella de cerca. Cohetes para llegar más lejos o darle a los dos. La E, a los pies de quien ya no se mueve.',
    con: { engancha: 'Cuando agarre, E justo encima y a pegar. Ten la minigun cargada antes de que lo intente.', pega: 'Empujad con los cohetes y que él desgaste. Ganáis por torre, no por matar.', protege: 'Farmea tranquila y pega con los cohetes cada vez que se acerquen a por un minion.', mata: 'Sigue solo si el objetivo está frenado: no tienes con qué perseguir ni con qué huir.' },
    contra: { engancha: 'No tienes huida: siempre con minions delante y la E guardada para tus pies cuando entren.', pega: 'Pega con los cohetes desde el borde y no te quedes quieta. Si te bajan a media vida, vuelve a base.', protege: 'Nadie te amenaza: empuja, castiga y coge las placas.', mata: 'Desde el nivel 2 juega un paso más atrás. Si entran, E entre tú y ellos antes de pegar.' },
    bien: { engancha: 0.5, pega: -1, protege: 0.5, mata: 0 }, mal: { engancha: 1, pega: 0.5, protege: -0.5, mata: 0.5 } },
  81: { fuerza: [3, 3, 3], momento: 'El Brillo y luego la Fuerza de trinidad. Con cada Q pegas el doble.',
    combo: 'W primero y Q después para que explote. La Q se para en los minions, así que muévete hasta tener hueco. La E, casi siempre para salir.',
    con: { engancha: 'En cuanto agarre: W, Q, golpe y Q. Entra con la E solo si el rival ya ha gastado lo suyo.', pega: 'Tu mejor pareja: entre los dos no les dejáis acercarse a farmear. Tirad a la vez.', protege: 'Cambios de una Q y atrás. No buscas matar: buscas llegar al Brillo sin perder vida.', mata: 'Ten la W preparada para cuando salte: marca y remata sin entrar tú.' },
    contra: { engancha: 'Tu E esquiva casi cualquier agarre, así que no la gastes para pegar. Sin ella, detrás de los minions.', pega: 'Tú también llegas lejos: tira Q entre los minions y no te quedes parado al farmear.', protege: 'Le cuesta más a él curar que a ti pegar: gástale el maná con Q sueltas.', mata: 'Cuando salte, E hacia atrás y a pegar mientras vuelve.' },
    bien: { engancha: -1, pega: 1.5, protege: -2, mata: 0.5 }, mal: { engancha: -1, pega: 1.5, protege: -0.5, mata: 0.5 } },
  804: { fuerza: [2, 3, 5], momento: 'El 6 y los dos primeros objetos. Con la R activa, la pelea es tuya.',
    combo: 'Pega para cargar la Q y actívala cuando puedas quedarte pegando un rato. W para frenar y E para colocarte. Con la R, la E pasa a ser un desplazamiento.',
    con: { engancha: 'Llega con la Q cargada en los minions. Cuando agarre, actívala y no pares de pegar.', pega: 'Tiene más alcance que tú: que castigue él y tú coge los minions.', protege: 'Con escudo y velocidad puedes quedarte pegando con la Q activa.', mata: 'Entra después, nunca a la vez. Antes del 6 no tienes con qué escapar.' },
    contra: { engancha: 'Hasta el 6 solo tienes la W para frenar y la E para correr. Minions delante y lejos de los arbustos.', pega: 'Te superan en alcance. Guarda la vida y acércate solo cuando hayan tirado lo suyo.', protege: 'Línea tranquila: crece y desde el 6 búscalos tú.', mata: 'W en cuanto salten y E hacia atrás. No actives la Q hasta que hayan gastado su entrada.' },
    bien: { engancha: 1, pega: -1.5, protege: 0.5, mata: 1 }, mal: { engancha: 1, pega: 0, protege: -0.5, mata: 1.5 } },
  157: { fuerza: [2, 4, 5], momento: 'Las Grebas, que te acortan la Q; el 6 con un support que levante, y el Arcoescudo.',
    combo: 'Carga dos Q en los minions, acércate con la E entre ellos y suelta el tornado. La R entra con cualquiera que esté en el aire, aunque lo levante tu support. Muévete con la E antes de pelear: así llenas el escudo de la pasiva.',
    con: { engancha: 'Si levanta a alguien, desde el 6 tu R entra sola. Entra con él, no antes.', pega: 'Encajáis mal: él quiere distancia y tú cercanía. Farmea y entra cuando el rival haya gastado sus frenos.', protege: 'Que te ponga el escudo justo cuando entres con la E. Cambios cortos y vuelve por los minions.', mata: 'Al nivel 1 sois flojos: aguanta. Desde el 3, todo o nada juntos. Avísale cuando tengas el tornado.' },
    contra: { engancha: 'Guarda el muro para su agarre: solo para lo que viaja, no a quien se te echa encima. Y no te muevas por minions que te lleven hasta él.', pega: 'Muy difícil al 1 y al 2: cede minions. Luego, el muro para sus proyectiles, pero dura poco. Entra justo después de que tiren lo gordo.', protege: 'No te pueden parar: tornado, entra y al de atrás. Es de tus mejores líneas.', mata: 'De cerca ganas tú si llevas el escudo de la pasiva cargado.' },
    bien: { engancha: -0.5, pega: 0.5, protege: 1.5, mata: 0 }, mal: { engancha: -1.5, pega: 1, protege: 1, mata: 0 } },
  42: { fuerza: [3, 4, 4], momento: 'El Segador de esencia y el nivel 6. Con los cohetes ya castigas de lejos.',
    combo: 'Q de lejos y golpe. Para pelear de verdad, E pegado a él, que le baja las defensas, y golpes. La W, para salir: entrar con ella es quedarse sin huida.',
    con: { engancha: 'Cuando agarre, acércate con la E encendida y Q. A esa distancia pocos te aguantan.', pega: 'Q a la vez que él y atrás. Desde el 6, cohetes cada vez que se acerquen a la oleada.', protege: 'Aprovecha su escudo o su velocidad para acercarte con la E y volver.', mata: 'Entra con él en los niveles 2 y 3: Q y E a la vez hacen mucho daño pronto.' },
    contra: { engancha: 'La W te saca de casi todo. Mientras la tengas puedes pegar; sin ella, detrás de los minions.', pega: 'Contesta con la Q y no te acerques con la E. Desde el 6 los cohetes igualan el alcance.', protege: 'Apriétale pronto: Q en cuanto gaste el escudo y E si te deja acercarte.', mata: 'Si saltan, E mientras retrocedes. Guarda la W hasta que hayan gastado el control.' },
    bien: { engancha: 0.5, pega: -1, protege: -0.5, mata: 1 }, mal: { engancha: 1, pega: -0.5, protege: -0.5, mata: 0.5 } },
};

/** Supports: [estilo, fuerza, tecla que decide, qué hacer si lo tienes en contra, qué hacer si va contigo] */
const SUPPORTS: Record<number, [Estilo, Fuerza, Tecla, string, string]> = {
  412: ['engancha', [4, 4, 4], 'Q', 'El gancho se para en los minions: ponte detrás de ellos. Si lo falla, tenéis un buen rato para pegarle.', 'No te adelantes a su gancho: ve cuando lo acierte. Y si te tira la linterna, púlsala.'],
  111: ['engancha', [4, 4, 5], 'Q', 'El ancla se para en los minions y también en los muros. No te pegues a él: su primer golpe te sujeta.', 'Con el ancla tienes tiempo de sobra: detrás vienen su golpe y su E. Pega desde el primer segundo.'],
  89: ['engancha', [4, 5, 5], 'E', 'Su espada atraviesa los minions: no te tapan. Sal de lado. Si la falla, no puede entrar.', 'Pégale al que ella marque: cada marca que revientas es daño gratis. A los niveles 2, 3 y 6 vais a matar.'],
  53: ['engancha', [3, 4, 4], 'Q', 'Un gancho y estás muerto, pero se para en los minions. No pises su lado de la oleada si no hay ninguno en medio.', 'Quita minions de en medio para que tenga hueco. Cuando traiga a uno, todo sobre él.'],
  497: ['engancha', [2, 4, 5], 'W', 'Se ve caer: sal del círculo y se queda vendido entre vosotros. Desde el 6, no estéis juntos.', 'Entra muy rápido y vuelve a ti. Pega a quien levante, y no te alejes para que pueda volver.'],
  12: ['engancha', [3, 4, 5], 'W', 'Te embiste desde lejos y luego te levanta. No te quedes entre él y su torre. Si gasta una de las dos, ya no hay jugada.', 'Espera a que levante con la Q. Desde el 6 puede aguantar la torre por ti: buscad a quien se quede bajo ella.'],
  201: ['protege', [4, 4, 4], 'Q', 'Si te da, tres golpes más de cualquiera te aturden. Aléjate hasta que se vaya la marca. Su escudo para tus proyectiles.', 'En cuanto acierte la Q, pega tú: tus golpes completan el aturdido. Cuando ponga el escudo, quédate detrás.'],
  526: ['engancha', [3, 4, 5], 'W', 'Salta desde el caballo y, a pie, es muy lenta. Sal de lado y pégale entonces.', 'Entra cuando caiga la W. Con la R os los junta: guarda lo que pegue en área.'],
  555: ['mata', [3, 5, 5], 'Q', 'Si la carga mucho rato, lanza el gancho: ponte detrás de los minions. Desde el 6 no juegues por debajo de media vida.', 'Tú bajas y él remata. Con su E aturde al volver: pega en ese momento.'],
  44: ['engancha', [3, 4, 4], 'E', 'El aturdido sale en línea y tarda: muévete de lado. Cuidado, que también sale desde su tirador.', 'Su E sale también desde ti si te ha puesto la W: colócate para que les dé.'],
  78: ['engancha', [3, 4, 4], 'E', 'Te clava contra los muros: juega por el centro de la línea. Y su W corta los saltos.', 'Llevad la pelea cerca del muro. Si os saltan, ponte dentro de su W.'],
  117: ['protege', [4, 4, 4], 'W', 'Te convierte en bicho y no puedes hacer nada. Pelea solo cuando la haya gastado.', 'Pega con su escudo puesto: su hada pega contigo. Pídele la W para ti cuando vayas a quedarte pegando.'],
  40: ['protege', [4, 3, 4], 'Q', 'El tornado corta tu entrada. Espera a que lo tire. Al principio desgasta mucho con la W.', 'Su escudo te da daño: pega justo cuando te lo ponga. Si saltan, quédate cerca y ella los echa.'],
  267: ['protege', [4, 4, 4], 'Q', 'La burbuja tarda en caer: muévete siempre. Si la falla, es vuestro momento.', 'Pega cuando te bendiga con la E: tus golpes frenan y así le entra la burbuja.'],
  16: ['protege', [3, 3, 3], 'Q', 'Si te da, se cura. Esquívala y se queda sin aguante. Id a por ella: es blanda y no huye.', 'Cambia golpes sin miedo a perder vida, que te la devuelve. Pero no os dejéis pillar: no tiene cómo pararlos.'],
  37: ['protege', [4, 3, 4], 'Q', 'Os desgasta sola a poco que os acerquéis. Es de papel: si la cogéis, muere. Desde el 6 os para a los dos.', 'Pega cada vez que ella pegue: su aura te da daño. No alarguéis si os entran.'],
  902: ['protege', [3, 3, 4], 'Q', 'Con el balón os echa si entráis. Haced que lo gaste primero.', 'Su W te da alcance y vida: quédate cerca del fuego y pega desde más lejos.'],
  350: ['protege', [2, 2, 4], 'Q', 'Mientras va subida no se la puede tocar: ve a por su tirador, que está solo. Pégale cuando se baje.', 'Es un uno contra dos: no te pongas a tiro de agarres. Crece y desde el 6 id juntos.'],
  43: ['pega', [5, 4, 3], 'Q', 'La Q se para en el primer minion, pero estalla y salpica. Ponte lejos de la oleada, no detrás.', 'Aprovecha los dos primeros niveles: es cuando más pegáis. Que tire la Q cuando no haya minions en medio.'],
  147: ['pega', [3, 4, 5], 'E', 'Si ya estás frenado, te sujeta. No os pongáis en línea: su R os coge a los dos.', 'Pega a quien ella sujete. Desde el 6, una R bien puesta es pelea ganada.'],
  888: ['protege', [3, 4, 5], 'Q', 'Te sujeta y te lanza. Sal de su línea y no os pongáis uno detrás del otro. Con su R os pegáis entre vosotros.', 'Pega a quien ella haya marcado. Si caes con su W puesta, sigue pegando: matar te salva.'],
  235: ['pega', [3, 3, 4], 'W', 'Si le da a alguien, sujeta a los de alrededor. No estéis juntos. Es frágil y no tiene huida.', 'Empieza ella con la W y tú sigues. Desde el 6 te escuda desde cualquier parte.'],
  99: ['pega', [4, 4, 4], 'Q', 'Sujeta a los dos primeros que toca: un solo minion delante no te salva. Cuando la falle, id a por ella.', 'Cuando sujete a uno, todo sobre él. Que la guarde también para el que salte sobre ti.'],
  63: ['pega', [4, 5, 5], 'Q', 'Solo aturde si ya estás ardiendo. Si te quema, sal de lado. No estéis pegados: su R rebota.', 'Hace el daño él solo: tú asegura los minions y remata.'],
  143: ['pega', [4, 5, 4], 'E', 'Las raíces atraviesan los minions. Muévete de lado y rompe las plantas de un par de golpes.', 'Pega a quien ella sujete, y quédate cerca de sus plantas si os entran.'],
  161: ['pega', [4, 4, 5], 'E', 'Su E os levanta y ahí os cae todo. Se ve en el suelo: sal enseguida. Sin ella, no puede pararos.', 'Que levante él y pega tú. Está vendido si le saltan: ponte entre los dos.'],
  101: ['pega', [3, 4, 5], 'E', 'La bola aturde al primero que toca, y vale un minion. No te quedes quieto al farmear.', 'Que desgaste él. Si os saltan, su E es lo único que tenéis: no la gastéis para pegar.'],
  25: ['pega', [3, 4, 4], 'Q', 'Se para en el primero que toca: con un minion delante no te llega. Si te da, son casi tres segundos quieto.', 'Pídele el escudo negro cuando vayas a entrar: no te pueden parar. Y pega a quien sujete.'],
  50: ['pega', [3, 4, 5], 'E', 'La garra sujeta a la vuelta, no a la ida. Aléjate de donde vaya a volver. Desde el 6 no peleéis pegados a él.', 'Pega a quien traiga. De cerca aguanta mucho: que vaya él delante.'],
  432: ['protege', [4, 4, 4], 'Q', 'Aturde si detrás de ti hay un muro u otro de los vuestros. Ponte en campo abierto.', 'Se irá a por campanas: juega atrás mientras falte. Cuando aturda, ve.'],
  26: ['protege', [3, 4, 4], 'Q', 'Con dos bombas seguidas te aturde. En cuanto lleves una, aléjate de los tuyos y de la otra.', 'Pega cuando aturda y usa su velocidad para entrar o salir. Desde el 6 te revive: puedes arriesgar.'],
  57: ['engancha', [3, 4, 4], 'W', 'Cuando te apunta ya no se esquiva. No te alejes de tu support. Y ojo con los arbustos: guarda ahí sus brotes.', 'Pega en cuanto se lance: sujeta seguro. Pasa por los arbustos con él.'],
  22: ['pega', [4, 4, 4], 'W', 'La andanada se para en los minions: quédate detrás. Desde el 6 su flecha es una pelea segura: ten algo para esquivarla.', 'Pega a quien ella frene. Desde el 6, espera a la flecha y ve con todo.'],
  80: ['mata', [5, 5, 3], 'W', 'Aturde seguro y desde el nivel 2. No te pongas a su alcance si no puedes contestar. Luego se queda sin nada.', 'Id a matar pronto: cada minuto que pasa vale menos. Cuando salte, todo sobre el mismo.'],
  518: ['pega', [3, 4, 5], 'E', 'Atraviesa los minions y sujeta más tiempo cuantos más toque. No te escondas detrás de ellos.', 'Pega a quien sujete. Desde el 6 puede entrar disfrazada: estate listo.'],
  223: ['engancha', [3, 4, 4], 'Q', 'Con tres golpes te sujeta. Que no te lleguen esas tres cargas: aléjate a la segunda.', 'Puede tragarte para salvarte: juega cerca de él. Pega a quien haya frenado.'],
  800: ['pega', [4, 4, 4], 'W', 'Devuelve los proyectiles. No tires nada gordo mientras tenga el escudo delante.', 'Pega a quien ella sujete con la E. Está sola si le saltan.'],
};

/** Tiradores y demás de abajo: [fuerza, tecla que hay que respetar, qué hacer] */
const TIRADORES: Record<number, [Fuerza, Tecla, string]> = {
  222: [[3, 3, 4], 'E', 'No tiene huida: solo la E para pararos. Cuando la gaste, el primero que la agarre la mata.'],
  145: [[3, 4, 4], 'P', 'A la quinta carga te revienta. Corta el cambio antes y quédate cerca de los minions, que reparten su Q.'],
  202: [[4, 4, 4], 'P', 'La cuarta bala pega muchísimo: aléjate. Y mientras recarga, ve a por él.'],
  81: [[3, 3, 3], 'E', 'Su Q se para en los minions. Cuando gaste la E, ya no tiene cómo escapar.'],
  51: [[5, 4, 3], 'W', 'Te supera en alcance. No pises las trampas: cada una es un golpe gordo. Sobrevive a la línea y luego baja mucho.'],
  22: [[4, 4, 4], 'W', 'Te frena con cada golpe. Detrás de los minions no te llega la andanada. No tiene huida.'],
  15: [[3, 3, 4], 'E', 'Su escudo se come una habilidad. Gástaselo con algo flojo antes del control bueno.'],
  21: [[4, 4, 5], 'Q', 'Rebota: si mata un minion, te da el doble. No te pongas detrás de uno a punto de morir. Guarda un control para cortar su R.'],
  18: [[4, 5, 4], 'E', 'Si te pone la bomba, aléjate: cada golpe la hace más gorda. No pelees bajo de vida, que salta y se le recarga.'],
  67: [[2, 3, 5], 'E', 'No te quedes con un muro detrás. Es floja al principio: castígala antes de la Hoja.'],
  96: [[2, 3, 4], 'W', 'Mientras le dura, pega de muy lejos. Retrocede y vuelve cuando se le acabe. No tiene huida.'],
  29: [[2, 3, 4], 'Q', 'Si desaparece, juega atrás: vuelve pegando más rápido. Al principio es flojo.'],
  429: [[4, 5, 4], 'E', 'Cada golpe te clava una lanza y luego las arranca todas. Corta pronto y no te vayas con muchas puestas.'],
  119: [[5, 5, 4], 'Q', 'Tiene que recoger las hachas: ve hacia donde caen. Al principio no le ganas un cara a cara.'],
  498: [[3, 4, 5], 'E', 'Las plumas del suelo vuelven y sujetan. Mira dónde están antes de pelear y sal de esa línea.'],
  360: [[3, 5, 5], 'W', 'Borra los proyectiles durante un momento. Espera a que la gire antes de tirar lo bueno. Quiere que os juntéis.'],
  895: [[2, 4, 5], 'W', 'Esquiva todos los golpes. Aléjate mientras le dure. Hasta que se acerque no hace nada: no la dejes farmear.'],
  221: [[3, 3, 4], 'E', 'Cruza muros con ella y se escapa. Cuando la gaste, es blanda.'],
  901: [[1, 2, 4], 'E', 'Al principio no hace daño: apriétale ya. Cuanto más dure la partida, peor.'],
  804: [[2, 3, 5], 'Q', 'Con ella activa pega más rápido y salpica. Retrocede hasta que se le acabe. Antes del 6 casi no puede huir.'],
  110: [[4, 4, 4], 'Q', 'Se ve cómo la carga: muévete de lado. No tiene huida. Desde el 6, no estéis pegados: su R pasa de uno a otro.'],
  42: [[3, 4, 4], 'W', 'Es su única huida. Si la usa para entrar, a por él.'],
  236: [[4, 5, 4], 'E', 'Entra, pega dos veces y sale. Contéstale cuando la haya gastado. Tiene poco alcance.'],
  523: [[3, 4, 5], 'P', 'Mira qué arma lleva: la verde pega de lejos, la morada te sujeta y la roja lo cura. No tiene huida.'],
  115: [[4, 4, 4], 'W', 'Es su única forma de apartaros. Cuando la gaste, entrad. Y cuidado con las placas: tira las torres muy rápido.'],
  157: [[2, 4, 5], 'Q', 'Al 1 y al 2 es flojo: castígalo ahí. Con el tornado cargado, aléjate de tus minions. Su muro para los proyectiles: espera a que lo ponga.'],
  235: [[3, 3, 4], 'W', 'Sujeta al que toca y a los de alrededor. No estéis juntos. No tiene huida.'],
  50: [[3, 4, 5], 'E', 'La garra sujeta a la vuelta. Desde el 6 no peleéis pegados a él.'],
  30: [[3, 4, 5], 'Q', 'Muévete sin parar y no le des solo a ti: a uno suelto le pega el doble. Al morir sigue tirando: aléjate.'],
  800: [[4, 4, 4], 'W', 'Devuelve los proyectiles. No tires nada gordo mientras tenga el escudo.'],
  45: [[2, 3, 5], 'E', 'Dentro de la jaula no toques el borde. Cuando la gaste, no tiene nada más para pararos.'],
  85: [[3, 4, 5], 'E', 'Con tres marcas te aturde. Aléjate a la segunda. Si entra corriendo, ya no puede salir.'],
};

/** Lo que solo pasa con esa pareja o en ese cruce: «mío+support» y «mío:rival» */
const PAREJAS: Record<string, string> = {
  '157+267': 'De tus mejores parejas ahora mismo: su burbuja y su ola dejan en el aire, y ahí entra tu R. Y su E te hace pegar más.',
  '157+412': 'Su E los desplaza y cuenta como levantar: desde el 6, ahí entra tu R. El gancho te da tiempo a llegar.', '157+78': 'Su R rápida levanta al que tenga delante: es tu R. Al muro, si puede.', '157+902': 'Su balón manda por los aires al que le da: tu R entra ahí. Y su R te quita el control de encima.', '157+57': 'Su Q aparta y levanta un momento: si lo haces rápido, entra tu R. Y tiene control de sobra para que llegues.', '157+223': 'Su W levanta al salir y te traga si sale mal: puedes entrar con más riesgo.',
  '157+111': 'Su Q y su R te dejan entrar: con la R levanta y tu R sale sola.', '157+12': 'Su Q levanta a los dos: es tu R desde el nivel 6.', '157+497': 'Su W levanta en área: tu R os coge a todos.', '157+526': 'Su W los levanta al caer: ten la R lista.', '157+53': 'Gancho y su E, que levanta: ahí entra tu R.', '157+40': 'Su tornado y el tuyo valen igual: con cualquiera entra tu R.', '157+117': 'Su R sobre ti levanta a los que tengas al lado: entra y pídesela.', '157+161': 'Su E levanta: es de los pocos de lejos con los que tu R entra sola.',
  '67+26': 'Con su velocidad llegas al tercer golpe y te vas. Si saltan, frena a quien venga.', '67+267': 'Su E hace que tus golpes frenen: nadie se va antes del tercero.', '67+902': 'Su W te da el alcance que te falta. Si te entran, su balón y tu E los echan a los dos.', '67+89': 'Ella sujeta y tú pegas tres veces: a los niveles 2 y 3 podéis matar.',
  '67+117': 'Con su W y su escudo te quedas pegando hasta el tercer golpe.', '67+16': 'Te devuelve lo que te quiten en cada cambio: alárgalos.', '67+40': 'Ella los aparta y tú también: a vosotros no se os entra.', '67+12': 'Él los empuja y tú los clavas: buscad un muro.',
  '145+526': 'Junta a varios: todos se llevan tu carga y tu R entra con cualquiera.', '145+53': 'A quien traiga, W a bocajarro y golpes: llega ya medio cargado.', '145+518': 'Lo que ella sujeta no se mueve: es tu W segura desde lejos. Desde el 6, tu R va detrás de la suya.', '145+12': 'Levanta y empuja: dos cargas sin que hagas nada. Desde el 6, ve con la R.', '145+267': 'Su burbuja carga tu pasiva y su E frena: alarga los cambios.',
  '145+111': 'Cada control suyo es una carga tuya: con ancla y golpe ya llevas dos.', '145+89': 'Encadena tres controles: llegas a la quinta carga casi sin pegar.', '145+412': 'Desde el 6, su gancho marca al objetivo y tu R te lleva hasta él.', '145+555': 'Lo que él sujeta, tú lo revientas. Desde el 6 no debería escaparse nadie bajo de vida.',
  '222+89': 'Ella sujeta y tú pones la E debajo. No te adelantes: pega con cohetes hasta que no puedan irse.',
  '222+201': 'Tu mejor pareja ahora mismo: sus marcas las completas tú con la minigun y su escudo te protege.', '222+412': 'Su linterna es la huida que no tienes. Pon la E donde caiga el gancho.', '222+117': 'Con su escudo y su velocidad, la minigun no se despega.', '222+111': 'Pon tu E debajo del que ancle: se come dos controles.', '222+99': 'Ella sujeta y tú pones la E debajo.',
  '81+432': 'De tus mejores parejas: cuando aturda, W y Q. Aguantas solo sin problema mientras él va a por campanas.', '81+161': 'Entre los dos los bajáis sin acercaros. Tira cuando él levante.', '81+143': 'Ella sujeta a través de los minions, que a ti te paran la Q: colócate de lado y tira.', '81+111': 'Tú no tienes con qué sujetar y él tiene de todo. Cuando ancle, W, Q y golpe.', '81+350': 'Os falta quien sujete: no busques pelea. Q de lejos y crecer.', '81+412': 'Su gancho aparta los minions de tu Q cuando acierta; si falla, no fuerces. Pégale de lejos.',
  '81+43': 'Entre su Q y la tuya no les dejáis tocar un minion. Apretad los dos primeros niveles.', '81+99': 'Si ella sujeta, tu W y tu Q entran seguro.', '81+89': 'Quien ella marque lo rematas con W y Q sin acercarte.',
  '804+44': 'Su aturdido sale también desde ti: con la Q activa pegas a quien se te acerque y lo para él.', '804+89': 'Ella sujeta y tú llegas con la Q cargada. Cada marca suya es daño gratis.', '804+526': 'Aguanta mucho en peleas largas, que es lo que quieres: junta a todos y tu Q salpica.', '804+235': 'Os falta quien os proteja: nada de peleas largas hasta el 6.', '804+800': 'De tus peores parejas: no te ayuda a quedarte pegando. Farmea y espera a los objetos.',
  '804+902': 'Su W te da alcance justo donde te falta.', '804+117': 'Con velocidad y escudo, la Q activa dura entera.', '804+201': 'Tu mejor pareja ahora mismo: su escudo te deja quedarte y sus marcas saltan enseguida con tu Q activa.',
  '42+37': 'Su aura y tu Q pegan juntas pronto. Cambios cortos todo el rato.', '42+57': 'Cuando se lance, ve con la E encendida: sujeta seguro.', '42+526': 'Te los junta: E y golpes, que bajas defensas a todos.', '42+412': 'Cuando agarre, W solo si hace falta para llegar: su linterna te saca.', '42+350': 'Os falta control: no uses la W para entrar, que nadie va a sujetar a nadie.',
  '42+267': 'Su E hace que tus golpes frenen, y así sale la burbuja.', '42+89': 'Ella sujeta y tú pones la E encima: a los niveles 2 y 3 matáis.', '42+53': 'Si trae a uno, enciende la E antes de que toque el suelo.', '42+111': 'Ancla y tu E pegado: baja defensas y no se mueve.',
};
const CRUCES: Record<string, string> = {
  '157:12': 'Tu peor support enfrente: si te acercas con la E, te levanta o te aparta. No entres hasta que gaste la Q y la W.', '157:526': 'De tus peores supports enfrente: si saltas, te espera encima. No entres hasta que se baje del caballo.', '157:78': 'Su W te corta la E. Espera a que la gaste.', '157:30': 'De tus peores cruces: tu muro no para su Q. Muévete sin parar y apártate cuando muera, que sigue tirando.', '157:45': 'Con la E entras tú solo en su jaula. Que la gaste antes.', '157:18': 'Si entras, su R te manda fuera. Entra a la segunda, no a la primera.', '157:67': 'Su E te clava contra el muro: entra por el centro de la línea.',
  '157:50': 'Tu peor cruce, vaya abajo o de support: de cerca se cura y aguanta más que tú. Muro a la garra, cambios cortos y sin pelear dentro de su R.', '157:895': 'De tus peores cruces: su W esquiva tus golpes y de cerca gana ella. Con la W puesta, aléjate; pelea cuando la haya gastado.', '157:429': 'Salta tanto que cuesta darle el tornado. Tu muro para sus golpes, pero la E la arranca igual: no te vayas con lanzas puestas.', '157:119': 'Tu muro le para las hachas y la R. Al 1 y al 2 ni te acerques; desde el 3, muro y encima de él.', '157:202': 'Guarda el muro para la cuarta bala o la R. Mientras recarga, E entre minions y a por él.',
  '157:498': 'Tu muro para las plumas cuando vuelven. Espera a que gaste la R: mientras dura no se la puede tocar.', '157:145': 'Tu muro le para la Q y la W. De cerca pega mucho: entra solo con el tornado.', '157:81': 'Le paras casi todo con el muro. Haz que gaste la E y entra con el tornado.', '157:360': 'Los dos paráis proyectiles, pero tu Q normal no lo es: cuando gire la W, pégale de cerca. Guarda el tornado.', '157:21': 'Tu muro para la R: se la corta entera hacia ese lado.', '157:901': 'Al principio no hace nada: ve a por él desde el 3. Más tarde te supera.', '157:267': 'Muévete siempre para que falle la burbuja. Cuando la falle, entra.',
  '157:412': 'Tu muro para el gancho.', '157:53': 'Tu muro para el gancho.', '157:111': 'Tu muro para el ancla.', '157:89': 'Tu muro para su espada.', '157:99': 'Tu muro para casi todo lo suyo, también la Q.', '157:25': 'Tu muro para su Q.', '157:51': 'Tu muro para su R y sus golpes.', '157:22': 'Tu muro para su flecha.', '157:161': 'Hasta el 6 no fuerces nada: te gana de lejos.', '157:201': 'Te aturde en cuanto entras a pegar. Espera a que falle la Q.',
  '67:117': 'Te convierte en bichito en cuanto entras. Espera a que gaste la W y entonces, tres golpes.', '67:40': 'Te aparta cada vez que entras. Que gaste el tornado antes de tu Q.', '67:111': 'Guarda la Q para su ancla, de lado. Si entra andando, E.', '67:201': 'Cuatro golpes con su marca y te aturde. Corta el cambio antes y no le pegues al escudo.', '67:110': 'Te gana de lejos. Guarda la Q para su flecha cargada, que se ve venir.',
  '67:523': 'Mira su arma: con la verde te pega de lejísimos. Entra cuando la cambie, que no tiene huida.', '67:22': 'Te frena con cada golpe y no la alcanzas. Entra solo cuando haya gastado la andanada, y guarda la Q para su flecha.', '67:42': 'Te castiga de lejos con la Q. Aguanta hasta la Hoja: si gasta la W, a por él.', '67:119': 'Al principio no le aguantas un cambio. Cede minions, y la E cuando vaya a recoger el hacha.', '67:360': 'Guarda la E para su R: si la mandas lejos, se la cortas. Pero espera a que haya girado la W, que la borra.', '67:18': 'Cuando salte con la bomba puesta, E y se queda a medias.', '67:157': 'De los que mejor llevas. Ojo: su muro te para los golpes y también la E.', '67:267': 'Guarda la Q para la burbuja: si la falla, es vuestro momento.',
  '67:51': 'Te saca mucho alcance. No le discutas los dos primeros niveles.', '67:412': 'Tu E le corta la entrada, y también si viene por la linterna.', '67:89': 'Empújala en cuanto llegue: si gastas la E antes, te mata.', '67:555': 'No escondas la vida baja: tu E no llega si ya te ha sujetado.', '67:235': 'Tu Q esquiva bien su W. Entra justo después.',
  '145:497': 'De tus peores supports enfrente: entra, levanta y se va. No estés pegada a tu support, o caéis los dos.', '145:201': 'Su escudo se come la Q y la W. Tíralas cuando lo haya gastado o desde otro lado.', '145:40': 'Te echa justo cuando caes con la R. Entra cuando haya gastado el tornado.', '145:30': 'De tus peores cruces: muévete sin parar, y si lo matas de cerca, aléjate, que sigue tirando.', '145:526': 'Si caes con la R en medio, te sujeta. Entra cuando ya se haya bajado del caballo.',
  '145:50': 'De tus peores cruces: quiere tenerte cerca y tú necesitas acercarte. W de lejos y nada de caerle encima con la R.', '145:895': 'Con la W esquiva tus golpes: E y aléjate hasta que se le pase.', '145:96': 'Mientras le dura la W te pega de más lejos. Cuando se acabe, entra: no tiene huida.', '145:498': 'Si entras, sus plumas te sujetan al volver. Mira dónde han caído antes de usar la R.', '145:360': 'Su W te borra la Q y la W. Espera a que la gire y entonces, la ráfaga.', '145:221': 'Te gana en los cambios largos. Cuando gaste la E, es tuya.', '145:119': 'Al principio pega mucho más que tú: coge minions con la Q y no aceptes el cara a cara.',
  '145:222': 'De cerca le ganas. Haz que gaste la E y entra.', '145:51': 'Te saca alcance: cógele los minions con la Q y espera al 6.', '145:117': 'No tires la R hasta que haya usado su W: te convierte al llegar.', '145:25': 'Su escudo negro impide que los tuyos pongan cargas con el control.',
  '222:432': 'Te aturde si hay algo detrás de ti: ni minions ni muros a la espalda.', '222:99': 'Su jaula atraviesa al primero: un solo minion delante no te tapa.', '222:161': 'Os saca alcance a los dos. Muévete después de cada cohete y no te quedes en su línea.',
  '222:119': 'Manda al principio y tú no tienes huida: cohetes desde el borde, y si hay que perder minions, se pierden.', '222:236': 'Entra y sale antes de que cargues la minigun. Espérale con la E puesta delante.', '222:18': 'Si te salta con la bomba puesta, E a tus pies. No pelees bajo de vida, que se le recarga el salto.', '222:21': 'Te castiga a través de los minions que van a morir: no te pongas detrás.', '222:15': 'Se come tu E o tu R con el escudo: espera a que lo gaste. Limpia igual de rápido que tú.', '222:29': 'Si desaparece, junto a tu support y con la E lista.',
  '222:53': 'Sin huida, un gancho es la muerte. Siempre un minion en medio.', '222:89': 'Tus minions no paran su espada. Pon la E a tus pies en cuanto salga.', '222:157': 'Su muro para tus cohetes y tu R. Usa la minigun cuando ya no lo tenga.', '222:115': 'Os empuja y os quita torres. No dejes que le salga gratis: cohetes desde el borde.', '222:555': 'Por debajo de media vida, vuelve a base aunque pierdas una oleada.',
  '81:497': 'De tus peores supports enfrente: salta encima en un instante. Guarda la E para cuando entre, no para pegar.', '81:99': 'Su jaula atraviesa al primero: un solo minion delante no te tapa. Guarda la E para esquivarla.', '81:161': 'De tus peores cruces: aguanta más lejos que tú. Tira la Q cuando acabe de lanzar lo suyo.',
  '81:110': 'Te gana de lejos. Guarda la E para su R, que te sujeta.', '81:901': 'Al principio no hace daño: apriétale con la Q ya, que luego te pasa por encima.', '81:15': 'Su escudo se come la Q. Tira la W primero para que lo gaste.', '81:96': 'Con su W puesta, atrás; cuando se acabe, Q sin parar.', '81:51': 'Te saca alcance con los golpes, no con la Q. Tírasela cada vez que se pare a farmear y no pises trampas.', '81:18': 'Si salta, E hacia atrás y a pegar mientras vuelve.',
  '81:157': 'De tus peores cruces: su muro te para Q y W. Farmea de lado y no pelees hasta que lo ponga.', '81:25': 'Si te sujeta sin E, no sales. Quédate detrás de un minion.', '81:360': 'Su W borra tu Q y tu W. Espera a que la gire.', '81:145': 'Con la E la dejas siempre sin llegar. Q entre los minions y fuera.',
  '804:800': 'Devuelve los proyectiles: no tires la W con su escudo delante.', '804:30': 'De tus peores cruces: quieta pegando con la Q eres su blanco ideal. Cambios cortos y siempre en movimiento.', '804:99': 'Su jaula atraviesa al primero: un solo minion delante no te tapa.',
  '804:29': 'De tus peores cruces: si desaparece, atrás. Castígalo pronto, que al principio es flojo.', '804:21': 'Te castiga a través de los minions. No te pongas detrás de uno que vaya a morir y espera a tu 6.', '804:901': 'Los dos escaláis: apriétale en los primeros niveles, que es cuando menos hace.', '804:15': 'De tus mejores cruces: gástale el escudo con la W y luego activa la Q.', '804:81': 'Quédate detrás de los minions y no te hace nada. Cuando gaste la E, a por él.', '804:498': 'No pelees encima de sus plumas. En una pelea larga en otro sitio, ganas tú.',
  '804:51': 'No le discutas los primeros niveles. Espera al 6.', '804:145': 'Se te echa encima desde el 6: guarda la R para ese momento.', '804:161': 'Te toca siempre primero. Muévete de lado y no te quedes a pegar.', '804:67': 'Te gana desde la Hoja: castígala antes.',
  '42:99': 'Te saca alcance, y su jaula atraviesa al primero: un solo minion delante no te tapa.', '42:161': 'Os saca alcance. Muévete de lado y no uses la W para entrar mientras tenga la E.', '42:432': 'Te aturde si hay algo detrás de ti: ni minions ni muros a la espalda.', '42:96': 'Mientras le dura la W te gana. Atrás, y a por él cuando se le acabe.',
  '42:901': 'Al principio le ganas: Q cada vez que se acerque. Si le dejas crecer, te supera.', '42:800': 'Devuelve los proyectiles: no tires la Q ni los cohetes con su escudo delante.', '42:360': 'De cerca le aguantas con la E, pero su W borra la Q y los cohetes: espera a que la gire.', '42:30': 'De tus peores cruces: te gana de lejos y al morir sigue pegando. No te quedes a rematarlo.', '42:115': 'Te gana de lejos. Usa la W para cruzar solo si ya ha gastado la suya.', '42:85': 'Le ganas de lejos: no dejes que se acerque gratis.', '42:67': 'Castígala pronto con la Q: luego te supera.',
};

export const estiloDe = (c: number, f?: Ficha): Estilo | null => SUPPORTS[c]?.[0] ?? (!c || !f ? null : f.roles.includes('tank') ? 'engancha' : f.roles[0] === 'support' ? 'protege' : f.roles[0] === 'assassin' || f.roles[0] === 'fighter' ? 'mata' : 'pega');
export const RIVALES_BOT = Object.keys(TIRADORES).map(Number);
export const CON_PLAN_BOT = { mios: Object.keys(MIOS).map(Number), supports: Object.keys(SUPPORTS).map(Number), tiradores: RIVALES_BOT, parejas: Object.keys(PAREJAS), cruces: Object.keys(CRUCES) };

/** Lo que suma o resta cada support a tu campeón, para recomendar pick */
export function encaje(mio: number, socio: number, sop: number, F: Record<number, Ficha>, nombre: (c: number) => string) {
  const yo = MIOS[mio], a = estiloDe(socio, F[socio]), b = estiloDe(sop, F[sop]), r: { clave: 'equipo' | 'contra'; puntos: number; texto: string }[] = [];
  if (!yo) return r;
  if (a) { const c = conSop(mio, socio), x = c == null ? yo.bien[a] : Math.max(-5, Math.min(5, c * 1.4)); r.push({ clave: 'equipo', puntos: x, texto: `${x > 0 ? 'Encaja con' : 'No encaja con'} ${nombre(socio)} en línea` }); }
  if (b) { const c = contraSop(mio, sop), x = c == null ? yo.mal[b] : Math.max(-4, Math.min(4, c)); r.push({ clave: 'contra', puntos: x, texto: `${x > 0 ? 'Lleva bien la línea' : 'Sufre en línea'} contra ${nombre(sop)}` }); }
  return r;
}

/** Los dos supports de una partida guardada: el tuyo y el de enfrente */
export function supports(p: Partida): { socio: number; sop: number } {
  const l = (p.builds ?? []).filter(b => b[1] === 'UTILITY');
  return { socio: l.find(b => b[2] === p.gana)?.[0] ?? 0, sop: l.find(b => b[2] !== p.gana)?.[0] ?? 0 };
}
/** Cómo te va en línea con ese support y contra el otro */
export function leccionesBot(x: { mio: number; partidas: Partida[]; puuid: string; socio: number; sop: number; nombre: (c: number) => string }): Leccion[] {
  const mias = x.partidas.filter(p => p.puuid === x.puuid && p.rol === 'BOTTOM'), r: Leccion[] = [];
  const di = (l: Partida[], que: string, consejo: string) => {
    if (l.length < 2) return;
    const w = conPeso(l, p => p.gana ? 1 : 0).media, con = l.filter(p => p.metricas.muertesLinea != null), mueren = con.length ? con.reduce((s, p) => s + p.metricas.muertesLinea!, 0) / con.length : 0, mal = w <= .4 || mueren >= 2;
    r.push({ que: mal ? 'mal' : w >= .6 ? 'bien' : '', texto: `${que} ganas ${l.filter(p => p.gana).length} de ${l.length}${con.length ? `, con ${mueren.toLocaleString('es-ES', { maximumFractionDigits: 1 })} ${mueren === 1 ? 'muerte' : 'muertes'} en línea de media` : ''}.`, consejo: mal ? consejo : '' });
  };
  if (x.sop) di(mias.filter(p => supports(p).sop === x.sop), `Contra ${x.nombre(x.sop)} de support`, SUPPORTS[x.sop]?.[3] ?? '');
  if (x.socio) di(mias.filter(p => supports(p).socio === x.socio), `Con ${x.nombre(x.socio)} de support`, SUPPORTS[x.socio]?.[4] ?? '');
  return r;
}

const TRAMOS = ['Niveles 1 y 2', 'Niveles 3 a 5', 'Del 6 en adelante'];
export function planDeBot(x: { mio: number; rival: number; rol: Rol; socio?: number; sop?: number; partidas?: Partida[]; puuid?: string; fichas: Record<number, Ficha>; nombre: (c: number) => string }): Plan | null {
  const { mio, rival, socio = 0, sop = 0 } = x;
  if (x.rol !== 'BOTTOM' || !mio || !rival && !socio && !sop) return null;
  const yo = MIOS[mio], el = TIRADORES[rival], S = SUPPORTS[socio], E = SUPPORTS[sop], a = estiloDe(socio, x.fichas[socio]), b = estiloDe(sop, x.fichas[sop]);
  if (!yo && !el && !S && !E) return null;
  const mia = yo?.fuerza ?? TIRADORES[mio]?.[0];
  // sin los dos tiradores no se sabe quién manda; al support que falta se le da lo normal
  const dif = mia && el ? mia.map((f, i) => (f + (S?.[1][i] ?? 3.5) - el[0][i] - (E?.[1][i] ?? 3.5)) * .75) : [];
  const pct = rival ? cruceDe(mio, rival) : null, /* ganar partidas dice poco de los primeros niveles */ sesgo = Math.max(-1.2, Math.min(1.2, ((pct ?? 50) - 50 + (contraSop(mio, sop) ?? 0) + (conSop(mio, socio) ?? 0) * .5) / 3.5));
  const tuyos = rival ? misTramos({ mio, rival, rol: 'BOTTOM', partidas: x.partidas ?? [], puuid: x.puuid ?? '' }) : null;
  const segun = (d: number) => d >= 1 ? 'pelea' as const : d <= -1 ? 'cuidado' as const : 'igual' as const;
  const tramos: Plan['tramos'] = (dif.length || tuyos ? TRAMOS : []).map((cuando, i) => {
    const d = (dif[i] ?? 0) + sesgo * [.5, .8, 1][i], t = tuyos?.[i], que = segun(d + (t?.cambio ?? 0)), papel = segun(d);
    return { cuando, que, ...(t?.texto ? { tuyo: t.texto, ...(dif.length && papel !== que ? { papel } : {}) } : {}) };
  });
  const clave = (c: number, tecla: string, texto: string) => { const s = x.fichas[c]?.habilidades?.[tecla]; return { tecla, nombre: s?.nombre ?? '', segundos: s && s.segundos >= 4 ? s.segundos : 0, texto }; };
  const pronto = tramos.slice(0, 2), mal = pronto.filter(t => t.que === 'cuidado').length, bien = pronto.filter(t => t.que === 'pelea').length;
  const ola = mal > bien ? b === 'engancha' || b === 'mata' ? 'Que choque cerca de vuestra torre, con minions siempre entre su support y tú. Si os empujan, mejor: así viene vuestro jungla.' : 'Cede la oleada antes que la vida. Bajo la torre farmea con calma y no contestes a cada golpe.'
    : bien > mal ? a === 'pega' ? 'Empujad desde el principio: subid antes al 2 y desgastadlos bajo su torre. Con visión en el río.' : a === 'engancha' || a === 'mata' ? 'Subid antes al 2 y buscad la pelea ahí. No la metáis en su torre: tu support necesita sitio para entrar.' : 'Tenedla en el centro y castigad cada minion que quieran coger.'
    : 'Pelead por subir antes al 2: quien llega primero manda. Luego, en el centro y sin empujar sin visión.';
  const cruce = [socio && PAREJAS[`${mio}+${socio}`], sop && CRUCES[`${mio}:${sop}`], rival && CRUCES[`${mio}:${rival}`]].filter(Boolean).join(' ');
  return { mio, rival, tramos, espera: el ? clave(rival, el[1], el[2]) : null, golpes: b && yo ? yo.contra[b] : '', combo: yo?.combo ?? '', cruce, ola: tramos.length ? ola : '', momento: yo?.momento ?? '', conocido: !!el || !rival, propio: !!yo,
    bot: { socio, sop, con: a && yo ? yo.con[a] : '', consejo: S?.[4] ?? '', ojo: E ? clave(sop, E[2], E[3]) : null } };
}
/** El support de tu equipo: el que diga el cliente o, si no lo dice, el que más pinta tiene */
export const socioDe = (d: Draft | null, elegido: number) => elegido || d?.socio || 0;
export const sopDe = (d: Draft | null, elegido: number) => { const x = d?.rivales.find(r => r.rol === 'UTILITY'); return x?.real ? x.campeon : elegido || x?.campeon || 0; };
