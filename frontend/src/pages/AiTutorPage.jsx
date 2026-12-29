import { useEffect, useRef, useState } from 'react';
import { Plus, Trash2, MessageSquare, BookOpen } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import ChatMessage from '../components/ChatMessage';
import ChatInput from '../components/ChatInput';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { documentsApi, getErrorMessage, tutorApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function AiTutorPage() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [subject, setSubject] = useState('General');
  const [materialId, setMaterialId] = useState('');
  const [aiProvider, setAiProvider] = useState(user?.ai_provider || 'gemini');
  const [loadingList, setLoadingList] = useState(true);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);
  const toast = useToast();

  useEffect(() => {
    async function init() {
      try {
        const [convs, docs] = await Promise.all([tutorApi.conversations(), documentsApi.list()]);
        setConversations(convs);
        setDocuments(docs);
        if (convs.length > 0) {
          selectConversation(convs[0].id);
        }
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load conversations.'));
      } finally {
        setLoadingList(false);
      }
    }
    init();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const selectConversation = async (id) => {
    setActiveId(id);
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

  return (
    <DashboardLayout title="AI Tutor">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 h-[calc(100vh-8.5rem)]">
        {/* Conversations Sidebar */}
        <div className="bg-white rounded-xl border border-[#E6E6E2] p-3 flex flex-col overflow-hidden">
          <button
            onClick={handleNewConversation}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#1D4ED8] text-white text-[13px] font-medium hover:bg-[#1E40AF] transition-colors"
          >
            <Plus className="h-4 w-4" />
            New conversation
          </button>

          <div className="mt-3 flex-1 overflow-y-auto space-y-1">
            {loadingList ? (
              <LoadingSkeleton rows={4} />
            ) : conversations.length === 0 ? (
              <p className="text-[12px] text-[#71717A] text-center py-8">No conversations yet.</p>
            ) : (
              conversations.map((conv) => (
                <div
                  key={conv.id}
                  onClick={() => selectConversation(conv.id)}
                  className={`group flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg cursor-pointer transition-colors ${
                    activeId === conv.id
                      ? 'bg-[#F7F7F5] text-[#18181B] border border-[#E6E6E2]'
                      : 'hover:bg-[#F7F7F5]/70 text-[#52525B] border border-transparent'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-medium truncate">{conv.title}</p>
                    <p className="text-[11px] text-[#71717A]">{conv.subject}</p>
                  </div>
                  <button
                    onClick={(e) => handleDeleteConversation(e, conv.id)}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded text-[#A1A1AA] hover:text-[#B91C1C]"
                    title="Delete conversation"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div className="lg:col-span-3 bg-white rounded-xl border border-[#E6E6E2] flex flex-col overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#E6E6E2] flex flex-wrap items-center gap-3 bg-[#F7F7F5]">
            <div className="flex items-center gap-2">
              <label className="text-[12px] font-medium text-[#71717A]">Subject</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="text-[12.5px] rounded-md border border-[#E6E6E2] bg-white px-2.5 py-1 font-medium text-[#18181B]"
              >
                <option value="General">General</option>
                <option value="Mathematics">Mathematics</option>
                <option value="Science">Science</option>
                <option value="Programming">Programming</option>
                <option value="History">History</option>
                <option value="Literature">Literature</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <BookOpen className="h-3.5 w-3.5 text-[#71717A]" />
              <select
                value={materialId}
                onChange={(e) => setMaterialId(e.target.value)}
                className="text-[12.5px] rounded-md border border-[#E6E6E2] bg-white px-2.5 py-1 font-medium text-[#18181B] max-w-[230px]"
              >
                <option value="">No document attached</option>
                {documents.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2 ml-auto">
              <label className="text-[12px] font-medium text-[#71717A]">Model</label>
              <select
                value={aiProvider}
                onChange={(e) => setAiProvider(e.target.value)}
                className="text-[12.5px] rounded-md border border-[#E6E6E2] bg-white px-2.5 py-1 font-medium text-[#18181B]"
              >
                <option value="gemini">Gemini</option>
                <option value="ollama">Ollama (qwen3)</option>
              </select>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-[#F7F7F5]/45">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto">
                <MessageSquare className="h-7 w-7 text-[#A1A1AA] mb-2" strokeWidth={1.5} />
                <h3 className="text-[15px] font-semibold text-[#18181B]">Ask your academic tutor</h3>
                <p className="mt-1 text-[13px] text-[#71717A]">
                  Ask a question across any subject, or attach an uploaded PDF above for answers grounded in your notes.
                </p>
              </div>
            ) : (
              messages.map((msg) => <ChatMessage key={msg.id} message={msg} />)
            )}

            {sending && (
              <div className="flex items-center gap-2 text-[12px] text-[#71717A]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#1D4ED8] animate-pulse" />
                <span>Thinking...</span>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="p-3 border-t border-[#E6E6E2] bg-white">
            <ChatInput onSend={handleSend} disabled={sending} />
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
