const cloudUploadService = require('../services/cloudUploadService');
const queueService = require('../services/queueService');
const CloudFileUpload = require('../models/CloudFileUpload');
const Project = require('../models/Project');
const ProjectMember = require('../models/ProjectMember');
const MentorAssignment = require('../models/MentorAssignment');
const { ASSIGNMENT_STATUS, SYSTEM_ROLES } = require('../utils/constants');
const ApiError = require('../utils/apiError');
const projectService = require('../services/projectService');

/** POST /api/v1/cloud-upload/presigned-url - yêu cầu Presigned URL để upload file trực tiếp */
const requestPresignedUrl = async (req, res) => {
  const { projectId, originalName, fileType, fileSize } = req.body;
  const userId = req.user.id;

  if (!projectId || !originalName || !fileType || fileSize === undefined) {
    throw ApiError.badRequest('Thiếu thông tin bắt buộc: projectId, originalName, fileType, fileSize', 'MISSING_UPLOAD_INFO');
  }

  // Kiểm tra dự án tồn tại và quyền sở hữu/tham gia (bịt lỗ hổng IDOR)
  const project = await Project.findById(projectId);
  if (!project) {
    throw ApiError.notFound('Không tìm thấy dự án', 'PROJECT_NOT_FOUND');
  }

  const userRole = String(req.user.role || req.user.systemRole || SYSTEM_ROLES.STUDENT);
  const access = await projectService.verifyProjectAccess(userId, projectId, userRole);
  if (!access.hasAccess) {
    throw ApiError.forbidden('Bạn không có quyền tải file lên dự án này', 'FORBIDDEN_CLOUD_UPLOAD');
  }

  // MIME type hợp lệ theo phần mở rộng file, không hardcode rỗng
  const mimeType = cloudUploadService.getMimeTypeFromExtension(originalName);

  const presigned = await cloudUploadService.generatePresignedUploadUrl({
    projectId,
    userId,
    originalName,
    fileType,
    fileSize: Number(fileSize),
  });

  // Lưu bản ghi pending vào CloudFileUpload
  await CloudFileUpload.create({
    projectId,
    uploadedBy: userId,
    originalName,
    fileType,
    mimeType,
    fileSize: Number(fileSize),
    objectKey: presigned.objectKey,
    presignedUrl: presigned.uploadUrl,
    presignedExpiresAt: presigned.expiresAt,
    status: 'pending',
  });

  res.status(200).json({
    success: true,
    message: 'Cấp Presigned URL thành công.',
    data: {
      uploadUrl: presigned.uploadUrl,
      objectKey: presigned.objectKey,
      fileType: presigned.fileType,
      originalName: presigned.originalName,
      fileSize: presigned.fileSize,
      expiresAt: presigned.expiresAt,
      method: presigned.method,
      headers: presigned.headers,
      publicUrl: presigned.publicUrl,
      mimeType,
      note: presigned.note,
    },
  });
};

/** POST /api/v1/cloud-upload/confirm - xác nhận file đã upload xong */
const confirmUpload = async (req, res) => {
  const { objectKey, checksum } = req.body;
  if (!objectKey) {
    throw ApiError.badRequest('Thiếu objectKey', 'MISSING_OBJECT_KEY');
  }

  const fileRecord = await CloudFileUpload.findOne({ objectKey, uploadedBy: req.user.id });
  if (!fileRecord) {
    throw ApiError.notFound('Không tìm thấy bản ghi upload file', 'FILE_RECORD_NOT_FOUND');
  }

  const result = await queueService.enqueueConfirmUpload({
    objectKey,
    fileType: fileRecord.fileType,
    fileSize: fileRecord.fileSize,
    checksum,
    uploadedBy: req.user.id,
  });

  const isQueued = result.queued === true;

  // Query lại bản ghi mới nhất từ DB để trả publicUrl chính xác (hết lỗi UPLOAD_NOT_CONFIRMED)
  const latestRecord = await CloudFileUpload.findOne({ objectKey, uploadedBy: req.user.id }).lean();

  res.status(200).json({
    success: true,
    message: isQueued
      ? 'Đã nhận yêu cầu xác nhận upload. Hệ thống đang xử lý nền.'
      : 'Xác nhận upload file thành công.',
    data: {
      objectKey,
      publicUrl: (latestRecord && latestRecord.publicUrl) || fileRecord.publicUrl || '',
      fileType: fileRecord.fileType,
      fileSize: fileRecord.fileSize,
      status: isQueued ? 'processing' : 'completed',
    },
  });
};

/** GET /api/v1/cloud-upload/files/:projectId - danh sách file đã upload của dự án */
const listProjectFiles = async (req, res) => {
  const { projectId } = req.params;
  const project = await Project.findById(projectId);
  if (!project) throw ApiError.notFound('Không tìm thấy dự án', 'PROJECT_NOT_FOUND');

  // Phân quyền: Admin / Owner / ProjectMember ACCEPTED / Mentor ASSIGNED đều được xem
  const userId = req.user.id;
  const isAdmin = (req.user.role || req.user.systemRole || '').toUpperCase() === SYSTEM_ROLES.ADMIN.toUpperCase();
  const isOwner = Boolean(project.ownerId && project.ownerId.toString() === userId);
  const isMember = await ProjectMember.findOne({ projectId, userId, status: 'ACCEPTED' }).lean();
  const assignment = await MentorAssignment.findOne({ projectId, mentorId: userId, status: ASSIGNMENT_STATUS.ASSIGNED }).lean();
  if (!isAdmin && !isOwner && !isMember && !assignment) {
    throw ApiError.forbidden('Không có quyền xem file của dự án này', 'FORBIDDEN_PROJECT_FILES');
  }

  const files = await CloudFileUpload.find({ projectId, status: 'completed' })
    .sort({ createdAt: -1 })
    .lean();
  res.status(200).json({
    success: true,
    message: 'Lấy danh sách file upload thành công.',
    data: { files },
  });
};

module.exports = {
  requestPresignedUrl,
  confirmUpload,
  listProjectFiles,
};
