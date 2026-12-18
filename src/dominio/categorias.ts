/**
 * Categorías propias («Personalizar»): además de las fijas de gastos y del
 * calendario, cada pareja puede crear las suyas con nombre e icono (p. ej.,
 * «⚜️ Scouts»). Van en `datos/categorias.json` (cifrado) y las ven las dos.
 * Un gasto o un evento guarda el id de la categoría (`p-…`); si la categoría
 * se borra, se muestra como «Otros».
 */
export const RUTA_CATEGORIAS = "datos/categorias.json";

export type AmbitoCategoria = "gasto" | "evento";
export type IdPropia = `p-${string}`;

export interface CategoriaPropia {
  id: IdPropia;
  ambito: AmbitoCategoria;
  nombre: string;
  emoji: string;
}

export interface InfoCategoria {
  emoji: string;
  nombre: string;
}

export const esIdPropia = (x: unknown): x is IdPropia => typeof x === "string" && /^p-[A-Za-z0-9_-]{4,40}$/.test(x);

/** Iconos para elegir rápido (también se puede escribir cualquier emoji). */
export const EMOJIS_SUGERIDOS = ["⚜️", "🏕️", "🎓", "📚", "💼", "🛠️", "🎸", "🎨", "🎭", "⚽", "🏋️", "🧘", "🐶", "🐱", "👶", "🎁", "💊", "🌱", "✈️", "⛪"];

const segmentador = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter("es", { granularity: "grapheme" }) : null;
/** Cuántos «caracteres que se ven» tiene un texto (un emoji compuesto cuenta como uno). */
export const caracteres = (t: string) => (segmentador ? [...segmentador.segment(t)].length : [...t].length);

export function problemaCategoria(nombre: string, emoji: string): string | null {
  const n = nombre.trim();
  if (!n) return "Ponle un nombre.";
  if (n.length > 30) return "El nombre puede tener como mucho 30 letras.";
  const e = emoji.trim();
  if (!e) return "Elige un icono (un emoji).";
  if (caracteres(e) > 2 || /[A-Za-z0-9]/.test(e)) return "El icono tiene que ser un emoji (o dos como mucho).";
  return null;
}

/** Las de un ámbito, por orden alfabético. */
export const deAmbito = (cs: CategoriaPropia[], ambito: AmbitoCategoria) =>
  cs.filter((c) => c.ambito === ambito && esIdPropia(c.id)).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

/** Nombre e icono de una categoría (fija o propia). Si no se encuentra (p. ej., se borró), la de por defecto. */
export function infoCategoria(id: string, fijas: { id: string; emoji: string; nombre: string }[], propias: CategoriaPropia[], porDefecto: InfoCategoria): InfoCategoria {
  const f = fijas.find((x) => x.id === id) ?? propias.find((x) => x.id === id);
  return f ? { emoji: f.emoji, nombre: f.nombre } : porDefecto;
}
