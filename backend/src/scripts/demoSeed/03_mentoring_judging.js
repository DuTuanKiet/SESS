const mongoose = require('mongoose');
const MentorAssignment = require('../../models/MentorAssignment');
const ProjectMilestone = require('../../models/ProjectMilestone');
const MilestoneComment = require('../../models/MilestoneComment');
const AssignmentCancellationRequest = require('../../models/AssignmentCancellationRequest');
const HonorHistory = require('../../models/HonorHistory');
const JudgingCouncil = require('../../models/JudgingCouncil');
const HumanEvaluation = require('../../models/HumanEvaluation');
const ScoreOverride = require('../../models/ScoreOverride');
const Project = require('../../models/Project');
const { ASSIGNMENT_STATUS, MILESTONE_STATUS } = require('../../utils/constants');

async function seedMentoringJudging(ctx) {
  const { mentorUsers, mentorProfiles, judgeUsers, studentUsers, projects, competitions, rubricByType, now, dayMs, admin } = ctx;

  const sess2026Id = competitions.find(c => c.code === 'SESS-2026')._id;
  const round = (n) => ctx.rounds[`${sess2026Id}_${n}`];
  const round1 = round(1);
  const round2 = round(2);
  const round3 = round(3);

  const activeProjects = projects.filter(p =>
    [p.code].some(c => c.startsWith('SESS-2026') || c.startsWith('SESS-2025') || c.startsWith('SESS-CNTT'))
    && ['UNDER_MENTORSHIP', 'APPROVED', 'SUBMITTED', 'IN_REVIEW', 'COMPLETED'].includes(p.status));

  const assignments = [];
  for (let i = 0; i < Math.min(5, activeProjects.length); i++) {
    const proj = activeProjects[i];
    const mentor = mentorUsers[i];
    const assignment = await MentorAssignment.findOneAndUpdate(
      { projectId: proj._id, status: ASSIGNMENT_STATUS.ASSIGNED },
      {
        $setOnInsert: {
          projectId: proj._id,
          mentorId: mentor._id,
          assignedBy: admin._id,
          status: ASSIGNMENT_STATUS.ASSIGNED,
          assignedAt: new Date(now - 60 * dayMs),
          startedAt: new Date(now - 55 * dayMs),
          note: `Phân công cố vấn cho dự án ${proj.title}`,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    assignments.push(assignment);

    await Project.findByIdAndUpdate(proj._id, { $addToSet: { judges: mentor._id } });
  }

  const milestones = [];
  const milestoneTemplates = [
    { title: 'Khởi động & Lập kế hoạch chi tiết', desc: 'Xác định mục tiêu, phân công nhiệm vụ, lập lịch milestone', weeks: 0 },
    { title: 'Nghiên cứu & Thiết kế hệ thống', desc: 'Survey công nghệ, vẽ sơ đồ kiến trúc, chọn stack', weeks: 2 },
    { title: 'Phát triển Core Module (MVP)', desc: 'Code module chính, API core, database schema', weeks: 5 },
    { title: 'Tích hợp & Test end-to-end', desc: 'Nối các module, test tự động, sửa bug critical', weeks: 8 },
    { title: 'Triển khai Pilot & Thu thập phản hồi', desc: 'Deploy test, thu thập data từ user thật', weeks: 11 },
    { title: 'Hoàn thiện & Báo cáo cuối khóa', desc: 'Viết báo cáo, slide, video demo, chuẩn bị bảo vệ', weeks: 14 },
  ];

  for (const assignment of assignments) {
    const proj = activeProjects.find(p => p._id.toString() === assignment.projectId.toString());
    for (let mi = 0; mi < milestoneTemplates.length; mi++) {
      const tmpl = milestoneTemplates[mi];
      const startDate = new Date(now - 90 * dayMs + tmpl.weeks * 7 * dayMs);
      const dueDate = new Date(startDate.getTime() + 10 * dayMs);
      let status = MILESTONE_STATUS.PENDING;
      if (dueDate < new Date(now - 5 * dayMs)) status = MILESTONE_STATUS.COMPLETED;
      else if (dueDate < now) status = MILESTONE_STATUS.IN_PROGRESS;
      else if (startDate > now) status = MILESTONE_STATUS.PENDING;
      else status = MILESTONE_STATUS.IN_PROGRESS;

      const ms = await ProjectMilestone.findOneAndUpdate(
        { projectId: proj._id, title: tmpl.title },
        {
          $setOnInsert: {
            projectId: proj._id,
            createdBy: assignment.mentorId,
            title: tmpl.title,
            description: tmpl.desc,
            startDate,
            dueDate,
            status,
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );
      milestones.push(ms);
    }
  }

  const completedMilestones = milestones.filter(m => m.status === MILESTONE_STATUS.COMPLETED).slice(0, 10);
  for (const ms of completedMilestones) {
    const assignment = assignments.find(a => a.projectId.toString() === ms.projectId.toString());
    if (!assignment) continue;
    await MilestoneComment.findOneAndUpdate(
      { milestoneId: ms._id, createdBy: assignment.mentorId },
      {
        $setOnInsert: {
          milestoneId: ms._id,
          createdBy: assignment.mentorId,
          content: `Mốc "${ms.title}" đã hoàn thành tốt. Nhóm tuân thủ tiến độ, code sạch, tài liệu đầy đủ. Đề xuất: bổ sung unit test cho module auth và tối ưu query DB. Tiếp tục duy trì chất lượng ở mốc tới.`,
          isMentorComment: true,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }

  await AssignmentCancellationRequest.findOneAndUpdate(
    { mentorId: mentorUsers[0]._id, projectId: assignments[0].projectId },
    {
      $setOnInsert: {
        mentorId: mentorUsers[0]._id,
        projectId: assignments[0].projectId,
        reason: 'Cố vấn bị trùng lịch công tác dài hạn, xin nhờ Admin phân công lại.',
        status: 'pending',
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  const honorData = [
    { mentorIdx: 0, title: 'Giảng viên tiên tiến cấp Trường năm 2024', desc: 'Hướng dẫn 10+ dự án đạt giải cấp Trường, Quốc gia' },
    { mentorIdx: 1, title: 'Giáo viên xuất sắc cấp Bộ GD&ĐT 2023', desc: 'Đổi mới phương pháp giáo dục STEM, công bố 5 bài báo SCI' },
    { mentorIdx: 2, title: 'Nhà khoa học trẻ ĐBSCL 2024', desc: 'Nghiên cứu công nghệ sinh học ứng dụng trong nông nghiệp' },
  ];
  for (const h of honorData) {
    await HonorHistory.findOneAndUpdate(
      { mentorId: mentorUsers[h.mentorIdx]._id, title: h.title },
      { $setOnInsert: { mentorId: mentorUsers[h.mentorIdx]._id, title: h.title, description: h.desc, date: new Date(now - 100 * dayMs) } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }

  const council1 = await JudgingCouncil.findOneAndUpdate(
    { decisionNumber: '842/QD-DHKTCN', competitionId: projects.find(p => p.code === 'SESS-2026')._id, roundNumber: 3 },
    {
      $setOnInsert: {
        name: 'Hội đồng Công nghệ & Chuyển đổi số',
        decisionNumber: '842/QD-DHKTCN',
        competitionId: projects.find(p => p.code === 'SESS-2026')._id,
        roundNumber: 3,
        chairEmail: judgeUsers[0].email,
        secretaryEmail: judgeUsers[1].email,
        memberEmails: [judgeUsers[2].email, judgeUsers[3].email],
        status: 'ACTIVE',
        note: 'Chịu trách nhiệm chấm vòng Chung kết các dự án nhóm Công nghệ',
        createdBy: admin._id,
        updatedBy: admin._id,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  const council2 = await JudgingCouncil.findOneAndUpdate(
    { decisionNumber: '843/QD-DHKTCN', competitionId: projects.find(p => p.code === 'SESS-2026')._id, roundNumber: 2 },
    {
      $setOnInsert: {
        name: 'Hội đồng Nông nghiệp & Kinh tế Xanh',
        decisionNumber: '843/QD-DHKTCN',
        competitionId: projects.find(p => p.code === 'SESS-2026')._id,
        roundNumber: 2,
        chairEmail: judgeUsers[2].email,
        secretaryEmail: judgeUsers[3].email,
        memberEmails: [judgeUsers[4].email],
        status: 'ACTIVE',
        note: 'Chịu trách nhiệm chấm vòng Bán kết các dự án nhóm Nông nghiệp',
        createdBy: admin._id,
        updatedBy: admin._id,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  const sess2026Projects = projects.filter(p => p.code.startsWith('SESS-2026') && ['UNDER_MENTORSHIP', 'APPROVED', 'COMPLETED', 'EVALUATED'].includes(p.status));
  const rubric3 = rubricByType.PITCHING || Object.values(rubricByType)[0];
  const rubric2 = rubricByType.POSTER || Object.values(rubricByType)[1];
  const rubric1 = rubricByType.ARTICLE || Object.values(rubricByType)[2];

  const evaluations = [];
  const scorePatterns = {
    high: () => 8.5 + Math.random() * 1.0,
    mid: () => 7.0 + Math.random() * 0.9,
    low: () => 5.5 + Math.random() * 1.2,
  };

  async function createEvaluation(project, roundDoc, evaluator, rubric, pattern) {
    const criteria = rubric.criteria || [];
    const scores = criteria.map(c => ({
      criterionId: c._id,
      score: Math.min(c.maxScore, Math.max(c.minScore, pattern() * (c.maxScore / 10))),
      comment: pattern() >= 8 ? 'Xuất sắc, đạt tiêu chí vượt trội' : pattern() >= 7 ? 'Đạt yêu cầu, có chỗ cải thiện' : 'Chưa đạt, cần bổ sung lớn',
    }));
    const totalScore = scores.reduce((s, sc) => s + sc.score, 0);
    const maxTotal = rubric.maxTotalScore || 100;
    const normalized = (totalScore / maxTotal) * 10;

    return HumanEvaluation.findOneAndUpdate(
      { evaluationRoundId: roundDoc._id, projectId: project._id, evaluatorId: evaluator._id },
      {
        $setOnInsert: {
          evaluationRoundId: roundDoc._id,
          projectId: project._id,
          evaluatorId: evaluator._id,
          rubricVersionId: rubric._id,
          scores,
          totalScore,
          generalFeedback: normalized >= 8 ? 'Dự án xuất sắc, khuyến nghị giải cao' : normalized >= 7 ? 'Dự án tốt, cần hoàn thiện một số khía cạnh' : 'Dự án chưa đạt kỳ vọng, cần nỗ lực lớn hơn',
          status: 'SUBMITTED',
          submittedAt: new Date(now - Math.random() * 10 * dayMs),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }

  let evalCount = 0;
  for (const proj of sess2026Projects) {
    const evaluators = [judgeUsers[evalCount % judgeUsers.length], judgeUsers[(evalCount + 1) % judgeUsers.length], judgeUsers[(evalCount + 2) % judgeUsers.length]];
    const pattern = evalCount === 0 ? scorePatterns.high : evalCount === 1 ? scorePatterns.mid : evalCount === 2 ? scorePatterns.low : scorePatterns.mid;

    if (round1 && rubric1) { const e = await createEvaluation(proj, round1, evaluators[0], rubric1, pattern); evaluations.push(e); }
    if (round2 && rubric2) { const e = await createEvaluation(proj, round2, evaluators[1], rubric2, pattern); evaluations.push(e); }
    if (round3 && rubric3) { const e = await createEvaluation(proj, round3, evaluators[2], rubric3, pattern); evaluations.push(e); }
    evalCount++;
  }

  const judgeWithPending = judgeUsers[4];
  const pendingProjects = sess2026Projects.slice(-2);
  for (const proj of pendingProjects) {
    if (round3 && rubric3) {
      await HumanEvaluation.findOneAndUpdate(
        { evaluationRoundId: round3._id, projectId: proj._id, evaluatorId: judgeWithPending._id },
        { $setOnInsert: { evaluationRoundId: round3._id, projectId: proj._id, evaluatorId: judgeWithPending._id, rubricVersionId: rubric3._id, scores: [], totalScore: 0, generalFeedback: '', status: 'DRAFT', submittedAt: null } },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );
    }
  }

  const firstProj = sess2026Projects[0];
  const firstEval = await HumanEvaluation.findOne({ projectId: firstProj._id, evaluationRoundId: round3._id });
  if (firstEval && rubric3 && rubric3.criteria.length > 0) {
    const crit = rubric3.criteria[0];
    await ScoreOverride.findOneAndUpdate(
      { rubricId: rubric3._id, criterionId: crit._id, projectId: firstProj._id, evaluationId: firstEval._id, status: 'APPLIED' },
      {
        $setOnInsert: {
          rubricId: rubric3._id,
          criterionId: crit._id,
          criterionName: crit.name,
          projectId: firstProj._id,
          evaluationId: firstEval._id,
          evaluatorId: firstEval.evaluatorId,
          originalScore: firstEval.scores[0]?.score || 8,
          overriddenScore: Math.min(crit.maxScore, (firstEval.scores[0]?.score || 8) + 1.5),
          overridePoints: 1.5,
          maxOverridePoints: 2,
          reason: 'Điều chỉnh tăng 1.5 điểm do tiêu chí "Khả năng triển khai" được thể hiện rõ qua demo thực tế tại vòng chấm.',
          overriddenBy: admin._id,
          overriddenAt: new Date(now - 2 * dayMs),
          status: 'APPLIED',
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }

  ctx.assignments = assignments;
  ctx.milestones = milestones;
  ctx.councils = [council1, council2];
  ctx.evaluations = evaluations;

  console.log('[03_mentoring_judging] Completed');
  return ctx;
}

module.exports = { seedMentoringJudging };
