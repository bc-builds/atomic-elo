import { Almacen } from './almacen';
import { leerRango, rachaMala } from './analisis';
import { CLAVES } from './metricas';
import { COLAS, leerPartida } from './partida';
import { aRol, contar, repartir } from './roles';
import type { Draft, Estado, Fuente, Meta, Metrica, Rol, Vivo } from './tipos';
import { pistaDe, Seguidor } from './vivo';

const HISTORIAL = 60, PAGINA = 20;

export function leerDraft(j: any, vistas: ReturnType<typeof contar>, riot: Record<string, Rol[]>): Draft {
  const yo = j.myTeam?.find((p: any) => p.cellId === j.localPlayerCellId);
  const ids = (l: any[] = []) => l.map(p => p.championId).filter((x: number) => x > 0);
  const vetos = [...(j.bans?.myTeamBans ?? []), ...(j.bans?.theirTeamBans ?? [])].filter((x: number) => x > 0);
  return { rol: aRol(yo?.assignedPosition), mio: yo?.championId || yo?.championPickIntent || 0, 
    // desde el parche 27.1 el cliente enseña los roles rivales en los últimos segundos: si vienen, mandan
    rivales: repartir((j.theirTeam ?? []).filter((p: any) => p.championId > 0).map((p: any) => ({ campeon: p.championId, real: aRol(p.assignedPosition) })), vistas, riot),
    fuera: [...new Set([...vetos, ...ids(j.theirTeam), ...ids(j.myTeam?.filter((p: any) => p !== yo))])] };
}

interface Opciones {
  almacen: Almacen; demo: boolean;
  buscar: () => Fuente | null;
  vivo: () => Promise<any>;
  cambia: () => void;
  overlay: (v: Vivo | null) => void;
  avisar: (titulo: string, texto: string) => void;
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
  private avisada = 0;
  private enVivo = false;
  private fallosVivo = 0;
  constructor(private o: Opciones) {}
  private get d() { return this.o.almacen.datos; }

  estado(): Estado {
    const { pistas, rolesRiot, ...d } = this.d;
    return { ...d, partidas: d.partidas.filter(p => p.puuid === d.puuid), demo: this.o.demo, conectado: !!this.fuente, nombre: this.nombre,
      fase: this.fase, sincronizando: this.sincronizando, aviso: this.aviso, draft: this.draft };
  }

  /** Un paso del bucle. No lanza nunca: sin cliente, simplemente se queda desconectado */
  async paso() {
    try {
      if (!this.fuente) await this.conectar();
      if (!this.fuente) return;
      const fase: string = await this.fuente.get('/lol-gameflow/v1/gameflow-phase');
      const antes = this.fase;
      this.fase = fase;
      const draft = fase === 'ChampSelect' ? leerDraft(await this.fuente.get('/lol-champ-select/v1/session').catch(() => ({})), contar(this.d.partidas), this.d.rolesRiot) : null;
      if (fase !== antes || JSON.stringify(draft) !== JSON.stringify(this.draft)) { this.draft = draft; this.o.cambia(); }
      if (fase === 'InProgress' && !this.partidaActual)
        this.partidaActual = (await this.fuente.get('/lol-gameflow/v1/session').catch(() => null))?.gameData?.gameId ?? 0;
      if (fase !== 'InProgress' && fase !== 'Reconnect' && this.partidaActual) {
        [this.esperando, this.intentos, this.partidaActual] = [this.partidaActual, 20, 0];
      }
      if (this.esperando && this.intentos-- > 0) await this.sincronizar();
    } catch {
      const estaba = this.fuente;
      this.fuente = null; this.fase = ''; this.draft = null;
      if (estaba) this.o.cambia();
    }
  }

  /** Pregunta a la partida directamente, sin depender del cliente. Devuelve cuánto esperar hasta la próxima */
  async pasoVivo(): Promise<number> {
    const j = await this.o.vivo().catch(() => null);
    if (!j?.gameData) {
      // un fallo suelto no la da por acabada
      if (this.enVivo && ++this.fallosVivo >= 3) { this.enVivo = false; this.o.overlay(null); }
      return this.enVivo ? 1000 : 2000;
    }
    this.enVivo = true; this.fallosVivo = 0;
    const n = (r: Rol) => this.d.partidas.filter(p => p.rol === r).length;
    this.o.overlay(this.d.ajustes.overlay ? this.seguidor.leer(j, this.d.ajustes, n('BOTTOM') > n('TOP') ? 'BOTTOM' : 'TOP') : null);
    if (this.partidaActual && !this.d.pistas[this.partidaActual]) {
      const p = pistaDe(j, this.d.campeones);
      if (p) { this.d.pistas[this.partidaActual] = p; this.o.almacen.guardar(); }
    }
    return 1000;
  }

