import React, { useMemo, useState } from 'react';
import type { TraceSpan } from '../types/trace';
import { computeLineDiff, formatForDiff } from '../utils/diff';

interface Props {
  spans: TraceSpan[];
}

export const ContextDiffView: React.FC<Props> = ({ spans }) => {
  const [leftId, setLeftId] = useState<string>(spans[0]?.id ?? '');
  const [rightId, setRightId] = useState<string>(spans[Math.min(1, spans.length - 1)]?.id ?? '');

  const leftSpan = spans.find((s) => s.id === leftId) ?? spans[0];
  const rightSpan = spans.find((s) => s.id === rightId) ?? spans[Math.min(1, spans.length - 1)];

  const diffLines = useMemo(() => {
    if (!leftSpan || !rightSpan) return [];
    return computeLineDiff(formatForDiff(leftSpan.raw), formatForDiff(rightSpan.raw));
  }, [leftSpan, rightSpan]);

  if (spans.length < 2) {
    return (
      <div className="bg-white border border-zinc-200 rounded-lg p-8 text-center text-xs text-zinc-400">
        Need at least 2 spans to compare context payloads.
      </div>
    );
  }

  return (
    <div className="bg-white border border-zinc-200 rounded-lg p-4 space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div>
          <label className="text-zinc-500 block mb-1">Left Span (Baseline)</label>
          <select
            value={leftSpan?.id ?? ''}
            onChange={(e) => setLeftId(e.target.value)}
            className="w-full px-2.5 py-1.5 border border-zinc-200 rounded bg-white font-mono"
          >
            {spans.map((s) => (
              <option key={s.id} value={s.id}>
                #{s.index + 1} {s.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-zinc-500 block mb-1">Right Span (Target)</label>
          <select
            value={rightSpan?.id ?? ''}
            onChange={(e) => setRightId(e.target.value)}
            className="w-full px-2.5 py-1.5 border border-zinc-200 rounded bg-white font-mono"
          >
            {spans.map((s) => (
              <option key={s.id} value={s.id}>
                #{s.index + 1} {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="rounded-md border border-zinc-800 bg-zinc-950 text-xs font-mono overflow-x-auto max-h-[60vh] overflow-y-auto p-2">
        {diffLines.map((line, i) => (
          <div
            key={i}
            className={`px-2 py-0.5 whitespace-pre ${
              line.kind === 'added'
                ? 'bg-emerald-950/70 text-emerald-300'
                : line.kind === 'removed'
                  ? 'bg-rose-950/70 text-rose-300'
                  : 'text-zinc-300'
            }`}
          >
            <span className="inline-block w-4 select-none opacity-70">
              {line.kind === 'added' ? '+' : line.kind === 'removed' ? '-' : ' '}
            </span>
            {line.text}
          </div>
        ))}
      </div>
    </div>
  );
};
