import axios from 'axios';
import { getAccessToken, getRefreshToken, setAccessToken, setRefreshToken, clearSessionAuth, getSessionUserId, hasSessionConflict } from '@/stores/sessionAuth';

const httpClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1',
  timeout: 15000,
});

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

const isAuthEndpoint = (url) => {
  if (!url) return false;
  const normalized = url.replace(/^\/+/, '');
  return normalized.startsWith('auth/login') || normalized.startsWith('auth/refresh-token');
};

httpClient.interceptors.request.use((config) => {
  if (hasSessionConflict()) {
    clearSessionAuth();
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/auth')) {
      window.location.href = '/auth/login';
    }
    const sessionConflictError = new Error('SESSION_CONFLICT');
    Object.assign(sessionConflictError, { code: 'ERR_CANCELED', __SESSION_CONFLICT__: true });
    return Promise.reject(sessionConflictError);
  }
  const token = getAccessToken();
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  const userId = getSessionUserId();
  if (userId) {
    config.headers = config.headers || {};
    config.headers['X-User-Id'] = userId;
  }
  return config;
});

httpClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config || {};

    if (hasSessionConflict()) {
      clearSessionAuth();
      if (typeof window !== 'undefined') window.location.href = '/auth/login';
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && !originalRequest._retry && !isAuthEndpoint(originalRequest.url)) {
      originalRequest._retry = true;

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers = originalRequest.headers || {};
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return httpClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      isRefreshing = true;

      const refreshToken = getRefreshToken();
      if (refreshToken) {
        try {
          const res = await axios.post(`${httpClient.defaults.baseURL}/auth/refresh-token`, {
            refreshToken,
          });
          const accessToken = res.data?.data?.accessToken || res.data?.accessToken || res.data?.data?.tokens?.accessToken;
          const newRefreshToken = res.data?.data?.tokens?.refreshToken || res.data?.data?.refreshToken || res.data?.refreshToken;
          if (accessToken) {
            setAccessToken(accessToken);
            if (newRefreshToken) setRefreshToken(newRefreshToken);
            processQueue(null, accessToken);
            originalRequest.headers = originalRequest.headers || {};
            originalRequest.headers.Authorization = `Bearer ${accessToken}`;
            return httpClient(originalRequest);
          }
          throw new Error('No access token in refresh response');
        } catch (refreshError) {
          processQueue(refreshError, null);
          clearSessionAuth();
          if (typeof window !== 'undefined') window.location.href = '/auth/login';
          return Promise.reject(refreshError);
        } finally {
          isRefreshing = false;
        }
      } else {
        isRefreshing = false;
        clearSessionAuth();
      }
    }

    if (!error.__i18nPatched && error.message) {
      const msg = String(error.message);
      const status = error.response?.status;
      const code = error.code;
      if (status >= 500 || /Request failed with status code 5\d\d/i.test(msg)) {
        error.message = 'Hệ thống đang tạm thời gián đoạn, vui lòng thử lại sau ít phút.';
      } else if (code === 'ERR_NETWORK' || /Network Error/i.test(msg)) {
        error.message = 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng.';
      } else if (code === 'ECONNABORTED' || /timeout/i.test(msg)) {
        error.message = 'Yêu cầu quá thời gian chờ, vui lòng thử lại.';
      }
      error.__i18nPatched = true;
    }

    return Promise.reject(error);
  }
);

export { httpClient };
export default httpClient;
