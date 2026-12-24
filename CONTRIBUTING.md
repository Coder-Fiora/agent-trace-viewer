# Contributing to agent-trace-viewer

Thank you for helping improve `agent-trace-viewer`.

## Local Setup

```bash
npm install
npm run dev
```

## Verification

```bash
npm run typecheck
npm test
npm run build
```

## Architecture Guidelines

- **100% Client-Side**: Never introduce backend API calls or telemetry that transmit user trace payloads off-device.
- **Adapters**: New log formats belong in `src/adapters/` and should export both a detector and a parser returning `NormalizedTrace`, along with a test fixture in `tests/adapters.test.ts`.
