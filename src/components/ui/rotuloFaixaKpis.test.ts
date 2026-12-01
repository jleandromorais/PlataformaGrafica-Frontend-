import { describe, expect, it } from "vitest";
import { rotuloDaFaixa } from "./rotuloFaixaKpis";

describe("rotuloDaFaixa", () => {
  it("mostra o período quando ele já chegou", () => {
    expect(rotuloDaFaixa("Set/2026")).toBe("Último mês completo · Set/2026");
  });

  it("sem período (carregando) mostra só o começo, sem mês", () => {
    expect(rotuloDaFaixa(null)).toBe("Último mês completo");
    expect(rotuloDaFaixa(undefined)).toBe("Último mês completo");
    expect(rotuloDaFaixa("")).toBe("Último mês completo");
  });
});
