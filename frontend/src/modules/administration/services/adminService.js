import httpClient from '@/services/http/httpClient';

function mapErrorMessage(message, status, code) {
  const msg = String(message || '');
  if (status >= 500 || /Request failed with status code 5\d\d/i.test(msg)) {
    return 'Hệ thống đang tạm thời gián đoạn, vui lòng thử lại sau ít phút.';
  }
  if (code === 'ERR_NETWORK' || /Network Error/i.test(msg)) {
    return 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng.';
  }
  if (code === 'ECONNABORTED' || /timeout/i.test(msg)) {
    return 'Yêu cầu quá thời gian chờ, vui lòng thử lại.';
  }
  return message || 'Đã xảy ra lỗi. Vui lòng thử lại.';
}

function normalize(error) {
  const err = error?.response?.data || error;
  const mappedMessage = mapErrorMessage(err?.message || error?.message, error?.response?.status, error?.code);
  const e = new Error(mappedMessage);
  e.code = err?.code || error?.code;
  e.status = error?.response?.status;
  e.errors = err?.errors;
  e.data = err?.data;
  return e;
}

async function request(config) {
  try {
    const res = await httpClient(config);
    // For blob responses (Excel export/import templates) return the FULL Axios
    // response so callers can read both `data` (Blob) and `headers`
    // (Content-Disposition for dynamic filename). JSON APIs keep unwrapping.
    if (config.responseType === 'blob') {
      return res;
    }
    return res.data;
  } catch (error) {
    // For blob responses, error.response.data might be a Blob
    if (error.response?.data instanceof Blob) {
      const text = await error.response.data.text();
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = { message: text };
      }
      const e = new Error(parsed?.message || 'Đã xảy ra lỗi. Vui lòng thử lại.');
      e.code = parsed?.code || error.code;
      e.status = error.response?.status;
      e.errors = parsed?.errors;
      e.data = parsed?.data;
      throw e;
    }
    throw normalize(error);
  }
}

