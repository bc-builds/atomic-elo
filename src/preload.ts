import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('elo', {
  estado: () => ipcRenderer.invoke('estado'),
  accion: (que: string, datos?: unknown) => ipcRenderer.invoke('accion', que, datos ?? {}),
  alCambiar: (f: () => void) => { ipcRenderer.on('cambia', () => f()); },
  alVivo: (f: (v: unknown, mover: boolean) => void) => { ipcRenderer.on('vivo', (_e, v, mover) => f(v, mover)); },
});
