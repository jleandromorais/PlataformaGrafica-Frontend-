/** SR (Saldo Remanescente) do trimestre apurado do Painel do Ciclo.
 *
 * O Painel busca sozinho o VP (PMPV), o VF (CGF), o PR (módulo PR) e a SELIC (Banco Central),
 * monta o SR e mostra onde ele diverge do gravado. Nada é gravado até o analista confirmar:
 * o botão Gravar sempre pede confirmação e, havendo divergência, diz isso com todas as letras
 * (mesmo aviso do Processar). Os números vêm do backend (POST /sr/trimestre/proposta);
 * aqui só se mostra, se compara com o gravado e se grava pelo mesmo caminho da tela /sr. */
import { usePreviaCascata } from "../../components/ui/usePreviaCascata";
import { useRef, useState } from "react";
import { Calculator, PencilLine, Save } from "lucide-react";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { EsqueletoBlocos } from "../../components/ui/EsqueletoBlocos";
import { ConfirmarGravacao } from "../../components/ui/ConfirmarGravacao";
import { AFETADOS_DA_TELA } from "../../utils/confirmarGravacao";
import { avisarSucesso } from "../../components/ui/avisos";
import { faixaDosMeses } from "../../utils/rotulos";
import { propostaSRTrimestre, salvarTrimestreSR } from "../../api";
import { mensagemDeErro } from "../../api/client";
import { brl, num } from "../../utils/format";
import { textoPRAutomatico } from "../../utils/prAutomatico";
import {
  camposDiferentes, faixaDoTrimestre, mesesDivergentes, motivosDoMes, rotuloDoPR, tituloDaDivergencia,
} from "../../utils/propostaSR";
import type { SRProposta, SRPropostaLinha, SituacaoCiclo } from "../../types";
import { avisoSelicAberta } from "./proximoPasso";
import { PRManualDoMes } from "../SR/PRManualDoMes";
import { avisosDePR, BOTAO_DIGITAR_PR, bloqueiosForaDoPR, chavesDePRDoSR, idDoCampoPR } from "../../utils/prManual";
import { AtalhoDoPR } from "../SR/AtalhoDoPR";

const PANEL = "rounded-xl border border-linha bg-panel";
const tarifa = (v: number) => brl(v, 4);

