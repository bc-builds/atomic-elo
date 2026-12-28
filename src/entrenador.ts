import { Almacen } from './almacen';
import { POOL } from './pool';
import { leerRango, lunes, ordenarPool } from './analisis';
import { type Entrada, armar, conjuntos, leerFicha, leerObjetos } from './build';
import { botasGratis, calzadoMagico, comprar } from './compra';
import { lecciones, malRato, mias, miDuelo } from './aprender';
import { avisar } from './aviso';
import { chequear, enTexto, GUARDA } from './chequeo';
import { planDespues } from './despues';
import { LINEA } from './fases';
import { leccionesBot, RIVALES_BOT, socioDe, sopDe } from './bot';
import { recomendarBaneos } from './baneos';
import { planDeLinea, RIVALES_TOP, tipoRival } from './linea';
import { CLAVES } from './metricas';
import { COLAS, leerPartida } from './partida';
import { aplicar, cambiar, opcionesDe, pega, type Cambio } from './cambios';
import { colasAbiertas, leerMando, mandar, PUESTOS } from './mando';
import { costumbres, hecha } from './costumbre';
import { metasDeElo } from './elo';
import { mirarRival, mirarTodos } from './rival';
import { habilidadesDe, subirAhora } from './habilidades';
import { AVISOS, Voz } from './voz';
import { aconsejar, Consejero, seguir, verRivales } from './viva';
import { cifras, cruceDe } from './cruces';
import { novedades } from './novedades';
import type { Fuentes } from './coach';
import { guiaDe } from './guias';
import { traerMaestria } from './maestria';
import { candidatos, lectura, recomendar, situacion } from './picks';
import { cuantas, enSesion } from './sesion';
import { crear, esFallo, FALLOS, progreso, revisar, veces, type Fallo } from './objetivo';
import { apuntar, limpiar, registro } from './registro';
import { foco, VERSION } from './repaso';
import { Calzado } from './calzado';
import { CAPAS, deFormulario, NOMBRES, sale, type NombreCapa } from './capas';
import { permitir, verEn, type Reproductor } from './repeticion';
import { colocar, iguales, leerHechizos, ponerHechizos, puestos, type DatosHechizos } from './hechizos';
import { buscarPagina, importar, leerRunas, mismas, recomendarRunas, type DatosRunas } from './runas';
import { TEMAS } from './semana';
import { aRol, contar, repartir, rivalDe } from './roles';
import type { FichaRival, Habilidades, Jugador, Mando, Apunte, Aviso, Baneo, Build, Compra, Despues, Draft, Estado, Ficha, Fuente, Leccion, Maestria, Objeto, Meta, Metrica, MiRol, Partida, Pick, Plan, Puesto, Rol, Runas, Turno, Vivo } from './tipos';
import { draftDe, enGrieta, pistaDe, Seguidor, rivalEnVivo, yoEnVivo } from './vivo';

const EN_JUEGO = ['GameStart', 'InProgress', 'Reconnect'];
const HISTORIAL = 200, SIEMPRE = 60, PAGINA = 20;

/** El support de los tuyos. Si el cliente no da las posiciones, solo si se ve claro */
export function socioEn(otros: { campeon: number; real: Rol | null }[], vistas: ReturnType<typeof contar>, riot: Record<string, Rol[]>): number {
  const x = otros.length > 4 ? undefined : repartir(otros, vistas, riot).find(r => r.rol === 'UTILITY');
  return x && (x.real || x.seguro >= 50) ? x.campeon : 0;
}

export function leerDraft(j: any, vistas: ReturnType<typeof contar>, riot: Record<string, Rol[]>): Draft {
  const yo = j.myTeam?.find((p: any) => p.cellId === j.localPlayerCellId);
  const ids = (l: any[] = []) => l.map(p => p.championId).filter((x: number) => x > 0);
  const vetos = [...(j.bans?.myTeamBans ?? []), ...(j.bans?.theirTeamBans ?? [])].filter((x: number) => x > 0);
  // el campeón que marcas en tu turno sin bloquearlo solo sale en tu acción de elegir
  const marcado = (j.actions ?? []).flat().filter((a: any) => a.type === 'pick' && a.actorCellId === j.localPlayerCellId && a.championId > 0).at(-1)?.championId;
  const otros = (j.myTeam ?? []).filter((p: any) => p !== yo).map((p: any) => ({ campeon: p.championId || p.championPickIntent || 0, real: aRol(p.assignedPosition) })).filter((p: any) => p.campeon > 0);
  const elige = (p: any) => (j.actions ?? []).flat().find((a: any) => a.type === 'pick' && a.actorCellId === p?.cellId), mio = yo?.championId || marcado || yo?.championPickIntent || 0, miRol = aRol(yo?.assignedPosition);
  const cerrados = new Set((j.myTeam ?? []).filter((p: any) => p.championId > 0 && elige(p)?.completed !== false).map((p: any) => p.championId));
  // tú solo entras si se sabe tu rol: sin él, colocarte sería adivinar
  const equipo: Puesto[] = repartir([...otros, ...(yo && miRol ? [{ campeon: mio, real: miRol }] : [])], vistas, riot).map(r => ({ campeon: r.campeon, rol: r.rol, cerrado: cerrados.has(r.campeon), ...(miRol && r.rol === miRol ? { yo: true } : {}) }));
  return { rol: miRol, equipo, vetos: [...new Set<number>(vetos)], socio: socioEn(otros, vistas, riot), mio,
    aliados: (j.myTeam ?? []).filter((p: any) => p !== yo).map((p: any) => p.championId || p.championPickIntent || 0).filter((x: number) => x > 0),
    // desde el parche 27.1 el cliente enseña los roles rivales en los últimos segundos: si vienen, mandan
    rivales: repartir((j.theirTeam ?? []).filter((p: any) => p.championId > 0).map((p: any) => ({ campeon: p.championId, real: aRol(p.assignedPosition) })), vistas, riot),
    fuera: [...new Set([...vetos, ...ids(j.theirTeam), ...ids(j.myTeam?.filter((p: any) => p !== yo))])], turno: leerTurno(j), banea: (j.actions ?? []).flat().some((a: any) => a.type === 'ban' && a.actorCellId === j.localPlayerCellId && !a.completed), ...(yo?.spell1Id > 0 && yo?.spell2Id > 0 ? { hechizos: [yo.spell1Id, yo.spell2Id] as [number, number] } : {}) };
}

/** Los picks van por tandas: los rivales de la tuya o posteriores no los ves antes de elegir */
export function leerTurno(j: any): Turno {
  const tandas: any[][] = (j.actions ?? []).map((t: any[]) => t.filter(a => a.type === 'pick')), yo = tandas.findIndex(t => t.some(a => a.actorCellId === j.localPlayerCellId));
  const vistos = (j.theirTeam ?? []).filter((p: any) => p.championId > 0).length;
  if (yo < 0) return { antes: 0, despues: 5 - vistos, hecho: false };
  const faltan = (l: any[][]) => l.flat().filter(a => !a.isAllyAction && a.actorCellId !== j.localPlayerCellId && !j.myTeam?.some((p: any) => p.cellId === a.actorCellId) && !a.completed).length;
  return { antes: faltan(tandas.slice(0, yo)), despues: faltan(tandas.slice(yo)), hecho: !!tandas[yo].find(a => a.actorCellId === j.localPlayerCellId).completed };
}

interface Opciones {
  almacen: Almacen; demo: boolean;
  buscar: () => Fuente | null;
  vivo: () => Promise<any>;
  cambia: () => void;
  /** traer la app delante: te toca hacer algo en el cliente */
  alFrente?: (que: Mando['que']) => void;
  overlay: (v: Vivo | null) => void;
  /** lo dice en voz alta */
  decir?: (texto: string) => void;
  /** los CS que se ven en la pantalla, si se pueden leer */
  pantalla?: (api: number) => number | null;
  compras: (c: Compra | null) => void;
  /** la tarjeta de la pantalla de carga */
  carga?: (a: Aviso | null) => void;
  /** graba la partida: se le llama en cada paso, y con null para acabar */
  grabar?: (clave: string | null, minuto: number) => void;
  avisar: (titulo: string, texto: string, partida?: number) => void;
  /** qué ventanas están puestas de verdad, y si las has escondido con el atajo */
  seVe?: () => { general: boolean; objetos: boolean; carga: boolean; oculto: boolean };
  version?: string;
  rep: Reproductor;
  carpetas: () => string[];
}

