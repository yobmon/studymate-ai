import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { authApi, dashboardApi } from '../services/api';

vi.mock('../services/api', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    authApi: {
      register: vi.fn(),
      login: vi.fn(),
      me: vi.fn(),
    },
    dashboardApi: {
      stats: vi.fn(),
      activities: vi.fn(),
    },
  };
});

describe('StudyMate AI Frontend', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.pushState({}, '', '/');
    vi.clearAllMocks();
  });

  it('renders the landing page with StudyMate branding and interactive preview', () => {
    render(<App />);
    expect(screen.getByText('StudyMate')).toBeInTheDocument();
    expect(screen.getByText(/Read, practice, and master your coursework/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Create student account/i })).toBeInTheDocument();
  });

  it('navigates to login page and signs in a student', async () => {
    const user = userEvent.setup();
    authApi.login.mockResolvedValue({
      access_token: 'fake-jwt-token',
      user: { id: 1, full_name: 'Alex Rivera', email: 'alex@edu.org', major_or_focus: 'CS' },
    });
    dashboardApi.stats.mockResolvedValue({
      student_name: 'Alex Rivera',
      total_materials: 2,
      total_quizzes_completed: 3,
      average_quiz_score: 88.5,
      total_study_sessions: 7,
      progress_chart: [],
      recent_documents: [],
    });
    dashboardApi.activities.mockResolvedValue([]);

    window.history.pushState({}, '', '/login');
    render(<App />);

    await user.type(screen.getByPlaceholderText('alex@university.edu'), 'alex@edu.org');
    await user.type(screen.getByPlaceholderText('Enter your password'), 'Password123!');
    await user.click(screen.getByRole('button', { name: /Sign In/i }));

    await waitFor(() => {
      expect(screen.getByText(/Welcome back, Alex Rivera!/i)).toBeInTheDocument();
    });
    expect(screen.getByText('88.5%')).toBeInTheDocument();
  });
});
