/**
 * Hằng số dùng chung toàn dự án SESS Backend.
 * Hợp nhất enum/mã phản hồi/thông báo của cả 2 nhánh FR01-FR04 và FR05-FR08.
 *
 * NGUYÊN TẮC HỢP NHẤT: giữ ĐỦ key của cả 2 nhánh; những key cùng ý nghĩa nhưng khác
 * giá trị (PROJECT_STATUS, USER_STATUS, USER_ROLES/SYSTEM_ROLES) được quy về MỘT giá trị
 * duy nhất để dữ liệu người dùng/dự án không bị tách thành 2 bộ trạng thái.
 *   - USER_ROLES    : chữ thường (student/mentor/teacher/admin) - theo normalizeRoleInput của FR01-FR04.
 *   - USER_STATUS   : chữ HOA (ACTIVE/SUSPENDED) - theo normalizeStatusInput của FR01-FR04.
 *   - PROJECT_STATUS: chữ HOA (DRAFT/SUBMITTED/...) - theo FR01-FR04, có thêm EVALUATED của FR05-FR08.
 */

/** Vai trò hệ thống (FR01-FR04 dùng `role`, FR05-FR08 dùng `systemRole` - cùng giá trị) */
const USER_ROLES = Object.freeze({
  STUDENT: 'student',
  MENTOR: 'mentor',
  TEACHER: 'teacher',
  ADMIN: 'admin',
  JUDGE: 'judge',
});

/** Alias của USER_ROLES để tương thích code FR05-FR08 (SYSTEM_ROLES.ADMIN, .MENTOR, .STUDENT, .JUDGE) */
const SYSTEM_ROLES = Object.freeze({
  ADMIN: USER_ROLES.ADMIN,
  STUDENT: USER_ROLES.STUDENT,
  MENTOR: USER_ROLES.MENTOR,
  TEACHER: USER_ROLES.TEACHER,
  JUDGE: USER_ROLES.JUDGE,
});

/** Trạng thái tài khoản - SUSPEND là alias của SUSPENDED (FR05-FR08) */
const USER_STATUS = Object.freeze({
  ACTIVE: 'ACTIVE',
  SUSPENDED: 'SUSPENDED',
  SUSPEND: 'SUSPENDED',
});

const AUTH_PROVIDERS = Object.freeze({
  LOCAL: 'LOCAL',
  GOOGLE: 'GOOGLE',
});

/** Loại token JWT - dùng để chống dùng lẫn access token cho mục đích refresh */
const TOKEN_TYPES = Object.freeze({
  ACCESS: 'access',
  REFRESH: 'refresh',
});

/** Thông điệp hướng dẫn khi email sinh viên không có trong danh sách của nhà trường */
const STUDENT_NOT_IN_WHITELIST_MESSAGE =
  'Email tài khoản không có trong danh sách sinh viên của trường. Vui lòng liên hệ Giảng viên cố vấn học tập (CVHT) của lớp để cập nhật danh sách.';

/** Trạng thái vòng đời của dự án (FR03 + FR05-FR08) */
const PROJECT_STATUS = Object.freeze({
  DRAFT: 'DRAFT',
  SUBMITTED: 'SUBMITTED',
  IN_REVIEW: 'IN_REVIEW',
  UNDER_MENTORSHIP: 'UNDER_MENTORSHIP',
  NEED_REVISION: 'NEED_REVISION',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  COMPLETED: 'COMPLETED',
  // Trạng thái riêng của FR05-FR08 (đã đánh giá)
  EVALUATED: 'EVALUATED',
});

/** Chỉ 2 trạng thái này mới cho phép chỉnh sửa dự án */
const EDITABLE_PROJECT_STATUSES = Object.freeze([PROJECT_STATUS.DRAFT, PROJECT_STATUS.NEED_REVISION]);

/** Dự án bị "đóng băng": đã nộp hoặc đang trong quá trình xét duyệt */
const LOCKED_PROJECT_STATUSES = Object.freeze([
  PROJECT_STATUS.SUBMITTED,
  PROJECT_STATUS.IN_REVIEW,
  PROJECT_STATUS.UNDER_MENTORSHIP,
  PROJECT_STATUS.EVALUATED,
  PROJECT_STATUS.APPROVED,
  PROJECT_STATUS.COMPLETED,
  PROJECT_STATUS.REJECTED,
]);

