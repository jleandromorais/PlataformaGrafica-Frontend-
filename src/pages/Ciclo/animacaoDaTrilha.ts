/** O que mudou na trilha dos passos entre duas cargas do Painel do Ciclo. A tela só anima
 * MUDANÇA: abrir o Painel (ou trocar de trimestre) não anima nada, para os ✓ dos passos que
 * já estavam prontos não "pularem" todos de uma vez. */
import { useState } from "react";
import type { Situacao } from "../../utils/pastaCiclo";

/** Retrato da trilha numa carga: de que trimestre é, a situação de cada passo e qual é o próximo. */
export interface FotoDaTrilha {
  trimestre: string;                  // 1º mês do trimestre civil (ex.: "Jan/2026")
  situacoes: Record<string, Situacao>;
  proximo: string | null;
}

export interface MudancasDaTrilha {
  concluidosAgora: string[];          // passos que passaram de "falta"/"atenção" para pronto
  proximoMudou: boolean;              // o selo "Próximo" foi para outro passo
}

export const SEM_MUDANCAS: MudancasDaTrilha = { concluidosAgora: [], proximoMudou: false };

export function mudancasDaTrilha(anterior: FotoDaTrilha | null, atual: FotoDaTrilha): MudancasDaTrilha {
  if (!anterior || anterior.trimestre !== atual.trimestre) return SEM_MUDANCAS;
  const concluidosAgora = Object.entries(atual.situacoes)
    .filter(([chave, s]) => s === "ok" && anterior.situacoes[chave] !== undefined && anterior.situacoes[chave] !== "ok")
    .map(([chave]) => chave);
  const proximoMudou = atual.proximo !== null && anterior.proximo !== atual.proximo;
  return { concluidosAgora, proximoMudou };
}

/** Guarda a foto da última carga e devolve o que mudou na carga atual. `fonte` é o objeto
 * dos dados carregados: uma carga nova (objeto novo) gera uma foto nova; os outros
 * redesenhos da mesma carga devolvem as mesmas mudanças (a animação não recomeça). */
export function useMudancasDaTrilha(fonte: unknown, pronto: boolean, foto: FotoDaTrilha): MudancasDaTrilha {
  const [memoria, setMemoria] = useState<{ fonte: unknown; foto: FotoDaTrilha | null; mudancas: MudancasDaTrilha }>(
    { fonte: null, foto: null, mudancas: SEM_MUDANCAS });
  const nova = pronto && fonte !== null && fonte !== memoria.fonte;
  // Estado derivado ajustado durante o render (padrão do React para "valor anterior").
  if (nova) setMemoria({ fonte, foto, mudancas: mudancasDaTrilha(memoria.foto, foto) });
  return pronto && !nova ? memoria.mudancas : SEM_MUDANCAS;
}
