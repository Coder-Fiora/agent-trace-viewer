# Changelog

All notable changes to `agent-trace-viewer` are documented here.

## [0.1.0] - 2026-12-23

### Added
- Zero-backend React + TypeScript + Vite + Tailwind trace debugger.
- Auto-detected adapters for `fastcua` (`steps.jsonl`), `mcp-gate` audit JSONL, OpenAI/Anthropic tool sessions, and generic JSONL.
- Three built-in sample traces with paired SVG screenshots and hit-point crosshair overlay.
- Waterfall timeline with bottleneck (`slowest`) highlighting, `Issues Only` filter, keyboard navigation (`↑`/`↓`/`j`/`k`/`d`), and direct clipboard paste input.
- Arbitrary 2-span LCS Context Diff and one-click PII/key-redacted JSON & Markdown report export.
