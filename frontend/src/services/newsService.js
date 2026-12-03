import { onMounted, onUnmounted } from 'vue';
import httpClient from './http/httpClient';

export const newsService = {
  async getNews(params = {}) {
    const res = await httpClient.get('/news', { params });
    return res.data;
  },
  async getNewsById(id) {
    const res = await httpClient.get(`/news/${id}`);
    return res.data;
  },
};

const listeners = new Set();
let connection;
let lastEventId;
let refreshScheduled = false;

function scheduleRefresh() {
  if (refreshScheduled) return;
  refreshScheduled = true;
  queueMicrotask(() => {
    refreshScheduled = false;
    for (const refresh of listeners) void refresh();
  });
}

function connect() {
  if (!listeners.size || connection || typeof EventSource === 'undefined') return;
  const base = httpClient.defaults.baseURL.replace(/\/$/, '');
  connection = new EventSource(base + '/news/events');
  connection.addEventListener('open', scheduleRefresh);
  connection.addEventListener('news.changed', (event) => {
    if (event.lastEventId && event.lastEventId === lastEventId) return;
    lastEventId = event.lastEventId;
    scheduleRefresh();
  });
}

function disconnect() {
  connection?.close();
  connection = undefined;
  lastEventId = undefined;
}

export function usePublicNewsRefresh(refresh) {
  onMounted(() => {
    listeners.add(refresh);
    void refresh();
    if (listeners.size === 1) {
      window.addEventListener('online', scheduleRefresh);
      window.addEventListener('focus', scheduleRefresh);
      window.addEventListener('pagehide', disconnect);
      window.addEventListener('pageshow', connect);
    }
    connect();
  });
  onUnmounted(() => {
    listeners.delete(refresh);
    if (listeners.size) return;
    disconnect();
    window.removeEventListener('online', scheduleRefresh);
    window.removeEventListener('focus', scheduleRefresh);
    window.removeEventListener('pagehide', disconnect);
    window.removeEventListener('pageshow', connect);
  });
}
