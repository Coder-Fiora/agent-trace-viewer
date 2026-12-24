import type { NormalizedTrace } from '../types/trace';
import { redactDeep } from './redact';
import { computeTraceMetrics } from './stats';

export function exportRedactedJson(trace: NormalizedTrace): string {
  const safeTrace = redactDeep({
    ...trace,
    screenshots: Object.keys(trace.screenshots),
  });
  return JSON.stringify(safeTrace, null, 2);
}

export function exportMarkdownReport(trace: NormalizedTrace): string {
  const safeTrace = redactDeep(trace);
  const metrics = computeTraceMetrics(safeTrace);

  const lines: string[] = [
    `# Trace Report: ${safeTrace.title}`,
    '',
    `- **Format**: \`${safeTrace.format}\``,
    `- **Spans**: ${metrics.spanCount}`,
    `- **Total Duration**: ${metrics.totalDurationMs} ms (P95 span: ${metrics.p95SpanMs} ms)`,
    `- **Errors / Blocked**: ${metrics.errorCount} / ${metrics.blockedCount}`,
    `- **Total Tokens**: ${metrics.totalTokens}`,
    '',
    '## Timeline',
    '',
    '| # | Name | Kind | Status | Start (ms) | Duration (ms) | Summary |',
    '|---|------|------|--------|-----------:|--------------:|---------|',
  ];

  for (const s of safeTrace.spans) {
    const cleanSummary = s.summary.replace(/\|/g, '\\|').replace(/\n/g, ' ');
    lines.push(
      `| ${s.index + 1} | \`${s.name}\` | ${s.kind} | ${s.status} | ${s.startMs} | ${s.durationMs} | ${cleanSummary} |`,
    );
  }

  return lines.join('\n') + '\n';
}

export function triggerDownload(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
