// Hace de partida del LoL en el puerto 2999 para probar el overlay sin el juego
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:https';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const c = mkdtempSync(join(tmpdir(), 'elo-'));
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', join(c, 'k'), '-out', join(c, 'c'), '-days', '1', '-subj', '/CN=rclient']);
const yo = { riotId: 'Yo#1', riotIdGameName: 'Yo', team: 'ORDER', position: '', scores: { creepScore: 50, wardScore: 3 } };
const servir = (puerto, f) => createServer({ key: readFileSync(join(c, 'k')), cert: readFileSync(join(c, 'c')) }, (q, r) => { const x = f(q.url); r.statusCode = x === undefined ? 404 : 200; r.end(JSON.stringify(x ?? {})); }).listen(puerto, '127.0.0.1');
servir(2999, () => ({
  activePlayer: { riotId: 'Yo#1', currentGold: 900 }, allPlayers: [yo], events: { Events: [] },
  gameData: { gameTime: 400 + process.uptime(), gameMode: 'PRACTICETOOL', mapNumber: 11 },
}));
// y si se pide, también de cliente, con el lockfile en esa carpeta
if (process.argv[2]) {
  servir(2998, ruta => ({ '/lol-gameflow/v1/gameflow-phase': 'InProgress', '/lol-gameflow/v1/session': { gameData: { gameId: 777, isCustomGame: true } }, '/lol-summoner/v1/current-summoner': { puuid: 'yo', gameName: 'Yo', tagLine: '1' } })[ruta]);
  writeFileSync(join(process.argv[2], 'lockfile'), 'LeagueClient:1:2998:clave:https');
}
