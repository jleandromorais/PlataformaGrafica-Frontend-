/** Regras puras da tela do PMPV: tipos das linhas em edição, períodos do trimestre e leitura dos
 * números digitados. Não calcula o PMPV: isso é do backend. */
import type { EmpresaLinha, PMPVLinhaCalculo, PMPVResultado, PMPVSessaoDoTrimestre, ProvaRealPMPV } from "../../types";
import { num } from "../../utils/format";
import { MESES_ABREV } from "../../utils/periodos";

// ─── Regras de período (espelham tela_pmpv.py) ──────────────────────────────

export const MESES_NOME = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
export const EMPRESAS_PADRAO = ["PETROBRAS", "GALP", "PETRORECONCAVO", "BRAVA", "ENEVA", "ORIZON"];
export const ABAS = ["Mês 1", "Mês 2", "Mês 3"] as const;
export type Aba = (typeof ABAS)[number];


export interface Trimestre { label: string; meses: string[] }

/** Linha em edição: campos numéricos como texto para aceitar vírgula e campo vazio. */
export interface LinhaEdit {
  id: number;
  empresa: string;
  molecula: string;
  transporte: string;
  logistica: string;
  qdc: string;
}

/** O que a tela lembra ao trocar de página. Não guarda o arquivo (File), só o que ele gerou. */
export interface Rascunho {
  trimestre: string;
  ano: number;
  linhas: Record<Aba, LinhaEdit[]>;
  aba: Aba;
  margemTexto: string;
  resultado: PMPVResultado | null;
  prAoGuardar: number | null; // PR em que o resultado foi calculado
  sujo?: boolean;             // true: as linhas foram editadas e ainda não salvas (só então vencem o banco)
}
export const CHAVE_RASCUNHO = "pmpv:rascunho";

/** De onde vieram as linhas que a tabela mostra agora. */
export type OrigemDados =
  | { tipo: "carregando" }
  | { tipo: "salva"; sessao: PMPVSessaoDoTrimestre }
  | { tipo: "vazia" }
  | { tipo: "rascunho" }
  | { tipo: "erro"; mensagem: string };

/** Linhas gravadas no banco → linhas da tabela (o `volume` gravado é o QDC digitado). */
export const linhasDaSessao = (sessao: PMPVSessaoDoTrimestre, periodos: string[]): Record<Aba, LinhaEdit[]> =>
  Object.fromEntries(ABAS.map((a, i) => [a, (sessao.meses[periodos[i]] ?? []).map((l) => ({
    id: novoId(), empresa: l.empresa, molecula: paraTexto(l.molecula),
    transporte: paraTexto(l.transporte), logistica: paraTexto(l.logistica), qdc: paraTexto(l.volume),
  }))])) as Record<Aba, LinhaEdit[]>;

// Contador de ids das linhas. Cresce a cada linha criada; ao restaurar um rascunho é
// preciso empurrá-lo para cima do maior id guardado (reservarIdsAte).
let proximoId = 1;
export const novoId = () => proximoId++;
export function reservarIdsAte(maiorId: number) {
  proximoId = Math.max(proximoId, maiorId + 1);
}
export const linhaVazia = (empresa = ""): LinhaEdit =>
  ({ id: novoId(), empresa, molecula: "", transporte: "", logistica: "", qdc: "" });
export const linhasPadrao = () => EMPRESAS_PADRAO.map((e) => linhaVazia(e));

/** Ex.: ["Nov","Dez","Jan"], 2025 → ["Nov/2025","Dez/2025","Jan/2026"] (virada de ano). */
export function periodosDe(meses: string[], ano: number): string[] {
  let anoAtual = ano;
  return meses.map((m, i) => {
    if (i > 0 && MESES_ABREV.indexOf(m) < MESES_ABREV.indexOf(meses[i - 1])) anoAtual += 1;
    return `${m}/${anoAtual}`;
  });
}

export function diasDoMes(periodo: string): number {
  const [abrev, ano] = periodo.split("/");
  return new Date(Number(ano), MESES_ABREV.indexOf(abrev) + 1, 0).getDate();
}

/** Igual ao `_val` do desktop: vírgula vira ponto; vazio/inválido = 0. */
export function paraNumero(txt: string): number {
  const v = parseFloat(txt.trim().replace(",", "."));
  return Number.isFinite(v) ? v : 0;
}

/** Igual ao `_limpar_str_volume` do desktop: aceita "1.234.567" ou "1234567,5". */
export function paraVolume(txt: string): number {
  let limpo = txt.replace(/,/g, ".").replace(/[^\d.]/g, "");
  const partes = limpo.split(".");
  if (partes.length > 2) {
    const ultimo = partes[partes.length - 1];
    limpo = ultimo.length === 3 ? partes.join("") : partes.slice(0, -1).join("") + "." + ultimo;
  }
  const v = parseFloat(limpo);
  return Number.isFinite(v) ? v : 0;
}

