import React, { useState } from 'react';
import { Crosshair, AlertTriangle } from 'lucide-react';
import type { TraceSpan } from '../types/trace';
import { BreakdownBar } from './BreakdownBar';

interface Props {
  span: TraceSpan | null;
  screenshots: Record<string, string>;
}

export const SpanInspector: React.FC<Props> = ({ span, screenshots }) => {
  const [imgDims, setImgDims] = useState<{ w: number; h: number } | null>(null);
  const [tab, setTab] = useState<'io' | 'raw'>('io');

  if (!span) {
    return (
      <div className="bg-white border border-zinc-200 rounded-lg p-8 text-center text-xs text-zinc-400">
        Select a span in the timeline to inspect arguments, outputs, timings, and paired screenshots.
      </div>
    );
  }

  const shotUrl = span.screenshotRef ? screenshots[span.screenshotRef] : undefined;
  const hitLeftPct = span.hit && imgDims && imgDims.w > 0 ? (span.hit.x / imgDims.w) * 100 : null;
  const hitTopPct = span.hit && imgDims && imgDims.h > 0 ? (span.hit.y / imgDims.h) * 100 : null;

  return (
    <div className="bg-white border border-zinc-200 rounded-lg p-4 space-y-4 overflow-y-auto max-h-[75vh]">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-100 pb-3">
        <div>
          <div className="font-mono text-sm font-semibold text-zinc-900">{span.name}</div>
          <div className="text-xs text-zinc-500 mt-0.5">{span.summary}</div>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] font-mono">
          <span className="px-2 py-0.5 rounded bg-zinc-100 text-zinc-700">{span.kind}</span>
          <span
            className={`px-2 py-0.5 rounded ${
              span.status === 'ok'
                ? 'bg-emerald-50 text-emerald-700'
                : span.status === 'blocked'
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-rose-50 text-rose-700'
            }`}
          >
            {span.status}
          </span>
          <span className="px-2 py-0.5 rounded bg-zinc-100 text-zinc-700">{span.durationMs} ms</span>
        </div>
      </div>

      {span.error && (
        <div className="p-2.5 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{span.error}</span>
        </div>
      )}

      {span.timings && <BreakdownBar timings={span.timings} />}

      {shotUrl && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-zinc-500">
            <span className="font-medium uppercase tracking-wider">Paired Screenshot ({span.screenshotRef})</span>
            {span.hit && (
              <span className="inline-flex items-center gap-1 font-mono text-rose-600">
                <Crosshair className="w-3.5 h-3.5" />
                ({span.hit.x}, {span.hit.y}) via {span.hit.src}
                {span.hit.conf !== undefined ? ` · conf=${span.hit.conf}` : ''}
              </span>
            )}
          </div>
          <div className="relative rounded-lg overflow-hidden border border-zinc-200 bg-zinc-900 inline-block w-full">
            <img
              src={shotUrl}
              alt={span.screenshotRef ?? 'step screenshot'}
              onLoad={(e) => {
                const img = e.currentTarget;
                setImgDims({ w: img.naturalWidth || 600, h: img.naturalHeight || 440 });
              }}
              className="w-full h-auto block"
            />
            {hitLeftPct !== null && hitTopPct !== null && (
              <div
                style={{ left: `${hitLeftPct}%`, top: `${hitTopPct}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                title={span.hit?.detail ?? 'Hit point'}
              >
                <div className="w-7 h-7 rounded-full border-2 border-rose-500 bg-rose-500/20 flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                </div>
              </div>
            )}
          </div>
          {span.hit?.detail && (
            <div className="text-[11px] font-mono text-zinc-500">{span.hit.detail}</div>
          )}
        </div>
      )}

      {Object.keys(span.tags).length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(span.tags).map(([k, v]) => (
            <span key={k} className="text-[11px] font-mono px-2 py-0.5 rounded bg-zinc-100 text-zinc-700">
              {k}={v}
            </span>
          ))}
        </div>
      )}

      <div className="space-y-2">
        <div className="inline-flex rounded-md border border-zinc-200 p-0.5 text-xs">
          <button
            onClick={() => setTab('io')}
            className={`px-2.5 py-1 rounded ${tab === 'io' ? 'bg-zinc-900 text-white' : 'text-zinc-600'}`}
          >
            Input / Output
          </button>
          <button
            onClick={() => setTab('raw')}
            className={`px-2.5 py-1 rounded ${tab === 'raw' ? 'bg-zinc-900 text-white' : 'text-zinc-600'}`}
          >
            Raw JSON
          </button>
        </div>

        {tab === 'io' ? (
          <div className="space-y-3">
            {span.input !== undefined && (
              <div>
                <div className="text-[11px] uppercase tracking-wider text-zinc-500 mb-1">Input</div>
                <pre className="bg-zinc-950 text-zinc-100 rounded-md p-3 text-xs overflow-x-auto">
                  {typeof span.input === 'string' ? span.input : JSON.stringify(span.input, null, 2)}
                </pre>
              </div>
            )}
            {span.output !== undefined && (
              <div>
                <div className="text-[11px] uppercase tracking-wider text-zinc-500 mb-1">Output</div>
                <pre className="bg-zinc-950 text-zinc-100 rounded-md p-3 text-xs overflow-x-auto">
                  {typeof span.output === 'string' ? span.output : JSON.stringify(span.output, null, 2)}
                </pre>
              </div>
            )}
          </div>
        ) : (
          <pre className="bg-zinc-950 text-zinc-100 rounded-md p-3 text-xs overflow-x-auto">
            {JSON.stringify(span.raw, null, 2)}
          </pre>
        )}
      </div>
    </div>
  );
};
