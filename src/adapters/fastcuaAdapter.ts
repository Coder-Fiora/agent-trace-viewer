import type { HitPoint, NormalizedTrace, StepTimings, TraceSpan } from '../types/trace';

interface FastCuaEvent {
  t?: number;
  event?: string;
  task?: string;
  round?: number;
  ms?: number;
  status?: string;
  thought?: string;
  summary?: string;
  steps?: unknown[];
  ok?: boolean;
  step?: Record<string, unknown>;
  method?: string;
  msg?: string;
  hit?: HitPoint | null;
  timings?: StepTimings;
  shot?: string | null;
  success?: boolean;
  seconds?: number;
}

export function isFastCuaRecords(records: unknown[]): boolean {
  if (records.length === 0) return false;
  const knownEvents = new Set(['start', 'plan', 'step', 'result', 'end']);
  let hits = 0;
  for (const r of records) {
    if (r && typeof r === 'object') {
      const obj = r as Record<string, unknown>;
      if (typeof obj.event === 'string' && knownEvents.has(obj.event) && typeof obj.t === 'number') {
        hits += 1;
      }
    }
  }
  return hits >= Math.max(1, Math.floor(records.length * 0.5));
}

export function parseFastCuaTrace(
  records: unknown[],
  fileName = 'fastcua-steps.jsonl',
  screenshots: Record<string, string> = {},
): NormalizedTrace {
  const events = records as FastCuaEvent[];
  const baseT = events.find((e) => typeof e.t === 'number')?.t ?? 0;
  const startEv = events.find((e) => e.event === 'start');
  const title = startEv?.task ? `fastcua: ${startEv.task}` : fileName;

  const spans: TraceSpan[] = [];

  events.forEach((ev, idx) => {
    const relStartMs = Math.max(0, Math.round(((ev.t ?? baseT) - baseT) * 1000));

    if (ev.event === 'start' || ev.event === 'end') {
      spans.push({
        id: `fc_${idx}`,
        index: idx,
        name: ev.event === 'start' ? 'session.start' : 'session.end',
        kind: 'system',
        status: 'ok',
        startMs: relStartMs,
        durationMs: 1,
        summary: ev.task ?? ev.event ?? 'lifecycle',
        input: ev.task ? { task: ev.task } : undefined,
        tags: { event: ev.event ?? '' },
        raw: ev,
      });
      return;
    }

    if (ev.event === 'plan') {
      const dur = Math.round(ev.ms ?? 0);
      spans.push({
        id: `fc_${idx}`,
        index: idx,
        name: `plan.round_${ev.round ?? idx}`,
        kind: 'plan',
        status: ev.status === 'error' ? 'error' : 'ok',
        startMs: relStartMs,
        durationMs: Math.max(1, dur),
        summary: ev.summary || ev.thought || `Plan round ${ev.round ?? 1}`,
        input: { round: ev.round, thought: ev.thought },
        output: { summary: ev.summary, steps: ev.steps ?? [] },
        tags: { round: String(ev.round ?? ''), status: ev.status ?? 'ok' },
        raw: ev,
      });
      return;
    }

    if (ev.event === 'step') {
      const dur = Math.round(ev.timings?.total_ms ?? 50);
      const op = typeof ev.step?.op === 'string' ? ev.step.op : 'act';
      const target = typeof ev.step?.target === 'string' ? ev.step.target : typeof ev.step?.text === 'string' ? ev.step.text : '';
      spans.push({
        id: `fc_${idx}`,
        index: idx,
        name: `step.${op}${target ? ` (${target})` : ''}`,
        kind: 'step',
        status: ev.ok === false ? 'error' : 'ok',
        startMs: relStartMs,
        durationMs: Math.max(1, dur),
        summary: ev.msg || `${op} via ${ev.method ?? 'unknown'}`,
        input: ev.step,
        output: { ok: ev.ok, method: ev.method, msg: ev.msg, hit: ev.hit ?? null },
        error: ev.ok === false ? ev.msg || 'Step failed' : undefined,
        timings: ev.timings,
        hit: ev.hit ?? null,
        screenshotRef: ev.shot ?? null,
        tags: {
          method: ev.method ?? 'unknown',
          ...(ev.hit?.src ? { locator: ev.hit.src } : {}),
        },
        raw: ev,
      });
      return;
    }

    if (ev.event === 'result') {
      spans.push({
        id: `fc_${idx}`,
        index: idx,
        name: 'session.result',
        kind: 'result',
        status: ev.success === false ? 'error' : 'ok',
        startMs: relStartMs,
        durationMs: 1,
        summary: ev.success ? `Succeeded in ${ev.seconds ?? 0}s` : `Failed after ${ev.seconds ?? 0}s`,
        output: { success: ev.success, seconds: ev.seconds },
        tags: { success: String(Boolean(ev.success)) },
        raw: ev,
      });
    }
  });

  const maxEnd = spans.reduce((acc, s) => Math.max(acc, s.startMs + s.durationMs), 1);

  return {
    id: `trace_fc_${Date.now()}`,
    title,
    format: 'fastcua',
    sourceFile: fileName,
    totalDurationMs: maxEnd,
    spans,
    screenshots,
  };
}
