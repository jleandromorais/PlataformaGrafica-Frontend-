/** Texto do cartão "Tarifa média" do Painel do Ciclo. Só leitura: a tarifa e a MB vêm prontas do back
 * (GET /tarifa/media) e aqui só viram palavras. O front nunca soma PV + MB e nunca escolhe o ano que vale. */
import { num } from "../../utils/format";
import type { TarifaMedia } from "../../types";

/** "Nov - Jan/2025" vira "Nov–Jan" (o ano sai: a linha de cada ano diz o dele). */
export const faixaDaChave = (chave: string): string => chave.split("/")[0].replace(/\s*-\s*/, "–");

export interface LinhaDaTarifa {
  ano: number;
  /** "PV gravado de Nov–Jan (2,0944) + MB 0,5410" (ou "+ MB de 2027: sem valor" quando falta) */
  origem: string;
  /** A MB em número ("0,5410"), ou null quando não existe. */
  mb: string | null;
  /** A tarifa que o back calculou ("2,6354"), ou null quando falta o PV ou a MB. */
  tarifa: string | null;
}

export interface TarifaMediaDescrita {
  linhas: LinhaDaTarifa[];
  cruzaAno: boolean;
  /** Por que alguma tarifa não saiu ("Grave o PV primeiro."), do back. */
  motivo: string | null;
  /** Aviso do back (MBs diferentes entre os anos, PV gravado diferente do calculado...). */
  aviso: string | null;
}

const frase = (t: string | null) => {
  const limpo = (t ?? "").trim();
  if (!limpo) return null;
  const maiuscula = limpo[0].toUpperCase() + limpo.slice(1);
  return /[.!?]$/.test(maiuscula) ? maiuscula : `${maiuscula}.`;
};

/** Uma linha por ano da resposta (duas quando o trimestre cruza o ano), sem escolher qual vale. */
export function descreverTarifaMedia(t: TarifaMedia): TarifaMediaDescrita {
  const faixa = faixaDaChave(t.chave_pv);
  const pv = t.pv_gravado === null ? `PV de ${faixa} ainda não gravado` : `PV gravado de ${faixa} (${num(t.pv_gravado, 4)})`;
  const anos = t.tarifas.length ? t.tarifas : t.margens.map((m) => ({ ano: m.ano, mb: m.mb, tarifa_media: null }));
  const linhas = anos.map((a): LinhaDaTarifa => {
    // MB salva ou padrão do sistema: o analista só precisa do número. Quem não tem MB diz isso.
    const mb = a.mb === null ? `MB de ${a.ano}: sem valor` : `MB ${num(a.mb, 4)}`;
    return {
      ano: a.ano,
      origem: `${pv} + ${mb}`,
      mb: a.mb === null ? null : num(a.mb, 4),
      tarifa: a.tarifa_media === null ? null : num(a.tarifa_media, 4),
    };
  });
  return { linhas, cruzaAno: t.cruza_ano, motivo: frase(t.motivo), aviso: frase(t.aviso) };
}

export interface ParteDaTarifa {
  rotulo: string;
  /** "2,4453" ou, no PR, com sinal sempre visível ("−0,0069", "+0,0135"). */
  valor: string;
  /** Operador que vem ANTES da parte (a primeira não tem). */
  operador?: "+" | "=";
  /** A parte que é resultado (PV e tarifa média) ganha destaque. */
  resultado?: boolean;
}

const comSinal = (v: number) => (v > 0 ? `+${num(v, 4)}` : num(v, 4));

/** A conta da placa "Composição da tarifa média": PMPV + PR = PV + MB = Tarifa média. Só monta o que o back
 * mandou (PV gravado e a tarifa de uma linha); não soma nada. Null quando falta alguma parte ou quando o PV
 * gravado do cartão não é o mesmo do PV do trimestre (aí a conta mostrada não fecharia). */
export function composicaoDaTarifa(pvSalvo: { pmpv: number; pr: number; pv: number } | null | undefined,
  pvDaTarifa: number | null, linha: LinhaDaTarifa): ParteDaTarifa[] | null {
  if (!pvSalvo || pvDaTarifa === null || Math.abs(pvSalvo.pv - pvDaTarifa) > 1e-9) return null;
  if (linha.mb === null || linha.tarifa === null) return null;
  return [
    { rotulo: "PMPV", valor: num(pvSalvo.pmpv, 4) },
    { rotulo: "PR", valor: comSinal(pvSalvo.pr), operador: "+" },
    { rotulo: "PV", valor: num(pvSalvo.pv, 4), operador: "=", resultado: true },
    { rotulo: "MB", valor: linha.mb, operador: "+" },
    { rotulo: "Tarifa média", valor: linha.tarifa, operador: "=", resultado: true },
  ];
}
