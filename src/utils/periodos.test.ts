import { describe, expect, it } from "vitest";
import { chavesDoPV, deslocaPeriodo, inicioDoTrimestreCivil, lerPeriodo, mesesDoPRDoCivil, mesesDoSR, mesesDoTrimestre } from "./periodos";
import { linkDoCiclo } from "./periodoNaUrl";

describe("mesesDoSR e chavesDoPV", () => {
  it("abre a chave do SR em 3 meses", () => {
    expect(mesesDoSR("Jan/2026_Mar/2026")).toEqual(["Jan/2026", "Fev/2026", "Mar/2026"]);
    expect(mesesDoSR("Out/2025_Dez/2025")).toEqual(["Out/2025", "Nov/2025", "Dez/2025"]);
  });
  it("chave que não é de SR vira null", () => {
    expect(mesesDoSR("Fev - Abr/2026")).toBeNull();
    expect(mesesDoSR(null)).toBeNull();
  });
  it("PV: a chave e o 1º mês do trimestre", () => {
    expect(chavesDoPV("Nov - Jan/2025")).toEqual(["Nov - Jan/2025", "Nov/2025"]);
    expect(chavesDoPV("lixo")).toBeNull();
  });
});

describe("mesesDoTrimestre", () => {
  it("vira o ano no meio do trimestre", () => {
    expect(mesesDoTrimestre("Nov", 2025)).toEqual(["Nov/2025", "Dez/2025", "Jan/2026"]);
  });
  it("trimestre dentro do mesmo ano", () => {
    expect(mesesDoTrimestre("Fev", 2026)).toEqual(["Fev/2026", "Mar/2026", "Abr/2026"]);
  });
});

describe("lerPeriodo", () => {
  it("lê Mmm/AAAA", () => {
    expect(lerPeriodo("Mai/2026")).toEqual({ mes: 4, ano: 2026 });
    expect(lerPeriodo("Jan/2000")).toEqual({ mes: 0, ano: 2000 });
  });

  it.each([["Xyz/99"], ["mai/2026"], ["Mai/26"], ["Mai/1999"], [""], [null], [undefined]])("%s → null", (texto) => {
    expect(lerPeriodo(texto)).toBeNull();
  });
});

describe("deslocaPeriodo", () => {
  it("vira o ano nos dois sentidos", () => {
    expect(deslocaPeriodo("Nov/2026", 2)).toBe("Jan/2027");
    expect(deslocaPeriodo("Jan/2027", -2)).toBe("Nov/2026");
  });
});

describe("mesesDoPRDoCivil (contrato-de-enderecos.md)", () => {
  it.each([
    ["Mar/2026", ["Mai/2026", "Jun/2026", "Jul/2026"]],
    ["Jun/2026", ["Ago/2026", "Set/2026", "Out/2026"]],
    ["Set/2026", ["Nov/2026", "Dez/2026", "Jan/2027"]],
    ["Dez/2026", ["Fev/2027", "Mar/2027", "Abr/2027"]],
  ])("trimestre civil que termina em %s → PR de %j", (ultimo, esperado) => {
    expect(mesesDoPRDoCivil(ultimo)).toEqual(esperado);
  });
});

describe("linkDoCiclo", () => {
  it("leva o período e o trimestre do Painel", () => {
    expect(linkDoCiclo("/cgf", "Abr/2026", { chave: "periodo", valor: "Mai/2026" }))
      .toBe("/cgf?periodo=Mai%2F2026&de=ciclo&ciclo=Abr%2F2026");
  });

  it("sem período (RET) só leva a volta ao Painel", () => {
    expect(linkDoCiclo("/ret", "Abr/2026")).toBe("/ret?de=ciclo&ciclo=Abr%2F2026");
  });
});

describe("inicioDoTrimestreCivil", () => {
  it("leva qualquer mês ao 1º mês do trimestre civil", () => {
    expect(inicioDoTrimestreCivil("Ago/2026")).toBe("Jul/2026");
    expect(inicioDoTrimestreCivil("Jul/2026")).toBe("Jul/2026");
    expect(inicioDoTrimestreCivil("Mar/2026")).toBe("Jan/2026");
    expect(inicioDoTrimestreCivil("Dez/2026")).toBe("Out/2026");
  });

  it("mês desconhecido cai em Jan, como as telas de Prova Real faziam", () => {
    expect(inicioDoTrimestreCivil("Xyz/2026")).toBe("Jan/2026");
  });
});
