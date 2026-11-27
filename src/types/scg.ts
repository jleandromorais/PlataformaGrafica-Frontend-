// ─── SCG ─────────────────────────────────────────────────────────────────────
export interface SCGValores {
  cgr: number;
  cgf: number;
  rpv: number;
  ret: number;
  rp: number;
  scg: number;
}

export interface SCGPeriodo extends SCGValores {
  periodo: string;
}

/** PR e PV do trimestre regravados pelo backend ao salvar o SCG ou o SR. */
/** SR do trimestre civil recalculado sozinho (LEGADO: o back novo manda `atualizado` sempre false). */
export interface SRAutomatico {
  trimestre: string;        // "Jul/2026_Set/2026"
  atualizado: boolean;
  sr_antes: number | null;
  sr: number | null;
  pendencias: string[];
}

export interface PRAutomatico {
  sr_automatico?: SRAutomatico | null;  // null = o SR não foi recalculado nesta chamada
  meses_pr: string[];
  atualizado: boolean;      // false = nada gravado; ver `pendencias`
  pr_antes: number | null;
  pr: number | null;
  pv_antes: number | null;
  pv: number | null;
  pendencias: string[];
}

/** PV de um trimestre do ciclo regravado pelo backend ao salvar o PMPV ou o PR. */
export interface PVAutomatico {
  trimestre: string;        // "Nov - Jan/2026" (ano do 1º mês); "" se deu erro inesperado
  atualizado: boolean;      // false = nada gravado; ver `pendencias`
  pv_antes: number | null;
  pv: number | null;
  pendencias: string[];
}

/** Os dois lados que podem divergir num mês: recalculado dos itens dos
 * módulos × gravado na consolidação (o que o Excel Final usa). */
export interface SCGComparacao {
  periodo: string;
  modulos: SCGValores;
  gravado: SCGValores | null;
}

export interface SCGHistoricoLinha extends SCGPeriodo {
  diverge: boolean;
}

// ─── SCG: PROVA REAL (GET /scg/prova-real) ──────────────────────────────────
/** A conta do SCG gravado de um mês (CGR − CGF = RPV; RPV + RET + RP = SCG) e de onde vêm os 4 valores. */
export interface ProvaRealSCG {
  periodo: string;
  gravado: boolean;
  cgr: number; cgf: number; rpv: number; ret: number; rp: number;
  rpv_calculado: number;
  scg_calculado: number;
  scg_gravado: number | null;
  diferenca: number | null;
  confere: boolean;
  origens: {
    cgr: { tem_itens: boolean; valor_das_notas: number | null; confere: boolean };
    cgf: { tem_resumo: boolean; valor_calculado: number | null; confere: boolean };
    ret: { tem_itens: boolean; valor_calculado: number | null; confere: boolean };
    rp: { tem_itens: boolean; valor_calculado: number | null; confere: boolean };
  };
  data_atualizacao: string;
}
