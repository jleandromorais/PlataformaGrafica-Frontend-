/** Classes do estilo "editorial técnico" usadas SÓ no Dashboard (spec em
 * docs/specs/SPEC_VISUAL_EDITORIAL.md). Um lugar só, para index.tsx e PaineisExtras.tsx ficarem
 * iguais. Sem card, sem sombra, sem canto arredondado: as seções se separam por filetes de 1px. */

/** Uma seção (gráfico): sem fundo nem caixa, só o filete de cima. `min-w-0` deixa o gráfico encolher. */
export const SECAO = "min-w-0 border-t border-linha pt-5 sm:pt-6";

/** Duas seções lado a lado em telas largas, com um filete vertical entre elas (a 2ª ganha a borda
 * esquerda). Em telas menores, uma embaixo da outra, cada uma com o seu filete de cima. */
export const GRADE_DUPLA =
  "grid grid-cols-1 gap-y-10 xl:gap-y-0 xl:[&>*+*]:border-l xl:[&>*+*]:border-linha xl:[&>*+*]:pl-8 xl:[&>*:first-child]:pr-8";

/** Título da seção em Archivo; subtítulo e legendas em mono pequeno, SEM maiúsculas forçadas
 * (há unidades como m³ e R$/m³, que o uppercase estragaria). */
export const TITULO_SECAO = "font-display text-lg font-extrabold leading-6 tracking-[-0.01em] text-white";
export const SUBTITULO_SECAO = "mt-1 font-rotulo text-xs leading-5 text-rotulo";
export const LEGENDA = "font-rotulo text-xs text-rotulo";

/** Rótulo pequeno em MAIÚSCULAS (só onde o texto não tem unidade). */
export const ROTULO_MONO = "font-rotulo text-(length:--text-rotulo) leading-4 uppercase tracking-rotulo text-rotulo";

/** Quadrado de cor da série (legenda): reto, como o da faixa de KPIs. */
export const MARCA_SERIE = "size-2 shrink-0";

/** Caixa do tooltip dos gráficos: reta, sem sombra, com filete. */
export const CAIXA_TOOLTIP = "border border-linha-forte bg-raised px-3.5 py-2.5 text-xs";

/** Entrada em cascata: cada seção espera 40ms a mais que a anterior (6 seções: a última começa
 * em 200ms e termina em 560ms). Roda uma vez, quando a seção aparece; trocar de ano não repete. */
export const ENTRADA = "animate-entrada";
export const atrasoDaEntrada = (ordem: number) => ({ animationDelay: `${ordem * 40}ms` });
