export type Rol = 'TOP' | 'JUNGLE' | 'MIDDLE' | 'BOTTOM' | 'UTILITY';
export type MiRol = 'TOP' | 'BOTTOM';
export type Metrica = 'csMin' | 'cs10' | 'oro15' | 'muertes' | 'muertesLinea' | 'muertesSolo' | 'kp' | 'dano' | 'vision';
export type Metas = Record<Metrica, number>;

export interface Partida {
  id: number; puuid: string; fecha: number; dur: number; cola: number;
  campeon: number; rival: number | null; rol: Rol | null;
  gana: boolean; k: number; d: number; a: number; cs: number;
  metricas: Record<Metrica, number | null>;
  /** lo mismo, de tu rival de línea; null si no lo hay */
  suyo?: Record<Metrica, number | null> | null;
  /** diferencia de oro con el rival de línea, minuto a minuto */
  oro: number[];
  muertes: { t: number; solo: boolean }[];
  /** los diez de la partida, para saber en qué rol se juega cada campeón */
  roles?: [number, Rol][];
  /** con qué acabó cada uno de los diez: campeón, rol, si ganó y objetos */
  builds?: [number, Rol, boolean, number[]][];
  /** qué habilidades subió cada uno: campeón, rol, si ganó, las tres primeras y el orden al máximo */
  subidas?: [number, Rol, boolean, string, string][];
  repaso?: Repaso;
  minutos?: Minutos;
  /** solo de ADC */ bot?: LineaBot;
}
/** Una muerte de los cuatro de abajo antes del 14. «por»: solo ellos dos, con jungla, con otro o la torre */
export interface Golpe { t: number; v: number; de: number[]; nuestro: boolean; yo: boolean; nivel: number; por: 'dos' | 'jungla' | 'otro' | 'torre' }
/** «niveles» son los minutos en que llegas al 3 y al 6; «oro», el de tu pareja menos el de la suya, por minuto */
export interface LineaBot { socio: number; sop: number; niveles: [number, number]; oro: number[]; golpes: Golpe[] }
/** Minions que llevas (y tu rival) al empezar cada minuto, y en qué segundos compras */
export interface Minutos { yo: number[]; rival: number[] | null; bases: number[] }
/** Un momento de la partida: cuándo, qué pasó y qué hacer. «peso» es lo que influye */
export interface Jugada { clave: 'torre' | 'pelea' | 'seguidas' | 'gank' | 'duelo' | 'pillado' | 'oro' | 'farmeo' | 'parado' | 'convertir' | 'seguro'; t: number; peso: number; texto: string; consejo?: string }
/** «hay» es false si el cliente no dio la línea de tiempo */
export interface Repaso { v: number; hay: boolean; mal: Jugada[]; bien: Jugada[]; /** todos los fallos, no solo los cinco que se enseñan */ total?: Partial<Record<Jugada['clave'], { n: number; peso: number }>> }
/** «desde» es la última partida antes de ponerlo; «meta», en cuántas de las últimas cinco no te tiene que pasar */
export interface Objetivo { clave: Jugada['clave']; desde: number; meta: number; antes: { falla: number; de: number } }
export interface Logro { rol: MiRol; clave: Jugada['clave']; fecha: number; antes: Objetivo['antes']; meta: number }
/** Una nota tuya en un minuto de la partida, en segundos */
export interface Marca { id: string; t: number; texto: string; tema: string }
/** «no» es que no tocaba o no se puede comprobar */
export interface Prueba { que: string; estado: 'bien' | 'mal' | 'no'; texto: string }
interface Encima { /** veces que tenía algo que enseñar, las que la ventana estaba puesta y las que lo tenías escondido */ toca: number; vista: number; oculto: number }
/** Lo que va haciendo la app durante una partida, para el chequeo */
export interface Apunte {
  fecha: number; version: string; /** de las que salen en el historial */ historial: boolean; /** la app se abrió con la partida empezada */ tarde?: boolean;
  /** lo que tenías puesto en Ajustes */ puesto: { runas: boolean; tienda: boolean; carga: boolean; overlay: boolean; compras: boolean; leerCs: boolean; grabar: boolean };
  draft?: { mio: number; rol: Rol | null; rival: number; socio: number; sop: number; rivales: [number, Rol][]; /** de cuántos campeones ha dado la maestría el cliente */ maestrias?: number };
  /** «real» es que el juego ha dado las posiciones */
  vivo?: { mio: number; rol: Rol | null; real: boolean; rival: number; socio: number; sop: number; rivales: [number, Rol, boolean][]; build: boolean; plan: boolean };
  runas?: { ok: boolean; texto: string; ids: number[]; aMano?: boolean; hechizos?: string[]; hechizosAMano?: boolean };
  llevas?: { runas: number[]; hechizos: string[] };
  tienda?: string; carga?: { vacia?: boolean; vista?: boolean; seg: number };
  /** de los otros nueve: leídos y ocultos */ jugadores?: { leidos: number; ocultos: number; mal: number };
  /** la ficha del rival: «bien», «oculto» o por qué no */ rival?: string;
  general?: Encima; objetos?: Encima; tocaba14?: boolean; recuerda?: boolean;
  cs?: { n: number; t: number; leidos: number; muestras: number };
  /** la clave del vídeo y, si falló, por qué */ toma?: string; video?: string;
  /** último segundo que dio el juego */ visto?: number; /** acabada, y cuánto duró */ fin?: number; acaba?: number;
}
export interface Diario { animo: number; error: string; nota: string }
/** «contexto» es lo que se le mandó al empezarla. «corte» es que la respuesta no está entera */
export interface Charla { fecha: number; contexto: string; turnos: { yo: boolean; texto: string; corte?: 'parado' | 'cortado' | 'largo' | 'rechazo' }[] }
export interface EstadoCoach { /** hay clave puesta */ clave: boolean; escribiendo: { clave: string; pregunta: string; texto: string } | null; gastado: number; tope: number; enPartida: boolean }
export interface Meta { id: string; rol: MiRol; metrica: Metrica; valor: number; veces: number }
export interface Rango { fecha: number; tier: string; division: string; lp: number; total: number }
export interface Pista { rol: Rol; rival?: number }
export interface Ajustes {
  metas: Record<MiRol, Metas>;
  carpeta: string;
  overlay: boolean;
  /** meter la build en la tienda del juego */
  tienda: boolean;
  /** meter las runas solas al bloquear campeón */
  runasSolas: boolean;
  /** la tarjeta de la pantalla de carga, y dónde va */
  carga: boolean;
  avisoPos: { x: number; y: number } | null;
  /** las imágenes a color, sin la trama de puntos */
  sinFiltro: boolean;
  /** en qué tecla va el Destello; vacío, donde ya lo tengas */
  flash: '' | 'D' | 'F';
  overlayPos: { x: number; y: number } | null;
  /** ponerse en primer plano cuando toca aceptar, banear o elegir */
  delante: boolean;
  /** tus dos roles al abrir una sala */
  puestos: [string, string];
  /** el overlay de objetos */
  compras: boolean;
  comprasPos: { x: number; y: number } | null;
  /** leer los CS de la pantalla, que el juego los da de 10 en 10 */
  leerCs: boolean;
  /** lo que se dice en voz alta, vacío es nada, y a qué volumen */
  voz: string[];
  vozVol: number;
  /** cuál de las naturales; -1, la de Windows */
  vozQuien: number;
  /** cómo de deprisa, en tanto por ciento, y si ya se han puesto los avisos nuevos */
  vozRitmo: number;
  vozMas: boolean;
  /** en tanto por ciento: de normal y mientras se mantiene Tab */
  opacidad: number;
  opacidadTab: number;
  /** lo que has quitado de los overlays, como «general.vision», y su tamaño en tanto por ciento */
  fuera: string[];
  tamanos: Record<'general' | 'objetos' | 'carga', number>;
  /** tus campeones, para recomendarte pick */
  pool: Record<MiRol, number[]>;
  /** los ADC de serie ya se han puesto una vez */
  adcPuestos: boolean;
  /** y los cuatro que vinieron después */
  adcMas: boolean;
  /** y Ashe, Sivir y Lucian */
  adcOtros: boolean;
  /** dejar que la app lleve la repetición al minuto: toca una línea de game.cfg */
  saltar: boolean;
  /** grabar las partidas para verlas en la app, y cuánto pueden ocupar entre todas, en GB */
  grabar: boolean;
  gigas: number;
  /** lo máximo al mes para el coach, en dólares */
  topeCoach: number;
  avisoOro: number;
  derrotas: number;
}
/** Un archivo de vídeo: «de» es el minuto de la partida, en segundos, en que empieza. Si te reconectas hay más de uno */
export interface Clip { archivo: string; de: number; dur: number; tam: number }
export interface Video { /** solo quedan tus muertes */ recortado?: boolean; fecha: number; /** no se borra solo */ fijo?: boolean; clips: Clip[] }
export interface Datos {
  puuid: string;
  partidas: Partida[];
  diario: Record<string, Diario>;
  notas: Record<string, string>;
  semana: Meta[];
  rangos: Record<string, Rango[]>;
  pistas: Record<string, Pista>;
  campeones: Record<string, { nombre: string; alias: string }>;
  /** roles recomendados por Riot, del primero al último */
  rolesRiot: Record<string, Rol[]>;
  /** la página de runas de la app en el cliente */
  paginaRunas: { id: number; nombre: string } | null;
  objetivos: Partial<Record<MiRol, Objetivo>>;
  logros: Logro[];
  /** tus notas en el vídeo, por partida */
  marcas: Record<string, Marca[]>;
  /** el plan de hoy: cuántas te has puesto y cuándo, y cuándo diste la sesión por acabada */
  sesion: { tope: number; puesta: number; cerrada: number };
  /** el lunes de la última semana cuyo resumen ya has visto */
  semanaVista: number;
  /** el último parche cuyos cambios ya has visto */
  parcheVisto: string;
  hechas: Hecha[];
  /** lo hablado con el coach: por partida, o «general» */
  charlas: Record<string, Charla>;
  /** lo que llevas gastado este mes, en dólares y a ojo */
  gastoCoach: { mes: string; dolares: number };
  /** por partida; las que no salen en el historial llevan una clave propia */
  videos: Record<string, Video>;
  chequeos: Record<string, Apunte>;
  /** cuentas de las que ya se ha mirado el historial entero */
  hondo: string[];
  ajustes: Ajustes;
}
/** «seguro» va de 0 a 100; «real» es que lo ha dicho el cliente, no la predicción */
export interface RivalDraft { campeon: number; rol: Rol; seguro: number; real: boolean }
export interface Draft { rol: Rol | null; mio: number; /** el support de tu equipo */ socio?: number; rivales: RivalDraft[]; aliados: number[]; /** los cinco tuyos por rol, tú incluido */ equipo?: Puesto[]; /** baneados entre los dos */ vetos?: number[]; fuera: number[]; turno: Turno | null; /** aún tienes que banear */ banea?: boolean; /** los que llevas puestos: tecla D y tecla F */ hechizos?: [number, number] }
/** Rivales que aún eligen antes y después de ti, y si ya has bloqueado */
export interface Turno { antes: number; despues: number; hecho: boolean }
export interface ParteNota { clave: 'maestria' | 'tier' | 'linea' | 'rival' | 'ciego' | 'equipo' | 'contra'; puntos: number; texto: string }
export interface Pick { campeon: number; puntos: number; partes: ParteNota[]; /** tu maestría y cuánto llena su barra. Sin ella es que el cliente no la ha dado */ maestria?: { nivel: number; puntos: number; barra: number }; tier?: Tier;
  /** por qué este y no otro de los tuyos */ porque: string; /** cómo se gana con él */ ganas: string; /** a ciegas, los rivales que peor le vienen y aún pueden salir */ ojo?: string }
