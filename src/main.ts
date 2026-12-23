import { app, clipboard, BrowserWindow, dialog, globalShortcut, ipcMain, Menu, net, Notification, protocol, screen, shell } from 'electron';
import { createReadStream, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { pathToFileURL } from 'node:url';
import { Actualizador } from './actualizar';
import { Almacen } from './almacen';
import { AVISO_DEMO, COMPRA_DEMO, fuenteDemo, rangosDemo, CHEQUEO_DEMO, vivoDemo } from './demo';
import { Entrenador } from './entrenador';
import { Grabador, rango } from './grabar';
import { buscarCliente, carpetas, enPartida, reproductor } from './lcu';
import { lectorCs, ventanaJuego } from './pantalla';
import { CLIC, lectorTeclas, TAB } from './tecla';
import type { Aviso, Compra, Vivo } from './tipos';
import { apuntar } from './registro';
import { Seguidor } from './vivo';

const demo = process.argv.includes('--demo');
const apretada = lectorTeclas();
const ANCHO = 272;
type Dato = Vivo | Compra | Aviso;
interface Capa { ancho: number; alto: number; win: BrowserWindow | null; dato: Dato | null; pagina: string; pos: 'overlayPos' | 'comprasPos' | 'avisoPos'; donde: 'izquierda' | 'derecha' | 'centro'; muestra: () => Dato | null }
let ventana: BrowserWindow | null = null;
let moviendo = false, oculto = false, conTab = false;
let clicAntes = false, agarre: { capa: Capa; x: number; y: number } | null = null; // overlay que se arrastra y por qué punto

protocol.registerSchemesAsPrivileged([{ scheme: 'champ', privileges: { standard: true, secure: true } }, { scheme: 'vod', privileges: { standard: true, secure: true, stream: true } }]);
app.setAppUserModelId('app.atomicelo');
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { ventana?.restore(); ventana?.focus(); });

const web = { preload: join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false };
// ninguna ventana sale de sus propios archivos
const cerrar = (v: BrowserWindow) => {
  v.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  v.webContents.on('will-navigate', e => e.preventDefault());
};

