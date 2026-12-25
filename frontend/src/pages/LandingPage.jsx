import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const DEMO_TABS = [
  { id: 'tutor', label: 'AI Tutor' },
  { id: 'summarizer', label: 'PDF Summarizer' },
  { id: 'exam', label: 'Practice Exam' },
];

function StageshowPreview() {
  const [activeTab, setActiveTab] = useState('tutor');

  return (
    <div className="mt-14 rounded-xl border border-[#E6E6E2] bg-white shadow-[0_12px_40px_-12px_rgba(24,24,27,0.08)] overflow-hidden">
      {/* Window Chrome (38px) */}
      <div className="h-[38px] px-4 bg-[#F7F7F5] border-b border-[#E6E6E2] flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#D4D4CE]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#D4D4CE]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#D4D4CE]" />
        </div>
        <div className="flex items-center gap-1 bg-[#EFEFEB] p-0.5 rounded-md">
          {DEMO_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-2.5 py-1 rounded-[5px] text-[11.5px] font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-white text-[#18181B] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                  : 'text-[#71717A] hover:text-[#18181B]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="w-12" />
      </div>

      {/* App Body */}
      <div className="grid grid-cols-1 md:grid-cols-12 min-h-[320px]">
        {/* Quiet Sidebar */}
        <div className="hidden md:flex md:col-span-3 bg-[#F7F7F5] border-r border-[#E6E6E2] p-4 flex-col justify-between">
          <div className="space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A] px-2">
              Workspace
            </div>
            <div className="space-y-1.5 pt-1">
              <div className={`px-2.5 py-1.5 rounded-md text-[12.5px] font-medium ${activeTab === 'tutor' ? 'bg-white text-[#18181B] border border-[#E6E6E2]' : 'text-[#52525B]'}`}>
                Operating Systems
              </div>
              <div className={`px-2.5 py-1.5 rounded-md text-[12.5px] font-medium ${activeTab === 'summarizer' ? 'bg-white text-[#18181B] border border-[#E6E6E2]' : 'text-[#52525B]'}`}>
                Linear Algebra Ch. 4
              </div>
              <div className={`px-2.5 py-1.5 rounded-md text-[12.5px] font-medium ${activeTab === 'exam' ? 'bg-white text-[#18181B] border border-[#E6E6E2]' : 'text-[#52525B]'}`}>
                Midterm Prep
              </div>
            </div>
            {/* Quiet filler bars */}
            <div className="pt-4 px-2 space-y-2.5">
              <div className="h-2.5 w-3/4 rounded bg-[#E6E6E2]" />
              <div className="h-2.5 w-1/2 rounded bg-[#E6E6E2]" />
              <div className="h-2.5 w-2/3 rounded bg-[#E6E6E2]" />
            </div>
          </div>
          <div className="px-2">
            <div className="h-2.5 w-2/3 rounded bg-[#E6E6E2]" />
          </div>
        </div>

        {/* Main Focal Stage */}
        <div className="md:col-span-9 p-6 sm:p-8 flex flex-col justify-between bg-white">
          {activeTab === 'tutor' && (
            <div className="space-y-5 max-w-xl">
              <div className="flex justify-end">
                <div className="bg-[#18181B] text-white text-[13px] px-3.5 py-2 rounded-xl rounded-br-xs">
                  Why does a deadlock require circular wait?
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-[11px] font-medium uppercase tracking-wider text-[#71717A]">
                  StudyMate Tutor · Document: OS_Lecture_06.pdf
                </div>
                <div className="border border-[#E6E6E2] rounded-xl p-4 text-[13.5px] text-[#3F3F46] leading-relaxed">
                  A deadlock occurs only when processes form a closed dependency cycle. If Process A holds Resource 1 and waits for Resource 2, while Process B holds Resource 2 and waits for Resource 1, neither can proceed.
                </div>
              </div>
            </div>
          )}

          {activeTab === 'summarizer' && (
            <div className="space-y-4 max-w-xl">
              <div className="flex items-center justify-between border-b border-[#E6E6E2] pb-3">
                <div>
                  <div className="text-[14px] font-semibold text-[#18181B]">Eigenvalues & Diagonalization</div>
                  <div className="text-[12px] text-[#71717A]">18 pages · Chunked summary</div>
                </div>
                <span className="text-[11.5px] font-medium text-[#15803D] bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-md">
                  Ready
                </span>
              </div>
              <div className="space-y-2.5 text-[13px] text-[#3F3F46]">
                <div className="flex items-start gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#1D4ED8] mt-1.5 shrink-0" />
                  <span>An eigenvector of matrix A scales by scalar λ under transformation: Av = λv.</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#1D4ED8] mt-1.5 shrink-0" />
                  <span>A is diagonalizable iff it has n linearly independent eigenvectors.</span>
                </div>
              </div>
              <div className="pt-2 space-y-2">
                <div className="h-2.5 w-4/5 rounded bg-[#F1F1EE]" />
                <div className="h-2.5 w-3/5 rounded bg-[#F1F1EE]" />
              </div>
            </div>
          )}

          {activeTab === 'exam' && (
            <div className="space-y-4 max-w-xl">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[#1D4ED8]">Question 4 of 10</span>
                <span className="font-mono text-[12px] font-semibold tabular-nums px-2.5 py-1 rounded-md bg-[#F7F7F5] border border-[#E6E6E2]">
                  14:32
                </span>
              </div>
              <div className="text-[14.5px] font-medium text-[#18181B]">
                Which scheduling algorithm minimizes average waiting time for a known set of burst times?
              </div>
              <div className="space-y-2">
                <div className="px-3.5 py-2 rounded-lg border border-[#E6E6E2] text-[13px] text-[#52525B]">
                  First-Come, First-Served (FCFS)
                </div>
                <div className="px-3.5 py-2 rounded-lg border border-[#1D4ED8] bg-[#EFF6FF] text-[13px] font-medium text-[#18181B] flex items-center justify-between">
                  <span>Shortest Job First (SJF)</span>
                  <Check className="h-3.5 w-3.5 text-[#1D4ED8]" />
                </div>
              </div>
            </div>
          )}

          <div className="pt-6 flex items-center justify-between text-[11.5px] text-[#71717A] border-t border-[#E6E6E2] mt-6">
            <span>Grounded in your uploaded PDFs</span>
            <span className="tabular-nums">PostgreSQL + Gemini</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#18181B]">
      <header className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-baseline gap-1.5">
          <span className="text-[16px] font-semibold tracking-tight text-[#18181B]">StudyMate</span>
          <span className="text-[11px] font-medium text-[#71717A] uppercase tracking-wider">AI</span>
        </Link>
        <div className="flex items-center gap-2">
          {user ? (
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-[13.5px] font-medium hover:bg-[#1E40AF] transition-colors"
            >
              Open Workspace
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="px-3.5 py-2 rounded-lg text-[13.5px] font-medium text-[#52525B] hover:text-[#18181B] transition-colors"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-[13.5px] font-medium hover:bg-[#1E40AF] transition-colors"
              >
                Get started
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          )}
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-12 pb-24">
        <div className="max-w-2xl">
          <p className="text-[12.5px] font-medium text-[#1D4ED8]">
            Personal academic workspace
          </p>
          <h1 className="mt-3 text-3xl sm:text-5xl font-semibold tracking-tight text-[#18181B] leading-[1.12]">
            Read, practice, and master your coursework in one place.
          </h1>
          <p className="mt-4 text-[15.5px] text-[#52525B] leading-relaxed">
            Upload lecture PDFs, generate structured revision notes, ask a document-grounded tutor,
            and run timed practice exams with real progress tracking.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              to={user ? '/dashboard' : '/register'}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D4ED8] text-white text-[14px] font-medium hover:bg-[#1E40AF] transition-colors"
            >
              {user ? 'Go to Dashboard' : 'Create student account'}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center px-5 py-2.5 rounded-lg bg-white border border-[#E6E6E2] text-[#18181B] text-[14px] font-medium hover:bg-[#F1F1EE] transition-colors"
            >
              Sign in
            </Link>
          </div>
        </div>

        <StageshowPreview />

        <section className="mt-16 pt-12 border-t border-[#E6E6E2] grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <h2 className="text-[14.5px] font-semibold text-[#18181B]">Document-grounded tutor</h2>
            <p className="mt-1.5 text-[13.5px] text-[#52525B] leading-relaxed">
              Attach any uploaded PDF to your chat session for step-by-step explanations rooted in your syllabus.
            </p>
          </div>
          <div>
            <h2 className="text-[14.5px] font-semibold text-[#18181B]">Chunked PDF synthesis</h2>
            <p className="mt-1.5 text-[13.5px] text-[#52525B] leading-relaxed">
              Long textbooks and slide decks are split and combined into summaries, key terms, and revision notes.
            </p>
          </div>
          <div>
            <h2 className="text-[14.5px] font-semibold text-[#18181B]">Timed exams & analytics</h2>
            <p className="mt-1.5 text-[13.5px] text-[#52525B] leading-relaxed">
              Automatic objective grading, AI-evaluated short answers, and study plans built from your actual scores.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
