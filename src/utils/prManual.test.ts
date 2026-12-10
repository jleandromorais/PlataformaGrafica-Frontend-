import { describe, expect, it } from "vitest";
import { avisosDePR, bloqueiosForaDoPR, textoDoMesQueDivide, chavesDePRDoSR, chavesSemPR, AVISO_VOLTAR, comparacaoComCalculado, mesesDaTarifa, seloDoPR, chaveDoPRDoMes, lerPRDigitado, mesesDaChave, motivoDoPRValido, primeiroMesDaChave, problemaDoPRDigitado, textoDoPRManual } from "./prManual";

describe("lerPRDigitado", () => {
  it.each([["-0,0321", -0.0321], ["−0,0321", -0.0321], ["0,0321", 0.0321], ["-0.0321", -0.0321], [" -0,03214 ", -0.0321], ["-1.234,5678", -1234.5678]])(
    "%s → %s", (texto, esperado) => { expect(lerPRDigitado(texto)).toBe(esperado); });
  it.each(["", "abc", "1,2,3", "--1", "-"])("%j não é número", (t) => { expect(lerPRDigitado(t)).toBeNull(); });
});

describe("problemaDoPRDigitado", () => {
  it("campo vazio ainda não é problema", () => { expect(problemaDoPRDigitado("")).toBeNull(); });
  it("texto que não é número", () => { expect(problemaDoPRDigitado("x")).toMatch(/número/); });
  it("zero", () => { expect(problemaDoPRDigitado("0,0000")).toMatch(/zero/); });
  it("valor absurdo", () => { expect(problemaDoPRDigitado("50")).toMatch(/errado/); });
  it("valor bom, inclusive negativo", () => { expect(problemaDoPRDigitado("-0,0321")).toBeNull(); });
});

describe("chaveDoPRDoMes", () => {
  it.each([
    ["Mai/2026", "Mai - Jul/2026"], ["Jun/2026", "Mai - Jul/2026"], ["Jul/2026", "Mai - Jul/2026"],
    ["Abr/2026", "Fev - Abr/2026"], ["Fev/2026", "Fev - Abr/2026"], ["Out/2026", "Ago - Out/2026"],
    ["Nov/2026", "Nov - Jan/2027"], ["Dez/2026", "Nov - Jan/2027"], ["Jan/2027", "Nov - Jan/2027"], ["Jan/2026", "Nov - Jan/2026"],
  ])("%s → %s", (mes, chave) => { expect(chaveDoPRDoMes(mes)).toBe(chave); });
  it("mês inválido", () => { expect(chaveDoPRDoMes("xx")).toBeNull(); });
  it("meses do SR que dividem o mesmo PR", () => {
    expect(mesesDaChave(["Abr/2026", "Mai/2026", "Jun/2026"], "Mai - Jul/2026")).toEqual(["Mai/2026", "Jun/2026"]);
  });
});

describe("textos", () => {
  it("motivo precisa de 5 letras", () => {
    expect(motivoDoPRValido(" abc ")).toBe(false);
    expect(motivoDoPRValido("valor oficial")).toBe(true);
  });
  it("linha do PR manual", () => {
    const t = textoDoPRManual({ pr: -0.0321, pr_motivo: "valor da NT", pr_usuario: "Ana", pr_data: "2026-11-25 14:02" });
    expect(t).toContain("PR manual");
    expect(t).toContain("0,0321");
    expect(t).toContain("valor da NT");
    expect(t).toContain("25/11 14:02");
    expect(t).toContain("Ana");
  });
});

describe("primeiroMesDaChave", () => {
  const meses = ["Abr/2026", "Mai/2026", "Jun/2026"];
  it("só o 1º mês da chave leva o campo (Mai e Jun dividem o PR Mai - Jul)", () => {
    expect(primeiroMesDaChave(meses, "Abr/2026")).toBe(true);
    expect(primeiroMesDaChave(meses, "Mai/2026")).toBe(true);
    expect(primeiroMesDaChave(meses, "Jun/2026")).toBe(false);
  });
});

