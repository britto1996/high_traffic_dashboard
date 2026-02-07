"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  buildTrafficLogBatch,
  fetchInitialTrafficLogs,
  fetchProductionMetrics,
} from "../services/metrics.service";
import type { MetricDisplay, MetricKey, TrafficLogEntry } from "../types/metrics";

const METRICS_QUERY_KEY = ["metrics"] as const;
const LOGS_QUERY_KEY = ["trafficLogs"] as const;

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatDecimal(value: number, fractionDigits: number): string {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

function trimLogs(logs: TrafficLogEntry[], max: number): TrafficLogEntry[] {
  if (logs.length <= max) return logs;
  return logs.slice(logs.length - max);
}

function percent(count: number, total: number): number {
  if (total <= 0) return 0;
  return Number(((count / total) * 100).toFixed(1));
}

function formatTimeLabel(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export type UseMetricsResult = {
  metricCards: MetricDisplay[];
  logs: TrafficLogEntry[];
  topEndpoints: {
    endpoint: string;
    count: number;
    avgResponseTimeMs: number;
    p95ResponseTimeMs: number;
    errorRatePercent: number;
  }[];
  statusMix: {
    label: "2xx" | "4xx" | "5xx";
    count: number;
    percent: number;
  }[];
  latencyBuckets: {
    label: string;
    count: number;
    percent: number;
  }[];
  recentIssues: {
    id: string;
    timestampLabel: string;
    endpoint: string;
    statusCode: number;
    responseTimeMs: number;
  }[];
  operationalSummary: {
    label: string;
    value: string;
    sublabel?: string;
  }[];
  isInitialLoading: boolean;
  isBackgroundFetching: boolean;
  hasError: boolean;
  errorMessage?: string;
  lastUpdatedLabel: string;
  draggingMetricKey: MetricKey | null;
  onMetricDragStart: (key: MetricKey) => void;
  onMetricDrop: (key: MetricKey) => void;
  onMetricDragEnd: () => void;
  retry: () => void;
};

const DEFAULT_METRIC_ORDER: MetricKey[] = [
  "activeUsers",
  "requestsPerMinute",
  "avgResponseTimeMs",
  "errorRatePercent",
];

function swapOrder(order: MetricKey[], from: MetricKey, to: MetricKey): MetricKey[] {
  if (from === to) return order;
  const fromIndex = order.indexOf(from);
  const toIndex = order.indexOf(to);
  if (fromIndex < 0 || toIndex < 0) return order;

  const next = order.slice();
  next[fromIndex] = to;
  next[toIndex] = from;
  return next;
}

export function useMetrics(): UseMetricsResult {
  const queryClient = useQueryClient();
  const [metricOrder, setMetricOrder] = useState<MetricKey[]>(DEFAULT_METRIC_ORDER);
  const [draggingMetricKey, setDraggingMetricKey] = useState<MetricKey | null>(null);

  const metricsQuery = useQuery({
    queryKey: METRICS_QUERY_KEY,
    queryFn: fetchProductionMetrics,
    refetchInterval: 3000,
    refetchIntervalInBackground: true,
  });

  const logsQuery = useQuery({
    queryKey: LOGS_QUERY_KEY,
    queryFn: async () => {
      const response = await fetchInitialTrafficLogs();
      return response.logs;
    },
  });

  useEffect(() => {
    if (!logsQuery.data || logsQuery.isError) return;

    const intervalId = window.setInterval(() => {
      const batch = buildTrafficLogBatch(18);

      queryClient.setQueryData<TrafficLogEntry[]>(LOGS_QUERY_KEY, (current) => {
        const currentLogs = Array.isArray(current)
          ? current
          : logsQuery.data ?? [];
        const next = currentLogs.concat(batch);
        return trimLogs(next, 5000);
      });
    }, 3000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [logsQuery.data, logsQuery.isError, queryClient]);

  const metricCards = useMemo<MetricDisplay[]>(() => {
    const snapshot = metricsQuery.data?.snapshot;
    const activeUsers = snapshot?.activeUsers;
    const rpm = snapshot?.requestsPerMinute;
    const avg = snapshot?.avgResponseTimeMs;
    const errorRate = snapshot?.errorRatePercent;

    return [
      {
        key: "activeUsers",
        label: "Active Users",
        value: activeUsers === undefined ? "—" : formatNumber(activeUsers),
        sublabel: "right now",
      },
      {
        key: "requestsPerMinute",
        label: "Requests per Minute",
        value: rpm === undefined ? "—" : formatNumber(rpm),
        sublabel: "last 60s",
      },
      {
        key: "avgResponseTimeMs",
        label: "Average Response Time",
        value: avg === undefined ? "—" : `${formatNumber(avg)} ms`,
        sublabel: "p50-ish",
      },
      {
        key: "errorRatePercent",
        label: "Error Rate",
        value: errorRate === undefined ? "—" : `${formatDecimal(errorRate, 2)}%`,
        sublabel: "4xx + 5xx",
      },
    ];
  }, [metricsQuery.data]);

  const orderedMetricCards = useMemo<MetricDisplay[]>(() => {
    const byKey = new Map(metricCards.map((c) => [c.key, c] as const));
    return metricOrder
      .map((key) => byKey.get(key))
      .filter((c): c is MetricDisplay => Boolean(c));
  }, [metricCards, metricOrder]);

  const logs = logsQuery.data ?? [];

  const analysisLogs = useMemo(() => {
    return logs.length > 900 ? logs.slice(logs.length - 900) : logs;
  }, [logs]);

  const statusMix = useMemo(() => {
    const total = analysisLogs.length;
    let ok = 0;
    let client = 0;
    let server = 0;

    for (const entry of analysisLogs) {
      if (entry.statusCode >= 500) server += 1;
      else if (entry.statusCode >= 400) client += 1;
      else ok += 1;
    }

    return [
      { label: "2xx" as const, count: ok, percent: percent(ok, total) },
      { label: "4xx" as const, count: client, percent: percent(client, total) },
      { label: "5xx" as const, count: server, percent: percent(server, total) },
    ];
  }, [analysisLogs]);

  const latencyBuckets = useMemo(() => {
    const buckets = [
      { label: "<100ms", min: 0, max: 99 },
      { label: "100–199ms", min: 100, max: 199 },
      { label: "200–399ms", min: 200, max: 399 },
      { label: "400–799ms", min: 400, max: 799 },
      { label: "≥800ms", min: 800, max: Number.POSITIVE_INFINITY },
    ] as const;

    const counts = new Array(buckets.length).fill(0) as number[];
    for (const entry of analysisLogs) {
      for (let i = 0; i < buckets.length; i += 1) {
        const b = buckets[i];
        if (!b) continue;
        if (entry.responseTimeMs >= b.min && entry.responseTimeMs <= b.max) {
          counts[i] = (counts[i] ?? 0) + 1;
          break;
        }
      }
    }

    const total = analysisLogs.length;
    return buckets.map((b, i) => ({
      label: b.label,
      count: counts[i] ?? 0,
      percent: percent(counts[i] ?? 0, total),
    }));
  }, [analysisLogs]);

  const topEndpoints = useMemo(() => {
    type Agg = {
      endpoint: string;
      count: number;
      errorCount: number;
      totalMs: number;
      times: number[];
    };

    const map = new Map<string, Agg>();
    for (const entry of analysisLogs) {
      const existing = map.get(entry.endpoint);
      const isError = entry.statusCode >= 400;
      if (existing) {
        existing.count += 1;
        existing.errorCount += isError ? 1 : 0;
        existing.totalMs += entry.responseTimeMs;
        existing.times.push(entry.responseTimeMs);
      } else {
        map.set(entry.endpoint, {
          endpoint: entry.endpoint,
          count: 1,
          errorCount: isError ? 1 : 0,
          totalMs: entry.responseTimeMs,
          times: [entry.responseTimeMs],
        });
      }
    }

    const stats = Array.from(map.values()).map((agg) => {
      const sorted = agg.times.slice().sort((a, b) => a - b);
      const p95Index = Math.max(0, Math.ceil(sorted.length * 0.95) - 1);
      const p95 = sorted[p95Index] ?? 0;
      return {
        endpoint: agg.endpoint,
        count: agg.count,
        avgResponseTimeMs: Math.round(agg.totalMs / Math.max(1, agg.count)),
        p95ResponseTimeMs: p95,
        errorRatePercent: percent(agg.errorCount, agg.count),
      };
    });

    stats.sort((a, b) => b.count - a.count);
    return stats.slice(0, 10);
  }, [analysisLogs]);

  const recentIssues = useMemo(() => {
    return analysisLogs
      .filter((l) => l.statusCode >= 500)
      .slice(-12)
      .reverse()
      .map((l) => ({
        id: l.id,
        timestampLabel: formatTimeLabel(l.timestamp),
        endpoint: l.endpoint,
        statusCode: l.statusCode,
        responseTimeMs: l.responseTimeMs,
      }));
  }, [analysisLogs]);

  const operationalSummary = useMemo(() => {
    const snapshot = metricsQuery.data?.snapshot;
    if (!snapshot) {
      return [
        { label: "Estimated RPS", value: "—" },
        { label: "Errors/min", value: "—" },
        { label: "Slow requests (>=400ms)", value: "—" },
        { label: "Availability (sim)", value: "—" },
      ];
    }

    const rps = snapshot.requestsPerMinute / 60;
    const errorsPerMin = (snapshot.requestsPerMinute * snapshot.errorRatePercent) / 100;
    const slowPercent = Number(
      (
        (latencyBuckets.find((b) => b.label === "400–799ms")?.percent ?? 0) +
        (latencyBuckets.find((b) => b.label === "≥800ms")?.percent ?? 0)
      ).toFixed(1),
    );
    const availability = Number((100 - snapshot.errorRatePercent).toFixed(2));

    return [
      { label: "Estimated RPS", value: formatDecimal(rps, 1), sublabel: "derived from RPM" },
      { label: "Errors/min", value: formatDecimal(errorsPerMin, 0), sublabel: "derived from error rate" },
      { label: "Slow requests (>=400ms)", value: `${formatDecimal(slowPercent, 1)}%`, sublabel: "windowed from logs" },
      { label: "Availability (sim)", value: `${formatDecimal(availability, 2)}%`, sublabel: "100 - error rate" },
    ];
  }, [latencyBuckets, metricsQuery.data]);

  const lastUpdatedLabel = useMemo(() => {
    const iso = metricsQuery.data?.snapshot.generatedAt;
    if (!iso) return "—";
    return formatTimeLabel(iso);
  }, [metricsQuery.data]);

  const isInitialLoading = metricsQuery.isLoading || logsQuery.isLoading;
  const isBackgroundFetching = metricsQuery.isFetching && !metricsQuery.isLoading;

  const hasError = Boolean(metricsQuery.isError || logsQuery.isError);
  const errorMessage =
    metricsQuery.error instanceof Error
      ? metricsQuery.error.message
      : logsQuery.error instanceof Error
        ? logsQuery.error.message
        : undefined;

  const retry = (): void => {
    void metricsQuery.refetch();
    void logsQuery.refetch();
  };

  const onMetricDragStart = (key: MetricKey): void => {
    setDraggingMetricKey(key);
  };

  const onMetricDrop = (key: MetricKey): void => {
    setMetricOrder((current) => {
      if (!draggingMetricKey) return current;
      return swapOrder(current, draggingMetricKey, key);
    });
    setDraggingMetricKey(null);
  };

  const onMetricDragEnd = (): void => {
    setDraggingMetricKey(null);
  };

  return {
    metricCards: orderedMetricCards,
    logs,
    topEndpoints,
    statusMix,
    latencyBuckets,
    recentIssues,
    operationalSummary,
    isInitialLoading,
    isBackgroundFetching,
    hasError,
    errorMessage,
    lastUpdatedLabel,
    draggingMetricKey,
    onMetricDragStart,
    onMetricDrop,
    onMetricDragEnd,
    retry,
  };
}