/** Trạng thái dự án được coi là "đã kết thúc" (không tính là dự án đang hoạt động) */
const FINISHED_PROJECT_STATUSES = Object.freeze([PROJECT_STATUS.COMPLETED, PROJECT_STATUS.REJECTED]);

/** Mỗi sinh viên được tham gia tối đa hai dự án gốc chưa kết thúc. */
const MAX_ACTIVE_PROJECTS = 2;

/**
 * Cấp thi của dự án (thi đấu đa cấp - Master Blueprint Enterprise Edition).
 * Thứ tự là thứ tự quyền lực: cấp sau chỉ được xét khi dự án đã đạt cấp trước đó.
 */
const PROJECT_LEVEL = Object.freeze({
  FACULTY: 'FACULTY',
  UNIVERSITY: 'UNIVERSITY',
  REGIONAL: 'REGIONAL',
  NATIONAL: 'NATIONAL',
});

/** Thứ tự cấp thi (số càng lớn càng cao) */
const PROJECT_LEVEL_ORDER = Object.freeze([
  PROJECT_LEVEL.FACULTY,
  PROJECT_LEVEL.UNIVERSITY,
  PROJECT_LEVEL.REGIONAL,
  PROJECT_LEVEL.NATIONAL,
]);

/** Trạng thái yêu cầu hủy dự án (có bằng chứng) */
const PROJECT_CANCELLATION_STATUS = Object.freeze({
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
});

/**
 * Trạng thái milestone - hợp nhất 2 nhánh:
 * FR05-FR08 dùng Pending/InProgress/Completed/Overdue/NotComplete (ProjectMilestone),
 * FR01-FR04 dùng PLANNED/IN_PROGRESS/DONE cho mốc tiến độ nhúng trong Project.milestones.
 */
const MILESTONE_STATUS = Object.freeze({
  PENDING: 'Pending',
  IN_PROGRESS: 'InProgress',
  COMPLETED: 'Completed',
  OVERDUE: 'Overdue',
  NOT_COMPLETE: 'NotComplete',
  PLANNED: 'PLANNED',
  DONE: 'DONE',
});

/** Trạng thái hồ sơ Mentor (FR01-FR04 - FR-MENTOR-01) */
const MENTOR_STATUS = Object.freeze({
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
});

/** Giá trị mặc định khi tự khởi tạo hồ sơ Mentor (tối đa 2 dự án cố vấn đồng thời) */
const MENTOR_DEFAULT_MAX_PROJECTS = 2;

/** Trạng thái phân công mentor (FR05-FR08) */
const ASSIGNMENT_STATUS = Object.freeze({
  ASSIGNED: 'Assigned',
  REASSIGNED: 'ReAssigned',
  COMPLETED: 'Completed',
});

/** Trạng thái bộ tiêu chí đánh giá (FR05-FR08) */
const RUBRIC_STATUS = Object.freeze({
  DRAFT: 'Draft',
  ACTIVE: 'Active',
  DEPRECATED: 'Deprecated',
});

