/** Tamanho do arquivo para mostrar ao lado do botão: "138 KB", "1,2 MB". */
export function formatarTamanho(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || bytes < 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`;
}

/** O que fazer depois de baixar: o .pbix abre direto; o .zip traz um projeto .pbip (pasta). */
export function comoAbrir(nomeArquivo: string): string {
  return nomeArquivo.toLowerCase().endsWith(".zip")
    ? "Extraia o .zip e abra o arquivo .pbip no Power BI Desktop."
    : "Abra o arquivo .pbix no Power BI Desktop.";
}
