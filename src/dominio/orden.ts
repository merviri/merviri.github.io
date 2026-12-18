/**
 * Orden a mano (elementos de una lista, listas, tareas, botes, álbumes):
 * un número `orden`, menor = más arriba. Lo antiguo no lo tiene y va después,
 * con el orden de siempre.
 */
export interface ConOrden {
  id: string;
  orden?: number | null;
}

const esNumero = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);

/** Para `sort`: primero lo que tiene orden a mano (de menor a mayor); 0 si no lo decide. */
export function compararOrden(a: { orden?: number | null }, b: { orden?: number | null }): number {
  const x = esNumero(a.orden);
  const y = esNumero(b.orden);
  if (x && y) return a.orden! - b.orden!;
  return x === y ? 0 : x ? -1 : 1;
}

/**
 * Tras mover `movido` en `nueva` (la lista ya en su orden nuevo), los «orden»
 * que hay que guardar. Casi siempre, solo el del que se movió (a medio camino
 * entre sus vecinos); si no se puede (lo antiguo sin orden, empates), se
 * renumera todo de 10 en 10.
 */
export function cambiosDeOrden(nueva: ConOrden[], movido: string): { id: string; orden: number }[] {
  const i = nueva.findIndex((x) => x.id === movido);
  if (i < 0 || nueva.length < 2) return [];
  const a = nueva[i - 1]?.orden;
  const b = nueva[i + 1]?.orden;
  let o: number | null = null;
  if (i === 0) { if (esNumero(b)) o = b - 10; }
  else if (i === nueva.length - 1) { if (esNumero(a)) o = a + 10; }
  else if (esNumero(a) && esNumero(b) && a < b) {
    const m = (a + b) / 2;
    if (m > a && m < b) o = m;
  }
  if (o !== null) return nueva[i]!.orden === o ? [] : [{ id: movido, orden: o }];
  return nueva.map((x, k) => ({ id: x.id, orden: (k + 1) * 10 })).filter((c, k) => nueva[k]!.orden !== c.orden);
}

/** Para los formularios que rehacen el registro: que no pierda su sitio. */
export const mantenerOrden = (x: { orden?: number | null } | null | undefined): { orden?: number } =>
  (esNumero(x?.orden) ? { orden: x!.orden! } : {});
