import type { Merviri } from "../../app/app";
import { CATEGORIAS } from "../../dominio/calendario";
import {
  deAmbito, EMOJIS_SUGERIDOS, esIdPropia, problemaCategoria, RUTA_CATEGORIAS,
  type AmbitoCategoria, type CategoriaPropia, type IdPropia,
} from "../../dominio/categorias";
import { CATEGORIAS_GASTO } from "../../dominio/gastos";
import type { Registro } from "../../sync/motor";
import { nuevoId } from "../../util/bytes";
import { campo, confirmarPeligro, dialogoFormulario, h, tostada } from "../dom";
import { texto, volver } from "./comunes";

/**
 * Categorías propias: «＋ Personalizar…» en los selectores de gastos y del
 * calendario, y una pantalla (Ajustes → Categorías) para cambiarlas o borrarlas.
 */
export const propias = (app: Merviri): Registro<CategoriaPropia>[] => app.lista<CategoriaPropia>(RUTA_CATEGORIAS).filter((c) => esIdPropia(c.id));

const NOMBRE_AMBITO: Record<AmbitoCategoria, string> = { gasto: "gastos", evento: "el calendario" };

/** Crear (o cambiar) una categoría propia. Devuelve la categoría, o null si se cancela. */
export async function dialogoCategoria(app: Merviri, ambito: AmbitoCategoria, previa?: CategoriaPropia): Promise<CategoriaPropia | null> {
  let hecha: CategoriaPropia | null = null;
  const emoji = h("input", { name: "emoji", value: previa?.emoji ?? "", required: true, maxlength: 16, autocomplete: "off", class: "corto entrada-emoji", "aria-label": "Icono" });
  const sugerencias = h("div", { class: "fichas" }, EMOJIS_SUGERIDOS.map((e) => h("button", {
    type: "button", class: "ficha ficha-emoji", "aria-label": `Usar ${e}`, onclick: () => { emoji.value = e; },
  }, e)));
  await dialogoFormulario(previa ? "Cambiar la categoría" : `Nueva categoría para ${NOMBRE_AMBITO[ambito]}`, [
    campo("Nombre", h("input", { name: "nombre", value: previa?.nombre ?? "", required: true, maxlength: 30, autocomplete: "off", placeholder: "Scouts" })),
    campo("Icono", emoji, "Elige uno o escribe cualquier emoji."),
    sugerencias,
    h("p", { class: "ayuda" }, "La veréis las dos. Para cambiarla o borrarla: Ajustes → Categorías."),
  ], previa ? "Guardar" : "Crear", async (d) => {
    const nombre = texto(d, "nombre").trim();
    const icono = texto(d, "emoji").trim();
    const problema = problemaCategoria(nombre, icono);
    if (problema) throw new Error(problema);
    const c: CategoriaPropia = { id: previa?.id ?? (`p-${nuevoId()}` as IdPropia), ambito, nombre, emoji: icono };
    await app.guardar<CategoriaPropia>(RUTA_CATEGORIAS, c);
    hecha = c;
  });
  return hecha;
}

const NUEVA = "__nueva__";

/** Selector de la categoría de un gasto, con las propias y «＋ Personalizar…». */
export function selectCategoriaGasto(app: Merviri, actual: string): HTMLSelectElement {
  const opcion = (id: string, emoji: string, nombre: string) => h("option", { value: id, selected: id === actual }, `${emoji} ${nombre}`);
  const nueva = h("option", { value: NUEVA }, "＋ Personalizar…");
  const sel = h("select", { name: "categoria" },
    CATEGORIAS_GASTO.map((c) => opcion(c.id, c.emoji, c.nombre)),
    deAmbito(propias(app), "gasto").map((c) => opcion(c.id, c.emoji, c.nombre)),
    nueva);
  // Una propia que ya no existe: se mantiene (se ve como «Otros»).
  if (actual && ![...sel.options].some((o) => o.value === actual)) sel.insertBefore(h("option", { value: actual, selected: true }, "📦 Otros"), nueva);
  let anterior = sel.value;
  sel.addEventListener("change", () => {
    if (sel.value !== NUEVA) { anterior = sel.value; return; }
    void dialogoCategoria(app, "gasto").then((c) => {
      if (!c) { sel.value = anterior; return; }
      sel.insertBefore(h("option", { value: c.id }, `${c.emoji} ${c.nombre}`), nueva);
      sel.value = anterior = c.id;
    });
  });
  return sel;
}

