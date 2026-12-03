const mongoose = require('mongoose');
const Project = require('../models/Project');
const ProjectRevision = require('../models/ProjectRevision');
const EvaluationRound = require('../models/EvaluationRound');
const CloudFileUpload = require('../models/CloudFileUpload');
const { SUBMISSION_FILE_TYPES } = require('../utils/constants');
const ProjectMember = require('../models/ProjectMember');
const ProjectMilestone = require('../models/ProjectMilestone');
const ProjectCancellationRequest = require('../models/ProjectCancellationRequest');
const CatalogItem = require('../models/CatalogItem');
const ProjectMemberChangeRequest = require('../models/ProjectMemberChangeRequest');
const HumanEvaluation = require('../models/HumanEvaluation');
const User = require('../models/User');
const StudentWhitelist = require('../models/StudentWhitelist');
const MentorAssignment = require('../models/MentorAssignment');
const Competition = require('../models/Competition');
const { registrationStatus } = require('./competitionService');
const auditService = require('./auditService');
const projectMemberService = require('./projectMemberService');
const digitalReceiptService = require('./digitalReceiptService');
const queueService = require('./queueService');
const notificationService = require('./notificationService');
const { createError } = require('../middlewares/errorHandler');
const ApiError = require('../utils/apiError');
const { logAuditAction } = require('../utils/audit');
const {
  ASSIGNMENT_STATUS,
  SYSTEM_ROLES,
  PROJECT_STATUS,
  MILESTONE_STATUS,
  PROJECT_CODE_PREFIX,
  PROJECT_MEMBER_ROLES,
  PROJECT_MEMBER_STATUS,
  EDITABLE_PROJECT_STATUSES,
  PROJECT_LOCKED_MESSAGE,
  MENTORSHIP_ELIGIBLE_STATUSES,
  FINISHED_PROJECT_STATUSES,
  PROJECT_CANCELLATION_STATUS,
  MEMBER_CHANGE_REQUEST_STATUS,
  MEMBER_CHANGE_REQUEST_TYPE,
  AUDIT_ACTIONS,
  AUDIT_ENTITIES,
  AUDIT_TARGETS,
} = require('../utils/constants');
const {
  isNonEmptyString,
  assertRequired,
  assertOptionalString,
  assertOptionalUrl,
  assertEnum,
  escapeRegex,
} = require('../utils/validation');
const projectStateMachine = require('../utils/projectStateMachine');

/**
 * MongoDB standalone (báº£n cÃ i local/dev) KHÃ”NG há»— trá»£ transaction:
 * lá»—i code 20 (IllegalOperation) hoáº·c thÃ´ng bÃ¡o liÃªn quan tá»›i retryable writes/replica set.
 */
const isTransactionUnsupportedError = (error) => {
  const message = String(error?.message ?? '');
  return (
    error?.code === 20 ||
    /does not support retryable writes/i.test(message) ||
    /transaction numbers are only allowed/i.test(message) ||
    /transactions? (are|is) not supported/i.test(message)
  );
};

/**
 * Láº¥y danh sÃ¡ch cÃ¡c dá»± Ã¡n Ä‘á»§ Ä‘iá»u kiá»‡n cáº§n mentor nhÆ°ng hiá»‡n chÆ°a Ä‘Æ°á»£c phÃ¢n cÃ´ng.
 * Äiá»u kiá»‡n: status thuá»™c [Submitted, InReview, NeedRevision] VÃ€ khÃ´ng cÃ³ assignment 'Assigned'.
 */
async function getUnassignedProjects({ page = 1, limit = 10, field, keyword } = {}) {
  // Validate pagination
  const pageNum = Number(page);
  const limitNum = Number(limit);
  if (!Number.isInteger(pageNum) || pageNum < 1) {
    throw ApiError.badRequest('"page" pháº£i lÃ  sá»‘ nguyÃªn lá»›n hÆ¡n hoáº·c báº±ng 1', 'INVALID_PAGE');
  }
  if (!Number.isInteger(limitNum) || limitNum < 1 || limitNum > 100) {
    throw ApiError.badRequest('"limit" pháº£i lÃ  sá»‘ nguyÃªn tá»« 1 Ä‘áº¿n 100', 'INVALID_LIMIT');
  }

  // Láº¥y táº¥t cáº£ projectId Ä‘ang cÃ³ mentor kÃ­ch hoáº¡t
  const activeAssignments = await MentorAssignment.find(
    { status: ASSIGNMENT_STATUS.ASSIGNED },
    { projectId: 1, _id: 0 }
  ).lean();
  const assignedProjectIds = activeAssignments.map((a) => a.projectId);

  const query = {
    status: { $in: MENTORSHIP_ELIGIBLE_STATUSES },
    _id: { $nin: assignedProjectIds },
  };

  if (field) {
    query.field = { $regex: escapeRegex(String(field).trim()), $options: 'i' };
  }
  if (keyword) {
    query.name = { $regex: escapeRegex(String(keyword).trim()), $options: 'i' };
  }

  const skip = (pageNum - 1) * limitNum;
  const total = await Project.countDocuments(query);
  const catalog = await loadCategoryCatalog();
  const projects = await Project.find(query)
    .select('code title name category field status createdAt ownerId')
    .populate('ownerId', 'fullName')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limitNum)
    .lean();

  return {
    projects: projects.map((project) => ({
      ...project,
      categoryName: resolveCategoryName(project, catalog),
      ownerName: project.ownerId && typeof project.ownerId === 'object' ? project.ownerId.fullName : '',
    })),
    pagination: {
      currentPage: pageNum,
      totalPages: Math.ceil(total / limitNum),
      totalRecords: total,
    },
  };
}

// Láº¥y thÃ´ng tin dá»± Ã¡n theo ID vÃ  kiá»ƒm tra sá»± tá»“n táº¡i (Fail-fast).
async function getProjectById(projectId, projection = null) {
  const project = await Project.findById(projectId, projection);
  if (!project) {
    throw createError('KhÃ´ng tÃ¬m tháº¥y dá»± Ã¡n.', 404, 'PROJECT_NOT_FOUND');
  }
  return project;
}
//Cáº­p nháº­t tráº¡ng thÃ¡i cá»§a dá»± Ã¡n
async function updateProjectStatus(
  projectId,
  status,
  {
    session: externalSession,
    adminId,
    note,
    force = false,
    forceReason = '',
    extraAllowedTargets = [],
    transitionContext = '',
    needsAdminReview,
  } = {},
) {
  if (!Object.values(PROJECT_STATUS).includes(status)) {
    throw createError('Trạng thái dự án không hợp lệ.', 400, 'INVALID_PROJECT_STATUS');
  }

  const executeStatusUpdate = async (session) => {
    const project = await Project.findById(projectId).session(session || null);
    if (!project) {
      throw createError('Không tìm thấy dự án để cập nhật trạng thái.', 404, 'PROJECT_NOT_FOUND');
    }

    const resolvedStatuses = new Set([PROJECT_STATUS.EVALUATED, PROJECT_STATUS.APPROVED, PROJECT_STATUS.COMPLETED, PROJECT_STATUS.REJECTED]);
    const shouldClearReview = needsAdminReview === false || resolvedStatuses.has(status);

    if (project.status === status) {
      // Allow admin to clear outlier-review flag without changing status.
      if (shouldClearReview && project.needsAdminReview) {
        const old = { needsAdminReview: project.needsAdminReview, adminReviewReason: project.adminReviewReason || '' };
        project.needsAdminReview = false;
        project.adminReviewReason = '';
        await project.save({ session: session || undefined });
        if (adminId) {
          await auditService.createAuditLog({
            userId: adminId, action: AUDIT_ACTIONS.CHANGE_PROJECT_STATUS, targetEntity: AUDIT_ENTITIES.PROJECTS, targetId: project._id,
            oldValues: old, newValues: { status, needsAdminReview: false, adminReviewReason: '', note: note || '' }, session: session || undefined,
          });
        }
        return { project: project.toObject(), completedAssignment: null, forced: false, allowedTransitions: projectStateMachine.getAllowedTransitions(project.status) };
      }
      throw createError('Dự án ở trạng thái này.', 400, 'PROJECT_STATUS_UNCHANGED');
    }

    const transition = projectStateMachine.assertValidTransition({
      currentStatus: project.status, targetStatus: status, force, forceReason, extraAllowedTargets, context: transitionContext,
    });

    const oldStatus = project.status;
    const oldReview = { needsAdminReview: !!project.needsAdminReview, adminReviewReason: project.adminReviewReason || '' };
    project.status = status;
    if (shouldClearReview) {
      project.needsAdminReview = false;
      project.adminReviewReason = '';
    } else if (typeof needsAdminReview === 'boolean') {
      project.needsAdminReview = needsAdminReview;
      if (needsAdminReview === false) project.adminReviewReason = '';
    }
    await project.save({ session: session || undefined });

    let completedAssignment = null;
    if (status === PROJECT_STATUS.COMPLETED) {
      const activeAssignment = await MentorAssignment.findOne({ projectId, status: ASSIGNMENT_STATUS.ASSIGNED }).session(session || null);
      if (activeAssignment) {
        const now = new Date();
        activeAssignment.status = ASSIGNMENT_STATUS.COMPLETED;
        activeAssignment.endedAt = now;
        await activeAssignment.save({ session: session || undefined });
        completedAssignment = { assignmentId: activeAssignment._id, mentorId: activeAssignment.mentorId, status: activeAssignment.status, endedAt: activeAssignment.endedAt };
      }
    }

    if (adminId) {
      await auditService.createAuditLog({
        userId: adminId, action: AUDIT_ACTIONS.CHANGE_PROJECT_STATUS, targetEntity: AUDIT_ENTITIES.PROJECTS, targetId: project._id,
        oldValues: { status: oldStatus, ...oldReview },
        newValues: {
          status, note: note || '', forced: transition.forced, forceReason: transition.forced ? forceReason : '',
          needsAdminReview: !!project.needsAdminReview, adminReviewReason: project.adminReviewReason || '',
          completedAssignment: completedAssignment ? { assignmentId: completedAssignment.assignmentId, mentorId: completedAssignment.mentorId } : null,
        },
        session: session || undefined,
      });
    }

    return { project: project.toObject(), completedAssignment, forced: transition.forced, allowedTransitions: projectStateMachine.getAllowedTransitions(project.status) };
  };

  if (externalSession) return executeStatusUpdate(externalSession);
  const session = await mongoose.startSession();
  try {
    let result;
    try {
      await session.withTransaction(async () => { result = await executeStatusUpdate(session); });
      return result;
    } catch (error) {
      if (!isTransactionUnsupportedError(error)) throw error;
      console.warn('[Project] MongoDB không hỗ trợ transaction (standalone) -> cập nhật trạng thái không transaction.');
      return await executeStatusUpdate(null);
    }
  } finally {
    await session.endSession();
  }
}

