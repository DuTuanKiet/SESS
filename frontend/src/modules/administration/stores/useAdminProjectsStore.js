import { computed, reactive, ref, watch } from 'vue';
import { defineStore } from 'pinia';
import { useToastStore } from '@/stores/toast';
import {
  LEVELS,
  PROJECT_STATUS,
} from '@/modules/administration/constants/adminConstants';
import { useAdminCompetitionsStore } from '@/modules/administration/stores/useAdminCompetitionsStore';
import { useAdminMentorAssignmentsStore } from '@/modules/administration/stores/useAdminMentorAssignmentsStore';
import { useAdminUsersStore } from '@/modules/administration/stores/useAdminUsersStore';
import { adminService } from '@/modules/administration/services/adminService';
import { httpClient } from '@/services/http/httpClient';
import {
  formatProjectTimestamp,
  getAllowedProjectTransitions,
  getNextPromoteLevels,
  getTransferLeaderCandidates,
  slicePaginatedItems,
  stripLeaderSuffix,
} from '@/modules/administration/utils/projectManagementHelpers';

const VALID_PROJECT_TABS = new Set(['projects-list', 'projects-cancel', 'projects-change']);
const VALID_REQUEST_STATUS = new Set(['', 'PENDING', 'APPROVED', 'REJECTED']);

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

function extractItems(response, ...keys) {
  const payload = response?.data;
  if (Array.isArray(payload)) return payload;
  for (const key of ['items', 'requests', 'cancellations', 'changes', 'projects', ...keys]) {
    if (Array.isArray(payload?.[key])) return payload[key];
  }
  if (Array.isArray(response?.items)) return response.items;
  return [];
}

function normalizeProjectFromApi(p = {}) {
  const ms = p.milestoneStats || { completed: 0, total: 0 };
  const members = Array.isArray(p.members) ? p.members : [];
  const leader = p.leaderInfo || (p.ownerId && typeof p.ownerId === 'object' ? p.ownerId : null);
  const advisor = p.advisorInfo || p.currentMentor || null;
  return {
    id: String(p._id || p.id || ''),
    competitionId: String(p.competitionId?._id || p.competitionId || ''),
    code: p.code || '—',
    title: p.title || p.name || 'Dự án chưa đặt tên',
    category: p.category || p.leaderInfo?.category || 'Chưa phân loại',
    faculty: p.faculty || p.leaderInfo?.faculty || 'Khác',
    level: p.level || 'FACULTY',
    status: p.status || 'DRAFT',
    currentRound: p.currentRound || '—',
    submittedAt: p.submittedAt || '—',
    ms: [ms.completed || 0, ms.total || 0],
    leaderInfo: leader
      ? {
          name: leader.fullName || leader.name || '—',
          studentId: leader.studentId || '—',
          className: leader.className || '—',
          email: leader.email || '—',
          phone: leader.phone || leader.phoneNumber || '—',
        }
      : null,
    advisorInfo: advisor
      ? {
          name: advisor.fullName || advisor.name || '—',
          email: advisor.email || '—',
          unit: advisor.department || advisor.unit || '—',
          phone: advisor.phone || advisor.phoneNumber || '—',
        }
      : null,
    members: members.map((m) => (typeof m === 'string' ? m : m.fullName || m.name || m.email || '—')).filter(Boolean),
    memberCount: p.memberCount || members.length,
    award: p.award || null,
    objectives: p.objectives || '',
    abstract: p.abstract || '',
    attachmentUrl: p.attachmentUrl || null,
    milestones: p.milestones || [],
    competitionCode: p.competitionCode || '',
    competitionTitle: p.competitionTitle || '',
  };
}

function normalizeCancellationFromApi(r = {}) {
  const evidenceFiles = Array.isArray(r.evidenceFiles) ? r.evidenceFiles : Array.isArray(r.evidences) ? r.evidences : [];
  const projectObj = r.projectId && typeof r.projectId === 'object' ? r.projectId : r.project;
  const byName = r.requestedBy?.fullName || r.requestedBy?.username || r.requesterId?.fullName || r.requesterId?.username || r.requestedBy?.email || r.requester?.fullName || r.requestedByName || '';
  return {
    id: String(r._id || r.id || ''),
    project: projectObj?.code || r.projectCode || '',
    projectTitle: projectObj?.title || r.projectTitle || '',
    projectId: String(projectObj?._id || r.projectId || r.project || ''),
    reason: r.reason || '',
    evidenceFiles,
    file: evidenceFiles[0]?.fileName || '',
    status: r.status || 'PENDING',
    reviewNote: r.reviewNote || '',
    by: byName,
    requestedBy: byName,
    date: r.createdAt ? new Date(r.createdAt).toLocaleDateString('vi-VN') : '',
    createdAt: r.createdAt || '',
  };
}

