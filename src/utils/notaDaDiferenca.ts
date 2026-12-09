/** "Qual nota explica a diferença?" no RP: compara as notas que acabaram de ser lidas com as já gravadas do mês
 * e diz quais entram só de um lado (ou com valor diferente) e quanto cada uma pesa no RP. Só descreve: não grava
 * nem muda nada. RP = (Σ despesas − Σ receitas) × (1 − PIS/COFINS): despesa soma, receita subtrai. */
import type { ConciliaItem, ProvaRealItemRP } from "../types";

export type CausaDaDiferenca = {
  nome: string;
  /** só_lida: está nas notas lidas agora e não nas gravadas · so_gravada: o contrário · valor: nas duas, com valor diferente */
  tipo: "so_lida" | "so_gravada" | "valor";
  /** quanto esta nota empurra o RP lido em relação ao gravado (R$, já líquido de PIS/COFINS) */
  efeito: number;
};

export type DiferencaDoRP = { causas: CausaDaDiferenca[]; explica: boolean; sobra: number };

const TOLERANCIA = 0.05;
const nomeDoArquivo = (caminho: string) => caminho.split(/[\\/]/).pop()!;
const nomeCurto = (arquivo: string) => nomeDoArquivo(arquivo).toLowerCase();
const arredonda = (v: number) => Math.round(v * 100) / 100;

function pesoLido(i: ConciliaItem, taxa: number): number {
  if (i.status === "JA_NO_RET") return 0;
  return (i.categoria === "Receita" ? -1 : 1) * i.valor * (1 - taxa);
}
function pesoGravado(i: ProvaRealItemRP): number {
  if (i.lado === "ja_no_ret") return 0;
  return i.lado === "receita" ? -i.liquido : i.liquido;
}

/** `diferenca` = RP lido agora − RP gravado. Devolve as notas que mais explicam, da que mais pesa para a que menos pesa. */
export function explicarDiferencaDoRP(lidas: ConciliaItem[], gravadas: ProvaRealItemRP[], diferenca: number, taxa = 0.0925): DiferencaDoRP {
  const gravadasPorNome = new Map(gravadas.map((g) => [nomeCurto(g.arquivo || g.nome), g]));
  const vistas = new Set<string>();
  const causas: CausaDaDiferenca[] = [];
  for (const i of lidas) {
    const chave = nomeCurto(i.arquivo);
    const g = gravadasPorNome.get(chave);
    const lido = pesoLido(i, taxa);
    if (!g) {
      if (arredonda(lido) !== 0) causas.push({ nome: nomeDoArquivo(i.arquivo), tipo: "so_lida", efeito: arredonda(lido) });
      continue;
    }
    vistas.add(chave);
    const dif = lido - pesoGravado(g);
    if (Math.abs(dif) > TOLERANCIA) causas.push({ nome: g.nome, tipo: "valor", efeito: arredonda(dif) });
  }
  for (const [chave, g] of gravadasPorNome) {
    if (vistas.has(chave)) continue;
    const gravado = pesoGravado(g);
    if (arredonda(gravado) !== 0) causas.push({ nome: g.nome, tipo: "so_gravada", efeito: arredonda(-gravado) });
  }
  causas.sort((a, b) => Math.abs(b.efeito) - Math.abs(a.efeito));
  const soma = causas.reduce((s, c) => s + c.efeito, 0);
  return { causas, explica: Math.abs(soma - diferenca) <= Math.max(TOLERANCIA, 0.01 * causas.length), sobra: arredonda(diferenca - soma) };
}

const TEXTO: Record<CausaDaDiferenca["tipo"], string> = {
  so_lida: "só está nas notas lidas agora (não está nas gravadas)",
  so_gravada: "só está nas gravadas (não veio nas notas lidas agora)",
  valor: "está nas duas, com valor diferente",
};

/** Frases curtas para o aviso (no máximo `limite` notas); `brl` formata o dinheiro como a tela. */
export function frasesDaDiferenca(d: DiferencaDoRP, brl: (v: number) => string, limite = 3): string[] {
  if (!d.causas.length) return [];
  const frases = d.causas.slice(0, limite).map((c) => `${c.nome} ${TEXTO[c.tipo]}: ${brl(c.efeito)}`);
  if (d.causas.length > limite) frases.push(`e mais ${d.causas.length - limite} nota(s)`);
  if (!d.explica) frases.push(`ainda sobram ${brl(d.sobra)} que nenhuma nota explica`);
  return frases;
}
