import { api } from "./client";
import type { AlteracaoDaTrilha, ConferenciaDoMes, DashboardResponse, DashEmpresasResponse, DashRetResponse, DashVolumesResponse } from "../types";

// ─── DASHBOARD ───────────────────────────────────────────────────────────────
export const getDashEmpresas = (ano?: string) =>
  api.get<DashEmpresasResponse>("/dashboard/empresas", { params: ano ? { ano } : {} }).then((r) => r.data);

export const getDashRet = (ano?: string) =>
  api.get<DashRetResponse>("/dashboard/ret", { params: ano ? { ano } : {} }).then((r) => r.data);

export const getDashVolumes = (ano?: string) =>
  api.get<DashVolumesResponse>("/dashboard/volumes", { params: ano ? { ano } : {} }).then((r) => r.data);

export const getDashboard = (ano?: string) =>
  api
    .get<DashboardResponse>("/dashboard", { params: ano ? { ano } : {} })
    .then((r) => r.data);

// ─── CONFERÊNCIA DO MÊS E TRILHA ─────────────────────────────────────────────

/** Conferência do mês no Painel: total de cada etapa, variação sobre o mês anterior e empresas que não mandaram. */
export const getConferenciaDoMes = (periodo: string) =>
  api.get<ConferenciaDoMes>("/dashboard/conferencia", { params: { periodo } }).then((r) => r.data);

/** Alterações de valores gravados (data, valor antigo e novo) de um mês ou trimestre e de uma tabela. */
export const getTrilha = (periodo: string, tabela: string) =>
  api.get<AlteracaoDaTrilha[]>("/trilha", { params: { periodo, tabela } }).then((r) => r.data);
