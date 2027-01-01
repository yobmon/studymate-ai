import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, TrendingUp, Target, Sparkles, ArrowUpRight, ClipboardCheck } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatCard from '../components/StatCard';
import { SubjectPerformanceChart } from '../components/ProgressCharts';
import { CardSkeleton, LoadingSkeleton } from '../components/LoadingSkeleton';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import { getErrorMessage, progressApi } from '../services/api';
import { useToast } from '../context/ToastContext';

function scoreTone(score) {
  if (score >= 80) return 'success';
  if (score >= 50) return 'warning';
  return 'danger';
}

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
    <DashboardLayout title="My Learning Progress" subtitle="Scores, trends & study plan">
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
            <StatCard
              title="Quizzes Completed"
              value={overview?.total_quizzes_completed ?? 0}
              subtitle="Total assessments"
              icon={Award}
            />
            <StatCard
              title="Average Score"
              value={`${overview?.average_score ?? 0}%`}
              subtitle="Overall performance"
              icon={TrendingUp}
              accent
            />
            <StatCard
              title="Highest Score"
              value={`${overview?.highest_score ?? 0}%`}
              subtitle="Personal best"
              icon={ArrowUpRight}
            />
            <StatCard
              title="Lowest Score"
              value={`${overview?.lowest_score ?? 0}%`}
              subtitle="Area to reinforce"
              icon={Target}
            />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="sm-card p-5 sm:p-6">
            <div className="mb-4">
              <h3 className="text-[15px] font-semibold text-ink-strong">Performance by subject</h3>
              <p className="text-[12.5px] text-ink-muted mt-0.5">
                Average score across recorded attempts
              </p>
            </div>
            {loading ? (
              <LoadingSkeleton rows={6} />
            ) : (
              <SubjectPerformanceChart
                data={overview?.performance_by_subject || []}
                action={
                  <Link
                    to="/quiz-generator"
                    className="inline-flex items-center h-8 px-3 rounded-lg bg-accent-soft text-accent border border-accent-border/70 text-[12px] font-medium hover:bg-indigo-100/80 transition-colors"
                  >
                    Take a quiz
                  </Link>
                }
              />
            )}
          </div>

          <div className="sm-card p-5 sm:p-6 flex flex-col">
            <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="text-[15px] font-semibold text-ink-strong">
                  AI study plan &amp; insights
                </h3>
                <p className="text-[12.5px] text-ink-muted mt-0.5">
                  Recommendations from your recorded scores
                </p>
              </div>
              <Button size="sm" loading={loadingInsights} onClick={handleGenerateInsights}>
                <Sparkles className="h-3.5 w-3.5" />
                {loadingInsights ? 'Analyzing...' : 'Analyze Progress'}
              </Button>
            </div>

            {!insights ? (
              <EmptyState
                compact
                icon={Sparkles}
                title="Generate personalized insights"
                description='Click "Analyze Progress" to detect strong and weak topics and build a focused revision plan.'
                className="flex-1"
              />
            ) : (
              <div className="space-y-3.5 text-[13px]">
                <p className="text-ink bg-canvas p-4 rounded-xl border border-line leading-relaxed">
                  {insights.plan_summary}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {insights.strong_topics?.length > 0 && (
                    <div className="p-3.5 rounded-xl bg-success-soft/60 border border-success-border">
                      <p className="text-[11px] font-semibold text-success uppercase tracking-wider">
                        Strong topics
                      </p>
                      <p className="text-[12.5px] text-ink mt-1.5 leading-relaxed">
                        {insights.strong_topics.join(' · ')}
                      </p>
                    </div>
                  )}
                  {insights.weak_topics?.length > 0 && (
                    <div className="p-3.5 rounded-xl bg-danger-soft/60 border border-danger-border">
                      <p className="text-[11px] font-semibold text-danger uppercase tracking-wider">
                        Topics to revise
                      </p>
                      <p className="text-[12.5px] text-ink mt-1.5 leading-relaxed">
                        {insights.weak_topics.join(' · ')}
                      </p>
                    </div>
                  )}
                </div>

                {insights.next_steps?.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-accent-soft/60 border border-accent-border/70">
                    <p className="text-[11px] font-semibold text-accent uppercase tracking-wider">
                      Next steps
                    </p>
                    <ul className="mt-1.5 space-y-1.5">
                      {insights.next_steps.map((step, i) => (
                        <li key={i} className="text-[12.5px] text-ink flex items-start gap-2">
                          <span className="h-1.5 w-1.5 rounded-full bg-accent mt-1.5 shrink-0" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Attempts History */}
        <section className="sm-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="text-[15px] font-semibold text-ink-strong">
              Recent quiz &amp; exam attempts
            </h3>
            <span className="text-[12px] text-ink-muted tabular-nums">
              {history.length} {history.length === 1 ? 'attempt' : 'attempts'}
            </span>
          </div>

          {loading ? (
            <LoadingSkeleton rows={4} />
          ) : history.length === 0 ? (
            <EmptyState
              compact
              icon={ClipboardCheck}
              title="No attempts recorded yet"
              description="Complete a quiz or practice exam to build your study history."
            />
          ) : (
            <>
              {/* Desktop / Tablet Table */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-line text-[11px] text-ink-muted uppercase tracking-wider">
                      <th className="py-2.5 pr-4 font-semibold">Title</th>
                      <th className="py-2.5 pr-4 font-semibold">Subject</th>
                      <th className="py-2.5 pr-4 font-semibold">Difficulty</th>
                      <th className="py-2.5 pr-4 font-semibold">Score</th>
                      <th className="py-2.5 font-semibold text-right">Correct</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {history.map((item) => (
                      <tr key={item.attempt_id} className="hover:bg-surface-subtle transition-colors">
                        <td className="py-3.5 pr-4 font-medium text-ink-strong">
                          {item.quiz_title}
                        </td>
                        <td className="py-3.5 pr-4 text-ink-secondary">{item.subject}</td>
                        <td className="py-3.5 pr-4">
                          <Badge tone="neutral" className="capitalize">
                            {item.difficulty}
                          </Badge>
                        </td>
                        <td className="py-3.5 pr-4">
                          <Badge tone={scoreTone(item.score)} className="tabular-nums font-semibold">
                            {item.score}%
                          </Badge>
                        </td>
                        <td className="py-3.5 text-ink-secondary tabular-nums text-right">
                          {item.correct_count}/{item.total_questions}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Stacked Cards */}
              <div className="sm:hidden space-y-2.5">
                {history.map((item) => (
                  <div
                    key={item.attempt_id}
                    className="p-3.5 rounded-xl border border-line bg-surface-subtle space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium text-[13.5px] text-ink-strong leading-snug">
                        {item.quiz_title}
                      </p>
                      <Badge tone={scoreTone(item.score)} className="tabular-nums font-semibold shrink-0">
                        {item.score}%
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-[12px] text-ink-muted">
                      <span className="capitalize">
                        {item.subject} · {item.difficulty}
                      </span>
                      <span className="tabular-nums">
                        {item.correct_count}/{item.total_questions} correct
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
