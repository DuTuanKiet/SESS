const { blockDotenvConfig } = require('../../scripts/testDatabaseGuard');
blockDotenvConfig();
const mongoose = require('mongoose');
const { seedCore } = require('./demoSeed/01_core');
const { seedCompetitionsProjects } = require('./demoSeed/02_competitions_projects');
const { seedMentoringJudging } = require('./demoSeed/03_mentoring_judging');
const { seedEngagementLogs } = require('./demoSeed/04_engagement_logs');

async function main() {
  const uri = process.env.SESS_DEMO_MONGO_URI;
  const target = URL.canParse(uri) ? new URL(uri) : null;
  if (process.env.NODE_ENV === 'production' || target?.protocol !== 'mongodb:' ||
      target.hostname !== '127.0.0.1' || !target.username || !target.password ||
      target.pathname !== '/sess_demo' || target.searchParams.get('authSource') !== 'sess_demo') {
    throw new Error('SESS_DEMO_MONGO_URI phải dùng tài khoản riêng và trỏ đến sess_demo trên MongoDB loopback.');
  }
  const password = process.env.SESS_DEMO_ACCOUNT_PASSWORD;
  if (!password || password.length < 16) {
    throw new Error('Cần đặt SESS_DEMO_ACCOUNT_PASSWORD riêng cho Demo, ít nhất 16 ký tự.');
  }
  await mongoose.connect(uri, { directConnection: true, serverSelectionTimeoutMS: 5000 });
  console.log('[seedDemoData] Connected to MongoDB');

  try {
    if (mongoose.connection.name !== 'sess_demo') throw new Error('Đích MongoDB không phải sess_demo.');
    let ctx = await seedCore(password);
    ctx = await seedCompetitionsProjects(ctx);
    ctx = await seedMentoringJudging(ctx);
    ctx = await seedEngagementLogs(ctx);

    const {
      mentorUsers,
      judgeUsers,
      studentUsers,
      projects,
      competitions,
      assignments,
      milestones,
      evaluations,
    } = ctx;

    const submittedEvals = evaluations.filter(e => e.status === 'SUBMITTED').length;
    const draftEvals = evaluations.filter(e => e.status === 'DRAFT').length;

    console.log('\n========== THỐNG KÊ DỮ LIỆU DEMO ==========');
    console.log('Admin Demo: 1');
    console.log(`Giảng viên cố vấn: ${mentorUsers.length} (${mentorUsers.map(m => m.email).join(', ')})`);
    console.log(`Ban Giám khảo: ${judgeUsers.length} (${judgeUsers.map(j => j.email).join(', ')})`);
    console.log(`Sinh viên Demo: ${studentUsers.length}`);
    console.log(`Student Whitelist: 15 (12 đã cấp TK, 3 chưa cấp)`);
    console.log(`Judge Whitelist: 5`);
    console.log(`Danh mục: 6 Khoa, 6 Lĩnh vực, 3 Loại minh chứng`);
    console.log(`Nội dung CMS: 7 trang SiteContent (giữ nguyên)`);
    console.log(`Biểu mẫu đánh giá: 3 Rubric Active (ARTICLE/POSTER/PITCHING chuẩn CTUT)`);
    console.log(`Cuộc thi: ${competitions.length} (SESS-2025 COMPLETED, SESS-2026 OPEN, SESS-CNTT-2026 UPCOMING)`);
    console.log(`Vòng thi: 7 (gắn 3 Rubric chuẩn CTUT)`);
    console.log(`Dự án: ${projects.length} (rải đều 6 Khoa, đủ trạng thái DRAFT..REJECTED)`);
    console.log(`Phân công cố vấn: ${assignments.length} (5 cố vấn đang hướng dẫn)`);
    console.log(`Milestone: ${milestones.length} (~10 đánh giá của cố vấn)`);
    console.log(`Hội đồng chấm: 2`);
    console.log(`Phiếu chấm: ${submittedEvals} đã nộp (đủ 3 mức phổ điểm) + ${draftEvals} chờ chấm cho Giám khảo demo`);
    console.log(`Override điểm: 1`);
    console.log(`Bình chọn: 1 chiến dịch ACTIVE + 50 lượt vote`);
    console.log(`Phúc khảo: 3 (PENDING/APPROVED/REJECTED)`);
    console.log(`Hồ sơ nhận giải: 4 (2 APPROVED, 2 PENDING)`);
    console.log(`Tin tức: 5`);
    console.log(`Hộp thư liên hệ: 5 (NEW/IN_PROGRESS/RESOLVED)`);
    console.log(`Thông báo: 6 (chưa đọc cho 3 vai trò demo)`);
    console.log(`AuditLog: 24 (4 vai trò, có hôm nay, INFO/WARNING/CRITICAL)`);
    console.log(`EmailLog: 10`);
    console.log('\n========== TÀI KHOẢN DEMO SẴN SÀNG ==========');
    console.log(`Admin: ${ctx.admin.email}`);
    console.log(`Sinh viên: ${studentUsers[0].email}`);
    console.log(`Cố vấn: ${mentorUsers[0].email}`);
    console.log(`Giám khảo: ${judgeUsers[4].email}`);
    console.log('\nChạy lại: npm run db:seed:demo (idempotent, không nhân đôi dữ liệu)');
  } finally {
    await mongoose.disconnect();
    console.log('[seedDemoData] Disconnected');
  }
}

main().catch(err => {
  console.error('[seedDemoData] FAILED:', err.name === 'MongoServerError' ? err.codeName : err.message);
  const seedFrame = err.stack?.split('\n').find((line) => line.includes('demoSeed'));
  if (seedFrame) console.error(seedFrame.trim());
  process.exit(1);
});
