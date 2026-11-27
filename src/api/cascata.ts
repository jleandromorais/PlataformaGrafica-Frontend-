import { api } from "./client";
import type { Cascata, CascataAPartirDe, SituacaoCiclo, TarifaMedia } from "../types";

// ─── CASCATA SR → PR → PV ────────────────────────────────────────────────────
// O servidor nunca grava valores vindos da tela: a prévia só mostra, e "aplicar" recalcula tudo lá.

/** Prévia (antes × novo) dos trimestres dos meses que mudaram. Não grava nada. */
export const previaCascata = (periodos: string[], aPartirDe: CascataAPartirDe = "sr") =>
  api
    .get<Cascata>("/cascata/previa", { params: { periodos, a_partir_de: aPartirDe }, paramsSerializer: { indexes: null } })
    .then((r) => r.data);

/** Só os trimestres recentes com SR, PR ou PV desatualizado (aviso geral do Painel e do Dashboard). */
export const cascataPendente = () =>
  api.get<Cascata>("/cascata/pendente").then((r) => r.data);

/** Depois da aprovação: o servidor recalcula e grava SR → PR → PV. Com pendência responde 422 e nada é gravado.
 * `esperado` (os trimestres da prévia que o analista viu) faz o back novo responder 409 se o valor mudou desde então;
 * o back antigo ignora o campo. `ate` grava só até sr, pr ou pv. */
export const aplicarCascata = (periodos: string[], aPartirDe: CascataAPartirDe = "sr",
  opcoes: { ate?: CascataAPartirDe; esperado?: Cascata["trimestres"] } = {}) =>
  api.post<Cascata>("/cascata/aplicar", {
    periodos, a_partir_de: aPartirDe,
    ...(opcoes.ate ? { ate: opcoes.ate } : {}),
    ...(opcoes.esperado ? { esperado: opcoes.esperado.map((t) => ({ periodo: t.periodo, sr_novo: t.sr_novo, pr_novo: t.pr_novo, pv_novo: t.pv_novo })) } : {}),
  }).then((r) => r.data);

/** Situação do ciclo calculada pelo back. Back antigo (404) ou qualquer falha: null, e o Painel calcula sozinho. */
export const getSituacaoCiclo = (trimestre: string) =>
  api.get<SituacaoCiclo>("/ciclo/situacao", { params: { trimestre } }).then((r) => r.data).catch(() => null);

/** Tarifa média do trimestre (PV gravado + MB), só leitura. Rota ausente (404) ou qualquer falha: null, e o cartão mostra só o link. */
export const getTarifaMedia = (trimestre: string) =>
  api.get<TarifaMedia>("/tarifa/media", { params: { trimestre } }).then((r) => r.data).catch(() => null);
