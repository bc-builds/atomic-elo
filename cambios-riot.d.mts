type Cambio = [string, number | string, number | string];
export function cambiosRiot(antes: any, ahora: any, objAntes: any, objAhora: any): { campeones: Record<string, Cambio[]>; objetos: Record<string, { nombre: string; cambios: Cambio[] }> };
