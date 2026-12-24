import { closeSync, fsyncSync, ftruncateSync, fstatSync, openSync, readSync, writeSync } from 'node:fs';

// El grabador escribe el vídeo a trocitos (MP4 fragmentado): no se pierde nada si algo se cierra, pero no se puede saltar bien por él.
// Al acabar se le pone el índice completo al final y se esconde el provisional, sin copiar el vídeo. Queda un MP4 normal

interface Caja { tipo: string; de: number; a: number; dentro: number }
const cajas = (b: Buffer, de = 0, a = b.length): Caja[] => {
  const l: Caja[] = [];
  for (let o = de; o + 8 <= a;) {
    let n = b.readUInt32BE(o), dentro = o + 8;
    if (n === 1) { n = Number(b.readBigUInt64BE(o + 8)); dentro += 8; } else if (n === 0) n = a - o;
    if (n < 8 || o + n > a) break;
    l.push({ tipo: b.toString('latin1', o + 4, o + 8), de: o, a: o + n, dentro });
    o += n;
  }
  return l;
};
const busca = (b: Buffer, c: Caja, ...ruta: string[]): Caja => {
  for (const t of ruta) { const x = cajas(b, c.dentro, c.a).find(x => x.tipo === t); if (!x) throw Error(`vídeo sin ${t}`); c = x; }
  return c;
};
const caja = (tipo: string, ...t: Buffer[]) => { const c = Buffer.alloc(8); c.writeUInt32BE(8 + t.reduce((s, x) => s + x.length, 0)); c.write(tipo, 4, 'latin1'); return Buffer.concat([c, ...t]); };
const nums = (...n: number[]) => { const b = Buffer.alloc(n.length * 4); n.forEach((x, i) => b.writeUInt32BE(x, i * 4)); return b; };

interface Muestra { t: number; dur: number; tam: number; clave: boolean }
interface Pista { id: number; muestras: Muestra[]; trozos: { en: number; n: number }[]; base: { dur: number; tam: number; flags: number } }

/** Devuelve lo que dura en segundos. Vale también para una grabación cortada a medias */
export function cerrarMp4(ruta: string): number {
  const f = openSync(ruta, 'r+');
  try {
    const total = fstatSync(f).size, lee = (o: number, n: number) => { const b = Buffer.alloc(n); if (readSync(f, b, 0, n, o) < n) throw Error('vídeo cortado'); return b; };
    let moov: Buffer | null = null, moovEn = 0, fin = 0;
    const pistas = new Map<number, Pista>();
    let pendiente: { b: Buffer; en: number } | null = null;
    for (let o = 0; o + 8 <= total;) {
      const c = lee(o, Math.min(16, total - o)), tipo = c.toString('latin1', 4, 8);
      let n = c.readUInt32BE(0);
      if (n === 1 && c.length === 16) n = Number(c.readBigUInt64BE(8));
      if (n < 8 || o + n > total) break; // el último trozo no llegó entero
      if (tipo === 'moov') { if (moov) break; moov = lee(o, n); moovEn = o; leerMoov(moov, pistas); }
      if (tipo === 'moof') pendiente = { b: lee(o, n), en: o };
      if (tipo === 'mdat' && pendiente) { leerMoof(pendiente.b, pendiente.en, pistas); pendiente = null; fin = o + n; }
      o += n;
    }
    if (!moov || !fin) throw Error('el vídeo está vacío');
    const { nuevo, dur } = hacerMoov(moov, pistas);
    ftruncateSync(f, fin);
    writeSync(f, nuevo, 0, nuevo.length, fin);
    fsyncSync(f);
    // lo último: hasta aquí el archivo sigue valiendo como estaba
    const tapa = Buffer.alloc(16);
    tapa.writeUInt32BE(1); tapa.write('mdat', 4, 'latin1'); tapa.writeBigUInt64BE(BigInt(fin - moovEn), 8);
    writeSync(f, tapa, 0, 16, moovEn);
    fsyncSync(f);
    return dur;
  } finally { closeSync(f); }
}

