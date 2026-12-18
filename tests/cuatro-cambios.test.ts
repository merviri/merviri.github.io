import { describe, expect, it } from "vitest";
import { fotoIgual } from "../src/dominio/album";
import { moverEnOrden } from "../src/dominio/listas";
import { NOVEDADES, novedadesPendientes, ultimaNovedad } from "../src/novedades";

describe("reordenar listas", () => {
  const ls = [{ id: "a", orden: 5 }, { id: "b", orden: 1700000000000 }, { id: "c", orden: 1800000000000 }];

  it("sube y baja, y solo cambia lo necesario", () => {
    expect(moverEnOrden(ls, "c", -1)).toEqual([{ id: "a", orden: 10 }, { id: "c", orden: 20 }, { id: "b", orden: 30 }]);
    const ya = [{ id: "a", orden: 10 }, { id: "c", orden: 20 }, { id: "b", orden: 30 }];
    expect(moverEnOrden(ya, "b", -1)).toEqual([{ id: "b", orden: 20 }, { id: "c", orden: 30 }]);
    expect(moverEnOrden(ya, "a", 1)).toEqual([{ id: "c", orden: 10 }, { id: "a", orden: 20 }]);
    expect(moverEnOrden(ls, "a", -1)).toEqual([]);
    expect(moverEnOrden(ls, "c", 1)).toEqual([]);
    expect(moverEnOrden(ls, "x", 1)).toEqual([]);
  });
});

describe("fotos repetidas", () => {
  const f = (x: Partial<{ huella: string; nombre: string; fecha: string; hora: string | null; papelera: string | null }>) =>
    ({ nombre: "IMG_1.jpg", fecha: "2026-12-01", hora: "10:00", papelera: null, ...x });

  it("por la huella; las antiguas (sin huella), por nombre, día y hora; la papelera no cuenta", () => {
    const c = { huella: "h1", nombre: "IMG_1.jpg", fecha: "2026-12-01", hora: "10:00" };
    expect(fotoIgual([f({ huella: "h1", nombre: "otro.jpg" })], c)).toBeTruthy();
    expect(fotoIgual([f({ huella: "h2" })], c)).toBeUndefined(); // misma foto de nombre, pero otro archivo
    expect(fotoIgual([f({})], c)).toBeTruthy();
    expect(fotoIgual([f({ hora: "10:01" })], c)).toBeUndefined();
    expect(fotoIgual([f({ huella: "h1", papelera: "2026-12-02" })], c)).toBeUndefined();
    // Sin fecha (vídeo antes de comprimir): solo por huella.
    expect(fotoIgual([f({})], { huella: "h1", nombre: "IMG_1.jpg" })).toBeUndefined();
  });
});

describe("novedades", () => {
  it("ids únicos, ordenados de la más nueva a la más antigua y con el formato AAAA-MM-DD-n", () => {
    const ids = NOVEDADES.map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort().reverse()).toEqual(ids);
    for (const id of ids) expect(id).toMatch(/^\d{4}-\d{2}-\d{2}-\d+$/);
    expect(ultimaNovedad()).toBe(ids[0]);
  });

  it("solo las que este dispositivo no ha visto", () => {
    const l = [{ id: "2026-12-20-1", titulo: "B", puntos: [] }, { id: "2026-12-18-1", titulo: "A", puntos: [] }, { id: "2026-11-01-1", titulo: "V", puntos: [] }];
    expect(novedadesPendientes(null, l).map((n) => n.titulo)).toEqual(["B", "A"]);
    expect(novedadesPendientes("2026-12-18-1", l).map((n) => n.titulo)).toEqual(["B"]);
    expect(novedadesPendientes("2026-12-20-1", l)).toEqual([]);
  });
});
