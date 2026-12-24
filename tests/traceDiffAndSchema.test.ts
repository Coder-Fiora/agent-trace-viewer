import { describe, expect, it } from 'vitest';
import { parseMcpGateTrace } from '../src/adapters/mcpGateAdapter';
import { computeTraceDiff } from '../src/utils/traceDiff';

describe('mcp-gate timestamp semantics & Trace Schema v1.0', () => {
  it('computes startMs by subtracting duration_ms from legacy end timestamp ts', () => {
    // Call A: 10:00:00 -> 10:00:30 (30s approval wait), ts recorded at end 10:00:30
    // Call B: 10:00:05 -> 10:00:06 (1s fast read), ts recorded at end 10:00:06
    const trace = parseMcpGateTrace([
      {
        source: 'mcp-gate',
        id: 'sp_fast',
        ts: '2026-12-24T10:00:06.000Z',
        duration_ms: 1000,
        caller_name: 'analyst',
        role: 'analyst',
        tool_name: 'demo__read_doc',
        decision: 'allow',
        status: 'ok',
      },
      {
        source: 'mcp-gate',
        id: 'sp_slow',
        ts: '2026-12-24T10:00:30.000Z',
        duration_ms: 30000,
        caller_name: 'operator',
        role: 'operator',
        tool_name: 'demo__delete_record',
        decision: 'approval',
        approval_status: 'approved',
        status: 'ok',
      },
    ]);

    // sp_slow actually started at 10:00:00 (t=0ms), sp_fast started at 10:00:05 (t=5000ms)
    expect(trace.spans[0].id).toBe('sp_slow');
    expect(trace.spans[0].startMs).toBe(0);
    expect(trace.spans[0].durationMs).toBe(30000);
    expect(trace.spans[1].id).toBe('sp_fast');
    expect(trace.spans[1].startMs).toBe(5000);
    expect(trace.totalDurationMs).toBe(30000);
  });

  it('parses Trace Schema v1.0 started_at/ended_at and granular error statuses', () => {
    const trace = parseMcpGateTrace([
      {
        schema_version: '1.0',
        source: 'mcp-gate',
        span_id: 'sp_001',
        started_at: '2026-12-24T10:00:00.000Z',
        ended_at: '2026-12-24T10:00:02.500Z',
        duration_ms: 2500,
        approval_wait_ms: 2000,
        upstream_duration_ms: 400,
        gateway_duration_ms: 100,
        policy_version: 3,
        caller_name: 'op',
        role: 'operator',
        tool_name: 'demo__read_doc',
        decision: 'allow',
        status: 'tool_error',
        error_msg: 'Record not found',
      },
      {
        schema_version: '1.0',
        source: 'mcp-gate',
        span_id: 'sp_002',
        started_at: '2026-12-24T10:00:03.000Z',
        ended_at: '2026-12-24T10:00:03.050Z',
        duration_ms: 50,
        caller_name: 'ana',
        role: 'analyst',
        tool_name: 'demo__query_sql',
        decision: 'deny',
        status: 'policy_denied',
      },
    ]);

    expect(trace.spans[0].status).toBe('error');
    expect(trace.spans[0].durationMs).toBe(2500);
    expect(trace.spans[0].tags.policy_v).toBe('v3');
    expect(trace.spans[0].tags.approval_wait_ms).toBe('2000');
    expect(trace.spans[1].status).toBe('blocked');
    expect(trace.spans[1].startMs).toBe(3000);
  });

  it('computes Trace Diff deltas, regressions, and added/removed tools', () => {
    const baseline = parseMcpGateTrace([
      {
        source: 'mcp-gate',
        id: 'b1',
        started_at: '2026-12-24T10:00:00.000Z',
        ended_at: '2026-12-24T10:00:00.100Z',
        duration_ms: 100,
        caller_name: 'ana',
        role: 'analyst',
        tool_name: 'demo__read_doc',
        decision: 'allow',
        status: 'success',
      },
    ]);

    const candidate = parseMcpGateTrace([
      {
        source: 'mcp-gate',
        id: 'c1',
        started_at: '2026-12-24T10:00:00.000Z',
        ended_at: '2026-12-24T10:00:00.500Z',
        duration_ms: 500,
        caller_name: 'ana',
        role: 'analyst',
        tool_name: 'demo__read_doc',
        decision: 'allow',
        status: 'tool_error',
      },
      {
        source: 'mcp-gate',
        id: 'c2',
        started_at: '2026-12-24T10:00:00.600Z',
        ended_at: '2026-12-24T10:00:00.700Z',
        duration_ms: 100,
        caller_name: 'ana',
        role: 'analyst',
        tool_name: 'demo__query_sql',
        decision: 'allow',
        status: 'success',
      },
    ]);

    const diff = computeTraceDiff(baseline, candidate);
    expect(diff.spanCountDelta).toBe(1);
    expect(diff.durationDeltaMs).toBe(600);
    expect(diff.errorCountDelta).toBe(1);
    expect(diff.addedTools).toEqual(['demo__query_sql']);
    const readDocRow = diff.toolRows.find((r) => r.toolName === 'demo__read_doc');
    expect(readDocRow?.change).toBe('regressed');
  });
});
