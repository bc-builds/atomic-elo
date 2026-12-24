import { readFileSync } from 'node:fs';
import { Agent, request } from 'node:https';
import { join } from 'node:path';
import { apuntar } from './registro';
import type { Fuente } from './tipos';

// El cliente y la partida usan un certificado propio de Riot. Solo se salta la comprobación aquí, y solo contra este mismo PC
const agente = new Agent({ keepAlive: true, rejectUnauthorized: false });

export function pedir(puerto: number, ruta: string, clave?: string, espera = 8000, cuerpo?: string, metodo = 'PUT'): Promise<Buffer> {
  return new Promise((ok, mal) => {
    const r = request({ host: '127.0.0.1', port: puerto, path: ruta, agent: agente, timeout: espera, method: cuerpo == null ? 'GET' : metodo,
      headers: { Accept: 'application/json', ...(cuerpo == null ? {} : { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(cuerpo) }), ...(clave ? { Authorization: 'Basic ' + Buffer.from('riot:' + clave).toString('base64') } : {}) } }, res => {
      const trozos: Buffer[] = [];
      res.on('data', t => trozos.push(t)).on('error', mal).on('end', () => {
        if (res.statusCode! >= 200 && res.statusCode! < 300) ok(Buffer.concat(trozos));
        else { apuntar(`cliente ${cuerpo == null ? 'GET' : metodo} ${ruta}: ${res.statusCode} ${Buffer.concat(trozos).toString('utf8').slice(0, 160)}`); mal(Object.assign(Error(`${ruta}: ${res.statusCode}`), { estado: res.statusCode })); }
      });
    });
    r.on('timeout', () => r.destroy(Error('sin respuesta'))).on('error', mal).end(cuerpo);
  });
}

const leer = (f: string) => { try { return readFileSync(f, 'utf8'); } catch { return ''; } };

export function carpetas(elegida: string): string[] {
  const yaml = leer(join(process.env.ProgramData ?? 'C:\\ProgramData',
    'Riot Games/Metadata/league_of_legends.live/league_of_legends.live.product_settings.yaml'));
  const instalada = /product_install_full_path:\s*"?([^"\r\n]+)"?/.exec(yaml)?.[1];
  return [elegida, instalada, 'C:\\Riot Games\\League of Legends', 'D:\\Riot Games\\League of Legends'].filter((x): x is string => !!x);
}

/** Con el cliente abierto, el lockfile dice en qué puerto escucha y con qué clave */
export function buscarCliente(elegida: string): Fuente | null {
  for (const c of carpetas(elegida)) {
    const [, , puerto, clave] = leer(join(c, 'lockfile')).trim().split(':');
    if (puerto && clave) return {
      get: async ruta => JSON.parse((await pedir(Number(puerto), ruta, clave)).toString('utf8')),
      put: async (ruta, cuerpo) => { await pedir(Number(puerto), ruta, clave, 8000, JSON.stringify(cuerpo)); },
      post: async (ruta, cuerpo) => { await pedir(Number(puerto), ruta, clave, 8000, JSON.stringify(cuerpo), 'POST'); },
      patch: async (ruta, cuerpo) => { await pedir(Number(puerto), ruta, clave, 8000, JSON.stringify(cuerpo), 'PATCH'); },
      borra: async ruta => { await pedir(Number(puerto), ruta, clave, 8000, '', 'DELETE'); },
      bin: ruta => pedir(Number(puerto), ruta, clave),
    };
  }
  return null;
}
export const enPartida = async () => JSON.parse((await pedir(2999, '/liveclientdata/allgamedata', undefined, 1500)).toString('utf8'));
/** El Replay API contesta en el mismo puerto que la partida, solo si está permitido y hay una repetición abierta */
export const reproductor = {
  leer: async () => JSON.parse((await pedir(2999, '/replay/playback', undefined, 1500)).toString('utf8')),
  poner: (x: unknown) => pedir(2999, '/replay/playback', undefined, 5000, JSON.stringify(x), 'POST'),
};
