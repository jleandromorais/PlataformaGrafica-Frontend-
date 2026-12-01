
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowDownRight,
  ArrowUpRight,
  Briefcase,
  Coins,
  FileText,
  Receipt,
  RefreshCw,
  Scale,
  Search,
} from "lucide-react";

import { Link } from "react-router-dom";
import { Select } from "../../components/ui/Input";
import { classesDoBotao } from "../../components/ui/estilosBotao";
import { MODULOS } from "../../components/layout/modulos";
import { PageHeader } from "../../components/layout/PageHeader";
import { Alert } from "../../components/ui/Alert";
import { AvisoCascataPendente } from "../../components/ui/AvisoCascataPendente";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";
import { EsqueletoLista } from "../../components/ui/EsqueletoLista";
import { FaixaKpis, KpiFaixa } from "../../components/ui/FaixaKpis";
import { rotuloDaFaixa } from "../../components/ui/rotuloFaixaKpis";
import { brl, brlCompact } from "../../utils/format";
import { getDashboard, getTrimestresCivis } from "../../api";
import { mensagemDeErro } from "../../api/client";
import type { DashboardResponse, KpiMensal } from "../../types";
import { PaineisExtras, SeletorAgrupamento } from "./PaineisExtras";
import { agrupar, unidadeDe, type Agrupamento } from "./agrupamento";
import { Valor } from "../../components/ui/Valor";
import { GLOSSARIO, type Sigla } from "../../utils/glossario";

const TODOS_OS_ANOS = "Todos os anos";

/** Os 6 KPIs do topo, na ordem da fórmula (CGR → CGF → RPV → RET → RP → SCG). `accent` é a mesma
 * cor da etapa nos gráficos abaixo (vira o quadrado de 8px da faixa). `Icon` não aparece no piloto
 * do estilo editorial; fica aqui para voltar fácil se o piloto for recusado. */
const KPI_CAMPOS: {
  chave: keyof KpiMensal;
  sigla: Sigla;
  Icon: typeof Search;
  accent: string;
}[] = [
  { chave: "cgr", sigla: "CGR", Icon: Search, accent: "var(--chart-azul)" },
  { chave: "cgf", sigla: "CGF", Icon: FileText, accent: "var(--chart-teal)" },
  { chave: "rpv", sigla: "RPV", Icon: Scale, accent: "var(--chart-rosa)" },
  { chave: "ret", sigla: "RET", Icon: Receipt, accent: "var(--chart-ambar)" },
  { chave: "rp", sigla: "RP", Icon: Coins, accent: "var(--chart-violeta)" },
  { chave: "scg", sigla: "SCG", Icon: Briefcase, accent: "var(--chart-verde)" },
];

// Paleta categórica validada no dashboard original (Tkinter).
const COR_CGR = "var(--chart-azul)";
const COR_RET = "var(--chart-ambar)";
const COR_RP = "var(--chart-violeta)";
const COR_RPV = "var(--chart-rosa)";
const COR_PMPV = "var(--chart-azul)";
const COR_SCG = "var(--chart-verde)";
const COR_CGF = "var(--chart-teal)";

function agruparTrimestres(
  historico: KpiMensal[],
  trimestresCivis: { label: string; meses: string[] }[]
) {
  const porMes = new Map(historico.map((h) => [h.periodo, h]));

  const anos = [
    ...new Set(
      historico.map((h) => Number(h.periodo.split("/")[1]))
    ),
  ].sort((a, b) => a - b);

  const resultado: {
    trimestre: string;
    cgr: number;
    ret: number;
    rp: number;
    rpv: number;
    total: number;
  }[] = [];

  for (const ano of anos) {
    for (const tri of trimestresCivis) {
      const periodosTri = tri.meses.map((m) => `${m}/${ano}`);

      const itens = periodosTri
        .map((p) => porMes.get(p))
        .filter(Boolean) as KpiMensal[];

      if (!itens.length) continue;

      const cgr = itens.reduce((s, i) => s + i.cgr, 0);
      const ret = itens.reduce((s, i) => s + i.ret, 0);
      const rp = itens.reduce((s, i) => s + i.rp, 0);
      const rpv = itens.reduce((s, i) => s + i.rpv, 0);

      // SCG = RPV + RET + RP. O CGR já está dentro do RPV (CGR − CGF):
      // somá-lo de novo dava um "Total SCG" de R$ 294 mi.
      resultado.push({
        trimestre: `${tri.label} ${ano}`,
        cgr,
        ret,
        rp,
        rpv,
        total: rpv + ret + rp,
      });
    }
  }

  return resultado;
}