  private async conectar() {
    const f = this.o.buscar();
    if (!f) return;
    const yo = await f.get('/lol-summoner/v1/current-summoner');
    this.d.puuid = yo.puuid;
    this.nombre = yo.gameName ? `${yo.gameName}#${yo.tagLine}` : yo.displayName ?? '';
    const lista: any[] = await f.get('/lol-game-data/assets/v1/champion-summary.json').catch(() => []);
    for (const c of lista) if (c.id > 0) this.d.campeones[c.id] = { nombre: c.name, alias: c.alias };
    const rec: Record<string, any> = await f.get('/lol-perks/v1/recommended-champion-positions').catch(() => ({}));
    for (const [id, x] of Object.entries(rec)) {
      const l = (x?.recommendedPositions ?? []).map(aRol).filter((r: Rol | null): r is Rol => !!r);
      if (l.length) this.d.rolesRiot[id] = l;
    }
    this.fuente = f;
    this.o.cambia();
    void this.sincronizar();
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

      const tengo = new Set(this.d.partidas.filter(p => p.puuid === puuid && p.roles).map(p => p.id));
      const tope = this.esperando ? PAGINA : HISTORIAL; // recién acabada una, basta con mirar lo último
      for (let i = 0; i < tope; i += PAGINA) {
        const r = await f.get(`/lol-match-history/v1/products/lol/current-summoner/matches?begIndex=${i}&endIndex=${i + PAGINA - 1}`);
        const juegos: any[] = r?.games?.games ?? [];
        if (juegos.some(g => g.gameId === this.esperando)) this.esperando = 0;
        const nuevas = juegos.filter(g => !tengo.has(g.gameId) && COLAS[g.queueId] && g.gameDuration >= 300);
        for (const g of nuevas) {
          try {
            const p = await this.bajar(f, g.gameId, puuid);
            if (!p) continue;
            // las guardadas por versiones viejas, sin los roles de todos, se sustituyen
            const i = this.d.partidas.findIndex(q => q.id === p.id && q.puuid === puuid);
            if (i < 0) this.d.partidas.push(p); else this.d.partidas[i] = p;
            tengo.add(p.id);
          } catch { fallos++; }
        }
        this.o.almacen.guardar();
        this.o.cambia();
        if (juegos.length < PAGINA) break;
      }
      if (fallos) this.aviso = `No se han podido leer ${fallos} partidas. Se reintenta en la próxima actualización.`;
      this.mirarRacha();
    } catch {
      this.aviso = 'El cliente no ha dado el historial. Prueba a actualizar en un rato.';
    } finally {
      this.sincronizando = false;
      this.o.almacen.guardar();
      this.o.cambia();
    }
  }

  private async bajar(f: Fuente, id: number, puuid: string) {
    const j = await f.get(`/lol-match-history/v1/games/${id}`);
    const tl = await f.get(`/lol-match-history/v1/game-timelines/${id}`).catch(() => null);
    return leerPartida(j, tl, puuid, this.d.pistas[id]);
  }

  private mirarRacha() {
    const mias = this.estado().partidas, ultima = Math.max(0, ...mias.map(p => p.id));
    const n = rachaMala(mias, Date.now());
    if (n < this.d.ajustes.derrotas || ultima === this.avisada) return;
    this.avisada = ultima;
    this.o.avisar(`${n} derrotas seguidas`, 'Levántate 15 minutos antes de la siguiente. La cola sigue ahí.');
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
      case 'diario': d.diario[Number(x.id)] = { animo: num(x.animo, 0, 5), error: texto(x.error, 60), nota: texto(x.nota) }; break;
      case 'nota': {
        const k = `${Number(x.mio)}:${Number(x.rival)}`, t = texto(x.texto).trim();
        if (t) d.notas[k] = t; else delete d.notas[k];
        break;
      }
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
          opacidad: Math.round(num(x.opacidad, 15, 100)), opacidadTab: Math.round(num(x.opacidadTab, 15, 100)),
          carpeta: texto(x.carpeta, 500).trim(), overlay: !!x.overlay });
        if (!d.ajustes.overlay) this.o.overlay(null);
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
