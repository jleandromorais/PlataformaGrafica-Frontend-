import { useEffect, useState } from "react";
import { BarChart3, Download, Loader2 } from "lucide-react";
import { baixarArquivoProjeto, getProjetos, type Projeto } from "../../api";
import { mensagemDeErro } from "../../api/client";
import { PageHeader } from "../../components/layout/PageHeader";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { Skeleton } from "../../components/ui/Skeleton";
import { salvarArquivo } from "../../utils/download";
import { comoAbrir, formatarTamanho } from "./tamanho";

/** Mesmo painel das outras telas (estilo editorial arredondado). */
const PANEL = "rounded-xl border border-linha bg-panel";

function EsqueletoProjetos() {
  return (
    <div role="status" className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <span className="sr-only">Carregando os projetos…</span>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className={`${PANEL} space-y-3 p-5 sm:p-6`}>
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="h-4 w-full rounded" />
          <Skeleton className="h-4 w-4/5 rounded" />
          <Skeleton className="h-9 w-40" />
        </div>
      ))}
    </div>
  );
}

function CartaoProjeto({ projeto, baixando, onBaixar }: {
  projeto: Projeto; baixando: boolean; onBaixar: () => void;
}) {
  const tamanho = formatarTamanho(projeto.tamanho_bytes);
  return (
    <article className={`${PANEL} flex flex-col gap-4 p-5 sm:p-6`} aria-labelledby={`proj-${projeto.id}`}>
      <header className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <BarChart3 size={18} className="mt-1 shrink-0 text-primaria" aria-hidden />
          <h2 id={`proj-${projeto.id}`} className="font-display text-lg font-extrabold leading-6 tracking-[-0.01em] text-white">
            {projeto.titulo}
          </h2>
        </div>
        <span className="shrink-0 font-rotulo text-xs tabular-nums text-rotulo">{projeto.data}</span>
      </header>

      <p className="text-sm leading-relaxed text-zinc-300">{projeto.descricao}</p>

      <ul className="flex flex-wrap gap-1.5" aria-label="Tecnologias">
        {projeto.tecnologias.map((t) => (
          <li key={t} className="rounded-md border border-linha px-2 py-0.5 text-xs text-zinc-400">{t}</li>
        ))}
      </ul>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-linha pt-4">
        <p className="min-w-0 text-xs text-zinc-500">
          {projeto.disponivel ? (
            <>
              <span className="font-rotulo text-zinc-400">{projeto.nome_arquivo}</span>
              {tamanho && <> · {tamanho}</>}
              <span className="block">{comoAbrir(projeto.nome_arquivo)}</span>
            </>
          ) : (
            "O arquivo deste painel ainda não foi colocado no servidor."
          )}
        </p>
        <Button variant="primary" onClick={onBaixar} disabled={!projeto.disponivel || baixando}>
          {baixando ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Download size={15} aria-hidden />}
          {baixando ? "Baixando…" : "Baixar Power BI"}
        </Button>
      </div>
    </article>
  );
}

export default function ProjetosPage() {
  const [projetos, setProjetos] = useState<Projeto[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [baixando, setBaixando] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    getProjetos()
      .then((lista) => { if (ativo) setProjetos(lista); })
      .catch((e) => {
        if (!ativo) return;
        setErro(mensagemDeErro(e, "Não foi possível carregar os projetos."));
        setProjetos([]);
      });
    return () => { ativo = false; };
  }, []);

  const baixar = async (p: Projeto) => {
    setErro(null);
    setBaixando(p.id);
    try {
      salvarArquivo(await baixarArquivoProjeto(p.id), p.nome_arquivo);
    } catch (e) {
      setErro(mensagemDeErro(e, `Não foi possível baixar o painel ${p.titulo}.`));
    } finally {
      setBaixando(null);
    }
  };

  return (
    <div className="px-4 py-6 sm:px-8 lg:px-10 lg:py-8">
      <div className="mx-auto flex max-w-[1100px] flex-col gap-6">
        <PageHeader modulo="projetos" />

        {erro && <Alert variant="error">{erro}</Alert>}

        {projetos === null ? (
          <EsqueletoProjetos />
        ) : projetos.length > 0 && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {projetos.map((p) => (
              <CartaoProjeto key={p.id} projeto={p} baixando={baixando === p.id} onBaixar={() => void baixar(p)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
