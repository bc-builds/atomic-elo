// Hace de partida del LoL en el puerto 2999 para probar el overlay sin el juego
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { createServer } from 'node:https';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const c = mkdtempSync(join(tmpdir(), 'elo-'));
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', join(c, 'k'), '-out', join(c, 'c'), '-days', '1', '-subj', '/CN=rclient']);
const yo = { riotId: 'Yo#1', riotIdGameName: 'Yo', team: 'ORDER', position: '', scores: { creepScore: 50, wardScore: 3 } };
createServer({ key: readFileSync(join(c, 'k')), cert: readFileSync(join(c, 'c')) }, (_q, r) => r.end(JSON.stringify({
  activePlayer: { riotId: 'Yo#1', currentGold: 900 }, allPlayers: [yo], events: { Events: [] },
  gameData: { gameTime: 400 + process.uptime(), gameMode: 'PRACTICETOOL', mapNumber: 11 },
}))).listen(2999, '127.0.0.1');
