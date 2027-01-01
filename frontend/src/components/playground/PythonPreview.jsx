import { useCallback, useEffect, useState } from 'react';
import { Play, Trash2, Loader2 } from 'lucide-react';

const PYODIDE_CDN = 'https://cdn.jsdelivr.net/pyodide/v0.27.2/full/';

function loadPyodideRuntime() {
  if (window.__studymatePyodidePromise) {
    return window.__studymatePyodidePromise;
  }
  window.__studymatePyodidePromise = new Promise((resolve, reject) => {
    const init = async () => {
      try {
        const pyodide = await window.loadPyodide({ indexURL: PYODIDE_CDN });
        resolve(pyodide);
      } catch (err) {
        window.__studymatePyodidePromise = null;
        reject(err);
      }
    };

    if (window.loadPyodide) {
      init();
      return;
    }

    const script = document.createElement('script');
    script.src = `${PYODIDE_CDN}pyodide.js`;
    script.async = true;
    script.onload = init;
    script.onerror = () => {
      window.__studymatePyodidePromise = null;
      reject(new Error('Failed to load Pyodide WebAssembly runtime from CDN.'));
    };
    document.head.appendChild(script);
  });
  return window.__studymatePyodidePromise;
}

export default function PythonPreview({ files, activeFile, runKey, onConsoleMessage }) {
  const [running, setRunning] = useState(false);
  const [loadingRuntime, setLoadingRuntime] = useState(false);
  const [outputLines, setOutputLines] = useState([]);
  const [durationMs, setDurationMs] = useState(null);

  const executePython = useCallback(async () => {
    const pyFiles = files.filter((f) => f.path.toLowerCase().endsWith('.py'));
    const entryFile =
      pyFiles.find((f) => f.path === 'main.py') ||
      (activeFile?.path?.toLowerCase().endsWith('.py') ? activeFile : pyFiles[0]);

    if (!entryFile) {
      setOutputLines([{ type: 'warn', text: 'No .py file found in this project.' }]);
      return;
    }

    setRunning(true);
    setLoadingRuntime(!window.__studymatePyodidePromise);

    try {
      const pyodide = await loadPyodideRuntime();
      setLoadingRuntime(false);

      // Write all project .py files into Pyodide's virtual FS so imports work
      for (const f of pyFiles) {
        const parts = f.path.split('/');
        if (parts.length > 1) {
          let dir = '';
          for (let i = 0; i < parts.length - 1; i++) {
            dir += (dir ? '/' : '') + parts[i];
            try {
              pyodide.FS.mkdir(dir);
            } catch {
              // directory exists
            }
          }
        }
        pyodide.FS.writeFile(f.path, f.content || '');
      }

      const lines = [];
      pyodide.setStdout({
        batched: (msg) => {
          lines.push({ type: 'log', text: msg });
          onConsoleMessage?.({ id: Date.now() + Math.random(), type: 'log', message: msg });
        },
      });
      pyodide.setStderr({
        batched: (msg) => {
          lines.push({ type: 'error', text: msg });
          onConsoleMessage?.({ id: Date.now() + Math.random(), type: 'error', message: msg });
        },
      });

      const t0 = performance.now();
      await pyodide.runPythonAsync(entryFile.content || '');
      setDurationMs(Math.round(performance.now() - t0));
      setOutputLines(
        lines.length > 0
          ? lines
          : [{ type: 'info', text: `Executed ${entryFile.path} (no output printed).` }]
      );
    } catch (err) {
      const errText = err?.message || String(err);
      setOutputLines((prev) => [...prev, { type: 'error', text: errText }]);
      onConsoleMessage?.({ id: Date.now() + Math.random(), type: 'error', message: errText });
    } finally {
      setLoadingRuntime(false);
      setRunning(false);
    }
  }, [files, activeFile, onConsoleMessage]);

  useEffect(() => {
    if (runKey > 1) {
      executePython();
    }
  }, [runKey, executePython]);

  return (
    <div className="h-full flex flex-col bg-canvas">
      <div className="px-3 py-2 bg-surface border-b border-line flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Python Output
          </span>
          {durationMs !== null && !running && (
            <span className="text-[11px] text-ink-muted tabular-nums">{durationMs}ms</span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={executePython}
            disabled={running}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-accent text-white text-[11px] font-medium hover:bg-accent-hover disabled:opacity-50 cursor-pointer"
          >
            {running ? <Loader2 className="h-3 w-3 animate-spin" /> : <Play className="h-3 w-3" />}
            {loadingRuntime ? 'Loading Pyodide...' : running ? 'Running...' : 'Run Python'}
          </button>
          <button
            type="button"
            onClick={() => {
              setOutputLines([]);
              setDurationMs(null);
            }}
            title="Clear output"
            className="p-1 rounded text-[#71717A] hover:text-[#B91C1C]"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 font-mono text-[12.5px] bg-[#18181B] text-[#F4F4F5] space-y-1">
        {loadingRuntime ? (
          <p className="text-[#A1A1AA]">
            Loading Python WebAssembly runtime (Pyodide)... first load takes a few seconds.
          </p>
        ) : outputLines.length === 0 ? (
          <p className="text-[#A1A1AA]">
            Click Run or Run Python to execute your Python code in the browser.
          </p>
        ) : (
          outputLines.map((line, idx) => (
            <pre
              key={idx}
              className={`whitespace-pre-wrap break-words ${
                line.type === 'error'
                  ? 'text-red-400'
                  : line.type === 'info'
                  ? 'text-[#A1A1AA]'
                  : 'text-[#F4F4F5]'
              }`}
            >
              {line.text}
            </pre>
          ))
        )}
      </div>
    </div>
  );
}
