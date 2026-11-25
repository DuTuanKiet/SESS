const mongoose = require('mongoose');
const Competition = require('../models/Competition');
const Project = require('../models/Project');
const ProjectVote = require('../models/ProjectVote');
const EvaluationSubmission = require('../models/EvaluationSubmission');

const round2 = (n) => Math.round((n || 0) * 100) / 100;

const listResults = async (req, res, next) => {
  try {
    const competitions = await Competition.find({ isPublic: true }).sort({ createdAt: -1 }).limit(20).lean();
    const selectedId = req.query.competitionId;
    let selected = selectedId ? competitions.find((c) => String(c._id) === String(selectedId)) : null;
    if (!selected) selected = competitions.find((c) => c.status === 'COMPLETED') || competitions[0] || null;

    const published = selected && selected.status === 'COMPLETED';
    const voteCounts = published && selected
      ? await ProjectVote.aggregate([{ $group: { _id: '$projectId', count: { $sum: 1 } } }])
      : [];
    const voteMap = new Map(voteCounts.map((v) => [String(v._id), v.count]));

    const projects = published && selected
      ? await Project.find({ competitionId: String(selected._id) }).lean()
      : selected ? await Project.find({ competitionId: String(selected._id) }).lean() : [];

    const winners = published ? projects.map((p) => ({
      projectId: p._id,
      projectCode: p.code || p.code,
      projectName: p.title || p.name,
      category: p.category || p.field,
      teamName: p.leaderInfo?.fullName || '',
      award: p.award?.prizeName || '',
      rank: p.award?.rank || '',
      finalScore: round2(0),
      voteCount: voteMap.get(String(p._id)) || 0,
    })) : [];

    const votingLeaderboard = projects.map((p) => ({ projectId: p._id, projectName: p.title || p.name, voteCount: voteMap.get(String(p._id)) || 0 }));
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
  req.query.competitionId = req.params.competitionId;
  return listResults(req, res, next);
};

module.exports = { listResults, getResultByCompetition };
