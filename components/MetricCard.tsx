"use client";

import { memo } from "react";
import type { MetricKey } from "../types/metrics";

export type MetricCardProps = {
  metricKey: MetricKey;
  label: string;
  value: string;
  sublabel?: string;
  isLoading: boolean;
  isDragTarget: boolean;
  isDragging: boolean;
  onDragStart: () => void;
  onDrop: () => void;
  onDragEnd: () => void;
};

function MetricCardComponent({
  metricKey,
  label,
  value,
  sublabel,
  isLoading,
  isDragTarget,
  isDragging,
  onDragStart,
  onDrop,
  onDragEnd,
}: MetricCardProps): React.ReactNode {
  const dropRing = isDragTarget ? "ring-2 ring-sky-500/60" : "ring-0";
  const dragOpacity = isDragging ? "opacity-70" : "opacity-100";

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", metricKey);
        e.dataTransfer.effectAllowed = "move";
        onDragStart();
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
      }}
      onDrop={(e) => {
        e.preventDefault();
        onDrop();
      }}
      onDragEnd={onDragEnd}
      className={`group rounded-2xl border border-black/10 bg-white p-5 outline-none ring-offset-2 ring-offset-zinc-50 hover:border-black/20 dark:border-white/15 dark:bg-black dark:ring-offset-black ${dropRing} ${dragOpacity}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-black/60 dark:text-white/60">
            {label}
          </div>
        </div>

        <div className="select-none text-black/40 dark:text-white/40" aria-hidden>
          <span className="inline-flex items-center rounded-md border border-black/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide dark:border-white/15">
            Drag
          </span>
        </div>
      </div>

      <div className="mt-3">
        {isLoading ? (
          <div className="space-y-2">
            <div className="h-8 w-40 rounded-lg bg-black/10 dark:bg-white/10" />
            <div className="h-4 w-24 rounded-lg bg-black/10 dark:bg-white/10" />
          </div>
        ) : (
          <div className="space-y-1">
            <div className="text-3xl font-semibold tracking-tight text-black dark:text-white">
              {value}
            </div>
            {sublabel ? (
              <div className="text-xs text-black/60 dark:text-white/60">
                {sublabel}
              </div>
            ) : null}
          </div>
        )}
      </div>

      <div className="mt-4 h-1 w-full rounded-full bg-black/5 dark:bg-white/10">
        <div className="h-1 w-1/2 rounded-full bg-sky-500/50" />
      </div>
    </div>
  );
}

const MetricCard = memo(MetricCardComponent);
export default MetricCard;
