import { describe, expect, it } from "vitest";
import type { ConciliaItem, ProvaRealItemRP } from "../types";
import { explicarDiferencaDoRP, frasesDaDiferenca } from "./notaDaDiferenca";

const lida = (arquivo: string, categoria: string, valor: number, status = "OK"): ConciliaItem =>
  ({ arquivo, caminho: `pasta/${arquivo}`, categoria, valor, status, metodo: "x" });
const gravada = (nome: string, lado: ProvaRealItemRP["lado"], valor: number): ProvaRealItemRP =>
  ({ arquivo: nome, nome, lado, tipo: "OUTRA", numero: "", valor, liquido: Math.round(valor * 0.9075 * 100) / 100, status: "OK", repetida: false });

const KLABIN = "2026.04.20 - KLABIN - NDTOPNREC03901 - Atualizada em 20.04.26.pdf";
const COPIA = "2026.04.20 - KLABIN - NDTOPNREC03901 -~7bf95f atualizada.pdf";

describe("explicarDiferencaDoRP", () => {
  it("acha a cópia da KLABIN que só entrou nas notas lidas", () => {
    const lidas = [lida(KLABIN, "Receita", 25243.08), lida(`TOP/${COPIA}`, "Receita", 25243.08), lida("CPA.pdf", "Despesa", 400)];
    const gravadas = [gravada(KLABIN, "receita", 25243.08), gravada("CPA.pdf", "despesa", 400)];
    const d = explicarDiferencaDoRP(lidas, gravadas, -22908.1);
    expect(d.causas).toEqual([{ nome: COPIA, tipo: "so_lida", efeito: -22908.1 }]);
    expect(d.explica).toBe(true);
  });

  it("acha a nota que sumiu das lidas e a que mudou de valor", () => {
    const lidas = [lida("A.pdf", "Despesa", 200)];
    const gravadas = [gravada("A.pdf", "despesa", 100), gravada("B.pdf", "despesa", 50)];
    const d = explicarDiferencaDoRP(lidas, gravadas, 90.75 - 45.38);
    expect(d.causas.map((c) => [c.nome, c.tipo])).toEqual([["A.pdf", "valor"], ["B.pdf", "so_gravada"]]);
    expect(d.explica).toBe(true);
  });

  it("diz quanto sobra quando as notas não explicam tudo", () => {
    const d = explicarDiferencaDoRP([lida("A.pdf", "Despesa", 100)], [], 500);
    expect(d.explica).toBe(false);
    expect(d.sobra).toBe(409.25);
  });

  it("nota já no RET e nota igual dos dois lados não pesam", () => {
    const lidas = [lida("A.pdf", "Despesa", 0, "JA_NO_RET"), lida("B.pdf", "Receita", 10)];
    const d = explicarDiferencaDoRP(lidas, [gravada("B.pdf", "receita", 10)], 0);
    expect(d.causas).toEqual([]);
  });
});

describe("caminhos do Windows", () => {
  it("reconhece a mesma nota pelo nome mesmo com pasta diferente e barra invertida", () => {
    const lidas = [lida("C:\\notas\\fev\\A.pdf", "Despesa", 100)];
    const d = explicarDiferencaDoRP(lidas, [gravada("A.pdf", "despesa", 100)], 0);
    expect(d.causas).toEqual([]);
  });
});

describe("frasesDaDiferenca", () => {
  const brl = (v: number) => `R$ ${v}`;
  it("lista as notas que mais pesam e avisa do que sobra", () => {
    const d = { causas: [1, 2, 3, 4].map((n) => ({ nome: `n${n}`, tipo: "so_lida" as const, efeito: n })), explica: false, sobra: 7 };
    const f = frasesDaDiferenca(d, brl, 2);
    expect(f).toHaveLength(4);
    expect(f[2]).toBe("e mais 2 nota(s)");
    expect(f[3]).toContain("sobram R$ 7");
  });
  it("sem causas, sem frases", () => expect(frasesDaDiferenca({ causas: [], explica: true, sobra: 0 }, brl)).toEqual([]));
});
