import type { ProblemaArquivo } from "./cgf";

// ─── AUDITORIA ───────────────────────────────────────────────────────────────
export interface AuditoriaItem {
  empresa: string;
  tipo: "NF-e" | "CT-e" | string;
  numero: string;
  valor_total: number;
  icms: number;        // R$
  icms_taxa: number;   // decimal (0.12 = 12%)
  pis: number;
  cofins: number;
  volume: number;
  status: string;      // "OK" (XML) | "OCR" (PDF)
  volume_total: number;
  caminho: string;     // relativo à pasta enviada — define se é devolução
  cgr_liquido: number; // negativo nas devoluções
  integra_cgr: boolean;
  devolucao: boolean;
}

export interface AuditoriaEmpresa {
  empresa: string;
  qtd_nfe: number;
  qtd_cte: number;
  valor_total: number;
  cgr_liquido: number;
  frete_fora_do_cgr: number;
}

/** Nota que bate nos dois lados (item de `notas_em_ambas`). `cgr_planilha` é null no comparador genérico. */
export interface NotaEmAmbas {
  empresa?: string;
  tipo?: string;
  numero?: string;
  linha_excel?: number;
  cgr_liquido?: number;
  cgr_planilha?: number | null;
}

export interface AuditoriaComparacao {
  /** Notas que batem (card "Batem"). Opcional: o back antigo não manda. */
  notas_em_ambas?: NotaEmAmbas[];
  periodo: string;
  qtd_em_ambas: number;
  notas_apenas_auditoria: Record<string, unknown>[];
  notas_apenas_planilha: Record<string, unknown>[];
  abas_planilha: string[];
  abas_do_periodo: string[];
  avisos: string[];
  // Modelo Alexandre: comparação valor a valor
  modelo: string;                       // "alexandre" | "apuracao" | "nt" | "generico"
  modelo_rotulo: string;                // nome para mostrar
  tipo: "por_nota" | "por_supridor" | "generico";   // define o layout da tela
  fontes_cgr: { rotulo: string; valor: number | null }[];   // CGR da planilha, a comparar com o das notas
  notas_mes_na_planilha: boolean;
  cgr_auditoria: number | null;
  cgr_planilha_notas: number | null;
  cgr_planilha_conta_grafica: number | null;
  divergencias_valor: AuditoriaDivergencia[];
  por_empresa: AuditoriaConferenciaEmpresa[];
}

export interface AuditoriaDivergencia {
  empresa: string;
  tipo: string;
  numero: string;
  linha_excel: number;
  motivos: string[];
  cgr_auditoria: number;
  cgr_planilha: number;
  diferenca_cgr: number;
  valor_auditoria: number;
  valor_planilha: number;
  volume_auditoria: number;
  volume_planilha: number;
  aliquota_auditoria: string;
  aliquota_planilha: string;
  explicacao?: string;   // o que diverge, com os dois lados
}

export interface AuditoriaConferenciaEmpresa {
  empresa: string;
  qtd_auditoria: number;
  qtd_planilha: number;
  cgr_auditoria: number;
  cgr_planilha: number;
  diferenca: number;
  confere: boolean;
  // Modelo NT: comparação por supridor, com o porquê de cada diferença
  volume_auditoria?: number;
  volume_planilha?: number;
  diferenca_volume?: number;
  explicacoes?: string[];
}

export interface AuditoriaResultado {
  erros?: string[];           // frases de erro do back (etapa, mês, valores); vazio = tudo certo
  periodo_detectado: string;
  qtd_xml_lidos: number;
  qtd_pdf_lidos: number;
  itens: AuditoriaItem[];
  totais: {
    qtd_nfe: number;
    qtd_cte: number;
    qtd_devolucoes: number;
    valor_total_geral: number;
    icms_cgr: number;
    cgr_liquido: number;
    por_empresa: AuditoriaEmpresa[];
  };
  comparacao: AuditoriaComparacao | null;
  aviso_comparacao: string;
  problemas: ProblemaArquivo[];
}

/** Onde o processado difere das notas gravadas no mês (POST /auditoria/diferencas). */
export interface AuditoriaDiferencas {
  erros?: string[];           // frases de erro do back (etapa, mês, valores); vazio = tudo certo
  tem_notas_gravadas: boolean;
  cgr_gravado_notas: number;
  cgr_processado: number;
  diferenca: number;
  por_empresa: { empresa: string; gravado: number; processado: number; diferenca: number }[];
  notas: {
    empresa: string; tipo: string; numero: string;
    situacao: "so_no_gravado" | "so_no_processado" | "valor_diferente";
    gravado: number; processado: number; diferenca: number; ocr: boolean;
  }[];
  qtd_notas_diferentes: number;
  resumo: string[];
  /** Notas incluídas à mão que continuam no mês: ficam fora da comparação (o back antigo não manda). */
  qtd_digitadas?: number;
  cgr_digitadas?: number;
  /** Todas as digitadas do mês; `chegou_na_pasta` = a nota real veio agora e, ao gravar, substitui a digitada. */
  digitadas?: { empresa: string; tipo: string; numero: string; cgr_liquido: number; motivo: string; chegou_na_pasta: boolean }[];
}

