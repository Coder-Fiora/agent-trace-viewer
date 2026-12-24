import type { NormalizedTrace } from '../types/trace';

export interface TraceMetrics {
  spanCount: number;
  totalDurationMs: number;
  errorCount: number;
  blockedCount: number;
  totalTokens: number;
  p95SpanMs: number;
  estimatedCostUsd: number;
}

export function computeTraceMetrics(trace: NormalizedTrace): TraceMetrics {
  const spans = trace.spans;
  const durations = spans.map((s) => s.durationMs).sort((a, b) => a - b);
  const p95Idx = durations.length > 0 ? Math.min(durations.length - 1, Math.floor(durations.length * 0.95)) : 0;

  let errorCount = 0;
  let blockedCount = 0;
  let promptTokens = 0;
  let completionTokens = 0;

  for (const s of spans) {
    if (s.status === 'error') errorCount += 1;
    if (s.status === 'blocked') blockedCount += 1;
    promptTokens += s.tokens?.promptTokens ?? 0;
    completionTokens += s.tokens?.completionTokens ?? 0;
  }

  const totalTokens = promptTokens + completionTokens;
  // Rough blended estimate ($2.50 / 1M input, $10 / 1M output)
  const estimatedCostUsd = Number(((promptTokens * 2.5 + completionTokens * 10) / 1_000_000).toFixed(5));

  return {
    spanCount: spans.length,
    totalDurationMs: trace.totalDurationMs,
    errorCount,
    blockedCount,
    totalTokens,
    p95SpanMs: durations[p95Idx] ?? 0,
    estimatedCostUsd,
  };
}
