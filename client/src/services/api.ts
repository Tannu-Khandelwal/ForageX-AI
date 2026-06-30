import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

export interface StartupCreateData {
  raw_idea: string;
  industry: string;
}

export const authService = {
  register: async (email: string, password: string) => {
    const res = await api.post('/auth/register', { email, password });
    return res.data;
  },
  login: async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    if (res.data.access_token) {
      localStorage.setItem('token', res.data.access_token);
      localStorage.setItem('email', res.data.email);
    }
    return res.data;
  },
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('email');
  },
  getMe: async () => {
    const res = await api.get('/auth/me');
    return res.data;
  },
  isAuthenticated: () => {
    return !!localStorage.getItem('token');
  }
};

const mapStartup = (startup: any) => {
  if (startup && !startup.id && startup._id) {
    return { ...startup, id: startup._id };
  }
  return startup;
};

export const startupService = {
  create: async (data: StartupCreateData) => {
    const res = await api.post('/startups', data);
    return mapStartup(res.data);
  },
  list: async () => {
    const res = await api.get('/startups');
    return Array.isArray(res.data) ? res.data.map(mapStartup) : res.data;
  },
  get: async (id: string) => {
    const res = await api.get(`/startups/${id}`);
    return mapStartup(res.data);
  },
  getLogs: async (id: string) => {
    const res = await api.get(`/startups/${id}/logs`);
    return res.data;
  },
  update: async (id: string, data: any) => {
    const res = await api.put(`/startups/${id}/update`, data);
    return mapStartup(res.data);
  }
};

export default api;
