import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('elo', {
  estado: () => ipcRenderer.invoke('estado'),
  accion: (que: string, datos?: unknown) => ipcRenderer.invoke('accion', que, datos ?? {}),
  alCambiar: (f: () => void) => { ipcRenderer.on('cambia', () => f()); },
  alAbrir: (f: (id: number) => void) => { ipcRenderer.on('abrir', (_e, id) => f(id)); },
  alTab: (f: (tab: boolean) => void) => { ipcRenderer.on('tab', (_e, t) => f(t)); },
  alVivo: (f: (v: unknown, mover: boolean, sinFiltro: boolean, fuera: string[], tamano: number) => void) => { ipcRenderer.on('vivo', (_e, v, mover, sinFiltro, fuera, tamano) => f(v, mover, sinFiltro, fuera, tamano)); },
});
