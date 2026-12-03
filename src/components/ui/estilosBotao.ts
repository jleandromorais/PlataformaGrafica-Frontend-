/** Visual dos botões (um lugar só). Button.tsx e os links com cara de botão usam daqui. */

export type Variant = "solid" | "primary" | "success" | "danger" | "ghost" | "warning" | "purple";
export type Size = "sm" | "md" | "lg";

// solid: a ação principal da tela. Desabilitado fica cinza, sem azul, para não parecer clicável.
const variants: Record<Variant, string> = {
  solid: "border border-transparent bg-marinho text-paper hover:bg-marinho-claro disabled:bg-white/[0.06] disabled:text-zinc-400 disabled:shadow-none",
  primary: "border border-sky-500/25 bg-sky-500/10 hover:bg-sky-500/15 text-sky-400",
  success: "border border-emerald-500/25 bg-emerald-500/10 hover:bg-emerald-500/15 text-emerald-400",
  danger:  "border border-red-500/25 bg-red-500/10 hover:bg-red-500/15 text-red-400",
  ghost:   "border border-white/[0.07] bg-white/[0.03] hover:bg-white/[0.06] text-zinc-300",
  warning: "border border-amber-500/25 bg-amber-500/10 hover:bg-amber-500/15 text-amber-400",
  purple:  "border border-violet-500/25 bg-violet-500/10 hover:bg-violet-500/15 text-violet-400",
};

// min-h: alvo de toque confortável (1rem = 18px neste site: 2,5rem = 45px, 2,25rem = 40px).
// Formato pílula (rounded-full): o padding lateral é um pouco maior que o de um botão
// retangular para o texto não encostar na curva.
const sizes: Record<Size, string> = {
  sm: "min-h-9 px-3.5 py-1.5 text-xs",
  md: "min-h-10 px-5 py-2 text-sm",
  lg: "min-h-11 px-7 py-3 text-base",
};

// Botão só com ícone: círculo perfeito (largura = altura), mesmo alvo de toque dos botões de texto.
const sizesIcone: Record<Size, string> = {
  sm: "size-9",
  md: "size-10",
  lg: "size-11",
};

// Base comum: pílula/círculo. O anel de foco (:focus-visible, index.css) é um outline e segue
// o border-radius do próprio botão, então fica redondo junto.
const BASE = "btn-passo inline-flex items-center justify-center rounded-full font-semibold transition-[color,background-color,border-color,transform] duration-150";

/** Classes do botão, para quem precisa de um link (<Link>) com a mesma cara de botão.
 * O botão sobe 1px no hover e afunda no clique (só sem "menos movimento"; veja index.css). */
export function classesDoBotao(variant: Variant = "primary", size: Size = "md", extra = ""): string {
  return `${BASE} gap-2 ${variants[variant]} ${sizes[size]} ${extra}`.trim();
}

/** Botão só com ícone (fechar, setas de mês): círculo perfeito, sem borda nem fundo em repouso,
 * fundo redondo no hover. Quem usa precisa dar um aria-label ao botão. */
export function classesBotaoIconeDiscreto(size: Size = "sm", extra = ""): string {
  return `${BASE} shrink-0 p-0 text-zinc-400 hover:bg-white/[0.06] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 ${sizesIcone[size]} ${extra}`.trim();
}

/** Grupo de segmentos em pílula (escolher trimestre, mês etc.): a moldura redonda que segura os botões.
 * Raio fixo de 28px em vez de rounded-full: numa linha só continua pílula (o navegador limita o raio
 * à metade da altura); quando quebra em duas linhas no celular, vira retângulo arredondado, não um ovo. */
export const GRUPO_SEGMENTO = "inline-flex flex-wrap items-center gap-1 rounded-[28px] border border-linha p-1";

/** Um segmento dentro do GRUPO_SEGMENTO. O escolhido fica preenchido de azul (não só um traço),
 * para ler "este está marcado" de longe e sem depender de cor de texto. */
export function classesSegmento(ativo: boolean, extra = ""): string {
  const estado = ativo
    ? "bg-primaria-hover text-white"
    : "text-rotulo hover:bg-white/[0.04] hover:text-zinc-100";
  return `inline-flex min-h-9 items-center justify-center rounded-full px-3.5 py-1.5 font-rotulo text-xs font-medium transition-colors duration-160 ease-editorial disabled:cursor-not-allowed disabled:opacity-40 ${estado} ${extra}`.trim();
}