export class Entrenador {
  fuente: Fuente | null = null;
  private nombre = '';
  private fase = '';
  private draft: Draft | null = null;
  private sincronizando = false;
  private aviso = '';
  private seguidor = new Seguidor();
  private esperando = 0;      // partida recién acabada que aún no está en el historial
  private intentos = 0;
  private partidaActual = 0;
  private apunte: Apunte | null = null; // el de la partida en curso
  private delDraft: Partial<Apunte> = {}; // lo que pasó en la selección, hasta que empieza la partida
  private grabable = false;   // de las que salen en el historial, o personalizada
  private toma = '';
  private avisada = 0;
  private cargando = 0;       // desde cuándo está la tarjeta de carga; 0, no está
  private enVivo = false;
  private fallosVivo = 0;
  objetos: Record<number, Objeto> = {};
  private fichas: Record<number, Ficha> = {};
  private build: Build | null = null;
  /** la build que has elegido de las suyas, o la que quedó al empezar la partida */
  private modo: { mio: number; id: string } | null = null;
  private elegido: { mio: number; rival: number; rol: Rol | null; socio: number; sop: number } = { mio: 0, rival: 0, rol: null, socio: 0, sop: 0 };
  private picks: Pick[] = [];
  private maestrias: Record<number, Maestria> | null = null;
  private lectura: Estado['lectura'] = null;
  datosRunas: DatosRunas = { nombres: {}, estilos: {} };
  datosHechizos: DatosHechizos = {};
  private conHechizos: [number, number] | null = null; // los últimos puestos en este draft
  private hechizosAMano = false;
  private plan: Plan | null = null;
  private despues: Despues | null = null;
  private lecciones: Leccion[] = [];
  private baneos: Baneo[] = [];
  private ojo = ''; // el rato en que sueles morir en este cruce
  private runas: Runas | null = null;
  private enRunas = '';       // lo que se le dice al usuario
  private puestas: { clave: string; ids: number[] } | null = null; // las últimas metidas en este draft
  private runasAMano = false; // las ha cambiado en el cliente: ya no se tocan solas
  private poniendo = false;
  private repasada = 0; private viendo = ''; private abriendo = false;
  private invocador = 0;
  private enTienda = '';      // lo que se le dice al usuario
  private receta: Build | null = null;    // la build como sale, sin tus cambios
  private recetaPartida: Build | null = null;
  private cambios: Record<string, Cambio[]> = {}; // por campeón y rol, solo para esta partida
  private dePartida: Build | null = null; // la de la partida en curso, aunque mires otras en la app
  private entrada: Entrada | null = null; private entradaPartida: Entrada | null = null; // con qué se han hecho
  private readonly consejero = new Consejero(); private descartados: number[] = []; private mirado = -99;
  private mando: Mando = { que: 'nada' }; private colas: number[] = []; private avisado = '';
  private habilidades: Habilidades | null = null; private jugadores: Jugador[] = [];
  private ficha: FichaRival | null = null; private mirando = false; private vecesRival = 0;
  private voz = new Voz();
  private enEsta = false;     // la build de esta partida ya está hecha
  /** lo que se dice en partida. Va aparte, porque en la app puedes estar mirando otro campeón */
  private deEsta: { mio: number; rival: number; plan: Plan | null; despues: Despues | null; ojo: string; habilidades: Habilidades | null } | null = null;
  private viene = '';         // la fase anterior a esta
  private sordo = 0;          // veces seguidas que el cliente no contesta
  private vueltas = 0; private pedidos = 0;
  private fila: Promise<void> = Promise.resolve(); // los cálculos, de uno en uno
  private metida = '';        // la última build metida, para no repetirla
  constructor(private o: Opciones) {}
  private get d() { return this.o.almacen.datos; }
  private readonly llama = (c: number) => this.d.campeones[c]?.nombre ?? `Campeón ${c}`;

  /** Lo que necesita el coach para contarle a Claude cómo juegas */
  fuentesCoach(): Fuentes { return { d: this.d, objetos: this.objetos, fichas: this.fichas, nombre: this.llama, yo: this.nombre }; }
  jugando() { return EN_JUEGO.includes(this.fase) || this.enVivo; }

  estado(): Estado {
    const { pistas, rolesRiot, ...d } = this.d;
    return { ...d, partidas: d.partidas.filter(p => p.puuid === d.puuid).map(({ roles, builds, subidas, ...p }) => p), demo: this.o.demo, conectado: !!this.fuente, nombre: this.nombre,
      fase: this.fase, sincronizando: this.sincronizando, aviso: this.aviso, draft: this.draft, build: this.build, picks: this.picks,
      situacion: this.picks.length ? situacion(this.mesa()) : '', lectura: this.lectura, maestrias: this.maestrias, enTienda: this.enTienda, plan: this.plan, despues: this.despues, lecciones: this.lecciones, baneos: this.baneos, runas: this.runas, enRunas: this.enRunas, mando: this.mando, colas: this.colas, ficha: this.ficha, jugadores: this.jugadores, habilidades: this.habilidades, consejo: this.dePartida && this.build?.mio === this.dePartida.mio && this.build.rol === this.dePartida.rol ? this.consejero.consejo : null, teclas: this.teclas(), repasada: this.repasada, viendo: this.viendo, cifras, novedades: novedades(d.ajustes.pool) };
  }

  /** Un paso del bucle. No lanza nunca: sin cliente, simplemente se queda desconectado */
  async paso(): Promise<number | void> {
    try {
      if (!this.fuente) await this.conectar();
      if (!this.fuente) { this.cartaSola(); return; }
      const fase: string = await this.fuente.get('/lol-gameflow/v1/gameflow-phase');
      const antes = this.fase;
      this.fase = fase; this.sordo = 0; this.vueltas++;
      if (fase !== antes) { apuntar(`fase ${fase}`); this.viene = antes; }
      if (!EN_JUEGO.includes(fase) && await this.cargarDatos(this.fuente) && this.draft) await this.calcular();
      const sesion = fase === 'ChampSelect' ? await this.fuente.get('/lol-champ-select/v1/session').catch(() => ({})) : null;
      await this.mirarMando(fase, sesion);
      const draft = sesion ? leerDraft(sesion, contar(this.d.partidas), this.d.rolesRiot) : null;
      if (!EN_JUEGO.includes(fase)) {
        const r = this.recetaPartida, a = this.apunte;
        if (r && this.partidaActual && a?.historial && (a.visto ?? 0) > 300 && !this.d.hechas.some(h => h.partida === this.partidaActual))
          this.d.hechas = [...this.d.hechas, hecha(this.partidaActual, Date.now(), r, this.cambios[`${r.mio}|${r.rol}`] ?? [])].slice(-300);
        this.enEsta = false; this.deEsta = this.dePartida = this.recetaPartida = this.entradaPartida = null; this.consejero.quita(); this.descartados = []; this.mirado = -99;
        if (EN_JUEGO.includes(antes)) { this.modo = null; this.cambios = {}; this.conCambios(); } }
      if (fase === 'ChampSelect' && antes !== fase) { this.elegido = { mio: 0, rival: 0, rol: null, socio: 0, sop: 0 }; this.metida = this.enTienda = this.enRunas = ''; this.puestas = null; this.runasAMano = false; this.conHechizos = null; this.hechizosAMano = false; this.delDraft = {}; this.cambios = {}; this.modo = null; this.maestrias = await traerMaestria(this.fuente, this.invocador) ?? this.maestrias; }
      // durante la partida se queda lo último del draft, para poder mirar la build
      if (!EN_JUEGO.includes(fase) && (fase !== antes || JSON.stringify(draft) !== JSON.stringify(this.draft))) {
        if (draft?.mio !== this.draft?.mio) this.elegido.mio = 0;
        this.draft = draft;
        await this.calcular();
        this.o.cambia();
      } else if (fase !== antes) this.o.cambia();
      if (fase === 'ChampSelect') { await this.meterEnTienda(); await this.runasSolas(); this.apuntarDraft(); }
      if (fase === 'InProgress' && !this.partidaActual) {
        const s = await this.fuente.get('/lol-gameflow/v1/session').catch(() => null), g = s?.gameData;
        // si aún no lo dice, se pregunta en el siguiente paso
        this.partidaActual = g?.gameId ?? 0;
        this.grabable = !!COLAS[g?.queue?.id] || !!g?.isCustomGame;
        const antes = this.viene;
        if (this.partidaActual && [undefined, 11].includes(s?.map?.id ?? g?.queue?.mapId)) this.abrirApunte(!!COLAS[g?.queue?.id], !antes || antes === 'Reconnect');
        // si la app se abre a media partida o te reconectas, ya no toca
        if (this.partidaActual && antes && antes !== 'Reconnect' && this.grabable && this.d.ajustes.carga) { this.cargando = Date.now(); this.tarjeta(); }
      }
      if (fase === 'InProgress' && this.partidaActual && !(this.ficha && this.jugadores.length) && !this.mirando && this.vecesRival < 8) void this.quienEs(this.partidaActual);
      if (this.cargando && this.apunte?.carga && this.o.seVe?.().carga) this.apunte.carga.vista = true;
      if (this.cargando && (fase !== 'InProgress' || Date.now() - this.cargando > 480_000)) this.quitarTarjeta();
      if (fase !== 'InProgress' && fase !== 'Reconnect' && this.partidaActual) {
        this.cerrarApunte();
        [this.esperando, this.intentos, this.partidaActual] = [this.partidaActual, 20, 0];
        this.olvidar(); this.grabable = false;
      }
      // la partida recién acabada tarda en salir en el historial. Si ya estás en otra sala los pasos van tres veces más rápido, y si aún se está leyendo no cuenta como intento
      const rapido = ['ChampSelect', 'ReadyCheck', 'Matchmaking', 'Lobby'].includes(fase);
      if (this.esperando && !this.sincronizando && (!rapido || this.vueltas % 3 === 0)) { if (this.intentos-- > 0) await this.sincronizar(); else this.esperando = 0; }
      if (rapido) return 1000; // la partida encontrada dura diez segundos
    } catch (e) {
      const estaba = this.fuente, porque = (e as Error).message;
      // cargando la partida se atasca. Por una vez que no conteste no se tira lo que hay
      if (estaba && porque === 'sin respuesta' && ++this.sordo < 3) return;
      if (estaba) apuntar(`se pierde el cliente: ${porque}`);
      this.cartaSola();
      this.fuente = null; this.mando = { que: 'nada' }; this.avisado = ''; this.fase = ''; this.draft = null; this.build = this.receta = null; this.runas = null; this.plan = null; this.despues = null; this.picks = []; this.sordo = 0;
      this.olvidar(); this.habilidades = null; this.lecciones = []; this.baneos = []; this.ojo = '';
      if (estaba) this.o.cambia();
    }
  }

