const TAB = 0x09;

/** Mira si Tab está apretada sin quitársela al juego. Solo pregunta por esa tecla y no guarda nada */
export function lectorTab(): () => boolean {
  if (process.platform !== 'win32') return () => false;
  try {
    const estado = require('koffi').load('user32.dll').func('short __stdcall GetAsyncKeyState(int)');
    return () => (estado(TAB) & 0x8000) !== 0;
  } catch { return () => false; }
}
