import React, { useMemo, useState } from 'react';
import { GitCompare, Trash2 } from 'lucide-react';
import { parseTraceText } from '../adapters';
import type { NormalizedTrace } from '../types/trace';
import { computeTraceDiff } from '../utils/traceDiff';

interface Props {
  baseline: NormalizedTrace;
}

function formatDelta(val: number, unit = ''): string {
  if (val === 0) return `0${unit}`;
  return `${val > 0 ? '+' : ''}${val}${unit}`;
}

export const TraceDiffView: React.FC<Props> = ({ baseline }) => {
  const [candidate, setCandidate] = useState<NormalizedTrace | null>(null);
  const [pasteInput, setPasteInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleComparePaste = () => {
    setError(null);
    if (!pasteInput.trim()) return;
    try {
      const parsed = parseTraceText(pasteInput, 'candidate-trace.jsonl');
      setCandidate(parsed);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setCandidate(parseTraceText(text, file.name));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const diff = useMemo(
    () => (candidate ? computeTraceDiff(baseline, candidate) : null),
    [baseline, candidate],
  );

  return (
    <div className="bg-white border border-zinc-200 rounded-lg p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 flex items-center gap-1.5">
            <GitCompare className="w-4 h-4 text-zinc-500" />
            Trace Diff (Baseline vs. Candidate)
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Compare this run against another trace after a prompt, model, or policy change.
          </p>
        </div>
        {candidate && (
          <button
            onClick={() => {
              setCandidate(null);
              setPasteInput('');
            }}
            className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-800"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Reset
          </button>
        )}
      </div>

      {error && (
        <div className="p-2.5 rounded bg-rose-50 border border-rose-200 text-xs text-rose-700">{error}</div>
      )}

      {!diff ? (
        <div className="space-y-3 text-xs">
          <div>
            <label className="block text-zinc-600 font-medium mb-1">Upload Candidate Trace (.json / .jsonl)</label>
            <input
              type="file"
              accept=".json,.jsonl,.ndjson"
              onChange={(e) => void handleFile(e)}
              className="block w-full text-xs text-zinc-600 file:mr-2 file:py-1 file:px-2.5 file:rounded file:border file:border-zinc-200 file:bg-zinc-50 file:text-zinc-700"
            />
          </div>
          <div>
            <label className="block text-zinc-600 font-medium mb-1">Or Paste Candidate JSON / JSONL</label>
            <textarea
              rows={5}
              value={pasteInput}
              onChange={(e) => setPasteInput(e.target.value)}
              placeholder='{"source":"mcp-gate","tool_name":"demo__read_doc",...}'
              className="w-full p-2 font-mono text-xs border border-zinc-200 rounded-md focus:outline-none focus:border-zinc-400"
            />
            <button
              onClick={handleComparePaste}
              disabled={!pasteInput.trim()}
              className="mt-2 px-3 py-1.5 rounded-md bg-zinc-900 text-white font-medium hover:bg-zinc-800 disabled:opacity-40"
            >
              Compare Traces
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="p-2 rounded border border-zinc-200 bg-zinc-50">
              <div className="text-zinc-500">Duration Δ</div>
              <div className={`font-mono font-semibold ${diff.durationDeltaMs > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                {formatDelta(diff.durationDeltaMs, 'ms')}
              </div>
            </div>
            <div className="p-2 rounded border border-zinc-200 bg-zinc-50">
              <div className="text-zinc-500">Spans Δ</div>
              <div className="font-mono font-semibold text-zinc-800">{formatDelta(diff.spanCountDelta)}</div>
            </div>
            <div className="p-2 rounded border border-zinc-200 bg-zinc-50">
              <div className="text-zinc-500">Errors Δ</div>
              <div className={`font-mono font-semibold ${diff.errorCountDelta > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                {formatDelta(diff.errorCountDelta)}
              </div>
            </div>
            <div className="p-2 rounded border border-zinc-200 bg-zinc-50">
              <div className="text-zinc-500">Tokens Δ</div>
              <div className="font-mono font-semibold text-zinc-800">{formatDelta(diff.totalTokensDelta)}</div>
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-[11px] font-semibold uppercase text-zinc-500">Per-Tool Comparison</div>
            <div className="border border-zinc-200 rounded-md divide-y divide-zinc-100 max-h-64 overflow-auto">
              {diff.toolRows.map((row) => (
                <div key={row.toolName} className="px-2.5 py-1.5 flex items-center justify-between font-mono text-[11px]">
                  <span className="text-zinc-800 truncate pr-2">{row.toolName}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-zinc-500">
                      {row.baselineCount}→{row.candidateCount}x
                    </span>
                    <span className={row.deltaAvgMs > 0 ? 'text-rose-600' : 'text-emerald-700'}>
                      {formatDelta(row.deltaAvgMs, 'ms')}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] ${
                        row.change === 'regressed'
                          ? 'bg-rose-50 text-rose-700'
                          : row.change === 'improved'
                            ? 'bg-emerald-50 text-emerald-700'
                            : row.change === 'added'
                              ? 'bg-sky-50 text-sky-700'
                              : row.change === 'removed'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-zinc-100 text-zinc-600'
                      }`}
                    >
                      {row.change}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
