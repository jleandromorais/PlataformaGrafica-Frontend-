/** S3 — "Processar" do Painel do Ciclo: envia a pasta do trimestre para cada etapa-mês
 * com os mesmos /processar e /salvar das telas, mostra o resultado e só grava o que o
 * usuário confirmar. Auditoria, CGF, RET e RP. Specs: _bmad-output/specs/
 * spec-puxar-tudo-processar e spec-processar-parte2-cgr. */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Label, ProgressBar } from "@heroui/react";
import { Link } from "react-router-dom";
import { AlertTriangle, ArrowUpRight, CheckCircle2, CircleDashed, Loader2, XCircle } from "lucide-react";
import {
  calcularCGFRs, getPMPVMensal, getProvaRealRP, processarCGF, processarConcilia, processarRET,
  previaCascata, salvarAuditoria, salvarCGF, salvarConcilia, salvarRET,
} from "../../api";
import { usePreviaCascata } from "../../components/ui/usePreviaCascata";
import type { Cascata } from "../../types";
import { auditarMes } from "./auditoriaDoMes";
import {
  avisosDasQueChegaram, digitadasAoGravar, digitadasDaLinha, gravadoDaPasta, rotuloDaEscolhaDigitadas, temDiferenca,
  textoDasDigitadasFora, valorComDigitadas,
} from "./digitadasDoProcessar";
import { ModalAviso } from "../../components/ui/ModalAviso";
import { avisarAtencao, avisarErro, avisarSucesso } from "../../components/ui/avisos";
import { faixaDosMeses } from "../../utils/rotulos";
import { AFETADOS_DOS_MODULOS, textoDepoisDeGravar } from "../../utils/confirmarGravacao";
import { Alert } from "../../components/ui/Alert";
import { mensagemDeErro, vazioSe404 } from "../../api/client";
import { brl, num } from "../../utils/format";
import { explicarDiferencaDoRP, frasesDaDiferenca } from "../../utils/notaDaDiferenca";
import { COLUNAS_PADRAO_CGF } from "../../utils/cgfColunas";
import { linkDoCiclo } from "../../utils/periodoNaUrl";
import { esquecer, guardar } from "../../utils/lembrar";
import { abrirArquivo, type ArquivoDaPastaCiclo } from "../../utils/pasta";
import {
  NOMES_ETAPA, arquivosDaCelula, classificar, empresasSoPdf, envioDaAuditoria, envioDaPastaDoMes,
  type ArquivoClassificado, type Etapa,
} from "../../utils/pastaCiclo";
import type {
  AuditoriaDiferencas, AuditoriaHistoricoLinha, AuditoriaResultado, CGFHistoricoLinha, CGFProcessarResponse,
  ConciliaHistoricoLinha, ConciliaResultado, RETHistoricoLinha, RETResultado,
} from "../../types";
import { Button } from "../../components/ui/Button";
import { percentualDoProgresso, textoDoProgresso, type Progresso } from "./progressoDoProcessar";

type Estado = "pronta" | "bloqueada" | "vazia" | "processando" | "processada" | "erro" | "gravando" | "gravada";

/** Status do backend para a despesa que já está no RET (vale 0 no RP de propósito). */
const JA_NO_RET = "JA_NO_RET";

/** RP: um .zip só pode ir se o caminho disser se é receita ou despesa; senão o
 * backend contaria tudo como despesa (só o TOP vira receita pelo nome). */
const zipSemCategoria = (caminho: string) =>
  !/receita|despesa|(^|[^a-z])top([^a-z]|$)/.test(caminho.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase());

interface Celula {
  etapa: Etapa;
  periodo: string;
  arquivos: ArquivoClassificado[];
  gravado: number | null;     // valor já salvo (R$), se houver
  estado: Estado;
  motivo?: string;
  avisos: string[];
  escolhida: boolean;
  valor?: number;             // resultado do processamento (R$)
  detalhe?: string;
  cgf?: { r: CGFProcessarResponse; pmpv: number };
  ret?: RETResultado;
  auditoria?: AuditoriaResultado;
  concilia?: ConciliaResultado;
  soPdf?: string[];           // Auditoria: empresas só com PDF (lidas por OCR)
  diferencas?: AuditoriaDiferencas; // Auditoria: onde difere das notas gravadas
  digitadas?: { qtd: number; cgr: number }; // Auditoria: notas incluídas à mão no mês (não vêm na pasta)
  manterDigitadas?: boolean;  // escolha do analista: elas entram no CGR ao gravar? (ausente = sim)
  errosBack?: string[];       // frases de erro que o back devolveu (campo `erros`), já com etapa, mês e valores
  notasDaDiferenca?: string[]; // RP: quais notas explicam o processado ≠ gravado (ex.: a mesma nota em duas pastas)
}

type Fase = "previa" | "processando" | "revisao" | "gravando" | "fim";

/** Prévia guardada no navegador (o Painel a traz de volta depois de recarregar). */
export interface Retomada { celulas: Celula[]; fase: Fase }

/** O que estava no meio do caminho ao recarregar volta um passo: "processando" não
 * terminou (processa de novo) e "gravando" não se sabe se gravou (confira e grave de novo). */
function retomada(r: Retomada): Retomada {
  const celulas = r.celulas.map((c): Celula =>
    c.estado === "processando" ? { ...c, estado: "pronta" } : c.estado === "gravando" ? { ...c, estado: "processada" } : c);
  if (r.fase !== "processando" && r.fase !== "gravando") return { celulas, fase: r.fase };
  return { celulas, fase: celulas.some((c) => c.estado === "processada") ? "revisao" : "previa" };
}

/** Linha que pede o olho do analista antes de gravar: erro, bloqueio, aviso, ou valor
 * processado diferente do gravado (mais de R$ 1). O aviso leva à tela da etapa no mesmo mês. */
