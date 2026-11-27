import { useCallback, useEffect, useRef, useState } from "react";
import { getPVTrimestre } from "../../api";

/** O PR salvo (tela PR) do trimestre/ano da tela, que é a Conta Gráfica do PMPV. `invalidarResultado`
 * é chamada quando o PR muda, porque o PMPV calculado com o PR antigo ficou velho. */
export function usePRDoTrimestre(trimestre: string, ano: number, invalidarResultado: () => void) {
  const [carregadoPara, setCarregadoPara] = useState<string | null>(null);   // "Ago - Out/2026" quando o PR dele já foi buscado
  /** PR salvo no banco (tela PR) para o trimestre/ano escolhidos; null = ainda não há. Não é editável. */
  const [prSalvo, setPrSalvo] = useState<number | null>(null);
  const buscaPR = useRef(0);
  const prBase = useRef<{ valor: number | null } | null>(null); // PR de quando o rascunho foi guardado (só até a 1ª carga do PR)

  const origemCG: "carregando" | "salvo" | "ausente" =
    carregadoPara !== `${trimestre}/${ano}` ? "carregando" : prSalvo !== null ? "salvo" : "ausente";

  // A Conta Gráfica do PMPV é o PR do mesmo trimestre (PV = PMPV + PR), sempre o salvo no banco
  // pela tela PR — não se digita. Busca de novo quando o trimestre/ano mudam e sempre que a janela
  // volta ao foco (ex.: o PR foi salvo em outra aba).
  const atualizarPR = useCallback((troca: boolean) => {
    if (!trimestre || !(ano >= 2000 && ano <= 2100)) return;
    const busca = ++buscaPR.current;
    const chave = `${trimestre}/${ano}`;
    getPVTrimestre(trimestre, ano)
      .then((d) => {
        if (busca !== buscaPR.current) return; // o usuário já trocou de trimestre
        const pr = Number(d.pr) || null;
        // Na 1ª carga depois de restaurar o rascunho, o "antes" é o PR de quando ele foi guardado
        // (a tela começa com prSalvo null, o que apagaria o resultado restaurado à toa).
        const base = prBase.current;
        prBase.current = null;
        setPrSalvo((atual) => {
          if ((base ? base.valor : atual) !== pr) invalidarResultado();   // o PR mudou: o resultado calculado ficou velho
          return pr;
        });
        if (troca) setCarregadoPara(chave);
      })
      .catch(() => {
        if (busca !== buscaPR.current || !troca) return;
        setPrSalvo(null);
        setCarregadoPara(chave);
      });
  }, [trimestre, ano, invalidarResultado]);

  useEffect(() => {
    atualizarPR(true);
    const aoVoltar = () => { if (document.visibilityState === "visible") atualizarPR(false); };
    window.addEventListener("focus", aoVoltar);
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      window.removeEventListener("focus", aoVoltar);
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [atualizarPR]);

  return { carregadoPara, prSalvo, prBase, origemCG };
}
