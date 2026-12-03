const Competition = require('../models/Competition');
const Project = require('../models/Project');
const ProjectVote = require('../models/ProjectVote');
const EvaluationRound = require('../models/EvaluationRound');
const HumanEvaluation = require('../models/HumanEvaluation');

const round2 = (n) => Math.round((n || 0) * 100) / 100;

const CATEGORY_VI = {
  'AGRI': 'Nông nghiệp công nghệ cao',
  'TECH': 'Công nghệ thông tin',
  'IT_AI': 'Công nghệ thông tin',
  'ECOM': 'Thương mại điện tử',
  'EDU': 'Giáo dục',
  'ENV_TOUR': 'Môi trường & Du lịch',
};

const categoryVi = (code) => CATEGORY_VI[String(code || '').trim().toUpperCase()] || String(code || '').trim() || 'Lĩnh vực đang cập nhật';

const listResults = async (req, res, next) => {
  try {
    // Express 5: req.query là getter, KHÔNG được gán đè. Đọc trực tiếp từ params/query.
    const competitionId = req.params.competitionId || req.query.competitionId;
    const competitions = await Competition.find({ isPublic: true }).sort({ createdAt: -1 }).limit(20).lean();
    const selectedId = competitionId;
    let selected = selectedId ? competitions.find((c) => String(c._id) === String(selectedId)) : null;
    if (!selected) selected = competitions.find((c) => c.status === 'COMPLETED') || competitions[0] || null;

    const publishedRound = selected ? await EvaluationRound.findOne({ competitionId: String(selected._id), isPublished: true }).sort({ publishedAt: -1, roundNumber: -1, _id: -1 }).lean() : null;
    const published = selected && (selected.status === 'COMPLETED' || Boolean(publishedRound));
    const projects = published && selected
      ? await Project.find({ competitionId: selected._id, status: { $ne: 'DRAFT' } })
        .select('code title name category field leaderInfo.fullName award').lean()
      : [];
    const projectIds = projects.map((p) => p._id);
    const voteCounts = published && selected
      ? await ProjectVote.aggregate([{ $match: { projectId: { $in: projectIds } } }, { $group: { _id: '$projectId', count: { $sum: 1 } } }])
      : [];

    const scores = publishedRound && projectIds.length
      ? await HumanEvaluation.aggregate([
        { $match: { evaluationRoundId: publishedRound._id, projectId: { $in: projectIds }, status: 'SUBMITTED' } },
        { $group: { _id: '$projectId', average: { $avg: '$totalScore' } } },
      ])
      : [];
    const scoreMap = new Map(scores.filter((row) => row.average != null)
      .map((row) => [String(row._id), round2(row.average)]));
    const voteMap = new Map(voteCounts.map((v) => [String(v._id), v.count]));
    const winners = published ? projects.map((p) => ({
      projectId: p._id,
      projectCode: p.code || '',
      title: p.title || p.name || '',
      projectName: p.title || p.name || '',
      category: categoryVi(p.category || p.field),
      teamName: p.leaderInfo?.fullName || '',
      leaderName: p.leaderInfo?.fullName || '',
      award: p.award?.prizeName || '',
      awardName: p.award?.rank || p.award?.prizeName || '',
      rank: p.award?.rank || '',
      finalScore: scoreMap.get(String(p._id)) ?? null,
      voteCount: voteMap.get(String(p._id)) || 0,
    })).sort((a, b) => {
      const rankA = parseInt(a.rank) || 999;
      const rankB = parseInt(b.rank) || 999;
      if (rankA !== rankB) return rankA - rankB;
      if (b.finalScore !== a.finalScore) return (b.finalScore ?? -1) - (a.finalScore ?? -1);
      return b.voteCount - a.voteCount;
    }) : [];

    const votingLeaderboard = projects.map((p) => ({
      projectId: p._id,
      projectName: p.title || p.name || '',
      category: categoryVi(p.category || p.field),
      voteCount: voteMap.get(String(p._id)) || 0,
    }));
    const mostVotedProject = votingLeaderboard.reduce((a, b) => (b.voteCount > (a?.voteCount || 0) ? b : a), null);

    res.status(200).json({
      success: true,
      data: {
        competitions: competitions.map((c) => ({ id: c._id, name: c.name, code: c.code, status: c.status, isPublic: c.isPublic, resultAnnouncedAt: c.resultAnnouncedAt })),
        selected: selected ? { id: selected._id, name: selected.name, code: selected.code, status: selected.status, resultAnnouncedAt: selected.resultAnnouncedAt } : null,
        isResultsPublished: !!published,
        resultAnnouncedAt: selected?.resultAnnouncedAt || null,
        winners,
        votingLeaderboard,
        mostVotedProject,
        summary: {
          totalProjects: projects.length,
          totalVotes: voteCounts.reduce((s, v) => s + v.count, 0),
          announcedAt: selected?.resultAnnouncedAt || null,
        },
      },
    });
  } catch (e) { next(e); }
};

const getResultByCompetition = async (req, res, next) => {
  return listResults(req, res, next);
};

module.exports = { listResults, getResultByCompetition };