/** Selector del tipo de un evento (botones), con las propias y «＋ Personalizar». */
export function selectorCategoriaEvento(app: Merviri, actual: string): HTMLElement {
  const opcion = (id: string, emoji: string, nombre: string, marcada: boolean) => h("label", {},
    h("input", { type: "radio", name: "categoria", value: id, checked: marcada }),
    h("span", {}, `${emoji} ${nombre}`));
  const personalizar = h("button", { type: "button", class: "personalizar" }, "＋ Personalizar");
  const grupo = h("div", { class: "selector-categoria", role: "radiogroup", "aria-label": "Tipo" },
    CATEGORIAS.filter((c) => c.id !== "festivo").map((c) => opcion(c.id, c.emoji, c.nombre, actual === c.id)),
    deAmbito(propias(app), "evento").map((c) => opcion(c.id, c.emoji, c.nombre, actual === c.id)),
    personalizar);
  // Una propia que ya no existe: se mantiene marcada (se ve como «Otro»).
  if (actual && !grupo.querySelector<HTMLInputElement>("input:checked")) grupo.insertBefore(opcion(actual, "📌", "Otro", true), personalizar);
  personalizar.addEventListener("click", () => void dialogoCategoria(app, "evento").then((c) => {
    if (!c) return;
    const nueva = opcion(c.id, c.emoji, c.nombre, true);
    grupo.insertBefore(nueva, personalizar);
    nueva.querySelector("input")!.dispatchEvent(new Event("change", { bubbles: true }));
  }));
  return grupo;
}

// ---------------------------------------------------------------------------
// Ajustes → Categorías
// ---------------------------------------------------------------------------

export function vistaCategorias(app: Merviri): HTMLElement {
  const todas = propias(app);
  const seccion = (ambito: AmbitoCategoria, titulo: string, ejemplo: string) => {
    const lista = deAmbito(todas, ambito);
    return h("div", { class: "arriba-mas" },
      h("div", { class: "cabecera-vista" }, h("h2", {}, titulo),
        h("button", { type: "button", class: "boton boton-pequeno", onclick: () => void dialogoCategoria(app, ambito) }, "＋ Nueva")),
      lista.length
        ? h("ul", { class: "elementos" }, lista.map((c) => h("li", {},
          h("button", { type: "button", class: "elemento en-fila", onclick: () => void dialogoCategoria(app, ambito, c) },
            h("span", { class: "emoji-grande", "aria-hidden": "true" }, c.emoji), h("span", { class: "crece" }, c.nombre)),
          h("button", {
            type: "button", class: "boton-icono", "aria-label": `Borrar ${c.nombre}`, title: "Borrar",
            onclick: async () => {
              if (!(await confirmarPeligro(`Borrar «${c.nombre}»`, `Lo que ya tenga esta categoría se verá como «${ambito === "gasto" ? "Otros" : "Otro"}».`, "Borrar"))) return;
              await app.borrar(RUTA_CATEGORIAS, c.id);
              tostada("Categoría borrada", "info", { texto: "Deshacer", hacer: () => void app.guardar<CategoriaPropia>(RUTA_CATEGORIAS, { id: c.id, ambito: c.ambito, nombre: c.nombre, emoji: c.emoji }) });
            },
          }, "🗑️"))))
        : h("p", { class: "secundario pequeno" }, `Todavía no hay. Por ejemplo: ${ejemplo}.`));
  };
  return h("section", {},
    volver("#ajustes", "Ajustes"),
    h("h1", {}, "Categorías propias"),
    h("p", { class: "secundario" }, "Además de las de siempre, podéis crear las vuestras con nombre e icono. También desde «＋ Personalizar» al apuntar algo."),
    seccion("gasto", "💶 Gastos", "🐶 Perro, 🎓 Cursos"),
    seccion("evento", "📅 Calendario", "⚜️ Scouts, 🏋️ Gimnasio"),
  );
}
