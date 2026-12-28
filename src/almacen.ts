import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { METAS } from './metricas';
import { POOL } from './pool';
import { apuntar } from './registro';
import type { Datos } from './tipos';

const ADC = POOL.BOTTOM, NUEVOS = [523, 202, 498, 110], OTROS = [22, 15, 236]; // los que vinieron después: Aphelios, Jhin, Xayah y Varus; y luego Ashe, Sivir y Lucian
export const vacio = (): Datos => ({
  puuid: '', partidas: [], diario: {}, notas: {}, semana: [], rangos: {}, pistas: {}, campeones: {}, rolesRiot: {}, paginaRunas: null, objetivos: {}, logros: [], charlas: {}, gastoCoach: { mes: '', dolares: 0 }, videos: {}, chequeos: {}, marcas: {}, semanaVista: 0, parcheVisto: '', sesion: { tope: 0, puesta: 0, cerrada: 0 }, hechas: [], hondo: [],
  ajustes: { metas: structuredClone(METAS), carpeta: '', overlay: true, tienda: false, runasSolas: false, flash: '', leerCs: true, sinFiltro: false, topeCoach: 5, carga: true, avisoPos: null, grabar: false, gigas: 30, overlayPos: null, compras: true, voz: [], vozVol: 80, vozQuien: 4, vozRitmo: 110, vozMas: true, delante: true, puestos: ['TOP', 'BOTTOM'], comprasPos: null, opacidad: 85, opacidadTab: 100, fuera: [], tamanos: { general: 100, objetos: 100, carga: 100 }, pool: structuredClone(POOL), adcPuestos: true, adcMas: true, adcOtros: true, saltar: false, avisoOro: 1300, derrotas: 2 },
});

export class Almacen {
  datos: Datos;
  private archivo: string;
  private otra: ReturnType<typeof setTimeout> | null = null;
  constructor(private carpeta: string | null) {
    this.archivo = carpeta ? join(carpeta, 'datos.json') : '';
    this.datos = vacio();
    if (!carpeta || !existsSync(this.archivo)) return;
    try {
      const d = JSON.parse(readFileSync(this.archivo, 'utf8')), base = this.datos;
      const m = d.ajustes?.metas;
      this.datos = { ...base, ...d, ajustes: { ...base.ajustes, ...d.ajustes,
        metas: { TOP: { ...base.ajustes.metas.TOP, ...m?.TOP }, BOTTOM: { ...base.ajustes.metas.BOTTOM, ...m?.BOTTOM } } } };
      // quien venía de antes y no tenía ninguno de ADC, los recibe una vez
      const a = this.datos.ajustes;
      if (!d.ajustes?.adcPuestos && !a.pool.BOTTOM?.length) a.pool = { ...a.pool, BOTTOM: [...ADC] };
      // quien juega con los siete de antes, o casi, recibe una vez los cuatro nuevos. Si se ha hecho su propia lista, no se le toca
      if (!d.ajustes?.adcMas && ADC.filter(c => ![...NUEVOS, ...OTROS].includes(c) && a.pool.BOTTOM?.includes(c)).length >= 4) a.pool = { ...a.pool, BOTTOM: [...new Set([...a.pool.BOTTOM, ...NUEVOS])] };
      a.adcMas = true;
      // y lo mismo con los tres siguientes
      if (!d.ajustes?.adcOtros && ADC.filter(c => !OTROS.includes(c) && a.pool.BOTTOM?.includes(c)).length >= 4) a.pool = { ...a.pool, BOTTOM: [...new Set([...a.pool.BOTTOM, ...OTROS])] };
      a.adcOtros = true;
      // quien ya tenía la voz puesta recibe una vez los avisos nuevos
      if (!d.ajustes?.vozMas && a.voz.length) a.voz = [...new Set([...a.voz, 'sale', 'sucesos', 'plan', 'cs', 'compra', 'cambio', 'muerte'])];
      if (this.datos.ajustes.opacidad === 55) this.datos.ajustes.opacidad = 85; // el valor de serie antiguo se veía poco
    } catch { // roto: se aparta en vez de machacarlo
      renameSync(this.archivo, `${this.archivo}.roto-${Date.now()}`);
    }
  }
  guardar() {
    if (!this.carpeta) return;
    try {
      mkdirSync(this.carpeta, { recursive: true });
      writeFileSync(this.archivo + '.tmp', JSON.stringify(this.datos));
      renameSync(this.archivo + '.tmp', this.archivo);
    } catch (e) { // el antivirus puede tenerlo cogido un momento, o no quedar disco: se vuelve a probar
      apuntar(`guardar: ${(e as Error).message}`);
      this.otra ??= setTimeout(() => { this.otra = null; this.guardar(); }, 700);
      this.otra.unref();
    }
  }
}
