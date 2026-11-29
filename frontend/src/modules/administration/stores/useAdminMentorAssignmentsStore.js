import { computed, reactive, ref, watch } from 'vue';
import { defineStore } from 'pinia';
import { adminService } from '@/modules/administration/services/adminService';
import { useToastStore } from '@/stores/toast';
import { UNASSIGNED_ELIGIBLE_STATUSES, INVALID_STATUS_TRANSITION_TOAST } from '@/modules/administration/constants/adminConstants';
import {
  extractArrayPayload,
  formatTimestamp,
  normalizeAssignmentHistoryEntry,
  normalizeMentorRecord,
  normalizeUnassignedProject,
} from '@/modules/administration/utils/mentorAssignmentHelpers';

const VALID_AVAILABILITY = new Set(['all', 'assigned', 'available', 'full']);
const ELIGIBLE_STATUS_SET = new Set(UNASSIGNED_ELIGIBLE_STATUSES);

function createEmptyMentorAssignmentsState() {
  return {
    projects: [],
    mentors: [],
    auditLogs: [],
  };
}

function sliceByPage(items, page, pageSize) {
  const safeSize = Math.max(1, Number(pageSize) || 5);
  const totalPages = Math.max(1, Math.ceil(items.length / safeSize));
  const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
  const start = (safePage - 1) * safeSize;
  return items.slice(start, start + safeSize);
}

