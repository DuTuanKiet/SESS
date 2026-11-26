<template>
  <!-- Khung ngoài: chống tràn ngang tuyệt đối, nền làm việc xám xanh sáng #EDF2F7 -->
  <div class="flex min-h-screen w-full overflow-x-hidden bg-[#EDF2F7]">
    <AdminSidebar
      :groups="sidebarGroups"
      :active-key="activeNavKey"
      :is-open-mobile="isMobileSidebarOpen"
      @select-item="handleSelectNav"
      @close-mobile="isMobileSidebarOpen = false"
    />

    <!-- Vùng nội dung bên phải: co giãn an toàn, không bao giờ tràn lề phải -->
    <div class="flex-1 min-w-0 flex flex-col">
      <AdminHeader
        :crumb-label="currentCrumb"
        :user-name="displayName"
        :user-email="displayEmail"
        @open-broadcast="dashboardStore.openBroadcastModal()"
        @logout="handleLogout"
        @toggle-mobile-sidebar="isMobileSidebarOpen = !isMobileSidebarOpen"
      />

      <main class="flex-1 min-w-0 overflow-y-auto">
        <div class="w-full max-w-[1440px] mx-auto px-5 lg:px-7 py-6 min-w-0">
          <router-view v-slot="{ Component, route: currentRoute }">
            <AdminSmoothTabTransition>
              <component :is="Component" :key="currentRoute.path" />
            </AdminSmoothTabTransition>
          </router-view>
        </div>
      </main>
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
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/authStore';
import { useAdminDashboardStore } from '@/modules/administration/stores/useAdminDashboardStore';
import { useAdminCompetitionsStore } from '@/modules/administration/stores/useAdminCompetitionsStore';
import { useAdminAwardsNewsStore } from '@/modules/administration/stores/useAdminAwardsNewsStore';
import {
  ADMIN_NAV_CRUMBS,
  ADMIN_SIDEBAR_GROUPS,
} from '@/modules/administration/constants/adminConstants';
import AdminSidebar from '@/modules/administration/common/components/layout/AdminSidebar.vue';
import AdminHeader from '@/modules/administration/common/components/layout/AdminHeader.vue';
import AdminSmoothTabTransition from '@/modules/administration/common/components/ui/AdminSmoothTabTransition.vue';
import AdminBroadcastNotificationModal from '@/modules/administration/components/dashboard/AdminBroadcastNotificationModal.vue';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const dashboardStore = useAdminDashboardStore();
const competitionsStore = useAdminCompetitionsStore();
const isMobileSidebarOpen = ref(false);

const sidebarGroups = computed(() => ADMIN_SIDEBAR_GROUPS);

const displayName = computed(
  () => authStore.user?.fullName || authStore.user?.name || authStore.user?.username || 'Quản trị viên'
);
const displayEmail = computed(() => authStore.user?.email || '');

const activeNavKey = computed(() => {
  const path = route.path;

  if (path === '/admin' || path === '/admin/') return 'overview';
  if (path.startsWith('/admin/users')) return 'users';
  if (path.startsWith('/admin/catalogs')) return 'catalogs';
  if (path.startsWith('/admin/awards-news')) return 'awards';
  if (path.startsWith('/admin/site-content')) return 'site-content';
  if (path.startsWith('/admin/news')) return 'news';
  if (path.startsWith('/admin/contacts')) return 'contacts';
  if (path.startsWith('/admin/competitions')) return 'competitions';
  if (path.startsWith('/admin/projects')) return 'projects';
  if (path.startsWith('/admin/mentor-assignments')) return 'mentors';
  if (path.startsWith('/admin/rubrics')) return 'rubrics';
  if (path.startsWith('/admin/judge-assignments')) return 'judging';
  if (path.startsWith('/admin/audit-logs') || path.startsWith('/admin/reports')) return 'audit';
  return 'overview';
});

const currentCrumb = computed(() => ADMIN_NAV_CRUMBS[activeNavKey.value] || 'Tổng quan');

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

async function handleBroadcastSubmit(payload) {
  await dashboardStore.broadcastNotification(payload);
}

function handleLogout() {
  authStore.logout();
  router.replace('/');
}

// Giữ cố định không gian thanh cuộn khi ở cổng Quản trị để chuyển tab không bị giật ngang
let previousScrollbarGutter = '';
onMounted(() => {
  previousScrollbarGutter = document.documentElement.style.scrollbarGutter;
  document.documentElement.style.scrollbarGutter = 'stable';
});

onBeforeUnmount(() => {
  document.documentElement.style.scrollbarGutter = previousScrollbarGutter;
});
</script>
