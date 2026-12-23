import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Fuente } from './tipos';

// Abre la repetición con el propio cliente y la lleva a un minuto con el Replay API de Riot (developer.riotgames.com/replay-apis.html)

/** Riot lo trae apagado: se enciende con una línea en game.cfg. Solo se toca esa línea. Devuelve false si no encuentra el archivo */
export function permitir(carpetas: string[], si: boolean): boolean {
  let hay = false;
  for (const f of new Set(carpetas.flatMap(c => [join(c, 'Config/game.cfg'), join(c, 'Game/Config/game.cfg')]))) {
    if (!existsSync(f)) continue;
    hay = true;
    const t = readFileSync(f, 'latin1'), n = ponerLinea(t, si);
    if (n !== t) { writeFileSync(f + '.elo', n, 'latin1'); renameSync(f + '.elo', f); }
  }
  return hay;
}
export function ponerLinea(t: string, si: boolean): string {
  const fin = t.includes('\r\n') ? '\r\n' : '\n', sin = t.replace(/^EnableReplayApi[ \t]*=.*(\r?\n|$)/gmi, '');
  if (!si) return sin;
  if (/^EnableReplayApi[ \t]*=[ \t]*1[ \t]*\r?$/mi.test(t)) return t;
  const linea = `EnableReplayApi=1${fin}`;
  return /^\[General\][ \t]*\r?\n/mi.test(sin) ? sin.replace(/^\[General\][ \t]*\r?\n/mi, m => m + linea) : `[General]${fin}${linea}${sin}`;
}

export interface Reproductor { leer(): Promise<{ time: number; length: number }>; poner(x: { time: number; paused: boolean }): Promise<unknown> }
interface Pedido { fuente: Fuente; rep: Reproductor; id: number; dur: number; t: number; saltar: boolean; di: (t: string) => void; espera?: number }
const CUERPO = { componentType: 'replay-button_match-history' };

/** Devuelve lo que hay que decirle al usuario */
export async function verEn({ fuente: f, rep, id, dur, t, saltar, di, espera = 2000 }: Pedido): Promise<string> {
  const dormir = () => new Promise(r => setTimeout(r, espera)), min = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  // unos segundos antes, para ver cómo se llega
  const ir = async () => { await rep.poner({ time: Math.max(0, t - 20), paused: false }); return `Repetición en el ${min}, 20 segundos antes.`; };
  const abierta = () => rep.leer().catch(() => null);
  const ya = await abierta();
  if (ya && ya.length > 0) {
    if (Math.abs(ya.length - dur) <= 20) return ir(); // la duración dice si es esta
    throw Error('Tienes abierta la repetición de otra partida. Ciérrala primero.');
  }

  const ruta = `/lol-replays/v1/metadata/${id}`, estado = async () => (await f.get(ruta).catch(() => null))?.state as string | undefined;
  let s = await estado();
  if (!s) {
    const j = await f.get(`/lol-match-history/v1/games/${id}`);
    await f.post(`/lol-replays/v2/metadata/${id}/create`, { gameVersion: j.gameVersion ?? '', gameType: j.gameType ?? '', queueId: j.queueId, gameEnd: j.gameCreation + j.gameDuration * 1000 }).catch(() => {});
  }
  let pedida = false;
  for (let i = 0; ; i++) {
    s = await estado();
    if (s === 'watch') break;
    if (s === 'incompatible' || s === 'missingOrExpired' || s === 'lost' || s === 'unsupported') throw Error('Esa repetición ya no se puede ver: solo duran hasta el siguiente parche.');
    if ((s === 'download' || s === 'retryDownload') && !pedida) { pedida = true; di('Bajando la repetición…'); await f.post(`/lol-replays/v1/rofls/${id}/download`, CUERPO); }
    else if (s === 'error' || i >= 60) throw Error('El cliente no ha podido bajar la repetición. Prueba desde su historial.');
    await dormir();
  }
  di('Abriendo la repetición…');
  await f.post(`/lol-replays/v1/rofls/${id}/watch`, CUERPO);
  if (!saltar) return `Repetición abierta. Ve al ${min}. Si quieres que salte sola, actívalo en Ajustes.`;
  for (let i = 0; i < 60; i++) {
    await dormir();
    const p = await abierta();
    if (p && p.length > 0 && p.time > 0) return ir();
  }
  return `No he podido saltar sola: ve tú al ${min}.`;
}
