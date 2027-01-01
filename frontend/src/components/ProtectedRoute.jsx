import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas px-4">
        <div className="flex flex-col items-center gap-3.5">
          <div className="h-9 w-9 rounded-full border-[3px] border-line border-t-accent animate-spin" />
          <p className="text-[13px] font-medium text-ink-muted">Loading StudyMate workspace...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
