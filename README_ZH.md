# agent-trace-viewer

[English Documentation](./README.md)

[![CI](https://github.com/Coder-Fiora/agent-trace-viewer/actions/workflows/ci.yml/badge.svg)](https://github.com/Coder-Fiora/agent-trace-viewer/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE) ![Browser Only](https://img.shields.io/badge/Backend-None%20(100%25%20Local)-0ea5e9)

一款**零后端、纯前端的 Agent 轨迹与上下文调试器**，基于 React + TypeScript + Vite + Tailwind CSS 构建。只需将本地 `.jsonl` / `.json` 执行日志（以及可选的配对截图）拖入浏览器，即可完成瀑布流耗时分析、视觉定位命中点叠加、阶段耗时拆分、任意两个 Span 的上下文 Diff 与脱敏复盘导出——所有解析均在本地浏览器内存完成，不上传任何数据。

![agent-trace-viewer 瀑布图与 Trace Diff 演示](docs/demo.gif)

## 自动识别的 4 类轨迹格式

1. **`fastcua`（`steps.jsonl`）**：原生解析 `start` / `plan` / `step` / `result` / `end` 事件，展示 `locate_ms` / `act_ms` / `settle_ms` / `verify_ms` 阶段耗时拆分条，并在配对截图上按真实坐标叠加定位命中点十字准星（坐标、定位来源与置信度）。
2. **`mcp-gate` 审计导出（`*.jsonl`）**：直接读取 `mcp-gate` 导出的审计日志，高亮 RBAC 判定（`allow` / `deny` / `approval`）、人工审批等待耗时与上游真实执行耗时，以及脱敏命中数。
3. **OpenAI / Anthropic 工具调用会话（`*.json`）**：解析多轮消息、`tool_calls`、工具返回、Token 消耗与估算成本。
4. **通用 JSONL**：兜底解析任意按行分隔的 JSON 事件流。

## 内置示例轨迹

首页提供 3 份开箱即用的内置示例（位于 `public/samples/`）：
- `fastcua-calc-run.jsonl`（含配对截图 `step_01.svg` / `step_02.svg`，还原 VLM 偏离后回退 OCR 命中的排障场景）
- `mcp-gate-audit.jsonl`（还原放行、SQL 拦截、人工审批通过与拒绝的完整治理链路）
- `openai-tool-session.json`（多轮故障排查与并行工具调用）

## 核心功能

- **瀑布流时间轴与多维过滤**：按耗时比例绘制时间轴，支持关键字搜索、Span 类型筛选与错误/拦截状态筛选。
- **截图与命中点十字准星**：同时拖入日志文件与截图文件即可自动按文件名配对，直观核查点击偏移问题。
- **任意双 Span 上下文 Diff**：基于 LCS 行级 Diff 算法对比任意两步的原始载荷或上下文变化。
- **一键脱敏导出**：导出前自动对邮箱、手机号、JWT 与 API Key 进行脱敏，支持下载 `.redacted.json` 或 `.report.md` 复盘报告。

## 快速开始

```bash
npm install
npm run dev
```

## 验证与构建

```bash
npm run typecheck
npm test
npm run build
```

## 相关项目

| 项目 | 简介 |
| --- | --- |
| [fastcua](https://github.com/Coder-Fiora/fastcua) | macOS 桌面自动化引擎（脚本直达 / 技能回放 / 本地定位 / MCP & SDK） |
| [mcp-gate](https://github.com/Coder-Fiora/mcp-gate) | 自托管 MCP 安全与治理网关（RBAC、人工审批、脱敏、审计回放） |
| [ppt-template-forge](https://github.com/Coder-Fiora/ppt-template-forge) | 原生 OOXML PPT 母版积木库、JSON 填坑引擎、质检器与 MCP Server |
| [agent-trace-viewer](https://github.com/Coder-Fiora/agent-trace-viewer) | 零后端纯前端 Agent 轨迹调试器（瀑布图、定位准星、上下文 Diff） |
| [agent-engineering-handbook](https://github.com/Coder-Fiora/agent-engineering-handbook) | 15 章 AI Agent 工程实战手册与 14 个零密钥可运行 Python 示例 |

## 安全与协议

- 本地隐私说明：[`SECURITY.md`](./SECURITY.md)
- 开源协议：[MIT](./LICENSE)
