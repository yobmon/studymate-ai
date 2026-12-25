import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, Loader2, FileText } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import DocumentCard from '../components/DocumentCard';
import Modal from '../components/Modal';
import { CardSkeleton } from '../components/LoadingSkeleton';
import { documentsApi, getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function StudyMaterialsPage() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('General');
  const [selectedDoc, setSelectedDoc] = useState(null);
  const toast = useToast();
  const navigate = useNavigate();

  const fetchDocs = async () => {
    try {
      const data = await documentsApi.list();
      setDocs(data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not load study materials.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocs();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.error('Please select a PDF file first.');
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (title.trim()) formData.append('title', title.trim());
      formData.append('subject', subject.trim() || 'General');

      await documentsApi.upload(formData);
      toast.success('PDF uploaded and text extracted.');
      setFile(null);
      setTitle('');
      await fetchDocs();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Upload failed.'));
    } finally {
      setUploading(false);
    }
  };

  const handleView = async (doc) => {
    try {
      const detail = await documentsApi.get(doc.id);
      setSelectedDoc(detail);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load document details.'));
    }
  };

  const handleDelete = async (doc) => {
    try {
      await documentsApi.remove(doc.id);
      setDocs((prev) => prev.filter((d) => d.id !== doc.id));
      toast.success('Document deleted.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete document.'));
    }
  };

  return (
    <DashboardLayout title="Study Materials">
      <div className="space-y-6">
        <form
          onSubmit={handleUpload}
          className="bg-white rounded-xl border border-[#E6E6E2] p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[15px] font-semibold text-[#18181B]">Upload PDF document</h2>
              <p className="text-[12px] text-[#71717A] mt-0.5">
                Max 20 MB · Text is extracted automatically for summarization and quizzes
              </p>
            </div>
            <Upload className="h-4 w-4 text-[#A1A1AA]" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-[12px] font-medium text-[#52525B] mb-1">PDF file</label>
              <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full text-[12.5px] text-[#52525B] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-[#E6E6E2] file:text-[12px] file:font-medium file:bg-[#F7F7F5] file:text-[#18181B] hover:file:bg-[#EFEFEB]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#52525B] mb-1">Title (optional)</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Chapter 4: Thermodynamics"
                className="w-full rounded-lg border border-[#E6E6E2] px-3 py-1.5 text-[13.5px] focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#52525B] mb-1">Subject</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Physics"
                className="w-full rounded-lg border border-[#E6E6E2] px-3 py-1.5 text-[13.5px] focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={uploading || !file}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-[13px] font-medium hover:bg-[#1E40AF] disabled:opacity-45 transition-colors"
            >
              {uploading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {uploading ? 'Uploading...' : 'Upload PDF'}
            </button>
          </div>
        </form>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : docs.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#E6E6E2] p-12 text-center">
            <FileText className="h-8 w-8 text-[#A1A1AA] mx-auto" strokeWidth={1.5} />
            <h3 className="mt-3 text-[15px] font-semibold text-[#18181B]">No documents uploaded</h3>
            <p className="mt-1 text-[13px] text-[#71717A]">
              Upload a PDF above to extract text, generate summaries, or create quizzes.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {docs.map((doc) => (
              <DocumentCard
                key={doc.id}
                doc={doc}
                onView={handleView}
                onSummarize={(d) => navigate(`/summarizer?doc=${d.id}`)}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>

      <Modal
        open={!!selectedDoc}
        onClose={() => setSelectedDoc(null)}
        title={selectedDoc?.title || 'Document Details'}
        maxWidth="max-w-2xl"
      >
        {selectedDoc && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 text-[12px] text-[#52525B]">
              <span className="px-2 py-0.5 rounded bg-[#F1F1EE] font-medium">
                {selectedDoc.subject}
              </span>
              <span className="px-2 py-0.5 rounded bg-[#F1F1EE] tabular-nums">
                {selectedDoc.page_count} pages
              </span>
              <span className="px-2 py-0.5 rounded bg-[#F1F1EE]">
                {selectedDoc.original_filename}
              </span>
            </div>
            <div>
              <h4 className="text-[11.5px] font-semibold uppercase tracking-wider text-[#71717A] mb-2">
                Extracted Text
              </h4>
              <pre className="whitespace-pre-wrap text-[12.5px] text-[#3F3F46] bg-[#F7F7F5] border border-[#E6E6E2] rounded-lg p-3.5 max-h-80 overflow-y-auto font-sans leading-relaxed">
                {selectedDoc.extracted_text}
              </pre>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  const id = selectedDoc.id;
                  setSelectedDoc(null);
                  navigate(`/summarizer?doc=${id}`);
                }}
                className="px-3.5 py-2 rounded-lg bg-[#1D4ED8] text-white text-[13px] font-medium hover:bg-[#1E40AF]"
              >
                Open in Summarizer
              </button>
              <button
                onClick={() => {
                  const id = selectedDoc.id;
                  setSelectedDoc(null);
                  navigate(`/quiz-generator?doc=${id}`);
                }}
                className="px-3.5 py-2 rounded-lg bg-[#F7F7F5] border border-[#E6E6E2] text-[#18181B] text-[13px] font-medium hover:bg-[#EFEFEB]"
              >
                Generate Quiz
              </button>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
