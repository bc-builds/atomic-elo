export const TAB = 0x09, CLIC = 0x01;

/** Mira si una tecla está apretada sin quitársela al juego. Solo se pregunta por Tab y el clic izquierdo, y no se guarda nada */
export function lectorTeclas(): (tecla: typeof TAB | typeof CLIC) => boolean {
  if (process.platform !== 'win32') return () => false;
  try {
    const estado = require('koffi').load('user32.dll').func('short __stdcall GetAsyncKeyState(int)');
    return tecla => (estado(tecla) & 0x8000) !== 0;
  } catch { return () => false; }
}
