// ─── PMPV ────────────────────────────────────────────────────────────────────
/** Linha de uma empresa no PMPV. `volume` é o QDC em m³/dia (como no
 * desktop); o volume do mês é QDC × dias, calculado pelo backend. */
export interface EmpresaLinha {
  empresa: string;
  molecula: number;
  transporte: number;
  logistica: number;
  volume: number;
}

/** Entrada do cálculo — mesmo formato que tela_pmpv.py envia a RegrasPMPV. */
export interface PMPVLinhaCalculo extends EmpresaLinha {
  campos_vazios: string[];
}

export interface PMPVCalculoRequest {
  dados_extraidos: Record<string, PMPVLinhaCalculo[]>; // "Mês 1" | "Mês 2" | "Mês 3"
  valor_cg: number;
  dias_config: Record<string, number>;
  lista_meses: string[];
  idx_start: number;
  /** Margem regulatória do ano (R$/m³). Quando vem, o back devolve também a tarifa média. */
  margem_regulatoria?: number | null;
}

/** Margem regulatória de um ano: a salva pelo analista vale mais que o padrão do sistema. */
export interface PMPVMargem {
  ano: number;
  margem: number | null;
  origem: "salva" | "padrao" | "ausente";
}

export interface PMPVResultado {
  pmpv: number;
  preco_final: number;
  conta_grafica: number;
  volume_total: number;
  custo_total: number;
  vp_mensal: number;
  vp_por_mes: Record<string, number>; // chave = nome do mês ("Fevereiro")
  vf_total: number;
  avisos: string[];
  /** Só vêm quando o cálculo foi pedido com margem. Não vão para a sessão salva. */
  margem_regulatoria?: number;
  tarifa_media?: number;      // = preco_final (PV) + margem, calculada no back
}

export interface PMPVSalvarRequest {
  nome: string;
  dados_por_mes: Record<string, EmpresaLinha[]>; // chave = nome do mês
  resultado: PMPVResultado;
  periodos: string[];
}

export interface PMPVImportarResponse {
  meses: Record<string, EmpresaLinha[]>; // chave = período ("Fev/2026")
  erros: string[];
  meses_encontrados?: string[]; // meses que a planilha tem, ex.: ["Nov/2025", "Dez/2025", "Jan/2026"]
}

export interface PMPVHistoricoLinha {
  id: number;
  nome: string;
  data_criacao: string | null; // "21/10/2026 14:30"
  pmpv: number;
  conta_grafica: number;
  preco_final: number;
  vp: number;
}

/** GET /pmpv/sessao-do-trimestre: o que já foi salvo para os 3 meses (a tela preenche a tabela com isto). */
export interface PMPVSessaoDoTrimestre {
  encontrada: boolean;
  sessao_id: number | null;
  nome: string | null;
  data_criacao: string | null; // "21/10/2026 14:30"
  pmpv: number | null;
  conta_grafica: number | null;
  preco_final: number | null;
  meses: Record<string, EmpresaLinha[]>; // "Mai/2026" → empresas; `volume` = QDC (m³/dia)
}
