import type { PossivelDuplicataValor } from "./auditoria";

// ─── RET ─────────────────────────────────────────────────────────────────────
/** Um PDF de encargo lido pelo backend (RegrasRET). Campos extras do extrator passam adiante. */
export interface RETDocumento {
  arquivo: string;
  caminho: string;        // relativo à pasta enviada: define EAT/EC e o mês
  tipo_encargo: string;   // "EAT" | "EC" | "Penalidades…" | "TOP" | "Outros"
  empresa: string;
  nota_tipo: string;
  numero_nd: string;
  data_vencimento: string;
  valor_total: number;
  mes_ref: string;
  valores_encontrados: unknown[];
  [extra: string]: unknown;
}

export interface RETMes {
  periodo: string;
  qtd_documentos: number;
  eat_bruto: number;
  ec_docs_total: number;
  ret: number;
  qtd_outros: number;
}

export interface RETResultado {
  periodo_detectado: string;
  qtd_lidos: number;
  qtd_ignorados: number;
  pis_cofins_rate: number;
  meses: RETMes[];
  documentos: RETDocumento[];
  ocr_disponivel: boolean;   // false: PDF de imagem não é lido neste computador
}

export interface RETHistoricoLinha {
  periodo: string;
  qtd_documentos: number;
  ret_gravado: number;
  data_atualizacao: string;
  periodo_valido: boolean;
}

// ─── RET: PROVA REAL (GET /ret/prova-real) ──────────────────────────────────
/** Uma empresa na prova real do RET, por tipo de encargo. */
export interface ProvaRealEmpresaRET {
  empresa: string;
  tipo_encargo: "EAT" | "EC";
  qtd: number;
  valor: number;
}

/** A conta do RET gravado de um mês, refeita com os documentos gravados: EAT × (1 − PIS/COFINS) + EC. */
export interface ProvaRealRET {
  erros?: string[];           // frases de erro do back (etapa, mês, valores); vazio = tudo certo
  periodo: string;
  tem_itens: boolean;          // false: mês gravado só com o total, sem os documentos
  qtd_documentos: number;
  qtd_eat: number;
  qtd_ec: number;
  qtd_outros: number;          // documentos de outras pastas (penalidades, TOP, outros): ficam fora do RET
  eat_bruto: number;
  pis_cofins_rate: number;     // 0.0925
  eat_liquido: number;
  ec: number;
  ret_calculado: number | null;
  ret_gravado: number | null;
  diferenca: number | null;
  confere: boolean;
  por_empresa: ProvaRealEmpresaRET[];
  possiveis_duplicatas_valor?: PossivelDuplicataValor[];
  data_atualizacao: string;
}
