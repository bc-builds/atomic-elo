// Lo que se dice, escrito como suena: la voz lee mejor «setenta y un» que «71»
const U = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve',
  'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
const D = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
const C = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
const corta = (t: string) => t.replace(/veintiuno$/, 'veintiún').replace(/uno$/, 'un');
export function enLetras(n: number): string {
  if (n < 30) return U[n];
  if (n < 100) return D[Math.floor(n / 10)] + (n % 10 ? ` y ${U[n % 10]}` : '');
  if (n < 1000) return n === 100 ? 'cien' : C[Math.floor(n / 100)] + (n % 100 ? ` ${enLetras(n % 100)}` : '');
  if (n >= 1e6) return String(n);
  const m = Math.floor(n / 1000);
  return `${m === 1 ? 'mil' : `${corta(enLetras(m))} mil`}${n % 1000 ? ` ${enLetras(n % 1000)}` : ''}`;
}
const LETRA: Record<string, string> = { Q: 'cu', W: 'uve doble', E: 'e', R: 'erre' };
export const hablado = (t: string) => t
  .replace(/(\d)\.(\d{3})(?!\d)/g, '$1$2').replace(/%/g, ' por ciento').replace(/\bCS\b/g, 'minions').replace(/\bvs\.?(?=\s)/gi, 'contra')
  .replace(/(\d+),(\d+)/g, (_t, a, b) => `${enLetras(Number(a))} coma ${enLetras(Number(b))}`)
  // delante de un nombre, «uno» se acorta: un minuto, veintiún minions, una muerte
  .replace(/(\d+)(?=(\s+(?:de\s)?)?([a-záéíóúñ]+)?)/gi, (n, _s, hueco, sigue) => {
    const l = enLetras(Number(n)), pega = hueco?.trim() === '' && sigue && !/^(a|de|en|y|o|más|menos|por|contra)$/i.test(sigue);
    return !pega ? l : /^(muertes?|partidas?|torres?|oleadas?|larvas?|kills?|veces|vez|horas?|cargas?)$/i.test(sigue) ? l.replace(/uno$/, 'una') : corta(l);
  })
  .replace(/(?<![\p{L}\d])([QWER])(?![\p{L}\d'])/gu, (_t, x) => LETRA[x]).replace(/\s{2,}/g, ' ').trim();
