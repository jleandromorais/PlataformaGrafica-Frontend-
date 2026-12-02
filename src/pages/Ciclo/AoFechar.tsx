/** "Ao fechar": o que vem depois dos 9 passos e não tem número: a tarifa média (só leitura, fecha no
 * PMPV) e as entregas (minuta da NT, relatório do trimestre e Excel Final). */
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Download, FileSpreadsheet, FileText, Lock, Scale } from "lucide-react";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { classesDoBotao } from "../../components/ui/estilosBotao";
import { irParaSecao } from "../../components/ui/useIrParaSecao";
import { ID_ENTREGAS } from "./blocoProximoPasso";

export function AoFechar({ tarifa, planilha, onEscolherPlanilha, onGerarNT, gerandoNT, onGerarRelatorio, gerandoRelatorio, erro, carregando }: {
  tarifa: { detalhe: ReactNode; link: string; bloqueio?: { motivo: string; link: string; rotulo: string; rolarPara?: string } };
  /** Nome da planilha oficial escolhida neste trimestre (no passo 2), ou null. */
  planilha: string | null;
  /** "Escolher a planilha": leva ao campo único, no passo 2. */
  onEscolherPlanilha: () => void;
  onGerarNT: () => void;
  gerandoNT: boolean;
  onGerarRelatorio: () => void;
  gerandoRelatorio: boolean;
  erro: string | null;
  carregando: boolean;
}) {
  return (
    <section id={ID_ENTREGAS} aria-labelledby="ao-fechar-titulo" className="scroll-mt-4 overflow-hidden border border-linha bg-panel">
      <h2 id="ao-fechar-titulo" className="border-b border-linha-forte px-5 py-4 font-display text-lg font-extrabold leading-6 tracking-[-0.01em] text-white">Ao fechar</h2>
      <ul className="divide-y divide-linha">
        {!carregando && (
          <li className="flex flex-wrap items-start gap-4 px-5 py-4">
            <Scale size={18} className="mt-0.5 text-rotulo" aria-hidden />
            <div className="min-w-0 flex-1 basis-60">
              <p className="font-display font-bold tracking-[-0.01em] text-zinc-100">Tarifa média</p>
              <p className="font-rotulo text-xs text-rotulo">PV + margem de distribuição (MB); a tarifa nunca é gravada aqui</p>
              <div className="mt-2 text-sm text-zinc-300">{tarifa.detalhe}</div>
              {tarifa.bloqueio && (
                <p className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-amber-200">
                  <Lock size={14} className="mt-1 shrink-0" aria-hidden />
                  <span>Bloqueado: {tarifa.bloqueio.motivo}.</span>
                </p>
              )}
            </div>
            {tarifa.bloqueio ? (
              tarifa.bloqueio.rolarPara ? (
                <Button variant="ghost" className="rounded-none!" onClick={() => irParaSecao(tarifa.bloqueio!.rolarPara!)}>{tarifa.bloqueio.rotulo}</Button>
              ) : (
                <Link to={tarifa.bloqueio.link} className={classesDoBotao("ghost", "md", "rounded-none!")}>{tarifa.bloqueio.rotulo}</Link>
              )
            ) : (
              <Link to={tarifa.link} className={classesDoBotao("ghost", "md", "rounded-none!")}>Abrir o PMPV</Link>
            )}
          </li>
        )}
        <li className="px-5 py-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <FileText size={18} className="mt-0.5 shrink-0 text-acento-texto" aria-hidden />
              <div>
                <p className="font-display font-bold tracking-[-0.01em] text-zinc-100">Entregas do ciclo</p>
                <p className="font-rotulo text-xs text-rotulo">
                  Os 3 arquivos oficiais gerados com os números já conferidos do trimestre — nada é gravado ao baixar.
                </p>
              </div>
            </div>
            <div className={`border px-3 py-1.5 font-rotulo text-xs ${
              planilha
                ? "border-emerald-500/30 bg-emerald-500/[0.06] text-emerald-300"
                : "border-amber-500/30 bg-amber-500/[0.06] text-amber-200"
            }`}>
              {planilha ? (
                <>Planilha oficial vinculada: <span className="font-semibold text-emerald-200">{planilha}</span></>
              ) : (
                <>
                  Sem planilha oficial vinculada{" "}
                  <button
                    type="button"
                    onClick={onEscolherPlanilha}
                    className="ml-1 font-semibold underline underline-offset-2 hover:text-amber-100"
                  >
                    Escolher a planilha
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-px border border-linha bg-linha md:grid-cols-3">
            <article className="flex flex-col justify-between bg-panel p-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-rotulo text-xs text-rotulo">01 · Word oficial</span>
                  <span className="border border-linha px-1.5 py-0.5 font-rotulo text-[11px] text-zinc-400">.docx</span>
                </div>
                <h3 className="mt-2 flex items-center gap-2 font-display text-sm font-bold text-zinc-100">
                  <FileText size={15} className="shrink-0 text-acento-texto" aria-hidden />
                  Minuta da Nota Técnica
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                  Modelo CTEEF/ARPE preenchido com Quadros 5 a 8 (SCG, SR, PR, PV), PMPV e Anexo A; trechos manuais destacados em amarelo.
                </p>
              </div>
              <div className="mt-4 border-t border-linha pt-3">
                <Button variant="primary" size="sm" className="w-full justify-center rounded-none!" onClick={onGerarNT} disabled={gerandoNT}>
                  <Download size={14} aria-hidden />
                  {gerandoNT ? "Gerando…" : "Baixar minuta da NT"}
                </Button>
              </div>
            </article>

            <article className="flex flex-col justify-between bg-panel p-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-rotulo text-xs text-rotulo">02 · Auditoria executiva</span>
                  <span className="border border-linha px-1.5 py-0.5 font-rotulo text-[11px] text-zinc-400">.docx</span>
                </div>
                <h3 className="mt-2 flex items-center gap-2 font-display text-sm font-bold text-zinc-100">
                  <FileText size={15} className="shrink-0 text-acento-texto" aria-hidden />
                  Relatório do trimestre
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                  Capa ARPE, veredito de conferência, cartões de resumo, histórico de SCG/SR/PR/PV e provas mês a mês.
                  {!planilha && " Sem planilha, confere apenas o sistema com ele mesmo."}
                </p>
              </div>
              <div className="mt-4 border-t border-linha pt-3">
                <Button variant="primary" size="sm" className="w-full justify-center rounded-none!" onClick={onGerarRelatorio} disabled={gerandoRelatorio}>
                  <Download size={14} aria-hidden />
                  {gerandoRelatorio ? "Gerando…" : "Baixar relatório do trimestre"}
                </Button>
              </div>
            </article>

            <article className="flex flex-col justify-between bg-panel p-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-rotulo text-xs text-rotulo">03 · Planilha consolidada</span>
                  <span className="border border-linha px-1.5 py-0.5 font-rotulo text-[11px] text-zinc-400">.xlsx</span>
                </div>
                <h3 className="mt-2 flex items-center gap-2 font-display text-sm font-bold text-zinc-100">
                  <FileSpreadsheet size={15} className="shrink-0 text-acento-texto" aria-hidden />
                  Excel Final
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                  Abas de resultado (SCG, SR, PR, PV) e detalhamento das notas no padrão visual ARPE, pronto para conferência e impressão A4.
                </p>
              </div>
              <div className="mt-4 border-t border-linha pt-3">
                <Link to="/excel-final" className={classesDoBotao("ghost", "sm", "w-full justify-center rounded-none!")}>
                  Excel Final
                </Link>
              </div>
            </article>
          </div>
        </li>
      </ul>
      {erro && <div className="px-5 pb-4"><Alert variant="error">{erro}</Alert></div>}
    </section>
  );
}
