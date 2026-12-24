import type { NormalizedTrace } from '../types/trace';
import { isFastCuaRecords, parseFastCuaTrace } from './fastcuaAdapter';
import { parseGenericTrace } from './genericJsonlAdapter';
import { extractChatMessages, parseLlmChatTrace } from './llmChatAdapter';
import { isMcpGateRecords, parseMcpGateTrace } from './mcpGateAdapter';

export function parseTraceText(
  rawText: string,
  fileName = 'trace.jsonl',
  screenshots: Record<string, string> = {},
): NormalizedTrace {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      id: `empty_${Date.now()}`,
      title: fileName,
      format: 'generic',
      sourceFile: fileName,
      totalDurationMs: 1,
      spans: [],
      screenshots,
    };
  }

  // Try single JSON document first (e.g., OpenAI/Anthropic session or JSON array)
  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (extractChatMessages(parsed)) {
      return parseLlmChatTrace(parsed, fileName, screenshots);
    }
    const arr = Array.isArray(parsed) ? parsed : [parsed];
    if (isFastCuaRecords(arr)) return parseFastCuaTrace(arr, fileName, screenshots);
    if (isMcpGateRecords(arr)) return parseMcpGateTrace(arr, fileName, screenshots);
    return parseGenericTrace(arr, fileName, screenshots);
  } catch {
    // Fall through to JSONL line-by-line parsing
  }

  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const records: unknown[] = [];
  for (const line of lines) {
    try {
      records.push(JSON.parse(line));
    } catch {
      records.push({ event: 'raw_line', message: line });
    }
  }

  if (isFastCuaRecords(records)) return parseFastCuaTrace(records, fileName, screenshots);
  if (isMcpGateRecords(records)) return parseMcpGateTrace(records, fileName, screenshots);
  if (extractChatMessages(records)) return parseLlmChatTrace(records, fileName, screenshots);
  return parseGenericTrace(records, fileName, screenshots);
}
