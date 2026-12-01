/** Texto do rótulo da faixa de KPIs (estilo editorial). Fica fora do componente para ter teste.
 * Enquanto carrega (período ainda nulo), mostra só "Último mês completo", sem o mês. */
export function rotuloDaFaixa(periodo: string | null | undefined): string {
  return periodo ? `Último mês completo · ${periodo}` : "Último mês completo";
}