  /** De los demás no se guarda nada */
  private olvidar() { this.ficha = null; this.jugadores = []; this.vecesRival = 0; }
  /** El cliente se puede cerrar solo al empezar la partida, si lo tienes así puesto: la tarjeta aguanta un par de minutos */
  private cartaSola() { if (Date.now() - this.cargando > 120_000) this.quitarTarjeta(); }

  /** Mira qué se puede hacer en el cliente y, si te acaba de tocar, trae la app delante una sola vez */
  private async mirarMando(fase: string, sesion: any) {
    const f = this.fuente!, m = await leerMando(f, fase, sesion), antes = this.mando;
    // la hora de acabar baila un poco entre lecturas. Si es la misma, no se toca, que repintar se come los clics
    for (const k of ['fin', 'desde'] as const) if (m.que === antes.que && m.accion === antes.accion && m[k] && antes[k] && Math.abs(m[k]! - antes[k]!) <= 2000) m[k] = antes[k];
    if (m.que !== antes.que || m.accion !== antes.accion) apuntar(`mando: toca ${m.que} ${m.accion ?? ''} ${m.fuera ? `fuera ${m.fuera.length}, turno ${sesion?.timer?.phase ?? '?'}` : ''}`);
    this.mando = m;
    if (JSON.stringify(m) !== JSON.stringify(antes)) this.o.cambia();
    const toca = m.que === 'aceptar' && !m.respuesta ? 'aceptar' : m.que === 'banear' || m.que === 'elegir' ? `${m.que}${m.accion}` : '';
    if (toca && toca !== this.avisado && this.d.ajustes.delante) this.o.alFrente?.(m.que);
    if (toca || m.que !== 'aceptar') this.avisado = toca;
  }

  /** La ficha de tu rival de línea, del historial que enseña el cliente. Se intenta unas cuantas veces, que al empezar puede no estar todo */
  private async quienEs(partida: number) {
    const f = this.fuente!;
    this.mirando = true; this.vecesRival++;
    try {
      const s = await f.get('/lol-gameflow/v1/session');
      if (!COLAS[s?.gameData?.queue?.id] && !this.o.demo) { this.vecesRival = 99; return; }
      const rol = this.draft?.rol ?? this.habitual(), quien = () => rivalDe(this.draft, rol, this.elegido.rival), pedido = quien();
      let x: FichaRival | null = null, falla = '';
      if (!this.ficha) try { x = await mirarRival(f, s, this.d.puuid, pedido, rol, this.llama); } catch (e) { falla = 'El cliente no ha dejado mirarlo.'; apuntar(`ficha del rival: ${(e as Error).message}`); }
      if (this.partidaActual !== partida || this.fuente !== f) return;
      if (this.ficha || quien() !== pedido) { /* ya está, o mientras tanto se ha sabido que era otro */ }
      else if (x) { this.ficha = x; if (this.apunte) this.apunte.rival = x.oculto ? 'oculto' : x.n ? 'bien' : 'El cliente no ha dado sus partidas.'; this.tarjeta(); this.o.cambia(); }
      else if (this.apunte) this.apunte.rival = falla || 'No se ha sabido quién era.';
      // después de tu rival, que es el que más importa, los demás
      if (!this.jugadores.length) {
        const t = await mirarTodos(f, s, this.d.puuid, (c, mio) => mio ? c === this.draft?.mio ? rol : null : this.draft?.rivales.find(r => r.campeon === c)?.rol ?? null);
        if (this.partidaActual !== partida || this.fuente !== f) return;
        this.jugadores = t.l;
        if (t.l.length) { if (this.apunte) this.apunte.jugadores = { leidos: t.leidos, ocultos: t.ocultos, mal: t.mal }; this.tarjeta(); this.o.cambia(); }
      }
    } catch (e) { apuntar(`jugadores: ${(e as Error).message}`); }
    finally { this.mirando = false; }
  }

  private tarjeta() {
    const x = this.draft, rol = x?.rol ?? this.habitual(), rival = rivalDe(x, rol, this.elegido.rival);
    if (!x?.mio || !this.cargando) return;
    const a = avisar({ ficha: this.ficha, jugadores: this.jugadores, mio: x.mio, rival, partidas: this.mias().filter(p => p.rol === rol), objetivo: this.d.objetivos[rol as MiRol], plan: this.plan, lecciones: this.plan?.mio === x.mio && this.plan.rival === rival ? this.lecciones : [], ojo: this.plan?.mio === x.mio ? this.ojo : '',
      notas: this.d.notas, diario: this.d.diario, marcas: this.d.marcas, nombre: this.llama });
    const hay = !!(a.objetivo || a.peligro || a.nota || a.rival || a.todos);
    if (this.apunte && !this.apunte.carga?.vista) this.apunte.carga = { seg: 0, ...(hay ? {} : { vacia: true }) };
    if (hay) this.o.carga?.(a); // vacía no pinta nada
  }
  private quitarTarjeta() { if (this.cargando) { const c = this.apunte?.carga; if (c) { c.seg = (Date.now() - this.cargando) / 1000; if (this.o.seVe?.().carga) c.vista = true; } this.cargando = 0; this.o.carga?.(null); } }

  /** Pregunta a la partida directamente, sin depender del cliente. Devuelve cuánto esperar hasta la próxima */
  async pasoVivo(): Promise<number> {
    const j = await this.o.vivo().catch(() => null);
    if (!j?.gameData) {
      // un fallo suelto no la da por acabada
      if (this.enVivo && ++this.fallosVivo >= 3) { const { desvios: d, leidos, muestras } = this.seguidor.contador; if (muestras) apuntar(`cs: leídos ${leidos} de ${muestras} veces; desvío en cada decena ${d.join(' ')}`); this.enVivo = this.enEsta = false; this.dePartida = this.deEsta = null; /* si solo era un tirón, se vuelve a hacer */ this.toma = ''; this.o.grabar?.(null, 0); this.o.overlay(null); this.o.compras(null); }
      return this.enVivo ? 1000 : 2000;
    }
    this.enVivo = true; this.fallosVivo = 0;
    if (j.gameData.gameTime > 12) this.quitarTarjeta(); // ya se juega
    // sin el cliente no se sabe si es una partida tuya o una repetición
    if (!this.d.ajustes.grabar) { if (this.toma) { this.toma = ''; this.o.grabar?.(null, 0); } }
    else if (this.toma || this.fuente && ['InProgress', 'Reconnect'].includes(this.fase) && j.gameData.gameMode !== 'TFT' && yoEnVivo(j) && (this.grabable || j.gameData.gameMode === 'PRACTICETOOL')) {
      this.toma ||= String(this.partidaActual || 'p' + Date.now());
      this.o.grabar?.(this.toma, j.gameData.gameTime);
    }
    const habla = this.d.ajustes.voz.length > 0 && !!this.o.decir, v = this.d.ajustes.overlay || habla ? this.seguidor.leer(j, this.d.ajustes, this.habitual() as MiRol, this.d.ajustes.leerCs ? this.o.pantalla : undefined) : null;
    const meta = v && v.tiempo < 90 && this.d.objetivos[(aRol(yoEnVivo(j)?.position) ?? this.habitual()) as MiRol];
    // primero lo de este cruce y luego tu objetivo
    const g = this.deEsta;
    const recuerda = v && v.tiempo < 45 && g?.ojo || v && g && v.objetivos.length && v.tiempo >= LINEA * 60 && v.tiempo < LINEA * 60 + 45 && g.despues?.recuerda || meta && FALLOS[meta.clave as Fallo].nombre;
    const teniaBotas = this.calzado.puestas;
    const con = this.calzado.mira(j, this.objetos, this.dePartida?.botas, this.dePartida?.rol ?? this.draft?.rol);
    if (this.calzado.puestas !== teniaBotas) apuntar(`botas en el hueco de la misión: ${this.calzado.puestas || 'ninguna'} al ${Math.round(j.gameData.gameTime)}`);
    const rival = rivalEnVivo(con, this.d.campeones, this.objetos, g?.rival);
    if (v) v.sube = subirAhora(j, g ? g.habilidades : this.habilidades?.campeon === this.draft?.mio ? this.habilidades : null);
    this.o.overlay(!this.d.ajustes.overlay ? null : v && { ...v, rival, ...(recuerda ? { recuerda } : {}) });
    // una sola vez, al empezar: en partida no se va cambiando sola
    if (this.fuente && EN_JUEGO.includes(this.fase) && !this.enEsta) {
      const x = draftDe(j, this.d.campeones, contar(this.d.partidas), this.d.rolesRiot);
      if (x) {
        this.enEsta = true;
        x.rol ??= this.draft?.rol ?? null;
        this.elegido.mio = 0;
        // las runas ya no se cambian: la build se queda en la que salió del draft
        if (this.receta?.variante && this.receta.mio === x.mio) this.modo = { mio: x.mio, id: this.receta.variante };
        this.draft = x;
        const quien = rivalDe(x, x.rol ?? this.habitual(), 0);
        await this.calcular(() => {
          this.recetaPartida = this.receta; this.dePartida = this.build; this.entradaPartida = this.entrada;
          this.deEsta = { mio: x.mio, rival: quien, plan: this.plan, despues: this.despues, ojo: this.ojo, habilidades: this.habilidades };
        });
        if (quien && this.ficha?.campeon !== quien) { this.ficha = null; if (this.vecesRival < 99) this.vecesRival = 0; } // en el draft parecía otro
        this.tarjeta(); // ya con los diez de verdad
        this.o.cambia();
      }
    }
    this.mirarPartida(j, (yoEnVivo(con)?.items ?? []).map((i: any) => i.itemID));
    const b = this.d.ajustes.compras || habla ? this.dePartida : null, compra = b && comprar(b, yoEnVivo(con)?.items ?? [], j.activePlayer?.currentGold ?? 0, j.gameData.gameTime, this.objetos, botasGratis(j));
    if (v && habla) {
      const p = g?.plan ?? null, texto = p?.bot?.consejo || p?.cruce || p?.golpes || (p?.espera ? `Ojo con su ${p.espera.tecla}. ${p.espera.texto}` : '') || p?.ola || '';
      const t = this.voz.mira(v, { j, recuerda: recuerda || '', rival, compra, consejo: this.consejero.consejo, plan: p && texto ? { rival: this.d.campeones[p.rival]?.nombre ?? 'tu rival', texto } : null }, this.d.ajustes.voz);
      if (t) this.o.decir!(t);
    } else if (!habla) this.voz = new Voz(); // al volver a ponerla no suelta todo lo de antes
    this.o.compras(!this.d.ajustes.compras ? null : compra && { ...compra, consejo: this.consejero.consejo });
    this.apuntarVivo(j, this.d.ajustes.overlay ? v : null, this.d.ajustes.compras ? compra : null, !!recuerda && recuerda === g?.despues?.recuerda);
    if (this.partidaActual && !this.d.pistas[this.partidaActual]) {
      const p = pistaDe(j, this.d.campeones);
      if (p) { this.d.pistas[this.partidaActual] = p; this.o.almacen.guardar(); }
    }
    return this.d.ajustes.overlay ? 500 : 1000; // más seguido, para no juntar varios minions en una lectura
  }

