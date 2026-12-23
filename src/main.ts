import { app, BrowserWindow, dialog, globalShortcut, ipcMain, Menu, net, Notification, protocol, screen } from 'electron';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Actualizador } from './actualizar';
import { Almacen } from './almacen';
import { fuenteDemo, rangosDemo, vivoDemo } from './demo';
import { Entrenador } from './entrenador';
import { buscarCliente, enPartida } from './lcu';
import { CLIC, lectorTeclas, TAB } from './tecla';
import type { Vivo } from './tipos';
import { Seguidor } from './vivo';

const demo = process.argv.includes('--demo');
const apretada = lectorTeclas();
const ANCHO = 272, ALTO = 236;
let ventana: BrowserWindow | null = null, capa: BrowserWindow | null = null;
let moviendo = false, ultimo: Vivo | null = null, oculto = false, conTab = false;
let clicAntes = false, agarre: { x: number; y: number } | null = null; // punto del overlay por el que se arrastra

protocol.registerSchemesAsPrivileged([{ scheme: 'champ', privileges: { standard: true, secure: true } }]);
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
  if (demo) almacen.datos.rangos = rangosDemo();
  const fuente = demo ? fuenteDemo(Date.now(), process.argv.includes('--partida') ? 'InProgress' : 'ChampSelect') : null;
  const aj = () => almacen.datos.ajustes;

  const entrenador = new Entrenador({
    almacen, demo,
    buscar: () => fuente ?? buscarCliente(aj().carpeta),
    vivo: demo ? async () => { if (!process.argv.includes('--partida')) throw Error('sin partida'); return vivoDemo(); } : enPartida,
    cambia: () => ventana?.webContents.send('cambia'),
    overlay: v => {
      if (v && !ultimo && moviendo) mover(); // al empezar la partida se fija solo: si no, se comería los clics
      ultimo = v;
      pintarCapa();
    },
    avisar: (title, body) => { if (!demo && Notification.isSupported()) new Notification({ title, body }).show(); },
  });

  const actualizador = new Actualizador(() => ventana?.webContents.send('cambia'));

  function crearCapa() {
    const zona = screen.getPrimaryDisplay().workArea, p = aj().overlayPos;
    const visible = p && screen.getAllDisplays().some(({ bounds: b }) => p.x >= b.x - 40 && p.y >= b.y && p.x < b.x + b.width - 40 && p.y < b.y + b.height - 40);
    capa = new BrowserWindow({ width: ANCHO, height: ALTO, x: visible ? p.x : zona.x + 24, y: visible ? p.y : zona.y + Math.round(zona.height * .3),
      frame: false, resizable: false, skipTaskbar: true, focusable: false, show: false, backgroundColor: '#000000', webPreferences: web });
    cerrar(capa);
    capa.setAlwaysOnTop(true, 'screen-saver');
    capa.on('closed', () => { capa = null; });
    capa.webContents.on('did-finish-load', pintarCapa);
    void capa.loadFile(join(__dirname, 'ui/overlay.html'));
  }
  function pintarCapa() {
    const v = ultimo ?? (moviendo ? new Seguidor().leer(vivoDemo(), aj()) : null);
    if (!v || (oculto && !moviendo)) { capa?.hide(); return; }
    if (!capa) { crearCapa(); return; }
    capa.webContents.send('vivo', v, moviendo);
    if (!capa.isVisible()) capa.showInactive();
    capa.moveTop(); // el juego se pone delante al cargar
    // se repite tras cada showInactive: Windows puede perder el estilo al enseñar la ventana
    soltar();
    opacar();
  }
  // los clics van siempre al juego, salvo con Tab apretado o al colocarlo desde Ajustes
  function soltar() { capa?.setIgnoreMouseEvents(!moviendo && !conTab); }
  function guardarPos() { const [x, y] = capa!.getPosition(); aj().overlayPos = { x, y }; almacen.guardar(); }
  function opacar() { capa?.setOpacity(moviendo ? 1 : (conTab ? aj().opacidadTab : aj().opacidad) / 100); }
  function mover() {
    moviendo = !moviendo;
    if (!moviendo && capa) guardarPos();
    pintarCapa();
    ventana?.webContents.send('cambia');
    return moviendo;
  }

  protocol.handle('champ', async pet => {
    const [, tipo, num] = /^([co])(\d+)$/.exec(new URL(pet.url).hostname) ?? [], id = Number(num);
    if (!Number.isInteger(id) || id <= 0) return new Response(null, { status: 404 });
    const carpeta = join(app.getPath('userData'), 'iconos'), f = join(carpeta, (tipo === 'o' ? 'o' : '') + id + '.png');
    try {
      if (!existsSync(f)) {
        const png = await entrenador.fuente!.bin(tipo === 'o' ? entrenador.objetos[id].icono : `/lol-game-data/assets/v1/champion-icons/${id}.png`);
        mkdirSync(carpeta, { recursive: true });
        writeFileSync(f, png);
      }
      return net.fetch(pathToFileURL(f).toString());
    } catch { return new Response(null, { status: 404 }); }
  });

  ipcMain.handle('estado', () => ({ ...entrenador.estado(), moviendo, version: app.getVersion(), novedad: actualizador.lista }));
  ipcMain.handle('accion', async (_e, que: string, x: any) => {
    try {
      if (que === 'moverOverlay') return { ok: true, valor: mover() };
      if (que === 'buscarVersion') return { ok: true, valor: await actualizador.buscar() };
      if (que === 'instalarVersion') {
        if (ultimo && !demo) throw Error('Estás en partida. Se instalará al cerrar la app.');
        actualizador.instalar();
        return { ok: true };
      }
      if (que === 'elegirCarpeta') {
        const r = await dialog.showOpenDialog(ventana!, { properties: ['openDirectory'], title: 'Carpeta de League of Legends' });
        return { ok: true, valor: r.filePaths[0] ?? null };
      }
      await entrenador.accion(que, x);
      return { ok: true };
    } catch (e) { return { ok: false, error: (e as Error).message }; }
  });

  Menu.setApplicationMenu(null);
  ventana = new BrowserWindow({ width: 1240, height: 860, minWidth: 820, minHeight: 560, backgroundColor: '#000000', title: 'Atomic Elo',
    titleBarStyle: 'hidden', titleBarOverlay: { color: '#000000', symbolColor: '#ededed', height: 32 },
    icon: join(__dirname, 'ui/icono.png'), webPreferences: web });
  cerrar(ventana);
  void ventana.loadFile(join(__dirname, 'ui/index.html'));
  ventana.on('closed', () => { ventana = null; app.quit(); });

  globalShortcut.register('Control+Shift+L', () => { oculto = !oculto; pintarCapa(); });
  globalShortcut.register('Control+Shift+M', mover);

  actualizador.empezar();
  const bucle = (f: () => Promise<number | void>, ms: number) => { const sig = () => void f().catch(() => ms).then(e => setTimeout(sig, e || ms)); sig(); };
  bucle(() => entrenador.paso(), 3000);
  bucle(() => entrenador.pasoVivo(), 1000);
  setInterval(() => {
    if (!capa?.isVisible()) { conTab = false; agarre = null; return; }
    const ahora = apretada(TAB);
    if (ahora !== conTab) { conTab = ahora; opacar(); soltar(); capa.webContents.send('tab', conTab); }
    // se arrastra a mano: el arrastre de Windows le quitaría el foco al juego
    const clic = conTab && !moviendo && apretada(CLIC);
    if (clic) {
      const c = screen.getCursorScreenPoint(), b = capa.getBounds();
      if (!clicAntes && c.x >= b.x && c.y >= b.y && c.x < b.x + b.width && c.y < b.y + b.height) agarre = { x: c.x - b.x, y: c.y - b.y };
      if (agarre) capa.setBounds({ x: c.x - agarre.x, y: c.y - agarre.y, width: ANCHO, height: ALTO });
    } else if (agarre) { agarre = null; guardarPos(); }
    clicAntes = clic;
  }, 16);
});
app.on('will-quit', () => globalShortcut.unregisterAll());
