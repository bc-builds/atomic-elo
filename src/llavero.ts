import { safeStorage } from 'electron';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { apuntar } from './registro';
import type { Llavero } from './coach';

/** La clave del coach, cifrada por Windows: solo se abre con tu usuario y en este PC. No pasa por la ventana ni por datos.json */
export function llavero(carpeta: string): Llavero {
  const f = join(carpeta, 'coach.clave');
  let clave: string | null = null;
  return {
    leer() {
      if (clave == null) try { clave = existsSync(f) ? safeStorage.decryptString(readFileSync(f)) : ''; } catch { clave = ''; apuntar('coach: la clave guardada no se puede abrir'); }
      return clave;
    },
    guardar(k) {
      if (!k) { rmSync(f, { force: true }); clave = ''; return; }
      if (!safeStorage.isEncryptionAvailable()) throw Error('Windows no deja cifrar la clave, así que no la guardo.');
      mkdirSync(carpeta, { recursive: true });
      writeFileSync(f, safeStorage.encryptString(k));
      clave = k;
    },
  };
}
