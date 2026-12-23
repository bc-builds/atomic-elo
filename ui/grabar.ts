const { camara } = window as unknown as { camara: { alEmpezar(f: (x: { id: string; ancho: number; alto: number; bits: number }) => void): void; alParar(f: () => void): void; di(que: string, x?: unknown): void } };
let grabadora: MediaRecorder | null = null;

camara.alEmpezar(async ({ id, ancho, alto, bits }) => {
  try {
    // solo la ventana del juego: ni el escritorio, ni avisos, ni otras ventanas
    const video: any = { mandatory: { chromeMediaSource: 'desktop', chromeMediaSourceId: id, minWidth: ancho, maxWidth: ancho, minHeight: alto, maxHeight: alto, maxFrameRate: 30 } };
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video });
    const mimeType = ['avc1.640033', 'avc1.64002A', 'avc1.42E033', 'vp9'].map(c => `video/mp4;codecs=${c}`).find(t => MediaRecorder.isTypeSupported(t));
    if (!mimeType) throw Error('este PC no puede grabar en MP4');
    const g = grabadora = new MediaRecorder(s, { mimeType, videoBitsPerSecond: bits, videoKeyFrameIntervalDuration: 2000 } as MediaRecorderOptions);
    let cola = Promise.resolve();
    g.onstart = () => camara.di('empieza');
    g.ondataavailable = e => { cola = cola.then(async () => { if (e.data.size) camara.di('trozo', new Uint8Array(await e.data.arrayBuffer())); }); };
    g.onerror = e => { const x = (e as any).error?.message ?? 'se ha cortado la grabación'; cola = cola.then(() => camara.di('falla', x)); };
    g.onstop = () => { cola = cola.then(() => camara.di('acaba')); };
    s.getVideoTracks()[0].onended = () => { if (g.state !== 'inactive') g.stop(); };
    g.start(1000);
  } catch (e) { camara.di('falla', (e as Error).message || 'el juego no se deja capturar'); }
});
camara.alParar(() => { if (grabadora && grabadora.state !== 'inactive') grabadora.stop(); else camara.di('acaba'); });
camara.di('lista');
export {};