  /** La build sigue a la partida: apunta lo que te compras por tu cuenta y, cada poco, mira si hace falta otra cosa */
  private mirarPartida(j: any, llevo: number[]) {
    const x = this.entradaPartida, t = j.gameData.gameTime;
    if (!x || !this.dePartida) return;
    const k = `${x.mio}|${x.rol}`, tuyo = seguir(this.dePartida, llevo, this.objetos);
    if (tuyo) { this.cambios[k] = cambiar(this.cambios[k] ?? [], tuyo.de, tuyo.a, this.consejero.consejo?.a.id === tuyo.a); apuntar(`compras ${tuyo.a} en vez de ${tuyo.de}`); this.conCambios(); this.mirado = -99; this.o.cambia(); }
    if (t >= this.mirado && t - this.mirado < 10) return;
    this.mirado = t;
    const vivo = verRivales(j, this.d.campeones, this.objetos), c = vivo && aconsejar(this.dePartida, x, vivo, llevo, this.descartados), habia = this.consejero.consejo;
    // si lo que se quitaba ya lo llevas, el consejo no vale ni un segundo más
    if (habia && ![...this.dePartida.core, ...this.dePartida.variables, this.dePartida.botas].some(p => p?.id === habia.de.id && !llevo.includes(p.id))) { this.consejero.quita(); this.o.cambia(); }
    if (this.consejero.mira(c, t)) { if (c) apuntar(`consejo al ${Math.round(t)}: ${c.de.id} por ${c.a.id}, ${c.porque}`); this.o.cambia(); }
  }

  // ---- el chequeo: qué ha hecho la app en esta partida ----
  private apuntarDraft() {
    const d = this.draft;
    if (d?.mio) { const rol = d.rol ?? this.habitual(); this.delDraft.draft = { mio: d.mio, rol: d.rol, rival: rivalDe(d, rol, this.elegido.rival), ...this.supports(rol), rivales: d.rivales.map(r => [r.campeon, r.rol]), maestrias: Object.keys(this.maestrias ?? {}).length }; }
    if (this.enTienda) this.delDraft.tienda = this.enTienda;
    if (this.delDraft.runas) { if (this.runasAMano) this.delDraft.runas.aMano = true; if (this.hechizosAMano) this.delDraft.runas.hechizosAMano = true; }
  }
  private readonly calzado = new Calzado();
  private quitarCapas() {
    const quita: Record<NombreCapa, () => void> = { general: () => this.o.overlay(null), objetos: () => this.o.compras(null), carga: () => this.o.carga?.(null) };
    for (const c of NOMBRES) if (!this.d.ajustes[CAPAS[c].ajuste]) quita[c]();
  }
  private abrirApunte(historial: boolean, tarde: boolean) {
    const a = this.d.ajustes, k = String(this.partidaActual || 'p' + Date.now()), c = this.d.chequeos;
    // si la app se cerró a media partida, sigue con el que había
    this.apunte = c[k] ??= { fecha: Date.now(), version: this.o.version ?? '', historial, ...(tarde ? { tarde } : {}), ...(tarde ? {} : this.delDraft),
      puesto: { runas: a.runasSolas, tienda: a.tienda, carga: a.carga, overlay: sale(a, 'general'), compras: a.compras, leerCs: a.leerCs, grabar: a.grabar } };
    for (const [v] of Object.entries(c).sort((x, y) => y[1].fecha - x[1].fecha).slice(GUARDA)) delete c[v];
    this.o.almacen.guardar();
  }
  private apuntarVivo(j: any, v: Vivo | null, compra: Compra | null, aviso: boolean) {
    const a = this.apunte, t = j.gameData.gameTime;
    if (!a || !yoEnVivo(j)) return;
    if (!enGrieta(j.gameData)) { for (const [k, x] of Object.entries(this.d.chequeos)) if (x === a) delete this.d.chequeos[k]; this.apunte = null; return; }
    const antes = a.visto ?? -1, x = this.draft, yo = yoEnVivo(j);
    a.visto = t;
    if (!a.vivo && this.deEsta?.mio === x?.mio && x) {
      const rol = x.rol ?? this.habitual(), rival = rivalDe(x, rol, 0);
      a.vivo = { mio: x.mio, rol: x.rol, real: !!x.rol && !!x.rivales.find(r => r.rol === x.rol)?.real, rival, ...this.supports(rol), rivales: x.rivales.map(r => [r.campeon, r.rol, r.real]), build: !!this.dePartida, plan: !!this.deEsta!.plan || !rival };
    }
    a.llevas ??= { runas: (j.activePlayer?.fullRunes?.generalRunes ?? []).map((r: any) => r.id), hechizos: Object.values(yo.summonerSpells ?? {}).map((h: any) => String(h?.displayName ?? '')).filter(Boolean) };
    if (this.toma) a.toma = this.toma;
    const ve = this.o.seVe?.();
    // la ventana tarda un paso en salir
    const suma = (k: 'general' | 'objetos', hay: boolean) => { if (hay && ve && antes >= 0) { const e = a[k] ??= { toca: 0, vista: 0, oculto: 0 }; e.toca++; if (ve.oculto) e.oculto++; else if (ve[k]) e.vista++; } };
    suma('general', !!v); suma('objetos', !!compra);
    if (v) { const c = this.seguidor.contador; a.cs = { n: v.cs, t, leidos: c.leidos, muestras: c.muestras }; if (t >= LINEA * 60 && t < LINEA * 60 + 45 && this.deEsta?.despues && v.objetivos.length) a.tocaba14 = true; if (aviso) a.recuerda = true; }
    if (Math.floor(t / 120) !== Math.floor(antes / 120)) this.o.almacen.guardar();
  }
  private cerrarApunte() {
    const a = this.apunte;
    if (!a) return;
    a.fin = a.visto ?? 0; a.acaba = Date.now(); this.apunte = null; this.delDraft = {};
    this.o.almacen.guardar();
  }
  /** Lo dice quien graba, cuando no puede */
  sinVideo(texto: string) { if (this.apunte) this.apunte.video = texto; }
  /** El chequeo para pegarlo en un chat: sin tu nombre ni el número de la partida */
  chequeo(clave: string): string {
    const a = this.d.chequeos[clave];
    if (!a) throw Error('Esa partida no tiene chequeo.');
    const l = chequear({ a, p: this.mias().find(p => String(p.id) === clave), video: this.d.videos[a.toma ?? clave], nombre: this.llama });
    return limpiar(`${enTexto(l, `Atomic Elo ${a.version}, chequeo del ${new Date(a.fecha).toLocaleDateString('es-ES')}`)}\n\nDatos: ${JSON.stringify(a)}`, [this.d.puuid, this.nombre, this.nombre.split('#')[0], this.invocador]);
  }

