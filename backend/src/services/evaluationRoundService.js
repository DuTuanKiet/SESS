const EvaluationRound = require('../models/EvaluationRound');
const HumanEvaluation = require('../models/HumanEvaluation');
const Project = require('../models/Project');
const Notification = require('../models/Notification');
const { createAuditLog } = require('./auditService');
const { AUDIT_ACTIONS, AUDIT_ENTITIES } = require('../utils/constants');
const ApiError = require('../utils/apiError');

function toDateOrNull(v) { if (!v) return null; const d = new Date(v); return Number.isNaN(d.getTime()) ? null : d; }
function round2(n) { return Math.round((Number(n || 0) * 100)) / 100; }

function validateRoundTimes({ submissionOpenAt, submissionCloseAt, scoringCloseAt }) {
  if (submissionOpenAt && submissionCloseAt && !(submissionOpenAt < submissionCloseAt)) {
    throw ApiError.badRequest('submissionOpenAt phai truoc submissionCloseAt', 'INVALID_ROUND_TIMES');
  }
  if (submissionCloseAt && scoringCloseAt && !(submissionCloseAt < scoringCloseAt)) {
    throw ApiError.badRequest('submissionCloseAt phai truoc scoringCloseAt', 'INVALID_ROUND_TIMES');
  }
}

async function createRound(payload, actor, req) {
  const dup = await EvaluationRound.findOne({ roundNumber: payload.roundNumber }).lean();
  if (dup) throw ApiError.conflict('roundNumber da ton tai', 'ROUND_NUMBER_DUPLICATE');
  const times = {
    submissionOpenAt: toDateOrNull(payload.submissionOpenAt),
    submissionCloseAt: toDateOrNull(payload.submissionCloseAt),
    scoringCloseAt: toDateOrNull(payload.scoringCloseAt),
  };
  validateRoundTimes(times);
  const round = await EvaluationRound.create({
    roundNumber: payload.roundNumber,
    roundName: payload.roundName,
    rubricId: payload.rubricId,
    status: payload.status || 'OPEN',
    stageType: payload.stageType || 'OTHER',
    description: payload.description || '',
    requiredSubmissionFiles: payload.requiredSubmissionFiles,
    submissionOpenAt: times.submissionOpenAt,
    submissionCloseAt: times.submissionCloseAt,
    scoringOpenAt: toDateOrNull(payload.scoringOpenAt),
    scoringCloseAt: times.scoringCloseAt,
    isActive: payload.isActive !== false,
    isPublished: payload.isPublished === true,
    publishedAt: payload.isPublished === true ? new Date() : null,
    createdBy: actor?.id || actor?._id || null,
    updatedBy: actor?.id || actor?._id || null,
  });
  await createAuditLog({
    userId: actor?.id || actor?._id,
    action: AUDIT_ACTIONS.STAGE_WINDOW_CHANGED,
    targetEntity: AUDIT_ENTITIES.EVALUATION_ROUNDS,
    targetId: round._id,
    oldValues: null,
    newValues: round.toObject(),
    req,
  });
  return round;
}

async function updateRound(roundId, payload, actor, req) {
  const round = await EvaluationRound.findById(roundId);
  if (!round) throw ApiError.notFound('Khong tim thay vong thi/dot danh gia', 'EVALUATION_ROUND_NOT_FOUND');
  if (payload.roundNumber !== undefined && payload.roundNumber !== round.roundNumber) {
    const dup = await EvaluationRound.findOne({ roundNumber: payload.roundNumber, _id: { $ne: round._id } }).lean();
    if (dup) throw ApiError.conflict('roundNumber da ton tai', 'ROUND_NUMBER_DUPLICATE');
  }
  const old = round.toObject();
  const fields = ['roundName','rubricId','status','stageType','description','isActive','isPublished','requiredSubmissionFiles'];
  for (const f of fields) if (payload[f] !== undefined) round[f] = payload[f];
  if (payload.isPublished === true && !round.publishedAt) round.publishedAt = new Date();
  if (payload.isPublished === false) round.publishedAt = null;
  for (const f of ['submissionOpenAt','submissionCloseAt','scoringOpenAt','scoringCloseAt']) {
    if (payload[f] !== undefined) round[f] = toDateOrNull(payload[f]);
  }
  if (payload.roundNumber !== undefined) round.roundNumber = payload.roundNumber;
  validateRoundTimes({
    submissionOpenAt: round.submissionOpenAt,
    submissionCloseAt: round.submissionCloseAt,
    scoringCloseAt: round.scoringCloseAt,
  });
  round.updatedBy = actor?.id || actor?._id || null;
  await round.save();
  await createAuditLog({
    userId: actor?.id || actor?._id,
    action: AUDIT_ACTIONS.STAGE_WINDOW_CHANGED,
    targetEntity: AUDIT_ENTITIES.EVALUATION_ROUNDS,
    targetId: round._id,
    oldValues: { status: old.status, submissionOpenAt: old.submissionOpenAt, submissionCloseAt: old.submissionCloseAt, scoringOpenAt: old.scoringOpenAt, scoringCloseAt: old.scoringCloseAt, stageType: old.stageType },
    newValues: { status: round.status, submissionOpenAt: round.submissionOpenAt, submissionCloseAt: round.submissionCloseAt, scoringOpenAt: round.scoringOpenAt, scoringCloseAt: round.scoringCloseAt, stageType: round.stageType },
    req,
  });
  return round;
}

