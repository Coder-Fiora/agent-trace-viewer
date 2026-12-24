import type { NormalizedTrace, SpanStatus } from '../types/trace';
import { computeTraceMetrics } from './stats';

export interface ToolDiffRow {
  toolName: string;
  baselineCount: number;
  candidateCount: number;
  baselineAvgMs: number;
  candidateAvgMs: number;
  deltaAvgMs: number;
  baselineErrors: number;
  candidateErrors: number;
  change: 'added' | 'removed' | 'regressed' | 'improved' | 'unchanged';
}

export interface TraceDiffSummary {
  baselineTitle: string;
  candidateTitle: string;
  spanCountDelta: number;
  durationDeltaMs: number;
  errorCountDelta: number;
  blockedCountDelta: number;
  totalTokensDelta: number;
  addedTools: string[];
  removedTools: string[];
  toolRows: ToolDiffRow[];
  statusChanges: Array<{
    index: number;
    name: string;
    baselineStatus: SpanStatus | 'missing';
    candidateStatus: SpanStatus | 'missing';
  }>;
}

export function computeTraceDiff(baseline: NormalizedTrace, candidate: NormalizedTrace): TraceDiffSummary {
  const mBase = computeTraceMetrics(baseline);
  const mCand = computeTraceMetrics(candidate);

  const groupByName = (trace: NormalizedTrace) => {
    const map = new Map<string, { count: number; totalMs: number; errors: number }>();
    for (const s of trace.spans) {
      const cur = map.get(s.name) ?? { count: 0, totalMs: 0, errors: 0 };
      cur.count += 1;
      cur.totalMs += s.durationMs;
      if (s.status === 'error' || s.status === 'blocked') cur.errors += 1;
      map.set(s.name, cur);
    }
    return map;
  };

  const baseMap = groupByName(baseline);
  const candMap = groupByName(candidate);
  const allNames = Array.from(new Set([...baseMap.keys(), ...candMap.keys()])).sort();

  const addedTools: string[] = [];
  const removedTools: string[] = [];
  const toolRows: ToolDiffRow[] = [];

  for (const name of allNames) {
    const b = baseMap.get(name);
    const c = candMap.get(name);
    const bCount = b?.count ?? 0;
    const cCount = c?.count ?? 0;
    const bAvg = b ? Math.round(b.totalMs / b.count) : 0;
    const cAvg = c ? Math.round(c.totalMs / c.count) : 0;
    const deltaAvg = cAvg - bAvg;
    const bErr = b?.errors ?? 0;
    const cErr = c?.errors ?? 0;

    let change: ToolDiffRow['change'] = 'unchanged';
    if (bCount === 0 && cCount > 0) {
      addedTools.push(name);
      change = 'added';
    } else if (cCount === 0 && bCount > 0) {
      removedTools.push(name);
      change = 'removed';
    } else if (cErr > bErr || deltaAvg > Math.max(25, bAvg * 0.25)) {
      change = 'regressed';
    } else if (cErr < bErr || deltaAvg < -Math.max(25, bAvg * 0.25)) {
      change = 'improved';
    }

    toolRows.push({
      toolName: name,
      baselineCount: bCount,
      candidateCount: cCount,
      baselineAvgMs: bAvg,
      candidateAvgMs: cAvg,
      deltaAvgMs: deltaAvg,
      baselineErrors: bErr,
      candidateErrors: cErr,
      change,
    });
  }

  const maxLen = Math.max(baseline.spans.length, candidate.spans.length);
  const statusChanges: TraceDiffSummary['statusChanges'] = [];
  for (let i = 0; i < maxLen; i++) {
    const bs = baseline.spans[i];
    const cs = candidate.spans[i];
    if (!bs || !cs || bs.status !== cs.status || bs.name !== cs.name) {
      statusChanges.push({
        index: i + 1,
        name: cs?.name ?? bs?.name ?? 'unknown',
        baselineStatus: bs?.status ?? 'missing',
        candidateStatus: cs?.status ?? 'missing',
      });
    }
  }

  return {
    baselineTitle: baseline.title,
    candidateTitle: candidate.title,
    spanCountDelta: candidate.spans.length - baseline.spans.length,
    durationDeltaMs: candidate.totalDurationMs - baseline.totalDurationMs,
    errorCountDelta: mCand.errorCount - mBase.errorCount,
    blockedCountDelta: mCand.blockedCount - mBase.blockedCount,
    totalTokensDelta: mCand.totalTokens - mBase.totalTokens,
    addedTools,
    removedTools,
    toolRows,
    statusChanges: statusChanges.slice(0, 30),
  };
}
