import type { Compra, Consejo, Vivo } from './tipos';
import { lista } from './texto';
import { yoEnVivo } from './vivo';

// Lo que se dice en voz alta durante la partida: lo que ya sale en el overlay, en el marcador o en tu plan. Nunca algo que el juego no enseñe,
// ni enfriamientos del rival ni cuándo se pone fuerte, que Riot no lo permite

/** Qué se dice y un ejemplo para escucharlo */
export const AVISOS: Record<string, [string, string]> = {
  objetivos: ['Un minuto antes de dragón, larvas, heraldo y barón', 'Dragón en un minuto.'],
  sale: ['Cuando sale cada uno', 'Ya está el dragón.'],
  sucesos: ['Quién se lleva el dragón o el barón, cuándo vuelve y los inhibidores que caen', 'Dragón para ellos, llevan 2. El siguiente, en 5 minutos.'],
  plan: ['Al empezar, cómo jugar contra tu rival', 'Contra Darius: cambios cortos y fuera antes de que te acumule el sangrado.'],
  sube: ['Al subir de nivel, qué habilidad subir', 'Sube la E.'],
  recuerda: ['Tu objetivo y los recordatorios', 'Recuerda: que no te pille su jungla.'],
  cs: ['Cada cinco minutos, tus CS y cómo vas contra tu rival', 'Minuto 10. Llevas 71 minions, 9 menos que tu meta. En objetos ganas por 400 de oro.'],
  oro: ['Cuando juntas oro para volver a base, y qué te da para comprar', 'Tienes 1300 de oro. Te da para Botas y Tuneladora.'],
  compra: ['Cuando ya te llega para acabar el objeto que toca', 'Ya te llega para la Espada del Rey Arruinado.'],
  cambio: ['Cuando la partida pide cambiar un objeto', 'Mira la build: Botas de mercurio en vez de Botas blindadas. Syndra va 7 a 0 y pega mágico.'],
  muerte: ['Al morir, cuándo vuelves, qué sale pronto y qué comprar', 'Vuelves en 28 segundos. Dragón en 40 segundos. Te da para Brillo.'],
  vision: ['Cuando llevas un rato sin poner visión', 'Llevas 3 minutos sin poner visión.'],
};
/** Las naturales, por su número en el modelo. Primero las que mejor se entienden */
export const VOCES: [string, string][] = [['4', 'Femenina 1'], ['0', 'Femenina 2'], ['2', 'Femenina 3'], ['3', 'Femenina 4'], ['1', 'Femenina 5'], ['5', 'Masculina 1'], ['9', 'Masculina 2'], ['7', 'Masculina 3'], ['6', 'Masculina 4'], ['8', 'Masculina 5'], ['-1', 'La de Windows']];
/** Lo que se sabe además del overlay */
export interface Extra { j?: any; recuerda?: string; rival?: Vivo['rival'] | null; compra?: Compra | null; consejo?: Consejo | null; plan?: { rival: string; texto: string } | null }

const ANTES = 60, CADA_ORO = 120, CADA_VISION = 240, HASTA_PLAN = 100, SEGUNDOS_PALABRA = .4;
// si se juntan varias, primero lo que caduca antes
const ORDEN = ['muerte', 'objetivos', 'sale', 'sube', 'sucesos', 'recuerda', 'plan', 'cambio', 'compra', 'oro', 'cs', 'vision'], VALE: Record<string, number> = { muerte: 6, sube: 5, sale: 10, objetivos: 10, recuerda: 40, plan: 60 };
const minutos = (s: number) => { const m = Math.max(1, Math.round(s / 60)); return m === 1 ? '1 minuto' : `${m} minutos`; };
const EL: Record<string, string> = { 'Dragón ancestral': 'Ya está el dragón ancestral.', Dragón: 'Ya está el dragón.', Larvas: 'Ya están las larvas.', Heraldo: 'Ya está el heraldo.', Barón: 'Ya está el barón.' };
const daPara = (c?: Compra | null) => c?.comprar.length ? `Te da para ${lista([...new Set(c.comprar.map(p => p.nombre))].slice(0, 3))}.` : '';

