import { infoCategoriaEvento, emojiCategoria } from "../src/dominio/calendario";
import { caracteres, deAmbito, esIdPropia, problemaCategoria, type CategoriaPropia } from "../src/dominio/categorias";
import { emojiGasto, exportarCsv, infoCategoriaGasto, resumen, type Gasto } from "../src/dominio/gastos";

const scouts: CategoriaPropia = { id: "p-scouts1", ambito: "evento", nombre: "Scouts", emoji: "⚜️" };
const perro: CategoriaPropia = { id: "p-perro01", ambito: "gasto", nombre: "Perro", emoji: "🐶" };

describe("categorías propias", () => {
  it("se comprueban nombre e icono", () => {
    expect(problemaCategoria("Scouts", "⚜️")).toBeNull();
    expect(problemaCategoria("Familia", "👨‍👩‍👧")).toBeNull(); // un emoji compuesto cuenta como uno
    expect(caracteres("👨‍👩‍👧")).toBe(1);
    expect(problemaCategoria(" ", "⚜️")).toMatch(/nombre/);
    expect(problemaCategoria("x".repeat(31), "⚜️")).toMatch(/30/);
    expect(problemaCategoria("Scouts", "")).toMatch(/icono/);
    expect(problemaCategoria("Scouts", "abc")).toMatch(/emoji/);
    expect(problemaCategoria("Scouts", "🐶🐱🐭")).toMatch(/emoji/);
    expect(esIdPropia("p-abc123")).toBe(true);
    expect(esIdPropia("otros")).toBe(false);
  });

  it("cada ámbito tiene las suyas, por orden alfabético", () => {
    const zz: CategoriaPropia = { id: "p-zzzz11", ambito: "evento", nombre: "Zumba", emoji: "💃" };
    expect(deAmbito([zz, perro, scouts], "evento").map((c) => c.nombre)).toEqual(["Scouts", "Zumba"]);
    expect(deAmbito([zz, perro, scouts], "gasto").map((c) => c.nombre)).toEqual(["Perro"]);
  });

  it("calendario: fijas, propias y, si se borró, «Otro»", () => {
    expect(infoCategoriaEvento("medico")).toEqual({ emoji: "🩺", nombre: "Médico" });
    expect(infoCategoriaEvento("p-scouts1", [scouts])).toEqual({ emoji: "⚜️", nombre: "Scouts" });
    expect(infoCategoriaEvento("p-scouts1", [])).toEqual({ emoji: "📌", nombre: "Otro" });
    // Una de gastos no vale en el calendario.
    expect(emojiCategoria("p-perro01", [perro])).toBe("📌");
  });

  it("gastos: el icono, el CSV y el resumen con una propia", () => {
    expect(emojiGasto("p-perro01", [perro])).toBe("🐶");
    expect(infoCategoriaGasto("p-borrada", [perro])).toEqual({ emoji: "📦", nombre: "Otros" });
    const g: Gasto = { id: "g", tipo: "gasto", concepto: "Pienso", importe: 2000, original: null, pagadoPor: "p1",
      reparto: { modo: "iguales", entre: { p1: 1, p2: 1 } }, fecha: "2026-12-18", categoria: "p-perro01", nota: null, fijo: null };
    expect(exportarCsv([g], (id) => (id === "p1" ? "Ana" : "Bea"), "EUR", [perro])).toContain(";Pienso;Perro;20,00;");
    expect(resumen([g]).porCategoria).toEqual([["p-perro01", 2000]]);
  });
});
