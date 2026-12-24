import type { NormalizedTrace, SpanKind, TraceSpan } from '../types/trace';

interface ChatMessage {
  role?: string;
  name?: string;
  content?: unknown;
  tool_calls?: Array<{ id?: string; function?: { name?: string; arguments?: string }; name?: string; input?: unknown }>;
  tool_call_id?: string;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
    input_tokens?: number;
    output_tokens?: number;
  };
  duration_ms?: number;
  ts?: string;
}

export function extractChatMessages(parsed: unknown): { messages: ChatMessage[]; model?: string; sessionId?: string } | null {
  if (Array.isArray(parsed)) {
    const looksLikeChat = parsed.some(
      (item) => item && typeof item === 'object' && typeof (item as Record<string, unknown>).role === 'string',
    );
    if (looksLikeChat) {
      return { messages: parsed as ChatMessage[] };
    }
    return null;
  }
  if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (Array.isArray(obj.messages)) {
      return {
        messages: obj.messages as ChatMessage[],
        model: typeof obj.model === 'string' ? obj.model : undefined,
        sessionId: typeof obj.session_id === 'string' ? obj.session_id : undefined,
      };
    }
  }
  return null;
}

function summarizeContent(content: unknown): string {
  if (typeof content === 'string') return content.slice(0, 120);
  if (Array.isArray(content)) {
    const firstText = content.find((c) => c && typeof c === 'object' && typeof (c as Record<string, unknown>).text === 'string') as
      | { text?: string }
      | undefined;
    return firstText?.text?.slice(0, 120) ?? `[${content.length} blocks]`;
  }
  if (content && typeof content === 'object') return JSON.stringify(content).slice(0, 120);
  return '';
}

export function parseLlmChatTrace(
  parsed: unknown,
  fileName = 'llm-session.json',
  screenshots: Record<string, string> = {},
): NormalizedTrace {
  const extracted = extractChatMessages(parsed) ?? { messages: [] };
  const messages = extracted.messages;
  const timestamps = messages
    .map((m) => (m.ts ? Date.parse(m.ts) : NaN))
    .filter((n) => !Number.isNaN(n));
  const baseTs = timestamps.length > 0 ? Math.min(...timestamps) : 0;

  let cursorMs = 0;
  const spans: TraceSpan[] = messages.map((msg, idx) => {
    const role = msg.role ?? 'unknown';
    const tsMs = msg.ts ? Date.parse(msg.ts) : NaN;
    const durationMs = Math.max(1, Math.round(msg.duration_ms ?? (role === 'assistant' ? 400 : 20)));
    const startMs = !Number.isNaN(tsMs) ? Math.max(0, tsMs - baseTs) : cursorMs;
    cursorMs = Math.max(cursorMs, startMs + durationMs);

    const kind: SpanKind =
      role === 'assistant' ? 'llm' : role === 'tool' ? 'tool' : 'system';

    const promptTokens = msg.usage?.prompt_tokens ?? msg.usage?.input_tokens;
    const completionTokens = msg.usage?.completion_tokens ?? msg.usage?.output_tokens;
    const totalTokens =
      msg.usage?.total_tokens ??
      (promptTokens !== undefined || completionTokens !== undefined
        ? (promptTokens ?? 0) + (completionTokens ?? 0)
        : undefined);

    const toolNames = (msg.tool_calls ?? [])
      .map((tc) => tc.function?.name ?? tc.name ?? 'tool')
      .join(', ');

    const name =
      role === 'tool'
        ? `tool.${msg.name ?? msg.tool_call_id ?? 'result'}`
        : role === 'assistant' && toolNames
          ? `assistant -> [${toolNames}]`
          : `message.${role}`;

    return {
      id: `msg_${idx}`,
      index: idx,
      name,
      kind,
      status: 'ok',
      startMs,
      durationMs,
      summary: summarizeContent(msg.content) || (toolNames ? `Called ${toolNames}` : role),
      input: role === 'user' || role === 'system' ? msg.content : msg.tool_calls ?? undefined,
      output: role === 'assistant' || role === 'tool' ? msg.content : undefined,
      tokens:
        totalTokens !== undefined
          ? { promptTokens, completionTokens, totalTokens }
          : undefined,
      tags: {
        role,
        ...(extracted.model ? { model: extracted.model } : {}),
        ...(msg.name ? { tool: msg.name } : {}),
      },
      raw: msg,
    };
  });

  const maxEnd = spans.reduce((acc, s) => Math.max(acc, s.startMs + s.durationMs), 1);

  return {
    id: `trace_llm_${Date.now()}`,
    title: extracted.sessionId ? `LLM Session: ${extracted.sessionId}` : fileName,
    format: 'llm-chat',
    sourceFile: fileName,
    totalDurationMs: maxEnd,
    spans,
    screenshots,
  };
}