  private async conectar() {
    const f = this.o.buscar();
    if (!f) return;
    const yo = await f.get('/lol-summoner/v1/current-summoner');
    this.d.puuid = yo.puuid; this.invocador = yo.summonerId ?? 0;
    this.colas = await colasAbiertas(f);
    this.pedidos = 0; this.enEsta = false;
    await this.cargarDatos(f);
    this.nombre = yo.gameName ? `${yo.gameName}#${yo.tagLine}` : yo.displayName ?? '';
    const a = this.d.ajustes;
    a.pool = { TOP: ordenarPool(a.pool.TOP, this.d.campeones), BOTTOM: ordenarPool(a.pool.BOTTOM, this.d.campeones) };
    const rec: Record<string, any> = await f.get('/lol-perks/v1/recommended-champion-positions').catch(() => ({}));
    for (const [id, x] of Object.entries(rec)) {
      const l = (x?.recommendedPositions ?? []).map(aRol).filter((r: Rol | null): r is Rol => !!r);
      if (l.length) this.d.rolesRiot[id] = l;
    }
    this.maestrias = await traerMaestria(f, this.invocador);
    apuntar(`maestría: ${this.maestrias ? `${Object.keys(this.maestrias).length} campeones` : 'el cliente no la da'}`);
    this.fuente = f;
    this.o.cambia();
    void this.sincronizar();
  }

  /** Objetos, runas, hechizos y campeones. Con el cliente recién abierto puede no estar todo: lo que falte se pide otra vez. Devuelve si ha llegado algo */
  private async cargarDatos(f: Fuente): Promise<boolean> {
    const vacio = (o: object) => !Object.keys(o).length, l = (r: string) => f.get(r).catch(() => []), al = this.pedidos === 0;
    const falta = () => [this.objetos, this.datosRunas.nombres, this.datosRunas.estilos, this.datosHechizos].filter(vacio).length, faltaban = falta();
    if (!al && !faltaban || this.pedidos++ > 60) return false;
    // al conectar se leen siempre, que puede haber parche nuevo
    if (al || vacio(this.objetos)) { const x = leerObjetos(await l('/lol-game-data/assets/v1/items.json')); if (!vacio(x)) this.objetos = x; }
    if (al || vacio(this.datosRunas.nombres) || vacio(this.datosRunas.estilos)) { const x = leerRunas(await l('/lol-perks/v1/perks'), await l('/lol-perks/v1/styles')); if (!vacio(x.nombres) && !vacio(x.estilos)) this.datosRunas = x; }
    if (al || vacio(this.datosHechizos)) { const x = leerHechizos(await l('/lol-game-data/assets/v1/summoner-spells.json')); if (!vacio(x)) this.datosHechizos = x; }
    for (const c of await l('/lol-game-data/assets/v1/champion-summary.json')) if (c.id > 0) this.d.campeones[c.id] = { nombre: c.name, alias: c.alias };
    return falta() < faltaban;
  }

  private habitual(): Rol {
    const n = (r: Rol) => this.d.partidas.filter(p => p.rol === r).length;
    return n('BOTTOM') > n('TOP') ? 'BOTTOM' : 'TOP';
  }
  /** los dos supports, si vas de ADC */
  private supports(rol: Rol) { return rol === 'BOTTOM' ? { socio: socioDe(this.draft, this.elegido.socio), sop: sopDe(this.draft, this.elegido.sop) } : { socio: 0, sop: 0 }; }
  private mesa() {
    const d = this.draft!, rol = d.rol ?? this.elegido.rol ?? this.habitual(), rival = rivalDe(d, rol, this.elegido.rival);
    return { draft: d, rol, rival, ...this.supports(rol), aMano: !!rival && rival === this.elegido.rival, pool: rol === 'TOP' || rol === 'BOTTOM' ? this.d.ajustes.pool[rol] : [], partidas: this.d.partidas, puuid: this.d.puuid,
      fichas: this.fichas, nombre: this.llama, maestrias: this.maestrias };
  }
  private async traerFichas(ids: number[]) {
    await Promise.all([...new Set(ids)].filter(c => !this.fichas[c]).map(async c => {
      const j = await this.fuente?.get(`/lol-game-data/assets/v1/champions/${c}.json`).catch(() => null);
      if (j) this.fichas[c] = leerFicha(j);
    }));
  }
  /** «luego» se hace justo al acabar, antes de que entre otro cálculo */
  private calcular(luego?: () => void): Promise<void> {
    const p = this.fila.then(() => this.calculo()).then(luego);
    this.fila = p.catch(() => {});
    return p;
  }
  private async calculo() {
    this.picks = [];
    if (this.draft?.turno && !this.draft.turno.hecho) {
      const m = this.mesa();
      await this.traerFichas([...candidatos(m.draft, m.rol, m.pool, m.partidas, m.puuid), ...m.draft.aliados, ...m.draft.rivales.map(x => x.campeon)]);
      this.picks = recomendar(m);
    }
    if (this.draft) await this.traerFichas([...this.draft.aliados, ...(this.draft.mio ? [this.draft.mio] : []), ...this.draft.rivales.map(x => x.campeon)]);
    this.lectura = this.draft ? lectura(this.draft, this.fichas) : null;
    const d = this.draft, e = this.elegido, rol = d?.rol ?? e.rol ?? this.habitual(), mio = e.mio || d?.mio || 0, rival = rivalDe(d, rol, e.rival);
    this.baneos = !d || d.banea ? recomendarBaneos({ rol, mio, pool: rol === 'TOP' || rol === 'BOTTOM' ? this.d.ajustes.pool[rol] : [], rivales: rol === 'BOTTOM' ? RIVALES_BOT : RIVALES_TOP, fuera: [...(d?.fuera ?? []), ...(d?.aliados ?? [])], partidas: this.d.partidas, puuid: this.d.puuid,
      nombre: this.llama }) : [];
    if (!mio) { this.habilidades = null; this.build = this.receta = null; this.runas = null; this.plan = null; this.despues = null; this.lecciones = []; this.ojo = ''; return; }
    const { socio, sop } = this.supports(rol), rivales = [...new Set([...(d?.rivales.map(r => r.campeon) ?? []), ...(rival ? [rival] : []), ...(sop ? [sop] : [])])], aliados = [...new Set([...(d?.aliados ?? []), ...(socio ? [socio] : [])])];
    await this.traerFichas([mio, ...rivales, ...aliados]);
    const x = { mio, rol, rival, socio, sop, rivales, aliados, fichas: this.fichas, objetos: this.objetos, partidas: this.d.partidas, puuid: this.d.puuid, nombre: this.llama };
    this.entrada = { ...x, variante: this.modo?.mio === mio ? this.modo.id : undefined, costumbres: costumbres(this.d.hechas, this.d.partidas, this.d.puuid, mio, rol, this.objetos) };
    this.receta = armar(this.entrada);
    this.entrada.variante = this.receta?.variante;
    if (this.receta) this.receta.duelo = miDuelo(cruceDe(mio, rival), x);
    this.build = this.conLoTuyo(this.receta);
    this.lecciones = [...rol === 'BOTTOM' ? leccionesBot(x) : [], ...lecciones({ ...x, tipo: c => tipoRival(c, this.fichas[c]) })].slice(0, 6);
    const rato = rival ? malRato(mias(x).filter(p => p.rival === rival)) : null;
    this.ojo = rato ? `Ojo del ${rato.de} al ${rato.a} contra ${x.nombre(rival)}` : '';
    this.plan = planDeLinea(x);
    this.habilidades = habilidadesDe(mio, rol, this.d.partidas);
    this.despues = planDespues({ ...x, duelo: this.build?.duelo ?? miDuelo(cruceDe(mio, rival), x), metas: this.d.ajustes.metas[rol as MiRol] });
    this.runas = await recomendarRunas({ ...x, variante: this.receta?.variante }, this.datosRunas, () => this.runasDeRiot(mio, rol), this.datosHechizos);
  }
  private conLoTuyo(b: Build | null) { return b && aplicar(b, this.cambios[`${b.mio}|${b.rol}`] ?? [], this.objetos); }
  private conCambios() { this.build = this.conLoTuyo(this.receta); if (this.recetaPartida) this.dePartida = this.conLoTuyo(this.recetaPartida); }
  private async runasDeRiot(mio: number, rol: Rol): Promise<any[]> {
    for (const r of [rol, rol.toLowerCase()]) {
      const l = await this.fuente?.get(`/lol-perks/v1/recommended-pages/champion/${mio}/position/${r}/map/11`).catch(() => null);
      if (l?.length) return l;
    }
    return [];
  }
  private teclas(): [number, number] | null {
    const h = this.runas?.hechizos;
    return h ? colocar(h.map(x => x.id), this.d.ajustes.flash, this.draft?.hechizos) : null;
  }
  private claveDe(r: Runas) { return `${r.pagina}|${r.runas.map(x => x.id)}|${r.hechizos?.map(x => x.id)}|${this.d.ajustes.flash}`; }
  /** Solo en la Grieta, que en otros mapas son otros hechizos. Devuelve lo que se le dice al usuario */
  private async cambiarHechizos(f: Fuente): Promise<string> {
    const van = this.teclas();
    if (!van || this.hechizosAMano || this.fase !== 'ChampSelect') return '';
    const s = await f.get('/lol-gameflow/v1/session').catch(() => null), mapa = s?.map?.id ?? s?.gameData?.queue?.mapId;
    if (mapa ? mapa !== 11 : !this.draft?.rol) return '';
    try {
      if (!iguales(await puestos(f).catch(() => null), van)) await ponerHechizos(f, van);
      this.conHechizos = van;
      return ` Hechizos: ${this.datosHechizos[van[0]].nombre} en la D y ${this.datosHechizos[van[1]].nombre} en la F.`;
    } catch (e) { apuntar(`hechizos ${van}: ${(e as Error).message}`); return ' El cliente no ha dejado cambiar los hechizos.'; }
  }
  private async ponerRunas() {
    const r = this.runas, f = this.fuente;
    if (!r || !f || this.poniendo) return;
    this.poniendo = true;
    const ids = r.runas.map(x => x.id);
    this.puestas = { clave: this.claveDe(r), ids };
    const hechizos = await this.cambiarHechizos(f);
    try {
      const { usada, ...p } = await importar(f, r, this.d.paginaRunas);
      this.d.paginaRunas = p; this.o.almacen.guardar();
      this.enRunas = `Puestas en el cliente, en la página «${p.nombre}».${usada ? ` No quedaba hueco, así que he usado la tuya que llevaba más tiempo sin cambiar: «${usada}». A partir de ahora uso siempre esa.` : ''}${hechizos}`;
      if (/no ha/.test(hechizos)) throw Error(this.enRunas);
    }
    catch (e) { if (this.enRunas !== (e as Error).message) this.enRunas = ((e as any).estado || (e as any).code ? 'El cliente no ha dejado poner las runas.' : (e as Error).message) + hechizos; throw Error(this.enRunas); }
    finally { this.poniendo = false; this.delDraft.runas = { ok: /^Puestas/.test(this.enRunas), texto: this.enRunas, ids: ids.slice(0, 6), ...(this.conHechizos ? { hechizos: this.conHechizos.map(h => this.datosHechizos[h].nombre) } : {}) }; this.o.cambia(); }
  }
  /** Al bloquear campeón, y otra vez si cambian porque salen más rivales. Si las tocas tú, se queda como lo dejes */
  private async runasSolas() {
    const r = this.runas, d = this.draft;
    if (!this.d.ajustes.runasSolas || this.runasAMano || !r || !d?.turno?.hecho || !d.rol || r.mio !== d.mio) return;
    if (this.puestas?.clave === this.claveDe(r)) return;
    // cada cosa por su lado: si has tocado los hechizos se quedan, y las runas siguen
    if (this.conHechizos && !iguales(await puestos(this.fuente!).catch(() => this.conHechizos), this.conHechizos)) this.hechizosAMano = true;
    if (this.puestas) {
      const p = await buscarPagina(this.fuente!, this.d.paginaRunas).catch(() => null), actual = await this.fuente!.get('/lol-perks/v1/currentpage').catch(() => null);
      if (!p || actual?.id !== p.id || !mismas(p.selectedPerkIds, this.puestas.ids)) { this.runasAMano = true; this.enRunas = 'Las has cambiado tú, así que no las toco.'; this.o.cambia(); return; }
    }
    await this.ponerRunas().catch(() => {});
  }
  /** Solo si lo has activado, y sin tocar los conjuntos que ya tengas */
  private async meterEnTienda() {
    const b = this.build, f = this.fuente;
    if (!this.d.ajustes.tienda || !b || !f || !this.invocador) return;
    const sinBotas = calzadoMagico(await f.get('/lol-perks/v1/currentpage').catch(() => null));
    const { pide, mas, ...lo } = b, clave = JSON.stringify(lo) + sinBotas;
    if (clave === this.metida) return;
    this.metida = clave;
    const n = (c: number) => this.d.campeones[c]?.nombre ?? '';
    try {
      const ruta = `/lol-item-sets/v1/item-sets/${this.invocador}/sets`;
      await f.put(ruta, conjuntos(await f.get(ruta), b, `Atomic Elo: ${n(b.mio)}${b.rival ? ` contra ${n(b.rival)}` : ''}`, sinBotas));
      this.enTienda = `Metida en la tienda del juego${sinBotas ? ', sin botas porque te las regala Calzado mágico' : ''}.`;
    } catch { this.enTienda = 'El cliente no ha dejado meterla en la tienda.'; }
    this.o.cambia();
  }

