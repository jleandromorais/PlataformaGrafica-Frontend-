import { linkParaGravarNoPainel } from "../../utils/gravarNoPainel";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertTriangle, ChevronLeft, ChevronRight, RefreshCw, Route } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { classesBotaoIconeDiscreto } from "../../components/ui/estilosBotao";
import { Alert } from "../../components/ui/Alert";
import { brl, num } from "../../utils/format";
import { buscarSelicSR, buscarTrimestreSR, carregarTrimestreSR, getHistoricoSR, getProvaRealSR } from "../../api";
import { mensagemDeErro } from "../../api/client";
import { useManterPeriodoNaUrl, usePeriodoDaUrl } from "../../utils/periodoNaUrl";
import type { SRHistoricoTrimestre, SRLinhaCalculada, SROrigemPR } from "../../types";
import { dicaDe } from "../../utils/glossario";
import { PageHeader } from "../../components/layout/PageHeader";
import { Skeleton } from "../../components/ui/Skeleton";
import { LinhasEsqueleto } from "../../components/ui/EsqueletoTabela";
import { CardFormula } from "../../components/ui/CardFormula";
import { Paginacao } from "../../components/ui/Paginacao";
import { PeriodoClicavel } from "../../components/ui/PeriodoClicavel";
import { useProvaRealDoMes } from "../../components/ui/useProvaRealDoMes";
import { linhaDoMes } from "../../utils/linhaDoMes";
import { usePaginacao } from "../../utils/paginacao";
import { rolarAteCardSeEscondido } from "../../utils/rolagem";
import { dataHora } from "../../utils/format";
import { KpisSR } from "./KpisSR";
import { ProvaRealSR } from "./ProvaRealSR";
import { PRManualDoMes, type PRDoMes } from "./PRManualDoMes";
import { avisosDePR, BOTAO_DIGITAR_PR, idDoCampoPR, chaveDoPRDoMes, mesesDaChave } from "../../utils/prManual";
import { AtalhoDoPR } from "./AtalhoDoPR";
import { rotuloDoTrimestre, trimestreDoFormulario } from "./estadoProva";

const PANEL = "rounded-xl border border-linha bg-panel";
const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
// SR segue o trimestre civil (Jan–Mar …), não o do PMPV/PR (Nov–Jan …).
const TRIMESTRES = ["Jan a Mar", "Abr a Jun", "Jul a Set", "Out a Dez"];

/** Busca da prova real: a chave é "Jan/2026_Mar/2026#versão" (a versão sobe ao salvar, para buscar de novo).
 * Função estável do módulo, como pede o hook. */
const buscarProvaDoTrimestre = (chave: string) => getProvaRealSR(chave.split("#")[0]);

const cor = (v: number) => (v > 0 ? "text-emerald-300" : v < 0 ? "text-red-300" : "text-zinc-300");

function linhaVazia(mes: string): SRLinhaCalculada {
  return { mes, vp: 0, vf: 0, pr: 0, selic_mensal: 0, sr_anterior: 0, diferenca: 0, sr_parcela: 0, sr_selic: 0, total: 0 };
}

/** Refaz a conta de cada mês com os números da linha (a mesma do back); o que vale ao gravar é o do back, no Painel. */
function calcularLocal(linhas: SRLinhaCalculada[]): SRLinhaCalculada[] {
  return linhas.map((l) => {
    const diferenca = l.vp - l.vf;
    const sr_parcela = diferenca * l.pr;
    const sr_selic = sr_parcela * (1 + l.selic_mensal / 100) + l.sr_anterior;
    return { ...l, diferenca, sr_parcela, sr_selic, total: sr_selic };
  });
}

/** Trimestre do PMPV (Nov–Jan, Fev–Abr, Mai–Jul, Ago–Out) que contém o mês. */
function trimestrePMPV(mes: string): string {
  const [m, a] = mes.split("/");
  const idx = MESES.indexOf(m);
  const inicio = (idx - ((idx + 2) % 3) + 12) % 12;
  const anoIni = inicio > idx ? Number(a) - 1 : Number(a);
  const fim = (inicio + 2) % 12;
  return `${MESES[inicio]}/${anoIni} – ${MESES[fim]}/${fim < inicio ? anoIni + 1 : anoIni}`;
}

