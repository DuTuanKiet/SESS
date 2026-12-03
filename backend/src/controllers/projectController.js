const projectService = require('../services/projectService');
const { logAuditAction } = require('../utils/audit');
const { PROJECT_STATUS, AUDIT_ACTIONS, AUDIT_ENTITIES } = require('../utils/constants');
const ApiError = require('../utils/apiError');
const { z } = require('zod');

const MAX_PAGE_LIMIT = 100;

const updateProjectRoundSchema = z.object({
  currentRound: z.number().int().min(1).optional(),
  submissionRounds: z.array(z.object({
    roundId: z.string().regex(/^[a-f0-9]{24}$/i).optional(),
    roundNumber: z.number().int().min(1).optional(),
    title: z.string().max(200).optional(),
    status: z.string().max(50).optional(),
    opensAt: z.string().datetime({ offset: true }).nullable().optional(),
    closesAt: z.string().datetime({ offset: true }).nullable().optional(),
    submittedAt: z.string().datetime({ offset: true }).nullable().optional(),
    feedback: z.string().max(4000).optional(),
    items: z.object({
      reportFile: z.object({ url: z.string().url().optional(), fileName: z.string().optional(), fileSize: z.number().optional(), mimeType: z.string().optional(), objectKey: z.string().optional(), uploadedBy: z.string().optional(), updatedBy: z.string().optional(), updatedAt: z.string().datetime({ offset: true }).nullable().optional() }).optional(),
      pitchDeck: z.object({ url: z.string().url().optional(), fileName: z.string().optional(), fileSize: z.number().optional(), mimeType: z.string().optional(), objectKey: z.string().optional(), uploadedBy: z.string().optional(), updatedBy: z.string().optional(), updatedAt: z.string().datetime({ offset: true }).nullable().optional() }).optional(),
      poster: z.object({ url: z.string().url().optional(), fileName: z.string().optional(), fileSize: z.number().optional(), mimeType: z.string().optional(), objectKey: z.string().optional(), uploadedBy: z.string().optional(), updatedBy: z.string().optional(), updatedAt: z.string().datetime({ offset: true }).nullable().optional() }).optional(),
      demoVideo: z.object({ url: z.string().url().optional(), fileName: z.string().optional(), fileSize: z.number().optional(), mimeType: z.string().optional(), objectKey: z.string().optional(), uploadedBy: z.string().optional(), updatedBy: z.string().optional(), updatedAt: z.string().datetime({ offset: true }).nullable().optional() }).optional(),
      productImages: z.array(z.object({ url: z.string().url().optional(), fileName: z.string().optional(), fileSize: z.number().optional(), mimeType: z.string().optional(), objectKey: z.string().optional(), uploadedBy: z.string().optional(), updatedBy: z.string().optional(), updatedAt: z.string().datetime({ offset: true }).nullable().optional() })).optional(),
      sourceCode: z.object({ url: z.string().url().optional(), fileName: z.string().optional(), fileSize: z.number().optional(), mimeType: z.string().optional(), objectKey: z.string().optional(), uploadedBy: z.string().optional(), updatedBy: z.string().optional(), updatedAt: z.string().datetime({ offset: true }).nullable().optional() }).optional(),
      businessModel: z.object({ url: z.string().url().optional(), fileName: z.string().optional(), fileSize: z.number().optional(), mimeType: z.string().optional(), objectKey: z.string().optional(), uploadedBy: z.string().optional(), updatedBy: z.string().optional(), updatedAt: z.string().datetime({ offset: true }).nullable().optional() }).optional(),
    }).optional(),
    receipt: z.object({ hash: z.string().optional(), submittedAt: z.string().datetime({ offset: true }).nullable().optional(), submittedBy: z.string().optional() }).optional(),
  })).optional(),
  note: z.string().max(1000).optional(),
}).strict();

/** Validate pagination params: page >= 1, limit 1..100 integer.
 *  Applies defaults only when value is undefined (omitted).
 *  Empty string or explicitly provided invalid values are rejected.
 */
const validatePagination = (page, limit, maxLimit = MAX_PAGE_LIMIT) => {
  // Apply defaults only for undefined (omitted), not for empty string or other values
  const pageValue = page === undefined ? 1 : page;
  const limitValue = limit === undefined ? 10 : limit;

  const pageNum = Number(pageValue);
  const limitNum = Number(limitValue);

  if (!Number.isInteger(pageNum) || pageNum < 1) {
    throw ApiError.badRequest('"page" phải là số nguyên lớn hơn hoặc bằng 1', 'INVALID_PAGE');
  }
  if (!Number.isInteger(limitNum) || limitNum < 1 || limitNum > maxLimit) {
    throw ApiError.badRequest(`"limit" phải là số nguyên từ 1 đến ${maxLimit}`, 'INVALID_LIMIT');
  }
  return { page: pageNum, limit: limitNum };
};

