import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  BookOpen,
  MessageSquare,
  AlignLeft,
  ClipboardCheck,
  Code2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const DEMO_TABS = [
  { id: 'tutor', label: 'AI Tutor' },
  { id: 'summarizer', label: 'PDF Summarizer' },
  { id: 'exam', label: 'Practice Exam' },
];

function StageshowPreview() {
  const [activeTab, setActiveTab] = useState('tutor');

  return (
    <div className="mt-12 sm:mt-16 rounded-2xl border border-line bg-surface shadow-[0_20px_50px_-20px_rgba(24,24,27,0.14)] overflow-hidden">
      {/* Window Chrome */}
      <div className="min-h-[44px] px-3 sm:px-4 py-2 bg-canvas border-b border-line flex items-center justify-between gap-2">
        <div className="hidden sm:flex items-center gap-1.5 shrink-0">
          <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
          <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
          <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
        </div>
        <div className="flex items-center gap-1 bg-well p-0.5 rounded-lg mx-auto sm:mx-0 overflow-x-auto max-w-full">
          {DEMO_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-2.5 sm:px-3 py-1 rounded-md text-[11.5px] font-medium whitespace-nowrap transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-surface text-ink-strong shadow-[0_1px_2px_rgba(24,24,27,0.08)]'
                  : 'text-ink-muted hover:text-ink-strong'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="hidden sm:block w-12 shrink-0" />
      </div>

      {/* App Body */}
      <div className="grid grid-cols-1 md:grid-cols-12 min-h-[330px]">
        {/* Quiet Sidebar */}
        <div className="hidden md:flex md:col-span-3 bg-canvas border-r border-line p-4 flex-col justify-between">
          <div className="space-y-2">
            <div className="text-[10.5px] font-semibold uppercase tracking-wider text-ink-subtle px-2">
              Workspace
            </div>
            <div className="space-y-1 pt-1">
              {[
                { id: 'tutor', label: 'Operating Systems' },
                { id: 'summarizer', label: 'Linear Algebra Ch. 4' },
                { id: 'exam', label: 'Midterm Prep' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[12.5px] font-medium transition-colors cursor-pointer ${
                    activeTab === item.id
                      ? 'bg-surface text-ink-strong border border-line shadow-[0_1px_2px_rgba(24,24,27,0.04)]'
                      : 'text-ink-secondary hover:text-ink-strong border border-transparent'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="pt-4 px-2 space-y-2.5" aria-hidden="true">
              <div className="h-2.5 w-3/4 rounded bg-line" />
              <div className="h-2.5 w-1/2 rounded bg-line" />
              <div className="h-2.5 w-2/3 rounded bg-line" />
            </div>
          </div>
          <div className="px-2" aria-hidden="true">
            <div className="h-2.5 w-2/3 rounded bg-line" />
          </div>
        </div>

        {/* Main Focal Stage */}
        <div className="md:col-span-9 p-5 sm:p-8 flex flex-col justify-between bg-surface">
          {activeTab === 'tutor' && (
            <div className="space-y-5 max-w-xl">
              <div className="flex justify-end">
                <div className="bg-ink-strong text-white text-[13px] px-4 py-2.5 rounded-2xl rounded-br-sm">
                  Why does a deadlock require circular wait?
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Tutor · OS_Lecture_06.pdf
                </div>
                <div className="border border-line bg-surface-subtle rounded-2xl rounded-tl-sm p-4 text-[13.5px] text-ink leading-relaxed">
                  A deadlock occurs only when processes form a closed dependency cycle. If Process A holds Resource 1 and waits for Resource 2, while Process B holds Resource 2 and waits for Resource 1, neither can proceed.
                </div>
              </div>
            </div>
          )}

          {activeTab === 'summarizer' && (
            <div className="space-y-4 max-w-xl">
              <div className="flex items-center justify-between border-b border-line pb-3 gap-3">
                <div className="min-w-0">
                  <div className="text-[14.5px] font-semibold text-ink-strong truncate">
                    Eigenvalues &amp; Diagonalization
                  </div>
                  <div className="text-[12px] text-ink-muted">18 pages · Chunked summary</div>
                </div>
                <span className="text-[11px] font-medium text-success bg-success-soft border border-success-border px-2 py-0.5 rounded-md shrink-0">
                  Ready
                </span>
              </div>
              <div className="space-y-2.5 text-[13.5px] text-ink">
                <div className="flex items-start gap-2.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent mt-2 shrink-0" />
                  <span>An eigenvector of matrix A scales by scalar λ under transformation: Av = λv.</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent mt-2 shrink-0" />
                  <span>A is diagonalizable iff it has n linearly independent eigenvectors.</span>
                </div>
              </div>
              <div className="pt-2 space-y-2" aria-hidden="true">
                <div className="h-2.5 w-4/5 rounded bg-well" />
                <div className="h-2.5 w-3/5 rounded bg-well" />
              </div>
            </div>
          )}

          {activeTab === 'exam' && (
            <div className="space-y-4 max-w-xl">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-accent">Question 4 of 10</span>
                <span className="font-mono text-[12px] font-semibold tabular-nums px-2.5 py-1 rounded-lg bg-canvas border border-line">
                  14:32
                </span>
              </div>
              <div className="text-[14.5px] font-medium text-ink-strong leading-relaxed">
                Which scheduling algorithm minimizes average waiting time for a known set of burst times?
              </div>
              <div className="space-y-2">
                <div className="px-3.5 py-2.5 rounded-xl border border-line text-[13px] text-ink-secondary">
                  First-Come, First-Served (FCFS)
                </div>
                <div className="px-3.5 py-2.5 rounded-xl border border-accent bg-accent-soft text-[13px] font-medium text-ink-strong flex items-center justify-between">
                  <span>Shortest Job First (SJF)</span>
                  <Check className="h-4 w-4 text-accent" />
                </div>
              </div>
            </div>
          )}

          <div className="pt-5 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-ink-muted border-t border-line mt-6">
            <span>Grounded in your uploaded PDFs</span>
            <span className="tabular-nums">PostgreSQL · Gemini · Ollama</span>
          </div>
        </div>
      </div>
    </div>
  );
}

const FEATURES = [
  {
    icon: MessageSquare,
    title: 'Document-grounded tutor',
    description:
      'Attach any uploaded PDF to your chat session for step-by-step explanations rooted in your syllabus.',
  },
  {
    icon: AlignLeft,
    title: 'Chunked PDF synthesis',
    description:
      'Long textbooks and slide decks are split and combined into summaries, key terms, and revision notes.',
  },
  {
    icon: ClipboardCheck,
    title: 'Timed exams & analytics',
    description:
      'Automatic objective grading, AI-evaluated short answers, and study plans built from your actual scores.',
  },
  {
    icon: Code2,
    title: 'Built-in coding playground',
    description:
      'Practice HTML, CSS, JavaScript, and Python with live browser previews and an AI coding assistant.',
  },
];

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-canvas text-ink-strong">
      <header className="sticky top-0 z-20 bg-canvas/90 backdrop-blur-md border-b border-line/70">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="h-7 w-7 rounded-lg bg-ink-strong text-white flex items-center justify-center shadow-[0_1px_2px_rgba(24,24,27,0.2)]">
              <BookOpen className="h-3.5 w-3.5" strokeWidth={2.2} />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[15.5px] font-semibold tracking-tight text-ink-strong">
                StudyMate
              </span>
              <span className="text-[10px] font-semibold text-accent bg-accent-soft px-1.5 py-0.5 rounded uppercase tracking-wider leading-none">
                AI
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-accent text-white text-[13px] font-medium hover:bg-accent-hover transition-colors shadow-[0_1px_2px_rgba(37,78,219,0.2)]"
              >
                Open Workspace
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="h-9 px-3.5 inline-flex items-center rounded-lg text-[13px] font-medium text-ink-secondary hover:text-ink-strong hover:bg-black/[0.04] transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-accent text-white text-[13px] font-medium hover:bg-accent-hover transition-colors shadow-[0_1px_2px_rgba(37,78,219,0.2)]"
                >
                  Get started
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-12 sm:pt-16 pb-20 sm:pb-24">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-soft border border-accent-border/70 text-[12px] font-medium text-accent">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            Personal academic workspace
          </div>
          <h1 className="mt-5 text-3xl sm:text-5xl font-semibold tracking-tight text-ink-strong leading-[1.1]">
            Read, practice, and master your coursework in one place.
          </h1>
          <p className="mt-4 text-[15.5px] sm:text-[16px] text-ink-secondary leading-relaxed">
            Upload lecture PDFs, generate structured revision notes, ask a document-grounded tutor,
            and run timed practice exams with real progress tracking.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              to={user ? '/dashboard' : '/register'}
              className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-accent text-white text-[14px] font-medium hover:bg-accent-hover transition-colors shadow-[0_2px_8px_-2px_rgba(37,78,219,0.4)]"
            >
              {user ? 'Go to Dashboard' : 'Create student account'}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center h-11 px-5 rounded-xl bg-surface border border-line text-ink-strong text-[14px] font-medium hover:bg-well hover:border-line-strong transition-colors"
            >
              Sign in
            </Link>
          </div>
        </div>

        <StageshowPreview />

        <section className="mt-16 sm:mt-20 pt-12 border-t border-line grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <div key={title} className="sm-card p-5 space-y-3">
              <div className="h-9 w-9 rounded-lg bg-accent-soft border border-accent-border/70 flex items-center justify-center text-accent">
                <Icon className="h-4 w-4" strokeWidth={1.85} />
              </div>
              <h2 className="text-[14.5px] font-semibold text-ink-strong">{title}</h2>
              <p className="text-[13px] text-ink-secondary leading-relaxed">{description}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
