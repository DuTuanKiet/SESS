const crypto = require('node:crypto');
const Project = require('../models/Project');
const EvaluationRound = require('../models/EvaluationRound');
const projectMemberService = require('./projectMemberService');
const projectService = require('./projectService');
const { PROJECT_MEMBER_ROLES, PROJECT_MEMBER_STATUS, SYSTEM_ROLES, EDITABLE_PROJECT_STATUSES, PROJECT_LOCKED_MESSAGE } = require('../utils/constants');
const ApiError = require('../utils/apiError');

const SUBMISSION_CATEGORIES = ['reportFile', 'pitchDeck', 'poster', 'demoVideo', 'sourceCode', 'businessModel'];

const isRoundOpen = (round, now = new Date()) => {
  if (String(round.status || '').toUpperCase() !== 'OPEN') return false;
  const opensAt = round.opensAt ? new Date(round.opensAt) : null;
  const closesAt = round.closesAt ? new Date(round.closesAt) : null;
  return Boolean(opensAt && closesAt && opensAt <= now && now <= closesAt);
};

const getRoundId = (round) => round.roundId || `legacy-${round.roundNumber || ''}`;

const toRoundResponse = (round, now = new Date()) => ({
  roundId: getRoundId(round),
  roundNumber: round.roundNumber ?? null,
  title: round.title || '',
  opensAt: round.opensAt || null,
  closesAt: round.closesAt || null,
  status: String(round.status || '').toUpperCase(),
  isOpen: isRoundOpen(round, now),
  items: Object.fromEntries(SUBMISSION_CATEGORIES.map((category) => {
    const item = round.items?.[category];
    return [category, item?.url ? {
      url: item.url,
      fileName: item.fileName || '',
      fileSize: item.fileSize ?? null,
      mimeType: item.mimeType || '',
      objectKey: item.objectKey || '',
      updatedBy: item.updatedBy || item.uploadedBy || null,
      uploadedBy: item.uploadedBy || item.updatedBy || null,
      updatedAt: item.updatedAt || null,
    } : null];
  })),
  productImages: Array.isArray(round.items?.productImages)
    ? round.items.productImages.map((img) => ({
        url: img.url,
        fileName: img.fileName || '',
        fileSize: img.fileSize ?? null,
        mimeType: img.mimeType || '',
        objectKey: img.objectKey || '',
        previewUrl: img.url,
      }))
    : [],
  receipt: round.receipt?.hash ? {
    hash: round.receipt.hash,
    submittedAt: round.receipt.submittedAt,
    submittedBy: round.receipt.submittedBy?.fullName || null,
  } : null,
  submittedAt: round.submittedAt || null,
  feedback: round.feedback || '',
});

async function loadProjectForMember(projectId, user) {
  const project = await Project.findById(projectId);
  if (!project) throw ApiError.notFound('Không tìm thấy dự án.', 'PROJECT_NOT_FOUND');

  // Quyền đọc bài nộp: Admin, Giám khảo được phân công, Mentor phụ trách, thành viên dự án
  const userId = user.id || user._id;
  const userRole = String(user.systemRole || user.role || '').toLowerCase();
  const access = await projectService.assertProjectReadAccess(project, user);
  if (access.scope === 'basic') throw ApiError.forbidden('Chỉ thành viên chính thức mới được xem hồ sơ dự thi.');

  let membership = null;
  if (userRole === SYSTEM_ROLES.STUDENT) {
    membership = await projectMemberService.findMembership(projectId, userId);
  }

  const configured = project.competitionId ? await EvaluationRound.findOne({
    competitionId: project.competitionId, roundNumber: project.currentRound || 1, isActive: true,
  }).lean() : null;
  const isOwner = userRole === SYSTEM_ROLES.STUDENT && (String(project.ownerId) === String(userId) ||
    (membership?.status === PROJECT_MEMBER_STATUS.ACCEPTED && membership.role === PROJECT_MEMBER_ROLES.OWNER));
  const editable = isOwner && (EDITABLE_PROJECT_STATUSES.includes(project.status) ||
    await projectService.canSubmitAdvancedRound(project, configured));

  try {
    await project.populate([
      { path: 'submissionRounds.receipt.submittedBy', select: 'fullName' },
      ...SUBMISSION_CATEGORIES.map((category) => ({
        path: `submissionRounds.items.${category}.updatedBy`,
        select: 'fullName',
      })),
    ]);
  } catch {
    // Không để lỗi populate làm hỏng luồng tải dự án
  }

  const saved = configured && project.submissionRounds.find((item) => String(item.roundId) === String(configured._id));
  const current = configured ? {
    ...saved?.toObject(), roundId: String(configured._id), roundNumber: configured.roundNumber,
    title: configured.roundName, status: configured.status,
    opensAt: configured.submissionOpenAt, closesAt: configured.submissionCloseAt,
  } : null;

  return { project, isOwner, editable, current };
}

