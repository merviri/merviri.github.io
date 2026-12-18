import type { Merviri } from "../app/app";
import { cambiosDeOrden } from "../dominio/orden";
import type { Registro } from "../sync/motor";
import { h } from "./dom";

/** El asa «⠿» de una fila: se arrastra para ordenar (o, con el teclado, ↑ ↓). */
export const asaOrdenar = (nombre: string) =>
  h("button", { type: "button", class: "asa-ordenar", "aria-label": `Mover «${nombre}» (arrastra, o flechas arriba y abajo)`, title: "Arrastra para ordenar" }, "⠿");

/** Una tarjeta (lista, bote, álbum) en el modo «Ordenar»: sin enlace, con su asa. */
export const filaOrdenando = (id: string, emoji: string, nombre: string, detalle: string | null = null) =>
  h("li", { "data-id": id }, h("div", { class: "tarjeta-enlace" },
    h("span", { class: "emoji-grande", "aria-hidden": "true" }, emoji),
    h("span", { class: "crece" }, h("b", {}, nombre), detalle ? h("small", { class: "secundario" }, detalle) : null),
    asaOrdenar(nombre)));

/**
 * Los hijos de `lista` (con `data-id` y un asa) se ordenan arrastrando el asa,
 * con el dedo o con el ratón, o con ↑ ↓ en el asa. Al soltar, `alCambiar`
 * recibe los ids en el orden nuevo y el que se movió.
 */
export function ordenable<E extends HTMLElement>(lista: E, alCambiar: (ids: string[], movido: string) => void): E {
  const ids = () => [...lista.children].map((c) => (c as HTMLElement).dataset["id"] ?? "").filter(Boolean);
  const fila = (ev: Event) => {
    const asa = (ev.target as HTMLElement | null)?.closest<HTMLElement>(".asa-ordenar");
    const li = asa?.closest<HTMLElement>("[data-id]");
    return asa && li && li.parentElement === lista ? { asa, li } : null;
  };
  const centro = (el: Element) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; };
  // Se mueve el vecino, nunca la fila que se arrastra (si no, se perdería el dedo).
  const pasarArriba = (li: HTMLElement) => { const p = li.previousElementSibling; if (!p) return false; lista.insertBefore(p, li.nextSibling); return true; };
  const pasarAbajo = (li: HTMLElement) => { const s = li.nextElementSibling; if (!s) return false; lista.insertBefore(s, li); return true; };

  let a: { li: HTMLElement; id: string; antes: string; inicio: number; y: number; puntero: number; raf: number } | null = null;

  const colocar = () => {
    if (!a) return;
    a.li.style.transform = `translateY(${a.y + scrollY - a.inicio}px)`;
    for (let n = 0; n < 100; n++) {
      const c = centro(a.li);
      const p = a.li.previousElementSibling;
      const s = a.li.nextElementSibling;
      const antes = a.li.offsetTop;
      if (p && c < centro(p)) pasarArriba(a.li);
      else if (s && c > centro(s)) pasarAbajo(a.li);
      else break;
      // La fila ha cambiado de sitio en la página: que siga bajo el dedo.
      a.inicio += a.li.offsetTop - antes;
      a.li.style.transform = `translateY(${a.y + scrollY - a.inicio}px)`;
    }
  };
  const mover = (ev: PointerEvent) => {
    if (!a || ev.pointerId !== a.puntero) return;
    ev.preventDefault();
    a.y = ev.clientY;
    colocar();
  };
  // Cerca de los bordes de la pantalla, se desplaza sola.
  const bucle = () => {
    if (!a) return;
    const arriba = 90;
    const abajo = innerHeight - 120;
    if (a.y < arriba) { scrollBy(0, -Math.ceil((arriba - a.y) / 5)); colocar(); }
    else if (a.y > abajo) { scrollBy(0, Math.ceil((a.y - abajo) / 5)); colocar(); }
    a.raf = requestAnimationFrame(bucle);
  };
  const soltar = (ev: PointerEvent) => {
    if (!a || ev.pointerId !== a.puntero) return;
    const { li, id, antes, raf } = a;
    a = null;
    cancelAnimationFrame(raf);
    removeEventListener("pointermove", mover);
    removeEventListener("pointerup", soltar);
    removeEventListener("pointercancel", soltar);
    li.style.transform = "";
    li.classList.remove("arrastrando");
    const ahora = ids();
    if (ahora.join() !== antes) alCambiar(ahora, id);
  };
  lista.addEventListener("pointerdown", (ev) => {
    const f = fila(ev);
    if (!f || a || ev.button > 0) return;
    ev.preventDefault();
    a = { li: f.li, id: f.li.dataset["id"]!, antes: ids().join(), inicio: ev.clientY + scrollY, y: ev.clientY, puntero: ev.pointerId, raf: 0 };
    f.li.classList.add("arrastrando");
    try { f.asa.setPointerCapture(ev.pointerId); } catch { /* sin captura: valen los de la ventana */ }
    addEventListener("pointermove", mover, { passive: false });
    addEventListener("pointerup", soltar);
    addEventListener("pointercancel", soltar);
    a.raf = requestAnimationFrame(bucle);
  });
  lista.addEventListener("keydown", (ev) => {
    const f = fila(ev);
    if (!f || (ev.key !== "ArrowUp" && ev.key !== "ArrowDown")) return;
    ev.preventDefault();
    if (ev.key === "ArrowUp" ? pasarArriba(f.li) : pasarAbajo(f.li)) {
      f.asa.focus();
      alCambiar(ids(), f.li.dataset["id"]!);
    }
  });
  // Que una pulsación larga en el asa no abra el menú del móvil.
  lista.addEventListener("contextmenu", (ev) => { if (fila(ev)) ev.preventDefault(); });
  return lista;
}

/** Guarda el orden nuevo: casi siempre, solo el registro que se movió. */
export async function guardarOrden<T extends { id: string; orden?: number | null }>(
  app: Merviri, ruta: string, filas: Registro<T>[], ids: string[], movido: string,
): Promise<void> {
  const porId = new Map(filas.map((f) => [f.id, f]));
  const nueva = ids.map((id) => porId.get(id)).filter((x): x is Registro<T> => !!x);
  for (const c of cambiosDeOrden(nueva, movido)) {
    await app.guardar<T>(ruta, { ...porId.get(c.id)!, orden: c.orden });
  }
}
