/**
 * Module bình dân hóa (humanize) giá trị kỹ thuật sang tiếng Việt cho các báo cáo xuất Excel/CSV.
 * Dùng chung cho toàn bộ điểm xuất của Cổng Quản trị SESS-CTUT.
 *
 * Đọc hằng số/enum từ utils/constants.js và hàm định dạng ngày giờ từ utils/excelFormatter.js.
 */
const {
  AUDIT_SEVERITY,
  USER_ROLES,
  USER_STATUS,
} = require('./constants');
const { fmtDateTime } = require('./excelFormatter');

const OBJECT_ID_RE = /^[0-9a-fA-F]{24}$/;

// ================= Từ điển nhãn tiếng Việt =================

const ACTION_LABELS = {
  // Xác thực
  LOGIN: 'Đăng nhập',
  LOGOUT: 'Đăng xuất',
  AUTH_LOGIN_SUCCESS: 'Đăng nhập thành công',
  AUTH_LOGIN_FAILED: 'Đăng nhập thất bại',
  // FR01-FR04 / core
  PROJECT_CREATE: 'Tạo hồ sơ dự án',
  PROJECT_SUBMIT: 'Nộp hồ sơ dự án',
  PROJECT_STATUS_UPDATE: 'Cập nhật trạng thái dự án',
  USER_STATUS_UPDATE: 'Cập nhật trạng thái tài khoản',
  SITE_CONTENT_UPDATE: 'Cập nhật nội dung cổng',
  NOTIFICATION_BROADCAST: 'Phát thông báo hệ thống',
  EVALUATION_SUBMIT: 'Nộp phiếu chấm điểm',
  PROJECT_INVITE_MEMBER: 'Mời thành viên dự án',
  PROJECT_CHANGE_REQUEST: 'Yêu cầu thay đổi thành viên',
  MENTOR_REVIEW_PROGRESS: 'Xem xét tiến độ dự án',
  MENTOR_CANCEL_REQUEST: 'Yêu cầu hủy của mentor',
  JUDGE_COI_DECLARE: 'Khai báo đột phá lợi ích BGK',
  // Quản trị danh sách trắng / BGK
  CREATE_STUDENT_WHITELIST: 'Tạo danh sách SV đủ điều kiện',
  UPDATE_STUDENT_WHITELIST: 'Cập nhật danh sách SV đủ điều kiện',
  DELETE_STUDENT_WHITELIST: 'Xóa khỏi danh sách SV đủ điều kiện',
  IMPORT_STUDENT_WHITELIST: 'Nhập danh sách SV đủ điều kiện',
  CREATE_JUDGE_WHITELIST: 'Tạo danh sách BGK',
  UPDATE_JUDGE_WHITELIST: 'Cập nhật danh sách BGK',
  DELETE_JUDGE_WHITELIST: 'Xóa danh sách BGK',
  IMPORT_JUDGE_WHITELIST: 'Nhập danh sách BGK',
  // Vòng đời tài khoản
  SUSPEND_USER: 'Khóa tài khoản',
  ACTIVATE_USER: 'Kích hoạt tài khoản',
  RESET_USER_PASSWORD: 'Đặt lại mật khẩu',
  IMPORT_USERS: 'Nhập tài khoản',
  // Thông báo / CMS
  CREATE_NEWS: 'Tạo tin tức',
  UPDATE_NEWS: 'Cập nhật tin tức',
  DELETE_NEWS: 'Xóa tin tức',
  SEND_NOTIFICATION: 'Gửi thông báo',
  SEND_EMAIL: 'Gửi email',
  UPDATE_SITE_CONTENT: 'Cập nhật nội dung trang',
  // Cuộc thi
  CREATE_COMPETITION: 'Tạo cuộc thi',
  UPDATE_COMPETITION: 'Cập nhật cuộc thi',
  CHANGE_COMPETITION_STATUS: 'Thay đổi trạng thái cuộc thi',
  DELETE_COMPETITION: 'Xóa cuộc thi',
  // Danh mục
  CREATE_CATALOG: 'Tạo danh mục',
  UPDATE_CATALOG: 'Cập nhật danh mục',
  DELETE_CATALOG: 'Xóa danh mục',
  // Liên hệ
  UPDATE_CONTACT_MESSAGE: 'Cập nhật tin nhắn liên hệ',
  DELETE_CONTACT_MESSAGE: 'Xóa tin nhắn liên hệ',
  // Hội đồng
  CREATE_COUNCIL: 'Tạo hội đồng giám khảo',
  UPDATE_COUNCIL: 'Cập nhật hội đồng giám khảo',
  DELETE_COUNCIL: 'Xóa hội đồng giám khảo',
  // Quản lý người dùng / vai trò
  CHANGE_USER_STATUS: 'Thay đổi trạng thái người dùng',
  CHANGE_USER_ROLE: 'Thay đổi vai trò người dùng',
  CREATE_USER: 'Tạo người dùng',
  INVITE_PROJECT_MEMBER: 'Mời thành viên dự án',
  CANCEL_PROJECT_INVITATION: 'Hủy lời mời dự án',
  REMOVE_PROJECT_MEMBER: 'Xóa thành viên dự án',
  ACCEPT_NDA: 'Chấp nhận NDA',
  REQUEST_MEMBER_CHANGE: 'Yêu cầu thay đổi thành viên',
  RESPOND_MEMBER_CHANGE: 'Trả lời thay đổi thành viên',
  EMERGENCY_TRANSFER_OWNERSHIP: 'Chuyển quyền khẩn cấp',
  // Enterprise
  ASSIGN_MENTOR: 'Phân công mentor',
  REASSIGN_MENTOR: 'Chuyển phân công mentor',
  LOCK_USER: 'Khóa người dùng',
  CHANGE_RUBRIC: 'Thay đổi tiêu chí đánh giá',
  PUBLISH_KB_DOC: 'Công bố tài liệu kiến thức',
  CREATE_MILESTONE: 'Tạo mốc dự án',
  UPDATE_MILESTONE: 'Cập nhật mốc dự án',
  SUBMIT_EVIDENCE: 'Nộp minh chứng',
  CREATE_SCORE_OVERRIDE: 'Tạo ghi đè điểm',
  REVOKE_SCORE_OVERRIDE: 'Thu hồi ghi đè điểm',
  EMERGENCY_REASSIGN_JUDGE: 'Chỉ định lại BGK khẩn',
  COMPLETE_EMERGENCY_REASSIGNMENT: 'Hoàn thành chỉ định lại khẩn',
  REVOKE_EMERGENCY_REASSIGNMENT: 'Thu hồi chỉ định lại khẩn',
  CAST_PUBLIC_VOTE: 'Bình chọn công khai',
  REQUEST_PROJECT_CANCELLATION: 'Yêu cầu hủy dự án',
  APPROVE_PROJECT_CANCELLATION: 'Phê duyệt hủy dự án',
  REJECT_PROJECT_CANCELLATION: 'Từ chối hủy dự án',
  PROMOTE_PROJECT_LEVEL: 'Nâng cấp dự án',
  ASSIGN_PROJECT_JUDGE: 'Phân công BGK dự án',
  ASSIGN_JUDGE_EVALUATION: 'Phân công chấm điểm BGK',
  SUBMIT_EVALUATION_SCORE: 'Nộp điểm đánh giá',
  SAVE_EVALUATION_DRAFT: 'Lưu nháp phiếu chấm',
  MIGRATE_EVALUATION_SUBMISSION: 'Di chuyển bản nộp đánh giá',
  SCORE_OUTLIER_DETECTED: 'Phát hiện điểm ngoại lai',
  CREATE_APPEAL: 'Tạo đơn phúc khảo',
  REVIEW_APPEAL: 'Xem xét phúc khảo',
  STAGE_WINDOW_CHANGED: 'Thay đổi cửa sổ giai đoạn',
};