async function verifyProjectOwner(studentId, projectId) {
  const project = await Project.findById(projectId).lean();
  if (!project) {
    throw createError('KhÃ´ng tÃ¬m tháº¥y dá»± Ã¡n.', 404, 'PROJECT_NOT_FOUND');
  }

  const studentIdStr = studentId.toString();

  // 1. Chuáº©n FR01-FR04: Kiá»ƒm tra trá»±c tiáº¿p báº£ng ProjectMember Ä‘á»™c láº­p
  const membership = await ProjectMember.findOne({
    projectId,
    userId: studentId,
    role: PROJECT_MEMBER_ROLES.OWNER,
    status: PROJECT_MEMBER_STATUS.ACCEPTED,
  }).lean();

  if (membership) {
    return project;
  }

  // 2. Chuáº©n FR01-FR04: Kiá»ƒm tra trÆ°á»ng ownerId trá»±c tiáº¿p trÃªn Project
  if (project.ownerId && project.ownerId.toString() === studentIdStr) {
    return project;
  }

  // 3. Fallback FR05-FR08: Kiá»ƒm tra máº£ng nhÃºng members trong Project (an toÃ n khi máº£ng bá»‹ xÃ³a)
  const isEmbeddedOwner = Boolean(
    (project.members || []).some(
      (m) =>
        m.userId &&
        m.userId.toString() === studentIdStr &&
        typeof m.projectRole === 'string' &&
        m.projectRole.toLowerCase() === 'owner'
    )
  );

  if (isEmbeddedOwner) {
    return project;
  }

  throw createError(
    'Chá»‰ Owner cá»§a dá»± Ã¡n má»›i cÃ³ quyá»n thá»±c hiá»‡n thao tÃ¡c nÃ y.',
    403,
    'NOT_PROJECT_OWNER'
  );
}

//Kiá»ƒm tra mentor cÃ³ Ä‘ang phá»¥ trÃ¡ch dá»± Ã¡n vá»›i tráº¡ng thÃ¡i 'Assigned'. NÃ©m lá»—i 403 náº¿u khÃ´ng pháº£i mentor active cá»§a dá»± Ã¡n.
async function verifyMentorOfProject(mentorId, projectId) {
  const activeAssignment = await MentorAssignment.findOne({
    projectId,
    mentorId,
    status: ASSIGNMENT_STATUS.ASSIGNED,
  }).lean();

  if (!activeAssignment) {
    throw createError(
      'Báº¡n khÃ´ng pháº£i lÃ  mentor Ä‘ang phá»¥ trÃ¡ch dá»± Ã¡n nÃ y.',
      403,
      'NOT_PROJECT_MENTOR'
    );
  }
  return activeAssignment;
}

//Kiá»ƒm tra quyá»n truy cáº­p dá»± Ã¡n (Admin, Mentor phá»¥ trÃ¡ch, GiÃ¡m kháº£o Ä‘Æ°á»£c phÃ¢n cÃ´ng vÃ  ThÃ nh viÃªn nhÃ³m).
//NgÄƒn cháº·n lá»— há»•ng IDOR khi Ä‘á»c thÃ´ng tin nháº¡y cáº£m cá»§a dá»± Ã¡n (FR05/FR07).
async function verifyProjectAccess(userId, projectId, userRole) {
  // 1. Kiá»ƒm tra sá»± tá»“n táº¡i cá»§a dá»± Ã¡n (Ã¡p dá»¥ng má»i role)
  const project = await Project.findById(projectId).lean();
  if (!project) {
    throw createError('KhÃ´ng tÃ¬m tháº¥y dá»± Ã¡n.', 404, 'PROJECT_NOT_FOUND');
  }

  const userRoleNorm = String(userRole || '').toLowerCase();
  const userIdStr = String(userId);

  // 2. Quáº£n trá»‹ viÃªn (Admin) luÃ´n cÃ³ quyá»n truy cáº­p Ä‘áº§y Ä‘á»§
  if (userRoleNorm === SYSTEM_ROLES.ADMIN) {
    return { hasAccess: true, role: 'Admin', project, scope: 'full' };
  }

  // 3. GiÃ¡m kháº£o: chá»‰ xem dá»± Ã¡n Ä‘Æ°á»£c phÃ¢n cÃ´ng (tá»“n táº¡i báº£n ghi HumanEvaluation)
  if (userRoleNorm === SYSTEM_ROLES.JUDGE) {
    const assigned = await HumanEvaluation.findOne({
      projectId: project._id,
      evaluatorId: userId,
    }).lean();
    if (assigned) {
      return { hasAccess: true, role: 'Judge', project, scope: 'assigned' };
    }
    throw createError('Báº¡n khÃ´ng Ä‘Æ°á»£c phÃ¢n cÃ´ng cháº¥m Ä‘iá»ƒm dá»± Ã¡n nÃ y.', 403, 'JUDGE_NOT_ASSIGNED');
  }

  // 4. Mentor / Teacher: pháº£i lÃ  mentor Ä‘ang phá»¥ trÃ¡ch (Assignment_status = Assigned)
  if (userRoleNorm === SYSTEM_ROLES.MENTOR || userRoleNorm === SYSTEM_ROLES.TEACHER) {
    const activeAssignment = await MentorAssignment.findOne({
      projectId,
      mentorId: userId,
      status: ASSIGNMENT_STATUS.ASSIGNED,
    }).lean();

    if (activeAssignment) {
      return { hasAccess: true, role: 'Mentor', project, scope: 'assigned' };
    }
    throw createError('Báº¡n khÃ´ng pháº£i lÃ  giáº£ng viÃªn hÆ°á»›ng dáº«n cá»§a dá»± Ã¡n nÃ y.', 403, 'NOT_PROJECT_MENTOR');
  }

  // 5. Sinh viÃªn: owner / thÃ nh viÃªn Ä‘Ã£ cháº¥p nháº­n / lá»i má»i Ä‘ang chá» (xem cÆ¡ báº£n)
  const isOwner = project.ownerId && String(project.ownerId) === userIdStr;
  if (isOwner) {
    return { hasAccess: true, role: PROJECT_MEMBER_ROLES.OWNER, project, scope: 'full' };
  }

  const membership = await ProjectMember.findOne({
    projectId,
    userId,
    status: PROJECT_MEMBER_STATUS.ACCEPTED,
  }).lean();

  if (membership) {
    return { hasAccess: true, role: membership.role, project, scope: 'full' };
  }

  const pending = await ProjectMember.findOne({
    projectId,
    userId,
    status: PROJECT_MEMBER_STATUS.INVITED,
  }).lean();

  if (pending) {
    return { hasAccess: true, role: 'INVITEE', project, scope: 'basic' };
  }

  // KhÃ´ng thuá»™c báº¥t ká»³ nhÃ³m nÃ o trÃªn -> Tá»« chá»‘i truy cáº­p
  throw createError('Báº¡n khÃ´ng cÃ³ quyá»n truy cáº­p thÃ´ng tin cá»§a dá»± Ã¡n nÃ y.', 403, 'FORBIDDEN');
}