app.whenReady().then(() => {
  const almacen = new Almacen(demo ? null : app.getPath('userData'));
  if (demo) { almacen.datos.rangos = rangosDemo(); almacen.datos.chequeos = { 5047: CHEQUEO_DEMO }; }
  const fuente = demo ? fuenteDemo(Date.now(), process.argv.includes('--partida') ? 'InProgress' : 'ChampSelect') : null;
  const aj = () => almacen.datos.ajustes;

  const entrenador = new Entrenador({
    almacen, demo,
    buscar: () => fuente ?? buscarCliente(aj().carpeta),
    vivo: demo ? async () => { if (!process.argv.includes('--partida')) throw Error('sin partida'); return vivoDemo(); } : enPartida,
    cambia: () => ventana?.webContents.send('cambia'),
    pantalla: demo ? undefined : lectorCs(),
    grabar: demo ? undefined : (clave, t) => { if (clave) grabador.paso(clave, t); else grabador.parar(); },
    overlay: v => poner(general, v),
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

  const general: Capa = { ancho: ANCHO, alto: 236, win: null, dato: null, pagina: 'overlay', pos: 'overlayPos', donde: 'izquierda', muestra: () => new Seguidor().leer(vivoDemo(), aj()) };
  const objetos: Capa = { ancho: ANCHO, alto: 314, win: null, dato: null, pagina: 'objetos', pos: 'comprasPos', donde: 'derecha', muestra: () => COMPRA_DEMO };
  const carga: Capa = { ancho: 440, alto: 470, win: null, dato: null, pagina: 'aviso', pos: 'avisoPos', donde: 'centro', muestra: () => AVISO_DEMO };
  const capas = [general, objetos, carga];
  function poner(c: Capa, v: Capa['dato']) {
    if (v && !c.dato && moviendo) mover(); // al empezar la partida se fijan solos: si no, se comerían los clics
    c.dato = v;
    pintarCapa(c);
  }
  function crearCapa(c: Capa) {
    const zona = screen.getPrimaryDisplay().workArea, p = aj()[c.pos];
    const visible = p && screen.getAllDisplays().some(({ bounds: b }) => p.x >= b.x - 40 && p.y >= b.y && p.x < b.x + b.width - 40 && p.y < b.y + b.height - 40);
    // si ha crecido desde que lo colocaste, que no se salga por abajo
    const tope = p ? screen.getDisplayNearestPoint(p).bounds : zona, py = p ? Math.max(tope.y, Math.min(p.y, tope.y + tope.height - c.alto)) : 0;
    const w = c.win = new BrowserWindow({ width: c.ancho, height: c.alto, x: visible ? p.x : c.donde === 'derecha' ? zona.x + zona.width - c.ancho - 24 : c.donde === 'centro' ? zona.x + Math.round((zona.width - c.ancho) / 2) : zona.x + 24, y: visible ? py : zona.y + Math.round(zona.height * .3),
      frame: false, resizable: false, skipTaskbar: true, focusable: false, show: false, backgroundColor: '#000000', webPreferences: web });
    cerrar(w);
    w.setAlwaysOnTop(true, 'screen-saver');
    w.on('closed', () => { c.win = null; });
    w.webContents.on('did-finish-load', () => pintarCapa(c));
    void w.loadFile(join(__dirname, `ui/${c.pagina}.html`));
  }
  function pintarCapa(c: Capa) {
    const v = c.dato ?? (moviendo ? c.muestra() : null);
    if (!v || (oculto && !moviendo)) { c.win?.hide(); return; }
    if (!c.win) { crearCapa(c); return; }
    c.win.webContents.send('vivo', v, moviendo, aj().sinFiltro);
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
  function guardarPos(c: Capa) { const [x, y] = c.win!.getPosition(); aj()[c.pos] = { x, y }; almacen.guardar(); }
  function mover() {
    moviendo = !moviendo;
    for (const c of capas) { if (!moviendo && c.win) guardarPos(c); pintarCapa(c); }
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

  ipcMain.handle('estado', () => ({ ...entrenador.estado(), grabando: grabador.grabando, moviendo, version: app.getVersion(), novedad: actualizador.lista }));
  ipcMain.handle('accion', async (_e, que: string, x: any) => {
    try {
      if (que === 'moverOverlay') return { ok: true, valor: mover() };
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
      if (que === 'copiarChequeo') { clipboard.writeText(entrenador.chequeo(String(x.clave))); return { ok: true, valor: 'Copiado. Pégalo donde quieras.' }; }
      if (que === 'videoCarpeta') { mkdirSync(grabador.ruta(''), { recursive: true }); void shell.openPath(grabador.ruta('')); return { ok: true }; }
      if (que === 'videoBorrar') {
        const clave = String(x.clave), { response } = await dialog.showMessageBox(ventana!, { type: 'none', message: '¿Borrar el vídeo de esta partida?', detail: 'No se puede recuperar. El repaso se queda.', buttons: ['Borrar', 'Cancelar'], defaultId: 1, cancelId: 1 });
        if (response === 0) { grabador.borrar(clave); ventana?.webContents.send('cambia'); }
        return { ok: true, valor: response === 0 };
      }
      if (que === 'elegirCarpeta') {
        const r = await dialog.showOpenDialog(ventana!, { properties: ['openDirectory'], title: 'Carpeta de League of Legends' });
        return { ok: true, valor: r.filePaths[0] ?? null };
      }
      return { ok: true, valor: await entrenador.accion(que, x) };
    } catch (e) { apuntar(`acción ${que}: ${(e as Error).message}`); return { ok: false, error: (e as Error).message }; }
  });

  Menu.setApplicationMenu(null);
  ventana = new BrowserWindow({ width: 1240, height: 860, minWidth: 820, minHeight: 560, backgroundColor: '#000000', title: 'Atomic Elo',
    titleBarStyle: 'hidden', titleBarOverlay: { color: '#000000', symbolColor: '#ededed', height: 32 },
    icon: join(__dirname, 'ui/icono.png'), webPreferences: web });
  cerrar(ventana);
  void ventana.loadFile(join(__dirname, 'ui/index.html'));
  ventana.on('closed', () => { ventana = null; app.quit(); });

  globalShortcut.register('Control+Shift+L', () => { oculto = !oculto; capas.forEach(pintarCapa); });
  globalShortcut.register('Control+Shift+M', mover);

  actualizador.empezar();
  const bucle = (f: () => Promise<number | void>, ms: number) => { const sig = () => void f().catch(() => ms).then(e => setTimeout(sig, e || ms)); sig(); };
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
      agarre?.capa.win?.setBounds({ x: p.x - agarre.x, y: p.y - agarre.y, width: agarre.capa.ancho, height: agarre.capa.alto });
    } else if (agarre) { if (agarre.capa.win) guardarPos(agarre.capa); agarre = null; }
    clicAntes = clic;
  }, 16);
});
app.on('will-quit', () => globalShortcut.unregisterAll());