export const adminService = {
  // Dashboard & audit
  getHealth: () => request({ method: 'GET', url: '/admin/health' }),
  getDashboardSummary: () => request({ method: 'GET', url: '/admin/dashboard/summary' }),
  getAuditLogs: (params = {}) => request({ method: 'GET', url: '/admin/audit-logs', params }),
  exportAuditLogs: (params = {}) => request({ method: 'GET', url: '/admin/audit-logs/export', params, responseType: 'blob' }),
  getEmailLogs: (params = {}) => request({ method: 'GET', url: '/admin/email-logs', params }),

  // Users (admin-scoped)
  listUsers: (params = {}) => request({ method: 'GET', url: '/admin/users', params }),
  createUser: (payload) => request({ method: 'POST', url: '/admin/users', data: payload }),
  updateUser: (id, payload) => request({ method: 'PATCH', url: `/admin/users/${id}`, data: payload }),
  getUserDetail: (id) => request({ method: 'GET', url: `/admin/users/${id}` }),
  updateUserRole: (id, role) => request({ method: 'PATCH', url: `/admin/users/${id}/role`, data: { role } }),
  updateUserStatus: (id, status, payload = {}) => request({ method: 'PATCH', url: `/admin/users/${id}/status`, data: { status, ...payload } }),
  resetUserPassword: (id, payload) => request({ method: 'POST', url: `/admin/users/${id}/reset-password`, data: payload }),
  importUsers: (payload) => request({ method: 'POST', url: '/admin/users/import', data: payload }),
  previewUsersImport: (rows) => request({ method: 'POST', url: '/admin/users/import/preview', data: { rows } }),
  // Mentors (giảng viên cố vấn)
  createMentor: (payload) => request({ method: 'POST', url: '/admin/mentors', data: payload }),
  updateMentor: (id, payload) => request({ method: 'PATCH', url: `/admin/mentors/${id}`, data: payload }),
  updateMentorStatus: (id, payload) => request({ method: 'PATCH', url: `/admin/mentors/${id}/status`, data: payload }),
  listStudentWhitelist: (params = {}) => request({ method: 'GET', url: '/admin/student-whitelist', params }),
  createStudentWhitelist: (payload) => request({ method: 'POST', url: '/admin/student-whitelist', data: payload }),
  updateStudentWhitelist: (id, payload) => request({ method: 'PATCH', url: `/admin/student-whitelist/${id}`, data: payload }),
  deleteStudentWhitelist: (id) => request({ method: 'DELETE', url: `/admin/student-whitelist/${id}` }),
  importStudentWhitelist: (formData) => request({ method: 'POST', url: '/admin/student-whitelist/import', data: formData, headers: { 'Content-Type': 'multipart/form-data' } }),
  getUserWhitelist: (params = {}) => request({ method: 'GET', url: '/admin/judge-whitelist', params }),
  createJudgeWhitelist: (payload) => request({ method: 'POST', url: '/admin/judge-whitelist', data: payload }),
  updateJudgeWhitelist: (id, payload) => request({ method: 'PATCH', url: `/admin/judge-whitelist/${id}`, data: payload }),
  importWhitelist: (formData) => request({ method: 'POST', url: '/admin/judge-whitelist/import', data: formData, headers: { 'Content-Type': 'multipart/form-data' } }),
  deleteJudgeWhitelist: (id) => request({ method: 'DELETE', url: `/admin/judge-whitelist/${id}` }),
  // Judges / mentors / rounds lookups for dropdowns

  // Evaluation rounds / stages
  listRounds: (params = {}) => request({ method: 'GET', url: '/admin/evaluations/rounds', params }),
  createRound: (payload) => request({ method: 'POST', url: '/admin/evaluations/rounds', data: payload }),
  updateRound: (id, payload) => request({ method: 'PATCH', url: `/admin/evaluations/rounds/${id}`, data: payload }),
  listRoundAssignments: (roundId) => request({ method: 'GET', url: `/admin/evaluations/rounds/${roundId}/assignments` }),
  assignJudge: (payload) => request({ method: 'POST', url: '/admin/evaluations/assign', data: payload }),
  publishRound: (id) => request({ method: 'POST', url: `/admin/evaluations/rounds/${id}/publish` }),
  closeRound: (id) => request({ method: 'POST', url: `/admin/evaluations/rounds/${id}/close` }),
  getRoundResults: (id) => request({ method: 'GET', url: `/admin/evaluations/rounds/${id}/results` }),
  bulkAssignJudges: (payload) => request({ method: 'POST', url: '/admin/evaluations/bulk-assign', data: payload }),
  listAllEvaluations: (params = {}) => request({ method: 'GET', url: '/admin/evaluations', params }),

  // Competitions & Catalogs (admin-scoped — sẵn sàng khớp API backend khi mở rộng)
  listCompetitions: (params = {}) => request({ method: 'GET', url: '/admin/competitions', params }),
  getCompetition: (competitionId) => request({ method: 'GET', url: `/admin/competitions/${competitionId}` }),
  createCompetition: (payload) => request({ method: 'POST', url: '/admin/competitions', data: payload }),
  updateCompetition: (competitionId, payload) => request({ method: 'PUT', url: `/admin/competitions/${competitionId}`, data: payload }),
  updateCompetitionStatus: (competitionId, payload) => request({ method: 'PATCH', url: `/admin/competitions/${competitionId}/status`, data: payload }),
  uploadCompetitionBanner: (formData) => request({ method: 'POST', url: '/admin/competitions/upload-banner', data: formData, headers: { 'Content-Type': 'multipart/form-data' } }),
  listCompetitionRounds: (competitionId, params = {}) => request({ method: 'GET', url: `/admin/competitions/${competitionId}/rounds`, params }),
  createCompetitionRound: (competitionId, payload) => request({ method: 'POST', url: `/admin/competitions/${competitionId}/rounds`, data: payload }),
  updateCompetitionRound: (competitionId, roundId, payload) => request({ method: 'PUT', url: `/admin/competitions/${competitionId}/rounds/${roundId}`, data: payload }),
  deleteCompetitionRound: (competitionId, roundId) => request({ method: 'DELETE', url: `/admin/competitions/${competitionId}/rounds/${roundId}` }),
  createCompetitionAward: (competitionId, payload) => request({ method: 'POST', url: `/admin/competitions/${competitionId}/awards`, data: payload }),
  updateCompetitionAward: (competitionId, awardId, payload) => request({ method: 'PUT', url: `/admin/competitions/${competitionId}/awards/${awardId}`, data: payload }),
  deleteCompetitionAward: (competitionId, awardId) => request({ method: 'DELETE', url: `/admin/competitions/${competitionId}/awards/${awardId}` }),
  listCatalogCategories: (params = {}) => request({ method: 'GET', url: '/admin/catalogs/project-categories', params }),
  listCatalogEvidenceTypes: (params = {}) => request({ method: 'GET', url: '/admin/catalogs/evidence-types', params }),
  listCatalogFaculties: (params = {}) => request({ method: 'GET', url: '/admin/catalogs/faculties', params }),
  createCatalogItem: (type, payload) => request({ method: 'POST', url: `/admin/catalogs/${type}`, data: payload }),
  updateCatalogItem: (type, id, payload) => request({ method: 'PUT', url: `/admin/catalogs/${type}/${id}`, data: payload }),
  toggleCatalogItemStatus: (type, id, payload) => request({ method: 'PATCH', url: `/admin/catalogs/${type}/${id}`, data: payload }),
  deleteCatalogItem: (type, id) => request({ method: 'DELETE', url: `/admin/catalogs/${type}/${id}` }),

  // Rubrics
  listRubrics: (params = {}) => request({ method: 'GET', url: '/evaluation-rubrics', params }),
  getRubric: (id) => request({ method: 'GET', url: `/evaluation-rubrics/${id}` }),
  getRubricVersions: (id) => request({ method: 'GET', url: `/evaluation-rubrics/${id}/versions` }),
  createRubric: (payload) => request({ method: 'POST', url: '/evaluation-rubrics', data: payload }),
  updateRubric: (id, payload) => request({ method: 'PUT', url: `/evaluation-rubrics/${id}`, data: payload }),
  activateRubric: (id) => request({ method: 'PATCH', url: `/evaluation-rubrics/${id}/activate` }),
  addCriterion: (rubricId, payload) => request({ method: 'POST', url: `/evaluation-rubrics/${rubricId}/criteria`, data: payload }),
  updateCriterion: (rubricId, criterionId, payload) => request({ method: 'PUT', url: `/evaluation-rubrics/${rubricId}/criteria/${criterionId}`, data: payload }),
  deleteCriterion: (rubricId, criterionId) => request({ method: 'DELETE', url: `/evaluation-rubrics/${rubricId}/criteria/${criterionId}` }),

  // Projects / admin operations (admin-scoped where available)
  listAdminProjects: (params = {}) => request({ method: 'GET', url: '/admin/projects', params }),
  listProjects: (params = {}) => request({ method: 'GET', url: '/projects', params }),
  getProject: (id) => request({ method: 'GET', url: `/projects/${id}` }),
  setProjectAward: (projectId, payload) => request({ method: 'PATCH', url: `/admin/projects/${projectId}/award`, data: payload }),
  updateProjectStatus: (projectId, status, opts = {}) => request({ method: 'PATCH', url: `/projects/${projectId}/status`, data: { status, ...opts } }),
  listProjectCancellationRequests: (params = {}) => request({ method: 'GET', url: '/projects/cancellation-requests', params }),
  reviewProjectCancellationRequest: (requestId, payload) => request({ method: 'PATCH', url: `/projects/cancellation-requests/${requestId}/review`, data: payload }),
  listUnassignedMentorProjects: (params = {}) => request({ method: 'GET', url: '/projects/unassigned-mentor', params }),
  listCancellationRequests: (params = {}) => request({ method: 'GET', url: '/admin/assignment-cancellation-requests', params }),
  reviewCancellationRequest: (requestId, payload) => request({ method: 'PATCH', url: `/admin/assignment-cancellation-requests/${requestId}/review`, data: payload }),
  listAssignmentCancellationRequests: (params = {}) => request({ method: 'GET', url: '/admin/assignment-cancellation-requests', params }),
  reviewAssignmentCancellationRequest: (id, payload) => request({ method: 'PATCH', url: `/admin/assignment-cancellation-requests/${id}/review`, data: payload }),
  listAdminMemberChangeRequests: (params = {}) => request({ method: 'GET', url: '/admin/member-change-requests', params }),
  listMemberChangeRequests: (projectId, params = {}) => request({ method: 'GET', url: `/projects/${projectId}/members/change-requests`, params }),
  reviewMemberChangeRequest: (requestId, payload) => request({ method: 'POST', url: `/projects/change-requests/${requestId}/respond`, data: payload }),
  emergencyTransferOwnership: (projectId, payload) => request({ method: 'POST', url: `/projects/${projectId}/members/emergency-transfer-ownership`, data: payload }),

  // Judge/mentor operations & score governance
  listMentorAssignments: (params = {}) => request({ method: 'GET', url: '/mentor-assignments', params }),
  assignMentor: (payload) => request({ method: 'POST', url: '/mentor-assignments', data: payload }),
  reassignMentor: (payload) => request({ method: 'POST', url: '/mentor-assignments/reassign', data: payload }),
  getProjectMentorAssignmentHistory: (projectId) => request({ method: 'GET', url: `/mentor-assignments/project/${projectId}` }),
  getMentorAssignmentAuditHistory: (params = {}) => request({ method: 'GET', url: '/mentor-assignments/audit-history', params }),
  listScoreOverrides: (params = {}) => request({ method: 'GET', url: '/score-overrides', params }),
  createScoreOverride: (payload) => request({ method: 'POST', url: '/score-overrides', data: payload }),
  revokeScoreOverride: (overrideId, payload = {}) => request({ method: 'POST', url: `/score-overrides/${overrideId}/revoke`, data: payload }),
  listEmergencyJudgeReassignments: (params = {}) => request({ method: 'GET', url: '/emergency-judge-reassignments', params }),
  createEmergencyJudgeReassignment: (payload) => request({ method: 'POST', url: '/emergency-judge-reassignments', data: payload }),
  completeEmergencyJudgeReassignment: (id, payload = {}) => request({ method: 'POST', url: `/emergency-judge-reassignments/${id}/complete`, data: payload }),
  revokeEmergencyJudgeReassignment: (id, payload = {}) => request({ method: 'POST', url: `/emergency-judge-reassignments/${id}/revoke`, data: payload }),

  // Appeals
  listAppeals: (params = {}) => request({ method: 'GET', url: '/admin/appeals', params }),
  reviewAppeal: (appealId, payload) => request({ method: 'PATCH', url: `/admin/appeals/${appealId}/review`, data: payload }),

  // Honor histories & reward claims (admin)
  listHonorHistories: (params = {}) => request({ method: 'GET', url: '/admin/honor-histories', params }),
  createHonorHistory: (payload) => request({ method: 'POST', url: '/admin/honor-histories', data: payload }),
  listRewardClaims: (params = {}) => request({ method: 'GET', url: '/admin/reward-claims', params }),
  reviewRewardClaim: (id, payload) => request({ method: 'PATCH', url: `/admin/reward-claims/${id}/review`, data: payload }),

  // News (Admin)
  listNews: (params = {}) => request({ method: 'GET', url: '/admin/news', params }),
  createNews: (payload) => request({ method: 'POST', url: '/news', data: payload }),
  updateNews: (id, payload) => request({ method: 'PUT', url: `/news/${id}`, data: payload }),
  deleteNews: (id) => request({ method: 'DELETE', url: `/news/${id}` }),
  pinNews: (id) => request({ method: 'PATCH', url: `/news/${id}/pin` }),

  // Voting admin campaigns
  listVotingCampaigns: (params = {}) => request({ method: 'GET', url: '/admin/voting-campaigns', params }),
  createVotingCampaign: (payload) => request({ method: 'POST', url: '/admin/voting-campaigns', data: payload }),
  updateVotingCampaign: (id, payload) => request({ method: 'PUT', url: `/admin/voting-campaigns/${id}`, data: payload }),
  updateVotingCampaignStatus: (id, payload) => request({ method: 'PATCH', url: `/admin/voting-campaigns/${id}/status`, data: payload }),
  listCampaignVoters: (campaignId, params = {}) =>
    request({ method: 'GET', url: `/admin/voting-campaigns/${campaignId}/voters`, params }),

  // Site Content (CMS)
  getAllSiteContent: () => request({ method: 'GET', url: '/admin/site-content', headers: { 'Cache-Control': 'no-store' } }),
  updateSiteContent: (key, payload) => request({ method: 'PUT', url: `/admin/site-content/${key}`, data: payload }),
  resetSiteContent: (key) => request({ method: 'POST', url: `/admin/site-content/${key}/reset` }),

  // Contact Inbox (Admin)
  listContactMessages: (params = {}) => request({ method: 'GET', url: '/admin/contact-messages', params }),
  updateContactMessage: (id, payload) => request({ method: 'PATCH', url: `/admin/contact-messages/${id}`, data: payload }),
  deleteContactMessage: (id) => request({ method: 'DELETE', url: `/admin/contact-messages/${id}` }),

  // Milestones overview (Admin)
  listMilestones: (params = {}) => request({ method: 'GET', url: '/admin/milestones', params }),

  // Votes overview (Admin)
  listVotes: (params = {}) => request({ method: 'GET', url: '/admin/votes', params }),
  toggleProjectVoteLock: (campaignId, projectId, locked) =>
    request({ method: 'PATCH', url: `/admin/voting-campaigns/${campaignId}/projects/${projectId}/lock`, data: { locked } }),

  // Judging councils (Admin)
  listJudgingCouncils: (params = {}) => request({ method: 'GET', url: '/admin/judging-councils', params }),
  createJudgingCouncil: (payload) => request({ method: 'POST', url: '/admin/judging-councils', data: payload }),
  updateJudgingCouncil: (id, payload) => request({ method: 'PUT', url: `/admin/judging-councils/${id}`, data: payload }),
  deleteJudgingCouncil: (id) => request({ method: 'DELETE', url: `/admin/judging-councils/${id}` }),

  // System notification (Admin)
  createSystemNotification: (payload) => request({ method: 'POST', url: '/notifications', data: payload }),
  broadcastNotification: (payload) => request({ method: 'POST', url: '/notifications/broadcast', data: payload }),
  listNotificationBroadcasts: () => request({ method: 'GET', url: '/notifications/broadcast' }),
  setNotificationBroadcastPin: (id, isPinned) => request({ method: 'PATCH', url: `/notifications/broadcast/${id}/pin`, data: { isPinned } }),

  // Judges / mentors / rounds lookups for dropdowns
  listJudges: (params = {}) => request({ method: 'GET', url: '/admin/users', params: { role: 'JUDGE', limit: 100, ...params } }),
  listMentors: (params = {}) => request({ method: 'GET', url: '/admin/mentors', params }),

  // Excel fast-import (template + preview + commit)
  importTemplateUsers: (type = 'ALL_USERS') => request({ method: 'GET', url: '/admin/users/import-template', params: { type }, responseType: 'blob' }),
  importPreviewUsers: (rows) => request({ method: 'POST', url: '/admin/users/import/preview', data: { rows } }),
  importTemplateStudentWhitelist: () => request({ method: 'GET', url: '/admin/student-whitelist/import-template', responseType: 'blob' }),
  importPreviewStudentWhitelist: (rows) => request({ method: 'POST', url: '/admin/student-whitelist/import/preview', data: { rows } }),
  importTemplateJudgeWhitelist: () => request({ method: 'GET', url: '/admin/judge-whitelist/import-template', responseType: 'blob' }),
  importPreviewJudgeWhitelist: (rows) => request({ method: 'POST', url: '/admin/judge-whitelist/import/preview', data: { rows } }),
  importTemplateCatalog: (type = 'FACULTY') => request({ method: 'GET', url: '/admin/catalog/import-template', params: { type }, responseType: 'blob' }),
  importTemplateRubrics: () => request({ method: 'GET', url: '/admin/rubrics/import-template', responseType: 'blob' }),
  importTemplateAssignments: () => request({ method: 'GET', url: '/admin/assignments/import-template', responseType: 'blob' }),

  // Excel A4 exports (CTUT standard)
  exportUsersExcel: (params = {}) => request({ method: 'GET', url: '/admin/users/export', params, responseType: 'blob' }),
  exportProjectsExcel: (params = {}) => request({ method: 'GET', url: '/admin/projects/export-excel', params, responseType: 'blob' }),
  exportResultsExcel: (params = {}) => request({ method: 'GET', url: '/admin/results/export-excel', params, responseType: 'blob' }),
  exportCatalogExcel: (params = {}) => request({ method: 'GET', url: '/admin/catalog/export-excel', params, responseType: 'blob' }),
  exportVotingExcel: (params = {}) => request({ method: 'GET', url: '/admin/votes/export-excel', params, responseType: 'blob' }),
  exportContactsExcel: (params = {}) => request({ method: 'GET', url: '/admin/contact-messages/export-excel', params, responseType: 'blob' }),
  exportAppealsExcel: (params = {}) => request({ method: 'GET', url: '/admin/appeals/export-excel', params, responseType: 'blob' }),
  exportAuditLogsExcel: (params = {}) => request({ method: 'GET', url: '/admin/audit-logs/export-excel', params, responseType: 'blob' }),
  exportMentorsExcel: (params = {}) => request({ method: 'GET', url: '/admin/mentors/export-excel', params, responseType: 'blob' }),
  exportCompetitionsExcel: (params = {}) => request({ method: 'GET', url: '/admin/competitions/export-excel', params, responseType: 'blob' }),
  exportJudgeAssignmentsExcel: (params = {}) => request({ method: 'GET', url: '/admin/judge-assignments/export-excel', params, responseType: 'blob' }),
  exportNewsExcel: (params = {}) => request({ method: 'GET', url: '/admin/news/export-excel', params, responseType: 'blob' }),
};
export default adminService;
