// Saca las cifras de tus veinte campeones, y dónde se juega cada uno de los demás, de las páginas públicas de RiftMind y las deja en un JSON. Lo ejecuta GitHub dos veces por semana.
// Uso: node cifras-parche.mjs salida.json
import { writeFileSync } from 'node:fs';

const TOP = { Irelia: 39, Camille: 164, Yone: 777, Kayle: 10, DrMundo: 36, Mordekaiser: 82 }, BOT = { Vayne: 67, Kaisa: 145, Jinx: 222, Ezreal: 81, Yunara: 804, Yasuo: 157, Corki: 42, Aphelios: 523, Jhin: 202, Xayah: 498, Varus: 110, Ashe: 22, Sivir: 15, Lucian: 236 };
const WEB = 'https://riftmind.gg', espera = ms => new Promise(f => setTimeout(f, ms)), num = s => Number(s.replace(/,/g, '').replace('−', '-'));
const pide = async (u, intento = 0) => {
  const r = await fetch(u, { signal: AbortSignal.timeout(20000) });
  if (r.status >= 500 && intento < 2) { await espera(5000); return pide(u, intento + 1); }
  if (!r.ok) throw Error(`${u}: ${r.status}`);
  return r.text();
};

// si un día dejan de permitirlo, se acabó
const grupos = (await pide(`${WEB}/robots.txt`)).split(/\n(?=user-agent:)/i), todos = grupos.find(g => /^(#.*\n)*user-agent:\s*\*\s*$/im.test(g.split('\n').find(l => /^user-agent/i.test(l)) ?? '')) ?? '';
if (/^disallow:\s*\/(champions.*)?\s*$/im.test(todos)) throw Error('La web ya no permite leer estas páginas.');

const version = JSON.parse(await pide('https://ddragon.leagueoflegends.com/api/versions.json'))[0], dd = async f => JSON.parse(await pide(`https://ddragon.leagueoflegends.com/cdn/${version}/data/en_US/${f}.json`)).data;
const llano = s => s.replace(/&amp;/g, '&').toLowerCase().replace(/[^a-z0-9&]/g, ''), champs = new Map(), objetos = new Map();
for (const c of Object.values(await dd('champion'))) { champs.set(llano(c.name), Number(c.key)); champs.set(llano(c.id), Number(c.key)); }
for (const [id, o] of Object.entries(await dd('item'))) if (Number(id) < 10000 && o.maps?.['11'] && o.gold?.purchasable && !objetos.has(llano(o.name))) objetos.set(llano(o.name), Number(id));

const pagina = async (c, ruta) => {
  await espera(1000);
  const m = (await pide(`${WEB}/champions/${c}/${ruta}`)).match(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) throw Error(`${c}: la página ha cambiado`);
  return JSON.parse(m[1]);
};
const listas = (j, sirve) => (j.mainEntity ?? []).filter(l => sirve(l.name)).map(l => l.itemListElement ?? []);
/** [campeón, rol, % real, partidas, puntos sobre lo esperado] */
const cruces = l => l.flatMap(x => {
  const m = x.description?.match(/([\d.]+)% (?:win rate )?.*?\(([+\-−]?[\d.]+) points vs expected\)/), n = x.description?.match(/([\d,]+) (?:Low Elo |High Elo )?games/), q = x.name?.match(/^(.*) (Top|Jungle|Mid|ADC|Support)$/), id = q && champs.get(llano(q[1]));
  return m && n && id ? [[id, q[2], num(m[1]), num(n[1]), num(m[2])]] : [];
});
const r1 = x => Math.round(x * 10) / 10;
/** Lo malo y lo bueno con sus números. «tope» es dónde acaba cada lista: el que no sale no puede ser peor ni mejor que eso */
function juntar(malos, buenos, rol, valor) {
  const m = cruces(malos).filter(x => x[1] === rol && x[3] >= 300), b = cruces(buenos).filter(x => x[1] === rol && x[3] >= 300);
  return { l: Object.fromEntries([...m, ...b].map(x => [x[0], r1(valor(x))])), m, b };
}
const mediana = l => { const s = [...l].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };

const sale = {}, fallos = [];
let parche = '', fecha = '';
for (const [c, id] of Object.entries({ ...TOP, ...BOT })) {
  const abajo = c in BOT, rol = abajo ? 'ADC' : 'Top', via = abajo ? 'bottom' : 'top';
  try {
    const j = await pagina(c, `${via}/counters`), build = await pagina(c, `${via}/builds`), bajo = n => n.includes('Low Elo');
    parche = j.temporalCoverage?.match(/\d+\.\d+/)?.[0] ?? parche; fecha = j.dateModified ?? fecha;
    // con pocas partidas se acerca a lo que tocaría
    const real = ([, , w, n, d]) => (w * n + (w - d) * 300) / (n + 300);
    const misma = juntar(...['same-role counters', /champions .* is good against/].map(q => listas(j, n => bajo(n) && !n.includes('all-role') && (q.test ? q.test(n) : n.includes(q))).flat()), rol, real);
    if (misma.m.length < 6 || misma.b.length < 6) throw Error(`solo ${misma.m.length} y ${misma.b.length} cruces`);
    const [media, partidas] = [build.description?.match(/([\d.]+)% win rate over ([\d,]+) games/)].flatMap(m => m ? [num(m[1]), num(m[2])] : [0, 0]);
    const y = { cruz: misma.l, topes: [r1(mediana(misma.m.map(real))), r1(mediana(misma.b.map(real)))] };
    if (partidas >= 1000) y.media = media;
    // lo que más se lleva, por si el parche ha cambiado los objetos
    const moda = {};
    for (const x of listas(build, n => n.includes('item builds')).flat()) {
      const m = x.name?.match(/^(Core items|Boots): (.*)$/), p = x.description?.match(/in ([\d,]+) games .* and ([\d.]+)% build pick rate/);
      if (m && p && num(p[1]) >= 300) for (const o of m[2].split(' + ')) { const i = objetos.get(llano(o)); if (i) moda[i] = Math.max(moda[i] ?? 0, num(p[2])); }
    }
    y.moda = moda;
    // los cores completos, con cuánto se hacen y cuánto ganan
    y.cores = listas(build, n => n.includes('item builds')).flat().flatMap(x => {
      const ids = x.name?.match(/^Core items: (.*)$/)?.[1].split(' + ').map(o => objetos.get(llano(o))), p = x.description?.match(/in ([\d,]+) games with ([\d.]+)% win rate and ([\d.]+)% build pick rate/);
      return ids?.length === 3 && ids.every(Boolean) && p && num(p[1]) >= 300 ? [[ids, num(p[3]), num(p[2])]] : [];
    });
    if (abajo) {
      const d = x => x[4], todo = juntar(...['all-role counters', 'all-role champions'].map(q => listas(j, n => bajo(n) && n.includes(q)).flat()), 'Support', d);
      const cola = (q, i) => Math.abs(cruces(listas(j, n => bajo(n) && n.includes(q)).flat()).at(-1)?.[4] ?? 9) * i;
      y.contra = todo.l; y.topesContra = [r1(cola('all-role counters', -1)), r1(cola('all-role champions', 1))];
      const s = await pagina(c, 'bottom/synergies'), duo = juntar(...['weakest bot-lane', 'duo synergies'].map(q => listas(s, n => bajo(n) && n.includes(q) && (q !== 'duo synergies' || !n.includes('weakest'))).flat()), 'Support', d);
      if (duo.m.length < 4 || duo.b.length < 4) throw Error(`solo ${duo.m.length} y ${duo.b.length} parejas`);
      y.con = duo.l; y.topesCon = [r1(Math.max(...duo.m.map(d))), r1(Math.min(...duo.b.map(d)))];
    }
    sale[id] = y;
    console.log(c, Object.keys(y.cruz).length, 'cruces', y.con ? `${Object.keys(y.con).length} parejas` : '', `media ${y.media ?? '?'}`);
  } catch (e) { fallos.push(`${c}: ${e.message}`); console.log('FALLA', c, e.message); }
}
// dónde se juega cada campeón, los de todo el juego: % de sus partidas en top, jungla, mid, ADC y support
const SITIO = ['Top', 'Jungle', 'Mid', 'ADC', 'Support'], roles = {}, CLAVE = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'], meta = Object.fromEntries(CLAVE.map(k => [k, {}]));
for (const c of new Set([...(await pide(`${WEB}/champions`)).matchAll(/riftmind\.gg\/champions\/([A-Za-z]+)"/g)].map(m => m[1]))) {
  await espera(1000);
  try {
    const id = champs.get(llano(c)), t = await pide(`${WEB}/champions/${c}`), x = SITIO.map(r => (t.match(new RegExp(` ${r} has ([\\d.]+)% win rate, ([\\d.]+)% pick rate, and ([\\d,]+) ranked games`))?.slice(1) ?? ['0', '0', '0']).map(num)), n = x.map(y => y[2]), total = n.reduce((a, b) => a + b, 0);
    if (id && total >= 1000) roles[id] = n.map(x => r1(x / total * 100)); else console.log('sin roles', c, total);
    // para la tier list: lo que gana y en qué % de partidas sale, en cada rol
    if (id) x.forEach(([gana, sale, juegos], i) => { if (juegos >= 1000 && sale > 0) meta[CLAVE[i]][id] = [gana, sale]; });
  } catch (e) { console.log('sin roles', c, e.message); }
}
console.log(Object.keys(roles).length, 'campeones con rol');

if (fallos.length > 3 || !parche) throw Error(`Demasiados fallos, no se publica: ${fallos.join('; ')}`);
writeFileSync(process.argv[2] ?? 'cifras.json', JSON.stringify({ v: 1, parche, fecha, campeones: sale, ...(Object.keys(roles).length >= 150 ? { roles, meta } : {}) }));
console.log(`Parche ${parche}, ${fecha}, ${Object.keys(sale).length} campeones`);
