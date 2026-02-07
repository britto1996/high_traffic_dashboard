"use client";

import { memo, useMemo } from "react";
import { FixedSizeList as List, areEqual, type ListChildComponentProps } from "react-window";
import type { TrafficLogEntry } from "../types/metrics";

export type LogsTableProps = {
  logs: TrafficLogEntry[];
  isLoading: boolean;
};

type ItemData = {
  items: TrafficLogEntry[];
};

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

const Row = memo(function Row({
  index,
  style,
  data,
}: ListChildComponentProps<ItemData>): React.ReactNode {
  const entry = data.items[index];
  if (!entry) return null;

  const statusTone =
    entry.statusCode >= 500
      ? "text-red-700 dark:text-red-400"
      : entry.statusCode >= 400
        ? "text-amber-700 dark:text-amber-400"
        : "text-emerald-700 dark:text-emerald-400";

  return (
    <div
      style={style}
      className="grid grid-cols-12 items-center border-b border-black/5 px-3 text-sm dark:border-white/10"
    >
      <div className="col-span-3 font-mono text-black/70 dark:text-white/70">
        {formatTimestamp(entry.timestamp)}
      </div>
      <div className="col-span-5 truncate text-black dark:text-white">
        {entry.endpoint}
      </div>
      <div className="col-span-2 font-mono text-black/70 dark:text-white/70">
        {entry.responseTimeMs} ms
      </div>
      <div className={`col-span-2 font-mono font-semibold ${statusTone}`}>
        {entry.statusCode}
      </div>
    </div>
  );
}, areEqual);

function LogsTableComponent({ logs, isLoading }: LogsTableProps): React.ReactNode {
  const itemData = useMemo<ItemData>(() => ({ items: logs }), [logs]);

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-black/70 dark:text-white/70">
        Live Traffic Logs
      </h2>

      <div className="overflow-hidden rounded-2xl border border-black/10 bg-white dark:border-white/15 dark:bg-black">
        <div className="grid grid-cols-12 border-b border-black/10 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-black/60 dark:border-white/15 dark:text-white/60">
          <div className="col-span-3">Timestamp</div>
          <div className="col-span-5">Endpoint</div>
          <div className="col-span-2">Resp (ms)</div>
          <div className="col-span-2">Status</div>
        </div>

        {isLoading ? (
          <div className="space-y-2 p-3">
            {Array.from({ length: 10 }).map((_, i) => (
              <div
                key={i}
                className="h-8 w-full rounded-lg bg-black/10 dark:bg-white/10"
              />
            ))}
          </div>
        ) : logs.length === 0 ? (
          <div className="p-6 text-sm text-black/70 dark:text-white/70">
            No traffic yet.
          </div>
        ) : (
          <List
            height={420}
            width="100%"
            itemCount={logs.length}
            itemSize={40}
            itemData={itemData}
          >
            {Row}
          </List>
        )}
      </div>
    </section>
  );
}

const LogsTable = memo(LogsTableComponent);
export default LogsTable;
