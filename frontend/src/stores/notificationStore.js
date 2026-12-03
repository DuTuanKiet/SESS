import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { notificationService } from '@/services/notificationService';
import httpClient from '@/services/http/httpClient';
import { getSessionUserId } from '@/stores/sessionAuth';

const DEFAULT_PAGE_SIZE = 20;

// Chuẩn hóa bản ghi thông báo để tương thích với cấu trúc Backend (content/link/_id) lẫn legacy (message/actionUrl/id)
function normalizeNotification(notification) {
  return {
    ...notification,
    id: String(notification.id ?? notification._id ?? ''),
    title: notification.title || 'Thông báo hệ thống',
    message: notification.message ?? notification.content ?? '',
    content: notification.content ?? notification.message ?? '',
    type: notification.type || 'info',
    // Đã đọc nếu BẤT KỲ trường nào (isRead mới / read cũ) === true.
    isRead: notification.isRead === true || notification.read === true,
    targetUrl: notification.targetUrl ?? notification.actionUrl ?? notification.link ?? '',
  };
}

export const useNotificationStore = defineStore('notification', () => {
  const notifications = ref([]);
  const unreadCount = ref(0);
  const isLoading = ref(false);
  const isUpdating = ref(false);
  const activeFilter = ref('all');
  const error = ref(null);
  const pagination = ref({
    page: 1,
    limit: DEFAULT_PAGE_SIZE,
    totalItems: 0,
    totalPages: 0,
  });
  let latestFetchId = 0;
  let sessionGeneration = 0;
  const loadedUserId = ref('');
  const hasInitialLoaded = ref(false);

  // Lọc an toàn phía FE: tab 'unread' chỉ trả về bản ghi chưa đọc (lọc cả 2 trường cũ-mới).
  const filteredNotifications = computed(() => {
    if (activeFilter.value === 'unread') {
      return notifications.value.filter((item) => !item.isRead);
    }
    return notifications.value;
  });
  const hasMore = computed(() => pagination.value.page < pagination.value.totalPages);

  async function fetchNotifications({ page = 1, append = false, background = false } = {}) {
    const fetchId = ++latestFetchId;
    if (!background) { isLoading.value = true; error.value = null; }

    try {
      const priorPage = pagination.value.page;
      const priorLimit = pagination.value.limit;
      const limit = background ? Math.min(100, priorPage * priorLimit) : priorLimit;
      const response = await notificationService.getNotifications({
        status: activeFilter.value,
        page,
        limit,
      });
      if (fetchId !== latestFetchId) return notifications.value;

      const payload = response?.data && !Array.isArray(response.data) ? response.data : response;
      const rawList = Array.isArray(response?.data)
        ? response.data
        : Array.isArray(payload?.notifications)
          ? payload.notifications
          : [];
      const fetchedNotifications = rawList.map(normalizeNotification);

      if (append) {
        const existingIds = new Set(notifications.value.map((item) => item.id));
        notifications.value = [
          ...notifications.value,
          ...fetchedNotifications.filter((item) => !existingIds.has(item.id)),
        ];
      } else {
        notifications.value = background && priorPage * priorLimit > limit
          ? [...fetchedNotifications, ...notifications.value.slice(limit).filter(item => !fetchedNotifications.some(fresh => fresh.id === item.id))]
          : fetchedNotifications;
      }

      const resolvedUnread = payload?.unreadCount ?? response?.unreadCount;
      unreadCount.value = Number.isFinite(Number(resolvedUnread))
        ? Number(resolvedUnread)
        : fetchedNotifications.filter((item) => !item.isRead).length;

      const pageMeta = payload?.pagination ?? response?.pagination ?? {};
      const totalItems = Number(pageMeta.totalItems ?? payload?.total ?? fetchedNotifications.length);
      const limitVal = background ? priorLimit : Number(pageMeta.limit ?? DEFAULT_PAGE_SIZE);
      pagination.value = {
        page: background ? Math.min(priorPage, Math.max(1, Math.ceil(totalItems / limitVal))) : Number(pageMeta.page ?? page),
        limit: limitVal,
        totalItems,
        totalPages: background ? Math.ceil(totalItems / limitVal) : Number(pageMeta.totalPages ?? (fetchedNotifications.length ? 1 : 0)),
      };
      return notifications.value;
    } catch (requestError) {
      if (fetchId === latestFetchId) {
        error.value = 'Không thể tải danh sách thông báo. Vui lòng thử lại.';
      }
      console.error('[NotificationStore] Fetch error:', requestError);
      return [];
    } finally {
      if (fetchId === latestFetchId) isLoading.value = false;
    }
  }

  async function setFilter(filter) {
    if (!['all', 'unread'].includes(filter) || filter === activeFilter.value) return;

    activeFilter.value = filter;
    notifications.value = [];
    pagination.value = { page: 1, limit: DEFAULT_PAGE_SIZE, totalItems: 0, totalPages: 0 };
    return fetchNotifications();
  }

  async function loadMore() {
    if (isLoading.value || !hasMore.value) return;
    return fetchNotifications({ page: pagination.value.page + 1, append: true });
  }

  async function markAsRead(id) {
    const target = notifications.value.find((notification) => notification.id === id);
    if (!target || target.isRead) return true;
    if (isUpdating.value) return false;

    const generation = sessionGeneration;
    const previousUnreadCount = unreadCount.value;
    isUpdating.value = true;
    target.isRead = true;
    unreadCount.value = Math.max(0, previousUnreadCount - 1);

    try {
      const response = await notificationService.markAsRead(id);
      if (generation !== sessionGeneration) return false;
      error.value = null;
      const serverUnreadCount = response?.data?.unreadCount ?? response?.unreadCount;
      if (serverUnreadCount !== undefined && Number.isFinite(Number(serverUnreadCount))) {
        unreadCount.value = Number(serverUnreadCount);
      }
      if (activeFilter.value === 'unread') {
        notifications.value = [];
        pagination.value = { page: 1, limit: DEFAULT_PAGE_SIZE, totalItems: 0, totalPages: 0 };
        await fetchNotifications();
      }
      return true;
    } catch (requestError) {
      if (generation !== sessionGeneration) return false;
      target.isRead = false;
      unreadCount.value = previousUnreadCount;
      error.value = 'Không thể cập nhật trạng thái thông báo. Vui lòng thử lại.';
      console.error('[NotificationStore] Mark read error:', requestError);
      return false;
    } finally {
      if (generation === sessionGeneration) isUpdating.value = false;
    }
  }

  async function markAllAsRead() {
    if (unreadCount.value === 0) return true;
    if (isUpdating.value) return false;

    const generation = sessionGeneration;
    const previousState = notifications.value.map(({ id, isRead }) => ({ id, isRead }));
    const previousUnreadCount = unreadCount.value;
    isUpdating.value = true;
    notifications.value = notifications.value.map((notification) => ({ ...notification, isRead: true }));
    unreadCount.value = 0;

    try {
      const response = await notificationService.markAllAsRead();
      if (generation !== sessionGeneration) return false;
      error.value = null;
      const serverUnreadCount = response?.data?.unreadCount ?? response?.unreadCount;
      if (serverUnreadCount !== undefined && Number.isFinite(Number(serverUnreadCount))) {
        unreadCount.value = Number(serverUnreadCount);
      }
      if (activeFilter.value === 'unread') {
        notifications.value = [];
        pagination.value = { page: 1, limit: DEFAULT_PAGE_SIZE, totalItems: 0, totalPages: 0 };
      }
      return true;
    } catch (requestError) {
      if (generation !== sessionGeneration) return false;
      notifications.value = notifications.value.map((notification) => {
        const previous = previousState.find((item) => item.id === notification.id);
        return previous ? { ...notification, isRead: previous.isRead } : notification;
      });
      unreadCount.value = previousUnreadCount;
      error.value = 'Không thể đánh dấu đã đọc tất cả. Vui lòng thử lại.';
      console.error('[NotificationStore] Mark all read error:', requestError);
      return false;
    } finally {
      if (generation === sessionGeneration) isUpdating.value = false;
    }
  }

  function clear() {
    sessionGeneration += 1;
    latestFetchId += 1;
    loadedUserId.value = '';
    hasInitialLoaded.value = false;
    notifications.value = [];
    unreadCount.value = 0;
    isLoading.value = false;
    isUpdating.value = false;
    activeFilter.value = 'all';
    error.value = null;
    pagination.value = { page: 1, limit: DEFAULT_PAGE_SIZE, totalItems: 0, totalPages: 0 };
  }

  // Giữ nguyên dữ liệu thông báo khi Navbar remount giữa các Layout của cùng một người dùng
  async function syncUserSession(userId) {
    const normalizedId = String(userId || '');
    if (!normalizedId) {
      clear();
      return;
    }
    if (loadedUserId.value !== normalizedId) {
      clear();
      loadedUserId.value = normalizedId;
      hasInitialLoaded.value = true;
      await fetchNotifications();
      return;
    }
    if (!hasInitialLoaded.value && !isLoading.value) {
      hasInitialLoaded.value = true;
      await fetchNotifications();
    }
  }

  function startRealtime(userId) {
    const controller = new AbortController();
    const sessionMatches = () => !controller.signal.aborted && getSessionUserId() === userId;
    let refreshTimer;
    let retryTimer;
    let fallbackTimer;
    let retryDelay = 1000;
    let lastEventId = '';
    const refresh = () => {
      if (!sessionMatches() || refreshTimer) return;
      refreshTimer = setTimeout(() => {
        refreshTimer = undefined;
        if (!sessionMatches()) return;
        if (isLoading.value || isUpdating.value) refresh();
        else void fetchNotifications({ background: true });
      }, 250);
    };

    async function connect() {
      if (!sessionMatches()) return;
      try {
        const response = await httpClient.get('/notifications/events', {
          adapter: 'fetch', responseType: 'stream', timeout: 0, signal: controller.signal,
        });
        if (!sessionMatches()) return;
        clearInterval(fallbackTimer);
        fallbackTimer = undefined;
        retryDelay = 1000;
        refresh();
        const reader = response.data.pipeThrough(new TextDecoderStream()).getReader();
        let pending = '';
        try {
          while (sessionMatches()) {
            const { done, value } = await reader.read();
            if (done || !sessionMatches()) break;
            pending += value;
            let end = pending.indexOf('\n\n');
            while (end !== -1) {
              const frame = pending.slice(0, end);
              pending = pending.slice(end + 2);
              if (frame.includes('event: notifications.changed')) {
                const id = frame.split('\n').find(line => line.startsWith('id: '))?.slice(4);
                if (!id || id !== lastEventId) refresh();
                lastEventId = id;
              }
              end = pending.indexOf('\n\n');
            }
            if (pending.length > 8192) break;
          }
        } finally {
          await reader.cancel().catch(() => {});
        }
      } catch (requestError) {
        if (requestError.response?.status === 403 && sessionMatches()) clear();
      }
      if (!sessionMatches()) return;
      if (!fallbackTimer) fallbackTimer = setInterval(refresh, 20_000);
      retryTimer = setTimeout(connect, retryDelay);
      retryDelay = Math.min(retryDelay * 2, 20_000);
    }

    window.addEventListener('focus', refresh);
    window.addEventListener('online', refresh);
    void connect();
    return () => {
      controller.abort();
      clearTimeout(refreshTimer);
      clearTimeout(retryTimer);
      clearInterval(fallbackTimer);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('online', refresh);
    };
  }

  return {
    notifications,
    unreadCount,
    isLoading,
    isUpdating,
    activeFilter,
    error,
    pagination,
    filteredNotifications,
    hasMore,
    fetchNotifications,
    setFilter,
    loadMore,
    markAsRead,
    markAllAsRead,
    clear,
    syncUserSession,
    startRealtime,
  };
});
