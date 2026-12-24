import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { apuntar } from './registro';
import { ponCifras } from './cruces';

// Las cifras del último parche: GitHub las saca dos veces por semana y la app las baja de ahí. Sin internet valen las últimas, y si no hay, las de serie
const SITIO = 'https://raw.githubusercontent.com/bc-builds/atomic-elo/cifras/cifras.json', CADA = 12 * 3600_000;

export function seguirParche(carpeta: string, trae: (u: string) => Promise<Response>, cambia: () => void) {
  const f = join(carpeta, 'cifras.json');
  try { if (existsSync(f)) ponCifras(JSON.parse(readFileSync(f, 'utf8'))); } catch (e) { apuntar(`cifras guardadas: ${(e as Error).message}`); }
  const mirar = async () => {
    try {
      const r = await trae(SITIO);
      if (!r.ok) throw Error(String(r.status));
      const t = await r.text();
      if (ponCifras(JSON.parse(t))) { writeFileSync(f, t); cambia(); }
    } catch (e) { apuntar(`cifras: ${(e as Error).message}`); }
  };
  void mirar();
  setInterval(() => void mirar(), CADA);
}
