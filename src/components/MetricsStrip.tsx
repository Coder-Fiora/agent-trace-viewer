import React from 'react';
import type { TraceMetrics } from '../utils/stats';

interface Props {
  metrics: TraceMetrics;
  format: string;
}

export const MetricsStrip: React.FC<Props> = ({ metrics, format }) => {
  const cards = [
    { label: 'Format', value: format, tone: 'text-zinc-900' },
    { label: 'Spans', value: String(metrics.spanCount), tone: 'text-zinc-900' },
    { label: 'Total Duration', value: `${metrics.totalDurationMs} ms`, tone: 'text-zinc-900' },
    { label: 'P95 Span', value: `${metrics.p95SpanMs} ms`, tone: 'text-zinc-900' },
    {
      label: 'Errors / Blocked',
      value: `${metrics.errorCount} / ${metrics.blockedCount}`,
      tone: metrics.errorCount + metrics.blockedCount > 0 ? 'text-rose-600' : 'text-emerald-600',
    },
    {
      label: 'Tokens (Est.)',
      value: metrics.totalTokens > 0 ? `${metrics.totalTokens.toLocaleString()} ($${metrics.estimatedCostUsd})` : '—',
      tone: 'text-zinc-900',
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
      {cards.map((c) => (
        <div key={c.label} className="bg-white border border-zinc-200 rounded-md px-3 py-2">
          <div className="text-[10px] uppercase tracking-wider text-zinc-500">{c.label}</div>
          <div className={`text-sm font-semibold font-mono mt-0.5 truncate ${c.tone}`}>{c.value}</div>
        </div>
      ))}
    </div>
  );
};
