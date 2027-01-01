import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, FileText, Search, X, AlertTriangle } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import DocumentCard from '../components/DocumentCard';
import Modal from '../components/Modal';
import { CardSkeleton } from '../components/LoadingSkeleton';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import { documentsApi, getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function StudyMaterialsPage() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('General');
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [docToDelete, setDocToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const fileInputRef = useRef(null);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const subjects = useMemo(() => {
    const unique = Array.from(new Set(docs.map((d) => d.subject).filter(Boolean)));
    return ['All', ...unique.sort()];
  }, [docs]);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return docs.filter((doc) => {
      const matchesSubject = subjectFilter === 'All' || doc.subject === subjectFilter;
      const matchesQuery =
        !q ||
        doc.title?.toLowerCase().includes(q) ||
        doc.subject?.toLowerCase().includes(q) ||
        doc.original_filename?.toLowerCase().includes(q);
      return matchesSubject && matchesQuery;
    });
  }, [docs, search, subjectFilter]);

  const handlePickedFile = (picked) => {
    if (!picked) return;
    const isPdf =
      picked.type === 'application/pdf' || picked.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      toast.error('Please select a PDF file.');
      return;
    }
    setFile(picked);
  };

  const resetFileInput = () => {
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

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
      resetFileInput();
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

  const handleConfirmDelete = async () => {
    if (!docToDelete) return;
    setDeleting(true);
    try {
      await documentsApi.remove(docToDelete.id);
      setDocs((prev) => prev.filter((d) => d.id !== docToDelete.id));
      toast.success('Document deleted.');
      setDocToDelete(null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete document.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout
      title="Study Materials"
      subtitle={`${docs.length} ${docs.length === 1 ? 'document' : 'documents'}`}
    >
      <div className="space-y-6">
        {/* Upload Card */}
        <form onSubmit={handleUpload} className="sm-card p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[15.5px] font-semibold text-ink-strong">Upload PDF document</h2>
              <p className="text-[12.5px] text-ink-muted mt-0.5">
                Max 20 MB · Text is extracted automatically for summarization, tutoring, and quizzes
              </p>
            </div>
            <div className="h-9 w-9 rounded-lg bg-accent-soft border border-accent-border/70 flex items-center justify-center text-accent shrink-0">
              <Upload className="h-4 w-4" />
            </div>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              handlePickedFile(e.dataTransfer.files?.[0]);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`rounded-xl border-2 border-dashed p-5 text-center cursor-pointer transition-colors ${
              dragging
                ? 'border-accent bg-accent-soft/60'
                : file
                ? 'border-success-border bg-success-soft/50'
                : 'border-line-strong bg-surface-subtle hover:border-accent/60 hover:bg-canvas'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              onChange={(e) => handlePickedFile(e.target.files?.[0])}
              className="hidden"
            />
            {file ? (
              <div className="flex items-center justify-center gap-3 flex-wrap">
                <div className="flex items-center gap-2 text-[13px] font-medium text-ink-strong">
                  <FileText className="h-4 w-4 text-success shrink-0" />
                  <span className="truncate max-w-[260px]">{file.name}</span>
                  <span className="text-[11.5px] text-ink-muted tabular-nums">
                    ({Math.max(1, Math.round(file.size / 1024))} KB)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    resetFileInput();
                  }}
                  className="inline-flex items-center gap-1 text-[11.5px] font-medium text-ink-muted hover:text-danger px-2 py-0.5 rounded-md hover:bg-white cursor-pointer"
                >
                  <X className="h-3 w-3" />
                  Remove
                </button>
              </div>
            ) : (
              <div className="space-y-1">
                <p className="text-[13px] font-medium text-ink-strong">
                  Drop your PDF here, or <span className="text-accent underline">browse files</span>
                </p>
                <p className="text-[12px] text-ink-muted">Only PDF documents are supported</p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 items-end">
            <div>
              <label htmlFor="material-title" className="sm-label">
                Title (optional)
              </label>
              <input
                id="material-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Chapter 4: Thermodynamics"
                className="sm-input"
              />
            </div>
            <div>
              <label htmlFor="material-subject" className="sm-label">
                Subject
              </label>
              <input
                id="material-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Physics"
                className="sm-input"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-1 flex lg:justify-end">
              <Button
                type="submit"
                loading={uploading}
                disabled={!file}
                className="w-full lg:w-auto"
              >
                <Upload className="h-3.5 w-3.5" />
                {uploading ? 'Uploading...' : 'Upload PDF'}
              </Button>
            </div>
          </div>
        </form>

        {/* Search & Filter Toolbar */}
        {docs.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="h-4 w-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search documents..."
                className="sm-input pl-9"
              />
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              {subjects.map((subj) => {
                const active = subjectFilter === subj;
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => setSubjectFilter(subj)}
                    className={`h-8 px-3 rounded-lg text-[12px] font-medium whitespace-nowrap border transition-colors cursor-pointer ${
                      active
                        ? 'bg-accent text-white border-accent'
                        : 'bg-surface text-ink-secondary border-line hover:bg-well hover:text-ink-strong'
                    }`}
                  >
                    {subj}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Documents Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : docs.length === 0 ? (
          <div className="sm-card">
            <EmptyState
              icon={FileText}
              title="No documents uploaded"
              description="Upload a PDF above to extract text, generate summaries, or create quizzes."
            />
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="sm-card">
            <EmptyState
              compact
              icon={Search}
              title="No matching documents"
              description="Try clearing your search query or switching the subject filter."
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearch('');
                    setSubjectFilter('All');
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredDocs.map((doc) => (
              <DocumentCard
                key={doc.id}
                doc={doc}
                onView={handleView}
                onSummarize={(d) => navigate(`/summarizer?doc=${d.id}`)}
                onDelete={(d) => setDocToDelete(d)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Document Details Modal */}
      <Modal
        open={!!selectedDoc}
        onClose={() => setSelectedDoc(null)}
        title={selectedDoc?.title || 'Document Details'}
        subtitle={selectedDoc?.original_filename}
        maxWidth="max-w-2xl"
      >
        {selectedDoc && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge tone="neutral">{selectedDoc.subject}</Badge>
              <Badge tone="outline" className="tabular-nums">
                {selectedDoc.page_count} {selectedDoc.page_count === 1 ? 'page' : 'pages'}
              </Badge>
              {selectedDoc.has_summary && <Badge tone="success">Summarized</Badge>}
            </div>

            <div>
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-2">
                Extracted Text
              </h4>
              <pre className="whitespace-pre-wrap text-[12.5px] text-ink bg-canvas border border-line rounded-xl p-4 max-h-80 overflow-y-auto sm-scroll font-sans leading-relaxed">
                {selectedDoc.extracted_text}
              </pre>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-line">
              <Button
                variant="secondary"
                onClick={() => {
                  const id = selectedDoc.id;
                  setSelectedDoc(null);
                  navigate(`/quiz-generator?doc=${id}`);
                }}
              >
                Generate Quiz
              </Button>
              <Button
                onClick={() => {
                  const id = selectedDoc.id;
                  setSelectedDoc(null);
                  navigate(`/summarizer?doc=${id}`);
                }}
              >
                Open in Summarizer
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={!!docToDelete}
        onClose={() => !deleting && setDocToDelete(null)}
        title="Delete document?"
        maxWidth="max-w-md"
      >
        {docToDelete && (
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-lg bg-danger-soft border border-danger-border flex items-center justify-center text-danger shrink-0">
                <AlertTriangle className="h-4.5 w-4.5" />
              </div>
              <p className="text-[13.5px] text-ink leading-relaxed">
                Are you sure you want to delete{' '}
                <strong className="text-ink-strong">{docToDelete.title}</strong>? This removes the
                extracted text and saved summary from your workspace.
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-line">
              <Button
                variant="secondary"
                disabled={deleting}
                onClick={() => setDocToDelete(null)}
              >
                Cancel
              </Button>
              <Button variant="danger" loading={deleting} onClick={handleConfirmDelete}>
                Delete Document
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