/** Hành động ghi vào AuditLog (FR14) - hợp nhất hành động của cả 2 nhánh */
const AUDIT_ACTIONS = Object.freeze({
  // Hành động xác thực (tất cả 4 vai trò)
  LOGIN: 'LOGIN',
  LOGOUT: 'LOGOUT',
  AUTH_LOGIN_SUCCESS: 'AUTH_LOGIN_SUCCESS',
  AUTH_LOGIN_FAILED: 'AUTH_LOGIN_FAILED',
  // FR05-FR08
  ASSIGN_MENTOR: 'ASSIGN_MENTOR',
  REASSIGN_MENTOR: 'REASSIGN_MENTOR',
  LOCK_USER: 'LOCK_USER',
  CHANGE_RUBRIC: 'CHANGE_RUBRIC',
  PUBLISH_KB_DOC: 'PUBLISH_KB_DOC',
  CREATE_MILESTONE: 'CREATE_MILESTONE',
  UPDATE_MILESTONE: 'UPDATE_MILESTONE',
  SUBMIT_EVIDENCE: 'SUBMIT_EVIDENCE',
  // FR01-FR04
  CREATE_PROJECT: 'CREATE_PROJECT',
  CHANGE_PROJECT_STATUS: 'CHANGE_PROJECT_STATUS',
  CHANGE_PROJECT_ROLE: 'CHANGE_PROJECT_ROLE',
  CHANGE_USER_STATUS: 'CHANGE_USER_STATUS',
  CHANGE_USER_ROLE: 'CHANGE_USER_ROLE',
  CREATE_USER: 'CREATE_USER',
  INVITE_PROJECT_MEMBER: 'INVITE_PROJECT_MEMBER',
  CANCEL_PROJECT_INVITATION: 'CANCEL_PROJECT_INVITATION',
  REMOVE_PROJECT_MEMBER: 'REMOVE_PROJECT_MEMBER',
  ACCEPT_NDA: 'ACCEPT_NDA',
  REQUEST_MEMBER_CHANGE: 'REQUEST_MEMBER_CHANGE',
  RESPOND_MEMBER_CHANGE: 'RESPOND_MEMBER_CHANGE',
  EMERGENCY_TRANSFER_OWNERSHIP: 'EMERGENCY_TRANSFER_OWNERSHIP',
  // Enterprise Edition
  CREATE_SCORE_OVERRIDE: 'CREATE_SCORE_OVERRIDE',
  REVOKE_SCORE_OVERRIDE: 'REVOKE_SCORE_OVERRIDE',
  EMERGENCY_REASSIGN_JUDGE: 'EMERGENCY_REASSIGN_JUDGE',
  COMPLETE_EMERGENCY_REASSIGNMENT: 'COMPLETE_EMERGENCY_REASSIGNMENT',
  REVOKE_EMERGENCY_REASSIGNMENT: 'REVOKE_EMERGENCY_REASSIGNMENT',
  CAST_PUBLIC_VOTE: 'CAST_PUBLIC_VOTE',
  // Vòng đời nâng cao (Enterprise)
  REQUEST_PROJECT_CANCELLATION: 'REQUEST_PROJECT_CANCELLATION',
  APPROVE_PROJECT_CANCELLATION: 'APPROVE_PROJECT_CANCELLATION',
  REJECT_PROJECT_CANCELLATION: 'REJECT_PROJECT_CANCELLATION',
  PROMOTE_PROJECT_LEVEL: 'PROMOTE_PROJECT_LEVEL',
  ASSIGN_PROJECT_JUDGE: 'ASSIGN_PROJECT_JUDGE',
  ASSIGN_JUDGE_EVALUATION: 'ASSIGN_JUDGE_EVALUATION',
  SUBMIT_EVALUATION_SCORE: 'SUBMIT_EVALUATION_SCORE',
  SAVE_EVALUATION_DRAFT: 'SAVE_EVALUATION_DRAFT',
  PUBLISH_ROUND_RESULTS: 'PUBLISH_ROUND_RESULTS',
  MIGRATE_EVALUATION_SUBMISSION: 'MIGRATE_EVALUATION_SUBMISSION',
  SCORE_OUTLIER_DETECTED: 'SCORE_OUTLIER_DETECTED',
  CREATE_APPEAL: 'CREATE_APPEAL',
  REVIEW_APPEAL: 'REVIEW_APPEAL',
  STAGE_WINDOW_CHANGED: 'STAGE_WINDOW_CHANGED',
  // Quản trị danh sách trắng sinh viên / BGK
  CREATE_STUDENT_WHITELIST: 'CREATE_STUDENT_WHITELIST',
  UPDATE_STUDENT_WHITELIST: 'UPDATE_STUDENT_WHITELIST',
  DELETE_STUDENT_WHITELIST: 'DELETE_STUDENT_WHITELIST',
  IMPORT_STUDENT_WHITELIST: 'IMPORT_STUDENT_WHITELIST',
  CREATE_JUDGE_WHITELIST: 'CREATE_JUDGE_WHITELIST',
  UPDATE_JUDGE_WHITELIST: 'UPDATE_JUDGE_WHITELIST',
  DELETE_JUDGE_WHITELIST: 'DELETE_JUDGE_WHITELIST',
  IMPORT_JUDGE_WHITELIST: 'IMPORT_JUDGE_WHITELIST',
  // Vòng đời tài khoản
  SUSPEND_USER: 'SUSPEND_USER',
  ACTIVATE_USER: 'ACTIVATE_USER',
  RESET_USER_PASSWORD: 'RESET_USER_PASSWORD',
  IMPORT_USERS: 'IMPORT_USERS',
  UPDATE_USER_PROFILE: 'UPDATE_USER_PROFILE',
  // Hủy phân công mentor / hồ sơ mentor / vinh danh / nhận thưởng
  REVIEW_ASSIGNMENT_CANCELLATION: 'REVIEW_ASSIGNMENT_CANCELLATION',
  UPDATE_MENTOR_STATUS: 'UPDATE_MENTOR_STATUS',
  CREATE_HONOR_HISTORY: 'CREATE_HONOR_HISTORY',
  REVIEW_REWARD_CLAIM: 'REVIEW_REWARD_CLAIM',
  // Quản trị tin tức / thông báo / email
  CREATE_NEWS: 'CREATE_NEWS',
  UPDATE_NEWS: 'UPDATE_NEWS',
  DELETE_NEWS: 'DELETE_NEWS',
  SEND_NOTIFICATION: 'SEND_NOTIFICATION',
  NOTIFICATION_BROADCAST: 'NOTIFICATION_BROADCAST',
  SEND_EMAIL: 'SEND_EMAIL',
  // Quản trị nội dung trang (CMS)
  UPDATE_SITE_CONTENT: 'UPDATE_SITE_CONTENT',
  // Quản trị cuộc thi (Enterprise Edition)
  CREATE_COMPETITION: 'CREATE_COMPETITION',
  UPDATE_COMPETITION: 'UPDATE_COMPETITION',
  CHANGE_COMPETITION_STATUS: 'CHANGE_COMPETITION_STATUS',
  DELETE_COMPETITION: 'DELETE_COMPETITION',
  // Quản trị danh mục hệ thống (Catalog)
  CREATE_CATALOG: 'CREATE_CATALOG',
  UPDATE_CATALOG: 'UPDATE_CATALOG',
  DELETE_CATALOG: 'DELETE_CATALOG',
  // Quản trị hộp thư liên hệ (Admin)
  UPDATE_CONTACT_MESSAGE: 'UPDATE_CONTACT_MESSAGE',
  DELETE_CONTACT_MESSAGE: 'DELETE_CONTACT_MESSAGE',
  // Quản trị hội đồng giám khảo (Admin)
  CREATE_COUNCIL: 'CREATE_COUNCIL',
  UPDATE_COUNCIL: 'UPDATE_COUNCIL',
  DELETE_COUNCIL: 'DELETE_COUNCIL',
  // Sinh viên (Student) - Core actions
  PROJECT_CREATE: 'PROJECT_CREATE',
  PROJECT_SUBMIT: 'PROJECT_SUBMIT',
  PROJECT_INVITE_MEMBER: 'PROJECT_INVITE_MEMBER',
  PROJECT_CHANGE_REQUEST: 'PROJECT_CHANGE_REQUEST',
  // Giảng viên cố vấn (Mentor) - Core actions
  MENTOR_REVIEW_PROGRESS: 'MENTOR_REVIEW_PROGRESS',
  MENTOR_CANCEL_REQUEST: 'MENTOR_CANCEL_REQUEST',
  // Ban Giám khảo (Judge) - Core actions
  EVALUATION_SUBMIT: 'EVALUATION_SUBMIT',
  JUDGE_COI_DECLARE: 'JUDGE_COI_DECLARE',
  // Quản trị viên (Admin) - Core actions
  SITE_CONTENT_UPDATE: 'SITE_CONTENT_UPDATE',
  NOTIFICATION_BROADCAST: 'NOTIFICATION_BROADCAST',
  PROJECT_STATUS_UPDATE: 'PROJECT_STATUS_UPDATE',
  USER_STATUS_UPDATE: 'USER_STATUS_UPDATE',
  // COI / chiến dịch bình chọn / cuộc thi / giải thưởng (Enterprise)
  COI_BLOCKED: 'COI_BLOCKED',
  UPDATE_PROJECT: 'UPDATE_PROJECT',
  CREATE_COMPETITION_ROUND: 'CREATE_COMPETITION_ROUND',
  UPDATE_COMPETITION_ROUND: 'UPDATE_COMPETITION_ROUND',
  DELETE_COMPETITION_ROUND: 'DELETE_COMPETITION_ROUND',
  CREATE_COMPETITION_AWARD: 'CREATE_COMPETITION_AWARD',
  UPDATE_COMPETITION_AWARD: 'UPDATE_COMPETITION_AWARD',
  DELETE_COMPETITION_AWARD: 'DELETE_COMPETITION_AWARD',
  CREATE_VOTING_CAMPAIGN: 'CREATE_VOTING_CAMPAIGN',
  UPDATE_VOTING_CAMPAIGN: 'UPDATE_VOTING_CAMPAIGN',
  UPDATE_VOTING_CAMPAIGN_STATUS: 'UPDATE_VOTING_CAMPAIGN_STATUS',
  LOCK_PROJECT_VOTE: 'LOCK_PROJECT_VOTE',
  UNLOCK_PROJECT_VOTE: 'UNLOCK_PROJECT_VOTE',
  UPLOAD_COMPETITION_BANNER: 'UPLOAD_COMPETITION_BANNER',
  REASSIGNED: 'REASSIGNED',
  REVERTED: 'REVERTED',
});

