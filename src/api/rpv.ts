import axios from "axios";
import { api } from "./client";
import type { ProvaRealRPV, RPVHistoricoLinha, RPVValores } from "../types";

// ─── RPV ─────────────────────────────────────────────────────────────────────
/** CGR/CGF/RPV gravados no período, ou null se o período ainda não existe. */
export const getRPV = (periodo: string) =>
  api
    .get<RPVValores>("/rpv", { params: { periodo } })
    .then((r) => r.data)
    .catch((e) => {
      if (axios.isAxiosError(e) && e.response?.status === 404) return null;
      throw e;
    });

export const salvarRPV = (periodo: string, cgr: number, cgf: number) =>
  api.post<{ rpv: number }>("/rpv/salvar", { periodo, cgr, cgf }).then((r) => r.data);

/** A conta do RPV gravado do mês (CGR − CGF) e de onde vêm os dois. Não grava nada. */
export const getProvaRealRPV = (periodo: string) =>
  api.get<ProvaRealRPV>("/rpv/prova-real", { params: { periodo } }).then((r) => r.data);

export const getHistoricoRPV = () =>
  api.get<RPVHistoricoLinha[]>("/rpv/historico").then((r) => r.data);
