import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, ChevronLeft, ChevronRight, List, Layers } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import QuizQuestionCard from '../components/QuizQuestionCard';
import ExamTimer from '../components/ExamTimer';
import { documentsApi, examsApi, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function PracticeExamPage() {
  const { user } = useAuth();
  const [docs, setDocs] = useState([]);
  const [examList, setExamList] = useState([]);
  const [form, setForm] = useState({
    material_id: '',
    subject: 'General',
    topic: '',
    difficulty: 'medium',
    num_questions: 10,
    duration_minutes: 20,
    question_types: ['multiple_choice', 'true_false'],
    ai_provider: user?.ai_provider || 'gemini',
  });
  const [generating, setGenerating] = useState(false);
  const [activeExam, setActiveExam] = useState(null);
  const [answers, setAnswers] = useState({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [viewMode, setViewMode] = useState('single');
  const [submitting, setSubmitting] = useState(false);
  const startedAtRef = useRef(null);
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([documentsApi.list(), examsApi.list()])
      .then(([d, e]) => {
        setDocs(d);
        setExamList(e);
      })
      .catch(() => {});
  }, []);

  const startExam = (exam) => {
    setActiveExam(exam);
    setAnswers({});
    setCurrentIdx(0);
    startedAtRef.current = Date.now();
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const exam = await examsApi.generate({
        ...form,
        material_id: form.material_id ? Number(form.material_id) : null,
        num_questions: Number(form.num_questions),
        duration_minutes: Number(form.duration_minutes),
      });
      setExamList((prev) => [exam, ...prev]);
      startExam(exam);
      toast.success('Practice exam started.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to generate practice exam.'));
    } finally {
      setGenerating(false);
    }
  };

  const handleOpenExisting = async (id) => {
    try {
      const exam = await examsApi.get(id);
      startExam(exam);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not load exam.'));
    }
  };

  const handleSubmitExam = useCallback(async () => {
    if (!activeExam || submitting) return;
    setSubmitting(true);
    const elapsedSeconds = startedAtRef.current
      ? Math.round((Date.now() - startedAtRef.current) / 1000)
      : null;

    try {
      const res = await examsApi.submit(activeExam.id, {
        answers: activeExam.questions.map((q) => ({
          question_id: q.id,
          answer: answers[q.id] || '',
        })),
        time_taken_seconds: elapsedSeconds,
      });
      toast.success(`Exam submitted. Score: ${res.score}%`);
      navigate(`/exams/results/${res.attempt_id}`, { state: { result: res } });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to submit exam.'));
      setSubmitting(false);
    }
  }, [activeExam, answers, navigate, submitting, toast]);

  if (activeExam) {
    const questions = activeExam.questions || [];
    const answeredCount = questions.filter((q) => (answers[q.id] || '').trim() !== '').length;

    return (
      <DashboardLayout title={activeExam.title}>
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-[#E6E6E2] p-3.5 flex flex-wrap items-center justify-between gap-3 sticky top-16 z-10">
            <div className="flex items-center gap-3">
              <ExamTimer
                durationMinutes={activeExam.duration_minutes || 20}
                onExpire={handleSubmitExam}
              />
              <span className="text-[13px] text-[#52525B] tabular-nums">
                Answered <strong className="text-[#18181B]">{answeredCount}</strong> / {questions.length}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setViewMode(viewMode === 'single' ? 'list' : 'single')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6E6E2] bg-[#F7F7F5] text-[12px] font-medium text-[#18181B] hover:bg-[#EFEFEB]"
              >
                {viewMode === 'single' ? <List className="h-3.5 w-3.5" /> : <Layers className="h-3.5 w-3.5" />}
                {viewMode === 'single' ? 'List view' : 'One-by-one'}
              </button>
              <button
                type="button"
                onClick={handleSubmitExam}
                disabled={submitting}
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-lg bg-[#15803D] text-white text-[12.5px] font-medium hover:bg-emerald-800 disabled:opacity-45"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Submit Exam
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#E6E6E2] p-3.5 flex flex-wrap gap-1.5">
            {questions.map((q, idx) => {
              const isAnswered = (answers[q.id] || '').trim() !== '';
              const isCurrent = viewMode === 'single' && currentIdx === idx;
              return (
                <button
                  key={q.id}
                  onClick={() => {
                    setViewMode('single');
                    setCurrentIdx(idx);
                  }}
                  className={`h-8 w-8 rounded-md text-[12px] font-medium tabular-nums transition-colors ${
                    isCurrent
                      ? 'bg-[#1D4ED8] text-white'
                      : isAnswered
                      ? 'bg-emerald-50 text-[#15803D] border border-emerald-200'
                      : 'bg-[#F7F7F5] text-[#52525B] border border-[#E6E6E2] hover:bg-[#EFEFEB]'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {viewMode === 'single' ? (
            <div className="space-y-4">
              {questions[currentIdx] && (
                <QuizQuestionCard
                  question={questions[currentIdx]}
                  index={currentIdx}
                  value={answers[questions[currentIdx].id] || ''}
                  onChange={(val) =>
                    setAnswers((prev) => ({ ...prev, [questions[currentIdx].id]: val }))
                  }
                />
              )}
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E6E6E2] bg-white text-[13px] font-medium text-[#18181B] disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" /> Previous
                </button>
                <button
                  type="button"
                  disabled={currentIdx >= questions.length - 1}
                  onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E6E6E2] bg-white text-[13px] font-medium text-[#18181B] disabled:opacity-40"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {questions.map((q, idx) => (
                <QuizQuestionCard
                  key={q.id}
                  question={q}
                  index={idx}
                  value={answers[q.id] || ''}
                  onChange={(val) => setAnswers((prev) => ({ ...prev, [q.id]: val }))}
                />
              ))}
            </div>
          )}
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Practice Exams">
      <div className="space-y-6">
        <form onSubmit={handleGenerate} className="bg-white rounded-xl border border-[#E6E6E2] p-5 space-y-4">
          <div>
            <h2 className="text-[15px] font-semibold text-[#18181B]">Create timed practice exam</h2>
            <p className="text-[12px] text-[#71717A] mt-0.5">
              Simulate exam conditions with a countdown timer and full answer review
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            <div>
              <label className="block text-[12px] font-medium text-[#52525B] mb-1">Document (optional)</label>
              <select
                value={form.material_id}
                onChange={(e) => setForm({ ...form, material_id: e.target.value })}
                className="w-full rounded-lg border border-[#E6E6E2] px-3 py-1.5 text-[13.5px] bg-white"
              >
                <option value="">General topic</option>
                {docs.map((d) => (
                  <option key={d.id} value={d.id}>{d.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#52525B] mb-1">Subject</label>
              <input
                type="text"
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="w-full rounded-lg border border-[#E6E6E2] px-3 py-1.5 text-[13.5px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#52525B] mb-1">Difficulty</label>
              <select
                value={form.difficulty}
                onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                className="w-full rounded-lg border border-[#E6E6E2] px-3 py-1.5 text-[13.5px] bg-white"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#52525B] mb-1">Questions</label>
              <input
                type="number"
                min={3}
                max={50}
                value={form.num_questions}
                onChange={(e) => setForm({ ...form, num_questions: e.target.value })}
                className="w-full rounded-lg border border-[#E6E6E2] px-3 py-1.5 text-[13.5px] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#52525B] mb-1">Duration (mins)</label>
              <input
                type="number"
                min={5}
                max={180}
                value={form.duration_minutes}
                onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
                className="w-full rounded-lg border border-[#E6E6E2] px-3 py-1.5 text-[13.5px] tabular-nums"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <label className="text-[12px] font-medium text-[#52525B]">AI model:</label>
              <select
                value={form.ai_provider}
                onChange={(e) => setForm({ ...form, ai_provider: e.target.value })}
                className="rounded-lg border border-[#E6E6E2] px-2.5 py-1 text-[12.5px] bg-white"
              >
                <option value="gemini">Gemini</option>
                <option value="ollama">Ollama (qwen3)</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={generating}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-[13px] font-medium hover:bg-[#1E40AF] disabled:opacity-45 transition-colors"
            >
              {generating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {generating ? 'Generating...' : 'Start Practice Exam'}
            </button>
          </div>
        </form>

        {examList.length > 0 && (
          <div className="bg-white rounded-xl border border-[#E6E6E2] p-5">
            <h3 className="text-[14.5px] font-semibold text-[#18181B] mb-4">Previous practice exams</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {examList.map((ex) => (
                <div key={ex.id} className="p-4 rounded-lg border border-[#E6E6E2] flex flex-col justify-between gap-3">
                  <div>
                    <p className="font-medium text-[13.5px] text-[#18181B]">{ex.title}</p>
                    <p className="text-[12px] text-[#71717A] mt-1 tabular-nums">
                      {ex.subject} · {ex.question_count} questions · {ex.duration_minutes}m
                    </p>
                  </div>
                  <button
                    onClick={() => handleOpenExisting(ex.id)}
                    className="w-full py-1.5 rounded-lg bg-[#F7F7F5] border border-[#E6E6E2] text-[#18181B] text-[12.5px] font-medium hover:bg-[#EFEFEB]"
                  >
                    Retake Exam
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
