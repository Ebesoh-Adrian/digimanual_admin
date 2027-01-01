import axios, { InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/lib/stores/authStore';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let isRefreshing = false;
let failedQueue: Array<{ resolve: (value: unknown) => void; reject: (reason?: unknown) => void }> = [];

function processQueue(error: unknown, token: string | null) {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(token);
  });
  failedQueue = [];
}

// A 401 from these means a wrong password or code, not an expired session.
const SIGN_IN_PATHS = ['/auth/login', '/auth/verify-2fa'];

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;

    const isSignIn = SIGN_IN_PATHS.includes(original?.url ?? '');

    if (error.response?.status === 401 && !isSignIn && !original._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          original.headers.Authorization = `Bearer ${token}`;
          return api(original);
        });
      }

      original._retry = true;
      isRefreshing = true;

      const refreshToken = typeof window !== 'undefined'
        ? localStorage.getItem('digimanual_refresh_token')
        : null;

      if (!refreshToken) {
        isRefreshing = false;
        useAuthStore.getState().logout();
        if (typeof window !== 'undefined') window.location.href = '/login';
        return Promise.reject(error);
      }

      try {
        const { data } = await axios.post(
          `${process.env.NEXT_PUBLIC_API_URL}/auth/refresh`,
          { refreshToken }
        );
        const newToken: string = data.data.accessToken;
        const newRefresh: string = data.data.refreshToken;

        useAuthStore.getState().setAccessToken(newToken);
        if (typeof window !== 'undefined') {
          localStorage.setItem('digimanual_refresh_token', newRefresh);
        }

        original.headers.Authorization = `Bearer ${newToken}`;
        processQueue(null, newToken);
        return api(original);
      } catch (refreshError) {
        processQueue(refreshError, null);
        // Only a refusal ends the session. An outage must not sign the admin out.
        const status = axios.isAxiosError(refreshError) ? refreshError.response?.status : undefined;
        if (status === 400 || status === 401) {
          useAuthStore.getState().logout();
          if (typeof window !== 'undefined') window.location.href = '/login';
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;
