<template>
  <div class="font-sans bg-[#F1F5F9] min-h-[75vh]">
    <!-- 1. ĐẦU TRANG GỌN (hàng tiêu đề phẳng) -->
    <header class="bg-gradient-to-r from-[#E2ECFE] via-[#EDF4FF] to-[#DFEAFC] border-b border-blue-200/80 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.06)]">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-3">
        <div class="flex items-baseline gap-2.5 min-w-0">
          <h1 class="text-xl font-semibold text-[#0F2A4A] truncate">Thông báo</h1>
          <span
            v-if="notificationStore.unreadCount > 0"
            class="text-sm font-medium text-[#1D4E89] tabular-nums shrink-0"
          >
            ({{ notificationStore.unreadCount }} chưa đọc)
          </span>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          <button
            type="button"
            :disabled="notificationStore.isLoading"
            @click="handleRefresh"
            class="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw class="w-4 h-4" :class="{ 'animate-spin': notificationStore.isLoading }" />
            <span>Làm mới</span>
          </button>

          <button
            v-if="notificationStore.unreadCount > 0"
            type="button"
            :disabled="notificationStore.isLoading || notificationStore.isUpdating"
            @click="handleMarkAllRead"
            class="inline-flex items-center gap-1.5 rounded-md bg-[#1D4E89] px-3 py-1.5 text-sm font-medium text-white transition hover:bg-[#163f70] cursor-pointer disabled:opacity-60"
          >
            <CheckCheck class="w-4 h-4" />
            <span>Đánh dấu tất cả đã đọc</span>
          </button>
        </div>
      </div>
    </header>

    <!-- 2. KHUNG HỘP THƯ 2 CỘT -->
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <!-- Lỗi tải dữ liệu -->
      <div
        v-if="notificationStore.error"
        role="alert"
        class="mb-4 flex items-center justify-between gap-3 rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700"
      >
        <div class="flex items-center gap-2">
          <AlertTriangle class="w-4 h-4 shrink-0" />
          <span>{{ notificationStore.error }}</span>
        </div>
        <button type="button" @click="handleRefresh" class="text-xs font-semibold underline underline-offset-2 shrink-0 cursor-pointer">
          Thử lại
        </button>
      </div>

      <div class="rounded-lg border border-slate-200 bg-white overflow-hidden grid grid-cols-1 lg:grid-cols-[38%_62%] divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <!-- CỘT TRÁI: DANH SÁCH -->
        <section class="flex flex-col min-h-0 lg:max-h-[calc(100vh-13rem)]">
          <!-- Thanh tab phẳng -->
          <div class="flex items-center gap-5 px-4 border-b border-slate-200 bg-white">
            <button
              type="button"
              @click="handleFilterChange('all')"
              class="px-0.5 py-3 text-sm border-b-2 -mb-px transition-colors cursor-pointer"
              :class="notificationStore.activeFilter === 'all'
                ? 'border-[#0F2A4A] text-[#0F2A4A] font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-700'"
            >
              Tất cả ({{ notificationStore.notifications.length }})
            </button>
            <button
              type="button"
              @click="handleFilterChange('unread')"
              class="px-0.5 py-3 text-sm border-b-2 -mb-px transition-colors cursor-pointer"
              :class="notificationStore.activeFilter === 'unread'
                ? 'border-[#0F2A4A] text-[#0F2A4A] font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-700'"
            >
              Chưa đọc ({{ notificationStore.unreadCount }})
            </button>
          </div>

          <!-- Trạng thái trống -->
          <div v-if="visibleNotifications.length === 0" class="flex-1 flex flex-col items-center justify-center text-center px-6 py-12">
            <div class="w-11 h-11 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
              <Inbox class="w-5 h-5" />
            </div>
            <p class="text-sm text-slate-600">
              {{ notificationStore.activeFilter === 'unread' ? 'Bạn đã xem hết tất cả thông báo.' : 'Chưa có thông báo nào.' }}
            </p>
            <button
              v-if="notificationStore.activeFilter === 'unread'"
              type="button"
              @click="handleFilterChange('all')"
              class="mt-2 text-xs font-medium text-[#1D4E89] hover:underline cursor-pointer"
            >
              Xem tất cả thông báo
            </button>
          </div>

          <!-- Danh sách dòng phẳng -->
          <div v-else class="flex-1 overflow-y-auto">
            <button
              v-for="item in visibleNotifications"
              :key="item.id"
              type="button"
              @click="handleSelectNotification(item)"
              class="w-full text-left px-4 py-3 border-b border-slate-100 flex items-start gap-3 transition-colors cursor-pointer relative"
              :class="[
                item.id === selectedNotification?.id
                  ? 'bg-slate-100/90 border-l-2 border-l-[#1D4E89] pl-[14px]'
                  : item.isRead
                    ? 'bg-white hover:bg-slate-50'
                    : 'bg-[#F0F6FF] hover:bg-[#e7f0ff]',
              ]"
            >
              <div class="flex-1 min-w-0">
                <h4
                  class="text-sm leading-snug line-clamp-2"
                  :class="item.isRead ? 'font-medium text-slate-700' : 'font-semibold text-slate-900'"
                >
                  {{ item.title }}
                </h4>
                <p class="mt-0.5 text-xs text-slate-500 line-clamp-1">
                  {{ item.message || item.content }}
                </p>
                <p class="mt-1 text-[11px] text-slate-400 truncate">
                  {{ getGroupLabel(item.type) }} · {{ formatRelativeTime(item.createdAt) }}
                </p>
              </div>
              <span
                v-if="!item.isRead"
                class="mt-1.5 w-2 h-2 rounded-full bg-[#1D4E89] shrink-0"
                title="Chưa đọc"
              ></span>
            </button>

            <div v-if="notificationStore.hasMore" class="p-3 text-center">
              <button
                type="button"
                :disabled="notificationStore.isLoading"
                @click="notificationStore.loadMore()"
                class="text-xs font-medium text-[#1D4E89] hover:underline cursor-pointer disabled:text-slate-400"
              >
                {{ notificationStore.isLoading ? 'Đang tải...' : 'Tải thêm thông báo' }}
              </button>
            </div>
          </div>
        </section>

        <!-- CỘT PHẢI: KHUNG ĐỌC CHI TIẾT -->
        <section class="flex flex-col min-h-[320px] lg:max-h-[calc(100vh-13rem)] lg:overflow-y-auto">
          <template v-if="selectedNotification">
            <!-- Phần đầu thư -->
            <div class="px-6 pt-6 pb-4 border-b border-slate-200">
              <h2 class="text-lg font-semibold text-[#0F2A4A] leading-snug">
                {{ selectedNotification.title }}
              </h2>
              <div class="mt-3 flex flex-wrap items-start justify-between gap-3">
                <div class="min-w-0">
                  <p class="text-sm font-medium text-slate-700">Ban Tổ chức SESS-CTUT</p>
                  <p class="text-xs text-slate-400">Trường ĐH Kỹ thuật - Công nghệ Cần Thơ</p>
                </div>
                <div class="text-right shrink-0">
                  <p class="text-xs text-slate-500 tabular-nums">{{ formatVnTime(selectedNotification.createdAt) }}</p>
                  <span class="mt-1 inline-block rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500">
                    {{ getClassificationLabel(selectedNotification.type) }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Thân thư -->
            <article class="px-6 py-6 flex-1">
              <p class="whitespace-pre-line text-[14.5px] leading-7 text-slate-700">
                {{ selectedNotification.content || selectedNotification.message || 'Không có nội dung chi tiết.' }}
              </p>
            </article>

            <!-- Chân thư -->
            <div class="px-6 py-3 border-t border-slate-200 flex items-center justify-end">
              <button
                v-if="!selectedNotification.isRead"
                type="button"
                :disabled="notificationStore.isUpdating"
                @click="handleMarkSingleRead(selectedNotification.id)"
                class="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 cursor-pointer disabled:opacity-60"
              >
                <CheckCheck class="w-4 h-4" />
                <span>Đánh dấu đã đọc</span>
              </button>
              <span v-else class="text-xs text-slate-400">
                {{ selectedNotification.readAt ? `Đã xem lúc ${formatVnTime(selectedNotification.readAt)}` : 'Đã đọc' }}
              </span>
            </div>
          </template>

          <template v-else>
            <div class="flex-1 flex flex-col items-center justify-center text-center px-6 py-12">
              <div class="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                <Bell class="w-5 h-5" />
              </div>
              <p class="text-sm font-medium text-slate-600">Chọn một thông báo để xem chi tiết</p>
              <p class="mt-1 text-xs text-slate-400 max-w-xs">
                Nhấn vào một dòng ở danh sách bên trái để đọc toàn bộ nội dung.
              </p>
            </div>
          </template>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup>
/**
 * Trang Thông báo dành cho Sinh viên (/student/notifications).
 * Hộp thư 2 cột theo phong cách cổng thông tin điện tử; hỗ trợ lọc đã đọc/chưa đọc.
 */
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  Inbox,
  RefreshCw,
} from 'lucide-vue-next';
import { useNotificationStore } from '@/stores/notificationStore';
import { useToastStore } from '@/stores/toast';

