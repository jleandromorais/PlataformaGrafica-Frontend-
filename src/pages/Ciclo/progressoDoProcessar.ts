/** Barra de progresso do Processar: quantas etapas-mês da rodada já terminaram (deu certo,
 * deu erro ou ficou bloqueada: as três contam como "passou por ela"). */

export interface Progresso {
  feitas: number;
  total: number;
}

/** Percentual inteiro de 0 a 100. Rodada vazia é 0 (não há o que andar). */
export function percentualDoProgresso({ feitas, total }: Progresso): number {
  if (!Number.isFinite(total) || total <= 0 || !Number.isFinite(feitas)) return 0;
  return Math.round((Math.min(Math.max(feitas, 0), total) / total) * 100);
}

/** O que a barra diz em cima dela, ex.: "Processando: 3 de 8 etapas-mês". */
export function textoDoProgresso(acao: "Processando" | "Gravando", { feitas, total }: Progresso): string {
  return `${acao}: ${Math.min(feitas, total)} de ${total} ${total === 1 ? "etapa-mês" : "etapas-mês"}`;
}
