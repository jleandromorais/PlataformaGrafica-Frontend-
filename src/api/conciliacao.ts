import { api } from "./client";
import type { ComCascata, ConciliaHistoricoLinha, ConciliaItem, ConciliaResultado, ProvaRealRP } from "../types";
import type { ArquivoDaPasta } from "./auditoria";

// ─── CONCILIAÇÃO (RP) ────────────────────────────────────────────────────────
/** Lê os PDFs das pastas de receitas e despesas. Não grava nada. */
export const processarConcilia = (receitas: ArquivoDaPasta[], despesas: ArquivoDaPasta[]) => {
  const form = new FormData();
  receitas.forEach(({ arquivo, caminho }) => form.append("receitas", arquivo, caminho));
  despesas.forEach(({ arquivo, caminho }) => form.append("despesas", arquivo, caminho));
  return api
    .post<ConciliaResultado>("/conciliacao/processar", form, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 15 * 60 * 1000,
    })
    .then((r) => r.data);
};

/** Grava o RP (despesas − receitas, recalculado no servidor) e os itens. */
export const salvarConcilia = (periodo: string, itens: ConciliaItem[]) =>
  api.post<ComCascata<{ rp: number; qtd_itens: number }>>("/conciliacao/salvar", { periodo, itens }).then((r) => r.data);

export const baixarRelatorioConcilia = (periodo: string, itens: ConciliaItem[]) =>
  api.post<Blob>("/conciliacao/relatorio", { periodo, itens }, { responseType: "blob" }).then((r) => r.data);

/** A conta do RP gravado do mês, aberta (notas, receitas, despesas e possíveis notas repetidas). Não grava nada. */
export const getProvaRealRP = (periodo: string) =>
  api.get<ProvaRealRP>("/conciliacao/prova-real", { params: { periodo } }).then((r) => r.data);

/** O que a API devolve ao tirar uma nota do cálculo: o RP/RET/CGR novo do mês e quantas notas ficaram. */
export type NotaRemovida = ComCascata<{ periodo: string; valor_gravado: number; qtd_itens: number }>;

/** Tira UMA nota gravada do mês (aviso "Possível duplicata") e regrava o RP sem ela; o SCG e o PR se atualizam junto. */
export const removerNotaRP = (periodo: string, id: number) =>
  api.post<NotaRemovida>("/conciliacao/remover-nota", { periodo, id }).then((r) => r.data);

export const getHistoricoConcilia = () =>
  api.get<ConciliaHistoricoLinha[]>("/conciliacao/historico").then((r) => r.data);
