/** Um PR do trimestre da tarifa dentro da aba SR e do cartão do SR no Painel: mostra o PR em vigor, o que o sistema calcula hoje e deixa o
 * analista DIGITAR o PR (haja ou não PR calculado gravado). Na aba SR o valor digitado entra na prévia da tabela;
 * para valer, é gravado com motivo e confirmação (POST /pr/manual), fica registrado como "manual" (quem, quando,
 * por quê) e pode voltar ao automático. O cálculo do PR é do back (POST /pr/apurar). */
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { PencilLine, Save, Undo2 } from "lucide-react";
import { apurarPR, salvarPRManual, voltarPRAoAutomatico } from "../../api";
import { mensagemDeErro } from "../../api/client";
import { avisarSucesso } from "../../components/ui/avisos";
import { Button } from "../../components/ui/Button";
import { ConfirmarGravacao } from "../../components/ui/ConfirmarGravacao";
import { usePreviaCascata } from "../../components/ui/usePreviaCascata";
import { AFETADOS_DA_TELA } from "../../utils/confirmarGravacao";
import { brl } from "../../utils/format";
import { linkParaGravarPR } from "../../utils/gravarNoPainel";
import { faixaDosMeses } from "../../utils/rotulos";
import {
  AVISO_VOLTAR, BOTAO_DIGITAR_PR, comparacaoComCalculado, idDoCampoPR, lerPRDigitado, mesesDaTarifa, motivoDoPRValido, problemaDoPRDigitado,
  seloDoPR, textoDoPRManual,
} from "../../utils/prManual";
import type { PRApuracao, SROrigemPR } from "../../types";

const CAMPO = "mt-1 w-full rounded-md border border-linha-forte bg-black/20 px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus-visible:border-sky-300";

export interface PRDoMes {
  pr: number;
  pr_origem: SROrigemPR;
  pr_motivo?: string;
  pr_usuario?: string;
  pr_data?: string;
}

