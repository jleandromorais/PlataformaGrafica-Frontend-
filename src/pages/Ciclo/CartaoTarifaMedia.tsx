import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getTarifaMedia } from "../../api";
import { Skeleton } from "../../components/ui/Skeleton";
import { classesDoBotao } from "../../components/ui/estilosBotao";
import type { TarifaMedia } from "../../types";
import { composicaoDaTarifa, descreverTarifaMedia, type ParteDaTarifa } from "./tarifaMedia";

/** Conteúdo do passo "Tarifa média" do roteiro do Ciclo: PV gravado + MB e a tarifa, só leitura.
 * Nunca grava e não soma nada: os números vêm de GET /tarifa/media. Sem a rota (back antigo), sobra só a frase
 * que manda para o PMPV. O link "Fechar no PMPV" (o PMPV do trimestre novo) aparece sempre. */
/** A conta da placa oficial, numa linha: rótulo em cima, valor embaixo, + e = entre as partes. */
function ContaDaTarifa({ partes }: { partes: ParteDaTarifa[] }) {
  return (
    <ol aria-label="Composição da tarifa média" className="flex flex-wrap items-end gap-x-3 gap-y-2">
      {partes.map((p) => (
        <li key={p.rotulo} className="flex items-end gap-3">
          {p.operador && <span aria-hidden className="font-display text-lg leading-7 font-extrabold text-rotulo">{p.operador}</span>}
          <span className="flex flex-col">
            <span className="text-xs text-rotulo">{p.rotulo}</span>
            <span className={`font-display text-lg leading-7 tabular-nums ${p.resultado ? "font-extrabold text-white" : "font-semibold text-zinc-300"}`}>
              {p.valor}
            </span>
          </span>
        </li>
      ))}
      <li className="pb-1.5 text-xs text-rotulo">R$/m³</li>
    </ol>
  );
}

export function TarifaMediaDoCiclo({ trimestre, versao, link, semLink = false, pvSalvo }: {
  trimestre: string; versao: number; link: string; semLink?: boolean;
  /** PV gravado do mesmo trimestre (PMPV e PR que o formaram), para mostrar a conta inteira como na placa. */
  pvSalvo?: { pmpv: number; pr: number; pv: number } | null;
}) {
  // O resultado guarda de qual busca veio; se não é a atual, a tela mostra o esqueleto.
  const [res, setRes] = useState<{ id: string; dados: TarifaMedia | null } | null>(null);
  const id = `${trimestre}#${versao}`;
  const dados = res?.id === id ? res.dados : null;
  const carregando = res?.id !== id;

  useEffect(() => {
    let vigente = true; // só a busca mais recente vale (trocar de trimestre durante uma busca)
    getTarifaMedia(trimestre).then((d) => { if (vigente) setRes({ id, dados: d }); });
    return () => { vigente = false; };
  }, [trimestre, id]);

  const fechar = semLink ? null : <Link to={link} className={classesDoBotao("primary", "sm")}>Fechar no PMPV</Link>;

  if (carregando) {
    return (
      <div role="status" className="space-y-2">
        <span className="sr-only">Consultando a tarifa média…</span>
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-4 w-3/5" />
        {fechar}
      </div>
    );
  }
  if (!dados) {
    return (
      <div className="space-y-2">
        <p>Feche a tarifa média na tela PMPV, depois de gravar o PV do trimestre novo.</p>
        {fechar}
      </div>
    );
  }

  const d = descreverTarifaMedia(dados);
  return (
    <div className="space-y-2">
      {d.cruzaAno && (
        <p className="font-rotulo text-xs text-rotulo">O trimestre cruza o ano: uma tarifa para a MB de cada ano. O sistema não escolhe qual vale.</p>
      )}
      <ul className="space-y-1.5">
        {d.linhas.map((l) => {
          const partes = composicaoDaTarifa(pvSalvo, dados.pv_gravado, l);
          return partes ? (
            <li key={l.ano} className="rounded-lg border border-linha bg-white/[0.02] px-4 py-3">
              {d.cruzaAno && <p className="mb-1.5 text-xs text-rotulo">Com a MB de {l.ano}</p>}
              <ContaDaTarifa partes={partes} />
            </li>
          ) : (
          <li key={l.ano} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 rounded-lg border border-linha bg-white/[0.02] px-3 py-2">
            <span className="min-w-0 text-sm text-zinc-300">{l.origem}</span>
            {l.tarifa
              ? <span className="font-rotulo text-xs tabular-nums text-rotulo">Tarifa média <b className="font-display text-base font-extrabold text-white">{l.tarifa}</b></span>
              : <span className="font-rotulo text-xs text-rotulo">sem tarifa</span>}
          </li>
          );
        })}
      </ul>
      {d.motivo && <p className="text-sm text-amber-200">{d.motivo}</p>}
      {d.aviso && <p className="text-xs text-amber-200/90">{d.aviso}</p>}
      <div className="pt-1">{fechar}</div>
    </div>
  );
}