function leerMoov(b: Buffer, pistas: Map<number, Pista>) {
  const m = cajas(b)[0];
  for (const c of cajas(b, m.dentro, m.a)) if (c.tipo === 'mvex') for (const x of cajas(b, c.dentro, c.a)) if (x.tipo === 'trex') {
    const o = x.dentro + 4;
    pistas.set(b.readUInt32BE(o), { id: b.readUInt32BE(o), muestras: [], trozos: [], base: { dur: b.readUInt32BE(o + 8), tam: b.readUInt32BE(o + 12), flags: b.readUInt32BE(o + 16) } });
  }
}
function leerMoof(b: Buffer, en: number, pistas: Map<number, Pista>) {
  const m = cajas(b)[0];
  for (const traf of cajas(b, m.dentro, m.a).filter(c => c.tipo === 'traf')) {
    const l = cajas(b, traf.dentro, traf.a), h = l.find(c => c.tipo === 'tfhd')!, td = l.find(c => c.tipo === 'tfdt')!;
    let o = h.dentro, flags = b.readUInt32BE(o) & 0xffffff, base = en;
    const p = pistas.get(b.readUInt32BE(o + 4));
    if (!p) continue;
    const pon = { ...p.base }, u32 = () => { const n = b.readUInt32BE(o); o += 4; return n; };
    o += 8;
    if (flags & 1) { base = Number(b.readBigUInt64BE(o)); o += 8; }
    if (flags & 2) o += 4;
    if (flags & 8) pon.dur = u32();
    if (flags & 16) pon.tam = u32();
    if (flags & 32) pon.flags = u32();
    let t = b[td.dentro] === 1 ? Number(b.readBigUInt64BE(td.dentro + 4)) : b.readUInt32BE(td.dentro + 4), sigue = base;
    for (const r of l.filter(c => c.tipo === 'trun')) {
      o = r.dentro; flags = u32() & 0xffffff;
      const n = u32();
      if (flags & 1) { sigue = base + b.readInt32BE(o); o += 4; }
      const primera = flags & 4 ? u32() : null;
      p.trozos.push({ en: sigue, n });
      for (let i = 0; i < n; i++) {
        const dur = flags & 0x100 ? u32() : pon.dur, tam = flags & 0x200 ? u32() : pon.tam, fl = flags & 0x400 ? u32() : i === 0 && primera != null ? primera : pon.flags;
        if (flags & 0x800) o += 4;
        p.muestras.push({ t, dur, tam, clave: !(fl & 0x10000) });
        t += dur; sigue += tam;
      }
    }
  }
}
/** Seguidos iguales, contados: [cuántos, valor] */
const juntar = (l: number[]) => { const r: [number, number][] = []; for (const x of l) if (r.at(-1)?.[1] === x) r.at(-1)![0]++; else r.push([1, x]); return r; };
function conDuracion(b: Buffer, c: Caja, dur: number, en32: number, en64: number): Buffer {
  const x = Buffer.from(b.subarray(c.de, c.a)), o = 8;
  if (x[o] === 1) x.writeBigUInt64BE(BigInt(dur), o + en64); else x.writeUInt32BE(dur, o + en32);
  return x;
}
function hacerMoov(b: Buffer, pistas: Map<number, Pista>): { nuevo: Buffer; dur: number } {
  const m = cajas(b)[0], mvhd = busca(b, m, 'mvhd'), escalaDe = (c: Caja) => b.readUInt32BE(c.dentro + (b[c.dentro] === 1 ? 20 : 12)), escala = escalaDe(mvhd), hechas: Buffer[] = [];
  let mayor = 0;
  for (const trak of cajas(b, m.dentro, m.a).filter(c => c.tipo === 'trak')) {
    const tkhd = busca(b, trak, 'tkhd'), p = pistas.get(b.readUInt32BE(tkhd.dentro + (b[tkhd.dentro] === 1 ? 20 : 12)));
    if (!p?.muestras.length) continue;
    const mdia = busca(b, trak, 'mdia'), mdhd = busca(b, mdia, 'mdhd'), minf = busca(b, mdia, 'minf'), stsd = busca(b, minf, 'stbl', 'stsd'), s = p.muestras;
    // el tiempo de cada imagen es el que falta hasta la siguiente, por si hubo un hueco
    const durs = s.map((x, i) => s[i + 1] ? Math.max(0, s[i + 1].t - x.t) : x.dur), total = durs.reduce((a, x) => a + x, 0), seg = total / escalaDe(mdhd), d = juntar(durs);
    const claves = s.flatMap((x, i) => x.clave ? [i + 1] : []), donde = Buffer.alloc(8 + p.trozos.length * 8), porTrozo: number[] = [];
    donde.writeUInt32BE(p.trozos.length, 4);
    p.trozos.forEach((x, i) => { donde.writeBigUInt64BE(BigInt(x.en), 8 + i * 8); if (x.n !== p.trozos[i - 1]?.n) porTrozo.push(i + 1, x.n, 1); });
    const stbl = caja('stbl', b.subarray(stsd.de, stsd.a), caja('stts', nums(0, d.length, ...d.flat())), ...(claves.length < s.length ? [caja('stss', nums(0, claves.length), Buffer.concat(claves.map(x => nums(x))))] : []),
      caja('stsc', nums(0, porTrozo.length / 3, ...porTrozo)), caja('stsz', nums(0, 0, s.length), Buffer.concat(s.map(x => nums(x.tam)))), caja('co64', donde));
    mayor = Math.max(mayor, seg);
    hechas.push(caja('trak', conDuracion(b, tkhd, Math.round(seg * escala), 20, 28), caja('mdia', conDuracion(b, mdhd, total, 16, 24), ...cajas(b, mdia.dentro, mdia.a).filter(c => c.tipo !== 'mdhd' && c.tipo !== 'minf').map(c => b.subarray(c.de, c.a)),
      caja('minf', ...cajas(b, minf.dentro, minf.a).filter(c => c.tipo !== 'stbl').map(c => b.subarray(c.de, c.a)), stbl))));
  }
  if (!hechas.length) throw Error('el vídeo está vacío');
  return { nuevo: caja('moov', conDuracion(b, mvhd, Math.round(mayor * escala), 16, 24), ...hechas), dur: mayor };
}

