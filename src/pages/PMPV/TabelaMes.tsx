import { Trash2 } from "lucide-react";
import { num } from "../../utils/format";
import { GRADE, INPUT } from "./estilos";
import { paraNumero, paraVolume, type LinhaEdit } from "./regrasPMPV";

export function TabelaMes({ linhas, dias, onChange }: {
  linhas: LinhaEdit[]; dias: number; onChange: (l: LinhaEdit[]) => void;
}) {
  const atualizar = (id: number, campo: keyof LinhaEdit, valor: string) =>
    onChange(linhas.map((l) => (l.id === id ? { ...l, [campo]: valor } : l)));

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[56rem] space-y-1.5">
        <div className={`${GRADE} rounded-lg bg-white/[0.03] px-3 py-2.5 text-xs font-semibold text-zinc-400`}>
          <span>Empresa</span>
          <span>Molécula</span>
          <span>Transporte</span>
          <span>Logística</span>
          <span className="text-right">Total R$/m³</span>
          <span>QDC (m³/dia)</span>
          <span className="text-right">Volume ({dias} dias)</span>
          <span className="sr-only">Remover</span>
        </div>
        {linhas.map((l) => {
          const total = paraNumero(l.molecula) + paraNumero(l.transporte) + paraNumero(l.logistica);
          const volume = paraVolume(l.qdc) * dias;
          return (
            <div key={l.id} className={`${GRADE} rounded-lg border border-white/[0.05] bg-white/[0.015] px-3 py-1.5`}>
              <input aria-label="Empresa" value={l.empresa} onChange={(e) => atualizar(l.id, "empresa", e.target.value)} className={`w-full ${INPUT}`} />
              {(["molecula", "transporte", "logistica"] as const).map((campo) => (
                <input
                  key={campo}
                  aria-label={`${campo} — ${l.empresa}`}
                  inputMode="decimal"
                  placeholder="0,0000"
                  value={l[campo]}
                  onChange={(e) => atualizar(l.id, campo, e.target.value)}
                  className={`w-full ${INPUT}`}
                />
              ))}
              <span className="text-right text-sm font-medium tabular-nums text-sky-300">{total.toFixed(4).replace(".", ",")}</span>
              <input
                aria-label={`QDC — ${l.empresa}`}
                inputMode="decimal"
                placeholder="0"
                value={l.qdc}
                onChange={(e) => atualizar(l.id, "qdc", e.target.value)}
                className={`w-full ${INPUT} text-amber-300`}
              />
              <span className="text-right text-sm tabular-nums text-zinc-300">{volume ? num(volume) : "—"}</span>
              <button
                type="button"
                onClick={() => onChange(linhas.filter((x) => x.id !== l.id))}
                aria-label={`Remover ${l.empresa || "linha"}`}
                className="flex items-center justify-center rounded-md p-1 text-zinc-600 transition-colors hover:bg-red-500/10 hover:text-red-400"
              >
                <Trash2 size={15} />
              </button>
            </div>
          );
        })}
        {linhas.length === 0 && (
          <p className="py-6 text-center text-sm text-zinc-500">Nenhuma empresa neste mês. Adicione uma ou importe a Memória de Cálculo.</p>
        )}
      </div>
    </div>
  );
}
