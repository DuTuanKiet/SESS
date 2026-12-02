const ACTION_LABEL_MAP = {
  AUTH_LOGIN_SUCCESS: { label: 'Đăng nhập thành công', tone: 'success' },
  AUTH_LOGIN_FAILED: { label: 'Đăng nhập thất bại', tone: 'danger' },
  LOGIN: { label: 'Đăng nhập', tone: 'info' },
  LOGOUT: { label: 'Đăng xuất', tone: 'info' },

  CREATE_STUDENT_WHITELIST: { label: 'Thêm sinh viên đủ điều kiện', tone: 'success' },
  UPDATE_STUDENT_WHITELIST: { label: 'Cập nhật sinh viên đủ điều kiện', tone: 'info' },
  DELETE_STUDENT_WHITELIST: { label: 'Xóa khỏi danh sách SV đủ điều kiện', tone: 'danger' },
  IMPORT_STUDENT_WHITELIST: { label: 'Nhập danh sách SV đủ điều kiện', tone: 'success' },

  CREATE_JUDGE_WHITELIST: { label: 'Thêm Ban Giám khảo', tone: 'success' },
  UPDATE_JUDGE_WHITELIST: { label: 'Cập nhật Ban Giám khảo', tone: 'info' },
  DELETE_JUDGE_WHITELIST: { label: 'Xóa khỏi danh sách BGK', tone: 'danger' },
  IMPORT_JUDGE_WHITELIST: { label: 'Nhập danh sách BGK', tone: 'success' },

  CREATE_USER: { label: 'Tạo tài khoản mới', tone: 'success' },
  IMPORT_USERS: { label: 'Nhập tài khoản hàng loạt', tone: 'success' },
  RESET_USER_PASSWORD: { label: 'Cấp lại mật khẩu', tone: 'warning' },
  SUSPEND_USER: { label: 'Khóa tài khoản', tone: 'danger' },
  ACTIVATE_USER: { label: 'Mở khóa tài khoản', tone: 'success' },
  CHANGE_USER_ROLE: { label: 'Thay đổi vai trò', tone: 'warning' },
  CHANGE_USER_STATUS: { label: 'Thay đổi trạng thái tài khoản', tone: 'warning' },

  CREATE_PROJECT: { label: 'Tạo hồ sơ dự án', tone: 'success' },
  PROJECT_CREATE: { label: 'Tạo hồ sơ dự án', tone: 'success' },
  PROJECT_SUBMIT: { label: 'Nộp hồ sơ dự án', tone: 'info' },
  PROJECT_STATUS_UPDATE: { label: 'Cập nhật trạng thái dự án', tone: 'info' },
  CHANGE_PROJECT_STATUS: { label: 'Cập nhật trạng thái dự án', tone: 'info' },
  CHANGE_PROJECT_ROLE: { label: 'Thay đổi vai trò trong dự án', tone: 'warning' },
  INVITE_PROJECT_MEMBER: { label: 'Mời thành viên tham gia dự án', tone: 'info' },
  CANCEL_PROJECT_INVITATION: { label: 'Hủy lời mời tham gia dự án', tone: 'warning' },
  REMOVE_PROJECT_MEMBER: { label: 'Xóa thành viên khỏi dự án', tone: 'danger' },
  ACCEPT_NDA: { label: 'Chấp nhận bảo mật', tone: 'info' },
  REQUEST_MEMBER_CHANGE: { label: 'Yêu cầu thay đổi thành viên', tone: 'info' },
  RESPOND_MEMBER_CHANGE: { label: 'Phản hồi thay đổi thành viên', tone: 'info' },
  EMERGENCY_TRANSFER_OWNERSHIP: { label: 'Chuyển giao quyền sở hữu khẩn cấp', tone: 'danger' },
  PROJECT_INVITE_MEMBER: { label: 'Mời thành viên dự án', tone: 'info' },
  PROJECT_CHANGE_REQUEST: { label: 'Yêu cầu thay đổi dự án', tone: 'info' },

  ASSIGN_MENTOR: { label: 'Phân công cố vấn', tone: 'success' },
  REASSIGN_MENTOR: { label: 'Điều chuyển cố vấn', tone: 'warning' },
  MENTOR_REVIEW_PROGRESS: { label: 'Cố vấn duyệt tiến độ', tone: 'success' },
  MENTOR_CANCEL_REQUEST: { label: 'Cố vấn hủy yêu cầu', tone: 'warning' },
  UPDATE_MENTOR_STATUS: { label: 'Cập nhật trạng thái cố vấn', tone: 'info' },

  CREATE_SCORE_OVERRIDE: { label: 'Tạo điều chỉnh điểm', tone: 'warning' },
  REVOKE_SCORE_OVERRIDE: { label: 'Thu hồi điều chỉnh điểm', tone: 'danger' },
  SCORE_OVERRIDE: { label: 'Điều chỉnh điểm', tone: 'warning' },

  EVALUATION_SUBMIT: { label: 'Nộp phiếu chấm điểm', tone: 'success' },
  SUBMIT_EVALUATION_SCORE: { label: 'Nộp điểm đánh giá', tone: 'success' },
  JUDGE_COI_DECLARE: { label: 'Khai báo lợi ích BGK', tone: 'info' },
  ASSIGN_PROJECT_JUDGE: { label: 'Phân công BGK cho dự án', tone: 'info' },
  ASSIGN_JUDGE_EVALUATION: { label: 'Phân công đánh giá cho BGK', tone: 'info' },
  MIGRATE_EVALUATION_SUBMISSION: { label: 'Di chuyển phiếu chấm', tone: 'info' },
  SCORE_OUTLIER_DETECTED: { label: 'Phát hiện điểm bất thường', tone: 'danger' },
  CREATE_APPEAL: { label: 'Tạo đơn phúc khảo', tone: 'info' },
  REVIEW_APPEAL: { label: 'Xét duyệt phúc khảo', tone: 'info' },

  CREATE_COMPETITION: { label: 'Tạo cuộc thi / Mùa giải', tone: 'success' },
  UPDATE_COMPETITION: { label: 'Cập nhật cuộc thi / Mùa giải', tone: 'info' },
  CHANGE_COMPETITION_STATUS: { label: 'Thay đổi trạng thái cuộc thi', tone: 'warning' },
  DELETE_COMPETITION: { label: 'Xóa cuộc thi / Mùa giải', tone: 'danger' },
  STAGE_WINDOW_CHANGED: { label: 'Thay đổi cửa sổ vòng thi', tone: 'warning' },

  CREATE_CATALOG: { label: 'Tạo danh mục hệ thống', tone: 'success' },
  UPDATE_CATALOG: { label: 'Cập nhật danh mục hệ thống', tone: 'info' },
  DELETE_CATALOG: { label: 'Xóa danh mục hệ thống', tone: 'danger' },

  UPDATE_SITE_CONTENT: { label: 'Cập nhật nội dung cổng thông tin', tone: 'info' },
  SITE_CONTENT_UPDATE: { label: 'Cập nhật nội dung cổng thông tin', tone: 'info' },

  CREATE_NEWS: { label: 'Tạo tin tức / Thông báo', tone: 'success' },
  UPDATE_NEWS: { label: 'Cập nhật tin tức / Thông báo', tone: 'info' },
  DELETE_NEWS: { label: 'Xóa tin tức / Thông báo', tone: 'danger' },

  SEND_NOTIFICATION: { label: 'Gửi thông báo', tone: 'info' },
  NOTIFICATION_BROADCAST: { label: 'Phát sóng thông báo', tone: 'info' },

  SEND_EMAIL: { label: 'Gửi email', tone: 'info' },

  UPDATE_CONTACT_MESSAGE: { label: 'Cập nhật tin nhắn liên hệ', tone: 'info' },
  DELETE_CONTACT_MESSAGE: { label: 'Xóa tin nhắn liên hệ', tone: 'danger' },

  CREATE_COUNCIL: { label: 'Thành lập hội đồng giám khảo', tone: 'success' },
  UPDATE_COUNCIL: { label: 'Cập nhật hội đồng giám khảo', tone: 'info' },
  DELETE_COUNCIL: { label: 'Xóa hội đồng giám khảo', tone: 'danger' },

  CREATE_MILESTONE: { label: 'Tạo mốc tiến độ', tone: 'success' },
  UPDATE_MILESTONE: { label: 'Cập nhật mốc tiến độ', tone: 'info' },

  CHANGE_RUBRIC: { label: 'Cập nhật bộ tiêu chí chấm', tone: 'info' },
  PUBLISH_KB_DOC: { label: 'Xuất bản tài liệu kiến thức', tone: 'info' },
  SUBMIT_EVIDENCE: { label: 'Nộp minh chứng', tone: 'info' },

  EMERGENCY_REASSIGN_JUDGE: { label: 'Điều chuyển BGK khẩn cấp', tone: 'danger' },
  COMPLETE_EMERGENCY_REASSIGNMENT: { label: 'Hoàn tất điều chuyển BGK khẩn cấp', tone: 'success' },
  REVOKE_EMERGENCY_REASSIGNMENT: { label: 'Thu hồi điều chuyển BGK khẩn cấp', tone: 'warning' },

  CAST_PUBLIC_VOTE: { label: 'Bình chọn công khai', tone: 'info' },

  REQUEST_PROJECT_CANCELLATION: { label: 'Yêu cầu hủy dự án', tone: 'warning' },
  APPROVE_PROJECT_CANCELLATION: { label: 'Duyệt hủy dự án', tone: 'danger' },
  REJECT_PROJECT_CANCELLATION: { label: 'Từ chối hủy dự án', tone: 'info' },
  PROMOTE_PROJECT_LEVEL: { label: 'Nâng cấp dự án', tone: 'success' },

  REVIEW_ASSIGNMENT_CANCELLATION: { label: 'Xét duyệt hủy phân công', tone: 'info' },
  CREATE_HONOR_HISTORY: { label: 'Tạo hồ sơ vinh danh', tone: 'success' },
  REVIEW_REWARD_CLAIM: { label: 'Xét duyệt hồ sơ nhận giải', tone: 'info' },

  LOCK_PROJECT_VOTE: { label: 'Khóa bình chọn dự án', tone: 'warning' },
  UNLOCK_PROJECT_VOTE: { label: 'Mở khóa bình chọn dự án', tone: 'success' },

  UPLOAD_COMPETITION_BANNER: { label: 'Tải lên banner cuộc thi', tone: 'info' },
  REASSIGNED: { label: 'Đã điều chuyển', tone: 'info' },
  REVERTED: { label: 'Đã hoàn tác', tone: 'info' },

  CREATE_COMPETITION_ROUND: { label: 'Tạo vòng thi', tone: 'success' },
  UPDATE_COMPETITION_ROUND: { label: 'Cập nhật vòng thi', tone: 'info' },
  DELETE_COMPETITION_ROUND: { label: 'Xóa vòng thi', tone: 'danger' },
  CREATE_COMPETITION_AWARD: { label: 'Tạo hạng giải', tone: 'success' },
  UPDATE_COMPETITION_AWARD: { label: 'Cập nhật hạng giải', tone: 'info' },
  DELETE_COMPETITION_AWARD: { label: 'Xóa hạng giải', tone: 'danger' },
  CREATE_VOTING_CAMPAIGN: { label: 'Tạo chiến dịch bình chọn', tone: 'success' },
  UPDATE_VOTING_CAMPAIGN: { label: 'Cập nhật chiến dịch bình chọn', tone: 'info' },
  UPDATE_VOTING_CAMPAIGN_STATUS: { label: 'Thay đổi trạng thái chiến dịch bình chọn', tone: 'warning' },
};