function normalizeChangeRequestFromApi(r = {}) {
  const targetUser = r.targetUserId && typeof r.targetUserId === 'object' ? r.targetUserId : r.targetUser;
  const projectObj = r.projectId && typeof r.projectId === 'object' ? r.projectId : r.project;
  const requester = r.requesterId && typeof r.requesterId === 'object' ? r.requesterId : r.requester;
  return {
    id: String(r._id || r.id || ''),
    project: projectObj?.code || r.projectCode || '',
    projectTitle: projectObj?.title || r.projectTitle || '',
    projectId: String(projectObj?._id || r.projectId || r.project || ''),
    type: r.type || 'ADD',
    student: targetUser?.fullName || targetUser?.username || r.studentName || r.student?.fullName || targetUser?.email || r.student || '',
    studentEmail: targetUser?.email || r.studentEmail || '',
    studentId: targetUser?.studentId || r.studentId || r.student?.studentId || '',
    requesterName: requester?.fullName || requester?.username || requester?.email || r.requesterName || '',
    reason: r.reason || '',
    status: r.status || 'PENDING',
    responseReason: r.responseReason || '',
    date: r.createdAt ? new Date(r.createdAt).toLocaleDateString('vi-VN') : '',
    createdAt: r.createdAt || '',
  };
}

