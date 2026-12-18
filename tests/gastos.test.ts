import {
  boteParaSaldar,
  botePorDefecto,
  hayQueLlamarloRutina,
  ultimoPagoDe,
  comoSaldar,
  dinero,
  exportarCsv,
  gastosFijosDelMes,
  idDeFijo,
  leerImporte,
  partes,
  problemaGasto,
  resumen,
  resumenGeneral,
  saldoEntreLasDos,
  saldos,
  type Bote,
  type Gasto,
  type GastoFijo,
} from "../src/dominio/gastos";

const g = (x: Partial<Gasto>): Gasto => ({
  id: "g", tipo: "gasto", concepto: "Cena", importe: 3000, original: null, pagadoPor: "p1",
  reparto: { modo: "iguales", entre: { p1: 1, p2: 1 } }, fecha: "2026-11-07", categoria: "restaurantes", nota: null, fijo: null, ...x,
});

describe("importes", () => {
  it("lee importes escritos de muchas formas", () => {
    expect(leerImporte("12,50")).toBe(1250);
    expect(leerImporte("12.5")).toBe(1250);
    expect(leerImporte("1.234,56")).toBe(123456);
    expect(leerImporte("1,234.56")).toBe(123456);
    expect(leerImporte("7 €")).toBe(700);
    expect(leerImporte("abc")).toBeNull();
    expect(leerImporte("1,234")).toBeNull();
    expect(dinero(123456)).toMatch(/1234,56|1\.234,56/);
  });
});

describe("repartos", () => {
  it("a partes iguales, sin perder céntimos", () => {
    expect(partes(g({ importe: 1000, reparto: { modo: "iguales", entre: { p1: 1, p2: 1, a: 1 } } }))).toEqual({ a: 334, p1: 333, p2: 333 });
    const r = partes(g({ importe: 1001 }));
    expect(r.p1! + r.p2!).toBe(1001);
  });

  it("por partes y por importes exactos", () => {
    expect(partes(g({ importe: 3000, reparto: { modo: "partes", entre: { p1: 2, p2: 1 } } }))).toEqual({ p1: 2000, p2: 1000 });
    expect(partes(g({ importe: 3000, reparto: { modo: "importes", entre: { p1: 500, p2: 2500 } } }))).toEqual({ p1: 500, p2: 2500 });
  });

  it("valida", () => {
    const ps = ["p1", "p2"];
    expect(problemaGasto(g({}), ps)).toBeNull();
    expect(problemaGasto(g({ importe: 0 }), ps)).toMatch(/mayor/);
    expect(problemaGasto(g({ reparto: { modo: "iguales", entre: {} } }), ps)).toMatch(/para quién/);
    expect(problemaGasto(g({ reparto: { modo: "importes", entre: { p1: 100, p2: 100 } } }), ps)).toMatch(/suman/);
    expect(problemaGasto(g({ tipo: "transferencia", reparto: { modo: "iguales", entre: { p1: 1 } } }), ps)).toMatch(/una persona a otra/);
  });
});

describe("saldos", () => {
  it("quién debe a quién y cómo saldar", () => {
    const gastos = [
      g({ id: "1", importe: 3000, pagadoPor: "p1" }), // cena 30 €, a medias
      g({ id: "2", importe: 1000, pagadoPor: "p2", reparto: { modo: "iguales", entre: { p1: 1, p2: 1 } } }),
    ];
    const s = saldos(gastos, ["p1", "p2"]);
    expect(s).toEqual({ p1: 1000, p2: -1000 });
    expect(comoSaldar(s)).toEqual([{ de: "p2", a: "p1", importe: 1000 }]);
    // Al marcar la transferencia como hecha, quedan en paz.
    const pagado = [...gastos, g({ id: "3", tipo: "transferencia", importe: 1000, pagadoPor: "p2", reparto: { modo: "iguales", entre: { p1: 1 } } })];
    expect(saldos(pagado, ["p1", "p2"])).toEqual({ p1: 0, p2: 0 });
  });

  it("con amigos, el mínimo de pagos", () => {
    const gastos = [g({ importe: 9000, pagadoPor: "p1", reparto: { modo: "iguales", entre: { p1: 1, p2: 1, ana: 1 } } })];
    const s = saldos(gastos, ["p1", "p2", "ana"]);
    expect(comoSaldar(s)).toEqual([{ de: "ana", a: "p1", importe: 3000 }, { de: "p2", a: "p1", importe: 3000 }]);
  });

  it("resumen por categoría sin contar transferencias", () => {
    const r = resumen([g({ importe: 1000 }), g({ importe: 500, categoria: "compra" }), g({ tipo: "transferencia", importe: 9999 })]);
    expect(r.total).toBe(1500);
    expect(r.porCategoria[0]).toEqual(["restaurantes", 1000]);
  });
});

