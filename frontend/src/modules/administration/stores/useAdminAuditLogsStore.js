import { computed, reactive, ref, watch } from 'vue';
import { defineStore } from 'pinia';
import { adminService } from '@/modules/administration/services/adminService';
import { useAuthStore } from '@/stores/authStore';
import { useToastStore } from '@/stores/toast';
import { AUDIT_ACTION_META, AUDIT_ENTITY_OPTIONS } from '@/modules/administration/constants/adminConstants';
import { useAdminCatalogsStore } from '@/modules/administration/stores/useAdminCatalogsStore';
import { useAdminJudgingStore } from '@/modules/administration/stores/useAdminJudgingStore';
import { useAdminProjectsStore } from '@/modules/administration/stores/useAdminProjectsStore';
import { useAdminUsersStore } from '@/modules/administration/stores/useAdminUsersStore';
import {
  DEFAULT_AUDIT_ACTOR,
  buildAuditCsvContent,
  computeAuditStats,
  filterAuditLogs,
  mergeAuditLogs,
} from '@/modules/administration/utils/auditLogHelpers';
import {
  formatProjectTimestamp,
  slicePaginatedItems,
} from '@/modules/administration/utils/projectManagementHelpers';

/**
 * Pinia store quản lý Nhật ký kiểm toán (khởi tạo rỗng, sẵn sàng kết nối BE).
 * Gộp read-only các log mới phát sinh trong phiên từ các store admin khác.
 */
