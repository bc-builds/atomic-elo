import { app, clipboard, BrowserWindow, dialog, globalShortcut, ipcMain, Menu, net, Notification, protocol, screen, shell, utilityProcess } from 'electron';
import { abrirEnPlayer, hayPlayer } from './player';
import { AVISOS } from './voz';
import { Locutor } from './locutor';
import { createReadStream, createWriteStream, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { pathToFileURL } from 'node:url';
import { Actualizador } from './actualizar';
import { Almacen } from './almacen';
import { seguirParche } from './parche';
import { AVISO_DEMO, COMPRA_DEMO, fuenteDemo, rangosDemo, CHEQUEO_DEMO, parcheDemo, vivoDemo, vivoLleno } from './demo';
import { ponNovedades } from './novedades';
import { Coach, deMentira } from './coach';
import { Entrenador } from './entrenador';
import { llavero } from './llavero';
import { Grabador, rango } from './grabar';
import { buscarCliente, carpetas, enPartida, reproductor } from './lcu';
import { lectorCs, ventanaJuego } from './pantalla';
import { CLIC, lectorTeclas, TAB } from './tecla';
import type { Aviso, Compra, Vivo } from './tipos';
import { CAPAS, fueraDe, medida, sale, type NombreCapa } from './capas';
import { apuntar, registro } from './registro';
import { Seguidor } from './vivo';

const demo = process.argv.includes('--demo');
const apretada = lectorTeclas();
type Dato = Vivo | Compra | Aviso;
interface Capa { nombre: NombreCapa; win: BrowserWindow | null; dato: Dato | null; pagina: string; donde: 'izquierda' | 'derecha' | 'centro'; muestra: () => Dato | null }
let ventana: BrowserWindow | null = null;
let moviendo = false, oculto = false, conTab = false;
let clicAntes = false, agarre: { capa: Capa; x: number; y: number } | null = null; // overlay que se arrastra y por qué punto

protocol.registerSchemesAsPrivileged([{ scheme: 'champ', privileges: { standard: true, secure: true } }, { scheme: 'vod', privileges: { standard: true, secure: true, stream: true } }]);
app.setAppUserModelId('app.atomicelo');
const unica = app.requestSingleInstanceLock();
if (!unica) app.quit();
app.on('second-instance', () => { ventana?.restore(); ventana?.focus(); });

const web = { preload: join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false };
// ninguna ventana sale de sus propios archivos
const cerrar = (v: BrowserWindow) => {
  v.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\/(metabot|riftmind)\.gg\//.test(url)) void shell.openExternal(url); return { action: 'deny' }; });
  v.webContents.on('will-navigate', e => e.preventDefault());
};

app.whenReady().then(() => {
  if (!unica) return; // al abrirla dos veces, la segunda no toca nada: podría cerrar el vídeo que está grabando la primera
  const almacen = new Almacen(demo ? null : app.getPath('userData'));
  if (demo) { ponNovedades(parcheDemo()); almacen.datos.rangos = rangosDemo(); almacen.datos.chequeos = { 5047: CHEQUEO_DEMO }; }
  const fuente = demo ? fuenteDemo(Date.now(), process.argv.includes('--partida') ? 'InProgress' : process.argv.includes('--sala') ? 'None' : 'ChampSelect') : null;
  const aj = () => almacen.datos.ajustes, arranque = Date.now();

  const probar = process.argv.find(a => a.startsWith('--probar-voz='))?.slice(13); // para el instalador: genera una frase, la mide y sale
  const locutor = new Locutor({ carpeta: join(app.getPath('userData'), 'voz'), voz: () => aj().vozQuien, ritmo: () => aj().vozRitmo / 105, cambia: () => ventana?.webContents.send('cambia'),
    lanzar: () => utilityProcess.fork(join(__dirname, 'voz-proceso.js'), [], { serviceName: 'Voz de Atomic Elo' }),
    bajar: async (url, a, va) => {
      const r = await net.fetch(url), total = Number(r.headers.get('content-length')) || 0; let n = 0;
      if (!r.ok || !r.body) throw Error(`no se puede bajar (${r.status})`);
      await pipeline(Readable.fromWeb(r.body as any), new Transform({ transform(x, _c, sigue) { n += x.length; if (total) va(n / total); sigue(null, x); } }), createWriteStream(a));
    },
    suena: (m, hz) => { if (probar) { writeFileSync(probar, JSON.stringify({ segundos: m.length / hz, fuerte: m.reduce((s, x) => Math.max(s, Math.abs(x)), 0) })); app.exit(0); } ventana?.webContents.send('sonar', m, hz, aj().vozVol); },
    windows: t => { if (probar) { writeFileSync(probar, registro()); app.exit(1); } ventana?.webContents.send('decir', t, aj().vozVol, aj().vozRitmo); } });
  if (probar) { void locutor.preparar().then(() => locutor.decir('Dragón en un minuto.')); return; }
  /** Se baja sola si tienes avisos puestos, y nunca en partida */
  const prepararVoz = () => { if (!demo && aj().voz.length && !entrenador.jugando()) void locutor.preparar(); };

  const entrenador = new Entrenador({
    almacen, demo,
    buscar: () => fuente ?? buscarCliente(aj().carpeta),
    vivo: demo ? async () => { if (!process.argv.includes('--partida')) throw Error('sin partida'); return vivoLleno((Date.now() - arranque) / 1000 * 4); } : enPartida,
    cambia: () => ventana?.webContents.send('cambia'),
    alFrente: () => {
      if (!ventana) return;
      if (ventana.isMinimized()) ventana.restore();
      // Windows no deja robar el foco sin más: ponerla encima un momento sí la enseña
      ventana.setAlwaysOnTop(true); ventana.show(); ventana.moveTop(); ventana.focus(); ventana.setAlwaysOnTop(false);
      if (!ventana.isFocused()) { ventana.flashFrame(true); ventana.once('focus', () => ventana?.flashFrame(false)); }
      ventana.webContents.send('cambia', true);
    },
    pantalla: demo ? undefined : lectorCs(),
    grabar: demo ? undefined : (clave, t) => { if (clave) grabador.paso(clave, t); else grabador.parar(); },
    overlay: v => poner(general, v),
    decir: t => void locutor.decir(t),
    compras: c => poner(objetos, c),
    carga: a => poner(carga, a),
    version: app.getVersion(),
    seVe: () => ({ general: !!general.win?.isVisible(), objetos: !!objetos.win?.isVisible(), carga: !!carga.win?.isVisible(), oculto }),
    rep: reproductor, carpetas: () => carpetas(aj().carpeta),
    avisar: (title, body, partida) => {
      if (demo || !Notification.isSupported()) return;
      const n = new Notification({ title, body });
      n.on('click', () => { ventana?.restore(); ventana?.focus(); if (partida) ventana?.webContents.send('abrir', partida); });
      n.show();
    },
  });

  let claveDemo = '';
  const coach = new Coach({ almacen, fuentes: () => entrenador.fuentesCoach(), enPartida: () => entrenador.jugando(),
    llavero: demo ? { leer: () => claveDemo, guardar: k => { claveDemo = k; } } : llavero(app.getPath('userData')),
    ...(demo ? { responde: deMentira, probar: async () => {} } : {}),
    cambia: () => ventana?.webContents.send('cambia'), escribe: t => ventana?.webContents.send('coach', t) });

  // la cámara es una ventana escondida que solo existe mientras se graba
  let camara: BrowserWindow | null = null, encargo: unknown = null;
  const ventanaLol = ventanaJuego();
  const grabador = new Grabador({ carpeta: join(app.getPath('videos'), 'Atomic Elo'), almacen, cambia: () => ventana?.webContents.send('cambia'),
    avisar: (title, body) => { entrenador.sinVideo(body); if (Notification.isSupported()) new Notification({ title, body }).show(); },
    camara: {
      juego: ventanaLol,
      empezar(x) {
        encargo = x;
        const w = camara = new BrowserWindow({ show: false, webPreferences: { ...web, preload: join(__dirname, 'preload-grabar.js'), backgroundThrottling: false } });
        cerrar(w);
        w.webContents.on('render-process-gone', () => { if (camara === w) grabador.falla('se ha cortado la grabación'); });
        void w.loadFile(join(__dirname, 'ui/grabar.html'));
      },
      parar: () => camara?.webContents.send('parar'),
      cerrar: () => { camara?.destroy(); camara = null; },
    } });
  if (!demo) grabador.recuperar();
  ipcMain.on('camara', (ev, que: string, x: any) => {
    if (ev.sender !== camara?.webContents) return;
    if (que === 'lista') ev.sender.send('empezar', encargo);
    if (que === 'empieza') grabador.empieza();
    if (que === 'trozo') grabador.trozo(x);
    if (que === 'acaba') void grabador.acaba();
    if (que === 'falla') grabador.falla(String(x));
  });

  const actualizador = new Actualizador(() => ventana?.webContents.send('cambia'));

  const general: Capa = { nombre: 'general', win: null, dato: null, pagina: 'overlay', donde: 'izquierda', muestra: () => new Seguidor().leer(vivoDemo(), aj()) };
  const objetos: Capa = { nombre: 'objetos', win: null, dato: null, pagina: 'objetos', donde: 'derecha', muestra: () => COMPRA_DEMO };
  const carga: Capa = { nombre: 'carga', win: null, dato: null, pagina: 'aviso', donde: 'centro', muestra: () => AVISO_DEMO };
  const capas = [general, objetos, carga];
  function poner(c: Capa, v: Capa['dato']) {
    if (v && !c.dato && moviendo) mover(); // al empezar la partida se fijan solos: si no, se comerían los clics
    c.dato = v;
    pintarCapa(c);
  }
  /** Dónde va y cuánto mide: donde lo dejaste o, si ahí ya no hay pantalla, en su sitio de serie */
  function sitio(c: Capa) {
    const zona = screen.getPrimaryDisplay().workArea, p = aj()[CAPAS[c.nombre].pos], m = medida(aj(), c.nombre, moviendo, pide(c));
    const visible = p && screen.getAllDisplays().some(({ bounds: b }) => p.x >= b.x - 40 && p.y >= b.y && p.x < b.x + b.width - 40 && p.y < b.y + b.height - 40);
    // si ha crecido desde que lo colocaste, que no se salga
    if (visible) { const t = screen.getDisplayNearestPoint(p).bounds; return { ...m, x: Math.min(p.x, Math.max(t.x, t.x + t.width - m.width)), y: Math.max(t.y, Math.min(p.y, t.y + t.height - m.height)) }; }
    return { ...m, x: c.donde === 'derecha' ? zona.x + zona.width - m.width - 24 : c.donde === 'centro' ? zona.x + Math.round((zona.width - m.width) / 2) : zona.x + 24, y: Math.max(zona.y, Math.min(zona.y + Math.round(zona.height * .3), zona.y + zona.height - m.height)) };
  }
  function crearCapa(c: Capa) {
    const w = c.win = new BrowserWindow({ ...sitio(c),
      frame: false, resizable: false, skipTaskbar: true, focusable: false, show: false, backgroundColor: '#000000', webPreferences: web });
    cerrar(w);
    w.setAlwaysOnTop(true, 'screen-saver');
    w.on('closed', () => { c.win = null; });
    w.webContents.on('did-finish-load', () => pintarCapa(c));
    void w.loadFile(join(__dirname, `ui/${c.pagina}.html`));
  }
  function pide(c: Capa) { return !!(c.dato as { consejo?: unknown } | null)?.consejo; }
  function pintarCapa(c: Capa) {
    const v = sale(aj(), c.nombre) ? c.dato ?? (moviendo ? c.muestra() : null) : null;
    if (!v || (oculto && !moviendo)) { c.win?.hide(); return; }
    if (!c.win) { crearCapa(c); return; }
    const b = c.win.getBounds(), m = medida(aj(), c.nombre, moviendo, pide(c));
    if (b.width !== m.width || b.height !== m.height) c.win.setBounds(sitio(c));
    c.win.webContents.send('vivo', v, moviendo, aj().sinFiltro, fueraDe(aj(), c.nombre), aj().tamanos[c.nombre]);
    if (!c.win.isVisible()) c.win.showInactive();
    c.win.moveTop(); // el juego se pone delante al cargar
    // se repite tras cada showInactive: Windows puede perder el estilo al enseñar la ventana
    ajustar(c);
  }
  // los clics van siempre al juego, salvo con Tab apretado o al colocarlos desde Ajustes
  function ajustar(c: Capa) {
    c.win?.setIgnoreMouseEvents(!moviendo && !conTab);
    c.win?.setOpacity(moviendo ? 1 : (conTab ? aj().opacidadTab : aj().opacidad) / 100);
  }
  function guardarPos(c: Capa) { const [x, y] = c.win!.getPosition(); aj()[CAPAS[c.nombre].pos] = { x, y }; almacen.guardar(); }
  function mover() {
    // antes de fijarlos: al encoger podrían cambiar de sitio. Los que no se ven no se han movido
    if (moviendo) for (const c of capas) if (c.win?.isVisible()) guardarPos(c);
    moviendo = !moviendo;
    capas.forEach(pintarCapa);
    ventana?.webContents.send('cambia');
    return moviendo;
  }

  protocol.handle('champ', async pet => {
    const [, tipo, num] = /^([cors])(\d+)$/.exec(new URL(pet.url).hostname) ?? [], id = Number(num);
    if (!Number.isInteger(id) || id <= 0) return new Response(null, { status: 404 });
    const carpeta = join(app.getPath('userData'), 'iconos'), f = join(carpeta, (tipo === 'c' ? '' : tipo) + id + '.png');
    try {
      if (!existsSync(f)) {
        const png = await entrenador.fuente!.bin(tipo === 'o' ? entrenador.objetos[id].icono : tipo === 'r' ? entrenador.datosRunas.nombres[id].icono : tipo === 's' ? entrenador.datosHechizos[id].icono : `/lol-game-data/assets/v1/champion-icons/${id}.png`);
        mkdirSync(carpeta, { recursive: true });
        writeFileSync(f, png);
      }
      return net.fetch(pathToFileURL(f).toString());
    } catch { return new Response(null, { status: 404 }); }
  });

  // solo los vídeos que ha grabado la app
  protocol.handle('vod', pet => {
    const archivo = decodeURIComponent(new URL(pet.url).pathname.slice(1)), f = grabador.ruta(archivo);
    if (!Object.values(almacen.datos.videos).some(v => v.clips.some(c => c.archivo === archivo)) || !existsSync(f)) return new Response(null, { status: 404 });
    const tam = statSync(f).size, r = rango(pet.headers.get('range'), tam), { de, a } = r ?? { de: 0, a: tam - 1 };
    return new Response(Readable.toWeb(createReadStream(f, { start: de, end: a })) as any, { status: r ? 206 : 200,
      headers: { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Content-Length': String(a - de + 1), ...(r ? { 'Content-Range': `bytes ${de}-${a}/${tam}` } : {}) } });
  });

  ipcMain.handle('estado', () => ({ ...entrenador.estado(), grabando: grabador.grabando, moviendo, coach: coach.estado(), locutor: locutor.estado(), player: hayPlayer(), version: app.getVersion(), novedad: actualizador.lista }));
  ipcMain.handle('accion', async (_e, que: string, x: any) => {
    try {
      if (que === 'moverOverlay') {
        if (!moviendo && !capas.some(c => sale(aj(), c.nombre))) throw Error('No tienes ninguno puesto. Marca al menos uno.');
        return { ok: true, valor: mover() };
      }
      if (que === 'buscarVersion') return { ok: true, valor: await actualizador.buscar() };
      if (que === 'instalarVersion') {
        if ((capas.some(c => c.dato) || grabador.grabando) && !demo) throw Error('Estás en partida. Se instalará al cerrar la app.');
        actualizador.instalar();
        return { ok: true };
      }
      if (que === 'informe') {
        const f = join(app.getPath('downloads'), `atomic-elo-informe-${Date.now()}.txt`);
        writeFileSync(f, entrenador.informe(app.getVersion()));
        shell.showItemInFolder(f);
        return { ok: true, valor: 'Guardado en Descargas. Pásamelo tal cual.' };
      }
      if (que === 'coach') {
        const clave = String(x.clave);
        switch (x.que) {
          case 'preguntar': await coach.preguntar(clave, x.texto); break;
          case 'parar': coach.parar(); break;
          case 'borrar': coach.borrar(clave); break;
          case 'ver': return { ok: true, valor: coach.verContexto(clave) };
          case 'clave': await coach.ponerClave(x.valor); break;
          case 'sinClave': coach.quitarClave(); break;
          case 'tope': coach.ponerTope(x.valor); break;
          case 'web': await shell.openExternal('https://platform.claude.com/settings/keys'); break;
          default: throw Error('Acción desconocida.');
        }
        return { ok: true };
      }
      if (que === 'probarVoz') {
        const con = locutor.decir(AVISOS[String(x.k)]?.[1] ?? AVISOS.objetivos[1]);
        if (con === 'windows' && !entrenador.jugando()) void locutor.preparar();
        return { ok: true, valor: con };
      }
      if (que === 'copiarChequeo') { clipboard.writeText(entrenador.chequeo(String(x.clave))); return { ok: true, valor: 'Copiado. Pégalo donde quieras.' }; }
      if (que === 'videoClip') { shell.showItemInFolder(grabador.clip(String(x.clave), Number(x.t))); return { ok: true, valor: 'Guardado en la carpeta Clips.' }; }
      if (que === 'videoMuertes') {
        const { response } = await dialog.showMessageBox(ventana!, { type: 'none', message: '¿Dejar solo tus muertes?', detail: 'Se borra el resto del vídeo de esta partida. No se puede recuperar.', buttons: ['Dejar solo mis muertes', 'Cancelar'], defaultId: 1, cancelId: 1 });
        if (response === 0 && !grabador.recortar(String(x.clave))) throw Error('No se ha podido recortar. El vídeo sigue entero.');
        ventana?.webContents.send('cambia');
        return { ok: true, valor: response === 0 };
      }
      if (que === 'videoCarpeta') { mkdirSync(grabador.ruta(''), { recursive: true }); void shell.openPath(grabador.ruta('')); return { ok: true }; }
      if (que === 'videoPlayer') {
        const l = (almacen.datos.videos[String(x.clave)]?.clips ?? []).map(c => grabador.ruta(c.archivo)).filter(f => existsSync(f));
        if (!l.length) throw Error('El vídeo ya no está. Puede que lo hayas movido o borrado.');
        await abrirEnPlayer(...l).catch(() => { throw Error('No se ha podido abrir Atomic Player. Comprueba que sigue instalado.'); });
        return { ok: true };
      }
      if (que === 'videoBorrar') {
        const clave = String(x.clave), { response } = await dialog.showMessageBox(ventana!, { type: 'none', message: '¿Borrar el vídeo de esta partida?', detail: 'No se puede recuperar. El repaso se queda.', buttons: ['Borrar', 'Cancelar'], defaultId: 1, cancelId: 1 });
        if (response === 0) { if (!grabador.borrar(clave)) throw Error('Windows no deja borrarlo. Ciérralo si lo tienes abierto en otro programa.'); ventana?.webContents.send('cambia'); }
        return { ok: true, valor: response === 0 };
      }
      if (que === 'elegirCarpeta') {
        const r = await dialog.showOpenDialog(ventana!, { properties: ['openDirectory'], title: 'Carpeta de League of Legends' });
        return { ok: true, valor: r.filePaths[0] ?? null };
      }
      const suya = ['overlays', 'capaFuera', 'capasDeSerie'].includes(que);
      if (suya && moviendo) for (const c of capas) if (c.win?.isVisible()) guardarPos(c); // que no salte al sitio de antes
      // desde un overlay solo se puede quitar ese
      const valor = await entrenador.accion(que, que === 'capaFuera' ? { capa: capas.find(c => c.win?.webContents === _e.sender)?.nombre } : x);
      if (que === 'voz') prepararVoz();
      if (suya) {
        if (que === 'capasDeSerie') for (const c of capas) c.win?.setBounds(sitio(c));
        if (moviendo && !capas.some(c => sale(aj(), c.nombre))) mover(); else capas.forEach(pintarCapa);
        ventana?.webContents.send('cambia');
      }
      return { ok: true, valor };
    } catch (e) { apuntar(`acción ${que}: ${(e as Error).message}`); return { ok: false, error: (e as Error).message }; }
  });

  Menu.setApplicationMenu(null);
  ventana = new BrowserWindow({ width: 1240, height: 860, minWidth: 820, minHeight: 560, backgroundColor: '#000000', title: 'Atomic Elo',
    titleBarStyle: 'hidden', titleBarOverlay: { color: '#000000', symbolColor: '#ededed', height: 32 },
    icon: join(__dirname, 'ui/icono.png'), webPreferences: { ...web, backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required' } }); // para que los avisos por voz salgan con el juego delante
  cerrar(ventana);
  void ventana.loadFile(join(__dirname, 'ui/index.html'));
  ventana.on('closed', () => { ventana = null; app.quit(); });

  globalShortcut.register('Control+Shift+L', () => { oculto = !oculto; capas.forEach(pintarCapa); });
  globalShortcut.register('Control+Shift+M', mover);

  actualizador.empezar();
  setTimeout(prepararVoz, 20_000); // que antes sepa si estás en partida
  setInterval(() => { if (locutor.estado().que === 'no') prepararVoz(); }, 300_000).unref(); // si la abriste a media partida
  app.on('will-quit', () => locutor.cerrar());
  if (!demo) seguirParche(app.getPath('userData'), u => net.fetch(u, { cache: 'no-cache' }), () => ventana?.webContents.send('cambia'));
  const bucle = (f: () => Promise<number | void>, ms: number) => { const sig = () => void f().catch(e => { apuntar(`bucle: ${(e as Error).stack?.split('\n').slice(0, 2).join(' ')}`); return ms; }).then(e => setTimeout(sig, e || ms)); sig(); };
  bucle(() => entrenador.paso(), 3000);
  bucle(() => entrenador.pasoVivo(), 1000);
  setInterval(() => {
    const vistas = capas.filter(c => c.win?.isVisible());
    if (!vistas.length) { conTab = false; agarre = null; return; }
    const ahora = apretada(TAB);
    if (ahora !== conTab) { conTab = ahora; for (const c of vistas) { ajustar(c); c.win!.webContents.send('tab', conTab); } }
    // se arrastra a mano: el arrastre de Windows le quitaría el foco al juego
    const clic = conTab && !moviendo && apretada(CLIC);
    if (clic) {
      const p = screen.getCursorScreenPoint();
      if (!clicAntes) for (const capa of vistas) {
        const b = capa.win!.getBounds();
        if (p.x >= b.x && p.y >= b.y && p.x < b.x + b.width && p.y < b.y + b.height) agarre = { capa, x: p.x - b.x, y: p.y - b.y };
      }
      agarre?.capa.win?.setBounds({ x: p.x - agarre.x, y: p.y - agarre.y, ...medida(aj(), agarre.capa.nombre, false, pide(agarre.capa)) });
    } else if (agarre) { if (agarre.capa.win) guardarPos(agarre.capa); agarre = null; }
    clicAntes = clic;
  }, 16);
});
app.on('will-quit', () => globalShortcut.unregisterAll());
