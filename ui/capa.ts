// Lo común a los tres overlays: el tamaño y el pie de cuando los colocas
const elo = (window as any).elo;
export const talla = (t = 100) => { document.getElementById('capa')!.style.setProperty('--z', String(t / 100)); };
export const mover = '<p class="coloca">Arrástrame<button data-quitar>Quitar</button></p>';
if (typeof document !== 'undefined') document.addEventListener('click', ev => { if ((ev.target as Element).closest('[data-quitar]')) void elo.accion('capaFuera'); });
