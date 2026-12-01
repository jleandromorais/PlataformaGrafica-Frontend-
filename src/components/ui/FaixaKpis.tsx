/** Faixa de KPIs no estilo "editorial técnico" (PILOTO, só no Dashboard; spec em
 * docs/specs/SPEC_VISUAL_EDITORIAL.md). Não substitui GradeKpis/Kpi (KpiCard.tsx), que as outras
 * telas continuam usando. Sem card, sem sombra, sem canto arredondado e sem hover: a célula não é
 * clicável, então não pode parecer que é. Só visual: os valores chegam prontos de quem usa. */
import type { ReactNode } from "react";
import { Skeleton } from "./Skeleton";

/** A faixa: rótulo mono visível em cima e a grade de células entre filetes de 1px.
 * - `rotulo`: título da seção, também lido pelo leitor de tela (aria-labelledby).
 * - `atualizando`: troca de ano/recarregar; esmaece em 160ms e NÃO repete a entrada.
 * A entrada (aparece e sobe 4px em 360ms) roda uma vez, quando a faixa monta. */
export function FaixaKpis({ rotulo, carregando, atualizando = false, children }: {
  rotulo: string; carregando: boolean; atualizando?: boolean; children: ReactNode;
}) {
  return (
    <section aria-labelledby="faixa-kpis-rotulo" aria-busy={carregando || atualizando}
      className={`animate-entrada transition-opacity duration-160 ease-editorial ${atualizando ? "opacity-50" : ""}`}>
      <h2 id="faixa-kpis-rotulo" className="pb-3 font-rotulo text-(length:--text-rotulo) leading-4 uppercase tracking-rotulo text-rotulo">
        {rotulo}
      </h2>
      {/* Toda célula tem filete à esquerda e em cima; a grade sobe e vai 1px para a esquerda
          dentro de uma caixa que corta o excesso. Assim só sobram os filetes ENTRE células
          (sem linha dupla na borda) para 1, 2 ou 3 colunas. Máximo 3: com 6 o número não cabe. */}
      <div className="overflow-hidden border-y border-linha-forte">
        <div className="-ml-px -mt-px grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">{children}</div>
      </div>
    </section>
  );
}

/** Uma célula: número grande em cima, rótulo "SIGLA · NOME" e a linha de tendência embaixo.
 * No HTML o rótulo vem ANTES do número (o leitor de tela lê "CGR, Custo do Gás…, R$ …");
 * na tela, `order` põe o número em cima.
 * - `cor`: cor da série no gráfico (quadrado de 8px, legenda, não acento).
 * - `resultado`: o SCG. Ganha "= " antes da sigla e o filete de 2px no azul principal, o único
 *   uso do acento na faixa. O filete é um ::before (não borda), para não descer o conteúdo 1px. */
export function KpiFaixa({ sigla, nome, cor, valor, detalhe, carregando, resultado = false }: {
  sigla: string; nome: string; cor: string; valor: ReactNode; detalhe: ReactNode;
  carregando: boolean; resultado?: boolean;
}) {
  return (
    <div className={`@container relative flex min-w-0 flex-col border-l border-t border-l-linha border-t-linha-forte px-5 py-5 sm:px-6 ${
      resultado ? "before:absolute before:inset-x-0 before:-top-px before:h-0.5 before:bg-primaria" : ""}`}>
      <p className="order-2 mt-3 flex min-w-0 items-start gap-2 font-rotulo text-(length:--text-rotulo) leading-4 uppercase tracking-rotulo text-rotulo"
        title={nome}>
        <span aria-hidden className="mt-1 size-2 shrink-0" style={{ backgroundColor: cor }} />
        {/* O nome quebra linha se não couber (nunca corta com "…"). */}
        <span className="min-w-0">
          <span className="font-medium text-zinc-300">{resultado ? "= " : ""}{sigla}</span>
          {" · "}{nome}
        </span>
      </p>

      {/* Número: altura fixa pela line-height, então o esqueleto tem a mesma altura (sem pulo).
          whitespace-nowrap e SEM truncate: nenhum dígito pode sumir. */}
      <div className="order-1 h-[calc(var(--text-kpi)*1.1)] min-w-0">
        {carregando ? (
          <>
            <Skeleton className="h-full w-3/4 rounded-none!" />
            <span className="sr-only">Carregando…</span>
          </>
        ) : (
          <p className="whitespace-nowrap font-display text-kpi font-extrabold tracking-[-0.01em] text-white num">{valor}</p>
        )}
      </div>

      <div className="order-3 mt-1.5 min-h-4 text-xs leading-4 num">
        {carregando ? <Skeleton className="h-3 w-1/2 rounded-none!" /> : detalhe}
      </div>
    </div>
  );
}