const ENTITY_LABEL_MAP = {
  StudentWhitelists: 'Danh sách sinh viên đủ điều kiện',
  StudentWhitelist: 'Danh sách sinh viên đủ điều kiện',
  JudgeWhitelists: 'Danh sách Ban Giám khảo',
  JudgeWhitelist: 'Danh sách Ban Giám khảo',
  Users: 'Tài khoản người dùng',
  User: 'Tài khoản người dùng',
  Projects: 'Hồ sơ dự án',
  Project: 'Hồ sơ dự án',
  Competitions: 'Cuộc thi & Mùa giải',
  Competition: 'Cuộc thi & Mùa giải',
  Evaluations: 'Phiếu chấm điểm',
  Evaluation: 'Phiếu chấm điểm',
  HumanEvaluations: 'Phiếu chấm điểm',
  HumanEvaluation: 'Phiếu chấm điểm',
  SiteContent: 'Nội dung cổng thông tin',
  News: 'Tin tức & Thông báo',
  NewsItem: 'Tin tức & Thông báo',
  Appeals: 'Đơn phúc khảo',
  Appeal: 'Đơn phúc khảo',
  AwardClaims: 'Hồ sơ nhận giải',
  AwardClaim: 'Hồ sơ nhận giải',
  MentorAssignments: 'Phân công cố vấn',
  MentorAssignment: 'Phân công cố vấn',
  ContactMessages: 'Hộp thư liên hệ',
  ContactMessage: 'Hộp thư liên hệ',
  Catalogs: 'Danh mục hệ thống',
  Catalog: 'Danh mục hệ thống',
  EvaluationRubrics: 'Bộ tiêu chí chấm điểm',
  EvaluationRubric: 'Bộ tiêu chí chấm điểm',
  ScoreOverrides: 'Điều chỉnh điểm',
  ScoreOverride: 'Điều chỉnh điểm',
  ProjectMembers: 'Thành viên dự án',
  ProjectMember: 'Thành viên dự án',
  MentorProfiles: 'Hồ sơ cố vấn',
  MentorProfile: 'Hồ sơ cố vấn',
  HonorHistories: 'Hồ sơ vinh danh',
  HonorHistory: 'Hồ sơ vinh danh',
  RewardClaims: 'Hồ sơ nhận giải',
  RewardClaim: 'Hồ sơ nhận giải',
  JudgingCouncils: 'Hội đồng giám khảo',
  JudgingCouncil: 'Hội đồng giám khảo',
  ProjectMilestones: 'Mốc tiến độ',
  ProjectMilestone: 'Mốc tiến độ',
  EvaluationRounds: 'Vòng chấm điểm',
  EvaluationRound: 'Vòng chấm điểm',
  EvaluationSubmissions: 'Bài nộp đánh giá',
  EvaluationSubmission: 'Bài nộp đánh giá',
  ProjectVotes: 'Bình chọn dự án',
  ProjectVote: 'Bình chọn dự án',
  ProjectCancellationRequests: 'Yêu cầu hủy dự án',
  ProjectCancellationRequest: 'Yêu cầu hủy dự án',
  Notifications: 'Thông báo',
  Notification: 'Thông báo',
  EmailLogs: 'Nhật ký Email',
  EmailLog: 'Nhật ký Email',
  EmergencyJudgeReassignments: 'Điều chuyển BGK khẩn cấp',
  EmergencyJudgeReassignment: 'Điều chuyển BGK khẩn cấp',
  KnowledgeDocuments: 'Tài liệu kiến thức',
  KnowledgeDocument: 'Tài liệu kiến thức',
  System: 'Hệ thống',
};