const PANEL = "rounded-xl border border-white/[0.07] bg-panel";

const AXIS_TICK = {
  fill: "var(--chart-eixo)",
  fontSize: 11,
};

const GRID_STROKE = "var(--chart-grade)";

interface TooltipProps {
  active?: boolean;
  label?: string;
  payload?: {
    dataKey: string;
    name: string;
    value: number;
    color?: string;
    fill?: string;
  }[];
  casas?: number;
}

const TooltipBRL = ({
  active,
  payload,
  label,
  casas = 2,
}: TooltipProps) => {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-lg border border-white/10 bg-raised px-3.5 py-2.5 text-xs shadow-[0_8px_24px_-8px_rgba(16,39,89,0.25)]">
      <p className="mb-1 font-medium text-zinc-400">{label}</p>

      {payload.map((p) => (
        <p
          key={p.dataKey}
          className="font-semibold num"
          style={{ color: p.color ?? p.fill }}
        >
          {p.name}: {brl(p.value, casas)}
        </p>
      ))}
    </div>
  );
};

function SectionHeading({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <h2 className="text-base font-semibold text-white">
          {title}
        </h2>

        {subtitle && (
          <p className="mt-0.5 text-sm text-zinc-400">
            {subtitle}
          </p>
        )}
      </div>

      {right}
    </div>
  );
}

/** Valor do card: negativo em vermelho; zero apagado e sem destaque nos centavos. */
function ValorKpi({ valor }: { valor: number }) {
  const zero = valor === 0;
  const cor = zero ? "text-zinc-600" : valor < 0 ? "text-red-400" : "text-white";
  return (
    <span className={cor}>
      <Valor valor={valor} secundaria={zero ? "" : undefined} />
    </span>
  );
}

/** Rodapé do card: seta e diferença em R$ para o mês completo anterior
 * (% engana quando o valor troca de sinal). */
function Tendencia({ delta, varLabel }: { delta: number | null; varLabel?: string }) {
  if (delta === null) return <>Sem comparativo</>;
  return (
    <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-300">
      <span className="flex items-center gap-0.5 num">
        {delta >= 0
          ? <ArrowUpRight size={14} aria-hidden />
          : <ArrowDownRight size={14} aria-hidden />}
        {delta >= 0 ? "+" : ""}
        {brlCompact(delta)}
      </span>
      {varLabel && (
        <span className="font-normal text-zinc-500">vs {varLabel}</span>
      )}
    </span>
  );
}

/** Na 1ª carga o gráfico vira um bloco de esqueleto do mesmo tamanho. */
function GraficoOuEsqueleto({
  carregando,
  children,
}: {
  carregando: boolean;
  children: ReactNode;
}) {
  return carregando ? (
    <Skeleton className="h-full w-full rounded-xl" />
  ) : (
    <>{children}</>
  );
}

