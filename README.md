# agent-trace-viewer

[中文文档](./README_ZH.md)

[![CI](https://github.com/Coder-Fiora/agent-trace-viewer/actions/workflows/ci.yml/badge.svg)](https://github.com/Coder-Fiora/agent-trace-viewer/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE) ![Browser Only](https://img.shields.io/badge/Backend-None%20(100%25%20Local)-0ea5e9)

A **zero-backend, pure-frontend Agent Trace & Context Debugger** built with React, TypeScript, Vite, and Tailwind CSS. Drop any local `.jsonl` or `.json` execution log (plus optional paired screenshots) into your browser to inspect waterfall timelines, hit-point crosshairs, timing breakdowns, and turn-by-turn context diffs — with zero data ever leaving your machine.

![agent-trace-viewer demo](docs/demo.gif)

## Supported Formats (Auto-Detected)

1. **`fastcua` (`steps.jsonl`)**: Parses `start`, `plan`, `step`, `result`, and `end` events, renders stacked `locate_ms` / `act_ms` / `settle_ms` / `verify_ms` breakdown bars, and overlays locator hit-point crosshairs (`x`, `y`, `src`, `conf`) directly on paired screenshots.
2. **`mcp-gate` Audit Export (`*.jsonl`)**: Directly imports JSONL exported from `mcp-gate`, highlighting RBAC decisions (`allow`, `deny`, `approval`), HITL approval wait time vs. upstream execution time, and redaction counts.
3. **OpenAI / Anthropic Tool Sessions (`*.json`)**: Parses multi-turn message histories, `tool_calls`, tool outputs, token usage, and estimated cost.
4. **Generic JSONL**: Fallback parser for any line-delimited JSON event stream (`name`/`event`, `duration_ms`/`ms`, `status`/`ok`).

## Built-in Sample Traces

Three ready-to-inspect sample traces are bundled under `public/samples/` and available with one click from the landing screen:
- `fastcua-calc-run.jsonl` (with paired `step_01.svg` and `step_02.svg` screenshots showing a VLM miss → OCR fallback hit)
- `mcp-gate-audit.jsonl` (RBAC allow, SQL deny, HITL approve & reject)
- `openai-tool-session.json` (multi-turn incident triage with parallel tool calls)

## Key Features

- **Waterfall Timeline & Filtering**: Proportional Gantt bars with keyword search, span-kind filter, and error/blocked status filter.
- **Paired Screenshot + Crosshair Overlay**: Drop a `steps.jsonl` alongside its screenshot images; clicking a step renders the exact hit coordinate on the screenshot.
- **Arbitrary 2-Span Context Diff**: Compare any two spans side-by-side with LCS line-level diff highlighting.
- **Redacted Export**: One-click export to PII/key-redacted JSON or Markdown postmortem reports for safe sharing in issues or PRs.

## Quick Start

```bash
npm install
npm run dev
```

## Verification & Production Build

```bash
npm run typecheck
npm test
npm run build
```

## Related Projects

| Project | Description |
| --- | --- |
| [fastcua](https://github.com/Coder-Fiora/fastcua) | Model-agnostic tiered macOS Computer Use engine (scripting / skill replay / AX+OCR+VLM / MCP & SDK) |
| [mcp-gate](https://github.com/Coder-Fiora/mcp-gate) | Self-hosted MCP Security & Governance Gateway (RBAC, HITL approvals, PII redaction, audit replay) |
| [ppt-template-forge](https://github.com/Coder-Fiora/ppt-template-forge) | Native OOXML PowerPoint template library, slot-filling engine, auditor & MCP server |
| [agent-trace-viewer](https://github.com/Coder-Fiora/agent-trace-viewer) | Zero-backend browser debugger for Agent traces, waterfalls, hit-point overlays & diffs |
| [agent-engineering-handbook](https://github.com/Coder-Fiora/agent-engineering-handbook) | 15-chapter AI Agent engineering handbook with 14 zero-API-key runnable Python demos |

## Security & License

- Privacy & security model: [`SECURITY.md`](./SECURITY.md)
- License: [MIT](./LICENSE)
