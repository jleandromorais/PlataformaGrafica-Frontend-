import { api } from "./client";

// ─── EXCEL FINAL ─────────────────────────────────────────────────────────────
/** Meses de Auditoria/RET/Conciliação que entram no Excel Final do período. */
export const getTrimestreExcelFinal = (periodo: string) =>
  api.get<{ periodo: string; meses: string[] }>("/excel-final/trimestre", { params: { periodo } }).then((r) => r.data);

/** Gera o Excel Final no servidor e devolve o arquivo. */
export const gerarExcelFinal = (periodo: string) =>
  api
    .post<Blob>("/excel-final/gerar", null, { params: { periodo }, responseType: "blob", timeout: 5 * 60 * 1000 })
    .then((r) => r.data);

/** Períodos com dados gravados: o que o Excel Final geral contém. */
export const getCoberturaExcelFinal = () =>
  api.get<{ anos: string[]; periodos: string[]; total: number }>("/excel-final/cobertura").then((r) => r.data);

/** Excel Final com todos os períodos e anos gravados. */
export const gerarExcelFinalGeral = () =>
  api
    .post<Blob>("/excel-final/gerar-geral", null, { responseType: "blob", timeout: 5 * 60 * 1000 })
    .then((r) => r.data);

/** Minuta da Nota Técnica (.docx) do ciclo cujo trimestre apurado contém `periodo`. */
export const gerarMinutaNotaTecnica = (periodo: string) =>
  api
    .post<Blob>("/nota-tecnica/gerar", null, { params: { periodo }, responseType: "blob", timeout: 5 * 60 * 1000 })
    .then((r) => r.data);

/** Relatório do trimestre (.docx) civil que contém `periodo`: resultado dos meses e incongruências.
 *  Com `planilha`, as notas gravadas de cada mês também são comparadas com a planilha da Conta Gráfica. */
export const gerarRelatorioTrimestral = (periodo: string, planilha?: File | null) => {
  let corpo: FormData | null = null;
  if (planilha) {
    corpo = new FormData();
    corpo.append("planilha", planilha);
  }
  return api
    .post<Blob>("/relatorio-trimestral/gerar", corpo, {
      params: { periodo }, responseType: "blob", timeout: 5 * 60 * 1000,
      // O padrão do cliente é JSON: sem trocar, o axios vira o FormData em JSON e a planilha não chega.
      ...(corpo ? { headers: { "Content-Type": "multipart/form-data" } } : {}),
    })
    .then((r) => r.data);
};
