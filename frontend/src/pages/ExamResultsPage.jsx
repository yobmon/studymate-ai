import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, XCircle, ArrowLeft } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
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
    <DashboardLayout title="Exam Results">
      <div className="space-y-6">
        <Link
          to="/exams"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#52525B] hover:text-[#18181B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Practice Exams
        </Link>

        {loading ? (
          <div className="bg-white rounded-xl border border-[#E6E6E2] p-6">
            <LoadingSkeleton rows={6} />
          </div>
        ) : !result ? (
          <div className="bg-white rounded-xl border border-[#E6E6E2] p-8 text-center text-[#71717A]">
            Exam result not found.
          </div>
        ) : (
          <>
            <div className="bg-white rounded-xl border border-[#E6E6E2] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-[11.5px] font-medium uppercase tracking-wider text-[#71717A]">
                  {result.subject} · {result.difficulty}
                </p>
                <h2 className="mt-1 text-[20px] font-semibold text-[#18181B]">{result.quiz_title}</h2>
                <p className="mt-1 text-[13px] text-[#71717A] tabular-nums">
                  {result.correct_count} of {result.total_questions} questions answered correctly
                </p>
              </div>
              <div className="px-5 py-3 rounded-xl bg-[#F7F7F5] border border-[#E6E6E2] text-center">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#71717A]">Final Score</p>
                <p className="text-[30px] font-semibold text-[#1D4ED8] tabular-nums leading-tight">
                  {result.score}%
                </p>
              </div>
            </div>

            <div className="space-y-3.5">
              {result.answers_detail.map((item, idx) => (
                <div key={item.question_id} className="bg-white rounded-xl border border-[#E6E6E2] p-5 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-medium text-[#18181B] text-[14px]">
                      {idx + 1}. {item.question_text}
                    </p>
                    {item.is_correct ? (
                      <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#15803D] bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-md shrink-0">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Correct
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#B91C1C] bg-red-50 border border-red-200/70 px-2 py-0.5 rounded-md shrink-0">
                        <XCircle className="h-3.5 w-3.5" /> Incorrect
                      </span>
                    )}
                  </div>

                  <p className="text-[12.5px] text-[#52525B]">
                    <span className="font-medium text-[#18181B]">Your answer:</span> {item.student_answer || 'No answer'}
                  </p>
                  <p className="text-[12.5px] text-[#15803D]">
                    <span className="font-medium">Correct answer:</span> {item.correct_answer}
                  </p>

                  {item.ai_evaluated && (
                    <p className="text-[12.5px] text-[#1D4ED8] bg-[#EFF6FF] p-2.5 rounded-lg">
                      <strong>AI-Evaluated:</strong> {item.ai_feedback}
                    </p>
                  )}

                  <p className="text-[12.5px] text-[#52525B] bg-[#F7F7F5] border border-[#E6E6E2] p-3 rounded-lg">
                    <strong className="text-[#18181B]">Explanation:</strong> {item.explanation}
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