// Pinia store điều phối cố vấn: khởi tạo rỗng, luôn tải từ API thật
export const useAdminMentorAssignmentsStore = defineStore('adminMentorAssignments', () => {
  const toastStore = useToastStore();

  const isLoading = ref(false);
  const isSubmitting = ref(false);
  const isLoadingHistory = ref(false);
  const isLoadingCancellation = ref(false);
  const isLoadingHonor = ref(false);
  const errorMessage = ref('');

  const selectedProjectId = ref(null);
  const availability = ref('all');

  const unassignedFilters = reactive({
    keyword: '',
    field: '',
  });

  const unassignedPagination = reactive({
    page: 1,
    pageSize: 5,
  });

  const assignedFilters = reactive({
    keyword: '',
  });

  const assignedPagination = reactive({
    page: 1,
    pageSize: 10,
  });

  const mentorsPagination = reactive({
    page: 1,
    pageSize: 5,
  });

  const cancellationPagination = reactive({
    page: 1,
    pageSize: 10,
  });

  const honorPagination = reactive({
    page: 1,
    pageSize: 10,
  });

  const unassignedProjects = ref([]);
  const mentors = ref([]);
  const assignedProjects = ref([]);

  const projectsByCode = computed(() => {
    const map = new Map();
    return map;
  });

  const hasUnassignedFilters = computed(() =>
    Boolean(unassignedFilters.keyword.trim() || unassignedFilters.field.trim())
  );

  const hasAssignedFilters = computed(() => Boolean(assignedFilters.keyword.trim()));

  const filteredUnassignedProjects = computed(() => {
    const keyword = unassignedFilters.keyword.trim().toLowerCase();
    const field = unassignedFilters.field.trim().toLowerCase();

    return unassignedProjects.value.filter((p) => {
      const matchKeyword = !keyword || `${p.code} ${p.title}`.toLowerCase().includes(keyword);
      const matchField =
        !field || `${p.faculty || ''} ${p.category || ''}`.toLowerCase().includes(field);
      return matchKeyword && matchField;
    });
  });

  const paginatedUnassignedProjects = computed(() =>
    sliceByPage(
      filteredUnassignedProjects.value,
      unassignedPagination.page,
      unassignedPagination.pageSize
    )
  );

  const filteredAssignedProjects = computed(() => {
    const keyword = assignedFilters.keyword.trim().toLowerCase();
    return assignedProjects.value.filter((row) => {
      if (!keyword) return true;
      const project = row.project || {};
      const mentor = row.mentor || {};
      const projectCode = String(project.code || '').toLowerCase();
      const projectTitle = String(project.title || project.name || '').toLowerCase();
      const mentorName = String(mentor.fullName || '').toLowerCase();
      return projectCode.includes(keyword) || projectTitle.includes(keyword) || mentorName.includes(keyword);
    });
  });

  const paginatedAssignedProjects = computed(() =>
    sliceByPage(
      filteredAssignedProjects.value,
      assignedPagination.page,
      assignedPagination.pageSize
    )
  );

  const selectedProject = computed(() => {
    if (!selectedProjectId.value) return null;
    return unassignedProjects.value.find((p) => p.id === selectedProjectId.value) || null;
  });

  const filteredMentors = computed(() => {
    if (availability.value === 'available') {
      return mentors.value.filter(
        (m) => m.status !== 'INACTIVE' && m.activeProjects.length < m.maxProjects
      );
    }
    if (availability.value === 'full') {
      return mentors.value.filter((m) => m.activeProjects.length >= m.maxProjects);
    }
    if (availability.value === 'assigned') {
      return mentors.value.filter((m) => m.activeProjects.length > 0);
    }
    return mentors.value;
  });

  const paginatedMentors = computed(() =>
    sliceByPage(filteredMentors.value, mentorsPagination.page, mentorsPagination.pageSize)
  );

  // Tự động xóa chọn nếu dự án không còn trong danh sách chưa phân công (ví dụ vừa gán xong)
  watch(unassignedProjects, (list) => {
    if (selectedProjectId.value && !list.some((p) => p.id === selectedProjectId.value)) {
      selectedProjectId.value = null;
    }
  });

  watch(
    () => filteredUnassignedProjects.value.length,
    (total) => {
      const totalPages = Math.max(1, Math.ceil(total / Math.max(1, unassignedPagination.pageSize)));
      if (unassignedPagination.page > totalPages) {
        unassignedPagination.page = totalPages;
      }
    }
  );

  watch(
    () => filteredMentors.value.length,
    (total) => {
      const totalPages = Math.max(1, Math.ceil(total / Math.max(1, mentorsPagination.pageSize)));
      if (mentorsPagination.page > totalPages) {
        mentorsPagination.page = totalPages;
      }
    }
  );

  function notify(message, type = 'success') {
    toastStore.add({ message, type });
  }

  function setCancellationPage(nextPage) {
    cancellationPagination.page = Math.max(1, Number(nextPage) || 1);
  }

  function setCancellationPageSize(nextSize) {
    cancellationPagination.pageSize = Math.max(1, Number(nextSize) || 10);
    cancellationPagination.page = 1;
  }

  function setHonorPage(nextPage) {
    honorPagination.page = Math.max(1, Number(nextPage) || 1);
  }

  function setHonorPageSize(nextSize) {
    honorPagination.pageSize = Math.max(1, Number(nextSize) || 10);
    honorPagination.page = 1;
  }

  function setUnassignedFilter(key, value) {
    if (!(key in unassignedFilters)) return;
    unassignedFilters[key] = String(value ?? '');
    unassignedPagination.page = 1;
  }

  function resetUnassignedFilters() {
    unassignedFilters.keyword = '';
    unassignedFilters.field = '';
    unassignedPagination.page = 1;
  }

  function setUnassignedPage(nextPage) {
    unassignedPagination.page = Math.max(1, Number(nextPage) || 1);
  }

  function setUnassignedPageSize(nextSize) {
    unassignedPagination.pageSize = Math.max(1, Number(nextSize) || 5);
    unassignedPagination.page = 1;
  }

  function setAssignedFilter(key, value) {
    if (!(key in assignedFilters)) return;
    assignedFilters[key] = String(value ?? '');
    assignedPagination.page = 1;
  }

  function resetAssignedFilters() {
    assignedFilters.keyword = '';
    assignedPagination.page = 1;
  }

  function setAssignedPage(nextPage) {
    assignedPagination.page = Math.max(1, Number(nextPage) || 1);
  }

  function setAssignedPageSize(nextSize) {
    assignedPagination.pageSize = Math.max(1, Number(nextSize) || 10);
    assignedPagination.page = 1;
  }

  function setAvailability(nextAvailability) {
    if (!VALID_AVAILABILITY.has(nextAvailability)) return;
    availability.value = nextAvailability;
    mentorsPagination.page = 1;
  }

  function setMentorsPage(nextPage) {
    mentorsPagination.page = Math.max(1, Number(nextPage) || 1);
  }

  function setMentorsPageSize(nextSize) {
    mentorsPagination.pageSize = Math.max(1, Number(nextSize) || 5);
    mentorsPagination.page = 1;
  }

  function toggleSelectProject(projectId) {
    if (!projectId) return;
    selectedProjectId.value = selectedProjectId.value === projectId ? null : projectId;
  }

  function clearSelectedProject() {
    selectedProjectId.value = null;
  }

  // Hỗ trợ deep-link từ Dashboard hoặc Chi tiết dự án (?projectId=...)
  function preselectProject(projectIdOrCode) {
    const needle = String(projectIdOrCode || '').trim();
    if (!needle) return false;

    const index = filteredUnassignedProjects.value.findIndex(
      (p) => p.id === needle || p.code === needle
    );
    const target =
      index >= 0
        ? filteredUnassignedProjects.value[index]
        : unassignedProjects.value.find((p) => p.id === needle || p.code === needle);

    if (!target) return false;

    selectedProjectId.value = target.id;
    if (index >= 0) {
      unassignedPagination.page = Math.floor(index / Math.max(1, unassignedPagination.pageSize)) + 1;
    }
    return true;
  }

  function getAvailableReassignMentors(currentMentorId) {
    return mentors.value.filter(
      (m) =>
        m.status !== 'INACTIVE' &&
        m.activeProjects.length < m.maxProjects &&
        m.id !== currentMentorId
    );
  }

  async function fetchLiveMentorAssignments() {
    const [unassignedRes, mentorsRes, assignedRes] = await Promise.all([
      adminService.listUnassignedMentorProjects({ page: 1, limit: 100 }),
      adminService.listMentors({ page: 1, limit: 100, availability: 'all' }),
      adminService.listMentorAssignments({ status: 'ASSIGNED', page: 1, limit: 100 }),
    ]);

    unassignedProjects.value = extractArrayPayload(unassignedRes, ['projects']).map(
      normalizeUnassignedProject
    );
    mentors.value = extractArrayPayload(mentorsRes, ['mentors']).map((m) =>
      normalizeMentorRecord(m)
    );
    assignedProjects.value = extractArrayPayload(assignedRes, ['items']).map((row) => ({
      ...row,
      project: row.project || null,
      mentor: row.mentor || null,
      categoryName: row.categoryName || '',
    }));
  }

  async function loadMentorAssignments({ silent = false } = {}) {
    errorMessage.value = '';

    isLoading.value = true;
    try {
      await fetchLiveMentorAssignments();
      if (!silent) {
        notify('Đã đồng bộ danh sách dự án và cố vấn từ hệ thống.', 'success');
      }
      return true;
    } catch (error) {
      errorMessage.value = error?.message || 'Không thể tải dữ liệu điều phối cố vấn.';
      notify(errorMessage.value, 'error');
      return false;
    } finally {
      isLoading.value = false;
    }
  }

  async function assignMentor({ mentorId, projectId = selectedProjectId.value, note = '' }) {
    const targetProject = unassignedProjects.value.find((p) => p.id === projectId);
    const targetMentor = mentors.value.find((m) => m.id === mentorId);

    if (
      !targetProject ||
      !targetMentor ||
      targetMentor.status === 'INACTIVE' ||
      targetMentor.activeProjects.length >= targetMentor.maxProjects
    ) {
      notify('Cố vấn đã đủ chỉ tiêu hoặc chưa chọn dự án hợp lệ.', 'warning');
      return false;
    }

    if (!ELIGIBLE_STATUS_SET.has(targetProject.status)) {
      notify(INVALID_STATUS_TRANSITION_TOAST.message, INVALID_STATUS_TRANSITION_TOAST.type);
      return false;
    }

    const cleanNote = String(note || '').trim();
    isSubmitting.value = true;
    errorMessage.value = '';
    try {
      await adminService.assignMentor({
        projectId: targetProject.id,
        mentorId: targetMentor.id,
        note: cleanNote,
      });
      selectedProjectId.value = null;
      await fetchLiveMentorAssignments();
      notify(`Đã phân công ${targetMentor.name} hướng dẫn dự án ${targetProject.code}.`);
      return true;
    } catch (error) {
      const msg = error?.message || 'Không thể phân công cố vấn cho dự án.';
      notify(msg, 'error');
      return false;
    } finally {
      isSubmitting.value = false;
    }
  }

  async function reassignMentor({
    projectId,
    projectCode,
    currentMentorId,
    newMentorId,
    reason = '',
  }) {
    const cleanReason = String(reason || '').trim();
    const newMentor = mentors.value.find((m) => m.id === newMentorId);

    if (
      !newMentor ||
      newMentor.id === currentMentorId ||
      newMentor.status === 'INACTIVE' ||
      newMentor.activeProjects.length >= newMentor.maxProjects ||
      cleanReason.length < 5
    ) {
      notify('Vui lòng chọn cố vấn mới hợp lệ và nhập lý do tối thiểu 5 ký tự.', 'warning');
      return false;
    }

    const displayCode = projectCode || projectId;
    isSubmitting.value = true;
    errorMessage.value = '';
    try {
      await adminService.reassignMentor({
        projectId,
        newMentorId: newMentor.id,
        reason: cleanReason,
      });
      await fetchLiveMentorAssignments();
      notify(`Đã đổi cố vấn dự án ${displayCode} sang ${newMentor.name}.`);
      return true;
    } catch (error) {
      const msg = error?.message || 'Không thể điều chuyển cố vấn.';
      notify(msg, 'error');
      return false;
    } finally {
      isSubmitting.value = false;
    }
  }

  async function fetchProjectAssignmentHistory(projectRef) {
    if (!projectRef) return [];

    isLoadingHistory.value = true;
    try {
      const res = await adminService.getProjectMentorAssignmentHistory(projectRef.projectId);
      const rawList = extractArrayPayload(res);
      // API trả về theo thứ tự thời gian tăng dần; đảo lại để mốc mới nhất hiện trên cùng
      return [...rawList]
        .reverse()
        .map((item, idx) => normalizeAssignmentHistoryEntry(item, idx));
    } catch (error) {
      notify(error?.message || 'Không tải được lịch sử phân công cố vấn.', 'error');
      return [];
    } finally {
      isLoadingHistory.value = false;
    }
  }

  async function loadCancellationRequests({ silent = false } = {}) {
    isLoadingCancellation.value = true;
    errorMessage.value = '';
    try {
      const res = await adminService.listCancellationRequests({
        page: cancellationPagination.page,
        limit: cancellationPagination.pageSize,
      });
      const data = res?.data || res;
      if (!silent) {
        notify('Đã tải danh sách đơn xin hủy phân công.', 'success');
      }
      return data;
    } catch (error) {
      errorMessage.value = error?.message || 'Không thể tải danh sách đơn xin hủy phân công.';
      notify(errorMessage.value, 'error');
      return [];
    } finally {
      isLoadingCancellation.value = false;
    }
  }

  async function reviewCancellationRequest(requestId, { status, reviewNote = '' }) {
    isLoadingCancellation.value = true;
    errorMessage.value = '';
    try {
      await adminService.reviewCancellationRequest(requestId, {
        status: String(status).toUpperCase(),
        reviewNote: String(reviewNote).trim(),
      });
      notify('Đã duyệt yêu cầu hủy phân công.', 'success');
      return true;
    } catch (error) {
      errorMessage.value = error?.message || 'Không thể duyệt yêu cầu hủy phân công.';
      notify(errorMessage.value, 'error');
      return false;
    } finally {
      isLoadingCancellation.value = false;
    }
  }

  async function loadHonorHistories({ silent = false } = {}) {
    isLoadingHonor.value = true;
    errorMessage.value = '';
    try {
      const res = await adminService.listHonorHistories({
        page: honorPagination.page,
        limit: honorPagination.pageSize,
      });
      const data = res?.data || res;
      if (!silent) {
        notify('Đã tải lịch sử vinh danh cố vấn.', 'success');
      }
      return data;
    } catch (error) {
      errorMessage.value = error?.message || 'Không thể tải lịch sử vinh danh.';
      notify(errorMessage.value, 'error');
      return [];
    } finally {
      isLoadingHonor.value = false;
    }
  }

  async function createHonorHistory({ mentorId, title, description = '', date }) {
    isSubmitting.value = true;
    errorMessage.value = '';
    try {
      await adminService.createHonorHistory({
        mentorId,
        title: String(title).trim(),
        description: String(description).trim(),
        date: date ? new Date(date).toISOString() : undefined,
      });
      notify('Đã tạo bản ghi vinh danh cố vấn.', 'success');
      return true;
    } catch (error) {
      errorMessage.value = error?.message || 'Không thể tạo vinh danh cố vấn.';
      notify(errorMessage.value, 'error');
      return false;
    } finally {
      isSubmitting.value = false;
    }
  }

  async function updateMentorStatus(mentorId, status) {
    isSubmitting.value = true;
    errorMessage.value = '';
    try {
      await adminService.updateMentorStatus(mentorId, { status });
      notify(`Đã cập nhật trạng thái mentor thành ${status}.`, 'success');
      return true;
    } catch (error) {
      errorMessage.value = error?.message || 'Không thể cập nhật trạng thái mentor.';
      notify(errorMessage.value, 'error');
      return false;
    } finally {
      isSubmitting.value = false;
    }
  }

  function syncCatalogRename({ kind, oldName, newName } = {}) {
    if (!oldName || !newName || oldName === newName) return;
    const list = unassignedProjects.value || [];
    if (kind === 'category') {
      list.forEach((proj) => {
        if (proj.category === oldName) proj.category = newName;
      });
      return;
    }
    if (kind === 'faculty') {
      list.forEach((proj) => {
        if (proj.faculty === oldName) proj.faculty = newName;
      });
    }
  }

  return {
    isLoading,
    isSubmitting,
    isLoadingHistory,
    isLoadingCancellation,
    isLoadingHonor,
    errorMessage,
    selectedProjectId,
    selectedProject,
    availability,
    unassignedFilters,
    hasUnassignedFilters,
    unassignedPagination,
    mentorsPagination,
    cancellationPagination,
    honorPagination,
    unassignedProjects,
    filteredUnassignedProjects,
    paginatedUnassignedProjects,
    mentors,
    filteredMentors,
    paginatedMentors,
    assignedProjects,
    assignedFilters,
    hasAssignedFilters,
    assignedPagination,
    filteredAssignedProjects,
    paginatedAssignedProjects,
    setUnassignedFilter,
    resetUnassignedFilters,
    setUnassignedPage,
    setUnassignedPageSize,
    setAvailability,
    setMentorsPage,
    setMentorsPageSize,
    setAssignedFilter,
    resetAssignedFilters,
    setAssignedPage,
    setAssignedPageSize,
    setCancellationPage,
    setCancellationPageSize,
    setHonorPage,
    setHonorPageSize,
    toggleSelectProject,
    clearSelectedProject,
    preselectProject,
    getAvailableReassignMentors,
    loadMentorAssignments,
    assignMentor,
    reassignMentor,
    fetchProjectAssignmentHistory,
    loadCancellationRequests,
    reviewCancellationRequest,
    loadHonorHistories,
    createHonorHistory,
    updateMentorStatus,
    syncCatalogRename,
  };
});
