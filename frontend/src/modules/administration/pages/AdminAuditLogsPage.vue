<template>
  <div class="space-y-5">
    <!-- Tiêu đề trang Nhật ký kiểm toán & thao tác xuất CSV -->
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div class="min-w-0">
        <h1 class="text-[20px] font-bold tracking-tight text-[#0B2545]">Nhật ký thao tác</h1>
        <p class="mt-1 text-sm text-slate-500">
          Theo dõi lịch sử thay đổi dữ liệu trọng yếu trước và sau chỉnh sửa, người thực hiện và
          địa chỉ IP
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="gov-btn-secondary"
          @click="auditStore.exportAuditLogsExcelBackend"
          :disabled="auditStore.isExporting"
        >
          <svg class="h-3.5 w-3.5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M3 14h18M3 18h18M7 10v8M11 10v8M15 10v8" />
          </svg>
          Xuất bảng Excel
        </button>
        <button
          type="button"
          :disabled="auditStore.isExporting"
          class="gov-btn-secondary"
          @click="auditStore.downloadAuditCsv()"
        >
          {{ auditStore.isExporting ? 'Đang xuất...' : 'Xuất CSV nhật ký' }}
        </button>
      </div>
    </div>

    <!-- Tab điều hướng: Nhật ký Kiểm toán / Nhật ký Email -->
    <AdminSubTabs
      :tabs="tabs"
      :active-key="activeTab"
      aria-label="Loại nhật ký"
      @update:active-key="activeTab = $event"
    />

    <!-- 3 thẻ KPI tổng hợp trạng thái nhật ký (chỉ hiển thị cho tab Kiểm toán) -->
    <div v-if="activeTab === 'audit'" class="gov-metric-strip">
      <div>
        <div class="metric-label">Tổng bản ghi nhật ký</div>
        <div class="metric-value">{{ auditStore.kpiStats.total }}</div>
      </div>

      <div>
        <div class="metric-label">Thao tác trong ngày</div>
        <div class="metric-value">{{ auditStore.kpiStats.todayCount }}</div>
      </div>

      <div>
        <div class="metric-label">Thao tác nhạy cảm / khẩn cấp</div>
        <div class="metric-value">{{ auditStore.kpiStats.sensitiveCount }}</div>
      </div>
    </div>

    <!-- Tab Nội dung: Nhật ký Kiểm toán -->
    <div v-if="activeTab === 'audit'">
      <section class="gov-panel">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/60 px-5 py-3.5">
          <h2 class="text-[14px] font-semibold tracking-tight text-[#0B1F3A]">Lịch sử thao tác hệ thống</h2>

          <div class="flex flex-wrap items-center gap-2">
            <input
              :value="auditStore.filters.keyword"
              type="text"
              placeholder="Tìm email, đối tượng, mô tả..."
              aria-label="Tìm email, đối tượng, mô tả nhật ký"
              class="w-64 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15"
              @input="auditStore.setFilter('keyword', $event.target.value)"
            />

            <select
              :value="auditStore.filters.actorRole"
              aria-label="Lọc theo vai trò"
              class="w-44 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15"
              @change="auditStore.setFilter('actorRole', $event.target.value)"
            >
              <option value="">Tất cả vai trò</option>
              <option value="admin">Quản trị viên</option>
              <option value="student">Sinh viên</option>
              <option value="mentor">Giảng viên cố vấn</option>
              <option value="judge">Ban Giám khảo</option>
            </select>

            <select
              :value="auditStore.filters.action"
              aria-label="Lọc theo hành động"
              class="w-48 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15"
              @change="auditStore.setFilter('action', $event.target.value)"
            >
              <option value="">Tất cả hành động</option>
              <option v-for="actionKey in AUDIT_FILTER_ACTION_KEYS" :key="actionKey" :value="actionKey">
                {{ getActionMeta(actionKey).label }}
              </option>
            </select>

            <select
              :value="auditStore.filters.targetEntity"
              aria-label="Lọc theo đối tượng"
              class="w-44 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15"
              @change="auditStore.setFilter('targetEntity', $event.target.value)"
            >
              <option value="">Tất cả đối tượng</option>
              <option v-for="entity in AUDIT_ENTITY_OPTIONS" :key="entity" :value="entity">
                {{ entity }}
              </option>
            </select>

            <select
              :value="auditStore.filters.severity"
              aria-label="Lọc theo mức độ nghiêm trọng"
              class="w-40 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15"
              @change="auditStore.setFilter('severity', $event.target.value)"
            >
              <option value="">Mức độ</option>
              <option value="info">Thông tin</option>
              <option value="warning">Cảnh báo</option>
              <option value="critical">Nghiêm trọng</option>
            </select>

            <input
              :value="auditStore.filters.dateFrom"
              type="date"
              aria-label="Từ ngày"
              class="w-36 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15"
              @change="auditStore.setFilter('dateFrom', $event.target.value)"
            />

            <input
              :value="auditStore.filters.dateTo"
              type="date"
              aria-label="Đến ngày"
              class="w-36 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15"
              @change="auditStore.setFilter('dateTo', $event.target.value)"
            />

            <button
              v-if="auditStore.hasFilters"
              type="button"
              class="gov-btn-secondary"
              @click="auditStore.resetFilters()"
            >
              Đặt lại
            </button>
          </div>
        </div>

        <div v-if="auditStore.isLoading" class="px-5 py-10 text-center text-xs text-slate-400">
          Đang tải nhật ký kiểm toán...
        </div>

        <div v-else class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead>
              <tr class="gov-table-head">
                <th class="whitespace-nowrap px-4 py-2.5">Thời gian</th>
                <th class="whitespace-nowrap px-4 py-2.5">Người thực hiện & IP</th>
                <th class="whitespace-nowrap px-4 py-2.5">Hành động</th>
                <th class="whitespace-nowrap px-4 py-2.5">Đối tượng & Tóm tắt thay đổi</th>
                <th class="whitespace-nowrap px-4 py-2.5 text-right">Thao tác</th>
              </tr>
            </thead>

            <tbody>
              <tr
                v-for="log in auditStore.paginatedLogs"
                :key="log.id"
                class="border-b border-slate-100 last:border-0 hover:bg-[#F8FAFC]"
              >
                <td class="whitespace-nowrap px-4 py-3 align-middle font-mono text-xs text-slate-500">
                  {{ formatTimestamp(log.timestamp) }}
                </td>

                <td class="px-4 py-3 align-middle">
                  <div class="flex items-center gap-2">
                    <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200">
                      {{ roleLabel(log.actorRole) }}
                    </span>
                    <p class="whitespace-nowrap text-xs font-medium text-slate-800 truncate max-w-[140px]">
                      {{ log.actorEmail || '—' }}
                    </p>
                  </div>
                  <p class="mt-0.5 whitespace-nowrap font-mono text-[11px] text-slate-400">
                    IP {{ log.ipAddress || '—' }}
                  </p>
                </td>

                <td class="px-4 py-3 align-middle">
                  <span class="gov-status-dot" :class="statusDotClass(log.action)">
                    {{ getActionMeta(log.action).label }}
                  </span>
                </td>

                <td class="min-w-[260px] px-4 py-3 align-middle">
                  <p class="font-mono text-xs font-semibold text-[#0B1F3A]">{{ log.targetId }}</p>
                  <p class="mt-1 text-xs leading-relaxed text-slate-600">{{ log.summary }}</p>
                </td>

                <td class="px-4 py-3 text-right align-middle">
                  <button
                    type="button"
                    class="gov-btn-secondary"
                    @click="selectedLog = log"
                  >
                    Xem chi tiết
                  </button>
                </td>
              </tr>

              <tr v-if="!auditStore.paginatedLogs.length">
                <td colspan="5" class="px-4 py-8 text-center text-sm text-slate-400">
                  Không có bản ghi nhật ký phù hợp
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <AdminPagination
          :page="auditStore.pagination.page"
          :page-size="auditStore.pagination.pageSize"
          :total="auditStore.filteredLogs.length"
          unit="bản ghi"
          @update:page="auditStore.setPage"
          @update:page-size="auditStore.setPageSize"
        />
      </section>
    </div>

    <!-- Tab Nội dung: Nhật ký Email -->
    <div v-else-if="activeTab === 'email'">
      <section class="gov-panel">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/60 px-5 py-3.5">
          <h2 class="text-[14px] font-semibold tracking-tight text-[#0B1F3A]">Nhật ký Email</h2>

          <div class="flex flex-wrap items-center gap-2">
            <input
              :value="auditStore.filters.keyword"
              type="text"
              placeholder="Tìm người nhận, tiêu đề..."
              aria-label="Tìm người nhận, tiêu đề email"
              class="w-64 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15"
              @input="auditStore.setFilter('keyword', $event.target.value)"
            />

            <select
              :value="auditStore.filters.action"
              aria-label="Lọc theo trạng thái"
              class="w-40 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none transition focus:border-[#1E56D9] focus:ring-2 focus:ring-[#1E56D9]/15"
              @change="auditStore.setFilter('action', $event.target.value)"
            >
              <option value="">Trạng thái</option>
              <option value="sent">Đã gửi</option>
              <option value="failed">Thất bại</option>
              <option value="pending">Đang chờ</option>
            </select>

            <button
              v-if="auditStore.hasFilters"
              type="button"
              class="gov-btn-secondary"
              @click="auditStore.resetFilters()"
            >
              Đặt lại
            </button>

            <button
              type="button"
              class="gov-btn-secondary"
              @click="auditStore.fetchEmailLogs({ silent: false })"
              :disabled="auditStore.isLoadingEmailLogs"
            >
              {{ auditStore.isLoadingEmailLogs ? 'Đang tải...' : 'Làm mới' }}
            </button>
          </div>
        </div>

        <div v-if="auditStore.isLoadingEmailLogs" class="px-5 py-10 text-center text-xs text-slate-400">
          Đang tải nhật ký email...
        </div>

        <div v-else class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead>
              <tr class="gov-table-head">
                <th class="whitespace-nowrap px-4 py-2.5">Thời gian</th>
                <th class="whitespace-nowrap px-4 py-2.5">Người nhận</th>
                <th class="whitespace-nowrap px-4 py-2.5">Tiêu đề</th>
                <th class="whitespace-nowrap px-4 py-2.5">Trạng thái</th>
                <th class="whitespace-nowrap px-4 py-2.5">Lỗi (nếu có)</th>
              </tr>
            </thead>

            <tbody>
              <tr
                v-for="email in auditStore.emailLogsPaginated"
                :key="email._id || email.id"
                class="border-b border-slate-100 last:border-0 hover:bg-[#F8FAFC]"
              >
                <td class="whitespace-nowrap px-4 py-3 align-middle font-mono text-xs text-slate-500">
                  {{ formatEmailTimestamp(email.createdAt) }}
                </td>

                <td class="px-4 py-3 align-middle">
                  <p class="text-xs font-medium text-slate-800">{{ email.recipients }}</p>
                </td>

                <td class="px-4 py-3 align-middle max-w-md">
                  <p class="text-xs text-slate-600 line-clamp-1">{{ email.subject || '—' }}</p>
                </td>

                <td class="px-4 py-3 align-middle">
                  <span class="gov-status-dot" :class="emailStatusToneClass(email.status)">
                    {{ emailStatusLabel(email.status) }}
                  </span>
                </td>

                <td class="px-4 py-3 align-middle max-w-xs">
                  <p class="text-xs text-slate-500 line-clamp-1">{{ email.error || '—' }}</p>
                </td>
              </tr>

              <tr v-if="!auditStore.emailLogsPaginated.length">
                <td colspan="5" class="px-4 py-8 text-center text-sm text-slate-400">
                  Không có bản ghi nhật ký email
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <AdminPagination
          :page="auditStore.emailPagination.page"
          :page-size="auditStore.emailPagination.pageSize"
          :total="auditStore.emailLogs.length"
          unit="email"
          @update:page="auditStore.setEmailPage"
          @update:page-size="auditStore.setEmailPageSize"
        />
      </section>
    </div>

    <AdminAuditLogDetailModal
      :is-open="Boolean(selectedLog)"
      :log="selectedLog"
      @close="selectedLog = null"
    />
  </div>
