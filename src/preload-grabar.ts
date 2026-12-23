import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('camara', {
  alEmpezar: (f: (x: unknown) => void) => { ipcRenderer.on('empezar', (_e, x) => f(x)); },
  alParar: (f: () => void) => { ipcRenderer.on('parar', () => f()); },
  di: (que: 'lista' | 'empieza' | 'trozo' | 'acaba' | 'falla', x?: unknown) => ipcRenderer.send('camara', que, x),
});