export const useAdminAuditLogsStore = defineStore('adminAuditLogs', () => {
  const authStore = useAuthStore();
  const toastStore = useToastStore();

const isLiveApiEnabled = ref(true);
const liveLogs = ref([]);
const localLogs = ref([]);
let localSequence = 0;

const filters = reactive({
  keyword: '',
  action: '',
  targetEntity: '',
  actorId: '',
  dateFrom: '',
  dateTo: '',
  severity: '',
});

const pagination = reactive({
  page: 1,
  pageSize: 20,
});

const emailLogs = ref([]);
const emailPagination = reactive({
  page: 1,
  pageSize: 20,
});
const isLoadingEmailLogs = ref(false);

const isLoading = ref(false);
const isExporting = ref(false);

watch(filters, () => {
  pagination.page = 1;
});

// Lazy resolve trong computed để tránh vòng lặp khởi tạo Pinia giữa các store quản trị
function resolveExternalAuditBatches() {
  const projectsStore = useAdminProjectsStore();
  const catalogsStore = useAdminCatalogsStore();
  const judgingStore = useAdminJudgingStore();
  const usersStore = useAdminUsersStore();

  return [
    { logs: projectsStore.localAuditLogs || [] },
    { logs: catalogsStore.localAuditLogs || [] },
    { logs: judgingStore.auditLogs || [] },
    { logs: usersStore.auditLogs || [] },
  ];
}

const currentActor = computed(() => ({
  actorEmail: authStore.user?.email || DEFAULT_AUDIT_ACTOR.actorEmail,
  actorRole: String(authStore.user?.role || DEFAULT_AUDIT_ACTOR.actorRole).toUpperCase(),
  ipAddress: DEFAULT_AUDIT_ACTOR.ipAddress,
}));

const allLogs = computed(() => {
  if (isLiveApiEnabled.value) {
    return liveLogs.value;
  }
  return mergeAuditLogs(localLogs.value, resolveExternalAuditBatches(), currentActor.value);
});

const kpiStats = computed(() => computeAuditStats(allLogs.value, AUDIT_ACTION_META));

const hasFilters = computed(() =>
  Boolean(
    filters.keyword.trim() ||
    filters.action ||
    filters.targetEntity ||
    filters.actorId ||
    filters.dateFrom ||
    filters.dateTo ||
    filters.severity
  )
);

const filteredLogs = computed(() => filterAuditLogs(allLogs.value, filters));

const paginatedLogs = computed(() =>
  slicePaginatedItems(filteredLogs.value, pagination.page, pagination.pageSize)
);

const emailLogsPaginated = computed(() =>
  slicePaginatedItems(emailLogs.value, emailPagination.page, emailPagination.pageSize)
);

  function setFilter(key, value) {
    if (!(key in filters)) return;
    filters[key] = String(value ?? '');
  }

  function resetFilters() {
    filters.keyword = '';
    filters.action = '';
    filters.targetEntity = '';
    filters.actorId = '';
    filters.dateFrom = '';
    filters.dateTo = '';
    filters.severity = '';
    pagination.page = 1;
  }

  function setPage(nextPage) {
    pagination.page = Math.max(1, Number(nextPage) || 1);
  }

  function setPageSize(nextSize) {
    pagination.pageSize = Math.max(1, Number(nextSize) || 5);
    pagination.page = 1;
  }

  function setEmailPage(nextPage) {
    emailPagination.page = Math.max(1, Number(nextPage) || 1);
  }

  function setEmailPageSize(nextSize) {
    emailPagination.pageSize = Math.max(1, Number(nextSize) || 5);
    emailPagination.page = 1;
  }

  async function loadAuditLogs({ silent = false } = {}) {
    if (!isLiveApiEnabled.value) {
      if (!silent) {
        toastStore.add({ type: 'info', message: 'Đang dùng dữ liệu cục bộ.' });
      }
      return;
    }

    isLoading.value = true;
    try {
      const res = await adminService.getAuditLogs({
        page: pagination.page,
        limit: pagination.pageSize,
        action: filters.action || undefined,
        targetEntity: filters.targetEntity || undefined,
        actorId: filters.actorId || undefined,
        dateFrom: filters.dateFrom || undefined,
        dateTo: filters.dateTo || undefined,
        severity: filters.severity || undefined,
      });
      const data = res?.data || res;
      liveLogs.value = data.items || [];
      pagination.page = data.pagination?.currentPage || 1;
      if (!silent) {
        toastStore.add({ type: 'success', message: 'Đã tải nhật ký kiểm toán từ hệ thống.' });
      }
    } catch (error) {
      const msg = error?.message || 'Không thể tải nhật ký kiểm toán.';
      toastStore.add({ type: 'error', message: msg });
    } finally {
      isLoading.value = false;
    }
  }

  async function downloadAuditCsv() {
    if (!isLiveApiEnabled.value) {
      // Fallback to local CSV export
      exportCsv();
      return;
    }

    isExporting.value = true;
    try {
      const res = await adminService.exportAuditLogs({
        action: filters.action || undefined,
        targetEntity: filters.targetEntity || undefined,
        actorId: filters.actorId || undefined,
        dateFrom: filters.dateFrom || undefined,
        dateTo: filters.dateTo || undefined,
        severity: filters.severity || undefined,
      });

      const blob = new Blob([res], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      toastStore.add({
        type: 'success',
        message: 'Đã tải xuống tệp nhật ký kiểm toán CSV.',
      });
    } catch (error) {
      const msg = error?.message || 'Không thể xuất CSV nhật ký kiểm toán.';
      toastStore.add({ type: 'error', message: msg });
    } finally {
      isExporting.value = false;
    }
  }

  async function fetchEmailLogs({ silent = false } = {}) {
    if (!isLiveApiEnabled.value) {
      if (!silent) {
        toastStore.add({ type: 'info', message: 'Không có kết nối API thật cho nhật ký email.' });
      }
      return;
    }

    isLoadingEmailLogs.value = true;
    try {
      const res = await adminService.getEmailLogs({
        page: emailPagination.page,
        limit: emailPagination.pageSize,
        status: filters.action || undefined, // reuse filter for status
        recipient: filters.keyword || undefined, // reuse keyword for recipient search
      });
      const data = res?.data || res;
      emailLogs.value = data.items || [];
      emailPagination.page = data.pagination?.currentPage || 1;
      if (!silent) {
        toastStore.add({ type: 'success', message: 'Đã tải nhật ký email từ hệ thống.' });
      }
    } catch (error) {
      const msg = error?.message || 'Không thể tải nhật ký email.';
      toastStore.add({ type: 'error', message: msg });
    } finally {
      isLoadingEmailLogs.value = false;
    }
  }

  function appendAuditLog({
    action,
    targetEntity = '',
    targetId = '',
    summary = '',
    oldValues = null,
    newValues = null,
  } = {}) {
    localSequence += 1;
    const entry = {
      id: `al-${Date.now()}-${localSequence}`,
      timestamp: formatProjectTimestamp(new Date()),
      isToday: true,
      actorEmail: currentActor.value.actorEmail,
      actorRole: currentActor.value.actorRole,
      ipAddress: currentActor.value.ipAddress,
      action: String(action || 'SYSTEM_EVENT'),
      targetEntity: String(targetEntity || ''),
      targetId: String(targetId || '—'),
      summary: String(summary || ''),
      oldValues,
      newValues,
    };

    localLogs.value.unshift(entry);
    pagination.page = 1;
    return entry;
  }

  function exportCsv() {
    const csv = buildAuditCsvContent(filteredLogs.value);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sess-audit-logs.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    toastStore.add({
      type: 'success',
      message: 'Đã tải xuống tệp nhật ký kiểm toán CSV.',
    });
  }

  return {
    isLiveApiEnabled,
    isLoading,
    isExporting,
    isLoadingEmailLogs,
    filters,
    pagination,
    emailPagination,
    allLogs,
    kpiStats,
    hasFilters,
    filteredLogs,
    paginatedLogs,
    emailLogs,
    emailLogsPaginated,
    setFilter,
    resetFilters,
    setPage,
    setPageSize,
    setEmailPage,
    setEmailPageSize,
    appendAuditLog,
    loadAuditLogs,
    downloadAuditCsv,
    fetchEmailLogs,
    exportCsv,
  };
});
