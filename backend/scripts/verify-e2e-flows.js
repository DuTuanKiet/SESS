#!/usr/bin/env node
'use strict';
/* eslint-disable no-console */

/**
 * verify-e2e-flows.js
 * Kịch bản kiểm thử tích hợp End-to-End thực tế qua HTTP thật.
 * - Nạp trực tiếp backend/src/app, lắng nghe trên cổng tạm (port 0).
 * - Nối cơ sở dữ liệu sess_db (theo MONGO_URI trong .env).
 * - Gọi thật toàn bộ luồng nghiệp vụ 5 vai trò: Public, Student, Admin, Mentor, Judge.
 * - Mọi tài nguyên tạo ra mang tiền tố __qa_e2e__ và được xóa sạch trong khối finally.
 */

// ========== 1. GHI ĐÈ ENV TRƯỚC KHI require app/config (dotenv KHÔNG ghi đè biến đã có) ==========
process.env.NODE_ENV = 'development';
process.env.RECAPTCHA_ENABLED = 'false'; // bỏ qua reCAPTCHA cho gọi kiểm thử tự động
process.env.RATE_LIMIT_API_MAX = '1000000';
process.env.RATE_LIMIT_AUTH_MAX = '1000000';
process.env.EXPOSE_OTP_IN_DEV = 'true';
process.env.REDIS_QUEUE_ENABLED = 'false'; // tránh phụ thuộc Redis khi chạy kiểm thử
// MONGO_URI giữ nguyên từ .env => mongodb://127.0.0.1:27017/sess_db

const mongoose = require('mongoose');
const { connectDatabase, disconnectDatabase } = require('../src/config/database');
const app = require('../src/app');
const tokenService = require('../src/services/tokenService');

const {
  USER_ROLES,
  USER_STATUS,
  PROJECT_STATUS,
  RUBRIC_STATUS,
  MILESTONE_STATUS,
  ASSIGNMENT_STATUS,
} = require('../src/utils/constants');

// Models
const User = require('../src/models/User');
const Project = require('../src/models/Project');
const ProjectMember = require('../src/models/ProjectMember');
const ProjectRevision = require('../src/models/ProjectRevision');
const VotingCampaign = require('../src/models/VotingCampaign');
const Competition = require('../src/models/Competition');
const CatalogItem = require('../src/models/CatalogItem');
const ProjectVote = require('../src/models/ProjectVote');
const EvaluationRound = require('../src/models/EvaluationRound');
const EvaluationRubric = require('../src/models/EvaluationRubric');
const HumanEvaluation = require('../src/models/HumanEvaluation');
const ProjectMilestone = require('../src/models/ProjectMilestone');
const MentorAssignment = require('../src/models/MentorAssignment');
const Mentor = require('../src/models/Mentor');
const ProjectFeedback = require('../src/models/ProjectFeedback');
const JudgeWhitelist = require('../src/models/JudgeWhitelist');
const AuditLog = require('../src/models/AuditLog');
const Notification = require('../src/models/Notification');
const EmailLog = require('../src/models/EmailLog');

const PREFIX = '__qa_e2e__';
const BASE = '/api/v1';

const results = [];
let server;
let baseUrl;
const created = {
  users: [],
  projects: [],
  projectMembers: [],
  projectRevisions: [],
  campaigns: [],
  competitions: [],
  catalogs: [],
  votes: [],
  rounds: [],
  rubrics: [],
  milestones: [],
  assignments: [],
  feedbacks: [],
  mentorProfiles: [],
  judgeWhitelists: [],
};

const pad = (n) => String(n).padStart(2, '0');
const toISOOffset = (d) => d.toISOString();

const nowPlus = (minutes) => new Date(Date.now() + minutes * 60000);
const nowMinus = (minutes) => new Date(Date.now() - minutes * 60000);

const test = async (name, fn) => {
  try {
    await fn();
    results.push({ name, status: 'PASS' });
    console.log(`  [PASS] ${name}`);
  } catch (error) {
    results.push({ name, status: 'FAIL', reason: error.message });
    console.log(`  [FAIL] ${name} -> ${error.message}`);
  }
};

const assert = (condition, message) => {
  if (!condition) throw new Error(message || 'Assertion failed');
};

