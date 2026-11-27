import { api } from "./client";
import type { ComCascata, PRAutomatico, ProvaRealSR, SRHistoricoTrimestre, SRLinhaCalculada, SROrigemPR, SRProposta, SRSelic, SRSessaoPMPV } from "../types";

// ─── SR ──────────────────────────────────────────────────────────────────────
// SR = (VP − VF) × PR × (1 + SELIC%) + SR anterior — calculado por mês
// dentro de um trimestre. Ver docs/specs/SPEC_SR.md.
export const listarSessoesSR = () =>
  api.get<SRSessaoPMPV[]>("/sr/sessoes").then((r) => r.data);

export const carregarTrimestreSR = (sessaoId: number, labelsMeses: string[]) =>
  api
    .post<{ mes: string; vp: number; vf: number; pr: number; pr_origem: SROrigemPR; pr_motivo?: string; pr_usuario?: string; pr_data?: string }[]>("/sr/trimestre/carregar", {
      sessao_id: sessaoId,
      labels_meses: labelsMeses,
    })
    .then((r) => r.data);

/** Monta o SR do trimestre com VP, VF, PR e SELIC buscados pelo back e compara com o gravado.
 * Não grava nada: quem grava, depois da confirmação do analista, é o salvarTrimestreSR. */
/** `prDigitado` ({mês: PR}): o PR que o analista está digitando entra na PRÉVIA do mês sem PR salvo. Nada é gravado. */
export const propostaSRTrimestre = (labelsMeses: string[], prDigitado?: Record<string, number>) =>
  api.post<SRProposta>("/sr/trimestre/proposta", { labels_meses: labelsMeses, ...(prDigitado && Object.keys(prDigitado).length ? { pr_digitado: prDigitado } : {}) }).then((r) => r.data);

export const salvarTrimestreSR = (
  labelsMeses: string[],
  periodoReferencia: string,
  linhas: SRLinhaCalculada[]
) =>
  api
    .post<ComCascata<{ total: number; pr_automatico?: PRAutomatico | null }>>("/sr/trimestre/salvar", {
      labels_meses: labelsMeses,
      periodo_referencia: periodoReferencia,
      linhas,
    })
    .then((r) => r.data);

/** Trimestres com SR gravado, do mais novo ao mais antigo. */
export const getHistoricoSR = () =>
  api.get<SRHistoricoTrimestre[]>("/sr/historico").then((r) => r.data);

/** A conta do SR gravado do trimestre ("Jan/2026_Mar/2026") e o que as fontes dão hoje. Não grava nada. */
export const getProvaRealSR = (trimestre: string) =>
  api.get<ProvaRealSR>("/sr/prova-real", { params: { trimestre } }).then((r) => r.data);

export const buscarTrimestreSR = (label: string) =>
  api
    .get<Record<string, unknown>[]>("/sr/trimestre", { params: { label } })
    .then((r) => r.data);

// `meses=Jan/2026&meses=Fev/2026…` (sem colchetes), como o FastAPI espera.
export const buscarSelicSR = (meses: string[]) =>
  api
    .get<SRSelic>("/sr/selic", { params: { meses }, paramsSerializer: { indexes: null } })
    .then((r) => r.data);
