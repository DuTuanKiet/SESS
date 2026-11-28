const milestoneService = require('../services/milestoneService');
const { logAuditAction } = require('../utils/audit');
const { AUDIT_ACTIONS, AUDIT_ENTITIES } = require('../utils/constants');
const { notifyMilestoneCreated } = require('../services/notificationService');
const Project = require('../models/Project');

//Tạo milestone cho dự án. Chỉ Mentor được phép.
// @route POST /api/v1/projects/:projectId/milestones
async function handleCreateMilestone(req, res, next) {
  try {
    const { projectId } = req.params;
    const mentorId = req.user.id;
    const { title, description, startDate, dueDate } = req.body;
    const deadline = dueDate || req.body.deadline;
    const deadlineDate = new Date(deadline);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    deadlineDate.setHours(0, 0, 0, 0);
    if (!deadline || deadlineDate < today) {
      return res.status(400).json({ success: false, message: "Hạn chót cột mốc không được nhỏ hơn ngày hôm nay!" });
    }
    const data = await milestoneService.createMilestone({ projectId, mentorId, title, description, startDate, dueDate: deadline });

    // Thông báo thật cho Trưởng nhóm và thành viên dự án sau khi tạo mốc thành công (không chặn luồng chính)
    (async () => {
      try {
        const project = await Project.findById(projectId).lean();
        await notifyMilestoneCreated({ project, milestone: data, actor: req.user });
      } catch (e) {
        console.error('[Notification] Gửi MILESTONE_CREATED thất bại:', e.message);
      }
    })();

    // Ghi nhật ký tạo milestone (Giảng viên cố vấn), không chặn luồng chính nếu lỗi
    (async () => {
      try {
        await logAuditAction({
          actor: req.user,
          action: AUDIT_ACTIONS.CREATE_MILESTONE,
          targetEntity: AUDIT_ENTITIES.PROJECT_MILESTONES,
          targetId: data?._id ?? null,
          actorRole: req.user.role || req.user.systemRole,
          req,
          ipAddress: req.ip || req.headers['x-forwarded-for'],
          reason: `Tạo mốc tiến độ "${title || ''}" cho dự án ${projectId}`,
          severity: 'INFO',
        });
      } catch (e) {
        console.error('[Audit] Ghi log CREATE_MILESTONE thất bại:', e.message);
      }
    })();

    return res.status(201).json({ success: true, code: 'MILESTONE_CREATED', message: 'Tạo milestone thành công.', data });
  } catch (error) { next(error); }
}

//Cập nhật milestone. Chỉ Mentor được phép khi milestone ở Pending. Ghi audit log.
// @route PUT /api/v1/projects/:projectId/milestones/:milestoneId
async function handleUpdateMilestone(req, res, next) {
  try {
    const { projectId, milestoneId } = req.params;
    const mentorId = req.user.id;
    const updates = req.body;

    const data = await milestoneService.updateMilestone({
      milestoneId,
      projectId,
      mentorId,
      updates,
    });

    // Ghi nhật ký cập nhật milestone (Giảng viên cố vấn), không chặn luồng chính nếu lỗi
    (async () => {
      try {
        await logAuditAction({
          actor: req.user,
          action: AUDIT_ACTIONS.UPDATE_MILESTONE,
          targetEntity: AUDIT_ENTITIES.PROJECT_MILESTONES,
          targetId: milestoneId,
          actorRole: req.user.role || req.user.systemRole,
          req,
          ipAddress: req.ip || req.headers['x-forwarded-for'],
          reason: `Cập nhật mốc tiến độ ${milestoneId} cho dự án ${projectId}`,
          severity: 'INFO',
        });
      } catch (e) {
        console.error('[Audit] Ghi log UPDATE_MILESTONE thất bại:', e.message);
      }
    })();

    return res.status(200).json({
      success: true,
      code: 'MILESTONE_UPDATED',
      message: 'Cập nhật milestone thành công.',
      data,
    });
  } catch (error) {
    next(error);
  }
}

