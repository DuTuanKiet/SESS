const mentorService = require('../services/mentorService');
const User = require('../models/User');
const StudentWhitelist = require('../models/StudentWhitelist');
const { createError } = require('../middlewares/errorHandler');
const { z } = require('zod');

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, { message: 'ID không đúng định dạng ObjectId (24 ký tự hex).' });

const reviewCancellationBodySchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  reviewNote: z.string().trim().optional().default(''),
}).strict();

const updateMentorStatusBodySchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE']),
}).strict();

const createMentorBodySchema = z.object({
  fullName: z.string().trim().min(1).max(255),
  email: z.string().trim().email(),
  staffCode: z.string().trim().max(50).optional(),
  phone: z.string().trim().max(30).optional(),
  faculty: z.string().trim().min(1).max(200),
  position: z.string().trim().max(200).optional(),
  expertise: z.array(z.string().trim()).optional(),
  fields: z.array(z.string().trim()).optional(),
  maxProjects: z.number().int().min(1).optional(),
  bio: z.string().trim().max(4000).optional(),
  availableTimeSlots: z.array(z.string().trim()).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
}).strict();

const updateMentorBodySchema = z.object({
  fullName: z.string().trim().min(1).max(255).optional(),
  email: z.string().trim().email().optional(),
  staffCode: z.string().trim().max(50).optional(),
  phone: z.string().trim().max(30).optional(),
  faculty: z.string().trim().min(1).max(200).optional(),
  position: z.string().trim().max(200).optional(),
  expertise: z.array(z.string().trim()).optional(),
  fields: z.array(z.string().trim()).optional(),
  maxProjects: z.number().int().min(1).optional(),
  bio: z.string().trim().max(4000).optional(),
  availableTimeSlots: z.array(z.string().trim()).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
}).strict();

const createHonorHistoryBodySchema = z.object({
  mentorId: objectIdSchema,
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(1000).optional().default(''),
  date: z.string().datetime({ offset: true }).optional(),
}).strict();

//Lấy danh sách mentor với số dự án đang cố vấn và trạng thái tải.
// @route GET /api/v1/mentors
async function handleGetMentors(req, res, next) {
  try {
    const { page, limit, field, keyword, availability } = req.query;
    const data = await mentorService.getMentors({ page, limit, field, keyword, availability });

    const isAdmin = (req.user.role || req.user.systemRole || '').toUpperCase() === 'ADMIN';
    const mentors = isAdmin
      ? data.mentors
      : data.mentors.map((m) => ({
          ...m,
          email: '',
          phone: '',
        }));

    return res.status(200).json({
      success: true,
      code: 'MENTORS_FETCHED',
      message: 'Lấy danh sách mentor thành công.',
      data: { mentors, pagination: data.pagination },
    });
  } catch (error) {
    next(error);
  }
}

//Lấy chi tiết hồ sơ một mentor
// @route GET /api/v1/mentors/:mentorId
async function handleGetMentorById(req, res, next) {
  try {
    const { mentorId } = req.params;
    const data = await mentorService.getMentorById(mentorId);

    const isAdmin = (req.user.role || req.user.systemRole || '').toUpperCase() === 'ADMIN';
    if (!isAdmin) {
      data.email = '';
      data.phone = '';
    }

    return res.status(200).json({
      success: true,
      code: 'MENTOR_FETCHED',
      message: 'Lấy thông tin mentor thành công.',
      data,
    });
  } catch (error) {
    next(error);
  }
}
//Phân công mentor cho dự án (Assign)
 // @route POST /api/v1/mentor-assignments
async function handleAssignMentor(req, res, next) {
  try {
    const { projectId, mentorId, note } = req.body;
    // Danh tính Admin lấy từ JWT, không tin req.body
    const adminId = req.user.id;

    const data = await mentorService.assignMentorToProject({ projectId, mentorId, adminId, note });

    return res.status(201).json({
      success: true,
      code: 'MENTOR_ASSIGNED_SUCCESSFULLY',
      message: 'Phân công mentor thành công.',
      data,
    });
  } catch (error) {
    next(error);
  }
}

//Phân công lại mentor cho dự án (Reassign)
// @route POST /api/v1/mentor-assignments/reassign
async function handleReassignMentor(req, res, next) {
  try {
    const { projectId, newMentorId, reason } = req.body;
    // Danh tính Admin lấy từ JWT, không tin req.body
    const adminId = req.user.id;

    const data = await mentorService.reassignMentorToProject({ projectId, newMentorId, adminId, reason });

    return res.status(200).json({
      success: true,
      code: 'MENTOR_REASSIGNED_SUCCESSFULLY',
      message: 'Phân công lại mentor thành công.',
      data,
    });
  } catch (error) {
    next(error);
  }
}