  async sincronizar() {
    const f = this.fuente;
    if (!f || this.sincronizando) return;
    this.sincronizando = true; this.aviso = '';
    this.o.cambia();
    const puuid = this.d.puuid;
    let fallos = 0;
    try {
      const rango = leerRango(await f.get('/lol-ranked/v1/current-ranked-stats').catch(() => null), Date.now());
      const rangos = this.d.rangos[puuid] ??= [];
      if (rango && rango.total !== rangos.at(-1)?.total) rangos.push(rango);

      const tengo = new Set(this.d.partidas.filter(p => p.puuid === puuid && p.builds && p.suyo !== undefined && p.subidas && p.repaso?.v === VERSION && (p.repaso.hay || Date.now() - p.fecha > 86_400_000)).map(p => p.id));
      const tope = this.esperando ? PAGINA : HISTORIAL; // recién acabada una, basta con mirar lo último
      for (let i = 0; i < tope; i += PAGINA) {
        const r = await f.get(`/lol-match-history/v1/products/lol/current-summoner/matches?begIndex=${i}&endIndex=${i + PAGINA - 1}`).catch(e => { if (i < SIEMPRE) throw e; apuntar(`historial desde ${i}: ${(e as Error).message}`); return null; });
        const juegos: any[] = r?.games?.games ?? [];
        const acabada = juegos.find(g => g.gameId === this.esperando)?.gameId ?? 0;
        if (acabada) this.esperando = 0;
        let recien: Partida | null = null;
        const nuevas = juegos.filter(g => !tengo.has(g.gameId) && COLAS[g.queueId] && g.gameDuration >= 300);
        for (const g of nuevas) {
          try {
            const p = await this.bajar(f, g.gameId, puuid);
            if (!p) continue;
            // las guardadas por versiones viejas, sin los roles de todos, se sustituyen
            const i = this.d.partidas.findIndex(q => q.id === p.id && q.puuid === puuid);
            if (i < 0) this.d.partidas.push(p);
            else if (p.repaso!.hay || !this.d.partidas[i].repaso?.hay) this.d.partidas[i] = p; else Object.assign(this.d.partidas[i], { suyo: p.suyo, subidas: this.d.partidas[i].subidas ?? p.subidas }); // si ahora no viene la línea de tiempo, mejor lo que había
            tengo.add(p.id);
            if (p.id === acabada) {
              if (p.repaso!.hay) recien = p; else if (this.intentos > 0) this.esperando = acabada; // la línea de tiempo tarda un poco más
            }
          } catch (e) { fallos++; apuntar(`partida ${g.gameId}: ${(e as Error).message}`); }
        }
        if (recien) this.contar(recien);
        this.o.almacen.guardar();
        this.o.cambia();
        if (juegos.length < PAGINA || i + PAGINA >= SIEMPRE && !nuevas.length && this.d.hondo.includes(puuid)) break;
      }
      if (tope === HISTORIAL && !this.d.hondo.includes(puuid)) this.d.hondo.push(puuid);
      if (fallos) this.aviso = `No se han podido leer ${fallos} partidas. Se reintenta en la próxima actualización.`;
      this.objetivos();
      this.mirarRacha();
    } catch (e) {
      apuntar(`historial: ${(e as Error).message}`);
      this.aviso = 'El cliente no ha dado el historial. Prueba a actualizar en un rato.';
    } finally {
      this.sincronizando = false;
      if (this.fase === 'ChampSelect') await this.calcular().catch(() => {}); // con las partidas recién leídas
      this.o.almacen.guardar();
      this.o.cambia();
    }
  }

  private async bajar(f: Fuente, id: number, puuid: string) {
    const j = await f.get(`/lol-match-history/v1/games/${id}`);
    const tl = await f.get(`/lol-match-history/v1/game-timelines/${id}`).catch(() => null);
    return leerPartida(j, tl, puuid, this.d.pistas[id], { nombre: c => this.d.campeones[c]?.nombre ?? 'un rival', csMin: r => this.d.ajustes.metas[r === 'BOTTOM' ? 'BOTTOM' : 'TOP'].csMin });
  }

