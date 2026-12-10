/** PR digitado à mão (POST /pr/manual): regras puras da célula "PR (R$/m³)" do SR. Quem soma, arredonda e grava
 * é o back; aqui só se lê o que o analista digitou, se escolhe a chave do trimestre da tarifa e se escreve o texto. */
import { brl } from "./format";
import { faixaDosMeses } from "./rotulos";
import { deslocaPeriodo, lerPeriodo, MESES_ABREV } from "./periodos";
import type { SROrigemPR } from "../types";

/** Mínimo de letras do motivo (a mesma regra do back). */
export const MOTIVO_MINIMO = 5;
export const motivoDoPRValido = (motivo: string) => motivo.trim().length >= MOTIVO_MINIMO;

/** Acima disso o PR é quase certamente erro de digitação (a mesma trava do back). */
export const LIMITE_PR = 5;

/** O que o analista digitou ("-0,0321", "−0,0321", "0.0321") → número com 4 casas; null se não dá para ler. */
export function lerPRDigitado(texto: string): number | null {
  const limpo = texto.trim().replace(/\s/g, "").replace(/[−–]/g, "-").replace(/\./g, (_m, _i, s: string) => (s.includes(",") ? "" : "."))
    .replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(limpo)) return null;
  const n = Math.round(Number(limpo) * 1e4) / 1e4;
  return Number.isFinite(n) ? n : null;
}

/** Por que o valor digitado não serve (null = serve). Texto simples, para mostrar embaixo do campo. */
export function problemaDoPRDigitado(texto: string): string | null {
  if (!texto.trim()) return null; // campo vazio: ainda não digitou
  const n = lerPRDigitado(texto);
  if (n === null) return "Digite o PR como número, por exemplo -0,0321.";
  if (n === 0) return "O PR não pode ser zero. Para voltar ao estimado, use “Usar o estimado”.";
  if (Math.abs(n) > LIMITE_PR) return "Esse PR parece errado: ele costuma ser de centavos por m³. Confira o valor.";
  return null;
}

/** "Nov - Jan/2027" etc.: a chave do trimestre da TARIFA que contém o mês, com o ano do ÚLTIMO mês (como o PR grava). */
export function chaveDoPRDoMes(mes: string): string | null {
  const p = lerPeriodo(mes);
  if (!p) return null;
  const inicio = [10, 7, 4, 1].find((i) => i <= p.mes) ?? 10;       // Nov, Ago, Mai, Fev (do fim para o começo)
  const anoInicio = [10, 7, 4, 1].some((i) => i <= p.mes) ? p.ano : p.ano - 1;
  const ultimo = (inicio + 2) % 12;
  const anoFim = ultimo < inicio ? anoInicio + 1 : anoInicio;
  return `${MESES_ABREV[inicio]} - ${MESES_ABREV[ultimo]}/${anoFim}`;
}

/** "PR manual · −0,0321 · motivo · 25/11 14:02" (a linha que fica na célula depois de gravado). */
export function textoDoPRManual(l: { pr: number; pr_motivo?: string; pr_usuario?: string; pr_data?: string }): string {
  const data = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}:\d{2})/.exec(l.pr_data ?? "");
  return ["PR manual", brl(l.pr, 4), l.pr_motivo || null, data ? `${data[3]}/${data[2]} ${data[4]}` : null, l.pr_usuario || null]
    .filter(Boolean).join(" · ");
}

/** Meses do trimestre aberto que usam a mesma chave de PR (um PR vale para os 3 meses da tarifa). */
export const mesesDaChave = (meses: string[], chave: string) => meses.filter((m) => chaveDoPRDoMes(m) === chave);

/** O mês é o 1º da tabela com a sua chave de PR? Só ele leva o campo "Informar PR" (Mai e Jun dividem um PR). */
export const primeiroMesDaChave = (meses: string[], mes: string) => {
  const chave = chaveDoPRDoMes(mes);
  return chave !== null && mesesDaChave(meses, chave)[0] === mes;
};

/** Os 3 meses em que o PR da chave vale (a chave leva o ano do último mês): "Nov - Jan/2027" → Nov/2026 … Jan/2027. */
export function mesesDaTarifa(chave: string): string[] {
  const m = /^[A-Z][a-z]{2} - ([A-Z][a-z]{2})\/(\d{4})$/.exec(chave);
  return m ? [-2, -1, 0].map((n) => deslocaPeriodo(`${m[1]}/${m[2]}`, n)) : [];
}

/** O que o PR em vigor é, em duas ou três palavras. */
export function seloDoPR(origem: SROrigemPR): string {
  return { manual: "manual", salvo: "calculado e gravado", estimado: "estimado, não gravado", digitado: "digitado, não gravado", ausente: "sem PR" }[origem];
}