export interface AuditoriaHistoricoLinha {
  periodo: string;
  qtd_notas: number;
  cgr_gravado: number;
  /** Notas incluídas à mão ("Incluir esta nota") e quanto somam no CGR; somem se o mês for regravado sem elas. Back antigo não manda. */
  qtd_digitadas?: number;
  cgr_digitadas?: number;
  data_atualizacao: string;
  periodo_valido: boolean;
  /** Nota que estava só na planilha quando o mês foi gravado, e o que o analista decidiu. */
  pendencias?: PendenciaNota[];
}

/** Nota que só estava na planilha ao gravar a Auditoria: "incluida" (no CGR, chega depois do período) ou "sem_a_nota". */
export interface PendenciaNota {
  empresa: string;
  numero: string;
  cgr_liquido: number;
  decisao: "incluida" | "sem_a_nota";
  motivo: string;
  usuario_nome?: string | null;
  data_hora?: string | null;
}

/** Uma empresa na prova real do CGR (GET /auditoria/prova-real). */
export interface ProvaRealEmpresa {
  empresa: string;
  qtd_nfe: number;
  qtd_cte: number;
  qtd_devolucoes: number;
  compras: number;            // CGR das notas de compra (positivo)
  devolucoes: number;         // CGR das devoluções (negativo)
  frete_fora_do_cgr: number;  // valor dos CT-e de frete comum (não entra)
  cgr: number;                // compras + devoluções
}

/** A conta do CGR gravado de um mês, aberta por empresa, com o selo "confere". */
/** Aviso "Possível duplicata": notas do mesmo grupo com o mesmo valor (prova real de RP, RET e Auditoria). */
export interface PossivelDuplicataValor {
  grupo: string;      // "Receita", "EAT · Empresa X", "NF-e · Empresa Y"
  valor: number;      // o valor que se repete
  qtd: number;
  notas: string[];    // nome/número de cada nota
  ids?: number[];     // id gravado de cada nota (mesma ordem de `notas`): é o que "Tirar do cálculo" envia
  detalhes?: DetalheDuplicata[]; // contexto de cada nota (mesma ordem de `notas`); o back antigo não manda
}

/** Contexto de uma nota do aviso de duplicata, para ver se é cópia ou nota diferente. */
export interface DetalheDuplicata {
  id?: number | null;
  nome: string;
  numero?: string | null;
  valor: number;
  volume?: number | null;      // Auditoria
  vencimento?: string | null;  // RET (texto como veio do documento)
}

export interface ProvaRealAuditoria {
  erros?: string[];           // frases de erro do back (etapa, mês, valores); vazio = tudo certo
  periodo: string;
  qtd_notas: number;
  por_empresa: ProvaRealEmpresa[];
  compras: number;
  devolucoes: number;
  frete_fora_do_cgr: number;
  cgr_das_notas: number;
  cgr_gravado: number | null;
  diferenca: number | null;
  confere: boolean;
  possiveis_duplicatas_valor?: PossivelDuplicataValor[];
  notas_digitadas?: NotaDigitadaAuditoria[];   // back antigo não manda
  data_atualizacao: string;
}

/** Nota incluída à mão a partir da planilha ("Incluir esta nota"), gravada no mês com o motivo. */
export interface NotaDigitadaAuditoria {
  id: number;
  empresa: string;
  tipo: string;
  numero: string;
  cgr_liquido: number;
  motivo: string;
}

/** Nota que está na planilha e não veio nos arquivos (item de `notas_apenas_planilha`).
 * Só o modelo "por_nota" traz `cgr_planilha`; nos outros, a nota não pode ser incluída. */
export interface NotaSoNaPlanilha {
  empresa?: string;
  supridor?: string;
  numero?: string;
  numero_normalizado?: string;
  linha_excel?: number;
  periodo_linha?: string;
  cgr_planilha?: number;
  valor_planilha?: number;
  dados_linha?: Record<string, unknown>;
}

/** PV gravado de um trimestre fiscal: uma linha do histórico da tela PV (GET /pv/historico). */
export interface PVHistoricoTrimestre {
  chave: string;      // "Fev - Abr/2026"
  trimestre: string;  // "Fev - Abr"
  ano: number;        // ano do 1º mês
  pmpv: number; pr: number; pv: number;
  data_atualizacao: string;
}

