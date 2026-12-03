const Competition = require('../models/Competition');
const Project = require('../models/Project');
const ProjectMember = require('../models/ProjectMember');
const MentorAssignment = require('../models/MentorAssignment');
const { ASSIGNMENT_STATUS, PROJECT_MEMBER_STATUS } = require('../utils/constants');
const HumanEvaluation = require('../models/HumanEvaluation');
const SponsorCompetition = require('../models/SponsorCompetition');
const { calcYoY } = require('../utils/yoyHelper');

const distinctIds = (arr) => [...new Set(arr.filter(Boolean).map(String))];

const yearRange = (y) => ({ $gte: new Date(Date.UTC(y, 0, 1)), $lt: new Date(Date.UTC(y + 1, 0, 1)) });
const reportableMentorStatuses = [ASSIGNMENT_STATUS.ASSIGNED, ASSIGNMENT_STATUS.COMPLETED];
const outstandingCash = (committed, received, status) => status === 'CANCELLED' ? 0 : Math.max(0, (committed || 0) - (received || 0));

async function fundingTotals(year) {
  const rows = await SponsorCompetition.find({ year }).select('committedCash receivedCash inKindValue disbursementStatus').lean();
  return rows.reduce((totals, row) => ({
    committed: totals.committed + (row.committedCash || 0),
    received: totals.received + (row.receivedCash || 0),
    inKind: totals.inKind + (row.inKindValue || 0),
    outstanding: totals.outstanding + outstandingCash(row.committedCash, row.receivedCash, row.disbursementStatus),
  }), { committed: 0, received: 0, inKind: 0, outstanding: 0 });
}

async function countParticipatingStudents(year) {
  const projects = await Project.find({ lastSubmittedAt: yearRange(year) }).select('ownerId').lean();
  const members = await ProjectMember.distinct('userId', {
    projectId: { $in: projects.map((project) => project._id) },
    status: PROJECT_MEMBER_STATUS.ACCEPTED,
  });
  return distinctIds([...projects.map((project) => project.ownerId), ...members]).length;
}

const overviewStats = async ({ year, compareYear }) => {
  const y = Number(year); const cy = Number(compareYear);
  const curCompFilter = { $or: [{ registrationOpenAt: yearRange(y) }, { registrationOpenAt: null, season: new RegExp('^' + y) }, { registrationOpenAt: null, season: { $exists: false }, createdAt: yearRange(y) }] };
  const prevCompFilter = { $or: [{ registrationOpenAt: yearRange(cy) }, { registrationOpenAt: null, season: new RegExp('^' + cy) }, { registrationOpenAt: null, season: { $exists: false }, createdAt: yearRange(cy) }] };
  const currentCompetitionIds = await Competition.distinct('_id', curCompFilter);
  const curComps = currentCompetitionIds.length;
  const prevComps = await Competition.countDocuments(prevCompFilter);
  const projectStatus = await Project.aggregate([
    { $match: { competitionId: { $in: currentCompetitionIds.map(String) } } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $project: { _id: 0, status: '$_id', count: 1 } },
  ]);

  const [curStudents, prevStudents] = await Promise.all([countParticipatingStudents(y), countParticipatingStudents(cy)]);

  const curMentorAssigns = await MentorAssignment.countDocuments({ createdAt: yearRange(y), status: { $in: reportableMentorStatuses } });
  const prevMentorAssigns = await MentorAssignment.countDocuments({ createdAt: yearRange(cy), status: { $in: reportableMentorStatuses } });

  const curEval = await HumanEvaluation.countDocuments({ submittedAt: yearRange(y), status: 'SUBMITTED' });
  const prevEval = await HumanEvaluation.countDocuments({ submittedAt: yearRange(cy), status: 'SUBMITTED' });

  const [curSponsor, prevSponsor] = await Promise.all([fundingTotals(y), fundingTotals(cy)]);

  const curMentorIds = await MentorAssignment.distinct('mentorId', { createdAt: yearRange(y), status: { $in: reportableMentorStatuses } });
  const prevMentorIds = await MentorAssignment.distinct('mentorId', { createdAt: yearRange(cy), status: { $in: reportableMentorStatuses } });
  const curJudgeIds = await HumanEvaluation.distinct('evaluatorId', { createdAt: yearRange(y) });
  const prevJudgeIds = await HumanEvaluation.distinct('evaluatorId', { createdAt: yearRange(cy) });
  const curMentorSet = new Set(curMentorIds.map((x) => String(x)));
  const dualRoleCount = curJudgeIds.map(String).filter((id) => curMentorSet.has(id)).length;

  return {
    competitions: calcYoY(curComps, prevComps),
    projectStatus,
    students: calcYoY(curStudents, prevStudents),
    mentors: calcYoY(distinctIds(curMentorIds).length, distinctIds(prevMentorIds).length),
    judges: calcYoY(distinctIds(curJudgeIds).length, distinctIds(prevJudgeIds).length),
    mentorAssignments: calcYoY(curMentorAssigns, prevMentorAssigns),
    evaluations: calcYoY(curEval, prevEval),
    committedCash: calcYoY(curSponsor.committed, prevSponsor.committed),
    receivedCash: calcYoY(curSponsor.received, prevSponsor.received),
    outstandingCash: calcYoY(curSponsor.outstanding, prevSponsor.outstanding),
    inKindValue: calcYoY(curSponsor.inKind, prevSponsor.inKind),
    dualRoleCount,
  };
};