/** A frase que põe o PR em vigor ao lado do que o sistema calcula hoje (`apuracao` vem de POST /pr/apurar). */
export function comparacaoComCalculado(origem: SROrigemPR | undefined, pr: number, apuracao: { pr: number; pendencias: string[] }): string {
  if (apuracao.pendencias.length) return `O sistema ainda não consegue calcular este PR: ${apuracao.pendencias[0]}`;
  const calculado = `O sistema calcula hoje ${brl(apuracao.pr, 4)}`;
  if (origem !== "manual" && origem !== "salvo") return `${calculado} (ainda não gravado).`;
  const diferenca = Math.round((pr - apuracao.pr) * 1e4) / 1e4;
  if (diferenca === 0) return `${calculado}, igual ao em vigor.`;
  return `${calculado}; o em vigor difere em ${brl(diferenca, 4)}.`;
}

/** O que acontece ao apagar o PR digitado (o DELETE /pr/manual apaga; não restaura o calculado de antes). */
export const AVISO_VOLTAR =
  "O PR digitado é apagado. O PR calculado que existia antes não volta sozinho: o trimestre fica sem PR gravado até você aprovar o calculado no Painel do Ciclo. O PV gravado não muda até lá.";

/** Os PRs que um SR usa: um por trimestre da tarifa, com os meses do SR que o usam e a linha do 1º deles. */
export function chavesDePRDoSR<L extends { mes: string }>(linhas: L[]): { chave: string; meses: string[]; linha: L }[] {
  const meses = linhas.map((l) => l.mes);
  return linhas.filter((l) => primeiroMesDaChave(meses, l.mes))
    .map((linha) => { const chave = chaveDoPRDoMes(linha.mes)!; return { chave, meses: mesesDaChave(meses, chave), linha }; });
}

/** Chaves que impedem gravar o SR por falta de PR (só estimativa ou nenhum). */
export function chavesSemPR(linhas: { mes: string; pr_origem: SROrigemPR }[]): string[] {
  return chavesDePRDoSR(linhas).filter(({ linha }) => linha.pr_origem === "estimado" || linha.pr_origem === "ausente").map((c) => c.chave);
}

export const BOTAO_DIGITAR_PR = "Digitar PR manualmente";

/** Id do campo de digitar de cada chave, para os botões de fora levarem até ele. */
export const idDoCampoPR = (chave: string) => `pr-manual-${chave.replace(/\W+/g, "-")}`;

/** Mês que não é o 1º da sua chave: diz de onde vem o PR dele ("usa o PR informado em Nov (Nov/2025 a Jan/2026)"). */
export function textoDoMesQueDivide(meses: string[], mes: string, origem: SROrigemPR | undefined): string | null {
  const chave = chaveDoPRDoMes(mes);
  if (!chave || primeiroMesDaChave(meses, mes)) return null;
  const primeiro = mesesDaChave(meses, chave)[0].split("/")[0];
  const qual = origem === "manual" ? "o PR informado em" : origem === "digitado" ? "o PR digitado em" : "o mesmo PR de";
  return `usa ${qual} ${primeiro} (${faixaDosMeses(mesesDaTarifa(chave))})`;
}

/** Um aviso por PR a informar (e não um por mês): os meses sem PR salvo, juntados pela chave da tarifa. */
export function avisosDePR(linhas: { mes: string; pr_origem: SROrigemPR | undefined }[]): { chave: string; texto: string }[] {
  const meses = linhas.map((l) => l.mes);
  const faltam = linhas.filter((l) => l.pr_origem === "estimado" || l.pr_origem === "ausente");
  const chaves = [...new Set(faltam.map((l) => chaveDoPRDoMes(l.mes)).filter((c): c is string => c !== null))];
  return chaves.map((chave) => {
    const usam = mesesDaChave(meses, chave);
    const estimado = faltam.some((l) => usam.includes(l.mes) && l.pr_origem === "estimado");
    return {
      chave,
      texto: `PR de ${faixaDosMeses(mesesDaTarifa(chave))}, usado em ${usam.join(" e ")}: `
        + `${estimado ? "só há uma estimativa (não há PR salvo)" : "não há PR salvo"}. Digite o PR manualmente ou rode a tela PR.`,
    };
  });
}

/** Os bloqueios do back sem os de PR (um por mês), que a tela troca pelos avisos juntados por chave. */
export function bloqueiosForaDoPR(bloqueios: string[], linhas: { alertas: { codigo: string; mensagem: string }[] }[]): string[] {
  const dePR = new Set(linhas.flatMap((l) => l.alertas.filter((a) => a.codigo === "pr_estimado" || a.codigo === "pr_ausente").map((a) => a.mensagem)));
  return bloqueios.filter((b) => !dePR.has(b));
}