/** Thực thể bị tác động bởi AuditLog - cách gọi của FR05-FR08 */
const AUDIT_ENTITIES = Object.freeze({
  MENTOR_ASSIGNMENTS: 'MentorAssignments',
  PROJECTS: 'Projects',
  USERS: 'Users',
  EVALUATION_RUBRICS: 'EvaluationRubrics',
  KNOWLEDGE_DOCUMENTS: 'KnowledgeDocuments',
  PROJECT_MILESTONES: 'ProjectMilestones',
  EVALUATION_ROUNDS: 'EvaluationRounds',
  EVALUATION_SUBMISSIONS: 'EvaluationSubmissions',
  // Enterprise Edition
  SCORE_OVERRIDES: 'ScoreOverrides',
  EMERGENCY_JUDGE_REASSIGNMENTS: 'EmergencyJudgeReassignments',
  PROJECT_VOTES: 'ProjectVotes',
  // Vòng đời nâng cao (Enterprise)
  PROJECT_CANCELLATION_REQUESTS: 'ProjectCancellationRequests',
  APPEALS: 'Appeals',
  NOTIFICATIONS: 'Notifications',
  EMAIL_LOGS: 'EmailLogs',
  NEWS: 'News',
  MENTOR_PROFILES: 'MentorProfiles',
  HONOR_HISTORIES: 'HonorHistories',
  REWARD_CLAIMS: 'RewardClaims',
  MENTOR_ASSIGNMENT_CANCELLATION_REQUESTS: 'MentorAssignmentCancellationRequests',
  COMPETITIONS: 'Competitions',
  CATALOGS: 'Catalogs',
  CONTACT_MESSAGES: 'ContactMessages',
  JUDGING_COUNCILS: 'JudgingCouncils',
});

