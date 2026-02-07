# High-Traffic Real-Time Analytics Dashboard (Next.js App Router)

A production-style, performance-optimized dashboard UI that simulates **high-traffic metrics** and **live traffic logs** in near real-time.

- **Route:** `/`
- **Refresh cadence:** metrics + log batches every ~3 seconds
- **Backend:** none (mock services with latency + random failure)

## Project Overview

This app renders:

- A header (“Production Metrics Dashboard”)
- Four KPI cards (Active Users, Requests per Minute, Avg Response Time, Error Rate)
- A virtualized “Live Traffic Logs” list (1000+ rows) rendered with `react-window`

The dashboard intentionally behaves like a real production surface: it has loading states, error states with retry, and background refetching.

## Why This Project Exists

High-traffic dashboards are usually dominated by **render performance** and **state management discipline**:

- Data changes frequently (near real-time)
- UI must stay responsive under sustained updates
- Components must avoid re-render cascades
- Lists must be virtualized to keep DOM + layout work bounded

This project is designed to showcase senior frontend practices around those constraints.

## Architecture Decisions

The structure is intentionally “enterprise-ish” and layered:

- **`services/`** contains all data-fetching logic (mocked API calls, latency, failure simulation)
- **`hooks/`** contains React Query integration (polling, cache updates, derived display models)
- **`components/`** are presentational and receive data via props (no fetching, no side effects)
- **`types/`** defines strict contracts for metrics + logs
- **`lib/`** owns shared infrastructure (React Query client configuration)

This separation keeps responsibilities clear and makes it easy to scale the surface area without turning components into “god files”.

## Performance Optimizations

Key optimizations implemented:

- **Polling with background refetching:** metrics refetch every 3s via TanStack Query (`refetchIntervalInBackground`), avoiding manual timers in UI.
- **Memoization boundaries:** heavy renderers are wrapped with `React.memo` to prevent prop-stable re-renders.
- **Derived UI models in the hook:** the hook returns a `metricCards` display model so components stay simple and stable.
- **Virtualized logs:** `react-window` renders only visible rows, so the DOM stays small even with thousands of entries.
- **Row-level memoization:** log rows use `react-window`’s `areEqual` comparator to avoid repainting unchanged rows.

## How This Scales to Millions of Users

The UI patterns here translate directly to real systems:

- **Query caching + deduplication:** React Query prevents thundering herds and keeps data consistent across components.
- **Bounded rendering cost:** virtualization + memoization ensures the UI cost is tied to viewport size, not total data size.
- **Predictable data ownership:** a clean service/hook boundary makes it straightforward to swap mocks for real APIs (REST, GraphQL, gRPC, SSE).
- **Operational UX:** loading, error, and retry flows are first-class so the dashboard degrades gracefully under partial outages.

In a real deployment, the next step would be replacing polling with push (SSE/WebSockets) for better tail latency and reduced client work.

## What I Would Improve With More Time

- Add **SSE/WebSocket** transport for logs + metrics to reduce polling overhead.
- Introduce **rate limiting / backoff** strategies when failures spike.
- Add **observability hooks** (client-side perf marks, error boundaries, telemetry) to measure and tune real-world behavior.
- Implement **accessibility pass** (table semantics, focus states, screen reader announcements for refresh failures).
- Add **component-level tests** (React Testing Library) and hook tests (QueryClient + MSW) for regression-proofing.

## Getting Started

```bash
npm install
npm run dev
```

Open http://localhost:3000
