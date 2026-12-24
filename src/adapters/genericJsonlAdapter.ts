import type { NormalizedTrace, SpanStatus, TraceSpan } from '../types/trace';

export function parseGenericTrace(
  records: unknown[],
  fileName = 'trace.jsonl',
  screenshots: Record<string, string> = {},
): NormalizedTrace {
  let cursorMs = 0;

  const spans: TraceSpan[] = records.map((rec, idx) => {
    const obj = (rec && typeof rec === 'object' ? rec : { value: rec }) as Record<string, unknown>;
    const name = String(
      obj.name ?? obj.tool ?? obj.tool_name ?? obj.event ?? obj.type ?? `span_${idx + 1}`,
    );
    const durationMs = Math.max(
      1,
      Math.round(Number(obj.duration_ms ?? obj.ms ?? obj.latency_ms ?? 50) || 50),
    );
    const startMs = cursorMs;
    cursorMs += durationMs;

    const rawStatus = String(obj.status ?? (obj.ok === false || obj.error ? 'error' : 'ok')).toLowerCase();
    const status: SpanStatus =
      rawStatus === 'error' || rawStatus === 'failed'
        ? 'error'
        : rawStatus === 'blocked' || rawStatus === 'denied'
          ? 'blocked'
          : 'ok';

    const summary = String(obj.summary ?? obj.msg ?? obj.message ?? name).slice(0, 140);

    return {
      id: String(obj.id ?? `gen_${idx}`),
      index: idx,
      name,
      kind: 'tool',
      status,
      startMs,
      durationMs,
      summary,
      input: obj.input ?? obj.args ?? obj.arguments,
      output: obj.output ?? obj.result ?? obj.response,
      error: typeof obj.error === 'string' ? obj.error : undefined,
      tags: { format: 'generic' },
      raw: rec,
    };
  });

  const maxEnd = spans.reduce((acc, s) => Math.max(acc, s.startMs + s.durationMs), 1);

  return {
    id: `trace_gen_${Date.now()}`,
    title: fileName,
    format: 'generic',
    sourceFile: fileName,
    totalDurationMs: maxEnd,
    spans,
    screenshots,
  };
}
