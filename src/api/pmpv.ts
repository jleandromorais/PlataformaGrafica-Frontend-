import { api } from "./client";
import type { ComCascata, PMPVCalculoRequest, PMPVHistoricoLinha, PMPVImportarResponse, PMPVMargem, PMPVResultado, PMPVSalvarRequest, PMPVSessaoDoTrimestre, ProvaRealPMPV, PVAutomatico } from "../types";

// ─── PMPV ────────────────────────────────────────────────────────────────────
/** Margem regulatória do ano (R$/m³): a salva, senão o padrão do sistema, senão ausente. */
export const getMargemRegulatoria = (ano: number) =>
  api.get<PMPVMargem>("/pmpv/margem-regulatoria", { params: { ano } }).then((r) => r.data);

/** Salva a margem regulatória de um ano (vale mais que o padrão do sistema). */
export const salvarMargemRegulatoria = (ano: number, margem: number) =>
  api.post<PMPVMargem>("/pmpv/margem-regulatoria", { ano, margem }).then((r) => r.data);

export const calcularPMPV = (payload: PMPVCalculoRequest) =>
  api.post<PMPVResultado>("/pmpv/calcular", payload).then((r) => r.data);

/** Salva sessão + PMPV mensal de cada período + trimestre ativo (igual ao desktop). */
export const salvarPMPV = (payload: PMPVSalvarRequest) =>
  api.post<ComCascata<{ sessao_id: number; pv_automatico?: PVAutomatico[] }>>("/pmpv/salvar", payload).then((r) => r.data);

export const getPMPVMensal = (periodo: string) =>
  api.get<{ pmpv: number }>(`/pmpv/mensal/${periodo}`).then((r) => r.data);

/** A conta do PMPV de uma sessão salva, refeita com as linhas gravadas. Não grava nada. */
export const getProvaRealPMPV = (sessaoId: number) =>
  api.get<ProvaRealPMPV>("/pmpv/prova-real", { params: { sessao_id: sessaoId } }).then((r) => r.data);

export const getHistoricoPMPV = () =>
  api.get<PMPVHistoricoLinha[]>("/pmpv/historico").then((r) => r.data);

/** A sessão salva mais recente dos 3 meses (ex.: ["Mai/2026","Jun/2026","Jul/2026"]); `encontrada: false` se não há. */
export const getSessaoDoTrimestrePMPV = (periodos: string[]) =>
  api.get<PMPVSessaoDoTrimestre>("/pmpv/sessao-do-trimestre", { params: { periodos: periodos.join(",") } }).then((r) => r.data);

export const getTrimestreAtivo = () =>
  api.get<{ meses: string[] }>("/pmpv/trimestre-ativo").then((r) => r.data.meses);

export const importarMemoriaPMPV = (arquivo: File, periodos: string[]) => {
  const form = new FormData();
  form.append("arquivo", arquivo);
  form.append("periodos", periodos.join(","));
  return api
    .post<PMPVImportarResponse>("/pmpv/importar-memoria", form, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 120000, // planilhas grandes
    })
    .then((r) => r.data);
};