function precisaAtencao(c: Celula) {
  if (c.estado === "erro" || c.estado === "bloqueada") return true;
  if (c.estado !== "processada" && c.estado !== "gravada") return false;
  const difere = c.gravado !== null && c.valor !== undefined && Math.abs(c.valor - c.gravado) > 1;
  return difere || c.avisos.length > 0 || !!c.diferencas || (c.etapa === "conciliacao" && !c.escolhida);
}

/** Texto "valor processado X difere do gravado Y" (diferença de mais de R$ 1), ou "" se bate. */
function textoValorDivergente(c: Celula): string {
  if (c.gravado === null || c.valor === undefined || Math.abs(c.valor - c.gravado) <= 1) return "";
  return `valor processado ${brl(c.valor)} difere do gravado ${brl(c.gravado)}`;
}

/** Por que esta etapa-mês tem DIVERGÊNCIA (lista vazia: sem divergência). É o que o analista precisa
 * ler antes de gravar: o valor processado difere do já gravado, há notas ou empresas diferentes, ou o
 * processamento trouxe avisos (PDF não lido, devoluções zeradas…). Só descreve: não bloqueia nada. */
function motivosDeDivergencia(c: Celula): string[] {
  const m: string[] = [];
  const v = textoValorDivergente(c);
  if (v) m.push(v);
  if (c.notasDaDiferenca?.length) m.push(`a diferença vem de: ${c.notasDaDiferenca.join("; ")}`);
  if (c.diferencas) m.push("há notas ou empresas diferentes do gravado (veja “Onde está” na tabela)");
  if (c.avisos.length) m.push(c.avisos.length === 1 ? "1 aviso do processamento" : `${c.avisos.length} avisos do processamento`);
  return m;
}

/** Tira frases repetidas (o mesmo erro pode vir em mais de uma resposta). */
const unicos = (l: string[]) => [...new Set(l)];

/** RP lido ≠ RP gravado: diz QUAL nota explica a diferença (a mesma nota em duas pastas, uma nota nova, um valor
 * que mudou). Sem RP gravado, ou se a conta das notas gravadas não puder ser aberta, não diz nada. */
async function notasDaDiferencaDoRP(c: Celula, r: ConciliaResultado): Promise<string[]> {
  if (c.gravado === null || Math.abs(r.totais.rp - c.gravado) <= 1) return [];
  try {
    const prova = await getProvaRealRP(c.periodo);
    if (!prova.tem_itens) return [];
    return frasesDaDiferenca(explicarDiferencaDoRP(r.itens, prova.itens, r.totais.rp - c.gravado, prova.taxa), brl);
  } catch {
    return []; // é só uma pista a mais: sem ela, o aviso de divergência continua valendo
  }
}

const chaveDe = (c: Celula) => `${c.etapa}|${c.periodo}`;
const rotuloDe = (c: Celula) => `${NOMES_ETAPA[c.etapa].split(" (")[0]} · ${c.periodo}`;

const ORDEM: Etapa[] = ["auditoria", "cgf", "ret", "conciliacao"];
const NOME_CURTO: Record<Etapa, string> = { auditoria: "Auditoria", cgf: "CGF", ret: "RET", conciliacao: "RP" };
const ROTA: Record<Etapa, string> ={ auditoria: "/auditoria", cgf: "/cgf", ret: "/ret", conciliacao: "/conciliacao" };

const ICONE: Partial<Record<Estado, ReactNode>> = {
  processando: <Loader2 size={15} className="animate-spin text-sky-300" aria-label="Processando" />,
  gravando: <Loader2 size={15} className="animate-spin text-sky-300" aria-label="Gravando" />,
  processada: <CheckCircle2 size={15} className="text-sky-300" aria-label="Processada" />,
  gravada: <CheckCircle2 size={15} className="text-emerald-400" aria-label="Gravada" />,
  erro: <XCircle size={15} className="text-red-300" aria-label="Erro" />,
  bloqueada: <AlertTriangle size={15} className="text-amber-300" aria-label="Bloqueada" />,
};

/** Estados em que a etapa-mês terminou a vez dela: o ícone entra com um fade curto (só se mudou nesta sessão). */
const FINAIS: Estado[] = ["processada", "gravada", "erro", "bloqueada"];

