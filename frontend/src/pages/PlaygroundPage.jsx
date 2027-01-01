import { useCallback, useEffect, useRef, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import EditorToolbar from '../components/playground/EditorToolbar';
import FileExplorer from '../components/playground/FileExplorer';
import CodeEditor from '../components/playground/CodeEditor';
import LivePreview from '../components/playground/LivePreview';
import PythonPreview from '../components/playground/PythonPreview';
import ConsolePanel from '../components/playground/ConsolePanel';
import AIAssistant from '../components/playground/AIAssistant';
import { getErrorMessage, playgroundApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function PlaygroundPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [projects, setProjects] = useState([]);
  const [activeProject, setActiveProject] = useState(null);
  const [files, setFiles] = useState([]);
  const [activeFileId, setActiveFileId] = useState(null);
  const [theme, setTheme] = useState('light');
  const [runKey, setRunKey] = useState(1);
  const [saving, setSaving] = useState(false);
  const [consoleLogs, setConsoleLogs] = useState([]);
  const [mobileTab, setMobileTab] = useState('editor');

  // AI Assistant state
  const [aiMode, setAiMode] = useState('chat'); // 'chat' | 'agent'
  const [aiProvider, setAiProvider] = useState(user?.ai_provider || 'gemini');
  const [providerTouched, setProviderTouched] = useState(false);
  const [aiMessages, setAiMessages] = useState([]);
  const [aiSending, setAiSending] = useState(false);
  const [agentLogs, setAgentLogs] = useState([]);

  useEffect(() => {
    if (!providerTouched && user?.ai_provider) {
      setAiProvider(user.ai_provider);
    }
  }, [user?.ai_provider, providerTouched]);

  const editorRef = useRef(null);
  const saveTimerRef = useRef(null);

  const loadProjectDetail = useCallback(
    async (projectId) => {
      try {
        const detail = await playgroundApi.getProject(projectId);
        setActiveProject(detail);
        setFiles(detail.files || []);
        const first =
          detail.files?.find((f) => f.path === 'main.py' || f.path === 'index.html') ||
          detail.files?.[0];
        setActiveFileId(first?.id || null);
        setConsoleLogs([]);
        setRunKey((k) => k + 1);
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load project.'));
      }
    },
    [toast]
  );

  useEffect(() => {
    async function init() {
      try {
        const list = await playgroundApi.listProjects();
        setProjects(list);
        if (list.length > 0) {
          await loadProjectDetail(list[0].id);
        }
      } catch (err) {
        toast.error(getErrorMessage(err, 'Could not load playground projects.'));
      }
    }
    init();
  }, [loadProjectDetail, toast]);

  const activeFile = files.find((f) => f.id === activeFileId) || null;

  const handleCodeChange = (newContent) => {
    if (!activeFile || !activeProject) return;
    const targetFileId = activeFile.id;
    const targetProjectId = activeProject.id;

    setFiles((prev) =>
      prev.map((f) => (f.id === targetFileId ? { ...f, content: newContent } : f))
    );

    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      try {
        await playgroundApi.updateFile(targetProjectId, targetFileId, { content: newContent });
      } catch {
        // silent background autosave; manual Save reports errors
      }
    }, 800);
  };

  const handleManualSave = async () => {
    if (!activeFile || !activeProject) return;
    setSaving(true);
    try {
      await playgroundApi.updateFile(activeProject.id, activeFile.id, {
        content: activeFile.content,
      });
      toast.success('Project saved.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save file.'));
    } finally {
      setSaving(false);
    }
  };

  const handleCreateProject = async (name, language = 'web') => {
    try {
      const created = await playgroundApi.createProject({ name, language });
      setProjects((prev) => [created, ...prev]);
      setActiveProject(created);
      setFiles(created.files || []);
      setActiveFileId(created.files?.[0]?.id || null);
      setAiMessages([]);
      setRunKey((k) => k + 1);
      toast.success(`Created project "${created.name}".`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not create project.'));
    }
  };

  const handleRenameProject = async (id, name) => {
    try {
      const updated = await playgroundApi.updateProject(id, { name });
      setProjects((prev) => prev.map((p) => (p.id === id ? updated : p)));
      setActiveProject((prev) => (prev?.id === id ? { ...prev, name } : prev));
      toast.success('Project renamed.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not rename project.'));
    }
  };

  const handleDeleteProject = async (id) => {
    try {
      await playgroundApi.deleteProject(id);
      const remaining = projects.filter((p) => p.id !== id);
      setProjects(remaining);
      if (remaining.length > 0) {
        await loadProjectDetail(remaining[0].id);
      }
      toast.success('Project deleted.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete project.'));
    }
  };

  const handleCreateFile = async (path) => {
    if (!activeProject) return;
    try {
      const created = await playgroundApi.createFile(activeProject.id, { path, content: '' });
      setFiles((prev) => [...prev, created]);
      setActiveFileId(created.id);
      toast.success(`Created ${created.path}`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not create file.'));
    }
  };

  const handleRenameFile = async (fileId, path) => {
    if (!activeProject) return;
    try {
      const updated = await playgroundApi.updateFile(activeProject.id, fileId, { path });
      setFiles((prev) => prev.map((f) => (f.id === fileId ? updated : f)));
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not rename file.'));
    }
  };

  const handleDeleteFile = async (fileId) => {
    if (!activeProject) return;
    try {
      await playgroundApi.deleteFile(activeProject.id, fileId);
      const remaining = files.filter((f) => f.id !== fileId);
      setFiles(remaining);
      if (activeFileId === fileId) {
        setActiveFileId(remaining[0]?.id || null);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete file.'));
    }
  };

  const handleConsoleMessage = useCallback((entry) => {
    setConsoleLogs((prev) => [...prev.slice(-80), entry]);
  }, []);

  const consoleErrorStrings = consoleLogs
    .filter((l) => l.type === 'error')
    .map((l) => l.message);

  const handleSendChat = async (text) => {
    if (!activeProject) return;
    const userMsg = { id: `u-${Date.now()}`, role: 'user', content: text };
    setAiMessages((prev) => [...prev, userMsg]);
    setAiSending(true);
    try {
      const res = await playgroundApi.chat(activeProject.id, {
        message: text,
        active_file_path: activeFile?.path || null,
        console_errors: consoleErrorStrings,
        history: aiMessages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        ai_provider: aiProvider,
      });
      setAiMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: res.reply,
          suggestedFile: res.suggested_file,
          suggestedCode: res.suggested_code,
        },
      ]);
    } catch (err) {
      const msg = getErrorMessage(err, 'AI Tutor could not respond.');
      toast.error(msg);
      setAiMessages((prev) => [
        ...prev,
        { id: `e-${Date.now()}`, role: 'assistant', content: msg, isError: true },
      ]);
    } finally {
      setAiSending(false);
    }
  };

  const handleSendAgent = async (instruction) => {
    if (!activeProject) return;
    const userMsg = { id: `u-${Date.now()}`, role: 'user', content: instruction };
    setAiMessages((prev) => [...prev, userMsg]);
    setAiSending(true);
    setAgentLogs(['Understanding request...', 'Analyzing project...']);

    try {
      const res = await playgroundApi.agent(activeProject.id, {
        instruction,
        active_file_path: activeFile?.path || null,
        console_errors: consoleErrorStrings,
        ai_provider: aiProvider,
      });

      setFiles(res.files || []);
      if (res.changed_files?.length > 0) {
        const firstChanged = res.files.find((f) => f.path === res.changed_files[0]);
        if (firstChanged) setActiveFileId(firstChanged.id);
      }

      const logEntries = (res.activity_logs || []).map((msg, idx) => ({
        id: Date.now() + idx,
        type: 'agent',
        message: msg,
      }));
      setConsoleLogs((prev) => [...prev, ...logEntries]);

      setAiMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: res.explanation,
          changedFiles: res.changed_files,
        },
      ]);

      if (res.run_preview) {
        setRunKey((k) => k + 1);
      }
    } catch (err) {
      const msg = getErrorMessage(err, 'AI Agent failed to complete task.');
      toast.error(msg);
      setConsoleLogs((prev) => [
        ...prev,
        { id: Date.now(), type: 'error', message: msg },
      ]);
      setAiMessages((prev) => [
        ...prev,
        { id: `e-${Date.now()}`, role: 'assistant', content: msg, isError: true },
      ]);
    } finally {
      setAiSending(false);
      setAgentLogs([]);
    }
  };

  const handleApplyToEditor = async (targetPath, code) => {
    if (!activeProject || !code) return;
    const target =
      (targetPath && files.find((f) => f.path === targetPath)) || activeFile;

    if (target) {
      setFiles((prev) => prev.map((f) => (f.id === target.id ? { ...f, content: code } : f)));
      setActiveFileId(target.id);
      try {
        await playgroundApi.updateFile(activeProject.id, target.id, { content: code });
        setRunKey((k) => k + 1);
        toast.success(`Applied suggestion to ${target.path}.`);
      } catch (err) {
        toast.error(getErrorMessage(err, 'Could not save applied code.'));
      }
    } else if (targetPath) {
      await handleCreateFile(targetPath);
    }
  };

  return (
    <DashboardLayout title="Coding Playground" subtitle="Interactive web & Python IDE" fullWidth noPadding>
      <div className="rounded-xl border border-line bg-surface shadow-[0_1px_2px_rgba(24,24,27,0.04)] overflow-hidden flex flex-col h-[calc(100vh-5.2rem)] sm:h-[calc(100vh-5.7rem)] lg:h-[calc(100vh-6rem)]">
        <EditorToolbar
          projects={projects}
          activeProjectId={activeProject?.id}
          onSelectProject={loadProjectDetail}
          onCreateProject={handleCreateProject}
          onRenameProject={handleRenameProject}
          onDeleteProject={handleDeleteProject}
          onRun={() => {
            setConsoleLogs([]);
            setRunKey((k) => k + 1);
          }}
          onSave={handleManualSave}
          onFormat={() => editorRef.current?.getAction('editor.action.formatDocument')?.run()}
          saving={saving}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
          mobileTab={mobileTab}
          onMobileTabChange={setMobileTab}
        />

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
          {/* File Explorer */}
          <div className={`${mobileTab === 'files' ? 'block' : 'hidden lg:block'} lg:col-span-2 min-h-0`}>
            <FileExplorer
              files={files}
              activeFileId={activeFileId}
              onSelect={(id) => {
                setActiveFileId(id);
                setMobileTab('editor');
              }}
              onCreateFile={handleCreateFile}
              onRenameFile={handleRenameFile}
              onDeleteFile={handleDeleteFile}
            />
          </div>

          {/* Code Editor + Console */}
          <div className={`${mobileTab === 'editor' ? 'flex' : 'hidden lg:flex'} lg:col-span-4 flex-col min-h-0 border-r border-line`}>
            <div className="flex-1 min-h-0">
              <CodeEditor
                file={activeFile}
                theme={theme}
                onChange={handleCodeChange}
                onEditorMount={(ed) => {
                  editorRef.current = ed;
                }}
              />
            </div>
            <div className="h-36 shrink-0">
              <ConsolePanel logs={consoleLogs} onClear={() => setConsoleLogs([])} />
            </div>
          </div>

          {/* Live Preview / Python Runner */}
          <div className={`${mobileTab === 'preview' ? 'block' : 'hidden lg:block'} lg:col-span-3 min-h-0`}>
            {activeProject?.language === 'python' ? (
              <PythonPreview
                files={files}
                activeFile={activeFile}
                runKey={runKey}
                onConsoleMessage={handleConsoleMessage}
              />
            ) : (
              <LivePreview
                files={files}
                runKey={runKey}
                onConsoleMessage={handleConsoleMessage}
                onRefresh={() => {
                  setConsoleLogs([]);
                  setRunKey((k) => k + 1);
                }}
              />
            )}
          </div>

          {/* AI Assistant (Chat Mode + Agent Mode) */}
          <div className={`${mobileTab === 'ai' ? 'block' : 'hidden lg:block'} lg:col-span-3 min-h-0`}>
            <AIAssistant
              mode={aiMode}
              onModeChange={setAiMode}
              aiProvider={aiProvider}
              onProviderChange={(val) => {
                setProviderTouched(true);
                setAiProvider(val);
              }}
              messages={aiMessages}
              sending={aiSending}
              agentLogs={agentLogs}
              onSendChat={handleSendChat}
              onSendAgent={handleSendAgent}
              onApplyToEditor={handleApplyToEditor}
            />
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