const route = useRoute();
const router = useRouter();
const notificationStore = useNotificationStore();
const toastStore = useToastStore();

const selectedId = ref(String(route.query.id || ''));

// Danh sách hiển thị theo tab hiện tại (đã lọc an toàn ở store).
const visibleNotifications = computed(() => notificationStore.filteredNotifications);

// Chi tiết chỉ bám theo danh sách đang hiển thị -> không treo nội dung cũ khi tab rỗng.
const selectedNotification = computed(() => {
  const list = visibleNotifications.value;
  if (list.length === 0) return null;
  if (selectedId.value) {
    const matched = list.find((item) => item.id === selectedId.value);
    if (matched) return matched;
  }
  return list[0] || null;
});

async function handleSelectNotification(item) {
  if (!item?.id) return;
  selectedId.value = item.id;
  router.replace({ name: 'student-notifications', query: { id: item.id } });
  if (!item.isRead) {
    await notificationStore.markAsRead(item.id);
  }
}

async function handleMarkSingleRead(id) {
  if (!id) return;
  await notificationStore.markAsRead(id);
}

async function handleFilterChange(filter) {
  await notificationStore.setFilter(filter);
}

async function handleRefresh() {
  await notificationStore.fetchNotifications({ page: 1 });
}

async function handleMarkAllRead() {
  const isSuccess = await notificationStore.markAllAsRead();
  if (isSuccess) {
    toastStore.add({
      message: 'Đã đánh dấu tất cả thông báo là đã đọc.',
      type: 'success',
      duration: 3000,
    });
  }
}