export function ProcessarTrimestre({
  meses, caminhos, arquivos, memoria, retomar, semArquivos, auditoria, cgf, ret, concilia, onGravado, onFechar,
}: {
  meses: string[];
  caminhos: string[];
  arquivos: Map<string, ArquivoDaPastaCiclo>;
  memoria: string;            // chave da prévia no navegador (utils/lembrar)
  retomar: Retomada | null;   // prévia guardada de antes de recarregar
  semArquivos: boolean;       // pasta lembrada sem permissão: não há o que enviar
  auditoria: AuditoriaHistoricoLinha[];
  cgf: CGFHistoricoLinha[];
  ret: RETHistoricoLinha[];
  concilia: ConciliaHistoricoLinha[];
  onGravado: () => void;
  onFechar: () => void;
}) {
  const ano = Number(meses[0].split("/")[1]);
  const reconhecidos = useMemo(
    () => caminhos.map((c) => classificar(c, ano)).filter((x): x is ArquivoClassificado => !!x),
    [caminhos, ano],
  );
  const [inicio] = useState(() => (retomar ? retomada(retomar) : null));
  const [celulas, setCelulas] = useState<Celula[]>(() => inicio?.celulas ??
    ORDEM.flatMap((etapa) => meses.map((periodo): Celula => {
      const { pastas, zipsSoltos } = arquivosDaCelula(reconhecidos, etapa, periodo);
      const lista = [...pastas, ...zipsSoltos];
      const salvo = etapa === "auditoria" ? auditoria.find((h) => h.periodo === periodo)?.cgr_gravado
        : etapa === "cgf" ? cgf.find((h) => h.periodo === periodo)?.cgf_rs
        : etapa === "ret" ? ret.find((h) => h.periodo === periodo)?.ret_gravado
        : concilia.find((h) => h.periodo === periodo)?.rp_gravado;
      const gravado = salvo ?? null;
      const soPdf = etapa === "auditoria" ? empresasSoPdf(lista) : undefined;
      const base = { etapa, periodo, arquivos: lista, gravado, avisos: [], escolhida: false, soPdf };
      if (!lista.length) return { ...base, estado: "vazia" };
      if (etapa === "cgf" && !pastas.length) {
        return { ...base, estado: "bloqueada", motivo: "Só há .zip: extraia as planilhas na pasta do mês." };
      }
      if (etapa === "conciliacao" && zipsSoltos.some((z) => zipSemCategoria(z.caminho))) {
        return { ...base, estado: "bloqueada", motivo: "Há .zip sem “receita” ou “despesa” no nome: extraia na pasta do mês ou use a tela do RP." };
      }
      return { ...base, estado: "pronta", escolhida: gravado === null };
    })),
  );
  // Estado de cada etapa-mês ao abrir: o ícone só anima o que MUDOU depois disso (nada "pula" ao abrir).
  const [estadosIniciais] = useState(() => new Map(celulas.map((c) => [chaveDe(c), c.estado])));
  const [fase, setFase] = useState<Fase>(inicio?.fase ?? "previa");
  // Quantas etapas-mês da rodada (processar ou gravar) já passaram: alimenta a barra de progresso.
  const [progresso, setProgresso] = useState<Progresso | null>(null);
  const [confirmar, setConfirmar] = useState(false);
  // Etapas-mês gravadas JÁ COM divergência: o aviso do fim do ciclo lista só as que gravaram mesmo.
  const [gravadasComDivergencia, setGravadasComDivergencia] = useState<string[]>([]);
  const parar = useRef(false);

  // Guarda a prévia a cada mudança: recarregar a página não perde o que já foi processado.
  // Depois de gravar ("fim") não há mais nada a retomar.
  useEffect(() => {
    if (fase === "fim") esquecer(memoria);
    else guardar(memoria, { celulas, fase } satisfies Retomada);
  }, [celulas, fase, memoria]);

  const atualizar = (alvo: Celula, mudanca: Partial<Celula>) =>
    setCelulas((cs) => cs.map((c) => (c.etapa === alvo.etapa && c.periodo === alvo.periodo ? { ...c, ...mudanca } : c)));
  const alternar = (c: Celula) => atualizar(c, { escolhida: !c.escolhida });
  /** Incluir ou não as notas feitas à mão do mês: o Resultado muda na hora e a gravação segue a escolha. */
  const alternarDigitadas = (c: Celula) => {
    if (!c.auditoria) return;
    const manter = c.manterDigitadas === false;
    atualizar(c, { manterDigitadas: manter, valor: valorComDigitadas(c.auditoria.totais.cgr_liquido, c.digitadas, manter) });
  };
  /** Abre do disco só os arquivos desta etapa-mês, na hora de enviar (a pasta só listou os nomes).
   * `caminho`: como o arquivo vai para o backend; `so`: filtra (ex.: só receitas). */
  async function abrir(c: Celula, caminho: (a: ArquivoClassificado, f: File) => string, so?: (a: ArquivoClassificado) => boolean) {
    const lista = await Promise.all(c.arquivos.filter((a) => !so || so(a)).map(async (a) => {
      const item = arquivos.get(a.caminho);
      if (!item) return null;
      const f = await abrirArquivo(item);
      return { arquivo: f, caminho: caminho(a, f) };
    }));
    return lista.filter((x): x is { arquivo: File; caminho: string } => !!x);
  }

  async function processarUma(c: Celula): Promise<Partial<Celula>> {
    if (c.etapa === "auditoria") {
      // Como a tela da Auditoria: modo XML (lê também os PDFs), todas as empresas, sem planilha.
      const envio = await abrir(c, (a) => envioDaAuditoria(a).caminho);
      const pastaRaiz = c.arquivos[0] ? envioDaAuditoria(c.arquivos[0]).raiz : "";
      // Notas incluídas à mão não vêm na pasta: compara com o gravado SEM elas e as mantém ao gravar.
      const dig = digitadasDaLinha(auditoria.find((h) => h.periodo === c.periodo));
      const { r, erros, outroMes, naoLidos, avisos: outros, diferencas } =
        await auditarMes(envio, pastaRaiz, c.periodo, gravadoDaPasta(c.gravado, dig), !!dig);
      if (erros.length) return { estado: "erro", motivo: erros.join(" ") };
      if (outroMes) return { estado: "erro", motivo: `As notas parecem ser de ${outroMes}. Use a tela da Auditoria.` };
      const mantidas = digitadasAoGravar(dig, diferencas);
      const avisos = [
        ...avisosDasQueChegaram(mantidas.chegaram),
        ...(naoLidos ? [`${naoLidos} PDF(s) não lido(s): a nota não entrou no CGR. Marque só se puder gravar assim.`] : []),
        ...outros,
      ].slice(0, 3);
      return {
        estado: "processada", auditoria: r, valor: valorComDigitadas(r.totais.cgr_liquido, mantidas, true), avisos,
        digitadas: mantidas.qtd ? { qtd: mantidas.qtd, cgr: mantidas.cgr } : undefined, manterDigitadas: true,
        diferencas: temDiferenca(diferencas) ? diferencas : undefined, escolhida: c.escolhida && !naoLidos,
        errosBack: unicos([...(r.erros ?? []), ...(diferencas?.erros ?? [])]),
        detalhe: `${r.qtd_xml_lidos} XML · ${r.qtd_pdf_lidos} PDF · ${r.totais.por_empresa.length} empresa(s)`,
      };
    }
    if (c.etapa === "cgf") {
      // Só "não existe" (404) é falta de PMPV; rede fora ou erro do servidor aparece como erro da etapa.
      const pmpv = (await getPMPVMensal(c.periodo).catch(vazioSe404({ pmpv: 0 }))).pmpv || 0;
      if (!pmpv) return { estado: "bloqueada", motivo: `Falta o PMPV de ${c.periodo}: salve o PMPV do trimestre antes.` };
      const r = await processarCGF((await abrir(c, (_, f) => f.name)).map((x) => x.arquivo), COLUNAS_PADRAO_CGF);
      const erros = (r.problemas ?? []).filter((p) => p.gravidade === "erro");
      const avisos = [
        ...(r.problemas ?? []).filter((p) => p.gravidade === "aviso").map((p) => p.mensagem),
        ...(r.volume_devolucoes ? [] : ["Devoluções = 0: confira se a planilha de devoluções entrou."]),
        ...(r.periodo_detectado && r.periodo_detectado !== c.periodo ? [`As planilhas parecem ser de ${r.periodo_detectado}.`] : []),
      ];
      if (erros.length) return { estado: "erro", motivo: erros.map((p) => p.mensagem).join(" "), avisos };
      const rs = await calcularCGFRs(c.periodo, r.volume_final, pmpv);
      return {
        estado: "processada", cgf: { r, pmpv }, valor: rs.cgf_rs ?? undefined, avisos,
        errosBack: unicos(rs.erros ?? []),
        detalhe: `VF ${num(r.volume_final, 0)} m³ = faturado ${num(r.volume_faturado, 0)} − devoluções ${num(r.volume_devolucoes, 0)} · PMPV ${num(pmpv, 4)}`,
      };
    }
    if (c.etapa === "conciliacao") {
      // Como a tela do RP: receitas e despesas em campos separados, a partir da pasta do mês.
      // TOP vai como receita (o reconhecedor e o backend usam a mesma regra pelo caminho).
      const envio = (cat: "receita" | "despesa") => abrir(c, (a) => envioDaPastaDoMes(a).caminho, (a) => a.categoria === cat);
      const receitas = await envio("receita");
      const despesas = await envio("despesa");
      const r = await processarConcilia(receitas, despesas);
      const naoLidos = r.itens.filter((i) => i.status !== "OK" && i.status !== JA_NO_RET).length;
      const noRet = r.itens.filter((i) => i.status === JA_NO_RET).length;
      const avisos = [
        ...(naoLidos ? [`${naoLidos} PDF(s) não lido(s): contam R$ 0,00. Digite o valor na tela do RP ou marque só se puder gravar assim.`] : []),
        ...(r.ocr_disponivel ? [] : ["PDF de imagem não é lido neste servidor (sem OCR): confira o total."]),
        ...(receitas.length ? [] : ["Sem pasta de receitas neste mês."]),
        ...(despesas.length ? [] : ["Sem pasta de despesas neste mês."]),
      ];
      // ND que já está no RET: o back já a deixa em R$ 0,00 no RP. É informação, não divergência
      // (como aviso, travava o "Gravar" com "Há divergência" mesmo com o RP certo).
      const infoRet = noRet ? ` · ${noRet} despesa(s) já no RET, fora do RP` : "";
      return {
        estado: "processada", concilia: r, valor: r.totais.rp, avisos, escolhida: c.escolhida && !naoLidos,
        notasDaDiferenca: await notasDaDiferencaDoRP(c, r),
        detalhe: `${r.itens.length} PDF(s) · receitas ${brl(r.totais.total_receitas)} · despesas ${brl(r.totais.total_despesas)}${infoRet}`,
      };
    }
    // RET: envia a partir da pasta do mês, como se ela tivesse sido escolhida na tela RET.
    const envio = await abrir(c, (a) => envioDaPastaDoMes(a).caminho);
    const raiz = c.arquivos[0] ? envioDaPastaDoMes(c.arquivos[0]).raiz : "";
    const r = await processarRET(envio, raiz);
    const outros = r.meses.filter((m) => m.periodo !== c.periodo).map((m) => m.periodo);
    const mes = r.meses.find((m) => m.periodo === c.periodo);
    const avisos = r.ocr_disponivel ? [] : ["PDF de imagem não é lido neste servidor (sem OCR): confira o total."];
    if (outros.length || !mes) {
      return { estado: "erro", avisos, motivo: `Os documentos foram lidos como ${outros.join(", ") || "outro mês"}, não ${c.periodo}. Use a tela RET.` };
    }
    return {
      estado: "processada", ret: r, valor: mes.ret, avisos,
      detalhe: `${mes.qtd_documentos} documento(s) · EAT ${brl(mes.eat_bruto)} · EC ${brl(mes.ec_docs_total)}`,
    };
  }

  async function processar() {
    parar.current = false;
    setFase("processando");
    const pedidas = celulas.filter((x) => x.escolhida && x.estado === "pronta");
    let feitas = 0;
    let problemas = 0; // erro ou bloqueada: o motivo já aparece na tabela
    setProgresso({ feitas: 0, total: pedidas.length });
    const linhasDeErro: string[] = []; // vira UM toast de erro no fim da rodada
    const linhasDeAviso: string[] = []; // valor diferente do gravado: não é erro, vira um toast amarelo
    for (const c of pedidas) {
      if (parar.current) break;
      atualizar(c, { estado: "processando", motivo: undefined });
      try {
        const r = await processarUma(c);
        atualizar(c, r);
        const doBack = r.errosBack ?? [];
        if (r.estado === "processada") {
          feitas += 1;
          // As frases do back já dizem etapa, mês e valores; sem elas, usa a diferença processado x gravado.
          const dif = textoValorDivergente({ ...c, ...r });
          if (doBack.length) linhasDeErro.push(...doBack);
          else if (dif) linhasDeAviso.push(`${rotuloDe(c)}: ${dif}.`);
        } else {
          problemas += 1;
          // erro ou bloqueada (ex.: falta o PMPV): diz qual etapa-mês e o motivo.
          linhasDeErro.push(`${rotuloDe(c)} (${r.estado === "bloqueada" ? "bloqueada" : "com erro"}): ${r.motivo ?? "sem detalhe"}`, ...doBack);
        }
      } catch (e) {
        problemas += 1;
        const motivo = mensagemDeErro(e, `Não foi possível processar ${NOMES_ETAPA[c.etapa]} de ${c.periodo}.`);
        atualizar(c, { estado: "erro", motivo });
        linhasDeErro.push(`${rotuloDe(c)} (com erro): ${motivo}`);
      }
      setProgresso({ feitas: feitas + problemas, total: pedidas.length });
    }
    // Um toast de erro só por rodada (não empilha um por etapa-mês).
    // Cada frase vira um item da lista (sem juntar com quebra de linha).
    if (linhasDeErro.length) avisarErro(`${faixaDosMeses(meses)}: etapa(s)-mês com erro`, unicos(linhasDeErro));
    if (linhasDeAviso.length) avisarAtencao(`${faixaDosMeses(meses)}: valor diferente do gravado`, unicos(linhasDeAviso));
    setFase("revisao");
    // UM aviso no fim, só se tudo o que foi pedido rodou ("Parar depois desta" não avisa).
    const terminou = feitas + problemas === pedidas.length;
    if (!terminou || !feitas) return;
    const titulo = `Processamento de ${faixaDosMeses(meses)} pronto`;
    if (linhasDeErro.length || linhasDeAviso.length) return; // os toasts acima já cobrem esta rodada
    if (problemas) avisarAtencao(titulo, `${feitas} etapa(s)-mês prontas; ${problemas} com problema (veja na tabela). Confira antes de gravar.`);
    else avisarSucesso(titulo, "Confira antes de gravar.");
  }

  // Prévia do SR, PR e PV depois de gravar o ciclo: nada à frente é regravado sem a aprovação do analista.
  const { previa, mostrarCascata } = usePreviaCascata("mt-4");

  async function gravar() {
    setConfirmar(false);
    setGravadasComDivergencia(divergentes.map(chaveDe));
    // Gravar com valor divergente: toast de erro listando etapa, mês, processado e gravado.
    const comValorDiferente = divergentes.filter((c) => textoValorDivergente(c));
    if (comValorDiferente.length) {
      avisarAtencao(
        "Gravando com valor diferente do gravado",
        comValorDiferente.map((c) => `${rotuloDe(c)}: ${textoValorDivergente(c)}`),
      );
    }
    parar.current = false;
    setFase("gravando");
    const gravadasAgora: Celula[] = []; // para o aviso de "deu certo" dizer só o que gravou mesmo
    let falhas = 0;
    mostrarCascata(null);
    let cascataDoSalvar: Cascata | null = null; // a última prévia que um Salvar devolveu (o back antigo não manda)
    const mesesGravados: string[] = [];
    const aGravarAgora = celulas.filter((x) => x.escolhida && x.estado === "processada");
    setProgresso({ feitas: 0, total: aGravarAgora.length });
    for (const c of aGravarAgora) {
      if (parar.current) break;
      atualizar(c, { estado: "gravando" });
      try {
        if (c.auditoria) {
          // Notas incluídas à mão: continuam se o analista deixou marcado (o back só troca a que veio na pasta);
          // desmarcado, saem do mês.
          const s = await salvarAuditoria(c.periodo, c.auditoria.itens, undefined, c.manterDigitadas !== false);
          atualizar(c, { estado: "gravada", valor: s.cgr_liquido });
          cascataDoSalvar = s.cascata ?? cascataDoSalvar;
        } else if (c.cgf) {
          const { r, pmpv } = c.cgf;
          const s = await salvarCGF({
            periodo: c.periodo, pmpv, volume_faturado: r.volume_faturado, volume_canceladas: r.volume_canceladas,
            volume_devolucoes: r.volume_devolucoes, volume_consumo_proprio: r.volume_consumo_proprio, volume_final: r.volume_final,
          });
          atualizar(c, { estado: "gravada", valor: s.cgf_rs });
          cascataDoSalvar = s.cascata ?? cascataDoSalvar;
        } else if (c.ret) {
          const s = await salvarRET(c.ret.documentos, c.periodo);
          atualizar(c, { estado: "gravada", valor: s.find((x) => x.periodo === c.periodo)?.ret ?? c.valor });
          cascataDoSalvar = s.find((x) => x.cascata)?.cascata ?? cascataDoSalvar;
        } else if (c.concilia) {
          const s = await salvarConcilia(c.periodo, c.concilia.itens);
          atualizar(c, { estado: "gravada", valor: s.rp });
          cascataDoSalvar = s.cascata ?? cascataDoSalvar;
        }
        gravadasAgora.push(c);
        if (!mesesGravados.includes(c.periodo)) mesesGravados.push(c.periodo);
      } catch (e) {
        falhas += 1;
        atualizar(c, { estado: "erro", motivo: mensagemDeErro(e, `Não foi possível gravar ${NOMES_ETAPA[c.etapa]} de ${c.periodo}.`) });
      }
      setProgresso({ feitas: gravadasAgora.length + falhas, total: aGravarAgora.length });
    }
    setFase("fim");
    onGravado();
    if (cascataDoSalvar) {
      // Cada Salvar viu só o seu mês: junta tudo numa prévia só (todos os meses gravados). Se falhar, fica a última.
      const ultima: Cascata = cascataDoSalvar;
      try { mostrarCascata(await previaCascata(mesesGravados)); } catch { mostrarCascata(ultima); }
    }
    if (gravadasAgora.length) {
      const etapas = ORDEM.filter((e) => gravadasAgora.some((c) => c.etapa === e)).map((e) => NOME_CURTO[e]);
      const lista = etapas.length > 1 ? `${etapas.slice(0, -1).join(", ")} e ${etapas[etapas.length - 1]}` : etapas[0];
      avisarSucesso(
        falhas ? `Ciclo de ${faixaDosMeses(meses)} gravado em parte` : `Ciclo de ${faixaDosMeses(meses)} processado`,
        `Gravados: ${lista} (${gravadasAgora.length} etapa(s)-mês). O SR, o PR e o PV que dependem deles não são regravados sozinhos: aprove a prévia abaixo.`
          + (falhas ? ` ${falhas} etapa(s)-mês não gravaram: veja na tabela.` : ""),
      );
    }
  }

  const aProcessar = celulas.filter((c) => c.escolhida && c.estado === "pronta").length;
  const aGravar = celulas.filter((c) => c.escolhida && c.estado === "processada").length;
  // O que já tem valor gravado e será substituído: pede confirmação em janela antes de gravar.
  const substituidas = celulas.filter((c) => c.escolhida && c.estado === "processada" && c.gravado !== null);
  // Marcadas e processadas COM divergência: gravar assim é decisão do analista, então pede confirmação.
  const divergentes = celulas.filter((c) => c.escolhida && c.estado === "processada" && motivosDeDivergencia(c).length > 0);
  const pedirGravar = () => (substituidas.length || divergentes.length ? setConfirmar(true) : gravar());
  const gravadasDivergentes = celulas.filter((c) => c.estado === "gravada" && gravadasComDivergencia.includes(chaveDe(c)));
  const ocupado = fase === "processando" || fase === "gravando";
  const gravadas = celulas.filter((c) => c.estado === "gravada").length;
  const comErro = celulas.filter((c) => c.estado === "erro" || c.estado === "bloqueada").length;

  // Na prévia marca o que está pronto para enviar; na revisão, o que foi processado.
  const podeMarcar = (c: Celula) => !ocupado && fase !== "fim" &&
    ((fase === "previa" && c.estado === "pronta") || (fase === "revisao" && c.estado === "processada"));
  const marcaveis = celulas.filter(podeMarcar);
  const todasMarcadas = marcaveis.length > 0 && marcaveis.every((c) => c.escolhida);
  const algumasMarcadas = !todasMarcadas && marcaveis.some((c) => c.escolhida);
  // "Selecionar tudo": se já está tudo marcado, desmarca tudo.
  const marcarTodas = () => {
    const valor = !todasMarcadas;
    setCelulas((cs) => cs.map((c) => (podeMarcar(c) ? { ...c, escolhida: valor } : c)));
  };

  return (
    <div className="mt-5 rounded-lg border border-linha bg-white/[0.02] p-4 sm:p-5">
      <h3 className="font-display text-lg font-extrabold leading-6 tracking-[-0.01em] text-white">
        {fase === "previa" ? `Processar ${meses[0]} a ${meses[2]}` : fase === "fim" ? "Pronto" : fase === "revisao" ? "Confira antes de gravar" : "Processando…"}
      </h3>
      <p className="mt-1 text-sm text-zinc-400">
        {fase === "previa" && "Escolha o que enviar. Nada é gravado agora: depois de processar, você confere e decide o que gravar."}
        {fase === "processando" && "Uma etapa-mês por vez. Nada foi gravado ainda."}
        {fase === "revisao" && "Compare com o que já está gravado. Desmarque o que não quiser gravar."}
        {fase === "gravando" && "Gravando o que você confirmou…"}
        {fase === "fim" && `${gravadas} gravada(s)${comErro ? ` · ${comErro} com problema (veja abaixo)` : ""}. As etapas do ciclo foram atualizadas.`}
      </p>

      {/* Barra fina do andamento da rodada: some quando ela termina. */}
      {ocupado && progresso && (
        <ProgressBar aria-label={textoDoProgresso(fase === "gravando" ? "Gravando" : "Processando", progresso)}
          value={percentualDoProgresso(progresso)} valueLabel={`${Math.min(progresso.feitas, progresso.total)} de ${progresso.total}`}
          size="sm" className="barra-processar mt-4"
          style={{ "--progress-bar-fill": "var(--color-primaria)" } as CSSProperties}>
          <Label className="font-rotulo text-xs font-medium text-zinc-300">{textoDoProgresso(fase === "gravando" ? "Gravando" : "Processando", progresso)}</Label>
          <ProgressBar.Output className="font-rotulo text-xs text-rotulo" />
          <ProgressBar.Track className="bg-white/[0.08]">
            <ProgressBar.Fill />
          </ProgressBar.Track>
        </ProgressBar>
      )}

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[40rem] text-sm">
          <thead className="bg-white/[0.03] text-xs text-zinc-400">
            <tr>
              <th className="px-3 py-2 text-left font-semibold">
                <label className={`flex items-center gap-2 ${marcaveis.length ? "cursor-pointer" : ""}`} title={todasMarcadas ? "Desmarcar tudo" : "Selecionar tudo"}>
                  <input type="checkbox" checked={todasMarcadas} disabled={!marcaveis.length} onChange={marcarTodas}
                    // Meio-marcado (–) quando só algumas estão marcadas.
                    ref={(el) => { if (el) el.indeterminate = algumasMarcadas; }}
                    className="h-4 w-4 accent-marinho disabled:opacity-40" aria-label={todasMarcadas ? "Desmarcar tudo" : "Selecionar tudo"} />
                  Etapa · mês
                </label>
              </th>
              <th className="px-3 py-2 text-right font-semibold">Arquivos</th>
              <th className="px-3 py-2 text-right font-semibold">Já gravado</th>
              <th className="px-3 py-2 text-right font-semibold">Resultado</th>
              <th className="px-3 py-2 text-left font-semibold">Situação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {celulas.map((c) => {
              const marcavel = podeMarcar(c);
              const regrava = c.escolhida && c.gravado !== null && c.estado !== "gravada";
              const iconeEntra = FINAIS.includes(c.estado) && estadosIniciais.get(chaveDe(c)) !== c.estado;
              return (
                <tr key={`${c.etapa}-${c.periodo}`}>
                  <td className="px-3 py-2">
                    <label className={`flex items-center gap-2 ${marcavel ? "cursor-pointer" : ""}`}>
                      <input type="checkbox" checked={c.escolhida} disabled={!marcavel} onChange={() => alternar(c)}
                        className="h-4 w-4 accent-marinho disabled:opacity-40" aria-label={`${NOMES_ETAPA[c.etapa]} ${c.periodo}`} />
                      <span className="text-zinc-100">{NOMES_ETAPA[c.etapa].split(" (")[0]} · {c.periodo}</span>
                    </label>
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{c.arquivos.length || "—"}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-zinc-300">{c.gravado === null ? "—" : brl(c.gravado)}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-zinc-100">{c.valor === undefined ? "—" : brl(c.valor)}</td>
                  <td className="px-3 py-2">
                    <span className="flex items-start gap-1.5">
                      {/* key: o ícone remonta a cada troca de estado, e o fade roda uma vez. */}
                      <span key={c.estado} className={`inline-flex shrink-0 ${iconeEntra ? "animate-surgir" : ""}`}>
                        {ICONE[c.estado] ?? <CircleDashed size={15} className="text-zinc-500" aria-hidden />}
                      </span>
                      <span>
                        {c.estado === "vazia" && "Nenhum arquivo deste mês na pasta."}
                        {c.estado === "pronta" && (regrava ? "Vai substituir o valor já gravado." : c.gravado !== null ? "Já gravado: marque para refazer." : "Pronta para enviar.")}
                        {c.estado === "processando" && "Processando…"}
                        {c.estado === "processada" && (regrava ? "Processada · vai substituir o gravado ao gravar." : "Processada · não gravada.")}
                        {c.estado === "gravando" && "Gravando…"}
                        {c.estado === "gravada" && "Gravada."}
                        {(c.estado === "erro" || c.estado === "bloqueada") && <span className="text-amber-200">{c.motivo}</span>}
                        {c.detalhe && <span className="block text-xs text-zinc-500">{c.detalhe}</span>}
                        {!!c.digitadas?.qtd && c.auditoria && (
                          <span className="mt-1 block text-xs">
                            <label className={`inline-flex items-center gap-2 ${c.estado === "processada" && !ocupado ? "cursor-pointer" : ""}`}>
                              <input type="checkbox" checked={c.manterDigitadas !== false}
                                disabled={c.estado !== "processada" || ocupado} onChange={() => alternarDigitadas(c)}
                                className="h-3.5 w-3.5 accent-marinho disabled:opacity-40" />
                              <span className="text-zinc-200">{rotuloDaEscolhaDigitadas(c.digitadas)}</span>
                            </label>
                            {c.manterDigitadas === false && (
                              <span className="block text-amber-200">⚠ {textoDasDigitadasFora(c.digitadas)}</span>
                            )}
                          </span>
                        )}
                        {!!c.soPdf?.length && (
                          <span className="block text-xs text-zinc-500">Só PDF: {c.soPdf.join(", ")}</span>
                        )}
                        {c.avisos.map((a) => <span key={a} className="block text-xs text-amber-200">⚠ {a}</span>)}
                        {c.diferencas && <OndeDifere d={c.diferencas} total={(c.valor ?? 0) - (c.gravado ?? 0)} />}
                        {precisaAtencao(c) && (
                          <Link
                            to={linkDoCiclo(ROTA[c.etapa], meses[0], { chave: "periodo", valor: c.periodo })}
                            className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-400/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300">
                            Conferir em {NOMES_ETAPA[c.etapa].split(" (")[0]} · {c.periodo}
                            <ArrowUpRight size={13} aria-hidden />
                          </Link>
                        )}
                      </span>
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Antes de gravar: divergência é dita com todas as letras, e quem decide é o analista. */}
      {fase === "revisao" && divergentes.length > 0 && (
        <Alert variant="warning" className="mt-4"
          titulo={`Há divergência em ${divergentes.length === 1 ? "1 etapa marcada" : `${divergentes.length} etapas marcadas`}.`}
          itens={divergentes.map((c) => <><b>{rotuloDe(c)}</b>: {motivosDeDivergencia(c).join("; ")}.</>)}>
          <p>
            Se você gravar agora, {divergentes.length === 1 ? "ela será gravada" : "elas serão gravadas"} <b>com a divergência</b>.
            Cabe ao analista analisar os dados antes de gravar: desmarque o que não estiver certo ou confira na tela da etapa.
          </p>
        </Alert>
      )}
      {fase === "revisao" && divergentes.length === 0 && aGravar > 0 && (
        <p className="mt-4 text-sm text-emerald-300">Nenhuma divergência nas etapas marcadas. Mesmo assim, cabe ao analista conferir os dados antes de gravar.</p>
      )}
      {fase === "fim" && previa}
      {/* Depois de gravar: fica dito na tela que o ciclo foi gravado com divergência. */}
      {fase === "fim" && gravadasDivergentes.length > 0 && (
        <Alert variant="warning" className="mt-4"
          titulo={`${gravadasDivergentes.length === 1 ? "1 etapa foi gravada com divergência" : `${gravadasDivergentes.length} etapas foram gravadas com divergência`}.`}>
          <p>
            O ciclo foi gravado com divergências e o valor gravado continua assim até ser corrigido. Cabe ao analista analisar os dados e,
            se precisar, refazer a etapa: {gravadasDivergentes.map(rotuloDe).join(", ")}.
          </p>
        </Alert>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {fase === "previa" && (
          <Button variant="solid" onClick={processar} disabled={!aProcessar || semArquivos}
            title={semArquivos ? "Arraste a pasta acima (ou escolha o .zip) para enviar os arquivos" : undefined}>
            Processar {aProcessar} etapa(s)-mês
          </Button>
        )}
        {fase === "revisao" && (
          <Button variant="solid" onClick={pedirGravar} disabled={!aGravar}>
            Gravar {aGravar} etapa(s)-mês
          </Button>
        )}
        {ocupado && (
          <Button variant="ghost" onClick={() => { parar.current = true; }}>
            Parar depois desta
          </Button>
        )}
        {!ocupado && (
          <button type="button" onClick={onFechar} className="min-h-10 rounded-full px-5 py-2 text-sm font-medium text-rotulo transition-colors duration-160 ease-editorial hover:bg-white/[0.04] hover:text-white">
            {fase === "fim" ? "Fechar" : "Cancelar"}
          </button>
        )}
      </div>

      <ModalAviso aberto={confirmar} onFechar={() => setConfirmar(false)} variante="atencao" rotuloFechar="Cancelar e conferir"
        titulo={divergentes.length ? "Gravar com divergências?" : substituidas.length === 1 ? "Substituir 1 valor já gravado?" : `Substituir ${substituidas.length} valores já gravados?`}
        acao={{ rotulo: divergentes.length ? "Gravar com divergências" : "Gravar e substituir", onClick: gravar }}>
        {divergentes.length > 0 && (
          <>
            <p>
              Há divergência em <b>{divergentes.length === 1 ? "1 etapa" : `${divergentes.length} etapas`}</b>. Se continuar, será gravado
              {" "}<b>com as divergências</b>. <b>Cabe ao analista analisar os dados antes de gravar.</b>
            </p>
            <ul className="list-disc space-y-0.5 pl-5 text-xs">
              {divergentes.map((c) => <li key={chaveDe(c)}><b>{rotuloDe(c)}</b>: {motivosDeDivergencia(c).join("; ")}.</li>)}
            </ul>
          </>
        )}
        {substituidas.length > 0 && (
          <>
            <p>Ao gravar, {substituidas.length === 1 ? "este valor é substituído" : "estes valores são substituídos"}:</p>
            <div className="max-h-64 overflow-y-auto rounded-lg border border-white/[0.07]">
              <table className="w-full text-xs">
                <thead className="bg-white/[0.03] text-zinc-500">
                  <tr>
                    <th scope="col" className="px-2 py-1.5 text-left font-medium">Etapa · mês</th>
                    <th scope="col" className="px-2 py-1.5 text-right font-medium">Gravado hoje</th>
                    <th scope="col" className="px-2 py-1.5 text-right font-medium">Passa a ser</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {substituidas.map((c) => (
                    <tr key={chaveDe(c)}>
                      <td className="px-2 py-1.5 text-zinc-200">{rotuloDe(c)}</td>
                      <td className="whitespace-nowrap px-2 py-1.5 text-right tabular-nums">{brl(c.gravado!)}</td>
                      <td className="whitespace-nowrap px-2 py-1.5 text-right font-semibold tabular-nums text-white">
                        {c.valor === undefined ? "—" : brl(c.valor)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {aGravar > substituidas.length && (
              <p>{aGravar - substituidas.length === 1 ? "A outra etapa-mês marcada é gravada" : `As outras ${aGravar - substituidas.length} etapas-mês marcadas são gravadas`} pela primeira vez.</p>
            )}
          </>
        )}
        <p className="text-zinc-400">{textoDepoisDeGravar(AFETADOS_DOS_MODULOS)}</p>
      </ModalAviso>
    </div>
  );
}

const SITUACAO: Record<AuditoriaDiferencas["notas"][number]["situacao"], string> = {
  so_no_gravado: "só no gravado",
  so_no_processado: "só no processado",
  valor_diferente: "valor diferente",
};

/** Onde o processado difere do gravado: resumo por empresa e, aberto, as notas. Mês gravado
 * só com o total (sem notas): a lista vira as notas lidas por OCR, para conferir primeiro. */
export function OndeDifere({ d, total }: { d: AuditoriaDiferencas; total: number }) {
  const comNotas = d.tem_notas_gravadas;
  return (
    <span className="mt-1 block text-xs">
      <span className="block font-semibold text-amber-200">Lendo de novo, o CGR ficou {brl(total)} diferente do que está gravado. Veja onde:</span>
      {d.resumo.map((l) => <span key={l} className="block max-w-[72ch] text-amber-200">{l}</span>)}
      {d.notas.length > 0 && (
        <details className="mt-1">
          <summary className="cursor-pointer text-sky-300">
            {comNotas ? "Ver as" : "Ver as lidas por OCR:"} {d.notas.length}
            {d.qtd_notas_diferentes > d.notas.length ? ` de ${d.qtd_notas_diferentes}` : ""} nota(s)
          </summary>
          <table className="mt-1 w-full text-zinc-300">
            <thead className="text-zinc-500">
              <tr>
                <th className="pr-2 text-left font-medium">Nota</th>
                {comNotas && <th className="pr-2 text-left font-medium">Situação</th>}
                {comNotas && <th className="pr-2 text-right font-medium">Gravado</th>}
                <th className="pr-2 text-right font-medium">Agora</th>
                {comNotas && <th className="text-right font-medium">Diferença</th>}
              </tr>
            </thead>
            <tbody>
              {d.notas.map((n, i) => (
                <tr key={`${n.empresa}-${n.tipo}-${n.numero}-${i}`}>
                  <td className="pr-2">{n.empresa} · {n.tipo === "NF-e" ? "NF" : "CT-e"} {n.numero}{n.ocr ? " (OCR)" : ""}</td>
                  {comNotas && <td className="pr-2">{SITUACAO[n.situacao]}</td>}
                  {comNotas && <td className="num whitespace-nowrap pr-2 text-right">{brl(n.gravado)}</td>}
                  <td className="num whitespace-nowrap pr-2 text-right">{brl(n.processado)}</td>
                  {comNotas && <td className="num whitespace-nowrap text-right text-amber-200">{brl(n.diferenca)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </span>
  );
}
