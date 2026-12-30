import { useRef } from 'react';
import Editor from '@monaco-editor/react';

export default function CodeEditor({ file, theme = 'light', onChange, onEditorMount }) {
  const editorRef = useRef(null);

  if (!file) {
    return (
      <div className="h-full flex items-center justify-center text-[13px] text-[#71717A] bg-white">
        Select or create a file to start coding.
      </div>
    );
  }

  const handleMount = (editor) => {
    editorRef.current = editor;
    onEditorMount?.(editor);
  };

  return (
    <div className="h-full w-full overflow-hidden">
      <Editor
        height="100%"
        path={file.path}
        language={file.language || 'javascript'}
        value={file.content}
        theme={theme === 'dark' ? 'vs-dark' : 'light'}
        onChange={(val) => onChange(val ?? '')}
        onMount={handleMount}
        options={{
          fontSize: 13,
          fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
          minimap: { enabled: false },
          lineNumbers: 'on',
          matchBrackets: 'always',
          autoClosingBrackets: 'always',
          tabSize: 2,
          wordWrap: 'on',
          scrollBeyondLastLine: false,
          automaticLayout: true,
          padding: { top: 12, bottom: 12 },
        }}
      />
    </div>
  );
}