/** Las primeras frases enteras que quepan, para no soltar un sermón */
export function frases(t: string, tope = 170): string {
  let r = '';
  for (const f of t.match(/[^.!?]+[.!?]*\s*/g) ?? []) { if (r && (r + f).length > tope) break; r += f; }
  return r.trim();
}

export class Voz {
  private t = -1; private antes = new Map<string, number>(); private dicho = new Set<string>(); private alto = false; private oro = -999; private vision = -999;
  private sucesos = 0; private muerto = false; private minuto = 0; private llega = 0; private cambio = ''; private conPlan = false;
  private punto = ''; private cola: { k: string; texto: string; hasta: number }[] = []; private callada = -999;

  /** Lo que toca decir ahora, de una en una. Lo que ya había pasado al abrir la app no se dice */
  mira(v: Vivo, x: Extra, quiere: string[]): string | null {
    if (v.tiempo < this.t - 5) Object.assign(this, new Voz()); // otra partida
    const nueva = this.t < 0, si = (k: string, texto: string) => { if (texto && quiere.includes(k)) this.cola.push({ k, texto, hasta: v.tiempo + (VALE[k] ?? 20) }); };
    for (const o of v.objetivos) {
      const a = this.antes.get(o.nombre);
      if (a != null && a > ANTES && o.en <= ANTES && o.en > ANTES - 10) si('objetivos', `${o.nombre} en un minuto.`);
      if (a != null && a > 0 && a < 10 && o.en === 0) si('sale', EL[o.nombre] ?? '');
    }
    // las larvas y el heraldo dejan su sitio al siguiente justo al salir
    for (const [n, a] of this.antes) if (!v.objetivos.some(o => o.nombre === n) && a > 0 && a < 10 && (n === 'Larvas' || n === 'Heraldo')) si('sale', EL[n]);
    this.antes = new Map(v.objetivos.map(o => [o.nombre, o.en]));
    if (x.j) this.mirarSucesos(v, x.j, nueva, si);

    const r = x.recuerda ?? '';
    if (r && !this.dicho.has(r)) { this.dicho.add(r); si('recuerda', `Recuerda: ${r}.`.replace(/\.\.$/, '.')); }
    if (x.plan && !this.conPlan && v.tiempo >= 15) { this.conPlan = true; if (v.tiempo < HASTA_PLAN) si('plan', `Contra ${x.plan.rival}: ${frases(x.plan.texto)}`); }

    const c = `${x.consejo?.de.id}|${x.consejo?.a.id}`;
    if (c !== this.cambio) { this.cambio = c; if (x.consejo && !nueva) si('cambio', `Mira la build: ${x.consejo.a.nombre} en vez de ${x.consejo.de.nombre}. ${x.consejo.porque.replace(/(\d+)\/(\d+)/g, '$1 a $2')}.`.replace(/\.\.$|\. \.$/, '.')); }
    const llega = x.compra && !x.compra.lleno && x.compra.falta <= 0 ? x.compra.id : 0, justo = !!llega && llega !== this.llega && !nueva && v.tiempo > 120;
    if (justo) si('compra', `Ya te llega para ${x.compra!.nombre}.`);
    this.llega = llega;
    if (v.oroAlto && !this.alto && !nueva && v.tiempo > 120 && v.tiempo - this.oro > CADA_ORO) {
      this.oro = v.tiempo;
      if (!justo || !quiere.includes('compra')) si('oro', `Tienes ${Math.floor(v.oro / 100) * 100} de oro. ${daPara(x.compra)}`.trim());
    }
    this.alto = v.oroAlto;

    // solo si el punto sigue sin gastar un momento después
    const punto = v.sube?.ya ? v.sube.tecla : '';
    if (punto && punto === this.punto) { si('sube', `Sube la ${punto}.`); this.punto = 'dicho'; } else if (!punto || this.punto !== 'dicho') this.punto = punto;

    const m = Math.floor(v.tiempo / 300);
    if (m > this.minuto) { this.minuto = m; if (!nueva && v.tiempo % 300 < 20) si('cs', this.cuentas(v, m * 5, x.rival)); }
    if (v.visionParada != null && v.tiempo - this.vision > CADA_VISION) { this.vision = v.tiempo; if (!nueva) si('vision', `Llevas ${v.visionParada} minutos sin poner visión.`); }
    if (x.j) this.mirarMuerte(v, x, nueva, si);
    this.t = v.tiempo;

    this.cola = this.cola.filter(f => f.hasta >= v.tiempo).sort((a, b) => ORDEN.indexOf(a.k) - ORDEN.indexOf(b.k));
    if (v.tiempo < this.callada || !this.cola.length) return null;
    const { texto } = this.cola.shift()!;
    this.callada = v.tiempo + 1 + texto.split(/\s+/).length * SEGUNDOS_PALABRA;
    return texto;
  }

