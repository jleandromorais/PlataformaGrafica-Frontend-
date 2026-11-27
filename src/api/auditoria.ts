import { api } from "./client";
import type { AuditoriaDiferencas, AuditoriaHistoricoLinha, AuditoriaItem, AuditoriaResultado, ComCascata, ConferirPlanilhaResponse, ProvaRealAuditoria } from "../types";
import type { NotaRemovida } from "./conciliacao";

// ─── AUDITORIA ───────────────────────────────────────────────────────────────
/** Arquivo da pasta escolhida + caminho relativo SEM a pasta raiz ("EMPRESA/sub/x.xml"). */
export interface ArquivoDaPasta { arquivo: File; caminho: string }

/** Audita a pasta enviada (uma subpasta por empresa). Não grava nada. */
export const processarAuditoria = (opts: {
  arquivos: ArquivoDaPasta[];
  pastaRaiz: string;
  empresas: string[];
  modo: "XML" | "PDF";
  periodo: string;
  planilha: File | null;
}) => {
  const form = new FormData();
  opts.arquivos.forEach(({ arquivo, caminho }) => form.append("arquivos", arquivo, caminho));
  form.append("pasta_raiz", opts.pastaRaiz);
  form.append("empresas", JSON.stringify(opts.empresas));
  form.append("modo", opts.modo);
  form.append("periodo", opts.periodo);
  if (opts.planilha) form.append("planilha", opts.planilha);
  return api
    .post<AuditoriaResultado>("/auditoria/processar", form, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 20 * 60 * 1000, // PDFs são lentos: uma pasta grande leva minutos
    })
    .then((r) => r.data);
};

/** Nota que a comparação achou só na planilha (números da planilha), enviada ao gravar o mês. */
export interface NotaFaltante {
  empresa: string; numero: string; cgr_liquido: number;
  valor_total?: number; volume_total?: number; linha_excel?: number;
}
/** A escolha do analista para as notas que faltam: "incluir" no cálculo ou "seguir_sem" elas. */
export interface DecisaoDeFaltantes { faltantes: NotaFaltante[]; decisao: "incluir" | "seguir_sem"; motivo?: string }

/** Grava o CGR (recalculado no servidor) e os itens do período. Com `faltas`, grava junto a escolha sobre as notas que só estão na planilha. */
/** `manterDigitadas` (Processar a pasta): as notas incluídas à mão já gravadas no mês continuam, com as decisões delas;
 * a digitada cuja nota real veio na pasta (mesma empresa + tipo + número) é trocada pela real. */
export const salvarAuditoria = (periodo: string, itens: AuditoriaItem[], faltas?: DecisaoDeFaltantes, manterDigitadas = false) =>
  api.post<ComCascata<{ cgr_liquido: number; rpv: number; qtd_itens: number; qtd_digitadas_mantidas?: number; digitadas_trocadas?: string[] }>>("/auditoria/salvar",
    { periodo, itens, ...(faltas ? { faltantes: faltas.faltantes, decisao_faltantes: faltas.decisao, motivo_faltantes: faltas.motivo } : {}),
      ...(manterDigitadas ? { manter_digitadas: true } : {}) }).then((r) => r.data);

/** Onde as notas processadas diferem das gravadas no mês, por empresa e nota. Não grava. */
export const diferencasAuditoria = (periodo: string, itens: AuditoriaItem[]) =>
  api.post<AuditoriaDiferencas>("/auditoria/diferencas", { periodo, itens }).then((r) => r.data);

/** Relatório Excel da auditoria (com as abas de comparação se houver planilha). */
export const baixarRelatorioAuditoria = (periodo: string, itens: AuditoriaItem[], planilha: File | null) => {
  const form = new FormData();
  form.append("itens", JSON.stringify(itens));
  form.append("periodo", periodo);
  if (planilha) form.append("planilha", planilha);
  return api
    .post<Blob>("/auditoria/relatorio", form, { responseType: "blob", timeout: 5 * 60 * 1000 })
    .then((r) => r.data);
};

export const getHistoricoAuditoria = () =>
  api.get<AuditoriaHistoricoLinha[]>("/auditoria/historico").then((r) => r.data);

/** A conta do CGR gravado do mês, aberta por empresa (prova real). Não grava nada. */
export const getProvaRealAuditoria = (periodo: string) =>
  api.get<ProvaRealAuditoria>("/auditoria/prova-real", { params: { periodo } }).then((r) => r.data);

/** Tira UMA nota gravada do mês (aviso "Possível duplicata") e regrava o CGR sem ela; RPV, SCG e PR se atualizam junto. */
export const removerNotaAuditoria = (periodo: string, id: number) =>
  api.post<NotaRemovida>("/auditoria/remover-nota", { periodo, id }).then((r) => r.data);

/** O que vai no pedido de incluir uma nota que só está na planilha (números da planilha + motivo). */
export interface NotaParaIncluir {
  empresa: string; numero: string; cgr_liquido: number;
  valor_total?: number; volume_total?: number; linha_excel?: number; motivo: string;
}

/** GRAVA no mês uma nota que está na planilha e não veio nos arquivos; o back regrava CGR, RPV, SCG, PR e PV. */
export const incluirNotaAuditoria = (periodo: string, nota: NotaParaIncluir) =>
  api.post<NotaRemovida>("/auditoria/incluir-nota", { periodo, ...nota }).then((r) => r.data);

// ─── CONFERIR PLANILHA ───────────────────────────────────────────────────────

/** Abre a planilha da Conta Gráfica e diz quais meses ela tem. Não audita nem grava nada. */
export const conferirPlanilha = (planilha: File, meses: string[]) => {
  const form = new FormData();
  form.append("planilha", planilha);
  form.append("meses", meses.join(","));
  return api
    .post<ConferirPlanilhaResponse>("/auditoria/planilha/conferir", form, { headers: { "Content-Type": "multipart/form-data" } })
    .then((r) => r.data);
};
