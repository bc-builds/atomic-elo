// Abre el vídeo con Electron y mira los colores en varios segundos: tienen que ser los del juego falso y cambiar
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const c = mkdtempSync(join(tmpdir(), 'elo-')), video = pathToFileURL(resolve(process.argv[2])).href;
writeFileSync(join(c, 'v.html'), '<body></body>');
writeFileSync(join(c, 'main.js'), `const { app, BrowserWindow } = require('electron');
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false, webPreferences: { webSecurity: false } }); await w.loadFile(${JSON.stringify(join(c, 'v.html'))});
  const r = await w.webContents.executeJavaScript(\`(async () => {
    const v = document.createElement('video'), l = []; v.src = ${JSON.stringify(video)}; await new Promise((s, n) => { v.onloadeddata = s; v.onerror = () => n(Error(v.error.message)); });
    const x = document.createElement('canvas').getContext('2d');
    for (let t = 1.5; t < v.duration - 1; t += 1) { v.currentTime = t; await new Promise(s => { v.onseeked = s; }); x.drawImage(v, 0, 0, 300, 150); l.push([...x.getImageData(150, 20, 1, 1).data].slice(0, 3).map(n => n > 128 ? 1 : 0).join('')); }
    return { ancho: v.videoWidth, alto: v.videoHeight, dur: v.duration, l };
  })()\`);
  console.log(JSON.stringify(r)); app.exit(new Set(r.l.filter(x => ['100', '010', '001'].includes(x))).size === 3 ? 0 : 1);
}).catch(e => { console.log(String(e)); app.exit(1); });`);
const r = spawnSync(createRequire(import.meta.url)('electron'), [join(c, 'main.js')], { encoding: 'utf8', timeout: 60000 });
console.log(r.stdout, r.status ? r.stderr : '');
process.exit(r.status ?? 1);