/** Validate project status against enum */
const validateProjectStatus = (status) => {
  if (status === undefined || status === null || status === '') return undefined;
  const allowed = Object.values(PROJECT_STATUS);
  if (status === 'ACTIVE') return status;
  if (!allowed.includes(status)) {
    throw ApiError.badRequest(`"status" không hợp lệ. Chỉ chấp nhận: ${allowed.join(', ')}, ACTIVE`, 'INVALID_STATUS');
  }
  return status;
};

/** GET /projects - danh sách dự án của người dùng (có phân trang, lọc theo status) */
const getProjects = async (req, res) => {
  const { page, limit } = validatePagination(req.query.page, req.query.limit);
  const status = validateProjectStatus(req.query.status);

  const { projects, pagination, quota } = await projectService.getProjects({
    userId: req.user.id,
    page,
    limit,
    status,
    keyword: req.query.keyword,
    year: req.query.year,
  });

  res.status(200).json({
    success: true,
    message: 'Lấy danh sách dự án thành công.',
    data: { projects, pagination, quota },
  });
};

/** GET /projects/:id - chi tiết dự án */
const getProject = async (req, res) => {
  const { project, membership, cancellationRequest } = await projectService.getProject({
    projectId: req.params.id,
    user: req.user,
  });

  res.status(200).json({
    success: true,
    message: 'Lấy chi tiết dự án thành công.',
    data: { project, membership, cancellationRequest },
  });
};

/** GET /projects/:id/evaluation-summary - tổng hợp chấm điểm cho thành viên đề án */
const getProjectEvaluationSummary = async (req, res, next) => {
  try {
    const data = await projectService.getProjectEvaluationSummary({
      projectId: req.params.id,
      user: req.user,
    });
    return res.status(200).json({
      success: true,
      message: 'Lấy tổng hợp chấm điểm thành công.',
      data,
    });
  } catch (error) {
    next(error);
  }
};

// ===========================================================================
// Nhánh FR05-FR08: duyệt dự án & phân công mentor (Admin)
// ===========================================================================

// Lấy danh sách dự án đủ điều kiện cần mentor nhưng chưa được phân công.
// Chỉ Admin mới có quyền truy cập.
// @route GET /api/v1/projects/unassigned-mentor
async function handleGetUnassignedProjects(req, res, next) {
  try {
    const { page, limit, field, keyword } = req.query;
    const data = await projectService.getUnassignedProjects({ page, limit, field, keyword });

    return res.status(200).json({
      success: true,
      code: 'UNASSIGNED_PROJECTS_FETCHED',
      message: 'Lấy danh sách dự án chưa có mentor thành công.',
      data,
    });
  } catch (error) {
    next(error);
  }
}

// Cập nhật trạng thái dự án.
// Chỉ Admin mới có quyền cập nhật trạng thái dự án.
// Khi trạng thái chuyển thành 'Completed', mentor assignment đang active (nếu có)
// sẽ tự động chuyển thành 'Completed', giải phóng quota cho mentor.
// @route PATCH /api/v1/projects/:projectId/status
async function handleUpdateProjectStatus(req, res, next) {
  try {
    const { projectId } = req.params;
    const { status, note, force, forceReason, needsAdminReview } = req.body || {};
    const adminId = req.user.id;

    const data = await projectService.updateProjectStatus(projectId, status, {
      adminId,
      note,
      force: Boolean(force),
      forceReason,
      needsAdminReview: typeof needsAdminReview === 'boolean' ? needsAdminReview : undefined,
    });

    return res.status(200).json({
      success: true,
      code: 'PROJECT_STATUS_UPDATED',
      message: data.forced
        ? 'Cưỡng chế trạng thái dự án thành công (đã ghi nhận ký kiểm toán).'
        : 'Cập nhật trạng thái dự án thành công.',
      data,
    });
  } catch (error) {
    next(error);
  }
}

// ===========================================================================
// Nhánh FR01-FR04: vòng đời dự án (FR03)
// ===========================================================================

/** POST /projects - tạo dự án mới (người tạo tự động là OWNER, trạng thái DRAFT) */
const createProject = async (req, res) => {
  const { project } = await projectService.createProject({ owner: req.user, payload: req.body, req });

  res.status(201).json({
    success: true,
    message: `Tạo dự án thành công với mã ${project.code} (trạng thái DRAFT).`,
    data: { project },
  });

  // Ghi nhật ký tạo dự án (Sinh viên), không chặn luồng chính nếu lỗi
  (async () => {
    try {
      await logAuditAction({
        actor: req.user,
        action: AUDIT_ACTIONS.CREATE_PROJECT,
        targetEntity: AUDIT_ENTITIES.PROJECTS,
        targetId: project._id,
        actorRole: req.user.role || req.user.systemRole,
        req,
        ipAddress: req.ip || req.headers['x-forwarded-for'],
        reason: `Tạo dự án mới "${project.title || project.name || ''}" (${project.code})`,
        severity: 'INFO',
      });
    } catch (e) {
      console.error('[Audit] Ghi log CREATE_PROJECT thất bại:', e.message);
    }
  })();
};