const FIELD_LABEL_MAP = {
  fullName: 'Họ và tên',
  studentId: 'Mã số sinh viên',
  mssv: 'Mã số sinh viên',
  email: 'Email',
  phone: 'Số điện thoại',
  faculty: 'Khoa / Đơn vị',
  className: 'Lớp',
  role: 'Vai trò',
  status: 'Trạng thái',
  isActive: 'Kích hoạt',
  title: 'Tiêu đề',
  name: 'Tên',
  code: 'Mã',
  projectName: 'Tên dự án',
  projectCode: 'Mã dự án',
  score: 'Điểm số',
  totalScore: 'Tổng điểm',
  reason: 'Lý do',
  description: 'Mô tả',
  startDate: 'Ngày bắt đầu',
  endDate: 'Ngày kết thúc',
  dueDate: 'Hạn chót',
  createdAt: 'Ngày tạo',
  updatedAt: 'Ngày cập nhật',
  actorEmail: 'Email người thực hiện',
  actorRole: 'Vai trò người thực hiện',
  ipAddress: 'Địa chỉ IP',
  targetEntity: 'Đối tượng',
  targetId: 'Mã đối tượng',
  action: 'Hành động',
  severity: 'Mức độ',
  summary: 'Tóm tắt',
  competitionName: 'Tên cuộc thi',
  competitionCode: 'Mã cuộc thi',
  season: 'Mùa giải',
  roundName: 'Tên vòng',
  roundCode: 'Mã vòng',
  judgeId: 'Mã giám khảo',
  mentorId: 'Mã cố vấn',
  studentIds: 'Danh sách MSSV',
  memberIds: 'Danh sách thành viên',
  projectId: 'Mã dự án',
  userId: 'Mã người dùng',
  _id: 'ID',
  __v: 'Phiên bản',
  password: 'Mật khẩu',
  passwordHash: 'Mật khẩu',
};

