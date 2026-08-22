import axios from 'axios';

export const apiClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('dsa_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('dsa_token');
      // Force page reload to clear context state and redirect to login
      window.location.href = '/login';
    }
    return Promise.reject(
      error.response?.data?.error || {
        code: 'INTERNAL_ERROR',
        message: error.message || 'Something went wrong',
      }
    );
  }
);
