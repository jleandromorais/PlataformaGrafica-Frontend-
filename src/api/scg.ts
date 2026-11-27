import { api } from "./client";
import type { ComCascata, PRAutomatico, ProvaRealSCG, SCGComparacao, SCGHistoricoLinha, SCGPeriodo } from "../types";

// ─── SCG ─────────────────────────────────────────────────────────────────────
// `periodo` sempre via query string — path param quebra com a barra do
// formato mês/ano (ex: "Jan/2026").
/** A conta do SCG gravado do mês (CGR − CGF = RPV; RPV + RET + RP) e de onde vêm os 4 valores. Não grava nada. */
export const getProvaRealSCG = (periodo: string) =>
  api.get<ProvaRealSCG>("/scg/prova-real", { params: { periodo } }).then((r) => r.data);

export const getSCGPeriodos = () =>
  api.get<SCGPeriodo[]>("/scg/periodos").then((r) => r.data);

export const getSCG = (periodo: string) =>
  api.get<SCGPeriodo>("/scg", { params: { periodo } }).then((r) => r.data);

export const calcularSCG = (periodo: string) =>
  api.post<SCGPeriodo>("/scg/calcular", null, { params: { periodo } }).then((r) => r.data);

export const salvarSCGManual = (payload: Partial<SCGPeriodo>) =>
  api.post<SCGPeriodo>("/scg/manual", payload).then((r) => r.data);

export const apagarSCG = (periodo: string) =>
  api.delete<void>("/scg", { params: { periodo } }).then((r) => r.data);

/** Valores dos módulos (itens) × gravados na consolidação para o período. */
export const getSCGComparacao = (periodo: string) =>
  api.get<SCGComparacao>("/scg/comparar", { params: { periodo } }).then((r) => r.data);

/** Grava CGR/CGF/RET/RP escolhidos e recalcula RPV e SCG. */
export const salvarSCG = (payload: { periodo: string; cgr: number; cgf: number; ret: number; rp: number }) =>
  api.post<ComCascata<SCGPeriodo & { pr_automatico?: PRAutomatico }>>("/scg/salvar", payload).then((r) => r.data);

export const getHistoricoSCG = () =>
  api.get<SCGHistoricoLinha[]>("/scg/historico").then((r) => r.data);
