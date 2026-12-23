import type { Objeto, PiezaBuild } from './tipos';
import type { Llevo } from './compra';
import { yoEnVivo } from './vivo';

// Al acabar la misión de ADC las botas pasan a su propio hueco y el juego deja de decirlas: su lista solo trae los huecos 0 a 6
// (RiotGames/developer-relations#1238). Aquí se deducen: lo que cambia el oro tiene que cuadrar con lo que cambia la bolsa
type Objetos = Record<number, Objeto>;
const BASICAS = [1001, 2422], HUECO = 8, TARDE = 14 * 60;
const esBota = (O: Objetos, id: number): boolean => BASICAS.includes(id) || (O[id]?.de ?? []).some(x => esBota(O, x));
const precio = (O: Objetos, id: number) => O[id === 2422 ? 1001 : id]?.precio ?? 0;
const cerca = (x: number, y: number) => x >= y - 20 && x <= y + 5; // entre lectura y lectura entra algo de oro

export class Calzado {
  /** las que llevas en el hueco de la misión; 0, ninguna que se sepa */
  puestas = 0;
  private antes: { t: number; quien: string; oro: number; items: Llevo[]; sucesos: string } | null = null;
  private vistas = { id: 0, t: 0 }; // las últimas que salían en la lista y desde cuándo
  private compra: { t: number; antes: number } | null = null; // para saber si la deshaces
  private otros = new Map<string, number>();

  /** Devuelve la partida con las botas en su sitio, para ti y para el otro ADC */
  mira(j: any, O: Objetos, prevista: PiezaBuild | null = null, rol: string | null = null): any {
    const yo = yoEnVivo(j), t = j.gameData?.gameTime ?? 0;
    if (!yo || !O[1001]) return j;
    const quien = `${yo.riotId ?? yo.summonerName}:${yo.rawChampionName}`;
    if (this.antes && (t < this.antes.t - 5 || quien !== this.antes.quien)) { this.puestas = 0; this.antes = null; this.vistas = { id: 0, t: 0 }; this.compra = null; this.otros.clear(); }
    const adc = (p: any) => (p.position || (p === yo ? rol : '')) === 'BOTTOM';
    if (adc(yo)) this.mias(yo, j, t, quien, O, prevista);
    const pon = (p: any) => {
      if (!adc(p)) return p;
      const k = `${p.team}:${p.riotId ?? p.summonerName}`, lista: Llevo[] = p.items ?? [], suya = lista.find(x => esBota(O, x.itemID))?.itemID;
      // de los demás no se sabe el oro: se quedan con las últimas que se les vieron
      if (p !== yo && suya) this.otros.set(k, suya);
      const id = suya ? 0 : p === yo ? this.puestas : lista.length ? this.otros.get(k) ?? 0 : 0;
      return id ? { ...p, items: [...lista, { itemID: id, count: 1, slot: HUECO }] } : p;
    };
    return { ...j, allPlayers: j.allPlayers.map(pon) };
  }

  private mias(yo: any, j: any, t: number, quien: string, O: Objetos, prevista: PiezaBuild | null) {
    const items: Llevo[] = yo.items ?? [], oro = j.activePlayer?.currentGold ?? 0, a = this.antes, s = yo.scores ?? {};
    const sucesos = [s.kills, s.assists, j.events?.Events?.length].join(), hay = items.find(x => esBota(O, x.itemID))?.itemID ?? 0;
    const vale = (l: Llevo[]) => l.reduce((n, x) => n + precio(O, x.itemID) * (x.count || 1), 0);
    this.antes = { t, quien, oro, items, sucesos };
    if (hay) { if (hay !== this.vistas.id) this.vistas = { id: hay, t }; this.puestas = 0; return; }
    if (!a) { if (t >= TARDE && prevista) this.puestas = prevista.id; return; } // la app se abre tarde: a estas alturas un ADC ya las lleva
    const gasto = a.oro - oro, tenia = a.items.find(x => esBota(O, x.itemID))?.itemID ?? 0;
    if (tenia) {
      if (!items.length) { this.antes = a; return; } // lectura a medias
      const p = precio(O, tenia), sale = -gasto;
      const vendidas = cerca(-sale, -p * .7) || t - this.vistas.t < 60 && cerca(-sale, -p); // vender devuelve el 70%; deshacer, todo
      this.vistas = { id: 0, t: 0 };
      if (vendidas) return;
      this.puestas = tenia;
      this.compra = null;
      return;
    }
    // lo pagado que no está en la bolsa. Las piezas que se gastan en la mejora ya restan de ella
    const falta = gasto - (vale(items) - vale(a.items)), ahora = precio(O, this.puestas);
    if (gasto >= 100) {
      const van = Object.keys(O).map(Number).filter(id => id !== this.puestas && id !== 2422 && esBota(O, id) && precio(O, id) > ahora && cerca(falta, precio(O, id) - ahora));
      const id = van.find(x => x === prevista?.id) ?? van[0];
      if (id) { this.compra = { t, antes: this.puestas }; this.puestas = id; }
    } else if (this.puestas && sucesos === a.sucesos && gasto < -100) {
      if (this.compra && t - this.compra.t < 60 && cerca(falta, precio(O, this.compra.antes) - ahora)) { this.puestas = this.compra.antes; this.compra = null; }
      else if (ahora > 300 && cerca(falta, -ahora * .7)) { this.puestas = 0; this.compra = null; }
    }
  }
}
