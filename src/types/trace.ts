export type SpanKind = 'plan' | 'llm' | 'tool' | 'step' | 'approval' | 'system' | 'result';
export type SpanStatus = 'ok' | 'error' | 'blocked' | 'pending';

export interface HitPoint {
  x: number;
  y: number;
  src: string;
  conf?: number;
  detail?: string;
}

export interface StepTimings {
  locate_ms?: number;
  act_ms?: number;
  settle_ms?: number;
  verify_ms?: number;
  total_ms?: number;
}

export interface TokenUsage {
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
}

export interface TraceSpan {
  id: string;
  index: number;
  name: string;
  kind: SpanKind;
  status: SpanStatus;
  startMs: number;
  durationMs: number;
  summary: string;
  input?: unknown;
  output?: unknown;
  error?: string;
  tokens?: TokenUsage;
  timings?: StepTimings;
  hit?: HitPoint | null;
  screenshotRef?: string | null;
  tags: Record<string, string>;
  raw: unknown;
}

export interface NormalizedTrace {
  id: string;
  title: string;
  format: 'fastcua' | 'mcp-gate' | 'llm-chat' | 'generic';
  sourceFile?: string;
  totalDurationMs: number;
  spans: TraceSpan[];
  screenshots: Record<string, string>;
}
