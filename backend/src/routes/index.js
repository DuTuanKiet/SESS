const express = require('express');
const mongoose = require('mongoose');

// --- Routes c?a nhánh FR05-FR08 (mentor, rubric, milestone, admin duy?t d? án) ---
const mentorRoutes = require('./mentorRoutes');
const rubricRoutes = require('./rubricRoutes');
const milestoneRoutes = require('./milestoneRoutes');
const feedbackRoutes = require('./feedbackRoutes');

// --- Routes c?a nhánh FR01-FR04 (auth, user, admin, project FR03/FR04) ---
const authRoutes = require('./authRoutes');
const userRoutes = require('./userRoutes');
const adminRoutes = require('./adminRoutes');
const adminEvaluationRoutes = require('./adminEvaluationRoutes');
const projectRoutes = require('./projectRoutes');
const judgeWhitelistRoutes = require('./judgeWhitelistRoutes');
const studentWhitelistRoutes = require('./studentWhitelistRoutes');
const cloudUploadRoutes = require('./cloudUploadRoutes');
const scoreOverrideRoutes = require('./scoreOverrideRoutes');
const emergencyJudgeReassignmentRoutes = require('./emergencyJudgeReassignmentRoutes');
const votingRoutes = require('./votingRoutes');
const newsRoutes = require('./newsRoutes');
const competitionRoutes = require('./competitionRoutes');
const notificationRoutes = require('./notificationRoutes');
const appealRoutes = require('./appealRoutes');
const siteContentRoutes = require('./siteContentRoutes');

// --- Routes vòng d?i nâng cao (Enterprise Edition) ---
const projectCancellationRoutes = require('./projectCancellationRoutes');
const projectHierarchyRoutes = require('./projectHierarchyRoutes');
const evaluationRoutes = require('./evaluationRoutes');
const evaluatorRoutes = require('./evaluatorRoutes');
const queueService = require('../services/queueService');

const statisticsRoutes = require('./statisticsRoutes');
const router = express.Router();

/** Health check c?a API v1 (liveness) */
router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'SESS API v1 dang ho?t d?ng bình thu?ng',
    data: { uptime: process.uptime(), timestamp: new Date().toISOString() },
  });
});

/** Readiness check - ki?m tra MongoDB + tr?ng thái h? t?ng queue/Redis */
router.get('/ready', async (_req, res) => {
  const dbState = mongoose.connection.readyState;
  const queueStatus = await queueService.getQueueStatus();
  // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
  if (dbState === 1) {
    res.status(200).json({
      success: true,
      message: 'S?n sàng ph?c v? request',
      data: {
        mongodb: 'connected',
        uptime: process.uptime(),
        redis: queueStatus.redisAvailable ? 'connected' : 'unavailable',
        queue: queueStatus.mode,
      },
    });
  } else {
    res.status(503).json({
      success: false,
      message: 'Chua s?n sàng - MongoDB chua k?t n?i',
      code: 'SERVICE_UNAVAILABLE',
      data: {
        mongodb: ['disconnected', 'connecting', 'disconnecting'][dbState] || 'unknown',
        redis: queueStatus.redisAvailable ? 'connected' : 'unavailable',
        queue: queueStatus.mode,
      },
    });
  }
});

// ---------------------------------------------------------------------------
// Nhánh FR05-FR08: mount ? root d? gi? nguyên URL g?c c?a nhánh
// (GET /mentors, /mentor-assignments..., /evaluation-rubrics..., /projects/:projectId/milestones...)
// ---------------------------------------------------------------------------
router.use('/', mentorRoutes);
router.use('/evaluation-rubrics', rubricRoutes);
router.use('/projects/:projectId/milestones', milestoneRoutes);
router.use('/projects/:projectId/feedbacks', feedbackRoutes);

// ---------------------------------------------------------------------------
// Nhánh FR01-FR04
// ---------------------------------------------------------------------------
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/admin/evaluations', adminEvaluationRoutes);
router.use('/admin', adminRoutes);
router.use('/admin/statistics', statisticsRoutes);
router.use('/admin', siteContentRoutes);
router.use('/admin/judge-whitelist', judgeWhitelistRoutes);
router.use('/admin/student-whitelist', studentWhitelistRoutes);
const catalogRoutes = require('./catalogRoutes');
const publicRoutes = require('./publicRoutes');
router.use('/admin/catalogs', catalogRoutes);
router.use('/cloud-upload', cloudUploadRoutes);
router.use('/score-overrides', scoreOverrideRoutes);
router.use('/emergency-judge-reassignments', emergencyJudgeReassignmentRoutes);
router.use('/public/votes', votingRoutes);
router.use('/public', publicRoutes);
router.use('/public', siteContentRoutes);
router.use('/news', newsRoutes);
router.use('/competitions', competitionRoutes);
router.use('/notifications', notificationRoutes);
router.use('/', appealRoutes);

// ---------------------------------------------------------------------------
// /projects: mount C? b? route (không trùng path nên không che nhau)
// Vòng d?i nâng cao PH?I du?c mount TRU?C projectRoutes vì có path tinh
// (/cancellation-requests) - n?u mount sau s? b? route GET /:id b?t m?t.
// ---------------------------------------------------------------------------
router.use('/projects', projectCancellationRoutes);
router.use('/projects', projectHierarchyRoutes);
router.use('/projects', evaluationRoutes);
router.use('/evaluator', evaluatorRoutes);
router.use('/projects', projectRoutes);

module.exports = router;
