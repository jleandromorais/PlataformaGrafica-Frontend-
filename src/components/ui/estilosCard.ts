/** Visuais do Card da HeroUI usados nas telas da Conta Gráfica (um lugar só, para as 7 telas
 * ficarem iguais). As classes do Tailwind ganham das da HeroUI (que ficam na camada "components"). */

/** Painel neutro do projeto, no estilo editorial (docs/specs/SPEC_VISUAL_EDITORIAL.md): filete de 1px,
 * fundo do painel, cantos arredondados (xl) e sem sombra. */
export const CARD_PAINEL = "gap-0 rounded-xl border border-linha bg-panel p-5 shadow-none sm:p-6";

/** Card da Fórmula em vinho, para chamar a atenção. Cores em src/index.css (--color-vinho-*),
 * com versão clara e escura. `card-hover-vinho` liga o hover suave (só borda e fundo, index.css). */
export const CARD_VINHO = "card-hover-vinho gap-0 rounded-xl border border-vinho-borda bg-vinho-fundo p-5 shadow-none sm:p-6";

/** Card de destaque (KPI): mesmo painel neutro, mais compacto. `kpi-faixa` liga o hover decorativo dos indicadores do Dashboard (index.css).
 * Hover forte só nos cards pequenos de destaque; CARD_VINHO tem um hover mais suave; CARD_PAINEL não tem. */
export const CARD_KPI = "kpi-faixa relative gap-0 overflow-hidden rounded-xl border border-linha bg-panel p-4 shadow-none sm:p-5";
