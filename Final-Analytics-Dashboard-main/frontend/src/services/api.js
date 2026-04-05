import axios from 'axios';
import { mockFileService, mockAnalyticsService } from './mockApi';

// 🔥 IMPORTANT: always false for real backend
const USE_MOCK = false;

// ================= BASE URL =================
//const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const API_URL = " https://posttibial-cephalometric-nelle.ngrok-free.dev -> http://localhost:5000 ";
// ================= AXIOS INSTANCE =================
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ================= REQUEST INTERCEPTOR =================
// (Future: token use karne ke liye ready)
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ================= RESPONSE INTERCEPTOR =================
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error("API Error:", error?.response?.data || error.message);
    return Promise.reject(error);
  }
);

// ================= FILE SERVICE =================
export const fileService = USE_MOCK
  ? mockFileService
  : {
      uploadFile: async (formData) => {
        const res = await api.post('/files/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        return res.data;
      },

      getFiles: async (page = 1, limit = 10) => {
        const res = await api.get(`/files?page=${page}&limit=${limit}`);
        return res.data;
      },

      getFile: async (id) => {
        const res = await api.get(`/files/${id}`);
        return res.data;
      },

      deleteFile: async (id) => {
        const res = await api.delete(`/files/${id}`);
        return res.data;
      },

      downloadFile: async (id) => {
        const res = await api.get(`/files/download/${id}`, {
          responseType: 'blob'
        });
        return res.data;
      }
    };

// ================= ANALYTICS SERVICE =================
export const analyticsService = USE_MOCK
  ? mockAnalyticsService
  : {
      getAnalytics: async (fileId) => {
        const res = await api.get(`/analytics/${fileId}`);
        return res.data;
      },

      generateAnalytics: async (fileId) => {
        const res = await api.post(`/analytics/generate/${fileId}`);
        return res.data;
      }
    };

// ================= AUTH SERVICE =================
export const authService = {
  register: async (userData) => {
    const res = await api.post('/auth/register', userData);
    return res.data;
  },

  login: async (credentials) => {
    const res = await api.post('/auth/login', credentials);

    // Save token
    if (res.data?.token) {
      localStorage.setItem('token', res.data.token);
    }

    return res.data;
  },

  getMe: async () => {
    const res = await api.get('/auth/me');
    return res.data;
  },

  updateProfile: async (data) => {
    const res = await api.put('/auth/update', data);
    return res.data;
  }
};

// ================= EMAIL SERVICE =================
export const emailService = {
  sendReport: async (data) => {
    const res = await api.post('/email/send-report', data);
    return res.data;
  },

  shareFile: async (data) => {
    const res = await api.post('/email/share-file', data);
    return res.data;
  }
};

export default api;