/** Lo que le cambia a un campeón tuyo el parche. «pronto» es que aún hay pocas partidas; «poco», que casi no se juega; null, que no hay con qué comparar */
export interface Novedad { campeon: number; va: 'sube' | 'baja' | 'igual' | 'pronto' | 'poco' | null; antes: Tier | null; ahora: Tier | null;
  /** «mejor» es null si no se sabe */ riot: { texto: string; mejor: boolean | null }[]; objetos: { texto: string; mejor: boolean | null }[]; build: string; runas: string;
  /** las que pone la app ya no son las más usadas */ repasar: boolean; cambia: boolean }
/** «espera» es que Riot ya ha sacado el parche y aún no hay partidas; «compara», con cuál se compara */
export interface Novedades { parche: string; de: string; espera: boolean; compara: string; TOP: Novedad[]; BOTTOM: Novedad[] }
/** Dónde está en la tier list de su rol, cuánto gana y en qué % de partidas sale */
export interface Tier { letra: 'S+' | 'S' | 'A' | 'B' | 'C' | 'D'; puesto: number; de: number; gana: number; sale: number }
/** «fecha» es la última vez que lo jugaste */
export interface Maestria { nivel: number; puntos: number; fecha: number }
/** Uno de los tuyos en la selección: «cerrado» es que ya lo ha bloqueado */
export interface Puesto { campeon: number; rol: Rol; cerrado: boolean; yo?: boolean }
/** Lo que el cliente dice de un campeón. «aguante» y «cc» van de 0 a 3 */
/** Qué hacer cuando acaba la línea. «solo» es si te toca lateral; «reloj», a quién le conviene que dure */
export interface Despues {
  mio: number; solo: boolean; propio: boolean; porque: string; pico: string; como: string; pelea: string; ojo: string; suLateral: string; delante: string; detras: string;
  tramos: { cuando: string; sitio: string; texto: string; /** tu mejor momento */ fuerte: boolean; tuyo?: string }[];
  reloj: { que: 'vuestro' | 'suyo' | 'igual'; texto: string } | null;
  /** lo que dicen tus partidas */ tuyo: string[]; /** lo que enseña el overlay al acabar la línea */ recuerda: string;
}
export interface Ficha { dano: 'fisico' | 'magico' | 'mixto'; roles: string[]; aguante: number; cc: number; /** por tecla, P la pasiva; los segundos son los de nivel 1 */ habilidades?: Record<string, { nombre: string; segundos: number }> }
export interface Objeto { nombre: string; precio: number; tienda: boolean; final: boolean; icono: string; /** componentes */ de: number[] }
export interface PiezaBuild { id: number; nombre: string; precio: number; motivo: string; /** si lo has cambiado tú, el que iba ahí */ antes?: PiezaBuild }
/** Un objeto que puedes poner en un hueco. «no» es por qué no cabe */
export interface Opcion { id: number; nombre: string; precio: number; motivo: string; sugerido: boolean; no: string }
/** «coste» es lo que falta por pagar del objeto contando los componentes que ya llevas; «falta», lo que no cubre tu oro */
export interface Compra {
  id: number; nombre: string; precio: number; oro: number; coste: number; falta: number;
  /** lo que te da para comprar ya, en orden */
  comprar: { id: number; nombre: string; precio: number }[]; lleno: boolean;
  /** las piezas siguientes, con el oro que te falta para llegar a cada una comprando también las de antes */
  pasos: { id: number; nombre: string; precio: number; falta: number }[];
  consejo?: Consejo | null;
  /** otras piezas que también valen en lugar de la que toca */
  otras?: { id: number; nombre: string }[];
}
/** Lo que se sabe de tu rival de línea. Con el perfil oculto no se mira */
/** Uno de los diez, de un vistazo. «con» es cuántas de sus últimas «n» son con ese campeón */
export interface Jugador { campeon: number; rol: Rol | null; mio: boolean; /** eres tú */ yo?: boolean; rango: string; n: number; con: number; /** % que gana con él, si hay bastantes */ gana: number | null; notas: string[]; oculto?: boolean }
/** Qué habilidad subir: las primeras, el orden al máximo y los 18 niveles. «vistas» son las partidas de donde sale; 0 si viene de serie */
export interface Habilidades { campeon: number; empieza: string; maximo: string; orden: string; vistas: number }
export interface FichaRival { campeon: number; rango: string; /** partidas miradas */ n: number; frases: string[]; oculto?: boolean }
/** Un cambio que pide la partida, con el porqué */
export interface Consejo { de: { id: number; nombre: string }; a: { id: number; nombre: string }; porque: string }
/** Una build ya jugada: lo que te recomendaba y lo que cambiaste tú, de cuál a cuál */
export interface Hecha { partida: number; fecha: number; mio: number; rol: Rol; puesto: number[]; cambios: [number, number][] }
/** Una manera de hacerse un campeón. «mejor» es la recomendada en esta partida; «puesta», la que se está usando */
export interface Modo { id: string; nombre: string; para: string; motivo: string; mejor: boolean; puesta: boolean; uso?: number; gana?: number; tuyas: { n: number; g: number }; objetos: { id: number; nombre: string }[]; /** la clave y las dos de la segunda rama */ runas: string }
export interface Build {
  /** cuál de sus builds es, y todas */ variante?: string; modos?: Modo[];
  mio: number; rival: number; rol: Rol;
  salida: PiezaBuild[]; botas: PiezaBuild | null; /** cuántos objetos van antes de las botas mejoradas */ botasEn: number; pronto: PiezaBuild | null; 
  /** los que no se tocan, en orden, y después los que dependen de la partida, con por qué cambiarlos */
  core: PiezaBuild[]; variables: (PiezaBuild & { otras: PiezaBuild[] })[];
  /** los siguientes que mejor encajan, por si quieres cambiar alguno */ mas: PiezaBuild[]; /** has cambiado algo tú */ cambiada?: boolean; /** lo que ha aprendido de tus cambios */ aprendido?: string[];
  pide: string[]; vistas: number; conocidos: number; /** % del matchup contando tus partidas */ duelo?: number | null;
}
/** Cómo jugar la línea. Sin «propio» o sin «conocido» falta la mitad y se dice */
export interface Baneo { campeon: number; motivos: string[] }
/** Lo que sale de tus partidas en ese cruce o en los más parecidos */
/** Lo que sale en la pantalla de carga */
export interface Aviso { /** quién es el de delante */ rival?: { rango: string; texto: string }; /** fila a fila, el tuyo y el suyo */ todos?: { nombre: string; texto: string; yo?: boolean }[][]; titulo: string; objetivo: { nombre: string; regla: string } | null; peligro: string; /** abajo: cómo jugar con tu support */ con?: string; nota: string; ultima: string }
export interface Leccion { que: 'bien' | 'mal' | ''; texto: string; consejo: string }
export interface Plan {
  mio: number; rival: number; tramos: { cuando: string; que: 'pelea' | 'igual' | 'cuidado'; /** lo que te ha pasado a ti en ese rato */ tuyo?: string; /** lo que diría sin tus partidas, si cambia */ papel?: 'pelea' | 'igual' | 'cuidado' }[];
  espera: { tecla: string; nombre: string; segundos: number; texto: string } | null;
  golpes: string; combo: string; cruce: string; ola: string; momento: string; conocido: boolean; propio: boolean;
  /** solo abajo: tu support y el suyo, cómo jugar con uno y qué esperar del otro */
  bot?: { socio: number; sop: number; con: string; consejo: string; ojo: Plan['espera'] };
}
/** Un campeón tuyo, para estudiarlo sin partida */
export interface CruceGuia { rival: number; pct: number | null; nota: string; n: number; ganadas: number }
export interface Guia {
  campeon: number; rol: Rol; /** si tiene textos propios */ propia: boolean; es: string; ganas: string; combos: [string, string][]; evita: string[];
  teclas: { tecla: string; nombre: string; segundos: number; texto: string }[]; habilidades: Habilidades | null;
  /** tres tramos de línea y tres de después, del 1 al 5 */ fuerza: number[]; momento: string; pico: string; delante: string; detras: string; pelea: string;
  modos: Modo[]; media: number | null; parche: string; tier: Tier | null; peores: CruceGuia[]; mejores: CruceGuia[]; vistos: CruceGuia[]; /** los de la tabla: quién le hace daño y a quién se lo hace él */ counters: { malos: number[]; buenos: number[] };
  parejas: Record<'bien' | 'mal' | 'cuidado', { campeon: number; puntos: number }[]>; tuyas: { n: number; ganadas: number }; plan: Plan | null;
}
export interface Hechizo { id: number; nombre: string; motivo: string }
/** Las nueve en el orden del cliente: cuatro, dos y tres fragmentos. «riot» es que la base es la recomendada del cliente */
export interface Runas {
  mio: number; rival: number; riot: boolean; /** nombre que lleva en el cliente */ pagina: string; principal: { id: number; nombre: string }; segunda: { id: number; nombre: string };
  /** sin orden de teclas: eso va en Estado.teclas */
  hechizos: Hechizo[] | null;
  runas: { id: number; nombre: string }[]; motivos: Record<number, string>;
}
export interface Estado extends Omit<Datos, 'pistas' | 'rolesRiot'> {
  demo: boolean; conectado: boolean; nombre: string; fase: string;
  sincronizando: boolean; aviso: string; draft: Draft | null; build: Build | null; picks: Pick[]; novedades: Novedades | null; situacion: string; /** qué os falta y qué trae el rival */ lectura: { falta: string[]; suyo: string[] } | null; maestrias: Record<number, Maestria> | null; plan: Plan | null; despues: Despues | null; lecciones: Leccion[]; baneos: Baneo[]; runas: Runas | null; enRunas: string; mando: Mando; colas: number[]; /** tu rival de línea, solo en partida */ ficha?: FichaRival | null; /** los diez, solo en partida */ jugadores?: Jugador[]; habilidades?: Habilidades | null; /** solo en partida */ consejo?: Consejo | null; /** de qué parche son las cifras de los cruces */ cifras?: { parche: string; fecha: string }; /** hechizo de la D y de la F */ teclas: [number, number] | null; enTienda: string;
  /** la última partida repasada nada más acabar, y cómo va la repetición que has pedido */
  repasada: number; viendo: string; grabando?: boolean; moviendo?: boolean; /** Está Atomic Player */ player?: boolean; coach?: EstadoCoach; /** la voz natural: si está, y por dónde va la descarga */ locutor?: { que: 'no' | 'bajando' | 'abriendo' | 'lista' | 'falla'; pct: number }; version?: string; novedad?: string;
}
export interface Vivo {
  tiempo: number; cs: number; /** calculado con el oro, no leído */ aprox?: boolean; csMin: number; metaCs: number; difCs: number;
  oro: number; oroAlto: boolean; vision: number; visionParada: number | null;
  objetivos: { nombre: string; en: number }[];
  /** tu rival de línea, con lo mismo que sale en el marcador. Sus CS solo se saben por decenas; «objetos» es lo que valen los tuyos menos los suyos */
  rival?: { nombre: string; nivel: number; cs: number; objetos: number };
  /** tu objetivo, solo al empezar */
  recuerda?: string;
  /** la habilidad que toca, y si ya tienes el punto */ sube?: { tecla: string; ya: boolean } | null;
}
/** En qué está el cliente y qué puedes hacer desde aquí. «marcar» es que aún no te toca, pero puedes enseñar qué quieres */
export interface Mando {
  que: 'nada' | 'fin' | 'jugando' | 'sala' | 'cola' | 'aceptar' | 'banear' | 'elegir' | 'marcar' | 'listo';
  cola?: string; gente?: number; lider?: boolean; puede?: boolean; puestos?: [string, string]; /** segundos de penalización */ pena?: number;
  desde?: number; estimado?: number; respuesta?: 'si' | 'no' | '';
  accion?: number; marcado?: number; /** cuándo se acaba tu turno */ fin?: number; /** ya baneados o cogidos */ fuera?: number[];
}
export interface Fuente { borra(ruta: string): Promise<void>; get(ruta: string): Promise<any>; bin(ruta: string): Promise<Buffer>; put(ruta: string, cuerpo: unknown): Promise<void>; post(ruta: string, cuerpo: unknown): Promise<void>; patch(ruta: string, cuerpo: unknown): Promise<void> }
