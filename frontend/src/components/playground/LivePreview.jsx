import { useEffect, useMemo, useState } from 'react';
import { Monitor, Tablet, Smartphone, RotateCw, Trash2, Maximize2 } from 'lucide-react';
import Modal from '../Modal';

function buildPreviewDoc(files) {
  const htmlFile = files.find((f) => f.path.toLowerCase().endsWith('.html'));
  const cssContent = files
    .filter((f) => f.path.toLowerCase().endsWith('.css'))
    .map((f) => f.content)
    .join('\n');
  const jsContent = files
    .filter((f) => f.path.toLowerCase().endsWith('.js'))
    .map((f) => f.content)
    .join('\n');

  const rawHtml = htmlFile?.content || '<html><body><p>No HTML file in project.</p></body></html>';

  const bridgeScript = `
<script>
(function() {
  const send = (type, args) => {
    try {
      const text = Array.from(args).map(a => {
        if (typeof a === 'object') {
          try { return JSON.stringify(a); } catch { return String(a); }
        }
        return String(a);
      }).join(' ');
      parent.postMessage({ source: 'studymate-preview', type, message: text }, '*');
    } catch {}
  };
  const origLog = console.log;
  const origWarn = console.warn;
  const origError = console.error;
  console.log = function() { send('log', arguments); origLog.apply(console, arguments); };
  console.warn = function() { send('warn', arguments); origWarn.apply(console, arguments); };
  console.error = function() { send('error', arguments); origError.apply(console, arguments); };
  window.onerror = function(msg, _src, line, col) {
    send('error', [msg + (line ? ' (line ' + line + ':' + col + ')' : '')]);
    return false;
  };
  window.addEventListener('unhandledrejection', function(e) {
    send('error', ['Unhandled Promise Rejection: ' + (e.reason?.message || e.reason)]);
  });
})();
</script>`;

  const styleTag = cssContent ? `<style>\n${cssContent}\n</style>` : '';
  const userScriptTag = jsContent ? `<script>\ntry {\n${jsContent}\n} catch (err) {\n  console.error(err.message || String(err));\n}\n</script>` : '';

  let doc = rawHtml;
  if (doc.includes('</head>')) {
    doc = doc.replace('</head>', `${styleTag}\n${bridgeScript}\n</head>`);
  } else {
    doc = `${styleTag}\n${bridgeScript}\n${doc}`;
  }

  if (doc.includes('</body>')) {
    doc = doc.replace('</body>', `${userScriptTag}\n</body>`);
  } else {
    doc = `${doc}\n${userScriptTag}`;
  }
  return doc;
}

export default function LivePreview({ files, runKey, onConsoleMessage, onRefresh, onClear }) {
  const [viewport, setViewport] = useState('desktop'); // desktop | tablet | mobile
  const [cleared, setCleared] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setCleared(false);
  }, [runKey, files]);

  useEffect(() => {
    const handler = (event) => {
      if (event.data?.source === 'studymate-preview') {
        onConsoleMessage?.({
          id: Date.now() + Math.random(),
          type: event.data.type || 'log',
          message: event.data.message || '',
        });
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [onConsoleMessage]);

  const srcDoc = useMemo(() => (cleared ? '' : buildPreviewDoc(files)), [files, cleared]);

  const frameWidth =
    viewport === 'mobile' ? 'w-[375px]' : viewport === 'tablet' ? 'w-[768px]' : 'w-full';

  const renderIframe = (heightClass = 'h-full') =>
    cleared ? (
      <div className="h-full flex items-center justify-center text-[12.5px] text-[#71717A]">
        Preview cleared. Click Run or Refresh to render.
      </div>
    ) : (
      <div className={`mx-auto ${frameWidth} max-w-full ${heightClass} bg-surface border-x border-line transition-all`}>
        <iframe
          key={`${runKey}-${cleared}`}
          title="Live Preview"
          sandbox="allow-scripts"
          srcDoc={srcDoc}
          className="w-full h-full border-0 bg-white"
        />
      </div>
    );

  return (
    <div className="h-full flex flex-col bg-canvas">
      <div className="px-3 py-2 bg-surface border-b border-line flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
          Preview
        </span>

        <div className="flex items-center gap-1">
          {[
            { id: 'desktop', icon: Monitor, label: 'Desktop' },
            { id: 'tablet', icon: Tablet, label: 'Tablet' },
            { id: 'mobile', icon: Smartphone, label: 'Mobile' },
          ].map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setViewport(id)}
              title={label}
              className={`p-1 rounded-md cursor-pointer transition-colors ${
                viewport === id ? 'bg-accent-soft text-accent' : 'text-ink-muted hover:text-ink-strong'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
            </button>
          ))}
          <div className="h-3.5 w-px bg-line mx-1" />
          <button
            type="button"
            onClick={() => {
              setCleared(false);
              onRefresh?.();
            }}
            title="Refresh preview"
            className="p-1 rounded text-[#71717A] hover:text-[#18181B]"
          >
            <RotateCw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setCleared(true);
              onClear?.();
            }}
            title="Clear preview"
            className="p-1 rounded text-[#71717A] hover:text-[#B91C1C]"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setExpanded(true)}
            title="Expand preview"
            className="p-1 rounded text-[#71717A] hover:text-[#18181B]"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-2">{renderIframe('h-full')}</div>

      <Modal open={expanded} onClose={() => setExpanded(false)} title="Live Preview" maxWidth="max-w-5xl">
        <div className="h-[70vh] bg-canvas rounded-lg overflow-hidden border border-line">
          {renderIframe('h-full')}
        </div>
      </Modal>
    </div>
  );
}