//Lấy danh sách milestones của dự án. Trạng thái tính toán động theo thời gian thực.
// @route GET /api/v1/projects/:projectId/milestones
async function handleGetMilestones(req, res, next) {
  try {
    const { projectId } = req.params;
    const data = await milestoneService.getMilestonesByProject({ projectId, user: req.user });

    return res.status(200).json({
      success: true,
      code: 'MILESTONES_FETCHED',
      message: 'Lấy danh sách milestones thành công.',
      data,
    });
  } catch (error) {
    next(error);
  }
}

//Lấy chi tiết milestone. Trạng thái tính toán động theo thời gian thực.
// @route GET /api/v1/projects/:projectId/milestones/:milestoneId
async function handleGetMilestoneById(req, res, next) {
  try {
    const { projectId, milestoneId } = req.params;
    const data = await milestoneService.getMilestoneById({ milestoneId, projectId, user: req.user });

    return res.status(200).json({
      success: true,
      code: 'MILESTONE_FETCHED',
      message: 'Lấy chi tiết milestone thành công.',
      data,
    });
  } catch (error) {
    next(error);
  }
}

//Project Owner nộp minh chứng cho milestone.
// @route POST /api/v1/projects/:projectId/milestones/:milestoneId/evidence
async function handleSubmitEvidence(req, res, next) {
  try {
    const { projectId, milestoneId } = req.params;
    const studentId = req.user.id;
    const { url, note } = req.body;

    const data = await milestoneService.submitEvidence({
      milestoneId,
      projectId,
      studentId,
      url,
      note,
    });

    // Ghi nhật ký nộp minh chứng milestone (Sinh viên), không chặn luồng chính nếu lỗi
    (async () => {
      try {
        await logAuditAction({
          actor: req.user,
          action: AUDIT_ACTIONS.SUBMIT_EVIDENCE,
          targetEntity: AUDIT_ENTITIES.PROJECT_MILESTONES,
          targetId: milestoneId,
          actorRole: req.user.role || req.user.systemRole,
          req,
          ipAddress: req.ip || req.headers['x-forwarded-for'],
          reason: `Nộp minh chứng cho mốc ${milestoneId} của dự án ${projectId}`,
          severity: 'INFO',
        });
      } catch (e) {
        console.error('[Audit] Ghi log SUBMIT_EVIDENCE thất bại:', e.message);
      }
    })();

    return res.status(200).json({
      success: true,
      code: 'EVIDENCE_SUBMITTED',
      message: 'Nộp minh chứng thành công.',
      data,
    });
  } catch (error) {
    next(error);
  }
}

//Mentor góp ý cho milestone (Completed/Overdue, trong 5 ngày kể từ ngày kết thúc milestone (dueDate), dự án đang UnderMentorship). Mentor có thể góp ý nhiều lần.
// @route POST /api/v1/projects/:projectId/milestones/:milestoneId/comments
async function handleAddComment(req, res, next) {
  try {
    const { projectId, milestoneId } = req.params;
    const mentorId = req.user.id;
    const { content } = req.body;

    const data = await milestoneService.addMilestoneComment({
      milestoneId,
      projectId,
      mentorId,
      content,
      user: req.user,
    });

    return res.status(201).json({
      success: true,
      code: 'COMMENT_ADDED',
      message: 'Góp ý milestone thành công.',
      data,
    });
  } catch (error) {
    next(error);
  }
}

//Lấy danh sách góp ý của milestone. Yêu cầu đăng nhập.
// @route GET /api/v1/projects/:projectId/milestones/:milestoneId/comments
async function handleGetComments(req, res, next) {
  try {
    const { projectId, milestoneId } = req.params;

    const data = await milestoneService.getMilestoneComments({ milestoneId, projectId, user: req.user });

    return res.status(200).json({
      success: true,
      code: 'COMMENTS_FETCHED',
      message: 'Lấy danh sách góp ý thành công.',
      data,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  handleCreateMilestone,
  handleUpdateMilestone,
  handleGetMilestones,
  handleGetMilestoneById,
  handleSubmitEvidence,
  handleAddComment,
  handleGetComments,
};
