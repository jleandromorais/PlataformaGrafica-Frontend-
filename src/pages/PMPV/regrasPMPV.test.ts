import { describe, expect, it } from "vitest";
import type { ProvaRealPMPV } from "../../types";
import { num } from "../../utils/format";
import {
  dadosDoCalculo, dadosPorMesDaSessao, diasDoMes, formulaAplicada, linhaVazia, novoId, paraNumero, paraTexto, paraVolume, partesDoAviso, periodosDe, reservarIdsAte,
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

  it("com um só ponto, o ponto é decimal: \"1.000\" vira 1 (comportamento atual, igual ao desktop)", () => {
    expect(paraVolume("1.000")).toBe(1);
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

describe("dadosDoCalculo e dadosPorMesDaSessao", () => {
  const linha = (empresa: string, molecula = "1,5", qdc = "1000") =>
    ({ ...linhaVazia(empresa), molecula, transporte: "0,5", logistica: "", qdc });
  const linhas = { "Mês 1": [linha(" GALP ")], "Mês 2": [linha("BRAVA", "")], "Mês 3": [linha("")] };

  it("monta o corpo do cálculo com números, dias e campos vazios", () => {
    const { dados_extraidos, dias_config } = dadosDoCalculo(linhas, [30, 31, 31]);
    expect(dias_config).toEqual({ "Mês 1": 30, "Mês 2": 31, "Mês 3": 31 });
    expect(dados_extraidos["Mês 1"]).toEqual([
      { empresa: "GALP", molecula: 1.5, transporte: 0.5, logistica: 0, volume: 1000, campos_vazios: ["Logística"] },
    ]);
    expect(dados_extraidos["Mês 2"][0].campos_vazios).toEqual(["Molécula", "Logística"]);
    expect(dados_extraidos["Mês 3"]).toHaveLength(1); // no cálculo, linha sem empresa ainda vai
  });

  it("a sessão usa o nome do mês e deixa de fora linha sem empresa", () => {
    const porMes = dadosPorMesDaSessao(linhas, ["Nov", "Dez", "Jan"]);
    expect(Object.keys(porMes)).toEqual(["Novembro", "Dezembro", "Janeiro"]);
    expect(porMes.Novembro).toEqual([{ empresa: "GALP", molecula: 1.5, transporte: 0.5, logistica: 0, volume: 1000 }]);
    expect(porMes.Janeiro).toEqual([]);
  });
});

describe("formulaAplicada", () => {
  const prova = {
    custo_total_calculado: 3000, volume_total: 1000, pmpv_calculado: 3, conta_grafica: -0.25, preco_final_calculado: 2.75,
  } as ProvaRealPMPV;

  it("escreve as três linhas com o sinal da Conta Gráfica", () => {
    expect(formulaAplicada(prova)).toEqual([
      `PMPV = ${num(3000, 2)} ÷ ${num(1000, 2)} = ${num(3, 4)}`,
      `Preço final = ${num(3, 4)} − ${num(0.25, 4)} = ${num(2.75, 4)}`,
      `VP = Σ volume = ${num(1000, 2)} m³`,
    ]);
  });

  it("sem Conta Gráfica, pula o preço final; sem os números ou sem prova, não há fórmula", () => {
    expect(formulaAplicada({ ...prova, conta_grafica: null })).toHaveLength(2);
    expect(formulaAplicada({ ...prova, volume_total: null })).toBeUndefined();
    expect(formulaAplicada(null)).toBeUndefined();
  });
});
