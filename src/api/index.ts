import axios from "axios";
import { api } from "./client";
import type {
  PMPVCalculoRequest, PMPVResultado, PMPVSalvarRequest, PMPVImportarResponse, PMPVHistoricoLinha, PMPVSessaoDoTrimestre,
  RPVValores, RPVHistoricoLinha, SCGComparacao, SCGHistoricoLinha,
  DashEmpresasResponse, DashRetResponse, DashVolumesResponse,
  CGFCalcularRsResponse, CGFColunas, CGFHistoricoLinha, CGFProcessarResponse, CGFVolumes, AuditoriaResultado, AuditoriaItem, AuditoriaHistoricoLinha, AuditoriaDiferencas, ProvaRealAuditoria, ProvaRealCGF, ProvaRealRPV, ProvaRealPMPV, PVHistoricoTrimestre, ProvaRealPV, PMPVMargem, SRProposta, ProvaRealRET, ProvaRealRP, ProvaRealSCG, ProvaRealSR, SRHistoricoTrimestre,
  ConciliaResultado, ConciliaItem, ConciliaHistoricoLinha, RETResultado, RETDocumento, RETHistoricoLinha,
  SCGPeriodo, PRResultado, PRApuracao, PRSrAnterior, DashboardResponse,
  SRSessaoPMPV, SROrigemPR, SRLinhaCalculada, SRSelic,
  PVResultado, PVPeriodo, PVTrimestre, PRAutomatico, PVAutomatico,
  Cascata, CascataAPartirDe, SituacaoCiclo, TarifaMedia, ComCascata, ConferenciaDoMes, AlteracaoDaTrilha, ConferirPlanilhaResponse,
} from "../types";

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

// ─── CONFIG ──────────────────────────────────────────────────────────────────
export const getTrimestresCivis = () =>
  api
    .get<{ label: string; meses: string[] }[]>("/config/trimestres-civis")
    .then((r) => r.data);

export const getTrimestresFiscais = () =>
  api
    .get<{ label: string; meses: string[] }[]>("/config/trimestres-fiscais")
    .then((r) => r.data);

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

// ─── SCG ─────────────────────────────────────────────────────────────────────
// `periodo` sempre via query string — path param quebra com a barra do
// formato mês/ano (ex: "Jan/2026").
/** A conta do SCG gravado do mês (CGR − CGF = RPV; RPV + RET + RP) e de onde vêm os 4 valores. Não grava nada. */
export const getProvaRealSCG = (periodo: string) =>
  api.get<ProvaRealSCG>("/scg/prova-real", { params: { periodo } }).then((r) => r.data);

export const getSCGPeriodos = () =>
  api.get<SCGPeriodo[]>("/scg/periodos").then((r) => r.data);

export const getSCG = (periodo: string) =>
  api.get<SCGPeriodo>("/scg", { params: { periodo } }).then((r) => r.data);

export const calcularSCG = (periodo: string) =>
  api.post<SCGPeriodo>("/scg/calcular", null, { params: { periodo } }).then((r) => r.data);

export const salvarSCGManual = (payload: Partial<SCGPeriodo>) =>
  api.post<SCGPeriodo>("/scg/manual", payload).then((r) => r.data);

export const apagarSCG = (periodo: string) =>
  api.delete<void>("/scg", { params: { periodo } }).then((r) => r.data);

/** Valores dos módulos (itens) × gravados na consolidação para o período. */
export const getSCGComparacao = (periodo: string) =>
  api.get<SCGComparacao>("/scg/comparar", { params: { periodo } }).then((r) => r.data);

/** Grava CGR/CGF/RET/RP escolhidos e recalcula RPV e SCG. */
export const salvarSCG = (payload: { periodo: string; cgr: number; cgf: number; ret: number; rp: number }) =>
  api.post<ComCascata<SCGPeriodo & { pr_automatico?: PRAutomatico }>>("/scg/salvar", payload).then((r) => r.data);

export const getHistoricoSCG = () =>
  api.get<SCGHistoricoLinha[]>("/scg/historico").then((r) => r.data);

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

// ─── PR ──────────────────────────────────────────────────────────────────────
// PR = (SCG + ΣSR) / VP. Ver docs/specs/SPEC_PR.md.
export const getPR = (periodo: string) =>
  api.get<PRResultado>("/pr", { params: { periodo } }).then((r) => r.data);

export const listarPeriodosPR = () =>
  api.get<string[]>("/pr/periodos").then((r) => r.data);

export const listarSrAnterioresPR = () =>
  api.get<PRSrAnterior[]>("/pr/sr-anteriores").then((r) => r.data);

/** PR pela Nota Técnica para os 3 meses do PR (ex.: Mai–Jul/2026). */
export const apurarPR = (periodos: string[]) =>
  api.post<PRApuracao>("/pr/apurar", { periodos }).then((r) => r.data);

