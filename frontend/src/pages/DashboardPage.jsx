import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  ClipboardCheck,
  Award,
  Activity,
  MessageSquare,
  AlignLeft,
  HelpCircle,
  ArrowRight,
  Code2,
  Clock,
  GraduationCap,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatCard from '../components/StatCard';
import { ScoreTrendChart } from '../components/ProgressCharts';
import { CardSkeleton, LoadingSkeleton } from '../components/LoadingSkeleton';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import { dashboardApi, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [s, a] = await Promise.all([dashboardApi.stats(), dashboardApi.activities(8)]);
        if (active) {
          setStats(s);
          setActivities(a);
        }
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load dashboard data.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [toast]);

  const studentName = stats?.student_name || user?.full_name || 'Student';
  const profileChips = [
    user?.education_level,
    user?.major_or_focus,
    user?.daily_target_minutes ? `${user.daily_target_minutes}m daily goal` : null,
  ].filter(Boolean);

  return (
    <DashboardLayout
      title="Dashboard"
      subtitle="Academic overview"
    >
      <div className="space-y-6">
        {/* Editorial Welcome Header */}
        <section className="sm-card p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 min-w-0">
            {profileChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {profileChips.map((chip) => (
                  <Badge key={chip} tone="neutral">
                    <GraduationCap className="h-3 w-3 text-accent" />
                    {chip}
                  </Badge>
                ))}
              </div>
            )}
            <h2 className="text-[22px] sm:text-[24px] font-semibold tracking-tight text-ink-strong leading-tight">
              Welcome back, {studentName}!
            </h2>
            <p className="text-[13.5px] text-ink-muted max-w-2xl leading-relaxed">
              Pick up where you left off — review your uploaded PDFs, ask the tutor a question,
              or test your recall with a quiz or timed practice exam.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              to="/tutor"
              className="inline-flex items-center gap-1.5 h-9.5 px-4 rounded-lg bg-accent text-white text-[13px] font-medium hover:bg-accent-hover shadow-[0_1px_2px_rgba(37,78,219,0.2)] transition-colors"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              AI Tutor
            </Link>
            <Link
              to="/summarizer"
              className="inline-flex items-center gap-1.5 h-9.5 px-3.5 rounded-lg bg-canvas border border-line text-ink-strong text-[13px] font-medium hover:bg-well hover:border-line-strong transition-colors"
            >
              <AlignLeft className="h-3.5 w-3.5 text-ink-muted" />
              Summarizer
            </Link>
            <Link
              to="/quiz-generator"
              className="inline-flex items-center gap-1.5 h-9.5 px-3.5 rounded-lg bg-canvas border border-line text-ink-strong text-[13px] font-medium hover:bg-well hover:border-line-strong transition-colors"
            >
              <HelpCircle className="h-3.5 w-3.5 text-ink-muted" />
              Quiz
            </Link>
            <Link
              to="/playground"
              className="inline-flex items-center gap-1.5 h-9.5 px-3.5 rounded-lg bg-canvas border border-line text-ink-strong text-[13px] font-medium hover:bg-well hover:border-line-strong transition-colors"
            >
              <Code2 className="h-3.5 w-3.5 text-ink-muted" />
              Code
            </Link>
          </div>
        </section>

        {/* KPI Cards */}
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
              title="Study Materials"
              value={stats?.total_materials ?? 0}
              subtitle="Uploaded PDF documents"
              icon={FileText}
            />
            <StatCard
              title="Quizzes Completed"
              value={stats?.total_quizzes_completed ?? 0}
              subtitle="Quizzes & practice exams"
              icon={ClipboardCheck}
            />
            <StatCard
              title="Average Score"
              value={`${stats?.average_quiz_score ?? 0}%`}
              subtitle="Across all attempts"
              icon={Award}
              accent
            />
            <StatCard
              title="Study Sessions"
              value={stats?.total_study_sessions ?? 0}
              subtitle="Logged study activities"
              icon={Activity}
            />
          </div>
        )}

        {/* Chart + Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 sm-card p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
              <div>
                <h3 className="text-[15px] font-semibold text-ink-strong">Learning progress</h3>
                <p className="text-[12.5px] text-ink-muted mt-0.5">Quiz and exam score trend</p>
              </div>
              <Link
                to="/progress"
                className="text-[12.5px] font-medium text-accent hover:text-accent-hover hover:underline inline-flex items-center gap-1"
              >
                Full analytics <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {loading ? (
              <LoadingSkeleton rows={6} />
            ) : (
              <ScoreTrendChart
                data={stats?.progress_chart || []}
                action={
                  <Link
                    to="/quiz-generator"
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-accent-soft text-accent border border-accent-border/70 text-[12px] font-medium hover:bg-indigo-100/80 transition-colors"
                  >
                    Start a quiz
                  </Link>
                }
              />
            )}
          </div>

          <div className="sm-card p-5 sm:p-6 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[15px] font-semibold text-ink-strong">Recent activity</h3>
              <Clock className="h-4 w-4 text-ink-subtle" />
            </div>
            {loading ? (
              <LoadingSkeleton rows={5} />
            ) : activities.length === 0 ? (
              <EmptyState
                compact
                icon={Activity}
                title="No activity yet"
                description="Your tutoring chats, summaries, quizzes, and exams will show up here."
              />
            ) : (
              <div className="divide-y divide-line">
                {activities.map((act) => (
                  <div
                    key={act.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-ink-strong truncate">
                        {act.title}
                      </p>
                      <p className="text-[11.5px] text-ink-muted mt-0.5 tabular-nums">
                        {act.subject} · {act.duration_minutes}m
                      </p>
                    </div>
                    <Badge tone="neutral" className="capitalize shrink-0">
                      {act.activity_type}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Uploaded Documents */}
        <section className="sm-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-[15px] font-semibold text-ink-strong">Recent documents</h3>
              <p className="text-[12.5px] text-ink-muted mt-0.5">
                Jump straight into a summary or upload more coursework
              </p>
            </div>
            <Link
              to="/materials"
              className="text-[12.5px] font-medium text-accent hover:text-accent-hover hover:underline inline-flex items-center gap-1"
            >
              Manage materials <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {loading ? (
            <LoadingSkeleton rows={3} />
          ) : !stats?.recent_documents?.length ? (
            <EmptyState
              compact
              icon={FileText}
              title="No PDFs uploaded yet"
              description="Upload lecture slides, textbook chapters, or notes to unlock summaries and document-grounded quizzes."
              action={
                <Link
                  to="/materials"
                  className="inline-flex items-center gap-1.5 h-8.5 px-3.5 rounded-lg bg-accent text-white text-[12.5px] font-medium hover:bg-accent-hover transition-colors"
                >
                  Upload PDF
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {stats.recent_documents.map((doc) => (
                <Link
                  key={doc.id}
                  to={`/summarizer?doc=${doc.id}`}
                  className="group p-4 rounded-xl border border-line bg-surface-subtle hover:bg-surface hover:border-accent-border hover:shadow-[0_4px_16px_-8px_rgba(37,78,219,0.16)] transition-all"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="neutral">{doc.subject}</Badge>
                    <span className="text-[11.5px] text-ink-muted tabular-nums">
                      {doc.page_count} {doc.page_count === 1 ? 'page' : 'pages'}
                    </span>
                  </div>
                  <p className="mt-2.5 font-semibold text-[13.5px] text-ink-strong truncate group-hover:text-accent transition-colors">
                    {doc.title}
                  </p>
                  <p className="mt-0.5 text-[12px] text-ink-muted truncate">
                    {doc.original_filename}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
