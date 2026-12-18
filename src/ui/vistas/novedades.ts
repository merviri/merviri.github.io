import type { Merviri } from "../../app/app";
import { NOVEDADES, novedadesPendientes, ultimaNovedad, type Novedad } from "../../novedades";
import { h } from "../dom";
import { volver } from "./comunes";

/** Hasta qué novedad ha visto este dispositivo (cada móvil, la suya). */
const CLAVE = "merviri:novedades-vistas";

function vista(): string | null {
  try { return localStorage.getItem(CLAVE); } catch { return null; }
}

function marcarVistas() {
  const u = ultimaNovedad();
  try { if (u) localStorage.setItem(CLAVE, u); } catch { /* sin almacenamiento */ }
}

const bloque = (n: Novedad, titulo: "h2" | "h3") => h("div", { class: "novedad" },
  h(titulo, {}, n.titulo),
  h("ul", {}, n.puntos.map((p) => h("li", {}, p))));

/** Arriba en la portada, la primera vez que se abre Merviri después de una actualización. */
export function tarjetaNovedades(app: Merviri): HTMLElement | null {
  const nuevas = novedadesPendientes(vista());
  if (!nuevas.length) return null;
  return h("div", { class: "tarjeta tarjeta-morada novedades", role: "status" },
    h("p", {}, h("b", {}, "✨ Novedades en Merviri")),
    nuevas.map((n) => bloque(n, "h3")),
    h("div", { class: "botones" },
      h("button", { type: "button", class: "boton boton-primario", onclick: () => { marcarVistas(); app.refrescar(); } }, "¡Vale!")));
}

/** Ajustes → Novedades: todo lo que ha ido cambiando. */
export function vistaNovedades(app: Merviri): HTMLElement {
  marcarVistas();
  void app;
  return h("section", {},
    volver("#ajustes", "Ajustes"),
    h("h1", {}, "Novedades"),
    h("p", { class: "secundario" }, "Lo que ha ido cambiando en Merviri. Lo nuevo sale también arriba en la portada la primera vez que se abre la app después de cada cambio."),
    NOVEDADES.map((n) => bloque(n, "h2")));
}