const ROLE_LABEL_MAP = {
  admin: 'Quản trị viên',
  student: 'Sinh viên',
  mentor: 'Giảng viên cố vấn',
  teacher: 'Giảng viên cố vấn',
  judge: 'Ban Giám khảo',
  system: 'Hệ thống',
};

const STATUS_LABEL_MAP = {
  ACTIVE: 'Đang hoạt động',
  SUSPENDED: 'Đã khóa',
  INACTIVE: 'Không hoạt động',
  PENDING: 'Đang chờ',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
  DRAFT: 'Nháp',
  SUBMITTED: 'Đã nộp',
  IN_REVIEW: 'Đang xét duyệt',
  NEED_REVISION: 'Cần chỉnh sửa',
  UNDER_MENTORSHIP: 'Đang cố vấn',
  EVALUATED: 'Đã chấm',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
};

function formatAuditAction(action) {
  if (!action) return { label: '—', tone: 'slate' };
  const meta = ACTION_LABEL_MAP[action];
  if (meta) return meta;
  const readable = String(action)
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
  return { label: readable, tone: 'slate' };
}

function formatEntityType(entityType) {
  if (!entityType) return '—';
  return ENTITY_LABEL_MAP[entityType] || entityType;
}

function formatRole(role) {
  if (!role) return '—';
  return ROLE_LABEL_MAP[String(role).toLowerCase()] || String(role);
}

