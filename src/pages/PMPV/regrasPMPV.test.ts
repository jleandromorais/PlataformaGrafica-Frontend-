import { describe, expect, it } from "vitest";
import {
  diasDoMes, linhaVazia, novoId, paraNumero, paraTexto, paraVolume, partesDoAviso, periodosDe, reservarIdsAte,
  trimestresDaPlanilha,
} from "./regrasPMPV";

describe("periodosDe", () => {
  it("vira o ano quando o mês volta para trás", () => {
    expect(periodosDe(["Nov", "Dez", "Jan"], 2025)).toEqual(["Nov/2025", "Dez/2025", "Jan/2026"]);
    expect(periodosDe(["Fev", "Mar", "Abr"], 2026)).toEqual(["Fev/2026", "Mar/2026", "Abr/2026"]);
  });
});

describe("diasDoMes", () => {
  it("conta os dias, inclusive fevereiro bissexto", () => {
    expect(diasDoMes("Jan/2026")).toBe(31);
    expect(diasDoMes("Fev/2026")).toBe(28);
    expect(diasDoMes("Fev/2028")).toBe(29);
    expect(diasDoMes("Abr/2026")).toBe(30);
  });
});

describe("paraNumero (igual ao _val do desktop)", () => {
  it("aceita vírgula e trata vazio ou inválido como 0", () => {
    expect(paraNumero(" 1,2345 ")).toBe(1.2345);
    expect(paraNumero("")).toBe(0);
    expect(paraNumero("abc")).toBe(0);
  });
});

describe("paraVolume (igual ao _limpar_str_volume do desktop)", () => {
  it("entende milhar com ponto e decimal com vírgula", () => {
    expect(paraVolume("1.234.567")).toBe(1234567);
    expect(paraVolume("1234567,5")).toBe(1234567.5);
    expect(paraVolume("1.234.567,5")).toBe(1234567.5);
    expect(paraVolume("")).toBe(0);
  });
});

describe("paraTexto", () => {
  it("troca ponto por vírgula e esconde o zero", () => {
    expect(paraTexto(1.5)).toBe("1,5");
    expect(paraTexto(0)).toBe("");
  });
});

describe("trimestresDaPlanilha", () => {
  const trimestres = [{ label: "Nov - Jan", meses: ["Nov", "Dez", "Jan"] }, { label: "Fev - Abr", meses: ["Fev", "Mar", "Abr"] }];

  it("sugere só os trimestres cobertos inteiros, menos o já tentado", () => {
    const encontrados = ["Fev/2026", "Mar/2026", "Abr/2026", "Nov/2025", "Dez/2025"];
    expect(trimestresDaPlanilha(trimestres, encontrados, "")).toEqual(["Fev - Abr, ano 2026"]);
    expect(trimestresDaPlanilha(trimestres, encontrados, "Fev - Abr, ano 2026")).toEqual([]);
  });
});

describe("partesDoAviso", () => {
  it("1ª linha com ':' vira título; senão, tudo é item", () => {
    expect(partesDoAviso("Faltam:\n- A\n- B")).toEqual({ titulo: "Faltam:", itens: ["- A", "- B"] });
    expect(partesDoAviso("só um aviso")).toEqual({ itens: ["só um aviso"] });
  });
});

describe("ids das linhas", () => {
  it("são sempre novos e pulam para cima do maior id de um rascunho restaurado", () => {
    const a = linhaVazia("GALP").id;
    expect(novoId()).toBe(a + 1);
    reservarIdsAte(a + 100);
    expect(novoId()).toBe(a + 101);
    reservarIdsAte(1); // nunca volta para trás
    expect(novoId()).toBe(a + 102);
  });
});
