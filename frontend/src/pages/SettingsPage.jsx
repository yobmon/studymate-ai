import { useEffect, useState } from 'react';
import { Save, GraduationCap, Target, Cpu } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage, profileApi } from '../services/api';

export default function SettingsPage() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({
    full_name: '',
    education_level: '',
    major_or_focus: '',
    study_goal: '',
    daily_target_minutes: 60,
    ai_provider: 'gemini',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        full_name: user.full_name || '',
        education_level: user.education_level || '',
        major_or_focus: user.major_or_focus || '',
        study_goal: user.study_goal || '',
        daily_target_minutes: user.daily_target_minutes || 60,
        ai_provider: user.ai_provider || 'gemini',
      });
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await profileApi.update({
        ...form,
        daily_target_minutes: Number(form.daily_target_minutes),
      });
      setUser(updated);
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Profile & Settings" subtitle="Account preferences">
      <div className="max-w-2xl space-y-5">
        {/* Profile Summary Card */}
        <div className="sm-card p-5 sm:p-6 flex items-center gap-4">
          <div className="h-12 w-12 rounded-2xl bg-ink-strong text-white flex items-center justify-center text-[18px] font-semibold shrink-0">
            {user?.full_name?.[0]?.toUpperCase() || 'S'}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-[16px] font-semibold text-ink-strong truncate">
              {user?.full_name || 'Student'}
            </h2>
            <p className="text-[13px] text-ink-muted truncate">{user?.email}</p>
          </div>
          <Badge tone="accent" className="hidden sm:inline-flex">
            {form.ai_provider === 'ollama' ? 'Local Ollama' : 'Google Gemini'}
          </Badge>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Academic Profile */}
          <div className="sm-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-line">
              <GraduationCap className="h-4 w-4 text-accent" />
              <h3 className="text-[14.5px] font-semibold text-ink-strong">Academic profile</h3>
            </div>

            <div>
              <label htmlFor="settings-name" className="sm-label">
                Full name
              </label>
              <input
                id="settings-name"
                type="text"
                required
                minLength={2}
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="sm-input"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="settings-level" className="sm-label">
                  Education level
                </label>
                <input
                  id="settings-level"
                  type="text"
                  value={form.education_level}
                  onChange={(e) => setForm({ ...form, education_level: e.target.value })}
                  className="sm-input"
                />
              </div>
              <div>
                <label htmlFor="settings-major" className="sm-label">
                  Major / focus
                </label>
                <input
                  id="settings-major"
                  type="text"
                  value={form.major_or_focus}
                  onChange={(e) => setForm({ ...form, major_or_focus: e.target.value })}
                  className="sm-input"
                />
              </div>
            </div>
          </div>

          {/* Study Goal & Target */}
          <div className="sm-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-line">
              <Target className="h-4 w-4 text-accent" />
              <h3 className="text-[14.5px] font-semibold text-ink-strong">Study targets</h3>
            </div>

            <div>
              <label htmlFor="settings-goal" className="sm-label">
                Study goal
              </label>
              <textarea
                id="settings-goal"
                rows={3}
                value={form.study_goal}
                onChange={(e) => setForm({ ...form, study_goal: e.target.value })}
                placeholder="e.g. Master Operating Systems before finals"
                className="sm-textarea"
              />
            </div>

            <div className="max-w-xs">
              <label htmlFor="settings-target" className="sm-label">
                Daily study target (minutes)
              </label>
              <input
                id="settings-target"
                type="number"
                min={10}
                max={720}
                value={form.daily_target_minutes}
                onChange={(e) => setForm({ ...form, daily_target_minutes: e.target.value })}
                className="sm-input tabular-nums"
              />
            </div>
          </div>

          {/* AI Model Preference */}
          <div className="sm-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-line">
              <Cpu className="h-4 w-4 text-accent" />
              <h3 className="text-[14.5px] font-semibold text-ink-strong">AI model preference</h3>
            </div>

            <div className="max-w-sm">
              <label htmlFor="settings-provider" className="sm-label">
                Default AI model
              </label>
              <select
                id="settings-provider"
                value={form.ai_provider}
                onChange={(e) => setForm({ ...form, ai_provider: e.target.value })}
                className="sm-select"
              >
                <option value="gemini">Google Gemini (Cloud)</option>
                <option value="ollama">Local Ollama (qwen3)</option>
              </select>
              <p className="mt-1.5 text-[12px] text-ink-muted">
                You can also switch models per session inside AI Tutor, Summarizer, Quizzes, and Playground.
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" loading={saving} size="lg">
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
