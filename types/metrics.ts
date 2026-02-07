export type MetricKey =
  | "activeUsers"
  | "requestsPerMinute"
  | "avgResponseTimeMs"
  | "errorRatePercent";

export type MetricsSnapshot = {
  activeUsers: number;
  requestsPerMinute: number;
  avgResponseTimeMs: number;
  errorRatePercent: number;
  generatedAt: string; // ISO timestamp
};

export type MetricDisplay = {
  key: MetricKey;
  label: string;
  value: string;
  sublabel?: string;
};

export type TrafficLogEntry = {
  id: string;
  timestamp: string; // ISO timestamp
  endpoint: string;
  responseTimeMs: number;
  statusCode: number;
};

export type MetricsResponse = {
  snapshot: MetricsSnapshot;
};

export type LogsResponse = {
  logs: TrafficLogEntry[];
};