/** A conta do PV gravado do trimestre e se ele ainda bate com os módulos (GET /pv/prova-real). */
export interface ProvaRealPV {
  chave: string;
  periodos: string[];
  tem_salvo: boolean;               // false: o trimestre ainda não tem PV gravado
  pmpv_gravado: number | null; pr_gravado: number | null; pv_gravado: number | null;
  pv_da_soma: number | null;        // PMPV gravado + PR gravado
  diferenca_conta: number | null;
  conta_confere: boolean;           // PV gravado = PMPV gravado + PR gravado
  pmpv_atual: number; pr_atual: number; pv_atual: number;   // os dos módulos hoje
  pmpv_confere: boolean;            // o PMPV gravado no PV é o de hoje
  pr_confere: boolean;              // o PR gravado no PV é o de hoje
  confere: boolean;
  data_atualizacao: string;
  avisos: string[];
}

/** Uma empresa na prova real do PMPV: preço = molécula + transporte + logística. */
export interface ProvaRealEmpresaPMPV {
  empresa: string; molecula: number; transporte: number; logistica: number;
  preco: number;   // R$/m³
  volume: number;  // m³
  custo: number;   // preço × volume (R$)
}

export interface ProvaRealMesPMPV {
  mes: number;     // 1, 2 ou 3 do trimestre
  empresas: ProvaRealEmpresaPMPV[];
  volume: number; custo: number; pmpv_do_mes: number;
}

/** A conta do PMPV de uma sessão salva, refeita com as linhas gravadas (GET /pmpv/prova-real). */
export interface ProvaRealPMPV {
  sessao_id: number; nome: string; data_criacao: string | null;
  tem_linhas: boolean;       // false: sessão sem linhas com volume
  tem_resultado: boolean;    // false: sessão sem resultado gravado
  meses: ProvaRealMesPMPV[];
  custo_total_calculado: number | null; custo_total_gravado: number | null; diferenca_custo: number | null;
  volume_total: number | null; vp_gravado: number | null; diferenca_vp: number | null;   // Σ volume = VP da sessão
  pmpv_calculado: number | null; pmpv_gravado: number | null; diferenca_pmpv: number | null; // Σ(preço×volume) ÷ Σ volume
  conta_grafica: number | null;       // a gravada (vem do PR); não é recalculada
  preco_final_calculado: number | null; preco_final_gravado: number | null; diferenca_preco_final: number | null;
  confere: boolean;
}

/** A conta do CGF gravado de um mês, aberta (GET /cgf/prova-real). */
export interface ProvaRealCGF {
  erros?: string[];           // frases de erro do back (etapa, mês, valores); vazio = tudo certo
  periodo: string;
  tem_resumo: boolean;                // false: mês gravado só com o total, sem o resumo de volumes
  volume_faturado: number;
  volume_canceladas: number;          // informativo: não entra no volume final
  volume_devolucoes: number;
  volume_consumo_proprio: number;     // informativo: já retirado do faturado
  volume_final_calculado: number;     // faturado − devoluções
  volume_final_gravado: number | null;
  diferenca_volume: number | null;
  volume_confere: boolean;
  pmpv: number | null;                // PMPV do mês (R$/m³); null sem PMPV gravado
  cgf_calculado: number | null;       // volume final × PMPV
  cgf_gravado: number | null;
  diferenca_cgf: number | null;
  cgf_confere: boolean;
  confere: boolean;                   // volume e CGF conferem
  data_atualizacao: string;
}

/** A conta do RPV gravado de um mês e de onde vêm CGR e CGF (GET /rpv/prova-real). */
export interface ProvaRealRPV {
  erros?: string[];           // frases de erro do back (etapa, mês, valores); vazio = tudo certo
  periodo: string;
  gravado: boolean;                   // false: nada gravado neste mês
  cgr: number;
  cgf: number;
  rpv_calculado: number;              // CGR − CGF
  rpv_gravado: number | null;
  diferenca: number | null;
  confere: boolean;
  origem_cgr: { tem_notas: boolean; valor_das_notas: number | null; confere: boolean };
  origem_cgf: { tem_resumo: boolean; valor_calculado: number | null; confere: boolean };
  data_atualizacao: string;
}

// ─── CONFERIR PLANILHA (POST /auditoria/planilha/conferir) ──────────────────
export interface MesConferido {
  periodo: string;                 // "Jul/2026"
  tem: boolean;                    // o mês está na planilha
  abas: string[];
  qtd_notas: number | null;        // null quando o modelo não lista notas
}

export interface ConferirPlanilhaResponse {
  ok: boolean;
  modelo: string | null;
  modelo_rotulo: string | null;
  meses: MesConferido[];
  aviso: string | null;            // motivo, em português, quando ok = false
}