/**
 * Chuáº©n hÃ³a quyá»n Äá»ŒC dá»± Ã¡n (dÃ¹ng cho getProject / getProjectRevisions / getProjectSubmissions ...).
 * project lÃ  document Ä‘Ã£ Ä‘Æ°á»£c táº£i trÆ°á»›c; user lÃ  { id/_id, role, systemRole }.
 * Tráº£ vá» { hasAccess, role, scope }:
 *   - 'full': xem toÃ n bá»™ chi tiáº¿t (owner, thÃ nh viÃªn ACCEPTED, admin, mentor/judge Ä‘Æ°á»£c phÃ¢n cÃ´ng)
 *   - 'assigned': judge/mentor xem dá»± Ã¡n Ä‘Æ°á»£c phÃ¢n cÃ´ng
 *   - 'basic': sinh viÃªn Ä‘Æ°á»£c má»i (INVITED) chá»‰ xem thÃ´ng tin cÆ¡ báº£n Ä‘á»ƒ nháº­n lá»i má»i
 */
async function assertProjectReadAccess(project, user) {
  if (!project) throw createError('KhÃ´ng tÃ¬m tháº¥y dá»± Ã¡n.', 404, 'PROJECT_NOT_FOUND');
  if (!user) throw createError('YÃªu cáº§u xÃ¡c thá»±c.', 401, 'UNAUTHORIZED');

  const userId = user.id || user._id;
  const userRoleNorm = String(user.systemRole || user.role || '').toLowerCase();
  const userIdStr = String(userId);

  // 1. ADMIN: full
  if (userRoleNorm === SYSTEM_ROLES.ADMIN) {
    return { hasAccess: true, role: 'Admin', scope: 'full' };
  }

  // 2. JUDGE: chá»‰ náº¿u Ä‘Æ°á»£c phÃ¢n cÃ´ng (tá»“n táº¡i báº£n ghi HumanEvaluation)
  if (userRoleNorm === SYSTEM_ROLES.JUDGE) {
    const assigned = await HumanEvaluation.findOne({
      projectId: project._id,
      evaluatorId: userId,
    }).lean();
    if (assigned) {
      return { hasAccess: true, role: 'Judge', scope: 'assigned' };
    }
    throw createError('Báº¡n khÃ´ng Ä‘Æ°á»£c phÃ¢n cÃ´ng cháº¥m Ä‘iá»ƒm dá»± Ã¡n nÃ y.', 403, 'JUDGE_NOT_ASSIGNED');
  }

  // 3. MENTOR / TEACHER: active assignment
  if (userRoleNorm === SYSTEM_ROLES.MENTOR || userRoleNorm === SYSTEM_ROLES.TEACHER) {
    const activeAssignment = await MentorAssignment.findOne({
      projectId: project._id,
      mentorId: userId,
      status: ASSIGNMENT_STATUS.ASSIGNED,
    }).lean();
    if (activeAssignment) {
      return { hasAccess: true, role: 'Mentor', scope: 'assigned' };
    }
    throw createError('Báº¡n khÃ´ng pháº£i lÃ  giáº£ng viÃªn hÆ°á»›ng dáº«n cá»§a dá»± Ã¡n nÃ y.', 403, 'NOT_PROJECT_MENTOR');
  }

  // 4. STUDENT
  if (userRoleNorm === SYSTEM_ROLES.STUDENT) {
    const isOwner = project.ownerId && String(project.ownerId) === userIdStr;
    if (isOwner) {
      return { hasAccess: true, role: PROJECT_MEMBER_ROLES.OWNER, scope: 'full' };
    }
    const membership = await ProjectMember.findOne({
      projectId: project._id,
      userId,
      status: PROJECT_MEMBER_STATUS.ACCEPTED,
    }).lean();
    if (membership) {
      return { hasAccess: true, role: membership.role, scope: 'full' };
    }
    const pending = await ProjectMember.findOne({
      projectId: project._id,
      userId,
      status: PROJECT_MEMBER_STATUS.INVITED,
    }).lean();
    if (pending) {
      return { hasAccess: true, role: 'INVITEE', scope: 'basic' };
    }
    throw createError('Báº¡n khÃ´ng cÃ³ quyá»n truy cáº­p thÃ´ng tin cá»§a dá»± Ã¡n nÃ y.', 403, 'FORBIDDEN');
  }

  throw createError('Vai trÃ² khÃ´ng Ä‘Æ°á»£c há»— trá»£.', 403, 'INSUFFICIENT_ROLE');
}

/**
 * Chuáº©n hÃ³a quyá»n GHI / CHá»ˆNH Sá»¬A dá»± Ã¡n.
 * Chá»‰ SINH VIÃŠN lÃ  owner hoáº·c thÃ nh viÃªn Ä‘Ã£ cháº¥p nháº­n Ä‘Æ°á»£c sá»­a;
 * dá»± Ã¡n pháº£i á»Ÿ tráº¡ng thÃ¡i cho phÃ©p chá»‰nh sá»­a (DRAFT / NEED_REVISION).
 * ADMIN / JUDGE / MENTOR chá»‰ Äá»ŒC, KHÃ”NG Ä‘Æ°á»£c sá»­a thÃ´ng tin gá»‘c dá»± Ã¡n sinh viÃªn.
 */
async function assertProjectWriteAccess(project, user, { requireEditable = true } = {}) {
  if (!project) throw createError('KhÃ´ng tÃ¬m tháº¥y dá»± Ã¡n.', 404, 'PROJECT_NOT_FOUND');
  if (!user) throw createError('YÃªu cáº§u xÃ¡c thá»±c.', 401, 'UNAUTHORIZED');

  const userRoleNorm = String(user.systemRole || user.role || '').toLowerCase();
  const userId = user.id || user._id;
  const userIdStr = String(userId);

  if (userRoleNorm !== SYSTEM_ROLES.STUDENT) {
    throw createError(
      'Chá»‰ thÃ nh viÃªn dá»± Ã¡n (Sinh viÃªn) Ä‘Æ°á»£c phÃ©p chá»‰nh sá»­a thÃ´ng tin dá»± Ã¡n.',
      403,
      'WRITE_FORBIDDEN_FOR_ROLE'
    );
  }

  const isOwner = project.ownerId && String(project.ownerId) === userIdStr;
  let membershipRole = PROJECT_MEMBER_ROLES.OWNER;
  if (!isOwner) {
    const membership = await ProjectMember.findOne({
      projectId: project._id,
      userId,
      status: PROJECT_MEMBER_STATUS.ACCEPTED,
    }).lean();
    if (!membership) {
      throw createError(
        'Chá»‰ TrÆ°á»Ÿng nhÃ³m hoáº·c thÃ nh viÃªn Ä‘Ã£ cháº¥p nháº­n Ä‘Æ°á»£c chá»‰nh sá»­a dá»± Ã¡n.',
        403,
        'NOT_PROJECT_MEMBER'
      );
    }
    membershipRole = membership.role;
  }

  if (requireEditable && !EDITABLE_PROJECT_STATUSES.includes(project.status)) {
    throw ApiError.badRequest(PROJECT_LOCKED_MESSAGE, 'PROJECT_LOCKED', { status: project.status });
  }

  return { hasAccess: true, role: membershipRole, isOwner, scope: 'full' };
}


/** TrÆ°á»ng cá»‘t lÃµi báº¯t buá»™c pháº£i cÃ³ trÆ°á»›c khi ná»™p dá»± Ã¡n (fail fast) */
const REQUIRED_SUBMIT_FIELDS = ['title', 'category', 'abstract', 'objectives'];

/** CÃ¡c trÆ°á»ng Ä‘Æ°á»£c ghi vÃ o snapshot khi ná»™p dá»± Ã¡n */
const SNAPSHOT_FIELDS = [
  'title',
  'code',
  'category',
  'faculty',
  'objectives',
  'abstract',
  'problemStatement',
  'solution',
  'businessModel',
  'attachmentUrl',
  'advisorInfo',
  'leaderInfo',
  'competitionId',
  'competitionTitle',
  'milestones',
];

/** Sá»‘ láº§n thá»­ láº¡i khi mÃ£ dá»± Ã¡n bá»‹ trÃ¹ng (race condition) */
const MAX_CODE_RETRY = 3;

/** Validate danh sÃ¡ch má»‘c tiáº¿n Ä‘á»™ */
const assertMilestones = (value) => {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) throw ApiError.badRequest('"milestones" pháº£i lÃ  máº£ng', 'INVALID_FIELD');
  if (value.length > 20) throw ApiError.badRequest('"milestones" chá»‰ Ä‘Æ°á»£c tá»‘i Ä‘a 20 pháº§n tá»­', 'INVALID_FIELD');

  return value.map((milestone) => ({
    name: assertRequired(milestone?.name, 'milestones[].name'),
    description: assertOptionalString(milestone?.description, 'milestones[].description', 1000) ?? '',
    dueDate: milestone?.dueDate ? new Date(milestone.dueDate) : null,
    status: milestone?.status
      ? assertEnum(milestone.status, Object.values(MILESTONE_STATUS), 'milestones[].status')
      : MILESTONE_STATUS.PLANNED,
  }));
};

const assertAdvisorInfo = (value) => {
  if (value === undefined) return undefined;
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw ApiError.badRequest('ThÃ´ng tin giáº£ng viÃªn hÆ°á»›ng dáº«n lÃ  báº¯t buá»™c', 'INVALID_FIELD');
  }

  const fullName = assertRequired(value.fullName, 'advisorInfo.fullName');
  const department = assertRequired(value.department ?? value.unit, 'advisorInfo.department');
  const email = assertRequired(value.email, 'advisorInfo.email').toLowerCase();

  return {
    hasAdvisor: true,
    fullName,
    email,
    phone: assertOptionalString(value.phone, 'advisorInfo.phone', 30) ?? '',
    department,
    academicRank: assertOptionalString(value.academicRank, 'advisorInfo.academicRank', 100) ?? '',
  };
};