/** El índice de un MP4 ya cerrado por la app: cada imagen, cuándo va y en qué sitio del archivo */
function leerIndice(b: Buffer): { id: number; escala: number; muestras: (Muestra & { en: number })[] } {
  const m = cajas(b)[0];
  for (const trak of cajas(b, m.dentro, m.a).filter(c => c.tipo === 'trak')) {
    const tkhd = busca(b, trak, 'tkhd'), mdhd = busca(b, trak, 'mdia', 'mdhd'), stbl = busca(b, trak, 'mdia', 'minf', 'stbl');
    const u = (c: Caja, i: number) => b.readUInt32BE(c.dentro + 4 + i * 4), stts = busca(b, stbl, 'stts'), stsz = busca(b, stbl, 'stsz'), stsc = busca(b, stbl, 'stsc'), co = busca(b, stbl, 'co64'), stss = cajas(b, stbl.dentro, stbl.a).find(c => c.tipo === 'stss');
    const n = u(stsz, 1), durs: number[] = [], claves = stss && new Set(Array.from({ length: u(stss, 0) }, (_, i) => u(stss, 1 + i)));
    for (let i = 0; i < u(stts, 0); i++) for (let k = 0; k < u(stts, 1 + i * 2); k++) durs.push(u(stts, 2 + i * 2));
    const muestras: (Muestra & { en: number })[] = [];
    let t = 0;
    for (let trozo = 0, regla = 0; trozo < u(co, 0) && muestras.length < n; trozo++) {
      while (regla + 1 < u(stsc, 0) && u(stsc, 1 + (regla + 1) * 3) <= trozo + 1) regla++;
      let en = Number(b.readBigUInt64BE(co.dentro + 8 + trozo * 8));
      for (let k = 0; k < u(stsc, 2 + regla * 3) && muestras.length < n; k++) {
        const i = muestras.length, tam = u(stsz, 2 + i);
        muestras.push({ t, dur: durs[i] ?? 0, tam, clave: claves ? claves.has(i + 1) : true, en });
        t += durs[i] ?? 0; en += tam;
      }
    }
    if (muestras.length) return { id: b.readUInt32BE(tkhd.dentro + (b[tkhd.dentro] === 1 ? 20 : 12)), escala: b.readUInt32BE(mdhd.dentro + (b[mdhd.dentro] === 1 ? 20 : 12)), muestras };
  }
  throw Error('el vídeo está vacío');
}
/** Saca un trozo a otro archivo sin volver a comprimir. Empieza en la imagen entera anterior a «de», así que puede salir un par de segundos más. Devuelve dónde empieza y cuánto dura */
export function recortarMp4(origen: string, destino: string, de: number, a: number): { de: number; dur: number } {
  const f = openSync(origen, 'r');
  try {
    const total = fstatSync(f).size, lee = (o: number, n: number) => { const b = Buffer.alloc(n); if (readSync(f, b, 0, n, o) < n) throw Error('vídeo cortado'); return b; };
    let ftyp: Buffer | null = null, moov: Buffer | null = null;
    for (let o = 0; o + 8 <= total;) {
      const c = lee(o, Math.min(16, total - o)), tipo = c.toString('latin1', 4, 8);
      let n = c.readUInt32BE(0);
      if (n === 1 && c.length === 16) n = Number(c.readBigUInt64BE(8));
      if (n < 8 || o + n > total) break;
      if (tipo === 'ftyp') ftyp = lee(o, n);
      if (tipo === 'moov') moov = lee(o, n);
      o += n;
    }
    if (!ftyp || !moov) throw Error('no es un vídeo de la app');
    const { id, escala, muestras: s } = leerIndice(moov);
    let i = s.findLastIndex(x => x.clave && x.t <= de * escala);
    if (i < 0) i = 0;
    const k = s.findIndex(x => x.t >= a * escala), l = s.slice(i, k < 0 ? undefined : k);
    if (!l.length || de * escala >= s.at(-1)!.t + s.at(-1)!.dur) throw Error('ese rato no está en el vídeo');
    const g = openSync(destino, 'w');
    try {
      const datos = l.reduce((n, x) => n + x.tam, 0), cab = Buffer.alloc(16);
      cab.writeUInt32BE(1); cab.write('mdat', 4, 'latin1'); cab.writeBigUInt64BE(BigInt(16 + datos), 8);
      let o = 0;
      const pon = (b: Buffer) => { writeSync(g, b, 0, b.length, o); o += b.length; };
      pon(ftyp); pon(cab);
      const inicio = o;
      for (let n = 0; n < l.length;) { // lo que va seguido se copia de una vez
        let m = n, tam = 0;
        do tam += l[m++].tam; while (m < l.length && l[m].en === l[n].en + tam && tam < 4e6);
        pon(lee(l[n].en, tam)); n = m;
      }
      const { nuevo, dur } = hacerMoov(moov, new Map([[id, { id, muestras: l.map(x => ({ ...x, t: x.t - l[0].t })), trozos: [{ en: inicio, n: l.length }], base: { dur: 0, tam: 0, flags: 0 } }]]));
      pon(nuevo); fsyncSync(g);
      return { de: l[0].t / escala, dur };
    } finally { closeSync(g); }
  } finally { closeSync(f); }
}