//Lấy lịch sử phân công mentor của một dự án
// @route GET /api/v1/mentor-assignments/project/:projectId
async function handleGetProjectAssignmentHistory(req, res, next) {
  try {
    const { projectId } = req.params;
    const data = await mentorService.getAssignmentHistoryByProject(projectId);

    return res.status(200).json({
      success: true,
      code: 'ASSIGNMENT_HISTORY_FETCHED',
      message: 'Lấy lịch sử phân công thành công.',
      data,
    });
  } catch (error) {
    next(error);
  }
}

//Lấy lịch sử Audit Log phân công mentor
// @route GET /api/v1/mentor-assignments/audit-history
async function handleGetAuditHistory(req, res, next) {
  try {
    const { page, limit } = req.query;
    const data = await mentorService.getAuditHistory({ page, limit });

    return res.status(200).json({
      success: true,
      code: 'AUDIT_HISTORY_FETCHED',
      message: 'Lấy lịch sử audit thành công.',
      data,
    });
  } catch (error) {
    next(error);
  }
}

const { ASSIGNMENT_STATUS } = require('../utils/constants');
const MentorAssignment = require('../models/MentorAssignment');
const ProjectMember = require('../models/ProjectMember');
const Notification = require('../models/Notification');
const HonorHistory = require('../models/HonorHistory');
const AssignmentCancellationRequest = require('../models/AssignmentCancellationRequest');
const Project = require('../models/Project');