describe("gastos fijos", () => {
  it("se apuntan una vez al mes, con un id que no se duplica", () => {
    const fijo: GastoFijo = { id: "alquiler", bote: "casa", concepto: "Alquiler", importe: 70000, pagadoPor: "p1",
      reparto: { modo: "iguales", entre: { p1: 1, p2: 1 } }, categoria: "casa", dia: 5, activo: true };
    expect(gastosFijosDelMes([fijo], "2026-11-04")).toEqual([]);
    const [gasto] = gastosFijosDelMes([fijo], "2026-11-07");
    expect(gasto).toMatchObject({ id: idDeFijo("alquiler", "2026-11"), fecha: "2026-11-05", importe: 70000, fijo: "alquiler" });
    expect(gastosFijosDelMes([{ ...fijo, activo: false }], "2026-11-07")).toEqual([]);
  });
});

describe("exportar", () => {
  it("CSV con punto y coma y comas decimales", () => {
    const t = exportarCsv([g({ concepto: 'Cena "especial"' })], (id) => (id === "p1" ? "Ana" : "Bea"), "EUR");
    expect(t).toContain("2026-11-07;Gasto;\"Cena \"\"especial\"\"\";Restaurantes;30,00;Ana;Ana 15,00, Bea 15,00;");
  });
});

describe("balance entre las dos", () => {
  const bote = (id: string, extra: Partial<Bote> = {}): Bote => ({ id, nombre: id, emoji: "💶", moneda: "EUR", amigos: [], archivado: false, ...extra });

  it("suma todos los botes de las dos y deja aparte los de amigos", () => {
    const casa = bote("casa");
    const lisboa = bote("lisboa");
    const amigos = bote("rural", { amigos: [{ id: "a-ana", nombre: "Ana" }] });
    const s = saldoEntreLasDos([
      { bote: casa, gastos: [g({ id: "1", importe: 2000, pagadoPor: "p2" })] }, // Ana debe 10
      { bote: lisboa, gastos: [g({ id: "2", importe: 30000, pagadoPor: "p1" })] }, // Bea debe 150
      { bote: amigos, gastos: [g({ id: "3", importe: 9000, pagadoPor: "p1", reparto: { modo: "iguales", entre: { p1: 1, p2: 1, "a-ana": 1 } } })] },
      { bote: bote("vacio"), gastos: [] },
    ]);
    expect(s).toEqual([{ moneda: "EUR", p1: 14000, porBote: [{ bote: "casa", p1: -1000 }, { bote: "lisboa", p1: 15000 }] }]);
    // Saldar una vez en Casa deja a cero el balance de todo.
    const pago = g({ id: "4", tipo: "transferencia", concepto: "Pago", importe: 14000, pagadoPor: "p2", reparto: { modo: "iguales", entre: { p1: 1 } } });
    const despues = saldoEntreLasDos([
      { bote: casa, gastos: [g({ id: "1", importe: 2000, pagadoPor: "p2" }), pago] },
      { bote: lisboa, gastos: [g({ id: "2", importe: 30000, pagadoPor: "p1" })] },
    ]);
    expect(despues[0]!.p1).toBe(0);
    expect(boteParaSaldar([casa, lisboa, amigos], s[0]!)).toBe("casa");
  });

  it("separa por moneda y salda en un bote de esa moneda", () => {
    const casa = bote("casa");
    const londres = bote("londres", { moneda: "GBP" });
    const s = saldoEntreLasDos([
      { bote: londres, gastos: [g({ importe: 5000, pagadoPor: "p2" })] },
      { bote: casa, gastos: [g({ importe: 1000 })] },
    ]);
    expect(s.map((x) => [x.moneda, x.p1])).toEqual([["EUR", 500], ["GBP", -2500]]);
    expect(boteParaSaldar([casa, londres], s[1]!)).toBe("londres");
  });
});

