import axios from 'axios';
import { getAccessToken, getRefreshToken, setAccessToken, setRefreshToken, clearSessionAuth, getSessionUserId, hasSessionConflict } from '@/stores/sessionAuth';

const httpClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1',
  timeout: 15000,
});

let pendingRefresh;

async function refreshAccess(refreshToken, userId) {
  try {
    const { data } = await axios.post(`${httpClient.defaults.baseURL}/auth/refresh-token`, { refreshToken }, { timeout: 15000 });
    const payload = data?.data;
    const accessToken = payload?.accessToken || data?.accessToken || payload?.tokens?.accessToken;
    const nextRefresh = payload?.tokens?.refreshToken || payload?.refreshToken || data?.refreshToken;
    if (getRefreshToken() !== refreshToken || getSessionUserId() !== userId || hasSessionConflict()) {
      throw new axios.CanceledError('Session changed during refresh');
    }
    if (!accessToken) throw new Error('No access token in refresh response');
    setAccessToken(accessToken);
    if (nextRefresh) setRefreshToken(nextRefresh);
  } catch (error) {
    if (getRefreshToken() === refreshToken && getSessionUserId() === userId && !hasSessionConflict()) {
      clearSessionAuth();
      if (typeof window !== 'undefined') window.location.href = '/auth/login';
    }
    throw error;
  }
}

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
  config._sessionUserId = userId;
  if (userId) {
    config.headers = config.headers || {};
    config.headers['X-User-Id'] = userId;
  }
  return config;
});

httpClient.interceptors.response.use(
  (response) => {
    if (response.config._sessionUserId !== getSessionUserId()) {
      throw new axios.CanceledError('Session changed before response');
    }
    return response;
  },
  async (error) => {
    const originalRequest = error.config || {};

    if (hasSessionConflict()) {
      clearSessionAuth();
      if (typeof window !== 'undefined') window.location.href = '/auth/login';
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && !originalRequest._retry && !isAuthEndpoint(originalRequest.url)) {
      originalRequest._retry = true;

      const userId = getSessionUserId();
      if (originalRequest._sessionUserId !== userId) throw new axios.CanceledError('Session changed before refresh');
      const refreshToken = getRefreshToken();
      if (refreshToken) {
        const sentAuthorization = originalRequest.headers?.Authorization;
        const currentToken = getAccessToken();
        if (!currentToken || !sentAuthorization || sentAuthorization === `Bearer ${currentToken}`) {
          if (pendingRefresh?.token !== refreshToken) {
            const entry = { token: refreshToken };
            entry.promise = refreshAccess(refreshToken, userId).finally(() => {
              if (pendingRefresh === entry) pendingRefresh = undefined;
            });
            pendingRefresh = entry;
          }
          await pendingRefresh.promise;
        }
        if (!getAccessToken() || getSessionUserId() !== userId) throw new axios.CanceledError('Session changed before retry');
        return httpClient(originalRequest);
      } else {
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
