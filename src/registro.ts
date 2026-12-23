// Lo último que ha pasado, en memoria, para poder mandar un informe cuando algo falla. No sale del PC si no lo mandas tú
const lineas: { t: number; texto: string; n: number }[] = [];
export function apuntar(texto: string) {
  const x = lineas.at(-1);
  if (x?.texto === texto) { x.n++; x.t = Date.now(); return; }
  lineas.push({ t: Date.now(), texto: texto.slice(0, 400), n: 1 });
  if (lineas.length > 250) lineas.shift();
}
export const registro = () => lineas.map(l => `${new Date(l.t).toISOString().slice(11, 19)} ${l.texto}${l.n > 1 ? ` (x${l.n})` : ''}`).join('\n');
/** Quita quién eres: nombre, cuenta y carpeta de usuario */
export function limpiar(t: string, privados: (string | number)[]): string {
  for (const p of privados.map(String).filter(p => p.length > 2).sort((a, b) => b.length - a.length)) for (const x of new Set([p, encodeURIComponent(p)])) t = t.split(x).join('<tú>');
  return t.replace(/([\\/]Users[\\/]+)[^\\/\r\n"]+/gi, '$1<tú>').replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '<id>').replace(/item-sets\/\d+/g, 'item-sets/<tú>')
    .replace(/\b\d{9,}\b/g, '<n>'); // con el número de una partida se sabe quién la jugó
}
