<template>
  <div class="admin-page">
    <!-- Đầu trang: tiêu đề, dòng phụ cấp nhật, nhóm hành động phải không bao giờ tràn lề -->
    <div class="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 border-b border-slate-200/60 pb-4 mb-6 min-w-0">
      <div class="min-w-0">
        <h1 class="text-[20px] font-bold tracking-tight text-[#0B2545]">Tổng quan vận hành</h1>
        <p class="mt-1 text-xs text-slate-500">
          Trường ĐH Kỹ thuật - Công nghệ Cần Thơ · Cập nhật {{ lastSyncedAt }}
        </p>
      </div>

      <div class="flex flex-col sm:flex-row items-center gap-2 shrink-0 min-w-[180px]">
        <button
          type="button"
          class="gov-btn-primary"
          @click="handleImportUsers"
        >
          Nhập tài khoản
        </button>
        <button
          type="button"
          :disabled="dashboardStore.isLoading"
          class="gov-btn-secondary"
          @click="handleRefresh"
        >
          {{ dashboardStore.isLoading ? 'Đang đồng bộ...' : 'Làm mới' }}
        </button>
      </div>
    </div>

    <div v-if="dashboardStore.errorMessage" class="gov-panel border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700" role="alert">
      {{ dashboardStore.errorMessage }}
    </div>

    <!-- Dải chỉ số thống kê .gov-metric-strip: 4 khoang đồng nhất màu #0B2545, bấm chuyển đúng màn hình -->
    <div class="gov-metric-strip">
      <div class="cursor-pointer transition hover:opacity-80" @click="handleOverviewJump('projects', 'projects-list')">
        <div class="metric-label">Tổng dự án</div>
        <div class="metric-value">{{ metrics.projectCounts.total }}<span class="text-base font-semibold text-slate-400">/{{ metrics.projectCounts.total + metrics.projectCounts.completed }}</span></div>
        <div class="metric-subtext">{{ metrics.projectCounts.completed }} hoàn tất · {{ metrics.projectCounts.completionRate }}% tiến độ</div>
      </div>
      <div class="cursor-pointer transition hover:opacity-80" @click="handleOverviewJump('projects', 'projects-list')">
        <div class="metric-label">Hồ sơ chờ xử lý</div>
        <div class="metric-value">{{ metrics.pendingCounts.total }}<span class="text-base font-semibold text-slate-400">/{{ metrics.pendingCounts.activeGroups }}</span></div>
        <div class="metric-subtext">{{ metrics.pendingCounts.activeGroups }} nhóm đang chờ duyệt</div>
      </div>
      <div class="cursor-pointer transition hover:opacity-80" @click="handleOverviewJump('users')">
        <div class="metric-label">Nhân sự hệ thống</div>
        <div class="metric-value">{{ metrics.userStats.total }}<span class="text-base font-semibold text-slate-400">/{{ metrics.userStats.active }}</span></div>
        <div class="metric-subtext">{{ metrics.userStats.active }} hoạt động · {{ metrics.userStats.mentors }} cố vấn</div>
      </div>
      <div class="cursor-pointer transition hover:opacity-80" @click="handleOverviewJump('competitions')">
        <div class="metric-label">Cuộc thi & Bình chọn</div>
        <div class="metric-value">{{ metrics.opsStats.quickCounters.activeCompetitions }}<span class="text-base font-semibold text-slate-400">/{{ metrics.opsStats.quickCounters.pendingAwardsAndVotes }}</span></div>
        <div class="metric-subtext">{{ metrics.opsStats.quickCounters.activeCompetitions }} cuộc thi đang mở · {{ metrics.opsStats.quickCounters.pendingAwardsAndVotes }} cần xử lý</div>
      </div>
    </div>

    <!-- Tầng giữa: cơ cấu dự án & tiến độ chấm điểm/cố vấn -->
    <div class="grid grid-cols-1 xl:grid-cols-12 gap-5">
      <div class="xl:col-span-7 gov-panel p-6">
        <AdminProjectStructureChart
          :active-mode="dashboardStore.chartMode"
          :groups="dashboardStore.currentChartGroups"
          :total-projects="metrics.totalProjects"
          @update:active-mode="dashboardStore.setChartMode"
          @select-bar="handleOverviewJump('projects', 'projects-list')"
        />
      </div>

      <div class="xl:col-span-5 gov-panel p-6">
        <AdminOpsProgressCard
          :stats="metrics.opsStats"
          @navigate="({ targetNav, targetSub }) => handleOverviewJump(targetNav, targetSub || undefined)"
        />
      </div>
    </div>

    <!-- Tầng dưới: việc cần xử lý ngay & nhật ký hoạt động -->
    <div class="grid grid-cols-1 xl:grid-cols-12 gap-5">
      <div class="xl:col-span-7 gov-panel p-6">
        <AdminApprovalQueueCard
          title="Việc cần xử lý ngay"
          :items="dashboardStore.filteredQueueItems"
          :active-filter="dashboardStore.queueType"
          :max-recent="dashboardStore.maxRecent"
          @update:active-filter="dashboardStore.setQueueType"
          @open-item="(item) => handleOverviewJump(item.targetNav, item.targetSub || undefined, item.projectId ? { projectId: item.projectId } : undefined)"
          @view-all="handleQueueViewAll"
        />
      </div>

      <div class="xl:col-span-5 gov-panel p-6">
        <div class="flex items-center justify-between gap-3 border-b border-slate-200/60 pb-2.5 mb-4">
          <h2 class="text-[14px] font-semibold tracking-tight text-[#0B1F3A]">Nhật ký hoạt động gần đây</h2>
          <span class="text-xs text-slate-500">{{ recentAuditLogs.length }} bản ghi gần nhất</span>
        </div>

        <div v-if="recentAuditLogs.length" class="overflow-x-auto">
          <table class="w-full text-left">
            <thead>
              <tr class="gov-table-head">
                <th class="px-3 py-2.5 font-semibold whitespace-nowrap">Hành động</th>
                <th class="px-3 py-2.5 font-semibold whitespace-nowrap text-left">Người thực hiện</th>
                <th class="px-3 py-2.5 font-semibold whitespace-nowrap text-right">Thời gian</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100/60">
              <tr v-for="log in recentAuditLogs" :key="log.id" class="text-xs">
                <td class="px-3 py-2.5 align-middle">
                  <span class="gov-status-dot" :class="statusDotClass(log.action)">
                    {{ actionLabel(log.action) }}
                  </span>
                </td>
                <td class="px-3 py-2.5 align-middle min-w-0 truncate">
                  <p class="font-medium text-slate-700 truncate">{{ actorName(log) }}</p>
                  <p class="text-xs text-slate-400 truncate">{{ log.targetEntity || '—' }} · #{{ log.targetId || '—' }}</p>
                </td>
                <td class="px-3 py-2.5 align-middle font-mono text-slate-500 text-right whitespace-nowrap">
                  {{ formatLogTime(log.createdAt) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-else class="flex flex-col items-center justify-center py-8 text-center text-xs text-slate-400">
          Chưa có bản ghi hoạt động nào trong hệ thống.
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAdminDashboardStore } from '@/modules/administration/stores/useAdminDashboardStore';
import { adminService } from '@/modules/administration/services/adminService';
import { AUDIT_ACTION_META } from '@/modules/administration/constants/adminConstants';
import AdminProjectStructureChart from '@/modules/administration/components/dashboard/AdminProjectStructureChart.vue';
import AdminOpsProgressCard from '@/modules/administration/components/dashboard/AdminOpsProgressCard.vue';
import AdminApprovalQueueCard from '@/modules/administration/components/dashboard/AdminApprovalQueueCard.vue';

const router = useRouter();
const dashboardStore = useAdminDashboardStore();

const metrics = computed(() => dashboardStore.metrics);
const lastSyncedAt = computed(() => dashboardStore.lastSyncedAt);

const recentAuditLogs = ref([]);

const NAV_ROUTE_MAP = {
  overview: '/admin',
  competitions: '/admin/competitions',
  users: '/admin/users',
  projects: '/admin/projects',
  mentors: '/admin/mentor-assignments',
  catalogs: '/admin/catalogs',
  rubrics: '/admin/rubrics',
  judging: '/admin/judge-assignments',
  awards: '/admin/awards-news',
  news: '/admin/news',
  contacts: '/admin/contacts',
  audit: '/admin/audit-logs',
};

async function fetchRecentAuditLogs() {
  try {
    const res = await adminService.getAuditLogs({ limit: 6 });
    const list = Array.isArray(res?.data)
      ? res.data
      : Array.isArray(res?.items)
        ? res.items
        : [];
    recentAuditLogs.value = list.slice(0, 6);
  } catch {
    recentAuditLogs.value = [];
  }
}

function actionLabel(actionKey) {
  return AUDIT_ACTION_META[actionKey]?.label || String(actionKey || 'Hoạt động hệ thống');
}

function actorName(log) {
  return log.actorEmail || log.actor || log.actorRole || 'Hệ thống';
}

function formatLogTime(raw) {
  if (!raw) return '—';
  try {
    return new Date(raw).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(raw);
  }
}

function statusDotClass(actionKey) {
  const meta = AUDIT_ACTION_META[actionKey] || {};
  const tone = meta.tone || 'slate';
  if (tone === 'rose') return 'gov-status-suspended';
  if (tone === 'amber') return 'gov-status-pending';
  if (tone === 'blue' || tone === 'navy') return 'gov-status-active';
  if (tone === 'green' || tone === 'emerald') return 'gov-status-active';
  return '';
}

function handleRefresh() {
  dashboardStore.loadDashboard({ silent: false });
}

async function handleImportUsers() {
  router.push({ path: '/admin/users', query: { tab: 'import' } });
}

function scrollToSection(sectionId) {
  const el = document.getElementById(sectionId);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function handleOverviewJump(targetNav, targetSub = '', extraQuery = {}) {
  const path = NAV_ROUTE_MAP[targetNav];
  if (!path) return;

  const query = { ...extraQuery };
  if (targetSub) query.tab = targetSub;

  router.push({
    path,
    query: Object.keys(query).length ? query : undefined,
  });
}

function handleQueueViewAll(filterKey) {
  const targets = {
    ALL: ['projects', 'projects-list'],
    CANCEL: ['projects', 'projects-cancel'],
    CHANGE: ['projects', 'projects-change'],
    MENTOR: ['mentors', ''],
    JUDGING: ['judging', 'judging-override'],
    AWARD_VOTE: ['awards', 'awards-news'],
  };
  const [targetNav, targetSub] = targets[filterKey] || targets.ALL;
  handleOverviewJump(targetNav, targetSub);
}

onMounted(() => {
  dashboardStore.loadDashboard({ silent: true });
  fetchRecentAuditLogs();
});
</script>
