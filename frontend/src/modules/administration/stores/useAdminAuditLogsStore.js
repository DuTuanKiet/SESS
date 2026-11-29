import { computed, reactive, ref, watch } from 'vue';
import { defineStore } from 'pinia';
import { adminService } from '@/modules/administration/services/adminService';
import { useToastStore } from '@/stores/toast';
import { filterAuditLogs } from '@/modules/administration/utils/auditLogHelpers';
import { slicePaginatedItems } from '@/modules/administration/utils/projectManagementHelpers';

/**
 * Extract filename from Content-Disposition header.
 * @param {string} headerValue
 * @returns {string|null}
 */
function extractFilenameFromHeader(headerValue) {
  if (!headerValue) return null;
  const rfc5987Match = headerValue.match(/filename\*=UTF-8''([^;]+)/i);
  if (rfc5987Match) {
    try {
      return decodeURIComponent(rfc5987Match[1]);
    } catch {
      // fallback
    }
  }
  const standardMatch = headerValue.match(/filename=("?)(.*?)\1(?:;|$)/i);
  if (standardMatch) {
    return standardMatch[2].replace(/^"|"$/g, '');
  }
  return null;
}

/**
 * Pinia store quản lý Nhật ký kiểm toán (khởi tạo rỗng, chỉ đọc từ BE).
 */
export const useAdminAuditLogsStore = defineStore('adminAuditLogs', () => {
  const toastStore = useToastStore();

  const liveLogs = ref([]);

const filters = reactive({
  keyword: '',
  action: '',
  targetEntity: '',
  actorId: '',
  actorRole: '',
  dateFrom: '',
  dateTo: '',
  severity: '',
});

const pagination = reactive({
  page: 1,
  pageSize: 20,
  total: 0,
});

const emailLogs = ref([]);
const emailPagination = reactive({
  page: 1,
  pageSize: 20,
});
const isLoadingEmailLogs = ref(false);

const isLoading = ref(false);
const isExporting = ref(false);

const summary = reactive({
  total: 0,
  todayCount: 0,
  criticalCount: 0,
  byRole: { admin: 0, student: 0, mentor: 0, judge: 0 },
});

const filterTimer = ref(null);
watch(filters, () => {
  pagination.page = 1;
  if (filterTimer.value) clearTimeout(filterTimer.value);
  filterTimer.value = setTimeout(() => void loadAuditLogs(), 300);
});

const allLogs = computed(() => liveLogs.value);

const kpiStats = computed(() => ({
  total: summary.total,
  todayCount: summary.todayCount,
  sensitiveCount: summary.criticalCount,
}));

const rolePills = computed(() => [
  { value: '', label: 'Tất cả', count: summary.total },
  { value: 'admin', label: 'Quản trị viên', count: summary.byRole.admin || 0 },
  { value: 'student', label: 'Sinh viên', count: summary.byRole.student || 0 },
  { value: 'mentor', label: 'Giảng viên cố vấn', count: summary.byRole.mentor || 0 },
  { value: 'judge', label: 'Ban Giám khảo', count: summary.byRole.judge || 0 },
]);

const hasFilters = computed(() =>
  Boolean(
    filters.keyword.trim() ||
    filters.action ||
    filters.targetEntity ||
    filters.actorId ||
    filters.actorRole ||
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
    filters.actorRole = '';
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
    isLoading.value = true;
    try {
      const res = await adminService.getAuditLogs({
        page: pagination.page,
        limit: pagination.pageSize,
        action: filters.action || undefined,
        targetEntity: filters.targetEntity || undefined,
        actorId: filters.actorId || undefined,
        actorRole: filters.actorRole || undefined,
        dateFrom: filters.dateFrom || undefined,
        dateTo: filters.dateTo || undefined,
        severity: filters.severity || undefined,
        search: filters.keyword || undefined,
      });
      const data = res?.data || res;
      liveLogs.value = data.items || [];
      pagination.page = data.pagination?.currentPage || 1;
      pagination.total = data.pagination?.total || 0;
      Object.assign(summary, data.summary || {});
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

  // Xuất Excel chuẩn CTUT từ Backend cho nhật ký kiểm toán (đủ dữ liệu, khớp bộ lọc hiện tại)
  async function exportAuditLogsExcelBackend() {
    isExporting.value = true;
    try {
      const res = await adminService.exportAuditLogsExcel({
        action: filters.action || undefined,
        targetEntity: filters.targetEntity || undefined,
        actorId: filters.actorId || undefined,
        actorRole: filters.actorRole || undefined,
        dateFrom: filters.dateFrom || undefined,
        dateTo: filters.dateTo || undefined,
        severity: filters.severity || undefined,
      });
      const contentDisposition = res.headers?.['content-disposition'];
      const filename = extractFilenameFromHeader(contentDisposition) || `Nhat_ky_kiem_toan_${new Date().toISOString().slice(0, 10)}.xlsx`;
      const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      link.click();
      URL.revokeObjectURL(link.href);
      toastStore.add({ type: 'success', message: 'Đã xuất nhật ký kiểm toán ra Excel chuẩn CTUT.' });
    } catch (err) {
      const msg = err?.response?.data?.message || err.message || 'Xuất Excel thất bại.';
      toastStore.add({ type: 'error', message: msg });
      throw err;
    } finally {
      isExporting.value = false;
    }
  }

  return {
    isLoading,
    isExporting,
    isLoadingEmailLogs,
    filters,
    pagination,
    emailPagination,
    allLogs,
    summary,
    kpiStats,
    rolePills,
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
    loadAuditLogs,
    downloadAuditCsv,
    exportAuditLogsExcelBackend,
    fetchEmailLogs,
  };
});
