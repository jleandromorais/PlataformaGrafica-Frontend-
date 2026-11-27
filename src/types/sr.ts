// ─── SR ──────────────────────────────────────────────────────────────────────
// SR = (VP − VF) × PR × (1 + SELIC%) + SR anterior, calculado mês a mês
// dentro de um trimestre. Não usa CGR/CGF/RPV.
export interface SRSessaoPMPV {
  id: number;
  nome: string;
  data_criacao: string | null;
  vp: number;
  vf: number;
}

/** "manual" = PR digitado à mão e gravado com motivo; "digitado" = digitado na tela, ainda NÃO gravado (só prévia). */
export type SROrigemPR = "salvo" | "manual" | "estimado" | "digitado" | "ausente";

export interface SRLinhaEntrada {
  mes: string; // label "Jan/2026"
  vp: number;
  vf: number;
  pr: number;
  selic_mensal: number;
  sr_anterior: number;
}

export interface SRLinhaCalculada extends SRLinhaEntrada {
  diferenca: number;
  sr_parcela: number;
  sr_selic: number;
  total: number;
}

export interface SRTrimestreCalculo {
  linhas: SRLinhaCalculada[];
  total: number;
}

/** SELIC acumulada de cada mês até o fim do trimestre civil, do Banco Central. */
export interface SRSelic {
  disponivel: boolean; // false: o trimestre ainda não fechou
  valores: Record<string, number>; // {"Jan/2026": 3.411174, ...}
  fecha_em: string; // aaaa-mm-dd
  fonte: string;
}

// ─── SR NO PAINEL DO CICLO (proposta: POST /sr/trimestre/proposta) ──────────
/** Aviso de um mês da proposta. Códigos: sem_vp, pr_ausente, pr_estimado, vf_ausente,
 * selic_indisponivel, selic_zero_gravada, difere_gravado. */
export interface SRPropostaAlerta {
  codigo: string;
  mensagem: string;
}

/** O que está gravado hoje para o mês (null na linha quando ainda não há SR gravado). */
export interface SRPropostaGravado {
  vp: number; vf: number; pr: number; selic_mensal: number; sr_selic: number; sr_anterior: number;
}

export interface SRPropostaLinha {
  mes: string;                               // "Jan/2026"
  vp: number; vf: number; pr: number;
  pr_origem: SROrigemPR;
  /** PR manual: por quê, quem e quando (vazio nos outros). Back antigo não manda. */
  pr_motivo?: string;
  pr_usuario?: string;
  pr_data?: string;
  pr_chave: string;                          // trimestre do PR usado, ex.: "Ago - Out/2025"
  selic_mensal: number; sr_anterior: number;
  diferenca: number; sr_parcela: number; sr_selic: number; total: number;
  gravado: SRPropostaGravado | null;
  alertas: SRPropostaAlerta[];
}

export interface SRProposta {
  labels_meses: string[];
  linhas: SRPropostaLinha[];
  total: number;
  total_gravado: number | null;
  diferenca_total: number | null;
  selic: { disponivel: boolean; fecha_em: string; fonte: string; mensagem: string };
  bloqueios: string[];                       // o que impede de gravar (lista vazia: pode gravar)
  pode_gravar: boolean;
}

// ─── SR: HISTÓRICO E PROVA REAL (GET /sr/historico, GET /sr/prova-real) ─────
/** Um trimestre com SR gravado. `trimestre` é a chave, ex.: "Jan/2026_Mar/2026". */
export interface SRHistoricoTrimestre {
  trimestre: string;
  labels_meses: string[];
  total: number;
  qtd_meses: number;
  data_atualizacao: string;
}

/** O que as fontes (PMPV, CGF, módulo PR, Banco Central) dão hoje para um mês, e o que difere do gravado. */
export interface ProvaRealFontesSR {
  vp: number; vf: number; pr: number;
  selic_mensal: number | null;   // null: o Banco Central não deu a SELIC (fora do ar ou trimestre aberto)
  diferem: string[];   // nomes dos campos que diferem: "vp", "vf", "pr", "selic_mensal"
}

export interface ProvaRealLinhaSR {
  mes: string;
  vp: number; vf: number; pr: number; selic_mensal: number; sr_anterior: number;
  diferenca: number; sr_parcela: number;
  sr_selic_recalculado: number;
  sr_selic_gravado: number;
  conta_confere: boolean;
  fontes: ProvaRealFontesSR | null;   // null: fontes indisponíveis
}

export interface ProvaRealSR {
  trimestre: string;
  labels_meses: string[];
  gravado: boolean;
  linhas: ProvaRealLinhaSR[];
  total_gravado: number;
  total_recalculado: number;
  conta_confere: boolean;
  fontes_disponiveis: boolean;
  alertas: { codigo: string; mensagem: string }[];
  data_atualizacao: string;
}