const ENTITY_LABELS = {
  Projects: 'Dự án',
  Users: 'Người dùng',
  MentorProfiles: 'Hồ sơ giảng viên cố vấn',
  Competitions: 'Cuộc thi',
  News: 'Tin tức',
  Notifications: 'Thông báo',
  Catalogs: 'Danh mục',
  ContactMessages: 'Liên hệ',
  JudgingCouncils: 'Hội đồng giám khảo',
  StudentWhitelists: 'Danh sách SV đủ điều kiện',
  JudgeWhitelists: 'Danh sách BGK',
  MentorAssignments: 'Phân công giảng viên cố vấn',
  EvaluationRubrics: 'Tiêu chí đánh giá',
  KnowledgeDocuments: 'Tài liệu kiến thức',
  ProjectMilestones: 'Mốc dự án',
  EvaluationRounds: 'Vòng đánh giá',
  EvaluationSubmissions: 'Phiếu chấm điểm',
  ScoreOverrides: 'Ghi đè điểm',
  EmergencyJudgeReassignments: 'Chỉ định lại BGK khẩn',
  ProjectVotes: 'Phiếu bình chọn dự án',
  ProjectCancellationRequests: 'Yêu cầu hủy dự án',
  Appeals: 'Phúc khảo',
  EmailLogs: 'Nhật ký email',
  HonorHistories: 'Lịch sử vinh danh',
  RewardClaims: 'Yêu cầu thưởng',
  MentorAssignmentCancellationRequests: 'Yêu cầu hủy phân công mentor',
};