const FIELD_VALIDATORS = {
  title: (value) => assertRequired(value, 'title'),
  category: (value) => assertOptionalString(value, 'category', 120) ?? '',
  objectives: (value) => assertOptionalString(value, 'objectives', 2000) ?? '',
  abstract: (value) => assertOptionalString(value, 'abstract', 2000) ?? '',
  problemStatement: (value) => assertOptionalString(value, 'problemStatement', 4000) ?? '',
  solution: (value) => assertOptionalString(value, 'solution', 4000) ?? '',
  businessModel: (value) => assertOptionalString(value, 'businessModel', 2000) ?? '',
  attachmentUrl: (value) => assertOptionalUrl(value, 'attachmentUrl'),
  advisorInfo: assertAdvisorInfo,
  competitionId: (value) => assertOptionalString(value, 'competitionId', 100) ?? '',
  competitionTitle: (value) => assertOptionalString(value, 'competitionTitle', 200) ?? '',
  milestones: assertMilestones,
};

/** Chá»‰ nháº­n cÃ¡c trÆ°á»ng Ä‘Æ°á»£c phÃ©p sá»­a vÃ  validate tá»«ng trÆ°á»ng */
const buildProjectData = (payload = {}) =>
  Object.entries(FIELD_VALIDATORS).reduce((data, [field, validate]) => {
    if (payload[field] !== undefined) data[field] = validate(payload[field]);
    return data;
  }, {});

/** Sinh mÃ£ dá»± Ã¡n dáº¡ng SESS-<nÄƒm>-<sá»‘ thá»© tá»± 3 chá»¯ sá»‘>, VD: SESS-2026-001 */
const generateProjectCode = async (session) => {
  const year = new Date().getFullYear();
  const prefix = `${PROJECT_CODE_PREFIX}-${year}-`;

  const latestProjectQuery = Project.findOne({ code: new RegExp(`^${prefix}`) })
    .sort({ code: -1 })
    .select('code')
    .lean();
  if (session) latestProjectQuery.session(session);
  const latestProject = await latestProjectQuery;

  const nextNumber = latestProject ? Number.parseInt(latestProject.code.slice(prefix.length), 10) + 1 : 1;
  return `${prefix}${String(nextNumber).padStart(3, '0')}`;
};

/** Táº¡o dá»± Ã¡n kÃ¨m mÃ£ tá»± sinh; tá»± thá»­ láº¡i náº¿u mÃ£ bá»‹ trÃ¹ng */
const createWithGeneratedCode = async (data, { session } = {}) => {
  for (let attempt = 0; attempt < MAX_CODE_RETRY; attempt += 1) {
    const code = await generateProjectCode(session);

    try {
      if (session) {
        const [project] = await Project.create([{ ...data, code }], { session });
        return project;
      }
      return await Project.create({ ...data, code });
    } catch (error) {
      // TrÃ¹ng mÃ£ dá»± Ã¡n -> sinh mÃ£ khÃ¡c; lá»—i khÃ¡c Ä‘áº©y cho Error Middleware xá»­ lÃ½
      if (error?.code !== 11000 || session) throw error;
    }
  }

  throw ApiError.conflict('KhÃ´ng thá»ƒ khá»Ÿi táº¡o mÃ£ dá»± Ã¡n, vui lÃ²ng thá»­ láº¡i sau', 'PROJECT_CODE_CONFLICT');
};

/**
 * LÃ m sáº¡ch dá»¯ liá»‡u dá»± Ã¡n trÆ°á»›c khi gá»­i cho AI (chuáº©n bá»‹ cho FR09/FR10).
 * CHá»ˆ giá»¯: title, domain, description, currentVersion, milestones.
 * Loáº¡i bá» táº­n gá»‘c PII: fullName, email, studentId, phoneNumber, userId...
 */
const sanitizeProjectDataForAI = (project) => {
  const source = typeof project?.toObject === 'function' ? project.toObject() : (project ?? {});

  return {
    title: source.title ?? '',
    domain: source.category ?? '',
    description: source.abstract ?? '',
    currentVersion: source.version ?? 1,
    milestones: (source.milestones ?? []).map((milestone) => ({
      name: milestone.name ?? '',
      description: milestone.description ?? '',
      dueDate: milestone.dueDate ?? null,
      status: milestone.status ?? MILESTONE_STATUS.PLANNED,
    })),
  };
};

/**
 * Táº¡o dá»± Ã¡n má»›i (FR03).
 * NgÆ°á»i táº¡o tá»± Ä‘á»™ng trá»Ÿ thÃ nh OWNER (status ACCEPTED), dá»± Ã¡n báº¯t Ä‘áº§u á»Ÿ tráº¡ng thÃ¡i DRAFT.
 */
const createProject = async ({ owner, payload = {}, req } = {}) => {
  if (String(owner?.systemRole || owner?.role || '').toLowerCase() !== SYSTEM_ROLES.STUDENT) {
    throw ApiError.forbidden('Chỉ sinh viên được đăng ký đề tài qua chức năng này.');
  }
  if (!isNonEmptyString(payload.title)) {
    throw ApiError.badRequest('Thiáº¿u thÃ´ng tin báº¯t buá»™c: "title"', 'MISSING_FIELD');
  }

  // RÃ ng buá»™c: chá»‰ Ä‘Æ°á»£c tham gia 1 dá»± Ã¡n Ä‘ang hoáº¡t Ä‘á»™ng
  const competitionId = String(payload.competitionId ?? '').trim();
  if (competitionId) {
    const competition = isValidObjectIdLike(competitionId) ? await Competition.findById(competitionId).lean() : null;
    if (!competition || registrationStatus(competition) !== 'OPEN') {
      throw ApiError.badRequest('Cuộc thi hiện không nhận đăng ký đề tài mới.', 'COMPETITION_REGISTRATION_CLOSED');
    }
  }

  await projectMemberService.assertNoActiveProject(owner._id);

  const project = await createWithGeneratedCode({
    ...buildProjectData(payload),
    status: PROJECT_STATUS.DRAFT,
    ownerId: owner._id,
    version: 1,
  });

  await ProjectMember.create({
    projectId: project._id,
    userId: owner._id,
    email: owner.email,
    role: PROJECT_MEMBER_ROLES.OWNER,
    status: PROJECT_MEMBER_STATUS.ACCEPTED,
    joinedAt: new Date(),
  });

  await logAuditAction({
    actor: owner,
    action: AUDIT_ACTIONS.CREATE_PROJECT,
    targetEntity: AUDIT_TARGETS.PROJECT,
    targetId: project._id,
    newValues: { code: project.code, title: project.title, status: project.status, version: project.version },
    req,
  });

  return { project };
};

/**
 * Cáº­p nháº­t dá»± Ã¡n (FR03).
 * RÃ€NG BUá»˜C: chá»‰ OWNER/MEMBER (Ä‘Ã£ cháº¥p nháº­n lá»i má»i) Ä‘Æ°á»£c sá»­a VÃ€ dá»± Ã¡n pháº£i á»Ÿ
 * tráº¡ng thÃ¡i DRAFT hoáº·c NEED_REVISION. CÃ¡c tráº¡ng thÃ¡i khÃ¡c -> 403 Forbidden.
 */
const assertOptimisticVersion = (doc, payload = {}) => {
  if (!payload || typeof payload !== 'object') return;
  const expectedV = payload.expectedVersion ?? payload.__v ?? payload.version;
  if (expectedV !== undefined && expectedV !== null && expectedV !== '') {
    const currentV = Number(doc?.__v);
    const givenV = Number(expectedV);
    if (Number.isFinite(currentV) && Number.isFinite(givenV) && currentV !== givenV) {
      throw ApiError.conflict('Dọ liệu dự đã thấy đổi phiên khác. Vui lòng tải lại trước khi cấp nhật.', 'CONFLICT', { currentVersion: currentV, expectedVersion: givenV });
    }
  }
  const expectedAt = payload.lastKnownUpdatedAt ?? payload.expectedUpdatedAt;
  if (expectedAt) {
    const currentAt = doc?.updatedAt ? new Date(doc.updatedAt).getTime() : NaN;
    const givenAt = new Date(expectedAt).getTime();
    if (Number.isFinite(currentAt) && Number.isFinite(givenAt) && currentAt !== givenAt) {
      throw ApiError.conflict('Dọ liệu dự đã thấy đổi phiên khác. Vui lòng tải lại trước khi cấp nhật.', 'CONFLICT', { currentUpdatedAt: doc?.updatedAt, expectedUpdatedAt: expectedAt });
    }
  }
};