// Pinia store quản lý vòng đời dự án, đơn xin hủy và yêu cầu thay đổi thành viên (luôn tải từ API thật)
export const useAdminProjectsStore = defineStore('adminProjects', () => {
  const toastStore = useToastStore();
  const competitionsStore = useAdminCompetitionsStore();
  const mentorStore = useAdminMentorAssignmentsStore();
  const usersStore = useAdminUsersStore();

  const isLoading = ref(false);
  const isSubmitting = ref(false);
  const errorMessage = ref('');

  const activeTab = ref('projects-list');

  const projectFilters = reactive({
    keyword: '',
    competitionId: '',
    category: '',
    status: '',
    level: '',
  });

  const cancelStatusFilter = ref('PENDING');
  const changeStatusFilter = ref('PENDING');

  const pagination = reactive({
    projects: { page: 1, pageSize: 5 },
    cancels: { page: 1, pageSize: 5 },
    changes: { page: 1, pageSize: 5 },
  });

  const localAuditLogs = ref([]);

  const projects = ref([]);
  const cancellations = ref([]);
  const changeRequests = ref([]);

  const pendingCancelsCount = computed(
    () => cancellations.value.filter((item) => item.status === 'PENDING').length
  );

  const pendingChangesCount = computed(
    () => changeRequests.value.filter((item) => item.status === 'PENDING').length
  );

  const competitionOptions = computed(() => competitionsStore.competitions || []);

  const competitionCodeMap = computed(() => {
    const map = new Map();
    competitionOptions.value.forEach((comp) => {
      if (comp?.id) map.set(comp.id, comp.code || '');
    });
    return map;
  });

  const categoryOptions = computed(() =>
    competitionsStore.getCompetitionCategories(projectFilters.competitionId, false)
  );

  const projectTitleByCodeMap = computed(() => {
    const map = new Map();
    projects.value.forEach((proj) => {
      if (proj?.code) map.set(proj.code, proj.title || '');
    });
    return map;
  });

  const hasProjectFilters = computed(() =>
    Boolean(
      projectFilters.keyword.trim() ||
        projectFilters.competitionId ||
        projectFilters.category ||
        projectFilters.status ||
        projectFilters.level
    )
  );

  const filteredProjects = computed(() => {
    const keyword = projectFilters.keyword.trim().toLowerCase();
    return projects.value.filter((proj) => {
      const searchable = `${proj.code} ${proj.title} ${proj.category || ''}`.toLowerCase();
      const matchKeyword = !keyword || searchable.includes(keyword);
      const matchCompetition =
        !projectFilters.competitionId || proj.competitionId === projectFilters.competitionId;
      const matchCategory = !projectFilters.category || proj.category === projectFilters.category;
      const matchStatus = !projectFilters.status || proj.status === projectFilters.status;
      const matchLevel = !projectFilters.level || proj.level === projectFilters.level;
      return matchKeyword && matchCompetition && matchCategory && matchStatus && matchLevel;
    });
  });

  const paginatedProjects = computed(() =>
    slicePaginatedItems(
      filteredProjects.value,
      pagination.projects.page,
      pagination.projects.pageSize
    )
  );

  const filteredCancellations = computed(() =>
    cancellations.value.filter(
      (item) => !cancelStatusFilter.value || item.status === cancelStatusFilter.value
    )
  );

  const paginatedCancellations = computed(() =>
    slicePaginatedItems(
      filteredCancellations.value,
      pagination.cancels.page,
      pagination.cancels.pageSize
    )
  );

  const filteredChangeRequests = computed(() =>
    changeRequests.value.filter(
      (item) => !changeStatusFilter.value || item.status === changeStatusFilter.value
    )
  );

  const paginatedChangeRequests = computed(() =>
    slicePaginatedItems(
      filteredChangeRequests.value,
      pagination.changes.page,
      pagination.changes.pageSize
    )
  );

  // Tự động xóa thể loại đang chọn nếu không thuộc cuộc thi mới chọn
  watch(categoryOptions, (categories) => {
    if (
      projectFilters.category &&
      !categories.some((cat) => cat.name === projectFilters.category)
    ) {
      projectFilters.category = '';
    }
  });

  function clampPage(kind, totalItems) {
    const pager = pagination[kind];
    if (!pager) return;
    const totalPages = Math.max(1, Math.ceil(totalItems / Math.max(1, pager.pageSize)));
    if (pager.page > totalPages) {
      pager.page = totalPages;
    }
  }

  watch(() => filteredProjects.value.length, (total) => clampPage('projects', total));
  watch(() => filteredCancellations.value.length, (total) => clampPage('cancels', total));
  watch(() => filteredChangeRequests.value.length, (total) => clampPage('changes', total));

  function notify(message, type = 'success') {
    toastStore.add({ message, type });
  }

  function appendLocalAudit(entry) {
    localAuditLogs.value.unshift({
      id: `al-${Date.now()}`,
      timestamp: formatProjectTimestamp(new Date()),
      ...entry,
    });
  }

  function setActiveTab(tabKey) {
    if (!VALID_PROJECT_TABS.has(tabKey)) return;
    activeTab.value = tabKey;
  }

  function setProjectFilter(key, value) {
    if (!(key in projectFilters)) return;
    projectFilters[key] = String(value ?? '');
    if (key === 'competitionId') {
      const validCats = competitionsStore.getCompetitionCategories(projectFilters.competitionId, false);
      if (projectFilters.category && !validCats.some((c) => c.name === projectFilters.category)) {
        projectFilters.category = '';
      }
    }
    pagination.projects.page = 1;
  }

  function resetProjectFilters() {
    projectFilters.keyword = '';
    projectFilters.competitionId = '';
    projectFilters.category = '';
    projectFilters.status = '';
    projectFilters.level = '';
    pagination.projects.page = 1;
  }

  function setCancelStatusFilter(value) {
    const nextValue = String(value ?? '');
    if (!VALID_REQUEST_STATUS.has(nextValue)) return;
    cancelStatusFilter.value = nextValue;
    pagination.cancels.page = 1;
  }

  function setChangeStatusFilter(value) {
    const nextValue = String(value ?? '');
    if (!VALID_REQUEST_STATUS.has(nextValue)) return;
    changeStatusFilter.value = nextValue;
    pagination.changes.page = 1;
  }

  function setPage(kind, nextPage) {
    if (!pagination[kind]) return;
    pagination[kind].page = Math.max(1, Number(nextPage) || 1);
  }

  function setPageSize(kind, nextSize) {
    if (!pagination[kind]) return;
    pagination[kind].pageSize = Math.max(1, Number(nextSize) || 5);
    pagination[kind].page = 1;
  }

  function findProjectByIdOrCode(idOrCode) {
    const needle = String(idOrCode || '').trim();
    if (!needle) return null;
    return projects.value.find((item) => item.id === needle || item.code === needle) || null;
  }

  function getCompetitionCode(competitionId) {
    return competitionCodeMap.value.get(competitionId) || '';
  }

  function resolveCurrentMentorForProject(project) {
    if (!project) return null;
    const mentorList = mentorStore.mentors || [];
    const advisorEmail = String(project.advisorInfo?.email || '').trim().toLowerCase();
    if (advisorEmail) {
      const matchedByEmail = mentorList.find(
        (m) => String(m.email || '').trim().toLowerCase() === advisorEmail
      );
      if (matchedByEmail) return matchedByEmail;
      return {
        id: '',
        name: project.advisorInfo?.name || advisorEmail,
        email: advisorEmail,
      };
    }

    const matchedByActive = mentorList.find((m) =>
      (m.activeProjects || []).some((ap) => ap.code === project.code || ap.projectId === project.id)
    );
    if (matchedByActive) return matchedByActive;

    if (project.advisorInfo?.name) {
      return {
        id: '',
        name: project.advisorInfo.name,
        email: '',
      };
    }
    return null;
  }

  function getAvailableReassignMentors(project) {
    const currentMentor = resolveCurrentMentorForProject(project);
    return mentorStore.getAvailableReassignMentors(currentMentor?.id || '');
  }

  async function loadProjectsData({ silent = true } = {}) {
    errorMessage.value = '';
    isLoading.value = true;
    try {
      const [projRes, cancelRes, changeRes, compRes] = await Promise.allSettled([
        adminService.listAdminProjects({ limit: 100 }),
        adminService.listProjectCancellationRequests({ limit: 100 }),
        adminService.listAdminMemberChangeRequests({ limit: 100 }),
        adminService.listCompetitions({ limit: 100 }),
      ]);

      if (projRes.status === 'rejected') throw projRes.reason;

      const apiProjects = extractItems(projRes.value);
      if (apiProjects.length > 0) {
        projects.value = apiProjects.map(normalizeProjectFromApi);
      }
      if (compRes.status === 'fulfilled') {
        const comps = extractItems(compRes.value);
        if (comps.length > 0) {
          await competitionsStore.loadCompetitions({ silent: true });
        }
      }
      if (cancelRes.status === 'fulfilled') {
        cancellations.value = extractItems(cancelRes.value).map(normalizeCancellationFromApi);
      }
      if (changeRes.status === 'fulfilled') {
        changeRequests.value = extractItems(changeRes.value).map(normalizeChangeRequestFromApi);
      }

      if (!silent) {
        notify('Đã đồng bộ danh sách dự án và yêu cầu xử lý từ hệ thống.');
      }
      return true;
    } catch (error) {
      errorMessage.value = error?.message || 'Không tải được danh sách dự án từ máy chủ.';
      if (!silent) {
        notify(errorMessage.value, 'error');
      }
      return false;
    } finally {
      isLoading.value = false;
    }
  }

  async function changeProjectStatus(
    projectId,
    { status, note = '', force = false, forceReason = '' }
  ) {
    const target = findProjectByIdOrCode(projectId);
    if (!target) return false;

    const nextStatus = String(status || '').trim();
    const { isTerminal, targets } = getAllowedProjectTransitions(target.status);
    if (!nextStatus || !targets.includes(nextStatus) || !PROJECT_STATUS[nextStatus]) {
      notify('Trạng thái đích không hợp lệ theo quy trình xét duyệt.', 'warning');
      return false;
    }

    const cleanForceReason = String(forceReason || '').trim();
    if (isTerminal && (!force || cleanForceReason.length < 10)) {
      notify('Vui lòng đánh dấu cưỡng chế và nhập lý do tối thiểu 10 ký tự.', 'warning');
      return false;
    }

    isSubmitting.value = true;
    try {
      const oldStatus = target.status;
      const cleanNote = String(note || '').trim();
      await adminService.updateProjectStatus(target.id, nextStatus, {
        note: cleanNote,
        ...(isTerminal ? { force: true, forceReason: cleanForceReason } : {}),
      });
      target.status = nextStatus;

      appendLocalAudit({
        action: 'CHANGE_PROJECT_STATUS',
        targetEntity: 'Projects',
        targetId: target.code,
        summary: `Chuyển trạng thái ${target.code} từ ${PROJECT_STATUS[oldStatus]?.label || oldStatus} sang ${PROJECT_STATUS[nextStatus].label}`,
        oldValues: { status: oldStatus },
        newValues: {
          status: nextStatus,
          note: cleanNote || undefined,
          force: isTerminal ? true : undefined,
          forceReason: isTerminal ? cleanForceReason : undefined,
        },
      });

      notify(`Đã chuyển ${target.code} sang trạng thái «${PROJECT_STATUS[nextStatus].label}».`);
      return true;
    } catch (error) {
      errorMessage.value = error?.message || 'Không cập nhật được trạng thái dự án.';
      notify(errorMessage.value, 'error');
      return false;
    } finally {
      isSubmitting.value = false;
    }
  }

  async function promoteProject(projectId, { targetLevel, note = '' }) {
    const target = findProjectByIdOrCode(projectId);
    if (!target) return false;

    const allowedNext = getNextPromoteLevels(target.level);
    const nextLevel = String(targetLevel || '').trim();
    if (!allowedNext.length || !allowedNext.includes(nextLevel)) {
      notify('Dự án đã ở cấp cao nhất hoặc cấp thi đích không hợp lệ.', 'warning');
      return false;
    }

    isSubmitting.value = true;
    try {
      const oldLevel = target.level;
      const cleanNote = String(note || '').trim();
      target.level = nextLevel;

      appendLocalAudit({
        action: 'PROMOTE_PROJECT',
        targetEntity: 'Projects',
        targetId: target.code,
        summary: `Đề xuất ${target.code} vượt cấp từ ${LEVELS[oldLevel]} lên ${LEVELS[nextLevel]}`,
        oldValues: { level: oldLevel },
        newValues: { level: nextLevel, note: cleanNote || undefined },
      });

      notify(`Đã đề xuất ${target.code} lên ${LEVELS[nextLevel]}.`);
      return true;
    } finally {
      isSubmitting.value = false;
    }
  }

  async function transferProjectOwner(projectId, { targetLeaderName, reason = '' }) {
    const target = findProjectByIdOrCode(projectId);
    if (!target) return false;

    const candidates = getTransferLeaderCandidates(target);
    const newLeader = String(targetLeaderName || '').trim();
    const cleanReason = String(reason || '').trim();

    if (!candidates.length || !candidates.includes(newLeader) || cleanReason.length < 5) {
      notify('Vui lòng chọn trưởng nhóm mới và nhập lý do tối thiểu 5 ký tự.', 'warning');
      return false;
    }

    isSubmitting.value = true;
    try {
      const whitelistMatch = (usersStore.studentWhitelist || []).find(
        (item) => String(item.fullName || '').toLowerCase() === newLeader.toLowerCase()
      );

      await adminService.emergencyTransferOwnership(target.id, {
        targetUserId: whitelistMatch.id,
        reason: cleanReason,
      });

      const oldLeader =
        target.leaderInfo?.name || stripLeaderSuffix(target.members?.[0]) || '—';
      const cleanedMembers = (target.members || []).map(stripLeaderSuffix).filter(Boolean);
      const others = cleanedMembers.filter((member) => member !== newLeader);
      target.members = [`${newLeader} (Trưởng nhóm)`, ...others];

      target.leaderInfo = {
        name: newLeader,
        studentId: whitelistMatch?.studentId || '—',
        email: whitelistMatch?.email || '—',
        phone: whitelistMatch?.phone || '—',
        className: whitelistMatch?.className || '—',
      };

      appendLocalAudit({
        action: 'TRANSFER_PROJECT_OWNER',
        targetEntity: 'Projects',
        targetId: target.code,
        summary: `Chuyển quyền trưởng nhóm ${target.code}: ${oldLeader} → ${newLeader}`,
        oldValues: { leader: oldLeader },
        newValues: { leader: newLeader, reason: cleanReason },
      });

      notify(`Đã chuyển quyền trưởng nhóm ${target.code} sang ${newLeader}.`);
      return true;
    } catch (error) {
      errorMessage.value = error?.message || 'Không chuyển được quyền trưởng nhóm.';
      notify(errorMessage.value, 'error');
      return false;
    } finally {
      isSubmitting.value = false;
    }
  }

  async function reviewCancellation(requestId, { decision, note = '' }) {
    const req = cancellations.value.find((item) => item.id === requestId);
    if (!req || req.status !== 'PENDING') return false;

    const nextDecision = decision === 'REJECTED' ? 'REJECTED' : 'APPROVED';
    const cleanNote = String(note || '').trim();
    if (cleanNote.length < 5) {
      notify('Vui lòng nhập ghi chú xử lý tối thiểu 5 ký tự.', 'warning');
      return false;
    }

    isSubmitting.value = true;
    try {
      await adminService.reviewProjectCancellationRequest(req.id, {
        decision: nextDecision,
        reviewNote: cleanNote,
      });
      req.status = nextDecision;
      req.reviewNote = cleanNote;

      const proj = findProjectByIdOrCode(req.project);
      if (nextDecision === 'APPROVED' && proj) {
        proj.status = 'CANCELLED';
      }

      appendLocalAudit({
        action: 'CANCEL_PROJECT_REVIEW',
        targetEntity: 'CancellationRequests',
        targetId: req.project,
        summary: `${nextDecision === 'APPROVED' ? 'Chấp thuận hủy dự án' : 'Từ chối đơn hủy'} ${req.project}`,
        oldValues: { status: 'PENDING' },
        newValues: { status: nextDecision, reviewNote: cleanNote },
      });

      notify(
        nextDecision === 'APPROVED'
          ? `Đã duyệt hủy dự án ${req.project}.`
          : `Đã từ chối đơn xin hủy ${req.project}.`
      );
      return true;
    } catch (error) {
      errorMessage.value = error?.message || 'Không duyệt được yêu cầu hủy dự án.';
      notify(errorMessage.value, 'error');
      return false;
    } finally {
      isSubmitting.value = false;
    }
  }

  async function respondMemberChange(requestId, { decision, note = '' }) {
    const req = changeRequests.value.find((item) => item.id === requestId);
    if (!req || req.status !== 'PENDING') return false;

    const nextDecision = decision === 'REJECTED' ? 'REJECTED' : 'APPROVED';
    const cleanReason = String(note || '').trim();

    isSubmitting.value = true;
    try {
      await adminService.reviewMemberChangeRequest(req.id, {
        response: nextDecision,
        responseReason: cleanReason,
      });
      req.status = nextDecision;
      req.responseReason = cleanReason;

      const proj = findProjectByIdOrCode(req.project);
      if (nextDecision === 'APPROVED' && proj) {
        if (req.type === 'ADD') {
          const exists = (proj.members || []).some(
            (member) => stripLeaderSuffix(member) === req.student
          );
          if (!exists) {
            proj.members = [...(proj.members || []), req.student];
          }
        } else {
          proj.members = (proj.members || []).filter(
            (member) => stripLeaderSuffix(member) !== req.student
          );
        }
      }

      appendLocalAudit({
        action: 'MEMBER_CHANGE_REVIEW',
        targetEntity: 'MemberChangeRequests',
        targetId: req.project,
        summary: `${nextDecision === 'APPROVED' ? 'Phê duyệt' : 'Từ chối'} ${req.type === 'ADD' ? 'thêm' : 'rút'} thành viên ${req.student} (${req.project})`,
        oldValues: { status: 'PENDING' },
        newValues: { status: nextDecision, responseReason: cleanReason || undefined },
      });

      notify(
        `Đã ${nextDecision === 'APPROVED' ? 'phê duyệt' : 'từ chối'} yêu cầu biến động thành viên ${req.project}.`
      );
      return true;
    } catch (error) {
      errorMessage.value = error?.message || 'Không xử lý được yêu cầu thay đổi thành viên.';
      notify(errorMessage.value, 'error');
      return false;
    } finally {
      isSubmitting.value = false;
    }
  }

  async function reassignProjectMentor(payload) {
    isSubmitting.value = true;
    try {
      const isSuccess = await mentorStore.reassignMentor(payload);
      if (!isSuccess) return false;

      const targetProject = findProjectByIdOrCode(payload.projectId || payload.projectCode);
      const nextMentor = (mentorStore.mentors || []).find((m) => m.id === payload.newMentorId);
      if (targetProject && nextMentor) {
        targetProject.advisorInfo = {
          name: nextMentor.name,
          email: nextMentor.email,
          unit: nextMentor.unit || '',
          phone: nextMentor.phone || '',
        };
      }
      return true;
    } finally {
      isSubmitting.value = false;
    }
  }

  async function setProjectAward(projectId, award = {}) {
    const target = findProjectByIdOrCode(projectId);
    if (!target) return false;

    isSubmitting.value = true;
    try {
      await adminService.setProjectAward(target.id, award);
      target.award = award;

      appendLocalAudit({
        action: 'SET_PROJECT_AWARD',
        targetEntity: 'Projects',
        targetId: target.code,
        summary: `Gán giải thưởng cho ${target.code}`,
        oldValues: { award: null },
        newValues: { award },
      });

      notify(`Đã gán giải thưởng cho ${target.code}.`);
      return true;
    } catch (error) {
      errorMessage.value = error?.message || 'Không gán được giải thưởng cho dự án.';
      notify(errorMessage.value, 'error');
      return false;
    } finally {
      isSubmitting.value = false;
    }
  }

  function syncCatalogRename({ kind, oldName, newName } = {}) {
    if (!oldName || !newName || oldName === newName) return;
    if (kind === 'category') {
      projects.value.forEach((proj) => {
        if (proj.category === oldName) proj.category = newName;
      });
      if (projectFilters.category === oldName) {
        projectFilters.category = newName;
      }
      return;
    }
    if (kind === 'faculty') {
      projects.value.forEach((proj) => {
        if (proj.faculty === oldName) proj.faculty = newName;
      });
    }
  }

  // Xuất Excel chuẩn CTUT từ Backend cho danh sách dự án
  async function exportProjectsExcelBackend() {
    try {
      isSubmitting.value = true;
      const params = {
        keyword: projectFilters.keyword || undefined,
        competitionId: projectFilters.competitionId || undefined,
        category: projectFilters.category || undefined,
        status: projectFilters.status || undefined,
        level: projectFilters.level || undefined,
      };
      const res = await adminService.exportProjectsExcel(params);
      const contentDisposition = res.headers?.['content-disposition'];
      const filename = extractFilenameFromHeader(contentDisposition) || `Danh_sach_ho_so_du_an_${new Date().toISOString().slice(0, 10)}.xlsx`;
      const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      link.click();
      URL.revokeObjectURL(link.href);
      notify('Đã xuất danh sách hồ sơ dự án ra Excel chuẩn CTUT.');
    } catch (err) {
      const msg = err?.response?.data?.message || err.message || 'Xuất Excel thất bại.';
      notify(msg, 'error');
      throw err;
    } finally {
      isSubmitting.value = false;
    }
  }

  return {
    isLoading,
    isSubmitting,
    errorMessage,
    activeTab,
    projectFilters,
    cancelStatusFilter,
    changeStatusFilter,
    pagination,
    localAuditLogs,
    projects,
    cancellations,
    changeRequests,
    pendingCancelsCount,
    pendingChangesCount,
    competitionOptions,
    competitionCodeMap,
    categoryOptions,
    projectTitleByCodeMap,
    hasProjectFilters,
    filteredProjects,
    paginatedProjects,
    filteredCancellations,
    paginatedCancellations,
    filteredChangeRequests,
    paginatedChangeRequests,
    setActiveTab,
    setProjectFilter,
    resetProjectFilters,
    setCancelStatusFilter,
    setChangeStatusFilter,
    setPage,
    setPageSize,
    findProjectByIdOrCode,
    getCompetitionCode,
    resolveCurrentMentorForProject,
    getAvailableReassignMentors,
    loadProjectsData,
    changeProjectStatus,
    promoteProject,
    transferProjectOwner,
    setProjectAward,
    reviewCancellation,
    respondMemberChange,
    reassignProjectMentor,
    syncCatalogRename,
    exportProjectsExcelBackend,
  };
});
