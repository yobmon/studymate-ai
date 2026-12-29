import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Loader2, CheckCircle2, XCircle } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import QuizQuestionCard from '../components/QuizQuestionCard';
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
  const [generating, setGenerating] = useState(false);
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const toast = useToast();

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

  return (
    <DashboardLayout title="Quiz Generator">
      <div className="space-y-6">
        <form onSubmit={handleGenerate} className="bg-white rounded-xl border border-[#E6E6E2] p-5 space-y-4">
          <div>
            <h2 className="text-[15px] font-semibold text-[#18181B]">Configure quiz</h2>
            <p className="text-[12px] text-[#71717A] mt-0.5">
              Generate questions from your uploaded PDFs or any subject topic
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label className="block text-[12px] font-medium text-[#52525B] mb-1">Study document (optional)</label>
              <select
                value={form.material_id}
                onChange={(e) => setForm({ ...form, material_id: e.target.value })}
                className="w-full rounded-lg border border-[#E6E6E2] px-3 py-1.5 text-[13.5px] bg-white"
              >
                <option value="">Any / General knowledge</option>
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
              <label className="block text-[12px] font-medium text-[#52525B] mb-1">Topic (optional)</label>
              <input
                type="text"
                value={form.topic}
                onChange={(e) => setForm({ ...form, topic: e.target.value })}
                placeholder="e.g. Data Structures"
                className="w-full rounded-lg border border-[#E6E6E2] px-3 py-1.5 text-[13.5px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[12px] font-medium text-[#52525B] mb-1">Difficulty</label>
                <select
                  value={form.difficulty}
                  onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                  className="w-full rounded-lg border border-[#E6E6E2] px-2.5 py-1.5 text-[13.5px] bg-white"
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
                  min={1}
                  max={30}
                  value={form.num_questions}
                  onChange={(e) => setForm({ ...form, num_questions: e.target.value })}
                  className="w-full rounded-lg border border-[#E6E6E2] px-2.5 py-1.5 text-[13.5px] tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#E6E6E2]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12px] font-medium text-[#52525B] mr-1">Types:</span>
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
                    className={`px-3 py-1 rounded-lg text-[12px] font-medium border transition-colors ${
                      active
                        ? 'bg-[#EFF6FF] border-[#1D4ED8]/40 text-[#1D4ED8]'
                        : 'bg-[#F7F7F5] border-[#E6E6E2] text-[#52525B] hover:bg-[#EFEFEB]'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <button
              type="submit"
              disabled={generating}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-[13px] font-medium hover:bg-[#1E40AF] disabled:opacity-45 transition-colors"
            >
              {generating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {generating ? 'Generating...' : 'Generate Quiz'}
            </button>
          </div>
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
        </form>

        {activeQuiz && !result && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-semibold text-[#18181B]">{activeQuiz.title}</h3>
              <span className="text-[11.5px] font-medium uppercase px-2.5 py-0.5 rounded-md bg-[#F1F1EE] text-[#52525B]">
                {activeQuiz.difficulty}
              </span>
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

            <div className="flex justify-end">
              <button
                onClick={handleSubmitQuiz}
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#15803D] text-white text-[13.5px] font-medium hover:bg-emerald-800 disabled:opacity-45 transition-colors"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {submitting ? 'Grading...' : 'Submit Quiz'}
              </button>
            </div>
          </div>
        )}

        {result && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-[#E6E6E2] p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="text-[17px] font-semibold text-[#18181B]">{result.quiz_title} — Results</h3>
                <p className="text-[13px] text-[#71717A] tabular-nums">
                  {result.correct_count} out of {result.total_questions} correct
                </p>
              </div>
              <div className="text-[28px] font-semibold text-[#1D4ED8] tabular-nums">{result.score}%</div>
            </div>

            {result.answers_detail.map((item, idx) => (
              <div key={item.question_id} className="bg-white rounded-xl border border-[#E6E6E2] p-5 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium text-[#18181B] text-[14px]">
                    {idx + 1}. {item.question_text}
                  </p>
                  {item.is_correct ? (
                    <CheckCircle2 className="h-4.5 w-4.5 text-[#15803D] shrink-0" />
                  ) : (
                    <XCircle className="h-4.5 w-4.5 text-[#B91C1C] shrink-0" />
                  )}
                </div>
                <p className="text-[12.5px] text-[#52525B]">
                  <span className="font-medium text-[#18181B]">Your answer:</span> {item.student_answer || '—'}
                </p>
                <p className="text-[12.5px] text-[#15803D]">
                  <span className="font-medium">Correct answer:</span> {item.correct_answer}
                </p>
                {item.ai_evaluated && (
                  <p className="text-[12.5px] text-[#1D4ED8] bg-[#EFF6FF] px-3 py-2 rounded-lg">
                    <span className="font-semibold">AI-Evaluated:</span> {item.ai_feedback}
                  </p>
                )}
                <p className="text-[12.5px] text-[#52525B] bg-[#F7F7F5] p-3 rounded-lg border border-[#E6E6E2]">
                  {item.explanation}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