function formatStatus(status) {
  if (!status) return '—';
  return STATUS_LABEL_MAP[String(status).toUpperCase()] || String(status);
}

function formatBoolean(value) {
  if (value === true || value === 'true') return 'Có';
  if (value === false || value === 'false') return 'Không';
  return String(value);
}

function formatDateTime(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const pad2 = (n) => String(n).padStart(2, '0');
  const day = pad2(date.getDate());
  const month = pad2(date.getMonth() + 1);
  const year = date.getFullYear();
  const hour = pad2(date.getHours());
  const minute = pad2(date.getMinutes());
  const second = pad2(date.getSeconds());
  return `${day}/${month}/${year} ${hour}:${minute}:${second}`;
}

function formatDateOnly(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const pad2 = (n) => String(n).padStart(2, '0');
  const day = pad2(date.getDate());
  const month = pad2(date.getMonth() + 1);
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

function formatAuditIp(ip) {
  if (!ip || ip === '—') return 'Không ghi nhận';
  const cleaned = String(ip).replace(/^::ffff:/, '');
  if (cleaned === '::1' || cleaned === '127.0.0.1') return 'Nội bộ (localhost)';
  return cleaned;
}

function extractReadableTargetName(log) {
  const { before, after, metadata, targetEntity } = log;
  const source = after || before || metadata || {};

  const nameParts = [];
  if (source.fullName && source.studentId) {
    nameParts.push(`${source.fullName} (MSSV: ${source.studentId})`);
  } else if (source.fullName) {
    nameParts.push(source.fullName);
  } else if (source.studentId) {
    nameParts.push(`MSSV: ${source.studentId}`);
  }

  if (source.title || source.projectName) {
    const projName = source.title || source.projectName;
    if (source.code || source.projectCode) {
      nameParts.push(`${projName} (${source.code || source.projectCode})`);
    } else {
      nameParts.push(projName);
    }
  } else if (source.name) {
    nameParts.push(source.name);
  }

  if (source.email && !nameParts.length) {
    nameParts.push(source.email);
  }

  if (source.subject && !nameParts.length) {
    nameParts.push(source.subject);
  }

  if (source.pageKey && !nameParts.length) {
    nameParts.push(source.pageKey);
  }

  if (!nameParts.length) {
    if (log.targetId) {
      return `Mã: ${log.targetId}`;
    }
    return '—';
  }

  return nameParts.join(' · ');
}

function buildHumanSummary(log) {
  if (log.reason && log.reason.trim()) {
    return log.reason.trim();
  }
  if (log.summary && log.summary.trim() && !log.summary.includes('{') && !log.summary.includes('[')) {
    return log.summary.trim();
  }

  const actionMeta = formatAuditAction(log.action);
  const entityLabel = formatEntityType(log.targetEntity);
  const targetName = extractReadableTargetName(log);
  const actorRoleLabel = formatRole(log.actorRole);

  const actionVerb = (() => {
    const label = actionMeta.label.toLowerCase();
    if (label.includes('xóa') || label.includes('delete')) return 'đã xóa';
    if (label.includes('tạo') || label.includes('thêm') || label.includes('create')) return 'đã tạo mới';
    if (label.includes('cập nhật') || label.includes('update') || label.includes('đổi') || label.includes('change')) return 'đã cập nhật';
    if (label.includes('nộp') || label.includes('submit')) return 'đã nộp';
    if (label.includes('duyệt') || label.includes('approve')) return 'đã duyệt';
    if (label.includes('từ chối') || label.includes('reject')) return 'đã từ chối';
    if (label.includes('khóa') || label.includes('suspend') || label.includes('lock')) return 'đã khóa';
    if (label.includes('mở khóa') || label.includes('activate')) return 'đã mở khóa';
    if (label.includes('gửi') || label.includes('send')) return 'đã gửi';
    if (label.includes('phát sóng') || label.includes('broadcast')) return 'đã phát sóng';
    if (label.includes('đăng nhập')) return 'đã đăng nhập';
    if (label.includes('đăng xuất')) return 'đã đăng xuất';
    return 'đã thực hiện';
  })();

  if (targetName && targetName !== '—') {
    return `${actorRoleLabel} ${actionVerb} ${targetName} trong ${entityLabel.toLowerCase()}.`;
  }
  return `${actorRoleLabel} ${actionVerb} ${entityLabel.toLowerCase()}.`;
}

function formatFieldValue(key, value) {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'object') {
    if (Array.isArray(value)) {
      if (value.length === 0) return '—';
      return value.map((v) => formatFieldValue(key, v)).join(', ');
    }
    return JSON.stringify(value);
  }
  if (typeof value === 'boolean') return formatBoolean(value);
  if (key === 'role' || key === 'actorRole') return formatRole(value);
  if (key === 'status') return formatStatus(value);
  if (key.includes('Date') || key.includes('date') || key === 'createdAt' || key === 'updatedAt' || key === 'timestamp') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return formatDateTime(value);
  }
  return String(value);
}

