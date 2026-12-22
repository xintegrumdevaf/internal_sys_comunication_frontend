import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import type {
  AgentScoreGrowthSummaryDto,
  QualityScoreGranularity,
} from "@/modules/quality/domain/quality-review";
import { getQualityScoreEvolution } from "@/modules/quality/infrastructure/quality.gateway";
import { CordialityBadge } from "@/modules/quality/ui/CordialityBadge";

const AGENT_LINE_COLORS = [
  "#10b981", // emerald
  "#3b82f6", // blue
  "#f59e0b", // amber
  "#8b5cf6", // violet
  "#ec4899", // pink
];

const MAX_SELECTED_AGENTS = 5;

function formatBucketLabel(bucket: string, granularity: QualityScoreGranularity): string {
  const [y, m, d] = bucket.split("-");
  if (!y || !m) return bucket;
  if (granularity === "month") return `${m}/${y}`;
  return `${d ?? "01"}/${m}`;
}

function MiniSparkline({ points }: { points: Array<{ bucket: string; avgScore: number }> }) {
  if (points.length < 2) {
    return <span className="text-[11px] text-muted-foreground">—</span>;
  }
  const width = 84;
  const height = 24;
  const pad = 3;
  const min = Math.min(...points.map((p) => p.avgScore), 0);
  const max = Math.max(...points.map((p) => p.avgScore), 100);
  const span = Math.max(1, max - min);

  const coords = points.map((p, i) => {
    const x = pad + (i / (points.length - 1)) * (width - pad * 2);
    const y = height - pad - ((p.avgScore - min) / span) * (height - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const first = points[0]!.avgScore;
  const last = points[points.length - 1]!.avgScore;
  const stroke = last > first ? "#10b981" : last < first ? "#ef4444" : "#64748b";

  return (
    <svg width={width} height={height} className="overflow-visible" aria-hidden="true">
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords.join(" ")}
      />
    </svg>
  );
}

interface QualityScoreEvolutionPanelProps {
  from?: string;
  to?: string;
  departmentId?: string;
  agentId?: string;
}

export function QualityScoreEvolutionPanel({
  from,
  to,
  departmentId,
  agentId,
}: QualityScoreEvolutionPanelProps) {
  const [granularity, setGranularity] = useState<QualityScoreGranularity>("day");
  const [selectedAgentIds, setSelectedAgentIds] = useState<string[]>([]);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["quality", "score-evolution", from, to, granularity, departmentId, agentId],
    queryFn: () =>
      getQualityScoreEvolution({
        from,
        to,
        granularity,
        departmentId: departmentId || undefined,
        agentId: agentId || undefined,
      }),
    staleTime: 30_000,
  });

  useEffect(() => {
    const agents = data?.agents ?? [];
    if (agents.length === 0) {
      setSelectedAgentIds([]);
      return;
    }
    setSelectedAgentIds((prev) => {
      const validPrev = prev.filter((id) => agents.some((a) => a.agentId === id));
      if (validPrev.length > 0) return validPrev.slice(0, MAX_SELECTED_AGENTS);
      return agents.slice(0, MAX_SELECTED_AGENTS).map((a) => a.agentId);
    });
  }, [data?.agents]);

  const toggleAgent = (id: string) => {
    setSelectedAgentIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= MAX_SELECTED_AGENTS) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const selectedAgents: AgentScoreGrowthSummaryDto[] = useMemo(() => {
    const all = data?.agents ?? [];
    return selectedAgentIds
      .map((id) => all.find((a) => a.agentId === id))
      .filter((a): a is AgentScoreGrowthSummaryDto => Boolean(a));
  }, [data?.agents, selectedAgentIds]);

  const chartData = useMemo(() => {
    const buckets = data?.buckets ?? [];
    return buckets.map((b) => {
      const row: Record<string, string | number | null> = {
        bucket: b.bucket,
        label: formatBucketLabel(b.bucket, granularity),
        teamAvg: b.teamAvgScore,
      };
      for (const a of selectedAgents) {
        row[a.agentId] = b.byAgent[a.agentId]?.avgScore ?? null;
      }
      return row;
    });
  }, [data?.buckets, granularity, selectedAgents]);

  if (isLoading) {
    return (
      <div className="p-8 rounded-2xl border border-border bg-card text-center text-sm text-muted-foreground">
        Cargando evolución del score de calidad...
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="p-6 rounded-2xl border border-danger/30 bg-danger/5 text-sm text-danger">
        No se pudo cargar la evolución del score de calidad.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Encabezado y selector de granularidad */}
      <div className="bg-card border border-border rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-foreground">
              Evolución del Score de Calidad por Agente
            </h3>
            <p className="text-xs text-muted-foreground">
              Compara hasta {MAX_SELECTED_AGENTS} agentes a la vez frente al promedio del equipo
              (línea punteada).
            </p>
          </div>

          <div className="flex items-center gap-1 bg-muted/50 p-1 rounded-xl border border-border">
            {(
              [
                { id: "day", label: "Diario" },
                { id: "week", label: "Semanal" },
                { id: "month", label: "Mensual" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setGranularity(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  granularity === opt.id
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {chartData.length === 0 ? (
          <div className="h-64 flex items-center justify-center text-xs text-muted-foreground border border-dashed border-border rounded-xl">
            No hay evaluaciones de calidad completadas en este rango de fechas.
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    fontSize: "12px",
                    borderColor: "var(--border)",
                    backgroundColor: "var(--card)",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Line
                  type="monotone"
                  dataKey="teamAvg"
                  name="Promedio Equipo"
                  stroke="#94a3b8"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={false}
                  connectNulls
                />
                {selectedAgents.map((agent, idx) => (
                  <Line
                    key={agent.agentId}
                    type="monotone"
                    dataKey={agent.agentId}
                    name={agent.agentName}
                    stroke={AGENT_LINE_COLORS[idx % AGENT_LINE_COLORS.length]}
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                    activeDot={{ r: 5 }}
                    connectNulls
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Tabla de Crecimiento (Delta vs período anterior) */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-xs">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
              Crecimiento vs. Período Anterior
            </h4>
            <p className="text-[11px] text-muted-foreground">
              Marca hasta {MAX_SELECTED_AGENTS} agentes para compararlos en la gráfica superior.
            </p>
          </div>
          <span className="text-[11px] font-semibold text-muted-foreground">
            {selectedAgentIds.length}/{MAX_SELECTED_AGENTS} seleccionados
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-muted/50 text-[11px] uppercase tracking-wider text-muted-foreground border-b border-border">
              <tr>
                <th className="px-4 py-3 w-10">Ver</th>
                <th className="px-4 py-3">Agente</th>
                <th className="px-4 py-3">Área</th>
                <th className="px-4 py-3">Score Anterior</th>
                <th className="px-4 py-3">Score Actual</th>
                <th className="px-4 py-3">Variación (Δ)</th>
                <th className="px-4 py-3">Tendencia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {data.agents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                    Sin evaluaciones para comparar en este período.
                  </td>
                </tr>
              ) : (
                data.agents.map((a) => {
                  const selectedIdx = selectedAgentIds.indexOf(a.agentId);
                  const isSelected = selectedIdx >= 0;
                  const lineColor = isSelected
                    ? AGENT_LINE_COLORS[selectedIdx % AGENT_LINE_COLORS.length]
                    : undefined;

                  return (
                    <tr
                      key={a.agentId}
                      onClick={() => toggleAgent(a.agentId)}
                      className="hover:bg-muted/30 transition-colors cursor-pointer"
                    >
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleAgent(a.agentId)}
                          onClick={(e) => e.stopPropagation()}
                          aria-label={`Comparar a ${a.agentName}`}
                          className="accent-primary size-3.5 cursor-pointer"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {lineColor && (
                            <span
                              className="size-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: lineColor }}
                            />
                          )}
                          <span className="font-semibold text-foreground">{a.agentName}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {a.departmentName ?? "Sin área"}
                      </td>
                      <td className="px-4 py-3">
                        {a.previousAvgScore !== null ? (
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold">{a.previousAvgScore.toFixed(1)}</span>
                            <span className="text-[11px] text-muted-foreground">
                              ({a.previousReviewsCount})
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {a.currentAvgScore !== null ? (
                          <div className="flex items-center gap-1.5">
                            <CordialityBadge score={Math.round(a.currentAvgScore)} />
                            <span className="text-[11px] text-muted-foreground">
                              ({a.currentReviewsCount} eval.)
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {a.deltaScore === null ? (
                          <span className="text-muted-foreground">—</span>
                        ) : a.deltaScore > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                            <TrendingUp className="size-3" />+{a.deltaScore.toFixed(1)} pts
                          </span>
                        ) : a.deltaScore < 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400">
                            <TrendingDown className="size-3" />
                            {a.deltaScore.toFixed(1)} pts
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-muted text-muted-foreground">
                            <Minus className="size-3" />
                            0.0 pts
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <MiniSparkline points={a.trendPoints} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
