import { describe, expect, it } from "vitest";
import { mudancasDaTrilha, SEM_MUDANCAS, type FotoDaTrilha } from "./animacaoDaTrilha";

const foto = (situacoes: FotoDaTrilha["situacoes"], proximo: string | null, trimestre = "Jan/2026"): FotoDaTrilha =>
  ({ trimestre, situacoes, proximo });

describe("mudancasDaTrilha", () => {
  it("primeira carga não anima nada, mesmo com passos prontos", () => {
    expect(mudancasDaTrilha(null, foto({ auditoria: "ok", cgf: "ok" }, "ret"))).toEqual(SEM_MUDANCAS);
  });

  it("troca de trimestre não anima nada", () => {
    const antes = foto({ auditoria: "falta" }, "auditoria", "Jan/2026");
    const depois = foto({ auditoria: "ok" }, "cgf", "Abr/2026");
    expect(mudancasDaTrilha(antes, depois)).toEqual(SEM_MUDANCAS);
  });

  it("marca só os passos que passaram de falta ou atenção para pronto", () => {
    const antes = foto({ auditoria: "ok", cgf: "falta", ret: "atencao", rp: "falta" }, "cgf");
    const depois = foto({ auditoria: "ok", cgf: "ok", ret: "ok", rp: "falta" }, "rp");
    expect(mudancasDaTrilha(antes, depois).concluidosAgora).toEqual(["cgf", "ret"]);
  });

  it("passo que deixou de estar pronto não anima", () => {
    const antes = foto({ auditoria: "ok" }, null);
    const depois = foto({ auditoria: "atencao" }, "auditoria");
    expect(mudancasDaTrilha(antes, depois).concluidosAgora).toEqual([]);
  });

  it("passo que não existia na carga anterior não anima", () => {
    expect(mudancasDaTrilha(foto({}, null), foto({ scg: "ok" }, null)).concluidosAgora).toEqual([]);
  });

  it("o selo Próximo pulsa só quando muda de passo", () => {
    const antes = foto({ auditoria: "falta" }, "auditoria");
    expect(mudancasDaTrilha(antes, foto({ auditoria: "ok" }, "cgf")).proximoMudou).toBe(true);
    expect(mudancasDaTrilha(antes, foto({ auditoria: "falta" }, "auditoria")).proximoMudou).toBe(false);
    expect(mudancasDaTrilha(antes, foto({ auditoria: "ok" }, null)).proximoMudou).toBe(false);
  });
});
