<template>
  <div class="font-sans bg-white min-h-[75vh]">
    <!-- 1. HEADER TRANG THÔNG BÁO -->
    <section class="bg-[#F1F7FF] border-b border-[#E4ECF7] py-8 lg:py-10">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div class="space-y-1.5 max-w-2xl">
          <div class="flex items-center gap-2.5 flex-wrap">
            <h1 class="text-2xl sm:text-3xl font-bold text-[#0B1F4B] tracking-tight">
              Thông báo của Bạn
            </h1>
            <span
              v-if="notificationStore.unreadCount > 0"
              class="inline-flex items-center rounded-full bg-[#1E56D9] px-2.5 py-0.5 text-xs font-semibold text-white"
            >
              {{ notificationStore.unreadCount }} chưa đọc
            </span>
          </div>
          <p class="text-sm text-[#4B5B7A] leading-relaxed">
            Theo dõi lời mời tham gia nhóm, phản hồi từ Giảng viên Cố vấn và các cập nhật đề tài khởi nghiệp.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            :disabled="notificationStore.isLoading"
            @click="handleRefresh"
            class="inline-flex items-center gap-1.5 rounded-full border border-[#C7D7F5] bg-white px-4 py-2 text-xs font-semibold text-[#0B1F4B] shadow-2xs transition hover:bg-slate-50 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': notificationStore.isLoading }" />
            <span>Tải lại</span>
          </button>

          <button
            v-if="notificationStore.unreadCount > 0"
            type="button"
            :disabled="notificationStore.isLoading || notificationStore.isUpdating"
            @click="handleMarkAllRead"
            class="inline-flex items-center gap-1.5 rounded-full bg-[#1E56D9] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#1d4ed8] cursor-pointer disabled:opacity-60"
          >
            <CheckCheck class="w-3.5 h-3.5" />
            <span>Đánh dấu tất cả đã đọc</span>
          </button>
        </div>
      </div>
    </section>

    <!-- 2. KHU VỰC NỘI DUNG CHÍNH: DANH SÁCH & CHI TIẾT THÔNG BÁO -->
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <!-- Cảnh báo lỗi khi tải dữ liệu -->
      <div
        v-if="notificationStore.error"
        role="alert"
        class="mb-6 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
      >
        <div class="flex items-center gap-2">
          <AlertTriangle class="w-4 h-4 shrink-0" />
          <span>{{ notificationStore.error }}</span>
        </div>
        <button
          type="button"
          @click="handleRefresh"
          class="text-xs font-semibold underline underline-offset-2 shrink-0 cursor-pointer"
        >
          Thử lại
        </button>
      </div>

      <!-- Loading lần đầu -->
      <div
        v-if="notificationStore.isLoading && notificationStore.notifications.length === 0"
        class="grid grid-cols-1 lg:grid-cols-12 gap-6"
      >
        <div class="lg:col-span-5 space-y-3">
          <div
            v-for="i in 4"
            :key="i"
            class="rounded-2xl border border-[#E4ECF7] bg-white p-4 animate-pulse space-y-2.5"
          >
            <div class="h-3.5 bg-slate-100 rounded w-1/3"></div>
            <div class="h-4 bg-slate-100 rounded w-3/4"></div>
            <div class="h-3 bg-slate-50 rounded w-full"></div>
          </div>
        </div>
        <div class="lg:col-span-7 rounded-2xl border border-[#E4ECF7] bg-[#F8FBFF] p-8 animate-pulse space-y-4">
          <div class="h-5 bg-slate-100 rounded w-1/4"></div>
          <div class="h-6 bg-slate-100 rounded w-2/3"></div>
          <div class="h-24 bg-slate-100 rounded w-full"></div>
        </div>
      </div>

      <!-- Bố cục Master-Detail Responsive cho Mobile, Tablet và Desktop -->
      <div v-else class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <!-- Cột Danh sách Thông báo (Desktop bên trái 5/12; Mobile/Tablet xếp dưới khung chi tiết khi đã chọn) -->
        <section
          class="lg:col-span-5 lg:order-1 rounded-2xl border border-[#E4ECF7] bg-white overflow-hidden shadow-xs"
          :class="selectedNotification ? 'order-2' : 'order-1'"
        >
          <!-- Tabs Lọc -->
          <div class="flex items-center justify-between border-b border-[#E4ECF7] bg-[#F8FBFF] px-4">
            <div class="flex items-center gap-1">
              <button
                type="button"
                @click="handleFilterChange('all')"
                class="px-3 py-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer"
                :class="
                  notificationStore.activeFilter === 'all'
                    ? 'border-[#1E56D9] text-[#1E56D9]'
                    : 'border-transparent text-[#4B5B7A] hover:text-[#0B1F4B]'
                "
              >
                Tất cả
              </button>
              <button
                type="button"
                @click="handleFilterChange('unread')"
                class="px-3 py-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5"
                :class="
                  notificationStore.activeFilter === 'unread'
                    ? 'border-[#1E56D9] text-[#1E56D9]'
                    : 'border-transparent text-[#4B5B7A] hover:text-[#0B1F4B]'
                "
              >
                <span>Chưa đọc</span>
                <span
                  v-if="notificationStore.unreadCount > 0"
                  class="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white"
                >
                  {{ notificationStore.unreadCount }}
                </span>
              </button>
            </div>
            <span class="text-[11px] text-[#4B5B7A]">
              {{ notificationStore.notifications.length }} thông báo
            </span>
          </div>

          <!-- Trạng thái trống -->
          <div
            v-if="notificationStore.notifications.length === 0"
            class="p-10 text-center"
          >
            <div class="w-12 h-12 rounded-2xl bg-[#F1F7FF] text-[#1E56D9] mx-auto flex items-center justify-center mb-3">
              <Inbox class="w-6 h-6" />
            </div>
            <h3 class="text-sm font-bold text-[#0B1F4B]">
              {{
                notificationStore.activeFilter === 'unread'
                  ? 'Không có thông báo chưa đọc'
                  : 'Chưa có thông báo nào'
              }}
            </h3>
            <p class="mt-1 text-xs text-[#4B5B7A]">
              {{
                notificationStore.activeFilter === 'unread'
                  ? 'Bạn đã đọc hết tất cả thông báo hiện tại.'
                  : 'Các cập nhật về đề tài và lời mời nhóm sẽ xuất hiện tại đây.'
              }}
            </p>
          </div>

          <!-- Danh sách các mục thông báo -->
          <div v-else class="divide-y divide-[#E4ECF7] max-h-[600px] overflow-y-auto">
            <button
              v-for="item in notificationStore.notifications"
              :key="item.id"
              type="button"
              @click="handleSelectNotification(item)"
              class="notif-card w-full text-left p-4 flex items-start gap-3 relative"
              :class="[
                getVariantClass(item.type),
                {
                  'notif-card--unread': !item.isRead,
                  'ring-1 ring-inset ring-[#0B2545]/15': selectedNotification?.id === item.id,
                },
              ]"
            >
              <div class="flex-1 min-w-0 pr-3">
                <div class="flex items-center justify-between gap-2 mb-1">
                  <span class="notif-type-tag" :class="getTagClass(item.type)">
                    {{ getClassificationLabel(item.type) }}
                  </span>
                  <span class="text-[11px] text-[#4B5B7A] shrink-0 tabular-nums">
                    {{ formatRelativeTime(item.createdAt) }}
                  </span>
                </div>
                <h4
                  class="text-xs sm:text-sm text-[#0B1F4B] truncate"
                  :class="item.isRead ? 'font-medium' : 'font-bold'"
                >
                  {{ item.title }}
                </h4>
                <p class="mt-0.5 text-xs text-[#4B5B7A] line-clamp-2 leading-relaxed">
                  {{ item.message || item.content }}
                </p>
              </div>

              <span
                v-if="!item.isRead"
                class="notif-unread-dot absolute right-3.5 top-4.5"
                title="Chưa đọc"
              ></span>
            </button>

            <div v-if="notificationStore.hasMore" class="p-3 text-center bg-slate-50/60">
              <button
                type="button"
                :disabled="notificationStore.isLoading"
                @click="notificationStore.loadMore()"
                class="text-xs font-semibold text-[#1E56D9] hover:underline cursor-pointer disabled:text-slate-400"
              >
                {{ notificationStore.isLoading ? 'Đang tải...' : 'Tải thêm thông báo' }}
              </button>
            </div>
          </div>
        </section>

        <!-- Cột Khung Chi tiết Thông báo (Desktop bên phải 7/12; Mobile/Tablet hiện trước để đọc ngay) -->
        <section
          class="lg:col-span-7 lg:order-2 rounded-2xl border border-[#E4ECF7] bg-white p-6 sm:p-8 shadow-xs min-h-[340px] flex flex-col"
          :class="selectedNotification ? 'order-1' : 'order-2'"
        >
          <template v-if="selectedNotification">
            <div class="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E4ECF7]">
              <div class="flex items-center gap-2.5">
                <span class="notif-type-tag" :class="getTagClass(selectedNotification.type)">
                  {{ getClassificationLabel(selectedNotification.type) }}
                </span>
                <span
                  class="inline-flex items-center rounded px-2.5 py-0.5 text-[11px] font-semibold"
                  :class="selectedNotification.isRead ? 'bg-slate-100 text-slate-600' : 'bg-[#F4F7FB] text-[#0B2545] border border-[#CFD8E3]'"
                >
                  {{ selectedNotification.isRead ? 'Đã đọc' : 'Chưa đọc' }}
                </span>
              </div>
              <span class="text-xs text-[#4B5B7A] tabular-nums">{{ formatDateTime(selectedNotification.createdAt) }}</span>
            </div>

            <!-- Khung văn bản thông báo chính thức -->
            <article class="py-6 flex-1">
              <div class="mx-auto max-w-xl rounded-sm border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-sm">
                <p class="text-center text-[11px] font-bold uppercase tracking-wide text-[#0B2545]">
                  TRƯỜNG ĐẠI HỌC KỸ THUẬT - CÔNG NGHỆ CẦN THƠ
                </p>
                <p class="text-center text-[11px] text-slate-600">Ban Tổ chức Cuộc thi SESS-CTUT</p>
                <div class="my-4 border-t border-[#E2E8F0]"></div>
                <div class="flex items-center justify-between gap-2">
                  <span class="notif-type-tag" :class="getTagClass(selectedNotification.type)">
                    {{ getClassificationLabel(selectedNotification.type) }}
                  </span>
                  <span class="text-[11px] text-slate-500 tabular-nums">{{ formatDateTime(selectedNotification.createdAt) }}</span>
                </div>
                <h2 class="mt-3 text-lg font-bold text-[#0B2545] leading-snug">
                  {{ selectedNotification.title }}
                </h2>
                <p class="mt-4 whitespace-pre-line text-sm text-[#334155] leading-relaxed">
                  {{ selectedNotification.content || selectedNotification.message || 'Không có nội dung chi tiết.' }}
                </p>
              </div>
            </article>

            <div class="pt-4 border-t border-[#E4ECF7] flex flex-wrap items-center justify-between gap-3">
              <button
                v-if="!selectedNotification.isRead"
                type="button"
                :disabled="notificationStore.isUpdating"
                @click="handleMarkSingleRead(selectedNotification.id)"
                class="gov-btn-secondary text-xs"
              >
                <CheckCheck class="w-3.5 h-3.5" />
                <span>Đánh dấu đã đọc</span>
              </button>
              <span v-else class="text-xs text-[#4B5B7A]">
                Bạn đã xem thông báo này.
              </span>

              <button
                v-if="hasValidTargetUrl(selectedNotification.targetUrl)"
                type="button"
                @click="handleGoToTarget(selectedNotification.targetUrl)"
                class="gov-btn-primary text-xs ml-auto"
              >
                <span>Đi tới nội dung liên quan</span>
                <ArrowRight class="w-4 h-4" />
              </button>
            </div>
          </template>

          <template v-else>
            <div class="flex-1 flex flex-col items-center justify-center text-center py-12">
              <div class="w-14 h-14 rounded-2xl bg-[#F1F7FF] text-[#1E56D9] flex items-center justify-center mb-4">
                <Bell class="w-6 h-6" />
              </div>
              <h3 class="text-base font-bold text-[#0B1F4B]">
                Chọn một thông báo để xem chi tiết
              </h3>
              <p class="mt-1.5 max-w-sm text-xs sm:text-sm text-[#4B5B7A] leading-relaxed">
                Nhấn vào bất kỳ thông báo nào ở danh sách bên cạnh để đọc toàn bộ nội dung và mở liên kết đề tài tương ứng.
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
 * Hỗ trợ đọc chi tiết thông báo khi điều hướng từ chuông Navbar (?id=...) và lọc trạng thái đã đọc/chưa đọc.
 */
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  AlertTriangle,
  ArrowRight,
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
// Lưu lại thông báo vừa xem để không bị mất khỏi khung chi tiết khi đang bật bộ lọc 'unread'
const cachedSelectedItem = ref(null);