describe("PR em vigor × calculado", () => {
  it.each([
    ["Fev - Abr/2026", ["Fev/2026", "Mar/2026", "Abr/2026"]],
    ["Nov - Jan/2027", ["Nov/2026", "Dez/2026", "Jan/2027"]],
  ])("meses da chave %s", (chave, meses) => { expect(mesesDaTarifa(chave)).toEqual(meses); });
  it("chave fora do formato", () => { expect(mesesDaTarifa("Jan/2026")).toEqual([]); });
  it("PR calculado gravado é um selo diferente do manual", () => {
    expect(seloDoPR("salvo")).toBe("calculado e gravado");
    expect(seloDoPR("manual")).toBe("manual");
  });
  it("manual mostra a diferença para o calculado", () => {
    const t = comparacaoComCalculado("manual", -0.03, { pr: -0.0321, pendencias: [] });
    expect(t).toContain("0,0321");
    expect(t).toContain("difere em");
    expect(t).toContain("0,0021");
  });
  it("igual ao calculado", () => {
    expect(comparacaoComCalculado("salvo", -0.0321, { pr: -0.0321, pendencias: [] })).toContain("igual ao em vigor");
  });
  it("sem PR gravado", () => {
    expect(comparacaoComCalculado("estimado", -0.01, { pr: -0.0321, pendencias: [] })).toContain("ainda não gravado");
  });
  it("com pendência não mostra número calculado", () => {
    const t = comparacaoComCalculado("manual", -0.03, { pr: 0, pendencias: ["Salve o SR."] });
    expect(t).toBe("O sistema ainda não consegue calcular este PR: Salve o SR.");
  });
  it("voltar ao automático avisa que o calculado não volta sozinho", () => { expect(AVISO_VOLTAR).toContain("não volta sozinho"); });
});

describe("PRs do SR do Painel (Out a Dez/2025)", () => {
  const linhas = [
    { mes: "Out/2025", pr_origem: "estimado" as const },
    { mes: "Nov/2025", pr_origem: "salvo" as const },
    { mes: "Dez/2025", pr_origem: "salvo" as const },
  ];
  it("um campo por chave", () => {
    expect(chavesDePRDoSR(linhas).map((c) => [c.chave, c.meses])).toEqual([
      ["Ago - Out/2025", ["Out/2025"]], ["Nov - Jan/2026", ["Nov/2025", "Dez/2025"]],
    ]);
  });
  it("só a chave sem PR trava o Gravar", () => { expect(chavesSemPR(linhas)).toEqual(["Ago - Out/2025"]); });
});

describe("meses que dividem o PR", () => {
  const meses = ["Out/2025", "Nov/2025", "Dez/2025"];
  it("Dez diz que usa o PR de Nov", () => {
    expect(textoDoMesQueDivide(meses, "Dez/2025", "manual")).toBe("usa o PR informado em Nov (Nov/2025 a Jan/2026)");
    expect(textoDoMesQueDivide(meses, "Dez/2025", "estimado")).toBe("usa o mesmo PR de Nov (Nov/2025 a Jan/2026)");
  });
  it("o 1º mês da chave leva o botão, não a frase", () => { expect(textoDoMesQueDivide(meses, "Nov/2025", "estimado")).toBeNull(); });
  it("um aviso por PR, citando os meses", () => {
    const avisos = avisosDePR(meses.map((mes) => ({ mes, pr_origem: "estimado" as const })));
    expect(avisos.map((a) => a.chave)).toEqual(["Ago - Out/2025", "Nov - Jan/2026"]);
    expect(avisos[1].texto).toContain("Nov/2025 e Dez/2025");
  });
  it("só os bloqueios que não são de PR continuam como vieram", () => {
    const linhas = [{ alertas: [{ codigo: "pr_estimado", mensagem: "PR de Nov" }, { codigo: "vf_ausente", mensagem: "Sem CGF" }] }];
    expect(bloqueiosForaDoPR(["PR de Nov", "Sem CGF"], linhas)).toEqual(["Sem CGF"]);
  });
});
