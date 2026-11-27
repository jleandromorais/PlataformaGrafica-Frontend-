import { api } from "./client";
import type { CGFCalcularRsResponse, CGFColunas, CGFHistoricoLinha, CGFProcessarResponse, CGFVolumes, ComCascata, ProvaRealCGF } from "../types";

// ─── CGF ─────────────────────────────────────────────────────────────────────
/** Calcula volumes a partir das planilhas de NF. Não grava nada. */
export const processarCGF = (arquivos: File[], colunas: CGFColunas) => {
  const form = new FormData();
  arquivos.forEach((a) => form.append("arquivos", a, a.name)); // o tipo vem do NOME do arquivo
  Object.entries(colunas).forEach(([k, v]) => form.append(k, v));
  return api
    .post<CGFProcessarResponse>("/cgf/processar", form, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 180000,
    })
    .then((r) => r.data);
};

/** Grava CGF em R$ (volume final × PMPV) e o resumo. Exige PMPV > 0. */
export const salvarCGF = (payload: CGFVolumes & { periodo: string; pmpv: number }) =>
  api.post<ComCascata<{ cgf_rs: number; rpv: number }>>("/cgf/salvar", payload).then((r) => r.data);

/** CGF em R$ = volume final × PMPV. Sem `pmpv`, o back usa o PMPV salvo do mês. Não grava. */
export const calcularCGFRs = (periodo: string, volume_final: number, pmpv?: number) =>
  api.post<CGFCalcularRsResponse>("/cgf/calcular-rs", { periodo, volume_final, pmpv: pmpv ?? null }).then((r) => r.data);

/** A conta do CGF gravado do mês, aberta (volumes × PMPV). Não grava nada. */
export const getProvaRealCGF = (periodo: string) =>
  api.get<ProvaRealCGF>("/cgf/prova-real", { params: { periodo } }).then((r) => r.data);

export const getHistoricoCGF = () =>
  api.get<CGFHistoricoLinha[]>("/cgf/historico").then((r) => r.data);