const updateProject = async ({ projectId, user, payload = {} }) => {
  const project = await getProjectById(projectId);
  await assertProjectWriteAccess(project, user);

  assertOptimisticVersion(project, payload);

  const data = buildProjectData(payload);
  if (!Object.keys(data).length) {
    throw ApiError.badRequest('KhÃ´ng cÃ³ thÃ´ng tin cáº§n cáº­p nháº­t', 'NOTHING_TO_UPDATE');
  }

  const before = project.toObject ? project.toObject() : { ...project._doc };
  project.set(data);
  await project.save();
  await auditService.createAuditLog({
    userId: user?.id || user?._id,
    action: 'UPDATE_PROJECT',
    targetEntity: 'Projects',
    targetId: project._id,
    oldValues: before,
    newValues: data,
  }).catch(() => {});
  return { project };
};

/**
 * Ná»™p dá»± Ã¡n (FR03).
 * Fail fast náº¿u thiáº¿u trÆ°á»ng cá»‘t lÃµi; ná»™p thÃ nh cÃ´ng -> lÆ°u snapshot ProjectRevision
 * cho phiÃªn báº£n hiá»‡n táº¡i, chuyá»ƒn tráº¡ng thÃ¡i SUBMITTED vÃ  tÄƒng version lÃªn 1.
 */
async function canSubmitAdvancedRound(project, round) {
  if (project.status !== PROJECT_STATUS.EVALUATED || !round || !project.publishedScoreRoundId ||
      !project.competitionId || Number(project.currentRound) <= 1) return false;
  const previousRound = await EvaluationRound.exists({
    _id: project.publishedScoreRoundId,
    competitionId: project.competitionId,
    roundNumber: { $lt: round.roundNumber },
    isPublished: true,
  });
  if (!previousRound) return false;
  return !await ProjectRevision.exists({ projectId: project._id, evaluationRoundId: round._id });
}

const submitProject = async ({ projectId, actor, req, expectedVersion, lastKnownUpdatedAt } = {}) => {
  const project = await getProjectById(projectId);
  const writeAccess = await assertProjectWriteAccess(project, actor, { requireEditable: false });

  // Phân quyền Trưởng nhóm: chỉ OWNER mới được nộp hồ sơ chính thức (FR03).
  if (!writeAccess.isOwner && writeAccess.role !== PROJECT_MEMBER_ROLES.OWNER) {
    throw ApiError.forbidden(
      'Chỉ Trưởng nhóm (OWNER) của dự án mới được nộp hồ sơ chính thức.',
      'NOT_PROJECT_OWNER',
    );
  }

  // ÄÃ³ng bÄƒng dá»± Ã¡n: khÃ´ng ná»™p/dang xÃ©t duyá»‡t thÃ¬ khÃ´ng ná»™p láº¡i
  assertOptimisticVersion(project, { expectedVersion, __v: expectedVersion, lastKnownUpdatedAt });
  // Apply the project's own round. A different competition must never set this deadline.
  const now = new Date();
  const activeRound = await EvaluationRound.findOne({
    competitionId: project.competitionId || null,
    roundNumber: project.currentRound ?? 1,
  }).sort({ submissionOpenAt: -1, createdAt: -1 }).lean();
  const advancedRound = await canSubmitAdvancedRound(project, activeRound);
  if (!advancedRound) projectMemberService.assertProjectEditable(project);
  if (activeRound) {
    const openAt = activeRound.submissionOpenAt ? new Date(activeRound.submissionOpenAt) : null;
    const closeAt = activeRound.submissionCloseAt ? new Date(activeRound.submissionCloseAt) : null;
    if (activeRound.status === 'CLOSED' || (openAt && now < openAt) || (closeAt && now > closeAt)) {
      throw ApiError.badRequest(
        `Ngoai thoi gian nop bai cua vong thi${activeRound.roundName ? ` "${activeRound.roundName}"` : ''}. Vui long nop trong khoang thoi gian cho phep.`,
        'SUBMISSION_WINDOW_CLOSED',
        {
          roundId: activeRound._id,
          roundName: activeRound.roundName,
          stageType: activeRound.stageType,
          submissionOpenAt: activeRound.submissionOpenAt,
          submissionCloseAt: activeRound.submissionCloseAt,
          now,
        }
      );
    }
  }

  const missingFields = REQUIRED_SUBMIT_FIELDS.filter((field) => !isNonEmptyString(project[field]));
  if (missingFields.length) {
    throw ApiError.badRequest(
      `Dá»± Ã¡n chÆ°a Ä‘á»§ thÃ´ng tin Ä‘á»ƒ ná»™p. Vui lÃ²ng bá»• sung: ${missingFields.join(', ')}`,
      'MISSING_REQUIRED_FIELDS',
      { missingFields },
    );
  }

  const snapshotData = SNAPSHOT_FIELDS.reduce((snapshot, field) => {
    snapshot[field] = project[field];
    return snapshot;
  }, {});
  const currentSubmission = activeRound && project.submissionRounds.find((round) =>
    String(round.roundId) === String(activeRound._id));
  snapshotData.submissionItems = currentSubmission?.toObject().items ?? null;
  const requiredFiles = [...new Set(activeRound?.requiredSubmissionFiles || [])];
  if (requiredFiles.length) {
    const items = snapshotData.submissionItems || {};
    const uploads = await CloudFileUpload.find({ projectId: project._id, status: 'completed' })
      .select('objectKey publicUrl fileType fileSize').lean();
    const missingFiles = requiredFiles.filter((category) => {
      const files = category === 'productImages' ? (items.productImages || []) : [items[category]];
      return !files.some((file) => file?.objectKey && file.url && uploads.some((upload) =>
        upload.objectKey === file.objectKey && upload.publicUrl === file.url &&
        upload.fileType === SUBMISSION_FILE_TYPES[category] && upload.fileSize > 0));
    });
    if (missingFiles.length) {
      throw ApiError.badRequest('Hồ sơ còn thiếu tài liệu bắt buộc của vòng thi.', 'REQUIRED_SUBMISSION_FILES_MISSING', { missingFiles });
    }
  }

  const registrationKey = await projectMemberService.assertDistinctRegistration(project);
  if (registrationKey && process.env.PROJECT_REGISTRATION_INDEX_ENABLED === 'true') {
    try {
      const reservation = await Project.updateOne({ _id: project._id, version: project.version, status: project.status },
        { $set: { registrationKey } }, { timestamps: false });
      if (!reservation.matchedCount) throw ApiError.conflict('Hồ sơ vừa thay đổi. Vui lòng tải lại.', 'PROJECT_CHANGED');
    } catch (error) {
      if (error.code === 11000 && error.keyPattern?.registrationKey) throw projectMemberService.duplicateRegistration();
      throw error;
    }
  }

  let revision;
  try {
    revision = await ProjectRevision.create({
      projectId: project._id,
      evaluationRoundId: activeRound?._id ?? null,
      versionNumber: project.version,
      snapshotData,
      submittedAt: new Date(),
      submittedBy: actor.id,
    });
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.projectId && error.keyPattern?.versionNumber) {
      throw ApiError.conflict('Phiên bản hồ sơ này đã được nộp. Vui lòng tải lại dự án.', 'REVISION_ALREADY_SUBMITTED');
    }
    throw error;
  }

  const previousStatus = project.status;
  const previousVersion = project.version;

  // Sinh biÃªn nháº­n sá»‘ (Digital Receipt)
  const receipt = digitalReceiptService.createDigitalReceipt({
    projectCode: project.code,
    version: project.version,
  });

  if (!advancedRound) project.status = PROJECT_STATUS.SUBMITTED;
  project.version += 1;
  project.lastSubmittedAt = revision.submittedAt;
  project.digitalReceiptHash = receipt.hash;
  project.digitalReceiptTimestamp = receipt.timestamp;
  await project.save();

  // Láº¥y email Owner Ä‘á»ƒ gá»­i biÃªn nháº­n sá»‘
  const ownerUser = project.ownerId ? await User.findById(project.ownerId).select('email').lean() : null;
  const ownerEmail = ownerUser?.email ?? '';

  // Láº¥y danh sÃ¡ch email thÃ nh viÃªn dá»± Ã¡n Ä‘á»ƒ gá»­i biÃªn nháº­n
  const memberships = await ProjectMember.find({
    projectId: project._id,
    status: PROJECT_MEMBER_STATUS.ACCEPTED,
  }).select('userId').lean();

  const memberEmails = [];
  for (const m of memberships) {
    const user = await User.findById(m.userId).select('email').lean();
    if (user?.email) memberEmails.push(user.email);
  }

  // Gá»­i email biÃªn nháº­n sá»‘ qua BullMQ (fallback inline khi khÃ´ng cÃ³ Redis).
  // TÃ¡c vá»¥ ná»n: khÃ´ng cháº·n request ná»™p bÃ i, khÃ´ng lÃ m ngháº½n MongoDB.
  try {
    await queueService.enqueueDigitalReceiptEmail({
      to: ownerEmail,
      payload: {
        projectCode: project.code,
        projectTitle: project.title,
        version: receipt.version ? receipt.version : project.version - 1,
        receiptHash: receipt.hash,
        receiptTimestamp: receipt.timestamp,
        submittedAt: revision.submittedAt,
        memberEmails,
      },
userId: ownerUser?._id,
    });
  } catch (emailError) {
    console.error('[DigitalReceipt] Gá»­i email biÃªn nháº­n tháº¥t báº¡i:', emailError.message);
  }

  // ThÃ´ng bÃ¡o in-app cho toÃ n bá»™ Admin: cÃ³ Ä‘á» tÃ i má»›i Ä‘Æ°á»£c ná»™p.
  await notificationService.notifyProjectSubmitted({ project, revision });

  await logAuditAction({
    actor,
    action: AUDIT_ACTIONS.CHANGE_PROJECT_STATUS,
    targetEntity: AUDIT_TARGETS.PROJECT,
    targetId: project._id,
    oldValues: { status: previousStatus, version: previousVersion },
    newValues: {
      status: project.status,
      version: project.version,
      revisionId: revision._id,
      digitalReceiptHash: receipt.hash,
      digitalReceiptTimestamp: receipt.timestamp,
    },
    req,
  });

  return { project, revision, digitalReceipt: receipt };
};

