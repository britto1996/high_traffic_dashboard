import type {
  LogsResponse,
  MetricsResponse,
  MetricsSnapshot,
  TrafficLogEntry,
} from "../types/metrics";

const METRICS_LATENCY_MS = { min: 180, max: 650 } as const;
const LOGS_LATENCY_MS = { min: 250, max: 900 } as const;

const FAILURE_RATE = 0.12; // 12% simulated failures

const endpoints = [
  "GET /api/search",
  "GET /api/products",
  "GET /api/products/:id",
  "POST /api/checkout",
  "POST /api/login",
  "GET /api/profile",
  "GET /api/orders",
  "POST /api/events",
  "GET /health",
];

const okStatusCodes = [200, 201, 204] as const;
const clientErrorCodes = [400, 401, 403, 404, 429] as const;
const serverErrorCodes = [500, 502, 503] as const;

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

let currentMetrics: Mutable<MetricsSnapshot> = {
  activeUsers: 5200,
  requestsPerMinute: 68000,
  avgResponseTimeMs: 210,
  errorRatePercent: 0.6,
  generatedAt: new Date().toISOString(),
};

let logSeq = 0;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function randInt(min: number, max: number): number {
  return Math.floor(min + Math.random() * (max - min + 1));
}

function randFloat(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function jitter(
  value: number,
  { min, max, maxDelta }: { min: number; max: number; maxDelta: number },
): number {
  const delta = randFloat(-maxDelta, maxDelta);
  return clamp(value + delta, min, max);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function shouldFail(): boolean {
  return Math.random() < FAILURE_RATE;
}

function sampleStatusCode(errorRatePercent: number): number {
  const errorProbability = clamp(errorRatePercent / 100, 0, 0.3);
  const r = Math.random();

  if (r < errorProbability * 0.6) {
    return serverErrorCodes[randInt(0, serverErrorCodes.length - 1)] ?? 500;
  }

  if (r < errorProbability) {
    return clientErrorCodes[randInt(0, clientErrorCodes.length - 1)] ?? 400;
  }

  return okStatusCodes[randInt(0, okStatusCodes.length - 1)] ?? 200;
}

function buildLogEntry(snapshot: MetricsSnapshot): TrafficLogEntry {
  logSeq += 1;

  const endpoint = endpoints[randInt(0, endpoints.length - 1)] ?? "GET /";
  const statusCode = sampleStatusCode(snapshot.errorRatePercent);

  const base = snapshot.avgResponseTimeMs;
  const penalty = statusCode >= 500 ? randInt(120, 900) : statusCode >= 400 ? randInt(40, 220) : 0;
  const jitterMs = randInt(-30, 60);
  const responseTimeMs = clamp(base + penalty + jitterMs, 10, 5000);

  return {
    id: `log_${Date.now()}_${logSeq}`,
    timestamp: new Date().toISOString(),
    endpoint,
    responseTimeMs,
    statusCode,
  };
}

function generateInitialLogs(count: number): TrafficLogEntry[] {
  const logs: TrafficLogEntry[] = [];
  const now = Date.now();

  for (let i = 0; i < count; i += 1) {
    const snapshot: MetricsSnapshot = {
      ...currentMetrics,
      generatedAt: new Date(now - (count - i) * 120).toISOString(),
    };

    const entry = buildLogEntry(snapshot);
    entry.timestamp = new Date(now - (count - i) * 120).toISOString();
    logs.push(entry);
  }

  return logs;
}

export async function fetchProductionMetrics(): Promise<MetricsResponse> {
  await sleep(randInt(METRICS_LATENCY_MS.min, METRICS_LATENCY_MS.max));

  if (shouldFail()) {
    throw new Error("Metrics service unavailable");
  }

  currentMetrics = {
    ...currentMetrics,
    activeUsers: Math.round(
      jitter(currentMetrics.activeUsers, { min: 800, max: 25000, maxDelta: 900 }),
    ),
    requestsPerMinute: Math.round(
      jitter(currentMetrics.requestsPerMinute, {
        min: 12000,
        max: 250000,
        maxDelta: 12000,
      }),
    ),
    avgResponseTimeMs: Math.round(
      jitter(currentMetrics.avgResponseTimeMs, { min: 60, max: 1200, maxDelta: 80 }),
    ),
    errorRatePercent: Number(
      jitter(currentMetrics.errorRatePercent, { min: 0.05, max: 6.5, maxDelta: 0.45 }).toFixed(2),
    ),
    generatedAt: new Date().toISOString(),
  };

  return { snapshot: { ...currentMetrics } };
}

export async function fetchInitialTrafficLogs(): Promise<LogsResponse> {
  await sleep(randInt(LOGS_LATENCY_MS.min, LOGS_LATENCY_MS.max));

  if (shouldFail()) {
    throw new Error("Logs service unavailable");
  }

  return { logs: generateInitialLogs(1500) };
}

export function buildTrafficLogBatch(size: number): TrafficLogEntry[] {
  const batch: TrafficLogEntry[] = [];
  for (let i = 0; i < size; i += 1) {
    batch.push(buildLogEntry(currentMetrics));
  }
  return batch;
}