const selectedNotification = computed(() => {
  const list = notificationStore.notifications;
  if (selectedId.value) {
    const matched = list.find((item) => item.id === selectedId.value);
    if (matched) return matched;
    if (cachedSelectedItem.value?.id === selectedId.value) return cachedSelectedItem.value;
  }
  return list[0] || null;
});

function hasValidTargetUrl(targetUrl) {
  return Boolean(targetUrl && targetUrl.startsWith('/') && !targetUrl.startsWith('//'));
}

async function handleSelectNotification(item) {
  if (!item?.id) return;
  selectedId.value = item.id;
  cachedSelectedItem.value = { ...item, isRead: true };
  router.replace({ name: 'student-notifications', query: { id: item.id } });
  if (!item.isRead) {
    await notificationStore.markAsRead(item.id);
  }
}

async function handleMarkSingleRead(id) {
  if (!id) return;
  if (cachedSelectedItem.value?.id === id) {
    cachedSelectedItem.value = { ...cachedSelectedItem.value, isRead: true };
  }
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
    if (cachedSelectedItem.value) {
      cachedSelectedItem.value = { ...cachedSelectedItem.value, isRead: true };
    }
    toastStore.add({
      message: 'Đã đánh dấu tất cả thông báo là đã đọc.',
      type: 'success',
      duration: 3000,
    });
  }
}

