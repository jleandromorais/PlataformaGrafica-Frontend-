import { describe, expect, it } from "vitest";
import { comoAbrir, formatarTamanho } from "./tamanho";

describe("formatarTamanho", () => {
  it("mostra B, KB e MB com vírgula", () => {
    expect(formatarTamanho(500)).toBe("500 B");
    expect(formatarTamanho(141530)).toBe("138 KB");
    expect(formatarTamanho(1258291)).toBe("1,2 MB");
  });

  it("sem tamanho, não mostra nada", () => {
    expect(formatarTamanho(null)).toBe("");
    expect(formatarTamanho(undefined)).toBe("");
  });
});

describe("comoAbrir", () => {
  it("zip vira projeto .pbip; pbix abre direto", () => {
    expect(comoAbrir("CarteiraCiclos.zip")).toMatch(/Extraia.*\.pbip/);
    expect(comoAbrir("RTO.pbix")).toMatch(/\.pbix no Power BI Desktop/);
  });
});