/** Thực thể bị tác động bởi AuditLog - cách gọi của FR01-FR04 (alias tương thích backward) */
const AUDIT_TARGETS = Object.freeze({
  PROJECT: AUDIT_ENTITIES.PROJECTS,
  PROJECT_MEMBER: 'ProjectMembers',
  USER: AUDIT_ENTITIES.USERS,
  MENTOR: AUDIT_ENTITIES.MENTOR_PROFILES,
  STUDENT_WHITELIST: 'StudentWhitelists',
  JUDGE_WHITELIST: 'JudgeWhitelists',
  ASSIGNMENT_CANCELLATION: AUDIT_ENTITIES.MENTOR_ASSIGNMENT_CANCELLATION_REQUESTS,
  HONOR_HISTORY: AUDIT_ENTITIES.HONOR_HISTORIES,
  REWARD_CLAIM: AUDIT_ENTITIES.REWARD_CLAIMS,
});

/** Hợp nhất toàn bộ thực thể audit (đảm bảo không giá trị nào bị mất) */
const AUDIT_ALL_ENTITIES = Object.freeze([...new Set([...Object.values(AUDIT_ENTITIES), ...Object.values(AUDIT_TARGETS)])]);

/** Mức độ nghiêm trọng của bản ghi audit */
const AUDIT_SEVERITY = Object.freeze({
  INFO: 'INFO',
  WARNING: 'WARNING',
  CRITICAL: 'CRITICAL',
});

