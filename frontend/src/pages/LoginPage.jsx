import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login({ email, password });
      toast.success('Welcome back to StudyMate.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F7F5] flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white rounded-xl border border-[#E6E6E2] p-7">
        <Link to="/" className="inline-flex items-baseline gap-1.5">
          <span className="text-[15px] font-semibold tracking-tight text-[#18181B]">StudyMate</span>
          <span className="text-[11px] font-medium text-[#71717A] uppercase tracking-wider">AI</span>
        </Link>

        <h1 className="mt-5 text-[20px] font-semibold tracking-tight text-[#18181B]">Sign in</h1>
        <p className="mt-1 text-[13px] text-[#71717A]">Access your private study workspace</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-[12.5px] font-medium text-[#3F3F46] mb-1.5">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@university.edu"
              className="w-full rounded-lg border border-[#E6E6E2] px-3 py-2 text-[13.5px] text-[#18181B] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-[#3F3F46] mb-1.5">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-lg border border-[#E6E6E2] px-3 py-2 text-[13.5px] text-[#18181B] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#1D4ED8] text-white text-[13.5px] font-medium hover:bg-[#1E40AF] disabled:opacity-50 transition-colors"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-5 text-[13px] text-[#71717A]">
          New to StudyMate?{' '}
          <Link to="/register" className="font-medium text-[#1D4ED8] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
