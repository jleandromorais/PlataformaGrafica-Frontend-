/** O bloco "Próximo passo" do topo do Painel do Ciclo: UM título, UM texto, UM botão.
 * O que mostrar vem de `blocoDoProximoPasso` (módulo puro e testado); aqui só se desenha
 * e se leva o botão ao lugar certo. Depois de carregar, é o primeiro bloco de ação da página. */
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { classesDoBotao } from "../../components/ui/estilosBotao";
import { ComSiglas } from "../../components/ui/Sigla";
import { Skeleton } from "../../components/ui/Skeleton";
import type { AcaoDoBloco, BlocoProximoPasso, CasoDoBloco } from "./blocoProximoPasso";

/** Borda da esquerda por situação: azul principal = faça isto; verde = pronto; vermelho = deu erro; cinza = espere. */
const BORDA: Record<CasoDoBloco, string> = {
  erro: "border-l-red-400", pronto: "border-l-emerald-400", bloqueado: "border-l-zinc-500",
  aprovar: "border-l-amber-400", pasta: "border-l-primaria", "pasta-de-novo": "border-l-amber-400", processar: "border-l-primaria",
  pmpv: "border-l-primaria", scg: "border-l-amber-400", sr: "border-l-primaria", "pr-pv": "border-l-primaria",
};

/** Ponto indicador reto ao lado de "Próximo passo" (padrão Linear/Mercury: leitura em 1 segundo). */
const PONTO: Record<CasoDoBloco, string> = {
  erro: "bg-red-400", pronto: "bg-emerald-400", bloqueado: "bg-zinc-500",
  aprovar: "bg-amber-400", pasta: "bg-primaria", "pasta-de-novo": "bg-amber-400", processar: "bg-primaria",
  pmpv: "bg-primaria", scg: "bg-amber-400", sr: "bg-primaria", "pr-pv": "bg-primaria",
};

/** Só os casos de aviso levam texto: nos outros o título e o botão já dizem tudo. */
const COM_TEXTO: CasoDoBloco[] = ["erro", "bloqueado", "aprovar", "pasta-de-novo"];

export function ProximoPassoBloco({ bloco, detalheDoErro, onAcao }: {
  /** null = ainda carregando: mostra o esqueleto, sem botão. */
  bloco: BlocoProximoPasso | null;
  /** Mensagem técnica da carga que falhou; só aparece no caso "erro". */
  detalheDoErro?: string | null;
  onAcao: (a: AcaoDoBloco) => void;
}) {
  const moldura = "border border-linha border-l-2 bg-panel p-5 sm:p-6";
  if (!bloco) {
    return (
      <section role="status" aria-label="Próximo passo" className={`${moldura} border-l-linha-forte`}>
        <span className="sr-only">Vendo qual é o próximo passo…</span>
        <Skeleton className="h-3 w-40 rounded-none!" />
        <Skeleton className="mt-3 h-6 w-2/3 rounded-none!" />
        <Skeleton className="mt-3 h-4 w-full max-w-xl rounded-none!" />
        <Skeleton className="mt-5 h-11 w-56 rounded-none!" />
      </section>
    );
  }
  const { acao } = bloco;
  const destaqueAzul = BORDA[bloco.caso] === "border-l-primaria";
  return (
    <section
      id="proximo-passo"
      aria-labelledby="proximo-passo-titulo"
      role={bloco.caso === "erro" ? "alert" : undefined}
      style={destaqueAzul ? { backgroundImage: "linear-gradient(90deg, color-mix(in oklab, var(--color-primaria) 6%, transparent), transparent 48%)" } : undefined}
      className={`${moldura} ${BORDA[bloco.caso]} flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-8`}
    >
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 font-rotulo text-xs font-medium text-rotulo">
          <span aria-hidden className={`size-2 shrink-0 ${PONTO[bloco.caso]}`} />
          <span>Próximo passo{bloco.passo && <span className="tabular-nums"> · {bloco.passo.toLowerCase()}</span>}</span>
        </p>
        <h2 id="proximo-passo-titulo" className="mt-1.5 font-display text-xl font-extrabold leading-tight tracking-[-0.015em] text-white sm:text-2xl">
          <ComSiglas>{bloco.titulo}</ComSiglas>
        </h2>
        {COM_TEXTO.includes(bloco.caso) && (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-300"><ComSiglas>{bloco.texto}</ComSiglas></p>
        )}
        {bloco.caso === "erro" && detalheDoErro && <Alert variant="error" className="mt-3 max-w-2xl">{detalheDoErro}</Alert>}
      </div>

      {acao && (
        <div className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-3">
          {acao && (acao.tipo === "link" ? (
            <Link to={acao.alvo} className={classesDoBotao("solid", "lg", "w-full rounded-none! sm:w-auto")}>
              {acao.rotulo}<ArrowRight size={16} aria-hidden />
            </Link>
          ) : (
            <Button variant="solid" size="lg" className="w-full rounded-none! sm:w-auto" onClick={() => onAcao(acao)}>
              {acao.rotulo}<ArrowRight size={16} aria-hidden />
            </Button>
          ))}
        </div>
      )}
    </section>
  );
}
