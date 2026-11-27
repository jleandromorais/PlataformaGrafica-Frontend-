import { api } from "./client";
import type { ProvaRealPV, PVHistoricoTrimestre, PVPeriodo, PVResultado, PVTrimestre } from "../types";

// ─── PV ──────────────────────────────────────────────────────────────────────
// PV = PMPV + PR. Ver docs/specs/SPEC_PV.md.
export const listarPeriodosPV = () =>
  api.get<PVPeriodo[]>("/pv/periodos").then((r) => r.data);

export const criarPeriodoPV = (nome: string) =>
  api.post<{ nome: string }>("/pv/periodos", { nome }).then((r) => r.data);

export const getPV = (periodo: string) =>
  api.get<PVResultado>("/pv", { params: { periodo } }).then((r) => r.data);

export const salvarPV = (periodo: string, pmpv: number, pr: number) =>
  api.post<{ pv: number }>("/pv/salvar", { periodo, pmpv, pr }).then((r) => r.data);

/** PV do trimestre fiscal = PMPV + PR do mesmo trimestre (ano = do 1º mês). */
/** PVs gravados por trimestre fiscal, do mais recente ao mais antigo. */
export const getHistoricoPV = () =>
  api.get<PVHistoricoTrimestre[]>("/pv/historico").then((r) => r.data);

/** A conta do PV gravado do trimestre (PMPV + PR) e se ainda bate com os módulos. Não grava nada. */
export const getProvaRealPV = (trimestre: string, ano: number) =>
  api.get<ProvaRealPV>("/pv/prova-real", { params: { trimestre, ano } }).then((r) => r.data);

export const getPVTrimestre = (trimestre: string, ano: number) =>
  api.get<PVTrimestre>("/pv/trimestre", { params: { trimestre, ano } }).then((r) => r.data);

/** Grava o PV no trimestre e repete nos 3 meses (o Excel Final lê por mês). */
export const salvarPVTrimestre = (trimestre: string, ano: number, pmpv: number, pr: number) =>
  api
    .post<{ pv: number; gravado_em: string[] }>("/pv/trimestre/salvar", { trimestre, ano, pmpv, pr })
    .then((r) => r.data);