describe("bote por defecto y último gasto de cada una", () => {
  const bote = (id: string, extra: Partial<Bote> = {}): Bote => ({ id, nombre: id, emoji: "💶", moneda: "EUR", amigos: [], archivado: false, ...extra });

  it("por defecto va a «Rutina»; si no hay, al bote del día a día", () => {
    expect(botePorDefecto([bote("viaje"), bote("casa", { nombre: "Casa" })])?.id).toBe("casa");
    expect(botePorDefecto([bote("viaje"), bote("casa", { nombre: "Casa" }), bote("r", { nombre: "rutina " })])?.id).toBe("r");
    expect(botePorDefecto([bote("r", { nombre: "Rutina", archivado: true }), bote("casa", { nombre: "Gastos" })])?.id).toBe("casa");
    expect(botePorDefecto([])).toBeNull();
  });

  it("el bote «Casa» pasa a llamarse «Rutina» solo si nadie lo ha cambiado", () => {
    expect(hayQueLlamarloRutina([bote("casa", { nombre: "Casa" })])).toBe(true);
    expect(hayQueLlamarloRutina([bote("casa", { nombre: "Piso" })])).toBe(false);
    expect(hayQueLlamarloRutina([bote("casa", { nombre: "Casa" }), bote("r", { nombre: "Rutina" })])).toBe(false);
    expect(hayQueLlamarloRutina([bote("viaje")])).toBe(false);
  });

  it("el último pago de cada una: lo pagó ella, aunque lo apuntara la otra; el de fecha más reciente", () => {
    const r = (x: Partial<Gasto> & { por: string; actualizado: string }) => ({ ...g(x), ...x });
    const lista = [
      { bote: bote("casa"), gastos: [r({ id: "1", concepto: "Súper", pagadoPor: "p1", por: "p1", fecha: "2026-12-10", actualizado: "2026-12-10T10:00:00Z" }),
        r({ id: "2", concepto: "Luz", fijo: "f", pagadoPor: "p1", por: "p1", fecha: "2026-12-17", actualizado: "2026-12-17T10:00:00Z" }),
        // Lo apunta la otra hoy, pero es de un día anterior: no es el último pago.
        r({ id: "6", concepto: "Pan", pagadoPor: "p1", por: "p2", fecha: "2026-12-05", actualizado: "2026-12-18T11:00:00Z" })] },
      { bote: bote("viaje"), gastos: [r({ id: "3", concepto: "Hotel", pagadoPor: "p1", por: "p2", fecha: "2026-12-15", actualizado: "2026-12-15T10:00:00Z" }),
        r({ id: "4", tipo: "transferencia", concepto: "Pago", pagadoPor: "p2", por: "p2", fecha: "2026-12-18", actualizado: "2026-12-18T10:00:00Z", reparto: { modo: "iguales", entre: { p1: 1 } } }),
        r({ id: "5", concepto: "Cena", pagadoPor: "p2", por: "p1", fecha: "2026-12-12", actualizado: "2026-12-12T10:00:00Z" }),
        r({ id: "7", concepto: "Taxi", pagadoPor: "a-luis", por: "p2", fecha: "2026-12-16", actualizado: "2026-12-16T10:00:00Z" })] },
    ];
    expect(ultimoPagoDe(lista, "p1")).toMatchObject({ bote: { id: "viaje" }, gasto: { concepto: "Hotel" } });
    expect(ultimoPagoDe(lista, "p2")).toMatchObject({ gasto: { concepto: "Cena" } });
    expect(ultimoPagoDe(lista, "p3")).toBeNull();
  });
});

describe("resumen del mes con todos los botes", () => {
  const bote = (id: string, extra: Partial<Bote> = {}): Bote => ({ id, nombre: id, emoji: "💶", moneda: "EUR", amigos: [], archivado: false, ...extra });

  it("suma vuestra parte de cada bote (con amigos, solo lo vuestro), por categoría y por bote", () => {
    const r = resumenGeneral([
      { bote: bote("casa"), gastos: [g({ id: "1", importe: 3000, categoria: "compra", fecha: "2026-12-02" }),
        g({ id: "2", importe: 1000, categoria: "ocio", fecha: "2026-11-30" }), // otro mes
        g({ id: "3", tipo: "transferencia", importe: 500, fecha: "2026-12-03", reparto: { modo: "iguales", entre: { p2: 1 } } })] },
      { bote: bote("rural", { amigos: [{ id: "a-luis", nombre: "Luis" }], archivado: true }), gastos: [
        g({ id: "4", importe: 9000, categoria: "viajes", pagadoPor: "a-luis", fecha: "2026-12-10", reparto: { modo: "iguales", entre: { p1: 1, p2: 1, "a-luis": 1 } } }),
        g({ id: "5", importe: 2000, categoria: "ocio", pagadoPor: "a-luis", fecha: "2026-12-11", reparto: { modo: "iguales", entre: { "a-luis": 1 } } })] },
      { bote: bote("londres", { moneda: "GBP" }), gastos: [g({ id: "6", importe: 4000, categoria: "restaurantes", fecha: "2026-12-20" })] },
    ], "2026-12");
    expect(r.map((x) => x.moneda)).toEqual(["EUR", "GBP"]);
    expect(r[0]).toEqual({
      moneda: "EUR", total: 9000, porPersona: { p1: 4500, p2: 4500 },
      porCategoria: [["viajes", 6000], ["compra", 3000]],
      porBote: [["rural", 6000], ["casa", 3000]],
    });
    expect(r[1]!.total).toBe(4000);
    expect(resumenGeneral([], "2026-12")).toEqual([]);
  });
});
