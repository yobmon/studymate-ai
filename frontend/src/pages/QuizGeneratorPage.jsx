import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle, Sparkles, HelpCircle } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import QuizQuestionCard from '../components/QuizQuestionCard';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import { documentsApi, getErrorMessage, quizzesApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function QuizGeneratorPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [docs, setDocs] = useState([]);
  const [form, setForm] = useState({
    material_id: searchParams.get('doc') || '',
    subject: 'General',
    topic: '',
    difficulty: 'medium',
    num_questions: 5,
    question_types: ['multiple_choice'],
    ai_provider: user?.ai_provider || 'gemini',
  });
  const [providerTouched, setProviderTouched] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const toast = useToast();

  useEffect(() => {
    if (!providerTouched && user?.ai_provider) {
      setForm((prev) => ({ ...prev, ai_provider: user.ai_provider }));
    }
  }, [user?.ai_provider, providerTouched]);

  useEffect(() => {
    documentsApi.list().then(setDocs).catch(() => {});
  }, []);

  const toggleType = (type) => {
    setForm((prev) => {
      const exists = prev.question_types.includes(type);
      if (exists && prev.question_types.length === 1) return prev;
      return {
        ...prev,
        question_types: exists
          ? prev.question_types.filter((t) => t !== type)
          : [...prev.question_types, type],
      };
    });
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    setGenerating(true);
    setResult(null);
    setAnswers({});
    try {
      const quiz = await quizzesApi.generate({
        ...form,
        material_id: form.material_id ? Number(form.material_id) : null,
        num_questions: Number(form.num_questions),
      });
      setActiveQuiz(quiz);
      toast.success('Quiz ready.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to generate quiz.'));
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;
    setSubmitting(true);
    try {
      const payload = {
        answers: activeQuiz.questions.map((q) => ({
          question_id: q.id,
          answer: answers[q.id] || '',
        })),
      };
      const res = await quizzesApi.submit(activeQuiz.id, payload);
      setResult(res);
      toast.success(`Quiz submitted. Score: ${res.score}%`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to submit quiz.'));
    } finally {
      setSubmitting(false);
    }
  };

  const answeredCount = activeQuiz
    ? activeQuiz.questions.filter((q) => (answers[q.id] || '').trim() !== '').length
    : 0;
  const totalCount = activeQuiz?.questions?.length || 0;
  const progressPct = totalCount > 0 ? Math.round((answeredCount / totalCount) * 100) : 0;

  return (
    <DashboardLayout title="Quiz Generator" subtitle="Custom practice questions">
      <div className="space-y-6">
        <form onSubmit={handleGenerate} className="sm-card p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-[15.5px] font-semibold text-ink-strong">Configure quiz</h2>
            <p className="text-[12.5px] text-ink-muted mt-0.5">
              Generate questions from your uploaded PDFs or any subject topic
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label htmlFor="quiz-doc" className="sm-label">
                Study document (optional)
              </label>
              <select
                id="quiz-doc"
                value={form.material_id}
                onChange={(e) => setForm({ ...form, material_id: e.target.value })}
                className="sm-select"
              >
                <option value="">Any / General knowledge</option>
                {docs.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="quiz-subject" className="sm-label">
                Subject
              </label>
              <input
                id="quiz-subject"
                type="text"
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="sm-input"
              />
            </div>

            <div>
              <label htmlFor="quiz-topic" className="sm-label">
                Topic (optional)
              </label>
              <input
                id="quiz-topic"
                type="text"
                value={form.topic}
                onChange={(e) => setForm({ ...form, topic: e.target.value })}
                placeholder="e.g. Data Structures"
                className="sm-input"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="quiz-diff" className="sm-label">
                  Difficulty
                </label>
                <select
                  id="quiz-diff"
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
                <label htmlFor="quiz-count" className="sm-label">
                  Questions
                </label>
                <input
                  id="quiz-count"
                  type="number"
                  min={1}
                  max={30}
                  value={form.num_questions}
                  onChange={(e) => setForm({ ...form, num_questions: e.target.value })}
                  className="sm-input tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-4 border-t border-line">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12px] font-medium text-ink-muted mr-1">Types:</span>
              {[
                { id: 'multiple_choice', label: 'Multiple Choice' },
                { id: 'true_false', label: 'True / False' },
                { id: 'short_answer', label: 'Short Answer' },
              ].map((t) => {
                const active = form.question_types.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggleType(t.id)}
                    className={`h-8 px-3 rounded-lg text-[12px] font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-accent-soft border-accent-border text-accent'
                        : 'bg-canvas border-line text-ink-secondary hover:bg-well hover:text-ink-strong'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <label htmlFor="quiz-model" className="text-[12px] font-medium text-ink-muted">
                  Model
                </label>
                <select
                  id="quiz-model"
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
                <Sparkles className="h-3.5 w-3.5" />
                {generating ? 'Generating...' : 'Generate Quiz'}
              </Button>
            </div>
          </div>
        </form>

        {!activeQuiz && !result && !generating && (
          <div className="sm-card">
            <EmptyState
              compact
              icon={HelpCircle}
              title="No active quiz yet"
              description="Configure your subject, difficulty, and question types above to generate a custom quiz."
            />
          </div>
        )}

        {activeQuiz && !result && (
          <div className="space-y-4">
            <div className="sm-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-[16px] font-semibold text-ink-strong truncate">
                    {activeQuiz.title}
                  </h3>
                  <Badge tone="neutral" className="uppercase">
                    {activeQuiz.difficulty}
                  </Badge>
                </div>
                <p className="text-[12.5px] text-ink-muted mt-1 tabular-nums">
                  {answeredCount} of {totalCount} answered ({progressPct}%)
                </p>
              </div>
              <div className="w-full sm:w-44 h-2 rounded-full bg-well overflow-hidden shrink-0">
                <div
                  className="h-full bg-accent rounded-full transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {activeQuiz.questions.map((q, idx) => (
              <QuizQuestionCard
                key={q.id}
                question={q}
                index={idx}
                value={answers[q.id] || ''}
                onChange={(val) => setAnswers((prev) => ({ ...prev, [q.id]: val }))}
              />
            ))}

            <div className="flex justify-end pt-1">
              <Button variant="success" size="lg" loading={submitting} onClick={handleSubmitQuiz}>
                {submitting ? 'Grading...' : 'Submit Quiz'}
              </Button>
            </div>
          </div>
        )}

        {result && (
          <div className="space-y-4">
            <div className="sm-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <Badge tone={result.score >= 80 ? 'success' : result.score >= 50 ? 'warning' : 'danger'}>
                  {result.score >= 80
                    ? 'Strong mastery'
                    : result.score >= 50
                    ? 'Keep practicing'
                    : 'Needs review'}
                </Badge>
                <h3 className="mt-2 text-[19px] font-semibold text-ink-strong">
                  {result.quiz_title} — Results
                </h3>
                <p className="text-[13px] text-ink-muted mt-0.5 tabular-nums">
                  {result.correct_count} out of {result.total_questions} correct
                </p>
              </div>
              <div className="px-5 py-3 rounded-xl bg-accent-soft border border-accent-border/70 text-center shrink-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                  Final Score
                </p>
                <p className="text-[30px] font-semibold text-accent tabular-nums leading-tight">
                  {result.score}%
                </p>
              </div>
            </div>

            {result.answers_detail.map((item, idx) => (
              <div key={item.question_id} className="sm-card p-5 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium text-ink-strong text-[14px] leading-relaxed">
                    {idx + 1}. {item.question_text}
                  </p>
                  {item.is_correct ? (
                    <Badge tone="success" className="shrink-0">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Correct
                    </Badge>
                  ) : (
                    <Badge tone="danger" className="shrink-0">
                      <XCircle className="h-3.5 w-3.5" /> Incorrect
                    </Badge>
                  )}
                </div>
                <p className="text-[13px] text-ink-secondary">
                  <span className="font-medium text-ink-strong">Your answer:</span>{' '}
                  {item.student_answer || '—'}
                </p>
                <p className="text-[13px] text-success">
                  <span className="font-medium">Correct answer:</span> {item.correct_answer}
                </p>
                {item.ai_evaluated && (
                  <p className="text-[12.5px] text-accent-deep bg-accent-soft border border-accent-border/70 px-3.5 py-2.5 rounded-xl">
                    <span className="font-semibold">AI-Evaluated:</span> {item.ai_feedback}
                  </p>
                )}
                <p className="text-[12.5px] text-ink-secondary bg-canvas p-3.5 rounded-xl border border-line leading-relaxed">
                  <strong className="text-ink-strong">Explanation:</strong> {item.explanation}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
