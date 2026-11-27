import type { PossivelDuplicataValor } from "./auditoria";

// ─── CONCILIAÇÃO (RP) ────────────────────────────────────────────────────────
export interface ConciliaItem {
  arquivo: string;
  caminho: string;
  categoria: "Receita" | "Despesa" | string;
  valor: number;     // negativo nas notas "cancelado"
  status: string;    // "OK" | "REVISAR" | "ERRO"
  metodo: string;
}

export interface ConciliaResultado {
  itens: ConciliaItem[];
  totais: { total_receitas: number; total_despesas: number; rp: number; qtd_revisar: number };
  logs: string[];
  ocr_disponivel: boolean;   // false: PDF de imagem não é lido neste computador
}

export interface ConciliaHistoricoLinha {
  periodo: string;
  qtd_itens: number;
  total_receitas: number;
  total_despesas: number;
  rp_dos_itens: number;
  rp_gravado: number;
  data_atualizacao: string;
  periodo_valido: boolean;
}

// ─── RP: PROVA REAL (GET /conciliacao/prova-real) ───────────────────────────
/** Uma nota de penalidade na prova real do RP. `liquido` já tem o desconto do PIS/COFINS. */
export interface ProvaRealItemRP {
  id?: number | null;                            // id gravado da nota (para tirá-la do cálculo)
  arquivo: string;
  nome: string;                                  // nome curto da nota
  lado: "receita" | "despesa" | "ja_no_ret";     // "ja_no_ret": já contada no RET, vale 0 no RP
  tipo: "PFP" | "TOP" | "OUTRA";
  numero: string;
  valor: number;
  liquido: number;
  status: string;
  repetida: boolean;                             // o mesmo número aparece mais de uma vez no mês
  possivel_duplicata?: boolean;                  // está num grupo de notas com o mesmo valor
}

/** Uma nota que aparece mais de uma vez no mês (provável versão original + atualizada). */
export interface ProvaRealDuplicadaRP {
  tipo: string;
  numero: string;
  qtd: number;
  valor_total: number;
  liquido_total: number;
  arquivos: string[];
}

/** A conta do RP gravado de um mês, refeita com as notas gravadas: (despesas − receitas) × (1 − PIS/COFINS). */
export interface ProvaRealRP {
  erros?: string[];           // frases de erro do back (etapa, mês, valores); vazio = tudo certo
  periodo: string;
  tem_itens: boolean;            // false: mês gravado só com o total, sem as notas
  qtd_itens: number;
  taxa: number;                  // 0.0925
  receitas: { qtd: number; bruto: number; liquido: number };
  despesas: { qtd: number; bruto: number; liquido: number };
  ja_no_ret: { qtd: number; bruto: number };
  rp_calculado: number | null;
  rp_gravado: number | null;
  diferenca: number | null;
  confere: boolean;
  itens: ProvaRealItemRP[];      // do maior valor ao menor
  possiveis_duplicadas: ProvaRealDuplicadaRP[];
  possiveis_duplicatas_valor?: PossivelDuplicataValor[];
  data_atualizacao: string;
}