async function handleGetMyMentorProfile(req, res, next) {
  try {
    const User = require('../models/User');
    const Mentor = require('../models/Mentor');
    const user = await User.findById(req.user._id).select('-password -passwordHash').lean();
    let mentor = await Mentor.findOne({ userId: req.user._id }).lean();
    if (!mentor) {
      mentor = await Mentor.create({ userId: req.user._id, email: user.email, fullName: user.fullName });
      mentor = mentor.toObject();
    }
    const safeUser = { ...user };
    delete safeUser.password;
    delete safeUser.passwordHash;
    delete safeUser.refreshToken;
    delete safeUser.refreshTokens;
    delete safeUser.__v;
    const data = {
      ...safeUser,
      ...mentor,
      staffCode: mentor.staffCode || '',
      faculty: mentor.faculty || user.department || '',
      phone: mentor.phone || user.phoneNumber || '',
      email: user.email,
      fullName: user.fullName,
    };
    res.status(200).json({ success: true, data });
  } catch (e) { next(e); }
}
async function handleUpdateMyMentorProfile(req, res, next) {
  try {
    const Mentor = require('../models/Mentor');
    const ALLOWED_FIELDS = ['expertise', 'fields', 'bio', 'maxProjects', 'availableTimeSlots'];
    const data = {};
    for (const field of ALLOWED_FIELDS) {
      if (req.body[field] !== undefined) data[field] = req.body[field];
    }
    if (!Object.keys(data).length) {
      throw createError('Không có trường nào được phép cập nhật.', 400, 'NOTHING_TO_UPDATE');
    }
    const mentor = await Mentor.findOneAndUpdate({ userId: req.user._id }, { $set: data }, { new: true });
    res.status(200).json({ success: true, data: mentor });
  } catch (e) { next(e); }
}
async function handleGetMyAssignedProjects(req, res, next) {
  try {
    const assignments = await MentorAssignment.find({ mentorId: req.user._id, status: ASSIGNMENT_STATUS.ASSIGNED }).lean();
    const projectIds = assignments.map((a) => a.projectId);
    const projects = await Project.find({ _id: { $in: projectIds } }).lean();
    const enriched = await Promise.all(projects.map(async (p) => {
      const pmMembers = await ProjectMember.find({ projectId: p._id, status: 'ACCEPTED' }).populate('userId', 'fullName email studentId phoneNumber').lean();
      const members = pmMembers.map((pm) => ({
        _id: pm._id,
        userId: pm.userId,
        fullName: pm.userId?.fullName || pm.fullName || '',
        email: pm.userId?.email || pm.email || '',
        studentId: pm.userId?.studentId || pm.studentId || '',
        studentCode: pm.userId?.studentId || pm.studentId || '',
        role: pm.role,
        status: pm.status,
      }));

      const leaderEmail = p.leaderInfo?.email || p.leaderEmail;
      let leader = null;
      if (leaderEmail) {
        let l = await User.findOne({ email: leaderEmail }).select('fullName email studentId phoneNumber role').lean();
        if (!l) {
          l = await StudentWhitelist.findOne({ email: leaderEmail }).select('fullName email studentId phone advisorEmail').lean();
        }
        if (l) {
          leader = { _id: l._id, fullName: l.fullName || '', email: l.email || '', studentId: l.studentId || '', studentCode: l.studentId || '', phone: l.phoneNumber || l.phone || '', role: l.role || 'Thành viên' };
        }
      }
      // Fallback leader from accepted ProjectMember with role LEADER/OWNER
      if (!leader) {
        const leaderPm = pmMembers.find((m) => ['LEADER', 'OWNER'].includes(String(m.role || '').toUpperCase()));
        if (leaderPm?.userId) {
          leader = { _id: leaderPm.userId._id, fullName: leaderPm.userId.fullName || '', email: leaderPm.userId.email || '', studentId: leaderPm.userId.studentId || '', studentCode: leaderPm.userId.studentId || '', phone: leaderPm.userId.phoneNumber || '', role: leaderPm.role };
        }
      }

      return {
        ...p,
        title: p.title || p.name,
        name: p.name || p.title,
        category: p.category || p.field,
        field: p.field || p.category,
        faculty: p.faculty,
        objectives: p.objectives || p.solution,
        members,
        leader,
      };
    }));
    res.status(200).json({ success: true, data: enriched });
  } catch (e) { next(e); }
}
async function handleGetMyNotifications(req, res, next) {
  try {
    const data = await Notification.find({
      $or: [{ recipientId: req.user._id }, { userId: req.user._id }],
    }).sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, data });
  } catch (e) { next(e); }
}
async function handleSendEmail(req, res, next) {
  try {
    const { projectId, projectIds, subject, content } = req.body;
    const ids = Array.isArray(projectIds) && projectIds.length
      ? projectIds.map(String)
      : projectId ? [String(projectId)] : [];
    if (ids.length === 0) throw createError('Thiếu projectId.', 400, 'MISSING_PROJECT_ID');

    // Chỉ gửi email cho các đề án cố vấn đang Assigned của chính req.user (chống IDOR)
    const assignments = await MentorAssignment.find({
      projectId: { $in: ids },
      mentorId: req.user._id,
      status: ASSIGNMENT_STATUS.ASSIGNED,
    }).lean();
    const assignedProjectIds = new Set(assignments.map((a) => String(a.projectId)));
    const unauthorized = ids.filter((id) => !assignedProjectIds.has(id));
    if (unauthorized.length > 0) {
      throw createError('Bạn không phải mentor phụ trách một số đề án đã chọn.', 403, 'NOT_PROJECT_MENTOR');
    }

    const members = await ProjectMember.find({ projectId: { $in: ids }, status: 'ACCEPTED' }).populate('userId', 'email').lean();
    const list = [...new Set(members.map((m) => m.userId?.email).filter(Boolean))];
    if (list.length === 0) throw createError('Chưa có sinh viên accepted trong các đề án đã chọn.', 400, 'NO_RECIPIENTS');
    const queueService = require('../services/queueService');
    await queueService.enqueueGenericEmail({
      to: list.join(','),
      subject,
      text: content,
      html: content,
      userId: req.user._id,
      mentorId: req.user._id,
      projectId: ids[0],
      projectIds: ids,
      recipients: list,
    });
    res.status(200).json({ success: true, data: { success: true, sentTo: list.length, recipients: list, queued: true } });
  } catch (e) { next(e); }
}
async function handleRequestCancelAssignment(req, res, next) {
  try {
    const { projectId, reason } = req.body;
    const assignment = await MentorAssignment.findOne({
      projectId,
      mentorId: req.user._id,
      status: ASSIGNMENT_STATUS.ASSIGNED,
    }).lean();
    if (!assignment) {
      throw createError('Bạn không phải mentor đang phụ trách đề án này.', 403, 'NOT_PROJECT_MENTOR');
    }
    const doc = await AssignmentCancellationRequest.create({ mentorId: req.user._id, projectId, reason });
    res.status(201).json({ success: true, data: doc });
  } catch (e) { next(e); }
}
async function handleGetHonorHistory(req, res, next) {
  try {
    const data = await HonorHistory.find({ mentorId: req.user._id }).sort({ date: -1 }).lean();
    res.status(200).json({ success: true, data });
  } catch (e) { next(e); }
}

