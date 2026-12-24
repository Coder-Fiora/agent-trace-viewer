import React, { useRef, useState } from 'react';
import { Upload, FileJson, ShieldAlert, Cpu, ClipboardPaste } from 'lucide-react';

export type SampleId = 'fastcua' | 'mcp-gate' | 'openai';

interface Props {
  onFilesSelected: (files: FileList) => void;
  onLoadSample: (id: SampleId) => void;
  onPasteText: (rawText: string) => void;
}

export const DropZone: React.FC<Props> = ({ onFilesSelected, onLoadSample, onPasteText }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteValue, setPasteValue] = useState('');

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesSelected(e.dataTransfer.files);
    }
  };

  const handleParsePaste = () => {
    if (!pasteValue.trim()) return;
    onPasteText(pasteValue);
  };

  return (
    <div className="max-w-4xl mx-auto w-full py-10 px-4 space-y-6">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`cursor-pointer rounded-xl border-2 border-dashed p-10 text-center transition-colors bg-white ${
          dragging ? 'border-zinc-900 bg-zinc-50' : 'border-zinc-300 hover:border-zinc-400'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".jsonl,.json,.txt,.png,.jpg,.jpeg,.webp,.svg"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              onFilesSelected(e.target.files);
            }
          }}
        />
        <Upload className="w-8 h-8 mx-auto text-zinc-400 mb-3" />
        <div className="text-sm font-semibold text-zinc-900">
          Drop trace files (<code className="font-mono">.jsonl</code> / <code className="font-mono">.json</code>) &amp; paired screenshots here
        </div>
        <p className="text-xs text-zinc-500 mt-1">
          100% local in-browser parsing — zero backend, zero uploads. Supports fastcua, mcp-gate, OpenAI/Anthropic, and generic JSONL.
        </p>
      </div>

      <div className="bg-white border border-zinc-200 rounded-lg p-3.5 space-y-2.5">
        <button
          type="button"
          onClick={() => setPasteOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700 hover:text-zinc-900"
        >
          <ClipboardPaste className="w-3.5 h-3.5" />
          {pasteOpen ? 'Hide Raw JSON / JSONL Paste Box' : 'Or Paste Raw JSON / JSONL Directly'}
        </button>

        {pasteOpen && (
          <div className="space-y-2">
            <textarea
              aria-label="Paste raw JSON or JSONL trace"
              rows={5}
              value={pasteValue}
              onChange={(e) => setPasteValue(e.target.value)}
              placeholder='{"event":"step","t":0.1,"ok":true,"msg":"Clicked Save"}'
              className="w-full font-mono text-xs p-2.5 border border-zinc-200 rounded-md bg-zinc-50 focus:outline-none focus:border-zinc-400"
            />
            <button
              type="button"
              onClick={handleParsePaste}
              className="px-3 py-1.5 text-xs font-medium rounded-md bg-zinc-900 text-white hover:bg-zinc-800"
            >
              Parse Pasted Trace
            </button>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <div className="text-xs font-medium uppercase tracking-wider text-zinc-500">
          Or load a built-in sample trace
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            onClick={() => onLoadSample('fastcua')}
            className="text-left p-4 bg-white border border-zinc-200 rounded-lg hover:border-zinc-400 transition-colors space-y-1.5"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900">
              <Cpu className="w-4 h-4 text-sky-600" />
              fastcua Calculator Run
            </div>
            <p className="text-[11px] text-zinc-500">
              Plan rounds, locator fallback (VLM miss → OCR hit), step timings breakdown, and paired screenshots with hit-point crosshair.
            </p>
          </button>

          <button
            onClick={() => onLoadSample('mcp-gate')}
            className="text-left p-4 bg-white border border-zinc-200 rounded-lg hover:border-zinc-400 transition-colors space-y-1.5"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              mcp-gate Audit Export
            </div>
            <p className="text-[11px] text-zinc-500">
              RBAC decisions (allow / deny / HITL approval), PII redaction hits, and upstream vs. approval wait breakdown.
            </p>
          </button>

          <button
            onClick={() => onLoadSample('openai')}
            className="text-left p-4 bg-white border border-zinc-200 rounded-lg hover:border-zinc-400 transition-colors space-y-1.5"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900">
              <FileJson className="w-4 h-4 text-emerald-600" />
              OpenAI Tool Session
            </div>
            <p className="text-[11px] text-zinc-500">
              Multi-turn incident triage with parallel tool calls, token usage tracking, and turn-by-turn context diff.
            </p>
          </button>
        </div>
      </div>
    </div>
  );
};
