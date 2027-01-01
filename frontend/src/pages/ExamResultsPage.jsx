import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, XCircle, ArrowLeft, ClipboardCheck } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import { examsApi, getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function ExamResultsPage() {
  const { attemptId } = useParams();
  const location = useLocation();
  const [result, setResult] = useState(location.state?.result || null);
  const [loading, setLoading] = useState(!location.state?.result);
  const toast = useToast();

  useEffect(() => {
    if (result || !attemptId) return;
    examsApi
      .getAttempt(attemptId)
      .then(setResult)
      .catch((err) => toast.error(getErrorMessage(err, 'Could not load exam results.')))
      .finally(() => setLoading(false));
  }, [attemptId, result, toast]);

  return (
    <DashboardLayout title="Exam Results" subtitle="Attempt breakdown">
      <div className="space-y-6">
        <Link
          to="/exams"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-secondary hover:text-ink-strong transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Practice Exams
        </Link>

        {loading ? (
          <div className="sm-card p-6">
            <LoadingSkeleton rows={6} />
          </div>
        ) : !result ? (
          <div className="sm-card">
            <EmptyState
              icon={ClipboardCheck}
              title="Exam result not found"
              description="This attempt could not be loaded. Try returning to Practice Exams."
              action={
                <Link
                  to="/exams"
                  className="inline-flex items-center h-9 px-4 rounded-lg bg-accent text-white text-[13px] font-medium hover:bg-accent-hover transition-colors"
                >
                  Open Practice Exams
                </Link>
              }
            />
          </div>
        ) : (
          <>
            <div className="sm-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="neutral" className="capitalize">
                    {result.subject} · {result.difficulty}
                  </Badge>
                  <Badge
                    tone={
                      result.score >= 80
                        ? 'success'
                        : result.score >= 50
                        ? 'warning'
                        : 'danger'
                    }
                  >
                    {result.score >= 80
                      ? 'Strong mastery'
                      : result.score >= 50
                      ? 'Keep practicing'
                      : 'Needs review'}
                  </Badge>
                </div>
                <h2 className="mt-2.5 text-[21px] font-semibold text-ink-strong">
                  {result.quiz_title}
                </h2>
                <p className="mt-1 text-[13px] text-ink-muted tabular-nums">
                  {result.correct_count} of {result.total_questions} questions answered correctly
                </p>
              </div>
              <div className="px-6 py-3.5 rounded-xl bg-accent-soft border border-accent-border/70 text-center shrink-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                  Final Score
                </p>
                <p className="text-[32px] font-semibold text-accent tabular-nums leading-tight">
                  {result.score}%
                </p>
              </div>
            </div>

            <div className="space-y-3.5">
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
                    {item.student_answer || 'No answer'}
                  </p>
                  <p className="text-[13px] text-success">
                    <span className="font-medium">Correct answer:</span> {item.correct_answer}
                  </p>

                  {item.ai_evaluated && (
                    <p className="text-[12.5px] text-accent-deep bg-accent-soft border border-accent-border/70 p-3 rounded-xl">
                      <strong>AI-Evaluated:</strong> {item.ai_feedback}
                    </p>
                  )}

                  <p className="text-[12.5px] text-ink-secondary bg-canvas border border-line p-3.5 rounded-xl leading-relaxed">
                    <strong className="text-ink-strong">Explanation:</strong> {item.explanation}
                  </p>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
