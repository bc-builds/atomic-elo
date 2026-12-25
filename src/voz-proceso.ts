import { createReadStream, createWriteStream, mkdirSync, renameSync, rmSync } from 'node:fs';
import { constants, setPriority } from 'node:os';
import { basename, join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { extract } from 'tar-stream';
import bz2 from 'unbzip2-stream';

// Genera la voz en un proceso aparte: si se cae no se lleva la app, y con menos prioridad para no quitarle fotogramas al juego
export type Pide = { que: 'abrir'; archivo: string; carpeta: string } | { que: 'di'; id: number; carpeta: string; texto: string; voz: number; ritmo: number };
export type Da = { que: 'abierto' } | { que: 'dicho'; id: number; muestras: Float32Array; hz: number } | { que: 'falla'; id?: number; porque: string };

export async function abrir(archivo: string, carpeta: string) {
  const tmp = carpeta + '.tmp', x = extract();
  rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
  x.on('entry', (h, s, sigue) => {
    // solo el nombre: nada de lo que venga dentro puede salirse de la carpeta
    if (h.type !== 'file' || !/\.(onnx|json|bin)$|^LICENSE$/.test(basename(h.name))) { s.on('end', sigue); s.resume(); return; }
    pipeline(s, createWriteStream(join(tmp, basename(h.name)))).then(() => sigue(), sigue);
  });
  await pipeline(createReadStream(archivo), bz2(), x);
  rmSync(carpeta, { recursive: true, force: true }); renameSync(tmp, carpeta); rmSync(archivo, { force: true });
}

let motor: Promise<any> | null = null;
const cargar = (c: string) => motor ??= require('sherpa-onnx-node').OfflineTts.createAsync({ maxNumSentences: 1, model: { numThreads: 2, provider: 'cpu', supertonic: {
  durationPredictor: join(c, 'duration_predictor.int8.onnx'), textEncoder: join(c, 'text_encoder.int8.onnx'), vectorEstimator: join(c, 'vector_estimator.int8.onnx'), vocoder: join(c, 'vocoder.int8.onnx'),
  ttsJson: join(c, 'tts.json'), unicodeIndexer: join(c, 'unicode_indexer.bin'), voiceStyle: join(c, 'voice.bin') } } });

const puerto = (process as any).parentPort;
if (puerto) {
  try { setPriority(constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* se queda como estaba */ }
  let fila: Promise<unknown> = Promise.resolve();
  puerto.on('message', ({ data: x }: { data: Pide }) => {
    fila = fila.then(async () => {
      if (x.que === 'abrir') { await abrir(x.archivo, x.carpeta); puerto.postMessage({ que: 'abierto' }); return; }
      // Electron no deja usar memoria de fuera: hay que pedir una copia
      const a = await (await cargar(x.carpeta)).generateAsync({ text: x.texto, enableExternalBuffer: false, generationConfig: { sid: x.voz, numSteps: 8, speed: x.ritmo, extra: { lang: 'es' } } });
      puerto.postMessage({ que: 'dicho', id: x.id, muestras: a.samples, hz: a.sampleRate });
    }).catch(e => puerto.postMessage({ que: 'falla', ...(x.que === 'di' ? { id: x.id } : {}), porque: String((e as Error)?.message ?? e).slice(0, 200) }));
  });
}
