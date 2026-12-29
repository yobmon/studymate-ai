import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlignLeft, Loader2, BookOpen, ListChecks, BookMarked } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { documentsApi, getErrorMessage, summarizerApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function SummarizerPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [docs, setDocs] = useState([]);
  const [selectedId, setSelectedId] = useState(searchParams.get('doc') || '');
  const [aiProvider, setAiProvider] = useState(user?.ai_provider || 'gemini');
  const [summary, setSummary] = useState(null);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [generating, setGenerating] = useState(false);
  const toast = useToast();

  useEffect(() => {
    async function load() {
      try {
        const list = await documentsApi.list();
        setDocs(list);
        const initialId = searchParams.get('doc') || (list[0] ? String(list[0].id) : '');
        setSelectedId(initialId);
        if (initialId) {
          const detail = await documentsApi.get(initialId);
          if (detail.short_summary || detail.detailed_summary) {
            setSummary(detail);
          }
        }
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load documents.'));
      } finally {
        setLoadingDocs(false);
      }
    }
    load();
  }, [searchParams]);

  const handleSelectChange = async (id) => {
    setSelectedId(id);
    setSummary(null);
    if (!id) return;
    try {
      const detail = await documentsApi.get(id);
      if (detail.short_summary || detail.detailed_summary) {
        setSummary(detail);
      }
    } catch {
      // ignore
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

  return (
    <DashboardLayout title="PDF Summarizer">
      <div className="space-y-6">
        <div className="bg-white rounded-xl border border-[#E6E6E2] p-5 flex flex-col sm:flex-row items-stretch sm:items-end gap-4">
          <div className="flex-1">
            <label className="block text-[12.5px] font-medium text-[#52525B] mb-1.5">
              Select study document
            </label>
            {loadingDocs ? (
              <LoadingSkeleton rows={1} />
            ) : (
              <select
                value={selectedId}
                onChange={(e) => handleSelectChange(e.target.value)}
                className="w-full rounded-lg border border-[#E6E6E2] px-3 py-2 text-[13.5px] bg-white focus:outline-none focus:border-[#1D4ED8]"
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
            <label className="block text-[12.5px] font-medium text-[#52525B] mb-1.5">AI model</label>
            <select
              value={aiProvider}
              onChange={(e) => setAiProvider(e.target.value)}
              className="w-full rounded-lg border border-[#E6E6E2] px-3 py-2 text-[13.5px] bg-white focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="gemini">Gemini</option>
              <option value="ollama">Ollama (qwen3)</option>
            </select>
          </div>
          <button
            onClick={handleSummarize}
            disabled={generating || !selectedId}
            className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg bg-[#1D4ED8] text-white text-[13.5px] font-medium hover:bg-[#1E40AF] disabled:opacity-45 transition-colors"
          >
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <AlignLeft className="h-4 w-4" />}
            {generating ? 'Summarizing...' : 'Generate Summary'}
          </button>
        </div>

        {generating && (
          <div className="bg-white rounded-xl border border-[#E6E6E2] p-6 space-y-4">
            <p className="text-[13px] font-medium text-[#1D4ED8]">
              Reading document chunks and synthesizing structured study notes...
            </p>
            <LoadingSkeleton rows={6} />
          </div>
        )}

        {summary && !generating && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white rounded-xl border border-[#E6E6E2] p-5">
                <h3 className="text-[14.5px] font-semibold text-[#18181B] flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-[#71717A]" />
                  Short summary
                </h3>
                <p className="mt-3 text-[13.5px] text-[#3F3F46] leading-relaxed whitespace-pre-wrap">
                  {summary.short_summary}
                </p>
              </div>

              <div className="bg-white rounded-xl border border-[#E6E6E2] p-5">
                <h3 className="text-[14.5px] font-semibold text-[#18181B] flex items-center gap-2">
                  <ListChecks className="h-4 w-4 text-[#71717A]" />
                  Key points
                </h3>
                <ul className="mt-3 space-y-2">
                  {(summary.key_points || []).map((pt, i) => (
                    <li key={i} className="text-[13.5px] text-[#3F3F46] flex items-start gap-2.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#1D4ED8] mt-2 shrink-0" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-[#E6E6E2] p-5">
              <h3 className="text-[14.5px] font-semibold text-[#18181B]">Detailed summary</h3>
              <p className="mt-3 text-[13.5px] text-[#3F3F46] leading-relaxed whitespace-pre-wrap">
                {summary.detailed_summary}
              </p>
            </div>

            {summary.chapter_summaries?.length > 0 && (
              <div className="bg-white rounded-xl border border-[#E6E6E2] p-5">
                <h3 className="text-[14.5px] font-semibold text-[#18181B] mb-4">Chapter & section summaries</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {summary.chapter_summaries.map((ch, idx) => (
                    <div key={idx} className="p-4 rounded-lg bg-[#F7F7F5] border border-[#E6E6E2]">
                      <h4 className="text-[13.5px] font-semibold text-[#18181B]">{ch.chapter}</h4>
                      <p className="mt-1.5 text-[12.5px] text-[#52525B] leading-relaxed">{ch.summary}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {summary.definitions?.length > 0 && (
                <div className="bg-white rounded-xl border border-[#E6E6E2] p-5">
                  <h3 className="text-[14.5px] font-semibold text-[#18181B] flex items-center gap-2 mb-3">
                    <BookMarked className="h-4 w-4 text-[#71717A]" />
                    Key definitions
                  </h3>
                  <dl className="divide-y divide-[#E6E6E2]">
                    {summary.definitions.map((def, idx) => (
                      <div key={idx} className="py-2.5 first:pt-0 last:pb-0">
                        <dt className="text-[13.5px] font-semibold text-[#18181B]">{def.term}</dt>
                        <dd className="text-[12.5px] text-[#52525B] mt-0.5 leading-relaxed">{def.definition}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

              <div className="bg-white rounded-xl border border-[#E6E6E2] p-5">
                <h3 className="text-[14.5px] font-semibold text-[#18181B] mb-3">Revision notes</h3>
                <pre className="whitespace-pre-wrap font-sans text-[13px] text-[#3F3F46] leading-relaxed bg-[#F7F7F5] p-4 rounded-lg border border-[#E6E6E2]">
                  {summary.revision_notes}
                </pre>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
