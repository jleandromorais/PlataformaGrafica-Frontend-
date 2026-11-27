// ─── CASCATA SR → PR → PV (prévia e aprovação) ──────────────────────────────
/** Um trimestre da cascata: o que está gravado (antes) × o que o servidor calculou (novo). */
export interface CascataTrimestre {
  periodo: string;                 // mês-guia do trimestre: é o que vai em /cascata/aplicar
  trimestre_sr: string | null;     // "Jul/2026_Set/2026"; null quando a cascata não parte do SR
  sr_antes: number | null;         // null = nunca gravado
  sr_novo: number | null;          // null = não calculado ou com pendência
  meses_pr: string[];
  chave_pr: string;                // "Nov - Jan/2027"
  pr_antes: number | null;
  pr_novo: number | null;
  chave_pv: string;                // "Nov - Jan/2026"
  pv_antes: number | null;
  pv_novo: number | null;
  desatualizado: boolean;          // algum valor novo difere do gravado
  pendencias: string[];            // o que falta; com pendência não dá para aprovar
  avisos?: string[];               // back novo: informativo, não bloqueia (ex.: PR manual mantido)
}

/** De onde a cascata parte: "sr" recalcula SR, PR e PV; "pr" só PR e PV; "pv" só o PV. */
export type CascataAPartirDe = "sr" | "pr" | "pv";

/** A prévia (GET /cascata/previa, /cascata/pendente) e o resultado de POST /cascata/aplicar. */
export interface Cascata {
  periodos: string[];
  a_partir_de: CascataAPartirDe;
  desatualizado: boolean;
  trimestres: CascataTrimestre[];
  pendencias: string[];
  avisos?: string[];               // back novo: todos os avisos dos trimestres (ex.: PR manual mantido)
  ate?: CascataAPartirDe | null;   // back novo: até onde a cascata vai (com "sr", pr_novo e pv_novo vêm null)
}

/** GET /ciclo/situacao (back novo; o antigo dá 404). Tudo opcional: só o que o Painel usa. */
export interface SituacaoCiclo {
  trimestre?: string;
  selic?: { fechada: boolean; estado: string; fecha_em?: string | null; libera_em?: string | null; motivo?: string | null };
  pmpv_novo?: { existe: boolean; meses?: string[]; meses_sem_vp?: string[] };
  passos?: { chave: string; titulo?: string; estado: string; motivo?: string | null; rota?: string | null }[];
  proximo_passo?: string | { chave?: string } | null;
  /** Os 9 passos do Painel (back novo; aditivo). Ausente ou vazio no back antigo: o Painel calcula sozinho. */
  etapas?: EtapaDaSituacao[];
}

/** GET /tarifa/media?trimestre= (só leitura: o back calcula, o front nunca soma nada). */
export interface TarifaMedia {
  trimestre: string;
  chave_pv: string;                  // "Nov - Jan/2026"
  pv_gravado: number | null;
  margens: { ano: number; mb: number | null; origem: "salva" | "padrao" | "ausente" }[];
  tarifas: { ano: number; mb: number | null; tarifa_media: number | null }[];
  cruza_ano: boolean;
  aviso: string | null;
  motivo: string | null;
}

/** Um dos 9 passos do Painel, como o back o vê (GET /ciclo/situacao, campo `etapas`). */
export interface EtapaDaSituacao {
  numero: number;                              // 1 a 9, a mesma numeração de utils/etapasDoCiclo.ts
  chave: string;                               // pmpv | auditoria | cgf | ret | rp | scg | sr | pr | pv
  estado: "pronto" | "atencao" | "falta" | "bloqueado";
  motivo: string;
  rota: string;
  meses_que_faltam?: string[];                 // só nos passos 1 a 6
  trimestres_do_ciclo?: { rotulo: string; meses_cobertos: string[]; pronto: boolean }[]; // só no passo 1
}

/** Resposta de um Salvar: o back novo traz `cascata`; o antigo não (por isso é opcional). */
export type ComCascata<T> = T & { cascata?: Cascata | null };
