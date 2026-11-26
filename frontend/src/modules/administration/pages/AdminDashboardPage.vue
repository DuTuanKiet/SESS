<template>
  <div class="admin-page">
    <!-- Đầu trang: tiêu đề, dòng phụ cấp nhật, nhóm hành động phải không bao giờ tràn lề -->
    <div class="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 border-b border-slate-200/60 pb-4 mb-6 min-w-0">
      <div class="min-w-0">
        <h1 class="text-2xl font-bold tracking-tight text-[#0F2342]">Bảng điều khiển quản trị</h1>
        <p class="mt-1 text-xs text-slate-500">
          Trường ĐH Kỹ thuật - Công nghệ Cần Thơ · Cập nhật {{ lastSyncedAt }}
        </p>
      </div>

      <div class="flex flex-col sm:flex-row items-center gap-2 shrink-0 min-w-[180px]">
        <button
          type="button"
          class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg bg-[#1E56D9] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#1d4ed8]"
          @click="handleImportUsers"
        >
          Nhập tài khoản
        </button>
        <button
          type="button"
          :disabled="dashboardStore.isLoading"
          class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-[#0F2342] hover:text-[#0F2342] disabled:cursor-not-allowed disabled:opacity-50"
          @click="handleRefresh"
        >
          {{ dashboardStore.isLoading ? 'Đang đồng bộ...' : 'Làm mới' }}
        </button>
      </div>
    </div>

    <div v-if="dashboardStore.errorMessage" class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700" role="alert">
      {{ dashboardStore.errorMessage }}
    </div>

    <!-- Hàng 4 thẻ KPI chính -->
    <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <AdminKpiCard
        label="Tổng dự án"
        :value="metrics.projectCounts.total"
        :subtext="`${metrics.projectCounts.completed} hoàn tất · ${metrics.projectCounts.completionRate}% tiến độ`"
        tone="navy"
        border-tone="navy"
        hover-action-text="Xem hồ sơ dự án"
        @select="handleOverviewJump('projects', 'projects-list')"
      />
      <AdminKpiCard
        label="Hồ sơ chờ xử lý"
        :value="metrics.pendingCounts.total"
        :subtext="`${metrics.pendingCounts.activeGroups} nhóm đang chờ duyệt`"
        tone="amber"
        border-tone="amber"
        hover-action-text="Xem hàng đợi duyệt"
        @select="handleOverviewJump('projects', 'projects-list')"
      />
      <AdminKpiCard
        label="Nhân sự hệ thống"
        :value="metrics.userStats.total"
        :subtext="`${metrics.userStats.active} hoạt động · ${metrics.userStats.mentors} cố vấn`"
        tone="blue"
        border-tone="blue"
        hover-action-text="Xem quản lý tài khoản"
        @select="handleOverviewJump('users')"
      />
      <AdminKpiCard
        label="Cuộc thi &amp; Bình chọn"
        :value="metrics.opsStats.quickCounters.activeCompetitions"
        :subtext="`${metrics.opsStats.quickCounters.activeCompetitions} cuộc thi đang mở · ${metrics.opsStats.quickCounters.pendingAwardsAndVotes} cần xử lý`"
        tone="emerald"
        border-tone="green"
        hover-action-text="Xem cuộc thi &amp; bình chọn"
        @select="handleOverviewJump('competitions')"
      />
    </div>

    <!-- Tầng giữa: cơ cấu dự án & tiến độ chấm điểm/cố vấn -->
    <div class="grid grid-cols-1 xl:grid-cols-12 gap-5">
      <div class="xl:col-span-7 admin-card p-6">
        <AdminProjectStructureChart
          :active-mode="dashboardStore.chartMode"
          :groups="dashboardStore.currentChartGroups"
          :total-projects="metrics.totalProjects"
          @update:active-mode="dashboardStore.setChartMode"
          @select-bar="handleOverviewJump('projects', 'projects-list')"
        />
      </div>

      <div class="xl:col-span-5 admin-card p-6">
        <AdminOpsProgressCard
          :stats="metrics.opsStats"
          @navigate="({ targetNav, targetSub }) => handleOverviewJump(targetNav, targetSub || undefined)"
        />
      </div>
    </div>

    <!-- Tầng dưới: việc cần xử lý ngay & nhật ký hoạt động -->
    <div class="grid grid-cols-1 xl:grid-cols-12 gap-5">
      <div class="xl:col-span-7 admin-card p-6">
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

      <div class="xl:col-span-5 admin-card p-6">
        <div class="flex items-center justify-between gap-3 border-b border-slate-200/60 pb-2.5 mb-4">
          <h2 class="text-[14px] font-semibold tracking-tight text-[#0F2342]">Nhật ký hoạt động gần đây</h2>
          <span class="text-xs text-slate-500">{{ recentAuditLogs.length }} bản ghi gần nhất</span>
        </div>

        <div v-if="recentAuditLogs.length" class="overflow-hidden">
          <table class="w-full text-left">
            <thead>
              <tr class="admin-table-head border-b border-slate-200 text-[10px]">
                <th class="px-3 py-2.5 font-semibold whitespace-nowrap">Hành động</th>
                <th class="px-3 py-2.5 font-semibold whitespace-nowrap text-left">Người thực hiện</th>
                <th class="px-3 py-2.5 font-semibold whitespace-nowrap text-right">Thời gian</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100/60">
              <tr v-for="log in recentAuditLogs" :key="log.id" class="text-xs">
                <td class="px-3 py-2.5 align-middle">
                  <span class="inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[10px] font-medium" :class="tagClass(log.action)">
                    {{ actionLabel(log.action) }}
                  </span>
                </td>
                <td class="px-3 py-2.5 align-middle min-w-0 truncate">
                  <p class="font-medium text-slate-700 truncate">{{ actorName(log) }}</p>
                  <p class="text-[10px] text-slate-400 truncate">{{ log.targetEntity || '—' }} · #{{ log.targetId || '—' }}</p>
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
import AdminKpiCard from '@/modules/administration/components/dashboard/AdminKpiCard.vue';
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

function tagClass(actionKey) {
  const meta = AUDIT_ACTION_META[actionKey] || {};
  const tone = meta.tone || 'slate';
  if (tone === 'rose') return 'border-rose-200 bg-rose-50 text-rose-700';
  if (tone === 'amber') return 'border-amber-200 bg-amber-50 text-amber-800';
  if (tone === 'blue') return 'border-blue-200 bg-blue-50 text-[#1E56D9]';
  if (tone === 'green') return 'border-emerald-200 bg-emerald-50 text-emerald-700';
  return 'border-slate-200 bg-slate-50 text-slate-600';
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
