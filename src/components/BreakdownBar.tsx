import React from 'react';
import type { StepTimings } from '../types/trace';

interface Props {
  timings: StepTimings;
}

const SEGMENTS: Array<{ key: keyof StepTimings; label: string; color: string }> = [
  { key: 'locate_ms', label: 'Locate / Wait', color: 'bg-sky-500' },
  { key: 'act_ms', label: 'Act / Exec', color: 'bg-emerald-500' },
  { key: 'settle_ms', label: 'Settle', color: 'bg-amber-400' },
  { key: 'verify_ms', label: 'Verify', color: 'bg-violet-500' },
];

export const BreakdownBar: React.FC<Props> = ({ timings }) => {
  const parts = SEGMENTS.map((s) => ({
    ...s,
    ms: Number(timings[s.key] ?? 0),
  })).filter((p) => p.ms > 0);

  const sum = parts.reduce((acc, p) => acc + p.ms, 0) || timings.total_ms || 1;

  if (parts.length === 0) return null;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px] text-zinc-500">
        <span className="font-medium uppercase tracking-wider">Timing Breakdown</span>
        <span className="font-mono">{Math.round(timings.total_ms ?? sum)} ms total</span>
      </div>
      <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-zinc-100 border border-zinc-200">
        {parts.map((p) => (
          <div
            key={p.key}
            style={{ width: `${Math.max(2, (p.ms / sum) * 100)}%` }}
            className={`${p.color} h-full`}
            title={`${p.label}: ${Math.round(p.ms)} ms`}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-3 text-[11px] text-zinc-600">
        {parts.map((p) => (
          <span key={p.key} className="inline-flex items-center gap-1 font-mono">
            <span className={`w-2 h-2 rounded-full ${p.color}`} />
            {p.label}: {Math.round(p.ms)}ms
          </span>
        ))}
      </div>
    </div>
  );
};
