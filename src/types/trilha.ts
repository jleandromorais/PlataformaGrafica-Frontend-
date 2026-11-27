// ─── TRILHA DE ALTERAÇÕES (GET /trilha) ─────────────────────────────────────
export interface AlteracaoDaTrilha {
  id: number;
  tabela: string;                  // "sr_resultados", "pr_resultados"...
  periodo: string;
  campo: string;
  valor_antigo: number | null;     // null = ainda não havia valor
  valor_novo: number | null;       // null = o valor foi apagado
  origem: string;                  // "salvar", "cascata" (aprovação) ou "apagar"
  data_hora: string;               // "AAAA-MM-DD HH:MM:SS"
}