/** Vai trò thành viên dự án (FR04) */
const PROJECT_MEMBER_ROLES = Object.freeze({
  OWNER: 'OWNER',
  MEMBER: 'MEMBER',
});

/** Trạng thái lời mời tham gia dự án (FR04) */
const PROJECT_MEMBER_STATUS = Object.freeze({
  INVITED: 'INVITED',
  ACCEPTED: 'ACCEPTED',
  REJECTED: 'REJECTED',
});

/** Tiền tố mã dự án tự sinh, VD: SESS-2026-001 */
const PROJECT_CODE_PREFIX = 'SESS';

// Trạng thái dự án đủ điều kiện cần được phân công mentor (FR05-FR08)
const MENTORSHIP_ELIGIBLE_STATUSES = [
  PROJECT_STATUS.SUBMITTED,
  PROJECT_STATUS.IN_REVIEW,
];

// Giới hạn tối đa số dự án mỗi mentor được cố vấn cùng lúc (FR05-FR08)
const MAX_PROJECTS_PER_MENTOR = 2;

// Số ngày sinh viên được phép nộp minh chứng trễ sau khi hết hạn dueDate (FR05)
const LATE_SUBMISSION_DAYS = 3;

// Số ngày mentor được phép góp ý kể từ ngày kết thúc milestone (dueDate) (FR07)
const COMMENT_DEADLINE_DAYS = 5;

/** Cloud Upload - Enterprise Edition */
const ALLOWED_UPLOAD_EXTENSIONS = Object.freeze(['.pdf', '.docx', '.doc', '.mp4', '.png', '.jpg', '.jpeg']);
const MAX_FILE_SIZE_VIDEO = 500 * 1024 * 1024; // 500MB
const MAX_FILE_SIZE_POSTER = 10 * 1024 * 1024; // 10MB
const MAX_FILE_SIZE_IMAGE = 10 * 1024 * 1024; // 10MB cho mỗi ảnh sản phẩm thực tế
const MAX_FILE_SIZE_DOCUMENT = 50 * 1024 * 1024; // 50MB

/** Map loại file -> giới hạn kích thước */
const UPLOAD_SIZE_LIMITS = Object.freeze({
  video: MAX_FILE_SIZE_VIDEO,
  poster: MAX_FILE_SIZE_POSTER,
  document: MAX_FILE_SIZE_DOCUMENT,
  image: MAX_FILE_SIZE_IMAGE,
});

/** Cloud storage provider: 's3' | 'r2' | 'minio' | 'dev' */
const STORAGE_PROVIDER = process.env.STORAGE_PROVIDER || 'dev';
const STORAGE_ENDPOINT = process.env.STORAGE_ENDPOINT || '';
const STORAGE_BUCKET = process.env.STORAGE_BUCKET || 'sess-uploads';
const STORAGE_REGION = process.env.STORAGE_REGION || 'auto';
const STORAGE_ACCESS_KEY = process.env.STORAGE_ACCESS_KEY || '';
const STORAGE_SECRET_KEY = process.env.STORAGE_SECRET_KEY || '';
const STORAGE_PUBLIC_DOMAIN = process.env.STORAGE_PUBLIC_DOMAIN || '';

/** Ràng buộc nghiệp vụ: Trưởng nhóm phải chuyển quyền trước khi rời dự án (FR04) */
const OWNER_MUST_TRANSFER_MESSAGE =
  'Bạn là Trưởng nhóm. Vui lòng chuyển quyền Trưởng nhóm cho thành viên khác trước khi rời dự án.';

/** Ràng buộc: mỗi sinh viên chỉ được tham gia tối đa hai dự án đang hoạt động (FR04) */
const USER_ALREADY_IN_ACTIVE_PROJECT_MESSAGE =
  `Bạn đã đạt giới hạn ${MAX_ACTIVE_PROJECTS} dự án đang hoạt động, không thể tạo hoặc tham gia dự án mới.`;

