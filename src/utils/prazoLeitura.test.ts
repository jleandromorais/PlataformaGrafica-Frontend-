import { AxiosError, AxiosHeaders } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";
import { comPrazo } from "./pasta";
import { NOME_PRAZO_ESGOTADO, mensagemDeErro, vazioSe404 } from "../api/client";

const erroHttp = (status: number) => new AxiosError("x", "ERR", undefined, undefined,
  { status, statusText: "", data: {}, headers: {}, config: { headers: new AxiosHeaders() } });

describe("comPrazo", () => {
  afterEach(() => { vi.useRealTimers(); });

  it("devolve o valor quando termina antes do prazo", async () => {
    await expect(comPrazo(Promise.resolve(7), 1000, "travou")).resolves.toBe(7);
  });

  it("promessa que nunca termina vira erro de prazo com a mensagem", async () => {
    vi.useFakeTimers();
    const p = comPrazo(new Promise(() => {}), 1000, "travou: copie a pasta");
    vi.advanceTimersByTime(1000);
    await expect(p).rejects.toMatchObject({ name: NOME_PRAZO_ESGOTADO, message: "travou: copie a pasta" });
  });

  it("a mensagem do prazo chega ao usuário pelo mensagemDeErro", async () => {
    vi.useFakeTimers();
    const p = comPrazo(new Promise(() => {}), 10, "o navegador não abriu o arquivo");
    vi.advanceTimersByTime(10);
    const erro = await p.catch((e) => e);
    expect(mensagemDeErro(erro, "Não foi possível processar o CGF.")).toContain("o navegador não abriu o arquivo");
  });
});

describe("vazioSe404", () => {
  it("404 vira o valor padrão", () => {
    expect(vazioSe404(0)(erroHttp(404))).toBe(0);
  });

  it("500 e rede fora continuam como erro", () => {
    expect(() => vazioSe404(0)(erroHttp(500))).toThrow();
    expect(() => vazioSe404(0)(new AxiosError("Network Error", "ERR_NETWORK"))).toThrow();
  });
});