  private mias() { return this.d.partidas.filter(p => p.puuid === this.d.puuid); }
  private objetivos() {
    const l = this.mias();
    for (const rol of ['TOP', 'BOTTOM'] as MiRol[]) {
      // en la demo se pone unas partidas atrás, para que se vea cómo avanza
      const antes = this.d.objetivos[rol] ?? (this.o.demo ? revisar(undefined, l.filter(p => p.rol === rol).sort((a, b) => a.fecha - b.fecha).slice(0, -4), rol).objetivo : undefined);
      const { objetivo, logros } = revisar(antes, l, rol);
      if (objetivo) this.d.objetivos[rol] = objetivo; else delete this.d.objetivos[rol];
      this.d.logros.push(...logros);
    }
  }
  /** Recién acabada: se abre sola en la app y avisa de cómo va tu objetivo o, si no hay, de lo primero que conviene arreglar */
  private contar(p: Partida) {
    this.repasada = p.id;
    const rol = p.rol as MiRol, o = this.d.objetivos[rol];
    if (o && progreso(o, this.mias(), rol).ultimas.at(-1)?.id === p.id) {
      const k = o.clave as Fallo, x = progreso(o, this.mias(), rol), van = `Llevas ${x.limpias} de tus últimas ${x.ultimas.length}.`;
      this.objetivos();
      const nuevo = this.d.objetivos[rol];
      this.o.avisar('Partida repasada', x.logrado ? `Objetivo conseguido: ${FALLOS[k].nombre}.${nuevo ? ` El siguiente: ${FALLOS[nuevo.clave as Fallo].nombre}.` : ''}`
        : veces(p, k) ? `Esta vez no sale el objetivo: ${FALLOS[k].nombre}. ${van}` : `Objetivo cumplido: ${FALLOS[k].nombre}. ${van}`, p.id);
      return;
    }
    const x = foco(p.repaso!, this.d.partidas.filter(q => q.puuid === p.puuid && q.rol === p.rol && q.fecha < p.fecha).sort((a, b) => b.fecha - a.fecha).map(q => q.repaso));
    this.o.avisar('Partida repasada', x?.jugada.consejo ?? 'Ningún fallo gordo. Mira lo que te ha salido bien.', p.id);
  }
  private async verRepeticion(id: number, t: number) {
    const p = this.d.partidas.find(q => q.id === id && q.puuid === this.d.puuid);
    if (!p || !(t >= 0 && t <= p.dur)) throw Error('Esa partida no está guardada.');
    if (this.o.demo) throw Error('En la demo no hay repeticiones.');
    if (!this.fuente) throw Error('Abre el cliente del LoL para ver la repetición.');
    if (EN_JUEGO.includes(this.fase)) throw Error('Estás en partida.');
    if (this.abriendo) throw Error('Ya se está abriendo una repetición.');
    this.abriendo = true;
    const di = (t: string) => { this.viendo = t; this.o.cambia(); };
    try {
      if (this.d.ajustes.saltar) permitir(this.o.carpetas(), true); // un parche puede haberlo quitado
      return await verEn({ fuente: this.fuente, rep: this.o.rep, id, dur: p.dur, t: Math.round(t), saltar: this.d.ajustes.saltar, di });
    } catch (e) {
      throw (e as any).estado ? Error('El cliente no ha dejado abrir la repetición. Prueba desde su historial.') : e;
    } finally { this.abriendo = false; di(''); }
  }

  /** Avisa una vez de que toca parar, por racha o porque ya están las que tocaban */
  private mirarRacha() {
    const mias = this.mias(), ultima = Math.max(0, ...mias.map(p => p.id)), x = enSesion(mias, Date.now(), this.d.sesion, this.d.ajustes.derrotas, cuantas(mias).n);
    if (x.que !== 'parar' || ultima === this.avisada) return;
    this.avisada = ultima;
    if (x.motivo === 'racha') this.o.avisar(`${x.seguidas} derrotas seguidas`, 'Para aquí o descansa un rato largo. La cola sigue ahí.');
    else if (x.juegos.length === x.tope) this.o.avisar(`Ya van ${x.tope}, las de hoy`, `Has ganado ${x.juegos.filter(p => p.gana).length}. Mira el resumen antes de meterte en otra.`);
  }

  /** Lo que hace falta para saber qué ha fallado, sin decir quién eres ni lo que has escrito */
  informe(version: string): string {
    const d = this.d, { carpeta, ...ajustes } = d.ajustes;
    const datos = { version, sistema: `${process.platform} ${process.getSystemVersion?.() ?? ''}`, conectado: !!this.fuente, fase: this.fase, carpetaElegida: !!carpeta, partidas: this.mias().length, sinRepaso: this.mias().filter(p => !p.repaso?.hay).length,
      aviso: this.aviso, enRunas: this.enRunas, enTienda: this.enTienda, objetos: Object.keys(this.objetos).length, estilos: Object.keys(this.datosRunas.estilos).length, objetivos: d.objetivos, ajustes, draft: this.draft, elegido: this.elegido, runas: this.runas, plan: this.plan && { tramos: this.plan.tramos, conocido: this.plan.conocido },
      build: this.build, picks: this.picks.map(p => p.campeon) };
    return limpiar(`${JSON.stringify(datos, null, 1)}\n\n${registro()}\n`, [d.puuid, this.nombre, this.nombre.split('#')[0], this.invocador]);
  }

