import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('studymate_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname;
      localStorage.removeItem('studymate_token');
      window.dispatchEvent(new Event('studymate:unauthorized'));
      if (currentPath !== '/login' && currentPath !== '/register' && currentPath !== '/') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  return error?.response?.data?.detail || error?.message || fallback;
};

export const authApi = {
  register: (data) => api.post('/api/auth/register', data).then((r) => r.data),
  login: (data) => api.post('/api/auth/login', data).then((r) => r.data),
  me: () => api.get('/api/auth/me').then((r) => r.data),
};

export const profileApi = {
  get: () => api.get('/api/profile').then((r) => r.data),
  update: (data) => api.put('/api/profile', data).then((r) => r.data),
};

export const dashboardApi = {
  stats: () => api.get('/api/dashboard/stats').then((r) => r.data),
  activities: (limit = 12) => api.get(`/api/dashboard/activities?limit=${limit}`).then((r) => r.data),
};

export const documentsApi = {
  list: () => api.get('/api/documents').then((r) => r.data),
  get: (id) => api.get(`/api/documents/${id}`).then((r) => r.data),
  upload: (formData) =>
    api
      .post('/api/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data),
  remove: (id) => api.delete(`/api/documents/${id}`),
};

export const summarizerApi = {
  summarize: (documentId, mode = 'all', aiProvider = null) =>
    api
      .post(`/api/summarizer/${documentId}`, { mode, ...(aiProvider ? { ai_provider: aiProvider } : {}) })
      .then((r) => r.data),
};

export const tutorApi = {
  chat: (data) => api.post('/api/tutor/chat', data).then((r) => r.data),
  conversations: () => api.get('/api/tutor/conversations').then((r) => r.data),
  getConversation: (id) => api.get(`/api/tutor/conversations/${id}`).then((r) => r.data),
  deleteConversation: (id) => api.delete(`/api/tutor/conversations/${id}`),
};

export const quizzesApi = {
  generate: (data) => api.post('/api/quizzes/generate', data).then((r) => r.data),
  list: () => api.get('/api/quizzes').then((r) => r.data),
  get: (id) => api.get(`/api/quizzes/${id}`).then((r) => r.data),
  submit: (id, data) => api.post(`/api/quizzes/${id}/submit`, data).then((r) => r.data),
};

export const examsApi = {
  generate: (data) => api.post('/api/exams/generate', data).then((r) => r.data),
  list: () => api.get('/api/exams').then((r) => r.data),
  get: (id) => api.get(`/api/exams/${id}`).then((r) => r.data),
  submit: (id, data) => api.post(`/api/exams/${id}/submit`, data).then((r) => r.data),
  getAttempt: (attemptId) => api.get(`/api/exams/attempts/${attemptId}`).then((r) => r.data),
};

export const progressApi = {
  overview: () => api.get('/api/progress/overview').then((r) => r.data),
  history: () => api.get('/api/progress/history').then((r) => r.data),
  insights: () => api.get('/api/progress/insights').then((r) => r.data),
};

export const playgroundApi = {
  listProjects: () => api.get('/api/playground/projects').then((r) => r.data),
  createProject: (data) => api.post('/api/playground/projects', data).then((r) => r.data),
  getProject: (id) => api.get(`/api/playground/projects/${id}`).then((r) => r.data),
  updateProject: (id, data) => api.put(`/api/playground/projects/${id}`, data).then((r) => r.data),
  deleteProject: (id) => api.delete(`/api/playground/projects/${id}`),
  createFile: (projectId, data) =>
    api.post(`/api/playground/projects/${projectId}/files`, data).then((r) => r.data),
  updateFile: (projectId, fileId, data) =>
    api.put(`/api/playground/projects/${projectId}/files/${fileId}`, data).then((r) => r.data),
  deleteFile: (projectId, fileId) =>
    api.delete(`/api/playground/projects/${projectId}/files/${fileId}`),
  chat: (projectId, data) =>
    api.post(`/api/playground/projects/${projectId}/ai/chat`, data).then((r) => r.data),
  agent: (projectId, data) =>
    api.post(`/api/playground/projects/${projectId}/ai/agent`, data).then((r) => r.data),
};

export default api;