const assertEqual = (actual, expected, message) => {
  if (actual !== expected) {
    throw new Error(`${message || 'Giá trị không khớp'}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
};

const assertContains = (haystack, needle, message) => {
  if (!haystack || !haystack.includes(needle)) {
    throw new Error(`${message || 'Không chứa'}: haystack=${JSON.stringify(haystack)}, needle=${JSON.stringify(needle)}`);
  }
};

/** Gọi thật qua HTTP (fetch). */
const api = async (method, path, { token, body, query } = {}) => {
  const url = new URL(`${baseUrl}${path}`);
  if (query) {
    for (const [k, v] of Object.entries(query)) url.searchParams.set(k, String(v));
  }
  const headers = { 'content-type': 'application/json' };
  if (token) headers.authorization = `Bearer ${token}`;
  const res = await fetch(url.toString(), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json = null;
  let text = null;
  try {
    text = await res.text();
    try { json = JSON.parse(text); } catch { /* body không phải JSON */ }
  } catch {
    // body không phải JSON
  }
  return { status: res.status, headers: res.headers, body: json, text, ok: res.ok };
};

const expectStatus = async (label, fn, expectedStatus) => {
  const res = await fn();
  assertEqual(res.status, expectedStatus, `${label} (status ${res.status})`);
  return res;
};

/** Cấp cặp JWT thật qua tokenService (tương đương luồng đăng nhập thực). */
const authFor = async (user) => {
  const tokens = await tokenService.issueTokens(user, { userAgent: 'verify-e2e/1.0', ip: '127.0.0.1' });
  return tokens;
};

/** Tạo tài khoản test trực tiếp trong DB (bỏ qua luồng OTP/whitelist). */
const seedUser = async ({ email, password = 'QaE2e@123456', role = USER_ROLES.STUDENT, fullName, studentId, extra = {} }) => {
  const user = new User({
    email,
    password,
    role,
    systemRole: role,
    fullName: fullName || email,
    studentId: studentId || `QA${Date.now()}`,
    status: USER_STATUS.ACTIVE,
    isEmailVerified: true,
    ...extra,
  });
  await user.save();
  created.users.push(user._id);
  return user;
};

const cleanup = async () => {
  console.log('\n[CLEANUP] Đang dọn sạch dữ liệu test mang tiền tố __qa_e2e__ ...');
  const userIds = created.users.map((id) => String(id));
  const projectIds = created.projects.map((id) => String(id));
  const userIdFilter = { $in: userIds };
  const projectIdFilter = { $in: projectIds };

  // Xóa theo ID đã theo dõi (không gây lỗi nếu không tồn tại)
  const safeDeleteMany = async (model, filter) => {
    try {
      await model.deleteMany(filter).catch(() => {});
    } catch {
      // bỏ qua
    }
  };
  const safeDeleteOne = async (model, id) => {
    try {
      if (!id) return;
      await model.deleteOne({ _id: id }).catch(() => {});
    } catch {
      // bỏ qua
    }
  };

  // Thứ tự quan trọng: xóa dự án trước danh mục (danh mục chặn xóa nếu dự án đang dùng mã)
  await safeDeleteMany(ProjectVote, { _id: { $in: created.votes.map(String).filter(Boolean) } });
  await safeDeleteMany(ProjectFeedback, { _id: { $in: created.feedbacks.map(String).filter(Boolean) } });
  await safeDeleteMany(ProjectMilestone, { _id: { $in: created.milestones.map(String).filter(Boolean) } });
  await safeDeleteMany(MentorAssignment, { _id: { $in: created.assignments.map(String).filter(Boolean) } });
  await safeDeleteMany(HumanEvaluation, { _id: { $in: created.assignments.map(String).filter(Boolean) } });
  await safeDeleteMany(EvaluationRound, { _id: { $in: created.rounds.map(String).filter(Boolean) } });
  await safeDeleteMany(EvaluationRubric, { _id: { $in: created.rubrics.map(String).filter(Boolean) } });
  await safeDeleteMany(ProjectRevision, { projectId: projectIdFilter });
  await safeDeleteMany(ProjectMember, { projectId: projectIdFilter });
  await safeDeleteMany(Project, { _id: projectIdFilter });
  await safeDeleteMany(VotingCampaign, { _id: { $in: created.campaigns.map(String).filter(Boolean) } });
  await safeDeleteMany(Competition, { _id: { $in: created.competitions.map(String).filter(Boolean) } });
  await safeDeleteMany(CatalogItem, { _id: { $in: created.catalogs.map(String).filter(Boolean) } });
  await safeDeleteMany(Mentor, { userId: userIdFilter });
  await safeDeleteMany(User, { _id: userIdFilter });
  await safeDeleteMany(JudgeWhitelist, { _id: { $in: created.judgeWhitelists.map(String).filter(Boolean) } });

  // Sweep an toàn theo tiền tố (phòng trường hợp dữ liệu lẻ không được theo dõi)
  const prefixRx = new RegExp(`^${PREFIX}`, 'i');
  try {
    await User.deleteMany({ email: prefixRx }).catch(() => {});
    await Project.deleteMany({ $or: [{ title: prefixRx }, { name: prefixRx }] }).catch(() => {});
    await VotingCampaign.deleteMany({ $or: [{ title: prefixRx }, { slug: prefixRx }] }).catch(() => {});
    await Competition.deleteMany({ $or: [{ code: new RegExp(`^${PREFIX.toUpperCase()}`, 'i') }, { name: prefixRx }] }).catch(() => {});
    await CatalogItem.deleteMany({ $or: [{ code: new RegExp(`^${PREFIX.toUpperCase()}`, 'i') }, { name: prefixRx }] }).catch(() => {});
    await EvaluationRound.deleteMany({ roundName: prefixRx }).catch(() => {});
    await EvaluationRubric.deleteMany({ name: prefixRx }).catch(() => {});
    await ProjectMilestone.deleteMany({ title: prefixRx }).catch(() => {});
    await ProjectVote.deleteMany({ option: prefixRx }).catch(() => {});
    await JudgeWhitelist.deleteMany({ email: prefixRx }).catch(() => {});
    await AuditLog.deleteMany({ actorId: userIdFilter }).catch(() => {});
    await Notification.deleteMany({ $or: [{ recipientId: userIdFilter }, { relatedProjectId: projectIdFilter }] }).catch(() => {});
    await EmailLog.deleteMany({ $or: [{ recipient: prefixRx }, { recipients: prefixRx }] }).catch(() => {});
  } catch {
    // sweepBestEffort
  }

  console.log('[CLEANUP] Đã dọn xong.');
};

const main = async () => {
  console.log('============================================================');
  console.log(' SESS Backend - Kiểm thử tích hợp End-to-End (5 vai trò)');
  console.log('============================================================');

  await connectDatabase();
  console.log(`MongoDB: ${mongoose.connection.name}`);

  // Khởi động app trên cổng tạm
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  baseUrl = `http://127.0.0.1:${port}${BASE}`;
  console.log(`API base: ${baseUrl}\n`);

  try {
    // ------------------------------------------------------------------
    // Seed tài khoản vai trò (mọi email mang tiền tố __qa_e2e__)
    // ------------------------------------------------------------------
    const admin = await seedUser({
      email: `${PREFIX}admin@qa.test`,
      password: 'QaE2eAdmin@123456',
      role: USER_ROLES.ADMIN,
      fullName: 'QA E2E Admin',
    });
    const student = await seedUser({
      email: `${PREFIX}student@qa.test`,
      password: 'QaE2eStudent@123456',
      role: USER_ROLES.STUDENT,
      fullName: 'QA E2E Student',
      studentId: 'QAE2E001',
    });
    const mentor = await seedUser({
      email: `${PREFIX}mentor@qa.test`,
      password: 'QaE2eMentor@123456',
      role: USER_ROLES.MENTOR,
      fullName: 'QA E2E Mentor',
    });
    const judge = await seedUser({
      email: `${PREFIX}judge@qa.test`,
      password: 'QaE2eJudge@123456',
      role: USER_ROLES.JUDGE,
      fullName: 'QA E2E Judge',
      extra: { isJudgeApproved: true },
    });

    const adminAuth = await authFor(admin);
    const studentAuth = await authFor(student);
    const mentorAuth = await authFor(mentor);
    const judgeAuth = await authFor(judge);

    // ------------------------------------------------------------------
    // LUỒNG 1: Public & Catalogs & Competitions & News
    // ------------------------------------------------------------------
    await test('Luồng1 - GET /competitions (200)', async () => {
      const res = await api('GET', '/competitions');
      assertEqual(res.status, 200, 'GET /competitions');
    });

    await test('Luồng1 - GET /competitions/stats (200)', async () => {
      const res = await api('GET', '/competitions/stats');
      assertEqual(res.status, 200, 'GET /competitions/stats');
    });

    await test('Luồng1 - GET /news (200)', async () => {
      const res = await api('GET', '/news');
      assertEqual(res.status, 200, 'GET /news');
    });

    await test('Luồng1 - GET /public/votes (200)', async () => {
      const res = await api('GET', '/public/votes');
      assertEqual(res.status, 200, 'GET /public/votes');
    });

    await test('Luồng1 - GET /public/votes/leaderboard (200)', async () => {
      const res = await api('GET', '/public/votes/leaderboard');
      assertEqual(res.status, 200, 'GET /public/votes/leaderboard');
    });

    // ------------------------------------------------------------------
    // LUỒNG 2: Auth & Role Protection
    // ------------------------------------------------------------------
    await test('Luồng2 - GET /admin/* chặn 401 khi không token', async () => {
      const res = await api('GET', '/admin/dashboard/summary');
      assertEqual(res.status, 401, 'GET /admin/dashboard/summary no token');
    });

    await test('Luồng2 - GET /admin/* chặn 403 khi token của student', async () => {
      const res = await api('GET', '/admin/dashboard/summary', { token: studentAuth.accessToken });
      assertEqual(res.status, 403, 'GET /admin/dashboard/summary student token');
    });

    await test('Luồng2 - GET /auth/me hoạt động đúng (admin)', async () => {
      const res = await api('GET', '/auth/me', { token: adminAuth.accessToken });
      assertEqual(res.status, 200, 'GET /auth/me admin');
      assert(res.body && res.body.data, 'GET /auth/me trả về data');
      assertEqual(res.body.data.email, admin.email, 'GET /auth/me email');
    });

    await test('Luồng2 - POST /auth/refresh-token hoạt động đúng (admin)', async () => {
      const res = await api('POST', '/auth/refresh-token', { body: { refreshToken: adminAuth.refreshToken } });
      assertEqual(res.status, 200, 'POST /auth/refresh-token admin');
      assert(res.body && res.body.data && res.body.data.tokens && res.body.data.tokens.accessToken, 'refresh-token trả về accessToken mới');
    });

    // ------------------------------------------------------------------
    // LUỒNG 3: Admin Core CRUD
    // ------------------------------------------------------------------
    await test('Luồng3 - GET /admin/dashboard/summary (admin)', async () => {
      const res = await api('GET', '/admin/dashboard/summary', { token: adminAuth.accessToken });
      assertEqual(res.status, 200, 'GET /admin/dashboard/summary admin');
    });

    // CatalogItem CRUD
    let catalogItemId;
    await test('Luồng3 - POST /admin/catalogs/project-categories tạo CatalogItem (201)', async () => {
      const res = await api('POST', '/admin/catalogs/project-categories', {
        token: adminAuth.accessToken,
        body: { type: 'PROJECT_CATEGORY', code: `${PREFIX.toUpperCase()}CAT`, name: `${PREFIX} Danh muc QA`, description: 'Danh mục kiểm thử E2E' },
      });
      assertEqual(res.status, 201, 'POST catalog');
      assert(res.body && res.body.data && res.body.data._id, 'CatalogItem trả về _id');
      catalogItemId = String(res.body.data._id);
      created.catalogs.push(catalogItemId);
    });

    await test('Luồng3 - GET /admin/catalogs/project-categories (200)', async () => {
      const res = await api('GET', '/admin/catalogs/project-categories', { token: adminAuth.accessToken });
      assertEqual(res.status, 200, 'GET catalog list');
    });

    await test('Luồng3 - PUT /admin/catalogs/project-categories/:id cập nhật (200)', async () => {
      const res = await api('PUT', `/admin/catalogs/project-categories/${catalogItemId}`, {
        token: adminAuth.accessToken,
        body: { name: `${PREFIX} Danh muc QA (cap nhat)`, description: 'Da cap nhat' },
      });
      assertEqual(res.status, 200, 'PUT catalog');
    });

    // Competition CRUD
    let competitionId;
    await test('Luồng3 - POST /admin/competitions tạo Cuoc thi (201)', async () => {
      const res = await api('POST', '/admin/competitions', {
        token: adminAuth.accessToken,
        body: {
          code: `${PREFIX.toUpperCase()}COMP`,
          name: `${PREFIX} Cuoc thi QA`,
          season: '2026-2027',
          description: 'Cuoc thi kiem thu E2E',
          status: 'DRAFT',
          isPublic: true,
        },
      });
      assertEqual(res.status, 201, 'POST competition');
      assert(res.body && res.body.data && res.body.data._id, 'Competition trả về _id');
      competitionId = String(res.body.data._id);
      created.competitions.push(competitionId);
    });

    await test('Luồng3 - PATCH /admin/competitions/:id/status đổi trạng thái (200)', async () => {
      const res = await api('PATCH', `/admin/competitions/${competitionId}/status`, {
        token: adminAuth.accessToken,
        body: { status: 'UPCOMING', reason: 'Cap nhat trang thai kiem thu E2E' },
      });
      assertEqual(res.status, 200, 'PATCH competition status');
    });

    await test('Luồng3 - GET /admin/users (200)', async () => {
      const res = await api('GET', '/admin/users', { token: adminAuth.accessToken });
      assertEqual(res.status, 200, 'GET /admin/users');
    });

    await test('Luồng3 - GET /admin/projects (200)', async () => {
      const res = await api('GET', '/admin/projects', { token: adminAuth.accessToken });
      assertEqual(res.status, 200, 'GET /admin/projects');
    });

    await test('Luồng3 - GET /admin/mentors (200)', async () => {
      const res = await api('GET', '/admin/mentors', { token: adminAuth.accessToken });
      assertEqual(res.status, 200, 'GET /admin/mentors');
    });

    await test('Luồng3 - GET /admin/audit-logs (200)', async () => {
      const res = await api('GET', '/admin/audit-logs', { token: adminAuth.accessToken });
      assertEqual(res.status, 200, 'GET /admin/audit-logs');
    });

    await test('Luồng3 - GET /admin/audit-logs/export (200, header CSV)', async () => {
      const res = await api('GET', '/admin/audit-logs/export', { token: adminAuth.accessToken });
      assertEqual(res.status, 200, 'GET /admin/audit-logs/export');
      const contentType = String(res.headers.get('content-type') || '');
      assert(contentType.includes('text/csv'), `Export trả về CSV, content-type=${contentType}`);
      assert(typeof res.text === 'string' && res.text.includes('timestamp'), 'Export CSV có header timestamp');
    });

    await test('Luồng3 - GET /admin/email-logs (200)', async () => {
      const res = await api('GET', '/admin/email-logs', { token: adminAuth.accessToken });
      assertEqual(res.status, 200, 'GET /admin/email-logs');
    });

    await test('Luồng3 - GET /admin/voting-campaigns (200)', async () => {
      const res = await api('GET', '/admin/voting-campaigns', { token: adminAuth.accessToken });
      assertEqual(res.status, 200, 'GET /admin/voting-campaigns');
    });

    // ------------------------------------------------------------------
    // LUỒNG 4: Vòng đời Dự án + Mentor + Judge
    // ------------------------------------------------------------------
    let project;
    await test('Luồng4 - Student tạo dự án (POST /projects 201)', async () => {
      const res = await api('POST', '/projects', {
        token: studentAuth.accessToken,
        body: {
          title: `${PREFIX} Du an kiem thu E2E`,
          category: 'AI',
          abstract: 'Mo ta du an kiem thu E2E.',
          objectives: 'Xac thuc luong nguoi dung va vai tro.',
          advisorInfo: {
            hasAdvisor: true,
            fullName: 'Giao vien huong dan QA',
            email: 'gv.qa@ctuet.edu.vn',
            department: 'Khoa Cong nghe Thong tin',
          },
        },
      });
      assertEqual(res.status, 201, 'POST /projects');
      assert(res.body && res.body.data && res.body.data.project, 'Tra ve project');
      project = res.body.data.project;
      created.projects.push(String(project._id));
      assertEqual(project.status, PROJECT_STATUS.DRAFT, 'Trang thai DRAFT');
    });

    await test('Luồng4 - Student xem GET /projects (200, co du an)', async () => {
      const res = await api('GET', '/projects', { token: studentAuth.accessToken, query: { page: '1', limit: '10' } });
      assertEqual(res.status, 200, 'GET /projects');
      assert(res.body && res.body.data && Array.isArray(res.body.data.projects), 'GET /projects tra mang projects');
      const found = res.body.data.projects.some((p) => String(p._id) === String(project._id));
      assert(found, 'Danh sach projects chua du an vua tao');
    });

    await test('Luồng4 - Student nop du an (POST /projects/:id/submit 200)', async () => {
      const res = await api('POST', `/projects/${project._id}/submit`, { token: studentAuth.accessToken });
      assertEqual(res.status, 200, 'POST /projects/:id/submit');
      assert(res.body && res.body.data && res.body.data.project, 'Tra ve project sau nop');
      assertEqual(res.body.data.project.status, PROJECT_STATUS.SUBMITTED, 'Trang thai SUBMITTED');
    });

    // Admin phê duyệt SUBMITTED -> IN_REVIEW (bắt buộc trước khi phân công mentor)
    await test('Luồng4 - Admin chuyen du an sang IN_REVIEW (PATCH /projects/:id/status 200)', async () => {
      const res = await api('PATCH', `/projects/${project._id}/status`, {
        token: adminAuth.accessToken,
        body: { status: PROJECT_STATUS.IN_REVIEW, note: 'Chuyen sang IN_REVIEW de phan cong mentor' },
      });
      assertEqual(res.status, 200, 'PATCH project status IN_REVIEW');
    });

    // Admin phan cong mentor
    let assignmentId;
    await test('Luồng4 - Admin phan cong Mentor (POST /mentor-assignments 201)', async () => {
      const res = await api('POST', '/mentor-assignments', {
        token: adminAuth.accessToken,
        body: { projectId: String(project._id), mentorId: String(mentor._id), note: 'Phan cong kiem thu E2E' },
      });
      assertEqual(res.status, 201, 'POST /mentor-assignments');
      assert(res.body && res.body.data && res.body.data.assignmentId, 'Tra ve assignmentId');
      assignmentId = String(res.body.data.assignmentId);
      created.assignments.push(assignmentId);
    });

    // Mentor xem cac du an duoc phan cong
    await test('Luồng4 - Mentor GET /mentors/me/assigned-projects (200, co du an)', async () => {
      const res = await api('GET', '/mentors/me/assigned-projects', { token: mentorAuth.accessToken });
      assertEqual(res.status, 200, 'GET /mentors/me/assigned-projects');
      assert(Array.isArray(res.body.data), 'Tra ve mang assigned-projects');
      const found = res.body.data.some((p) => String(p._id) === String(project._id) || String(p.id) === String(project._id));
      assert(found, 'Danh sach assigned-projects chua du an');
    });

    // Mentor tao Milestone
    let milestoneId;
    await test('Luồng4 - Mentor tao Milestone (POST /projects/:id/milestones 201)', async () => {
      const start = new Date(); // bat dau ngay luc nay -> trang thai IN_PROGRESS
      const due = nowPlus(6);
      const res = await api('POST', `/projects/${project._id}/milestones`, {
        token: mentorAuth.accessToken,
        body: {
          title: `${PREFIX} Milestone kiem thu`,
          description: 'Mo ta milestone kiem thu E2E.',
          startDate: toISOOffset(start),
          dueDate: toISOOffset(due),
        },
      });
      assertEqual(res.status, 201, 'POST milestones');
      assert(res.body && res.body.data && res.body.data._id, 'Tra ve milestone _id');
      milestoneId = String(res.body.data._id);
      created.milestones.push(milestoneId);
    });

    // Student nop minh chứng cho milestone -> milestone thanh COMPLETED
    await test('Luồng4 - Student nop minh chung (POST /projects/:id/milestones/:mid/evidence 201)', async () => {
      const res = await api('POST', `/projects/${project._id}/milestones/${milestoneId}/evidence`, {
        token: studentAuth.accessToken,
        body: { url: 'https://example.com/evidence.pdf', fileName: 'evidence.pdf', note: 'Minh chung kiem thu E2E' },
      });
      assertEqual(res.status, 200, 'POST evidence');
    });

    // Mentor gui Feedback (gop y milestone) - chi duoc khi milestone COMPLETED/OVERDUE
    let feedbackId;
    await test('Luồng4 - Mentor gui Feedback (POST /projects/:id/milestones/:mid/comments 201)', async () => {
      const res = await api('POST', `/projects/${project._id}/milestones/${milestoneId}/comments`, {
        token: mentorAuth.accessToken,
        body: { content: `${PREFIX} Gop y kiem thu tu mentor.` },
      });
      if (res.status !== 201) console.log('[DEBUG] Comment error body:', JSON.stringify(res.body));
      assertEqual(res.status, 201, 'POST comments');
      assert(res.body && res.body.data && res.body.data._id, 'Tra ve feedback _id');
      feedbackId = String(res.body.data._id);
      created.feedbacks.push(feedbackId);
    });

    // Judge chuan bi: them JudgeWhitelist + chap nhan NDA
    await test('Luồng4 - Tao JudgeWhitelist cho judge (model)', async () => {
      const wl = await JudgeWhitelist.create({
        fullName: judge.fullName,
        staffCode: `QAE2EJUDGE${String(judge._id).slice(-6)}`,
        email: judge.email,
      });
      created.judgeWhitelists.push(String(wl._id));
    });

    await test('Luồng4 - Judge POST /users/accept-nda (200)', async () => {
      const res = await api('POST', '/users/accept-nda', {
        token: judgeAuth.accessToken,
        body: { version: 'v1.0' },
      });
      assertEqual(res.status, 200, 'POST /users/accept-nda');
      assert(res.body && res.body.data && res.body.data.ndaAccepted === true, 'ndaAccepted true');
    });

    // Admin tao Rubric (ACTIVE) + EvaluationRound
    let rubricId, roundId, evaluationId;
    await test('Luồng4 - Admin tao EvaluationRubric ACTIVE (model)', async () => {
      const rubric = await EvaluationRubric.create({
        name: `${PREFIX} Rubric kiem thu`,
        description: 'Bo tieu chi kiem thu E2E.',
        version: 1,
        status: RUBRIC_STATUS.ACTIVE,
        totalWeight: 100,
        criteria: [
          { name: 'Tu duy', weight: 50, minScore: 0, maxScore: 10, order: 0 },
          { name: 'Ky thuat', weight: 50, minScore: 0, maxScore: 10, order: 1 },
        ],
        createdBy: admin._id,
      });
      rubricId = String(rubric._id);
      created.rubrics.push(rubricId);
    });

    await test('Luồng4 - Admin tao EvaluationRound (POST /admin/evaluations/rounds 201)', async () => {
      const res = await api('POST', '/admin/evaluations/rounds', {
        token: adminAuth.accessToken,
        body: {
          roundNumber: 99,
          roundName: `${PREFIX} Vong kiem thu E2E`,
          rubricId,
          status: 'OPEN',
          stageType: 'OTHER',
          isActive: true,
        },
      });
      assertEqual(res.status, 201, 'POST /admin/evaluations/rounds');
      assert(res.body && res.body.data && res.body.data._id, 'Tra ve round _id');
      roundId = String(res.body.data._id);
      created.rounds.push(roundId);
    });

    // Admin phan cong Judge cho du an
    await test('Luồng4 - Admin phan cong Judge (POST /admin/evaluations/assign 201)', async () => {
      const res = await api('POST', '/admin/evaluations/assign', {
        token: adminAuth.accessToken,
        body: {
          evaluationRoundId: roundId,
          projectId: String(project._id),
          evaluatorId: String(judge._id),
          rubricVersionId: rubricId,
        },
      });
      assertEqual(res.status, 201, 'POST /admin/evaluations/assign');
      assert(res.body && res.body.data && res.body.data.evaluation, 'Tra ve evaluation');
      evaluationId = String(res.body.data.evaluation._id);
      created.assignments.push(evaluationId);
    });

    // Judge mo workspace
    await test('Luồng4 - Judge GET /evaluator/assignments (200)', async () => {
      const res = await api('GET', '/evaluator/assignments', { token: judgeAuth.accessToken });
      assertEqual(res.status, 200, 'GET /evaluator/assignments');
    });

    await test('Luồng4 - Judge GET /evaluator/workspace/:id (200)', async () => {
      const res = await api('GET', `/evaluator/workspace/${evaluationId}`, { token: judgeAuth.accessToken });
      assertEqual(res.status, 200, 'GET /evaluator/workspace/:id');
    });

    // Judge nop phieu chấm -> xac thuc tong diem = sum(score * weight / 100)
    // Lay criterion _id tu rubric truoc khi nop
    const rubricDoc = await EvaluationRubric.findById(rubricId).lean();
    assert(rubricDoc && rubricDoc.criteria && rubricDoc.criteria.length === 2, 'Rubric co 2 tieu chi');
    const crit1 = String(rubricDoc.criteria[0]._id);
    const crit2 = String(rubricDoc.criteria[1]._id);
    const score1 = 8; // weight 50
    const score2 = 6; // weight 50
    const expectedTotal = Math.round(((score1 * 50) / 100 + (score2 * 50) / 100) * 100) / 100;

    await test('Luồng4 - Judge nop phieu chuan (POST /evaluator/submit/:id 200)', async () => {
      const res = await api('POST', `/evaluator/submit/${evaluationId}`, {
        token: judgeAuth.accessToken,
        body: {
          actionType: 'SUBMIT',
          generalFeedback: `${PREFIX} Nhan xet chung kiem thu.`,
          scores: [
            { criterionId: crit1, score: score1, comment: 'Tu duy tot' },
            { criterionId: crit2, score: score2, comment: 'Ky thuat on' },
          ],
        },
      });
      assertEqual(res.status, 200, 'POST /evaluator/submit/:id');
      assert(res.body && res.body.data, 'Tra ve data');
      assertEqual(String(res.body.data.status), 'SUBMITTED', 'Trang thai phieu SUBMITTED');
      assertEqual(Number(res.body.data.totalScore), expectedTotal, `Tong diem = ${expectedTotal} (${score1}*50/100 + ${score2}*50/100)`);
    });

    // ------------------------------------------------------------------
    // LUỒNG 5: Voting End-to-End
    // ------------------------------------------------------------------
    let campaignId;
    await test('Luồng5 - Admin tao VotingCampaign ACTIVE (POST /admin/voting-campaigns 201)', async () => {
      const res = await api('POST', '/admin/voting-campaigns', {
        token: adminAuth.accessToken,
        body: {
          title: `${PREFIX} Chien dich binh chon`,
          slug: `${PREFIX}campaign`,
          description: 'Chien dich binh chon kiem thu E2E.',
          projectIds: [String(project._id)],
          voteType: 'PROJECT',
          status: 'ACTIVE',
          startAt: toISOOffset(nowMinus(60)),
          endAt: toISOOffset(nowPlus(60)),
          maxVotesPerVoter: 1,
          showRealtimeResults: true,
          isPublic: true,
        },
      });
      assertEqual(res.status, 201, 'POST /admin/voting-campaigns');
      assert(res.body && res.body.data && res.body.data._id, 'Tra ve campaign _id');
      campaignId = String(res.body.data._id);
      created.campaigns.push(campaignId);
    });

    await test('Luồng5 - GET /public/votes (200, chua chien dich)', async () => {
      const res = await api('GET', '/public/votes');
      assertEqual(res.status, 200, 'GET /public/votes');
      assert(Array.isArray(res.body.data.items), 'Tra ve mang items');
      const found = res.body.data.items.some((c) => String(c.id) === campaignId);
      assert(found, 'Danh sach chien dich chua chien dich vua tao');
    });

    await test('Luồng5 - GET /public/votes/campaigns/:id (200)', async () => {
      const res = await api('GET', `/public/votes/campaigns/${campaignId}`);
      assertEqual(res.status, 200, 'GET /public/votes/campaigns/:id');
      assert(res.body && res.body.data && res.body.data.id, 'Tra ve chi tiet chien dich');
    });

    let firstVoteId;
    await test('Luồng5 - POST /public/votes lan 1 (201, tang voteCount)', async () => {
      const before = await api('GET', `/public/votes/campaigns/${campaignId}`);
      const beforeCount = before.body.data.projects.find((p) => String(p.id) === String(project._id))?.voteCount ?? 0;

      const res = await api('POST', '/public/votes', {
        body: { projectId: String(project._id), option: `${PREFIX} Lua chon QA`, comment: 'Binh chon kiem thu E2E.' },
      });
      assertEqual(res.status, 201, 'POST /public/votes lan 1');
      assert(res.body && res.body.data && res.body.data.voteId, 'Tra ve voteId');
      firstVoteId = String(res.body.data.voteId);
      created.votes.push(firstVoteId);

      const after = await api('GET', `/public/votes/campaigns/${campaignId}`);
      const afterCount = after.body.data.projects.find((p) => String(p.id) === String(project._id))?.voteCount ?? 0;
      assertEqual(afterCount, beforeCount + 1, 'voteCount tang 1 sau lan binh chon dau');
    });

    await test('Luồng5 - GET /public/votes/voted-status (200, chua projectId)', async () => {
      const res = await api('GET', '/public/votes/voted-status', { query: { campaignId } });
      assertEqual(res.status, 200, 'GET /public/votes/voted-status');
      assert(res.body && res.body.data, 'Tra ve data');
      assert(Array.isArray(res.body.data.votedProjectIds), 'votedProjectIds la mang');
      assertContains(JSON.stringify(res.body.data.votedProjectIds), String(project._id), 'votedProjectIds chua projectId');
      assertEqual(res.body.data.hasVoted, true, 'hasVoted true');
    });

    await test('Luồng5 - POST /public/votes lan 2 cung voterKey (409 Conflict)', async () => {
      const res = await api('POST', '/public/votes', {
        body: { projectId: String(project._id), option: `${PREFIX} Lua chon QA lan 2`, comment: 'Binh chon trung.' },
      });
      assertEqual(res.status, 409, 'POST /public/votes lan 2 (409)');
    });

    // ------------------------------------------------------------------
    // Ket qua tom tat
    // ------------------------------------------------------------------
  } finally {
    await cleanup();
    try {
      await new Promise((resolve) => server.close(resolve));
    } catch {
      // bo qua
    }
    await disconnectDatabase();
    try {
      const { closeRedis } = require('../src/config/redis');
      await closeRedis().catch(() => {});
    } catch {
      // bo qua
    }
  }

  const passed = results.filter((r) => r.status === 'PASS').length;
  const failed = results.filter((r) => r.status === 'FAIL').length;
  console.log('\n============================================================');
  console.log(` KET QUA E2E: ${passed} PASS / ${failed} FAIL / ${results.length} tong`);
  console.log('============================================================');
  if (failed > 0) {
    console.log('\nCac test FAIL:');
    results.filter((r) => r.status === 'FAIL').forEach((r) => {
      console.log(`  - [FAIL] ${r.name}: ${r.reason}`);
    });
    process.exitCode = 1;
  }
};

main().catch((error) => {
  console.error('Loi chay khoi luong E2E:', error);
  process.exitCode = 1;
});
