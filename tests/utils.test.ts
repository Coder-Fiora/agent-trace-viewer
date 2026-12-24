import { describe, it, expect } from 'vitest';
import { parseTraceText } from '../src/adapters';
import { computeLineDiff } from '../src/utils/diff';
import { exportMarkdownReport, exportRedactedJson } from '../src/utils/export';
import { redactDeep } from '../src/utils/redact';
import { computeTraceMetrics } from '../src/utils/stats';

describe('Stats, Diff, Redaction & Export', () => {
  it('computes span metrics and token totals', () => {
    const trace = parseTraceText(
      JSON.stringify({
        messages: [
          { role: 'user', content: 'hi', duration_ms: 10 },
          { role: 'assistant', content: 'hello', duration_ms: 500, usage: { prompt_tokens: 100, completion_tokens: 50 } },
        ],
      }),
      'test.json',
    );
    const metrics = computeTraceMetrics(trace);
    expect(metrics.spanCount).toBe(2);
    expect(metrics.totalTokens).toBe(150);
    expect(metrics.p95SpanMs).toBe(500);
  });

  it('computes accurate line diffs between two payloads', () => {
    const lines = computeLineDiff('a\nb\nc', 'a\nx\nc\nd');
    expect(lines.some((l) => l.kind === 'removed' && l.text === 'b')).toBe(true);
    expect(lines.some((l) => l.kind === 'added' && l.text === 'x')).toBe(true);
    expect(lines.some((l) => l.kind === 'added' && l.text === 'd')).toBe(true);
  });

  it('redacts emails, phones, and API keys before JSON and Markdown export', () => {
    const raw = JSON.stringify({
      messages: [
        { role: 'user', content: 'Email alice@acme.org, phone 13812345678, key sk-proj-1234567890abcdef1234' },
      ],
    });
    const trace = parseTraceText(raw, 'pii.json');

    const redacted = redactDeep(trace);
    expect(JSON.stringify(redacted)).not.toContain('alice@acme.org');
    expect(JSON.stringify(redacted)).not.toContain('13812345678');
    expect(JSON.stringify(redacted)).not.toContain('sk-proj-');

    const jsonOut = exportRedactedJson(trace);
    expect(jsonOut).toContain('[REDACTED:EMAIL]');
    expect(jsonOut).toContain('[REDACTED:PHONE]');
    expect(jsonOut).toContain('[REDACTED:API_KEY]');

    const mdOut = exportMarkdownReport(trace);
    expect(mdOut).toContain('# Trace Report:');
    expect(mdOut).toContain('[REDACTED:EMAIL]');
  });
});
