import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getHistoricoPMPV, getProvaRealPMPV } from "../../api";
import { mensagemDeErro } from "../../api/client";
import { useProvaRealDoMes } from "../../components/ui/useProvaRealDoMes";
import type { PMPVHistoricoLinha } from "../../types";
import { usePaginacao } from "../../utils/paginacao";
import { rolarAteCardSeEscondido } from "../../utils/rolagem";

/** Busca da prova real de uma sessão: a chave é o id da sessão (em texto). Função estável do módulo. */
const buscarProvaDaSessao = (id: string) => getProvaRealPMPV(Number(id));

/** Histórico de sessões do PMPV, a sessão aberta na prova real (?sessao=ID) e a prova real dela. */
export function useHistoricoPMPV(setErro: (msg: string) => void) {
  const [historico, setHistorico] = useState<PMPVHistoricoLinha[]>([]);
  const [historicoCarregado, setHistoricoCarregado] = useState(false); // até a 1ª resposta, a tabela mostra o esqueleto
  // Sessão aberta na prova real (histórico clicável). Vem de ?sessao=ID, senão a mais recente;
  // ao salvar uma sessão nova, a prova real abre nela.
  const [params, setParams] = useSearchParams();
  const [paramsIniciais] = useState(params); // o link do Painel só vale ao abrir a tela
  const [escolhida, setEscolhida] = useState<number | null>(() => Number(params.get("sessao")) || null);
  const pag = usePaginacao(historico, { focoIndice: historico.findIndex((h) => h.id === escolhida) });

  const carregarHistorico = useCallback(() => {
    getHistoricoPMPV().then((h) => {
      setHistorico(h);
      // Sem sessão na URL: abre na mais recente (o histórico vem da mais nova para a mais antiga).
      setEscolhida((atual) => atual ?? h[0]?.id ?? null);
    }).catch((e) => setErro(mensagemDeErro(e, "Não foi possível carregar o histórico do PMPV."))).finally(() => setHistoricoCarregado(true));
  }, [setErro]);

  useEffect(carregarHistorico, [carregarHistorico]);

  // Mantém ?sessao=ID no endereço: recarregar ou compartilhar o link abre a mesma prova real.
  useEffect(() => {
    if (escolhida === null || params.get("sessao") === String(escolhida)) return;
    setParams((p) => { p.set("sessao", String(escolhida)); return p; }, { replace: true });
  }, [escolhida, params, setParams]);

  // Uma busca só da prova real para o 4º destaque, a fórmula preenchida e o card da prova real.
  const prova = useProvaRealDoMes(escolhida === null ? null : String(escolhida), buscarProvaDaSessao, escolhida === null ? undefined : `a sessão nº ${escolhida}`);
  const provaRef = useRef<HTMLElement>(null);
  const abrirSessao = (id: number) => {
    setEscolhida(id);
    rolarAteCardSeEscondido(provaRef.current);
  };

  return { historico, historicoCarregado, escolhida, setEscolhida, pag, carregarHistorico, prova, provaRef, abrirSessao, paramsIniciais };
}