function buildReadableFieldDiff(before, after) {
  const allKeys = new Set([...Object.keys(before || {}), ...Object.keys(after || {})]);
  const SKIP_KEYS = new Set(['_id', '__v', 'password', 'passwordHash', 'updatedAt', 'createdAt', 'id']);

  const diffs = [];
  for (const key of allKeys) {
    if (SKIP_KEYS.has(key)) continue;
    const beforeVal = before?.[key];
    const afterVal = after?.[key];
    const changed = JSON.stringify(beforeVal) !== JSON.stringify(afterVal);
    if (!changed && beforeVal === undefined && afterVal === undefined) continue;

    const label = FIELD_LABEL_MAP[key] || key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
    diffs.push({
      key,
      label,
      beforeText: formatFieldValue(key, beforeVal),
      afterText: formatFieldValue(key, afterVal),
      changed,
    });
  }
  return diffs;
}

function formatAuditDateTime(iso) {
  return formatDateTime(iso);
}

function formatAuditIpAddress(ip) {
  return formatAuditIp(ip);
}

export {
  formatAuditAction,
  formatEntityType,
  formatRole,
  formatStatus,
  formatBoolean,
  formatDateTime,
  formatDateOnly,
  formatAuditDateTime,
  formatAuditIp,
  formatAuditIpAddress,
  extractReadableTargetName,
  buildHumanSummary,
  buildReadableFieldDiff,
  formatFieldValue,
  ACTION_LABEL_MAP,
  ENTITY_LABEL_MAP,
  FIELD_LABEL_MAP,
  ROLE_LABEL_MAP,
  STATUS_LABEL_MAP,
};