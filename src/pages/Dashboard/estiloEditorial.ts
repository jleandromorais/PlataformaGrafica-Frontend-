/** Classes do estilo "editorial técnico" usadas SÓ no Dashboard (spec em
 * docs/specs/SPEC_VISUAL_EDITORIAL.md). Um lugar só, para index.tsx e PaineisExtras.tsx ficarem
 * iguais. Cada seção é um painel arredondado (rounded-xl) com filete de 1px e sem sombra, como nas telas dos passos. */

/** Uma seção (gráfico): painel arredondado com filete de 1px. `min-w-0` deixa o gráfico encolher. */
export const SECAO = "min-w-0 rounded-xl border border-linha bg-panel p-5 sm:p-6";

/** Duas seções lado a lado em telas largas (as colunas vêm de quem usa), separadas por um espaço.
 * Em telas menores, uma embaixo da outra. */
export const GRADE_DUPLA = "grid grid-cols-1 gap-6";

/** Título da seção em Archivo; subtítulo e legendas em mono pequeno, SEM maiúsculas forçadas
 * (há unidades como m³ e R$/m³, que o uppercase estragaria). */
export const TITULO_SECAO = "font-display text-lg font-extrabold leading-6 tracking-[-0.01em] text-white";
export const SUBTITULO_SECAO = "mt-1 font-rotulo text-xs leading-5 text-rotulo";
export const LEGENDA = "font-rotulo text-xs text-rotulo";

/** Rótulo pequeno em MAIÚSCULAS (só onde o texto não tem unidade). */
export const ROTULO_MONO = "font-rotulo text-(length:--text-rotulo) leading-4 uppercase tracking-rotulo text-rotulo";

/** Quadrado de cor da série (legenda): reto, como o da faixa de KPIs. */
export const MARCA_SERIE = "size-2 shrink-0 rounded-sm";

/** Caixa do tooltip dos gráficos: reta, sem sombra, com filete. */
export const CAIXA_TOOLTIP = "rounded-lg border border-linha-forte bg-raised px-3.5 py-2.5 text-xs";

/** Entrada em cascata: cada seção espera 40ms a mais que a anterior (6 seções: a última começa
 * em 200ms e termina em 560ms). Roda uma vez, quando a seção aparece; trocar de ano não repete. */
export const ENTRADA = "animate-entrada";
export const atrasoDaEntrada = (ordem: number) => ({ animationDelay: `${ordem * 40}ms` });
