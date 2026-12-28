// Qué números cambia Riot de un parche a otro, comparando sus propios datos (Data Dragon). El daño de las habilidades no viene ahí
const r2 = x => Math.round(x * 100) / 100, llano = s => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
/** Las estadísticas de un objeto: {vida: 300, …}. Las que van en % llevan el signo en el nombre */
const lineas = o => Object.fromEntries([...(o.description.match(/<stats>([\s\S]*?)<\/stats>/)?.[1] ?? '').matchAll(/<attention>\s*([\d.,]+)\s*(%?)\s*<\/attention>\s*(%?)\s*(?:de )?([^<]+)/g)].map(m => [`${m[2] || m[3] ? '% de ' : ''}${llano(m[4])}`, Number(m[1].replace(',', '.'))]));
const pasiva = o => llano(o.description.replace(/<stats>[\s\S]*?<\/stats>/, ''));
const seVende = o => !!o?.maps?.['11'] && !!o.gold?.purchasable;

export function cambiosRiot(antes, ahora, objAntes, objAhora) {
  const campeones = {}, objetos = {};
  for (const [k, c] of Object.entries(ahora)) {
    const a = antes[k], l = [];
    if (!a) continue;
    for (const [s, v] of Object.entries(c.stats)) if (a.stats[s] != null && r2(a.stats[s]) !== r2(v)) l.push([s, r2(a.stats[s]), r2(v)]);
    c.spells.forEach((h, i) => { for (const [de, a_] of [['cooldownBurn', 'cd'], ['costBurn', 'coste'], ['rangeBurn', 'alcance']]) {
      const x = a.spells[i]?.[de], y = h[de];
      if (x && y && x !== y && !/25000|\b0\b/.test(`${x}/${y}`.replace(/\d+\.\d+/g, '1'))) l.push([`${'QWER'[i]}.${a_}`, x, y]);
    } });
    if (l.length) campeones[c.key] = l;
  }
  for (const id of new Set([...Object.keys(objAntes), ...Object.keys(objAhora)])) {
    if (Number(id) >= 10000) continue; // los de otros modos
    const a = objAntes[id], b = objAhora[id], va = seVende(a), vb = seVende(b), l = [];
    if (!va && !vb) continue;
    if (va !== vb) l.push([vb ? 'nuevo' : 'fuera', 0, 0]);
    else {
      if (a.gold.total !== b.gold.total) l.push(['precio', a.gold.total, b.gold.total]);
      const x = lineas(a), y = lineas(b);
      for (const s of new Set([...Object.keys(x), ...Object.keys(y)])) if (x[s] !== y[s]) l.push([s, x[s] ?? 0, y[s] ?? 0]);
      if (pasiva(a) !== pasiva(b)) l.push(['texto', 0, 0]);
    }
    if (l.length) objetos[id] = { nombre: (b ?? a).name, cambios: l };
  }
  return { campeones, objetos };
}
