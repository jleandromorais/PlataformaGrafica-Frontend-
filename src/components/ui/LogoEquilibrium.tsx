/** Símbolo "Ciclo de Fluxo" (Equilibrium ARPE): dois losangos geométricos entrelaçados com
 * simetria rotacional exata. O elo esquerdo segue `currentColor` (marinho no tema claro e branco
 * no escuro via `text-white`); o elo direito usa o azul principal (`--color-primaria`). */
export function LogoEquilibrium({ className = "h-8 w-auto text-white" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Elo esquerdo (passa por cima no cruzamento inferior e abre folga no superior) */}
      <path
        d="M 36 19 L 39 22 L 23 38 L 7 22 L 23 6 L 28 11"
        stroke="currentColor"
        strokeWidth="5.2"
        strokeLinecap="butt"
        strokeLinejoin="round"
      />
      {/* Elo direito no azul principal (passa por cima no cruzamento superior e abre folga no inferior) */}
      <path
        d="M 36 33 L 41 38 L 57 22 L 41 6 L 25 22 L 28 25"
        stroke="var(--color-primaria, #0485f7)"
        strokeWidth="5.2"
        strokeLinecap="butt"
        strokeLinejoin="round"
      />
    </svg>
  );
}
