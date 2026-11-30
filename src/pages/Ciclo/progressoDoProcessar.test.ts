import { describe, expect, it } from "vitest";
import { percentualDoProgresso, textoDoProgresso } from "./progressoDoProcessar";

describe("percentualDoProgresso", () => {
  it("calcula o percentual inteiro", () => {
    expect(percentualDoProgresso({ feitas: 0, total: 8 })).toBe(0);
    expect(percentualDoProgresso({ feitas: 3, total: 8 })).toBe(38);
    expect(percentualDoProgresso({ feitas: 8, total: 8 })).toBe(100);
  });

  it("rodada vazia ou inválida fica em 0", () => {
    expect(percentualDoProgresso({ feitas: 0, total: 0 })).toBe(0);
    expect(percentualDoProgresso({ feitas: 2, total: -1 })).toBe(0);
    expect(percentualDoProgresso({ feitas: Number.NaN, total: 4 })).toBe(0);
  });

  it("nunca passa de 100 nem fica abaixo de 0", () => {
    expect(percentualDoProgresso({ feitas: 9, total: 8 })).toBe(100);
    expect(percentualDoProgresso({ feitas: -1, total: 8 })).toBe(0);
  });
});

describe("textoDoProgresso", () => {
  it("diz a ação e quantas etapas-mês", () => {
    expect(textoDoProgresso("Processando", { feitas: 3, total: 8 })).toBe("Processando: 3 de 8 etapas-mês");
    expect(textoDoProgresso("Gravando", { feitas: 0, total: 1 })).toBe("Gravando: 0 de 1 etapa-mês");
  });
});
