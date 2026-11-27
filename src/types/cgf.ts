// ─── CGF ─────────────────────────────────────────────────────────────────────
export interface CGFVolumes {
  volume_faturado: number;        // já sem consumo próprio
  volume_canceladas: number;      // informativo: não entra no volume final
  volume_devolucoes: number;
  volume_consumo_proprio: number; // informativo: já retirado do faturado
  volume_final: number;           // faturado − devoluções
}

export interface CGFCalcularRsResponse {
  erros?: string[];           // frases de erro do back (etapa, mês, valores); vazio = tudo certo
  periodo: string;
  pmpv: number;               // 0 quando não há PMPV
  pmpv_origem: "manual" | "banco" | "ausente";
  volume_final: number;
  cgf_rs: number | null;      // null sem PMPV
}

/** Problema num arquivo enviado (CGF, Auditoria). Ver docs/specs/SPEC_ERROS.md §3. */
export interface ProblemaArquivo {
  arquivo: string;                       // nome ou caminho relativo; "" quando é do envio como um todo
  empresa?: string | null;               // Auditoria
  gravidade: "erro" | "aviso" | "info";
  codigo: string;                        // estável: ex. "tipo_nao_reconhecido", "coluna_ausente"
  mensagem: string;
  tecnico?: string | null;               // ex.: "colunas encontradas: Data, Produto"
}

export interface CGFProcessarResponse extends CGFVolumes {
  periodo_detectado: string;
  arquivos_ignorados: string[];
  problemas: ProblemaArquivo[];
  logs: string[];
}

export interface CGFHistoricoLinha extends CGFVolumes {
  periodo: string;
  cgf_rs: number;
  data_atualizacao: string;
  periodo_valido: boolean;
}

/** Colunas das planilhas de NF (mesmos padrões da tela desktop). */
export interface CGFColunas {
  col_fat_volume: string;
  col_fat_consumo: string;
  val_fat_consumo: string;
  col_canc_volume: string;
  col_dev_volume: string;
}
