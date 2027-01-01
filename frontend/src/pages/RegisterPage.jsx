import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';

const HIGHLIGHTS = [
  'Upload PDFs and extract structured revision notes',
  'Ask an AI tutor grounded in your course documents',
  'Track quiz mastery and exam readiness over time',
];

export default function RegisterPage() {
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    education_level: 'Undergraduate',
    major_or_focus: '',
  });
  const [showPassword, setShowPassword] = useState(false);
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
    <div className="min-h-screen bg-canvas flex flex-col lg:flex-row">
      {/* Editorial Brand Panel (desktop) */}
      <div className="hidden lg:flex lg:w-[44%] xl:w-[42%] bg-ink-strong text-white p-12 flex-col justify-between relative overflow-hidden">
        <div
          className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-accent/25 blur-3xl pointer-events-none"
          aria-hidden="true"
        />
        <Link to="/" className="relative flex items-center gap-2.5 w-fit">
          <div className="h-8 w-8 rounded-lg bg-white/12 border border-white/15 flex items-center justify-center">
            <BookOpen className="h-4 w-4 text-white" strokeWidth={2.2} />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-[16px] font-semibold tracking-tight text-white">StudyMate</span>
            <span className="text-[10px] font-semibold text-indigo-200 bg-white/10 px-1.5 py-0.5 rounded uppercase tracking-wider leading-none">
              AI
            </span>
          </div>
        </Link>

        <div className="relative max-w-md space-y-6">
          <h2 className="text-3xl font-semibold tracking-tight leading-tight text-white">
            Build your personal academic command center.
          </h2>
          <ul className="space-y-3">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-[14px] text-zinc-300">
                <CheckCircle2 className="h-4.5 w-4.5 text-indigo-300 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-[12px] text-zinc-400">
          Set up takes under a minute · Switch AI models anytime in Settings
        </p>
      </div>

      {/* Form Panel */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-[440px] sm-card p-6 sm:p-8">
          <Link to="/" className="lg:hidden inline-flex items-center gap-2 mb-6">
            <div className="h-7 w-7 rounded-lg bg-ink-strong text-white flex items-center justify-center">
              <BookOpen className="h-3.5 w-3.5" strokeWidth={2.2} />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[15px] font-semibold tracking-tight text-ink-strong">
                StudyMate
              </span>
              <span className="text-[10px] font-semibold text-accent bg-accent-soft px-1.5 py-0.5 rounded uppercase tracking-wider leading-none">
                AI
              </span>
            </div>
          </Link>

          <h1 className="text-[22px] font-semibold tracking-tight text-ink-strong">
            Create student account
          </h1>
          <p className="mt-1 text-[13px] text-ink-muted">Set up your private study workspace</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="register-name" className="sm-label">
                Full name
              </label>
              <input
                id="register-name"
                type="text"
                required
                minLength={2}
                autoComplete="name"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                placeholder="Alex Rivera"
                className="sm-input"
              />
            </div>

            <div>
              <label htmlFor="register-email" className="sm-label">
                Email
              </label>
              <input
                id="register-email"
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="alex@university.edu"
                className="sm-input"
              />
            </div>

            <div>
              <label htmlFor="register-password" className="sm-label">
                Password (min 8 characters)
              </label>
              <div className="relative">
                <input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Create a password"
                  className="sm-input pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-subtle hover:text-ink-strong rounded transition-colors cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="register-level" className="sm-label">
                  Education level
                </label>
                <select
                  id="register-level"
                  value={form.education_level}
                  onChange={(e) => setForm({ ...form, education_level: e.target.value })}
                  className="sm-select"
                >
                  <option value="High School">High School</option>
                  <option value="Undergraduate">Undergraduate</option>
                  <option value="Graduate">Graduate</option>
                  <option value="Self-Learner">Self-Learner</option>
                </select>
              </div>
              <div>
                <label htmlFor="register-major" className="sm-label">
                  Major / focus
                </label>
                <input
                  id="register-major"
                  type="text"
                  value={form.major_or_focus}
                  onChange={(e) => setForm({ ...form, major_or_focus: e.target.value })}
                  placeholder="e.g. Biology"
                  className="sm-input"
                />
              </div>
            </div>

            <Button type="submit" loading={submitting} size="lg" className="w-full mt-2">
              {submitting ? 'Creating account...' : 'Create Account'}
            </Button>
          </form>

          <p className="mt-6 pt-5 border-t border-line text-[13px] text-ink-muted text-center">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-accent hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