  private cuentas(v: Vivo, minuto: number, rival: Extra['rival']): string {
    const dif = Math.abs(v.difCs), oro = Math.round(Math.abs(rival?.objetos ?? 0) / 100) * 100;
    return `Minuto ${minuto}. Llevas ${v.cs} minions, ${dif < 3 ? 'justo en tu meta' : `${dif} ${v.difCs > 0 ? 'más' : 'menos'} que tu meta`}.${rival && oro >= 300 ? ` En objetos ${rival.objetos > 0 ? 'ganas' : 'pierdes'} por ${oro} de oro.` : ''}`;
  }

  private mirarSucesos(v: Vivo, j: any, nueva: boolean, si: (k: string, x: string) => void) {
    const ev: any[] = j.events?.Events ?? [], desde = nueva ? ev.length : Math.min(this.sucesos, ev.length), mio = yoEnVivo(j)?.team;
    this.sucesos = ev.length;
    const equipo = (n: string) => j.allPlayers?.find((p: any) => [p.riotId, p.riotIdGameName, p.summonerName].includes(n))?.team;
    const vuelve = (n: string) => v.objetivos.find(o => o.nombre === n)?.en;
    for (const e of ev.slice(desde)) {
      const de = equipo(e.KillerName), quien = de ? de === mio ? 'vosotros' : 'ellos' : '';
      if (e.EventName === 'DragonKill' && quien) {
        const n = ev.slice(0, ev.indexOf(e) + 1).filter(d => d.EventName === 'DragonKill' && d.DragonType !== 'Elder' && equipo(d.KillerName) === de).length, anc = e.DragonType === 'Elder';
        const en = vuelve('Dragón') ?? vuelve('Dragón ancestral');
        si('sucesos', `${anc ? `Ancestral para ${quien}.` : n >= 4 ? `Alma para ${quien}.` : `Dragón para ${quien}${n > 1 ? `, ${de === mio ? 'lleváis' : 'llevan'} ${n}` : ''}.`}${en ? ` ${vuelve('Dragón') == null ? 'El ancestral' : 'El siguiente'}, en ${minutos(en)}.` : ''}`);
      }
      if (e.EventName === 'BaronKill' && quien) { const en = vuelve('Barón'); si('sucesos', `Barón para ${quien}.${en ? ` Vuelve en ${minutos(en)}.` : ''}`); }
      if (e.EventName === 'InhibKilled') {
        const s = String(e.InhibKilled ?? ''), dueno = /T1|TOrder/i.test(s) ? 'ORDER' : /T2|TChaos/i.test(s) ? 'CHAOS' : '';
        if (dueno && mio) si('sucesos', `Cae ${dueno === mio ? 'vuestro' : 'su'} inhibidor. Vuelve en 5 minutos.`);
      }
    }
  }

  private mirarMuerte(v: Vivo, x: Extra, nueva: boolean, si: (k: string, x: string) => void) {
    const yo = yoEnVivo(x.j), muerto = !!yo?.isDead, vuelve = Math.round(yo?.respawnTimer ?? 0);
    if (muerto && !this.muerto && !nueva && vuelve >= 4) {
      const o = v.objetivos.find(o => o.en > 0 && o.en <= 90);
      si('muerte', [`Vuelves en ${vuelve} segundos.`, o && `${o.nombre} en ${o.en} segundos.`, daPara(x.compra)].filter(Boolean).join(' '));
      if (x.compra?.comprar.length) this.oro = v.tiempo; // ya lo ha dicho
    }
    this.muerto = muerto;
  }
}