</template>

<script setup>
import { ref } from 'vue';
import {
  AUDIT_ACTION_META,
  AUDIT_ENTITY_OPTIONS,
  AUDIT_FILTER_ACTION_KEYS,
} from '@/modules/administration/constants/adminConstants';
import { useAdminAuditLogsStore } from '@/modules/administration/stores/useAdminAuditLogsStore';
import AdminPagination from '@/modules/administration/common/components/ui/AdminPagination.vue';
import AdminSubTabs from '@/modules/administration/common/components/ui/AdminSubTabs.vue';
import AdminAuditLogDetailModal from '@/modules/administration/components/audit/AdminAuditLogDetailModal.vue';

// Trang Nhật ký thao tác vận hành qua Pinia store và gộp read-only các thao tác phát sinh trong phiên
const auditStore = useAdminAuditLogsStore();
const selectedLog = ref(null);
const activeTab = ref('audit');

const tabs = [
  { key: 'audit', label: 'Nhật ký thao tác' },
  { key: 'email', label: 'Nhật ký Email' },
];

function getActionMeta(actionKey) {
  return AUDIT_ACTION_META[actionKey] || { label: actionKey || '—', tone: 'slate' };
}

function statusDotClass(actionKey) {
  const meta = AUDIT_ACTION_META[actionKey] || {};
  const tone = meta.tone || 'slate';
  if (tone === 'rose' || tone === 'critical') return 'gov-status-suspended';
  if (tone === 'amber' || tone === 'warning') return 'gov-status-pending';
  return 'gov-status-active';
}