/** Trạng thái yêu cầu thay đổi thành viên (PENDING -> APPROVED/REJECTED) */
const MEMBER_CHANGE_REQUEST_STATUS = Object.freeze({
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
});

/** Loại yêu cầu thay đổi thành viên */
const MEMBER_CHANGE_REQUEST_TYPE = Object.freeze({
  ADD: 'ADD',
  REMOVE: 'REMOVE',
});

/** Ràng buộc: dự án đã nộp/đang xét duyệt thì không được chỉnh sửa (FR03) */
const PROJECT_LOCKED_MESSAGE =
  'Dự án đã được nộp hoặc đang trong quá trình xét duyệt, không thể chỉnh sửa.';

/**
 * Email test/seed dùng chung toàn hệ thống (dev/test).
 * - Tài khoản sinh viên chính (scripts/seed-user.js, npm run seed:student)
 * - Email nhận thư thật trong môi trường development (services/mailerService.js)
 * - Bản ghi trong danh sách sinh viên của trường (scripts/seed-whitelist.js)
 * Production: đổi qua biến môi trường STUDENT_EMAIL.
 */
const GLOBAL_TEST_EMAIL = 'hlmquynhktpm2311024@student.ctuet.edu.vn';

/** MSSV tương ứng với GLOBAL_TEST_EMAIL */
const GLOBAL_TEST_STUDENT_ID = 'KTPM2311024';

const SUBMISSION_FILE_TYPES = Object.freeze({ reportFile: 'document', pitchDeck: 'document', poster: 'poster', demoVideo: 'video', sourceCode: 'document', businessModel: 'document', productImages: 'image' });

module.exports = {
  SUBMISSION_FILE_TYPES,
  // Vai trò & trạng thái người dùng
  USER_ROLES,
  SYSTEM_ROLES,
  USER_STATUS,
  AUTH_PROVIDERS,
  TOKEN_TYPES,
  STUDENT_NOT_IN_WHITELIST_MESSAGE,

  // Vòng đời dự án
  PROJECT_STATUS,
  EDITABLE_PROJECT_STATUSES,
  LOCKED_PROJECT_STATUSES,
  FINISHED_PROJECT_STATUSES,
  MAX_ACTIVE_PROJECTS,
  MILESTONE_STATUS,
  MENTOR_STATUS,
  MENTOR_DEFAULT_MAX_PROJECTS,
  ASSIGNMENT_STATUS,
  RUBRIC_STATUS,

  // Vòng đời nâng cao (Enterprise)
  PROJECT_LEVEL,
  PROJECT_LEVEL_ORDER,
  PROJECT_CANCELLATION_STATUS,

  // Audit log (FR14)
  AUDIT_ACTIONS,
  AUDIT_ENTITIES,
  AUDIT_TARGETS,
  AUDIT_ALL_ENTITIES,
  AUDIT_SEVERITY,

  // Phân công mentor (FR05-FR08)
  MENTORSHIP_ELIGIBLE_STATUSES,
  MAX_PROJECTS_PER_MENTOR,
  LATE_SUBMISSION_DAYS,
  COMMENT_DEADLINE_DAYS,

  // Thành viên dự án (FR04)
  PROJECT_MEMBER_ROLES,
  PROJECT_MEMBER_STATUS,
  MEMBER_CHANGE_REQUEST_STATUS,
  MEMBER_CHANGE_REQUEST_TYPE,
  PROJECT_CODE_PREFIX,
  OWNER_MUST_TRANSFER_MESSAGE,
  USER_ALREADY_IN_ACTIVE_PROJECT_MESSAGE,
  PROJECT_LOCKED_MESSAGE,

  // Tài khoản test/seed dùng chung
  GLOBAL_TEST_EMAIL,
  GLOBAL_TEST_STUDENT_ID,

  // Cloud Upload (Enterprise)
  ALLOWED_UPLOAD_EXTENSIONS,
  UPLOAD_SIZE_LIMITS,
  STORAGE_PROVIDER,
  STORAGE_ENDPOINT,
  STORAGE_BUCKET,
  STORAGE_REGION,
  STORAGE_ACCESS_KEY,
  STORAGE_SECRET_KEY,
  STORAGE_PUBLIC_DOMAIN,
};