interface Carregado {
  linhas: SRLinhaCalculada[];
  origemPR: Record<string, SROrigemPR>;
  /** O PR em vigor de cada mês hoje (mesmo quando a tabela mostra o SR gravado, feito com o PR da época). */
  vigente: Record<string, PRDoMes>;
  fonte: "salvo" | "banco";
}

const porMes = (dados: (PRDoMes & { mes: string })[]) => Object.fromEntries(dados.map((d) => [d.mes, d]));

/** Abre o SR já salvo do trimestre; sem ele (ou com `doBanco`), traz VP/VF/PR do banco. */
async function buscarTrimestre(labels: string[], doBanco = false): Promise<Carregado> {
  const salvo = doBanco ? [] : await buscarTrimestreSR(`${labels[0]}_${labels[2]}`).catch(() => []);
  if (salvo.length) {
    const linhas = labels.map((mes, i) => ({ ...linhaVazia(mes), ...(salvo[i] as Partial<SRLinhaCalculada>), mes }));
    // Os números são os do SR salvo; do banco vêm o PR em vigor hoje e a marca do PR manual.
    const hoje = await carregarTrimestreSR(0, labels).catch(() => []);
    return {
      linhas: calcularLocal(linhas),
      origemPR: Object.fromEntries(hoje.filter((d) => d.pr_origem === "manual").map((d) => [d.mes, d.pr_origem])),
      vigente: porMes(hoje),
      fonte: "salvo",
    };
  }
  const dados = await carregarTrimestreSR(0, labels);
  return {
    linhas: calcularLocal(labels.map((mes, i) => ({ ...linhaVazia(mes), ...(dados[i] ?? {}), mes }))),
    origemPR: Object.fromEntries(dados.map((d) => [d.mes, d.pr_origem])),
    vigente: porMes(dados),
    fonte: "banco",
  };
}

type EstadoSelic =
  | { estado: "buscando" }
  | { estado: "ok"; valores: Record<string, number> }
  | { estado: "aberto"; fechaEm: string } // trimestre ainda não fechou
  | { estado: "erro"; mensagem: string };

/** SELIC acumulada de cada mês até o fim do trimestre, calculada pelo backend com os dados do Banco Central. */
function consultarSelic(labels: string[]): Promise<EstadoSelic> {
  return buscarSelicSR(labels).then(
    (s): EstadoSelic => (s.disponivel ? { estado: "ok", valores: s.valores } : { estado: "aberto", fechaEm: s.fecha_em }),
    (e): EstadoSelic => ({ estado: "erro", mensagem: mensagemDeErro(e, "Não foi possível buscar a SELIC no Banco Central.") }),
  );
}

/** Preenche com a SELIC do BC só os meses ainda sem SELIC: valor digitado não é trocado sozinho. */
function preencherSelic(linhas: SRLinhaCalculada[], valores: Record<string, number>): SRLinhaCalculada[] {
  return calcularLocal(linhas.map((l) => (!l.selic_mensal && valores[l.mes] !== undefined ? { ...l, selic_mensal: valores[l.mes] } : l)));
}

const dataBR = (iso: string) => iso.split("-").reverse().join("/");