export function PRManualDoMes({ chave, meses, vigente, prNoSR, previaDoSR, aberto, aoAbrir, aoDigitar, aoGravado }: {
  /** Trimestre da tarifa do PR, ex.: "Fev - Abr/2026" (um PR vale para os 3 meses dele). */
  chave: string;
  /** Meses deste SR que usam essa chave. */
  meses: string[];
  /** O PR em vigor hoje no banco (undefined: ainda carregando ou não foi possível ler). */
  vigente: PRDoMes | undefined;
  /** PR com que o SR gravado foi calculado, se a tabela mostra o SR gravado; senão null. */
  prNoSR: number | null;
  /** SR do trimestre sem o PR digitado e com ele, onde a tela mostra a prévia (aba SR); o Painel não passa. */
  previaDoSR?: { antes: number; depois: number };
  aberto: boolean;
  aoAbrir: (aberto: boolean) => void;
  /** Chamado a cada valor válido digitado (e com null ao desistir): quem usa põe o valor na prévia. */
  aoDigitar?: (chave: string, valor: number | null) => void;
  /** Depois de gravar ou voltar ao automático: quem usa recarrega os números do banco. */
  aoGravado: () => void;
}) {
  const [texto, setTexto] = useState("");
  const [motivo, setMotivo] = useState("");
  const [voltando, setVoltando] = useState(false);
  const [confirmar, setConfirmar] = useState<"gravar" | "voltar" | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [apuracao, setApuracao] = useState<PRApuracao | "erro" | null>(null);
  const [versao, setVersao] = useState(0);
  const botao = useRef<HTMLButtonElement>(null);
  const { previa, mostrarCascata } = usePreviaCascata("mt-3");

  // O que o sistema calcula hoje para este PR (só lê).
  useEffect(() => {
    let vale = true;
    apurarPR(mesesDaTarifa(chave)).then((a) => vale && setApuracao(a)).catch(() => vale && setApuracao("erro"));
    return () => { vale = false; };
  }, [chave, versao]);

  const faixa = faixaDosMeses(mesesDaTarifa(chave));
  const valor = lerPRDigitado(texto);
  const problema = problemaDoPRDigitado(texto);
  const valido = valor !== null && !problema;
  const manual = vigente?.pr_origem === "manual";
  const gravado = manual || vigente?.pr_origem === "salvo";
  const calc = apuracao === "erro" ? null : apuracao;
  const calculado = calc && !calc.pendencias.length ? calc.pr : null;
  const motivoOk = motivoDoPRValido(motivo);

  const fechar = () => { setTexto(""); setMotivo(""); setVoltando(false); setErro(null); aoDigitar?.(chave, null); aoAbrir(false); };
  const digitar = (t: string) => {
    setTexto(t);
    setErro(null);
    const n = lerPRDigitado(t);
    aoDigitar?.(chave, n !== null && !problemaDoPRDigitado(t) ? n : null);
  };

  const executar = async (acao: () => Promise<void>, falha: string) => {
    setOcupado(true);
    setErro(null);
    try {
      await acao();
      fechar();
      setVersao((v) => v + 1);
      aoGravado();
    } catch (e) {
      setErro(mensagemDeErro(e, falha));
    } finally {
      setOcupado(false);
    }
  };
  const gravar = () => executar(async () => {
    const r = await salvarPRManual(chave, valor!, motivo.trim());
    mostrarCascata(r.cascata);
    avisarSucesso(`PR de ${faixa} gravado à mão`, `${brl(r.pr, 4)}. O SR e o PV só mudam depois que você aprovar no Painel.`);
  }, "Não foi possível gravar o PR digitado.");
  const voltar = () => executar(async () => {
    await voltarPRAoAutomatico(chave, motivo.trim());
    avisarSucesso(`PR digitado de ${faixa} apagado`, AVISO_VOLTAR);
  }, "Não foi possível voltar ao PR automático.");

  return (
    <div className="rounded-lg border border-linha bg-white/[0.02] p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-zinc-100">PR de {faixa}</h3>
        <span className="text-xs text-zinc-500">{meses.length > 1 ? `um PR só para ${meses.join(" e ")}` : `usado no SR de ${meses[0]}`}</span>
      </div>

      {vigente ? (
        <p className="mt-2 flex flex-wrap items-center gap-2">
          <span className="text-xl font-bold tabular-nums text-white">{vigente.pr ? brl(vigente.pr, 4) : "—"}</span>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${manual ? "bg-sky-500/20 text-sky-200" : gravado ? "bg-emerald-400/10 text-emerald-300" : "bg-amber-500/10 text-amber-300"}`}>
            {seloDoPR(vigente.pr_origem)}
          </span>
        </p>
      ) : <p className="mt-2 text-sm text-zinc-500">Não foi possível ler o PR em vigor.</p>}

      {manual && vigente && <p className="mt-1 text-xs text-sky-300">{textoDoPRManual(vigente)}</p>}
      <p className="mt-1 text-xs text-zinc-400">
        {apuracao === null ? "Calculando o PR do sistema…"
          : apuracao === "erro" ? "Não foi possível consultar o PR calculado agora."
          : comparacaoComCalculado(vigente?.pr_origem, vigente?.pr ?? 0, apuracao)}
      </p>
      {gravado && prNoSR !== null && vigente && Math.abs(prNoSR - vigente.pr) > 5e-5 && (
        <p className="mt-1 text-xs text-amber-300">
          O SR gravado deste trimestre foi calculado com PR {brl(prNoSR, 4)}. Para ele usar o PR em vigor, recalcule o SR no Painel.
        </p>
      )}

      {!aberto && !voltando && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="solid" size="sm" icon={<PencilLine size={14} />} onClick={() => aoAbrir(true)}>
            {manual ? "Digitar outro PR manualmente" : BOTAO_DIGITAR_PR}
          </Button>
          {manual && <Button variant="ghost" size="sm" icon={<Undo2 size={14} />} onClick={() => setVoltando(true)}>Voltar ao automático</Button>}
        </div>
      )}

      {aberto && !voltando && (
        <div className="mt-3 space-y-2 text-xs text-zinc-300">
          <label className="block font-semibold">PR de {faixa} (R$/m³)
            <input id={idDoCampoPR(chave)} type="text" inputMode="decimal" autoComplete="off" autoFocus className={CAMPO}
              value={texto} onChange={(e) => digitar(e.target.value)} disabled={ocupado} placeholder="-0,0321" aria-invalid={!!problema} />
          </label>
          <p className={problema ? "text-red-300" : "text-zinc-500"}>
            {problema ?? `Aceita negativo e vírgula; fica com 4 casas. Vale para os 3 meses de ${faixa}.`}
          </p>
          <label className="block font-semibold">Motivo (obrigatório)
            <input type="text" className={CAMPO} value={motivo} onChange={(e) => setMotivo(e.target.value)} disabled={ocupado}
              placeholder="Ex.: valor oficial da Nota Técnica" />
          </label>
          {valido && (
            <p className="text-amber-200">
              {previaDoSR ? `Prévia: a tabela abaixo já usa ${brl(valor, 4)}.` : `Vai usar ${brl(valor, 4)}.`} Nada foi gravado ainda.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="solid" size="sm" ref={botao} icon={<Save size={14} />} disabled={!valido || !motivoOk || ocupado} onClick={() => setConfirmar("gravar")}>
              Conferir e gravar o PR
            </Button>
            <Button variant="ghost" size="sm" disabled={ocupado} onClick={fechar}>Cancelar</Button>
          </div>
        </div>
      )}

      {voltando && (
        <div className="mt-3 space-y-2 text-xs text-zinc-300">
          <p className="text-amber-200">{AVISO_VOLTAR}</p>
          <label className="block font-semibold">Motivo (obrigatório)
            <input type="text" autoFocus className={CAMPO} value={motivo} onChange={(e) => setMotivo(e.target.value)} disabled={ocupado}
              placeholder="Ex.: o PR calculado está certo" />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button variant="solid" size="sm" ref={botao} icon={<Undo2 size={14} />} disabled={!motivoOk || ocupado} onClick={() => setConfirmar("voltar")}>
              Voltar ao automático
            </Button>
            <Button variant="ghost" size="sm" disabled={ocupado} onClick={fechar}>Cancelar</Button>
          </div>
        </div>
      )}

      {erro && <p role="alert" className="mt-2 text-xs text-red-300">{erro}</p>}
      {previa}
      {manual && !previa && (
        <Link to={linkParaGravarPR(mesesDaTarifa(chave)[0])} className="mt-2 inline-block text-xs font-semibold text-sky-300 underline underline-offset-2">
          Conferir PR e PV no Painel
        </Link>
      )}

      <ConfirmarGravacao aberto={confirmar === "gravar"} onFechar={() => setConfirmar(null)} voltarFoco={botao}
        oque={`o PR de ${faixa} (à mão)`} rotuloAcao="Gravar o PR" afeta={AFETADOS_DA_TELA.pr} onConfirmar={() => void gravar()}
        linhas={[
          { rotulo: `PR de ${faixa}`, antes: gravado && vigente ? `${brl(vigente.pr, 4)} (${manual ? "manual" : "calculado"})` : null, depois: valor === null ? "—" : `${brl(valor, 4)} (manual)` },
          ...(previaDoSR ? [{ rotulo: "SR deste trimestre (só prévia: grave no Painel)", antes: brl(previaDoSR.antes), depois: brl(previaDoSR.depois) }] : []),
        ]}>
        {valor !== null && calculado !== null && <p>O sistema calcula {brl(calculado, 4)}; diferença: <b>{brl(valor - calculado, 4)}</b>.</p>}
        <p>Fica registrado como <b>manual</b>, com o seu nome, a data e o motivo: <i>{motivo.trim()}</i>. O cálculo automático não passa por cima dele.</p>
      </ConfirmarGravacao>
      <ConfirmarGravacao aberto={confirmar === "voltar"} onFechar={() => setConfirmar(null)} voltarFoco={botao}
        oque={`o PR de ${faixa} (voltar ao automático)`} rotuloAcao="Voltar ao automático" afeta={AFETADOS_DA_TELA.pr}
        onConfirmar={() => void voltar()}
        linhas={[{ rotulo: `PR de ${faixa}`, antes: vigente ? `${brl(vigente.pr, 4)} (manual)` : null, depois: "sem PR gravado, até você aprovar o calculado" }]}>
        <p>{AVISO_VOLTAR}</p>
        {calculado !== null && <p>Hoje o sistema calcula <b>{brl(calculado, 4)}</b>.</p>}
      </ConfirmarGravacao>
    </div>
  );
}
