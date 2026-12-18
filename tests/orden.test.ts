import { describe, expect, it } from "vitest";
import { cambiosDeOrden, compararOrden, mantenerOrden } from "../src/dominio/orden";
import { agrupar, type Tarea } from "../src/dominio/tareas";

describe("orden a mano", () => {
  it("compararOrden: lo que tiene orden, primero y de menor a mayor; lo antiguo, después", () => {
    const xs = [{ id: "v1" }, { id: "b", orden: 20 }, { id: "a", orden: -5 }, { id: "v2", orden: null }];
    expect([...xs].sort(compararOrden).map((x) => x.id)).toEqual(["a", "b", "v1", "v2"]);
    expect(compararOrden({}, { orden: null })).toBe(0);
  });

  it("al mover, casi siempre cambia solo el que se movió", () => {
    const l = [{ id: "a", orden: 10 }, { id: "b", orden: 20 }, { id: "c", orden: 30 }];
    // c entre a y b
    expect(cambiosDeOrden([l[0]!, l[2]!, l[1]!], "c")).toEqual([{ id: "c", orden: 15 }]);
    // c arriba del todo; a abajo del todo
    expect(cambiosDeOrden([l[2]!, l[0]!, l[1]!], "c")).toEqual([{ id: "c", orden: 0 }]);
    expect(cambiosDeOrden([l[1]!, l[2]!, l[0]!], "a")).toEqual([{ id: "a", orden: 40 }]);
    // los nuevos elementos de una lista llevan -Date.now(): también vale
    expect(cambiosDeOrden([{ id: "n", orden: -1.8e12 }, { id: "x", orden: 5 }, { id: "y", orden: -1.7e12 }], "x")).toEqual([{ id: "x", orden: -1.75e12 }]);
    expect(cambiosDeOrden([l[0]!], "a")).toEqual([]);
    expect(cambiosDeOrden(l, "z")).toEqual([]);
  });

  it("si lo de alrededor no tiene orden (o hay empates), se renumera todo", () => {
    expect(cambiosDeOrden([{ id: "b" }, { id: "a" }, { id: "c" }], "b")).toEqual([{ id: "b", orden: 10 }, { id: "a", orden: 20 }, { id: "c", orden: 30 }]);
    expect(cambiosDeOrden([{ id: "a", orden: 2 }, { id: "c", orden: 7 }, { id: "b", orden: 2 }], "c")).toEqual([{ id: "a", orden: 10 }, { id: "c", orden: 20 }, { id: "b", orden: 30 }]);
  });

  it("mantenerOrden: los formularios no pierden el sitio", () => {
    expect(mantenerOrden({ orden: 15 })).toEqual({ orden: 15 });
    expect(mantenerOrden(null)).toEqual({});
    expect(mantenerOrden({})).toEqual({});
  });

  it("tareas: primero por día; en el mismo día (o sin fecha), el orden a mano", () => {
    const t = (id: string, fecha: string | null, orden?: number): Tarea => ({
      id, titulo: id, notas: null, responsable: "ambas", turno: null, fecha, repeticion: null, hecha: false,
      hechaPor: null, hechaEn: null, recordatorio: null, ...(orden === undefined ? {} : { orden }),
    });
    const g = agrupar([t("zz", "2026-12-18", 5), t("aa", "2026-12-18", 9), t("antigua", null), t("primera", null, 1)], "2026-12-18");
    expect(g.hoy.map((x) => x.id)).toEqual(["zz", "aa"]);
    expect(g.sinFecha.map((x) => x.id)).toEqual(["primera", "antigua"]);
  });
});
