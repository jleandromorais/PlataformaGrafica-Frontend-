import { Database, Loader2 } from "lucide-react";
import { brl } from "../../utils/format";
import type { OrigemDados } from "./regrasPMPV";

/** Uma linha acima da tabela dizendo de onde vieram os dados que ela mostra. */
export function OrigemDosDados({ origem, faixa, onRecarregar }: {
  origem: OrigemDados; faixa: string; onRecarregar: () => void;
}) {
  const BOTAO = "rounded text-sky-300 underline underline-offset-2 hover:text-sky-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400";
  const caixa = "mb-4 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed";
  if (origem.tipo === "carregando") {
    return (
      <div role="status" className={`${caixa} border-white/[0.07] bg-white/[0.02] text-zinc-400`}>
        <Loader2 size={13} className="animate-spin" aria-hidden /> Buscando o que já foi gravado para {faixa}…
      </div>
    );
  }
  if (origem.tipo === "salva") {
    const s = origem.sessao;
    return (
      <div aria-live="polite" className={`${caixa} border-emerald-500/20 bg-emerald-500/[0.06] text-zinc-300`}>
        <Database size={13} className="text-emerald-300" aria-hidden />
        <span>
          Dados salvos de {faixa}: sessão nº {s.sessao_id}
          {s.data_criacao ? `, gravada em ${s.data_criacao}` : ", gravada agora"}
          {s.pmpv ? <> · PMPV <strong className="font-semibold text-sky-300">{brl(s.pmpv, 4)}</strong></> : null}.
          {" "}Para mudar, edite e salve de novo.
        </span>
      </div>
    );
  }
  if (origem.tipo === "vazia") {
    return (
      <div aria-live="polite" className={`${caixa} border-amber-500/20 bg-amber-500/[0.06] text-amber-200`}>
        Nada gravado ainda para {faixa}. Importe a Memória de Cálculo ou digite as empresas, calcule e grave.
      </div>
    );
  }
  if (origem.tipo === "rascunho") {
    return (
      <div aria-live="polite" className={`${caixa} border-sky-500/20 bg-sky-500/[0.06] text-zinc-300`}>
        <span>Edições de {faixa} ainda <strong className="font-semibold text-sky-200">não salvas</strong>. Calcule e salve para gravar.</span>
        <button type="button" onClick={onRecarregar} className={BOTAO}>Descartar e ver o que está gravado</button>
      </div>
    );
  }
  return (
    <div role="alert" className={`${caixa} border-red-500/25 bg-red-500/[0.06] text-red-200`}>
      <span>{origem.mensagem}</span>
      <button type="button" onClick={onRecarregar} className={BOTAO}>Tentar de novo</button>
    </div>
  );
}