export const salvarPR = (periodo: string, scg: number, sr: number, vp: number) =>
  api.post<ComCascata<{ pr: number; pv_automatico?: PVAutomatico | null }>>("/pr/salvar", { periodo, scg, sr, vp }).then((r) => r.data);

/** Grava o PR que o analista DIGITOU para o trimestre da tarifa ("Fev - Abr/2026"). O motivo é obrigatório e fica
 * na trilha com a origem "manual". Não mexe no cálculo automático; o PV só muda depois que o analista aprova. */
export const salvarPRManual = (periodo: string, pr: number, motivo: string) =>
  api.post<ComCascata<{ pr: number }>>("/pr/manual", { periodo, pr, motivo }).then((r) => r.data);

/** Volta ao PR automático: apaga só o PR digitado à mão. Sem `aplicar` é simulação (não apaga nada). */
export const voltarPRAoAutomatico = (periodo: string, motivo: string, aplicar = true) =>
  api.delete<{ aplicado: boolean; total_linhas: number }>("/pr/manual", { params: { periodo, aplicar, motivo } }).then((r) => r.data);

// ─── PV ──────────────────────────────────────────────────────────────────────
// PV = PMPV + PR. Ver docs/specs/SPEC_PV.md.
export const listarPeriodosPV = () =>
  api.get<PVPeriodo[]>("/pv/periodos").then((r) => r.data);

export const criarPeriodoPV = (nome: string) =>
  api.post<{ nome: string }>("/pv/periodos", { nome }).then((r) => r.data);

export const getPV = (periodo: string) =>
  api.get<PVResultado>("/pv", { params: { periodo } }).then((r) => r.data);

export const salvarPV = (periodo: string, pmpv: number, pr: number) =>
  api.post<{ pv: number }>("/pv/salvar", { periodo, pmpv, pr }).then((r) => r.data);

/** PV do trimestre fiscal = PMPV + PR do mesmo trimestre (ano = do 1º mês). */
/** PVs gravados por trimestre fiscal, do mais recente ao mais antigo. */
export const getHistoricoPV = () =>
  api.get<PVHistoricoTrimestre[]>("/pv/historico").then((r) => r.data);

/** A conta do PV gravado do trimestre (PMPV + PR) e se ainda bate com os módulos. Não grava nada. */
export const getProvaRealPV = (trimestre: string, ano: number) =>
  api.get<ProvaRealPV>("/pv/prova-real", { params: { trimestre, ano } }).then((r) => r.data);

export const getPVTrimestre = (trimestre: string, ano: number) =>
  api.get<PVTrimestre>("/pv/trimestre", { params: { trimestre, ano } }).then((r) => r.data);

/** Grava o PV no trimestre e repete nos 3 meses (o Excel Final lê por mês). */
export const salvarPVTrimestre = (trimestre: string, ano: number, pmpv: number, pr: number) =>
  api
    .post<{ pv: number; gravado_em: string[] }>("/pv/trimestre/salvar", { trimestre, ano, pmpv, pr })
    .then((r) => r.data);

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

// ─── CONFERÊNCIA DO MÊS E TRILHA ─────────────────────────────────────────────

/** Conferência do mês no Painel: total de cada etapa, variação sobre o mês anterior e empresas que não mandaram. */
export const getConferenciaDoMes = (periodo: string) =>
  api.get<ConferenciaDoMes>("/dashboard/conferencia", { params: { periodo } }).then((r) => r.data);

/** Alterações de valores gravados (data, valor antigo e novo) de um mês ou trimestre e de uma tabela. */
export const getTrilha = (periodo: string, tabela: string) =>
  api.get<AlteracaoDaTrilha[]>("/trilha", { params: { periodo, tabela } }).then((r) => r.data);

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

// ─── PROJETOS (painéis Power BI) ─────────────────────────────────────────────
export interface Projeto {
  id: string;
  titulo: string;
  descricao: string;
  tecnologias: string[];
  /** Mês em que o painel foi feito, ex.: "Out/2026". */
  data: string;
  nome_arquivo: string;
  /** False quando o arquivo ainda não foi colocado no servidor. */
  disponivel: boolean;
  tamanho_bytes: number | null;
}

/** Os painéis Power BI da equipe, com o que já pode ser baixado. */
export const getProjetos = () => api.get<Projeto[]>("/projetos").then((r) => r.data);

/** Arquivo do painel (.pbix ou .zip do projeto .pbip), só para quem está logado. */
export const baixarArquivoProjeto = (id: string) =>
  api.get<Blob>(`/projetos/${encodeURIComponent(id)}/arquivo`, { responseType: "blob", timeout: 5 * 60 * 1000 })
    .then((r) => r.data);
