import { describe, it, expect } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { App } from '../src/App';

describe('App', () => {
  it('renders drop zone and three built-in sample buttons on initial load', () => {
    render(<App />);
    expect(screen.getByText(/agent-trace-viewer/i)).toBeInTheDocument();
    expect(screen.getByText(/fastcua Calculator Run/i)).toBeInTheDocument();
    expect(screen.getByText(/mcp-gate Audit Export/i)).toBeInTheDocument();
    expect(screen.getByText(/OpenAI Tool Session/i)).toBeInTheDocument();
  });

  it('parses pasted JSONL, filters issues only, and toggles Context Diff via keyboard/click', () => {
    render(<App />);
    fireEvent.click(screen.getByText(/Paste Raw JSON \/ JSONL Directly/i));

    const textarea = screen.getByLabelText(/Paste raw JSON or JSONL trace/i);
    fireEvent.change(textarea, {
      target: {
        value:
          '{"event":"fetch_data","ms":45,"ok":true,"msg":"Fetched ok"}\n' +
          '{"event":"write_db","ms":310,"ok":false,"error":"Connection timeout"}',
      },
    });
    fireEvent.click(screen.getByText(/Parse Pasted Trace/i));

    expect(screen.getByText(/Showing 2 spans/i)).toBeInTheDocument();

    // Filter to issues only -> shows only the failing span
    fireEvent.click(screen.getByText(/Issues Only/i));
    expect(screen.getByText(/Showing 1 spans/i)).toBeInTheDocument();

    // Switch to Context Diff
    fireEvent.click(screen.getByText(/Context Diff/i));
    expect(screen.getByText(/Left Span \(Baseline\)/i)).toBeInTheDocument();
  });
});
