import { app } from 'electron';
import { autoUpdater } from 'electron-updater';

const HORA = 3_600_000;

/** Baja las versiones nuevas de Releases por detrás. Se instalan al cerrar la app o al pedirlo, nunca solas a mitad de nada */
export class Actualizador {
  lista = '';   // versión ya bajada, a falta de reiniciar
  constructor(private cambia: () => void) {}

  empezar() {
    if (!app.isPackaged) return;
    autoUpdater.logger = null;
    autoUpdater.on('error', () => {}); // sin internet no pasa nada: se vuelve a mirar luego
    autoUpdater.on('update-downloaded', i => { this.lista = i.version; this.cambia(); });
    const mirar = () => void autoUpdater.checkForUpdates().catch(() => {});
    mirar();
    setInterval(mirar, HORA);
  }
  async buscar(): Promise<string> {
    if (!app.isPackaged) return 'Solo se actualiza la app instalada.';
    if (this.lista) return `La ${this.lista} ya está bajada. Reinicia para ponerla.`;
    try {
      const r = await autoUpdater.checkForUpdates();
      return r?.isUpdateAvailable ? `Bajando la ${r.updateInfo.version}. Te aviso cuando esté.` : 'Tienes la última versión.';
    } catch { throw Error('No he podido mirar si hay versión nueva. Revisa tu conexión y prueba otra vez.'); }
  }
  instalar() { if (this.lista) autoUpdater.quitAndInstall(true, true); }
}