/** Lá»‹ch sá»­ cÃ¡c phiÃªn báº£n Ä‘Ã£ ná»™p cá»§a dá»± Ã¡n (má»›i nháº¥t trÆ°á»›c) */
const getProjectRevisions = async ({ projectId, user }) => {
  const project = await getProjectById(projectId);
  const access = await assertProjectReadAccess(project, user);
  if (access.scope === 'basic') throw ApiError.forbidden('Chỉ thành viên chính thức mới được xem hồ sơ đã nộp.');
  const revisions = await ProjectRevision.find({ projectId: project._id }).select('-__v').sort({ versionNumber: -1 }).lean();
  const visibleProject = project.toObject ? project.toObject() : { ...project };
  if (access.role !== 'Admin') {
    delete visibleProject.finalScore;
    delete visibleProject.publishedScoreRoundId;
  }
  return { project: visibleProject, revisions };
};

/** Láº¥y danh sÃ¡ch dá»± Ã¡n cá»§a user (phÃ¢n trang, lá»c status) */
const isCompletedMilestone = (status) => ['Completed', MILESTONE_STATUS.DONE, MILESTONE_STATUS.COMPLETED].includes(status);

/** LÃ m giÃ u dá»¯ liá»‡u dá»± Ã¡n báº±ng vai trÃ², tiáº¿n Ä‘á»™ vÃ  tráº¡ng thÃ¡i yÃªu cáº§u phÃ­a server. */
const enrichProjectsForUser = async ({ projects = [], userId }) => {
  if (!projects.length) return [];

  const projectIds = projects.map((project) => project._id ?? project.id);
  const competitionIds = [...new Set(projects.map((p) => p.competitionId).filter(Boolean))];
  const now = new Date();

  const [
    memberships,
    actualMilestones,
    pendingCancellations,
    pendingLeaveRequests,
    catalog,
    activeAssignments,
    memberRows,
    openRounds,
  ] = await Promise.all([
    ProjectMember.find({ projectId: { $in: projectIds }, userId, status: PROJECT_MEMBER_STATUS.ACCEPTED })
      .select('projectId role')
      .lean(),
    ProjectMilestone.find({ projectId: { $in: projectIds } }).select('projectId status').lean(),
    ProjectCancellationRequest.find({
      projectId: { $in: projectIds },
      status: PROJECT_CANCELLATION_STATUS.PENDING,
    }).sort({ createdAt: -1 }).lean(),
    ProjectMemberChangeRequest.find({
      projectId: { $in: projectIds },
      requesterId: userId,
      targetUserId: userId,
      type: MEMBER_CHANGE_REQUEST_TYPE.REMOVE,
      status: MEMBER_CHANGE_REQUEST_STATUS.PENDING,
    }).sort({ createdAt: -1 }).lean(),
    loadCategoryCatalog(),
    MentorAssignment.find({ projectId: { $in: projectIds }, status: ASSIGNMENT_STATUS.ASSIGNED })
      .populate('mentorId', 'fullName email faculty')
      .lean(),
    ProjectMember.find({ projectId: { $in: projectIds }, status: PROJECT_MEMBER_STATUS.ACCEPTED })
      .select('projectId')
      .lean(),
    competitionIds.length
      ? EvaluationRound.find({
        competitionId: { $in: competitionIds },
        status: 'OPEN',
        isActive: true,
        $or: [{ submissionCloseAt: { $gt: now } }, { submissionCloseAt: null }],
      }).sort({ roundNumber: 1, submissionCloseAt: 1 }).lean()
      : [],
  ]);

  const membershipByProject = new Map(memberships.map((membership) => [String(membership.projectId), membership]));
  const actualMilestonesByProject = new Map();
  for (const milestone of actualMilestones) {
    const key = String(milestone.projectId);
    if (!actualMilestonesByProject.has(key)) actualMilestonesByProject.set(key, []);
    actualMilestonesByProject.get(key).push(milestone);
  }
  const cancellationByProject = new Map();
  for (const request of pendingCancellations) {
    const key = String(request.projectId);
    if (!cancellationByProject.has(key)) cancellationByProject.set(key, request);
  }
  const leaveRequestByProject = new Map();
  for (const request of pendingLeaveRequests) {
    const key = String(request.projectId);
    if (!leaveRequestByProject.has(key)) leaveRequestByProject.set(key, request);
  }

  const mentorByProject = new Map();
  for (const assignment of activeAssignments) {
    const key = String(assignment.projectId);
    if (!mentorByProject.has(key) && assignment.mentorId && typeof assignment.mentorId === 'object') {
      mentorByProject.set(key, {
        fullName: assignment.mentorId.fullName || '',
        email: assignment.mentorId.email || '',
        faculty: assignment.mentorId.faculty || '',
      });
    }
  }

  const memberCountByProject = new Map();
  for (const row of memberRows) {
    const key = String(row.projectId);
    memberCountByProject.set(key, (memberCountByProject.get(key) || 0) + 1);
  }

  const openRoundByCompetition = new Map();
  for (const round of openRounds) {
    const key = String(round.competitionId);
    if (!openRoundByCompetition.has(key)) openRoundByCompetition.set(key, round);
  }

  return projects.map((project) => {
    const key = String(project._id ?? project.id);
    const membership = membershipByProject.get(key);
    const actual = actualMilestonesByProject.get(key) ?? [];
    const milestones = actual.length
      ? actual
      : (project.milestones ?? []).map((milestone) => ({ status: milestone.status }));
    const completed = milestones.filter((milestone) => isCompletedMilestone(milestone.status)).length;
    const total = milestones.length;
    const cancellationRequest = cancellationByProject.get(key) ?? null;
    const leaveRequest = leaveRequestByProject.get(key) ?? null;
    const competitionId = project.competitionId ? String(project.competitionId) : '';
    const openRound = openRoundByCompetition.get(competitionId);

    return {
      ...project,
      categoryName: resolveCategoryName(project, catalog),
      mentor: mentorByProject.get(key) || null,
      memberCount: memberCountByProject.get(key) || 0,
      openRound: openRound
        ? { name: openRound.roundName || 'Vòng thi đang mở', closesAt: openRound.submissionCloseAt || null, isOpen: true }
        : { name: 'Vòng thi đang mở', closesAt: null, isOpen: false },
      userRole: membership?.role ?? (String(project.ownerId) === String(userId) ? PROJECT_MEMBER_ROLES.OWNER : PROJECT_MEMBER_ROLES.MEMBER),
      progress: {
        percent: total ? Math.round((completed / total) * 100) : 0,
        completed,
        total,
      },
      cancellationRequest: {
        hasPending: Boolean(cancellationRequest),
        requestInfo: cancellationRequest,
      },
      hasPendingLeaveRequest: Boolean(leaveRequest),
      leaveRequestInfo: leaveRequest ? { reason: leaveRequest.reason, createdAt: leaveRequest.createdAt } : null,
    };
  });
};

/** Lấy tên lĩnh vực tiếng Việt từ Catalog (map theo category/field của dự án). */
const loadCategoryCatalog = async () => {
  const items = await CatalogItem.find({ type: 'PROJECT_CATEGORY', isActive: true }).select('code name').lean();
  const byName = new Map();
  const byCode = new Map();
  for (const item of items) {
    if (item.name) byName.set(String(item.name).trim().toLowerCase(), item.name);
    if (item.code) byCode.set(String(item.code).trim().toUpperCase(), item.name);
  }
  return { byName, byCode };
};

/** Từ điển dự phòng mã lĩnh vực -> tên tiếng Việt khi Catalog chưa có mã đó. */
const CATEGORY_VN_FALLBACK = {
  ENV_TOUR: 'Môi trường & Du lịch',
  IT_AI: 'CNTT & Trí tuệ nhân tạo',
  EDU: 'Giáo dục & Đào tạo',
  AGRI: 'Nông nghiệp thông minh',
  ECOM: 'Thương mại điện tử',
  FIN: 'Tài chính - Kế toán',
};

const resolveCategoryName = (project, catalog) => {
  const value = String(project.category || project.field || '').trim();
  if (!value) return '';
  const byNameHit = catalog.byName.get(value.toLowerCase());
  if (byNameHit) return byNameHit;
  const byCodeHit = catalog.byCode.get(value.toUpperCase());
  if (byCodeHit) return byCodeHit;
  const fallbackHit = CATEGORY_VN_FALLBACK[value.toUpperCase()];
  if (fallbackHit) return fallbackHit;
  return value;
};