const competitionsStats = async ({ year }) => {
  const y = Number(year);
  const competitions = await Competition.find({ $or: [{ registrationOpenAt: yearRange(y) }, { registrationOpenAt: null, season: new RegExp('^' + y) }, { registrationOpenAt: null, season: { $exists: false }, createdAt: yearRange(y) }] })
    .select('code name season status').sort({ name: 1 }).lean();
  const counts = await Project.aggregate([
    { $match: { competitionId: { $in: competitions.map((competition) => String(competition._id)) } } },
    { $group: { _id: '$competitionId', count: { $sum: 1 } } },
  ]);
  const projectsByCompetition = new Map(counts.map(({ _id, count }) => [String(_id), count]));
  return competitions.map((competition) => ({
    ...competition, projectCount: projectsByCompetition.get(String(competition._id)) ?? 0,
  }));
};

const studentsStats = async ({ year }) => {
  const rows = await Project.find({ createdAt: yearRange(Number(year)) })
    .select('ownerId code title status faculty award.rank').populate('ownerId', 'fullName faculty').lean();
  return rows.map(({ _id, ownerId, code, title, status, faculty, award }) => ({
    _id, ownerName: ownerId?.fullName, code, title, status, faculty: faculty || ownerId?.faculty || '', hasAward: Boolean(award?.rank),
  }));
};

const mentorsStats = async ({ year }) => {
  const rows = await MentorAssignment.find({ createdAt: yearRange(Number(year)), status: { $in: reportableMentorStatuses } })
    .select('mentorId projectId status').populate('mentorId', 'fullName faculty').populate('projectId', 'title award.rank').lean();
  return rows.map(({ _id, mentorId, projectId, status }) => ({
    _id, mentorName: mentorId?.fullName, projectName: projectId?.title, status,
    faculty: mentorId?.faculty || '', hasAward: Boolean(projectId?.award?.rank),
  }));
};

const judgesStats = async ({ year }) => {
  const rows = await HumanEvaluation.find({ submittedAt: yearRange(Number(year)), status: 'SUBMITTED' })
    .select('evaluatorId projectId evaluationRoundId totalScore').populate('evaluatorId', 'fullName faculty')
    .populate('projectId', 'title').populate('evaluationRoundId', 'roundName').lean();
  return rows.map(({ _id, evaluatorId, projectId, evaluationRoundId, totalScore }) => ({
    _id, judgeName: evaluatorId?.fullName, projectName: projectId?.title, roundName: evaluationRoundId?.roundName, totalScore,
    faculty: evaluatorId?.faculty || '',
  }));
};

const sponsorsStats = async ({ year }) => {
  const rows = await SponsorCompetition.find({ year: Number(year) })
    .select('sponsorId competitionId committedCash receivedCash inKindValue disbursementStatus')
    .populate('sponsorId', 'name').populate('competitionId', 'name').lean();
  return rows.map(({ _id, sponsorId, competitionId, committedCash, receivedCash, inKindValue, disbursementStatus }) => ({
    _id, sponsorName: sponsorId?.name, competitionName: competitionId?.name, committedCash, receivedCash,
    inKindValue, disbursementStatus, outstandingCash: outstandingCash(committedCash, receivedCash, disbursementStatus),
  }));
};

async function sponsorRanking({ year }) {
  const tiers = ['BRONZE', 'SILVER', 'GOLD', 'DIAMOND'];
  const rows = await SponsorCompetition.aggregate([
    { $match: { year: { $lte: Number(year) }, disbursementStatus: { $ne: 'CANCELLED' } } },
    { $group: { _id: '$sponsorId', years: { $addToSet: '$year' },
      receivedCash: { $sum: '$receivedCash' }, committedCash: { $sum: '$committedCash' },
      tierIndex: { $max: { $indexOfArray: [tiers, '$tier'] } } } },
    { $lookup: { from: 'sponsors', localField: '_id', foreignField: '_id', as: 'sponsor' } },
    { $unwind: '$sponsor' },
    { $sort: { receivedCash: -1, 'sponsor.name': 1, _id: 1 } },
    { $project: { sponsorName: '$sponsor.name', years: { $size: '$years' }, receivedCash: 1, committedCash: 1, tierIndex: 1 } },
  ]);
  return rows.map(({ tierIndex, ...row }) => ({ ...row, highestTier: tiers[tierIndex] ?? null }));
}

module.exports = { overviewStats, competitionsStats, studentsStats, mentorsStats, judgesStats, sponsorsStats, sponsorRanking, calcYoY };