function getClassificationLabel(type) {
  switch (type) {
    case 'deadline':
      return 'Lịch trình & thời hạn';
    case 'warning':
    case 'cancellation':
      return 'Nhắc hạn';
    case 'error':
      return 'Khẩn & bổ sung';
    case 'success':
    case 'review':
      return 'Phê duyệt';
    case 'project':
      return 'Cập nhật đề tài';
    case 'competition':
      return 'Cuộc thi';
    case 'invitation':
      return 'Lời mời tham gia';
    case 'feedback':
      return 'Phản hồi cố vấn';
    case 'info':
    case 'system':
    default:
      return 'Thông báo chính thức';
  }
}

// Nhãn nhóm ngắn gọn hiển thị ở dòng phụ.
function getGroupLabel(type) {
  switch (type) {
    case 'deadline':
    case 'warning':
    case 'cancellation':
      return 'Nhắc hạn';
    case 'success':
    case 'review':
      return 'Phê duyệt';
    case 'invitation':
      return 'Lời mời';
    case 'feedback':
      return 'Phản hồi';
    case 'project':
      return 'Đề tài';
    case 'competition':
      return 'Cuộc thi';
    default:
      return 'Hệ thống';
  }
}

// Định dạng giờ VN: "01:19 · 29/11/2026".
function formatVnTime(dateString) {
  if (!dateString) return '—';
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return '—';
  const time = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  const date = d.toLocaleDateString('vi-VN');
  return `${time} · ${date}`;
}

function formatRelativeTime(dateString) {
  if (!dateString) return '';
  const past = new Date(dateString).getTime();
  if (Number.isNaN(past)) return '';
  const diffMs = Date.now() - past;
  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 60) return 'Vừa xong';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} ngày trước`;
  return new Date(dateString).toLocaleDateString('vi-VN');
}

async function syncNotificationSelection(queryId) {
  if (queryId) {
    selectedId.value = String(queryId);
    // Nếu tab 'unread' không chứa tin vừa click, chuyển về 'all' để luôn hiển thị chi tiết.
    if (notificationStore.activeFilter === 'unread') {
      await notificationStore.setFilter('all');
    }
  }
  if (notificationStore.notifications.length === 0 && !notificationStore.isLoading) {
    await notificationStore.fetchNotifications({ page: 1 });
  }
  const target = notificationStore.notifications.find((item) => item.id === selectedId.value);
  if (target && !target.isRead) {
    await notificationStore.markAsRead(target.id);
  }
}

watch(
  () => route.query.id,
  (newId) => {
    if (newId) syncNotificationSelection(newId);
  },
);

onMounted(() => {
  syncNotificationSelection(route.query.id);
});
</script>