/** GET /admin/assignment-cancellation-requests - danh sách yêu cầu hủy phân công (Admin) */
async function handleListAssignmentCancellationRequests(req, res, next) {
  try {
    const data = await mentorService.listAssignmentCancellationRequests(req.query || {});
    return res.status(200).json({ success: true, data });
  } catch (error) { next(error); }
}

/** PATCH /admin/assignment-cancellation-requests/:id/review - Admin duyệt yêu cầu hủy phân công */
async function handleReviewAssignmentCancellation(req, res, next) {
  try {
    const data = await mentorService.reviewAssignmentCancellationRequest({
      cancellationId: req.params.id,
      status: req.body.status,
      reviewNote: req.body.reviewNote,
      actor: req.user,
      req,
    });
    return res.status(200).json({ success: true, message: 'Đã xem xét yêu cầu hủy phân công mentor.', data });
  } catch (error) { next(error); }
}

/** GET /admin/mentors - danh sách hồ sơ Mentor (Admin) */
async function handleGetAdminMentors(req, res, next) {
  try {
    const data = await mentorService.getAdminMentors(req.query || {});
    return res.status(200).json({ success: true, data });
  } catch (error) { next(error); }
}

/** PATCH /admin/mentors/:id/status - cập nhật trạng thái Mentor (Admin) */
async function handleUpdateMentorStatus(req, res, next) {
  try {
    const data = await mentorService.updateMentorStatus({
      mentorId: req.params.id,
      status: req.body.status,
      actor: req.user,
      req,
    });
    return res.status(200).json({ success: true, message: 'Đã cập nhật trạng thái Mentor.', data });
  } catch (error) { next(error); }
}

/** GET /admin/honor-histories - danh sách vinh danh (Admin) */
async function handleListHonorHistories(req, res, next) {
  try {
    const data = await mentorService.listHonorHistories(req.query || {});
    return res.status(200).json({ success: true, data });
  } catch (error) { next(error); }
}

/** POST /admin/honor-histories - tạo vinh danh mentor (Admin) */
async function handleCreateHonorHistory(req, res, next) {
  try {
    const data = await mentorService.createHonorHistory({
      mentorId: req.body.mentorId,
      title: req.body.title,
      description: req.body.description,
      date: req.body.date,
      actor: req.user,
      req,
    });
    return res.status(201).json({ success: true, message: 'Đã tạo vinh danh mentor.', data });
  } catch (error) { next(error); }
}

/** POST /admin/mentors - Admin tạo mới giảng viên cố vấn (User + Mentor) */
async function handleCreateMentor(req, res, next) {
  try {
    const data = await mentorService.createMentorByAdmin({ payload: req.body, actor: req.user, req });
    return res.status(201).json({ success: true, message: 'Đã tạo giảng viên cố vấn.', data });
  } catch (error) { next(error); }
}

/** PATCH /admin/mentors/:id - Admin cập nhật hồ sơ giảng viên cố vấn */
async function handleUpdateMentor(req, res, next) {
  try {
    const data = await mentorService.updateMentorByAdmin({ mentorId: req.params.id, payload: req.body, actor: req.user, req });
    return res.status(200).json({ success: true, message: 'Đã cập nhật giảng viên cố vấn.', data });
  } catch (error) { next(error); }
}

async function handleListMentorAssignments(req, res, next) {
  try {
    const data = await mentorService.listMentorAssignments(req.query || {});
    return res.status(200).json({ success: true, data });
  } catch (error) { next(error); }
}

module.exports = {
  handleGetMentors,
  handleGetMentorById,
  handleAssignMentor,
  handleReassignMentor,
  handleGetProjectAssignmentHistory,
  handleGetAuditHistory,
  handleListMentorAssignments,
  handleGetMyMentorProfile,
  handleGetMyAssignedProjects,
  handleGetMyNotifications,
  handleSendEmail,
  handleRequestCancelAssignment,
  handleGetHonorHistory,
  handleUpdateMyMentorProfile,
  handleListAssignmentCancellationRequests,
  handleReviewAssignmentCancellation,
  handleGetAdminMentors,
  handleCreateMentor,
  handleUpdateMentor,
  handleUpdateMentorStatus,
  handleListHonorHistories,
  handleCreateHonorHistory,
  reviewCancellationBodySchema,
  updateMentorStatusBodySchema,
  createMentorBodySchema,
  updateMentorBodySchema,
  createHonorHistoryBodySchema,
};
