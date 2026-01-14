import axios from 'axios';
import toast from 'react-hot-toast';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    // Handle 401 errors (token expired)
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        // Try to refresh token
        const { useAuthStore } = await import('../stores/authStore');
        await useAuthStore.getState().refreshToken();

        // Retry original request
        return api(originalRequest);
      } catch {
        // Refresh failed, redirect to login
        const { useAuthStore } = await import('../stores/authStore');
        useAuthStore.getState().logout();
        window.location.href = '/login';
        return Promise.reject(error);
      }
    }

    // Handle other errors
    const message = error.response?.data?.error || 'Une erreur est survenue';

    if (error.response?.status !== 401) {
      toast.error(message);
    }

    return Promise.reject(error);
  }
);

export default api;

// API helper functions
export const catalogApi = {
  getAll: (params?: Record<string, unknown>) => api.get('/catalog', { params }),
  getFeatured: () => api.get('/catalog/featured'),
  getGenres: () => api.get('/catalog/genres'),
  getStats: () => api.get('/catalog/stats'),
  getById: (id: string) => api.get(`/catalog/${id}`),
  getWatchUrl: (id: string) => api.get(`/catalog/${id}/watch`),
};

export const paymentApi = {
  create: (data: { email: string; password?: string; planType: string; platform: string }) =>
    api.post('/payments/create', data),
  getStatus: (invoiceId: string) => api.get(`/payments/${invoiceId}/status`),
  getPlans: () => api.get('/payments/plans'),
  getPlatforms: () => api.get('/payments/platforms'),
};

export const userApi = {
  getProfile: () => api.get('/users/profile'),
  getPayments: () => api.get('/users/payments'),
  getSubscription: () => api.get('/users/subscription'),
  changePlatform: (platform: string) => api.put('/users/platform', { platform }),
  deleteAccount: (confirmEmail: string) => api.delete('/users/account', { data: { confirmEmail } }),
};

export const adminApi = {
  getDashboard: () => api.get('/admin/dashboard'),
  getUsers: (params?: Record<string, unknown>) => api.get('/admin/users', { params }),
  getUserById: (id: string) => api.get(`/admin/users/${id}`),
  extendSubscription: (id: string, days: number) => api.put(`/admin/users/${id}/extend`, { days }),
  revokeSubscription: (id: string) => api.put(`/admin/users/${id}/revoke`),
  syncCatalog: () => api.post('/admin/catalog/sync'),
  getSyncLogs: () => api.get('/admin/catalog/logs'),
  getPayments: (params?: Record<string, unknown>) => api.get('/admin/payments', { params }),
  getSettings: () => api.get('/admin/settings'),
  updateSettings: (settings: Record<string, string>) => api.put('/admin/settings', settings),
  getHealth: () => api.get('/admin/health'),
};
