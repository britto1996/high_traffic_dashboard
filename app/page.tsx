"use client";

import { Activity, AlertTriangle, Clock, Layers, Server } from "lucide-react";
import ErrorState from "../components/ErrorState";
import LogsTable from "../components/LogsTable";
import MetricsGrid from "../components/MetricsGrid";
import { useMetrics } from "../hooks/useMetrics";

export default function Home(): React.ReactNode {
  const {
    metricCards,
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
  } = useMetrics();

  const showBlockingError = hasError && !isInitialLoading && logs.length === 0;

  return (
    <div className="min-h-dvh">
      <header className="border-b border-black/10 bg-white dark:border-white/15 dark:bg-black">
        <div className="mx-auto max-w-6xl px-6 py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-black/10 bg-zinc-50 text-black/80 dark:border-white/15 dark:bg-white/5 dark:text-white/80">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-semibold tracking-tight">
                  Production Metrics Dashboard
                </h1>
                <p className="mt-1 text-sm text-black/60 dark:text-white/60">
                  Near real-time metrics and traffic logs.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center rounded-full border border-black/10 bg-zinc-50 px-3 py-1 font-medium text-black/70 dark:border-white/15 dark:bg-white/5 dark:text-white/70">
                Cluster: prod-us-east-1
              </span>
              <span className="inline-flex items-center rounded-full border border-black/10 bg-zinc-50 px-3 py-1 font-medium text-black/70 dark:border-white/15 dark:bg-white/5 dark:text-white/70">
                Refresh: 3s
              </span>
              <span className="inline-flex items-center rounded-full border border-black/10 bg-zinc-50 px-3 py-1 font-medium text-black/70 dark:border-white/15 dark:bg-white/5 dark:text-white/70">
                Last updated: {lastUpdatedLabel}
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        {showBlockingError ? (
          <ErrorState message={errorMessage} onRetry={retry} />
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              <MetricsGrid
                cards={metricCards}
                isLoading={isInitialLoading}
                isBackgroundFetching={isBackgroundFetching}
                draggingMetricKey={draggingMetricKey}
                onMetricDragStart={onMetricDragStart}
                onMetricDrop={onMetricDrop}
                onMetricDragEnd={onMetricDragEnd}
              />

              {hasError && errorMessage ? (
                <div className="rounded-2xl border border-black/10 bg-white p-4 text-sm text-black/70 dark:border-white/15 dark:bg-black dark:text-white/70">
                  Latest update failed: {errorMessage}.{" "}
                  <button
                    type="button"
                    onClick={retry}
                    className="font-semibold text-black underline underline-offset-4 hover:text-black/80 dark:text-white dark:hover:text-white/80"
                  >
                    Retry
                  </button>
                </div>
              ) : null}

              <LogsTable logs={logs} isLoading={isInitialLoading} />
            </div>

            <aside className="space-y-6 lg:col-span-4">
              <section className="rounded-2xl border border-black/10 bg-white p-5 dark:border-white/15 dark:bg-black">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Server className="h-4 w-4 text-black/60 dark:text-white/60" />
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-black/70 dark:text-white/70">
                      Operational Summary
                    </h2>
                  </div>
                  <span className="text-xs text-black/50 dark:text-white/50">windowed</span>
                </div>

                <div className="mt-4 space-y-3">
                  {operationalSummary.map((row) => (
                    <div key={row.label} className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs font-medium text-black/60 dark:text-white/60">
                          {row.label}
                        </div>
                        {row.sublabel ? (
                          <div className="mt-0.5 text-[11px] text-black/45 dark:text-white/45">
                            {row.sublabel}
                          </div>
                        ) : null}
                      </div>
                      <div className="font-mono text-sm font-semibold text-black dark:text-white">
                        {row.value}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border border-black/10 bg-white p-5 dark:border-white/15 dark:bg-black">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-black/60 dark:text-white/60" />
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-black/70 dark:text-white/70">
                    Status Mix
                  </h2>
                </div>

                <div className="mt-4 space-y-3">
                  {statusMix.map((s) => {
                    const tone =
                      s.label === "2xx"
                        ? "bg-emerald-500/35"
                        : s.label === "4xx"
                          ? "bg-amber-500/35"
                          : "bg-red-500/35";
                    return (
                      <div key={s.label} className="space-y-1">
                        <div className="flex items-center justify-between">
                          <div className="text-xs font-medium text-black/60 dark:text-white/60">
                            {s.label}
                          </div>
                          <div className="font-mono text-xs text-black/70 dark:text-white/70">
                            {s.count} ({s.percent}%)
                          </div>
                        </div>
                        <div className="h-2 w-full rounded-full bg-black/5 dark:bg-white/10">
                          <div
                            className={`h-2 rounded-full ${tone}`}
                            style={{ width: `${Math.min(100, Math.max(0, s.percent))}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="rounded-2xl border border-black/10 bg-white p-5 dark:border-white/15 dark:bg-black">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-black/60 dark:text-white/60" />
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-black/70 dark:text-white/70">
                    Latency Buckets
                  </h2>
                </div>

                <div className="mt-4 space-y-2">
                  {latencyBuckets.map((b) => (
                    <div key={b.label} className="flex items-center justify-between gap-3">
                      <div className="text-xs font-medium text-black/60 dark:text-white/60">
                        {b.label}
                      </div>
                      <div className="font-mono text-xs text-black/70 dark:text-white/70">
                        {b.count} ({b.percent}%)
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border border-black/10 bg-white p-5 dark:border-white/15 dark:bg-black">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-black/60 dark:text-white/60" />
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-black/70 dark:text-white/70">
                      Recent 5xx
                    </h2>
                  </div>
                  <span className="text-xs text-black/50 dark:text-white/50">last {recentIssues.length}</span>
                </div>

                <div className="mt-4 max-h-64 space-y-2 overflow-auto pr-1">
                  {recentIssues.length === 0 ? (
                    <div className="text-sm text-black/60 dark:text-white/60">No 5xx in the current window.</div>
                  ) : (
                    recentIssues.map((i) => (
                      <div
                        key={i.id}
                        className="rounded-xl border border-black/10 bg-zinc-50 px-3 py-2 text-sm dark:border-white/15 dark:bg-white/5"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="truncate font-mono text-xs text-black/60 dark:text-white/60">
                            {i.timestampLabel}
                          </div>
                          <div className="font-mono text-xs font-semibold text-red-700 dark:text-red-400">
                            {i.statusCode}
                          </div>
                        </div>
                        <div className="mt-1 truncate text-xs text-black/70 dark:text-white/70">
                          {i.endpoint}
                        </div>
                        <div className="mt-1 font-mono text-xs text-black/60 dark:text-white/60">
                          {i.responseTimeMs} ms
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>

              <section className="rounded-2xl border border-black/10 bg-white p-5 dark:border-white/15 dark:bg-black">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-black/70 dark:text-white/70">
                    Top Endpoints
                  </h2>
                  <span className="text-xs text-black/50 dark:text-white/50">windowed</span>
                </div>

                <div className="mt-4 max-h-80 space-y-2 overflow-auto pr-1">
                  {topEndpoints.map((e) => (
                    <div key={e.endpoint} className="rounded-xl border border-black/10 p-3 dark:border-white/15">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-black dark:text-white">
                            {e.endpoint}
                          </div>
                          <div className="mt-1 font-mono text-[11px] text-black/60 dark:text-white/60">
                            count={e.count} avg={e.avgResponseTimeMs}ms p95={e.p95ResponseTimeMs}ms
                          </div>
                        </div>
                        <div className="font-mono text-[11px] text-black/60 dark:text-white/60">
                          err {e.errorRatePercent}%
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