async function getProjectSubmissions({ projectId, user }) {
  const { project, editable, current } = await loadProjectForMember(projectId, user);
  const now = new Date();
  const rounds = project.submissionRounds.filter((round) => getRoundId(round) !== current?.roundId)
    .map((round) => ({ ...toRoundResponse(round, now), isOpen: false }));
  const currentRoundView = current ? toRoundResponse(current, now) : null;
  if (currentRoundView) rounds.push(currentRoundView);
  const openRound = currentRoundView?.isOpen ? currentRoundView : null;
  const canEdit = editable && Boolean(openRound);

  return {
    rounds,
    currentRound: project.currentRound,
    openRound,
    items: currentRoundView?.items || Object.fromEntries(SUBMISSION_CATEGORIES.map((key) => [key, null])),
    productImages: currentRoundView?.productImages || [],
    receipt: currentRoundView?.receipt || null,
    canEdit,
    hasOpenRound: Boolean(openRound),
  };
}

async function updateProjectSubmissions({ projectId, user, roundId, items }) {
  const { project, isOwner, editable, current } = await loadProjectForMember(projectId, user);
  const userId = user.id || user._id;
  if (!isOwner) {
    throw ApiError.forbidden('Chỉ Owner của dự án mới được cập nhật hồ sơ dự thi.', 'NOT_PROJECT_OWNER');
  }

  if (!editable) {
    throw ApiError.badRequest(PROJECT_LOCKED_MESSAGE, 'PROJECT_LOCKED', { status: project.status });
  }

  const now = new Date();
  if (!current || current.roundId !== roundId || !isRoundOpen(current, now)) {
    throw ApiError.badRequest('Không có vòng thi đang mở hợp lệ để cập nhật hồ sơ.', 'NO_OPEN_SUBMISSION_ROUND');
  }
  let round = project.submissionRounds.find((item) => getRoundId(item) === roundId);
  if (!round) {
    project.submissionRounds.push(current);
    round = project.submissionRounds.at(-1);
  }
  Object.assign(round, { opensAt: current.opensAt, closesAt: current.closesAt, status: current.status });
  if (!round.roundId) round.roundId = roundId;

  const changedItems = {};
  for (const category of SUBMISSION_CATEGORIES) {
    if (!Object.prototype.hasOwnProperty.call(items, category)) continue;
    const submittedItem = items[category];
    if (submittedItem === null || !submittedItem.url) {
      round.items[category] = {
        url: '',
        fileName: '',
        fileSize: null,
        mimeType: '',
        objectKey: '',
        uploadedBy: null,
        updatedBy: null,
        updatedAt: null,
      };
      changedItems[category] = null;
      continue;
    }

    if (!/^https?:\/\//i.test(submittedItem.url)) {
      throw ApiError.badRequest('URL nộp bài phải là liên kết HTTP hoặc HTTPS.', 'INVALID_SUBMISSION_URL');
    }

    const normalized = {
      url: submittedItem.url,
      fileName: submittedItem.fileName || '',
      fileSize: submittedItem.fileSize ?? null,
      mimeType: submittedItem.mimeType || '',
      objectKey: submittedItem.objectKey || '',
      uploadedBy: userId,
      updatedBy: userId,
      updatedAt: now,
    };
    round.items[category] = normalized;
    changedItems[category] = normalized;
  }

  // Hỗ trợ productImages dạng mảng
  if (Array.isArray(items.productImages)) {
    round.items.productImages = items.productImages.map((img) => ({
      url: img.url || img.previewUrl || '',
      fileName: img.fileName || img.name || '',
      fileSize: img.fileSize ?? img.sizeBytes ?? null,
      mimeType: img.mimeType || '',
      objectKey: img.objectKey || '',
      uploadedBy: userId,
      updatedBy: userId,
      updatedAt: now,
    }));
    changedItems.productImages = round.items.productImages;
  }

  const hash = crypto.createHash('sha256')
    .update(JSON.stringify({ projectId: String(projectId), roundId, changedItems, userId: String(userId), now: now.toISOString() }))
    .digest('hex');
  round.receipt = { hash, submittedAt: now, submittedBy: userId };
  round.submittedAt = now;
  await project.save();

  try {
    await project.populate([
      { path: 'submissionRounds.receipt.submittedBy', select: 'fullName' },
      ...SUBMISSION_CATEGORIES.map((category) => ({
        path: `submissionRounds.items.${category}.updatedBy`,
        select: 'fullName',
      })),
    ]);
  } catch {
    // Không để lỗi populate làm sập phản hồi lưu hồ sơ
  }

  const updatedRound = project.submissionRounds.find((item) => getRoundId(item) === roundId);
  return {
    round: toRoundResponse(updatedRound, now),
    receipt: toRoundResponse(updatedRound, now).receipt,
  };
}

module.exports = {
  SUBMISSION_CATEGORIES,
  isRoundOpen,
  getProjectSubmissions,
  updateProjectSubmissions,
};