const ROLE_LABELS = {
  [USER_ROLES.STUDENT]: 'Sinh viên',
  [USER_ROLES.MENTOR]: 'Giảng viên cố vấn',
  [USER_ROLES.TEACHER]: 'Giảng viên',
  [USER_ROLES.JUDGE]: 'Giám khảo',
  [USER_ROLES.ADMIN]: 'Quản trị viên',
  GUEST: 'Khách',
};

const STATUS_LABELS = {
  [USER_STATUS.ACTIVE]: 'Hoạt động',
  [USER_STATUS.SUSPENDED]: 'Tạm khóa',
  INACTIVE: 'Không hoạt động',
  PENDING: 'Chờ xử lý',
  LOCKED: 'Đã khóa',
  DRAFT: 'Bản nháp',
  SUBMITTED: 'Đã nộp',
  IN_REVIEW: 'Đang xem xét',
  UNDER_MENTORSHIP: 'Đang được cố vấn',
  NEED_REVISION: 'Cần chỉnh sửa',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
  COMPLETED: 'Hoàn thành',
  EVALUATED: 'Đã đánh giá',
  UPCOMING: 'Sắp diễn ra',
  ONGOING: 'Đang diễn ra',
  ENDED: 'Đã kết thúc',
  CLOSED: 'Đã đóng',
  ARCHIVED: 'Đã lưu trữ',
  CANCELLED: 'Đã hủy',
  Assigned: 'Đã phân công',
  ReAssigned: 'Đã phân công lại',
  Completed: 'Hoàn thành',
  Draft: 'Bản nháp',
  Active: 'Hoạt động',
  Deprecated: 'Đã bị lỗi thời',
};

const COMPETITION_TYPE_LABELS = {
  STARTUP: 'Khởi nghiệp',
  INNOVATION: 'Sáng tạo công nghệ',
  RESEARCH: 'Nghiên cứu khoa học',
  SOCIAL: 'Xã hội - nhân văn',
};

const NEWS_CATEGORY_LABELS = {
  THONG_BAO: 'Thông báo',
  TIN_TUC: 'Tin tức',
  SU_KIEN: 'Sự kiện',
  HUONG_DAN: 'Hướng dẫn',
  CHINH_SACH: 'Chính sách',
};

const SEVERITY_LABELS = {
  [AUDIT_SEVERITY.INFO]: 'Thông tin',
  [AUDIT_SEVERITY.WARNING]: 'Cảnh báo',
  [AUDIT_SEVERITY.CRITICAL]: 'Nghiêm trọng',
};

const BOOLEAN_LABELS = { true: 'Có', false: 'Không' };

// ================= Hàm core =================

/**
 * Ánh xạ giá trị enum sang nhãn tiếng Việt; nếu chưa có trong map thì chuyển
 * SNAKE_CASE / camelCase thành cụm từ dễ đọc (không trả về nguyên mã thô in hoa).
 */
function humanizeEnum(val, map, fallbackLabel = '') {
  if (val === null || val === undefined) return fallbackLabel;
  const key = String(val);
  if (map && Object.prototype.hasOwnProperty.call(map, key)) return map[key];
  return key
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ') || fallbackLabel;
}