/** Láº¥y danh sÃ¡ch dá»± Ã¡n cá»§a user (phÃ¢n trang, lá»c status vÃ  quota gá»‘c). */
const getProjects = async ({ userId, page = 1, limit = 10, status, keyword, year }) => {
  const userMemberships = await ProjectMember.find({ userId, status: PROJECT_MEMBER_STATUS.ACCEPTED })
    .select('projectId role')
    .lean();
  const projectIds = userMemberships.map((m) => m.projectId);
  const quotaQuery = projectIds.length
    ? Project.countDocuments({
        _id: { $in: projectIds },
        parentId: null,
        status: { $nin: FINISHED_PROJECT_STATUSES },
      })
    : Promise.resolve(0);
  const activeProjectCount = await quotaQuery;
  const quota = {
    activeProjectCount,
     maxActiveProjects: 2,
     remaining: Math.max(0, 2 - activeProjectCount),
  };

  if (!projectIds.length) {
    return { projects: [], pagination: { page, limit, total: 0, totalPages: 0 }, quota };
  }

  const filter = { _id: { $in: projectIds } };
  if (status === 'ACTIVE') filter.status = { $nin: FINISHED_PROJECT_STATUSES };
  else if (status) filter.status = status;

  if (keyword) {
    const safeKeyword = escapeRegex(String(keyword).trim());
    filter.$or = [
      { title: { $regex: safeKeyword, $options: 'i' } },
      { name: { $regex: safeKeyword, $options: 'i' } },
      { code: { $regex: safeKeyword, $options: 'i' } },
    ];
  }
  if (year) {
    const yearNum = Number(year);
    if (Number.isFinite(yearNum)) {
      filter.createdAt = { $gte: new Date(yearNum, 0, 1), $lt: new Date(yearNum + 1, 0, 1) };
    }
  }

  const skip = (page - 1) * limit;
  const [rawProjects, total] = await Promise.all([
    Project.find(filter).select('-finalScore -publishedScoreRoundId').sort({ updatedAt: -1 }).skip(skip).limit(limit).lean(),
    Project.countDocuments(filter),
  ]);
  const projects = await enrichProjectsForUser({ projects: rawProjects, userId });

  return {
    projects,
    quota,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

/** Lấy chi tiết dự án. Quyền đọc chuẩn: Admin, Giám khảo được phân công, Mentor phụ trách,
 *  Chủ đề tài / thành viên đã chấp nhận (full); sinh viên được mời đang chờ (basic - chỉ thông tin cơ bản). */
const getProject = async ({ projectId, user }) => {
  const project = (await getProjectById(projectId)).toObject();
  const access = await assertProjectReadAccess(project, user);

  // Sinh viên được mời (pending): chỉ trả thông tin cơ bản để nhận lời mời, không lộ dữ liệu nhạy cảm.
  if (access.scope === 'basic') {
    return {
      project: {
        _id: project._id,
        id: project._id,
        code: project.code,
        title: project.title ?? project.name ?? '',
        name: project.name ?? project.title ?? '',
        status: project.status,
        field: project.field ?? project.category ?? '',
      },
      membership: { role: access.role, scope: access.scope },
    };
  }

  // Đồng bộ danh sách thành viên từ bảng ProjectMember (nguồn dữ liệu chính thức FR04)
  // vào trường members của object project trả về, đảm bảo API không bao giờ trả mảng rỗng khi DB có dữ liệu.
  const projectMembers = await ProjectMember.find({ projectId: project._id, status: PROJECT_MEMBER_STATUS.ACCEPTED })
    .populate('userId', 'fullName email studentId phoneNumber')
    .lean();
  if (projectMembers.length) {
    project.members = projectMembers.map((pm) => ({
      _id: pm._id,
      userId: pm.userId,
      fullName: pm.userId ? pm.userId.fullName : '',
      email: pm.userId ? pm.userId.email : (pm.email || ''),
      studentId: pm.userId ? pm.userId.studentId : '',
      studentCode: pm.userId ? pm.userId.studentId : '',
      phone: pm.userId ? (pm.userId.phoneNumber || '') : '',
      role: pm.role,
      status: pm.status,
    }));
  } else if (Array.isArray(project.members)) {
    // Giữ nguyên mảng members sẵn trong document Project khi ProjectMember trống
    project.members = project.members.map((m) => ({
      _id: m._id || m.userId,
      userId: m.userId || m._id,
      fullName: m.fullName || (m.userId && m.userId.fullName) || '',
      email: m.email || (m.userId && m.userId.email) || '',
      studentId: m.studentId || (m.userId && m.userId.studentId) || m.studentCode || '',
      studentCode: m.studentCode || m.studentId || (m.userId && m.userId.studentId) || '',
      phone: m.phone || (m.userId && m.userId.phoneNumber) || '',
      role: m.role || '',
      status: m.status || '',
    }));
  }

  // Enrich Nhóm trưởng từ collection users hoặc student_whitelists dựa trên leaderEmail
  if (project.leaderEmail) {
    let leaderDoc = await User.findOne({ email: project.leaderEmail }).select('fullName email studentId phoneNumber role').lean();
    if (!leaderDoc) {
      leaderDoc = await StudentWhitelist.findOne({ email: project.leaderEmail }).select('fullName email studentId phone advisorEmail').lean();
    }
    if (leaderDoc) {
      project.leader = {
        _id: leaderDoc._id,
        fullName: leaderDoc.fullName || '',
        email: leaderDoc.email || '',
        studentId: leaderDoc.studentId || '',
        studentCode: leaderDoc.studentId || '',
        phone: leaderDoc.phoneNumber || leaderDoc.phone || '',
        role: leaderDoc.role || 'Thành viên',
      };
    }
  }

  // Fetch evaluation rounds of the competition
  let evaluationRounds = [];
  let evaluationsByRound = {};
  let projectMilestones = [];

  if (project.competitionId) {
    evaluationRounds = await EvaluationRound.find({ competitionId: project.competitionId, isActive: true })
      .sort({ roundNumber: 1 })
      .lean();

    const projectEvaluations = await HumanEvaluation.find({ projectId: project._id, status: 'SUBMITTED' })
      .select('evaluationRoundId totalScore evaluatorId submittedAt')
      .lean();

    evaluationsByRound = projectEvaluations.reduce((acc, eval) => {
      const roundId = String(eval.evaluationRoundId);
      if (!acc[roundId]) acc[roundId] = [];
      acc[roundId].push({
        evaluatorId: eval.evaluatorId,
        totalScore: eval.totalScore,
        submittedAt: eval.submittedAt,
      });
      return acc;
    }, {});
  }

  projectMilestones = await ProjectMilestone.find({ projectId: project._id })
    .sort({ startDate: 1 })
    .lean();

  const [enrichedProject] = await enrichProjectsForUser({ projects: [project], userId: user?.id ?? user?._id });

  // Merge evaluation data into enrichedProject
  enrichedProject.evaluationRounds = evaluationRounds.map((round) => {
    const evals = access.role === 'Admin' || round.isPublished ? (evaluationsByRound[String(round._id)] || []) : [];
    const avgScore = evals.length ? Math.round((evals.reduce((sum, e) => sum + Number(e.totalScore || 0), 0) / evals.length) * 100) / 100 : null;
    return {
      _id: round._id,
      roundNumber: round.roundNumber,
      roundName: round.roundName,
      stageType: round.stageType,
      status: round.status,
      submissionOpenAt: round.submissionOpenAt,
      submissionCloseAt: round.submissionCloseAt,
      scoringOpenAt: round.scoringOpenAt,
      scoringCloseAt: round.scoringCloseAt,
      evaluations: access.role === 'Admin' ? evals : [],
      averageScore: avgScore,
      evaluatorCount: evals.length,
    };
  });

  if (access.role !== 'Admin') {
    delete enrichedProject.finalScore;
    delete enrichedProject.publishedScoreRoundId;
  }

  enrichedProject.projectMilestones = projectMilestones.map((m) => ({
    _id: m._id,
    title: m.title,
    description: m.description,
    startDate: m.startDate,
    dueDate: m.dueDate,
    status: m.status,
    evidence: m.evidence,
  }));

  if (access.role === PROJECT_MEMBER_ROLES.OWNER) {
    const currentRound = evaluationRounds.find((round) => round.roundNumber === project.currentRound);
    enrichedProject.canSubmitAdvancedRound = await canSubmitAdvancedRound(project, currentRound);
  }
  enrichedProject.submittedAt = enrichedProject.lastSubmittedAt ?? enrichedProject.submittedAt ?? null;
  if (!enrichedProject.submittedAt && (project.status !== PROJECT_STATUS.DRAFT || Number(project.version) > 1)) {
    const revision = await ProjectRevision.findOne({ projectId: project._id, submittedAt: { $ne: null } })
      .sort({ submittedAt: -1 }).select('submittedAt').lean();
    enrichedProject.submittedAt = revision?.submittedAt ?? null;
  }

  // Ensure leaderInfo has phone
  if (enrichedProject.leaderInfo && !enrichedProject.leaderInfo.phone) {
    enrichedProject.leaderInfo.phone = project.leader?.phone || '';
  }

  if (access.role === 'Admin' || access.role === 'Mentor' ||
      [PROJECT_MEMBER_ROLES.OWNER, PROJECT_MEMBER_ROLES.MEMBER].includes(access.role)) {
    const assignment = await MentorAssignment.findOne({ projectId: project._id, status: ASSIGNMENT_STATUS.ASSIGNED })
      .select('mentorId').populate('mentorId', 'fullName profile.fullName email phoneNumber faculty')
      .lean();
    const mentor = assignment?.mentorId;
    if (mentor) {
      enrichedProject.assignedAdvisor = {
        hasAdvisor: true, fullName: mentor.fullName || mentor.profile?.fullName || '',
        email: mentor.email || '', phone: mentor.phoneNumber || '', department: mentor.faculty || '',
      };
    }
  }

  return {
    project: enrichedProject,
    membership: {
      role: access.role,
      scope: access.scope,
      isOwner: access.isOwner,
      hasPendingLeaveRequest: enrichedProject?.hasPendingLeaveRequest ?? false,
      leaveRequestInfo: enrichedProject?.leaveRequestInfo ?? null,
    },
    cancellationRequest: enrichedProject?.cancellationRequest ?? { hasPending: false, requestInfo: null },
  };
};


/** Tổng hợp chấm điểm dự án để thành viên (sinh viên) xem: điểm tổng kết, trung bình phiếu, nhận xét hội đồng. */
const getProjectEvaluationSummary = async ({ projectId, user }) => {
  const project = await getProjectById(projectId);
  const access = await assertProjectReadAccess(project, user);
  if (access.scope === 'basic') throw ApiError.forbidden('Chỉ thành viên chính thức mới được xem kết quả.');
  const round = project.competitionId
    ? await EvaluationRound.findOne({ competitionId: project.competitionId, isPublished: true })
      .sort({ publishedAt: -1, roundNumber: -1, _id: -1 }).select('_id isPublished appealOpenAt appealCloseAt').lean()
    : null;
  const submitted = round ? await HumanEvaluation.find({
    projectId: project._id, evaluationRoundId: round._id, status: 'SUBMITTED',
  }).select('totalScore generalFeedback').lean() : [];
  const averageScore = submitted.length
    ? Math.round((submitted.reduce((sum, e) => sum + Number(e.totalScore || 0), 0) / submitted.length) * 100) / 100
    : null;
  const generalFeedback = submitted.map((e) => e.generalFeedback || '').filter(Boolean).join('; ');

  return {
    projectId: project._id,
    code: project.code,
    title: project.title ?? project.name ?? '',
    status: project.status,
    roundId: round?._id ?? null,
    finalScore: averageScore,
    averageScore,
    evaluationsCount: submitted.length,
    generalFeedback,
    published: submitted.length > 0,
    canAppeal: access.role === PROJECT_MEMBER_ROLES.OWNER && submitted.length > 0 && EvaluationRound.isAppealWindowOpen(round),
    appealOpenAt: round?.appealOpenAt ?? null,
    appealCloseAt: round?.appealCloseAt ?? null,
  };
};

async function setProjectAward(projectId, payload, actor, req) {
  const project = await Project.findById(projectId);
  if (!project) throw ApiError.notFound('KhÃ´ng tÃ¬m tháº¥y dá»± Ã¡n', 'PROJECT_NOT_FOUND');
  const oldAward = project.award && typeof project.award.toObject === 'function' ? project.award.toObject() : (project.award || null);
  project.award = {
    rank: payload.rank || '',
    prizeName: payload.prizeName || '',
    cashAmount: payload.cashAmount ?? null,
    certificateCode: payload.certificateCode || '',
    awardedAt: payload.awardedAt ? new Date(payload.awardedAt) : new Date(),
    decisionNumber: payload.decisionNumber || '',
  };
  await project.save();
  await auditService.createAuditLog({
    userId: actor?.id || actor?._id,
    action: AUDIT_ACTIONS.CHANGE_PROJECT_STATUS || 'UPDATE_PROJECT_AWARD',
    targetEntity: AUDIT_ENTITIES.PROJECTS || 'Projects',
    targetId: project._id,
    oldValues: { award: oldAward },
    newValues: { award: project.award },
    req,
  }).catch(() => {});
  try {
    const memberIds = await ProjectMember.distinct('userId', { projectId: project._id, status: PROJECT_MEMBER_STATUS.ACCEPTED });
    const recipients = [project.ownerId, ...memberIds].filter(Boolean);
    await notificationService.createForRecipients({
      eventName: 'project-awarded',
      eventId: String(project._id) + ':' + Date.now(),
      recipients,
      title: 'Dá»± Ã¡n Ä‘Æ°á»£c gÃ¡n giáº£i thÆ°á»Ÿng',
      message: 'Dá»± Ã¡n ' + (project.code || project.title || project.name || '') + ' Ä‘Ã£ Ä‘Æ°á»£c cáº­p nháº­t giáº£i thÆ°á»Ÿng.',
      type: 'success',
      actionUrl: '/student/projects/' + String(project._id),
      metadata: { projectId: String(project._id) },
    });
  } catch {
    // non-blocking notification
  }
  return project;
}

module.exports = {
  createProject,
  updateProject,
  submitProject,
  canSubmitAdvancedRound,
  getProjectRevisions,
  getProjects,
  getProject,
  enrichProjectsForUser,
  // Guard dÃ¹ng chung Ä‘Æ°á»£c Ä‘á»‹nh nghÄ©a á»Ÿ projectMemberService (trÃ¡nh circular dependency)
  assertProjectEditable: projectMemberService.assertProjectEditable,
  assertNoActiveProject: projectMemberService.assertNoActiveProject,
  sanitizeProjectDataForAI,

  // --- FR05-FR08: Ä‘iá»u kiá»‡n phÃ¢n cÃ´ng mentor, cáº­p nháº­t tráº¡ng thÃ¡i, kiá»ƒm tra quyá»n ---
  getUnassignedProjects,
  getProjectById,
  updateProjectStatus,
  verifyProjectOwner,
  verifyMentorOfProject,
  verifyProjectAccess,
  assertProjectReadAccess,
  assertProjectWriteAccess,
  // DÃ¹ng láº¡i cho luá»“ng thi vÆ°á»£t cáº¥p (táº¡o dá»± Ã¡n con cÃ³ mÃ£ tá»± sinh)
  createProjectWithGeneratedCode: createWithGeneratedCode,
  setProjectAward,
  getProjectEvaluationSummary,
  updateProjectRound: async function (projectId, { currentRound, submissionRounds, note } = {}, { adminId, req } = {}) {
    const project = await Project.findById(projectId);
    if (!project) {
      throw ApiError.notFound('Không tìm thấy dự án', 'PROJECT_NOT_FOUND');
    }

    const oldValues = {
      currentRound: project.currentRound,
      submissionRounds: project.submissionRounds.toObject(),
    };

    if (currentRound !== undefined || submissionRounds?.length) {
      if (!project.competitionId || [PROJECT_STATUS.DRAFT, PROJECT_STATUS.REJECTED, PROJECT_STATUS.COMPLETED].includes(project.status)) {
        throw ApiError.conflict('Trạng thái dự án không cho phép thay đổi vòng thi.', 'PROJECT_ROUND_NOT_ALLOWED');
      }
      const rounds = await EvaluationRound.find({ competitionId: project.competitionId }).select('_id roundNumber').lean();
      if (currentRound !== undefined) {
        if (rounds.filter((round) => round.roundNumber === currentRound).length !== 1) {
          throw ApiError.badRequest('Vòng đích không thuộc cuộc thi của dự án.', 'INVALID_PROJECT_ROUND');
        }
        project.currentRound = currentRound;
      }
      const seen = new Set();
      for (const entry of submissionRounds ?? []) {
        const matches = rounds.filter((round) => (entry.roundId || entry.roundNumber) &&
          (!entry.roundId || String(round._id) === entry.roundId.toLowerCase()) &&
          (!entry.roundNumber || round.roundNumber === entry.roundNumber));
        if (matches.length !== 1 || seen.has(String(matches[0]._id))) {
          throw ApiError.badRequest('Thông tin vòng nộp không hợp lệ hoặc bị trùng.', 'INVALID_SUBMISSION_ROUND');
        }
        const round = matches[0];
        seen.add(String(round._id));
        const previous = project.submissionRounds.find((item) => item.roundId
          ? String(item.roundId) === String(round._id)
          : item.roundNumber === round.roundNumber);
        const changes = {
          roundId: String(round._id), roundNumber: round.roundNumber,
        };
        for (const field of ['title', 'status', 'feedback']) {
          if (entry[field] !== undefined) changes[field] = entry[field];
        }
        if (previous) previous.set(changes);
        else project.submissionRounds.push(changes);
      }
    }

    await project.save();

    await auditService.createAuditLog({
      userId: adminId,
      action: AUDIT_ACTIONS.UPDATE_PROJECT,
      targetEntity: AUDIT_ENTITIES.PROJECTS,
      targetId: project._id,
      oldValues,
      newValues: {
        currentRound: project.currentRound,
        submissionRounds: project.submissionRounds,
        note: note || '',
      },
      req,
    });

    return project;
  },
};

