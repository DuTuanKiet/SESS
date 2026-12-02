const Competition = require('../models/Competition');
const Project = require('../models/Project');
const User = require('../models/User');
const MentorAssignment = require('../models/MentorAssignment');
const HumanEvaluation = require('../models/HumanEvaluation');
const SponsorCompetition = require('../models/SponsorCompetition');
const { calcYoY } = require('../utils/yoyHelper');

const distinctIds = (arr) => [...new Set(arr.map((x) => String(x)))];

const yearRange = (y) => ({ $gte: new Date(Date.UTC(y, 0, 1)), $lt: new Date(Date.UTC(y + 1, 0, 1)) });

const overviewStats = async ({ year, compareYear }) => {
  const y = Number(year); const cy = Number(compareYear);
  const curCompFilter = { $or: [{ registrationOpenAt: yearRange(y) }, { registrationOpenAt: null, season: new RegExp('^' + y) }, { registrationOpenAt: null, season: { $exists: false }, createdAt: yearRange(y) }] };
  const prevCompFilter = { $or: [{ registrationOpenAt: yearRange(cy) }, { registrationOpenAt: null, season: new RegExp('^' + cy) }, { registrationOpenAt: null, season: { $exists: false }, createdAt: yearRange(cy) }] };
  const curComps = await Competition.countDocuments(curCompFilter);
  const prevComps = await Competition.countDocuments(prevCompFilter);

  const curProjects = await Project.find({ createdAt: yearRange(y) }).select('ownerId').lean();
  const prevProjects = await Project.find({ createdAt: yearRange(cy) }).select('ownerId').lean();
  const curStudents = distinctIds(curProjects.map((p) => p.ownerId)).length;
  const prevStudents = distinctIds(prevProjects.map((p) => p.ownerId)).length;

  const curMentorAssigns = await MentorAssignment.countDocuments({ createdAt: yearRange(y), status: 'ASSIGNED' });
  const prevMentorAssigns = await MentorAssignment.countDocuments({ createdAt: yearRange(cy), status: 'ASSIGNED' });

  const curEval = await HumanEvaluation.countDocuments({ $or: [{ submittedAt: yearRange(y) }, { submittedAt: null, createdAt: yearRange(y) }], status: 'SUBMITTED' });
  const prevEval = await HumanEvaluation.countDocuments({ $or: [{ submittedAt: yearRange(cy) }, { submittedAt: null, createdAt: yearRange(cy) }], status: 'SUBMITTED' });

  const curSponsor = await SponsorCompetition.aggregate([{ $match: { year: y } }, { $group: { _id: null, committed: { $sum: '$committedCash' }, received: { $sum: '$receivedCash' }, inKind: { $sum: '$inKindValue' } } }]);
  const prevSponsor = await SponsorCompetition.aggregate([{ $match: { year: cy } }, { $group: { _id: null, committed: { $sum: '$committedCash' }, received: { $sum: '$receivedCash' }, inKind: { $sum: '$inKindValue' } } }]);
  const curC = curSponsor[0]?.committed || 0;
  const prevC = prevSponsor[0]?.committed || 0;
  const curR = curSponsor[0]?.received || 0;
  const prevR = prevSponsor[0]?.received || 0;

  const curMentorIds = await MentorAssignment.distinct('mentorId', { createdAt: yearRange(y), status: 'ASSIGNED' });
  const curJudgeIds = await HumanEvaluation.distinct('evaluatorId', { $or: [{ submittedAt: yearRange(y) }, { submittedAt: null, createdAt: yearRange(y) }], status: 'SUBMITTED' });
  const curMentorSet = new Set(curMentorIds.map((x) => String(x)));
  const dualRoleCount = curJudgeIds.map(String).filter((id) => curMentorSet.has(id)).length;

  return {
    competitions: calcYoY(curComps, prevComps),
    students: calcYoY(curStudents, prevStudents),
    mentorAssignments: calcYoY(curMentorAssigns, prevMentorAssigns),
    evaluations: calcYoY(curEval, prevEval),
    committedCash: calcYoY(curC, prevC),
    receivedCash: calcYoY(curR, prevR),
    inKindValue: calcYoY(curSponsor[0]?.inKind || 0, prevSponsor[0]?.inKind || 0),
    dualRoleCount,
  };
};

const competitionsStats = async ({ year }) => {
  const y = Number(year);
  return Competition.find({ $or: [{ registrationOpenAt: yearRange(y) }, { registrationOpenAt: null, season: new RegExp('^' + y) }, { registrationOpenAt: null, season: { $exists: false }, createdAt: yearRange(y) }] }).lean();
};
const studentsStats = async ({ year }) => Project.find({ createdAt: yearRange(Number(year)) }).lean();
const mentorsStats = async ({ year }) => MentorAssignment.find({ createdAt: yearRange(Number(year)), status: 'ASSIGNED' }).lean();
const judgesStats = async ({ year }) => HumanEvaluation.find({ $or: [{ submittedAt: yearRange(Number(year)) }, { submittedAt: null, createdAt: yearRange(Number(year)) }], status: 'SUBMITTED' }).lean();
const sponsorsStats = async ({ year }) => SponsorCompetition.find({ year: Number(year) }).lean();

module.exports = { overviewStats, competitionsStats, studentsStats, mentorsStats, judgesStats, sponsorsStats };

module.exports = { overviewStats, competitionsStats, studentsStats, mentorsStats, judgesStats, sponsorsStats, calcYoY };
