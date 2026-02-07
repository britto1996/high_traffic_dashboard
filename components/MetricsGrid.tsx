"use client";

import { memo } from "react";
import type { MetricDisplay, MetricKey } from "../types/metrics";
import MetricCard from "./MetricCard";

export type MetricsGridProps = {
  cards: MetricDisplay[];
  isLoading: boolean;
  isBackgroundFetching: boolean;
  draggingMetricKey: MetricKey | null;
  onMetricDragStart: (key: MetricKey) => void;
  onMetricDrop: (key: MetricKey) => void;
  onMetricDragEnd: () => void;
};

function MetricsGridComponent({
  cards,
  isLoading,
  isBackgroundFetching,
  draggingMetricKey,
  onMetricDragStart,
  onMetricDrop,
  onMetricDragEnd,
}: MetricsGridProps): React.ReactNode {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-black/70 dark:text-white/70">
            Metrics
          </h2>
          <div className="text-xs text-black/50 dark:text-white/50">
            Drag cards to reorder.
          </div>
        </div>
        {isBackgroundFetching ? (
          <div className="text-xs text-black/60 dark:text-white/60">
            Updating…
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <MetricCard
            key={card.key}
            metricKey={card.key}
            label={card.label}
            value={card.value}
            sublabel={card.sublabel}
            isLoading={isLoading}
            isDragging={draggingMetricKey === card.key}
            isDragTarget={Boolean(draggingMetricKey) && draggingMetricKey !== card.key}
            onDragStart={() => onMetricDragStart(card.key)}
            onDrop={() => onMetricDrop(card.key)}
            onDragEnd={onMetricDragEnd}
          />
        ))}
      </div>
    </section>
  );
}

const MetricsGrid = memo(MetricsGridComponent);
export default MetricsGrid;
