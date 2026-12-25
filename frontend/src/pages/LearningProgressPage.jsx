import { useEffect, useState } from 'react';
import { Award, TrendingUp, Target, Loader2 } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatCard from '../components/StatCard';
import { SubjectPerformanceChart } from '../components/ProgressCharts';
import { CardSkeleton, LoadingSkeleton } from '../components/LoadingSkeleton';
import { getErrorMessage, progressApi } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function LearningProgressPage() {
  const [overview, setOverview] = useState(null);
  const [history, setHistory] = useState([]);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const toast = useToast();

  useEffect(() => {
    Promise.all([progressApi.overview(), progressApi.history()])
      .then(([ov, hist]) => {
        setOverview(ov);
        setHistory(hist);
      })
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load learning progress.')))
      .finally(() => setLoading(false));
  }, [toast]);

  const handleGenerateInsights = async () => {
    setLoadingInsights(true);
    try {
      const data = await progressApi.insights();
      setInsights(data);
      toast.success('Learning insights generated.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not generate AI insights.'));
    } finally {
      setLoadingInsights(false);
    }
  };

  return (
    <DashboardLayout title="My Learning Progress">
      <div className="space-y-6">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Quizzes Completed" value={overview?.total_quizzes_completed ?? 0} icon={Award} />
            <StatCard title="Average Score" value={`${overview?.average_score ?? 0}%`} icon={TrendingUp} />
            <StatCard title="Highest Score" value={`${overview?.highest_score ?? 0}%`} icon={Target} />
            <StatCard title="Lowest Score" value={`${overview?.lowest_score ?? 0}%`} icon={Target} />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-xl border border-[#E6E6E2] p-5">
            <h3 className="text-[14.5px] font-semibold text-[#18181B] mb-4">Performance by subject</h3>
            {loading ? <LoadingSkeleton rows={5} /> : <SubjectPerformanceChart data={overview?.performance_by_subject || []} />}
          </div>

          <div className="bg-white rounded-xl border border-[#E6E6E2] p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-[14.5px] font-semibold text-[#18181B]">AI study plan & insights</h3>
                <p className="text-[12px] text-[#71717A]">Recommendations from your recorded scores</p>
              </div>
              <button
                onClick={handleGenerateInsights}
                disabled={loadingInsights}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-[12.5px] font-medium hover:bg-[#1E40AF] disabled:opacity-45 transition-colors"
              >
                {loadingInsights && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {loadingInsights ? 'Analyzing...' : 'Analyze Progress'}
              </button>
            </div>

            {!insights ? (
              <p className="text-[13px] text-[#71717A] py-10 text-center">
                Click "Analyze Progress" to detect weak/strong topics and generate a study plan.
              </p>
            ) : (
              <div className="space-y-3.5 text-[13px]">
                <p className="text-[#3F3F46] bg-[#F7F7F5] p-3.5 rounded-lg border border-[#E6E6E2] leading-relaxed">
                  {insights.plan_summary}
                </p>
                {insights.strong_topics?.length > 0 && (
                  <div>
                    <p className="text-[11px] font-semibold text-[#15803D] uppercase tracking-wider">Strong topics</p>
                    <p className="text-[12.5px] text-[#52525B] mt-1">{insights.strong_topics.join(' · ')}</p>
                  </div>
                )}
                {insights.weak_topics?.length > 0 && (
                  <div>
                    <p className="text-[11px] font-semibold text-[#B91C1C] uppercase tracking-wider">Topics to revise</p>
                    <p className="text-[12.5px] text-[#52525B] mt-1">{insights.weak_topics.join(' · ')}</p>
                  </div>
                )}
                {insights.next_steps?.length > 0 && (
                  <div>
                    <p className="text-[11px] font-semibold text-[#1D4ED8] uppercase tracking-wider">Next steps</p>
                    <ul className="mt-1 space-y-1">
                      {insights.next_steps.map((step, i) => (
                        <li key={i} className="text-[12.5px] text-[#52525B]">• {step}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E6E6E2] p-5">
          <h3 className="text-[14.5px] font-semibold text-[#18181B] mb-4">Recent quiz & exam attempts</h3>
          {loading ? (
            <LoadingSkeleton rows={4} />
          ) : history.length === 0 ? (
            <p className="text-[13px] text-[#71717A]">No attempts recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[#E6E6E2] text-[11.5px] text-[#71717A] uppercase tracking-wider">
                    <th className="py-2.5 pr-4 font-medium">Title</th>
                    <th className="py-2.5 pr-4 font-medium">Subject</th>
                    <th className="py-2.5 pr-4 font-medium">Difficulty</th>
                    <th className="py-2.5 pr-4 font-medium">Score</th>
                    <th className="py-2.5 font-medium">Correct</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E6E2]">
                  {history.map((item) => (
                    <tr key={item.attempt_id}>
                      <td className="py-3 pr-4 font-medium text-[#18181B]">{item.quiz_title}</td>
                      <td className="py-3 pr-4 text-[#52525B]">{item.subject}</td>
                      <td className="py-3 pr-4 capitalize text-[#52525B]">{item.difficulty}</td>
                      <td className="py-3 pr-4 font-semibold text-[#1D4ED8] tabular-nums">{item.score}%</td>
                      <td className="py-3 text-[#52525B] tabular-nums">
                        {item.correct_count}/{item.total_questions}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
