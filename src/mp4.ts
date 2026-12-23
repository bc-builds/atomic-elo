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