export default function DashboardPage() {
  const [historicoCompleto, setHistoricoCompleto] = useState<KpiMensal[]>([]);
  const [ultimoMes, setUltimoMes] = useState<KpiMensal | null>(null);
  const [seriePmpv, setSeriePmpv] = useState<
    { periodo: string; valor: number }[]
  >([]);
  const [serieScg, setSerieScg] = useState<
    { periodo: string; valor: number }[]
  >([]);
  const [trimestresCivis, setTrimestresCivis] = useState<
    { label: string; meses: string[] }[]
  >([]);

  const [ano, setAno] = useState(TODOS_OS_ANOS);
  const [anosDisponiveis, setAnosDisponiveis] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const aplicar = (dados: DashboardResponse, anoFiltro?: string) => {
    setHistoricoCompleto(dados.historico);
    setUltimoMes(dados.ultimo_mes);
    setSeriePmpv(dados.serie_pmpv);
    setSerieScg(dados.serie_scg);

    if (!anoFiltro) {
      setAnosDisponiveis(
        [
          ...new Set(
            dados.historico.map((h) => h.periodo.split("/")[1])
          ),
        ].sort((x, y) => Number(y) - Number(x))
      );
    }
  };

  const ultimaBusca = useRef(0);

  const buscar = (anoFiltro?: string) => {
    const busca = ++ultimaBusca.current;

    getDashboard(anoFiltro)
      .then(
        (dados) =>
          busca === ultimaBusca.current && aplicar(dados, anoFiltro)
      )
      .catch(
        (e) =>
          busca === ultimaBusca.current &&
          setErro(
            mensagemDeErro(
              e,
              "Não foi possível carregar o dashboard."
            )
          )
      )
      .finally(
        () =>
          busca === ultimaBusca.current && setLoading(false)
      );
  };

  const carregar = (anoFiltro?: string) => {
    setLoading(true);
    setErro(null);
    buscar(anoFiltro);
  };

  useEffect(() => {
    buscar();

    getTrimestresCivis()
      .then(setTrimestresCivis)
      .catch(() => setTrimestresCivis([]));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- só na abertura

  const handleAnoChange = (novoAno: string) => {
    setAno(novoAno);
    carregar(novoAno === TODOS_OS_ANOS ? undefined : novoAno);
  };

  // Só meses completos (com CGR e CGF).
  const mesesCompletos = useMemo(
    () => historicoCompleto.filter((h) => h.completo),
    [historicoCompleto]
  );

  const incompletos = historicoCompleto.filter((h) => !h.completo);

  const idxUltimo = ultimoMes
    ? mesesCompletos.findIndex(
        (h) => h.periodo === ultimoMes.periodo
      )
    : -1;

  const mesAnterior =
    idxUltimo > 0 ? mesesCompletos[idxUltimo - 1] : undefined;

  const composicaoTrimestral = useMemo(
    () => agruparTrimestres(mesesCompletos, trimestresCivis),
    [mesesCompletos, trimestresCivis]
  );

  const ultimoTrimestre =
    composicaoTrimestral[composicaoTrimestral.length - 1];

  // CGR vs CGF: mês a mês, somado por trimestre civil ou por ano.
  const [agrupCgrCgf, setAgrupCgrCgf] = useState<Agrupamento>("mes");
  const serieCgrCgf = useMemo(
    () =>
      agrupar(historicoCompleto, agrupCgrCgf, trimestresCivis, (a, b) => ({
        ...a,
        cgr: a.cgr + b.cgr,
        cgf: a.cgf + b.cgf,
      })),
    [historicoCompleto, agrupCgrCgf, trimestresCivis]
  );

  const stageColors: Record<string, string> = {
    cgr: COR_CGR,
    ret: COR_RET,
    rp: COR_RP,
    rpv: COR_RPV,
  };

  return (
    <div className="px-4 py-6 sm:px-8 lg:px-10 lg:py-8">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-6 lg:gap-8">
        <PageHeader
          modulo="dashboard"
          titulo="Visão geral"
          descricao={
            <>
              {MODULOS.dashboard.proposito}
              {ultimoMes && (
                <>
                  {" "}Período mais recente:{" "}
                  <span className="font-medium text-white">
                    {ultimoMes.periodo}
                  </span>
                </>
              )}
            </>
          }
          acoes={
            <div className="flex flex-wrap items-center gap-2">
              <Link to={MODULOS.ciclo.to} className={classesDoBotao("primary", "md")}>
                Abrir o Painel do Ciclo
              </Link>
              <Select
                aria-label="Filtrar por ano"
                value={ano}
                onChange={(e) => handleAnoChange(e.target.value)}
                options={[TODOS_OS_ANOS, ...anosDisponiveis].map((a) => ({
                  value: a,
                  label: a,
                }))}
              />

              <button
                onClick={() =>
                  carregar(
                    ano === TODOS_OS_ANOS ? undefined : ano
                  )
                }
                disabled={loading}
                className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-zinc-300 transition-colors hover:bg-white/[0.06] hover:text-white disabled:cursor-wait"
                title="Recarregar"
                aria-label="Recarregar dashboard"
              >
                <RefreshCw
                  size={16}
                  className={loading ? "animate-spin" : ""}
                />
              </button>
            </div>
          }
        />

        {erro && <Alert variant="error">{erro}</Alert>}

        {/* SR, PR ou PV desatualizado? Aviso geral, com a prévia para aprovar (nada é gravado sozinho). */}
        <AvisoCascataPendente />

        {incompletos.length > 0 && ultimoMes && (
          <Alert variant="warning">
            {incompletos
              .map(
                (h) =>
                  `${h.periodo} (falta ${h.pendencias.join(" e ")})`
              )
              .join(", ")}{" "}
            {incompletos.length > 1
              ? "estão incompletos"
              : "está incompleto"}{" "}
            e fica{incompletos.length > 1 ? "m" : ""} fora dos
            indicadores e do gráfico do SCG.
            Os cartões mostram {ultimoMes.periodo}, o último mês
            completo.
          </Alert>
        )}

        {/* ── KPIs do último mês (PILOTO do estilo editorial: faixa sem cards, FaixaKpis) ── */}

        {!ultimoMes && !loading ? (
          erro ? null : (
            // Vazio: o mesmo aviso de antes, entre dois filetes em vez do painel arredondado.
            <EmptyState
              label="Nenhum período calculado ainda."
              hint="Os indicadores aparecem aqui depois do primeiro cálculo mensal."
              className="border-y border-linha-forte py-12"
            />
          )
        ) : (
          // Enquanto carrega, as células já aparecem com sigla e nome; só o número vira esqueleto.
          // Ao trocar de ano, os números antigos ficam (esmaecidos) até chegarem os novos.
          <FaixaKpis rotulo={rotuloDaFaixa(ultimoMes?.periodo)} carregando={!ultimoMes}
            atualizando={loading && !!ultimoMes}>
            {KPI_CAMPOS.map(({ chave, sigla, accent }) => {
              const valor = ultimoMes ? (ultimoMes[chave] as number) : 0;
              const anterior = mesAnterior?.[chave] as number | undefined;
              const delta = anterior === undefined ? null : valor - anterior;

              return (
                <KpiFaixa
                  key={chave}
                  sigla={sigla}
                  nome={GLOSSARIO[sigla].nome}
                  cor={accent}
                  resultado={chave === "scg"}
                  carregando={!ultimoMes}
                  valor={<ValorKpi valor={valor} />}
                  detalhe={<Tendencia delta={delta} varLabel={mesAnterior?.periodo} />}
                />
              );
            })}
          </FaixaKpis>
        )}

        {/* ── Gráfico principal + composição ────────────────────────── */}

        <div className="grid grid-cols-1 gap-4 lg:gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
          {/* Gráfico SCG mensal */}

          <div className={`${PANEL} p-5 sm:p-7`}>
            <SectionHeading
              title="SCG mensal"
              subtitle="Saldo consolidado da conta gráfica"
              right={
                <span className="flex shrink-0 items-center gap-1.5 text-xs text-zinc-400">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: COR_SCG }}
                  />
                  SCG
                </span>
              }
            />

            <div className="mt-6 h-64 sm:h-80">
              <GraficoOuEsqueleto
                carregando={loading && !historicoCompleto.length}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={serieScg}
                    margin={{
                      top: 8,
                      right: 8,
                      left: 8,
                      bottom: 0,
                    }}
                  >
                    <defs>
                      <linearGradient
                        id="scgFill"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor={COR_SCG}
                          stopOpacity={0.28}
                        />
                        <stop
                          offset="100%"
                          stopColor={COR_SCG}
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>

                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={GRID_STROKE}
                      vertical={false}
                    />

                    <XAxis
                      dataKey="periodo"
                      tick={AXIS_TICK}
                      tickLine={false}
                      axisLine={false}
                    />

                    <YAxis
                      tick={AXIS_TICK}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={brlCompact}
                      width={88}
                      domain={["auto", "auto"]}
                    />

                    <Tooltip
                      content={<TooltipBRL />}
                      cursor={{
                        stroke: "var(--chart-cursor)",
                      }}
                    />

                    <ReferenceLine
                      y={0}
                      stroke="var(--chart-ref)"
                      strokeDasharray="4 4"
                    />

                    <Area
                      type="monotone"
                      dataKey="valor"
                      name={GLOSSARIO.SCG.nome}
                      stroke={COR_SCG}
                      strokeWidth={2.5}
                      fill="url(#scgFill)"
                      dot={{
                        r: 3,
                        fill: COR_SCG,
                        strokeWidth: 0,
                      }}
                      activeDot={{ r: 5 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </GraficoOuEsqueleto>
            </div>
          </div>

          {/* Composição do SCG com gráfico Donut */}

          <div className={`${PANEL} p-5 sm:p-7`}>
            <SectionHeading
              title="Composição do SCG"
              subtitle={`SCG = RPV + RET + RP — ${
                ultimoTrimestre?.trimestre ?? "último trimestre"
              }`}
            />

            {!ultimoTrimestre ? (
              loading ? (
                <EsqueletoLista
                  linhas={4}
                  icone={false}
                  texto="Carregando a composição do SCG…"
                  className="mt-7 space-y-6"
                />
              ) : (
                <EmptyState
                  label="Sem dados trimestrais ainda."
                  className="py-12"
                />
              )
            ) : (
              <div className="mt-7 flex flex-col gap-6">
                {/* Gráfico Donut */}

                <div className="relative h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      {/* Trilho de fundo: dá acabamento ao anel */}
                      <Pie
                        data={[{ value: 1 }]}
                        dataKey="value"
                        cx="50%"
                        cy="50%"
                        innerRadius={88}
                        outerRadius={104}
                        stroke="none"
                        fill="var(--chart-grade)"
                        isAnimationActive={false}
                        legendType="none"
                        tooltipType="none"
                      />

                      <Pie
                        data={[
                          {
                            name: "RPV",
                            value: Math.abs(ultimoTrimestre.rpv),
                            realValue: ultimoTrimestre.rpv,
                            color: stageColors.rpv,
                          },
                          {
                            name: "RET",
                            value: Math.abs(ultimoTrimestre.ret),
                            realValue: ultimoTrimestre.ret,
                            color: stageColors.ret,
                          },
                          {
                            name: "RP",
                            value: Math.abs(ultimoTrimestre.rp),
                            realValue: ultimoTrimestre.rp,
                            color: stageColors.rp,
                          },
                        ]}
                        cx="50%"
                        cy="50%"
                        innerRadius={88}
                        outerRadius={104}
                        paddingAngle={3}
                        cornerRadius={4}
                        startAngle={90}
                        endAngle={-270}
                        dataKey="value"
                        stroke="none"
                        animationDuration={900}
                        animationEasing="ease-out"
                      >
                        {(["rpv", "ret", "rp"] as const).map(
                          (chave) => (
                            <Cell
                              key={chave}
                              fill={stageColors[chave]}
                            />
                          )
                        )}
                      </Pie>

                      <Tooltip
                        formatter={(value, name, item) => [
                          brl(
                            Number(
                              (
                                item as {
                                  payload?: {
                                    realValue?: number;
                                  };
                                }
                              ).payload?.realValue ?? value
                            )
                          ),
                          name,
                        ]}
                        contentStyle={{
                          backgroundColor: "var(--chart-superficie)",
                          border: "1px solid var(--chart-grade)",
                          borderRadius: "10px",
                          boxShadow:
                            "0 8px 24px -8px rgba(0,0,0,0.35)",
                          fontSize: "12px",
                        }}
                        itemStyle={{
                          color: "var(--chart-rotulo-forte)",
                          fontWeight: 600,
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>

                  {/* Total centralizado */}

                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                      Total
                    </span>

                    <span
                      className={`num mt-0.5 whitespace-nowrap text-[15px] font-bold ${
                        ultimoTrimestre.total < 0
                          ? "text-red-400"
                          : "text-white"
                      }`}
                    >
                      {brl(ultimoTrimestre.total)}
                    </span>
                  </div>
                </div>

                {/* Legenda */}

                <div className="flex flex-col gap-2 text-sm">
                  {(["rpv", "ret", "rp"] as const).map((chave) => {
                    const somaAbs =
                      Math.abs(ultimoTrimestre.rpv) +
                      Math.abs(ultimoTrimestre.ret) +
                      Math.abs(ultimoTrimestre.rp);
                    const pct = somaAbs
                      ? (Math.abs(ultimoTrimestre[chave]) / somaAbs) * 100
                      : 0;

                    return (
                      <div
                        key={chave}
                        className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 rounded-xl border border-white/5 bg-white/[0.03] px-4 py-3"
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{
                              backgroundColor: stageColors[chave],
                            }}
                          />

                          <span className="text-xs font-semibold tracking-wide text-zinc-400">
                            {chave.toUpperCase()}
                          </span>
                        </div>

                        <span className="num text-[11px] text-zinc-500">
                          {pct.toFixed(0)}% do total
                        </span>

                        <span
                          className={`num whitespace-nowrap text-sm font-semibold ${
                            ultimoTrimestre[chave] < 0
                              ? "text-red-400"
                              : "text-emerald-400"
                          }`}
                        >
                          {brl(ultimoTrimestre[chave])}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Gráficos secundários ─────────────────────────────────── */}

        <div className="grid grid-cols-1 gap-4 lg:gap-5 xl:grid-cols-2">
          {/* PMPV mensal */}

          <div className={`${PANEL} p-5 sm:p-7`}>
            <SectionHeading
              title="PMPV mensal"
              subtitle="Preço médio ponderado por volume (R$/m³)"
            />

            <div className="mt-6 h-64">
              <GraficoOuEsqueleto
                carregando={loading && !historicoCompleto.length}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={seriePmpv}
                    margin={{
                      top: 8,
                      right: 8,
                      left: 8,
                      bottom: 0,
                    }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={GRID_STROKE}
                      vertical={false}
                    />

                    <XAxis
                      dataKey="periodo"
                      tick={AXIS_TICK}
                      tickLine={false}
                      axisLine={false}
                    />

                    <YAxis
                      tick={AXIS_TICK}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) =>
                        v.toFixed(2).replace(".", ",")
                      }
                      width={48}
                      domain={["dataMin - 0.1", "dataMax + 0.1"]}
                    />

                    <Tooltip
                      content={<TooltipBRL casas={4} />}
                      cursor={{
                        stroke: "var(--chart-cursor)",
                      }}
                    />

                    <Line
                      type="monotone"
                      dataKey="valor"
                      name={GLOSSARIO.PMPV.nome}
                      stroke={COR_PMPV}
                      strokeWidth={2.5}
                      dot={{
                        r: 3,
                        fill: COR_PMPV,
                        strokeWidth: 0,
                      }}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </GraficoOuEsqueleto>
            </div>
          </div>

          {/* CGR vs CGF */}

          <div className={`${PANEL} p-5 sm:p-7`}>
            <SectionHeading
              title="CGR vs CGF por período"
              subtitle={`Comparativo por ${unidadeDe(agrupCgrCgf)}`}
              right={
                <div className="flex shrink-0 flex-col items-end gap-2">
                <SeletorAgrupamento
                  valor={agrupCgrCgf}
                  onChange={setAgrupCgrCgf}
                  semTrimestres={trimestresCivis.length === 0}
                />
                <div className="flex items-center gap-3 text-xs text-zinc-400">
                  <span className="flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: COR_CGR }}
                    />
                    CGR
                  </span>

                  <span className="flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: COR_CGF }}
                    />
                    CGF
                  </span>
                </div>
                </div>
              }
            />

            <div className="mt-6 h-64">
              <GraficoOuEsqueleto
                carregando={loading && !historicoCompleto.length}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={serieCgrCgf}
                    margin={{
                      top: 8,
                      right: 8,
                      left: 8,
                      bottom: 0,
                    }}
                    barGap={4}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={GRID_STROKE}
                      vertical={false}
                    />

                    <XAxis
                      dataKey="periodo"
                      tick={AXIS_TICK}
                      tickLine={false}
                      axisLine={false}
                    />

                    <YAxis
                      tick={AXIS_TICK}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={brlCompact}
                      width={88}
                    />

                    <Tooltip
                      content={<TooltipBRL />}
                      cursor={{
                        fill: "var(--chart-cursor-area)",
                      }}
                    />

                    <Bar
                      dataKey="cgr"
                      name={GLOSSARIO.CGR.nome}
                      fill={COR_CGR}
                      radius={[3, 3, 0, 0]}
                      maxBarSize={28}
                    />

                    <Bar
                      dataKey="cgf"
                      name={GLOSSARIO.CGF.nome}
                      fill={COR_CGF}
                      radius={[3, 3, 0, 0]}
                      maxBarSize={28}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </GraficoOuEsqueleto>
            </div>
          </div>
        </div>

        {/* ── Empresas, encargos RET e volumes ─────────────────────── */}

        <PaineisExtras
          ano={ano === TODOS_OS_ANOS ? undefined : ano}
          trimestresCivis={trimestresCivis}
        />
      </div>
    </div>
  );
}
