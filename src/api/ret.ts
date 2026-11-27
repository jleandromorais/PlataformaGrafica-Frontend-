import { api } from "./client";
import type { ComCascata, ProvaRealRET, RETDocumento, RETHistoricoLinha, RETResultado } from "../types";
import type { ArquivoDaPasta } from "./auditoria";
import type { NotaRemovida } from "./conciliacao";

// ─── RET ─────────────────────────────────────────────────────────────────────
/** Lê os PDFs de encargos da pasta enviada. Não grava nada. */
export const processarRET = (arquivos: ArquivoDaPasta[], pastaRaiz: string) => {
  const form = new FormData();
  arquivos.forEach(({ arquivo, caminho }) => form.append("arquivos", arquivo, caminho));
  form.append("pasta_raiz", pastaRaiz);
  return api
    .post<RETResultado>("/ret/processar", form, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 15 * 60 * 1000,
    })
    .then((r) => r.data);
};

/** Grava o RET de cada mês (recalculado no servidor) e os documentos. */
export const salvarRET = (documentos: RETDocumento[], periodoPadrao: string) =>
  api
    .post<ComCascata<{ periodo: string; ret: number; qtd_documentos: number }>[]>("/ret/salvar", { documentos, periodo_padrao: periodoPadrao })
    .then((r) => r.data);

/** A conta do RET gravado do mês, aberta (EAT × (1 − PIS/COFINS) + EC). Não grava nada. */
export const getProvaRealRET = (periodo: string) =>
  api.get<ProvaRealRET>("/ret/prova-real", { params: { periodo } }).then((r) => r.data);

/** Tira UM documento gravado do mês (aviso "Possível duplicata") e regrava o RET sem ele; o SCG e o PR se atualizam junto. */
export const removerDocumentoRET = (periodo: string, id: number) =>
  api.post<NotaRemovida>("/ret/remover-documento", { periodo, id }).then((r) => r.data);

export const getHistoricoRET = () =>
  api.get<RETHistoricoLinha[]>("/ret/historico").then((r) => r.data);