/** PUT /projects/:id - chỉ sửa được khi DRAFT/NEED_REVISION */
const updateProject = async (req, res) => {
  const { project } = await projectService.updateProject({
    projectId: req.params.id,
    user: req.user,
    payload: req.body,
  });

  res.status(200).json({ success: true, message: 'Cập nhật dự án thành công.', data: { project } });

  // Ghi nhật ký cập nhật dự án (Sinh viên), không chặn luồng chính nếu lỗi
  (async () => {
    try {
      await logAuditAction({
        actor: req.user,
        action: AUDIT_ACTIONS.UPDATE_PROJECT,
        targetEntity: AUDIT_ENTITIES.PROJECTS,
        targetId: project._id,
        actorRole: req.user.role || req.user.systemRole,
        req,
        ipAddress: req.ip || req.headers['x-forwarded-for'],
        reason: `Cập nhật dự án "${project.title || project.name || ''}" (${project.code})`,
        severity: 'INFO',
      });
    } catch (e) {
      console.error('[Audit] Ghi log UPDATE_PROJECT thất bại:', e.message);
    }
  })();
};

/** POST /projects/:id/submit - nộp dự án, tạo snapshot revision và tăng version */
const submitProject = async (req, res) => {
  const { project, revision, digitalReceipt } = await projectService.submitProject({
    projectId: req.params.id,
    actor: req.user,
    req,
  });

  res.status(200).json({
    success: true,
    message: `Nộp dự án thành công (phiên bản v${revision.versionNumber}). Dự án đang chờ phản hồi từ Giảng viên/Mentor.`,
    data: { project, revision, digitalReceipt },
  });

  // Ghi nhật ký nộp dự án (Sinh viên), không chặn luồng chính nếu lỗi
  (async () => {
    try {
      await logAuditAction({
        actor: req.user,
        action: AUDIT_ACTIONS.CHANGE_PROJECT_STATUS,
        targetEntity: AUDIT_ENTITIES.PROJECTS,
        targetId: project._id,
        actorRole: req.user.role || req.user.systemRole,
        req,
        ipAddress: req.ip || req.headers['x-forwarded-for'],
        reason: `Nộp hồ sơ dự án "${project.title || project.name || ''}" (${project.code})`,
        severity: 'INFO',
      });
    } catch (e) {
      console.error('[Audit] Ghi log SUBMIT_PROJECT thất bại:', e.message);
    }
  })();
};

/** GET /projects/:id/revisions - lịch sử phiên bản đã nộp */
const getProjectRevisions = async (req, res) => {
  const { project, revisions } = await projectService.getProjectRevisions({
    projectId: req.params.id,
    user: req.user,
  });

  res.status(200).json({
    success: true,
    message: `Dự án ${project.code} có ${revisions.length} phiên bản đã nộp.`,
    data: { project, revisions },
  });
};

/** PATCH /admin/projects/:id/round - cập nhật vòng thi của dự án (Admin) */
const handleUpdateProjectRound = async (req, res, next) => {
  try {
    const projectId = req.params.id;
    if (!/^[a-f0-9]{24}$/i.test(projectId)) throw ApiError.badRequest('Mã dự án không hợp lệ.', 'INVALID_PROJECT_ID');
    const parsed = updateProjectRoundSchema.safeParse(req.body || {});
    if (!parsed.success) throw ApiError.badRequest('Dữ liệu chuyển vòng không hợp lệ.', 'INVALID_PROJECT_ROUND', parsed.error.issues);
    const { currentRound, submissionRounds, note } = parsed.data;

    const data = await projectService.updateProjectRound(projectId, { currentRound, submissionRounds, note }, {
      adminId: req.user.id,
      req,
    });

    return res.status(200).json({
      success: true,
      code: 'PROJECT_ROUND_UPDATED',
      message: 'Cập nhật vòng thi dự án thành công.',
      data: { project: data },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  // FR05-FR08
  handleGetUnassignedProjects,
  handleUpdateProjectStatus,
  // FR01-FR04
  getProjects,
  getProject,
  getProjectEvaluationSummary,
  createProject,
  updateProject,
  submitProject,
  getProjectRevisions,
  handleUpdateProjectRound,
};
