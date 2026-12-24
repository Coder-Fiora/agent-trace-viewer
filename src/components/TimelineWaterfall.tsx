import React from 'react';
import { Search, Image as ImageIcon, AlertCircle, ShieldBan, Flame } from 'lucide-react';
import type { SpanKind, SpanStatus, TraceSpan } from '../types/trace';

interface Props {
  spans: TraceSpan[];
  totalDurationMs: number;
  selectedId: string | null;
  onSelect: (span: TraceSpan) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  kindFilter: string;
  onKindFilterChange: (k: string) => void;
  statusFilter: string;
  onStatusFilterChange: (s: string) => void;
  issuesOnly: boolean;
  onIssuesOnlyChange: (v: boolean) => void;
}

const BAR_COLORS: Record<SpanKind, string> = {
  plan: 'bg-violet-500',
  llm: 'bg-indigo-500',
  tool: 'bg-sky-500',
  step: 'bg-emerald-500',
  approval: 'bg-amber-500',
  system: 'bg-zinc-400',
  result: 'bg-teal-600',
};

const STATUS_BORDER: Record<SpanStatus, string> = {
  ok: '',
  error: 'ring-1 ring-rose-500 bg-rose-50/40',
  blocked: 'ring-1 ring-amber-500 bg-amber-50/40',
  pending: 'ring-1 ring-amber-400',
};

export const TimelineWaterfall: React.FC<Props> = ({
  spans,
  totalDurationMs,
  selectedId,
  onSelect,
  searchQuery,
  onSearchChange,
  kindFilter,
  onKindFilterChange,
  statusFilter,
  onStatusFilterChange,
  issuesOnly,
  onIssuesOnlyChange,
}) => {
  const safeTotal = Math.max(1, totalDurationMs);
  const maxDur = spans.length >= 3 ? Math.max(...spans.map((s) => s.durationMs)) : -1;

  return (
    <div className="bg-white border border-zinc-200 rounded-lg flex flex-col overflow-hidden">
      <div className="p-2.5 border-b border-zinc-200 flex flex-wrap items-center gap-2 bg-zinc-50">
        <div className="relative flex-1 min-w-44">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter spans by name, summary, error..."
            className="w-full pl-8 pr-2.5 py-1 text-xs bg-white border border-zinc-200 rounded focus:outline-none focus:border-zinc-400"
          />
        </div>
        <button
          type="button"
          onClick={() => onIssuesOnlyChange(!issuesOnly)}
          className={`px-2.5 py-1 text-xs rounded border font-medium transition-colors ${
            issuesOnly
              ? 'bg-rose-600 text-white border-rose-600'
              : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-100'
          }`}
        >
          Issues Only
        </button>
        <select
          value={kindFilter}
          onChange={(e) => onKindFilterChange(e.target.value)}
          className="px-2 py-1 text-xs bg-white border border-zinc-200 rounded"
        >
          <option value="">All Kinds</option>
          <option value="plan">plan</option>
          <option value="llm">llm</option>
          <option value="step">step</option>
          <option value="tool">tool</option>
          <option value="approval">approval</option>
          <option value="system">system</option>
          <option value="result">result</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value)}
          className="px-2 py-1 text-xs bg-white border border-zinc-200 rounded"
        >
          <option value="">All Statuses</option>
          <option value="ok">ok</option>
          <option value="error">error</option>
          <option value="blocked">blocked</option>
        </select>
      </div>

      <div className="divide-y divide-zinc-100 overflow-y-auto max-h-[68vh]">
        {spans.length === 0 ? (
          <div className="p-8 text-center text-xs text-zinc-400">No spans match current filters.</div>
        ) : (
          spans.map((span) => {
            const leftPct = Math.min(98, (span.startMs / safeTotal) * 100);
            const widthPct = Math.max(1.5, Math.min(100 - leftPct, (span.durationMs / safeTotal) * 100));
            const selected = span.id === selectedId;
            const isBottleneck = maxDur > 0 && span.durationMs === maxDur && span.durationMs >= 100;
            const barColor =
              span.status === 'error'
                ? 'bg-rose-500'
                : span.status === 'blocked'
                  ? 'bg-amber-500'
                  : BAR_COLORS[span.kind] ?? 'bg-zinc-500';

            return (
              <div
                key={span.id}
                onClick={() => onSelect(span)}
                className={`px-3 py-2 cursor-pointer transition-colors grid grid-cols-12 gap-2 items-center text-xs ${
                  selected ? 'bg-zinc-100' : 'hover:bg-zinc-50'
                } ${STATUS_BORDER[span.status]}`}
              >
                <div className="col-span-5 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[10px] text-zinc-400 w-5 shrink-0">#{span.index + 1}</span>
                    {span.status === 'error' && <AlertCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />}
                    {span.status === 'blocked' && <ShieldBan className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
                    <span className="font-mono font-medium text-zinc-900 truncate">{span.name}</span>
                    {span.screenshotRef && <ImageIcon className="w-3 h-3 text-sky-500 shrink-0" />}
                    {isBottleneck && (
                      <span
                        title="Slowest span in view"
                        className="inline-flex items-center gap-0.5 text-[10px] font-mono px-1 py-0.2 rounded bg-orange-100 text-orange-700 shrink-0"
                      >
                        <Flame className="w-2.5 h-2.5" />
                        slowest
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-zinc-500 truncate pl-6">{span.summary}</div>
                </div>

                <div className="col-span-5 relative h-4 bg-zinc-100 rounded overflow-hidden">
                  <div
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    className={`absolute top-0.5 bottom-0.5 rounded-xs ${barColor}`}
                  />
                </div>

                <div className="col-span-2 text-right font-mono text-[11px] text-zinc-600 whitespace-nowrap">
                  {span.durationMs} ms
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="px-3 py-1.5 bg-zinc-50 border-t border-zinc-200 flex items-center justify-between text-[11px] text-zinc-400">
        <span>Showing {spans.length} spans</span>
        <span className="font-mono">Keys: ↑/↓ navigate · d toggle Diff</span>
      </div>
    </div>
  );
};
