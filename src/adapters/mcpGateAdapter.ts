import type { NormalizedTrace, SpanStatus, TraceSpan } from '../types/trace';

interface McpGateAuditRow {
  schema_version?: string;
  source?: string;
  id?: string;
  span_id?: string;
  parent_span_id?: string | null;
  trace_id?: string;
  ts?: string;
  started_at?: string;
  ended_at?: string;
  caller_name?: string;
  role?: string;
  upstream_id?: string;
  tool_name?: string;
  decision?: string;
  approval_status?: string | null;
  rule_id?: string | null;
  policy_version?: number | null;
  status?: string;
  duration_ms?: number;
  approval_wait_ms?: number | null;
  upstream_duration_ms?: number | null;
  gateway_duration_ms?: number | null;
  redaction_hits?: number;
  args_redacted?: unknown;
  result_redacted?: unknown;
  error_msg?: string | null;
}

export function isMcpGateRecords(records: unknown[]): boolean {
  if (records.length === 0) return false;
  return records.some((r) => {
    if (!r || typeof r !== 'object') return false;
    const o = r as Record<string, unknown>;
    return (
      o.source === 'mcp-gate' ||
      (typeof o.tool_name === 'string' && typeof o.decision === 'string' && typeof o.caller_name === 'string')
    );
  });
}

function mapStatus(row: McpGateAuditRow): SpanStatus {
  if (
    row.status === 'blocked' ||
    row.status === 'policy_denied' ||
    row.status === 'approval_rejected' ||
    row.decision === 'deny' ||
    row.approval_status === 'rejected'
  ) {
    return 'blocked';
  }
  if (
    row.status === 'error' ||
    row.status === 'tool_error' ||
    row.status === 'transport_error' ||
    row.status === 'timeout' ||
    row.status === 'cancelled'
  ) {
    return 'error';
  }
  if (row.approval_status === 'pending') return 'pending';
  return 'ok';
}

function resolveStartEndEpochMs(row: McpGateAuditRow): { startEpochMs: number; durationMs: number } | null {
  const durationMs = Math.max(1, Math.round(row.duration_ms ?? 1));

  // Trace Schema v1.0: explicit started_at / ended_at
  if (row.started_at) {
    const startEpochMs = Date.parse(row.started_at);
    if (!Number.isNaN(startEpochMs)) {
      if (row.ended_at) {
        const endEpochMs = Date.parse(row.ended_at);
        if (!Number.isNaN(endEpochMs) && endEpochMs >= startEpochMs) {
          return { startEpochMs, durationMs: Math.max(1, Math.round(endEpochMs - startEpochMs)) };
        }
      }
      return { startEpochMs, durationMs };
    }
  }

  // Legacy mcp-gate format: `ts` is the completion timestamp, so subtract duration_ms to get start time
  const endStr = row.ended_at ?? row.ts;
  if (endStr) {
    const endEpochMs = Date.parse(endStr);
    if (!Number.isNaN(endEpochMs)) {
      return { startEpochMs: endEpochMs - durationMs, durationMs };
    }
  }

  return null;
}

export function parseMcpGateTrace(
  records: unknown[],
  fileName = 'mcp-gate-audit.jsonl',
  screenshots: Record<string, string> = {},
): NormalizedTrace {
  const rows = records as McpGateAuditRow[];
  const resolved = rows.map((r) => resolveStartEndEpochMs(r));
  const validStarts = resolved.filter((x): x is { startEpochMs: number; durationMs: number } => x !== null).map((x) => x.startEpochMs);
  const baseTs = validStarts.length > 0 ? Math.min(...validStarts) : 0;

  const spans: TraceSpan[] = rows.map((row, idx) => {
    const timing = resolved[idx];
    const durationMs = timing ? timing.durationMs : Math.max(1, Math.round(row.duration_ms ?? 1));
    const startMs = timing ? Math.max(0, timing.startEpochMs - baseTs) : idx * 100;
    const kind = row.decision === 'approval' ? 'approval' : 'tool';

    const timings =
      row.upstream_duration_ms !== null && row.upstream_duration_ms !== undefined
        ? {
            locate_ms: row.approval_wait_ms ?? Math.max(0, durationMs - row.upstream_duration_ms),
            act_ms: row.upstream_duration_ms,
            verify_ms: row.gateway_duration_ms ?? undefined,
            total_ms: durationMs,
          }
        : undefined;

    return {
      id: row.span_id ?? row.id ?? `mg_${idx}`,
      index: idx,
      name: row.tool_name ?? 'unknown_tool',
      kind,
      status: mapStatus(row),
      startMs,
      durationMs,
      summary: `${row.decision ?? 'allow'}${row.approval_status ? ` (${row.approval_status})` : ''} · ${row.caller_name ?? 'caller'} [${row.role ?? 'role'}]`,
      input: row.args_redacted,
      output: row.result_redacted,
      error: row.error_msg ?? undefined,
      timings,
      tags: {
        decision: row.decision ?? 'unknown',
        status_raw: row.status ?? 'unknown',
        role: row.role ?? 'unknown',
        upstream: row.upstream_id ?? 'unknown',
        ...(row.rule_id ? { rule: row.rule_id } : {}),
        ...(row.policy_version !== null && row.policy_version !== undefined
          ? { policy_v: `v${row.policy_version}` }
          : {}),
        ...(row.approval_wait_ms !== null && row.approval_wait_ms !== undefined
          ? { approval_wait_ms: String(row.approval_wait_ms) }
          : {}),
        ...(row.redaction_hits ? { redactions: String(row.redaction_hits) } : {}),
      },
      raw: row,
    };
  });

  // Sort chronologically by true start time for accurate waterfall display
  spans.sort((a, b) => a.startMs - b.startMs || a.index - b.index);
  spans.forEach((s, i) => {
    s.index = i;
  });

  const maxEnd = spans.reduce((acc, s) => Math.max(acc, s.startMs + s.durationMs), 1);

  return {
    id: `trace_mg_${Date.now()}`,
    title: `mcp-gate audit: ${fileName}`,
    format: 'mcp-gate',
    sourceFile: fileName,
    totalDurationMs: maxEnd,
    spans,
    screenshots,
  };
}
