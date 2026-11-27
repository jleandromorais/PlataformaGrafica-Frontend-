import { useEffect, useState } from "react";
import { getMargemRegulatoria } from "../../api";
import { mensagemDeErro } from "../../api/client";
import type { PMPVMargem } from "../../types";

/** A MB (margem de distribuição) do ano da tela: busca, edição e o valor que entra na tarifa média. */
export function useMargemDoAno(ano: number) {
  // Margem regulatória do ano escolhido: a última resposta, marcada com o ano a que pertence.
  const [respMargem, setRespMargem] = useState<{ ano: number; dados?: PMPVMargem; erro?: string } | null>(null);
  const [editandoMargem, setEditandoMargem] = useState(false);
  const [margemTexto, setMargemTexto] = useState("");
  const [salvandoMargem, setSalvandoMargem] = useState(false);
  const [erroMargem, setErroMargem] = useState<string | null>(null);

  // Busca a margem do ano quando ele muda. Só vale a resposta do ano atual (anti-corrida).
  useEffect(() => {
    if (!(ano >= 2000 && ano <= 2100)) return;
    let vigente = true;
    getMargemRegulatoria(ano)
      .then((dados) => { if (vigente) setRespMargem({ ano, dados }); })
      .catch((e) => { if (vigente) setRespMargem({ ano, erro: mensagemDeErro(e, `Não foi possível buscar a MB (margem de distribuição) de ${ano}.`) }); });
    return () => { vigente = false; };
  }, [ano]);
  const margemDaVez = respMargem?.ano === ano ? respMargem : null;
  const buscandoMargem = ano >= 2000 && ano <= 2100 && !margemDaVez;
  const margem = margemDaVez?.dados ?? null;          // null: carregando, erro ou ano inválido
  const valorMargem = margem?.margem ?? null;         // null: ausente

  return {
    margemDaVez, buscandoMargem, margem, valorMargem, setRespMargem,
    editandoMargem, setEditandoMargem, margemTexto, setMargemTexto,
    salvandoMargem, setSalvandoMargem, erroMargem, setErroMargem,
  };
}