async function listRounds(query = {}) {
  const q = {};
  if (query.status) q.status = query.status;
  if (query.stageType) q.stageType = query.stageType;
  if (query.isActive !== undefined) q.isActive = String(query.isActive) === 'true';
  return EvaluationRound.find(q).populate('competitionId', 'code name')
    .sort({ roundNumber: -1, createdAt: -1 }).lean();
}

async function publishRound(roundId, actor, req) {
  const round = await updateRound(roundId, { isPublished: true, isActive: true }, actor, req);

  // Tổng hợp finalScore (thang 10) từ các phiếu SUBMITTED của từng dự án trong vòng.
  const evaluations = await HumanEvaluation.find({ evaluationRoundId: round._id, status: 'SUBMITTED' })
    .select('projectId totalScore')
    .lean();
  const byProject = new Map();
  for (const e of evaluations) {
    const key = String(e.projectId);
    if (!byProject.has(key)) byProject.set(key, []);
    byProject.get(key).push(Number(e.totalScore || 0));
  }

  const actorId = actor?.id || actor?._id || null;
  for (const [projectId, scores] of byProject) {
    if (!scores.length) continue;
    const finalScore = round2(scores.reduce((sum, score) => sum + score, 0) / scores.length);
    const project = await Project.findOneAndUpdate(
      { _id: projectId, ...(round.competitionId ? { competitionId: round.competitionId } : {}) },
      { $set: { finalScore, publishedScoreRoundId: round._id } },
      { new: true, select: 'code title ownerId' }
    ).lean();
    if (!project) continue;

    await createAuditLog({
      userId: actorId,
      action: AUDIT_ACTIONS.PUBLISH_ROUND_RESULTS,
      targetEntity: AUDIT_ENTITIES.PROJECTS,
      targetId: projectId,
      oldValues: null,
      newValues: { evaluationRoundId: round._id, finalScore, submittedCount: scores.length },
      req,
    }).catch(() => {});

    // Thông báo cho trưởng nhóm dự án (owner) với điểm thang 10.
    if (project.ownerId) {
      try {
        await Notification.create({
          recipientId: project.ownerId,
          recipientRole: 'student',
          title: 'Kết quả chấm điểm vòng thi đã công bố',
          content: `Dự án ${project.code || ''} ${project.title || ''} đã có kết quả chấm điểm công bố: ${finalScore.toFixed(2)} / 10.`,
          type: 'success',
          link: `/student/projects/${projectId}`,
          relatedProjectId: projectId,
        });
      } catch {}
    }
  }

  return round;
}

async function refreshPublishedScore(projectId, evaluationRoundId) {
  if (!evaluationRoundId) return;
  const round = await EvaluationRound.findOne({ _id: evaluationRoundId, isPublished: true }).select('_id').lean();
  if (!round) return;
  const evaluations = await HumanEvaluation.find({ projectId, evaluationRoundId, status: 'SUBMITTED' })
    .select('totalScore').lean();
  const update = evaluations.length
    ? { $set: { finalScore: round2(evaluations.reduce((sum, row) => sum + Number(row.totalScore || 0), 0) / evaluations.length) } }
    : { $unset: { finalScore: 1 } };
  await Project.updateOne({ _id: projectId, publishedScoreRoundId: evaluationRoundId }, update);
}

async function closeRound(roundId, actor, req) {
  return updateRound(roundId, { status: 'CLOSED', isPublished: false, isActive: false }, actor, req);
}

module.exports = { createRound, updateRound, listRounds, publishRound, closeRound, refreshPublishedScore };
