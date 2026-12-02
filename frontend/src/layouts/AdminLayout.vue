<template>
  <!-- Vỏ ngoài: Flex chuẩn tuyệt đối, KHÔNG dùng fixed đè lên nội dung trên desktop -->
  <div class="h-screen w-full overflow-hidden flex flex-col bg-[var(--admin-bg)] text-slate-800">

    <!-- ================= TẦNG 1 — THANH ĐIỀU HÀNH ĐỈNH (toàn chiều rộng) ================= -->
    <header
      class="sticky top-0 z-40 h-14 bg-[#0B1F3A] text-white border-t-[2px] border-t-[#C89B3C] border-b border-slate-800 px-4 lg:px-6 flex items-center justify-between gap-4 shrink-0"
      aria-label="Thanh điều hành đỉnh cổng Quản trị"
    >
      <div class="flex min-w-0 items-center gap-3">
        <button
          type="button"
          class="lg:hidden shrink-0 inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/20 bg-white/10 text-white text-xs font-medium hover:bg-white/20 transition"
          aria-label="Mở menu điều hướng"
          @click="isMobileSidebarOpen = true"
        >
          <span class="sr-only">Mở menu</span>
          <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
        </button>

        <div class="flex min-w-0 items-center gap-2.5">
          <span class="block text-[12px] font-semibold tracking-tight">SESS <span class="text-[#C89B3C]/90">·</span> CTUT</span>
          <span class="hidden xl:inline block text-[10px] font-medium text-slate-400 leading-tight">Cổng Quản trị Khởi nghiệp Sinh viên</span>
        </div>
      </div>

      <div class="flex shrink-0 items-center gap-2">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          class="hidden md:inline-flex shrink-0 items-center gap-1 rounded-md border border-white/20 bg-white/10 px-2.5 py-1.5 text-[12px] font-medium text-slate-200 hover:bg-white/20 transition"
        >
          <svg class="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
          <span class="hidden md:inline">Trang công khai</span>
        </a>

        <button
          type="button"
          class="shrink-0 inline-flex items-center gap-1 rounded-md border border-white/20 bg-white/12 hover:bg-white/20 text-white text-[12px] font-medium px-2.5 py-1.5 transition"
          @click="dashboardStore.openBroadcastModal()"
        >
          <svg class="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.828 14.828a4 4 0 01-5.656 0M4 16c0-2.21 1.795-4 4-4m0 0a4 4 0 114 4 4 4 0 01-4-4zm0 4v2.5c0 .348.034.69.098 1.023a3 3 0 00-.453-.243A6 6 0 014 16zM16 5a4 4 0 01-4 4m0 0a4 4 0 01-4 4m4-8h.01M16 16v2.5c0 .348.034.69.098 1.023a3 3 0 00-.453-.243A6 6 0 0116 16zM7 11c0-2.21 1.795-4 4-4m0 0a4 4 0 114 4 4 4 0 01-4-4zm0 4v2.5c0 .348.034.69.098 1.023a3 3 0 00-.453-.243A6 6 0 017 11z"/></svg>
          <span class="hidden sm:inline">Phát thông báo</span>
        </button>

        <div class="relative">
          <button
            type="button"
            class="shrink-0 inline-flex items-center gap-2 rounded-md border border-white/20 bg-white/10 hover:bg-white/20 text-white text-[12px] font-medium px-2.5 py-1.5 transition"
            @click="isAccountOpen = !isAccountOpen"
          >
            <span class="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#C89B3C] text-[#0B1F3A] text-[11px] font-bold">{{ (displayName || 'A').charAt(0).toUpperCase() }}</span>
            <span class="hidden sm:inline max-w-[120px] truncate">{{ displayName }}</span>
            <svg class="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
          </button>
          <div
            v-if="isAccountOpen"
            class="absolute right-0 mt-2 w-64 rounded-lg border border-slate-200 bg-white text-slate-800 shadow-lg z-50"
          >
            <div class="px-4 py-3 border-b border-slate-100">
              <p class="text-sm font-semibold truncate">{{ displayName }}</p>
              <p class="text-xs text-slate-500 truncate">{{ displayEmail }}</p>
            </div>
            <button
              type="button"
              class="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition"
              @click="handleLogout(); isAccountOpen = false"
            >
              Đăng xuất
            </button>
          </div>
        </div>
      </div>
    </header>

    <!-- Khung lỗi chạy ngang: giữ nguyên thanh điều hướng, không để màn hình trắng -->
    <div
      v-if="error"
      class="w-full border-b border-[#CFD8E3] bg-[#FEF3C7] text-[#0B1F3A] px-4 py-3 shadow-sm sticky top-14 z-30"
      role="alert"
      aria-live="polite"
    >
      <div class="max-w-[1380px] mx-auto flex items-center gap-3 px-6">
        <span class="text-[10px] font-semibold uppercase tracking-wider text-[#C89B3C]/90">Có lỗi xảy ra</span>
        <span class="text-[11px] text-slate-700 truncate">{{ errorMessage }}</span>
      </div>
      <div class="max-w-[1380px] mx-auto flex items-center justify-center px-6 pb-3">
        <button type="button" @click="reloadPage" class="inline-flex items-center gap-1.5 rounded-md border border-[#0B1F3A] bg-[#0B1F3A] px-3 py-1.5 text-[11px] font-medium text-white transition">Tải lại trang</button>
        <button type="button" @click="goHome" class="inline-flex items-center gap-1.5 rounded-md border border-[#0B1F3A] bg-white px-3 py-1.5 text-[11px] font-medium text-[#0B1F3A] transition">Về trang chủ</button>
      </div>
    </div>

    <!-- ================= TẦNG 2 — THÂN 2 CỘT NGANG ================= -->
    <div class="flex flex-1 min-h-[calc(100vh-3.5rem)] w-full min-w-0 overflow-hidden">

      <!-- Cột trái: Thanh danh mục kiến trúc nền sáng xám đá (chỉ hiển thị trên desktop) -->
      <nav
        class="w-[244px] shrink-0 bg-[var(--admin-rail)] border-r border-[#CFD8E3] hidden lg:flex lg:flex-col sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto flex-shrink-0"
        aria-label="Thanh danh mục quản trị"
      >
        <div class="flex min-w-0 items-center gap-2.5 border-b border-[#CFD8E3] px-4 py-4 shrink-0">
          <img
            src="@/assets/logo-CTUT.png"
            alt="Logo CTUT"
            class="h-6 w-6 shrink-0 object-contain"
          />
          <span class="min-w-0 text-[12px] font-bold tracking-tight text-[#0B1F3A] leading-none">SESS · CTUT</span>
        </div>

        <nav class="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Danh mục chức năng">
          <div v-for="group in sidebarGroups" :key="group.title" class="mb-1">
            <p class="mb-2 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              {{ group.title }}
            </p>
            <div class="space-y-0.5">
              <button
                v-for="item in group.items"
                :key="item.key"
                type="button"
                class="flex min-w-0 flex-wrap cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-[#334155] text-[13.5px] font-medium transition-colors"
                :class="
                  activeNavKey.value === item.key
                    ? 'bg-white text-[#0B1F3A] font-semibold border border-[#C8D3E0] border-l-[3px] border-l-[#0B1F3A] rounded-md shadow-[0_1px_2px_rgba(11,31,58,0.06)]'
                    : 'hover:bg-white/60 hover:text-[#0B1F3A]'
                "
                @click="handleSelectNav(item)"
              >
                {{ item.label }}
              </button>
            </div>
          </div>
        </nav>
      </nav>

      <!-- Mobile drawer (trượt có backdrop mờ, chỉ hiện < lg) -->
      <div
        v-if="isMobileSidebarOpen"
        class="fixed inset-0 z-50 bg-[#0B1F3A]/45 backdrop-blur-sm lg:hidden"
        @click="isMobileSidebarOpen.value = false"
      ></div>
      <aside
        v-if="isMobileSidebarOpen"
        class="fixed inset-y-0 left-0 z-50 w-[244px] bg-[var(--admin-rail)] border-r border-[#CFD8E3] flex flex-col lg:hidden transform transition-transform duration-300 sm:translate-x-0"
        :class="isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'"
        aria-label="Menu điều hướng quản trị (bản di động)"
      >
        <div class="flex items-center justify-between border-b border-[#CFD8E3] px-4 py-4 shrink-0">
          <div class="flex min-w-0 items-center gap-2.5">
            <img
              src="@/assets/logo-CTUT.png"
              alt="Logo CTUT"
              class="h-6 w-6 shrink-0 object-contain"
            />
            <span class="min-w-0 text-[12px] font-bold tracking-tight text-[#0B1F3A] leading-none">SESS · CTUT</span>
          </div>
          <button
            type="button"
            class="rounded-md p-1.5 text-[#0B1F3A] hover:bg-white/60 transition"
            @click="isMobileSidebarOpen.value = false"
          >
            <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>
        <nav class="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <div v-for="group in sidebarGroups" :key="group.title" class="mb-1">
            <p class="mb-2 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              {{ group.title }}
            </p>
            <div class="space-y-0.5">
              <button
                v-for="item in group.items"
                :key="item.key"
                type="button"
                class="flex min-w-0 flex-wrap cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-[#334155] text-[13.5px] font-medium transition-colors"
                :class="
                  activeNavKey.value === item.key
                    ? 'bg-white text-[#0B1F3A] font-semibold border border-[#C8D3E0] border-l-[3px] border-l-[#0B1F3A] rounded-md shadow-[0_1px_2px_rgba(11,31,58,0.06)]'
                    : 'hover:bg-white/60 hover:text-[#0B1F3A]'
                "
                @click="handleSelectNavMobile(item)"
              >
                {{ item.label }}
              </button>
            </div>
          </div>
        </nav>
      </aside>

      <!-- Cột phải: Không gian làm việc chính (0px bị che, 0px tràn ngang) -->
      <div class="flex-1 min-w-0 w-full flex flex-col min-w-0">
        <div class="flex shrink-0 bg-white/75 border-b border-[#DCE3EC] px-6 py-2.5 text-xs text-slate-500 flex items-center justify-between min-w-0">
          <div class="min-w-0 flex items-center gap-2 truncate">
            <span class="font-semibold text-slate-700">Cổng Quản trị</span>
            <span class="text-slate-400">/</span>
            <span class="truncate text-slate-600">{{ currentCrumb }}</span>
          </div>
          <div class="min-w-0 text-right text-slate-400">{{ displayName }}</div>
        </div>

        <main class="flex-1 min-w-0 w-full px-5 py-5 lg:px-6 overflow-y-auto">
          <router-view v-slot="{ Component, route: currentRoute }">
            <AdminSmoothTabTransition>
              <component :is="Component" :key="currentRoute.path" />
            </AdminSmoothTabTransition>
          </router-view>
        </main>
      </div>
    </div>

    <AdminBroadcastNotificationModal
      :is-open="dashboardStore.isBroadcastModalOpen"
      :is-submitting="dashboardStore.isBroadcasting"
      @close="dashboardStore.closeBroadcastModal()"
      @submit="handleBroadcastSubmit"
    />
  </div>
