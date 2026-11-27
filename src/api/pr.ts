import { api } from "./client";
import type { ComCascata, PRApuracao, PRResultado, PRSrAnterior, PVAutomatico } from "../types";

// ─── PR ──────────────────────────────────────────────────────────────────────
// PR = (SCG + ΣSR) / VP. Ver docs/specs/SPEC_PR.md.
export const getPR = (periodo: string) =>
  api.get<PRResultado>("/pr", { params: { periodo } }).then((r) => r.data);

export const listarPeriodosPR = () =>
  api.get<string[]>("/pr/periodos").then((r) => r.data);

export const listarSrAnterioresPR = () =>
  api.get<PRSrAnterior[]>("/pr/sr-anteriores").then((r) => r.data);

/** PR pela Nota Técnica para os 3 meses do PR (ex.: Mai–Jul/2026). */
export const apurarPR = (periodos: string[]) =>
  api.post<PRApuracao>("/pr/apurar", { periodos }).then((r) => r.data);

export const salvarPR = (periodo: string, scg: number, sr: number, vp: number) =>
  api.post<ComCascata<{ pr: number; pv_automatico?: PVAutomatico | null }>>("/pr/salvar", { periodo, scg, sr, vp }).then((r) => r.data);

/** Grava o PR que o analista DIGITOU para o trimestre da tarifa ("Fev - Abr/2026"). O motivo é obrigatório e fica
 * na trilha com a origem "manual". Não mexe no cálculo automático; o PV só muda depois que o analista aprova. */
export const salvarPRManual = (periodo: string, pr: number, motivo: string) =>
  api.post<ComCascata<{ pr: number }>>("/pr/manual", { periodo, pr, motivo }).then((r) => r.data);

/** Volta ao PR automático: apaga só o PR digitado à mão. Sem `aplicar` é simulação (não apaga nada). */
export const voltarPRAoAutomatico = (periodo: string, motivo: string, aplicar = true) =>
  api.delete<{ aplicado: boolean; total_linhas: number }>("/pr/manual", { params: { periodo, aplicar, motivo } }).then((r) => r.data);