  // ---- lo que pide la ventana ----
  async accion(que: string, x: any) {
    const d = this.d, texto = (v: unknown, max = 4000) => String(v ?? '').slice(0, max);
    const num = (v: unknown, min: number, max: number) => {
      const n = Number(v);
      if (v === '' || !Number.isFinite(n) || n < min || n > max) throw Error(`Pon un número entre ${min} y ${max}.`);
      return n;
    };
    const rol = (v: any) => { if (v !== 'TOP' && v !== 'BOTTOM') throw Error('Rol no válido.'); return v as 'TOP' | 'BOTTOM'; };
    const metrica = (v: any) => { if (!CLAVES.includes(v)) throw Error('Métrica no válida.'); return v as Metrica; };
    switch (que) {
      case 'sincronizar': await this.sincronizar(); return;
      case 'repeticion': return this.verRepeticion(Number(x.id), Number(x.t));
      case 'saltar':
        if (EN_JUEGO.includes(this.fase)) throw Error('Espera a acabar la partida.');
        if (!permitir(this.o.carpetas(), !d.ajustes.saltar) && !d.ajustes.saltar) throw Error('No encuentro la carpeta del LoL. Elígela aquí arriba y guarda.');
        d.ajustes.saltar = !d.ajustes.saltar;
        break;
      case 'elegir':
        this.elegido = { mio: Number(x.mio) || 0, rival: Number(x.rival) || 0, rol: rol(x.rol), socio: Number(x.socio) || 0, sop: Number(x.sop) || 0 };
        await this.calcular();
        this.o.cambia();
        return;
      case 'guia': {
        const mio = Number(x.mio) || 0, rival = Number(x.rival) || 0;
        if (!mio) throw Error('Elige un campeón.');
        await this.traerFichas([mio, rival].filter(Boolean));
        return guiaDe({ mio, rol: rol(x.rol), rival, fichas: this.fichas, partidas: this.d.partidas, puuid: this.d.puuid, nombre: this.llama, objetos: this.objetos });
      }
      case 'modo': {
        const b = this.receta, id = String(x.id ?? '');
        if (!b?.modos?.some(m => m.id === id)) throw Error('Esa build no es de este campeón.');
        this.modo = b.modos[0].id === id && !this.enEsta ? null : { mio: b.mio, id }; // la recomendada se deja libre, por si salen más rivales
        delete this.cambios[`${b.mio}|${b.rol}`];
        this.runasAMano = false; // la pides tú, y va con sus runas
        await this.calcular(() => { if (this.recetaPartida?.mio === b.mio) { this.recetaPartida = this.receta; this.dePartida = this.build; this.entradaPartida = this.entrada; } });
        if (this.fase === 'ChampSelect') { await this.meterEnTienda(); await this.runasSolas(); }
        this.o.cambia();
        return;
      }
      case 'opciones': return this.build ? opcionesDe(this.build, this.objetos, Number(x.de)) : [];
      case 'cambiarObjeto': {
        const b = this.build, de = Number(x.de), a = Number(x.a);
        if (!b) throw Error('Aún no hay build.');
        const no = pega(b, this.objetos, de, a), k = `${b.mio}|${b.rol}`;
        if (no) throw Error(no);
        this.cambios[k] = cambiar(this.cambios[k] ?? [], de, a);
        apuntar(`cambias ${de} por ${a}`);
        this.conCambios();
        if (this.fase === 'ChampSelect') await this.meterEnTienda();
        this.o.cambia();
        return;
      }
      case 'misPuestos':
        if (!(String(x.a) in PUESTOS) || !(String(x.b) in PUESTOS)) throw Error('Elige tus roles.');
        d.ajustes.puestos = [String(x.a), String(x.b)];
        break;
      case 'mando': {
        const f = this.fuente, que = String(x.que);
        if (!f) throw Error('Abre el cliente del LoL.');
        if (que === 'crear' || que === 'puestos') { if (!(String(x.a) in PUESTOS) || !(String(x.b) in PUESTOS)) throw Error('Elige tus roles.'); d.ajustes.puestos = [String(x.a), String(x.b)]; }
        apuntar(`mando: ${que} ${Number(x.campeon) || Number(x.cola) || ''}`);
        try { await mandar(f, que, x); } finally {
          const fase = await f.get('/lol-gameflow/v1/gameflow-phase').catch(() => '');
          if (this.fuente === f && fase) await this.mirarMando(fase, fase === 'ChampSelect' ? await f.get('/lol-champ-select/v1/session').catch(() => ({})) : null);
        }
        this.o.cambia();
        break;
      }
      case 'aceptaConsejo': {
        const c = this.consejero.consejo, b = this.dePartida;
        if (!c || !b) return;
        const no = pega(b, this.objetos, c.de.id, c.a.id), k = `${b.mio}|${b.rol}`;
        this.consejero.quita(); this.mirado = -99;
        if (!no) { this.cambios[k] = cambiar(this.cambios[k] ?? [], c.de.id, c.a.id, true); this.conCambios(); }
        this.o.cambia();
        if (no) throw Error(no);
        return;
      }
      case 'descartaConsejo':
        if (this.consejero.consejo) this.descartados.push(this.consejero.consejo.a.id);
        this.consejero.quita();
        this.o.cambia();
        return;
      case 'olvidarCostumbres': {
        const b = this.build;
        if (!b) return;
        d.hechas = d.hechas.map(h => h.mio === b.mio && h.rol === b.rol ? { ...h, cambios: [] } : h);
        await this.calcular();
        if (this.fase === 'ChampSelect') await this.meterEnTienda();
        this.o.cambia();
        break;
      }
      case 'recomendada':
        if (this.build) delete this.cambios[`${this.build.mio}|${this.build.rol}`];
        this.conCambios();
        if (this.fase === 'ChampSelect') await this.meterEnTienda();
        this.o.cambia();
        return;
      case 'poolDeSerie': { // los de siempre, sin tocar los que hayas metido tú
        const r = rol(x.rol);
        d.ajustes.pool = { ...d.ajustes.pool, [r]: ordenarPool([...d.ajustes.pool[r], ...POOL[r]], d.campeones) };
        if (this.draft) await this.calcular();
        break;
      }
      case 'pool': {
        const r = rol(x.rol), id = Number(x.id), sin = d.ajustes.pool[r].filter(c => c !== id);
        if (!d.campeones[id]) throw Error('Campeón no válido.');
        d.ajustes.pool = { ...d.ajustes.pool, [r]: ordenarPool(x.dentro ? [...sin, id] : sin, d.campeones) };
        if (this.draft) await this.calcular();
        break;
      }
      case 'grabar': d.ajustes.grabar = !d.ajustes.grabar; break;
      case 'videoFijo': {
        const v = d.videos[texto(x.clave, 40)];
        if (!v) throw Error('Ese vídeo ya no está.');
        v.fijo = !v.fijo;
        break;
      }
      case 'tienda':
        d.ajustes.tienda = !d.ajustes.tienda; this.metida = this.enTienda = '';
        if (d.ajustes.tienda && this.fase === 'ChampSelect') await this.meterEnTienda();
        break;
      case 'runas':
        if (!this.runas) throw Error('Aún no hay runas que poner.');
        if (EN_JUEGO.includes(this.fase)) throw Error('La partida ya ha empezado.');
        this.runasAMano = this.hechizosAMano = false;
        await this.ponerRunas();
        return;
      case 'runasSolas':
        d.ajustes.runasSolas = !d.ajustes.runasSolas;
        if (d.ajustes.runasSolas && this.fase === 'ChampSelect') await this.runasSolas();
        break;
      case 'objetivo': {
        const r = rol(x.rol);
        if (!esFallo(x.clave)) throw Error('Objetivo no válido.');
        if (d.objetivos[r]?.clave !== x.clave) d.objetivos[r] = crear(this.mias(), r, x.clave);
        break;
      }
      case 'diario': d.diario[Number(x.id)] = { animo: num(x.animo, 0, 5), error: texto(x.error, 60), nota: texto(x.nota) }; break;
      case 'nota': {
        const k = `${Number(x.mio)}:${Number(x.rival)}`, t = texto(x.texto).trim();
        if (t) d.notas[k] = t; else delete d.notas[k];
        break;
      }
      case 'marca': {
        const k = texto(x.clave, 40), nota = texto(x.texto, 500).trim(), tema = TEMAS.includes(x.tema) ? x.tema as string : '';
        if (!d.videos[k] && !d.partidas.some(p => String(p.id) === k)) throw Error('Esa partida ya no está.');
        if (!nota && !tema) throw Error('Escribe algo o elige un tema.');
        (d.marcas[k] ??= []).push({ id: crypto.randomUUID(), t: Math.round(num(x.t, 0, 20000)), texto: nota, tema });
        break;
      }
      case 'marcaFuera': {
        const k = texto(x.clave, 40), l = (d.marcas[k] ?? []).filter(m => m.id !== x.id);
        if (l.length) d.marcas[k] = l; else delete d.marcas[k];
        break;
      }
      case 'sesion': d.sesion = { ...d.sesion, tope: Math.round(num(x.tope, 1, 12)), puesta: Date.now() }; break;
      case 'sesionFuera': d.sesion = { tope: 0, puesta: 0, cerrada: Date.now() }; break;
      case 'parcheVisto': d.parcheVisto = texto(x.parche, 10); break;
      case 'semanaVista': d.semanaVista = lunes(Date.now()); break;
      case 'metaNueva': {
        const m: Meta = { id: crypto.randomUUID(), rol: rol(x.rol), metrica: metrica(x.metrica), valor: num(x.valor, -20000, 20000), veces: Math.round(num(x.veces, 1, 100)) };
        d.semana.push(m);
        break;
      }
      case 'metaFuera': d.semana = d.semana.filter(m => m.id !== x.id); break;
      case 'metas': {
        const r = rol(x.rol), n = { ...d.ajustes.metas[r] };
        for (const m of CLAVES) if (x.metas[m] != null) n[m] = num(x.metas[m], -20000, 20000);
        d.ajustes.metas[r] = n;
        break;
      }
      case 'ajustes':
        Object.assign(d.ajustes, { avisoOro: num(x.avisoOro, 100, 10000), derrotas: Math.round(num(x.derrotas, 1, 10)),
          flash: x.flash === 'D' || x.flash === 'F' ? x.flash : '', delante: !!x.delante, carpeta: texto(x.carpeta, 500).trim(), leerCs: !!x.leerCs, sinFiltro: !!x.sinFiltro, grabar: !!x.grabar, gigas: num(x.gigas, 2, 2000) });
        if (this.fase === 'ChampSelect') await this.runasSolas();
        break;
      case 'voz':
        Object.assign(d.ajustes, { voz: Object.keys(AVISOS).filter(k => x[k]), vozVol: Math.round(num(x.vozVol, 0, 100)), vozRitmo: Math.round(num(x.vozRitmo, 50, 200)), vozQuien: Math.round(num(x.vozQuien, -1, 9)) });
        break;
      case 'metasElo': {
        if (x.rol !== 'TOP' && x.rol !== 'BOTTOM') throw Error('Rol no válido.');
        const r = x.rol as MiRol, m = metasDeElo(this.mias().filter(p => p.rol === r).sort((a, b) => b.fecha - a.fecha).slice(0, 40), d.ajustes.metas[r]);
        if (!m) throw Error('Aún no hay bastantes partidas para sacarlas.');
        d.ajustes.metas[r] = m;
        break;
      }
      case 'overlays':
        Object.assign(d.ajustes, { ...deFormulario(x), opacidad: Math.round(num(x.opacidad, 15, 100)), opacidadTab: Math.round(num(x.opacidadTab, 15, 100)) });
        this.quitarCapas();
        break;
      case 'capaFuera': {
        const c = NOMBRES.find(c => c === x.capa);
        if (!c) throw Error('Ese overlay no existe.');
        d.ajustes[CAPAS[c].ajuste] = false;
        this.quitarCapas();
        break;
      }
      case 'capasDeSerie':
        Object.assign(d.ajustes, { overlay: true, compras: true, carga: true, fuera: [], tamanos: { general: 100, objetos: 100, carga: 100 }, opacidad: 85, opacidadTab: 100, overlayPos: null, comprasPos: null, avisoPos: null });
        break;
      case 'rol': {
        const id = Number(x.id), r = aRol(x.rol);
        if (!r) throw Error('Rol no válido.');
        if (!this.fuente) throw Error('Abre el cliente del LoL para corregir el rol.');
        const antes = d.pistas[id];
        d.pistas[id] = { rol: r };
        const p = await this.bajar(this.fuente, id, d.puuid).catch(() => null);
        if (!p) { if (antes) d.pistas[id] = antes; else delete d.pistas[id]; throw Error('El cliente ya no tiene esa partida.'); }
        d.partidas = d.partidas.map(q => q.id === id && q.puuid === d.puuid ? p : q);
        break;
      }
      default: throw Error('Acción desconocida: ' + que);
    }
    this.o.almacen.guardar();
    this.o.cambia();
  }
}
