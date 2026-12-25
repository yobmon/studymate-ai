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
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatCard from '../components/StatCard';
import { ScoreTrendChart } from '../components/ProgressCharts';
import { CardSkeleton, LoadingSkeleton } from '../components/LoadingSkeleton';
import { dashboardApi, getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function DashboardPage() {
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

  return (
    <DashboardLayout title="Dashboard">
      <div className="space-y-6">
        {/* Clean Editorial Header */}
        <div className="bg-white rounded-xl border border-[#E6E6E2] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-[20px] font-semibold tracking-tight text-[#18181B]">
              Welcome back, {stats?.student_name || 'Student'}!
            </h2>
            <p className="mt-1 text-[13.5px] text-[#71717A]">
              Pick up where you left off — review a document, ask the tutor, or test your recall.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              to="/tutor"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1D4ED8] text-white text-[13px] font-medium hover:bg-[#1E40AF] transition-colors"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              AI Tutor
            </Link>
            <Link
              to="/summarizer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F7F7F5] border border-[#E6E6E2] text-[#18181B] text-[13px] font-medium hover:bg-[#EFEFEB] transition-colors"
            >
              <AlignLeft className="h-3.5 w-3.5" />
              Summarizer
            </Link>
            <Link
              to="/quiz-generator"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F7F7F5] border border-[#E6E6E2] text-[#18181B] text-[13px] font-medium hover:bg-[#EFEFEB] transition-colors"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              Quiz
            </Link>
          </div>
        </div>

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
              subtitle="Uploaded PDFs"
              icon={FileText}
            />
            <StatCard
              title="Quizzes Completed"
              value={stats?.total_quizzes_completed ?? 0}
              subtitle="Quizzes & exams"
              icon={ClipboardCheck}
            />
            <StatCard
              title="Average Score"
              value={`${stats?.average_quiz_score ?? 0}%`}
              subtitle="Across all attempts"
              icon={Award}
            />
            <StatCard
              title="Study Sessions"
              value={stats?.total_study_sessions ?? 0}
              subtitle="Logged activities"
              icon={Activity}
            />
          </div>
        )}

        {/* Chart + Recent Activities */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 bg-white rounded-xl border border-[#E6E6E2] p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-[14.5px] font-semibold text-[#18181B]">Learning progress</h3>
                <p className="text-[12px] text-[#71717A]">Quiz and exam score trend</p>
              </div>
              <Link
                to="/progress"
                className="text-[12.5px] font-medium text-[#1D4ED8] hover:underline inline-flex items-center gap-1"
              >
                Full analytics <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {loading ? <LoadingSkeleton rows={5} /> : <ScoreTrendChart data={stats?.progress_chart || []} />}
          </div>

          <div className="bg-white rounded-xl border border-[#E6E6E2] p-5">
            <h3 className="text-[14.5px] font-semibold text-[#18181B] mb-4">Recent activity</h3>
            {loading ? (
              <LoadingSkeleton rows={4} />
            ) : activities.length === 0 ? (
              <p className="text-[13px] text-[#71717A]">No study activities logged yet.</p>
            ) : (
              <div className="divide-y divide-[#E6E6E2]">
                {activities.map((act) => (
                  <div key={act.id} className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-[#18181B] truncate">{act.title}</p>
                      <p className="text-[11.5px] text-[#71717A] mt-0.5">
                        {act.subject} · {act.duration_minutes}m
                      </p>
                    </div>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#F1F1EE] text-[#52525B] capitalize shrink-0">
                      {act.activity_type}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Uploaded Documents */}
        <div className="bg-white rounded-xl border border-[#E6E6E2] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[14.5px] font-semibold text-[#18181B]">Recent documents</h3>
            <Link
              to="/materials"
              className="text-[12.5px] font-medium text-[#1D4ED8] hover:underline inline-flex items-center gap-1"
            >
              Manage materials <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {loading ? (
            <LoadingSkeleton rows={3} />
          ) : !stats?.recent_documents?.length ? (
            <p className="text-[13px] text-[#71717A]">
              No PDFs uploaded yet. Open Study Materials to upload your first document.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {stats.recent_documents.map((doc) => (
                <Link
                  key={doc.id}
                  to={`/summarizer?doc=${doc.id}`}
                  className="p-3.5 rounded-lg border border-[#E6E6E2] hover:border-[#1D4ED8]/50 hover:bg-[#F7F7F5]/60 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#F1F1EE] text-[#52525B]">
                      {doc.subject}
                    </span>
                    <span className="text-[11.5px] text-[#71717A] tabular-nums">{doc.page_count}p</span>
                  </div>
                  <p className="mt-2 font-medium text-[13.5px] text-[#18181B] truncate">{doc.title}</p>
                  <p className="mt-0.5 text-[12px] text-[#71717A] truncate">{doc.original_filename}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
