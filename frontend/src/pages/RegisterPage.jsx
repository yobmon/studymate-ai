import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';

export default function RegisterPage() {
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    education_level: 'Undergraduate',
    major_or_focus: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await register(form);
      toast.success('Account created. Welcome to StudyMate.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not create account.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F7F5] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-xl border border-[#E6E6E2] p-7">
        <Link to="/" className="inline-flex items-baseline gap-1.5">
          <span className="text-[15px] font-semibold tracking-tight text-[#18181B]">StudyMate</span>
          <span className="text-[11px] font-medium text-[#71717A] uppercase tracking-wider">AI</span>
        </Link>

        <h1 className="mt-5 text-[20px] font-semibold tracking-tight text-[#18181B]">Create student account</h1>
        <p className="mt-1 text-[13px] text-[#71717A]">Set up your private workspace</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-[12.5px] font-medium text-[#3F3F46] mb-1.5">Full name</label>
            <input
              type="text"
              required
              minLength={2}
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              placeholder="Alex Rivera"
              className="w-full rounded-lg border border-[#E6E6E2] px-3 py-2 text-[13.5px] text-[#18181B] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-[#3F3F46] mb-1.5">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="alex@university.edu"
              className="w-full rounded-lg border border-[#E6E6E2] px-3 py-2 text-[13.5px] text-[#18181B] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-[#3F3F46] mb-1.5">Password (min 8 characters)</label>
            <input
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Create a password"
              className="w-full rounded-lg border border-[#E6E6E2] px-3 py-2 text-[13.5px] text-[#18181B] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12.5px] font-medium text-[#3F3F46] mb-1.5">Level</label>
              <select
                value={form.education_level}
                onChange={(e) => setForm({ ...form, education_level: e.target.value })}
                className="w-full rounded-lg border border-[#E6E6E2] bg-white px-3 py-2 text-[13.5px] text-[#18181B] focus:outline-none focus:border-[#1D4ED8]"
              >
                <option value="High School">High School</option>
                <option value="Undergraduate">Undergraduate</option>
                <option value="Graduate">Graduate</option>
                <option value="Self-Learner">Self-Learner</option>
              </select>
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-[#3F3F46] mb-1.5">Major / focus</label>
              <input
                type="text"
                value={form.major_or_focus}
                onChange={(e) => setForm({ ...form, major_or_focus: e.target.value })}
                placeholder="e.g. Biology"
                className="w-full rounded-lg border border-[#E6E6E2] px-3 py-2 text-[13.5px] text-[#18181B] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#1D4ED8] text-white text-[13.5px] font-medium hover:bg-[#1E40AF] disabled:opacity-50 transition-colors"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-5 text-[13px] text-[#71717A]">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-[#1D4ED8] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
