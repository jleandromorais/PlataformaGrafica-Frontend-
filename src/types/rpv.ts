// ─── RPV ─────────────────────────────────────────────────────────────────────
export interface RPVValores {
  cgr: number;
  cgf: number;
  rpv: number;
}

export interface RPVHistoricoLinha extends RPVValores {
  periodo: string;
  data_atualizacao: string;
}