function emailStatusLabel(status) {
  const map = {
    sent: 'Đã gửi',
    failed: 'Thất bại',
    pending: 'Đang chờ',
  };
  return map[status] || status || '—';
}

function emailStatusToneClass(status) {
  const map = {
    sent: 'gov-status-active',
    failed: 'gov-status-suspended',
    pending: 'gov-status-pending',
  };
  return map[status] || '';
}

const ROLE_LABEL_MAP = {
  admin: 'Quản trị viên',
  student: 'Sinh viên',
  mentor: 'Giảng viên cố vấn',
  teacher: 'Giảng viên cố vấn',
  judge: 'Ban Giám khảo',
};

function roleLabel(role) {
  if (!role) return '—';
  return ROLE_LABEL_MAP[String(role).toLowerCase()] || String(role);
}

function formatTimestamp(raw) {
  if (!raw) return '—';
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return '—';
  const pad2 = (n) => String(n).padStart(2, '0');
  const day = pad2(date.getDate());
  const month = pad2(date.getMonth() + 1);
  const year = date.getFullYear();
  const hour = pad2(date.getHours());
  const minute = pad2(date.getMinutes());
  return `${day}/${month}/${year} ${hour}:${minute}`;
}

function formatEmailTimestamp(raw) {
  if (!raw) return '—';
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return '—';
  const pad2 = (n) => String(n).padStart(2, '0');
  const day = pad2(date.getDate());
  const month = pad2(date.getMonth() + 1);
  const year = date.getFullYear();
  const hour = pad2(date.getHours());
  const minute = pad2(date.getMinutes());
  return `${day}/${month}/${year} ${hour}:${minute}`;
}
</script>
