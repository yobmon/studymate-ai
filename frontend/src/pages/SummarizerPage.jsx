import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlignLeft, BookOpen, ListChecks, BookMarked, Copy, Check, FileText } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { documentsApi, getErrorMessage, summarizerApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const SECTIONS = [
  { id: 'all', label: 'All Sections' },
  { id: 'overview', label: 'Overview & Key Points' },
  { id: 'detailed', label: 'Detailed' },
  { id: 'chapters', label: 'Chapters' },
  { id: 'notes', label: 'Definitions & Notes' },
];

export default function SummarizerPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [docs, setDocs] = useState([]);
  const [selectedId, setSelectedId] = useState(searchParams.get('doc') || '');
  const [aiProvider, setAiProvider] = useState(user?.ai_provider || 'gemini');
  const [providerTouched, setProviderTouched] = useState(false);
  const [summary, setSummary] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const [copiedKey, setCopiedKey] = useState(null);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [generating, setGenerating] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (!providerTouched && user?.ai_provider) {
      setAiProvider(user.ai_provider);
    }
  }, [user?.ai_provider, providerTouched]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const list = await documentsApi.list();
        if (!active) return;
        setDocs(list);
        const initialId = searchParams.get('doc') || (list[0] ? String(list[0].id) : '');
        setSelectedId(initialId);
        if (initialId) {
          const detail = await documentsApi.get(initialId);
          if (active && (detail.short_summary || detail.detailed_summary)) {
            setSummary(detail);
          }
        }
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load documents.'));
      } finally {
        if (active) setLoadingDocs(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [searchParams, toast]);

  const handleSelectChange = async (id) => {
    setSelectedId(id);
    setSummary(null);
    setActiveTab('all');
    if (!id) return;
    try {
      const detail = await documentsApi.get(id);
      if (detail.short_summary || detail.detailed_summary) {
        setSummary(detail);
      }
    } catch {
      // ignore if summary not yet available
    }
  };

  const handleSummarize = async () => {
    if (!selectedId) {
      toast.error('Select a document first.');
      return;
    }
    setGenerating(true);
    try {
      const res = await summarizerApi.summarize(selectedId, 'all', aiProvider);
      setSummary(res);
      toast.success('Document summarized.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to summarize document.'));
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async (key, text) => {
    try {
      await navigator.clipboard.writeText(text || '');
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const showOverview = activeTab === 'all' || activeTab === 'overview';
  const showDetailed = activeTab === 'all' || activeTab === 'detailed';
  const showChapters = activeTab === 'all' || activeTab === 'chapters';
  const showNotes = activeTab === 'all' || activeTab === 'notes';

  return (
    <DashboardLayout title="PDF Summarizer" subtitle="Structured revision notes">
      <div className="space-y-6">
        <div className="sm-card p-5 sm:p-6 flex flex-col sm:flex-row items-stretch sm:items-end gap-4">
          <div className="flex-1 min-w-0">
            <label htmlFor="sum-doc" className="sm-label">
              Select study document
            </label>
            {loadingDocs ? (
              <LoadingSkeleton rows={1} />
            ) : (
              <select
                id="sum-doc"
                value={selectedId}
                onChange={(e) => handleSelectChange(e.target.value)}
                className="sm-select"
              >
                <option value="">-- Choose a PDF document --</option>
                {docs.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title} ({d.subject})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="w-full sm:w-44">
            <label htmlFor="sum-model" className="sm-label">
              AI model
            </label>
            <select
              id="sum-model"
              value={aiProvider}
              onChange={(e) => {
                setProviderTouched(true);
                setAiProvider(e.target.value);
              }}
              className="sm-select"
            >
              <option value="gemini">Gemini</option>
              <option value="ollama">Ollama (qwen3)</option>
            </select>
          </div>

          <Button onClick={handleSummarize} loading={generating} disabled={!selectedId}>
            <AlignLeft className="h-4 w-4" />
            {generating ? 'Summarizing...' : 'Generate Summary'}
          </Button>
        </div>

        {generating && (
          <div className="sm-card p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-accent animate-pulse" />
              <p className="text-[13.5px] font-medium text-accent">
                Reading document chunks and synthesizing structured study notes...
              </p>
            </div>
            <LoadingSkeleton rows={6} />
          </div>
        )}

        {!summary && !generating && !loadingDocs && (
          <div className="sm-card">
            <EmptyState
              icon={FileText}
              title={docs.length === 0 ? 'No PDFs uploaded yet' : 'Ready to summarize'}
              description={
                docs.length === 0
                  ? 'Upload a lecture PDF in Study Materials to generate summaries, key points, and revision notes.'
                  : 'Choose a document above and click Generate Summary to create structured study notes.'
              }
              action={
                docs.length === 0 ? (
                  <Link
                    to="/materials"
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-accent text-white text-[13px] font-medium hover:bg-accent-hover transition-colors"
                  >
                    Go to Study Materials
                  </Link>
                ) : null
              }
            />
          </div>
        )}

        {summary && !generating && (
          <div className="space-y-5">
            {/* Section Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {SECTIONS.map((tab) => {
                if (tab.id === 'chapters' && !summary.chapter_summaries?.length) return null;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`h-8 px-3 rounded-lg text-[12px] font-medium whitespace-nowrap border transition-colors cursor-pointer ${
                      active
                        ? 'bg-accent text-white border-accent'
                        : 'bg-surface text-ink-secondary border-line hover:bg-well hover:text-ink-strong'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {showOverview && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="sm-card p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[15px] font-semibold text-ink-strong flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-accent" />
                      Short summary
                    </h3>
                    <button
                      type="button"
                      onClick={() => handleCopy('short', summary.short_summary)}
                      className="inline-flex items-center gap-1 text-[11.5px] font-medium text-ink-muted hover:text-ink-strong cursor-pointer"
                    >
                      {copiedKey === 'short' ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-success" />
                          <span className="text-success">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="mt-3 text-[13.5px] text-ink leading-relaxed whitespace-pre-wrap">
                    {summary.short_summary}
                  </p>
                </div>

                <div className="sm-card p-5 sm:p-6">
                  <h3 className="text-[15px] font-semibold text-ink-strong flex items-center gap-2">
                    <ListChecks className="h-4 w-4 text-accent" />
                    Key points
                  </h3>
                  <ul className="mt-3 space-y-2.5">
                    {(summary.key_points || []).map((pt, i) => (
                      <li key={i} className="text-[13.5px] text-ink flex items-start gap-2.5 leading-relaxed">
                        <span className="h-1.5 w-1.5 rounded-full bg-accent mt-2 shrink-0" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {showDetailed && (
              <div className="sm-card p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[15px] font-semibold text-ink-strong">Detailed summary</h3>
                  <button
                    type="button"
                    onClick={() => handleCopy('detailed', summary.detailed_summary)}
                    className="inline-flex items-center gap-1 text-[11.5px] font-medium text-ink-muted hover:text-ink-strong cursor-pointer"
                  >
                    {copiedKey === 'detailed' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-success" />
                        <span className="text-success">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-3 text-[13.5px] text-ink leading-relaxed whitespace-pre-wrap">
                  {summary.detailed_summary}
                </p>
              </div>
            )}

            {showChapters && summary.chapter_summaries?.length > 0 && (
              <div className="sm-card p-5 sm:p-6">
                <h3 className="text-[15px] font-semibold text-ink-strong mb-4">
                  Chapter &amp; section summaries
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {summary.chapter_summaries.map((ch, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-canvas border border-line">
                      <h4 className="text-[13.5px] font-semibold text-ink-strong">{ch.chapter}</h4>
                      <p className="mt-1.5 text-[12.5px] text-ink-secondary leading-relaxed">
                        {ch.summary}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {showNotes && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {summary.definitions?.length > 0 && (
                  <div className="sm-card p-5 sm:p-6">
                    <h3 className="text-[15px] font-semibold text-ink-strong flex items-center gap-2 mb-3">
                      <BookMarked className="h-4 w-4 text-accent" />
                      Key definitions
                    </h3>
                    <dl className="divide-y divide-line">
                      {summary.definitions.map((def, idx) => (
                        <div key={idx} className="py-3 first:pt-0 last:pb-0">
                          <dt className="text-[13.5px] font-semibold text-ink-strong">{def.term}</dt>
                          <dd className="text-[12.5px] text-ink-secondary mt-0.5 leading-relaxed">
                            {def.definition}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}

                <div className="sm-card p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="text-[15px] font-semibold text-ink-strong">Revision notes</h3>
                    <button
                      type="button"
                      onClick={() => handleCopy('notes', summary.revision_notes)}
                      className="inline-flex items-center gap-1 text-[11.5px] font-medium text-ink-muted hover:text-ink-strong cursor-pointer"
                    >
                      {copiedKey === 'notes' ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-success" />
                          <span className="text-success">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-[13px] text-ink leading-relaxed bg-canvas p-4 rounded-xl border border-line">
                    {summary.revision_notes}
                  </pre>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
