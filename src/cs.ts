// El juego solo da los CS de 10 en 10 (RiotGames/developer-relations#416), pero tu oro lo da al momento.
// Se leen del marcador de la pantalla (pantalla.ts). Si no se puede, los que faltan se sacan de cada subida de oro y, al llegar a la decena, se corrige lo que se haya desviado

const MELE = 20, MAGO = 14, MAXIMO = 9;
const canon = (t: number) => 50 + Math.floor(t / 90);
/** Oro que cae solo, por segundo (parche 26.16) */
const pasivo = (t: number) => t < 90 ? 0 : t < 900 ? 2.1 : t < 1500 ? 2.3 : 2.6;

/** Cuántos minions explican esa subida, con los menos posibles. 0 si no cuadra con ninguno */
export function minions(oro: number, t: number): number {
  if (oro < 12) return 0;
  let mejor = { n: 0, coste: Infinity };
  for (let c = 0; c <= 1; c++) for (let m = 0; m <= 3; m++) for (let a = 0; a <= 3; a++) {
    const n = c + m + a, error = Math.abs(oro - c * canon(t) - m * MELE - a * MAGO);
    if (n && error <= (n === 1 ? 3.5 : 2.5) && error + n * 1.5 < mejor.coste) mejor = { n, coste: error + n * 1.5 };
  }
  return mejor.n;
}

export interface Muestra { t: number; cs: number; oro: number; /** cambia con lo que da o quita oro sin ser un minion: bajas, torres, compras */ ruido: string }
export class ContadorCs {
  private antes: Muestra | null = null;
  private cuenta = 0;
  private sumados = 0; // los de la última muestra, por si resulta que no eran minions
  private exacto = false; // si algún día Riot lo arregla, manda su número
  /** cuánto se había desviado al llegar a cada decena */
  desvios: number[] = [];
  /** si el número es seguro o un cálculo, y cuántas veces se ha podido leer */
  seguro = false;
  leidos = 0; muestras = 0;
  private visto: number | null = null;
  /** «leido» es lo que pone en la pantalla */
  leer(x: Muestra, leido: number | null = null): number {
    const antes = this.cuenta, nueva = !this.antes || x.t < this.antes.t || x.cs < this.antes.cs;
    if (nueva) { this.leidos = this.muestras = 0; this.visto = null; }
    const calculo = this.calcular(x), otra = this.visto;
    this.muestras++; this.visto = leido;
    this.seguro = this.exacto;
    if (leido == null || this.exacto) return calculo;
    // un salto raro tiene que verse dos veces seguidas
    if (leido !== otra && (nueva || leido < antes || leido - antes > 3)) return calculo;
    this.leidos++; this.seguro = true; this.sumados = 0;
    return this.cuenta = leido;
  }
  private calcular(x: Muestra): number {
    const a = this.antes;
    this.antes = x;
    if (x.cs % 10) this.exacto = true;
    if (!a || x.t < a.t || x.cs < a.cs) { this.cuenta = x.cs; this.sumados = 0; this.desvios = []; this.exacto = x.cs % 10 > 0; return x.cs; }
    if (this.exacto) return this.cuenta = x.cs;
    let n = 0;
    // las bajas a veces se apuntan un instante después que su oro
    if (a.ruido !== x.ruido) this.cuenta -= this.sumados;
    else if (x.t - a.t <= 3) n = minions(x.oro - a.oro - pasivo(x.t) * (x.t - a.t), x.t);
    if (x.cs > a.cs) this.desvios.push(Math.min(0, this.cuenta + n - x.cs));
    this.sumados = n;
    return this.cuenta = Math.min(x.cs + MAXIMO, Math.max(x.cs, this.cuenta + n));
  }
}