export function SRDoTrimestre({ meses, selic, onGravado }: {
  /** Os 3 meses do trimestre apurado do Painel, ex.: ["Jan/2026", "Fev/2026", "Mar/2026"]. */
  meses: string[];
  /** SELIC da situação do ciclo (GET /ciclo/situacao); ausente no back antigo. */
  selic?: SituacaoCiclo["selic"];
  /** Depois de gravar: o Painel recarrega as etapas. */
  onGravado: () => void;
}) {
  const faixa = faixaDoTrimestre(meses);
  const selicAberta = avisoSelicAberta(selic);
  const [proposta, setProposta] = useState<SRProposta | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [gravando, setGravando] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [avisoPR, setAvisoPR] = useState<string | null>(null);
  const ultimaBusca = useRef(0);
  const botaoGravar = useRef<HTMLButtonElement>(null);
  const [prAberto, setPrAberto] = useState<string | null>(null); // chave do PR com o campo de digitar aberto
  const abrirPR = (chave: string) => {
    setPrAberto(chave);
    // Dá tempo de o campo aparecer antes de ir até ele.
    window.setTimeout(() => document.getElementById(idDoCampoPR(chave))?.focus(), 50);
  };

  /** Pede a proposta ao backend. `manterMensagens`: depois de gravar, a frase de sucesso fica na tela. */
  const calcular = async (manterMensagens = false) => {
    const busca = ++ultimaBusca.current;
    if (!manterMensagens) { setSucesso(null); setAvisoPR(null); }
    setErro(null);
    setCarregando(true);
    try {
      const p = await propostaSRTrimestre(meses);
      if (busca === ultimaBusca.current) setProposta(p);
      return p;
    } catch (e) {
      if (busca === ultimaBusca.current) setErro(mensagemDeErro(e, `Não foi possível calcular o SR de ${faixa}.`));
    } finally {
      if (busca === ultimaBusca.current) setCarregando(false);
    }
  };

  const { previa, mostrarCascata } = usePreviaCascata("mt-4"); // PR e PV não são regravados sozinhos: o analista aprova a prévia
  const gravar = async () => {
    if (!proposta || !proposta.pode_gravar) return;
    setErro(null);
    setGravando(true);
    try {
      // Mesmos campos e mesma chamada da tela /sr: o back regrava o PR e o PV do trimestre seguinte.
      const linhas = proposta.linhas.map(({ mes, vp, vf, pr, selic_mensal, sr_anterior, diferenca, sr_parcela, sr_selic, total }) =>
        ({ mes, vp, vf, pr, selic_mensal, sr_anterior, diferenca, sr_parcela, sr_selic, total }));
      const salvo = await salvarTrimestreSR(meses, meses[meses.length - 1], linhas);
      mostrarCascata(salvo.cascata);
      const pr = textoPRAutomatico(salvo.pr_automatico);
      setSucesso(`SR de ${faixa} gravado. Total = ${brl(salvo.total)}.${pr?.ok ? ` ${pr.texto}` : ""}`);
      setAvisoPR(pr && !pr.ok ? pr.texto : null);
      // Só cita o PR/PV no aviso quando o back confirmou que atualizou; a pendência fica no aviso amarelo.
      avisarSucesso(`SR de ${faixaDosMeses(meses)} gravado`, `Total = ${brl(salvo.total)}.${pr?.ok ? ` ${pr.texto}` : ""}`);
      onGravado();
      await calcular(true); // a proposta passa a mostrar o gravado novo
    } catch (e) {
      setErro(mensagemDeErro(e, "Não foi possível gravar o SR do trimestre."));
    } finally {
      setGravando(false);
    }
  };

  /** Depois de digitar (ou apagar) um PR: refaz a proposta, que é o que libera o "Gravar". */
  const depoisDoPR = () => {
    setSucesso(null);
    onGravado();
    void calcular(true);
  };

  const faltaPR = proposta ? avisosDePR(proposta.linhas) : [];
  /** Antes de calcular, o botão calcula e já abre o campo do 1º PR que falta. */
  const calcularEDigitar = async () => {
    const p = await calcular();
    if (p) abrirPR(avisosDePR(p.linhas)[0]?.chave ?? chavesDePRDoSR(p.linhas)[0].chave);
  };
  const divergentes = proposta ? mesesDivergentes(proposta) : [];
  const motivosPorMes = proposta ? proposta.linhas.filter((l) => motivosDoMes(l).length > 0) : [];

  return (
    <section aria-labelledby="sr-ciclo-titulo" className={`${PANEL} p-5 sm:p-6`}>
      <h2 id="sr-ciclo-titulo" className="font-display text-lg font-extrabold leading-6 tracking-[-0.01em] text-white">SR — Saldo Remanescente de {meses[0]} a {meses[meses.length - 1]}</h2>
      <p className="mt-1 font-rotulo text-xs text-rotulo">
        VP do PMPV, VF do CGF, PR e SELIC do Banco Central.
      </p>

      {selicAberta && (
        <Alert variant="warning" className="mt-4">
          <p><b>{selicAberta.texto}</b></p>
          {selicAberta.detalhe && <p className="mt-1">{selicAberta.detalhe}</p>}
        </Alert>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="primary" icon={<Calculator size={15} />} loading={carregando} onClick={() => void calcular()}>
          {proposta ? `Calcular de novo o SR de ${faixa}` : `Calcular SR de ${faixa}`}
        </Button>
        {!proposta && (
          <Button variant="ghost" icon={<PencilLine size={15} />} disabled={carregando} onClick={() => void calcularEDigitar()}>
            {BOTAO_DIGITAR_PR}
          </Button>
        )}
      </div>

      {erro && <Alert variant="error" className="mt-4 whitespace-pre-line">{erro}</Alert>}
      {sucesso && <Alert variant="success" className="mt-4">{sucesso}</Alert>}
      {avisoPR && <Alert variant="warning" className="mt-4 whitespace-pre-line">{avisoPR}</Alert>}
      {previa}

      {/* Enquanto a proposta carrega pela primeira vez: esqueleto no formato da tabela. */}
      <div aria-live="polite" aria-busy={carregando}>
        {carregando && !proposta && <EsqueletoBlocos blocos={["h-8", "h-8", "h-8", "h-8", "h-10"]} texto={`Calculando o SR de ${faixa}…`} />}
      </div>

      {proposta && (
        <div className={`mt-5 transition-opacity ${carregando ? "opacity-50" : ""}`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[46rem] text-sm tabular-nums">
              <caption className="sr-only">SR de {faixa}, mês a mês, com o que está gravado hoje quando é diferente</caption>
              <thead className="text-xs text-zinc-400">
                <tr className="border-b border-white/[0.07]">
                  <th scope="col" className="py-2 pr-3 text-left font-semibold">Mês</th>
                  <th scope="col" className="px-2 py-2 text-right font-semibold">VP (m³)</th>
                  <th scope="col" className="px-2 py-2 text-right font-semibold">VF (m³)</th>
                  <th scope="col" className="px-2 py-2 text-right font-semibold">VP − VF</th>
                  <th scope="col" className="px-2 py-2 text-right font-semibold">PR (R$/m³)</th>
                  <th scope="col" className="px-2 py-2 text-right font-semibold">SELIC</th>
                  <th scope="col" className="px-2 py-2 text-right font-semibold">SR anterior</th>
                  <th scope="col" className="py-2 pl-2 text-right font-semibold">SR do mês</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {proposta.linhas.map((l) => (
                  <LinhaDoMes key={l.mes} l={l} meses={proposta.labels_meses} onAbrirPR={abrirPR} />
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-white/[0.12] font-semibold">
                  <th scope="row" colSpan={7} className="py-2 pr-3 text-left text-zinc-200">Total do SR (novo)</th>
                  <td className="py-2 pl-2 text-right text-sky-200">{brl(proposta.total)}</td>
                </tr>
                {proposta.total_gravado !== null && (
                  <>
                    <tr>
                      <th scope="row" colSpan={7} className="py-1 pr-3 text-left font-normal text-zinc-400">Total gravado hoje</th>
                      <td className="py-1 pl-2 text-right text-zinc-300">{brl(proposta.total_gravado)}</td>
                    </tr>
                    {proposta.diferenca_total !== null && (
                      <tr>
                        <th scope="row" colSpan={7} className="py-1 pr-3 text-left font-normal text-zinc-400">Diferença</th>
                        <td className={`py-1 pl-2 text-right ${Math.abs(proposta.diferenca_total) > 0.005 ? "font-semibold text-amber-300" : "text-zinc-300"}`}>
                          {brl(proposta.diferenca_total)}
                        </td>
                      </tr>
                    )}
                  </>
                )}
              </tfoot>
            </table>
          </div>

          {/* Um alerta só por vez: o que impede de gravar, depois a divergência, depois o aviso da SELIC. */}
          {!proposta.bloqueios.length && !divergentes.length && !proposta.selic.disponivel && proposta.selic.mensagem && (
            <Alert variant="warning" className="mt-4 whitespace-pre-line">{proposta.selic.mensagem}</Alert>
          )}
          {proposta.selic.disponivel && (
            <p className="mt-2 text-xs text-zinc-500">SELIC: {proposta.selic.fonte}.</p>
          )}

          {proposta.bloqueios.length > 0 && (
            <Alert variant="error" className="mt-4" titulo="Não dá para gravar ainda:"
              itens={[
                ...faltaPR.map((a) => (
                  <>
                    {a.texto}{" "}
                    <Button variant="solid" size="sm" icon={<PencilLine size={13} />} onClick={() => abrirPR(a.chave)} className="mt-1">
                      {BOTAO_DIGITAR_PR}
                    </Button>
                  </>
                )),
                ...bloqueiosForaDoPR(proposta.bloqueios, proposta.linhas),
              ]} />
          )}

          <div className="mt-4">
            <h3 className="text-sm font-semibold text-white">PR usado neste SR — pode digitar à mão</h3>
            <div className="mt-2 grid gap-3 lg:grid-cols-2">
              {chavesDePRDoSR(proposta.linhas).map(({ chave, meses: usam, linha }) => (
                <PRManualDoMes key={chave} chave={chave} meses={usam} vigente={linha} prNoSR={linha.gravado?.pr ?? null}
                  aberto={prAberto === chave} aoAbrir={(a) => setPrAberto(a ? chave : null)} aoGravado={depoisDoPR} />
              ))}
            </div>
          </div>

          {/* Antes de gravar: divergência é dita com todas as letras, e quem decide é o analista. */}
          {!proposta.bloqueios.length && divergentes.length > 0 ? (
            <Alert variant="warning" className="mt-4" titulo={tituloDaDivergencia(divergentes.length)}
              itens={motivosPorMes.map((l) => <><b>{l.mes}</b>: {motivosDoMes(l).join("; ")}.</>)}>
              <p>Se você gravar agora, será gravado <b>com a divergência</b>. Cabe ao analista analisar os dados antes de gravar.</p>
            </Alert>
          ) : null}

          <div className="mt-4">
            <Button variant="solid" ref={botaoGravar} onClick={() => setConfirmar(true)}
              disabled={!proposta.pode_gravar || gravando || carregando}>
              {gravando ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden /> : <Save size={15} aria-hidden />}
              {gravando ? "Gravando…" : `Gravar o SR de ${faixa}`}
            </Button>
          </div>

          <ConfirmarGravacao aberto={confirmar} onFechar={() => setConfirmar(false)} voltarFoco={botaoGravar}
            oque={`o SR de ${faixa}`} rotuloAcao="Gravar o SR" afeta={AFETADOS_DA_TELA.sr} onConfirmar={gravar}
            diverge={divergentes.length > 0}
            motivos={divergentes.length > 0 ? [`Há divergência em ${divergentes.length === 1 ? "1 mês" : `${divergentes.length} meses`}: ${divergentes.join(", ")}.`] : undefined}
            linhas={[{ rotulo: `SR de ${faixa}`, antes: proposta.total_gravado === null ? null : brl(proposta.total_gravado), depois: brl(proposta.total) }]} />
        </div>
      )}
    </section>
  );
}

/** Uma linha do mês; abaixo dela, em âmbar, o gravado nas colunas que diferem e os alertas do mês. */
function LinhaDoMes({ l, meses, onAbrirPR }: { l: SRPropostaLinha; meses: string[]; onAbrirPR: (chave: string) => void }) {
  const dif = new Set<string>(camposDiferentes(l));
  const g = l.gravado;
  const origemPR = rotuloDoPR(l.pr_chave);
  /** Valor gravado pequeno, em âmbar, só quando a coluna difere. */
  const gravado = (campo: string, texto: string | null) =>
    dif.has(campo) && texto ? <span className="block text-xs font-normal text-amber-300">gravado: {texto}</span> : null;

  return (
    <tr className="align-top">
      <th scope="row" className="py-2 pr-3 text-left font-medium text-zinc-100">{l.mes}</th>
      <td className="px-2 py-2 text-right text-zinc-200">{num(l.vp, 2)}{g && gravado("vp", num(g.vp, 2))}</td>
      <td className="px-2 py-2 text-right text-zinc-200">{num(l.vf, 2)}{g && gravado("vf", num(g.vf, 2))}</td>
      <td className="px-2 py-2 text-right text-zinc-300">{num(l.diferenca, 2)}</td>
      <td className="px-2 py-2 text-right text-zinc-200">
        {tarifa(l.pr)}
        {g && gravado("pr", tarifa(g.pr))}
        {(origemPR || l.pr_origem !== "salvo") && (
          <span className={`block text-xs font-normal ${l.pr_origem === "salvo" ? "text-zinc-500" : l.pr_origem === "manual" ? "text-sky-300" : "text-amber-300"}`}>
            {l.pr_origem === "ausente" ? "PR ausente" : l.pr_origem === "manual" ? "PR manual" : `${origemPR}${l.pr_origem === "estimado" ? " (estimado)" : ""}`}
          </span>
        )}
        <AtalhoDoPR meses={meses} mes={l.mes} origem={l.pr_origem} onAbrir={onAbrirPR} />
      </td>
      <td className="px-2 py-2 text-right text-zinc-200">{num(l.selic_mensal, 4)}%{g && gravado("selic_mensal", `${num(g.selic_mensal, 4)}%`)}</td>
      <td className="px-2 py-2 text-right text-zinc-300">{brl(l.sr_anterior)}{g && gravado("sr_anterior", brl(g.sr_anterior))}</td>
      <td className="py-2 pl-2 text-right font-semibold text-zinc-100">{brl(l.sr_selic)}{g && gravado("sr_selic", brl(g.sr_selic))}</td>
    </tr>
  );
}
