import { useEffect, useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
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
    <DashboardLayout title="Profile & Settings">
      <div className="max-w-xl bg-white rounded-xl border border-[#E6E6E2] p-6">
        <h2 className="text-[16px] font-semibold text-[#18181B]">Student profile</h2>
        <p className="text-[12.5px] text-[#71717A] mt-0.5">
          Update your academic details and daily study target
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-[12.5px] font-medium text-[#3F3F46] mb-1">Full name</label>
            <input
              type="text"
              required
              minLength={2}
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="w-full rounded-lg border border-[#E6E6E2] px-3 py-2 text-[13.5px] focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12.5px] font-medium text-[#3F3F46] mb-1">Education level</label>
              <input
                type="text"
                value={form.education_level}
                onChange={(e) => setForm({ ...form, education_level: e.target.value })}
                className="w-full rounded-lg border border-[#E6E6E2] px-3 py-2 text-[13.5px] focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-[#3F3F46] mb-1">Major / focus</label>
              <input
                type="text"
                value={form.major_or_focus}
                onChange={(e) => setForm({ ...form, major_or_focus: e.target.value })}
                className="w-full rounded-lg border border-[#E6E6E2] px-3 py-2 text-[13.5px] focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-[#3F3F46] mb-1">Study goal</label>
            <textarea
              rows={3}
              value={form.study_goal}
              onChange={(e) => setForm({ ...form, study_goal: e.target.value })}
              placeholder="e.g. Master Operating Systems before finals"
              className="w-full rounded-lg border border-[#E6E6E2] px-3 py-2 text-[13.5px] focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12.5px] font-medium text-[#3F3F46] mb-1">Daily study target (minutes)</label>
              <input
                type="number"
                min={10}
                max={720}
                value={form.daily_target_minutes}
                onChange={(e) => setForm({ ...form, daily_target_minutes: e.target.value })}
                className="w-full rounded-lg border border-[#E6E6E2] px-3 py-2 text-[13.5px] tabular-nums focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-[#3F3F46] mb-1">Default AI model</label>
              <select
                value={form.ai_provider}
                onChange={(e) => setForm({ ...form, ai_provider: e.target.value })}
                className="w-full rounded-lg border border-[#E6E6E2] bg-white px-3 py-2 text-[13.5px] focus:outline-none focus:border-[#1D4ED8]"
              >
                <option value="gemini">Google Gemini (Cloud)</option>
                <option value="ollama">Local Ollama (qwen3)</option>
              </select>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-[13px] font-medium hover:bg-[#1E40AF] disabled:opacity-45 transition-colors"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
