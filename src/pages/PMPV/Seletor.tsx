

export function Seletor<T extends string | number>({ opcoes, valor, onChange, rotulo }: {
  opcoes: T[]; valor: T; onChange: (v: T) => void; rotulo: (v: T) => string;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {opcoes.map((o) => (
        <button
          key={String(o)}
          type="button"
          onClick={() => onChange(o)}
          aria-pressed={valor === o}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            valor === o
              ? "border border-sky-500/40 bg-white/[0.08] text-sky-300"
              : "border border-white/[0.07] bg-white/[0.02] text-zinc-400 hover:border-white/[0.14] hover:text-zinc-200"
          }`}
        >
          {rotulo(o)}
        </button>
      ))}
    </div>
  );
}
