import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { useToastStore } from '@/stores/toast';
import adminService from '@/modules/administration/services/adminService';
import {
  getRoundProjects as filterRoundProjects,
  paginateItems,
  summarizeCouncil,
} from '@/modules/administration/utils/judgingHelpers';

const TABLE_KEYS = ['councils', 'evaluations', 'emergencies', 'overrides'];
const PAGE_SIZE_OPTIONS = [5, 10, 20];

function createEmptyJudgingState() {
  return {
    competitions: [],
    projects: [],
    judges: [],
    rubrics: [],
    councils: [],
    evaluations: [],
    emergencies: [],
    overrides: [],
    auditLogs: [],
  };
}

function formatTodayDate(date = new Date()) {
  return new Intl.DateTimeFormat('vi-VN').format(date);
}

function formatTimestamp(date = new Date()) {
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

export const useAdminJudgingStore = defineStore('adminJudging', () => {
  const initialState = createEmptyJudgingState();
  const competitions = ref(initialState.competitions);
  const projects = ref(initialState.projects);
  const judges = ref(initialState.judges);
  const rubrics = ref(initialState.rubrics);
  const councils = ref(initialState.councils);
  const evaluations = ref(initialState.evaluations);
  const emergencies = ref(initialState.emergencies);
  const overrides = ref(initialState.overrides);
  const auditLogs = ref(initialState.auditLogs);

  const appeals = ref([]);
  const isLoading = ref(false);
  const apiError = ref(null);
  const roundResults = ref(null);
  const toastStore = useToastStore();

  const filters = ref({
    councilCompetitionId: '',
    assignmentsRoundKey: 'all',
  });
  const pages = ref({ councils: 1, evaluations: 1, emergencies: 1, overrides: 1 });
  const pageSizes = ref({ councils: 5, evaluations: 5, emergencies: 5, overrides: 5 });

  const roundOptions = computed(() =>
    competitions.value.flatMap((competition) =>
      (competition.rounds || []).map((round) => ({
        key: `${competition.id}:${round.roundNumber}`,
        competitionId: competition.id,
        roundNumber: Number(round.roundNumber),
        label: `${competition.code} · Vòng ${round.roundNumber} — ${round.roundName}`,
      }))
    )
  );
  const filteredCouncils = computed(() =>
    filters.value.councilCompetitionId
      ? councils.value.filter(
          (council) => council.competitionId === filters.value.councilCompetitionId
        )
      : councils.value
  );
  const filteredEvaluations = computed(() => {
    const key = filters.value.assignmentsRoundKey;
    if (!key || key === 'all') return evaluations.value;
    const [competitionId, roundNumber] = key.split(':');
    return evaluations.value.filter(
      (evaluation) =>
        evaluation.competitionId === competitionId &&
        Number(evaluation.roundNumber) === Number(roundNumber)
    );
  });
  const councilPagination = computed(() =>
    paginateItems(filteredCouncils.value, pages.value.councils, pageSizes.value.councils)
  );
  const evaluationPagination = computed(() =>
    paginateItems(filteredEvaluations.value, pages.value.evaluations, pageSizes.value.evaluations)
  );
  const emergencyPagination = computed(() =>
    paginateItems(emergencies.value, pages.value.emergencies, pageSizes.value.emergencies)
  );
  const overridePagination = computed(() =>
    paginateItems(overrides.value, pages.value.overrides, pageSizes.value.overrides)
  );
  const evaluationCounts = computed(() => ({
    total: filteredEvaluations.value.length,
    submitted: filteredEvaluations.value.filter((item) => item.status === 'SUBMITTED').length,
    draft: filteredEvaluations.value.filter((item) => item.status === 'DRAFT').length,
  }));
  const pendingEmergencyCount = computed(
    () => emergencies.value.filter((item) => item.status === 'PENDING').length
  );
  const activeOverrideCount = computed(
    () => overrides.value.filter((item) => item.status === 'ACTIVE').length
  );
  const judgingBadgeCount = computed(
    () => pendingEmergencyCount.value + activeOverrideCount.value
  );

  function createId(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function addAuditLog(action, targetId, summary) {
    auditLogs.value.unshift({
      id: createId('audit'),
      timestamp: formatTimestamp(),
      isToday: true,
      action,
      targetId,
      summary,
    });
  }

  function getTableItems(tableKey) {
    if (tableKey === 'councils') return filteredCouncils.value;
    if (tableKey === 'evaluations') return filteredEvaluations.value;
    if (tableKey === 'emergencies') return emergencies.value;
    if (tableKey === 'overrides') return overrides.value;
    return [];
  }

  function setFilter(key, value) {
    if (key === 'councilCompetitionId') {
      const isValid = !value || competitions.value.some((item) => item.id === value);
      if (!isValid) return false;
      filters.value.councilCompetitionId = value;
      pages.value.councils = 1;
      return true;
    }

    if (key === 'assignmentsRoundKey') {
      const isValid = value === 'all' || roundOptions.value.some((item) => item.key === value);
      if (!isValid) return false;
      filters.value.assignmentsRoundKey = value;
      pages.value.evaluations = 1;
      return true;
    }

    return false;
  }

  function setPage(tableKey, page) {
    if (!TABLE_KEYS.includes(tableKey)) return false;
    const totalPages = Math.max(1, Math.ceil(getTableItems(tableKey).length / pageSizes.value[tableKey]));
    pages.value[tableKey] = Math.min(Math.max(1, Number(page) || 1), totalPages);
    return true;
  }

  function setPageSize(tableKey, pageSize) {
    if (!TABLE_KEYS.includes(tableKey) || !PAGE_SIZE_OPTIONS.includes(Number(pageSize))) return false;
    pageSizes.value[tableKey] = Number(pageSize);
    pages.value[tableKey] = 1;
    return true;
  }

  function getProjectByIdOrCode(projectIdOrCode) {
    return projects.value.find(
      (project) => project.id === projectIdOrCode || project.code === projectIdOrCode
    );
  }

  function getJudgeByEmail(email) {
    return judges.value.find((judge) => judge.email === email);
  }

  function getRoundProjects(competitionId, roundNumber) {
    return filterRoundProjects(projects.value, competitionId, roundNumber);
  }

  function getCouncilSummary(councilId) {
    const council = councils.value.find((item) => item.id === councilId);
    return summarizeCouncil(council, evaluations.value, projects.value);
  }

  function getRoundContext(roundKey) {
    if (!roundKey || roundKey === 'all') return null;
    const [competitionId, roundNumber] = roundKey.split(':');
    return { competitionId, roundNumber: Number(roundNumber) };
  }

  function extractList(response) {
    if (!response) return [];
    const payload = response && response.data !== undefined ? response.data : response;
    if (Array.isArray(payload)) return payload;
    if (payload && Array.isArray(payload.evaluations)) return payload.evaluations;
    if (payload && Array.isArray(payload.items)) return payload.items;
    return [];
  }

  function mapJudges(list) {
    return (list || []).map((u) => ({
      id: String(u._id || u.id || ''),
      email: String(u.email || ''),
      name: String(u.fullName || u.name || u.email || ''),
      unit: String(u.unit || ''),
      staffCode: String(u.staffCode || ''),
      phone: String(u.phone || ''),
    }));
  }

  function mapProjects(list) {
    return (list || []).map((p) => ({
      id: String(p._id || p.id || ''),
      code: String(p.code || ''),
      title: String(p.title || p.name || ''),
      faculty: String(p.faculty || ''),
      competitionId: String(p.competitionId?._id || p.competitionId || 'GLOBAL'),
      status: p.status || 'ACTIVE',
      currentRound: String(p.currentRound || ''),
    }));
  }

  function mapEvaluations(list) {
    return (list || []).map((e) => {
      const round = e.evaluationRoundId || {};
      const project = e.projectId || {};
      const evaluator = e.evaluatorId || {};
      const rubric = e.rubricVersionId || {};
      return {
        id: String(e._id || e.id || ''),
        competitionId: String(round.competitionId?._id || round.competitionId || 'GLOBAL'),
        roundNumber: Number(round.roundNumber || 1),
        projectId: String(project._id || project.id || e.projectId || ''),
        project: String(project.code || ''),
        judgeEmail: String(evaluator.email || ''),
        judge: String(evaluator.fullName || evaluator.name || evaluator.email || ''),
        rubricId: String(rubric._id || rubric.id || rubric || ''),
        rubric: String(rubric.name || ''),
        status: e.status || 'DRAFT',
        score: Number.isFinite(Number(e.totalScore)) ? Number(e.totalScore) : null,
      };
    });
  }

  function mapCompetitions(rounds) {
    const competitionsById = new Map();
    for (const r of rounds || []) {
      const source = r.competitionId;
      const id = String(source?._id || source || 'GLOBAL');
      if (!competitionsById.has(id)) {
        competitionsById.set(id, {
          id,
          code: source?.code || id,
          title: source?.name || 'Đợt chấm chưa liên kết cuộc thi',
          rounds: [],
        });
      }
      competitionsById.get(id).rounds.push({
        roundNumber: Number(r.roundNumber || 1),
        roundName: String(r.roundName || `Vòng ${r.roundNumber || 1}`),
        status: r.status || 'OPEN',
        isPublished: r.isPublished === true,
        id: String(r._id || r.id || ''),
      });
    }
    return [...competitionsById.values()];
  }

  function mapOverrides(list) {
    return (list || []).map((o) => {
      const scoreOverride = o.scoreOverride || o;
      const project = scoreOverride.project || scoreOverride.projectId || {};
      const overriddenBy = scoreOverride.overriddenBy;
      const byName = (overriddenBy && typeof overriddenBy === 'object')
        ? (overriddenBy.fullName || overriddenBy.username || overriddenBy.email || '')
        : (scoreOverride.by || 'Quản trị viên');
      const status = scoreOverride.status === 'APPLIED' ? 'ACTIVE' : scoreOverride.status;
      return {
        id: String(scoreOverride._id || scoreOverride.id || o.id || ''),
        competitionId: 'GLOBAL',
        roundNumber: Number(scoreOverride.roundNumber || 1),
        projectId: String(project._id || project.id || scoreOverride.projectId || ''),
        project: String(project.code || scoreOverride.project || ''),
        criterion: String(scoreOverride.criterionName || scoreOverride.criterion || scoreOverride.criterionId || 'Tổng điểm đánh giá'),
        from: Number(scoreOverride.originalScore ?? scoreOverride.from ?? 0),
        to: Number(scoreOverride.overriddenScore ?? scoreOverride.newScore ?? scoreOverride.to ?? 0),
        reason: String(scoreOverride.reason || ''),
        by: String(byName),
        date: String(scoreOverride.createdAt || scoreOverride.date || formatTodayDate()),
        status,
      };
    });
  }

  function mapEmergencies(list) {
    return (list || []).map((e) => {
      const project = e.project || {};
      const originalJudge = e.originalJudgeId;
      const replacementJudge = e.replacementJudgeId;
      const fromName = (originalJudge && typeof originalJudge === 'object')
        ? (originalJudge.fullName || originalJudge.username || originalJudge.email || '')
        : (e.originalJudge || e.from || '');
      const toName = (replacementJudge && typeof replacementJudge === 'object')
        ? (replacementJudge.fullName || replacementJudge.username || replacementJudge.email || '')
        : (e.replacementJudge || e.to || '');
      return {
        id: String(e._id || e.id || ''),
        competitionId: 'GLOBAL',
        roundNumber: Number(e.roundNumber || 1),
        projectId: String(project._id || project.id || e.projectId || ''),
        project: String(project.code || e.project || ''),
        fromEmail: String(originalJudge?.email || e.originalJudgeEmail || e.fromEmail || ''),
        toEmail: String(replacementJudge?.email || e.replacementJudgeEmail || e.toEmail || ''),
        from: fromName,
        to: toName,
        reason: String(e.reason || ''),
        date: String(e.createdAt || e.date || formatTodayDate()),
        status: e.status || 'PENDING',
      };
    });
  }

  function mapAppeals(list) {
    return (list || []).map((a) => ({
      id: String(a._id || a.id || a.appealId || ''),
      projectId: String((a.project && a.project._id) || a.projectId || ''),
      status: String(a.status || 'PENDING'),
      reason: String(a.reason || a.content || ''),
      adminResponse: String(a.adminResponse || a.response || ''),
      createdAt: String(a.createdAt || a.date || formatTodayDate()),
    }));
  }

  async function loadJudgingData() {
    isLoading.value = true;
    apiError.value = null;
    try {
      const [roundsResp, evaluationsResp, judgesResp, projectsResp, overridesResp, emergenciesResp, appealsResp] = await Promise.allSettled([
        adminService.listRounds(),
        adminService.listAllEvaluations(),
        adminService.listJudges(),
        adminService.listAdminProjects(),
        adminService.listScoreOverrides(),
        adminService.listEmergencyJudgeReassignments(),
        adminService.listAppeals(),
      ]);

      competitions.value = mapCompetitions(extractList(roundsResp.value));
      evaluations.value = mapEvaluations(extractList(evaluationsResp.value));
      judges.value = mapJudges(extractList(judgesResp.value));
      projects.value = mapProjects(extractList(projectsResp.value));
      overrides.value = mapOverrides(extractList(overridesResp.value));
      emergencies.value = mapEmergencies(extractList(emergenciesResp.value));
      appeals.value = mapAppeals(extractList(appealsResp.value));
      await loadCouncils();
    } catch (err) {
      apiError.value = err;
      toastError(err);
    } finally {
      isLoading.value = false;
    }
  }

  function toastError(err) {
    const toastStore = useToastStore();
    toastStore.add({ type: 'error', message: err?.message || 'Không tải được dữ liệu từ máy chủ.' });
  }

  async function saveCouncil(councilId, draft) {
    const name = String(draft?.name || '').trim();
    const decisionNumber = String(draft?.decisionNumber || '').trim().toUpperCase();
    const competitionId = String(draft?.competitionId || '');
    const roundNumber = Number(draft?.roundNumber);
    const chairEmail = String(draft?.chairEmail || '').trim().toLowerCase();
    const secretaryEmail = String(draft?.secretaryEmail || '').trim().toLowerCase();

    if (!name || !decisionNumber || !competitionId || !roundNumber || !chairEmail || !secretaryEmail) {
      return { ok: false, message: 'Vui lòng điền đầy đủ thông tin bắt buộc của hội đồng.' };
    }
    if (chairEmail === secretaryEmail) {
      return { ok: false, message: 'Chủ tịch và Thư ký hội đồng phải là hai người khác nhau.' };
    }

    const memberEmails = [...new Set([chairEmail, secretaryEmail, ...(draft.memberEmails || [])])]
      .filter((email) => Boolean(getJudgeByEmail(email)));

    const payload = {
      name,
      decisionNumber,
      competitionId,
      roundNumber,
      chairEmail,
      secretaryEmail,
      memberEmails,
      note: String(draft.note || '').trim(),
    };

    try {
      if (councilId) {
        await adminService.updateJudgingCouncil(councilId, payload);
      } else {
        await adminService.createJudgingCouncil(payload);
      }
      await loadCouncils();
      return { ok: true, council: { id: councilId || 'new' } };
    } catch (error) {
      return { ok: false, message: error?.message || 'Không lưu được hội đồng.' };
    }
  }

  async function deleteCouncil(councilId) {
    try {
      await adminService.deleteJudgingCouncil(councilId);
      setPage('councils', pages.value.councils);
      await loadCouncils();
      return true;
    } catch (error) {
      toastError(error);
      return false;
    }
  }

  async function loadCouncils() {
    try {
      const res = await adminService.listJudgingCouncils({ limit: 200 });
      const list = res?.data?.items || res?.data || res?.items || [];
      councils.value = (Array.isArray(list) ? list : []).map((c) => ({
        id: String(c._id || c.id),
        competitionId: String(c.competitionId?._id || c.competitionId || ''),
        roundNumber: Number(c.roundNumber || 1),
        competition: c.competition
          ? {
              _id: String(c.competition._id || c.competition.id || ''),
              code: c.competition.code || '',
              title: c.competition.title || c.competition.name || '',
            }
          : null,
        round: c.round
          ? {
              _id: String(c.round._id || c.round.id || ''),
              roundNumber: Number(c.round.roundNumber || 1),
              roundName: c.round.roundName || `Vòng ${c.round.roundNumber || 1}`,
            }
          : null,
        projectCount: Number(c.projectCount || 0),
        projects: Array.isArray(c.projects)
          ? c.projects.map((p) => ({ id: String(p._id || p.id || ''), code: p.code || '', title: p.title || p.name || '' }))
          : [],
        name: c.name || '',
        decisionNumber: c.decisionNumber || '',
        chairEmail: c.chairEmail || '',
        secretaryEmail: c.secretaryEmail || '',
        memberEmails: c.memberEmails || [],
        status: c.status || 'ACTIVE',
        note: c.note || '',
        createdAt: c.createdAt ? formatTodayDate(new Date(c.createdAt)) : formatTodayDate(),
      }));
    } catch (err) {
      toastError(err);
    }
  }

  async function assignRound(payload) {
    const roundNumber = Number(payload?.roundNumber);
    const judgeEmails = [...new Set(payload?.judgeEmails || [])];
    const projectIds = [...new Set(payload?.projectIds || [])];
    const rubric = rubrics.value.find((item) => item.id === payload.rubricId);
    const competition = competitions.value.find((item) => item.id === payload.competitionId);
    const round = competition?.rounds.find(
      (r) => Number(r.roundNumber) === roundNumber
    );

    if (!round || !judgeEmails.length || !projectIds.length || !rubric) {
      return { ok: false, message: 'Chọn vòng, giám khảo, dự án và bộ tiêu chí trước khi lưu.' };
    }

    const judgeIds = judgeEmails
      .map((email) => judges.value.find((j) => j.email === email)?.id)
      .filter(Boolean);
    if (judgeIds.length !== judgeEmails.length) {
      return { ok: false, message: 'Không tìm thấy giám khảo cho một số email đã chọn.' };
    }

    try {
      const result = await adminService.bulkAssignJudges({
        evaluationRoundId: round.id,
        projectIds,
        judgeIds,
        rubricVersionId: rubric.id,
        councilId: payload.councilId || undefined,
      });
      filters.value.assignmentsRoundKey = `${competition.id}:${roundNumber}`;
      pages.value.evaluations = 1;
      addAuditLog('ASSIGN_ROUND', round.id, `Tạo ${result.totalAssigned || 0} phiếu chấm.`);
      await loadJudgingData();
      return { ok: true, createdCount: result.totalAssigned || 0, duplicateCount: 0, data: result };
    } catch (err) {
      if (err.status === 409) {
        return {
          ok: false,
          message: err.message || 'Một số phân công đã tồn tại.',
          conflicts: err.data?.conflicts,
          assigned: err.data?.assigned,
          code: err.code,
        };
      }
      return { ok: false, message: err.message || 'Phân công giám khảo thất bại.' };
    }
  }

  async function createEmergency(draft) {
    const project = getProjectByIdOrCode(draft?.projectId);
    const originalJudge = getJudgeByEmail(draft?.originalJudgeEmail);
    const replacementJudge = getJudgeByEmail(draft?.replacementJudgeEmail);
    const reason = String(draft?.reason || '').trim();

    if (!project || !originalJudge || !replacementJudge) {
      return { ok: false, message: 'Vui lòng chọn dự án và hai giám khảo hợp lệ.' };
    }
    if (originalJudge.email === replacementJudge.email) {
      return { ok: false, message: 'Giám khảo thay thế phải khác giám khảo hiện tại.' };
    }
    if (reason.length < 5) {
      return { ok: false, message: 'Lý do điều chuyển cần có ít nhất 5 ký tự.' };
    }

    try {
      const result = await adminService.createEmergencyJudgeReassignment({
        projectId: project.id,
        originalJudgeId: originalJudge.id,
        replacementJudgeId: replacementJudge.id,
        reason,
      });
      const reassignment = result.data?.reassignment || {};
      addAuditLog('CREATE_EMERGENCY', String(reassignment._id || reassignment.id || ''), `Tạo lệnh điều chuyển giám khảo ${project.code}.`);
      await loadJudgingData();
      return { ok: true, emergency: reassignment };
    } catch (err) {
      if (err.status === 409) {
        return { ok: false, message: err.message || 'Lệnh điều chuyển đã tồn tại hoặc xung đột.' };
      }
      return { ok: false, message: err.message || 'Tạo lệnh điều chuyển thất bại.' };
    }
  }

  async function completeEmergency(emergencyId) {
    const emergency = emergencies.value.find((item) => item.id === emergencyId);
    if (!emergency || emergency.status !== 'PENDING') return { ok: false };

    try {
      const result = await adminService.completeEmergencyJudgeReassignment(emergencyId, {
        preserveDraft: true,
      });
      addAuditLog('COMPLETE_EMERGENCY', emergencyId, `Hoàn tất điều chuyển ${emergency.project || ''}.`);
      await loadJudgingData();
      return { ok: true, evaluation: result.data?.evaluation };
    } catch (err) {
      if (err.status === 409) {
        return { ok: false, message: err.message || 'Không thể hoàn tất do xung đột.' };
      }
      return { ok: false, message: err.message || 'Hoàn tất điều chuyển thất bại.' };
    }
  }

  async function createOverride(draft) {
    const project = getProjectByIdOrCode(draft?.projectId);
    const originalScore = Number(draft?.originalScore);
    const newScore = Number(draft?.newScore);
    const reason = String(draft?.reason || '').trim();
    const rubric = rubrics.value.find((item) => item.status !== 'Deprecated') || rubrics.value[0];
    const criterion = (rubric?.criteria || [])[0];

    if (!project || !rubric || !criterion) {
      return { ok: false, message: 'Vui lòng chọn dự án và bộ tiêu chí hợp lệ.' };
    }
    if (!Number.isFinite(originalScore) || !Number.isFinite(newScore) || originalScore < 0 || originalScore > 10 || newScore < 0 || newScore > 10) {
      return { ok: false, message: 'Điểm phải nằm trong khoảng 0–10.' };
    }
    if (reason.length < 5) {
      return { ok: false, message: 'Lý do điều chỉnh cần có ít nhất 5 ký tự.' };
    }

    try {
      const result = await adminService.createScoreOverride({
        rubricId: rubric.id,
        criterionId: criterion.id,
        projectId: project.id,
        overriddenScore: newScore,
        originalScore,
        reason,
      });
      const scoreOverride = result.data?.scoreOverride || {};
      addAuditLog('SCORE_OVERRIDE', String(scoreOverride._id || scoreOverride.id || ''), `Điều chỉnh điểm ${project.code}: ${originalScore} → ${newScore}.`);
      await loadJudgingData();
      return { ok: true, override: scoreOverride };
    } catch (err) {
      if (err.status === 409) {
        return { ok: false, message: err.message || 'Điểm đã được điều chỉnh rồi.' };
      }
      return { ok: false, message: err.message || 'Điều chỉnh điểm thất bại.' };
    }
  }

  async function revokeRecord(kind, recordId, reason) {
    const cleanReason = String(reason || '').trim();
    if (cleanReason.length < 5) {
      return { ok: false, message: 'Lý do thu hồi cần có ít nhất 5 ký tự.' };
    }

    try {
      if (kind === 'override') {
        const result = await adminService.revokeScoreOverride(recordId, { revokeReason: cleanReason });
        addAuditLog('REVOKE_OVERRIDE', recordId, `Thu hồi điều chỉnh điểm.`);
        await loadJudgingData();
        return { ok: true, data: result.data };
      }
      if (kind === 'emergency') {
        const result = await adminService.revokeEmergencyJudgeReassignment(recordId, { revokeReason: cleanReason });
        addAuditLog('REVOKE_EMERGENCY', recordId, `Thu hồi lệnh điều chuyển.`);
        await loadJudgingData();
        return { ok: true, data: result.data };
      }
      return { ok: false, message: 'Loại bản ghi không hợp lệ.' };
    } catch (err) {
      if (err.status === 409) {
        return { ok: false, message: err.message || 'Không thể thu hồi do xung đột.' };
      }
      return { ok: false, message: err.message || 'Thu hồi thất bại.' };
    }
  }

  async function assignJudge(payload) {
    try {
      const result = await adminService.assignJudge({
        evaluationRoundId: payload.evaluationRoundId,
        projectId: payload.projectId,
        evaluatorId: payload.evaluatorId,
        rubricVersionId: payload.rubricVersionId,
      });
      await loadJudgingData();
      return { ok: true, data: result.data };
    } catch (err) {
      if (err.status === 409) {
        return { ok: false, message: err.message || 'Giám khảo đã được phân công.', conflicts: err.data?.conflicts };
      }
      return { ok: false, message: err.message || 'Phân công giám khảo thất bại.' };
    }
  }

  async function publishRound(roundId) {
    if (!roundId) return { ok: false, message: 'Thiếu ID vòng thi.' };
    try {
      await adminService.publishRound(roundId);
      toastStore.add({ message: 'Đã công bố kết quả vòng thi.', type: 'success' });
      await loadJudgingData();
      return { ok: true };
    } catch (err) {
      return { ok: false, message: err?.message || 'Công bố kết quả thất bại.' };
    }
  }

  async function fetchRoundResults(roundId) {
    if (!roundId) return null;
    try {
      const result = await adminService.getRoundResults(roundId);
      roundResults.value = result.data || result;
      return roundResults.value;
    } catch (err) {
      roundResults.value = null;
      throw err;
    }
  }

  async function reviewAppeal(appealId, payload) {
    try {
      const result = await adminService.reviewAppeal(appealId, payload);
      await loadJudgingData();
      return { ok: true, data: result.data };
    } catch (err) {
      if (err.status === 409) {
        return { ok: false, message: err.message || 'Không thể xem xét phúc khảo.' };
      }
      return { ok: false, message: err.message || 'Xem xét phúc khảo thất bại.' };
    }
  }

  // Xuất Excel báo cáo tổng hợp điểm
  async function exportResultsExcel(competitionId = '') {
    try {
      isLoading.value = true;
      const res = await adminService.exportResultsExcel({ competitionId });
      const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `Bang_tong_hop_diem_${new Date().toISOString().slice(0, 10)}.xlsx`;
      link.click();
      URL.revokeObjectURL(link.href);
      toastStore.add({ message: 'Đã xuất bảng tổng hợp điểm ra Excel chuẩn CTUT.', type: 'success' });
    } catch (err) {
      const msg = err?.response?.data?.message || err.message || 'Xuất Excel thất bại.';
      toastStore.add({ message: msg, type: 'error' });
      throw err;
    } finally {
      isLoading.value = false;
    }
  }

  // Xuất Excel danh sách phúc khảo
  async function exportAppealsExcel() {
    try {
      isLoading.value = true;
      const res = await adminService.exportAppealsExcel();
      const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `Danh_sach_phuc_khao_${new Date().toISOString().slice(0, 10)}.xlsx`;
      link.click();
      URL.revokeObjectURL(link.href);
      toastStore.add({ message: 'Đã xuất danh sách phúc khảo ra Excel chuẩn CTUT.', type: 'success' });
    } catch (err) {
      const msg = err?.response?.data?.message || err.message || 'Xuất Excel thất bại.';
      toastStore.add({ message: msg, type: 'error' });
      throw err;
    } finally {
      isLoading.value = false;
    }
  }

  function runLegacyCheck(limit) {
    const count = Number(limit);
    if (!Number.isInteger(count) || count < 0 || count > 5000) {
      return { ok: false, message: 'Số lượng cần là số nguyên trong khoảng 0–5.000.' };
    }

    return {
      ok: true,
      checkedCount: Math.min(count, evaluations.value.length),
      remainingCount: Math.max(0, count - evaluations.value.length),
    };
  }

  return {
    competitions,
    projects,
    judges,
    rubrics,
    councils,
    evaluations,
    emergencies,
    overrides,
    appeals,
    auditLogs,
    isLoading,
    apiError,
    roundResults,
    filters,
    pages,
    pageSizes,
    roundOptions,
    filteredCouncils,
    filteredEvaluations,
    councilPagination,
    evaluationPagination,
    emergencyPagination,
    overridePagination,
    evaluationCounts,
    pendingEmergencyCount,
    activeOverrideCount,
    judgingBadgeCount,
    getProjectByIdOrCode,
    getJudgeByEmail,
    getRoundProjects,
    getRoundContext,
    getCouncilSummary,
    setFilter,
    setPage,
    setPageSize,
    saveCouncil,
    deleteCouncil,
    loadCouncils,
    assignRound,
    createEmergency,
    completeEmergency,
    createOverride,
    revokeRecord,
    loadJudgingData,
    fetchRoundResults,
    publishRound,
    assignJudge,
    reviewAppeal,
    exportResultsExcel,
    exportAppealsExcel,
    runLegacyCheck,
  };
});
