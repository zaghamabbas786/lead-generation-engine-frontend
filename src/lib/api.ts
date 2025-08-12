import axios from 'axios';
import Cookies from 'js-cookie';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = Cookies.get('auth-token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      Cookies.remove('auth-token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data: { email: string; password: string; name?: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  getProfile: () => api.get('/auth/profile'),
};

// Leads API
export const leadsAPI = {
  getAll: (params?: any) => api.get('/leads', { params }),
  getById: (id: string) => api.get(`/leads/${id}`),
  create: (data: any) => api.post('/leads', data),
  update: (id: string, data: any) => api.patch(`/leads/${id}`, data),
  delete: (id: string) => api.delete(`/leads/${id}`),
  bulkUpload: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/leads/bulk-upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  enrichByEmail: (email: string) => api.post('/leads/enrich-by-email', { email }),
  enrich: (id: string) => api.post(`/leads/${id}/enrich`),
  bulkEnrich: (leadIds: string[]) => api.post('/leads/bulk-enrich', { leadIds }),
  getStats: () => api.get('/leads/stats'),
  export: () => api.get('/leads/export'),
};

// Outreach API
export const outreachAPI = {
  generateEmail: (leadId: string, data: { emailType?: string; customPrompt?: string }) =>
    api.post(`/outreach/generate-email/${leadId}`, data),
  sendEmail: (leadId: string, data: { subject: string; message: string; to: string }) =>
    api.post(`/outreach/send-email/${leadId}`, data),
  getOutreachLogs: (leadId: string) =>
    api.get(`/outreach/logs/${leadId}`),
};