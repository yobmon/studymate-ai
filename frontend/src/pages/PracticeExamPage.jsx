import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, List, Layers, Clock, RotateCcw } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import QuizQuestionCard from '../components/QuizQuestionCard';
import ExamTimer from '../components/ExamTimer';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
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
  const [providerTouched, setProviderTouched] = useState(false);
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
    if (!providerTouched && user?.ai_provider) {
      setForm((prev) => ({ ...prev, ai_provider: user.ai_provider }));
    }
  }, [user?.ai_provider, providerTouched]);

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
      <DashboardLayout title={activeExam.title} subtitle="Timed exam in progress">
        <div className="space-y-4">
          <div className="sm-card p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3 sticky top-14 z-10">
            <div className="flex items-center gap-3">
              <ExamTimer
                durationMinutes={activeExam.duration_minutes || 20}
                onExpire={handleSubmitExam}
              />
              <span className="text-[13px] text-ink-secondary tabular-nums">
                Answered <strong className="text-ink-strong">{answeredCount}</strong> /{' '}
                {questions.length}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="subtle"
                size="sm"
                onClick={() => setViewMode(viewMode === 'single' ? 'list' : 'single')}
              >
                {viewMode === 'single' ? (
                  <List className="h-3.5 w-3.5" />
                ) : (
                  <Layers className="h-3.5 w-3.5" />
                )}
                {viewMode === 'single' ? 'List view' : 'One-by-one'}
              </Button>
              <Button variant="success" size="sm" loading={submitting} onClick={handleSubmitExam}>
                Submit Exam
              </Button>
            </div>
          </div>

          <div className="sm-card p-3.5 flex flex-wrap gap-1.5">
            {questions.map((q, idx) => {
              const isAnswered = (answers[q.id] || '').trim() !== '';
              const isCurrent = viewMode === 'single' && currentIdx === idx;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setViewMode('single');
                    setCurrentIdx(idx);
                  }}
                  className={`h-8 w-8 rounded-lg text-[12px] font-semibold tabular-nums transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-accent text-white shadow-[0_1px_2px_rgba(37,78,219,0.25)]'
                      : isAnswered
                      ? 'bg-success-soft text-success border border-success-border'
                      : 'bg-canvas text-ink-secondary border border-line hover:bg-well'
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
              <div className="flex items-center justify-between gap-3">
                <Button
                  variant="secondary"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                >
                  <ChevronLeft className="h-4 w-4" /> Previous
                </Button>
                <span className="text-[12.5px] font-medium text-ink-muted tabular-nums">
                  {currentIdx + 1} / {questions.length}
                </span>
                <Button
                  variant="secondary"
                  disabled={currentIdx >= questions.length - 1}
                  onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                >
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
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
    <DashboardLayout title="Practice Exams" subtitle="Timed exam simulation">
      <div className="space-y-6">
        <form onSubmit={handleGenerate} className="sm-card p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-[15.5px] font-semibold text-ink-strong">
              Create timed practice exam
            </h2>
            <p className="text-[12.5px] text-ink-muted mt-0.5">
              Simulate real exam conditions with a countdown timer and full answer review
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            <div>
              <label htmlFor="exam-doc" className="sm-label">
                Document (optional)
              </label>
              <select
                id="exam-doc"
                value={form.material_id}
                onChange={(e) => setForm({ ...form, material_id: e.target.value })}
                className="sm-select"
              >
                <option value="">General topic</option>
                {docs.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="exam-subject" className="sm-label">
                Subject
              </label>
              <input
                id="exam-subject"
                type="text"
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="sm-input"
              />
            </div>
            <div>
              <label htmlFor="exam-diff" className="sm-label">
                Difficulty
              </label>
              <select
                id="exam-diff"
                value={form.difficulty}
                onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                className="sm-select"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
            <div>
              <label htmlFor="exam-count" className="sm-label">
                Questions
              </label>
              <input
                id="exam-count"
                type="number"
                min={3}
                max={50}
                value={form.num_questions}
                onChange={(e) => setForm({ ...form, num_questions: e.target.value })}
                className="sm-input tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="exam-dur" className="sm-label">
                Duration (mins)
              </label>
              <input
                id="exam-dur"
                type="number"
                min={5}
                max={180}
                value={form.duration_minutes}
                onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
                className="sm-input tabular-nums"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-line">
            <div className="flex items-center gap-2">
              <label htmlFor="exam-model" className="text-[12px] font-medium text-ink-muted">
                AI model
              </label>
              <select
                id="exam-model"
                value={form.ai_provider}
                onChange={(e) => {
                  setProviderTouched(true);
                  setForm({ ...form, ai_provider: e.target.value });
                }}
                className="sm-select-compact"
              >
                <option value="gemini">Gemini</option>
                <option value="ollama">Ollama (qwen3)</option>
              </select>
            </div>
            <Button type="submit" loading={generating}>
              <Clock className="h-3.5 w-3.5" />
              {generating ? 'Generating...' : 'Start Practice Exam'}
            </Button>
          </div>
        </form>

        {examList.length > 0 && (
          <section className="sm-card p-5 sm:p-6">
            <h3 className="text-[15px] font-semibold text-ink-strong mb-4">
              Previous practice exams
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {examList.map((ex) => (
                <div
                  key={ex.id}
                  className="p-4 rounded-xl border border-line bg-surface-subtle hover:bg-surface hover:border-line-strong transition-colors flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <Badge tone="neutral">{ex.subject}</Badge>
                      <span className="text-[11.5px] text-ink-muted tabular-nums">
                        {ex.duration_minutes}m
                      </span>
                    </div>
                    <p className="font-semibold text-[13.5px] text-ink-strong">{ex.title}</p>
                    <p className="text-[12px] text-ink-muted mt-1 tabular-nums">
                      {ex.question_count} questions
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full"
                    onClick={() => handleOpenExisting(ex.id)}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Retake Exam
                  </Button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </DashboardLayout>
  );
}
