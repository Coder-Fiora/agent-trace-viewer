const PATTERNS: Array<{ regex: RegExp; replacement: string }> = [
  {
    regex: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
    replacement: '[REDACTED:JWT]',
  },
  {
    regex: /\b(?:sk-(?:proj-|live-|test-)?[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16})\b/g,
    replacement: '[REDACTED:API_KEY]',
  },
  {
    regex: /(?<![0-9])1[3-9]\d{9}(?![0-9])/g,
    replacement: '[REDACTED:PHONE]',
  },
  {
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    replacement: '[REDACTED:EMAIL]',
  },
];

export function redactString(input: string): string {
  let out = input;
  for (const p of PATTERNS) {
    p.regex.lastIndex = 0;
    out = out.replace(p.regex, p.replacement);
  }
  return out;
}

export function redactDeep<T>(value: T): T {
  const walk = (node: unknown, depth: number): unknown => {
    if (depth > 20 || node === null || node === undefined) return node;
    if (typeof node === 'string') return redactString(node);
    if (Array.isArray(node)) return node.map((item) => walk(item, depth + 1));
    if (typeof node === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        out[k] = walk(v, depth + 1);
      }
      return out;
    }
    return node;
  };
  return walk(value, 0) as T;
}
