import type { ReactNode } from "react";
import { LogoEquilibrium } from "../../components/ui/LogoEquilibrium";

/*
 * Moldura das telas de login e cadastro.
 * Uma marca só no topo (Equilibrium ARPE, símbolo geométrico em SVG que acompanha o tema).
 * A ARPE assina no rodapé, com o símbolo oficial e o nome escrito em texto: o logo empilhado
 * (public/arpe-logo*.png) ficava ilegível em tamanho pequeno e competia com a marca do produto.
 */
const PILARES = [
  { num: "01", titulo: "Apuração mensal", detalhe: "PMPV, Auditoria CGR, CGF, RET, RP e SCG no mesmo fluxo." },
  { num: "02", titulo: "Fechamento trimestral", detalhe: "SR com SELIC do Banco Central, PR e PV com aprovação explícita." },
  { num: "03", titulo: "Prova real centavo a centavo", detalhe: "Conferência aberta com as planilhas oficiais antes de gravar." },
];

export function AuthShell({ titulo, subtitulo, children, rodape }: {
  titulo: string;
  subtitulo: string;
  children: ReactNode;
  rodape: ReactNode;
}) {
  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      {/* Lado institucional (desktop): grade editorial sutil, marca Equilibrium ARPE e 3 pilares do sistema. */}
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-linha bg-rail px-12 py-12 lg:flex xl:px-16">
        {/* Grade arquitetônica ultra-sutil (CSS puro, zero peso) + faixa tricolor no topo. */}
        <div className="absolute inset-x-0 top-0 flex h-0.5" aria-hidden>
          <span className="flex-1 bg-arpe-amarelo" /><span className="flex-1 bg-arpe-vermelho" /><span className="flex-1 bg-arpe-verde" />
        </div>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              "linear-gradient(to right, var(--color-linha) 1px, transparent 1px), linear-gradient(to bottom, var(--color-linha) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
            maskImage: "radial-gradient(ellipse at 20% 25%, black 15%, transparent 72%)",
          }}
        />

        <div className="relative flex items-center gap-3">
          <LogoEquilibrium className="h-8 w-auto text-white" />
          <span className="font-display text-base font-extrabold tracking-[-0.01em] text-white">Equilibrium ARPE</span>
        </div>

        <div className="relative my-auto max-w-md py-12">
          <p className="font-rotulo text-xs font-medium text-acento-texto">Conta Gráfica · Gás Natural</p>
          <h2 className="mt-3 text-balance font-display text-4xl font-extrabold leading-[1.1] tracking-[-0.03em] text-white">
            Precisão regulatória, do documento à tarifa.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-zinc-400">
            Ambiente de apuração, conferência e fechamento trimestral da Conta Gráfica da Agência de Regulação de Pernambuco.
          </p>

          <ol className="mt-8 divide-y divide-linha border-y border-linha">
            {PILARES.map((p) => (
              <li key={p.num} className="flex items-start gap-4 py-3.5">
                <span className="mt-0.5 font-rotulo text-xs font-medium tabular-nums text-acento-texto">{p.num}</span>
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold text-white">{p.titulo}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-rotulo">{p.detalhe}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <footer className="relative flex items-center gap-3 border-t border-linha pt-6">
          <img src="/arpe-simbolo.png" alt="" aria-hidden className="h-6 w-11 shrink-0 object-cover" />
          <p className="text-xs leading-snug text-rotulo">
            Uma plataforma da <span className="font-semibold text-zinc-200">ARPE</span> · Agência de Regulação de Pernambuco
          </p>
        </footer>
      </aside>

      {/* Lado do formulário */}
      <div className="flex flex-col items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-[25rem]">
          {/* Marca visível só no mobile/tablet (no desktop está à esquerda). */}
          <header className="mb-8 flex flex-col items-center text-center lg:hidden">
            <LogoEquilibrium className="h-11 w-auto text-white" />
            <p className="mt-4 font-display text-2xl font-extrabold tracking-[-0.02em] text-white">
              Equilibrium ARPE
            </p>
            <p className="mt-1 font-rotulo text-xs text-rotulo">Conta Gráfica do gás natural</p>
          </header>

          <div className="sem-hover border border-linha border-t-2 border-t-primaria bg-panel p-7 sm:p-8">
            <h1 className="font-display text-2xl font-extrabold tracking-[-0.02em] text-white">{titulo}</h1>
            <p className="mt-1.5 text-sm text-rotulo">{subtitulo}</p>
            <div className="mt-6">{children}</div>
          </div>
          <p className="mt-5 text-center text-sm text-rotulo">{rodape}</p>

          <footer className="mt-10 flex items-center justify-center gap-3 border-t border-linha pt-6 lg:hidden">
            <img src="/arpe-simbolo.png" alt="" aria-hidden className="h-6 w-11 shrink-0 object-cover" />
            <p className="text-xs leading-snug text-rotulo">
              Uma plataforma da <span className="font-semibold text-zinc-300">ARPE</span>
              <br />
              Agência de Regulação de Pernambuco
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
}
