<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useToastStore } from '@/stores/toast';
import { evaluatorService } from '@/services/evaluatorService';
import { Clock, CheckCircle, AlertCircle, RefreshCw } from 'lucide-vue-next';

const router = useRouter();
const toastStore = useToastStore();

const notifications = ref([]);
const isLoading = ref(false);
const error = ref('');

const unreadCount = computed(() => notifications.value.filter((n) => !n.isRead).length);

function getVariant(type) {
  if (type === 'warning') return 'deadline';
  if (type === 'error') return 'urgent';
  if (type === 'success') return 'success';
  return 'system';
}

function getVariantClass(type) {
  return `notif-card--${getVariant(type)}`;
}

function getTagClass(type) {
  return `notif-type-tag--${getVariant(type)}`;
}

function getClassificationLabel(type) {
  switch (type) {
    case 'deadline':
    case 'warning':
      return 'Lịch trình & Cảnh báo';
    case 'error':
      return 'Khẩn & Yêu cầu bổ sung';
    case 'success':
      return 'Phê duyệt & Hoàn tất';
    default:
      return 'Thông báo chính thức';
  }
}

function formatTime(createdAt) {
  if (!createdAt) return '—';
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return '—';
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffMins < 1) return 'Vừa xong';
  if (diffMins < 60) return `${diffMins} phút trước`;
  if (diffHours < 24) return `${diffHours} giờ trước`;
  if (diffDays < 7) return `${diffDays} ngày trước`;
  return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

async function loadNotifications() {
  isLoading.value = true;
  error.value = '';
  try {
    const res = await evaluatorService.getNotifications({ limit: 100 });
    const payload = res?.data || res || {};
    notifications.value = payload.notifications || payload.data || payload || [];
    if (!Array.isArray(notifications.value)) notifications.value = [];
  } catch (e) {
    error.value = e?.message || 'Không tải được danh sách thông báo.';
    toastStore.add({ message: error.value, type: 'error', duration: 5000 });
  } finally {
    isLoading.value = false;
  }
}

async function markAsRead(notification) {
  if (!notification || notification.isRead) return;
  try {
    await evaluatorService.markNotificationAsRead(notification._id);
    notification.isRead = true;
  } catch (e) {
    toastStore.add({ message: e?.message || 'Không thể đánh dấu đã đọc.', type: 'error', duration: 4000 });
  }
}

async function markAllAsRead() {
  try {
    await evaluatorService.markAllNotificationsAsRead();
    notifications.value.forEach((n) => { n.isRead = true; });
    toastStore.add({ message: 'Đã đánh dấu tất cả thông báo là đã đọc.', type: 'success', duration: 3000 });
  } catch (e) {
    toastStore.add({ message: e?.message || 'Không thể đánh dấu tất cả đã đọc.', type: 'error', duration: 5000 });
  }
}

async function goTo(notification) {
  await markAsRead(notification);
  if (!notification?.link) return;
  router.push(notification.link);
}

onMounted(loadNotifications);
</script>

<template>
  <div class="judge-notifications">
    <div class="mx-auto max-w-5xl">
      <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p class="mb-2 inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-semibold tracking-wide text-indigo-700 ring-1 ring-inset ring-indigo-200/70">Cập nhật hệ thống</p>
          <h1 class="text-2xl font-bold tracking-tight text-[#0f172a] sm:text-3xl">Thông báo</h1>
          <p class="mt-1.5 text-sm text-slate-500">Cập nhật từ Ban Tổ Chức và hệ thống SESS liên quan đến công tác chấm điểm.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <span v-if="unreadCount > 0" class="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200/70">{{ unreadCount }} chưa đọc</span>
          <button type="button" @click="loadNotifications" class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/70 bg-white px-3.5 py-2 text-sm font-semibold text-slate-600 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition hover:-translate-y-px hover:text-slate-900 hover:shadow-md"><RefreshCw class="h-4 w-4" :class="{ 'animate-spin': isLoading }" />Tải lại</button>
          <button v-if="unreadCount > 0" type="button" @click="markAllAsRead" class="inline-flex items-center rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white shadow-[0_10px_22px_-14px_rgba(79,70,229,0.8)] transition hover:-translate-y-px hover:bg-indigo-500">Đánh dấu tất cả đã đọc</button>
        </div>
      </div>

      <div v-if="error && !isLoading" role="alert" class="mb-4 flex items-start gap-3 rounded-2xl border border-red-200/70 bg-red-50/80 p-4 text-sm text-red-800"><AlertCircle class="mt-0.5 h-4 w-4 shrink-0 text-red-500" /><span>{{ error }}</span></div>

      <div v-if="isLoading && notifications.length === 0" class="flex flex-col items-center justify-center rounded-2xl border border-slate-200/60 bg-white py-20 text-sm text-slate-500 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.05)]"><Clock class="mb-2 h-5 w-5 animate-spin text-indigo-500" /><span>Đang tải thông báo...</span></div>

      <div v-else-if="notifications.length === 0" class="rounded-2xl border border-slate-200/60 bg-white px-6 py-16 text-center shadow-[0_4px_20px_-4px_rgba(15,23,42,0.05)]">
        <div class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-100 to-indigo-50 text-slate-400 ring-1 ring-slate-200/70"><CheckCircle class="h-6 w-6" /></div>
        <h3 class="text-sm font-semibold text-slate-900">Không có thông báo nào</h3>
        <p class="mx-auto mt-1 max-w-md text-[13px] text-slate-500">Bạn đã xem hết thông báo hiện có hoặc chưa có cập nhật mới từ Ban Tổ Chức.</p>
      </div>

      <div v-else class="space-y-3">
        <article v-for="notif in notifications" :key="String(notif._id)" @click="goTo(notif)" class="notif-card group cursor-pointer p-4 sm:p-5" :class="[getVariantClass(notif.type), { 'notif-card--unread': !notif.isRead }]">
          <div class="flex items-start gap-3">
            <div class="min-w-0 flex-1">
              <div class="mb-1.5 flex items-start justify-between gap-2">
                <span class="notif-type-tag" :class="getTagClass(notif.type)">{{ getClassificationLabel(notif.type) }}</span>
                <span v-if="!notif.isRead" class="notif-unread-dot mt-1.5" title="Chưa đọc"></span>
              </div>
              <h3 class="text-sm font-semibold tracking-tight text-[#0B2545]" :class="notif.isRead ? '' : 'font-bold'">{{ notif.title || 'Thông báo hệ thống' }}</h3>
              <p class="mt-1 mb-2 whitespace-pre-line text-[13px] leading-relaxed text-slate-600 line-clamp-2">{{ notif.content || notif.message || '—' }}</p>
              <div class="flex items-center gap-2 text-[11px] text-slate-400 tabular-nums"><Clock class="h-3 w-3" /><span>{{ formatTime(notif.createdAt) }}</span><span v-if="notif.link" class="ml-auto font-semibold text-[#0B2545]">Mở chi tiết →</span></div>
            </div>
          </div>
        </article>
      </div>
    </div>
  </div>
</template>
