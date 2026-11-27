// ─── DASHBOARD ───────────────────────────────────────────────────────────────
// Modelo real: CGR/RET/CGF/RP/RPV/SCG mensais + PMPV (ver dashboard_resumo.py).
// Não confundir com PR/SR — esses módulos têm páginas próprias.
export interface KpiMensal {
  periodo: string;
  cgr: number;
  ret: number;
  cgf: number;
  rp: number;
  rpv: number;
  scg: number;
  variacao_scg_pct: number | null;
  completo: boolean;      // tem CGR e CGF
  pendencias: string[];   // o que falta lançar no mês
}

export interface SeriePonto {
  periodo: string;
  valor: number;
}

export interface DashboardResponse {
  ano_filtro: string | null;
  ultimo_mes: KpiMensal | null;
  historico: KpiMensal[];
  serie_pmpv: SeriePonto[];
  serie_scg: SeriePonto[];
}

// ─── Dashboard: painéis extras ───────────────────────────────────────────────
export interface DashEmpresa {
  empresa: string;
  notas: number;
  nfe: number;
  cte: number;
  valor_total: number;
  icms: number;
  pis_cofins: number;
  cgr_liquido: number;
}
export interface DashEmpresasResponse {
  ano_filtro: string | null;
  empresas: DashEmpresa[];
  total_cgr_liquido: number;
  /** As mesmas contas mês a mês, em ordem cronológica (back antigo não manda). */
  meses?: { periodo: string; empresas: DashEmpresa[] }[];
}
export interface DashRetMes {
  periodo: string;
  total: number;
  por_tipo: Record<string, number>;
}
export interface DashRetResponse {
  ano_filtro: string | null;
  tipos: string[];
  meses: DashRetMes[];
  total: number;
}
export interface DashVolumeMes {
  periodo: string;
  volume_faturado: number;
  volume_devolucoes: number;
  volume_canceladas: number;
  volume_consumo_proprio: number;
  volume_final: number;
}
export interface DashVolumesResponse {
  ano_filtro: string | null;
  meses: DashVolumeMes[];
  totais: DashVolumeMes;
}

// ─── CONFERÊNCIA DO MÊS (GET /dashboard/conferencia) ────────────────────────
export type EtapaDaConferencia = "CGR" | "CGF" | "RET" | "RP";

export interface ConferenciaEtapa {
  etapa: EtapaDaConferencia;
  total: number | null;            // null = o mês não tem esse valor gravado
  total_anterior: number | null;
  variacao_pct: number | null;     // null = sem como comparar (falta um dos totais ou o anterior é zero)
  fora_do_normal: boolean;         // variação acima de `limite_pct`
  empresas_faltando: string[];     // só CGR e RET: mandaram no mês anterior e não neste
}

export interface ConferenciaDoMes {
  periodo: string;
  periodo_anterior: string;
  limite_pct: number;              // 20
  etapas: ConferenciaEtapa[];      // CGR, CGF, RET, RP, nessa ordem
}