function handleGoToTarget(targetUrl) {
  if (!hasValidTargetUrl(targetUrl)) return;
  router.push(targetUrl);
}

function getVariant(type) {
  switch (type) {
    case 'deadline':
    case 'warning':
    case 'cancellation':
      return 'deadline';
    case 'error':
      return 'urgent';
    case 'success':
    case 'review':
    case 'project':
    case 'competition':
      return 'success';
    case 'info':
    case 'system':
    default:
      return 'system';
  }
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
      return 'Lịch trình & Thời hạn';
    case 'warning':
    case 'cancellation':
      return 'Nhắc hạn & Cảnh báo';
    case 'error':
      return 'Khẩn & Yêu cầu bổ sung';
    case 'success':
    case 'review':
      return 'Phê duyệt & Hoàn tất';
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

function formatDateTime(dateString) {
  if (!dateString) return '—';
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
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
    // Nếu thông báo vừa click từ chuông không có trong tab 'unread', chuyển về 'all' để luôn hiển thị chi tiết
    if (notificationStore.activeFilter === 'unread') {
      await notificationStore.setFilter('all');
    }
  }
  if (notificationStore.notifications.length === 0 && !notificationStore.isLoading) {
    await notificationStore.fetchNotifications({ page: 1 });
  }
  const target = notificationStore.notifications.find((item) => item.id === selectedId.value);
  if (target) {
    cachedSelectedItem.value = target;
    if (!target.isRead) {
      await notificationStore.markAsRead(target.id);
    }
  }
}

watch(
  () => route.query.id,
  (newId) => {
    if (newId) {
      syncNotificationSelection(newId);
    }
  },
);

onMounted(() => {
  syncNotificationSelection(route.query.id);
});
</script>
