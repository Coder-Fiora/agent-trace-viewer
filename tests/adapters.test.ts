import { describe, it, expect } from 'vitest';
import { parseTraceText } from '../src/adapters';
import fastcuaRaw from '../public/samples/fastcua-calc-run.jsonl?raw';
import mcpGateRaw from '../public/samples/mcp-gate-audit.jsonl?raw';
import openaiRaw from '../public/samples/openai-tool-session.json?raw';

describe('Trace Adapters', () => {
  it('auto-detects and parses fastcua steps.jsonl with hit points and timings', () => {
    const trace = parseTraceText(fastcuaRaw, 'fastcua-calc-run.jsonl');
    expect(trace.format).toBe('fastcua');
    expect(trace.spans.length).toBe(9);
    const failedStep = trace.spans.find((s) => s.status === 'error');
    expect(failedStep).toBeTruthy();
    expect(failedStep?.hit?.src).toBe('vlm');
    expect(failedStep?.timings?.locate_ms).toBe(410);
    expect(failedStep?.screenshotRef).toBe('step_02.svg');
  });

  it('auto-detects and parses mcp-gate audit JSONL', () => {
    const trace = parseTraceText(mcpGateRaw, 'mcp-gate-audit.jsonl');
    expect(trace.format).toBe('mcp-gate');
    expect(trace.spans.length).toBe(4);
    expect(trace.spans[1].status).toBe('blocked');
    expect(trace.spans[2].kind).toBe('approval');
    expect(trace.spans[2].timings?.act_ms).toBe(28);
  });

  it('auto-detects and parses OpenAI tool session JSON with token usage', () => {
    const trace = parseTraceText(openaiRaw, 'openai-tool-session.json');
    expect(trace.format).toBe('llm-chat');
    expect(trace.spans.length).toBe(6);
    const llmSpans = trace.spans.filter((s) => s.kind === 'llm');
    expect(llmSpans.length).toBe(2);
    expect(llmSpans[0].tokens?.promptTokens).toBe(412);
  });

  it('falls back to generic JSONL adapter for custom event streams', () => {
    const raw = '{"event":"fetch","ms":120}\n{"event":"parse","ms":45,"ok":false,"error":"bad json"}';
    const trace = parseTraceText(raw, 'custom.jsonl');
    expect(trace.format).toBe('generic');
    expect(trace.spans.length).toBe(2);
    expect(trace.spans[1].status).toBe('error');
  });
});
