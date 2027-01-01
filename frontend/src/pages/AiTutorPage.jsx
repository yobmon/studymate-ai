import { useEffect, useRef, useState } from 'react';
import { Plus, Trash2, MessageSquare, BookOpen, History, X } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import ChatMessage from '../components/ChatMessage';
import ChatInput from '../components/ChatInput';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { documentsApi, getErrorMessage, tutorApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const STARTER_PROMPTS = [
  'Break down this chapter into the 5 most important concepts',
  'Give me a step-by-step example to practice',
  'Quiz me on the main definitions with 3 quick questions',
];

export default function AiTutorPage() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [subject, setSubject] = useState('General');
  const [materialId, setMaterialId] = useState('');
  const [aiProvider, setAiProvider] = useState(user?.ai_provider || 'gemini');
  const [providerTouched, setProviderTouched] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [sending, setSending] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const bottomRef = useRef(null);
  const toast = useToast();

  useEffect(() => {
    if (!providerTouched && user?.ai_provider) {
      setAiProvider(user.ai_provider);
    }
  }, [user?.ai_provider, providerTouched]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [convs, docs] = await Promise.all([tutorApi.conversations(), documentsApi.list()]);
        if (!active) return;
        setConversations(convs);
        setDocuments(docs);
        if (convs.length > 0) {
          selectConversation(convs[0].id);
        }
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load conversations.'));
      } finally {
        if (active) setLoadingList(false);
      }
    }
    init();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const selectConversation = async (id) => {
    setActiveId(id);
    setDrawerOpen(false);
    try {
      const detail = await tutorApi.getConversation(id);
      setMessages(detail.messages || []);
      setSubject(detail.subject || 'General');
      setMaterialId(detail.material_id ? String(detail.material_id) : '');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load conversation.'));
    }
  };

  const handleNewConversation = () => {
    setActiveId(null);
    setMessages([]);
    setDrawerOpen(false);
  };

  const handleDeleteConversation = async (e, id) => {
    e.stopPropagation();
    try {
      await tutorApi.deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeId === id) {
        setActiveId(null);
        setMessages([]);
      }
      toast.success('Conversation deleted.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete conversation.'));
    }
  };

  const handleSend = async (text) => {
    const tempUserMsg = { id: `temp-${Date.now()}`, role: 'user', content: text };
    setMessages((prev) => [...prev, tempUserMsg]);
    setSending(true);
    try {
      const res = await tutorApi.chat({
        message: text,
        conversation_id: activeId,
        subject,
        material_id: materialId ? Number(materialId) : null,
        ai_provider: aiProvider,
      });
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== tempUserMsg.id),
        res.user_message,
        res.assistant_message,
      ]);
      if (!activeId) {
        setActiveId(res.conversation.id);
        setConversations((prev) => [res.conversation, ...prev]);
      } else {
        setConversations((prev) =>
          prev.map((c) => (c.id === res.conversation.id ? res.conversation : c))
        );
      }
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== tempUserMsg.id));
      toast.error(getErrorMessage(err, 'AI Tutor could not respond.'));
    } finally {
      setSending(false);
    }
  };

  const conversationListContent = (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 pb-3 border-b border-line">
        <Button onClick={handleNewConversation} className="flex-1" size="sm">
          <Plus className="h-3.5 w-3.5" />
          New conversation
        </Button>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden h-8 w-8 inline-flex items-center justify-center rounded-lg text-ink-muted hover:bg-well hover:text-ink-strong"
          aria-label="Close history"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 flex-1 overflow-y-auto sm-scroll space-y-1">
        {loadingList ? (
          <LoadingSkeleton rows={5} className="px-1" />
        ) : conversations.length === 0 ? (
          <p className="text-[12.5px] text-ink-muted text-center py-8 px-2">
            No conversations yet. Ask your first question to start a thread.
          </p>
        ) : (
          conversations.map((conv) => (
            <div
              key={conv.id}
              onClick={() => selectConversation(conv.id)}
              className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                activeId === conv.id
                  ? 'bg-accent-soft text-ink-strong border border-accent-border/70'
                  : 'hover:bg-canvas text-ink-secondary border border-transparent'
              }`}
            >
              <div className="min-w-0">
                <p className="text-[12.5px] font-medium truncate">{conv.title}</p>
                <p className="text-[11px] text-ink-muted truncate mt-0.5">{conv.subject}</p>
              </div>
              <button
                type="button"
                onClick={(e) => handleDeleteConversation(e, conv.id)}
                className="opacity-100 lg:opacity-0 lg:group-hover:opacity-100 p-1 rounded-md text-ink-subtle hover:text-danger hover:bg-danger-soft transition-colors cursor-pointer shrink-0"
                title="Delete conversation"
                aria-label={`Delete ${conv.title}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );

  return (
    <DashboardLayout
      title="AI Tutor"
      subtitle="Document-grounded academic chat"
      actions={
        <Button
          variant="secondary"
          size="sm"
          className="lg:hidden"
          onClick={() => setDrawerOpen(true)}
        >
          <History className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">History</span>
        </Button>
      }
    >
      <div className="relative grid grid-cols-1 lg:grid-cols-4 gap-5 h-[calc(100vh-7.5rem)] sm:h-[calc(100vh-8.5rem)]">
        {/* Desktop Conversations Sidebar */}
        <div className="hidden lg:flex sm-card p-3.5 flex-col overflow-hidden">
          {conversationListContent}
        </div>

        {/* Mobile/Tablet Drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            <div
              className="fixed inset-0 bg-zinc-950/35 backdrop-blur-[1px]"
              onClick={() => setDrawerOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 w-72 max-w-[85vw] bg-surface border-r border-line p-4 h-full shadow-2xl">
              {conversationListContent}
            </div>
          </div>
        )}

        {/* Chat Area */}
        <div className="lg:col-span-3 sm-card flex flex-col overflow-hidden min-h-0">
          <div className="px-3.5 sm:px-4 py-2.5 border-b border-line flex flex-wrap items-center gap-2.5 bg-surface-subtle">
            <div className="flex items-center gap-1.5">
              <label htmlFor="tutor-subject" className="text-[11.5px] font-medium text-ink-muted">
                Subject
              </label>
              <select
                id="tutor-subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="sm-select-compact"
              >
                <option value="General">General</option>
                <option value="Mathematics">Mathematics</option>
                <option value="Science">Science</option>
                <option value="Programming">Programming</option>
                <option value="History">History</option>
                <option value="Literature">Literature</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 min-w-0">
              <BookOpen className="h-3.5 w-3.5 text-ink-muted shrink-0" />
              <select
                aria-label="Attach study document"
                value={materialId}
                onChange={(e) => setMaterialId(e.target.value)}
                className="sm-select-compact max-w-[190px] sm:max-w-[230px]"
              >
                <option value="">No document attached</option>
                {documents.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5 sm:ml-auto">
              <label htmlFor="tutor-model" className="text-[11.5px] font-medium text-ink-muted">
                Model
              </label>
              <select
                id="tutor-model"
                value={aiProvider}
                onChange={(e) => {
                  setProviderTouched(true);
                  setAiProvider(e.target.value);
                }}
                className="sm-select-compact"
              >
                <option value="gemini">Gemini</option>
                <option value="ollama">Ollama (qwen3)</option>
              </select>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto sm-scroll p-4 sm:p-6 space-y-4 bg-canvas/50">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center">
                <EmptyState
                  icon={MessageSquare}
                  title="Ask your academic tutor"
                  description="Ask a question across any subject, or attach an uploaded PDF above for answers grounded in your notes."
                  action={
                    <div className="flex flex-wrap justify-center gap-2 max-w-lg">
                      {STARTER_PROMPTS.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          disabled={sending}
                          onClick={() => handleSend(prompt)}
                          className="text-[12px] font-medium text-ink-secondary bg-surface border border-line hover:border-accent-border hover:bg-accent-soft hover:text-accent px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  }
                />
              </div>
            ) : (
              messages.map((msg) => <ChatMessage key={msg.id} message={msg} />)
            )}

            {sending && (
              <div className="flex items-center gap-2 text-[12.5px] text-ink-muted px-1">
                <span className="h-2 w-2 rounded-full bg-accent animate-pulse" />
                <span>Thinking...</span>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="p-3 sm:p-3.5 border-t border-line bg-surface">
            <ChatInput onSend={handleSend} disabled={sending} />
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
