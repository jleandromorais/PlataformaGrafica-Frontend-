/** Dentro da célula "PR (R$/m³)" das tabelas do SR (aba SR e cartão do Painel): no 1º mês de cada chave, o botão
 * que leva ao campo de digitar; nos outros, a frase que diz de qual mês vem o PR. */
import { PencilLine } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { BOTAO_DIGITAR_PR, chaveDoPRDoMes, textoDoMesQueDivide } from "../../utils/prManual";
import type { SROrigemPR } from "../../types";

export function AtalhoDoPR({ meses, mes, origem, onAbrir }: {
  meses: string[];
  mes: string;
  origem: SROrigemPR | undefined;
  onAbrir: (chave: string) => void;
}) {
  const chave = chaveDoPRDoMes(mes);
  if (!chave) return null;
  const divide = textoDoMesQueDivide(meses, mes, origem);
  if (divide) return <span className="ml-auto mt-1 block max-w-[9.5rem] text-right text-[0.7rem] font-normal text-sky-300">{divide}</span>;
  return (
    <Button variant="primary" size="sm" icon={<PencilLine size={13} />} onClick={() => onAbrir(chave)} className="ml-auto mt-1 flex max-w-[9.5rem] leading-tight">
      {BOTAO_DIGITAR_PR}
    </Button>
  );
}
