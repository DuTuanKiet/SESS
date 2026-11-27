<template>
  <div class="space-y-5">
    <!-- Tiêu đề trang Nhật ký kiểm toán & thao tác xuất CSV -->
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div class="min-w-0">
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">Nhật ký kiểm toán</h1>
        <p class="mt-1 text-sm text-slate-500">
          Theo dõi lịch sử thay đổi dữ liệu trọng yếu trước và sau chỉnh sửa, người thực hiện và
          địa chỉ IP
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
          @click="auditStore.exportAuditLogsExcelBackend"
          :disabled="auditStore.isExporting"
        >
          <svg class="h-3.5 w-3.5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M3 14h18M3 18h18M7 10v8M11 10v8M15 10v8" />
          </svg>
          Xuất Excel
        </button>
        <button
          type="button"
          :disabled="auditStore.isExporting"
          class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#1E56D9] hover:text-[#1E56D9] disabled:cursor-not-allowed disabled:opacity-40"
          @click="auditStore.downloadAuditCsv()"
        >
          {{ auditStore.isExporting ? 'Đang xuất...' : 'Xuất CSV nhật ký' }}
        </button>
      </div>
    </div>

    <!-- Tab điều hướng: Nhật ký Kiểm toán / Nhật ký Email -->
    <div
      class="flex flex-wrap gap-2 border-b border-slate-200 px-1 pb-1"
      role="tablist"
      aria-label="Loại nhật ký"
    >
      <button
        v-for="tab in tabs"
        :key="tab.key"
        type="button"
        role="tab"
        :aria-selected="activeTab === tab.key"
        :class="[
          'cursor-pointer whitespace-nowrap rounded-t-lg px-4 py-2 text-sm font-medium transition',
          activeTab === tab.key
            ? 'bg-white text-[#1E56D9] border-b-2 border-[#1E56D9] shadow-sm'
            : 'text-slate-500 hover:text-slate-800 border-b-2 border-transparent',
        ]"
        @click="activeTab = tab.key"
      >
        {{ tab.label }}
      </button>
    </div>

    <!-- 3 thẻ KPI tổng hợp trạng thái nhật ký (chỉ hiển thị cho tab Kiểm toán) -->
    <div v-if="activeTab === 'audit'" class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div
        class="overflow-hidden rounded-2xl border border-slate-200/70 bg-white px-5 py-4 shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)]"
      >
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Tổng bản ghi nhật ký
        </p>
        <p class="mt-1 text-2xl font-bold tabular-nums text-slate-900">
          {{ auditStore.kpiStats.total }}
        </p>
      </div>

      <div
        class="overflow-hidden rounded-2xl border border-slate-200/70 bg-white px-5 py-4 shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)]"
      >
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Thao tác trong ngày
        </p>
        <p class="mt-1 text-2xl font-bold tabular-nums text-[#1E56D9]">
          {{ auditStore.kpiStats.todayCount }}
        </p>
      </div>

      <div
        class="overflow-hidden rounded-2xl border border-slate-200/70 bg-white px-5 py-4 shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)]"
      >
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Thao tác nhạy cảm / khẩn cấp
        </p>
        <p class="mt-1 text-2xl font-bold tabular-nums text-rose-600">
          {{ auditStore.kpiStats.sensitiveCount }}
        </p>
      </div>
    </div>

    <!-- Tab Nội dung: Nhật ký Kiểm toán -->
    <div v-if="activeTab === 'audit'">
      <section
        class="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)]"
      >
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <h2
            class="relative whitespace-nowrap pl-3 text-[14px] font-semibold tracking-tight text-slate-900 before:absolute before:bottom-0.5 before:left-0 before:top-0.5 before:w-1 before:rounded-full before:bg-[#1E56D9]"
          >
            Lịch sử thao tác hệ thống
          </h2>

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
              class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#1E56D9] hover:text-[#1E56D9]"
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
              <tr
                class="border-b border-slate-100 bg-[#F8FAFC] text-left text-[11px] uppercase tracking-wider text-slate-500"
              >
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
                  {{ log.timestamp }}
                </td>

                <td class="px-4 py-3 align-middle">
                  <p class="whitespace-nowrap text-xs font-medium text-slate-800">
                    {{ log.actorEmail }}
                  </p>
                  <p class="mt-0.5 whitespace-nowrap font-mono text-[11px] text-slate-400">
                    {{ log.actorRole }} - IP {{ log.ipAddress || '—' }}
                  </p>
                </td>

                <td class="px-4 py-3 align-middle">
                  <AdminStatusBadge
                    :label="getActionMeta(log.action).label"
                    :tone="getActionMeta(log.action).tone"
                  />
                </td>

                <td class="min-w-[260px] px-4 py-3 align-middle">
                  <p class="font-mono text-xs font-semibold text-[#1E56D9]">{{ log.targetId }}</p>
                  <p class="mt-1 text-xs leading-relaxed text-slate-600">{{ log.summary }}</p>
                </td>

                <td class="px-4 py-3 text-right align-middle">
                  <button
                    type="button"
                    class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#1E56D9] hover:text-[#1E56D9]"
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
      <section
        class="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)]"
      >
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <h2
            class="relative whitespace-nowrap pl-3 text-[14px] font-semibold tracking-tight text-slate-900 before:absolute before:bottom-0.5 before:left-0 before:top-0.5 before:w-1 before:rounded-full before:bg-[#1E56D9]"
          >
            Nhật ký Email
          </h2>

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
              class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#1E56D9] hover:text-[#1E56D9]"
              @click="auditStore.resetFilters()"
            >
              Đặt lại
            </button>

            <button
              type="button"
              class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#1E56D9] hover:text-[#1E56D9]"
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
              <tr
                class="border-b border-slate-100 bg-[#F8FAFC] text-left text-[11px] uppercase tracking-wider text-slate-500"
              >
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
                  <AdminStatusBadge
                    :label="emailStatusLabel(email.status)"
                    :tone="emailStatusTone(email.status)"
                  />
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
import AdminStatusBadge from '@/modules/administration/common/components/ui/AdminStatusBadge.vue';
import AdminAuditLogDetailModal from '@/modules/administration/components/audit/AdminAuditLogDetailModal.vue';

// Trang Nhật ký kiểm toán vận hành qua Pinia store và gộp read-only các thao tác phát sinh trong phiên
const auditStore = useAdminAuditLogsStore();
const selectedLog = ref(null);
const activeTab = ref('audit');

const tabs = [
  { key: 'audit', label: 'Nhật ký Kiểm toán' },
  { key: 'email', label: 'Nhật ký Email' },
];

function getActionMeta(actionKey) {
  return AUDIT_ACTION_META[actionKey] || { label: actionKey || '—', tone: 'slate' };
}

function emailStatusLabel(status) {
  const map = {
    sent: 'Đã gửi',
    failed: 'Thất bại',
    pending: 'Đang chờ',
  };
  return map[status] || status || '—';
}

function emailStatusTone(status) {
  const map = {
    sent: 'green',
    failed: 'rose',
    pending: 'amber',
  };
  return map[status] || 'slate';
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
