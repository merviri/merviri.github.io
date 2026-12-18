/**
 * Novedades de Merviri: lo que sale arriba la primera vez que se abre la app
 * después de una actualización, en cada dispositivo. La más nueva, primero.
 * Al añadir cambios que se noten, añadir aquí una entrada (sin nombres ni
 * nada que identifique: el código es público).
 */
export interface Novedad {
  /** «AAAA-MM-DD-n»: se ordenan como texto. */
  id: string;
  titulo: string;
  puntos: string[];
}

export const NOVEDADES: Novedad[] = [
  {
    id: "2026-12-18-3",
    titulo: "Ordenar arrastrando",
    puntos: [
      "↕️ Dentro de cada lista: arrastra el ⠿ de cada cosa para ponerla donde quieras.",
      "📝 Las listas (Listas → «Ordenar»), los botes (Gastos → «↕ Ordenar botes») y los álbumes (Álbum → Álbumes → «↕ Ordenar»).",
      "✅ Las tareas de «Hoy» y las de «Sin fecha» (las demás van por su día).",
    ],
  },
  {
    id: "2026-12-18-2",
    titulo: "Listas, pagos, fotos y estas novedades",
    puntos: [
      "💶 En la portada y en Gastos, el último pago de cada una, aunque lo apunte la otra: así sabéis hasta dónde lleváis apuntado.",
      "📷 Si alguna foto no se puede subir, «Reintentar» sube solo esas; y si una ya estaba en el álbum, avisa y no se repite.",
      "✨ Y esto: cuando Merviri se actualice, aquí arriba veréis lo nuevo.",
    ],
  },
  {
    id: "2026-12-18-1",
    titulo: "Gastos y categorías",
    puntos: [
      "💶 «+ Gasto» junto a «+ Bote»: eliges el bote en el propio formulario (por defecto, «Rutina»).",
      "📊 Gastos → «Resumen»: el mes con todos los botes juntos (vuestra parte).",
      "🏷️ Categorías propias con nombre e icono («＋ Personalizar») en gastos y en el calendario.",
    ],
  },
];

/** Lo que este dispositivo aún no ha visto. Sin registro, se enseña lo de diciembre de 2026 en adelante. */
export function novedadesPendientes(vista: string | null, lista: Novedad[] = NOVEDADES): Novedad[] {
  const desde = vista ?? "2026-12-01";
  return lista.filter((n) => n.id > desde);
}

export const ultimaNovedad = (lista: Novedad[] = NOVEDADES): string | null => lista.reduce<string | null>((m, n) => (!m || n.id > m ? n.id : m), null);