export const paraTexto = (v: number) => (v ? String(v).replace(".", ",") : "");

/** Trimestres que a planilha cobre inteiros, ex.: "Nov - Jan, ano 2025" (ano = do 1º mês).
 *  Independe da ordem/duplicatas das colunas; `atual` (o que já foi tentado) fica de fora. */
export function trimestresDaPlanilha(trimestres: Trimestre[], encontrados: string[], atual: string): string[] {
  const tem = new Set(encontrados);
  const anos = new Set(encontrados.map((p) => Number(p.split("/")[1])).filter(Number.isFinite));
  const sugestoes = new Set<string>();
  anos.forEach((ano) => {
    trimestres.forEach((t) => {
      if (t.meses.length && periodosDe(t.meses, ano).every((m) => tem.has(m))) sugestoes.add(`${t.label}, ano ${ano}`);
    });
  });
  sugestoes.delete(atual);
  return [...sugestoes];
}

/** O aviso vem como texto com quebras de linha. Se a primeira linha termina em ":",
 * ela é o título e as outras são os itens; senão, cada linha é um item. */
export function partesDoAviso(texto: string): { titulo?: string; itens: string[] } {
  const linhas = texto.split("\n").map((l) => l.trim()).filter(Boolean);
  if (linhas.length > 1 && linhas[0].endsWith(":")) return { titulo: linhas[0], itens: linhas.slice(1) };
  return { itens: linhas };
}

export function trimestreDoMesAtual(trimestres: Trimestre[]): string {
  const atual = MESES_ABREV[new Date().getMonth()];
  return trimestres.find((t) => t.meses.includes(atual))?.label ?? trimestres[0]?.label ?? "";
}

// ─── O que vai para o backend ───────────────────────────────────────────────

/** Linhas da tela → corpo de POST /pmpv/calcular (dados por aba e dias de cada mês). */
export function dadosDoCalculo(linhas: Record<Aba, LinhaEdit[]>, dias: number[]) {
  const dados_extraidos: Record<string, PMPVLinhaCalculo[]> = {};
  const dias_config: Record<string, number> = {};
  ABAS.forEach((a, i) => {
    dias_config[a] = dias[i];
    dados_extraidos[a] = linhas[a].map((l) => ({
      empresa: l.empresa.trim(),
      molecula: paraNumero(l.molecula),
      transporte: paraNumero(l.transporte),
      logistica: paraNumero(l.logistica),
      volume: paraVolume(l.qdc),
      campos_vazios: [
        !l.molecula.trim() && "Molécula",
        !l.transporte.trim() && "Transporte",
        !l.logistica.trim() && "Logística",
      ].filter(Boolean) as string[],
    }));
  });
  return { dados_extraidos, dias_config };
}

/** Linhas da tela → `dados_por_mes` da sessão gravada, pelo nome do mês ("Fevereiro"); sem empresa fica de fora. */
export function dadosPorMesDaSessao(linhas: Record<Aba, LinhaEdit[]>, mesesTri: string[]) {
  const dados_por_mes: Record<string, EmpresaLinha[]> = {};
  ABAS.forEach((a, i) => {
    dados_por_mes[MESES_NOME[MESES_ABREV.indexOf(mesesTri[i])]] = linhas[a]
      .filter((l) => l.empresa.trim())
      .map((l) => ({
        empresa: l.empresa.trim(), molecula: paraNumero(l.molecula), transporte: paraNumero(l.transporte),
        logistica: paraNumero(l.logistica), volume: paraVolume(l.qdc),
      }));
  });
  return dados_por_mes;
}

/** A fórmula da prova real com os números da sessão; undefined se falta algum número. */
export function formulaAplicada(provaDaSessao: ProvaRealPMPV | null): string[] | undefined {
  return provaDaSessao && provaDaSessao.custo_total_calculado !== null && provaDaSessao.volume_total !== null && provaDaSessao.pmpv_calculado !== null ? [
    `PMPV = ${num(provaDaSessao.custo_total_calculado, 2)} ÷ ${num(provaDaSessao.volume_total, 2)} = ${num(provaDaSessao.pmpv_calculado, 4)}`,
    ...(provaDaSessao.conta_grafica !== null && provaDaSessao.preco_final_calculado !== null
      ? [`Preço final = ${num(provaDaSessao.pmpv_calculado, 4)} ${provaDaSessao.conta_grafica < 0 ? "−" : "+"} ${num(Math.abs(provaDaSessao.conta_grafica), 4)} = ${num(provaDaSessao.preco_final_calculado, 4)}`]
      : []),
    `VP = Σ volume = ${num(provaDaSessao.volume_total, 2)} m³`,
  ] : undefined;
}
