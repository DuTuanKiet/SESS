const User = require('../models/User');
const Project = require('../models/Project');
const EvaluationRound = require('../models/EvaluationRound');
const ProjectMemberChangeRequest = require('../models/ProjectMemberChangeRequest');
const ProjectCancellationRequest = require('../models/ProjectCancellationRequest');
const Appeal = require('../models/Appeal');
const HumanEvaluation = require('../models/HumanEvaluation');
const MentorAssignment = require('../models/MentorAssignment');
const Competition = require('../models/Competition');
const ProjectMilestone = require('../models/ProjectMilestone');
const ProjectVote = require('../models/ProjectVote');
const VotingCampaign = require('../models/VotingCampaign');
const ContactMessage = require('../models/ContactMessage');
const AuditLog = require('../models/AuditLog');
const Mentor = require('../models/Mentor');
const ProjectMember = require('../models/ProjectMember');
const { PROJECT_STATUS, USER_ROLES, USER_STATUS, MILESTONE_STATUS, ASSIGNMENT_STATUS } = require('../utils/constants');
const { buildPagination, paged } = require('../utils/pagination');

async function getSummary() {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

  const [
    userCount,
    activeUserCount,
    mentorUserCount,
    judgeUserCount,
    projectCount,
    roundCount,
    pendingMemberChanges,
    pendingCancellations,
    pendingAppeals,
    submittedEvaluations,
    activeCompetitions,
    totalCompetitions,
    totalVotes,
    totalAwards,
    todayAuditLogs,
    pendingContactMessages,
    completedMilestones,
    totalMilestones,
    scoreDistribution,
    avgScoreResult,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ status: USER_STATUS.ACTIVE }),
    User.countDocuments({ role: USER_ROLES.MENTOR }),
    User.countDocuments({ role: USER_ROLES.JUDGE }),
    Project.countDocuments({}),
    EvaluationRound.countDocuments({}),
    ProjectMemberChangeRequest.countDocuments({ status: 'PENDING' }).catch(() => 0),
    ProjectCancellationRequest.countDocuments({ status: 'PENDING' }).catch(() => 0),
    Appeal.countDocuments({ status: { $in: ['PENDING', 'SUBMITTED', 'IN_REVIEW'] } }).catch(() => 0),
    HumanEvaluation.find({ status: 'SUBMITTED' }).select('projectId evaluationRoundId totalScore scores').lean().catch(() => []),
    Competition.countDocuments({ status: 'OPEN' }),
    Competition.countDocuments({}),
    ProjectVote.countDocuments({}),
    Project.countDocuments({ 'award.rank': { $exists: true, $ne: '' } }),
    AuditLog.countDocuments({ timestamp: { $gte: startOfToday, $lt: endOfToday } }),
    ContactMessage.countDocuments({ status: 'NEW' }),
    ProjectMilestone.countDocuments({ status: 'Completed' }),
    ProjectMilestone.countDocuments({}),
    HumanEvaluation.aggregate([
      { $match: { status: 'SUBMITTED' } },
      { $group: { _id: null, buckets: { $push: '$totalScore' } } },
    ]).catch(() => []),
    HumanEvaluation.aggregate([
      { $match: { status: 'SUBMITTED' } },
      { $group: { _id: null, avgScore: { $avg: '$totalScore' }, count: { $sum: 1 } } },
    ]).catch(() => []),
  ]);

  const byStatus = {};
  await Promise.all(Object.values(PROJECT_STATUS).map(async (st) => {
    byStatus[st] = await Project.countDocuments({ status: st }).catch(() => 0);
  }));

  // Số liệu phụ trợ: dùng đúng enum thực tế trong DB (Assigned / OPEN / ACTIVE)
  const [
    mentorAssignedSlots,
    openRounds,
    activeVotingCampaigns,
  ] = await Promise.all([
    MentorAssignment.countDocuments({ status: ASSIGNMENT_STATUS.ASSIGNED }).catch(() => 0),
    EvaluationRound.countDocuments({ status: 'OPEN' }).catch(() => 0),
    VotingCampaign.countDocuments({ status: 'ACTIVE' }).catch(() => 0),
  ]);

  let deviationCases = await Project.countDocuments({ needsAdminReview: true }).catch(() => 0);
  const groups = new Map();
  for (const e of submittedEvaluations) {
    const k = `${e.projectId}:${e.evaluationRoundId}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(Number(e.totalScore || 0));
  }
  for (const scores of groups.values()) {
    if (scores.length < 2) continue;
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
    if (scores.some((s) => Math.abs(s - avg) >= 2.5)) deviationCases += 1;
  }

  let scoreBuckets = { '< 7.0': 0, '7.0-7.9': 0, '>= 8.0': 0 };
  if (scoreDistribution.length && scoreDistribution[0].buckets) {
    for (const score of scoreDistribution[0].buckets) {
      const s = Number(score);
      if (s < 7) scoreBuckets['< 7.0']++;
      else if (s < 8) scoreBuckets['7.0-7.9']++;
      else scoreBuckets['>= 8.0']++;
    }
  }

  const averageScore = avgScoreResult.length && avgScoreResult[0].avgScore
    ? Math.round(avgScoreResult[0].avgScore * 100) / 100
    : null;

  return {
    totals: { users: userCount, projects: projectCount, rounds: roundCount, activeUsers: activeUserCount },
    projectsByStatus: byStatus,
    pending: {
      memberChangeRequests: pendingMemberChanges,
      cancellationRequests: pendingCancellations,
      appeals: pendingAppeals,
      deviationCases,
    },
    activeUsers: activeUserCount,
    mentorCount: mentorUserCount,
    judgeCount: judgeUserCount,
    mentorAssignedSlots,
    openRounds,
    activeVotingCampaigns,
    openCompetitions: activeCompetitions,
    totalCompetitions,
    submittedEvaluations: submittedEvaluations.length,
    totalAssignedEvaluations: submittedEvaluations.length,
    completedMilestones,
    totalMilestones,
    averageScore,
    scoreDistribution: scoreBuckets,
    totalVotes,
    totalAwards,
    todayAuditLogs,
    pendingApprovals: pendingContactMessages,
    unreadContacts: pendingContactMessages,
  };
}

async function listUsers(query = {}) {
  const { page, limit, skip } = paged(query);
  const { role, status, search, keyword, faculty, className } = query;
  const q = {};
  if (role) {
    const roleValue = String(role).trim();
    q.role = { $in: [roleValue.toLowerCase(), roleValue.toUpperCase()] };
  }
  if (status) q.status = String(status).toUpperCase();
  if (faculty) q.department = new RegExp(String(faculty).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  if (className) q.className = new RegExp(String(className).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const term = search || keyword;
  if (term) {
    const re = new RegExp(String(term).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    q.$or = [{ fullName: re }, { email: re }, { studentId: re }];
  }
    const [items, total] = await Promise.all([
      User.find(q)
        .select('+citizenId +bankAccountNumber +bankBranch +accountHolderName +extraFields +extraFieldLabels')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(q),
    ]);
  return { items, pagination: buildPagination({ page, limit, total }) };
}

async function listProjects(query = {}) {
  const { page, limit, skip } = paged(query);
  const { status, needsAdminReview, search, keyword } = query;
  const q = {};
  if (status) q.status = String(status).toUpperCase();
  if (needsAdminReview === 'true' || needsAdminReview === true) q.needsAdminReview = true;
  if (needsAdminReview === 'false' || needsAdminReview === false) q.needsAdminReview = false;
  const term = search || keyword;
  if (term) {
    const re = new RegExp(String(term).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    q.$or = [{ title: re }, { name: re }, { code: re }];
  }
  const [items, total] = await Promise.all([
    Project.find(q)
      .populate('ownerId', 'fullName email studentId role className phoneNumber phone')
      .sort({ updatedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Project.countDocuments(q),
  ]);

  const projectIds = items.map((p) => p._id);
  const [
    mentorAssignments,
    avgRows,
    projectMembers,
    competitions,
    milestoneStats,
  ] = await Promise.all([
    MentorAssignment.find({ projectId: { $in: projectIds } })
      .populate('mentorId', 'fullName email faculty department phoneNumber phone')
      .sort({ status: 1, updatedAt: -1, createdAt: -1 })
      .lean()
      .catch(() => []),
    HumanEvaluation.aggregate([
      { $match: { projectId: { $in: projectIds }, status: 'SUBMITTED' } },
      { $group: { _id: '$projectId', averageScore: { $avg: '$totalScore' }, submittedCount: { $sum: 1 } } },
    ]).catch(() => []),
    ProjectMember.find({ projectId: { $in: projectIds }, status: 'ACCEPTED' })
      .populate('userId', 'fullName studentId email className phoneNumber phone')
      .lean()
      .catch(() => []),
    Competition.find({ _id: { $in: items.map(p => p.competitionId).filter(Boolean) } })
      .select('code title')
      .lean()
      .catch(() => []),
    ProjectMilestone.aggregate([
      { $match: { projectId: { $in: projectIds } } },
      { $group: { _id: '$projectId', completed: { $sum: { $cond: [{ $in: ['$status', [MILESTONE_STATUS.COMPLETED, MILESTONE_STATUS.DONE]] }, 1, 0] } }, total: { $sum: 1 } } },
    ]).catch(() => []),
  ]);

  const mentorByProject = new Map();
  for (const a of mentorAssignments) {
    const k = String(a.projectId);
    if (mentorByProject.has(k)) continue;
    const user = a.mentorId && typeof a.mentorId === 'object' ? a.mentorId : null;
    if (user) {
      mentorByProject.set(k, {
        _id: user._id,
        fullName: user.fullName || '',
        email: user.email || '',
        department: user.faculty || user.department || '',
        phone: user.phoneNumber || user.phone || '',
        assignmentStatus: a.status,
      });
    }
  }

  const avgByProject = new Map(avgRows.map((r) => [String(r._id), { averageScore: r.averageScore == null ? null : Math.round(r.averageScore * 100) / 100, submittedCount: r.submittedCount }]));

  const membersByProject = new Map();
  for (const m of projectMembers) {
    const k = String(m.projectId);
    if (!membersByProject.has(k)) membersByProject.set(k, []);
    const user = m.userId && typeof m.userId === 'object' ? m.userId : null;
    if (user) {
      membersByProject.get(k).push({
        userId: user._id,
        fullName: user.fullName || '',
        studentId: user.studentId || '',
        email: user.email || '',
        className: user.className || '',
        phone: user.phoneNumber || user.phone || '',
        projectRole: m.role,
      });
    }
  }

  const competitionById = new Map();
  for (const c of competitions) {
    competitionById.set(String(c._id), { code: c.code || '', title: c.title || '' });
  }

  const milestoneStatsByProject = new Map();
  for (const ms of milestoneStats) {
    milestoneStatsByProject.set(String(ms._id), { completed: ms.completed || 0, total: ms.total || 0 });
  }

  const mapped = items.map((p) => {
    const k = String(p._id);
    const avg = avgByProject.get(k);
    const members = membersByProject.get(k) || [];
    const leader = p.ownerId && typeof p.ownerId === 'object' ? p.ownerId : null;
    const mentor = mentorByProject.get(k) || null;
    const comp = competitionById.get(String(p.competitionId)) || { code: '', title: '' };
    const ms = milestoneStatsByProject.get(k) || { completed: 0, total: 0 };

    return {
      ...p,
      leaderInfo: leader
        ? {
            _id: leader._id,
            fullName: leader.fullName || '',
            studentId: leader.studentId || '',
            className: leader.className || '',
            email: leader.email || '',
            phone: leader.phoneNumber || leader.phone || '',
          }
        : null,
      advisorInfo: mentor
        ? {
            _id: mentor._id,
            fullName: mentor.fullName || '',
            email: mentor.email || '',
            department: mentor.department || '',
            phone: mentor.phone || '',
            assignmentStatus: mentor.assignmentStatus,
          }
        : null,
      members,
      memberCount: members.length,
      competitionCode: comp.code,
      competitionTitle: comp.title,
      currentRound: p.currentRound || 1,
      submittedAt: p.submittedAt || p.lastSubmittedAt || null,
      milestoneStats: ms,
    };
  });

  return { items: mapped, pagination: buildPagination({ page, limit, total }) };
}

async function listMemberChangeRequests(query = {}) {
  const { page, limit, skip } = paged(query);
  const { status = 'PENDING', type } = query;
  const q = {};
  if (status) q.status = String(status).toUpperCase();
  if (type) q.type = String(type).toUpperCase();
  const [items, total] = await Promise.all([
    ProjectMemberChangeRequest.find(q)
      .populate('projectId', 'code title name status needsAdminReview')
      .populate('requesterId', 'username fullName email role')
      .populate('targetUserId', 'username fullName email role')
      .populate('respondedBy', 'username fullName email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ProjectMemberChangeRequest.countDocuments(q),
  ]);
  return { items, pagination: buildPagination({ page, limit, total }) };
}

module.exports = { getSummary, listUsers, listProjects, listMemberChangeRequests };