</template>

<script setup>
import { computed, onErrorCaptured, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/authStore';
import { useAdminDashboardStore } from '@/modules/administration/stores/useAdminDashboardStore';
import { useAdminCompetitionsStore } from '@/modules/administration/stores/useAdminCompetitionsStore';
import { useAdminAwardsNewsStore } from '@/modules/administration/stores/useAdminAwardsNewsStore';
import {
  ADMIN_NAV_CRUMBS,
  ADMIN_SIDEBAR_GROUPS,
} from '@/modules/administration/constants/adminConstants';
import AdminSmoothTabTransition from '@/modules/administration/common/components/ui/AdminSmoothTabTransition.vue';
import AdminBroadcastNotificationModal from '@/modules/administration/components/dashboard/AdminBroadcastNotificationModal.vue';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const dashboardStore = useAdminDashboardStore();
const competitionsStore = useAdminCompetitionsStore();
const isMobileSidebarOpen = ref(false);
const isAccountOpen = ref(false);

const sidebarGroups = computed(() => ADMIN_SIDEBAR_GROUPS);

const displayName = computed(
  () => authStore.user?.fullName || authStore.user?.name || authStore.user?.username || 'Quản trị viên'
);
const displayEmail = computed(() => authStore.user?.email || '');

const activeNavKey = computed(() => {
  const path = route.path;

  if (path === '/admin' || path === '/admin/') return 'overview';
  if (path.startsWith('/admin/users')) return 'users';
  if (path.startsWith('/admin/mentor-assignments')) return 'mentor-assignments';
  if (path.startsWith('/admin/mentors')) return 'mentors';
  if (path.startsWith('/admin/catalogs')) return 'catalogs';
  if (path.startsWith('/admin/awards-news')) return 'awards';
  if (path.startsWith('/admin/site-content')) return 'site-content';
  if (path.startsWith('/admin/news')) return 'news';
  if (path.startsWith('/admin/contacts')) return 'contacts';
  if (path.startsWith('/admin/competitions')) return 'competitions';
  if (path.startsWith('/admin/projects')) return 'projects';
  if (path.startsWith('/admin/rubrics')) return 'rubrics';
  if (path.startsWith('/admin/judge-assignments')) return 'judging';
  if (path.startsWith('/admin/sponsors')) return 'sponsors';
  if (path.startsWith('/admin/statistics')) return 'statistics';
  if (path.startsWith('/admin/audit-logs') || path.startsWith('/admin/reports')) return 'audit';
  return 'overview';
});

const currentCrumb = computed(() => route.meta?.title || ADMIN_NAV_CRUMBS[activeNavKey.value] || 'Tổng quan vận hành');

function handleSelectNav(item) {
  if (!item?.to) return;
  if (item.key === 'competitions') {
    competitionsStore.backToList();
  }
  if (item.key === 'awards') {
    useAdminAwardsNewsStore().closeVotingDetail();
  }
  router.push(item.to);
}

function handleSelectNavMobile(item) {
  handleSelectNav(item);
  isMobileSidebarOpen.value = false;
}

async function handleBroadcastSubmit(payload) {
  await dashboardStore.broadcastNotification(payload);
}

function handleLogout() {
  authStore.logout();
  router.replace('/');
}

const error = ref(null);
const errorMessage = ref('');

onErrorCaptured((err) => {
  // Lỗi HTTP Axios (API) chỉ hiện qua Toast/trang, không treo dải cảnh báo vàng toàn bố cục
  if (err?.isAxiosError || err?.response) return false;
  error.value = err;
  errorMessage.value = err?.message || 'Không thể hiển thị trang này.';
  return false;
});

watch(() => route.path, () => {
  error.value = null;
  errorMessage.value = '';
});

function reloadPage() {
  window.location.reload();
}

function goHome() {
  error.value = null;
  errorMessage.value = '';
  router.push('/');
}
</script>

<style scoped>
a {
  text-decoration: none;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border-width: 0;
}
</style>
