import React, { useEffect, useMemo, useState } from 'react';
import { Download, FileDiff, FileText, GitCompare, Layers, Upload } from 'lucide-react';
import { parseTraceText } from './adapters';
import { ContextDiffView } from './components/ContextDiffView';
import { DropZone, type SampleId } from './components/DropZone';
import { MetricsStrip } from './components/MetricsStrip';
import { SpanInspector } from './components/SpanInspector';
import { TimelineWaterfall } from './components/TimelineWaterfall';
import { TraceDiffView } from './components/TraceDiffView';
import type { NormalizedTrace, TraceSpan } from './types/trace';
import { exportMarkdownReport, exportRedactedJson, triggerDownload } from './utils/export';
import { computeTraceMetrics } from './utils/stats';

export const App: React.FC = () => {
  const [trace, setTrace] = useState<NormalizedTrace | null>(null);
  const [selectedSpan, setSelectedSpan] = useState<TraceSpan | null>(null);
  const [rightMode, setRightMode] = useState<'inspect' | 'diff' | 'trace-diff'>('inspect');
  const [searchQuery, setSearchQuery] = useState('');
  const [kindFilter, setKindFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [issuesOnly, setIssuesOnly] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSample = async (id: SampleId) => {
    setError(null);
    try {
      const fileMap: Record<SampleId, { path: string; name: string; shots?: string[] }> = {
        fastcua: {
          path: './samples/fastcua-calc-run.jsonl',
          name: 'fastcua-calc-run.jsonl',
          shots: ['step_01.svg', 'step_02.svg'],
        },
        'mcp-gate': {
          path: './samples/mcp-gate-audit.jsonl',
          name: 'mcp-gate-audit.jsonl',
        },
        openai: {
          path: './samples/openai-tool-session.json',
          name: 'openai-tool-session.json',
        },
      };
      const meta = fileMap[id];
      const res = await fetch(meta.path);
      if (!res.ok) throw new Error(`Failed to load sample (${res.status})`);
      const text = await res.text();
      const shots: Record<string, string> = {};
      for (const s of meta.shots ?? []) {
        shots[s] = `./samples/${s}`;
      }
      const parsed = parseTraceText(text, meta.name, shots);
      setTrace(parsed);
      setSelectedSpan(parsed.spans.find((s) => s.screenshotRef) ?? parsed.spans[0] ?? null);
      setRightMode('inspect');
      setIssuesOnly(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const handlePasteText = (rawText: string) => {
    setError(null);
    try {
      const parsed = parseTraceText(rawText, 'pasted-trace.jsonl');
      setTrace(parsed);
      setSelectedSpan(parsed.spans[0] ?? null);
      setRightMode('inspect');
      setIssuesOnly(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const handleFilesSelected = async (files: FileList) => {
    setError(null);
    const screenshots: Record<string, string> = {};
    let traceFile: File | null = null;

    for (const f of Array.from(files)) {
      if (/\.(png|jpe?g|webp|svg)$/i.test(f.name)) {
        screenshots[f.name] = URL.createObjectURL(f);
      } else if (!traceFile) {
        traceFile = f;
      }
    }

    if (!traceFile) {
      setError('Please include a .jsonl or .json trace file.');
      return;
    }

    try {
      const text = await traceFile.text();
      const parsed = parseTraceText(text, traceFile.name, screenshots);
      setTrace(parsed);
      setSelectedSpan(parsed.spans[0] ?? null);
      setRightMode('inspect');
      setIssuesOnly(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const filteredSpans = useMemo(() => {
    if (!trace) return [];
    const q = searchQuery.trim().toLowerCase();
    return trace.spans.filter((s) => {
      if (issuesOnly && s.status !== 'error' && s.status !== 'blocked') return false;
      if (kindFilter && s.kind !== kindFilter) return false;
      if (statusFilter && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        (s.error ?? '').toLowerCase().includes(q)
      );
    });
  }, [trace, searchQuery, kindFilter, statusFilter, issuesOnly]);

  // Keyboard navigation: ArrowUp/ArrowDown/j/k to step spans, 'd' to toggle Context Diff
  useEffect(() => {
    if (!trace || filteredSpans.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        const curIdx = filteredSpans.findIndex((s) => s.id === selectedSpan?.id);
        const nextIdx = curIdx < 0 ? 0 : Math.min(filteredSpans.length - 1, curIdx + 1);
        setSelectedSpan(filteredSpans[nextIdx]);
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        const curIdx = filteredSpans.findIndex((s) => s.id === selectedSpan?.id);
        const prevIdx = curIdx <= 0 ? 0 : curIdx - 1;
        setSelectedSpan(filteredSpans[prevIdx]);
      } else if (e.key === 'd') {
        setRightMode((m) => (m === 'inspect' ? 'diff' : 'inspect'));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [trace, filteredSpans, selectedSpan]);

  const metrics = useMemo(() => (trace ? computeTraceMetrics(trace) : null), [trace]);

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 text-zinc-900">
      <header className="h-13 px-4 bg-white border-b border-zinc-200 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-md bg-zinc-900 text-white flex items-center justify-center font-mono text-xs font-bold shrink-0">
            TV
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold tracking-tight truncate">
              agent-trace-viewer
              {trace && <span className="font-normal text-zinc-500 ml-2">— {trace.title}</span>}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {trace && (
            <>
              <button
                onClick={() => triggerDownload(`${trace.sourceFile ?? 'trace'}.redacted.json`, exportRedactedJson(trace), 'application/json')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-zinc-200 bg-white hover:bg-zinc-50"
              >
                <Download className="w-3.5 h-3.5" />
                Redacted JSON
              </button>
              <button
                onClick={() => triggerDownload(`${trace.sourceFile ?? 'trace'}.report.md`, exportMarkdownReport(trace), 'text/markdown')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-zinc-200 bg-white hover:bg-zinc-50"
              >
                <FileText className="w-3.5 h-3.5" />
                Markdown Report
              </button>
              <button
                onClick={() => {
                  setTrace(null);
                  setSelectedSpan(null);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md bg-zinc-900 text-white hover:bg-zinc-800"
              >
                <Upload className="w-3.5 h-3.5" />
                Load Another
              </button>
            </>
          )}
        </div>
      </header>

      {error && (
        <div className="mx-4 mt-3 p-3 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-700">
          {error}
        </div>
      )}

      {!trace ? (
        <DropZone
          onFilesSelected={(f) => void handleFilesSelected(f)}
          onLoadSample={(id) => void loadSample(id)}
          onPasteText={handlePasteText}
        />
      ) : (
        <main className="flex-1 p-4 max-w-[1600px] w-full mx-auto space-y-4">
          {metrics && <MetricsStrip metrics={metrics} format={trace.format} />}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-7">
              <TimelineWaterfall
                spans={filteredSpans}
                totalDurationMs={trace.totalDurationMs}
                selectedId={selectedSpan?.id ?? null}
                onSelect={(s) => {
                  setSelectedSpan(s);
                  setRightMode('inspect');
                }}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                kindFilter={kindFilter}
                onKindFilterChange={setKindFilter}
                statusFilter={statusFilter}
                onStatusFilterChange={setStatusFilter}
                issuesOnly={issuesOnly}
                onIssuesOnlyChange={setIssuesOnly}
              />
            </div>

            <div className="lg:col-span-5 space-y-2.5">
              <div className="inline-flex rounded-md border border-zinc-200 bg-white p-0.5 text-xs">
                <button
                  onClick={() => setRightMode('inspect')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded ${
                    rightMode === 'inspect' ? 'bg-zinc-900 text-white font-medium' : 'text-zinc-600'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  Span Inspector
                </button>
                <button
                  onClick={() => setRightMode('diff')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded ${
                    rightMode === 'diff' ? 'bg-zinc-900 text-white font-medium' : 'text-zinc-600'
                  }`}
                >
                  <GitCompare className="w-3.5 h-3.5" />
                  Context Diff
                </button>
                <button
                  onClick={() => setRightMode('trace-diff')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded ${
                    rightMode === 'trace-diff' ? 'bg-zinc-900 text-white font-medium' : 'text-zinc-600'
                  }`}
                >
                  <FileDiff className="w-3.5 h-3.5" />
                  Trace Diff
                </button>
              </div>

              {rightMode === 'inspect' ? (
                <SpanInspector span={selectedSpan} screenshots={trace.screenshots} />
              ) : rightMode === 'diff' ? (
                <ContextDiffView spans={trace.spans} />
              ) : (
                <TraceDiffView baseline={trace} />
              )}
            </div>
          </div>
        </main>
      )}
    </div>
  );
};