export default function SRPage() {
  const hoje = new Date();
  // "Fazer agora" do Painel do Ciclo abre no trimestre certo (?trimestre=Abr/2026, 1º mês).
  const daUrl = usePeriodoDaUrl("trimestre");
  const inicio = daUrl && daUrl.mes % 3 === 0 ? daUrl : null;
  const [ano, setAno] = useState(inicio?.ano ?? hoje.getFullYear());
  const [tri, setTri] = useState(inicio ? inicio.mes / 3 : Math.floor(hoje.getMonth() / 3));
  const labels = useMemo(() => [0, 1, 2].map((i) => `${MESES[tri * 3 + i]}/${ano}`), [ano, tri]);
  useManterPeriodoNaUrl("trimestre", labels[0]);
  const trimestreLabel = `${labels[0]}_${labels[2]}`;

  // Histórico de trimestres gravados e o trimestre aberto na prova real (?prova=Jan/2026_Mar/2026).
  // Separado dos parâmetros do Painel do Ciclo (?trimestre=, ?de=ciclo&ciclo=).
  const [params, setParams] = useSearchParams();
  const [historico, setHistorico] = useState<SRHistoricoTrimestre[]>([]);
  const [historicoCarregado, setHistoricoCarregado] = useState(false); // até a 1ª resposta, a tabela mostra o esqueleto
  const [escolhido, setEscolhido] = useState<string | null>(() => params.get("prova"));
  const provaRef = useRef<HTMLElement>(null);
  const [erroHistorico, setErroHistorico] = useState<string | null>(null);

  const carregarHistorico = useCallback(() => {
    getHistoricoSR()
      .then((h) => { setHistorico(h); setErroHistorico(null); })
      .catch((e) => setErroHistorico(mensagemDeErro(e, "Não foi possível carregar o histórico do SR.")))
      .finally(() => setHistoricoCarregado(true));
  }, []);
  useEffect(carregarHistorico, [carregarHistorico]);

  // Aberto na prova real: o escolhido; senão o gravado mais recente; senão o do formulário (mostra "sem SR gravado").
  const aberto = escolhido ?? historico[0]?.trimestre ?? (historicoCarregado ? trimestreLabel : null);
  const prova = useProvaRealDoMes(aberto === null ? null : `${aberto}#0`, buscarProvaDoTrimestre, aberto === null ? undefined : rotuloDoTrimestre(aberto));
  const pag = usePaginacao(historico, { focoIndice: historico.findIndex((h) => h.trimestre === aberto) });
  const dProva = prova.dados && !prova.erro && prova.dados.gravado && prova.dados.linhas.length > 0 ? prova.dados : null;

  // Mantém ?prova=... no endereço: recarregar ou compartilhar o link abre a mesma prova real.
  useEffect(() => {
    if (escolhido === null || params.get("prova") === escolhido) return;
    setParams((p) => { p.set("prova", escolhido); return p; }, { replace: true });
  }, [escolhido, params, setParams]);

  const abrirProva = (chave: string) => {
    setEscolhido(chave);
    rolarAteCardSeEscondido(provaRef.current);
  };

  const [linhasBase, setLinhas] = useState<SRLinhaCalculada[]>(() => labels.map(linhaVazia));
  const [origemBase, setOrigemPR] = useState<Record<string, SROrigemPR>>({});
  const [vigente, setVigente] = useState<Record<string, PRDoMes>>({});
  const [prAberto, setPrAberto] = useState<string | null>(null); // chave do PR com o campo de digitar aberto
  // PR que o analista está digitando, por trimestre da tarifa (chave "Fev - Abr/2026"): só prévia, nada é gravado.
  const [digitados, setDigitados] = useState<Record<string, number>>({});
  const aoDigitarPR = useCallback((chave: string, valor: number | null) => {
    setDigitados((d) => {
      const resto = { ...d };
      if (valor === null) delete resto[chave]; else resto[chave] = valor;
      return resto;
    });
  }, []);
  // O PR digitado entra na conta dos meses da chave, na hora: (VP − VF) × PR × (1 + SELIC) + SR anterior.
  const usaDigitado = (mes: string) => {
    const chave = chaveDoPRDoMes(mes);
    return chave !== null && digitados[chave] !== undefined;
  };
  const linhas = useMemo(
    () => calcularLocal(linhasBase.map((l) => {
      const chave = chaveDoPRDoMes(l.mes);
      return chave !== null && digitados[chave] !== undefined ? { ...l, pr: digitados[chave] } : l;
    })),
    [linhasBase, digitados],
  );
  const origemPR: Record<string, SROrigemPR> = {
    ...origemBase,
    ...Object.fromEntries(labels.filter(usaDigitado).map((mes) => [mes, "digitado" as const])),
  };
  const totalSemDigitado = calcularLocal(linhasBase).reduce((s, l) => s + l.sr_selic, 0);
  const chavesPR = [...new Set(labels.map(chaveDoPRDoMes).filter((c): c is string => c !== null))];
  const [fonte, setFonte] = useState<"salvo" | "banco" | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [selic, setSelic] = useState<EstadoSelic>({ estado: "buscando" });
  // Respostas de um trimestre que o usuário já deixou para trás são descartadas.
  const pedido = useRef(0);

  const total = linhas.reduce((s, l) => s + l.sr_selic, 0);

  const aplicar = (r: Carregado) => {
    setLinhas(r.linhas);
    setOrigemPR(r.origemPR);
    setVigente(r.vigente);
    setFonte(r.fonte);
    setCarregando(false);
  };
  const falhar = (e: unknown) => {
    setLinhas(labels.map(linhaVazia));
    setVigente({});
    setFonte(null);
    setErro(mensagemDeErro(e, "Não foi possível carregar VP/VF/PR do banco para este trimestre."));
    setCarregando(false);
  };

  const aplicarSelic = (n: number, s: EstadoSelic) => {
    if (n !== pedido.current) return;
    setSelic(s);
    if (s.estado === "ok") setLinhas((atuais) => preencherSelic(atuais, s.valores));
  };

  /** Linhas do trimestre e SELIC do BC em paralelo; a SELIC entra depois que as linhas chegam. */
  const carregar = (doBanco = false) => {
    const n = ++pedido.current;
    const selicPromessa = consultarSelic(labels);
    buscarTrimestre(labels, doBanco)
      .then((r) => n === pedido.current && aplicar(r))
      .catch((e) => n === pedido.current && falhar(e))
      .then(() => selicPromessa)
      .then((s) => aplicarSelic(n, s));
  };

  const buscarSelicDeNovo = () => {
    const n = pedido.current;
    setSelic({ estado: "buscando" });
    consultarSelic(labels).then((s) => aplicarSelic(n, s));
  };

  useEffect(() => {
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trimestreLabel]);

  const irPara = (novoAno: number, novoTri: number) => {
    if (novoAno === ano && novoTri === tri) return;
    setCarregando(true);
    setSelic({ estado: "buscando" });
    setErro(null);
    setDigitados({});
    setPrAberto(null);
    setVigente({});
    setAno(novoAno);
    setTri(novoTri);
  };

  const abrirPR = (chave: string) => {
    setPrAberto(chave);
    // Dá tempo de o campo aparecer antes de rolar até ele.
    window.setTimeout(() => document.getElementById(idDoCampoPR(chave))?.focus(), 50);
  };

  /** Depois de digitar (ou apagar) um PR: relê o banco sem desmontar os quadros do PR (a linha "aprovar no Painel"
   * fica na tela) e sem esconder o SR gravado, que continua com o PR da época até ser recalculado. */
  const depoisDoPR = () => {
    setDigitados({});
    setCarregando(true);
    setErro(null);
    carregar();
    carregarHistorico();
  };

  const recarregarDoBanco = () => {
    setDigitados({});
    setCarregando(true);
    setErro(null);
    setSelic({ estado: "buscando" });
    carregar(true);
  };

  const semVP = linhas.filter((l) => !l.vp);
  const faltaPR = avisosDePR(linhas.map((l) => ({ mes: l.mes, pr_origem: origemPR[l.mes] })));
  const prDigitado = linhas.filter((l) => origemPR[l.mes] === "digitado");
  const semPR = linhas.filter((l) => l.vp && !l.pr && !origemPR[l.mes]); // os com origem já estão em `faltaPR`
  // SR anterior igual ao SR do próprio mês = conta o mês duas vezes (erro comum
  // ao copiar a linha "Saldo Remanescente (SELIC)" da planilha para cá).
  const srDuplicado = linhas.filter((l) => {
    const doMes = l.sr_parcela * (1 + l.selic_mensal / 100);
    return l.sr_anterior !== 0 && Math.abs(l.sr_anterior - doMes) <= 0.02 * Math.abs(doMes);
  });
  const selicBC = selic.estado === "ok" ? selic.valores : {};
  const selicDiferente = linhas.filter(
    (l) => l.selic_mensal && selicBC[l.mes] !== undefined && Math.abs(l.selic_mensal - selicBC[l.mes]) > 5e-7,
  );
  const pendencias = semVP.length + faltaPR.length + prDigitado.length + semPR.length + srDuplicado.length + selicDiferente.length;
  return (
    <div className="px-4 py-6 sm:px-8 lg:px-10 lg:py-8">
      <div className="mx-auto flex max-w-[1500px] flex-col gap-6">
        <PageHeader modulo="sr" gravarNoPainel={linkParaGravarNoPainel("sr", labels[0])} />

        {erro && <Alert variant="error" className="whitespace-pre-line">{erro}</Alert>}

        <KpisSR chave={aberto} estado={prova} />

        <section className={`${PANEL} flex flex-wrap items-center gap-4 p-5 sm:p-6`}>
          <div className="flex items-center gap-1">
            <button type="button" aria-label="Ano anterior" onClick={() => irPara(ano - 1, tri)}
              className={classesBotaoIconeDiscreto("sm")}>
              <ChevronLeft size={16} />
            </button>
            <span className="w-14 text-center text-lg font-semibold tabular-nums text-white">{ano}</span>
            <button type="button" aria-label="Próximo ano" onClick={() => irPara(ano + 1, tri)}
              className={classesBotaoIconeDiscreto("sm")}>
              <ChevronRight size={16} />
            </button>
          </div>
          <div role="radiogroup" aria-label="Trimestre" className="flex flex-wrap gap-1 rounded-[28px] bg-white/[0.03] p-1">
            {TRIMESTRES.map((t, i) => (
              <button key={t} type="button" role="radio" aria-checked={tri === i} onClick={() => irPara(ano, i)}
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  tri === i ? "bg-sky-500/20 text-sky-200" : "text-zinc-400 hover:text-zinc-100"}`}>
                {i + 1}º · {t}
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-3">
            {fonte && (
              <span className="text-xs text-zinc-500">
                {fonte === "salvo" ? "Mostrando o SR salvo deste trimestre" : "VP/VF/PR trazidos do banco (ainda não salvo)"}
              </span>
            )}
            <Button variant="ghost" icon={<RefreshCw size={14} />} loading={carregando} onClick={recarregarDoBanco}>
              Recarregar do banco
            </Button>
          </div>
        </section>

        <section aria-labelledby="pr-do-sr-titulo" className={`${PANEL} p-5 sm:p-6`}>
          <h2 id="pr-do-sr-titulo" className="text-base font-semibold text-white">PR usado neste SR — pode digitar à mão</h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            Cada mês usa o PR do trimestre da tarifa em que ele está. O PR digitado vale no lugar do calculado.
          </p>
          <div className="mt-4 grid gap-3 lg:grid-cols-2">
            {carregando && !Object.keys(vigente).length ? <Skeleton className="h-32 w-full" /> : chavesPR.map((chave) => {
              const meses = mesesDaChave(labels, chave);
              const base = linhasBase.find((b) => b.mes === meses[0]);
              return (
                <PRManualDoMes key={chave} chave={chave} meses={meses} vigente={vigente[meses[0]]}
                  prNoSR={fonte === "salvo" ? base?.pr ?? null : null}
                  previaDoSR={{ antes: totalSemDigitado, depois: total }}
                  aberto={prAberto === chave} aoAbrir={(a) => setPrAberto(a ? chave : null)}
                  aoDigitar={aoDigitarPR} aoGravado={depoisDoPR} />
              );
            })}
          </div>
        </section>

        {pendencias > 0 && (
          <Alert variant="warning" titulo="Pontos a conferir antes de gravar o SR no Painel:" itens={[
            ...semVP.map((l) => (
              <><b>{l.mes}</b> sem VP: salve o PMPV de <b>{trimestrePMPV(l.mes)}</b> na tela PMPV.</>
            )),
            ...faltaPR.map((a) => (
              <>
                {a.texto}{" "}
                <Button variant="warning" size="sm" onClick={() => abrirPR(a.chave)} className="mt-1">{BOTAO_DIGITAR_PR}</Button>
              </>
            )),
            ...prDigitado.map((l) => (
              <><b>{l.mes}</b>: PR <b>digitado</b> ({num(l.pr, 4)}), ainda não gravado. A prévia usa esse valor; grave o PR (com motivo) para o SR poder ser gravado no Painel.</>
            )),
            ...semPR.map((l) => <><b>{l.mes}</b> sem PR.</>),
            srDuplicado.length > 0 && (
              <>
                <b>{srDuplicado.map((l) => l.mes).join(", ")}</b>: o "SR trim. anterior" é o próprio SR do mês, então ele está
                sendo somado duas vezes. Esse campo é só para saldo de um trimestre <b>anterior</b>.
              </>
            ),
            selicDiferente.length > 0 && (
              <>
                <b>{selicDiferente.map((l) => l.mes).join(", ")}</b>: a SELIC gravada é diferente da do Banco Central
                ({selicDiferente.map((l) => `${num(l.selic_mensal, 6)}% × ${num(selicBC[l.mes], 6)}%`).join("; ")}).
              </>
            ),
          ]} />
        )}

        {selic.estado === "erro" && (
          <Alert variant="warning">
            {selic.mensagem}
            <Button variant="warning" size="sm" onClick={buscarSelicDeNovo} className="ml-2">
              Tentar de novo
            </Button>
          </Alert>
        )}

        <section className={`${PANEL} overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[44rem] text-sm">
              <thead className="bg-white/[0.03] text-[0.7rem] text-zinc-400">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Mês</th>
                  <th className="px-2 py-3 text-right font-semibold" title={dicaDe("VP")}>VP (m³)</th>
                  <th className="px-2 py-3 text-right font-semibold" title={dicaDe("VF")}>VF (m³)</th>
                  <th className="px-2 py-3 text-right font-semibold">VP − VF</th>
                  <th className="px-2 py-3 text-right font-semibold" title="Parcela de Recuperação (PR) do trimestre em que o mês está, em R$/m³. PR = (SCG com SELIC + SR com SELIC do trimestre apurado) ÷ VP do trimestre do PR">
                    PR (R$/m³)
                  </th>
                  <th className="px-2 py-3 text-right font-semibold">SELIC (%)</th>
                  <th className="px-2 py-3 text-right font-semibold" title="Saldo remanescente de um trimestre anterior, somado ao SR do mês. Vazio se não houver.">
                    <span className="ml-auto block max-w-[5.5rem]">SR trim. anterior</span>
                  </th>
                  <th className="sticky right-0 bg-panel shadow-[-8px_0_8px_-8px_rgba(16,39,89,0.18)] px-3 py-3 text-right font-semibold">SR do mês</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-linha">
                {/* Carregando: uma linha de esqueleto por mês; os campos voltam quando os dados chegam. */}
                {carregando && <LinhasEsqueleto colunas={8} linhas={linhas.length} altura="h-8" texto="Carregando o trimestre…" />}
                {!carregando && linhas.map((l) => {
                  const estimado = origemPR[l.mes] === "estimado";
                  return (
                    <tr key={l.mes}>
                      <td className="px-4 py-2.5 font-semibold text-zinc-100">
                        <span className="flex items-center gap-1.5">
                          {l.mes}
                          {(!l.vp || estimado || !l.pr) && <AlertTriangle size={13} className="text-amber-300" aria-label="Pendência" />}
                        </span>
                      </td>
                      <td className={`px-2 py-2.5 text-right tabular-nums ${l.vp ? "text-zinc-200" : "text-amber-300"}`}>{l.vp ? num(l.vp, 0) : "—"}</td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-zinc-200">{l.vf ? num(l.vf, 2) : "—"}</td>
                      <td className={`px-3 py-2 whitespace-nowrap text-right tabular-nums ${cor(l.diferenca)}`}>{num(l.diferenca)}</td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-zinc-200">
                        <span className={estimado || !l.pr ? "text-amber-300" : ""}>{l.pr ? num(l.pr, 4) : "—"}</span>
                        {estimado && <span className="mt-0.5 block text-right text-[0.7rem] text-amber-300">estimado</span>}
                        {origemPR[l.mes] === "digitado" && <span className="mt-0.5 block text-right text-[0.7rem] text-sky-300">manual (digitado, não gravado)</span>}
                        {origemPR[l.mes] === "manual" && <span className="mt-0.5 block text-right text-[0.7rem] text-sky-300">PR manual</span>}
                        {/* Meses da mesma chave dividem um PR: o botão (leva ao campo lá em cima) fica no 1º. */}
                        <AtalhoDoPR meses={labels} mes={l.mes} origem={origemPR[l.mes]} onAbrir={abrirPR} />
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-zinc-200">
                        <span className={selicDiferente.includes(l) ? "text-amber-300" : ""}>{l.selic_mensal ? num(l.selic_mensal, 6) : "—"}</span>
                        {selicBC[l.mes] !== undefined && l.selic_mensal !== 0 && !selicDiferente.includes(l) && (
                          <span className="mt-0.5 block text-right text-[0.7rem] text-emerald-300/80">Banco Central</span>
                        )}
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-zinc-300">{l.sr_anterior ? num(l.sr_anterior, 2) : "—"}</td>
                      <td className="sticky right-0 bg-panel shadow-[-8px_0_8px_-8px_rgba(16,39,89,0.18)] px-3 py-2 text-right">
                        <span className={`block whitespace-nowrap font-semibold tabular-nums ${cor(l.sr_selic)}`}>{brl(l.sr_selic)}</span>
                        <span className="block whitespace-nowrap text-[0.7rem] tabular-nums text-zinc-500">sem SELIC {brl(l.sr_parcela)}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="border-t border-linha-forte bg-white/[0.02]">
                <tr>
                  <td colSpan={7} className="px-4 py-3 text-right text-sm font-semibold text-zinc-400">
                    SR do trimestre
                  </td>
                  <td className={`sticky right-0 bg-panel shadow-[-8px_0_8px_-8px_rgba(16,39,89,0.18)] px-3 py-3 whitespace-nowrap text-right text-lg font-bold tabular-nums ${cor(total)}`}>
                    {carregando ? <Skeleton className="ml-auto h-6 w-32" /> : brl(total)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="border-t border-linha px-4 py-3 text-xs text-zinc-500">
            SR do mês = (VP − VF) × PR × (1 + SELIC) + SR trim. anterior. SELIC em % acumulada do mês até o fim do trimestre.
            PR = Parcela de Recuperação: (SCG com SELIC + SR com SELIC do trimestre apurado) ÷ VP do trimestre do PR.{" "}
            {selic.estado === "buscando" && "Buscando a SELIC no Banco Central…"}
            {selic.estado === "ok" && "Onde não havia SELIC gravada, a tabela mostra a do Banco Central (mesma conta das planilhas da ARPE)."}
            {selic.estado === "aberto" &&
              `A SELIC deste trimestre só fecha em ${dataBR(selic.fechaEm)}; só então o SR pode ser gravado.`}
          </p>
        </section>

        <p className="text-sm text-zinc-400">
          Esta tela é de consulta. O SR se calcula e se grava no cartão do Painel, com a conferência e a confirmação.{" "}
          <Link to={linkParaGravarNoPainel("sr", labels[0])} className="inline-flex items-center gap-1 font-semibold text-sky-300 underline underline-offset-2 hover:text-sky-200">
            <Route size={13} aria-hidden />Gravar no Painel
          </Link>
          {pendencias > 0 && <span className="ml-2 text-xs text-amber-300">Há {pendencias} ponto(s) a conferir acima.</span>}
        </p>

        {/* Fórmula (vinho) à esquerda, acompanhando a rolagem em xl; prova real do trimestre aberto à direita. */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <CardFormula className="xl:sticky xl:top-6 xl:col-span-5 xl:self-start 2xl:col-span-4"
            descricao="Como o SR do trimestre é calculado."
            tituloAplicada={dProva ? `Com os números de ${rotuloDoTrimestre(dProva.trimestre)}` : undefined}
            aplicada={dProva ? [
              ...dProva.linhas.map((l) => `${l.mes}: (${num(l.vp, 0)} − ${num(l.vf, 2)}) × ${num(l.pr, 4)} × (1 + ${num(l.selic_mensal, 4)}%) + ${num(l.sr_anterior, 2)} = ${num(l.sr_selic_recalculado, 2)}`),
              `SR do trimestre = ${brl(dProva.total_recalculado)}`,
            ] : undefined}
            atualizando={prova.atualizando}
            formula={[
              "SR do mês = (VP − VF) × PR × (1 + SELIC) + SR anterior",
              "SR do trimestre = soma dos 3 meses",
            ]}
            termos={[
              { termo: "SR", explicacao: "Saldo Remanescente: o que ficou por recuperar no trimestre, em reais." },
              { termo: "VP", explicacao: "Volume prospectivo do mês, em m³. Vem do PMPV." },
              { termo: "VF", explicacao: "Volume faturado do mês, em m³. Vem do CGF." },
              { termo: "PR", explicacao: "Parcela de Recuperação, em R$/m³. É o PR do trimestre fiscal que começa 3 meses antes (tela PR)." },
              { termo: "SELIC", explicacao: "Juros do Banco Central, em %, acumulados do mês até o fim do trimestre." },
              { termo: "SR anterior", explicacao: "Saldo de um trimestre anterior, somado ao mês. Fica vazio quando não há." },
            ]}
            regras={[
              "O SR segue o trimestre civil (Jan a Mar, Abr a Jun…), diferente do PMPV e do PR.",
              "Se o VP, o VF, o PR ou a SELIC mudar depois de gravado, o SR gravado fica desatualizado: recalcule no Painel do Ciclo (card SR).",
              "O SR gravado alimenta o cálculo do PR do trimestre seguinte.",
            ]}
          />
          <ProvaRealSR chave={aberto} estado={prova} cardRef={provaRef} className="xl:col-span-7 2xl:col-span-8"
            onUsarNoFormulario={aberto && trimestreDoFormulario(aberto) ? () => {
              const t = trimestreDoFormulario(aberto);
              if (t) irPara(t.ano, t.tri);
            } : undefined} />
        </div>

        <section className={`${PANEL} overflow-hidden`}>
          <div className="border-b border-linha px-5 py-4 sm:px-6">
            <h2 className="text-base font-semibold text-white">SR gravado por trimestre</h2>
            <p className="mt-0.5 text-xs text-zinc-500">Clique num trimestre para ver a prova real dele. O formulário de cima não muda.</p>
          </div>
          {erroHistorico && <Alert variant="error" className="m-4 whitespace-pre-line">{erroHistorico}</Alert>}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-sm">
              <thead className="bg-white/[0.03] text-[0.7rem] text-zinc-400">
                <tr>
                  {["Trimestre", "Total do SR", "Meses", "Gravado em"].map((h, i) => (
                    <th key={h} scope="col" className={`px-4 py-3 font-semibold ${i ? "text-right" : "border-l-[3px] border-l-transparent text-left"}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-linha">
                {!historicoCarregado && <LinhasEsqueleto colunas={4} texto="Carregando o histórico…" />}
                {pag.itensDaPagina.map((h) => {
                  const ativo = h.trimestre === aberto;
                  return (
                    <tr key={h.trimestre} aria-current={ativo ? "true" : undefined}
                      onClick={() => abrirProva(h.trimestre)}
                      className={linhaDoMes(ativo, true)}>
                      <PeriodoClicavel periodo={h.trimestre} rotulo={rotuloDoTrimestre(h.trimestre)} valido ativo={ativo} onAbrir={abrirProva} />
                      <td className={`px-4 py-2.5 text-right font-semibold tabular-nums ${cor(h.total)}`}>{brl(h.total)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-zinc-300">{h.qtd_meses}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-zinc-500">{dataHora(h.data_atualizacao)}</td>
                    </tr>
                  );
                })}
                {historicoCarregado && historico.length === 0 && (
                  <tr><td colSpan={4} className="px-4 py-8 text-center text-zinc-500">Nenhum trimestre gravado ainda.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <Paginacao {...pag} onMudar={pag.setPagina} rotulo={["trimestre", "trimestres"]} />
        </section>
      </div>
    </div>
  );
}