/**
 * Mask IP: ::1, 127.0.0.1, ::ffff:127.0.0.1 → 'Nội bộ (localhost)';
 * bỏ ::ffff: nếu có; rỗng → 'Không ghi nhận'.
 */
function maskIp(ip) {
  if (!ip) return 'Không ghi nhận';
  const normalized = String(ip).trim().replace(/^::ffff:/, '');
  if (normalized === '::1' || normalized === '127.0.0.1') return 'Nội bộ (localhost)';
  return normalized || 'Không ghi nhận';
}

/**
 * safeText: null/undefined → ''; object/array → chuỗi rõ ràng an toàn
 * (không '[object Object]' hay JSON thô).
 */
function safeText(v) {
  if (v === null || v === undefined) return '';
  if (Array.isArray(v)) return v.map(safeText).filter(Boolean).join(', ');
  if (typeof v === 'object') {
    const vals = Object.values(v)
      .filter((x) => x !== null && x !== undefined && typeof x !== 'object')
      .map(String)
      .filter(Boolean);
    return vals.length ? vals.join(', ') : `(object ${v.constructor?.name || 'Object'})`;
  }
  return String(v);
}

/**
 * formatPersonRef: nhận {fullName, name, email} → 'Họ tên (email)' / 'Họ tên' / email / ''.
 */
function formatPersonRef(person) {
  if (!person) return '';
  const name = (person.fullName || person.name || '').trim();
  const email = (person.email || '').trim();
  if (name && email) return `${name} (${email})`;
  if (name) return name;
  if (email) return email;
  return '';
}

/**
 * Mask ObjectId thô trơ trọi: chuỗi 24 hex → '...<6 ký tự cuối>'.
 */
function maskObjectId(id) {
  if (!id) return '';
  const s = String(id).trim();
  if (OBJECT_ID_RE.test(s)) return `...${s.slice(-6)}`;
  return s;
}

/**
 * resolveTargetText: tên loại đối tượng tiếng Việt + mã/tên dễ đọc (không lộ ObjectId thô).
 */
function resolveTargetText(it) {
  if (!it) return '';
  const entity = humanizeEnum(it.targetEntity, ENTITY_LABELS, 'Đối tượng');
  const meta = it.newValues || it.oldValues || it.metadata || {};
  let code = '';
  if (meta && typeof meta === 'object' && !Array.isArray(meta)) {
    code = meta.name || meta.code || meta.title || meta.fullName || '';
  }
  const id = maskObjectId(it.targetId);
  const tail = code || id;
  return tail ? `${entity}: ${tail}` : entity;
}

/**
 * resolveFacultiesText: mảng ObjectId/chuỗi → tra facultyMap/tên Khoa, join ', '.
 */
function resolveFacultiesText(faculties, facultyMap = {}) {
  if (!faculties) return '';
  const list = Array.isArray(faculties) ? faculties : [faculties];
  const names = list.map((f) => {
    const key = String(f).trim();
    if (!key) return '';
    if (facultyMap[key]) return facultyMap[key];
    return humanizeEnum(key, {}, key);
  }).filter(Boolean);
  return names.join(', ');
}

/**
 * Giờ Việt Nam: DD/MM/YYYY HH:mm:ss (không xuất chuỗi ISO ...Z thô).
 */
function fmtDateTimeVN(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  const vn = new Date(d.getTime() + 7 * 60 * 60000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(vn.getUTCDate())}/${pad(vn.getUTCMonth() + 1)}/${vn.getUTCFullYear()} ${pad(vn.getUTCHours())}:${pad(vn.getUTCMinutes())}:${pad(vn.getUTCSeconds())}`;
}

module.exports = {
  ACTION_LABELS,
  ENTITY_LABELS,
  ROLE_LABELS,
  STATUS_LABELS,
  COMPETITION_TYPE_LABELS,
  NEWS_CATEGORY_LABELS,
  SEVERITY_LABELS,
  BOOLEAN_LABELS,
  humanizeEnum,
  maskIp,
  safeText,
  formatPersonRef,
  maskObjectId,
  resolveTargetText,
  resolveFacultiesText,
  fmtDateTime,
  fmtDateTimeVN,
};
